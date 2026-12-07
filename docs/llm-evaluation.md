# LLM evaluation protocol (pilot)

This is an offline, provider-neutral pilot, not measured model performance. The suite has 11 tasks crossed with JSON, SXL and TOON (33 trials per repeat). Seven comprehension tasks use common JSON answers; four generation tasks use the target format. Sizes are 5, 20 and 100 records plus nested/Unicode edge cases. Expected values are generated deterministically, not judged by another model.

Run npm ci and npm run build, then:

    node benchmarks/llm.mjs export prompts.json
    node benchmarks/llm.mjs score responses.json report.json

Export includes a suite hash, system/user prompts and estimated input tokens for both existing tokenizers, but not expected answers. Submit each prompt in a fresh independent conversation with no tools, retrieval, prior examples or answer feedback. Use the same model snapshot, temperature, output limit and other settings across formats; do not use provider JSON mode. Randomize trial order with a recorded seed and use at least three repeats for a pilot. Preserve raw outputs, including fences, refusals and truncation; do not repair them. Record provider, model snapshot, date, settings, order seed, usage and failures separately. Do not omit failed trials; use an empty output for a request failure and record its cause separately. Do not expose secrets or private data.

Response JSON shape:

    {"suiteHash":"<exported hash>","model":"<exact model identifier>","repeats":3,"settings":{"temperature":0,"orderSeed":42},"responses":[{"id":"lookup-5/json","repeat":0,"output":"..."}]}

Supply every trial and repeat (zero-based). Score rejects missing, duplicate or unknown trials and mismatched suite hashes. Syntax means the selected parser accepts the raw response; exact means deep strict equality to the expected value. Report syntax and exact counts separately by format and task kind. JSON comprehension outputs isolate input format from output syntax. No markdown stripping or retries. Token estimates include format-specific instructions but exclude provider framing; use actual provider usage for cost claims. JSON has a shorter guide because it is familiar; this is a practical prompted comparison, not an equal-instruction-length experiment.

Limitations: small synthetic pilot, deterministic patterned records, no production workloads, no confidence intervals, no automated provider calls, no measured latency or actual billing. TOON validity follows the pinned decoder; parser strictness differs between formats. Do not claim statistical superiority from this pilot. Expand with held-out diverse tasks, multiple model families and paired uncertainty estimates before drawing broad conclusions. CI tests only the harness using known answers, not LLMs. No paid API requests are made.
