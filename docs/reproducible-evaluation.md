# Reproducible multi-model evaluation

Use the Reproducible evaluation workflow. Plan-only is the default; verify the exact model IDs are available and the independent OpenRouter pilot key has sufficient remaining credit and a spending cap before enabling execution.

The matrix uses minimal, task-aware and exchange, one to three models and one to three repetitions. Three models and three repeats produce 27 cells and 891 planned requests. Seed 42 shuffles cell order; within each cell the existing fixed trial order is preserved. Each cell uses the unchanged strict scorer, no cache and sequential requests. Start with one model and one repetition (99 requests).

The manifest records the plan, commit and seed. Each cell retains config, raw response and scored report. Aggregate results include expected/completed/exact counts, descriptive statistics by model/profile/format/task kind, and paired exact-success JSON/SXL and JSON/TOON metrics within each cell. Missing metrics remain null. Statistics describe observed rows, not independent model samples or confidence intervals. Compare accuracy before interpreting matched-success efficiency.

Budget is a stop threshold checked between cells, not a hard billing limit or a price forecast. A cell can exceed the threshold; unknown billing or incomplete cells stop the campaign. An externally capped dedicated key is essential. No paid requests run on pull requests. Provider routing, sampling and model availability may vary. Workflow timeout may interrupt a large matrix; partial artifacts are retained where upload can run. Do not blindly rerun interrupted paid cells. Automatic resume and permanent repository publication are intentionally deferred; review artifacts before committing a benchmark snapshot. No language or SDK changes.
