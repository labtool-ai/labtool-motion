# Development guide

## Reproduce the build

Run commands in the directory containing `package.json`. Use Node 22 or newer and npm. The lockfile includes platform-specific optional packages for esbuild. The project has no dependency on a parent workspace, credentials, Python, Blender, FFmpeg or a global TypeScript installation.

```sh
npm ci
npm test
npm start
```

The server listens on `127.0.0.1:4196`. For another port use `PORT=4200 npm start` in a POSIX shell. `npm run dev` builds once and starts the same server. After a source change, run `npm run build` and refresh. The build recreates `dist/`, so keep edits and source assets outside that directory.

## Structure

| Path | Responsibility |
| --- | --- |
| `src/start.ts` | Standalone and embedded boot, locale switching, first scene and startup error UI |
| `src/index.html`, `src/styles/` | Shared template and neutral studio styles. The build emits English and Simplified Chinese pages. |
| `src/editor/viewer.js` | Three.js viewport, IK, camera editing, picking, interaction and timeline wiring |
| `src/editor/Timeline.tsx`, `ActionLibrary.tsx`, `Assets.tsx` | React tracks, clip editing, action picker and asset picker |
| `src/editor/choreography.js`, `locomotion.js` | Sequence clock, linked character movement, heading and collision adjustment |
| `src/editor/resources.ts`, `src/editor/motion/` | Binary loading, cache, motion catalog, pose retargeting and animation sampling |
| `src/editor/bridge.ts` | Project storage, host events and export delivery |
| `src/react/index.tsx` | Public React component and types |
| `src/editor/video.ts`, `mp4.ts` | On-demand WebCodecs encoding and silent MP4 muxing |
| `src/editor/capture.ts`, `capture-rig.js` | Optional local video analysis and joint mapping |
| `scripts/`, `tests/` | Build, inventory, validation and browser tests |

The editor is a React and imperative Three.js application. A same-origin iframe gives each embedded instance a separate document, stylesheet scope and renderer. It is not a React Three Fiber component. Keep renderer resources and listeners in the studio document. Do not register editor shortcuts on the parent window.

## Validation

| Command | Checks |
| --- | --- |
| `npm run typecheck` | Strict TypeScript for TS and TSX. The imported JavaScript engine is exercised in the browser. |
| `npm run check:i18n` | Matching keys, placeholders, template lookups and all 144 motion labels |
| `npm run build` | Standalone distribution, notices, ESM React entry, declarations and examples |
| `npm run verify` | Lockfile license metadata, notice consistency, asset inventory, clip lengths, prohibited local paths and symlinks |
| `npm test` | All of the above, plus bone tables, normalized quaternion samples, shape sizes and legacy migration |
| `npm run test:browser` | Headless Chromium tests for loading, UI, playback, English and Chinese, reloading, GLB and MP4 downloads, responsive layout, and project isolation |

Build first for the browser suite. Use `CHROME_PATH=/path/to/chrome npm run test:browser` if Chrome is not detected. By default the test opens a temporary loopback server and closes it on exit. To reuse an existing development server, set `MOTION_TEST_URL=http://127.0.0.1:4196`. Tests write screenshots, example downloads and a network report under ignored `artifacts/`. Browser encoding tests require H.264 support.

## Change a message

1. Add the same key in `src/locales/en.json` and `src/locales/zh-CN.json`. Use a complete message and matching named placeholders. Use `plural` for counts.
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

## Release boundary

The manifest is private and the prepublish hook stops registry publication. Pushing source to GitHub does not publish a registry package or deploy the editor. The static files and React package are local review builds. Follow [the review checklist](THIRD_PARTY_AUDIT.md#before-making-public) separately before a public release.
