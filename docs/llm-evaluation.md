# LLM evaluation protocol (pilot)

This is a provider-neutral pilot protocol with a measured historical baseline below. The suite has 11 tasks crossed with JSON, SXL and TOON (33 trials per repeat). Seven comprehension tasks use common JSON answers; four generation tasks use the target format. Sizes are 5, 20 and 100 records plus nested/Unicode edge cases. Expected values are generated deterministically, not judged by another model.

Run npm ci and npm run build, then:

    node benchmarks/llm.mjs export prompts.json
    node benchmarks/llm.mjs score responses.json report.json

Export includes a suite hash, system/user prompts and estimated input tokens for both existing tokenizers, but not expected answers. Submit each prompt in a fresh independent conversation with no tools, retrieval, prior examples or answer feedback. Use the same model snapshot, temperature, output limit and other settings across formats; do not use provider JSON mode. Randomize trial order with a recorded seed and use at least three repeats for a pilot. Preserve raw outputs, including fences, refusals and truncation; do not repair them. Record provider, model snapshot, date, settings, order seed, usage and failures separately. Do not omit failed trials; use an empty output for a request failure and record its cause separately. Do not expose secrets or private data.

Response JSON shape:

    {"suiteHash":"<exported hash>","model":"<exact model identifier>","repeats":3,"settings":{"temperature":0,"orderSeed":42},"responses":[{"id":"lookup-5/json","repeat":0,"output":"..."}]}

Supply every trial and repeat (zero-based). Score rejects missing, duplicate or unknown trials and mismatched suite hashes. Syntax means the selected parser accepts the raw response; exact means deep strict equality to the expected value. Report syntax and exact counts separately by format and task kind. JSON comprehension outputs isolate input format from output syntax. No markdown stripping or retries of completed model outputs. Token estimates include format-specific instructions but exclude provider framing; use actual provider usage for cost claims. JSON has a shorter guide because it is familiar; this is a practical prompted comparison, not an equal-instruction-length experiment.

Limitations: small synthetic pilot, deterministic patterned records, no production workloads, no confidence intervals, and limited measured model coverage. TOON validity follows the pinned decoder; parser strictness differs between formats. Do not claim statistical superiority from this pilot. Expand with held-out diverse tasks, multiple model families and paired uncertainty estimates before drawing broad conclusions. CI tests only the harness using known answers, not LLMs. Regular CI makes no API requests.

## OpenRouter runner

Use an explicit model ID from https://openrouter.ai/models. Set OPENROUTER_API_KEY in your environment (never commit it). Run npm ci and npm run build first.

    node benchmarks/openrouter.mjs vendor/model:free responses.json
    node benchmarks/llm.mjs score responses.json report.json

Defaults: one repeat, seed 42, temperature 0, 8192 maximum output tokens, 33 requests per invocation, zero USD budget. Override with SXL_REPEATS, SXL_SEED, SXL_MAX_TOKENS, SXL_REQUEST_LIMIT and SXL_BUDGET_USD. Positive budgets up to $10 enable paid models. The runner checks catalog prices, rejects nonzero extra fees, disables provider fallback, requests routing price ceilings and checks reported usage cost after each response. The preflight budget uses UTF-8 byte estimates plus framing allowance; this is NOT a guaranteed billing cap. Set an independent OpenRouter key credit limit for paid runs. No automatic retries of ambiguous paid requests; explicit HTTP 429 recovery is described below. Reuse the same response file and settings to resume completed requests; catalog price changes require a new run. Do not run concurrent processes against one checkpoint.

The manual LLM evaluation GitHub Actions workflow uses the repository secret OPENROUTER_API_KEY and uploads prompts, responses and scores (when complete). It becomes dispatchable after the workflow exists on the default branch. Partial checkpoints can be downloaded and resumed locally. Free model availability, rate limits, model aliases, provider routing and usage metadata can vary; strict checks may stop a run. Provider identity is recorded, not pinned. The historical Nemotron run below verifies one live API configuration and its reported cost. Start with one model, one repeat and zero budget. 

## Recovery and partial reports

The runner defaults to a 600-second per-request timeout (SXL_TIMEOUT_SECONDS, 30–1800). SXL_REASONING accepts default, off, low, medium or high; nondefault settings require provider support and a fresh checkpoint. Free-only transport failures are recorded separately and execution continues; ambiguous paid requests still stop for billing reconciliation. Interrupted free requests are marked as transport failures, not retried. Resume with the previous workflow run ID and identical model, repeats, budget and reasoning settings. The workflow downloads its artifact and skips recorded trials. The original suite hash is unchanged. Use score-partial for incomplete reports; strict score still requires every trial to complete. Partial reports include expected and completed counts, matched completed triplets, and reported usage including reasoning. Missing usage is not evidence of zero actual consumption. Sequential execution is retained to avoid concurrent budget races and rate-limit pressure. No live API calls are made by CI.

## Rate-limit recovery

