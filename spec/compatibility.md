# SXL compatibility and versioning

Status: merged normative policy (PR38); Core 0.3 alignment in subsequent merged changes. This policy introduces no new document syntax.

## 1. Identifiers

Core specification versions identify immutable language contracts. The historical identifier is `0.2`; the new Core 0.3 contract uses `0.3`. SDK package versions, conformance fixture format versions and canonical profile identifiers are independent. Do not infer language support from a package version or compare version strings as floating-point numbers.

An implementation MUST declare the exact core versions and optional profiles it supports. Support for one version does not imply support for another. A profile identifier identifies a separately specified contract, including its applicable core version. The historical profile retains `sxl-core-0.2-canonical-1`; Core 0.3 defines `sxl-core-0.3-canonical-1`.

## 2. Documents and external context

Core 0.2 and 0.3 documents contain a single value and no version header. This policy does not reserve object keys, add directives, define an envelope or change the grammar. Existing APIs documented as Core 0.2 continue to interpret unversioned inputs under Core 0.2. Other APIs MUST document their default version or require explicit selection.

Applications exchanging documents across version boundaries SHOULD explicitly agree on the core version and required profiles through external context. This may be an API contract, configuration, transport metadata or prior negotiation. This policy defines no transport header, media type, negotiation wire format or in-document metadata syntax.

If explicit version or required profile information is supplied, a receiver MUST reject unsupported identifiers before interpreting the document under a different contract. Conflicting declarations MUST be rejected rather than resolved by guessing. An absent profile declaration does not require optional capabilities. A receiver MUST NOT infer a version or profile from successful parsing, object keys or the appearance of canonical text.

## 3. Compatibility and evolution

A compatible revision preserves the meaning of every previously valid document in the affected contract. Acceptance of additional syntax may be backward-compatible for new readers but is not forward-compatible for old readers. Changes to accepted syntax, rejection rules, decoded values or normative limits require a distinct core version; corrections to implementation defects do not change the contract. Editorial clarifications may retain the identifier only if they do not change requirements. Ambiguous normative changes require explicit compatibility review.

New optional profiles MUST identify their applicable core version and requirements. Profiles MUST NOT silently redefine the core value model or grammar. Extensions that require new syntax or value kinds need a separately identified language contract. No extension mechanism is defined here.

Unknown syntax MUST be rejected under the selected grammar. Ordinary object members are data, not extension declarations; a core parser MUST NOT reject or discard them merely because their names resemble metadata. Application-level schema validation is separate.

## 4. Canonical stability

Canonical Profile 1 retains its existing byte contract and value equality rules. Any change to canonical bytes requires a distinct profile identifier. Ordinary serialization need not produce canonical bytes. A core reader may parse canonical text without implementing canonical encoding or verification. Successful parsing is not evidence of canonicality.

## 5. Migration and resource policies

Migration between language versions is explicit. A migration tool MUST identify source and target contracts, validate input and output under their respective contracts, and report unsupported or lossy conversions rather than silently dropping information. Lossy conversion requires explicit application authorization. No migration API or algorithm is mandated by this policy.

Implementation resource limits and host conversion restrictions MUST be documented separately from language validity. Exceeding a resource policy is not evidence of unsupported syntax or a different language version. Implementations MUST NOT bypass limits through automatic fallback to another version or profile.

## 6. Security and verification

Version and profile declarations are untrusted metadata, not authorization. Applications requiring a specific contract MUST enforce it independently of sender claims. Do not downgrade to an older contract after failure. Parsing, validation, authorization and execution remain separate.

Compatibility claims require tests of existing valid and invalid documents, semantic fidelity and applicable profile guarantees. New contracts require version-specific fixtures and explicit compatibility notes. Finite conformance suites are evidence, not proof of exhaustive compatibility.

## 7. Deferred decisions

Core 0.3 defines native types; schemas, semantic references, state and intent remain future work. In-document version declarations, media types, negotiation protocols, capability APIs and extension syntax require separate proposals. This policy does not promise that all future versions will be mutually compatible.
