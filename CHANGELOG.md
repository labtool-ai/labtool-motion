# Changelog

Each version below describes a build of LabTool Motion. The corresponding GitHub Release records the publication date and provides the downloadable files.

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
