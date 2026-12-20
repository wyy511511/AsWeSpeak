# As We Speak · Fireworks inference recording

2026-12-20T18:36:26.033Z through 2026-12-20T18:42:08.932Z (UTC). Open [the standalone replay](index.html) locally. All diagrams use model predictions. The answer key is loaded after inference for scoring only.

## Conditions

- Provider and tier — Fireworks AI, Ultra-fast router. Model ID `accounts/fireworks/routers/kimi-k3p1-pro-ultrafast`. Endpoint `https://api.fireworks.ai/inference/v1/chat/completions`.
- Parameters — `{"model":"accounts/fireworks/routers/kimi-k3p1-pro-ultrafast","temperature":0,"max_tokens":512,"top_k":40,"presence_penalty":0,"frequency_penalty":0,"stream":true,"stream_options":{"include_usage":true},"reasoning_effort":"none"}`. Text only. The benchmark caps responses at 512 tokens. The sample image is excluded.
- Each case ran once at 1× in the order shown below. Each batch used a separate process, without pre-warming or retries. Each utterance releases one partial at 42% and one final at 100%. One FIFO consumer. Every response is recorded. Only valid finals modify state. Request timeout 30000 ms.
- Host — darwin x64 22.6.0, Node v18.17.0, headless Chrome 159.0.8154.112. Within each batch, one page is reused and reset to an empty graph for each case. Audio, ASR and physical display latency are excluded.
- The system prompt, user payloads, returned model and request IDs, SSE deltas, token usage, finish reasons, errors, committed states and relative timings are in [trace.json](trace.json). Relative times use a monotonic clock reset at each case. UTC timestamps use the client clock.

## Recording batches

| Order | Cases | Start (UTC) | End (UTC) | Requests | Exact edits | Exact states | Estimated USD |
| --- | --- | --- | --- | ---: | ---: | ---: | ---: |
| 1 | 01, 02, 03, 04, 05, 06, 07, 08, 09, 10 | 2026-12-20T18:36:26.033Z | 2026-12-20T18:42:08.932Z | 146 | 67/73 | 63/73 | 0.470885000 |

All timestamps and response IDs belong to the original runs. The playback menu is sorted by case number. Overall percentiles pool individual observations. They are not averages of the case percentiles.

## Latency in milliseconds

| Case | Valid JSON edits | TTFT p50 / p95 | RT p50 / p95 | Final to frame p50 / p95 | Exact edits | Exact states | Partial holds |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 01 · Discord · Three readers, how many reads? | 14/14 | 377.4 / 1653.7 | 397.0 / 1659.7 | 446.4 / 630.3 | 7/7 | 7/7 | 7/7 |
| 02 · LiveKit · The reply that never played | 16/16 | 367.7 / 562.2 | 382.9 / 609.8 | 443.3 / 664.5 | 6/8 | 5/8 | 8/8 |
| 03 · Stripe · Two triggers, one shipment | 16/16 | 361.3 / 564.1 | 385.0 / 573.9 | 392.2 / 591.5 | 8/8 | 8/8 | 8/8 |
| 04 · Stripe · Move a live database | 16/16 | 376.5 / 1624.8 | 410.4 / 1630.8 | 440.4 / 507.5 | 6/8 | 4/8 | 8/8 |
| 05 · Cloudflare · Who sees what? | 12/12 | 369.5 / 1764.6 | 377.7 / 1766.1 | 405.7 / 539.1 | 4/6 | 3/6 | 6/6 |
| 06 · USGS · One storm, three return paths | 14/14 | 371.9 / 523.2 | 395.3 / 529.6 | 423.1 / 470.4 | 7/7 | 7/7 | 7/7 |
| 07 · Weaviate · Hybrid search, new winner | 14/14 | 364.0 / 577.3 | 393.2 / 585.2 | 430.6 / 598.0 | 7/7 | 7/7 | 7/7 |
| 08 · Cohort lab · Every channel improved. Did we? | 14/14 | 551.4 / 1827.1 | 565.8 / 1829.3 | 436.4 / 1869.7 | 7/7 | 7/7 | 7/7 |
| 09 · Slack · More accounts, slower expansion | 12/12 | 542.5 / 1935.4 | 557.4 / 1943.0 | 884.8 / 1966.3 | 6/6 | 6/6 | 6/6 |
| 10 · Microsoft · One quarter, two cloud numbers | 18/18 | 399.9 / 1695.2 | 403.8 / 1728.4 | 449.3 / 1764.9 | 9/9 | 9/9 | 9/9 |
| Overall | 146/146 | 375.7 / 1695.2 | 398.0 / 1718.5 | 440.4 / 1764.9 | 67/73 | 63/73 | 73/73 |

