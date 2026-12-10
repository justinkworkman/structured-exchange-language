# Architecture

## Implemented data layer
src/index.ts implements recursive descent parsing and serialization for JSON-compatible values, identifier keys, bare strings and compact tables. Tables expand into arrays of records. The serializer selects tables for homogeneous records with identical ordered keys; callers can disable tables. Numbers are finite IEEE-754 values. JSON adapters follow JavaScript semantics.

## Evaluation
benchmarks/datasets.mjs defines deterministic synthetic and actual configuration fixtures; compare.mjs measures UTF-8 bytes, gzip, actual tokens, timing and fidelity. Pinned v0.1 and final v0.2 are compared in the same process; adaptive byte selection and short headers were rejected for core. CI runs Node 22/24 and an extended Node 24 job with locked dependencies.

## Future layers
Semantic identity, references, units and provenance are separate from data. Intent and state operations are declarative and require independent validation, authorization, execution and audit.

## Known risks
Table depth accounting and record prototype checks were corrected in 0.2. Cursor scanning reduces allocation overhead. Resource exhaustion remains a concern. Configurable resource budgets are implemented; no execution engine is implemented. Do not treat the draft as hardened for hostile production inputs.

## Core 0.3 candidate

`src/native-scalars.ts` provides immutable branded native values, exact bigint coefficients and integer calendar fields. `src/index.ts` uses a unified parser and serializer, local typed declarations, strict JSON conversion and explicit canonical profiles. The historical profile remains default. The language contract is defined in spec/core-0.3.md, not by TypeScript internals. Independent .NET conformance is pending. Repository separation is proposed, not yet implemented.
