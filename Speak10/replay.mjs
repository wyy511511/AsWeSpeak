import {apply} from './core.mjs'

export function timeline(turns, speed) {
  if (!Number.isFinite(speed) || speed <= 0) throw Error('Expected a positive speed')
  let end = 0
  const events = []
  for (const t of turns) {
    const duration = t.durationMs / speed
    events.push({turn:t.turn, phase:'partial', segment:t.partial, dueMs:end + duration * 0.42})
    end += duration
    events.push({turn:t.turn, phase:'final', segment:t.text, dueMs:end})
  }
  if (end > 2147483647) throw Error('Timeline exceeds the Node timer limit')
  return events
}

// Arm all arrivals before starting inference. Only the consumer waits for the
// previous request, so each event sees the latest committed diagram in order.
export async function replay(c, {speed=1, serial=false, ask, onStart=()=>{}, onArrival=()=>{}, onResult=()=>{}}) {
  const events = serial
    ? c.turns.map(t=>({turn:t.turn, phase:'final', segment:t.text}))
    : timeline(c.turns, speed)
  const start = performance.now()
  const now = () => performance.now() - start
  onStart(start)
  const timers = []
  const arrivals = serial ? [] : events.map(event => new Promise(resolve => {
    timers.push(setTimeout(() => {
      event.arrivedMs = now()
      onArrival(event)
      resolve()
    }, Math.ceil(event.dueMs - now())))
  }))
  const turns = []
  let state = {}, previous = '', partial
  try {
    for (const [i, event] of events.entries()) {
      if (!serial) await arrivals[i]
      const {turn,phase,segment,dueMs,arrivedMs} = event
      const input = {entities:c.entities, fields:c.fields, previous, state, segment}
      if (!serial) input.phase = phase
      const sentMs = now()
      const item = {turn}
      try {
        const patch = await ask(input)
        const next = apply(state, patch)
        if (phase === 'final') state = next
        item.patch = patch
      } catch(e) {
        item.error = e.message.slice(0,70)
      }
      const doneMs = now()
      item.ms = doneMs - sentMs
      if (!serial) Object.assign(item, {
        dueMs, arrivedMs, sentMs, doneMs, queueMs:sentMs-arrivedMs, lagMs:doneMs-dueMs
      })
      if (phase === 'partial') {
        partial = item
      } else {
        if (!serial) item.partial = partial
        turns.push(item)
        previous = segment
      }
      onResult(phase, item, turns, state)
    }
    return turns
  } finally {
    for (const timer of timers) clearTimeout(timer)
  }
}
