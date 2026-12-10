# SXL CLI

Version 0.3.0 of @sxl-lang/core includes the sxl executable. The published 0.2.0 package does not include it. From a checkout run npm ci and npm run build, then node bin/sxl.mjs --help. For the historical CLI release, install globally with npm install -g @sxl-lang/core@0.3.0 or use npm exec --package=@sxl-lang/core@0.3.0 -- sxl --help.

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

JSON conversion follows the core's JavaScript numeric and duplicate-key semantics; negative zero may be lost when converting to JSON. The CLI bounds raw input and output using SDK default byte limits (16 MiB each, output excluding final newline). It still buffers input and output. It never executes parsed content. Use external resource limits for untrusted large inputs.

Published CLI behavior follows [Core 0.2](../spec/core.md). The Core 0.3 checkout accepts native syntax for validation and formatting; --no-tables disables both table and native structural selection. Native to-json conversion uses the SDK policy: reject by default, or explicitly select lossy canonical payload strings with `--native-as-string`. This flag applies only to to-json and may be combined with --pretty. No canonical encoding CLI option is currently provided.
