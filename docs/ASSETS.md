# Runtime assets

## Request flow

The loader reads the local project or initializer, normalizes historical action IDs, and fetches only the topology and body types needed for that scene. No motion clip is required in a blank timeline. The cache in `src/editor/resources.ts` is per editor instance. It reuses in-flight requests and drops failed requests so a later attempt can retry.

- Standard body. Shared mesh, normalized skin weights and morph buffers load separately. Switching body type waits for the corresponding buffer. The optional study mesh loads only when selected or restored from a project.
- Timeline. Preload clips used by the restored project before drawing the first frame. A saved path can use the default walk and idle. 100STYLE clips also use a static hand reference from a Quaternius talk or sprint clip.
- Motion picker. IntersectionObserver schedules previews for visible or nearby cards. Confirmation awaits the chosen clip. Eager fetching all motion files is unnecessary.
- Import and export. The GLB loader, GLB exporter, video muxer and optional pose detector are separately loaded JavaScript modules.
- Fonts and graphics. The bundled Inter font uses a local URL. System fonts cover missing CJK glyphs. Built-in icons are local SVG paths.

## Measured startup

On a 1440 × 920 headless Chrome viewport with cache disabled, the single-actor editor requested about **3.32 MB** of decoded resources. The crossing example requested about **4.85 MB**, including both body types and four motion files. Opening its motion picker brought the clip count to 16 in this test. The exact count depends on viewport size. The prototype's monolithic runtime file was approximately **16.51 MB**. These are uncompressed file and resource sizes, not download timings. The full distribution still includes the optional assets.

Reproduce the measurements using `npm run test:browser` and inspect `artifacts/network.json`. The test uses Resource Timing's decoded body sizes, includes the navigation request and excludes later user actions from the initial measurement.

## Binary layout

Data is little-endian, in meters. The studio ships the prepared asset inputs. Rebuilding the application does not require the original modeling or mocap workstations.

| File | Layout |
| --- | --- |
| `src/editor/skeleton.json` | Joint names, parent indices, vertex count and triangle index count |
| `assets/actors/mesh.bin` | Uint16 triangle indices, four Uint16 skin indices per vertex, then four Float32 weights per vertex |
| `assets/actors/female.bin`, `male.bin` | Base Float32 XYZ for vertices and joint centers followed by signed 16-bit shape deltas. Female has 17 channels including the base, male has 15. |
| `assets/actors/study.json` | Optional welded surface and pose-space correctives, including maps from standard-body morphs |
| `assets/motions/manifest.json` | Stable IDs, source, type, timing, loop information, movement direction and per-clip credit |
| `src/editor/motion/layouts.json` | Ordered target bones for each source rig |
| `assets/motions/<id>.bin` | Per frame, four signed 16-bit values for hip offsets and clearance at 1/10000 scale, then one XYZW quaternion per mapped joint at 1/32767 scale |

The motion player calibrates source T-pose axes to the target bind pose. The path supplies mean translation. Sideways and backward clips retain their facing relative to the path. Ground correction shifts the body, preserving the original limb rotations. Feet can still slide and body proportions affect hand placement. Climbing, seating and swimming require a matching scene.

## Extending the library

Use a licensed skeletal performance. Give it a stable alphanumeric ID, record its source and modifications in `licenses/CLIPS.txt` and `licenses/NOTICE.txt`, and add the binary and catalog entry. Match the exact joint order and frame count, add both locale labels, and add keywords only where useful. Preserve clipboard and project compatibility by migrating old references explicitly. Check both actors in motion, action transitions, ground contact, camera preview and export. The repository includes a player and asset checks, not an arbitrary BVH-to-rig converter.
