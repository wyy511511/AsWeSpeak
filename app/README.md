# As We Speak live app

A live microphone-to-diagram workspace powered by Fireworks AI. The browser captures speech; the Node server keeps the Fireworks key private and applies validated model patches to a semantic graph.

## Run locally

Requires Node.js 18 or newer. Chrome or Edge is recommended for browser speech recognition. Microphone access requires `localhost` or HTTPS.

```sh
cd app
npm install
cp .env.example .env
# Edit .env and add FIREWORKS_API_KEY.
npm run dev
```

For convenience, the server also loads an existing repository-root `.env` or `Speak10/.env`. Values in `app/.env` take precedence, followed by the root file.

Open **http://127.0.0.1:5173**. Click **Start speaking**, allow microphone access, and explain a system or process. Interim speech stays in the transcript; only final phrases are sent to the selected model. You can also type into the transcript composer.

The model menu includes:

- Kimi K3.1 Pro Ultra (`accounts/fireworks/routers/kimi-k3p1-pro-ultrafast`)
- DeepSeek V4.1 Flash Ultra (`accounts/fireworks/routers/deepseek-v4p1-flash-1214-ultrafast`)

Override their IDs with `KIMI_MODEL` and `DEEPSEEK_MODEL` if your Fireworks deployment uses different aliases. API keys must remain in `.env`, never in a `VITE_` variable or client code.

## API

`GET /api/health` reports whether the server is configured and returns the public model menu.

`POST /api/diagram` accepts JSON:

```json
{
  "text": "The client sends requests to the API gateway.",
  "previousText": "",
  "state": {},
  "model": "kimi-k3p1-pro-ultra"
}
```

It returns the accepted `patch`, the complete validated `state`, resolved model ID, latency, and token usage. Request bodies are limited to 64 KiB, state to 256 fields, and model patches to 32 fields. Upstream requests time out after 30 seconds.

## Production and checks

```sh
npm test
npm run build
npm run test:browser
npm start
```

`npm start` serves the built frontend and API from the same origin. The development command runs Vite middleware and the API on one port as well.

The browser smoke test starts its own server on port 5197. It uses installed Chrome when available; otherwise run `npx playwright install chromium` first.

Browser speech recognition is provided by the browser and may use its own speech service. No audio is sent to the As We Speak Node server or Fireworks; only final transcript text is sent for diagram generation.

## Local history and GitHub proof

Every accepted update is appended to `app/data/sessions/<session-id>.jsonl`. Each row includes the original text, previous context, input state, selected model, returned patch, complete resulting state, token usage, latency, sequence number, and timestamp. This file-backed event log is sufficient for a local demo and gives you an auditable history without running a database server.

Set `GIT_PROOF_PUSH=true` in `.env` or the existing `Speak10/.env` to serialize a `git commit` and `git push origin HEAD` after each saved update. Only the corresponding session JSONL file is staged. Pushes run asynchronously and never block the canvas response. **Session transcripts may contain sensitive speech; enable this only when you intend to publish them.**

For multi-user accounts, concurrent server processes, search, or hosted deployment, replace this module with PostgreSQL or SQLite. The JSONL store intentionally supports one local Node process.

## Live audience links

Click **Share live** in the presenter workspace to copy `/share/<session-id>`. The audience page replays the saved session and then receives new updates over Server-Sent Events. Each listener can independently select English, Simplified Chinese, Spanish, French, German, Japanese, Korean, Portuguese, or Hindi. The server translates transcript text and display labels without modifying the presenter's source graph.

For other devices on the same network, run with `HOST=0.0.0.0` and use the computer's LAN URL. For a public audience, deploy the app behind HTTPS or use a tunnel to port 5173; a `127.0.0.1` link only works on the presenter's computer.

The canvas now supports three model-directed views: semantic graphs, Natural Earth country maps with flows, and financial KPI/chart/table views. The model selects these through `canvas.type` while the server retains the same patch validation rules.

## Deploy to your Cloudflare account

The production Worker uses static Assets for the React build and one Durable Object per session for durable event history and live SSE broadcasts. Diagram inference and translation share the same core modules as the Node server. Node 22.19 or newer is required for Wrangler.

