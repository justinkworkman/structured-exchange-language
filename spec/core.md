# SXL 0.2 core
This JSON-compatible core uses JSON scalar literals, arrays and objects, with unquoted ASCII identifier keys and string values and a table shorthand. No execution semantics are defined.

## Grammar
```ebnf
document = value, EOF ;
value = string | bare-string | number | "true" | "false" | "null" | object | array | table ;
object = "{", [ member, { ",", member } ], "}" ;
member = key, ":", value ;
key = identifier | string ;
array = "[", [ value, { ",", value } ], "]" ;
table = "@table", "(", key, { ",", key }, ")", "[", [ row, { newline, row } ], "]" ;
row = value, { "|", value } ;
identifier = /[A-Za-z_][A-Za-z0-9_]*/ ;
bare-string = identifier - reserved ;
reserved = "true" | "false" | "null" | "NaN" | "Infinity" ;
```
Quoted strings and numbers follow JSON lexical rules. Scan maximal ASCII identifiers before classification: exact true, false and null are typed literals; NaN and Infinity are invalid as bare values; all other identifiers are strings. Case is significant. Other strings require JSON quotes. Keys may use any identifier, including reserved words. ASCII space, tab, CR and LF are ignored except that consecutive table rows require an LF (including CRLF) between them. Duplicate object keys and table columns are errors. Each row must match the column count. Tables decode to arrays of objects. Trailing commas are forbidden. The root value has depth zero; each array element and object member value increases depth by one. Depth greater than 128 is rejected. Table cells increase depth by two, matching the expanded array of records. The reference implementation uses IEEE-754 finite numbers; arbitrary precision is deferred. JSON compatibility is semantic, not byte-for-byte. Dates remain strings until an extended type system is defined.

Example:
```sxl
{customers:@table(id,name,active)[
101|Alice|true
102|"Jane Doe"|false
]}
```
The serializer emits ordinary objects and arrays, or tables for nonempty homogeneous arrays of records with identical ordered keys. The serializer emits bare strings where allowed and uses compact pipe delimiters. The reader accepts legacy spaced delimiters and quoted strings. The depth correction may reject v0.1 inputs that previously bypassed the expanded-depth limit. No comments, references, schema declarations or operations in this version.

API: parse(text), stringify(value, tables = true), fromJSON(text), toJSON(text). No feature flags are required. The abbreviated @() header is not supported.

## Conformance
The [portable core 0.2 corpus](../conformance/core-0.2.json) supplies valid and invalid examples and semantic expected values. See its [runner contract](../conformance/README.md). This specification takes precedence over the corpus. Passing the corpus is necessary evidence, not sufficient proof of full conformance.

## Optional canonical encoding
[Canonical Encoding Profile 1](canonical-1.md) defines deterministic bytes for core values. It is optional and does not change core syntax or ordinary serialization.

## Compatibility and versioning

See the [compatibility and versioning policy](compatibility.md). Core 0.2 syntax and decoded values are unchanged.
