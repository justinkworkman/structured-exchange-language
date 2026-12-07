# Changelog

## 0.2.0 — condensed core (PR 4)

- Default compact table delimiters and bare identifier string values.
- Cursor-based parser, direct whitespace scanning and numeric conversion.
- Correct table nesting and record prototype/cycle validation.
- Pinned v0.1 same-run benchmarks and identifier-rich fixtures.
- Preserve quoted strings and spaced tables; reject previously accepted excessive table depth.
- No experimental public flags; short headers and adaptive serialization excluded.
- Package remains private until distribution readiness.

## 0.1 draft — baseline, 2026-12-07

- [PR 1](https://github.com/justinkworkman/structured-exchange-language/pull/1): core grammar, TypeScript parser/serializer, JSON conversion, seeded randomized and malformed-input tests, Node 22/24 CI.
- [PR 2](https://github.com/justinkworkman/structured-exchange-language/pull/2): comparative benchmark harness, 20 synthetic and three repository configuration fixtures, YAML and TOON adapters, two actual tokenizers, gzip, timing, fidelity, locked dependencies and report artifacts.
- Documentation baseline: clarify implemented versus proposed capabilities and preserve measured limitations.

No stable release or new syntax is implied by this changelog.
