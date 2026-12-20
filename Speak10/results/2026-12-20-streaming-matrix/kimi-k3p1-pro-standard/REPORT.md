# As We Speak · Fireworks inference recording

2026-12-20T18:30:38.519Z through 2026-12-20T18:36:23.756Z (UTC). Open [the standalone replay](index.html) locally. All diagrams use model predictions. The answer key is loaded after inference for scoring only.

## Conditions

- Provider and tier — Fireworks AI, Standard serverless. Model ID `accounts/fireworks/models/kimi-k3p1-pro`. Endpoint `https://api.fireworks.ai/inference/v1/chat/completions`.
- Parameters — `{"model":"accounts/fireworks/models/kimi-k3p1-pro","temperature":0,"max_tokens":512,"top_k":40,"presence_penalty":0,"frequency_penalty":0,"stream":true,"stream_options":{"include_usage":true},"reasoning_effort":"none"}`. Text only. The benchmark caps responses at 512 tokens. The sample image is excluded.
- Each case ran once at 1× in the order shown below. Each batch used a separate process, without pre-warming or retries. Each utterance releases one partial at 42% and one final at 100%. One FIFO consumer. Every response is recorded. Only valid finals modify state. Request timeout 30000 ms.
- Host — darwin x64 22.6.0, Node v18.17.0, headless Chrome 159.0.8154.112. Within each batch, one page is reused and reset to an empty graph for each case. Audio, ASR and physical display latency are excluded.
- The system prompt, user payloads, returned model and request IDs, SSE deltas, token usage, finish reasons, errors, committed states and relative timings are in [trace.json](trace.json). Relative times use a monotonic clock reset at each case. UTC timestamps use the client clock.

## Recording batches

| Order | Cases | Start (UTC) | End (UTC) | Requests | Exact edits | Exact states | Estimated USD |
| --- | --- | --- | --- | ---: | ---: | ---: | ---: |
| 1 | 01, 02, 03, 04, 05, 06, 07, 08, 09, 10 | 2026-12-20T18:30:38.519Z | 2026-12-20T18:36:23.756Z | 146 | 65/73 | 61/73 | 0.094249000 |

All timestamps and response IDs belong to the original runs. The playback menu is sorted by case number. Overall percentiles pool individual observations. They are not averages of the case percentiles.

## Latency in milliseconds

| Case | Valid JSON edits | TTFT p50 / p95 | RT p50 / p95 | Final to frame p50 / p95 | Exact edits | Exact states | Partial holds |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 01 · Discord · Three readers, how many reads? | 14/14 | 687.1 / 1055.2 | 746.3 / 1106.8 | 759.6 / 876.8 | 7/7 | 7/7 | 7/7 |
| 02 · LiveKit · The reply that never played | 16/16 | 654.1 / 873.7 | 765.2 / 1057.3 | 801.1 / 1111.2 | 6/8 | 5/8 | 8/8 |
| 03 · Stripe · Two triggers, one shipment | 16/16 | 701.3 / 1712.1 | 780.3 / 1880.5 | 920.3 / 1904.5 | 4/8 | 2/8 | 8/8 |
| 04 · Stripe · Move a live database | 16/16 | 662.2 / 1257.5 | 710.3 / 1297.1 | 789.1 / 971.9 | 8/8 | 8/8 | 8/8 |
| 05 · Cloudflare · Who sees what? | 12/12 | 685.5 / 912.0 | 757.7 / 975.7 | 787.5 / 1019.5 | 4/6 | 3/6 | 6/6 |
| 06 · USGS · One storm, three return paths | 14/14 | 692.7 / 782.1 | 757.5 / 883.1 | 872.9 / 906.1 | 7/7 | 7/7 | 7/7 |
| 07 · Weaviate · Hybrid search, new winner | 14/14 | 692.3 / 959.9 | 749.9 / 1041.1 | 786.7 / 1088.4 | 7/7 | 7/7 | 7/7 |
| 08 · Cohort lab · Every channel improved. Did we? | 14/14 | 664.0 / 1699.5 | 739.8 / 1840.1 | 827.8 / 1877.8 | 7/7 | 7/7 | 7/7 |
| 09 · Slack · More accounts, slower expansion | 12/12 | 686.7 / 1243.7 | 712.1 / 1385.4 | 731.8 / 1413.6 | 6/6 | 6/6 | 6/6 |
| 10 · Microsoft · One quarter, two cloud numbers | 18/18 | 706.0 / 1137.0 | 763.9 / 1314.3 | 911.1 / 1346.1 | 9/9 | 9/9 | 9/9 |
| Overall | 146/146 | 692.3 / 980.3 | 760.6 / 1057.3 | 814.4 / 1346.1 | 65/73 | 61/73 | 73/73 |

