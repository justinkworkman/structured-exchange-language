# Architecture

## Implemented data layer
src/index.ts implements recursive descent parsing and serialization for JSON-compatible values, identifier keys and tables. Tables expand into arrays of records. The serializer selects tables for homogeneous records with identical ordered keys; callers can disable tables. Numbers are finite IEEE-754 values. JSON adapters follow JavaScript semantics.

## Evaluation
benchmarks/datasets.mjs defines deterministic synthetic and actual configuration fixtures; compare.mjs measures UTF-8 bytes, gzip, actual tokens, timing and fidelity. Adaptive byte selection is benchmark-only. CI runs Node 22/24 and an extended Node 24 job with locked dependencies.

## Future layers
Semantic identity, references, units and provenance are separate from data. Intent and state operations are declarative and require independent validation, authorization, execution and audit.

## Known risks
Review depth accounting for table cells, serializer validation of record prototypes, resource exhaustion and parser allocation overhead. No general resource budget or execution engine is implemented. Do not treat the draft as hardened for hostile production inputs.
