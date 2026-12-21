import { useState } from 'react'
import { ExternalLink, Mic, Send, Sparkles, Square } from 'lucide-react'
import { DiagramCanvas } from '../components/DiagramCanvas'
import type { useSpeechToText } from '../lib/useSpeechToText'
import type { GraphState, ModelId, TranscriptEntry } from '../types'

export interface LiveSession {
  graph: GraphState
  changedKeys: Set<string>
  entries: TranscriptEntry[]
  speech: ReturnType<typeof useSpeechToText>
  submitThought: (text: string) => void
  model: ModelId
  setModel: (id: ModelId) => void
  shareUrl: string
  error: string
  githubProof: boolean
}

export const designLines = [
  'As We Speak uses two Fireworks products, one for development and one for the live backend.',
  'For development, I used Codex as my coding harness and connected it to Fireworks Nexus.',
  'Nexus routed my coding requests to Kimi K3.1 Pro.',
  'For the live backend, my server calls the Fireworks Inference API gateway on the Ultra-fast tier.',
  'The gateway lets me choose between Kimi K3.1 Pro and DeepSeek V4.1 Flash.',
  'My server checks each edit and streams it to the audience.',
]

export const nexusLines = [
  'Kimi helped me build the canvas and run the Speak10 benchmark.',
  'Speak10 records the streamed model responses and checks each visual update against the answer key.',
]

const fireworksFlow = '/presentation-media/fireworks-flow.svg'
export const architecture = '/presentation-media/architecture.svg'

export function LiveDemo({ live, nexus }: { live: LiveSession; nexus: boolean }) {
  const { graph, changedKeys, entries, speech, model, setModel, shareUrl, submitThought } = live
  const [polished, setPolished] = useState(false)
  const [draft, setDraft] = useState('')
  const lines = nexus ? nexusLines : designLines
  const last = entries.at(-1)
  const pending = last?.status === 'processing'
  const capturing = speech.isListening || speech.status === 'requesting'
  const index = lines.findIndex(line => !entries.some(e => e.text === line && e.status !== 'error'))
  return <>
    <div className="fireworks-legend">
      <span>01 &nbsp; Development · Fireworks Nexus</span>
      <span>02 &nbsp; Live backend · Fireworks Inference API</span>
    </div>
    <div className="talk-live-bar">
      <div className="talk-switch">
        <button aria-pressed={!polished} onClick={() => setPolished(false)}>Live canvas</button>
        <button className="beautify-action" aria-pressed={polished} onClick={() => { speech.stop(); setPolished(true) }}><Sparkles size={16}/> Beautify</button>
      </div>
      {polished ? <a href={fireworksFlow} target="_blank" rel="noreferrer">Open prepared slide <ExternalLink size={15}/></a> :
        <><select aria-label="Presentation model" value={model} onChange={e => setModel(e.target.value as ModelId)}>
          <option value="kimi-k3p1-pro-ultra">Kimi K3.1 Pro · Ultra</option>
          <option value="deepseek-1214-ultra">DeepSeek V4.1 Flash · Ultra</option>
        </select><a href={shareUrl} target="_blank" rel="noreferrer">Audience view <ExternalLink size={15}/></a></>}
    </div>
    {polished ? <img className="talk-art reference-reveal" alt="Development with Codex and Fireworks Nexus, and live inference with the Fireworks API gateway" src={fireworksFlow}/> :
      <>
        <DiagramCanvas state={graph} changedKeys={changedKeys}/>
        <div className="talk-transcript" aria-live="polite">
          {live.githubProof && <strong>GitHub session logging is on. </strong>}
          {speech.error || live.error || speech.interim || (pending ? 'Updating the canvas…' : last?.text) ||
            'Start speaking to draw the two branches, or send the suggested lines below.'}
        </div>
        <form className="talk-composer" onSubmit={e => {
          e.preventDefault()
          if (draft.trim()) { submitThought(draft.trim()); setDraft('') }
        }}>
          <button type="button" className="button button-primary" onClick={capturing ? speech.stop : speech.start}>
            {capturing ? <Square size={15}/> : <Mic size={16}/>} {capturing ? 'Stop' : 'Start speaking'}
          </button>
          <input aria-label="Diagram/slide instruction" value={draft} onChange={e => setDraft(e.target.value)}
            placeholder="Type a change to the diagram/slide" maxLength={1600}/>
          <button type="submit" className="button button-secondary" disabled={!draft.trim()} aria-label="Send edit"><Send size={16}/></button>
        </form>
        {index >= 0 && <button className="talk-line" disabled={pending || capturing} onClick={() => submitThought(lines[index])}>
          <b>Send line {index + 1}/{lines.length}</b> {lines[index]}
        </button>}
      </>}
  </>
}
