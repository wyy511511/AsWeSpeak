import { readFile } from 'node:fs/promises'
import { models } from './config.mjs'
import { validSessionId } from './store.mjs'

const director = await readFile(new URL('./director.txt', import.meta.url), 'utf8')
const endpoint = 'https://api.fireworks.ai/inference/v1/chat/completions'

export class DiagramError extends Error {
  constructor(message, status = 400, code = 'BAD_REQUEST') {
    super(message)
    this.status = status
    this.code = code
  }
}

function isObject(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
}

function validateKey(key) {
  return /^[a-zA-Z0-9][a-zA-Z0-9 ._-]{0,63}(>[a-zA-Z0-9][a-zA-Z0-9 ._-]{0,63})?$/.test(key)
    && !(key in Object.prototype)
}

export function validateState(value) {
  if (!isObject(value) || Object.keys(value).length > 256) {
    throw new DiagramError('The graph state must be an object with at most 256 fields.')
  }
  for (const [key, label] of Object.entries(value)) {
    if (!validateKey(key) || typeof label !== 'string' || !label || label.length > 120) {
      throw new DiagramError('The graph state contains an invalid field.')
    }
  }
  return value
}

export function applyPatch(state, patch) {
  if (!isObject(patch) || Object.keys(patch).length > 32) {
    throw new DiagramError('The model returned an invalid patch.', 502, 'INVALID_MODEL_RESPONSE')
  }
  const next = { ...state }
  for (const [key, value] of Object.entries(patch)) {
    if (!validateKey(key)) throw new DiagramError('The model returned an invalid field name.', 502, 'INVALID_MODEL_RESPONSE')
    if (value === null) {
      if (!Object.hasOwn(next, key)) throw new DiagramError('The model tried to remove an unknown field.', 502, 'INVALID_MODEL_RESPONSE')
      delete next[key]
    } else if (typeof value === 'string' && value.length > 0 && value.length <= 120) {
      next[key] = value
    } else {
      throw new DiagramError('The model returned an invalid field value.', 502, 'INVALID_MODEL_RESPONSE')
    }
  }
  return next
}

function validateInput(input) {
  if (!isObject(input)) throw new DiagramError('Expected a JSON request body.')
  if (typeof input.text !== 'string' || !input.text.trim() || input.text.length > 4000) {
    throw new DiagramError('Text must contain between 1 and 4,000 characters.')
  }
  if (input.previousText !== undefined && (typeof input.previousText !== 'string' || input.previousText.length > 4000)) {
    throw new DiagramError('Previous text must be a string of at most 4,000 characters.')
  }
  if (!Object.hasOwn(models, input.model)) throw new DiagramError('Choose an available model.')
  if (!validSessionId(input.sessionId)) throw new DiagramError('A valid session ID is required.')
  validateState(input.state)
}

function parseModelContent(content) {
  if (typeof content !== 'string') throw new DiagramError('The model returned no content.', 502, 'INVALID_MODEL_RESPONSE')
  const trimmed = content.trim().replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/, '')
  try {
    const value = JSON.parse(trimmed)
    if (!isObject(value) || Object.keys(value).length !== 1 || !isObject(value.patch)) throw new Error('shape')
    return value.patch
  } catch {
    throw new DiagramError('The model response was not valid diagram JSON.', 502, 'INVALID_MODEL_RESPONSE')
  }
}

export async function requestDiagram(input, options = {}) {
  validateInput(input)
  const apiKey = options.apiKey ?? process.env.FIREWORKS_API_KEY
  if (!apiKey) throw new DiagramError('Set FIREWORKS_API_KEY in app/.env, then restart the server.', 503, 'NOT_CONFIGURED')
  const fetchImpl = options.fetchImpl ?? fetch
  const startedAt = performance.now()
  let response
  try {
    response = await fetchImpl(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${apiKey}` },
      signal: options.signal ?? AbortSignal.timeout(30000),
      body: JSON.stringify({
        model: models[input.model].model,
        temperature: 0,
        max_tokens: 700,
        top_k: 40,
        reasoning_effort: 'none',
        stream: false,
        response_format: { type: 'json_object' },
        messages: [
          { role: 'system', content: director },
          { role: 'user', content: JSON.stringify({
            current_state: input.state,
            previous_utterance: input.previousText || '',
            new_utterance: input.text.trim(),
          }) },
        ],
      }),
    })
  } catch (error) {
    if (error?.name === 'AbortError') throw error
    if (error?.name === 'TimeoutError') throw new DiagramError('The model took too long to respond. Please try again.', 504, 'UPSTREAM_TIMEOUT')
    throw new DiagramError('Could not reach the model provider. Please try again.', 502, 'UPSTREAM_UNAVAILABLE')
  }
  if (!response.ok) {
    const detail = (await response.text()).slice(0, 500)
    console.error(`Fireworks HTTP ${response.status}: ${detail}`)
    const message = response.status === 429
      ? 'The model rate limit was reached. Wait a moment and try again.'
      : response.status === 401 || response.status === 403
        ? 'Fireworks rejected the API key. Check the server configuration.'
        : 'The model provider could not complete this update.'
    throw new DiagramError(message, 502, 'UPSTREAM_ERROR')
  }
  const payload = await response.json()
  const choice = payload.choices?.[0]
  if (!choice || (choice.finish_reason !== 'stop' && choice.finish_reason !== null)) {
    throw new DiagramError('The model response was incomplete. Please try again.', 502, 'INVALID_MODEL_RESPONSE')
  }
  const patch = parseModelContent(choice.message?.content)
  const state = applyPatch(input.state, patch)
  return {
    patch,
    state,
    model: payload.model || models[input.model].model,
    latencyMs: Math.round(performance.now() - startedAt),
    usage: payload.usage || null,
  }
}
