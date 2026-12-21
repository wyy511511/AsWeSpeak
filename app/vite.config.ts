import { readFileSync } from 'node:fs'
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

const matrix = '../Speak10/results/2026-12-20-streaming-matrix'
const run = matrix + '/deepseek-1214-ultra'
const read = (file: string) => JSON.parse(readFileSync(new URL(file, import.meta.url), 'utf8'))
const sources = read('../Speak10/answers/gold.json')
const recordings = read(run + '/view.json')

// Send only the recorded display data to the deck. The standalone report
// remains the source for full SSE requests, scores and model comparisons.
const cases = recordings.cases.map(({ id, title, scores, end, events }) => ({
  id, title, end, edits: scores.edits, states: scores.states,
  sources: sources.find(item => item.id === id).sources,
  events: events.map(({ turn, phase, segment, arrivedMs, frameMs, dueMs, deadlineMs,
    file, edit, exact, onTime, chunks, rtMs, doneMs, sseEvents }) => ({
    turn, phase, segment, arrivedMs, frameMs, dueMs, deadlineMs, file,
    edit, exact, onTime, chunks, rtMs, doneMs, sseEvents,
  })),
}))

export default defineConfig({
  plugins: [react()],
  define: { __SPEAK10_CASES__: JSON.stringify(cases) },
  server: {
    port: 5173,
    fs: { allow: [
      '.', '../Speak10/visuals', run + '/frames',
      matrix + '/summary.json', matrix + '/index.html',
    ] },
  },
})