TTFT is fetch start to first nonempty content chunk. RT ends when the SSE body closes. Both include all requests. Chunk timestamps reflect client receipt, so several deltas may share a timestamp. Frame lag includes scheduling, queueing, inference, JSON validation, browser rendering and the return trip after two animation frame callbacks. It covers all finals including holds and incorrect answers. A frame acknowledgment is a proxy for a paint opportunity. All percentiles use nearest rank.

48/61 eligible edits had both a correct patch and correct state confirmed on canvas before the next final was due. The [benchmark scores](scores.json) use processing completion instead of frame confirmation, and their latency percentiles cover only correct nonempty edits. Inspect [events.csv](events.csv) for the full request ledger and [seconds.csv](seconds.csv) for snapshots every second plus the final instant. Each SVG in frames/ records the actual rendered graph for that response.

[milliseconds.csv.gz](milliseconds.csv.gz) samples the recorded timeline at each integer millisecond. Each row references the latest acknowledged SVG, arriving speech, queue depth, latest request, elapsed RT and number of received SSE deltas. This derived index repeats a frame until the next one arrives. It does not imply a 1,000 Hz screen.

## First edit mismatches

The earliest mismatch can affect later states even when a later patch is correct. Keys marked "value" differ in their assigned value or deletion. The final column checks the entire diagram at the end of the case. The [prediction file](predictions.json) can be scored again with the standalone scorer.

| Case | First missed turn | Difference from the reference | Last state |
| --- | --- | --- | --- |
| 01 | — | — | Exact |
| 02 | 6 | synth>buffer (value), buffer>speaker (unexpected) | Mismatch |
| 03 | 1 | checkout>page (missing), hook>page (unexpected) | Exact |
| 04 | — | — | Exact |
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

[Fireworks list pricing](https://fireworks.ai/pricing) per million tokens for Kimi K3.1 Pro on Standard serverless — $1 uncached input, $0.1 cached input, $5 output. Cached tokens are included in prompt totals. The estimate uses (prompt − cached) × input rate + cached × cache rate + completion × output rate, divided by one million. 0 responses lacked cache counts and were treated as uncached. Credits, taxes, account discounts, and invoice rounding are outside this estimate.

| Case | Prompt | Cached | Output | Estimate USD |
| --- | ---: | ---: | ---: | ---: |
| 01 · Discord · Three readers, how many reads? | 7399 | 0 | 235 | 0.008574000 |
| 02 · LiveKit · The reply that never played | 8924 | 0 | 296 | 0.010404000 |
| 03 · Stripe · Two triggers, one shipment | 8847 | 0 | 279 | 0.010242000 |
| 04 · Stripe · Move a live database | 8194 | 0 | 303 | 0.009709000 |
| 05 · Cloudflare · Who sees what? | 6259 | 0 | 191 | 0.007214000 |
| 06 · USGS · One storm, three return paths | 7829 | 0 | 271 | 0.009184000 |
| 07 · Weaviate · Hybrid search, new winner | 8345 | 0 | 295 | 0.009820000 |
| 08 · Cohort lab · Every channel improved. Did we? | 7626 | 0 | 256 | 0.008906000 |
| 09 · Slack · More accounts, slower expansion | 6361 | 0 | 221 | 0.007466000 |
| 10 · Microsoft · One quarter, two cloud numbers | 11085 | 0 | 329 | 0.012730000 |
| Overall | 80869 | 0 | 2676 | 0.094249000 |
