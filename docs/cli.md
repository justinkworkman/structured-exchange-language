# SXL CLI

Version 0.3.0 of @sxl-lang/core includes the sxl executable. The published 0.2.0 package does not include it. From a checkout run npm ci and npm run build, then node bin/sxl.mjs --help. After v0.3.0 is published, install globally with npm install -g @sxl-lang/core@0.3.0 or use npm exec --package=@sxl-lang/core@0.3.0 -- sxl --help.

```sh
sxl validate data.sxl
sxl format data.sxl
sxl format data.sxl --no-tables
sxl from-json data.json > data.sxl
sxl to-json data.sxl --pretty
sxl from-json data.json | sxl to-json
```

Input is a single UTF-8 file or stdin (omit the filename or use -). One leading BOM is accepted. Invalid UTF-8 is rejected. Use -- before a filename starting with a dash. Validation is silent on success; other commands emit one document followed by a newline. Format uses the compact reference serializer, not a human-indented SXL style or canonical encoding. --no-tables applies to format and from-json; --pretty applies only to to-json. --help and --version report usage and installed package version.

Exit codes: 0 success, 1 invalid input or I/O failure, 2 usage error. Errors go to stderr. SXL parser errors include source, one-based line and UTF-16 column derived from the parser offset; JSON errors use native Node diagnostics. Locations identify parser detection points, not necessarily the exact offending character. No in-place writes. Do not redirect output to the same input file because the shell may truncate it before the CLI runs.

JSON conversion follows the core's JavaScript numeric and duplicate-key semantics; negative zero may be lost when converting to JSON. The CLI buffers entire inputs and outputs and does not impose a separate size limit. It never executes parsed content. Use external resource limits for untrusted large inputs.

No grammar or library API changes. See [core specification](../spec/core.md).
