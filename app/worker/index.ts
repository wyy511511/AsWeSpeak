/// <reference types="@cloudflare/workers-types" />
import director from '../server/director.txt'
import { DiagramError, generateDiagram, validateDiagramInput, validSessionId } from '../shared/diagram.mjs'
import { languages, translateContent } from '../shared/translate.mjs'

interface Env {
  SESSIONS: DurableObjectNamespace
  ASSETS: Fetcher
  FIREWORKS_API_KEY?: string
  KIMI_MODEL?: string
  DEEPSEEK_MODEL?: string
  TRANSLATION_MODEL?: string
}

type SessionEvent = {
  version: 1
  type: 'diagram.update'
  sequence: number
  timestamp: string
  sessionId: string
  input: { sessionId: string; text: string; previousText?: string; state: Record<string, string>; model: string }
  result: { state: Record<string, string>; patch: Record<string, string | null>; latencyMs: number }
}

const encoder = new TextEncoder()
const translationCache = new Map<string, unknown>()

function json(data: unknown, status = 200) {
  return new Response(JSON.stringify(data), { status, headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' } })
}

function models(env: Env) {
  return {
    'kimi-k3p1-pro-ultra': env.KIMI_MODEL || 'accounts/fireworks/routers/kimi-k3p1-pro-ultrafast',
    'deepseek-1214-ultra': env.DEEPSEEK_MODEL || 'accounts/fireworks/routers/deepseek-v4p1-flash-1214-ultrafast',
  }
}

function room(env: Env, sessionId: string) {
  if (!validSessionId(sessionId)) throw new DiagramError('Invalid session ID.')
  return env.SESSIONS.get(env.SESSIONS.idFromName(sessionId))
}

async function body(request: Request) {
  const text = await request.text()
  if (text.length > 65536) throw new DiagramError('Request body is too large.', 413)
  try { return JSON.parse(text) }
  catch { throw new DiagramError('Expected valid JSON.') }
}

function makeSnapshot(events: SessionEvent[], sessionId: string) {
  const latest = events.at(-1)
  return {
    sequence: latest?.sequence || 0,
    state: latest?.result.state || {},
    patch: latest?.result.patch || {},
    texts: events.map((event) => ({ id: `${sessionId}-${event.sequence}`, text: event.input.text, timestamp: event.timestamp, latencyMs: event.result.latencyMs })),
  }
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url)
    try {
      if (url.pathname === '/api/health') {
        return json({ status: 'ok', configured: Boolean(env.FIREWORKS_API_KEY), models: Object.entries(models(env)).map(([id, label]) => ({ id, label })), proof: { local: true, github: false }, runtime: 'Cloudflare Workers + Durable Objects' })
      }
      if (url.pathname === '/api/diagram' && request.method === 'POST') {
        if (!env.FIREWORKS_API_KEY) throw new DiagramError('Set the FIREWORKS_API_KEY Worker secret.', 503, 'NOT_CONFIGURED')
        const input = await body(request)
        const available = models(env)
        validateDiagramInput(input, available)
        const result = await generateDiagram(input, { apiKey: env.FIREWORKS_API_KEY, director, model: available[input.model as keyof typeof available] })
        const stored = await room(env, input.sessionId).fetch('https://session/append', { method: 'POST', body: JSON.stringify({ input, result }) })
        if (!stored.ok) throw new Error('Could not save session update')
        const saved = await stored.json() as { sequence: number }
        return json({ ...result, proof: { sequence: saved.sequence, github: 'disabled' } })
      }
      const eventsMatch = url.pathname.match(/^\/api\/sessions\/([^/]+)\/events$/)
      if (eventsMatch && request.method === 'GET') return room(env, eventsMatch[1]).fetch('https://session/events')
      const snapshotMatch = url.pathname.match(/^\/api\/sessions\/([^/]+)$/)
      if (snapshotMatch && request.method === 'GET') return room(env, snapshotMatch[1]).fetch('https://session/snapshot')
      if (url.pathname === '/api/audience/view' && request.method === 'POST') {
        if (!env.FIREWORKS_API_KEY) throw new Error('Translation is not configured')
        const input = await body(request)
        const language = input.language || 'en'
        if (!Object.hasOwn(languages, language)) throw new Error('Unsupported language')
        const sequence = Number.isInteger(input.sequence) && input.sequence >= 0 ? input.sequence : 0
        const snapshotResponse = await room(env, input.sessionId).fetch(`https://session/snapshot?sequence=${sequence}`)
        const snapshot = await snapshotResponse.json() as ReturnType<typeof makeSnapshot>
        const texts = snapshot.texts.map((item) => item.text)
        if (language === 'en' || !texts.length) return json({ language, sequence: snapshot.sequence, texts, labels: {} })
        const cacheKey = `${input.sessionId}:${language}:${snapshot.sequence}`
        if (translationCache.has(cacheKey)) return json(translationCache.get(cacheKey))
        const translated = await translateContent({ texts, state: snapshot.state, language }, { apiKey: env.FIREWORKS_API_KEY, model: env.TRANSLATION_MODEL || models(env)['deepseek-1214-ultra'] })
        const result = { language, sequence: snapshot.sequence, ...translated }
        translationCache.set(cacheKey, result)
        if (translationCache.size > 100) translationCache.delete(translationCache.keys().next().value!)
        return json(result)
      }
      if (url.pathname.startsWith('/api/')) return json({ error: 'API route not found.' }, 404)
      return env.ASSETS.fetch(request)
    } catch (error) {
      const failure = error as { status?: number; code?: string }
      const status = error instanceof DiagramError ? failure.status || 400 : 500
      if (!(error instanceof DiagramError)) console.error(error)
      return json({ error: error instanceof Error ? error.message : 'Request failed', code: error instanceof DiagramError ? failure.code : 'INTERNAL_ERROR' }, status)
    }
  },
}

