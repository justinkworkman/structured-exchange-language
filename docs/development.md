# Central development

Use Node.js 22 or 24. This private research workspace consumes the SDK built from the immutable revision in [the CI composite action](../.github/actions/build-research-sdk/action.yml). For local research, check out that revision of https://github.com/sxl-lang/sxl-typescript into .research-sdk, run npm ci and npm run build there, then copy its dist directory to the central checkout. Run npm ci and npm test in the central checkout, followed by npm run benchmark or npm run benchmark:extended. Reports are written to benchmark-report.json. Never execute parsed content. Use feature branches and record reproducible seeds and SDK revisions.

SDK development and package tests belong in [sxl-typescript](https://github.com/sxl-lang/sxl-typescript/blob/main/docs/development.md).
