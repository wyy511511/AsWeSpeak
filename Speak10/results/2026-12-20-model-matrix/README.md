# Speak10 model matrix — 2026-12-20

Six complete live Fireworks runs: all 10 cases, 146 requests per run, 1x replay speed, temperature 0, non-streaming Chat Completions responses. Raw predictions and detailed scorer outputs are stored beside this report.

| Run | Model / mode | Edits | States | Revisions | On time | p50 ms | p95 ms | Errors | Est. cost |
|---:|---|---:|---:|---:|---:|---:|---:|---:|---:|
| 1 | DeepSeek V4.1 Flash 1214 / standard | 57/73 | 44/73 | 1/8 | 38/61 | 533.16 | 833.5 | 0 | $0.004591 |
| 2 | DeepSeek V4.1 Flash 1214 / ultra | 55/73 | 44/73 | 1/8 | 38/61 | 215.24 | 461.69 | 1 | $0.017948 |
| 3 | Kimi K3.1 Pro / standard | 65/73 | 61/73 | 6/8 | 48/61 | 835.22 | 1122.39 | 0 | $0.094249 |
| 4 | Kimi K3.1 Pro / ultra | 69/73 | 67/73 | 7/8 | 53/61 | 773.32 | 1256.57 | 0 | $0.470885 |
| 5 | GLM 5.3 Flash / standard | 61/73 | 47/73 | 0/8 | 38/61 | 665.22 | 1307.43 | 1 | $0.008687 |
| 6 | MiniMax M3.1 Flash / standard | 54/73 | 42/73 | 0/8 | 36/61 | 502.53 | 2390.18 | 0 | $0.006397 |

## Configuration

- DeepSeek and Kimi: `max_tokens=512`, `reasoning_effort=none`.
- MiniMax: `max_tokens=512`, `reasoning_effort=none`.
- GLM: `max_tokens=2048`, `reasoning_effort=low`; Fireworks rejected `reasoning_effort=none` because this model is thinking-only.
- Costs are usage-based estimates, not invoice totals. See `summary.json` for exact endpoints, token counts, rates, file names, and SHA-256 hashes.
- These are single runs. Kimi Ultra had a large queue outlier; repeat runs are needed for stable latency conclusions.

## Reproduce

Run from `Speak10/` with `FIREWORKS_API_KEY` loaded. Example:

```sh
node run.mjs --mode=ultra --model=accounts/fireworks/routers/deepseek-v4p1-flash-1214-ultrafast --label=deepseek-1214 --reasoning-effort=none --speed=1 --live
node score.mjs pred-deepseek-1214-ultra-stream-<timestamp>.json
```

For GLM, add `--reasoning-effort=low --max-tokens=2048`.
