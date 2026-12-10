# SXL — Structured Exchange Language

**Beyond JSON. Built for an intelligent world.**

SXL is an early-stage, open-specification, human-readable structured exchange language for humans, AI agents and software. Its long-term goal is to exchange data, meaning and declarative intent without conflating requests with execution authority.

## Current status: Core 0.3 release candidate

This checkout implements [Core 0.3](spec/core-0.3.md), including native date, timestamp, integer and decimal values, typed arrays and table columns. Published SDKs remain Core 0.2; independent .NET and PowerShell verification is pending. The [historical Core 0.2 contract](spec/core.md) remains unchanged. Schemas, references, state synchronization and intent remain future work.

```text
{customers:@table(id,name,active)[
101|Alice|true
102|"Jane Doe"|false
]}
```

Tables decode to arrays of objects. ASCII identifier strings may be bare except reserved literals; other strings must be quoted. JSON interoperability is semantic, subject to JavaScript numeric and JSON conversion behavior.

## Official implementations

| Language | Repository | Package | SXL core |
| --- | --- | --- | --- |
| TypeScript / JavaScript | [sxl-lang/sxl](https://github.com/sxl-lang/sxl) | [@sxl-lang/core](https://www.npmjs.com/package/@sxl-lang/core) | 0.2 |
| C# / .NET | [sxl-lang/sxl-dotnet](https://github.com/sxl-lang/sxl-dotnet) | [Sxl.Core 0.2.0](https://www.nuget.org/packages/Sxl.Core/0.2.0) | 0.2 |
| PowerShell (built on .NET SDK) | [sxl-lang/sxl-powershell](https://github.com/sxl-lang/sxl-powershell) | [SXL 0.2.0](https://www.powershellgallery.com/packages/SXL/0.2.0) | 0.2 |

Install the PowerShell module with `Install-PSResource -Name SXL -Repository PSGallery` in PowerShell 7.4 or newer. It reuses Sxl.Core rather than implementing a separate parser.

Package versions are independent of specification versions. Implementations share the [portable conformance corpus](conformance/README.md). See the [SDK release policy](docs/sdk-release-policy.md).

## Getting started

Install the [official npm package](https://www.npmjs.com/package/@sxl-lang/core) using Node.js 22 or 24:

```sh
npm install @sxl-lang/core
```

```js
import { parse, stringify, fromJSON, toJSON } from "@sxl-lang/core";
const value = parse('{name:Alice,active:true}');
console.log(stringify(value));
console.log(fromJSON('{"id":1}'));
console.log(toJSON('{id:1}'));
```

ESM only, with TypeScript declarations and zero runtime dependencies. Browser CI tests the packed native ES module in Chromium, Firefox and WebKit; the CLI requires Node.js. In the candidate, `stringify(value, false)` disables tables and native structural declarations; use `{tables:false}` or `{structural:false}` to control them independently.

For development from a checkout, run npm ci, npm test, npm run test:package and npm run benchmark:extended.

## Command-line interface

The CLI is available from a built checkout via `node bin/sxl.mjs --help`. Install with `npm install -g @sxl-lang/core` and run `sxl --help`. Version 0.2.0 does not include the CLI. See the [CLI guide](docs/cli.md) for validation, formatting, JSON conversion and pipeline examples.

## Measured results

[Final 0.2 CI run 26](https://github.com/sxl-lang/sxl/actions/runs/47888696472) passed 189 extended fidelity comparisons. Across six 1,000-item synthetic fixtures, parsing time fell by 47–66% versus pinned v0.1. SXL 0.2 used fewer cl100k_base tokens than JSON and TOON on all six; agent records used 42.8% fewer than JSON and 11.1% fewer than TOON. Native JSON remains faster; gzip narrows size advantages. Historical real configuration fixtures include a counterexample to universal token savings. These serialization benchmarks do not establish LLM accuracy. See [methodology and results](docs/benchmark-methodology.md).

## Repository layout

- spec/ — normative draft
- src/ — TypeScript reference implementation
- test/ — conformance and randomized tests
- benchmarks/ — reproducible comparisons
- docs/ — development and design documentation
- .github/workflows/ — automated verification

## Direction and contribution

The data layer must stand independently of future semantic and intent layers. Features must justify complexity through measurable benefit. Treat documents as untrusted input; parsing never grants authority or executes operations. SXL is not a programming language or a forced replacement for JSON.

See the [roadmap](ROADMAP.md), [changelog](CHANGELOG.md), [architecture](docs/architecture.md), [design decisions](docs/design-decisions.md), [competitive landscape](docs/competitive-landscape.md) and [development guide](docs/development.md). Contributions and evidence-based proposals are welcome through issues and pull requests.

License: [Apache License 2.0](LICENSE).

## Implementing SXL in another language

Use the [Core 0.3 specification](spec/core-0.3.md), [canonical profile](spec/canonical-0.3-1.md) and [portable conformance suite](conformance/README.md). The JSON fixtures define expected decoded values and rejection cases independently of the TypeScript API.

## LLM evaluation

See the [provider-neutral evaluation pilot](docs/llm-evaluation.md) for reproducible comprehension and generation trials. See also the [multimodel evaluation](docs/multimodel-evaluation-2026-12-09.md) and [context pilot](docs/context-pilot-results-2026-12-09.md) for measured results and limitations.

## Resource policies

The 0.4.0 SDK supports configurable parser and serializer budgets and a dedicated ResourceLimitError. See [resource limits](docs/resource-limits.md) for defaults, compatibility and security boundaries. These changes are included in the published 0.4.0 release; large documents may require overrides.

## Canonical encoding

Version 0.4.0 implements the optional [Canonical Encoding Profile 1](spec/canonical-1.md) via `canonicalize(value, {limits})`. It sorts object keys, expands tables and emits deterministic UTF-8 text without changing ordinary serialization. This API is absent from 0.3.0. Install the published 0.4.0 release. The candidate SDKs passed 68,988 cross-platform byte comparisons; finite test coverage does not prove universal conformance.

## Compatibility and versioning

See the [compatibility policy](spec/compatibility.md) for separate language, package and profile identifiers, explicit version selection and migration boundaries. No version header is introduced; Core 0.3 adds native syntax that historical readers reject.

## Native values (unreleased Core 0.3 checkout)

```js
const value = parse('@array(decimal)[12.50,18.99,24.75]');
stringify(value); // @array(decimal)[12.5,18.99,24.75]
canonicalize(value, {profile: 'sxl-core-0.3-canonical-1'});
// [@decimal(12.5),@decimal(18.99),@decimal(24.75)]
toJSON('@int(9007199254740993)', {native: 'string'}); // JSON string
```

Import `canonicalize` alongside the other SDK functions. The historical canonical profile remains the default and rejects native values. SDK `toJSON` rejects native values by default; explicit string projection loses type identity. Exact numbers use bigint-backed immutable values; timestamps normalize to UTC at nanosecond precision. The CLI also rejects native JSON conversion by default; `sxl to-json --native-as-string` explicitly enables lossy string projection. The candidate adds `maxExactNumberDigits` (default 4096). See [Core 0.3 fixtures](conformance/core-0.3.json). No new package has been published.
