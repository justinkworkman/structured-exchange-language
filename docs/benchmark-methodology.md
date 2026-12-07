# Comparative benchmarks

Run npm ci, npm test, and npm run benchmark:extended. For the core comparison only, run npm run build and node benchmarks/compare.mjs.

Twenty deterministic synthetic fixtures cover five shapes at four sizes. Three additional fixtures read actual repository package.json, package-lock.json and tsconfig.json at the checkout revision. These are real configuration data, not a representative sample of external applications. JSON is minified. SXL is measured with and without tables and with adaptive raw-byte selection (both serializations included in timing). UTF-8 bytes and gzip level 9 are separate. Timing is median of five batches of twenty operations after five warmups, in milliseconds per operation. Fidelity is deep strict equality. Failures are retained and cause nonzero exit.

Extended mode uses locked YAML 2.8.1, TOON 2.1.0 and js-tiktoken 1.0.21 with cl100k_base and o200k_base. CI uses npm ci and uploads JSON reports. Token counts exclude prompt instructions and message framing. No model comprehension, generation accuracy or memory claims are made. Adaptive byte selection does not optimize tokens or gzip.

## Historical baseline: run 6

Source: https://github.com/justinkworkman/structured-exchange-language/actions/runs/47877474950 (commit f23a4e1bafe360bf1da6b9c5852fc21f0e15df09). All 120 extended comparisons passed fidelity. Node 24, 1000-item synthetic fixtures; cl100k_base tokens:

| Dataset | JSON | SXL | TOON | YAML |
|---|---:|---:|---:|---:|
| Uniform | 19702 | 14711 | 12711 | 25700 |
| Nested | 27002 | 21008 | 39003 | 40000 |
| Sparse | 11502 | 10501 | 16003 | 16500 |
| Mixed | 3601 | 3401 | 6203 | 5200 |
| Text | 89003 | 86007 | 87007 | 100000 |

TOON wins uniform records; JSON parses faster on all five. SXL gzip savings versus JSON range from about 1.6% to 7.8% for these fixtures. Results are historical, not a claim about the new configuration fixtures. The generated dependency lock from run 6 was used to pin the extended suite. The locked checkout was subsequently verified in run 9.

## Final PR 2 baseline: run 9

[CI run 9](https://github.com/justinkworkman/structured-exchange-language/actions/runs/47878888089), commit ea100930c8d90c152b51ed24e6b12ff14c0e79d4: Node 22, Node 24 and extended jobs passed. All 138 extended comparisons passed fidelity. The three real configuration fixtures yielded these cl100k_base counts:

| Fixture | JSON | SXL | TOON | YAML |
|---|---:|---:|---:|---:|
| package.json | 119 | 117 | 132 | 131 |
| package-lock.json | 724 | 726 | 773 | 776 |
| tsconfig.json | 40 | 37 | 46 | 47 |

The lockfile is a counterexample to universal token savings: SXL uses two more cl100k_base tokens despite fewer raw bytes (1667 versus 1778). On o200k_base it uses 716 versus 717. Configuration fixtures are revision-dependent; retain the source commit when comparing future runs.

## PR4 experiment
The sxl-compact-delimiters comparison uses stringify(value, true, true) to omit spaces around table separators. This opt-in experiment preserves the default output and uses existing grammar. Compare both tokenizers, bytes, gzip, timing and fidelity against the sxl row before deciding whether to adopt it. No measured improvement is asserted yet.

### Verified compact delimiter results (run 15)

https://github.com/justinkworkman/structured-exchange-language/actions/runs/47883700542 — commit 39eda1525a13a88edb0c43ca9c025db5ea2977c7. All three jobs passed. On the 1000-item fixtures, cl100k_base baseline/compact tokens: uniform 14711/11711, sparse 10501/10501, nested 21008/21008, mixed 3401/3401, text 86007/85007. Uniform raw bytes 36259/30259; gzip 7721/7715. Nested gzip increases 2679/2687. Uniform decode ms/op 1.49179/1.46944; no substantial speed improvement established. Both tokenizers show the same absolute reductions on these five fixtures. Historical TOON uniform baseline is 12711 tokens. Recommend compact delimiters as a candidate default, subject to final review; no new grammar required.

### Bare string experiment
Compare sxl-bare-strings against sxl (spaced delimiters) and sxl-compact-bare against sxl-compact-delimiters. Both use the explicitly enabled experimental reader. This isolates the grammar extension from delimiter changes. The suite now has nine extended variants across 23 fixtures (207 comparisons). No token or timing improvement is claimed before CI.

### Verified bare string results (run 18)
https://github.com/justinkworkman/structured-exchange-language/actions/runs/47884590975 — commit d5a7fc1f4afd8d87f3f5f5b667b225628be1e92a. All three jobs passed, 207 extended comparisons. Largest fixtures cl100k tokens (JSON/TOON/SXL baseline/compact/compact-bare): uniform 19702/12711/14711/11711/11711; sparse 11502/16003/10501/10501/10001; nested 27002/39003/21008/21008/21008; mixed 3601/6203/3401/3401/3401; text 89003/87007/86007/85007/85007. Bare strings independently save 3000 bytes and 500 tokens on sparse, 4000 bytes and zero tokens on nested; other largest fixtures unchanged. Nested bare-only gzip grows from 2679 to 2724, combined gzip 2674. Combined decode ms/op uniform 2.384, sparse 2.964, nested 6.256, mixed .596, text 2.048. JSON faster on all five; TOON faster on uniform only. Retain opt-in pending broader identifier-rich fixtures and grammar review; no universal superiority claimed.

### Same-run performance and header evaluation
The unchanged v0.1 source is pinned from commit 2d050162c8c1d2f8f2db8be1aa73f1594ad82ab2 in benchmarks/baseline-v01.ts.txt, transpiled with the locked TypeScript compiler before measurement. Compare sxl-v01-pinned with sxl for parser-only gains and sxl-compact-bare for combined gains. The short-header candidate uses @(...) instead of @table(...), with all other options identical to sxl-compact-bare. Four synthetic identifier-rich agent fixtures extend the corpus to 27 datasets. The extended suite has 11 variants (297 comparisons). Temporary flags are evaluation controls only and must not survive the final public API. No performance claims until CI verification.

### Verified same-run optimization results (run 23)
https://github.com/justinkworkman/structured-exchange-language/actions/runs/47886072242 — commit 0fe1d7281c577bf3c7b971c0a2dc390c55e20989. All three jobs passed; 297 extended fidelity comparisons. Largest fixtures pinned v0.1/compact-bare decode ms/op: uniform 2.123899/.989846; sparse 2.587248/1.106895; nested 5.607407/2.378406; mixed .573183/.280938; text 1.817706/1.136606; agent 3.041245/1.424204. Corresponding cl100k tokens: 14711/11711, 10501/10001, 21008/21008, 3401/3401, 86007/85007, 25016/16016. Agent raw bytes 64946/46946. Short header saves one token per table in these largest tabular fixtures; recommend discarding it. Legacy adaptive byte selection yields no size improvement on these six largest fixtures and adds encoding overhead; recommend excluding it from core. These are synthetic fixture results, not universal performance guarantees. Final API consolidation and fresh CI remain required.

### Final 0.2 suite
Historical experiment results above refer to their linked commits. The final suite uses sxl-v01-pinned, json, sxl-v02, sxl-v02-legacy-payload (pinned encoder with current parser), sxl-v02-no-tables, yaml and toon. Seven extended variants across 27 fixtures yield 189 comparisons. The legacy-payload variant isolates parser changes; the default variant measures the combined release. Temporary feature flags and rejected candidates have been removed from the public implementation.
