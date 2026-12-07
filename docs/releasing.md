# Releasing SXL

The first public release is 0.2.0. Package name is not yet finalized; sxl-reference is a private placeholder. Check npm registry availability and establish ownership before changing the name in package.json and package-lock.json. Do not infer availability from network errors.

## Release gates

- Owner approves package name and publication.
- Apache-2.0 license, exports, declarations and package allowlist verified.
- npm ci, npm test, npm run test:package and extended benchmarks pass.
- Inspect npm pack --dry-run output.
- Configure npm trusted publishing for this repository and release workflow if supported for the chosen package. First publication may require owner bootstrap through npm.
- Protect the GitHub npm-release environment with required approval where supported.
- Remove private:true only after name and ownership are confirmed.
- Publish only from an approved version tag on main; verify installed registry version afterwards.

The initial package is ESM-only and supports Node >=22. CommonJS and browser compatibility are not claimed. Never commit npm credentials. No automatic publishing on pull requests or ordinary main pushes.
