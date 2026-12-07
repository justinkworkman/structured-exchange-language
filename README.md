# SXL — Structured Exchange Language

**Beyond JSON. Built for an intelligent world.**

SXL is an experimental, open-specification, human-readable structured exchange language for humans, AI agents and software. Its long-term goal is to exchange data, meaning and declarative intent without conflating requests with execution authority.

## Current status: 0.1 draft

The TypeScript reference implementation supports JSON-compatible scalar values, arrays, objects, unquoted identifier keys and compact tables. Native extended types, schemas, references, state synchronization and intent are future work. The [core specification](spec/core.md) is authoritative.

```text
{customers:@table(id,name,active)[
101 | "John Smith" | true
102 | "Jane Doe" | false
]}
```

Tables decode to arrays of objects. Strings must be quoted. JSON interoperability is semantic, subject to JavaScript numeric and JSON conversion behavior.

## Getting started

Clone this repository and use Node.js 22 or 24:

```sh
npm ci
npm test
npm run benchmark:extended
```

After building with npm run build, import the reference API:

```js
import { parse, stringify, fromJSON, toJSON } from "./dist/index.js";
const value = parse('{name:"Alice",active:true}');
console.log(stringify(value));
console.log(fromJSON('{"id":1}'));
console.log(toJSON('{id:1}'));
```

Use stringify(value, false) to disable tables. This is a private development package, not a published SDK.

## Measured results

The historical [run 6](https://github.com/justinkworkman/structured-exchange-language/actions/runs/47877474950) measured cl100k_base tokens for 1,000-item synthetic fixtures:

| Dataset | JSON | SXL | TOON |
|---|---:|---:|---:|
| Uniform | 19702 | 14711 | 12711 |
| Nested | 27002 | 21008 | 39003 |
| Sparse | 11502 | 10501 | 16003 |
| Mixed | 3601 | 3401 | 6203 |
| Text-heavy | 89003 | 86007 | 87007 |

SXL saves tokens on these fixtures but TOON wins uniform records. Native JSON parses faster; gzip narrows size advantages. On actual repository configuration data SXL can use more tokens than JSON. No LLM accuracy claims are established. See [methodology and results](docs/benchmark-methodology.md).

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

License: to be determined.
