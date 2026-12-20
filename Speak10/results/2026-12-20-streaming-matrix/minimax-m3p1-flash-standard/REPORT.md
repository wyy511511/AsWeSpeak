# As We Speak · Fireworks inference recording

2026-12-20T18:47:57.686Z through 2026-12-20T18:53:44.006Z (UTC). Open [the standalone replay](index.html) locally. All diagrams use model predictions. The answer key is loaded after inference for scoring only.

## Conditions

- Provider and tier — Fireworks AI, Standard serverless. Model ID `accounts/fireworks/models/minimax-m3p1-flash`. Endpoint `https://api.fireworks.ai/inference/v1/chat/completions`.
- Parameters — `{"model":"accounts/fireworks/models/minimax-m3p1-flash","temperature":0,"max_tokens":512,"top_k":40,"presence_penalty":0,"frequency_penalty":0,"stream":true,"stream_options":{"include_usage":true},"reasoning_effort":"none"}`. Text only. The benchmark caps responses at 512 tokens. The sample image is excluded.
- Each case ran once at 1× in the order shown below. Each batch used a separate process, without pre-warming or retries. Each utterance releases one partial at 42% and one final at 100%. One FIFO consumer. Every response is recorded. Only valid finals modify state. Request timeout 30000 ms.
- Host — darwin x64 22.6.0, Node v18.17.0, headless Chrome 159.0.8154.112. Within each batch, one page is reused and reset to an empty graph for each case. Audio, ASR and physical display latency are excluded.
- The system prompt, user payloads, returned model and request IDs, SSE deltas, token usage, finish reasons, errors, committed states and relative timings are in [trace.json](trace.json). Relative times use a monotonic clock reset at each case. UTC timestamps use the client clock.

## Recording batches

| Order | Cases | Start (UTC) | End (UTC) | Requests | Exact edits | Exact states | Estimated USD |
| --- | --- | --- | --- | ---: | ---: | ---: | ---: |
| 1 | 01, 02, 03, 04, 05, 06, 07, 08, 09, 10 | 2026-12-20T18:47:57.686Z | 2026-12-20T18:53:44.006Z | 146 | 52/73 | 39/73 | 0.005682540 |

All timestamps and response IDs belong to the original runs. The playback menu is sorted by case number. Overall percentiles pool individual observations. They are not averages of the case percentiles.

## Latency in milliseconds

| Case | Valid JSON edits | TTFT p50 / p95 | RT p50 / p95 | Final to frame p50 / p95 | Exact edits | Exact states | Partial holds |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 01 · Discord · Three readers, how many reads? | 14/14 | 411.9 / 1591.3 | 463.6 / 1601.4 | 538.5 / 1620.8 | 4/7 | 2/7 | 7/7 |
| 02 · LiveKit · The reply that never played | 16/16 | 408.1 / 564.0 | 425.3 / 649.7 | 493.9 / 677.6 | 5/8 | 0/8 | 8/8 |
| 03 · Stripe · Two triggers, one shipment | 15/16 | 406.7 / 9080.2 | 477.1 / 9091.3 | 510.8 / 7477.0 | 4/8 | 3/8 | 8/8 |
| 04 · Stripe · Move a live database | 16/16 | 424.9 / 4011.7 | 549.2 / 4122.2 | 819.3 / 4151.6 | 1/8 | 0/8 | 8/8 |
| 05 · Cloudflare · Who sees what? | 12/12 | 406.7 / 917.5 | 461.2 / 928.7 | 493.1 / 511.0 | 6/6 | 6/6 | 6/6 |
| 06 · USGS · One storm, three return paths | 14/14 | 404.5 / 572.0 | 467.5 / 581.3 | 490.0 / 523.4 | 6/7 | 4/7 | 7/7 |
| 07 · Weaviate · Hybrid search, new winner | 14/14 | 404.0 / 710.3 | 423.5 / 842.9 | 553.9 / 869.9 | 4/7 | 2/7 | 7/7 |
| 08 · Cohort lab · Every channel improved. Did we? | 14/14 | 403.4 / 766.7 | 466.3 / 798.0 | 504.3 / 839.5 | 7/7 | 7/7 | 7/7 |
| 09 · Slack · More accounts, slower expansion | 12/12 | 408.6 / 800.5 | 437.9 / 858.5 | 531.9 / 897.1 | 6/6 | 6/6 | 6/6 |
| 10 · Microsoft · One quarter, two cloud numbers | 18/18 | 405.6 / 803.6 | 460.5 / 887.6 | 519.1 / 919.0 | 9/9 | 9/9 | 8/9 |
| Overall | 145/146 | 411.4 / 895.7 | 462.2 / 928.7 | 511.0 / 2468.0 | 52/73 | 39/73 | 72/73 |

