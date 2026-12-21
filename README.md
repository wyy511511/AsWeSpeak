# As We Speak

**Turn a spoken explanation into a diagram/slide that changes as the speaker thinks out loud.**

> The live microphone app is now available in [`app/`](app/). Run it with `cd app && npm install && npm run dev`, and see [the app guide](app/README.md) for Fireworks API setup.

Built for the **Fireworks Ultra Fast Nexus Hackathon**. This repository contains Speak10, a benchmark and an offline viewer for testing whether a model can keep a diagram accurate as an explanation unfolds.

[Open the six-model real SSE replay](Speak10/results/2026-12-20-streaming-matrix/index.html) · [Explore the ten scenarios](Speak10/KEY.md) · [Run the benchmark](Speak10/README.md)

## Presentation mode

Run `cd app && npm install && npm run present`, then open [the interactive presentation](http://127.0.0.1:5180/presentation). This command disables automatic transcript pushes. The live architecture demo and Nexus section share the same canvas. Explore the [speaker guide](app/README.md#presentation-mode), [V2 script](presentation/v2.md) and [opening slide](presentation/v2-opening.pptx).

## Thinking out loud at work

A speaker can hold several branches of a decision in mind at once. A listener hears one sentence at a time. By the time the speaker has followed a side effect to its conclusion, the listener may have lost track of which assumption led there.

Imagine a design review. An engineer explains a database migration, wonders aloud whether the old table can go, then changes the write path. A teammate joining halfway through needs to know which table still accepts writes. The difference between a question and a decision matters.

| What the engineer says | What the audience should see |
| --- | --- |
| “Move just the reads to Subscriptions.” | Reads move to the new table. Writes still start at Customers and flow to Subscriptions. |
| “Can we retire Customers already?” | The diagram stays put. The old table still handles writes. |
| “Now reverse the writes.” | Subscriptions becomes primary. The archive path points back to Customers. |

![Migration after the read switch, with Customers still receiving writes and both tables feeding a comparison](Speak10/answers/04-05.svg)

*Reference frame from case 04, just before the question. Step through turns 5–7 in the viewer to see the write path reverse.*

The same idea applies to a personal project update or a one-on-one. A speaker can explore alternatives, trace their consequences, and return to the original decision while the listener keeps a shared picture of what has actually changed.

## Try it in a minute

Open [Speak10/Speak10.html](Speak10/Speak10.html) locally in a browser. Pick **04 · Stripe**, then use the arrow keys to step through the explanation. Expand the patch and state panel to see the individual edit alongside the full diagram state. The viewer replays prepared reference frames and works offline.

To see how a backlog builds, run this from the repository root with Node.js 22 or later. No packages or API key are needed.

```sh
cd Speak10
node test.mjs
node run.mjs --case=02 --speed=2 --mock-ms=1500
```

The mock takes 1.5 seconds per request. Watch the arrival and queue times as the next phrase comes in while the previous one is still being processed. The mock returns empty edits and produces no model scores.

## What Speak10 measures

The ten scenarios cover system design, voice agents, payments, search, teaching, and financial reporting. Each of the **73 utterances** has a tentative transcript, a final transcript, an expected edit, and a reference state.

1. A clock releases the tentative text at 42% of the utterance and the final text at its end. The clock keeps running while requests queue.
2. The model sees the current transcript, the previous final utterance, its own committed state, and a scenario vocabulary. Tentative responses are checked for premature edits. Only valid final edits change the state.
3. The scorer checks both the edit and the resulting state. A correct update counts as on time only if it finishes before the next final transcript is due.

For a **Fireworks Standard vs. Ultra-fast** comparison, run both modes on the same script at the same speed. Compare correctness, the share of updates that arrive on time, and the 95th-percentile delay including the queue. [The runner guide](Speak10/README.md) covers API setup, costs, and scoring.

### Scope

The core benchmark uses timed text replay and scores structured JSON edits. The capture runner additionally records real Fireworks SSE deltas and renders every predicted state in headless Chrome, saving all 876 response SVGs for the six-model matrix. Microphone capture, speech recognition and physical-display latency remain outside this benchmark.
