# Speak10 runner guide

Speak10 evaluates how a model updates a structured diagram or chart over a sequence of spoken statements. Use [the viewer](Speak10.html) for reference playback and [the answer key](KEY.md) for scripts, sources, and expected states. The [original PDF](Speak10_Answers.pdf) includes Chinese annotations.

[Explore all ten tasks](KEY.md) · [Compare recorded results by case](CASES.md) · [Streaming results](results/2026-12-20-streaming-matrix/README.md) · [Capture a new streaming run](capture/README.md)

## Offline checks

Run all commands below inside `Speak10/` with Node.js 22 or later. The core runner has no npm dependencies; the browser capture runner uses Playwright and local Chrome.

```sh
node test.mjs
node run.mjs --case=02
node run.mjs --case=02 --speed=2 --mock-ms=300
```

The test suite checks reference answers, invalid edits, timing, and all 73 SVG frames. A dry run prints the request plan. The mock replays the script with a fixed delay and empty edits. Neither produces model results.

## Fireworks comparison

Put `FIREWORKS_API_KEY=your_key_here` in an untracked `.env` file in this directory, or export the variable and omit `--env-file=.env`. Check endpoint access and pricing before using `--live`. Each command below sends **16 potentially billable requests**. Remove `--case=02` to send **146 requests per mode** across all ten scenarios.

```sh
node --env-file=.env run.mjs --mode=standard --case=02 --speed=1 --live
node --env-file=.env run.mjs --mode=ultra --case=02 --speed=1 --live
```

The endpoint IDs for DeepSeek V4.1 Flash 1017 are in [run.mjs](run.mjs). Use the same speed and cases for both modes. Alternate run order across trials to reduce warm-up effects. Save the endpoint IDs with your results.

To test another Fireworks model, pass `--model` and a file-name `--label`. For example:

```sh
node run.mjs --mode=ultra --model=accounts/fireworks/routers/deepseek-v4p1-flash-1214-ultrafast --label=deepseek-1214 --reasoning-effort=none --speed=1 --live
```

`--max-tokens` defaults to 512. GLM 5.3 Flash is thinking-only on Fireworks; use `--reasoning-effort=low --max-tokens=2048` rather than disabling reasoning. The [2026-12-20 model matrix](results/2026-12-20-model-matrix/README.md) archives six historical **non-streaming API** runs. For the six-configuration **real SSE + browser-frame** matrix (876 requests), open [the streaming replay](results/2026-12-20-streaming-matrix/index.html) and follow [the capture guide](capture/README.md).

The runner prints a scoring command after each live run. Substitute the actual file name. Include the two-digit case ID for a single case, or omit it for a full run.

```sh
node score.mjs pred-ultra-stream-EXAMPLE.json 02
```

The scorer writes a local `scores-*.json` report with per-turn mismatches. Prediction and score files are ignored by Git.

## Timing model

The [replay clock](replay.mjs) schedules each utterance for `durationMs / speed` milliseconds. At 1× the first sentence in case 01 produces a partial at 1,806 ms and a final at 4,300 ms. At 2× those events move to 903 ms and 2,150 ms. The viewer has separate playback controls.

In `run.mjs`, each event creates a separate **non-streaming** Chat Completions request with a complete JSON response. Here “stream” describes only the simulated transcript input. Use `capture/stream-matrix.mjs` for actual `stream: true` SSE capture and measured browser frames. The clock runs independently of the single first-in, first-out consumer. No queued events are dropped. The next scenario starts after the current queue drains. Use `--serial` without `--speed` for a baseline with only final transcripts and no scheduled pauses (73 requests for a full run).

| Field | Meaning |
| --- | --- |
| `dueMs`, `arrivedMs` | Scheduled arrival and actual enqueue time, measured from scenario start |
| `sentMs`, `doneMs` | Request start and completion of response processing |
| `queueMs` | Time waiting after arrival |
| `ms` | Request and processing time |
| `lagMs` | Time from scheduled arrival to completion, including scheduling and queue delays |

Each final result contains its tentative result under `partial`. Audio capture, speech recognition, and screen rendering are excluded.

## Edit protocol

[inputs.json](inputs.json) contains the transcripts, durations, and vocabulary. The model receives [the director prompt](DIRECTOR.txt), the vocabulary, its own committed state, the previous final utterance, the current segment, and its phase in stream mode. It never receives future text or reference answers.

Start each case with an empty object. Edge keys use `from>to`. Attribute keys follow the case vocabulary. A string adds or replaces a value, and `null` removes it. Return only the changes in the current utterance, together in one patch. The required response for a tentative transcript or a question that adds no facts is `{"patch":{}}`.

A custom runner can submit ordered predictions in this format. Missing turns count as failures. With no timing fields, timing metrics are unavailable.

```json
[
  {"id":"01","turns":[
    {"turn":1,"patch":{"A>router":"request","B>router":"request","C>router":"request"}},
    {"turn":2,"patch":{"router>service":"route"}}
  ]}
]
```

## Reading scores

| Metric | Interpretation |
| --- | --- |
| edits / states | Exact patch and cumulative state matches, each out of 73 |
| patchF1 / stateF1 | Mean per-turn F1 over exact key-value pairs. Two empty sets score 1 and invalid responses score 0. |
| holds | Valid empty patches on 11 final statements that require no change |
| revisions | Both edit and state correct on 8 revisions |
| partialHolds | Fraction of tentative transcripts receiving a valid empty patch |
| onTime | Correct edit and state before the next scheduled final, across 61 eligible updates. Serial runs compare request time with the next original utterance duration. |
| p50ms / p95ms | Request time for correct nonempty updates |
| p50LagMs / p95LagMs | Total delay for correct nonempty updates |
| p95QueueMs | Queue delay across processed final transcripts |

Read percentiles alongside errors and accuracy. A model can produce fast correct answers on easy turns and fail the difficult ones. This is a controlled vocabulary task. Layout quality and open-ended diagram generation require separate evaluation.

## Source files

Edit `src/data.py` for scripts and annotations, `src/art.py` for drawings, and `src/frame.html` for playback. Run `python3 -m src.export` here to rebuild the viewer, inputs, answer key, and SVGs. [answers/gold.json](answers/gold.json) stores each expected edit, state, and scoring note. The original PDF is separate from this export.
