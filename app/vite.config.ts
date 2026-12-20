import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    // Presentation imports only the public reference art, report and replay.
    fs: { allow: [
      '.', '../Speak10/visuals',
      '../Speak10/results/2026-12-20-streaming-matrix/summary.json',
      '../Speak10/results/2026-12-20-streaming-matrix/index.html',
    ] },
  },
})
