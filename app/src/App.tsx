import { lazy, Suspense, useEffect, useRef, useState } from 'react'
import { AlertCircle, ArrowRight, Presentation as PresentIcon, Check, LoaderCircle, Mic, RotateCcw, Share2, Sparkles, Square, X } from 'lucide-react'
import { Brand } from './components/Brand'
import { DiagramCanvas } from './components/DiagramCanvas'
import { TranscriptPanel } from './components/TranscriptPanel'
import { demoState, demoTranscript, examplePrompts } from './lib/demo'
import { getBackendHealth, updateDiagram } from './lib/api'
import { useSpeechToText } from './lib/useSpeechToText'
import type { GraphState, ModelId, TranscriptEntry } from './types'

const Presentation = lazy(() => import('./presentation/Presentation'))
const inPresentation = () => /^\/presentation\/?$/.test(location.pathname)

export default function App() {
  const [presenting, setPresenting] = useState(inPresentation)
  const [graph, setGraph] = useState<GraphState>({})
  const [entries, setEntries] = useState<TranscriptEntry[]>([])
  const [model, setModel] = useState<ModelId>('kimi-k3p1-pro-ultra')
  const [isExample, setIsExample] = useState(false)
  const [sessionTitle, setSessionTitle] = useState('Untitled session')
  const [changedKeys, setChangedKeys] = useState<Set<string>>(new Set())
  const [apiError, setApiError] = useState('')
  const [backend, setBackend] = useState<'checking' | 'ready' | 'missing' | 'offline'>('checking')
  const [githubProof, setGithubProof] = useState(false)
  const [shareCopied, setShareCopied] = useState(false)
  const graphRef = useRef<GraphState>({})
  const sessionRef = useRef(crypto.randomUUID())
  const previousTextRef = useRef('')
  const generationRef = useRef(0)
  const queueRef = useRef<Promise<void>>(Promise.resolve())
  const abortRef = useRef<AbortController | null>(null)

  useEffect(() => {
    getBackendHealth()
      .then((health) => { setBackend(health.configured ? 'ready' : 'missing'); setGithubProof(health.proof.github) })
      .catch(() => setBackend('offline'))
  }, [])

  function resetSession() {
    generationRef.current += 1
    abortRef.current?.abort()
    queueRef.current = Promise.resolve()
    graphRef.current = {}
    previousTextRef.current = ''
    sessionRef.current = crypto.randomUUID()
    setGraph({})
    setEntries([])
    setChangedKeys(new Set())
    setApiError('')
    setIsExample(false)
    setSessionTitle('Untitled session')
  }

  function loadExample() {
    generationRef.current += 1
    abortRef.current?.abort()
    queueRef.current = Promise.resolve()
    graphRef.current = demoState
    previousTextRef.current = demoTranscript.at(-1)?.text ?? ''
    sessionRef.current = crypto.randomUUID()
    setGraph(demoState)
    setEntries(demoTranscript)
    setChangedKeys(new Set())
    setApiError('')
    setIsExample(true)
    setSessionTitle('Visualizing As We Speak')
  }

  function submitThought(text: string) {
    if (isExample) resetSession()
    const id = crypto.randomUUID()
    const generation = generationRef.current
    const selectedModel = model
    const sessionId = sessionRef.current
    setEntries((current) => [...current, { id, text, createdAt: new Date(), status: 'processing' }])
    setApiError('')

    queueRef.current = queueRef.current.then(async () => {
      if (generation !== generationRef.current) return
      const controller = new AbortController()
      abortRef.current = controller
      try {
        const result = await updateDiagram({
          text,
          previousText: previousTextRef.current,
          state: graphRef.current,
          model: selectedModel,
          sessionId,
        }, controller.signal)
        if (generation !== generationRef.current) return
        graphRef.current = result.state
        previousTextRef.current = text
        setGraph(result.state)
        setChangedKeys(new Set(Object.keys(result.patch)))
        setEntries((current) => current.map((entry) => entry.id === id
          ? { ...entry, status: 'done', latencyMs: result.latencyMs, proof: result.proof }
          : entry))
        setBackend('ready')
      } catch (error) {
        if (generation !== generationRef.current || (error instanceof DOMException && error.name === 'AbortError')) return
        const message = error instanceof Error ? error.message : 'Couldn’t update the canvas. Please try again.'
        setApiError(message)
        setEntries((current) => current.map((entry) => entry.id === id ? { ...entry, status: 'error' } : entry))
        if (message.includes('FIREWORKS_API_KEY')) setBackend('missing')
      } finally {
        if (generation === generationRef.current) abortRef.current = null
      }
    })
  }

  async function copyShareLink() {
    const link = `${window.location.origin}/share/${sessionRef.current}`
    try {
      await navigator.clipboard.writeText(link)
      setShareCopied(true)
      setTimeout(() => setShareCopied(false), 2200)
    } catch {
      setApiError(`Copy this live link: ${link}`)
    }
  }

  const speech = useSpeechToText(submitThought)
  // Keep one graph, transcript, queue and share URL while moving through the talk.
  useEffect(() => {
    const onRoute = () => {
      speech.stop()
      setPresenting(inPresentation())
    }
    window.addEventListener('popstate', onRoute)
    return () => window.removeEventListener('popstate', onRoute)
  }, [speech.stop])

  function present(enabled: boolean) {
    speech.stop()
    history.pushState(null, '', enabled ? '/presentation' : '/')
    setPresenting(enabled)
  }

  if (presenting) return (
    <Suspense fallback={<p>Opening presentation…</p>}>
      <Presentation onExit={() => present(false)} live={{
        graph, changedKeys, entries, speech, submitThought, model, setModel,
        shareUrl: '/share/' + sessionRef.current, error: apiError, githubProof,
      }} />
    </Suspense>
  )

  const speechTitle = speech.isListening ? 'Listening… speak naturally' : speech.status === 'requesting' ? 'Waiting for microphone access' : 'Start speaking'

  return (
    <div className="app-shell">
      <header className="topbar">
        <Brand workspace />
        <div className={`topbar-center backend-${backend}`}><span className="workspace-dot" />{backend === 'ready' ? 'Fireworks connected' : backend === 'missing' ? 'Add FIREWORKS_API_KEY to go live' : backend === 'offline' ? 'Backend offline' : 'Checking model connection'}</div>
        <div className="topbar-actions">
          <button className="button button-primary present-mode" aria-label="Presentation mode" title="Presentation mode" onClick={() => present(true)}><PresentIcon size={16} /><span>Present</span></button>
          <button className="button button-secondary share-session" onClick={copyShareLink}>{shareCopied ? <Check size={15} /> : <Share2 size={15} />}{shareCopied ? 'Link copied' : 'Share live'}</button>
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
            <span>{githubProof ? 'Local + GitHub proof logging' : 'Local proof logging'}</span>
          </div>
        </section>

        <div className="workspace-grid">
          <div className="canvas-column">
            <DiagramCanvas state={graph} changedKeys={changedKeys} isExample={isExample} />
            <section className="voice-dock" aria-label="Voice controls">
              <button
                className={`mic-button ${speech.isListening ? 'listening' : ''}`}
                onClick={speech.isListening ? speech.stop : speech.start}
                aria-label={speech.isListening ? 'Stop speaking' : 'Start speaking'}
                title={speech.isListening ? 'Stop speaking' : 'Start speaking'}
                disabled={speech.status === 'requesting'}
              >
                {speech.status === 'requesting' ? <LoaderCircle className="spin" size={22} /> : speech.isListening ? <Square size={17} fill="currentColor" /> : <Mic size={22} />}
              </button>
              <div className="voice-copy">
                <strong>{speechTitle}</strong>
                <span className={speech.error ? 'voice-error' : ''}>{speech.error || (speech.isListening ? 'Final phrases update the canvas automatically' : 'Your microphone will stay off until you ask')}</span>
              </div>
              <div className={`voice-wave ${speech.isListening ? 'active' : ''}`} aria-hidden="true">{Array.from({ length: 18 }, (_, index) => <span key={index} style={{ height: `${8 + (index * 7) % 18}px`, transform: `scaleY(${speech.isListening ? 0.65 + speech.level * (0.5 + (index % 5) * 0.25) : 1})` }} />)}</div>
              <button className={`button button-primary voice-cta ${speech.isListening ? 'stop' : ''}`} onClick={speech.isListening ? speech.stop : speech.start} disabled={speech.status === 'requesting'}>{speech.isListening ? 'Stop' : 'Start speaking'}{speech.isListening ? <Square size={13} fill="currentColor" /> : <ArrowRight size={16} />}</button>
            </section>
            <div className="prompt-strip">
              <span>NOT SURE WHERE TO START?</span>
              {examplePrompts.slice(0, 2).map((prompt) => <button key={prompt} onClick={() => submitThought(prompt)}>{prompt}</button>)}
            </div>
          </div>
          <TranscriptPanel entries={entries} interim={speech.interim} onSubmit={submitThought} />
        </div>
      </main>
      {apiError && <div className="error-toast" role="alert"><AlertCircle size={17} /><span>{apiError}</span><button className="icon-button" onClick={() => setApiError('')} aria-label="Dismiss error"><X size={15} /></button></div>}
      <footer className="app-footer"><span>Think out loud. We’ll draw the connections.</span><span>Speech → meaning → visual</span></footer>
    </div>
  )
}
