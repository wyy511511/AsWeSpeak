# How I built As We Speak with Fireworks

*About 50 seconds. Read the plain text aloud. Italics are screen directions.*

## Live demo

*Open [Live architecture](http://127.0.0.1:5180/presentation#design). Keep the app microphone off for the introduction. Open Audience view in a second window and select Simplified Chinese.*

Now I’ll show you how I built As We Speak with Fireworks Nexus. I’ll let the app draw the explanation as I go.

*Click Start speaking. Pause briefly at each paragraph so the audience can follow the new connections.*

As We Speak uses two Fireworks products, one for development and one for the live backend.

For development, I used Codex as my coding harness and connected it to Fireworks Nexus.

Nexus routed my coding requests to Kimi K3.1 Pro.

For the live backend, my server calls the Fireworks Inference API gateway on the Ultra-fast tier.

The gateway lets me choose between Kimi K3.1 Pro and DeepSeek V4.1 Flash.

My server checks each edit and streams it to the audience.

*Click Stop. Let the last edit appear, then click Beautify to show the prepared diagram. Point to the purple development branch and the orange backend branch.*

I’m speaking English, but each listener can follow the same diagram in their own language.

[Open the prepared SVG](../app/public/presentation-media/fireworks-flow.svg) · [High-resolution PNG](fireworks-flow.png)

## After the three use cases

*Return to [the same canvas](http://127.0.0.1:5180/presentation#nexus) using the left menu. Keep the same tab open.*

Let’s go back to the development branch.

*Click Start speaking.*

Kimi helped me build the canvas and run the Speak10 benchmark.

Speak10 records the streamed model responses and checks each visual update against the answer key.

*Click Stop.*

My favorite feature of Fireworks Nexus is Ultra-fast mode. I could change the interface in Codex, replay the same example, and see right away whether the change helped.

*The live app requests one complete JSON edit per phrase. The server validates the edit and streams updates to listeners over server-sent events. Speak10 separately measures model output streaming.*
