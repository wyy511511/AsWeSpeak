# As We Speak · Fireworks inference recording

2026-12-20T18:42:11.268Z through 2026-12-20T18:47:55.593Z (UTC). Open [the standalone replay](index.html) locally. All diagrams use model predictions. The answer key is loaded after inference for scoring only.

## Conditions

- Provider and tier — Fireworks AI, Standard serverless. Model ID `accounts/fireworks/models/glm-5p3-flash`. Endpoint `https://api.fireworks.ai/inference/v1/chat/completions`.
- Parameters — `{"model":"accounts/fireworks/models/glm-5p3-flash","temperature":0,"max_tokens":2048,"top_k":40,"presence_penalty":0,"frequency_penalty":0,"stream":true,"stream_options":{"include_usage":true},"reasoning_effort":"low"}`. Text only. The benchmark caps responses at 2048 tokens. The sample image is excluded.
- Each case ran once at 1× in the order shown below. Each batch used a separate process, without pre-warming or retries. Each utterance releases one partial at 42% and one final at 100%. One FIFO consumer. Every response is recorded. Only valid finals modify state. Request timeout 30000 ms.
- Host — darwin x64 22.6.0, Node v18.17.0, headless Chrome 159.0.8154.112. Within each batch, one page is reused and reset to an empty graph for each case. Audio, ASR and physical display latency are excluded.
- The system prompt, user payloads, returned model and request IDs, SSE deltas, token usage, finish reasons, errors, committed states and relative timings are in [trace.json](trace.json). Relative times use a monotonic clock reset at each case. UTC timestamps use the client clock.

## Recording batches

| Order | Cases | Start (UTC) | End (UTC) | Requests | Exact edits | Exact states | Estimated USD |
| --- | --- | --- | --- | ---: | ---: | ---: | ---: |
| 1 | 01, 02, 03, 04, 05, 06, 07, 08, 09, 10 | 2026-12-20T18:42:11.268Z | 2026-12-20T18:47:55.593Z | 146 | 65/73 | 59/73 | 0.008753140 |

All timestamps and response IDs belong to the original runs. The playback menu is sorted by case number. Overall percentiles pool individual observations. They are not averages of the case percentiles.

## Latency in milliseconds

| Case | Valid JSON edits | TTFT p50 / p95 | RT p50 / p95 | Final to frame p50 / p95 | Exact edits | Exact states | Partial holds |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 01 · Discord · Three readers, how many reads? | 14/14 | 487.8 / 1209.7 | 560.0 / 1234.5 | 833.4 / 1213.4 | 5/7 | 6/7 | 7/7 |
| 02 · LiveKit · The reply that never played | 16/16 | 463.7 / 2729.0 | 522.2 / 2919.2 | 643.2 / 2960.3 | 6/8 | 5/8 | 8/8 |
| 03 · Stripe · Two triggers, one shipment | 16/16 | 615.5 / 1185.3 | 631.9 / 1271.6 | 620.9 / 1305.0 | 7/8 | 4/8 | 8/8 |
| 04 · Stripe · Move a live database | 16/16 | 622.4 / 1822.3 | 638.0 / 2005.8 | 682.5 / 2056.0 | 5/8 | 2/8 | 8/8 |
| 05 · Cloudflare · Who sees what? | 12/12 | 561.6 / 1199.1 | 643.0 / 1200.9 | 738.1 / 770.5 | 6/6 | 6/6 | 6/6 |
| 06 · USGS · One storm, three return paths | 14/14 | 531.7 / 1397.6 | 632.7 / 1556.3 | 653.8 / 1587.7 | 7/7 | 7/7 | 7/7 |
| 07 · Weaviate · Hybrid search, new winner | 14/14 | 567.1 / 940.9 | 615.2 / 1075.9 | 649.2 / 1111.1 | 7/7 | 7/7 | 7/7 |
| 08 · Cohort lab · Every channel improved. Did we? | 14/14 | 429.4 / 942.5 | 550.7 / 972.5 | 585.3 / 870.8 | 7/7 | 7/7 | 7/7 |
| 09 · Slack · More accounts, slower expansion | 12/12 | 676.9 / 1563.5 | 702.6 / 1564.1 | 780.5 / 1130.4 | 6/6 | 6/6 | 6/6 |
| 10 · Microsoft · One quarter, two cloud numbers | 18/18 | 468.8 / 1890.6 | 555.0 / 2008.5 | 620.5 / 2055.8 | 9/9 | 9/9 | 9/9 |
| Overall | 146/146 | 561.6 / 1221.3 | 619.7 / 1411.6 | 682.5 / 1943.4 | 65/73 | 59/73 | 73/73 |

