# Third-party review

Local, pre-release review. This is an engineering inventory, not legal clearance. The code license proposed for original contributions is MIT. Copyright owners must approve the project name, code license and the rights to distribute their contributions before publication. No grant of trademark rights is intended. The package is private.

## Scope and evidence

The review covers the standalone browser studio, the React entry point, the asset files used at runtime, and optional video capture. The source was selected from the local prototype's esbuild input graph. No accounts, credentials, external project data, LibTV assets, third-party application code, reference photos, raw motion archives, training code, comparison demos, historic animation generators or cloud services are needed. Validate the distribution with `npm run verify`. See [the inventory](../licenses/README.md) and [motion manifest](../assets/motions/manifest.json).

| Material | Finding | Treatment |
| --- | --- | --- |
| React, React DOM, Scheduler, Three.js and three-mesh-bvh | MIT notices in the installed packages | Distribute the exact notices with the editor. React used by the host stays a peer dependency. |
| Hugeicons Core Free 4.4.0 | MIT notice in the package used for the SVG subset | Include the notice. No Pro assets. |
| Inter Latin variable font | SIL OFL 1.1 | Keep the original WOFF2 and the complete font license together. No renaming or alteration of the font. |
| Standard body, morphs and rig | MakeHuman asset data packaged via humanoid-kit. See [upstream asset policy](https://github.com/makehumancommunity/makehuman/blob/a8bc2d54ff0ac92e78ff71431b1023eda42bf482/LICENSE.md) and the [pack's per-file provenance](../licenses/body-provenance.md). Body pack CC0, kit code MIT. | Only compiled geometry, weights and shape targets. No MakeHuman application code, adult anatomy add-on or creator toolchain. Preserve the CC0 text and kit credits. |
| Optional study figure and torso correction | Local retopology, skinning and pose-space corrections built from the body rig. No external images or reference meshes bundled. | Keep separate from upstream CC0 data. Confirm ownership of the local sculpt, hand pose corrections and reference-derived work before release. |
| [100STYLE](https://www.ianxmason.com/100style/) | CC BY 4.0 data, distinct from its research code. 79 clips, including 64 selected from the [original skeleton conversion](https://huggingface.co/datasets/codepawl/100style-glb/tree/17ebff7d6ae49df7fb4117cdc8bd635c2e7d3dd3/skeleton). | Preserve creator, conversion credit, link, changes and [license](https://creativecommons.org/licenses/by/4.0/). No research code or third-party mesh. The source list identifies each trim. Carry attribution into redistributed adaptations, including exports where applicable. |
| Quaternius [Universal Animation Library](https://quaternius.com/packs/universalanimationlibrary.html) and [Library 2](https://quaternius.com/packs/universalanimationlibrary2.html) | Standard releases, CC0, 65 clips. Includes static hand pose samples for untracked BVH fingers. | Selected skeleton channels only. Source copies, conversion details and original notices are recorded separately. No paid packs or mannequin mesh. |
| [MediaPipe Tasks Vision](https://github.com/google-ai-edge/mediapipe/blob/master/LICENSE) and [Pose Landmarker Lite](https://ai.google.dev/edge/mediapipe/solutions/vision/pose_landmarker) | Optional external dependency. The library is Apache-2.0. The model is a separate artifact. | Do not redistribute the model or runtime in this project. Fetch only after explicit video selection or recording. Recheck the model terms, hosting policy, consent and browser network restrictions before distributing a self-hosted copy. |
| WebCodecs AVC export | Browser-provided encoder. The project writes an MP4 container. | No codec library or FFmpeg executable distributed. Check target browser support and deployment-specific codec requirements separately. |
| Tooling | Development and tests only | Pin the dependency tree, keep it out of source releases and regenerate production notices when changing dependencies. |

## Before making public

- Confirm maintainers have the right to license the original code, branding and study-figure corrections. Preserve the separate asset licenses. Do not apply a blanket MIT claim to the data.
- Rebuild in a clean checkout, verify all hashes and package licenses, inspect the file list and review new third-party materials. This review is scoped to the local snapshot.
- Verify the export attribution path and third-party model terms for the intended deployment. Document the remote hosts for users who enable video input.
