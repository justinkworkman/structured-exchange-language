# SXL 0.1 draft
This experimental JSON-compatible core uses JSON scalar literals, arrays and objects, with unquoted ASCII identifier keys and a table shorthand. No execution semantics are defined.

## Grammar
```ebnf
document = value, EOF ;
value = string | number | "true" | "false" | "null" | object | array | table ;
object = "{", [ member, { ",", member } ], "}" ;
member = key, ":", value ;
key = identifier | string ;
array = "[", [ value, { ",", value } ], "]" ;
table = "@table", "(", key, { ",", key }, ")", "[", [ row, { newline, row } ], "]" ;
row = value, { "|", value } ;
identifier = /[A-Za-z_][A-Za-z0-9_]*/ ;
```
Strings and numbers follow JSON lexical rules. ASCII whitespace is ignored except that consecutive table rows require a newline between them. Duplicate object keys and table columns are errors. Each row must match the column count. Tables decode to arrays of objects. Trailing commas are forbidden. The root value has depth zero; each array element and object member value increases depth by one. Depth greater than 128 is rejected. Table cells increase depth by two, matching the expanded array of records. The reference implementation uses IEEE-754 finite numbers; arbitrary precision is deferred. JSON compatibility is semantic, not byte-for-byte. Dates remain strings until an extended type system is defined.

Example:
```sxl
{customers:@table(id,name,active)[
101 | "John Smith" | true
102 | "Jane Doe" | false
]}
```
The serializer emits ordinary objects and arrays, or tables for nonempty homogeneous arrays of records with identical ordered keys. No comments, references, schema declarations or operations in this draft.
