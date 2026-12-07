# Competitive landscape

JSON offers interoperability and fast native parsing. YAML emphasizes human-readable documents. TOON targets token efficiency and won the uniform-record fixture in historical run 6. Final SXL 0.2 run 26 used fewer cl100k_base tokens than JSON and TOON on all six largest synthetic fixtures and parsed those fixtures faster than TOON. Native JSON remained faster. Historical real configuration fixtures include a counterexample to universal token savings. See [measured results](benchmark-methodology.md).

TOML, XML, MessagePack, CBOR and Protocol Buffers remain relevant alternatives; no comparative measurements are claimed here. JSON-LD addresses semantics, GraphQL declarative retrieval, and patch protocols incremental changes. These are capability comparisons, not proof of superiority.

SXL's proposed differentiation is a separable data, semantic and intent architecture. Only the core data layer is implemented. LLM comprehension, generation, memory and broader real-world benchmarks remain open research.
