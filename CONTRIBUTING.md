# Contributing

Start with [the development guide](docs/DEVELOPMENT.md). Keep changes focused. For UI work include English and Simplified Chinese screenshots at both desktop and phone widths. For rig changes include a reproducible scene, both actor types, and a note about foot contact and transitions. Use synthetic or authorized inputs.

Write commit messages in English.

Run `npm ci`, `npm run lint`, `npm test` and `npm run pack:check` to reproduce CI. If you do not have write access, fork the repository. Push your changes to a topic branch and open a pull request against `main`. Resolve review conversations and make sure the checks pass on the latest base branch. Review the generated asset list when changing models, clips or licenses.

Run `npm run test:browser` for editor and embedding changes. Explain any browser-specific behavior that was not exercised.

Only contribute material that you have permission to distribute. Include the original source, author, license, selected files, changes and required credits for every third-party asset. Do not include reference photos, private footage, local credentials, vendored application repositories, generated build directories or proprietary service integrations.

See [security and privacy](SECURITY.md) before handling reports or sample scenes.
