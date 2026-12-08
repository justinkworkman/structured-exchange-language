# Instruction overhead optimization

This experiment changes only the format-specific system guide, not the core 0.2 specification, tasks, strict scorer, model configuration or request order.

Select a profile in the Promptfoo pilot workflow:
- minimal: original guide, unchanged chat messages.
- none: common system instruction only; format name remains in the user task.
- rules: explicit format-specific structural rules.
- examples: rules plus an equivalent two-record example.

Each dispatch executes 33 requests (11 per format) if execute is enabled. Start with GPT-5 Mini rules and examples; repeat minimal as a contemporaneous control. Repeat across model families and multiple runs before making claims. Keep the independent pilot key spending limit enabled. No automatic paid requests on PRs. One profile per dispatch limits exposure; the key is the external spending control, not a guaranteed per-run cap.

The report retains the original strict score, records profile and prompt hash, verifies rendered prompts, and separately reports content accuracy after removing at most one whole-response Markdown fence (unlabelled or json/sxl/toon). No prose removal, syntax repair or coercion. Content accuracy is diagnostic only. Missing usage or costs remain null. Reasoning tokens are a subset of completion tokens, not additive. Compare input, completion, reasoning, cost, latency and strict accuracy; compare matched successful tasks separately. Raw outputs and configuration remain in the artifact.

The suite hash identifies the unchanged baseline tasks; promptHash identifies the actual profile prompts. Do not pool different profiles or model versions as repetitions. Provider routing and model sampling can vary; fixed order is a potential confound. The examples are candidate guidance, not normative grammar. The experiment does not establish that additional instructions reduce reasoning until measured. No public API or language changes.