```sh
nvm use
npx wrangler login
npx wrangler secret put FIREWORKS_API_KEY
npm run check:worker
npm run deploy
```

The Worker is named `as-we-speak` and receives a `workers.dev` URL from your own Cloudflare account. Its root URL opens a fresh, empty presenter session. Model IDs are configured in `wrangler.jsonc`; set `TRANSLATION_MODEL` as a Worker variable only if you want a different translation model.

Durable Object history replaces the local JSONL files in this runtime. Automatic local `git commit`/`git push` is intentionally disabled in Workers because Workers cannot run Git or write the repository filesystem. Existing local proof logs remain available when running the Node server.

For the account-independent Pages URL, use `npm run deploy:pages`. It deploys the same application as Pages advanced mode and binds to the `SessionRoom` Durable Object in the `as-we-speak` Worker. The public hostname is `as-we-speak.pages.dev`, with no account-specific `workers.dev` subdomain.

## Presentation mode

After installation, run `npm run present` from this directory on macOS or Linux. Open [the presentation](http://127.0.0.1:5180/presentation) or click **Present** in the workspace. This command disables automatic GitHub publishing for its process. Accepted edits still save locally. A normal server started with `npm run dev` or `npm start` inherits your configured proof logging.

- Click any section on the left, or use the arrow or Page Up / Page Down keys. The toolbar toggles the outline, speaker notes and full screen. Notes are visible on the recording if you leave them open.
- In **Live architecture**, open **Audience view** in a second window and choose a language. Use your microphone for the live demo. The suggested lines and text box also call the configured Fireworks model. Each submission can incur inference charges.
- Switching pages stops the mic. The examples use local visuals and saved data, so they leave the presenter graph alone. **Continue the live diagram/slide** resumes the same graph, context and audience URL. Stay in the same tab without refreshing. Reloading starts a new presenter session.
- **Beautify** opens the [two Fireworks paths](public/presentation-media/fireworks-flow.svg) without changing the live diagram. Follow the [English script](../presentation/fireworks-live-demo.md). The [architecture and roadmap](public/presentation-media/architecture.svg) shows proposed streaming voice support with a dashed line. The recorded examples, reference diagrams and slides, tool previews and benchmark replay can all run from the local server without external services. Select **Proposed voice workflow** for the future local highlighting experiment.
- **Ten benchmark cases** links to the official sources used to construct each answer key. The investor pitch is synthetic. **Replay requests & accuracy** opens the matching case in the complete streaming report.
- **Use cases** plays the recorded DeepSeek Ultra-fast frames for the USGS lesson, Microsoft earnings and investor pitch at 2× by default, starting at Turn 1’s first completed frame. The waveform indicates transcript playback. After the USGS replay, **Beautify** reveals the illustrated answer key. Select **Recorded view** to return to the real model output. This preview never modifies the scores. Select 1× for original timing. Pause, scrub or step between final frames. **Inspect stream & accuracy** opens the detailed replay at the current timestamp.
- After **Benchmark results**, click **Next** to see the on-time rule. A counted update needs an exact edit and exact full state, with browser frame acknowledgment strictly before the next scheduled final phrase. Holds and turns without a following phrase are excluded. This is a timed-text proxy for time to correct visual. A complete live measure would also include speech recognition and actual display time.
- The latency page reports median response time from [the timed transcript benchmark](../Speak10/results/2026-12-20-streaming-matrix/README.md). The [WebRTC](https://developer.mozilla.org/en-US/docs/Web/API/WebRTC_API) comparison illustrates why lag matters. The Savings page shows the builder’s Nexus dashboard totals separately from benchmark inference estimates.

The editor previews come from [Excalidraw’s official banner](https://github.com/excalidraw/excalidraw/blob/master/.github/assets/banner-light.png) and [draw.io’s editor guide](https://www.drawio.com/docs/getting-started/). The benchmark illustrations are the [Speak10 reference visuals](../Speak10/visuals/). Keep the repository layout intact for Vite imports.

Run `npm run test:presentation` for the browser checks with simulated inference. Run `npm run build` and then `NODE_ENV=production npm run test:presentation` to check the production assets.
