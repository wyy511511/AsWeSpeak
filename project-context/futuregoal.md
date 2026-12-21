# Future goals

## ✅ Completed · One conversation, nine audience languages

Each listener can open [Share live](../app/README.md#live-audience-links) and choose English, Simplified Chinese, Spanish, French, German, Japanese, Korean, Portuguese or Hindi. The server translates transcript text and visual labels while preserving the shared graph. Listeners can switch languages independently during a talk.

For example, a presenter can explain a system in English while a buyer follows the diagram in Chinese. When the presenter changes “mobile app” to “web app,” both views follow the same correction.

## 🌟🌟🌟🌟🌟 Multilingual streaming Voice AI

**The next experiment goes beyond the Buildathon demo.** We want to find out whether a dedicated multilingual recognizer improves the accuracy of live diagrams and slides enough to justify any extra delay. The current browser recognizer can mishear a product name, lose a correction or wait through a pause before finalizing a phrase. We have yet to measure how often these errors reach the audience.

### Current speech input

[Browser speech recognition](../app/src/lib/useSpeechToText.ts) currently uses US English. [The live app](../app/src/App.tsx) displays interim text and sends only finalized phrases and graph context to the server. The browser may use its own speech service. The app does not forward microphone audio to Fireworks.

The next step is to let the speaker choose an input language independently of each listener’s display language.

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
