# Roadmap

## Completed baseline
- Core 0.1 draft and reference implementation (PR 1).
- Comparative benchmark infrastructure (PR 2).
- Documentation baseline (PR 3).
- 0.2 condensed core and optimized parser (PR 4; final CI run 26).
- Apache-2.0 licensing, scoped npm package and release workflow (PR 5).
- Windows package smoke tests (PR 6).
- First npm publication reported by owner: @sxl-lang/core 0.2.0.

- CLI and npm 0.3.0 release (PR 8–9); trusted publishing workflow succeeded.
- Browser smoke tests and release automation hardening (PR 10).

## Historical milestone: conformance and evaluation
- Portable core 0.2 conformance corpus (PR 11).
- Expand comparative benchmarks and evaluate LLM comprehension and generation.
- Exercise hardened release automation on the next authorized release.

## Subsequent milestones
- Playground, documentation and SDKs.
- Native types, schemas, references, relationships and provenance.
- Versioned differential updates, conflict detection and declarative intent with execution constraints.

Expand benchmarks to diverse real data, additional formats, memory and LLM comprehension/generation. Advance features only with evidence. Basic serialization must not require semantic or intent layers.

## Historical baseline before PR40 (December 2026)

Core 0.2 remains unchanged. TypeScript 0.4.0, .NET 0.2.0 and PowerShell 0.2.0 are published. Resource policies, cross-SDK differential tests and Canonical Profile 1 are implemented. Corpus and website synchronization are complete (website deployment owner-verified). Compatibility and versioning policy is the next review milestone (PR 38), followed by native type design, schemas, semantic identity and references, then state and intent. No future grammar or version number is committed by this roadmap.

## Historical candidate milestone — PR40

Core 0.3 and its canonical profile are finalized in the candidate branch. TypeScript native values, structural encoding and versioned fixtures are implemented; historical SDKs remain published. Finish PR40 dependency review and CI before owner-authorized merge. Then implement independent .NET and PowerShell support, verify cross-SDK conformance, and prepare coordinated release. Specification/TypeScript repository separation remains a proposed later milestone.

## Current baseline — December 11, 2026

Core 0.3 and its explicit canonical profile are released in TypeScript 0.5.0, .NET 0.3.0 and PowerShell 0.3.0. Core 0.2 remains immutable. SDK separation and ecosystem synchronization are complete; see [release evidence](docs/releasing.md). Historical training exports remain Core 0.2.

Next proposed work: [schema and validation #44](https://github.com/sxl-lang/sxl/issues/44), [integration pilot #46](https://github.com/sxl-lang/sxl/issues/46), [performance #47](https://github.com/sxl-lang/sxl/issues/47), [semantic identity #48](https://github.com/sxl-lang/sxl/issues/48), and [state and intent #49](https://github.com/sxl-lang/sxl/issues/49). These are design/research tasks, not approved language contracts.

### 2026-12-11 — TypeScript patch release

TypeScript 0.5.1 is published and verified, correcting CLI JSON Unicode import without changing Core 0.3. .NET and PowerShell remain 0.3.0. Ecosystem adoption is tracked in [#56](https://github.com/sxl-lang/sxl/issues/56); historical research and dataset provenance remain unchanged.
