# Roadmap

## Completed baseline
- Core 0.1 draft and reference implementation (PR 1).
- Comparative benchmark infrastructure (PR 2).

## Next: 0.2 condensed core
Evaluate compact delimiters, unambiguous bare strings, table headers, adaptive selection and parser performance independently. Preserve existing valid documents, deterministic grammar and fidelity. Target matching TOON on uniform fixtures and improving parser speed by 25%; these are research targets, not guarantees. Correct nesting-limit inconsistencies and test hostile inputs. Before merge, ratify retained syntax as the default 0.2 grammar and serializer, remove experimental public flags and discard unsuccessful candidates. Require measured parsing gains against the 0.1 implementation in the same environment, with 25% as the target. Keep valid 0.1 documents readable. Preserve historical benchmark variants as benchmark-only controls.

## Subsequent milestones
- Developer CLI, playground, documentation and SDKs.
- Native types, schemas, references, relationships and provenance.
- Versioned differential updates, conflict detection and declarative intent with execution constraints.

Expand benchmarks to diverse real data, additional formats, memory and LLM comprehension/generation. Advance features only with evidence. Basic serialization must not require semantic or intent layers.
