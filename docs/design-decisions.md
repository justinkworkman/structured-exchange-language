# Design decisions

- **JSON-compatible core first:** minimize interoperability friction; extended native types are deferred.
- **Explicit table shorthand:** reduce repeated keys while retaining deterministic expansion into records.
- **Evidence over syntax preference:** compare minified JSON, YAML and TOON with raw and compressed bytes, real tokenizers, timings and fidelity.
- **Locked benchmark dependencies:** use npm ci in CI and retain reports; record environment and fixture revision.
- **Adaptive serialization remains experimental:** raw byte minimization is not equivalent to token or gzip minimization and costs extra serialization work.
- **Authority is external:** parsing is never execution or authorization.
- **Specification is authoritative:** repository documentation distinguishes implemented features from proposals. Project knowledge snapshots are derivative.

Future syntax decisions require measured benefits, compatibility tests and explicit grammar rules.
