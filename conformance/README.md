# SXL core conformance

The UTF-8 JSON file [core-0.2.json](core-0.2.json) is a language-independent test corpus for [SXL core 0.2](../spec/core.md), independent of SDK package versions. The specification takes precedence over fixtures if they disagree.

## Format version 1

The root object contains formatVersion (integer 1), specVersion (string "0.2"), valid (array) and invalid (array). Every case has a unique stable string id and an sxl string containing the exact document to test. Do not trim, normalize Unicode, or change line endings before parsing.

Valid cases also have a value field containing the expected decoded JSON-compatible value. The optional negativeZero boolean, when true, requires the root numeric value to be negative zero rather than positive zero. JSON itself cannot reliably transport that distinction across implementations, so the marker is separate.

Compare recursively: object member order is irrelevant, array order matters, strings are exact, booleans are distinct from numbers, and numbers use finite IEEE-754 binary64 semantics. The negative-zero marker applies only to the root scalar. Invalid cases must be rejected; error text, exception classes and offsets are implementation-specific.

## Running against another implementation

1. Load the corpus using a JSON reader supporting binary64 and at least 128 nested arrays.
2. Parse every valid sxl string and compare with its expected value.
3. Serialize the parsed value and parse the result; compare again. Exact output spelling is not required for semantic conformance.
4. Reject every invalid sxl string.
5. Report spec version, implementation version, case IDs and pass/fail counts.

The TypeScript adapter additionally tests JSON conversion and serialization with tables enabled and disabled. JSON conversion does not preserve negative zero in the reference implementation.

Run the reference adapter with npm ci followed by npm test, or npm run build followed by node --test test/conformance.test.mjs.

The corpus is a baseline, not exhaustive proof of correctness or security. It does not require a particular API, runtime, error class, serializer formatting or implementation language. Existing fixture IDs should remain stable; add regression cases when defects are found. Version incompatible corpus format changes separately from language revisions. The fixtures are covered by the repository Apache-2.0 license.

See the [compatibility policy](../spec/compatibility.md). Fixture format versions and language versions are independent; a new language contract needs its own identified fixtures.

## Core 0.3 native fixtures

`core-0.3.json` supplements the unchanged historical Core 0.2 fixtures. Its contract is `0.3`, format `sxl-core-0.3-fixtures-1`, and canonicalProfile `sxl-core-0.3-canonical-1`. Parse every valid source, compare canonical text exactly, reparse canonical text and verify semantic equality, and round-trip ordinary serialization. Reject every invalid source as syntax failure. `native:false` identifies decoded historical-only values; historical canonical encoding must accept these and produce the same bytes. Other valid cases contain native values and historical canonical encoding must reject them. The optional kind, expandedKinds and rows fields describe decoded shape. The draft fixture file is retained for historical research, not as a stable contract. Independent SDK runners must implement these checks without invoking the TypeScript parser.
