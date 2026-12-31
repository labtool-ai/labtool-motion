# Development guide

## Reproduce the build

Run commands in the directory containing `package.json`. Use Node 24 and npm. Oxlint requires at least Node 22.12 on the Node 22 line. The lockfile includes platform-specific optional packages for esbuild and Oxlint. The project has no dependency on a parent workspace, credentials, Python, Blender, FFmpeg or a global TypeScript installation.

```sh
npm ci
npm run lint
npm test
npm run pack:check
npm start
```

The server listens on `127.0.0.1:4196`. For another port use `PORT=4200 npm start` in a POSIX shell. `npm run dev` builds once and starts the same server. After a source change, run `npm run build` and refresh. The build recreates `dist/`, so keep edits and source assets outside that directory.

## React hot updates

For day-to-day work in a Vite React host, point the development server at a sibling Motion checkout. The standalone server on port 4196 serves a built snapshot. It does not watch the source tree.

1. Run `npm ci` in the Motion checkout. Use the same React and React DOM versions in the host. Keep a built package installed for production and for developers without the checkout.
2. Only for `command === 'serve' && !isPreview`, alias the exact package import to `src/react/index.tsx`. Exclude the alias from dependency prebundling and deduplicate `react`, `react-dom` and `three`. Allow Vite to read the host root, Motion's `src/` and `assets/motions/manifest.json`.
3. Load the template import in `src/react/mount.ts` as text. For example, a Vite plugin with `enforce: 'pre'` can resolve that module's `../index.html` import to the absolute path of `src/index.html` with `?raw` appended.
4. Serve `assets/`, `embed.css` and `THIRD_PARTY_NOTICES.txt` under the same-origin `editorBase`. For a first test, use the files from `dist/studio/`. To refresh styles in place, have the host watch `src/styles/`, generate `embed.css` using the rules in `scripts/build.mjs`, then update the stylesheet URL inside each editor's shadow root with a new timestamp. Vite's default CSS replacement only sees styles in the document.
5. For production builds and previews, remove the source alias and serve the assets from the installed package. The build strips the hot-update hooks.

To verify Fast Refresh, open `demo="crossing"`, rename the project, play briefly and pause. Save a change in `src/editor/viewer.js` or `src/react/index.tsx`. The project and paused position should survive when React keeps the same host element. Positions are scoped to the shadow root and project ID. A full reload creates a new root and resets the playhead. Temporary imports and screenshots are session-only.

## Structure

| Path | Responsibility |
| --- | --- |
| `src/start.ts` | Standalone boot, locale switching and initial scene |
| `src/index.html`, `src/styles/` | Shared template and neutral studio styles. The build emits one studio page per language in `src/locales/languages.json`. |
| `src/editor/viewer.js` | Three.js viewport, IK, camera editing, picking, interaction and timeline wiring |
| `src/editor/Timeline.tsx`, `ActionLibrary.tsx`, `Assets.tsx` | React tracks, clip editing, action picker and asset picker |
| `src/editor/choreography.js`, `locomotion.js` | Sequence clock, linked character movement, heading and collision adjustment |
| `src/editor/resources.ts`, `src/editor/motion/` | Binary loading, cache, motion catalog, pose retargeting and animation sampling |
| `src/editor/bridge.ts` | Project storage, host events and export delivery |
| `src/react/index.tsx` | Public React component and types |
| `src/editor/video.ts`, `mp4.ts` | On-demand WebCodecs encoding and silent MP4 muxing |
| `src/editor/capture.ts`, `capture-rig.js` | Optional local video analysis and joint mapping |
| `scripts/`, `tests/` | Build, inventory, validation and browser tests |

The React component lazy-loads the Three.js workspace after mounting. Each instance owns a shadow tree, scoped styles, project store, keyboard handlers, model cache and renderer. React renders the timeline and controls into the workspace through portals. Register resources with the studio lifecycle in `src/editor/studio.ts` so unmounting can release them. The HTML helper creates a React root and returns its unmount function.

## Validation