TTFT is fetch start to first nonempty content chunk. RT ends when the SSE body closes. Both include all requests. Chunk timestamps reflect client receipt, so several deltas may share a timestamp. Frame lag includes scheduling, queueing, inference, JSON validation, browser rendering and the return trip after two animation frame callbacks. It covers all finals including holds and incorrect answers. A frame acknowledgment is a proxy for a paint opportunity. All percentiles use nearest rank.

52/61 eligible edits had both a correct patch and correct state confirmed on canvas before the next final was due. The [benchmark scores](scores.json) use processing completion instead of frame confirmation, and their latency percentiles cover only correct nonempty edits. Inspect [events.csv](events.csv) for the full request ledger and [seconds.csv](seconds.csv) for snapshots every second plus the final instant. Each SVG in frames/ records the actual rendered graph for that response.

[milliseconds.csv.gz](milliseconds.csv.gz) samples the recorded timeline at each integer millisecond. Each row references the latest acknowledged SVG, arriving speech, queue depth, latest request, elapsed RT and number of received SSE deltas. This derived index repeats a frame until the next one arrives. It does not imply a 1,000 Hz screen.

## First edit mismatches

The earliest mismatch can affect later states even when a later patch is correct. Keys marked "value" differ in their assigned value or deletion. The final column checks the entire diagram at the end of the case. The [prediction file](predictions.json) can be scored again with the standalone scorer.

| Case | First missed turn | Difference from the reference | Last state |
| --- | --- | --- | --- |
| 01 | — | — | Exact |
| 02 | 6 | synth>buffer (value), buffer>speaker (unexpected) | Mismatch |
| 03 | — | — | Exact |
| 04 | 4 | old>compare (missing), new>compare (missing), compare>old (unexpected), compare>new (unexpected) | Exact |
| 05 | 2 | gateway.body (unexpected) | Exact |
| 06 | — | — | Exact |
| 07 | — | — | Exact |
| 08 | — | — | Exact |
| 09 | — | — | Exact |
| 10 | — | — | Exact |

## Response validation

146/146 requests returned HTTP 200. The table below lists responses that failed completion, parsing or patch validation. These responses left the canvas unchanged. A valid edit can still disagree with the reference. See [scores.json](scores.json) for the expected and predicted patches.

No invalid responses.

## Estimated cost in USD

[Fireworks list pricing](https://fireworks.ai/pricing) per million tokens for Kimi K3.1 Pro on Ultra-fast router — $5 uncached input, $0.5 cached input, $25 output. Cached tokens are included in prompt totals. The estimate uses (prompt − cached) × input rate + cached × cache rate + completion × output rate, divided by one million. 0 responses lacked cache counts and were treated as uncached. Credits, taxes, account discounts, and invoice rounding are outside this estimate.

| Case | Prompt | Cached | Output | Estimate USD |
| --- | ---: | ---: | ---: | ---: |
| 01 · Discord · Three readers, how many reads? | 7399 | 0 | 235 | 0.042870000 |
| 02 · LiveKit · The reply that never played | 8924 | 0 | 296 | 0.052020000 |
| 03 · Stripe · Two triggers, one shipment | 8835 | 0 | 267 | 0.050850000 |
| 04 · Stripe · Move a live database | 8194 | 0 | 303 | 0.048545000 |
| 05 · Cloudflare · Who sees what? | 6259 | 0 | 191 | 0.036070000 |
| 06 · USGS · One storm, three return paths | 7829 | 0 | 271 | 0.045920000 |
| 07 · Weaviate · Hybrid search, new winner | 8345 | 0 | 295 | 0.049100000 |
| 08 · Cohort lab · Every channel improved. Did we? | 7626 | 0 | 256 | 0.044530000 |
| 09 · Slack · More accounts, slower expansion | 6361 | 0 | 221 | 0.037330000 |
| 10 · Microsoft · One quarter, two cloud numbers | 11085 | 0 | 329 | 0.063650000 |
| Overall | 80857 | 0 | 2664 | 0.470885000 |
