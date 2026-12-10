# Native scalar and structural typing — design proposal

Status: proposed, non-normative. PR39 requests review, not implementation or approval of a new language contract. Core 0.2 and Canonical Profile 1 remain unchanged. A future contract identifier is deliberately unassigned.

## Motivation and alternatives

JSON strings preserve dates but do not identify their type; binary64 cannot represent every integer or decimal exactly. Schema-only typing is useful when a schema is shared, but does not make standalone values self-describing. Tagged JSON objects are portable but verbose and can collide with ordinary application objects. CBOR (RFC 8949 sections 3.4.1–3.4.4) provides useful precedent for tagged dates, bignums and decimal fractions; RFC 3339 provides a timestamp reference. SXL proposes explicit textual typed scalars, not CBOR wire compatibility. The offline experiment supports shared structural declarations; see the permanent research baseline below.

## Proposed first increment

Four types: date, timestamp, integer, decimal. Defer UUID (string validation often sufficient), binary (encoding and size policy), duration (calendar vs elapsed ambiguity), time (zone/date context), units, references and custom types. No arithmetic, constructors with side effects, implicit coercion, schema declarations or user-defined tags.

## Grammar sketch

Extend the value production only in a future explicitly selected contract:

```ebnf
typed-scalar = date | timestamp | integer | decimal ;
date = "@date", "(", date-token, ")" ;
timestamp = "@timestamp", "(", timestamp-token, ")" ;
integer = "@int", "(", integer-token, ")" ;
decimal = "@decimal", "(", decimal-token, ")" ;
integer-token = /-?(0|[1-9][0-9]*)/ ;
decimal-token = /-?(0|[1-9][0-9]*)(\.[0-9]+)?/ ;
```

Date and timestamp tokens are double-quoted ASCII lexical forms, no escapes. ASCII whitespace permitted around parentheses and payload, not inside tokens. Match exact case-sensitive tag names, reject unknown tags, extra arguments and nested expressions. No exponent, plus sign or leading zeros for exact numbers. Parse digits directly, never via binary64. Inline typed scalars may appear at root, in arrays, object values and untyped table cells, not as keys. Typed headers declare a type separately. Each counts as one scalar node at its existing depth; payload is not a nested value. Existing untyped @table semantics unchanged.

## Structural typing (proposed)

Declare shared semantics once at the highest applicable structural level. Retain full inline tags for standalone and heterogeneous values; defer abbreviated tags and suffixes. The following additional productions replace the table header production and extend value in the future contract only:

```ebnf
type-name = "date" | "timestamp" | "int" | "decimal" ;
type-decl = type-name, [ "?" ] ;
column = key, [ ":", type-decl ] ;
typed-array = "@array", "(", type-decl, ")", "[", [ payload, { ",", payload } ], "]" ;
```

Payload is context-dependent: for date/timestamp use the exact ASCII content of the inline quoted token without quotes; for int/decimal use the existing exact numeric token. Nullable declarations additionally accept the exact literal null. A typed table uses column instead of key in its header; each typed cell uses its declared payload grammar, and each untyped cell uses ordinary value. ASCII whitespace outside payloads follows core rules; consume the entire payload before its delimiter. No escapes, quotes, inline tags, nested expressions or coercion in typed payload positions. Unknown types, duplicate decoded keys (even with differing declarations), empty cells, missing cells, trailing commas and mismatched row widths reject. No type inference from bare dates or numeric text outside declared contexts.

```sxl
@table(id:int,installed:date?,cost:decimal,label)[
1|2024-01-15|125.50|Server
2|null|240.75|Switch
]
@array(decimal?)[12.50,null,18.99]
```

These are independent document examples. Null is the existing null value, not a typed null. Declarations are encoding metadata, not retained schemas or runtime collection types. Empty typed arrays and empty typed tables decode to ordinary empty arrays; declaration identity is intentionally not preserved. Mixed native kinds or native/core mixtures use ordinary arrays or untyped columns with inline tags; no unions except nullable scalar declarations. Nested collections are allowed only in ordinary value positions, including untyped table cells. Quoted keys use existing JSON escaping, with colon following the complete key. Declarations are local to the collection and do not propagate into nested values. No external schema required.

