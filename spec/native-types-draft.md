# Native Types Draft Contract

Status: **superseded historical draft**. See [Core 0.3](core-0.3.md) and [Core 0.3 canonical profile](canonical-0.3-1.md) for the finalized contract. The text below is retained as decision history, not current requirements.

This document turns the owner-approved PR39 design into a precise implementation contract for review. Native types are first-class features of the next Core revision. Historical Core 0.2 and Canonical Profile 1 remain immutable; published packages are unchanged. The temporary fixture selector `native-types-draft-1` is an implementation-test identifier only and MUST NOT be advertised as a stable SXL contract.

## Scope

The first native-type increment contains four scalar kinds:

- `date`: proleptic Gregorian date, years 0001–9999.
- `timestamp`: absolute instant with nanosecond precision, normalized to UTC.
- `int`: arbitrary-precision signed integer.
- `decimal`: exact finite base-10 rational represented by coefficient and nonnegative scale.

No implicit coercion, arithmetic, user-defined tags, execution hooks, schemas, UUID, binary, duration, time-only, units, references, or custom types are included.

## Inline syntax

```sxl
@date("2024-02-29")
@timestamp("2026-12-10T09:30:00-05:00")
@int(9007199254740993)
@decimal(125.500)
```

Tag names are exact and case-sensitive. ASCII whitespace is allowed around parentheses and payloads, but never inside a date/timestamp token. Date and timestamp payloads are quoted ASCII lexical forms with no escapes. Integer and decimal payloads are unquoted exact-number tokens.

```ebnf
typed-scalar = date | timestamp | integer | decimal ;
date = "@date", "(", date-token, ")" ;
timestamp = "@timestamp", "(", timestamp-token, ")" ;
integer = "@int", "(", integer-token, ")" ;
decimal = "@decimal", "(", decimal-token, ")" ;
integer-token = /-?(0|[1-9][0-9]*)/ ;
decimal-token = /-?(0|[1-9][0-9]*)(\.[0-9]+)?/ ;
```

Unknown tags, extra arguments, nested expressions, exponents, leading plus signs and leading zeroes reject. Inline native scalars may occur wherever Core 0.2 permits values, except object keys.

## Structural declarations

```ebnf
type-name = "date" | "timestamp" | "int" | "decimal" ;
type-decl = type-name, [ "?" ] ;
column = key, [ ":", type-decl ] ;
typed-array = "@array", "(", type-decl, ")", "[", [ payload, { ",", payload } ], "]" ;
```

Examples:

```sxl
@array(decimal?)[12.50,null,18.99]
@table(id:int,installed:date?,cost:decimal,label)[
1|2024-01-15|125.50|Server
2|null|240.75|Switch
]
```

A typed payload uses the declared scalar payload grammar without its inline tag. Nullable declarations additionally accept the exact Core literal `null`. Null is not a distinct typed-null value. Declarations are local encoding metadata and are erased after decoding. Empty typed arrays/tables therefore decode to ordinary empty arrays. All-null table columns remain untyped during serialization.

Typed positions reject quotes, inline tags, nested values, coercion, empty cells and malformed payloads. Duplicate decoded keys reject even when declarations differ. Existing table row-width and duplicate-column rules continue to apply.

## Value semantics

### Date

Lexical form is exactly `YYYY-MM-DD`. Validate the proleptic Gregorian calendar including leap-century rules. Years are 0001–9999. Equality is year/month/day equality. Canonical form preserves the exact valid date.

### Timestamp

Lexical form is `YYYY-MM-DDTHH:mm:ss` with optional 1–9 fractional digits and a required uppercase `Z` or signed `HH:mm` offset. Hours are 00–23; minutes and seconds 00–59. Offset magnitude is at most 14:00. Reject `-00:00`, leap seconds, 24:00, lowercase t/z and missing offsets.

Normalize with integer calendar arithmetic to UTC at nanosecond precision. Reject normalization outside years 0001–9999. Equality is instant equality; original offset is not retained. Canonical output uses `Z`, removes trailing fractional zeroes and omits a zero fraction.

### Integer

Value is a mathematical signed integer. Parse digits directly without binary64. `-0` is accepted and normalizes to `0`. Canonical output is base-10 with no leading zeroes and a minus sign only for negative values. Integer is distinct from Core binary64 even when mathematically equal.

### Decimal

Value is coefficient × 10^(-scale), with arbitrary-precision signed integer coefficient and nonnegative scale. Normalize trailing coefficient zeroes while scale > 0. Any zero normalizes to coefficient 0, scale 0. Equality is mathematical decimal equality, not lexical-scale equality. Canonical output is fixed-point with no exponent or redundant zeroes. Decimal is distinct from integer and Core binary64.

## Ordinary serialization

