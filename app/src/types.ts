export type ModelId = 'kimi-k3p1-pro-ultra' | 'deepseek-1214-ultra'
export type GraphState = Record<string, string>

export interface TranscriptEntry {
  id: string
  text: string
  createdAt: Date
  status: 'processing' | 'done' | 'error'
  latencyMs?: number
  proof?: { sequence: number; github: 'queued' | 'disabled' }
}
