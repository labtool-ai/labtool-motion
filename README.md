<p align="center">
  <a name="readme-top"></a>
  <img src="./docs/images/labtool.svg" width="112" height="112" alt="LabTool">
</p>

<h1 align="center">LabTool Motion</h1>

<p align="center">README &nbsp; <strong>English</strong> · <a href="./README.zh-CN.md" lang="zh-CN">简体中文</a> · <a href="./README.zh-Hant.md" lang="zh-Hant">繁體中文</a> · <a href="./README.ja.md" lang="ja">日本語</a> · <a href="./README.ko.md" lang="ko">한국어</a></p>

<p align="center"><strong>Block a scene in 3D and rehearse camera moves in your browser.</strong></p>

<p align="center">
  Pose actors, draw their paths and cut between cameras on a shared timeline.<br>
  Run the editor on its own or embed it in a React app or a plain HTML page.
</p>

<p align="center">
  <strong>Try it online</strong> &nbsp;
  <a href="https://labtool.ai/motion/" lang="en">English</a> ·
  <a href="https://labtool.ai/zh/motion/" lang="zh-CN">简体中文</a> ·
  <a href="https://labtool.ai/zh-hant/motion/" lang="zh-Hant">繁體中文</a> ·
  <a href="https://labtool.ai/ja/motion/" lang="ja">日本語</a> ·
  <a href="https://labtool.ai/ko/motion/" lang="ko">한국어</a>
</p>

<p align="center">
  <a href="#react"><img src="./docs/images/badges/react.svg" alt="React 18.3.1 or 19"></a>
  <a href="./package.json"><img src="./docs/images/badges/typescript.svg" alt="TypeScript 5.8"></a>
  <a href="./package.json"><img src="./docs/images/badges/three.svg" alt="Three.js r182"></a>
  <a href="#quick-start"><img src="./docs/images/badges/webgl.svg" alt="WebGL 2"></a>
  <a href="#motion-library"><img src="./docs/images/badges/motions.svg" alt="144 motion clips"></a>
  <a href="#licenses"><img src="./docs/images/badges/license.svg" alt="MIT license for original code"></a>
</p>

<p align="center">
  <a href="#highlights">Highlights</a> ·
  <a href="#quick-start">Quick&nbsp;start</a> ·
  <a href="#first-scene">First&nbsp;scene</a> ·
  <a href="#motion-library">Motion&nbsp;library</a> ·
  <a href="#integration">Integration</a> ·
  <a href="#development">Development</a> ·
  <a href="./CHANGELOG.md">Changelog</a> ·
  <a href="#licenses">Licenses</a>
</p>

<p align="center"><a href="https://github.com/labtool-ai/labtool-motion/releases/tag/v0.1.0-beta.2"><strong>v0.1.0-beta.2</strong></a> · Native React embedding · Five editor languages · <a href="https://labtool.ai/">LabTool AI website</a></p>

---

## Highlights

- **Pose each actor.** Set their height and proportions, then drag a wrist or ankle to pose the limb.
- **Choreograph a crossing.** Give two actors different walks and paths, then scrub to see where they meet.
- **Compare camera angles.** Cut from a wide shot to a close-up or use keyframes to follow the action.
- **Share the shot.** Export a silent MP4, a still, a PNG depth map or a GLB model of an actor.

![Two actors crossing paths in the 3D viewport, with a camera preview and separate action tracks](./docs/images/studio.png)

## Quick start

Use **Node.js 24** (22.12 or newer for development), **npm** and a browser with **WebGL 2**. For MP4 export, use a browser with H.264 encoding through WebCodecs. The project has been tested with Node.js 24 and desktop Chrome.

```sh
git clone https://github.com/labtool-ai/labtool-motion.git
cd labtool-motion
npm ci
npm run dev
```

