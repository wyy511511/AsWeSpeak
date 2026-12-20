import assert from 'node:assert/strict'
import { mkdtemp, readFile, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import path from 'node:path'
import test from 'node:test'
import { createSessionStore, validSessionId } from './store.mjs'

test('appends ordered, complete JSONL proof events', async () => {
  const directory = await mkdtemp(path.join(tmpdir(), 'aswespeak-store-'))
  try {
    const store = createSessionStore(directory)
    const input = { sessionId: 'test-session-0001', text: 'A calls B.', previousText: '', state: {}, model: 'kimi-k3p1-pro-ultra' }
    const first = await store.append(input, { patch: { 'A>B': 'calls' }, state: { 'A>B': 'calls' }, latencyMs: 100 })
    const second = await store.append({ ...input, text: 'A question with no edit?' }, { patch: {}, state: { 'A>B': 'calls' }, latencyMs: 80 })
    assert.equal(first.event.sequence, 1)
    assert.equal(second.event.sequence, 2)
    const rows = (await readFile(first.file, 'utf8')).trim().split('\n').map(JSON.parse)
    assert.equal(rows.length, 2)
    assert.equal(rows[0].input.text, 'A calls B.')
    assert.deepEqual(rows[1].result.state, { 'A>B': 'calls' })
    assert.equal(rows[1].result.patch && Object.keys(rows[1].result.patch).length, 0)
  } finally {
    await rm(directory, { recursive: true, force: true })
  }
})

test('validates session IDs before using them as filenames', () => {
  assert.equal(validSessionId('1d7f17a2-0e2f-4f2a-9b91-e6a31ff7f801'), true)
  assert.equal(validSessionId('../../secrets'), false)
  assert.equal(validSessionId('short'), false)
})