Expanded depth, nodes and collection budgets apply exactly as for ordinary arrays and expanded tables; header declarations add no decoded nodes but consume input bytes and column limits. Validate header types before reading rows. No fallback after malformed input.

## Deterministic ordinary serialization

Preserve existing Core 0.2 APIs and ordinary output. In the future extended serializer, propose structural mode enabled by default, with explicit disable option. For nonempty arrays of scalars of one native kind (optionally null), consider typed array; for nonempty arrays of records with identical ordered keys, consider table, declaring each column only when its non-null values are all of one native kind and at least one exists. Add ? only when null occurs. All-null columns remain untyped. Mixed columns remain untyped; never coerce. Empty arrays serialize as []. For eligible arrays compare UTF-8 byte lengths of ordinary inline encoding and structural candidate; choose shorter, tie favors ordinary inline encoding. For tables compare ordinary array and table candidate; use typed headers for eligible columns, with untyped cells otherwise. This is a deterministic byte heuristic, not a guarantee of minimum tokens. No tokenizer dependency in SDK. Disabling structural mode emits inline values and ordinary arrays/objects only. Resource failures are explicit, not grounds for bypassing limits; bound candidate construction and test overhead. Canonical encoding ignores this selection and expands all collections to ordinary arrays/objects with full canonical inline tags. Existing canonical profile remains unchanged.

## Value semantics and canonical candidates

Date: proleptic Gregorian calendar, years 0001–9999, exact YYYY-MM-DD; validate leap years and month lengths. No timezone or time-of-day. Equality by year/month/day. Canonical @date("2024-02-29").

Timestamp: absolute UTC instant, input YYYY-MM-DDTHH:mm:ss with optional 1–9 fractional digits, followed by uppercase Z or signed HH:mm offset. Hours 00–23, minutes/seconds 00–59, offsets at most 14:00 in magnitude; reject -00:00 (unknown offset), leap seconds, 24:00, lowercase t/z, missing offset, and UTC normalization outside years 0001–9999. Normalize using integer calendar arithmetic to UTC, nanosecond precision, no host local timezone. Equality by instant, original offset not preserved. Canonical UTC Z, strip trailing fractional zeros and omit fraction if zero. Example @timestamp("2026-12-10T09:30:00-05:00") -> @timestamp("2026-12-10T14:30:00Z"). Deliberate RFC3339 subset, not full RFC3339 compliance.

Integer: mathematical signed integer, arbitrary precision subject to resource policy. Equality by integer value; -0 accepted and normalized to 0. Canonical base10 digits, no leading zeros, minus only for negative values. Distinct from binary64 even when numerically equal.

Decimal: exact finite base10 rational coefficient × 10^(-scale), scale nonnegative integer. Normalize trailing coefficient zeros while scale >0; zero has coefficient 0 and scale 0. Equality by mathematical decimal value, not presentation scale; -0 normalized. Canonical fixed-point decimal with no redundant zeros, no exponent; @decimal(1.2300) -> @decimal(1.23), @decimal(1.0) -> @decimal(1). If accounting precision or significant figures matter, preserve them separately via application schema or data. No implicit rounding, arithmetic or conversion to binary64. Distinct from integer and binary64.

All four types distinct from strings and objects. Recursive equality retains Core 0.2 rules for existing values, including binary64 signed zero. No implicit cross-type equality. A future canonical profile must explicitly cover these types and preserve existing canonical rules for shared values; Profile 1 rejects extended values rather than emitting lossy representations. Canonical candidates above are not normative yet.

## JSON interoperability

Default extended-to-JSON conversion fails on any native value with a typed error and location. Explicit opt-in string projection emits canonical payload strings (UTC timestamps, normalized decimal/integer digits); this preserves payload meaning but loses type identity, original offset and decimal lexical scale. Never silently convert exact numbers to JSON numbers. JSON-to-extended conversion without an explicit schema retains ordinary JSON types. Do not recognize tag-shaped objects or strings automatically.

