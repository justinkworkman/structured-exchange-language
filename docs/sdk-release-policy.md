# SDK release policy

The central sxl-lang/sxl repository owns the normative specification and portable conformance corpus. SDK repositories own implementation code, packaging and ecosystem-specific tests. The TypeScript implementation is maintained in sxl-lang/sxl-typescript.

## Compatibility

- Declare the supported SXL specification version separately from the SDK package version.
- Pin the upstream corpus to an immutable commit or release revision; record it in CI and documentation.
- Test valid and invalid fixtures, semantic round trips, JSON interoperability and implementation-specific security boundaries. Passing the corpus is necessary but not proof of exhaustive conformance.
- Update the pin deliberately, with compatibility review and regression tests. Never silently change normative semantics.

## Release requirements

- Use reviewed feature branches and passing CI before merging.
- Match stable release tags to package versions; release only reviewed main commits.
- Build and test on supported platforms, then publish the tested artifact.
- Separate build permissions from publishing authority. Prefer short-lived trusted publishing credentials; protect release tags and environments.
- Verify installation from the public registry in a clean project, including a functional smoke test.
- Document supported runtimes, spec version, package version, known limitations and migration notes.
- Do not reuse published versions. Investigate partial publication before retrying.

## Current implementations

TypeScript: @sxl-lang/core 0.5.1, sxl-lang/sxl-typescript, Core 0.3. .NET: Sxl.Core 0.3.0, sxl-lang/sxl-dotnet, Core 0.3. PowerShell: SXL 0.3.0, sxl-lang/sxl-powershell, adapter over .NET, Core 0.3. The .NET release uses GitHub Actions and NuGet trusted publishing. These requirements are the target policy; existing pipelines may require follow-up work to meet every requirement.

See [language compatibility policy](../spec/compatibility.md). SDKs must distinguish supported core versions, optional profiles and resource policies in their documentation.