Core 0.3 candidate serialization may use inline tags everywhere. Structural mode is enabled by default in the Core serializer and may be explicitly disabled.

For a nonempty scalar array containing one native kind plus optional nulls, construct a typed-array candidate. For a nonempty array of records with identical ordered keys, construct a table candidate; declare a column only when every non-null value has one native kind and at least one non-null value exists. Add `?` only when null occurs. Mixed and all-null columns remain untyped.

Proposed reconciliation: retain Core 0.2 ordinary table selection for nonempty arrays of records with identical ordered keys when tables are enabled. Do not compare the table against an expanded array of objects. For scalar arrays, compare the typed array against the ordinary array with inline native tags. For each eligible table column, compare the declaration plus untagged payloads against the same table column with inline native tags. Choose a declaration only for a strictly positive UTF-8 byte saving; ties remain untyped. Decisions are independent per column. Disabling structural mode disables native declarations but does not disable ordinary tables. Disabling tables disables table selection but does not disable typed scalar arrays when structural mode is enabled. The legacy boolean false disables both in the current TypeScript candidate. Resource budgets apply to the selected output and expanded value tree; candidate analysis must not bypass limits.

## Canonical behavior

Canonical Profile 1 continues to reject extended values. A future extended canonical profile expands typed arrays/tables to ordinary arrays/objects and emits every native scalar with its full canonical inline tag. Structural declarations never affect canonical bytes.

The following canonical scalar spellings are the draft basis for portable tests:

```sxl
@date("2024-02-29")
@timestamp("2026-12-10T14:30:00Z")
@int(9007199254740993)
@decimal(1.23)
```

Proposed stable identifiers: Core `0.3` and `sxl-core-0.3-canonical-1`. These are not assigned until explicit owner approval. The temporary selector remains unchanged in code. The historical profile remains the default for the candidate API; explicit selection is required for native canonical output.

## JSON interoperability

Default Core-to-JSON conversion MUST fail on the first native value with a typed conversion error carrying a location. An explicit string-projection mode emits canonical payload strings. Projection is intentionally lossy with respect to native type identity, timestamp source offset and decimal lexical scale. Exact integers and decimals MUST NOT silently become JSON numbers.

JSON-to-Core conversion without an explicit schema produces only Core value kinds. Tag-shaped strings or objects are never auto-recognized.

## Resource and security rules

Native parsing is data-only and never executes constructors, callbacks, registries, code, network access or resolution.

All existing input/output, depth, node and collection budgets apply. Add `maxExactNumberDigits`, draft default 4096, counting every digit in an integer/decimal payload including zeroes. Validate this option as a nonnegative safe integer. Count lexical digits before BigInt conversion or normalization during parsing. During serialization count digits in the normalized fixed-point payload, excluding sign and decimal point, including the leading zero for fractions; normalized zero counts as one digit. Temporal values consume zero exact-number digits. Check the digit budget before rendering the exact number. Decimal scale is inherently bounded by digit count. Date/timestamp parsing is ASCII-only, locale-independent and timezone-database-independent.

Implementations should avoid quadratic digit accumulation/normalization and include adversarial boundary tests. Resource-policy failure remains distinct from syntax failure.

## API boundary

The next Core revision uses unified `parse`, `stringify`, `Value`, and resource options. This is a documented pre-1.0 breaking change. Historical readers reject new syntax; current readers accept native and historical Core syntax. Canonical Profile 1 remains the default canonicalization contract until a new stable profile is approved; the draft selector is explicit.

TypeScript should use immutable tagged scalar records, `bigint` for integer/coefficient and integer calendar fields; it MUST NOT use JavaScript `Date` as the timestamp value model. .NET requires an independent typed tree and `BigInteger`; `JsonNode`, `DateTimeOffset` and `System.Decimal` are insufficient as the lossless model. PowerShell exposes explicit wrappers over .NET values and performs no automatic DateTime/decimal coercion.

## Conformance acceptance

Before release:

1. Core 0.2 and Canonical Profile 1 fixtures remain byte-for-byte unchanged.
2. TypeScript and .NET independently pass the same native-type fixtures.
3. Tests cover leap centuries, year/UTC crossings, nanoseconds, negative zero, large exact numbers, nullable and nonnullable structural positions, empty/all-null collections, mixed kinds, quoted keys, duplicate headers, nested untyped cells, malformed payloads and resource boundaries.
4. Canonical extended bytes agree across supported platforms and SDKs.
5. Historical readers reject new tags; the unified API preserves historical Core value semantics for Core-only input.
6. JSON rejection and explicit string projection are tested.
7. Structural selection is deterministic by UTF-8 bytes.
8. No package is released until the stable contract/profile identifiers and normative text receive owner approval.
