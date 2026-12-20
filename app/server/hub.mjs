export function createSessionHub() {
  const audiences = new Map()

  function send(response, event, data) {
    response.write(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`)
  }

  return {
    publish(sessionId, event) {
      for (const response of audiences.get(sessionId) ?? []) send(response, 'update', event)
    },
    subscribe(sessionId, request, response, snapshot) {
      response.writeHead(200, {
        'Content-Type': 'text/event-stream; charset=utf-8',
        'Cache-Control': 'no-cache, no-transform',
        Connection: 'keep-alive',
        'X-Accel-Buffering': 'no',
      })
      response.flushHeaders()
      send(response, 'snapshot', snapshot)
      const listeners = audiences.get(sessionId) ?? new Set()
      listeners.add(response)
      audiences.set(sessionId, listeners)
      const heartbeat = setInterval(() => response.write(': heartbeat\n\n'), 25000)
      request.on('close', () => {
        clearInterval(heartbeat)
        listeners.delete(response)
        if (!listeners.size) audiences.delete(sessionId)
      })
    },
  }
}
