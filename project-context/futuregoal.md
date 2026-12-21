# Future goals

**Let the speaker think out loud in their own language while each listener follows the same diagram in theirs.** When the speaker mentions a familiar screenshot, bring it into the explanation at the right moment.

## Where the app stands

The current demo supports English speech and [nine audience display languages](../app/README.md#live-audience-links). The next step is to let the speaker choose an input language independently.

- [Speech input](../app/src/lib/useSpeechToText.ts) uses the browser's `SpeechRecognition` or `webkitSpeechRecognition`, currently fixed to `en-US`. The separate microphone stream drives the level meter. The browser may use its own speech service.
- [The live app](../app/src/App.tsx) displays interim text and queues only finalized phrases for diagram updates. The app sends text and graph context to its server, which calls Fireworks. The app does not forward microphone audio to Fireworks. Typed input is also available.
- [The streaming benchmark](../Speak10/results/2026-12-20-streaming-matrix/README.md) replays timed text and tests both partial and final requests. Its timings exclude speech recognition, so they cannot tell us how well the microphone experience works.

## One conversation, several display languages

In a design review, a Mandarin speaker explains that the mobile app sends orders to the order service. An English-speaking listener sees **Mobile app → sends orders to → Order service**. A Chinese-speaking listener sees the same nodes and connection in Chinese. The speaker corrects “mobile app” to “web app.” Both views replace the same node and keep the order service in place.

Add a spoken language selector to the presenter workspace. Test a correction on two audience devices while one listener changes display languages.

- Keep a single committed graph. The [server currently validates ASCII keys](../app/shared/diagram.mjs), and [the canvas](../app/src/components/DiagramCanvas.tsx) often uses those keys as labels. Give entities stable IDs and localize node labels, edge verbs and captions separately. Preserve product names, numbers, units and arrow directions.
- Apply a correction to the graph once. Attach translations to that revision so a late translation cannot restore a removed connection. If a translation is still pending, show the original wording and keep the diagram stable.
- Test the same sequence in both directions, including a question that should leave the drawing unchanged. Ask listeners which component receives orders after the correction. Check whether they can answer before the next step depends on it.

## Multilingual streaming Voice AI

**The next experiment goes beyond the Buildathon demo.** We want to find out whether a dedicated multilingual recognizer improves the accuracy of live diagrams and slides enough to justify any extra delay. The current browser recognizer can mishear a product name, lose a correction or wait through a pause before finalizing a phrase. We have yet to measure how often these errors reach the audience.

### Proposed cascaded design

```text
Live microphone audio
  → Streaming multilingual speech recognition
      ├─ Interim words → Presenter preview
      └─ Confirmed phrase + current canvas → Fireworks
          → Validated edit applied to the shared state
          → Translated labels and a rendered frame on each listener’s device
```

During “fifty percent … sorry, fifteen percent,” the recognizer may revise its transcript several times. Let the presenter see interim words. Commit only confirmed phrases. If the first figure has already appeared, replace it in place and prevent a delayed translation from restoring it. Compare how long listeners see the wrong number under different settings for detecting the end of a phrase.

Evaluate newer Voice AI services that support streaming speech-to-text, interim revisions and the target languages. Consider Fish Audio if its speech recognition offering meets those requirements. Check audio retention, device support and price per minute before selecting a provider. Use the browser as the baseline and keep typed input available.

### Compare the same explanations end to end

1. Record English and Mandarin versions of the [Stripe migration and founder pitch](../Speak10/KEY.md) with consenting speakers. Include technical names, numbers, pauses, corrections and switches between languages. Use the [guided voice scripts](../app/test-scripts/) for additional live trials.
2. Compare the browser and dedicated recognizers on the same audio where supported. Keep the editor model, prompt, initial canvas and audience language fixed. Replay a human-verified transcript as a control to help distinguish recognition errors from editing and translation errors. Report unsupported browser languages separately.
3. Mark when the speaker has supplied enough information for each change and when the next statement depends on it. Capture transcript revisions, phrase confirmation, model response, validation, translation and audience rendering. Align the audio and audience screen recording on one timeline so device clock differences do not distort the result.

| Measure | What to report |
| --- | --- |
| Speech accuracy | Errors in names, numbers, units and corrections, broken down by spoken language. |
| End-to-end visual accuracy | Share of required updates that produce the correct full visual in the listener’s language. Count missing updates as failures and track unintended edits during questions. |
| Time to Correct Visual | Median and p95 elapsed time from enough spoken information to the first correct visible frame. Report never-correct updates separately. |
| On-time Visual Rate | Share of updates with a marked dependency that are correct and visible before the dependent statement begins. Include missed updates in the denominator. |
| Listener experience | Ask which table receives writes or which conversion rate belongs on the slide. Compare correct answers and requests for repetition across both pipelines. |

A recognizer can transcribe more words correctly yet wait too long to confirm a phrase. Favor the pipeline that helps listeners answer correctly in time. Publish results by language alongside latency and cost. The [existing streaming results](../Speak10/results/2026-12-20-streaming-matrix/README.md) use the next scheduled final transcript as a deadline proxy. In particular, DeepSeek’s 188.9 ms median measures the model response only.

## Bring local images into the live canvas

Before the talk, the presenter selects a local folder of approved images. For each image, they can set a short title, aliases in the languages they use, and an optional caption. For example, the phrase “checkout screen” in either language can refer to `checkout.png`.

1. On a confirmed mention, show the matching screenshot beside the relevant node. Keep the rest of the diagram visible. An interim phrase or a negation such as “don’t show checkout” should never flash an image.
2. If the presenter corrects the reference to “receipt screen,” replace the image in place. If two images match, offer a private chooser. If none match, keep the current canvas unchanged.
3. Start with a presenter-owned display. Keep files and paths local, and exclude them from model requests and [session proofs](../app/README.md#local-history-and-github-proof). For remote viewers, share only images the presenter explicitly approves. Show a translated caption when an image is unavailable.

**First combined demo** — Speak Mandarin, show the order flow in English, correct the client, then mention the checkout screen. Verify that the right image appears once, the obsolete client stays removed, and switching the listener's language preserves the graph and image.
