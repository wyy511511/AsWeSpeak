import type { GraphState, TranscriptEntry } from '../types'

export const demoState: GraphState = {
  'Microphone>Speech recognition': 'streams audio',
  'Speech recognition>LLM': 'final transcript',
  'Speech recognition>Live transcript': 'partial text',
  'LLM>Graph updates': 'semantic patch',
  'Graph updates>Live canvas': 'renders',
  'Live transcript>Live canvas': 'syncs',
}

export const demoTranscript: TranscriptEntry[] = [
  {
    id: 'demo-1',
    text: 'The microphone streams audio to speech recognition.',
    createdAt: new Date(Date.now() - 18000),
    status: 'done',
    latencyMs: 386,
  },
  {
    id: 'demo-2',
    text: 'Speech recognition sends partial text to the live transcript and final transcripts to the LLM.',
    createdAt: new Date(Date.now() - 11000),
    status: 'done',
    latencyMs: 442,
  },
  {
    id: 'demo-3',
    text: 'The LLM creates semantic graph updates, which render on the live canvas.',
    createdAt: new Date(Date.now() - 4000),
    status: 'done',
    latencyMs: 418,
  },
]

export const examplePrompts = [
  'The client sends requests to an API gateway.',
  'The gateway validates each request, then forwards it to the billing service.',
  'Actually, replace the billing service with a usage-based payment service.',
]
