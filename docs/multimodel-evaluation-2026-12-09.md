# Multi-model evaluation — 2026-12-09

Source: [GitHub Actions run 48326090383](https://github.com/sxl-lang/sxl/actions/runs/48326090383), [artifact 16305709093](https://github.com/sxl-lang/sxl/actions/runs/48326090383/artifacts/16305709093). The archive SHA-256 was checked against GitHub metadata. The machine-readable aggregate is [multimodel-2026-12-09.json](../benchmarks/results/multimodel-2026-12-09.json). It was transcribed from sums of all 27 scored reports, not independently rescored from raw model outputs. The artifact expires March 9, 2027; retain an external copy for full reproduction.

## Method

Three exact requested model IDs, three instruction profiles (minimal, task-aware, exchange), three repetitions, three formats, eleven tasks per format (seven comprehension and four generation). Seed 42; 891 completed requests, 27 cells, $1.5714748 reported cost. Promptfoo 0.127.0, final content only, caching disabled in configuration, sequential execution. See the evaluation commit and suite hash in the aggregate. Strict exact scoring requires valid requested syntax and semantic equality. Diagnostic content scoring additionally allows removal of a single Markdown fence; it does not repair syntax or values.

## Results

| Model | Format | Strict exact /99 | Content exact /99 | Input | Completion | USD |
|---|---|---:|---:|---:|---:|---:|
| GPT-5 Mini | JSON | 99 | 99 | 49500 | 44771 | .097309 |
| GPT-5 Mini | SXL | 98 | 98 | 38085 | 59808 | .12821565 |
| GPT-5 Mini | TOON | 80 | 80 | 37131 | 61800 | .13196115 |
| Haiku 4.5 | JSON | 36 | 87 | 52824 | 25017 | .177909 |
| Haiku 4.5 | SXL | 45 | 84 | 40194 | 12057 | .100479 |
| Haiku 4.5 | TOON | 24 | 66 | 38595 | 13302 | .105105 |
| Gemini 3.8 Flash | JSON | 98 | 98 | 53586 | 55811 | .24948075 |
| Gemini 3.8 Flash | SXL | 99 | 99 | 42576 | 54386 | .2358795 |
| Gemini 3.8 Flash | TOON | 92 | 92 | 41331 | 83770 | .34513575 |

| Format | Strict exact /297 | Content exact /297 | Total tokens | USD |
|---|---:|---:|---:|---:|
| JSON | 233 | 284 | 281509 | .52469875 |
| SXL | 242 | 281 | 247106 | .46457415 |
| TOON | 196 | 238 | 275929 | .5822019 |

SXL consumed 12.2% fewer total tokens and cost 11.5% less than JSON in aggregate, including failed answers. GPT-5 Mini was an unfavorable comparison: SXL consumed more total tokens and cost more than JSON. Gemini achieved perfect strict SXL accuracy with lower aggregate tokens and cost. Haiku frequently wrapped output in Markdown; allowing a single fence improves diagnostic scores substantially. JSON has slightly higher aggregate diagnostic accuracy. These observations do not establish universal superiority or cost per successful task.

## Limitations

Only eleven underlying tasks per format, not 891 distinct problems. Provider routing and sampling were not fully controlled. Haiku's three repetitions within each profile have identical summary counts, token totals and costs; independence is not established, and raw metadata needs further investigation before treating repetitions as independent evidence. No significance claims. Aggregate totals weight this particular corpus and model mix; they are not general workload forecasts. The published snapshot contains aggregate data only, not raw responses or per-trial records. CI checks arithmetic consistency, not authenticity or independent rescoring. No new paid requests were made.