export class SessionRoom {
  private writers = new Set<WritableStreamDefaultWriter<Uint8Array>>()
  constructor(private state: DurableObjectState) {}

  async events() {
    const stored = await this.state.storage.list<SessionEvent>({ prefix: 'event:' })
    return [...stored.values()].sort((a, b) => a.sequence - b.sequence)
  }

  async fetch(request: Request): Promise<Response> {
    const url = new URL(request.url)
    if (url.pathname === '/append' && request.method === 'POST') {
      const { input, result } = await request.json() as Pick<SessionEvent, 'input' | 'result'>
      const sequence = (await this.state.storage.get<number>('sequence') || 0) + 1
      const event: SessionEvent = { version: 1, type: 'diagram.update', sequence, timestamp: new Date().toISOString(), sessionId: input.sessionId, input, result }
      await this.state.storage.put(`event:${String(sequence).padStart(8, '0')}`, event)
      await this.state.storage.put('sequence', sequence)
      await this.broadcast('update', event)
      return json({ sequence })
    }
    if (url.pathname === '/snapshot') {
      const requested = Number(url.searchParams.get('sequence'))
      const through = Number.isInteger(requested) && requested > 0 ? requested : Infinity
      const events = (await this.events()).filter((event) => event.sequence <= through)
      return json(makeSnapshot(events, events[0]?.sessionId || 'session'))
    }
    if (url.pathname === '/events') {
      const snapshot = makeSnapshot(await this.events(), 'session')
      const stream = new TransformStream<Uint8Array, Uint8Array>()
      const writer = stream.writable.getWriter()
      this.writers.add(writer)
      void this.write(writer, 'snapshot', snapshot).catch(() => { this.writers.delete(writer) })
      const heartbeat = setInterval(() => { void writer.write(encoder.encode(': heartbeat\n\n')).catch(() => undefined) }, 25000)
      writer.closed.catch(() => undefined).finally(() => {
        clearInterval(heartbeat)
        this.writers.delete(writer)
      })
      return new Response(stream.readable, { headers: { 'Content-Type': 'text/event-stream; charset=utf-8', 'Cache-Control': 'no-cache, no-transform', 'X-Accel-Buffering': 'no' } })
    }
    return json({ error: 'Not found' }, 404)
  }

  async write(writer: WritableStreamDefaultWriter<Uint8Array>, event: string, data: unknown) {
    await writer.write(encoder.encode(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`))
  }

  async broadcast(name: string, event: SessionEvent) {
    await Promise.all([...this.writers].map(async (writer) => {
      try { await this.write(writer, name, event) }
      catch { this.writers.delete(writer) }
    }))
  }
}
