# Resource policies (TypeScript SDK)

Core 0.2 grammar is unchanged. parse(text, {limits}) and stringify(value, {tables, limits}) accept optional nonnegative safe integer overrides; stringify(value, false) remains supported. ResourceLimitError extends RangeError and exposes limit. The normative depth ceiling remains 128.

Defaults: input/output 16 MiB UTF-8 each, depth 128, one million expanded value nodes, 1,048,576 UTF-16 code units per decoded string or key, 100,000 array elements/table rows, 10,000 object members, 1,024 table columns. Table rows count as object nodes and cells count as values. Keys do not count as nodes. UTF-8 counts lone surrogates as replacement characters. Limits apply to selected table representation; disable tables to avoid table-specific constraints.

These are implementation policies, not grammar restrictions. Large formerly accepted documents may require overrides. JSON adapters use default SXL limits but native JSON.parse/JSON.stringify are not independently budgeted. CLI input is buffered before parsing. Regex matching, decoded string allocation, object key enumeration, table eligibility scans and final output joining may allocate before checks. This is not a sandbox for hostile JavaScript objects, getters or proxies. No hard memory or CPU guarantee. Independent SDK parity and performance comparison remain follow-up work.
