# Changelog

Each version below describes a build of LabTool Motion. The corresponding GitHub Release records the publication date and provides the downloadable files.

## [0.1.0-beta.2]

LabTool Motion now mounts directly in React and follows the host application's language. Try the two-actor crossing scene with `demo="crossing"`.

### Native React and HTML

- Replace the iframe with a shadow root for each editor. React portals keep controls in the host's React tree. Use distinct project IDs to edit multiple scenes on one page.
- Scope shortcuts to the focused editor and release WebGL resources, listeners and pending requests on unmount.
- Mount the editor in a plain HTML page with `mountMotion()`. Call its returned cleanup function when removing the editor.
- Keep the paused crossing scene's playhead during Vite Fast Refresh when the host element and project ID stay the same.

### Five editor languages

- Add Traditional Chinese, Japanese and Korean alongside English and Simplified Chinese. Set `locale` to `en`, `zh-CN`, `zh-Hant`, `ja` or `ko`, or choose a language from the standalone project menu.
- Load the selected catalog on demand. Each language covers 737 messages, including names for all 144 actions, camera presets, the timeline and the guided tour.
- Translate the crossing demo's default project and camera names while preserving names you edit. Adjust typography and spacing for Japanese and Korean on desktop and mobile.

### Upgrading from beta.1

1. Download the attached tarball and `SHA256SUMS`. Verify the download with `shasum -a 256 -c SHA256SUMS` on macOS or `sha256sum -c SHA256SUMS` on Linux.
2. Install `npm install ./labtool-motion-0.1.0-beta.2.tgz` in a project with matching React and React DOM versions (18.3.1 or 19). Import from `@labtool/motion` for a direct tarball install. The [README](https://github.com/labtool-ai/labtool-motion/blob/v0.1.0-beta.2/README.md#react) also includes a no-login install using the `@labtool-ai/motion` alias.
3. Replace the hosted studio files with the new package's complete `dist/studio/` directory. Keep the same origin, `editorBase` and `projectId`. Update any code that accessed the old iframe to use the [component ref and callbacks](https://github.com/labtool-ai/labtool-motion/blob/v0.1.0-beta.2/docs/INTEGRATION.md#component-api).

Changing the language remounts the editor. Download temporary stills and keep copies of imported media before switching. WebGL 2 is required. Silent MP4 export also requires WebCodecs H.264 support.

## [0.1.0-beta.1]

The first beta brings actor blocking, camera work and shot sequencing together in a browser. Try the two-actor crossing example to see how a change in walking speed affects the timing of a cut.

### Editor

- Pose multiple actors by dragging wrists and ankles. Adjust each actor's height, proportions and orientation independently.
- Choose from 144 skeletal animations adapted from 100STYLE and Quaternius. Combine action clips with separate Bézier paths for each actor.
- Frame a subject with camera presets, animate the camera with keyframes and preview cuts on the same timeline as the actors.
- Export a silent MP4, a still image, a PNG depth map or a GLB actor model.

### Integration

- Run the English or Simplified Chinese editor on its own, embed it in HTML or use the typed React component with React 18.3.1 or 19.
- Load actor and animation data on demand. Keep browser storage separate by project ID.
- Install the attached package with `npm install ./labtool-motion-0.1.0-beta.1.tgz`. Copy `node_modules/@labtool/motion/dist/studio/` to the host's `public/labtool-motion/` directory and serve it from the same origin.
- Verify the downloaded tarball against the attached `SHA256SUMS` with `shasum -a 256 -c SHA256SUMS` on macOS or `sha256sum -c SHA256SUMS` on Linux.

### Known limitations

- The editor requires WebGL 2. MP4 export needs a browser with WebCodecs H.264 encoding support.
- Feet may slide or intersect the ground during transitions or after proportion changes.
- Stills, imported GLBs, panoramas and undo history last only for the current session. Save important files before reloading.
- The package is distributed through GitHub Releases. The original code and third-party assets have separate licenses. See the included `licenses/` directory for attribution and terms.
