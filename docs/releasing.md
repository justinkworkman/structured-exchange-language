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

Configure npm trusted publishing on the package settings for GitHub owner justinkworkman, repository structured-exchange-language, workflow npm-release.yml, environment npm-release. Configure the corresponding GitHub environment with required approval and main-only deployment rules where supported. Verify npm CLI supports OIDC trusted publishing before dispatch. The v0.3.0 OIDC workflow succeeded (run 47924988844). Ensure the npm trusted publisher explicitly permits direct npm publish; staged-only permission caused E403 during the initial attempt. Do not republish an existing version; verify registry availability before dispatch.

The Publish npm package workflow is manual, main-only, requires an exact matching version input, reruns tests and benchmarks, and uses OIDC with provenance. No publishing on pull requests or ordinary main pushes. Do not dispatch without owner authorization. Verify the registry version and clean installation after publishing.

ESM only; Node >=22 for Node consumers. Browser CI exercises the packed native ES module in Chromium, Firefox and WebKit; CommonJS is not supported.

## v0.3.0 release checklist

- Merge release PR after all five CI jobs pass. Confirm npm trusted publisher and GitHub environment configuration.
- Workflow pins npm 11.6.2 on Node 24; verify current npm trusted publishing requirements before dispatch. Registry lookup fails closed if the package cannot be read or the version already exists.
- From Actions > Publish npm package, select main and enter 0.3.0. Dispatch only with owner approval.
- After successful publication, verify npm view @sxl-lang/core@0.3.0 version and npm exec --package=@sxl-lang/core@0.3.0 -- sxl --version in a clean environment. Check conversion and provenance.
- Create GitHub tag v0.3.0 at the actual published workflow commit and publish release notes. Do not tag a later unrelated commit.

## Automated release follow-up

The workflow publishes a packed tarball, verifies its registry integrity and installs it in a clean directory before creating a GitHub release at the workflow commit. Only the final job has contents: write. If verification or release creation fails after publication, rerun failed jobs, not the entire workflow. If the publish job itself fails after npm accepted the package, do not republish; verify the registry integrity and create the release manually at the original commit. Existing tags must resolve to the published commit. The new automation is not verified against a live release until the next authorized publication. The registry-url setup-node option was removed to avoid legacy always-auth configuration; publishing explicitly targets the public registry.