TTFT is fetch start to first nonempty content chunk. RT ends when the SSE body closes. Both include all requests. Chunk timestamps reflect client receipt, so several deltas may share a timestamp. Frame lag includes scheduling, queueing, inference, JSON validation, browser rendering and the return trip after two animation frame callbacks. It covers all finals including holds and incorrect answers. A frame acknowledgment is a proxy for a paint opportunity. All percentiles use nearest rank.

49/61 eligible edits had both a correct patch and correct state confirmed on canvas before the next final was due. The [benchmark scores](scores.json) use processing completion instead of frame confirmation, and their latency percentiles cover only correct nonempty edits. Inspect [events.csv](events.csv) for the full request ledger and [seconds.csv](seconds.csv) for snapshots every second plus the final instant. Each SVG in frames/ records the actual rendered graph for that response.

[milliseconds.csv.gz](milliseconds.csv.gz) samples the recorded timeline at each integer millisecond. Each row references the latest acknowledged SVG, arriving speech, queue depth, latest request, elapsed RT and number of received SSE deltas. This derived index repeats a frame until the next one arrives. It does not imply a 1,000 Hz screen.

## First edit mismatches

The earliest mismatch can affect later states even when a later patch is correct. Keys marked "value" differ in their assigned value or deletion. The final column checks the entire diagram at the end of the case. The [prediction file](predictions.json) can be scored again with the standalone scorer.

| Case | First missed turn | Difference from the reference | Last state |
| --- | --- | --- | --- |
| 01 | 1 | router>service (unexpected) | Exact |
| 02 | 6 | draft>synth (value), synth>buffer (value) | Mismatch |
| 03 | 5 | paid>unique (missing), lookup>unique (unexpected) | Mismatch |
| 04 | 2 | old>new (missing), writes>new (unexpected) | Exact |
| 05 | — | — | Exact |
| 06 | — | — | Exact |
| 07 | — | — | Exact |
| 08 | — | — | Exact |
| 09 | — | — | Exact |
| 10 | — | — | Exact |

## Response validation

146/146 requests returned HTTP 200. The table below lists responses that failed completion, parsing or patch validation. These responses left the canvas unchanged. A valid edit can still disagree with the reference. See [scores.json](scores.json) for the expected and predicted patches.

No invalid responses.

## Estimated cost in USD

[Fireworks list pricing](https://fireworks.ai/pricing) per million tokens for GLM 5.3 Flash on Standard serverless — $0.15 uncached input, $0.03 cached input, $0.5 output. Cached tokens are included in prompt totals. The estimate uses (prompt − cached) × input rate + cached × cache rate + completion × output rate, divided by one million. 0 responses lacked cache counts and were treated as uncached. Credits, taxes, account discounts, and invoice rounding are outside this estimate.

| Case | Prompt | Cached | Output | Estimate USD |
| --- | ---: | ---: | ---: | ---: |
| 01 · Discord · Three readers, how many reads? | 7126 | 1408 | 285 | 0.001042440 |
| 02 · LiveKit · The reply that never played | 8591 | 4352 | 804 | 0.001168410 |
| 03 · Stripe · Two triggers, one shipment | 8526 | 4992 | 375 | 0.000867360 |
| 04 · Stripe · Move a live database | 7869 | 4096 | 322 | 0.000849830 |
| 05 · Cloudflare · Who sees what? | 5980 | 3072 | 159 | 0.000607860 |
| 06 · USGS · One storm, three return paths | 7569 | 3584 | 200 | 0.000805270 |
| 07 · Weaviate · Hybrid search, new winner | 8051 | 3776 | 236 | 0.000872530 |
| 08 · Cohort lab · Every channel improved. Did we? | 7262 | 4096 | 203 | 0.000699280 |
| 09 · Slack · More accounts, slower expansion | 6165 | 3072 | 175 | 0.000643610 |
| 10 · Microsoft · One quarter, two cloud numbers | 10833 | 5120 | 372 | 0.001196550 |
| Overall | 77972 | 37568 | 3131 | 0.008753140 |
