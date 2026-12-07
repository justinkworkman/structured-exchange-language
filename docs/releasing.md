# Releasing SXL

Official package: @sxl-lang/core. Initial version: 0.2.0. The owner has confirmed control of the sxl-lang organization. The owner reported initial public publication; independent registry installation verification remains outstanding.

## Historical first-publication procedure

After PR approval and merge, the owner can bootstrap the package from a clean checkout of main using Node 24 and current npm:

```sh
npm ci
npm test
npm run test:package
npm run benchmark:extended
npm pack --dry-run
npm login
npm publish --access public
```

Review the package contents and confirm the npm account has organization publishing rights. Complete npm's authentication and two-factor prompts. Do not store credentials in the repository.

## Subsequent releases

Configure npm trusted publishing on the package settings for GitHub owner justinkworkman, repository structured-exchange-language, workflow npm-release.yml, environment npm-release. Configure the corresponding GitHub environment with required approval and main-only deployment rules where supported. Verify npm CLI supports OIDC trusted publishing before dispatch. Account-side configuration and a successful OIDC publication have not been independently verified. Do not republish an existing version; verify registry availability before dispatch.

The Publish npm package workflow is manual, main-only, requires an exact matching version input, reruns tests and benchmarks, and uses OIDC with provenance. No publishing on pull requests or ordinary main pushes. Do not dispatch without owner authorization. Verify the registry version and clean installation after publishing.

ESM only; Node >=22. CommonJS and browser compatibility are not claimed.

## v0.3.0 release checklist

- Merge release PR after all five CI jobs pass. Confirm npm trusted publisher and GitHub environment configuration.
- Workflow pins npm 11.6.2 on Node 24; verify current npm trusted publishing requirements before dispatch. Registry lookup fails closed if the package cannot be read or the version already exists.
- From Actions > Publish npm package, select main and enter 0.3.0. Dispatch only with owner approval.
- After successful publication, verify npm view @sxl-lang/core@0.3.0 version and npm exec --package=@sxl-lang/core@0.3.0 -- sxl --version in a clean environment. Check conversion and provenance.
- Create GitHub tag v0.3.0 at the actual published workflow commit and publish release notes. Do not tag a later unrelated commit.

The OIDC publication path is not verified until an actual authorized publish succeeds.
