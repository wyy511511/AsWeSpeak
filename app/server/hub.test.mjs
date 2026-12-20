import assert from 'node:assert/strict'
import test from 'node:test'
import { createSessionHub } from './hub.mjs'

test('publishes a snapshot and live update to the correct audience', () => {
  const hub = createSessionHub()
  let output = ''
  let closed
  const response = { writeHead() {}, flushHeaders() {}, write(chunk) { output += chunk } }
  const request = { on(event, callback) { if (event === 'close') closed = callback } }
  hub.subscribe('session-test-01', request, response, { sequence: 0, state: {}, texts: [] })
  hub.publish('session-test-01', { sequence: 1, input: { text: 'Hello' }, result: { state: {}, patch: {} } })
  hub.publish('another-session', { sequence: 1 })
  assert.match(output, /event: snapshot/)
  assert.match(output, /event: update/)
  assert.match(output, /Hello/)
  assert.equal((output.match(/event: update/g) || []).length, 1)
  closed()
})
