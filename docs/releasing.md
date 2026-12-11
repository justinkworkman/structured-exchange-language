# Release ownership

The central repository no longer publishes npm packages. The official @sxl-lang/core package is maintained by [sxl-typescript](https://github.com/sxl-lang/sxl-typescript). Follow its [release procedure](https://github.com/sxl-lang/sxl-typescript/blob/main/docs/releasing.md). Historical releases and tags remain in this repository. Publication requires explicit owner approval.

## Verified Core 0.3 release baseline (December 2026)

- Specification: [PR40](https://github.com/sxl-lang/sxl/pull/40) and [PR41](https://github.com/sxl-lang/sxl/pull/41); compatibility policy [PR38](https://github.com/sxl-lang/sxl/pull/38).
- TypeScript 0.5.1 (CLI Unicode correction): [publication and public Unicode smoke](https://github.com/sxl-lang/sxl-typescript/actions/runs/48837629205); [post-merge native differential](https://github.com/sxl-lang/sxl-typescript/actions/runs/48837592742).
- TypeScript 0.5.0: [publication and public smoke](https://github.com/sxl-lang/sxl-typescript/actions/runs/48697877589); [native differential](https://github.com/sxl-lang/sxl-typescript/actions/runs/48695828922).
- .NET 0.3.0: [publication](https://github.com/sxl-lang/sxl-dotnet/actions/runs/48650347085); [public installation](https://github.com/sxl-lang/sxl-dotnet/actions/runs/48658255109).
- PowerShell 0.3.0: [publication](https://github.com/sxl-lang/sxl-powershell/actions/runs/48668883857); [public installation](https://github.com/sxl-lang/sxl-powershell/actions/runs/48669412206).

Finite verification does not establish universal conformance. PowerShell uses the .NET parser. The historical canonical profile remains distinct from the explicit Core 0.3 profile. No new release is authorized by this record.
