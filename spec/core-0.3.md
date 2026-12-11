# SXL Core 0.3

Status: finalized in PR40, with JSON import policy aligned in PR41; released SDKs and verification evidence are listed in [release ownership and evidence](../docs/releasing.md). Core 0.2 remains immutable. MUST and MUST NOT express requirements. This document defines a data language, not execution or authorization.

## Grammar
```ebnf
document = value, EOF ;
value = string | bare-string | number | "true" | "false" | "null" | object | array | table | typed-scalar | typed-array ;
object = "{", [ member, { ",", member } ], "}" ;
member = key, ":", value ;
key = identifier | string ;
array = "[", [ value, { ",", value } ], "]" ;
table = "@table", "(", column, { ",", column }, ")", "[", [ row, { newline, row } ], "]" ;
row = cell, { "|", cell } ;
cell = value | payload ;
identifier = /[A-Za-z_][A-Za-z0-9_]*/ ;
bare-string = identifier - reserved ;
reserved = "true" | "false" | "null" | "NaN" | "Infinity" ;
```
Quoted strings and numbers follow JSON lexical rules. Scan maximal ASCII identifiers before classification: exact true, false and null are typed literals; NaN and Infinity are invalid as bare values; all other identifiers are strings. Case is significant. Other strings require JSON quotes. Keys may use any identifier, including reserved words. ASCII space, tab, CR and LF are ignored except that consecutive table rows require an LF (including CRLF) between them. Duplicate object keys and table columns are errors. Each row must match the column count. Tables decode to arrays of objects. Trailing commas are forbidden. The root value has depth zero; each array element and object member value increases depth by one. Depth greater than 128 is rejected. Table cells increase depth by two, matching the expanded array of records. Ordinary numbers are finite IEEE-754 binary64 values; native numbers are distinct kinds. JSON compatibility applies to the historical subset only. Typed cells are selected by their column declaration, not by inference.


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

Core 0.3 serialization may use inline tags everywhere. Structural mode is enabled by default in the Core serializer and may be explicitly disabled.

For a nonempty scalar array containing one native kind plus optional nulls, construct a typed-array candidate. For a nonempty array of records with identical ordered keys, construct a table candidate; declare a column only when every non-null value has one native kind and at least one non-null value exists. Add `?` only when null occurs. Mixed and all-null columns remain untyped.

retain Core 0.2 ordinary table selection for nonempty arrays of records with identical ordered keys when tables are enabled. Do not compare the table against an expanded array of objects. For scalar arrays, compare the typed array against the ordinary array with inline native tags. For each eligible table column, compare the declaration plus untagged payloads against the same table column with inline native tags. Choose a declaration only for a strictly positive UTF-8 byte saving; ties remain untyped. Decisions are independent per column. Disabling structural mode disables native declarations but does not disable ordinary tables. Disabling tables disables table selection but does not disable typed scalar arrays when structural mode is enabled. The legacy boolean false disables both in the TypeScript API. Resource budgets apply to the selected output and expanded value tree; candidate analysis must not bypass limits.

## Canonical behavior

Canonical Profile 1 continues to reject extended values. The Core 0.3 canonical profile expands typed arrays/tables to ordinary arrays/objects and emits every native scalar with its full canonical inline tag. Structural declarations never affect canonical bytes.

The following canonical scalar spellings are the basis for portable tests:

```sxl
@date("2024-02-29")
@timestamp("2026-12-10T14:30:00Z")
@int(9007199254740993)
@decimal(1.23)
```

The profile identifier is `sxl-core-0.3-canonical-1`; see [its encoding contract](canonical-0.3-1.md). Historical profile 1 remains the default in the TypeScript API; native canonical output requires explicit selection.

## JSON interoperability

Default Core-to-JSON conversion MUST fail on the first native value with a typed conversion error carrying a location. An explicit string-projection mode emits canonical payload strings. Projection is intentionally lossy with respect to native type identity, timestamp source offset and decimal lexical scale. Exact integers and decimals MUST NOT silently become JSON numbers.

JSON-to-Core conversion produces only historical JSON-compatible Core value kinds. Tag-shaped strings or objects are never auto-recognized. JSON import MUST reject isolated UTF-16 surrogate code units in decoded strings and member names, whether literal or escaped; valid surrogate pairs MUST be accepted. Import MUST NOT silently replace malformed Unicode. This adapter policy does not change SXL string parsing or either canonical encoding profile.

## Resource and security rules

Native parsing is data-only and never executes constructors, callbacks, registries, code, network access or resolution.

All existing input/output, depth, node and collection budgets apply. Add `maxExactNumberDigits`, reference default 4096, counting every digit in an integer/decimal payload including zeroes. Validate this option as a nonnegative safe integer. Count lexical digits before BigInt conversion or normalization during parsing. During serialization count digits in the normalized fixed-point payload, excluding sign and decimal point, including the leading zero for fractions; normalized zero counts as one digit. Temporal values consume zero exact-number digits. Check the digit budget before rendering the exact number. Decimal scale is inherently bounded by digit count. Date/timestamp parsing is ASCII-only, locale-independent and timezone-database-independent.

Implementations should avoid quadratic digit accumulation/normalization and include adversarial boundary tests. Resource-policy failure remains distinct from syntax failure.

## API boundary

Core 0.3 uses unified `parse`, `stringify`, `Value`, and resource options. This is a documented pre-1.0 breaking change. Historical readers reject new syntax; current readers accept native and historical Core syntax. Canonical Profile 1 remains the default canonicalization contract in the TypeScript API; the new profile is explicit.

TypeScript should use immutable tagged scalar records, `bigint` for integer/coefficient and integer calendar fields; it MUST NOT use JavaScript `Date` as the timestamp value model. .NET requires an independent typed tree and `BigInteger`; `JsonNode`, `DateTimeOffset` and `System.Decimal` are insufficient as the lossless model. PowerShell exposes explicit wrappers over .NET values and performs no automatic DateTime/decimal coercion.


## Conformance and compatibility

The historical Core 0.2 grammar and value semantics remain supported for previously valid documents. New syntax is not forward-compatible with 0.2 readers. Version selection is external; no version header is introduced. Explicit unsupported versions or profiles must be rejected, not guessed. The [compatibility policy](compatibility.md) applies. Historical fixtures remain unchanged. Independent TypeScript and .NET conformance and cross-platform canonical agreement are release gates; finite fixtures are evidence, not proof.
