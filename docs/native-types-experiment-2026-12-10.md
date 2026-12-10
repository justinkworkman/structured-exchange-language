# Native type syntax experiment — 2026-12-10

Non-normative research. [Run 48578309684](https://github.com/sxl-lang/sxl/actions/runs/48578309684), [artifact 16420996345](https://github.com/sxl-lang/sxl/actions/runs/48578309684/artifacts/16420996345). Head cb45d309419e879a3411ff3f828c119ce06e5ed4; tested merge 34edc4014d952c5c1623edfb6f26ed1dc1066084. Archive SHA256 b9ac611ed9ce8e37864fc21ea0e61646cf8f16455d24f7eb51959d16fe1dd7e8 independently verified. 415 measurements, 830 tokenizer counts, js-tiktoken 1.0.21, no paid model calls.

## Records: 1000 per domain, pooled five domains

| Encoding | Bytes | cl100k | o200k |
|---|---:|---:|---:|
| JSON strings | 460655 | 166214 | 166214 |
| JSON tagged | 766655 | 239213 | 250213 |
| Core projection | 250842 | 130264 | 130263 |
| Full objects | 494655 | 190205 | 190205 |
| Short objects | 429655 | 190205 | 190205 |
| Literal objects | 407655 | 180205 | 180205 |
| Full tables | 342842 | 166264 | 166263 |
| Short tables | 277842 | 159264 | 159263 |
| Literal tables | 255842 | 142264 | 142263 |
| Typed columns | 226920 | 123281 | 123284 |
| JSON positional typed columns | 277170 | 124329 | 128341 |

Typed columns save 25.83% tokens against JSON strings on both tokenizers and 50.74% bytes. Against positional typed JSON, token savings are 0.84% and 3.94%. Against Core projection, cl100k savings are 5.36%. Full tags in tables erase the ordinary JSON token advantage.

| Domain | cl100k reduction vs JSON strings | o200k reduction |
|---|---:|---:|
| Finance | 33.14% | 33.14% |
| Infrastructure | 22.69% | 22.69% |
| ITSM | 23.49% | 23.49% |
| Inventory | 29.85% | 29.84% |
| Events | 23.49% | 23.49% |

## Arrays: 1000 values per kind, pooled four kinds

| Encoding | Bytes | cl100k | o200k |
|---|---:|---:|---:|
| JSON strings | 64104 | 32104 | 32104 |
| JSON tagged | 167104 | 56112 | 56112 |
| Full tags | 95104 | 44100 | 44100 |
| Short tags | 73104 | 44100 | 44100 |
| Literals | 65104 | 38103 | 38103 |
| Typed array | 56159 | 32116 | 32116 |
| JSON typed array | 64211 | 32128 | 32132 |

## Interpretation and reproducibility

Run npm ci, npm run build, node benchmarks/native-types.mjs at the tested head. The script covers sizes 1/5/20/100/1000 and retains per-domain results. JSON string projection lacks type identity; tagged and positional JSON assume a decoding convention. Candidate SXL syntax is not parsed or semantically verified. The generator uses homogeneous synthetic records and canonical-like payloads; nullable/mixed/nested cases, real data, model comprehension, prompt overhead and parser performance remain unmeasured. Reference token counts are not provider usage. Do not claim universal savings. Recommend readable inline tags plus shared structural declarations, pending approval. npm ci reported one moderate and one high vulnerability; investigate separately.
