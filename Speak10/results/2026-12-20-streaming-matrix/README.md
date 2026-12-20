# Speak10 · six real streaming runs

Six independent complete Speak10 captures, **876 billable streaming requests**. Open [the model-switching SSE and frame replay](index.html). The older `2026-12-20-model-matrix` directory is a separate non-streaming historical result and is not included here.

| Model / mode | Requests | SSE events | Exact edits | Exact states | Frame on time | TTFT p50 / p95 ms | RT p50 ms | Frame lag p95 ms | Errors | Est. USD |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| DeepSeek V4.1 Flash 1214 / standard | 146 | 1189 | 54/73 | 45/73 | 38/61 | 415.5 / 636.1 | 445.5 | 743.4 | 1 | $0.006054 |
| DeepSeek V4.1 Flash 1214 / ultra | 146 | 1154 | 54/73 | 44/73 | 38/61 | 178.9 / 398.6 | 188.9 | 498.7 | 1 | $0.017814 |
| Kimi K3.1 Pro / standard | 146 | 1122 | 65/73 | 61/73 | 48/61 | 692.3 / 980.3 | 760.6 | 1346.1 | 0 | $0.094249 |
| Kimi K3.1 Pro / ultra | 146 | 1059 | 67/73 | 63/73 | 52/61 | 375.7 / 1695.2 | 398.0 | 1764.9 | 0 | $0.470885 |
| GLM 5.3 Flash / standard | 146 | 1658 | 65/73 | 59/73 | 49/61 | 561.6 / 1221.3 | 619.7 | 1943.4 | 0 | $0.008753 |
| MiniMax M3.1 Flash / standard | 146 | 889 | 52/73 | 39/73 | 33/61 | 411.4 / 895.7 | 462.2 | 2468.0 | 1 | $0.005683 |

## Evidence

Each model directory contains the raw `trace.json` (request payloads, response IDs, raw SSE data events, content deltas, usage and timestamps), 146 response SVGs, per-request and per-second CSV ledgers, a gzipped millisecond index, scores, a derived `view.json` for playback and a standalone single-model replay. The raw trace is not rewritten by reporting. `summary.json` records SHA-256 hashes of the six raw traces.

TTFT is fetch start to first nonempty content delta. RT ends at SSE body close. Frame lag is scheduled input due time to a double-rAF acknowledgment after the corresponding DOM update. Frame on time additionally requires exact patch and state before the next final. Costs are estimates from returned token usage and the configured public list rates, not invoice totals. No ASR or physical-display latency is included.