Open [the example launcher](http://127.0.0.1:4196/) after the build finishes. The server listens on your machine only. Keep the terminal open. Use HTTP so the browser can load ES modules and binary assets.

| Local example | What to try |
| --- | --- |
| [English editor](http://127.0.0.1:4196/studio/index.html) | Pose one actor and create your first shot. |
| [中文工作台](http://127.0.0.1:4196/studio/zh-CN.html) | Try the same tools in Simplified Chinese. |
| [繁體中文](http://127.0.0.1:4196/studio/zh-Hant.html) · [日本語](http://127.0.0.1:4196/studio/ja.html) · [한국어](http://127.0.0.1:4196/studio/ko.html) | Open the editor directly in your preferred language. |
| [Two actors and guided tour](http://127.0.0.1:4196/studio/index.html?demo=crossing&tour=1) | Play a complete scene with two actors, two paths and a moving camera. |
| [React host](http://127.0.0.1:4196/examples/react/) | Switch projects and languages, then save a JSON snapshot. |
| [Plain HTML](http://127.0.0.1:4196/examples/vanilla/) | Mount the editor from a script module in a plain HTML page. |

**Editor language.** Use the **Try it online** links above to open the hosted editor in your language. In the standalone editor, open **LabTool Motion → Language** and select English, 简体中文, 繁體中文, 日本語 or 한국어. The editor reloads in the other language. Download any temporary stills first. In a React embed, the host controls the language through the `locale` prop.

## First scene

The [crossing example](./assets/crossing.json) is a useful starting point. Open the guided example above and press **Space** to see how the actors and camera move together.

1. **Stage the actors.** Use **Add element** to add an actor, prop, light or set. Select an actor and drag a wrist or ankle to pose the limb. Adjust proportions or orientation in the sidebar.
2. **Choose an action.** Select **Add action**, search for a movement, hover over a card to preview it and choose **Confirm**. Use **Draw path** to move a walking actor through the scene.
3. **Frame a shot.** Pick a camera preset and click the subject in the scene. Click a camera thumbnail to enter or leave its view. Drag the focal-length ruler to reframe.
4. **Build the sequence.** Drag a camera into **Preview** to add it to the cut. Selecting a camera alone leaves the cut unchanged. Add a camera move or draw a path, then scrub the shared timeline.
5. **Export.** Choose **Export → Sequence MP4** for the full cut or **Camera move MP4** for a move between two views. You can also capture stills, an actor depth PNG or an actor GLB.

## Motion library

The picker combines **144 actions** from 100STYLE and the Quaternius Universal Animation Libraries. Search by name or narrow the results by action type. Both character rigs use the same source performances.

![Action picker showing motion thumbnails, durations, search and a type filter](./docs/images/motion-picker.png)

| Type | Clips | Examples |
| --- | ---: | --- |
| Movement | 34 | Walk backward, sidestep, run, turn |
| Everyday | 26 | Sit down, stand up, wave, talk |
| Emotion | 9 | Stagger, walk excitedly, shield the face |
| Sports | 23 | Jump, roll forward, box, swim |
| Interaction | 33 | Pick up an object, drive, lean on a rail |
| Acting | 19 | Limp, fall, move like a robot |

Actions and paths have independent tracks. A walk plays in place until you draw a path. Side steps and backward walks keep their orientation relative to the path. Place props, seats and platforms separately. Small amounts of foot sliding or clipping can occur, particularly when switching actions or changing body proportions.

The editor fetches models and motion files as needed. A blank single-actor scene requests no action binaries. In the [startup measurement](./docs/ASSETS.md), it loaded about 3.32 MB of decoded resources. The full asset pack remains available for other scenes.

## Controls

| Input | Result |
| --- | --- |
| Left drag in Orbit mode, right drag, scroll | Orbit, pan, zoom |
| `W A S D` and `Q E` | Move the view horizontally and vertically |
| `F` / `O` | Focus or return / show the whole scene |
| `C` | Enter or leave the selected camera |
| `Space` | Play or pause while the timeline is open |
| `←` / `→` | Step one frame on the timeline |
| `I` | Insert a camera keyframe on the open timeline |
| Drag a position or rotation field | Adjust the value. Hold Shift for larger steps or Alt for fine control. Click to type. |
| `Esc` | Cancel the current interaction or leave the current view |

## Integration

### React

**Native React embedding.** v0.1.0-beta.2 mounts directly in the host page without an iframe. Each editor renders in its own shadow root. Give each scene a distinct `projectId` to edit multiple scenes side by side. After starting the local server, try the [crossing demo](http://127.0.0.1:4196/examples/react/?preview=1) or [two editors on one page](http://127.0.0.1:4196/examples/react/?dual=1).

**Install without signing in.** Use matching React and React DOM versions (18.3.1 or 19) in your host project. Run these commands to install [v0.1.0-beta.2](https://github.com/labtool-ai/labtool-motion/releases/tag/v0.1.0-beta.2) from GitHub Releases and copy its editor assets. No GitHub account, token or `.npmrc` setup is required.

```sh
npm install "@labtool-ai/motion@https://github.com/labtool-ai/labtool-motion/releases/download/v0.1.0-beta.2/labtool-motion-0.1.0-beta.2.tgz"
node -e "require('node:fs').cpSync('node_modules/@labtool-ai/motion/dist/studio', 'public/labtool-motion', { recursive: true })"
```

The command installs `@labtool/motion` under the alias `@labtool-ai/motion` used below. To upgrade, update both version numbers in the URL and copy the assets again.

Serve the whole `dist/studio/` directory on the **same origin** as the host. If your framework uses another static directory, adjust the copy destination and `editorBase` together.

```tsx
import { LabToolMotion } from '@labtool-ai/motion'

export function ShotEditor() {
  return (
    <LabToolMotion
      projectId="shot-001"
      editorBase="/labtool-motion/"
      locale="en"
      demo="crossing"
      style={{ height: '85dvh' }}
      onError={(error) => console.error(error.message)}
    />
  )
}
```

**Follow the host language.** Pass your app's current language to `locale`. Motion loads English (`en`), Simplified Chinese (`zh-CN`), Traditional Chinese (`zh-Hant`), Japanese (`ja`) or Korean (`ko`) on demand. Keep `projectId` stable to preserve saved edits and custom names. Changing languages remounts the editor, so download temporary stills and keep copies of imported files first. [See desktop and phone previews in all five languages](./docs/INTEGRATION.md#native-editor-previews).

**Upgrading from beta.1.** Replace the entire hosted `dist/studio/` directory when updating the package. Keep the same origin and project ID. If you read the scene through the iframe, switch to `ref.current?.getScene()` and the component callbacks. Keep `demo="crossing"` to start a new project with two actors or omit it to start with one.

Use `initialScene` to seed a new project, `onChange` for snapshots and `onExport` to handle exported files. The [React example](./examples/react/index.tsx) shows project switching and `getScene()`. See the [component API and scene format](./docs/INTEGRATION.md) for the full contract.

<details>
<summary>Other installation options (local tarball, GitHub Packages or source)</summary>

For a local `.tgz` or a source build, change the import path in the example above to `@labtool/motion`.

**Local tarball.** Get the `.tgz` and `SHA256SUMS` from [GitHub Releases](https://github.com/labtool-ai/labtool-motion/releases). Verify the checksum, rename the archive to `labtool-motion.tgz` and run the following commands in a React 18.3.1 or 19 project. This works without GitHub Packages access. The package has not been published to npmjs.com.

```sh
npm install ./labtool-motion.tgz
node -e "require('node:fs').cpSync('node_modules/@labtool/motion/dist/studio', 'public/labtool-motion', { recursive: true })"
```

To test recent changes, download the tarball under **Artifacts** from a successful [main branch build](https://github.com/labtool-ai/labtool-motion/actions/workflows/ci.yml?query=branch%3Amain).

**GitHub Packages.** This private channel requires separate maintainer approval. Once the version is available and you have read access, [configure authentication](./docs/INTEGRATION.md#github-packages) and run the commands below. You can use the public GitHub Release above while approval is pending.

```sh
npm install @labtool-ai/motion@0.1.0-beta.2 --registry=https://npm.pkg.github.com
node -e "require('node:fs').cpSync('node_modules/@labtool-ai/motion/dist/studio', 'public/labtool-motion', { recursive: true })"
```

To build from source instead, run the first command in `labtool-motion` and the remaining commands in the host. Replace `my-app` with your folder name.

```sh
npm run build
cd ../my-app
npm install ../labtool-motion
node -e "require('node:fs').cpSync('../labtool-motion/dist/studio', 'public/labtool-motion', { recursive: true })"
```

</details>

### Plain HTML

Serve the package’s `dist/studio/` directory as described above. Call the returned `unmount()` function when removing the editor. The [HTML example](./examples/vanilla/index.html) uses this approach.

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

## Storage and privacy

- Saved state is scoped to the browser, origin and project ID. Use a fresh `projectId` for each project. Existing browser data takes precedence over matching fields in `initialScene`.
- Stills, imported GLBs, panoramas and undo history are session-only. Save important files separately. Only load trusted snapshots and editor files.
- Video input is off by default. Set `videoInput={true}` in React or append `?video=1` to a standalone editor URL. The first analysis downloads MediaPipe code and a pose model. Processing runs in the browser and the resulting joint samples become project data. See [security and privacy](./SECURITY.md).

## Development

| Command | Purpose |
| --- | --- |
| `npm run dev` | Build once and start the local server |
| `npm run build` | Rebuild the studio, React package, types and examples |
| `npm start` | Serve the current build |
| `npm run lint` | Check JavaScript, TypeScript and React code with Oxlint |
| `npm test` | Check types, translations, build output, licenses, assets and tests |
| `npm run pack:check` | After `npm test`, install the tarball in a temporary React app and verify the distribution |
| `npm run test:browser` | Exercise the editor, exports and embedding in installed Chrome or Chromium |

Pull requests to `main` and pushes to `main` run lint, tests and package verification. Each successful [workflow run](https://github.com/labtool-ai/labtool-motion/actions/workflows/ci.yml) stores its tarball for 14 days. You can also start a build from Actions.

For the standalone preview, rebuild with `npm run build` after edits and refresh the page. For Vite hosts, follow the [Fast Refresh guide](./docs/DEVELOPMENT.md#react-hot-updates). The browser tests require a build. Set `CHROME_PATH` if the browser is installed outside the default locations.

### Troubleshooting

| Symptom | Check |
| --- | --- |
| Port 4196 is busy | Set `PORT` before starting the server and use that port in the example URLs. |
| Empty editor or missing model | Verify WebGL 2, the same-origin asset path and the server's MIME types. A missing binary may be returning the host's HTML fallback. |
| Empty video preview | Drag a camera into the preview area to create the first shot. |
| MP4 export is unavailable | Check H.264 WebCodecs support and use a loopback address or HTTPS. |

[Developer guide](./docs/DEVELOPMENT.md) · [Asset formats](./docs/ASSETS.md) · [Contributing](./CONTRIBUTING.md) · [Reporting a security issue](./SECURITY.md#reporting)

## Licenses

The original code is licensed under [MIT](./LICENSE). Third-party code, fonts, models and motion files retain their own terms.

- [100STYLE by Ian Mason](https://www.ianxmason.com/100style/) contributes 79 clips under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Some source skeletons were converted by [codepawl](https://huggingface.co/datasets/codepawl/100style-glb).
- [Quaternius Library 1](https://quaternius.com/packs/universalanimationlibrary.html) and [Library 2](https://quaternius.com/packs/universalanimationlibrary2.html) contribute 65 clips from the CC0 Standard releases.

The clips were selected, trimmed, reoriented, looped or retimed and retargeted to the editor's rigs. Screenshots show the resulting adaptations. Before redistribution, review the [per-clip sources](./licenses/CLIPS.txt), [asset licenses](./licenses/README.md) and [redistribution checklist](./docs/THIRD_PARTY_AUDIT.md#redistribution-checklist).

<p align="center">README &nbsp; <strong>English</strong> · <a href="./README.zh-CN.md" lang="zh-CN">简体中文</a> · <a href="./README.zh-Hant.md" lang="zh-Hant">繁體中文</a> · <a href="./README.ja.md" lang="ja">日本語</a> · <a href="./README.ko.md" lang="ko">한국어</a> · <a href="#readme-top">Back to top</a></p>
