# Changelog

## Unreleased — Core 0.3 candidate

- Add first-class date, timestamp, exact integer and decimal values to unified parse/stringify APIs.
- Add typed arrays and table columns with strict byte-saving selection; preserve historical table behavior.
- Add explicit `sxl-core-0.3-canonical-1`; historical canonical profile remains default and unchanged. Remove unpublished draft selector.
- Add strict SDK native JSON rejection and explicit lossy string projection, exact digit limits and immutable native values.
- Add versioned portable native fixtures, corpus benchmarks and adversarial tests. Independent SDK verification, CLI native JSON review and release preparation remain pending.
- Package version not yet bumped; no release implied.


## 0.4.0 — Resource policies and canonical encoding

- Add configurable parser and serializer resource limits, `defaultLimits` and `ResourceLimitError`.
- Bound CLI input reads and check output size. Large previously accepted documents may require SDK overrides; CLI uses default limits.
- Add `canonicalize(value, {limits})` and optional normative Canonical Encoding Profile 1; ordinary serialization and Core 0.2 grammar remain unchanged.
- Add seeded cross-SDK differential and canonical byte verification across TypeScript, .NET and the PowerShell adapter.
- Resource policies are not a hard memory or CPU sandbox; see docs/resource-limits.md.

- Extend comparative benchmarks with MessagePack, CBOR and TOML, explicit Base64 token counts and unsupported-case reporting.

- Add a versioned, language-independent core 0.2 conformance corpus and reference CI adapter.

- Add packed native ESM browser smoke tests in Chromium, Firefox and WebKit.
- Verify public npm package integrity and installation before automated GitHub release creation.
- Document direct OIDC publish permission and partial-release recovery.

## 0.3.0 — CLI release

- Dependency-free `sxl` executable with validation, compact formatting, JSON conversion, stdin/file input, stdout output, diagnostics and exit codes.
- CLI integration and installed package executable checks on Linux and Windows.
- No core grammar or API changes.
- Pin the release workflow npm CLI to an OIDC-capable version and check registry version availability before publishing.

## 0.2.0 — condensed core (PR 4)

- Default compact table delimiters and bare identifier string values.
- Cursor-based parser, direct whitespace scanning and numeric conversion.
- Correct table nesting and record prototype/cycle validation.
- Pinned v0.1 same-run benchmarks and identifier-rich fixtures.
- Preserve quoted strings and spaced tables; reject previously accepted excessive table depth.
- No experimental public flags; short headers and adaptive serialization excluded.
- Apache-2.0 licensing, ESM package exports, TypeScript declarations and isolated consumer tests (PR 5).
- Official npm package: @sxl-lang/core; initial publication reported by owner.
- Manual OIDC publishing workflow; registry execution not yet verified.
- Windows smoke-test fix and Node 22/24 Windows CI (PR 6; test-only follow-up after initial publication).

## 0.1 draft — baseline, 2026-12-07

- [PR 1](https://github.com/justinkworkman/structured-exchange-language/pull/1): core grammar, TypeScript parser/serializer, JSON conversion, seeded randomized and malformed-input tests, Node 22/24 CI.
- [PR 2](https://github.com/justinkworkman/structured-exchange-language/pull/2): comparative benchmark harness, 20 synthetic and three repository configuration fixtures, YAML and TOON adapters, two actual tokenizers, gzip, timing, fidelity, locked dependencies and report artifacts.
- Documentation baseline: clarify implemented versus proposed capabilities and preserve measured limitations.

The 0.2.0 release is early-stage; future semantic and intent capabilities are not implemented.
