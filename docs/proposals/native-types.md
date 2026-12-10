# Native scalar types — design proposal

Status: proposed, non-normative. PR39 requests review, not implementation or approval of a new language contract. Core 0.2 and Canonical Profile 1 remain unchanged. A future contract identifier is deliberately unassigned.

## Motivation and alternatives

JSON strings preserve dates but do not identify their type; binary64 cannot represent every integer or decimal exactly. Schema-only typing is useful when a schema is shared, but does not make standalone values self-describing. Tagged JSON objects are portable but verbose and can collide with ordinary application objects. CBOR (RFC 8949 sections 3.4.1–3.4.4) provides useful precedent for tagged dates, bignums and decimal fractions; RFC 3339 provides a timestamp reference. SXL proposes explicit textual typed scalars, not CBOR wire compatibility. No comparative efficiency claim is made before measurement.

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

Date and timestamp tokens are double-quoted ASCII lexical forms, no escapes. ASCII whitespace permitted around parentheses and payload, not inside tokens. Match exact case-sensitive tag names, reject unknown tags, extra arguments and nested expressions. No exponent, plus sign or leading zeros for exact numbers. Parse digits directly, never via binary64. Typed scalars may appear at root, in arrays, object values and table cells, not as keys or table headers. Each counts as one scalar node at its existing depth; payload is not a nested value. Existing @table semantics unchanged.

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

## Token efficiency design gate (pending experiment)

Do not approve the inline grammar in isolation. Compare full tags, abbreviated tags (@d, @ts, @i, @n), prefixed date/time literals and numeric suffixes, typed table headers (key:type), and homogeneous @array(type) collections. Typed columns/arrays amortize type declarations and are candidate syntax only. They must decode to identical typed values without implicit coercion outside explicitly typed contexts. Nullability, mixed types, nested collections, escaping, empty collections and fallback behavior need separate design before approval.

Run npm ci, npm run build, node benchmarks/native-types.mjs. The dedicated workflow retains JSON results for both cl100k_base and o200k_base using pinned js-tiktoken. Five deterministic synthetic domain-shaped record sets and four homogeneous array kinds, sizes 1/5/20/100/1000. Compare ordinary JSON string projection, per-value tagged JSON, compact schema-aware positional JSON and Core 0.2 projection. Report bytes and token counts by domain, size and variant, including unfavorable cases. JSON string projection lacks type identity; tagged and positional JSON assume an agreed decoding convention. No prompt/schema framing or model accuracy measured. Candidate renderings are not parsers; identity is intended, not verified. Existing Core projection round trips are checked. No paid model calls.

Provisional gate: unchanged untyped syntax, at least 20% fewer tokens than ordinary JSON on representative typed tabular workloads (report each tokenizer/domain, not only pooled totals), exact semantic fidelity once implemented, deterministic grammar. Synthetic results alone cannot establish representative real-world performance. Reassess syntax and targets after measurement; do not merge as normative approval.
