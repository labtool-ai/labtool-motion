# Security and privacy

The development server listens only on loopback and serves the generated distribution. Do not expose it as a public file server. This project has no account or permission service.

## Trust boundary

The native React editor runs in the host document. Its shadow tree scopes selectors and styles. It shares the host page’s JavaScript privileges, storage and origin. Serve it only from a trusted location. Treat initial scene JSON as trusted application data. Actor names, clip IDs and imported files must come from authorized inputs. Do not accept arbitrary snapshots as a public upload API. Host permissions, identity, retention and tenant separation are the integrator's responsibility.

Project data lives in local storage under a project-specific prefix. Use distinct, non-sensitive project IDs for different users. Clearing storage can remove projects. Screenshots, panoramas and imported model binaries last for the current session. A host that handles export and change callbacks decides what to do with the resulting data.

## Video input

Camera and video import controls are disabled by default. Enable them only with explicit user intent using the React `videoInput` prop or the standalone `?video=1` option. The first analysis loads the pinned MediaPipe library and WebAssembly from `cdn.jsdelivr.net` and a Pose Landmarker Lite model from `storage.googleapis.com`. These hosts receive network request metadata. The model and runtime are not in the distribution. Check their terms before self-hosting them.

Processing runs in the browser. The application's analysis code does not send video to a server. A recording uses the camera without audio. Derived joints are stored as project data and may be present in exported snapshots. Camera permission, remote script trust and privacy notices should be reviewed by the host. Disable video input when operating offline or under a strict third-party policy.

## Reporting

Report suspected vulnerabilities privately to the maintainers. Use **Security → Report a vulnerability** on GitHub when available. Include reproduction steps, the affected version, browser details and a minimal non-sensitive scene. Keep vulnerability details, credentials, recordings and sensitive samples out of public issues and pull requests.
