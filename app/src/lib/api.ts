import type { GraphState, ModelId } from '../types'

export interface DiagramResponse {
  patch: Record<string, string | null>
  state: GraphState
  model: string
  latencyMs: number
  usage: unknown
  proof: { sequence: number; github: 'queued' | 'disabled' }
}

export async function updateDiagram(input: {
  text: string
  previousText: string
  state: GraphState
  model: ModelId
  sessionId: string
}, signal?: AbortSignal): Promise<DiagramResponse> {
  const response = await fetch('/api/diagram', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(input),
    signal,
  })
  const body = await response.json().catch(() => null)
  if (!response.ok) throw new Error(body?.error || `The server returned HTTP ${response.status}.`)
  return body as DiagramResponse
}

export async function getBackendHealth() {
  const response = await fetch('/api/health', { headers: { Accept: 'application/json' } })
  if (!response.ok) throw new Error('Backend unavailable')
  return response.json() as Promise<{ status: string; configured: boolean; proof: { local: boolean; github: boolean } }>
}
