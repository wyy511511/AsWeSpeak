# Record Fireworks responses and browser frames

Run from `Speak10/` with Node 18+ and a local installation of Chrome. Install the pinned browser-test dependency with `npm ci`. Set `CHROME_BIN` on systems where Chrome is outside the default macOS path. Put the Fireworks key in an ignored `.env` file or export it in your shell. Keep credentials out of command lines and reports.

```sh
node capture/record.mjs --live
```

This command makes **48 billable calls** to Fireworks Standard for the 1214 model across cases 02, 03 and 04. It prints a timestamped directory. The existing `run.mjs` comparison of 1017 endpoints is independent. To rebuild the offline viewer and check the captured results, substitute the printed directory below.

```sh
node capture/report.mjs recordings/RUN
node capture/verify.mjs recordings/RUN
```

The last two commands use local data only. Open `index.html`, choose a case and press **From start**. The initial view is a snapshot after turn three. Inspect each event in the ledger, use the arrow keys to move by a millisecond, or hold Shift to move by a second. The speaker and model can be on different turns when an event queues. The output graph changes at recorded frame confirmation times.

The report assumes the Standard rate card in `config.mjs` for 1214. Check [Fireworks pricing](https://fireworks.ai/pricing) before future runs. The report uses the recorded token counts and cache details. It cannot determine the balance charged to an account.

## Complete the remaining scenarios

If you have recorded 02–04 already, select the other seven explicitly. This sends **98 additional requests**. Avoid repeating a live command for an existing run.

```sh
node capture/record.mjs --live --cases=01,05,06,07,08,09,10
```

Merge the two existing runs offline. Replace the example source directories with the originals. Choose a new output directory to keep the raw recordings unchanged.

```sh
node capture/merge.mjs recordings/combined recordings/FIRST recordings/SECOND
node capture/report.mjs recordings/combined
node capture/verify.mjs recordings/combined
```

The merger verifies the environment, request settings, scheduled inputs, response IDs and committed state transitions. Repeated cases or requests fail validation. The report pools raw latencies, lists both UTC recording intervals, and separates each batch's estimated cost. The viewer uses the original frame timings and renders the recorded model state. Dashes in the numeric panels indicate missing fields. Relative bar lengths use a fixed scale per column. Compare the recorded labels and numeric values against the expected patch in the side panel.
## Six-model real streaming matrix

Run from `Speak10/`. This command executes six complete Speak10 runs sequentially: **876 billable requests**, with no retries or concurrent model runs. Each run uses `stream: true`, one FIFO consumer, the original 1× transcript schedule, and a fresh empty diagram per case.

```sh
node capture/stream-matrix.mjs --live
```

The default output is `results/2026-12-20-streaming-matrix/`. To resume an interrupted matrix, move any incomplete model directory aside and run the same command; complete 146-request model directories are skipped. To run just one configuration:

```sh
node capture/record.mjs --live --config=kimi-k3p1-pro-ultra --output=results/kimi-stream
```

Available configurations are `deepseek-1214-standard`, `deepseek-1214-ultra`, `kimi-k3p1-pro-standard`, `kimi-k3p1-pro-ultra`, `glm-5p3-flash-standard`, and `minimax-m3p1-flash-standard`. Model IDs, token limits, reasoning settings and price estimates are defined in `capture/config.mjs`.

After capture, build every standalone report and the combined model-switching replay, then verify all 876 raw streams and SVGs:

```sh
for model in deepseek-1214-standard deepseek-1214-ultra kimi-k3p1-pro-standard kimi-k3p1-pro-ultra glm-5p3-flash-standard minimax-m3p1-flash-standard; do
  node capture/report.mjs "results/2026-12-20-streaming-matrix/$model"
done
node capture/stream-matrix-report.mjs results/2026-12-20-streaming-matrix
node capture/verify-matrix.mjs results/2026-12-20-streaming-matrix
```

Open `results/2026-12-20-streaming-matrix/index.html`. The model menu and comparison table switch all ten cases. The response panel reveals content at recorded SSE delta times. TTFT is fetch start to first nonempty `delta.content`; SSE counts all parsed `data:` events; RT ends at body close. Frame lag is scheduled input due time to the recorded double-rAF acknowledgment after DOM replacement. Each event links to the exact SVG acknowledged by the browser. Raw SSE events, request payloads, response IDs, usage and errors remain in each `trace.json`; reporting writes a separate derived `view.json` without rewriting the raw trace.

These are real network and browser measurements, not estimates reconstructed from non-streaming responses. Audio capture, ASR and physical-display latency are excluded. Costs are estimates from returned usage and configured public list rates, not invoice totals.