| Command | Checks |
| --- | --- |
| `npm run lint` | Oxlint correctness rules for the editor, examples, scripts and tests |
| `npm run typecheck` | Strict TypeScript for TS and TSX. The imported JavaScript engine is exercised in the browser. |
| `npm run check:i18n` | Matching keys, placeholders, template lookups and all 144 motion labels |
| `npm run build` | Standalone distribution, notices, ESM React entry, declarations and examples |
| `npm run verify` | Lockfile license metadata, notice consistency, asset inventory, clip lengths, prohibited local paths and symlinks |
| `npm test` | Type checking, translation checks, build, verification, skeleton and motion tests, migration and README links |
| `npm run pack:check` | After a successful build, pack the project, render its React component in a temporary consumer and compare every installed distribution file with its source |
| `npm run test:browser` | Headless Chromium tests for loading, UI, playback, all five locales, reloading, GLB and MP4 downloads, responsive layout, and project isolation |

Build first for the browser suite. Use `CHROME_PATH=/path/to/chrome npm run test:browser` if Chrome is not detected. By default the test opens a temporary loopback server and closes it on exit. To reuse an existing development server, set `MOTION_TEST_URL=http://127.0.0.1:4196`. Tests write screenshots, example downloads and a network report under ignored `artifacts/`. Browser encoding tests require H.264 support.

## Change a message

1. Add the same key to all five catalogs in `src/locales/` (`en`, `zh-CN`, `zh-Hant`, `ja`, `ko`). Use a complete message and matching named placeholders. Use `plural` for counts.
2. Use `tr('key', { name })` in the editor or `{{key}}` in the static template. Localize labels, tooltips, accessibility names, dialogs and error messages. Keep asset IDs, model channels, storage keys and user-entered names independent of the locale.
3. Motion labels use `action_<id>`. Optional search terms use `search_<id>`. The UI has one combined library with type and keyword filters. Source information stays in the credits and selected action details.
4. Run translation checks and inspect desktop and mobile screenshots. Try the longest labels in the camera grid, timing fields, action dialog and onboarding card.

## Change an asset or dependency

Read [the data format](ASSETS.md) and [rights review](THIRD_PARTY_AUDIT.md). Review each change before refreshing the evidence. Keep the selected motion channels and production resources, rather than complete source archives. If a runtime dependency changes, verify and copy the license text from the installed version and review the bundler input list. Then run:

```sh
node scripts/inventory.mjs
npm test
npm run test:browser
```

Review the inventory diff. Do not use regeneration to hide an unexplained difference.

## Automated checks and package downloads

