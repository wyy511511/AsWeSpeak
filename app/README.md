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
