import http from 'node:http'
import { readFile, stat } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { publicModels } from './config.mjs'
import { DiagramError, requestDiagram } from './diagram.mjs'
import { createSessionStore } from './store.mjs'
import { createProofPublisher } from './proof.mjs'
import { createSessionHub } from './hub.mjs'
import { translateAudienceView } from './translate.mjs'

const production = process.env.NODE_ENV === 'production'
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const port = Number(process.env.PORT || 5173)
const host = process.env.HOST || '127.0.0.1'
const store = createSessionStore(path.join(root, 'data', 'sessions'))
const publisher = createProofPublisher({ repoRoot: path.resolve(root, '..') })
const hub = createSessionHub()

async function sessionSnapshot(sessionId) {
  const events = await store.read(sessionId)
  const latest = events.at(-1)
  return {
    sequence: latest?.sequence || 0,
    state: latest?.result.state || {},
    patch: latest?.result.patch || {},
    texts: events.map((event) => ({ id: `${sessionId}-${event.sequence}`, text: event.input.text, timestamp: event.timestamp, latencyMs: event.result.latencyMs })),
  }
}
const vite = production ? null : await (await import('vite')).createServer({
  root,
  server: { middlewareMode: true, port, hmr: { port: port + 1, clientPort: port + 1 } },
  appType: 'spa',
})

function json(response, status, body) {
  response.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
    'X-Content-Type-Options': 'nosniff',
  })
  response.end(JSON.stringify(body))
}

async function readJson(request) {
  let size = 0
  const chunks = []
  for await (const chunk of request) {
    size += chunk.length
    if (size > 65536) throw new DiagramError('Request body is too large.', 413, 'TOO_LARGE')
    chunks.push(chunk)
  }
  try { return JSON.parse(Buffer.concat(chunks).toString('utf8')) }
  catch { throw new DiagramError('Expected valid JSON.') }
}

async function handleApi(request, response, url) {
  if (url.pathname === '/api/health' && request.method === 'GET') {
    json(response, 200, { status: 'ok', configured: Boolean(process.env.FIREWORKS_API_KEY), models: publicModels, proof: { local: true, github: publisher.enabled } })
    return true
  }
  const eventsMatch = url.pathname.match(/^\/api\/sessions\/([^/]+)\/events$/)
  const snapshotMatch = url.pathname.match(/^\/api\/sessions\/([^/]+)$/)
  if (snapshotMatch && request.method === 'GET') {
    try { json(response, 200, await sessionSnapshot(snapshotMatch[1])) }
    catch { json(response, 400, { error: 'Invalid session ID.', code: 'INVALID_SESSION' }) }
    return true
  }
  if (eventsMatch && request.method === 'GET') {
    try {
      const sessionId = eventsMatch[1]
      hub.subscribe(sessionId, request, response, await sessionSnapshot(sessionId))
    } catch {
      json(response, 400, { error: 'Invalid session ID.', code: 'INVALID_SESSION' })
    }
    return true
  }
  if (url.pathname === '/api/audience/view' && request.method === 'POST') {
    try {
      const input = await readJson(request)
      json(response, 200, await translateAudienceView(store, input))
    } catch (error) {
      console.error('Audience translation failed:', error.message)
      json(response, 400, { error: 'Could not translate this view. Showing the original language.', code: 'TRANSLATION_ERROR' })
    }
    return true
  }
  if (url.pathname !== '/api/diagram') return false
  if (request.method !== 'POST') {
    response.setHeader('Allow', 'POST')
    json(response, 405, { error: 'Use POST for this endpoint.', code: 'METHOD_NOT_ALLOWED' })
    return true
  }
  try {
    if (!request.headers['content-type']?.includes('application/json')) {
      throw new DiagramError('Use Content-Type: application/json.', 415, 'UNSUPPORTED_MEDIA_TYPE')
    }
    const input = await readJson(request)
    const result = await requestDiagram(input)
    const { event } = await store.append(input, result)
    publisher.publish(event)
    hub.publish(input.sessionId, event)
    json(response, 200, { ...result, proof: { sequence: event.sequence, github: publisher.enabled ? 'queued' : 'disabled' } })
  } catch (error) {
    if (error?.name === 'AbortError') return true
    if (!(error instanceof DiagramError)) console.error('Diagram request failed:', error)
    const status = error instanceof DiagramError ? error.status : 500
    json(response, status, {
      error: error instanceof DiagramError ? error.message : 'The server could not complete this update.',
      code: error instanceof DiagramError ? error.code : 'INTERNAL_ERROR',
    })
  }
  return true
}

const mime = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.ico': 'image/x-icon', '.json': 'application/json' }
async function serveProduction(request, response, url) {
  let pathname
  try { pathname = decodeURIComponent(url.pathname) }
  catch { response.writeHead(400); response.end('Bad request'); return }
  const candidate = path.resolve(root, 'dist', `.${pathname === '/' ? '/index.html' : pathname}`)
  const dist = path.join(root, 'dist')
  if (!candidate.startsWith(`${dist}${path.sep}`)) { response.writeHead(403); response.end('Forbidden'); return }
  try {
    let file = path.join(dist, 'index.html')
    try { if ((await stat(candidate)).isFile()) file = candidate }
    catch { if (path.extname(pathname)) { response.writeHead(404); response.end('Asset not found'); return } }
    const body = await readFile(file)
    response.writeHead(200, { 'Content-Type': `${mime[path.extname(file)] || 'application/octet-stream'}; charset=utf-8`, 'X-Content-Type-Options': 'nosniff' })
    response.end(body)
  } catch {
    response.writeHead(404, { 'Content-Type': 'text/plain' })
    response.end('Build not found. Run npm run build first.')
  }
}

const server = http.createServer(async (request, response) => {
  const url = new URL(request.url || '/', `http://${request.headers.host || 'localhost'}`)
  if (url.pathname.startsWith('/api/')) {
    const handled = await handleApi(request, response, url)
    if (!handled) json(response, 404, { error: 'API route not found.', code: 'NOT_FOUND' })
    return
  }
  if (vite) vite.middlewares(request, response, (error) => {
    if (error) { vite.ssrFixStacktrace(error); console.error(error); response.writeHead(500); response.end('Development server error') }
  })
  else await serveProduction(request, response, url)
})

server.listen(port, host, () => {
  console.log(`\nAs We Speak is ready at http://${host}:${port}`)
  console.log(process.env.FIREWORKS_API_KEY ? 'Fireworks API key loaded.' : 'Add FIREWORKS_API_KEY to app/.env to enable live models.')
  console.log(publisher.enabled ? 'Local proof logging + automatic GitHub commits enabled.' : 'Local proof logging enabled. Set GIT_PROOF_PUSH=true for GitHub commits.')
})

for (const signal of ['SIGINT', 'SIGTERM']) {
  process.on(signal, async () => {
    await publisher.flush()
    await vite?.close()
    server.close(() => process.exit(0))
    server.closeAllConnections()
    setTimeout(() => process.exit(0), 5000).unref()
  })
}
