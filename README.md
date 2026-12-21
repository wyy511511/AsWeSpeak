# As We Speak

**Turn a spoken explanation into a diagram or slide that changes as you think out loud.** When a buyer asks a question you didn’t prepare a slide for, you can draw the answer by talking. Each listener can follow the same live canvas in their own language.

**[Try Live Product Demo](https://as-we-speak.pages.dev/)** · [Explore all ten cases](Speak10/KEY.md) · [Compare actual results](Speak10/CASES.md) · [Replay a run](#replay-a-run-without-an-api-key) · [Roadmap](project-context/futuregoal.md)

The hosted demo has limited Fireworks API credit. You can speak or type to edit a real diagram or slide without your own key while credits last. Uptime and credit availability aren’t guaranteed. If the demo is offline or out of credit, [bring your own key](#bring-your-own-key) or [watch a recorded run](#replay-a-run-without-an-api-key).

## We think in branches. We speak in sequences.

A speaker can explore an alternative, correct a detail and come back to the original plan in three sentences. The audience has to remember which parts still hold. As We Speak keeps that picture on screen and updates it as the explanation unfolds.

<table>
  <tr>
    <td width="50%" align="center">
      <strong>Technical sales</strong> · <a href="Speak10/KEY.md#02-livekit--the-reply-that-never-played">LiveKit</a><br>
      <a href="Speak10/visuals/02.svg"><img src="Speak10/visuals/02.svg" width="100%" alt="LiveKit voice agent buffering a draft and releasing only approved audio"></a>
    </td>
    <td width="50%" align="center">
      <strong>Education</strong> · <a href="Speak10/KEY.md#06-usgs--one-storm-three-return-paths">USGS</a><br>
      <a href="Speak10/visuals/06.svg"><img src="Speak10/visuals/06.svg" width="100%" alt="Rainfall returning to the water cycle through surface runoff, groundwater and plants"></a>
    </td>
  </tr>
  <tr>
    <td width="50%" align="center">
      <strong>Investor pitches</strong> · <a href="Speak10/KEY.md#08-cohort-lab--every-channel-improved-did-we">Sample startup</a><br>
      <a href="Speak10/visuals/08.svg"><img src="Speak10/visuals/08.svg" width="100%" alt="Two channels improve while a shift in signup mix lowers overall conversion"></a>
    </td>
    <td width="50%" align="center">
      <strong>Earnings calls</strong> · <a href="Speak10/KEY.md#10-microsoft--one-quarter-two-cloud-numbers">Microsoft FY25 Q4</a><br>
      <a href="Speak10/visuals/10.svg"><img src="Speak10/visuals/10.svg" width="100%" alt="Microsoft quarterly revenue, cloud metrics and next-quarter guidance"></a>
    </td>
  </tr>
</table>

*Select a reference visual to enlarge it, or follow the case name to see the script and expected edits.*

For an interview or keynote rehearsal, explain a project once and look at the resulting canvas. Can someone trace the decision you made, the alternative you ruled out and the impact of your work?

### One slide that answers a follow-up question

In our sample founder pitch, self-serve conversion rose from 10% to 15% and sales-led conversion rose from 40% to 50%. Yet overall conversion **fell from 37% to 18.5%**. The lower-converting channel went from 10% to 90% of signups. When the founder asks whether to report a simple average of 32.5%, the recorded edit leaves the underlying counts unchanged.

Compare the [sample pitch script](Speak10/KEY.md#08-cohort-lab--every-channel-improved-did-we) with the [recorded DeepSeek table at turn 6](Speak10/results/2026-12-20-streaming-matrix/deepseek-1214-ultra/frames/08-06-final.svg).

## Explore the ten benchmark tasks

1. **[Read the task definitions](Speak10/KEY.md).** See each source, the speaker’s words, the expected change at every turn and the reference visual.
2. **[Compare the recorded results](Speak10/CASES.md).** Check how often DeepSeek and Kimi reproduced the full visual state in each case.
3. **[Replay the model responses](#replay-a-run-without-an-api-key).** Follow each request from the first token to the rendered frame.

## What does “fast enough” mean?

If a speaker says “move the reads” and then asks “can we retire the old table?”, the audience needs the **correct** diagram before the question. A quick answer with the wrong write path can mislead everyone in the room.

**Speak10** replays 73 scripted utterances across ten cases. Nine draw on published engineering articles, documentation, educational material, filings and earnings releases. We wrote the scripts and answer keys. Case 08 is an original founder pitch. The input clock simulates speech, releasing a partial transcript at 42% of each utterance and the final text at 100%. Fireworks served real streaming requests, and a browser rendered the responses.

| Model | Tier | First token p50 | Full response p50 | Exact edits | Exact states | On time |
| --- | --- | ---: | ---: | ---: | ---: | ---: |
| DeepSeek V4.1 Flash 1214 | Standard | 415.5 ms | 445.5 ms | 54/73 | 45/73 | 38/61 |
| DeepSeek V4.1 Flash 1214 | Ultra-fast | **178.9 ms** | **188.9 ms** | 54/73 | 44/73 | 38/61 |
| Kimi K3.1 Pro | Standard | 692.3 ms | 760.6 ms | 65/73 | 61/73 | 48/61 |
| Kimi K3.1 Pro | Ultra-fast | 375.7 ms | 398.0 ms | **67/73** | **63/73** | **52/61** |
| GLM 5.3 Flash | Standard | 561.6 ms | 619.7 ms | 65/73 | 59/73 | 49/61 |
| MiniMax M3.1 Flash | Standard | 411.4 ms | 462.2 ms | 52/73 | 39/73 | 33/61 |

- **Speed.** DeepSeek’s median full response time fell 58% on Ultra-fast. The 188.9 ms measures request start to stream close. Its first content token arrived in 178.9 ms at the median.
- **Accuracy.** An exact edit matches the expected change. An exact state matches the entire resulting diagram or slide. Earlier errors can persist through later correct edits.
- **On time.** Both must match and the browser must acknowledge the updated frame before the next scheduled final phrase. This leaves 61 eligible changes after excluding holds and last turns. Kimi Ultra-fast led with 52/61 (85%). Both DeepSeek tiers scored 38/61.

These are single runs per configuration, 146 requests each. The next phrase is a proxy for when the audience needs an update. The benchmark excludes microphone recognition, audience translation and physical display latency. Measuring listener comprehension or sales outcomes would require a user study.

[All 876 requests, errors, tail latency and cost estimates](Speak10/results/2026-12-20-streaming-matrix/README.md) · [How to reproduce the streaming capture](Speak10/capture/README.md) · [Offline reference viewer](Speak10/Speak10.html) · [PDF answer key](Speak10/Speak10_Answers.pdf)

## Replay a run without an API key

[Download the interactive replay](https://github.com/wyy511511/AsWeSpeak/raw/refs/heads/main/Speak10/results/2026-12-20-streaming-matrix/index.html) and open the saved HTML file in a browser. After cloning, you can open [the same file](Speak10/results/2026-12-20-streaming-matrix/index.html) directly. GitHub’s file preview only shows the source.

1. Choose **DeepSeek V4.1 Flash · Ultra-fast** and **08**, then click **From start**. Watch the table fill in as each phrase arrives.
2. Switch to **04** and **Kimi K3.1 Pro · Ultra-fast**. Step through turns 4–7. A correct change to the write path can still leave an earlier mistake on screen.
3. Inspect the request, streamed response, timestamps and rendered frame. [The case guide](Speak10/CASES.md) pairs every recording with its source and expected behavior.

## Bring your own key

If the [hosted demo](https://as-we-speak.pages.dev/) is unavailable, run the app locally or [deploy it to your own Cloudflare account](app/README.md#deploy-to-your-cloudflare-account). Keep your Fireworks API key on your own server.

**Inference cost.** A full ten-task Speak10 run with one model made 146 requests. Estimated inference cost was **under $0.10 for five of the six configurations** we measured. DeepSeek V4.1 Flash Ultra-fast cost about **$0.018** for all ten tasks. Kimi K3.1 Pro cost about $0.094 on Standard and $0.471 on Ultra-fast. [See the recorded usage and estimates](Speak10/results/2026-12-20-streaming-matrix/README.md). Live costs vary with the model, session length and translation requests.

**Setup costs.** The inference estimates exclude hosting and coding-agent tokens. You can deploy the existing code without a coding agent. If you use one for setup, **$10** is a suggested starting budget. Actual usage may vary.

### Run locally

From the repo root on macOS or Linux, use Node.js 22 and npm.

```sh
cd app
npm ci
npm run present
```

Open [presentation mode](http://127.0.0.1:5180/presentation). The recorded water cycle, earnings call and founder pitch work without a key. **Beautify** shows a prepared illustration. The replay preserves the model’s original frames and scores.

For live editing, set `FIREWORKS_API_KEY` in a local `app/.env` using [the example](app/.env.example), then restart the server. Live requests can incur charges. The presentation command disables automatic GitHub publishing. Session history stays on disk.

1. Open the [workspace](http://127.0.0.1:5180/) in Chrome or Edge. Click **Start speaking** or type each sentence separately.
2. Say “The client sends requests to the API. The API reads from the database.” Then correct yourself. “Actually, the API reads from the cache.”
3. Click **Share live** and open the link in a second browser window. Choose a different display language and follow the same correction.

[App setup and privacy](app/README.md) · [Live architecture demo script](presentation/fireworks-live-demo.md) · [Practice scripts](app/test-scripts/) · [Roadmap](project-context/futuregoal.md)

## How we used Fireworks

![Codex uses Fireworks Nexus and Kimi for development. The live backend calls Kimi or DeepSeek through the Fireworks Inference API gateway on the Ultra-fast tier.](app/public/presentation-media/fireworks-flow.svg)

**Development.** For the Fireworks Ultra-fast Buildathon, I connected Codex to Fireworks Nexus and used Kimi K3.1 Pro to build the interface, implement the benchmark and inspect replay results.

**Live inference.** The browser displays interim speech and submits finalized phrases. The server sends the phrase, prior context and current canvas to the Fireworks Inference API gateway on the Ultra-fast tier. Kimi K3.1 Pro or DeepSeek V4.1 Flash proposes a structured edit. The [live server](app/shared/diagram.mjs) requests a complete JSON response, validates the edit and streams committed updates to audience browsers over Server-Sent Events. The [benchmark capture](Speak10/capture/README.md) separately enables token streaming from Fireworks. Listeners can choose from nine display languages.

[Benchmark runner and scoring](Speak10/README.md) · [Project context](project-context/README.md)

## [Roadmap](project-context/futuregoal.md)

**Our next step is to improve accuracy from speech to screen.** The live demo relies on the browser’s English speech recognition. If it hears “fifty” when a founder says “fifteen,” even a perfectly executed edit can put the wrong number on the slide. Speak10 starts with timed text, so its scores leave this part of the experience unmeasured.

[🌟🌟🌟🌟🌟 Multilingual streaming Voice AI](project-context/futuregoal.md) is our next priority. We’ll compare speech recognition accuracy, end-to-end latency and how often listeners need the speaker to repeat a detail.
