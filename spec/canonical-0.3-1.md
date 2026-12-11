# SXL Core 0.3 Canonical Encoding Profile 1

Status: finalized in PR40; independent TypeScript/.NET interoperability and PowerShell adapter verification completed for the released SDKs. See [release evidence](../docs/releasing.md).

Identifier: `sxl-core-0.3-canonical-1`. This optional profile applies to [Core 0.3](core-0.3.md). It does not alter the historical [Core 0.2 profile](canonical-1.md).

## Encoding

Parse source documents under Core 0.3. Apply the historical profile's value equality, key ordering, quoting, binary64 formatting, UTF-8 encoding and recursive array/object rules unchanged to historical value kinds. Extend recursive encoding with the following native scalar rules:

* Date: emit `@date("YYYY-MM-DD")`.
* Timestamp: emit `@timestamp("YYYY-MM-DDTHH:mm:ss[.fraction]Z")`, where brackets denote optional syntax, not literal characters. Normalize to UTC, omit zero fractions and strip trailing fractional zeroes.
* Integer: emit `@int(n)`, with normalized base-10 integer payload.
* Decimal: emit `@decimal(n)`, with normalized fixed-point decimal payload, no exponent, no redundant trailing fractional zeroes, and a leading zero for magnitudes below one.

All native payloads are ASCII. No insignificant whitespace, BOM or trailing newline is emitted. Typed arrays and tables are expanded into ordinary arrays and objects; no structural declarations are emitted. Native kinds are distinct from each other and from historical kinds. Native equality follows Core 0.3 normalized value semantics.

Equal values MUST produce identical bytes. Parsing canonical bytes under Core 0.3 MUST recover an equal value, and re-encoding MUST reproduce the bytes. Resource-policy failure MUST NOT select an alternative encoding. Historical-only values have identical canonical bytes under both profiles; profile identifiers remain distinct. Explicit unsupported profile identifiers MUST be rejected.

## Examples

| Source | Canonical text |
| --- | --- |
| `@decimal(1.2300)` | `@decimal(1.23)` |
| `@int(-0)` | `@int(0)` |
| `@timestamp("2026-12-10T09:30:00-05:00")` | `@timestamp("2026-12-10T14:30:00Z")` |
| `@array(int?)[1,null,2]` | `[@int(1),null,@int(2)]` |

Independent SDK verification is required before release. This profile does not define hashing, signatures, authorization or execution.