TTFT is fetch start to first nonempty content chunk. RT ends when the SSE body closes. Both include all requests. Chunk timestamps reflect client receipt, so several deltas may share a timestamp. Frame lag includes scheduling, queueing, inference, JSON validation, browser rendering and the return trip after two animation frame callbacks. It covers all finals including holds and incorrect answers. A frame acknowledgment is a proxy for a paint opportunity. All percentiles use nearest rank.

33/61 eligible edits had both a correct patch and correct state confirmed on canvas before the next final was due. The [benchmark scores](scores.json) use processing completion instead of frame confirmation, and their latency percentiles cover only correct nonempty edits. Inspect [events.csv](events.csv) for the full request ledger and [seconds.csv](seconds.csv) for snapshots every second plus the final instant. Each SVG in frames/ records the actual rendered graph for that response.

[milliseconds.csv.gz](milliseconds.csv.gz) samples the recorded timeline at each integer millisecond. Each row references the latest acknowledged SVG, arriving speech, queue depth, latest request, elapsed RT and number of received SSE deltas. This derived index repeats a frame until the next one arrives. It does not imply a 1,000 Hz screen.

## First edit mismatches

The earliest mismatch can affect later states even when a later patch is correct. Keys marked "value" differ in their assigned value or deletion. The final column checks the entire diagram at the end of the case. The [prediction file](predictions.json) can be scored again with the standalone scorer.

| Case | First missed turn | Difference from the reference | Last state |
| --- | --- | --- | --- |
| 01 | 3 | X>A (unexpected), X>B (unexpected), X>C (unexpected) | Mismatch |
| 02 | 1 | mic>stt (value), stt>turn (value) | Mismatch |
| 03 | 4 | paid>wait (missing), lookup>paid (unexpected) | Mismatch |
| 04 | 1 | writes>old (value) | Mismatch |
| 05 | — | — | Exact |
| 06 | 5 | soil>plants (missing), plants>soil (unexpected) | Mismatch |
| 07 | 3 | k.0 (missing), k.1 (missing), k.2 (missing), k.3 (missing), k.4 (missing), bm25>lexical (unexpected) | Mismatch |
| 08 | — | — | Exact |
| 09 | — | — | Exact |
| 10 | — | — | Exact |

## Response validation

146/146 requests returned HTTP 200. The table below lists responses that failed completion, parsing or patch validation. These responses left the canvas unchanged. A valid edit can still disagree with the reference. See [scores.json](scores.json) for the expected and predicted patches.

| Case | Turn | Phase | Error | Finish | RT (ms) | Frame lag (ms) |
| --- | --- | --- | --- | --- | ---: | ---: |
| 03 | 8 | final | invalid removal | stop | 490.3 | 510.8 |

## Estimated cost in USD

[Fireworks list pricing](https://fireworks.ai/pricing) per million tokens for MiniMax M3.1 Flash on Standard serverless — $0.15 uncached input, $0.015 cached input, $0.6 output. Cached tokens are included in prompt totals. The estimate uses (prompt − cached) × input rate + cached × cache rate + completion × output rate, divided by one million. 0 responses lacked cache counts and were treated as uncached. Credits, taxes, account discounts, and invoice rounding are outside this estimate.

| Case | Prompt | Cached | Output | Estimate USD |
| --- | ---: | ---: | ---: | ---: |
| 01 · Discord · Three readers, how many reads? | 9352 | 7424 | 160 | 0.000496560 |
| 02 · LiveKit · The reply that never played | 10989 | 8192 | 204 | 0.000664830 |
| 03 · Stripe · Two triggers, one shipment | 10886 | 8576 | 190 | 0.000589140 |
| 04 · Stripe · Move a live database | 10243 | 8192 | 212 | 0.000557730 |
| 05 · Cloudflare · Who sees what? | 7828 | 6272 | 125 | 0.000402480 |
| 06 · USGS · One storm, three return paths | 9524 | 6912 | 180 | 0.000603480 |
| 07 · Weaviate · Hybrid search, new winner | 9668 | 7552 | 287 | 0.000602880 |
| 08 · Cohort lab · Every channel improved. Did we? | 9454 | 7424 | 172 | 0.000519060 |
| 09 · Slack · More accounts, slower expansion | 7950 | 6272 | 152 | 0.000436980 |
| 10 · Microsoft · One quarter, two cloud numbers | 13672 | 10240 | 235 | 0.000809400 |
| Overall | 99566 | 77056 | 1917 | 0.005682540 |
