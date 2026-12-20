# As We Speak · Fireworks inference recording

2026-12-20T18:19:08.485Z through 2026-12-20T18:24:52.164Z (UTC). Open [the standalone replay](index.html) locally. All diagrams use model predictions. The answer key is loaded after inference for scoring only.

## Conditions

- Provider and tier — Fireworks AI, Standard serverless. Model ID `accounts/fireworks/models/deepseek-v4p1-flash-1214`. Endpoint `https://api.fireworks.ai/inference/v1/chat/completions`.
- Parameters — `{"model":"accounts/fireworks/models/deepseek-v4p1-flash-1214","temperature":0,"max_tokens":512,"top_k":40,"presence_penalty":0,"frequency_penalty":0,"stream":true,"stream_options":{"include_usage":true},"reasoning_effort":"none"}`. Text only. The benchmark caps responses at 512 tokens. The sample image is excluded.
- Each case ran once at 1× in the order shown below. Each batch used a separate process, without pre-warming or retries. Each utterance releases one partial at 42% and one final at 100%. One FIFO consumer. Every response is recorded. Only valid finals modify state. Request timeout 30000 ms.
- Host — darwin x64 22.6.0, Node v18.17.0, headless Chrome 159.0.8154.112. Within each batch, one page is reused and reset to an empty graph for each case. Audio, ASR and physical display latency are excluded.
- The system prompt, user payloads, returned model and request IDs, SSE deltas, token usage, finish reasons, errors, committed states and relative timings are in [trace.json](trace.json). Relative times use a monotonic clock reset at each case. UTC timestamps use the client clock.

## Recording batches

| Order | Cases | Start (UTC) | End (UTC) | Requests | Exact edits | Exact states | Estimated USD |
| --- | --- | --- | --- | ---: | ---: | ---: | ---: |
| 1 | 01, 02, 03, 04, 05, 06, 07, 08, 09, 10 | 2026-12-20T18:19:08.485Z | 2026-12-20T18:24:52.164Z | 146 | 54/73 | 45/73 | 0.006053826 |

All timestamps and response IDs belong to the original runs. The playback menu is sorted by case number. Overall percentiles pool individual observations. They are not averages of the case percentiles.

## Latency in milliseconds

| Case | Valid JSON edits | TTFT p50 / p95 | RT p50 / p95 | Final to frame p50 / p95 | Exact edits | Exact states | Partial holds |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 01 · Discord · Three readers, how many reads? | 14/14 | 401.3 / 1028.7 | 430.8 / 1049.7 | 450.5 / 467.3 | 5/7 | 2/7 | 7/7 |
| 02 · LiveKit · The reply that never played | 15/16 | 419.0 / 769.3 | 460.8 / 1995.1 | 506.9 / 2024.4 | 1/8 | 0/8 | 8/8 |
| 03 · Stripe · Two triggers, one shipment | 16/16 | 398.4 / 595.3 | 427.6 / 604.7 | 506.9 / 596.3 | 5/8 | 3/8 | 8/8 |
| 04 · Stripe · Move a live database | 16/16 | 425.3 / 636.1 | 461.9 / 657.5 | 471.5 / 670.8 | 2/8 | 2/8 | 8/8 |
| 05 · Cloudflare · Who sees what? | 12/12 | 418.9 / 621.3 | 444.2 / 631.2 | 485.4 / 652.0 | 5/6 | 2/6 | 6/6 |
| 06 · USGS · One storm, three return paths | 14/14 | 411.3 / 609.2 | 449.1 / 647.4 | 494.2 / 675.3 | 7/7 | 7/7 | 7/7 |
| 07 · Weaviate · Hybrid search, new winner | 14/14 | 413.0 / 704.8 | 448.4 / 714.8 | 574.1 / 642.4 | 7/7 | 7/7 | 7/7 |
| 08 · Cohort lab · Every channel improved. Did we? | 14/14 | 421.3 / 677.5 | 458.4 / 697.6 | 485.7 / 743.4 | 7/7 | 7/7 | 7/7 |
| 09 · Slack · More accounts, slower expansion | 12/12 | 413.6 / 498.4 | 427.4 / 568.4 | 513.1 / 597.9 | 6/6 | 6/6 | 6/6 |
| 10 · Microsoft · One quarter, two cloud numbers | 18/18 | 415.9 / 554.7 | 429.8 / 562.0 | 483.0 / 601.5 | 9/9 | 9/9 | 9/9 |
| Overall | 145/146 | 415.5 / 636.1 | 445.5 / 657.5 | 494.2 / 743.4 | 54/73 | 45/73 | 73/73 |

