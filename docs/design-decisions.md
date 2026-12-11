# Design decisions

- **JSON-compatible core first:** minimize interoperability friction; extended native types were deferred in the historical Core 0.2 baseline. Superseded for Core 0.3 by the approved native-type design and implementation (PR39–41): date, timestamp, exact integer and decimal, with explicit typed arrays/columns. Historical semantics remain unchanged.
- **Explicit table shorthand:** reduce repeated keys while retaining deterministic expansion into records.
- **Evidence over syntax preference:** compare minified JSON, YAML and TOON with raw and compressed bytes, real tokenizers, timings and fidelity.
- **Locked benchmark dependencies:** use npm ci in CI and retain reports; record environment and fixture revision.
- **Adaptive serialization excluded from core:** raw byte minimization is not equivalent to token or gzip minimization and costs extra serialization work.
- **Authority is external:** parsing is never execution or authorization.
- **Specification is authoritative:** repository documentation distinguishes implemented features from proposals. Project knowledge snapshots are derivative.

- **Condensed core:** adopt compact delimiters and ASCII bare strings; retain @table header. Reject abbreviated headers because savings are negligible. Cursor scanning improves parsing without changing value semantics.

Future syntax decisions require measured benefits, compatibility tests and explicit grammar rules.
