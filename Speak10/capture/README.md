# Record Fireworks responses and browser frames

Run from `Speak10/` with Node 22+, Playwright and a local installation of Chrome. Set `CHROME_BIN` on systems where Chrome is outside the default macOS path. Put the Fireworks key in an ignored `.env` file or export it in your shell. Keep credentials out of command lines and reports.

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
