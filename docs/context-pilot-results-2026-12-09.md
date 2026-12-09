# Large-context pilot — 2026-12-09

[Run](https://github.com/sxl-lang/sxl/actions/runs/48381242472) · [Artifact](https://github.com/sxl-lang/sxl/actions/runs/48381242472/artifacts/16323666795). Archive SHA-256 checked against GitHub; report and suite inspected. Permanent aggregate: benchmarks/results/context-pilot-2026-12-09.json. Original archive expires March 9, 2027.

36 completed requests, all finish reason stop, $0.41622535 excluding earlier failed runs. Two models, one synthetic tickets schema, seed 42, one repetition, requested low reasoning and 8192 output tokens. Reference tokenizer o200k_base, not provider-specific budgets. Strict scoring is the original report; diagnostic content scoring parses after removing one enclosing JSON Markdown fence, with no repair. All 18 Gemini answers were fenced.

| Reference budget | JSON records | SXL | TOON |
|---:|---:|---:|---:|
|4096|116|194|177|
|16384|472|794|724|
|32768|946|1565|1431|

SXL capacity gain over JSON 65.4–68.2%; over TOON 9.4–9.7%. Not a universal context-window claim.

| Model | JSON strict/content | SXL strict/content | TOON strict/content |
|---|---:|---:|---:|
| GPT-5 Mini |2/2|4/4|3/3|
| Gemini 3.8 Flash |0/6|0/4|0/4|
| Total (12 each) |2/8|4/8|3/7|

Each model has six tasks per format. Equal-information input totals: GPT-5 Mini JSON 53227, SXL 31790, TOON 34855; Gemini JSON 65892, SXL 46001, TOON 46001. SXL saves 40.3% and 30.2% respectively against JSON. Gemini capacity prompts exceed reference budgets substantially. Fixed order and repeated JSON prompts create cache discounts; cost per correct answer is not established. Capacity and equal-information trials are not independent replicates. Counting and relationship errors remain. Content accuracy tie does not establish equivalence within two percentage points. No further paid run required for this checkpoint.

The retained aggregate is a transcription of inspected source rows, not a full archive or independent reproduction. Future evaluation should randomize order, control caching, use provider-specific token counts, representative workloads and repeated trials.
