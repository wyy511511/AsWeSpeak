import { appendFile, mkdir, readFile } from 'node:fs/promises'
import path from 'node:path'

export function validSessionId(value) {
  return typeof value === 'string' && /^[a-zA-Z0-9-]{8,64}$/.test(value)
}

export function createSessionStore(directory) {
  const queues = new Map()

  async function append(input, result) {
    if (!validSessionId(input.sessionId)) throw new Error('Invalid session ID')
    const previous = queues.get(input.sessionId) ?? Promise.resolve()
    const operation = previous.then(async () => {
      await mkdir(directory, { recursive: true })
      const file = path.join(directory, `${input.sessionId}.jsonl`)
      let existing = ''
      try { existing = await readFile(file, 'utf8') }
      catch (error) { if (error.code !== 'ENOENT') throw error }
      const sequence = existing ? existing.trim().split('\n').length + 1 : 1
      const event = {
        version: 1,
        type: 'diagram.update',
        sequence,
        timestamp: new Date().toISOString(),
        sessionId: input.sessionId,
        input: {
          text: input.text,
          previousText: input.previousText || '',
          state: input.state,
          model: input.model,
        },
        result,
      }
      await appendFile(file, `${JSON.stringify(event)}\n`, 'utf8')
      return { event, file }
    })
    queues.set(input.sessionId, operation)
    try { return await operation }
    finally { if (queues.get(input.sessionId) === operation) queues.delete(input.sessionId) }
  }

  async function read(sessionId, throughSequence = Infinity) {
    if (!validSessionId(sessionId)) throw new Error('Invalid session ID')
    let content = ''
    try { content = await readFile(path.join(directory, `${sessionId}.jsonl`), 'utf8') }
    catch (error) { if (error.code === 'ENOENT') return []; throw error }
    return content.trim().split('\n').filter(Boolean).map(JSON.parse).filter((event) => event.sequence <= throughSequence)
  }

  return { append, read }
}