HTTP 429 responses are retried with exponential backoff (15, 30, 60 seconds by default), respecting longer Retry-After hints. Delays exceeding five minutes or exhausted retries stop the run for later resumption. SXL_RATE_RETRIES (0–5, default 3) and SXL_INTERVAL_SECONDS (3–300, default 10) configure scheduling without changing the suite hash. Each HTTP attempt counts toward the request limit. Prior unbilled HTTP 429 records are eligible for resumption, including legacy checkpoints; completed responses are retained. Replaced records and retry diagnostics are preserved in attemptHistory. Only explicit HTTP 429 rejections are retried, not ambiguous network failures. The workflow uploads partial artifacts before requiring complete coverage; incomplete evaluations fail the completion check. Rate-limit headers are captured when available; they do not necessarily distinguish account and provider limits. No automatic paid fallback or model substitution is permitted.

## Measured pilot: Nemotron 3 Ultra (2026-12-08)

Source: [workflow run 48142459846](https://github.com/justinkworkman/structured-exchange-language/actions/runs/48142459846), [artifact 16207842586](https://github.com/justinkworkman/structured-exchange-language/actions/runs/48142459846/artifacts/16207842586), commit b02fdf9427463d3bdab18a4e2949e82ad5b361a6. The archive SHA-256 matches GitHub metadata. Permanent extracted per-trial metrics, provenance and the failed raw output are retained in [the baseline fixture](../benchmarks/results/nemotron-ultra-2026-12-08.json). The full original archive is not committed and its GitHub artifact expires January 7, 2027.

Model: nvidia/nemotron-3-ultra-550b-a55b:free; provider Nvidia for all 33 responses; one repeat, seed 42, temperature 0, maximum output 8192, default reasoning (not explicitly disabled), budget $0. All 33 completed with finish reason stop; no recorded retry attempts. Reported API cost $0. Suite hash is recorded in the fixture. Model ID is an alias, not a pinned weight snapshot.

| Format | Comprehension exact | Generation exact | Syntax valid | Exact total | Input tokens | Completion tokens | Reasoning tokens | Total tokens | Median latency s | Sum latency s |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| JSON | 7/7 | 4/4 | 11/11 | 11/11 | 5777 | 6805 | 3321 | 12582 | 7.92 | 215.1 |
| SXL | 7/7 | 4/4 | 11/11 | 11/11 | 4163 | 7963 | 6456 | 12126 | 14.05 | 185.6 |
| TOON | 7/7 | 3/4 | 10/11 | 10/11 | 4272 | 8834 | 7098 | 13106 | 9.76 | 216.2 |

These are actual reported API tokens, not offline tokenizer estimates. Reasoning is a subset of completion tokens, not additive. SXL used 27.9% fewer input tokens and 3.6% fewer total tokens than JSON, but 17.0% more completion tokens and substantially more reasoning tokens. Relative to TOON, SXL used 2.6% fewer input tokens and 7.5% fewer total tokens. SXL had the slowest median latency but lowest summed request latency; the sum excludes inter-request delays and is not workflow wall time. The 100-record generation task took 99.9s JSON, 31.2s SXL and 56.4s TOON. The only failure was nested-write/toon, whose output lacked required array syntax; strict scoring rejected it. No repair was applied.

This single run demonstrates feasibility on these tasks, not statistical superiority, general reliability, or a universal latency/cost advantage. The corpus is small, format guides differ, and provider scheduling and reasoning may confound timing. Repeat with multiple model families, recorded settings and paired comparisons before generalizing. The regression tests check extracted metrics and the archived failed output offline; they do not rerun inference or independently rescore the other 32 raw responses.

## Budgeted campaigns

Build first (npm ci && npm run build). Copy benchmarks/campaign.example.sxl and replace the placeholder with exact catalog model IDs. Each model has a USD allocation, maxTokens and optional reasoning/provider. All allocations must sum to at most the campaign budget (maximum $10). Use a dedicated OpenRouter key with an independent credit limit and check remaining credits before execution.

    node benchmarks/campaign.mjs plan campaign.sxl
    node benchmarks/campaign.mjs run campaign.sxl

Plan makes only a public catalog GET, no inference requests. It validates advertised parameters and estimates a conservative full-run reservation using UTF-8 bytes plus framing allowance, maximum output tokens, maximum applicable cache input rate and request fees. Unknown nonzero fees and separate reasoning fees fail closed; image/search fees are excluded because neither capability is requested. Catalog metadata does not guarantee endpoint compatibility or billing; provider-specific prices and cache billing may differ. Routing price ceilings and reported costs are checked, not a hard billing guarantee. Lower output limits may truncate answers and must be held constant across formats within a model. No exact live model recommendations are embedded.

The manual LLM campaign workflow defaults to plan-only. Set execute=true explicitly to run. Resume using the previous run ID and identical SXL configuration; do not reuse a directory for a different campaign. Each model has its own checkpoint and report; campaign-report.json summarizes per-model results without pooling different models. A local exclusive lock prevents simultaneous use of a directory; after an abrupt termination inspect checkpoints before removing a stale lock. Ambiguous pending requests block campaign resume until reconciled. Allocations are fixed, not dynamically redistributed. A conservative estimate exceeding an allocation prevents execution. The runner stops before its internal deadline and honors future quota reset hints. GitHub artifacts expire after 30 days; retain raw outputs separately.

Offline tests use synthetic catalog and checkpoint data, not actual inference. Provider routing is optional; catalog preflight checks model-level advertised parameters, not provider-specific capabilities. Independent campaigns and external API activity are not covered by the local aggregate budget; use the independent key limit. No paid requests are made by regular CI.
