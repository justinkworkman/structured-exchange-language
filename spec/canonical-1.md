# SXL Canonical Encoding Profile 1

Status: normative profile, approved for inclusion in the SXL Core 0.2 specification. Publication is pending repository integration.

## 1. Scope and conformance

This optional profile defines a unique UTF-8 representation of a Core 0.2 value. It does not change the [core grammar](core.md), ordinary serialization, or the set of valid core documents. A core implementation need not implement this profile. An implementation claiming Profile 1 encoding conformance MUST produce the bytes defined here for every supported core value, subject to explicitly documented resource policies. MUST and MUST NOT express requirements.

The profile identifier is `sxl-core-0.2-canonical-1`. It is external metadata, not a document prefix or grammar feature. Changes to canonical bytes require a distinct profile identifier. No execution, authorization, hashing or signing mechanism is defined.

## 2. Value model

Input is a decoded core value: null, boolean, finite IEEE-754 binary64 number, string, ordered array, or object with unique string keys. Strings and keys are sequences of UTF-16 code units, including unpaired surrogates. Object member order is not significant. Array order is significant. Numbers compare by binary64 value with positive and negative zero distinct. Strings compare by exact code units, without normalization. Objects compare by identical key sets and recursively equal values; arrays compare elementwise.

A source document MUST be parsed under Core 0.2 before encoding; duplicate keys, invalid syntax and nonfinite numbers MUST NOT be repaired or silently accepted. Tables are decoded to arrays of objects. Host-specific values outside the core model are not defined by this profile.

## 3. Encoding algorithm

Recursively encode the value as follows, then encode the resulting text as UTF-8 without BOM or trailing newline. No insignificant whitespace is emitted. The root depth and expanded depth rules of Core 0.2 apply.

* Null and booleans: emit exactly `null`, `true`, or `false`.
* Numbers: emit `-0` for negative zero; otherwise use the base-10 Number::toString algorithm of ECMA-262, 17th edition (2026), for the finite binary64 value. In particular, use lowercase e, explicit plus for positive exponents, no exponent leading zeros, and the algorithm's shortest decimal representation and tie-breaking rules. This is a normative algorithm reference, not a requirement to use JavaScript or a platform formatter. See [ECMA-262 Number::toString](https://262.ecma-international.org/17.0/#sec-numeric-types-number-tostring).
* String values: emit the unquoted string if it matches the entire ASCII identifier grammar and is not a reserved bare value. Otherwise emit the quoted form below.
* Arrays: emit `[`, each encoded element in original order separated by commas, and `]`. Never emit table shorthand.
* Objects: sort keys lexicographically by unsigned UTF-16 code units, with a shorter prefix preceding its extension. Emit `{`, each key and encoded value separated by a colon, members separated by commas, and `}`. Keys matching the entire ASCII identifier grammar are unquoted, including reserved words; all others use the quoted form. Sorting is independent of locale, numeric interpretation and host enumeration order.

### Quoted form

Emit an opening and closing double quote. Within them, escape double quote and backslash as backslash followed by that character. Encode U+0008, U+0009, U+000A, U+000C and U+000D as the two-character escapes b, t, n, f and r respectively, each preceded by backslash. Encode other code units U+0000 through U+001F and every unpaired surrogate as backslash, lowercase u, and exactly four lowercase hexadecimal digits. A high surrogate immediately followed by a low surrogate is emitted as the corresponding Unicode scalar. All other code units are emitted literally, including slash, U+2028 and U+2029. No Unicode normalization or optional escaping is permitted.

## 4. Guarantees and boundaries

For core values within supported resource policies, equal values MUST yield identical canonical bytes, and parsing those bytes MUST recover an equal value. Re-encoding the parsed canonical document MUST yield the same bytes. Canonical encoding is not source-text preservation, compression, schema validation or authentication. Canonical output may be larger than ordinary table-enabled SXL.

Resource limits are implementation policies, not alternate canonical encodings. An implementation exceeding a limit MUST report failure rather than emit a different canonical representation. Host object conversion is outside this profile; adapters MUST document restrictions on values they can represent.

## 5. Examples and verification

| Source | Canonical text |
| --- | --- |
| `{z:1,a:2}` | `{a:2,z:1}` |
| `{"2":2,"10":10}` | `{"10":10,"2":2}` |
| `@table(z,a)[1\|2]` | `[{a:2,z:1}]` |
| `[-0,1e21,1e-6]` | `[-0,1e+21,0.000001]` |

The [portable vectors](../conformance/canonical-profile-1.json) and [cross-SDK verification workflow](../.github/workflows/canonical.yml) provide evidence of conformance. The specification takes precedence over test vectors. Passing finite test suites does not establish correctness for every binary64 value or document.