The [GitHub Actions workflow](https://github.com/labtool-ai/labtool-motion/actions/workflows/ci.yml) runs when a pull request against `main` opens, receives new commits, reopens or becomes ready for review. It also runs on pushes to `main` and manual requests. Only the newest pending revision of a PR needs review. Check annotations identify lint failures. A successful run only verifies the configured checks. Review behavior, visual changes and redistribution rights separately.

CI uses Node 24 and a read-only repository token. There are no publish credentials. The workflow uploads a verified `.tgz` with the tested commit in its filename for 14 days. For PRs this is the tested merge revision. Use a trusted `main` build for integration. The version inside the tarball stays at the version in `package.json`. The local equivalent writes to `artifacts/npm/`. Keep the tarball available to any app that references it as a file dependency.

## GitHub Releases

The [release workflow](https://github.com/labtool-ai/labtool-motion/actions/workflows/release.yml) runs on new version tags. A pull request, a merge to `main` or a manual CI run only produces a build. There is no npm publishing step.

1. Set the same version in `package.json` and both root version fields in `package-lock.json`. Keep `private: true`.
2. Add one English `## [X.Y.Z]` section to the [changelog](../CHANGELOG.md). The release body contains the text under this heading up to the next level-two heading. Use the full prerelease suffix when applicable.
3. Run the checks below, review the generated files, and merge the version change through a pull request.

```sh
npm ci
npm run lint
npm test
RELEASE_TAG=v0.1.0-beta.1 npm run pack:check
cat artifacts/release/release-notes.md
(cd artifacts/release && shasum -a 256 -c SHA256SUMS)
```

This rehearsal runs locally. It creates no Git refs or GitHub Releases. On Linux, use `sha256sum -c SHA256SUMS` if `shasum` is unavailable.

When ready to distribute a version, choose the reviewed commit on `main`. The following commands **publish a GitHub Release** once the tag is pushed. Replace the example tag for future releases.

```sh
git fetch origin main
git tag -a v0.1.0-beta.1 origin/main -m "LabTool Motion v0.1.0-beta.1"
git push origin refs/tags/v0.1.0-beta.1
```

CI checks the tagged revision, matches the tag to the package, lockfile and changelog, and installs the tarball in a clean React project. A separate job with repository write access verifies the checksum and tag target, then attaches the tested `.tgz` and `SHA256SUMS` to the GitHub Release. Tags such as `v0.1.0-beta.1` produce prereleases and do not become Latest. A tag such as `v1.0.0` produces a regular release. Tag updates and deletions are ignored.

If a run fails, inspect the workflow logs and check for an existing release or draft before retrying. Re-run a transient failure against the original tag. For changed code, use a new version. The workflow never overwrites existing release assets.

## Private GitHub Packages

Use [Publish to GitHub Packages](https://github.com/labtool-ai/labtool-motion/actions/workflows/github-packages.yml) to distribute a published GitHub Release privately. The organization must allow private package creation. This workflow uses the job's built-in GitHub token. It requires no npmjs.com account, npm token or OIDC setup.

1. Review the GitHub Release and its checksum. The first beta tag is `v0.1.0-beta.1`.
2. As `josephxie1`, select **Run workflow** on `main`, enter the exact published tag, check the private publication confirmation and start the run. Each attempt requires a new manual confirmation.
3. Check that `@labtool-ai/motion` appears under the organization's private packages and is linked to `labtool-ai/labtool-motion`. Grant other consuming repositories read access as needed. Follow the [installation guide](INTEGRATION.md#github-packages).

The shared read-only preparation job verifies the original `@labtool/motion` tarball and checksum. The GitHub copy changes the package scope to the GitHub owner, sets the GitHub registry and requests restricted access. The publishing job checks the digest, destination and channel. It stops if a visible existing package is public, internal or linked to another repository. Prereleases use `beta` and stable releases use `latest`.

To prepare a local copy without publishing, first run the release rehearsal above, then run `npm run npm:prepare -- v0.1.0-beta.1 github`. The file is `artifacts/npm-candidate/labtool-ai-motion-0.1.0-beta.1.tgz`. GitHub Packages and npmjs.com have separate manual triggers and credentials.

## Manual npm publication

**The confirmation in GitHub is final.** The [Publish to npm workflow](https://github.com/labtool-ai/labtool-motion/actions/workflows/npm-publish.yml) publishes directly to the public npm registry after verification. There is no second approval on npm. Tags, PRs, merges and GitHub Releases do not start this workflow.

### One-time setup

1. Confirm publishing rights for `@labtool/motion`, enable npm two-factor authentication and complete the [redistribution checklist](THIRD_PARTY_AUDIT.md#redistribution-checklist).
2. If the package has no settings page on npm, its owner must first establish it in a separately authorized step. This workflow cannot bootstrap a missing package or configure npm account permissions.
3. When ready for the first authorized run, open **Settings → Trusted Publisher → GitHub Actions** for the npm package. Enter owner `labtool-ai`, repository `labtool-motion`, workflow file `npm-publish.yml` and leave the environment blank. Enable **npm publish** and leave separate dist-tag management disabled. A new publisher must complete its first successful publication within two days. See [npm trusted publishing](https://docs.npmjs.com/trusted-publishers/).
4. Keep write access to workflow files and release assets restricted to trusted maintainers. The account check governs this workflow only. Review npm maintainer access and other publishing credentials separately.

### Run a release

1. Review the published GitHub Release and its assets. Prereleases use the `beta` dist-tag and stable releases use `latest`.
2. As `josephxie1` (GitHub account ID `75593559`), open **Actions → Publish to npm → Run workflow** in `labtool-ai/labtool-motion`. Select `main`, enter the exact release tag and tick the public publication confirmation. **Run workflow** authorizes that version. Re-running an old attempt cannot reuse your confirmation.
3. The read-only job checks the release checksum, package identity, repository and version. It removes the private flag, scripts and development dependencies only from a separate candidate. The source and GitHub tarball retain their publication guards.
4. The publish job checks the candidate digest and channel, then uses short-lived OIDC credentials for `npm publish`. Inspect the run summary and npm version before starting a fresh run after any failure.

For a local rehearsal after preparing the GitHub Release files, run `npm run npm:prepare -- v0.1.0-beta.1`. This only writes the candidate to `artifacts/npm-candidate/`. It makes no registry request.
