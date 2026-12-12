# SXL — Structured Exchange Language

**Beyond JSON. Built for an intelligent world.**

SXL is an experimental, vendor-neutral structured exchange language for humans, AI agents and software. Its research agenda spans data, semantics and declarative intent; parsing never grants execution authority.

This repository owns the open specification, portable conformance fixtures, language research and ecosystem coordination. The TypeScript SDK is maintained at [sxl-lang/sxl-typescript](https://github.com/sxl-lang/sxl-typescript).

## Specifications

- [Core 0.3](spec/core-0.3.md)
- [Core 0.3 canonical profile](spec/canonical-0.3-1.md)
- [Historical Core 0.2](spec/core.md)
- [Conformance](conformance/README.md)

## Implementations

- [TypeScript / JavaScript](https://github.com/sxl-lang/sxl-typescript) — [npm @sxl-lang/core 0.5.1](https://www.npmjs.com/package/@sxl-lang/core/v/0.5.1) — Core 0.3
- [.NET](https://github.com/sxl-lang/sxl-dotnet) — [NuGet Sxl.Core 0.3.0](https://www.nuget.org/packages/Sxl.Core/0.3.0)
- [PowerShell](https://github.com/sxl-lang/sxl-powershell) — [PowerShell Gallery SXL 0.3.0](https://www.powershellgallery.com/packages/SXL/0.3.0)

All three published SDKs support Core 0.3; PowerShell is an adapter over .NET. Native date, timestamp, exact integer and decimal values are supported. Schemas, references and intent are future work. See [release evidence](docs/releasing.md).

## Research

See [provider-neutral LLM evaluation](docs/llm-evaluation.md), [multimodel evaluation](docs/multimodel-evaluation-2026-12-09.md) and [context pilot](docs/context-pilot-results-2026-12-09.md) for measured results and limitations.


CI builds an immutable SDK revision using .github/actions/build-research-sdk/action.yml. Research scripts consume the resulting dist directory. This workspace is private and does not publish npm packages. See [benchmark methodology](docs/benchmark-methodology.md), [roadmap](ROADMAP.md) and [release policy](docs/sdk-release-policy.md). Historical implementation commits and release tags remain accessible.
