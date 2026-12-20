import { useState } from 'react'
import { ArrowRight, Mic, RotateCcw, Sparkles } from 'lucide-react'
import { Brand } from './components/Brand'
import { DiagramCanvas } from './components/DiagramCanvas'
import { TranscriptPanel } from './components/TranscriptPanel'
import { demoState, demoTranscript, examplePrompts } from './lib/demo'
import type { GraphState, ModelId, TranscriptEntry } from './types'

export default function App() {
  const [graph, setGraph] = useState<GraphState>(demoState)
  const [entries, setEntries] = useState<TranscriptEntry[]>(demoTranscript)
  const [model, setModel] = useState<ModelId>('kimi-k3p1-pro-ultra')
  const [isExample, setIsExample] = useState(true)
  const [sessionTitle, setSessionTitle] = useState('Visualizing As We Speak')

  function resetSession() {
    setGraph({})
    setEntries([])
    setIsExample(false)
    setSessionTitle('Untitled session')
  }

  function loadExample() {
    setGraph(demoState)
    setEntries(demoTranscript)
    setIsExample(true)
    setSessionTitle('Visualizing As We Speak')
  }

  function submitThought(text: string) {
    if (isExample) resetSession()
    setEntries((current) => [...current, {
      id: crypto.randomUUID(),
      text,
      createdAt: new Date(),
      status: 'processing',
    }])
  }

  return (
    <div className="app-shell">
      <header className="topbar">
        <Brand />
        <div className="topbar-center"><span className="workspace-dot" />Personal workspace</div>
        <div className="topbar-actions">
          <label className="model-select">
            <Sparkles size={15} />
            <select value={model} onChange={(event) => setModel(event.target.value as ModelId)} aria-label="Language model">
              <option value="kimi-k3p1-pro-ultra">Kimi K3.1 Pro · Ultra</option>
              <option value="deepseek-1214-ultra">DeepSeek V4.1 Flash</option>
            </select>
          </label>
          <button className="button button-secondary new-session" onClick={resetSession}><RotateCcw size={15} />New session</button>
        </div>
      </header>

      <main className="workspace">
        <section className="workspace-heading">
          <div>
            <div className="eyebrow">A SHARED PICTURE, IN REAL TIME</div>
            <input className="session-title" value={sessionTitle} onChange={(event) => setSessionTitle(event.target.value)} aria-label="Session title" />
          </div>
          <div className="session-meta">
            {isExample
              ? <button className="example-badge" onClick={loadExample} title="Reload example">INTERACTIVE EXAMPLE</button>
              : <span className="live-badge">READY</span>}
            <span>Changes saved in this browser</span>
          </div>
        </section>

        <div className="workspace-grid">
          <div className="canvas-column">
            <DiagramCanvas state={graph} isExample={isExample} />
            <section className="voice-dock" aria-label="Voice controls">
              <button className="mic-button" aria-label="Start speaking" title="Start speaking"><Mic size={22} /></button>
              <div className="voice-copy">
                <strong>Start speaking</strong>
                <span>Your microphone will stay off until you ask</span>
              </div>
              <div className="voice-wave" aria-hidden="true">{Array.from({ length: 18 }, (_, index) => <span key={index} style={{ height: `${8 + (index * 7) % 18}px` }} />)}</div>
              <button className="button button-primary voice-cta">Start speaking<ArrowRight size={16} /></button>
            </section>
            <div className="prompt-strip">
              <span>NOT SURE WHERE TO START?</span>
              {examplePrompts.slice(0, 2).map((prompt) => <button key={prompt} onClick={() => submitThought(prompt)}>{prompt}</button>)}
            </div>
          </div>
          <TranscriptPanel entries={entries} onSubmit={submitThought} />
        </div>
      </main>
      <footer className="app-footer"><span>Think out loud. We’ll draw the connections.</span><span>Speech → meaning → visual</span></footer>
    </div>
  )
}
