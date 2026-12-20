import assert from 'node:assert/strict'
import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import path from 'node:path'
import test from 'node:test'
import { createSessionStore } from './store.mjs'
import { translateAudienceView } from './translate.mjs'

test('translates transcript and display terms without changing source state', async () => {
  const directory = await mkdtemp(path.join(tmpdir(), 'aswespeak-translate-'))
  try {
    const store = createSessionStore(directory)
    const input = { sessionId: 'translation-test-01', text: 'The client calls the API.', previousText: '', state: {}, model: 'deepseek-1214-ultra' }
    await store.append(input, { patch: { 'Client>API': 'calls' }, state: { 'Client>API': 'calls' }, latencyMs: 100 })
    let calls = 0
    const fetchImpl = async (_url, options) => {
      calls += 1
      const body = JSON.parse(options.body)
      const request = JSON.parse(body.messages[1].content)
      assert.deepEqual(request.texts, ['The client calls the API.'])
      assert.deepEqual(new Set(request.terms), new Set(['Client', 'API', 'calls', 'Category', 'Reported values']))
      return { ok: true, json: async () => ({ choices: [{ message: { content: JSON.stringify({ texts: ['客户端调用 API。'], labels: { Client: '客户端', API: '接口', calls: '调用' } }) } }] }) }
    }
    const first = await translateAudienceView(store, { sessionId: input.sessionId, language: 'zh', sequence: 1 }, { apiKey: 'test', fetchImpl })
    assert.deepEqual(first.texts, ['客户端调用 API。'])
    assert.equal(first.labels.Client, '客户端')
    assert.equal(first.texts.length, 1)
    assert.equal(calls, 1)
    const cached = await translateAudienceView(store, { sessionId: input.sessionId, language: 'zh', sequence: 1 }, { apiKey: 'test', fetchImpl })
    assert.deepEqual(cached, first)
    assert.equal(calls, 1)
    const source = await store.read(input.sessionId)
    assert.equal(source[0].input.text, 'The client calls the API.')
  } finally {
    await rm(directory, { recursive: true, force: true })
  }
})

test('English and unsupported languages avoid upstream translation', async () => {
  const directory = await mkdtemp(path.join(tmpdir(), 'aswespeak-translate-en-'))
  try {
    const store = createSessionStore(directory)
    await store.append({ sessionId: 'translation-test-02', text: 'Hello.', state: {}, model: 'deepseek-1214-ultra' }, { patch: {}, state: {}, latencyMs: 10 })
    const result = await translateAudienceView(store, { sessionId: 'translation-test-02', language: 'en', sequence: 1 })
    assert.deepEqual(result.texts, ['Hello.'])
    await assert.rejects(() => translateAudienceView(store, { sessionId: 'translation-test-02', language: 'xx', sequence: 1 }), /Unsupported language/)
  } finally {
    await rm(directory, { recursive: true, force: true })
  }
})
