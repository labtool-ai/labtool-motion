# Integration

[v0.1.0-beta.2](https://github.com/labtool-ai/labtool-motion/releases/tag/v0.1.0-beta.2) includes the native React component and the HTML mount helper. When upgrading from beta.1, replace the hosted studio directory with the matching package assets. See [source development and hot updates](DEVELOPMENT.md#react-hot-updates) for the local workflow.

## Native editor previews

| Language | Desktop | Phone |
| --- | --- | --- |
| English | [1440 × 920](images/react-en-desktop.png) | [390 × 844](images/react-en-phone.png) |
| 简体中文 | [1440 × 920](images/react-zh-CN-desktop.png) | [390 × 844](images/react-zh-CN-phone.png) |
| 繁體中文 | [1440 × 920](images/react-zh-Hant-desktop.png) | [390 × 844](images/react-zh-Hant-phone.png) |
| 日本語 | [1440 × 920](images/react-ja-desktop.png) | [390 × 844](images/react-ja-phone.png) |
| 한국어 | [1440 × 920](images/react-ko-desktop.png) | [390 × 844](images/react-ko-phone.png) |

## GitHub Packages

The GitHub build is named `@labtool-ai/motion` to match the organization that owns the repository. You need read access to the private package. The release tarball and source checkout continue to use `@labtool/motion`.

GitHub Packages requires a separate manual publication. Check version availability before installing. For a public download, use the [release tarball](../README.md#react). For local use, supply your GitHub username and a personal access token (classic) with `read:packages` at the password prompt. Keep credentials out of the repository.

```sh
npm login --scope=@labtool-ai --auth-type=legacy --registry=https://npm.pkg.github.com
npm install @labtool-ai/motion@0.1.0-beta.2 --registry=https://npm.pkg.github.com
node -e "require('node:fs').cpSync('node_modules/@labtool-ai/motion/dist/studio', 'public/labtool-motion', { recursive: true })"
```

Use `import { LabToolMotion } from '@labtool-ai/motion'` in the component example below. The `beta` channel can lag behind GitHub Releases.

In GitHub Actions, grant the consuming repository read access under **Package settings → Manage Actions access**. Give the install job `packages: read`, set up Node with `scope: '@labtool-ai'` and `registry-url: https://npm.pkg.github.com`, then provide `NODE_AUTH_TOKEN: ${{ github.token }}` only for installation. See [GitHub's npm registry guide](https://docs.github.com/en/packages/working-with-a-github-packages-registry/working-with-the-npm-registry).

## Local React dependency

Build this repository once. No npm login or registry publication is required. In a separate React 18.3 or 19 project use a local directory dependency, for example `"@labtool/motion": "file:../labtool-motion"`. Install from the host's lockfile and keep the editor package built. The package exports a client component and declarations. Use matching React and React DOM versions in your app. The component mounts directly in a shadow root. Its editor code loads on demand.

Copy the **contents** of `dist/studio/` to the host's `public/labtool-motion/` folder. Preserve subdirectories. Do not copy just the HTML page. A different path is fine if `editorBase` matches it. For the bundled React example, the static folder sits at `../../studio/` relative to the example page.

```tsx
import * as React from 'react'
import { LabToolMotion, type MotionHandle, type Scene } from '@labtool/motion'

export function Board({ projectId, scene }: { projectId: string; scene?: Scene }) {
  const editor = React.useRef<MotionHandle>(null)
  return (
    <section style={{ height: '85dvh' }}>
      <LabToolMotion
        ref={editor}
        projectId={projectId}
        editorBase="/labtool-motion/"
        initialScene={scene}
        locale="en"
        onError={(error) => console.error(error.message)}
      />
    </section>
  )
}
```

### Follow the host language

Pass the active locale as a prop on every render. LabTool uses the site's HTML language tags, so its `zh` and `zh-hant` routes map to `zh-CN` and `zh-Hant`. The other three routes use `en`, `ja` and `ko` directly. Keep the project ID stable across language changes. Motion loads the selected catalog on demand and preserves user-entered names.

```tsx
import { LabToolMotion, type Locale } from '@labtool/motion'

export function Studio({ language }: { language: Locale }) {
  return <LabToolMotion projectId="scene-01" locale={language} demo="crossing" style={{ height: '85dvh' }} />
}
```

All five locales are included from v0.1.0-beta.2 onward. The default is English.

### Component API

| Option | Meaning |
| --- | --- |
| `projectId: string` | Required nonempty storage namespace. Include a non-sensitive workspace identifier for shared browsers. |
| `editorBase?: string` | Same-origin directory URL. Default `/labtool-motion/`. |
| `locale?: 'en' \| 'zh-CN' \| 'zh-Hant' \| 'ja' \| 'ko'` | Default English. The host handles language changes. |
| `demo?: 'crossing'` | Start a new project with a two-actor scene. A supplied `initialScene` takes priority. |
| `initialScene?: Scene` | Trusted initializer. Browser values take precedence. Absent channels are initialized from this snapshot. |
| `onboarding?: boolean` | Show the guide on a first visit. Users can replay it from the menu. |
| `videoInput?: boolean` | Defaults to false. Read [security and privacy notes](../SECURITY.md). |
| `onChange?(scene)` | Debounced snapshot after edits. No remote synchronization is performed by the package. |
| `onReady?()` | The studio has initialized the renderer and active assets. |
| `onExport?({name, blob})` | Replaces the browser download. Store or download the Blob in the host. |
| `onError?(error)` | Invalid embedding configuration or studio boot failure. Monitor host HTTP errors separately. |
| `title`, `className`, `style` | Accessible title and sizing of the editor region. Its parent needs a defined height. |
| `ref.current?.getScene()` | Snapshot of the current project or undefined before initialization. Flushes the current actor state. |

Changing project ID, locale, editor base, demo or video input remounts the editor surface. The initial snapshot is read on mount. For a clean import use a new project ID. Download session-only media before switching locales. Browser storage does not provide access control. Do not render untrusted scene JSON.

## HTML

```html
<div id="studio" style="height:85dvh"></div>
<script type="module">
  import { mountMotion } from '/labtool-motion/modules/embed.js'
  const unmount = mountMotion(document.querySelector('#studio'), {
    projectId: 'my-shot',
    demo: 'crossing',
    locale: 'en',
  })
</script>
```

The standalone editor serves `index.html`, `zh-CN.html`, `zh-Hant.html`, `ja.html` and `ko.html`. Switch languages in the project menu. The optional parameters are `demo=crossing`, `project=<id>`, `tour=1` and `video=1`. The drawing board otherwise opens with one standard actor. A React host controls these settings via props.

## Scene format

Treat snapshots as versioned opaque data. The [example scene](../assets/crossing.json) illustrates the main channels. Store the whole object together, including unknown fields, when saving it externally.

| Channel | Value |
| --- | --- |
| `labtool.pose.roster.v1` | Actors and editing state. Actor IDs bind cameras and motion lanes. |
| `labtool.pose.movement.v1` | Actor ID to ordered action clips with durations in seconds. |
| `labtool.pose.routes.v2` | Independent paths, handles and timing. |
| `labtool.pose.cameras.v1` | Array of cameras, targets, keyframes and camera moves. |
| `labtool.pose.edit.v1` | Shot sequence. Numeric camera indices refer to the camera array. |
| `pose.title`, `pose.decor`, `pose.transport` | Title, built-in objects and playback preferences. |

Imported GLB and panorama files, screenshots and browser permissions are not serialized. Store the original inputs separately. Captured motion contains joint samples. See [asset credits](../licenses/README.md) when adapting a scene.

## Troubleshooting

- Empty editor or HTML returned for a binary file. Check `editorBase`, same origin, filename case, module MIME types and SPA rewrite rules.
- No rendering. Check WebGL 2 availability and GPU acceleration. In the console, look for a failed request or shader error.
- No MP4 encoding. Use a secure context or loopback address and a browser with a supported H.264 WebCodecs encoder. Try a smaller viewport when using viewport export.
- Video controls absent. Enable them explicitly. For a denied camera use a local video instead.
- The project unexpectedly restores previous data. Assign a different project ID. Download important snapshots before clearing browser storage.
