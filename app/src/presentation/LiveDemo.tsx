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
  'The microphone sends audio to the browser’s speech recognizer.',
  'The speech recognizer sends each finished phrase to the app server.',
  'The app server sends the phrase and current canvas to the Fireworks API.',
  'The Fireworks API returns a graph edit to the validator.',
  'The validator sends the approved update to the live canvas.',
  'The live canvas shares the updated visual with each listener in their chosen language.',
]

export const nexusLines = [
  'Add a separate development path. Codex connects to Fireworks Nexus.',
  'Fireworks Nexus routes coding requests to Kimi K3.1 Pro.',
  'Kimi K3.1 Pro helps build the live canvas and run the Speak10 benchmark.',
]

export const architecture = '/presentation-media/architecture.svg'

export function LiveDemo({ live, nexus }: { live: LiveSession; nexus: boolean }) {
  const { graph, changedKeys, entries, speech, model, setModel, shareUrl, submitThought } = live
  const [backup, setBackup] = useState(false)
  const [draft, setDraft] = useState('')
  const lines = nexus ? nexusLines : designLines
  const last = entries.at(-1)
  const pending = last?.status === 'processing'
  const capturing = speech.isListening || speech.status === 'requesting'
  const index = lines.findIndex(line => !entries.some(e => e.text === line && e.status !== 'error'))
  return <>
    <div className="talk-live-bar">
      <div className="talk-switch">
        <button aria-pressed={!backup} onClick={() => setBackup(false)}>Live canvas</button>
        <button className="beautify-action" aria-pressed={backup} onClick={() => { speech.stop(); setBackup(true) }}><Sparkles size={16}/> Beautify</button>
      </div>
      {backup ? <a href={architecture} target="_blank" rel="noreferrer">Open prepared slide <ExternalLink size={15}/></a> :
        <><select aria-label="Presentation model" value={model} onChange={e => setModel(e.target.value as ModelId)}>
          <option value="kimi-k3p1-pro-ultra">Kimi K3.1 Pro · Ultra</option>
          <option value="deepseek-1214-ultra">DeepSeek V4.1 Flash · Ultra</option>
        </select><a href={shareUrl} target="_blank" rel="noreferrer">Audience view <ExternalLink size={15}/></a></>}
    </div>
    {backup ? <img className="talk-art reference-reveal" alt="Prepared architecture with live and development paths" src={architecture}/> :
      <>
        <DiagramCanvas state={graph} changedKeys={changedKeys}/>
        <div className="talk-transcript" aria-live="polite">
          {live.githubProof && <strong>GitHub session logging is on. </strong>}
          {speech.error || live.error || speech.interim || (pending ? 'Updating the canvas…' : last?.text) ||
            'Speak in English or send a line below. Listeners can choose their own language.'}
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
