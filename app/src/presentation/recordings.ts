import replay from '../../../Speak10/results/2026-12-20-streaming-matrix/index.html?url'

export interface RecordedEvent {
  turn: number
  phase: 'partial' | 'final'
  segment: string
  arrivedMs: number
  frameMs: number
  dueMs: number
  deadlineMs: number | null
  file: string
  edit: boolean
  exact: boolean | null
  onTime: boolean | null
  chunks: { at: number; text: string }[]
  rtMs: number | null
  doneMs: number
  sseEvents: number
}
export interface Recording {
  id: string
  title: string
  end: number
  edits: string
  states: string
  sources: { title: string; url: string }[]
  events: RecordedEvent[]
}
declare const __SPEAK10_CASES__: Recording[]
export const recordings = __SPEAK10_CASES__

export function details(id?: string, ms?: number) {
  const params = new URLSearchParams({ run: 'deepseek-1214-ultra' })
  if (id) params.set('case', id)
  if (ms !== undefined) params.set('t', String(Math.ceil(ms)))
  return replay + '?' + params
}
