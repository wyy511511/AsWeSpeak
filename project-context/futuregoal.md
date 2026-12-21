# Future goals

**Let the speaker think out loud in their own language while each listener follows the same diagram in theirs.** When the speaker mentions a familiar screenshot, bring it into the explanation at the right moment.

## Where the app stands

The current demo supports English speech and [nine audience display languages](../app/README.md#live-audience-links). The next step is to let the speaker choose an input language independently.

- [Speech input](../app/src/lib/useSpeechToText.ts) uses the browser's `SpeechRecognition` or `webkitSpeechRecognition`, currently fixed to `en-US`. The separate microphone stream drives the level meter. The browser may use its own speech service.
- [The live app](../app/src/App.tsx) displays interim text and queues only finalized phrases for diagram updates. The app sends text and graph context to its server, which calls Fireworks. The app does not forward microphone audio to Fireworks. Typed input is also available.
- [The streaming benchmark](../Speak10/results/2026-12-20-streaming-matrix/README.md) replays timed text and tests both partial and final requests. Its timings exclude speech recognition, so they cannot tell us how well the microphone experience works.

## 1. One conversation, several display languages

In a design review, a Mandarin speaker explains that the mobile app sends orders to the order service. An English-speaking listener sees **Mobile app → sends orders to → Order service**. A Chinese-speaking listener sees the same nodes and connection in Chinese. The speaker corrects “mobile app” to “web app.” Both views replace the same node and keep the order service in place.

Add a spoken language selector to the presenter workspace. Test a correction on two audience devices while one listener changes display languages.

- Keep a single committed graph. The [server currently validates ASCII keys](../app/shared/diagram.mjs), and [the canvas](../app/src/components/DiagramCanvas.tsx) often uses those keys as labels. Give entities stable IDs and localize node labels, edge verbs and captions separately. Preserve product names, numbers, units and arrow directions.
- Apply a correction to the graph once. Attach translations to that revision so a late translation cannot restore a removed connection. If a translation is still pending, show the original wording and keep the diagram stable.
- Test the same sequence in both directions, including a question that should leave the drawing unchanged. Ask listeners which component receives orders after the correction. Check whether they can answer before the next step depends on it.

## 2. When to add dedicated speech recognition

**Keep browser recognition for the first English demo.** Make the input language selectable and test it with real speakers before adding another service. A listener choosing a different display language does not by itself require a new recognizer.

Use the [guided voice scripts](../app/test-scripts/) and a bilingual version of the order example. Include code-switching, technical names, numbers, pauses and a mid-sentence correction. Keep the diagram model and prompt fixed. Compare each spoken run with its verified text transcript to isolate recognition errors from diagram errors.

Record when the speaker supplies enough information, when interim and final text arrive, when the graph update returns, and when the correct visual appears in each language. Track key term and number errors, dropped phrases, median and P95 time to a correct visual, and the share of updates ready before the next dependent phrase.

Evaluate a dedicated streaming ASR service if browser recognition repeatedly misses critical words, waits too long to finalize, or fails on target devices. Consider Fish Audio alongside other candidates after confirming that the specific offering supports live **speech-to-text**, interim and final events, and the target languages. Compare accuracy, latency, audio handling and cost per minute on the same material. Keep the browser option if a replacement does not improve listener outcomes. Spoken translation or voice synthesis is a separate future decision.

## 3. Bring local images into the live canvas

Before the talk, the presenter selects a local folder of approved images. For each image, they can set a short title, aliases in the languages they use, and an optional caption. For example, the phrase “checkout screen” in either language can refer to `checkout.png`.

1. On a confirmed mention, show the matching screenshot beside the relevant node. Keep the rest of the diagram visible. An interim phrase or a negation such as “don’t show checkout” should never flash an image.
2. If the presenter corrects the reference to “receipt screen,” replace the image in place. If two images match, offer a private chooser. If none match, keep the current canvas unchanged.
3. Start with a presenter-owned display. Keep files and paths local, and exclude them from model requests and [session proofs](../app/README.md#local-history-and-github-proof). For remote viewers, share only images the presenter explicitly approves. Show a translated caption when an image is unavailable.

**First combined demo** — Speak Mandarin, show the order flow in English, correct the client, then mention the checkout screen. Verify that the right image appears once, the obsolete client stays removed, and switching the listener's language preserves the graph and image.
