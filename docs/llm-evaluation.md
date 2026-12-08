# LLM evaluation protocol (pilot)

This is an offline, provider-neutral pilot, not measured model performance. The suite has 11 tasks crossed with JSON, SXL and TOON (33 trials per repeat). Seven comprehension tasks use common JSON answers; four generation tasks use the target format. Sizes are 5, 20 and 100 records plus nested/Unicode edge cases. Expected values are generated deterministically, not judged by another model.

Run npm ci and npm run build, then:

    node benchmarks/llm.mjs export prompts.json
    node benchmarks/llm.mjs score responses.json report.json

Export includes a suite hash, system/user prompts and estimated input tokens for both existing tokenizers, but not expected answers. Submit each prompt in a fresh independent conversation with no tools, retrieval, prior examples or answer feedback. Use the same model snapshot, temperature, output limit and other settings across formats; do not use provider JSON mode. Randomize trial order with a recorded seed and use at least three repeats for a pilot. Preserve raw outputs, including fences, refusals and truncation; do not repair them. Record provider, model snapshot, date, settings, order seed, usage and failures separately. Do not omit failed trials; use an empty output for a request failure and record its cause separately. Do not expose secrets or private data.

Response JSON shape:

    {"suiteHash":"<exported hash>","model":"<exact model identifier>","repeats":3,"settings":{"temperature":0,"orderSeed":42},"responses":[{"id":"lookup-5/json","repeat":0,"output":"..."}]}

Supply every trial and repeat (zero-based). Score rejects missing, duplicate or unknown trials and mismatched suite hashes. Syntax means the selected parser accepts the raw response; exact means deep strict equality to the expected value. Report syntax and exact counts separately by format and task kind. JSON comprehension outputs isolate input format from output syntax. No markdown stripping or retries. Token estimates include format-specific instructions but exclude provider framing; use actual provider usage for cost claims. JSON has a shorter guide because it is familiar; this is a practical prompted comparison, not an equal-instruction-length experiment.

Limitations: small synthetic pilot, deterministic patterned records, no production workloads, no confidence intervals, no measured model results yet. TOON validity follows the pinned decoder; parser strictness differs between formats. Do not claim statistical superiority from this pilot. Expand with held-out diverse tasks, multiple model families and paired uncertainty estimates before drawing broad conclusions. CI tests only the harness using known answers, not LLMs. Regular CI makes no API requests.

## OpenRouter runner

Use an explicit model ID from https://openrouter.ai/models. Set OPENROUTER_API_KEY in your environment (never commit it). Run npm ci and npm run build first.

    node benchmarks/openrouter.mjs vendor/model:free responses.json
    node benchmarks/llm.mjs score responses.json report.json

Defaults: one repeat, seed 42, temperature 0, 8192 maximum output tokens, 33 requests per invocation, zero USD budget. Override with SXL_REPEATS, SXL_SEED, SXL_MAX_TOKENS, SXL_REQUEST_LIMIT and SXL_BUDGET_USD. Positive budgets up to $10 enable paid models. The runner checks catalog prices, rejects nonzero extra fees, disables provider fallback, requests routing price ceilings and checks reported usage cost after each response. The preflight budget uses UTF-8 byte estimates plus framing allowance; this is NOT a guaranteed billing cap. Set an independent OpenRouter key credit limit for paid runs. No automatic retries; a pending checkpoint after an ambiguous failure requires manual reconciliation. Reuse the same response file and settings to resume completed requests; catalog price changes require a new run. Do not run concurrent processes against one checkpoint.

The manual LLM evaluation GitHub Actions workflow uses the repository secret OPENROUTER_API_KEY and uploads prompts, responses and scores (when complete). It becomes dispatchable after the workflow exists on the default branch. Partial checkpoints can be downloaded and resumed locally. Free model availability, rate limits, model aliases, provider routing and usage metadata can vary; strict checks may stop a run. Provider identity is recorded, not pinned. No live API compatibility or actual costs have been verified yet. Start with one model, one repeat and zero budget. 

## Recovery and partial reports

The runner defaults to a 600-second per-request timeout (SXL_TIMEOUT_SECONDS, 30–1800). SXL_REASONING accepts default, off, low, medium or high; nondefault settings require provider support and a fresh checkpoint. Free-only transport failures are recorded separately and execution continues; ambiguous paid requests still stop for billing reconciliation. Interrupted free requests are marked as transport failures, not retried. Resume with the previous workflow run ID and identical model, repeats, budget and reasoning settings. The workflow downloads its artifact and skips recorded trials. The original suite hash is unchanged. Use score-partial for incomplete reports; strict score still requires every trial to complete. Partial reports include expected and completed counts, matched completed triplets, and reported usage including reasoning. Missing usage is not evidence of zero actual consumption. Sequential execution is retained to avoid concurrent budget races and rate-limit pressure. No live API calls are made by CI.

## Rate-limit recovery

HTTP 429 responses are retried with exponential backoff (15, 30, 60 seconds by default), respecting longer Retry-After hints. Delays exceeding five minutes or exhausted retries stop the run for later resumption. SXL_RATE_RETRIES (0–5, default 3) and SXL_INTERVAL_SECONDS (3–300, default 10) configure scheduling without changing the suite hash. Each HTTP attempt counts toward the request limit. Prior unbilled HTTP 429 records are eligible for resumption, including legacy checkpoints; completed responses are retained. Replaced records and retry diagnostics are preserved in attemptHistory. Only explicit HTTP 429 rejections are retried, not ambiguous network failures. The workflow uploads partial artifacts before requiring complete coverage; incomplete evaluations fail the completion check. Rate-limit headers are captured when available; they do not necessarily distinguish account and provider limits. No automatic paid fallback or model substitution is permitted.
