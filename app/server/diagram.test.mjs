import assert from 'node:assert/strict'
import test from 'node:test'
import { applyPatch, DiagramError, requestDiagram, validateState } from './diagram.mjs'

const baseInput = {
  text: 'The API sends events to the queue.',
  previousText: '',
  state: {},
  model: 'kimi-k3p1-pro-ultra',
  sessionId: 'test-session-0001',
}

function modelResponse(patch) {
  return {
    ok: true,
    json: async () => ({
      model: 'test-model',
      choices: [{ finish_reason: 'stop', message: { content: JSON.stringify({ patch }) } }],
      usage: { prompt_tokens: 100, completion_tokens: 20 },
    }),
  }
}

test('applies additions and removals atomically', () => {
  const state = { 'Client>Old API': 'calls' }
  const next = applyPatch(state, { 'Client>Old API': null, 'Client>New API': 'calls' })
  assert.deepEqual(next, { 'Client>New API': 'calls' })
  assert.deepEqual(state, { 'Client>Old API': 'calls' })
})

test('rejects prototype keys and invalid state values', () => {
  assert.throws(() => validateState(JSON.parse('{"__proto__":"bad"}')), DiagramError)
  assert.throws(() => validateState({ 'Client>API': '' }), DiagramError)
  assert.throws(() => applyPatch({}, { Missing: null }), DiagramError)
})

test('sends server key and selected model without exposing either in the result', async () => {
  let request
  const result = await requestDiagram(baseInput, {
    apiKey: 'secret-test-key',
    fetchImpl: async (url, options) => {
      request = { url, options }
      return modelResponse({ 'API>Queue': 'sends events' })
    },
  })
  assert.equal(request.options.headers.Authorization, 'Bearer secret-test-key')
  assert.equal(JSON.parse(request.options.body).model, process.env.KIMI_MODEL || 'accounts/fireworks/routers/kimi-k3p1-pro-ultrafast')
  assert.deepEqual(result.state, { 'API>Queue': 'sends events' })
  assert.equal(JSON.stringify(result).includes('secret-test-key'), false)
})

test('accepts a no-op patch for commentary', async () => {
  const result = await requestDiagram(baseInput, { apiKey: 'test', fetchImpl: async () => modelResponse({}) })
  assert.deepEqual(result.patch, {})
  assert.deepEqual(result.state, {})
})

test('rejects malformed model JSON', async () => {
  await assert.rejects(() => requestDiagram(baseInput, {
    apiKey: 'test',
    fetchImpl: async () => ({ ok: true, json: async () => ({ choices: [{ finish_reason: 'stop', message: { content: 'not json' } }] }) }),
  }), (error) => error.code === 'INVALID_MODEL_RESPONSE')
})

test('requires server configuration before calling the provider', async () => {
  let called = false
  await assert.rejects(() => requestDiagram(baseInput, {
    apiKey: '',
    fetchImpl: async () => { called = true },
  }), (error) => error.code === 'NOT_CONFIGURED')
  assert.equal(called, false)
})