A future lossless transport envelope may use a recursively tagged representation for every value kind (including ordinary objects and arrays) with an externally selected contract; do not reserve ordinary object keys. Envelope format deferred. No claim of lossless JSON round-trip for string projection.

## SDK architecture

Keep existing Core 0.2 parse/stringify/canonicalize and Value/JsonNode APIs unchanged. Add explicitly selected extended APIs and a portable discriminated value model; exact names deferred. TypeScript: immutable tagged scalar values, BigInt for integer/coefficient, bounded scale and calendar fields, no JS Date for nanosecond timestamps. .NET: independent typed value tree, BigInteger, calendar fields/UTC seconds plus nanoseconds; JsonNode cannot faithfully represent native types; DateTimeOffset has only 100ns ticks, System.Decimal limited precision. PowerShell adapter: explicit wrappers over .NET typed values, no automatic DateTime or decimal coercion, preserve type identity. No parser executes constructors or arbitrary callbacks. Browser/CLI must explicitly select future contract; current defaults remain Core 0.2.

## Resource and security review

Bound input bytes, output bytes, node/depth/collection sizes and typed token length before expensive conversion. Proposed default policy 4096 digits per exact numeric payload (count all digits including zeros), configurable with safe integer validation; decimal scale bounded by digit count. No exponents prevents tiny inputs expanding into enormous fixed-point output. Avoid quadratic digit accumulation or normalization; measure adversarial large inputs. Calendar parsing exact ASCII, no locale or system timezone; reject invalid dates rather than normalize. Unknown tags rejected; no dynamic type registry, code evaluation, network resolution or fallback. Host adapters must reject unsupported values, cycles and unsafe conversion. Version/profile metadata untrusted. No hard memory/CPU guarantee.

## Conformance plan and acceptance

Retain all Core 0.2 fixtures and Profile 1 byte vectors unchanged. New contract-specific fixtures must distinguish type kind and exact payload (not JSON numeric expected values). Independent TS/.NET parsing, ordinary and canonical round trips, byte equality across platforms, PowerShell adapter fidelity, CLI/browser version selection, malformed and resource boundary tests. Include leap centuries, UTC date/year crossings, nanoseconds, negative zero distinctions, very large integers, long decimals, unknown tags, duplicate keys, tables and nested values. Verify old readers reject all new tags and new APIs preserve old semantics when explicitly selected. Test lossless rejection and opt-in projection. Measure representative ITSM/infrastructure payloads, actual tokens, bytes and resource overhead against JSON strings/tagged objects and schema-driven alternatives. No paid experiments required.

## Owner decisions before implementation

Approve or revise: four-type scope; tag syntax; date range and timestamp subset/UTC normalization; arbitrary precision integer and normalized decimal semantics (scale and signed zero not retained); explicit JSON projection only; separate typed API and future contract/profile identifiers. Decide normative contract and fixture format before implementation. PR40 may be split across SDKs; no release until independent conformance and explicit authorization.

## Token efficiency design gate — measured

See [permanent research baseline](../native-types-experiment-2026-12-10.md). Full-tag tables erased the savings against ordinary JSON strings; typed columns achieved 25.83% pooled token savings on both reference tokenizers at 1000 records/domain, and all five synthetic domains exceeded 20%. Compact positional typed JSON was competitive. Typed arrays added only 12 tokens across 4000 values compared with JSON strings. This supports readable inline tags plus structural typing, not universal superiority or verified fidelity.

Retain unchanged untyped syntax and require exact semantic fidelity, deterministic parsing and cross-SDK conformance. Add fixtures for nullable/nonnullable positions, empty/all-null collections, mixed kinds, quoted keys, duplicate headers, nested untyped cells, malformed payloads, resource limits, canonical equivalence across inline/structural forms and deterministic byte selection. Test small/heterogeneous workloads and real ITSM/infrastructure data before broad claims. No paid model calls. Owner approval required for all proposed semantics, including nullable syntax, declaration erasure and byte heuristic.