TTFT is fetch start to first nonempty content chunk. RT ends when the SSE body closes. Both include all requests. Chunk timestamps reflect client receipt, so several deltas may share a timestamp. Frame lag includes scheduling, queueing, inference, JSON validation, browser rendering and the return trip after two animation frame callbacks. It covers all finals including holds and incorrect answers. A frame acknowledgment is a proxy for a paint opportunity. All percentiles use nearest rank.

38/61 eligible edits had both a correct patch and correct state confirmed on canvas before the next final was due. The [benchmark scores](scores.json) use processing completion instead of frame confirmation, and their latency percentiles cover only correct nonempty edits. Inspect [events.csv](events.csv) for the full request ledger and [seconds.csv](seconds.csv) for snapshots every second plus the final instant. Each SVG in frames/ records the actual rendered graph for that response.

[milliseconds.csv.gz](milliseconds.csv.gz) samples the recorded timeline at each integer millisecond. Each row references the latest acknowledged SVG, arriving speech, queue depth, latest request, elapsed RT and number of received SSE deltas. This derived index repeats a frame until the next one arrives. It does not imply a 1,000 Hz screen.

## First edit mismatches

The earliest mismatch can affect later states even when a later patch is correct. Keys marked "value" differ in their assigned value or deletion. The final column checks the entire diagram at the end of the case. The [prediction file](predictions.json) can be scored again with the standalone scorer.

| Case | First missed turn | Difference from the reference | Last state |
| --- | --- | --- | --- |
| 01 | 3 | A>X (missing), service>X (unexpected) | Mismatch |
| 02 | 1 | mic>stt (value), stt>draft (value), stt>turn (value) | Mismatch |
| 03 | 4 | paid>wait (missing), checkout>hook (unexpected), lookup>paid (unexpected) | Mismatch |
| 04 | 2 | old>new (missing), writes>new (unexpected) | Exact |
| 05 | 3 | gateway>origin (unexpected), origin>gateway (unexpected) | Mismatch |
| 06 | — | — | Exact |
| 07 | — | — | Exact |
| 08 | — | — | Exact |
| 09 | — | — | Exact |
| 10 | — | — | Exact |

## Response validation

146/146 requests returned HTTP 200. The table below lists responses that failed completion, parsing or patch validation. These responses left the canvas unchanged. A valid edit can still disagree with the reference. See [scores.json](scores.json) for the expected and predicted patches.

| Case | Turn | Phase | Error | Finish | RT (ms) | Frame lag (ms) |
| --- | --- | --- | --- | --- | ---: | ---: |
| 02 | 7 | final | Incomplete response | length | 1995.1 | 2024.4 |

## Estimated cost in USD

[Fireworks list pricing](https://fireworks.ai/pricing) per million tokens for DeepSeek V4.1 Flash 1214 on Standard serverless — $0.15 uncached input, $0.003 cached input, $0.6 output. Cached tokens are included in prompt totals. The estimate uses (prompt − cached) × input rate + cached × cache rate + completion × output rate, divided by one million. 0 responses lacked cache counts and were treated as uncached. Credits, taxes, account discounts, and invoice rounding are outside this estimate.

| Case | Prompt | Cached | Output | Estimate USD |
| --- | ---: | ---: | ---: | ---: |
| 01 · Discord · Three readers, how many reads? | 7041 | 3882 | 169 | 0.000586896 |
| 02 · LiveKit · The reply that never played | 8731 | 5070 | 728 | 0.001001160 |
| 03 · Stripe · Two triggers, one shipment | 8420 | 5306 | 208 | 0.000607818 |
| 04 · Stripe · Move a live database | 7572 | 4740 | 222 | 0.000572220 |
| 05 · Cloudflare · Who sees what? | 5907 | 3754 | 151 | 0.000424812 |
| 06 · USGS · One storm, three return paths | 7417 | 4574 | 195 | 0.000557172 |
| 07 · Weaviate · Hybrid search, new winner | 7977 | 5046 | 222 | 0.000587988 |
| 08 · Cohort lab · Every channel improved. Did we? | 7306 | 4640 | 183 | 0.000523620 |
| 09 · Slack · More accounts, slower expansion | 6071 | 3834 | 158 | 0.000441852 |
| 10 · Microsoft · One quarter, two cloud numbers | 10951 | 7046 | 239 | 0.000750288 |
| Overall | 77393 | 47892 | 2475 | 0.006053826 |
