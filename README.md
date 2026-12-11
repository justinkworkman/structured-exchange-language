# SXL — Structured Exchange Language

**Beyond JSON. Built for an intelligent world.**

This repository owns the open specification, portable conformance fixtures, language research and ecosystem coordination. The TypeScript SDK is maintained at [sxl-lang/sxl-typescript](https://github.com/sxl-lang/sxl-typescript).

## Specifications

- [Core 0.3](spec/core-0.3.md)
- [Core 0.3 canonical profile](spec/canonical-0.3-1.md)
- [Historical Core 0.2](spec/core.md)
- [Conformance](conformance/README.md)

## Implementations

- [TypeScript / JavaScript](https://github.com/sxl-lang/sxl-typescript) — npm @sxl-lang/core (published 0.4.0 implements Core 0.2)
- [.NET](https://github.com/sxl-lang/sxl-dotnet) — Sxl.Core 0.3.0
- [PowerShell](https://github.com/sxl-lang/sxl-powershell) — SXL 0.3.0

## Research

CI builds an immutable SDK revision using .github/actions/build-research-sdk/action.yml. Research scripts consume the resulting dist directory. This workspace is private and does not publish npm packages. See [benchmark methodology](docs/benchmark-methodology.md), [roadmap](ROADMAP.md) and [release policy](docs/sdk-release-policy.md). Historical implementation commits and release tags remain accessible.
