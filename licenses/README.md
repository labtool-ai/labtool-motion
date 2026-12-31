# Notices and rights inventory

The [MIT license](../LICENSE) applies only to original project code. The following materials keep their own terms. Preserve this directory with redistributed editor builds. See the [third-party review](../docs/THIRD_PARTY_AUDIT.md) for the scope of each license and the redistribution checklist.

| Material | License or record | Included material |
| --- | --- | --- |
| React 18.3.1, React DOM 18.3.1, Scheduler 0.23.2 | [React](react-MIT.txt), [React DOM](react-dom-MIT.txt), [Scheduler](scheduler-MIT.txt) | Bundled studio UI. The React wrapper uses the host's React. |
| GitHub Octicons | [MIT](octicons-MIT.txt) | [mark-github-24](https://github.com/primer/octicons/blob/main/icons/mark-github-24.svg) in the React preview link. |
| three 0.182.0 and three-mesh-bvh 0.9.8 | [Three.js](three-MIT.txt), [BVH](three-mesh-bvh-MIT.txt) | Renderer, controls, GLTF utilities, spatial indexing |
| loose-envify, js-tokens | [MIT](loose-envify-MIT.txt), [MIT](js-tokens-MIT.txt) | React dependency chain, included for completeness |
| Hugeicons Core Free 4.4.0 | [MIT](hugeicons-MIT.txt) | Selected paths serialized as SVG |
| Inter Latin variable via Fontsource 5.3.0 | [SIL OFL 1.1](inter-OFL.txt) | Unmodified Latin WOFF2. CJK uses system fonts. |
| [humanoid-kit](https://github.com/jbcom/humanoid-kit) | [MIT](humanoid-kit-MIT.txt) | Reference and build tool credit, no kit runtime required |
| MakeHuman body assets via humanoid-kit-body | [CC0](body-CC0.txt), [provenance](body-provenance.md) | Compiled geometry, rig, skin weights and shapes |
| LabTool study mesh and corrective shapes | [Review](../docs/THIRD_PARTY_AUDIT.md) | Locally modified data, retain separately from upstream CC0 claims |
| The 100STYLE Dataset by Ian Mason | [CC BY 4.0](CC-BY-4.0.txt), [source-rig conversion](100style-glb.md) | 79 selected motion clips |
| Quaternius Universal Animation Libraries 1 and 2 | [CC0](UAL2-LICENSE.txt), [source records](NOTICE.txt) | 65 selected motion clips and static hand references |

See [the motion credits](NOTICE.txt), [per-clip sources](CLIPS.txt) and [the lockfile inventory](dependencies.json). The latter lists packages needed for tooling, tests and optional operating systems, including packages that are not shipped to browsers. The list is generated from npm metadata, not an audit of every upstream source line.

Suggested credit for a redistributed adaptation using 100STYLE data:

> The 100STYLE Dataset — Ian Mason, https://www.ianxmason.com/100style/ (CC BY 4.0, https://creativecommons.org/licenses/by/4.0/). Selected, trimmed, reoriented and retargeted by LabTool Motion. Some source-rig conversions by codepawl, https://huggingface.co/datasets/codepawl/100style-glb.

Include any further modifications where relevant. Do not imply endorsement. Users retain responsibility for rights in their own imported files, recordings and exports.
