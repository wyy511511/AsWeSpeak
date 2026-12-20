import { useEffect, useRef, useState } from 'react'
import { AlertCircle, Languages, Radio, X } from 'lucide-react'
import { Brand } from './components/Brand'
import { DiagramCanvas } from './components/DiagramCanvas'
import { TranscriptPanel } from './components/TranscriptPanel'
import { audienceLanguages, initialLanguage } from './lib/audience'
import type { GraphState, TranscriptEntry } from './types'

interface Snapshot {
  sequence: number
  state: GraphState
  patch: Record<string, string | null>
  texts: { id: string; text: string; timestamp: string; latencyMs?: number }[]
}

export default function AudienceApp({ sessionId }: { sessionId: string }) {
  const [language, setLanguage] = useState(initialLanguage)
  const [graph, setGraph] = useState<GraphState>({})
  const [entries, setEntries] = useState<TranscriptEntry[]>([])
  const [labels, setLabels] = useState<Record<string, string>>({})
  const [changedKeys, setChangedKeys] = useState<Set<string>>(new Set())
  const [status, setStatus] = useState('Connecting to live session')
  const [error, setError] = useState('')
  const sourceRef = useRef<Snapshot>({ sequence: 0, state: {}, patch: {}, texts: [] })

  useEffect(() => {
    let active = true
    let translationTimer: ReturnType<typeof setTimeout>
    let translationController: AbortController | null = null
    let translationVersion = 0
    let receivedEvent = false
    let pollTimer: ReturnType<typeof setInterval> | null = null
    const events = new EventSource(`/api/sessions/${encodeURIComponent(sessionId)}/events`)
    sourceRef.current = { sequence: 0, state: {}, patch: {}, texts: [] }

    function sourceEntries(snapshot: Snapshot) {
      return snapshot.texts.map((item) => ({ id: item.id, text: item.text, createdAt: new Date(item.timestamp), status: 'done' as const, latencyMs: item.latencyMs }))
    }

    function renderSnapshot(snapshot: Snapshot) {
      if (!active || snapshot.sequence <= sourceRef.current.sequence) return
      sourceRef.current = snapshot
      setGraph(snapshot.state)
      setChangedKeys(new Set(Object.keys(snapshot.patch)))
      const originals = sourceEntries(snapshot)
      setEntries(originals)
      if (language === 'en' || !snapshot.sequence) {
        setLabels({})
        return
      }
      clearTimeout(translationTimer)
      translationTimer = setTimeout(async () => {
        const version = ++translationVersion
        translationController?.abort()
        translationController = new AbortController()
        try {
          const response = await fetch('/api/audience/view', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ sessionId, language, sequence: snapshot.sequence }),
            signal: translationController.signal,
          })
          if (!response.ok) throw new Error('Translation unavailable')
          const translated = await response.json()
          if (!active || version !== translationVersion) return
          setLabels(translated.labels || {})
          setEntries((current) => current.map((entry, index) => ({ ...entry, text: translated.texts[index] ?? entry.text })))
          setError('')
        } catch (cause) {
          if (!active || (cause instanceof DOMException && cause.name === 'AbortError')) return
          setLabels({})
          setError('Translation is temporarily unavailable. Showing the original language.')
        }
      }, 120)
    }

    async function pollSnapshot() {
      try {
        const response = await fetch(`/api/sessions/${encodeURIComponent(sessionId)}`, { headers: { Accept: 'application/json' } })
        if (!response.ok) throw new Error('Snapshot unavailable')
        const snapshot = await response.json()
        renderSnapshot(snapshot)
        if (active) setStatus('Live with the presenter')
        setError('')
      } catch { if (active) setStatus('Reconnecting to live session') }
    }
    const fallbackTimer = setTimeout(() => {
      if (receivedEvent) return
      void pollSnapshot()
      pollTimer = setInterval(pollSnapshot, 2000)
    }, 1500)

    function receivedStreamEvent() {
      receivedEvent = true
      clearTimeout(fallbackTimer)
      if (pollTimer) clearInterval(pollTimer)
      pollTimer = null
    }

    events.onopen = () => setStatus('Live with the presenter')
    events.onerror = () => { if (active) setStatus('Reconnecting to live session') }
    events.addEventListener('snapshot', (event) => { receivedStreamEvent(); renderSnapshot(JSON.parse((event as MessageEvent).data)) })
    events.addEventListener('update', (event) => {
      receivedStreamEvent()
      const update = JSON.parse((event as MessageEvent).data)
      const current = sourceRef.current
      renderSnapshot({
        sequence: update.sequence,
        state: update.result.state,
        patch: update.result.patch,
        texts: [...current.texts, { id: `${sessionId}-${update.sequence}`, text: update.input.text, timestamp: update.timestamp, latencyMs: update.result.latencyMs }],
      })
    })
    return () => {
      active = false
      events.close()
      clearTimeout(fallbackTimer)
      if (pollTimer) clearInterval(pollTimer)
      clearTimeout(translationTimer)
      translationController?.abort()
    }
  }, [sessionId, language])

  const translate = (text: string) => labels[text] || text
  return (
    <div className="app-shell audience-shell">
      <header className="topbar audience-topbar">
        <Brand />
        <div className="audience-actions">
          <span className="audience-live"><Radio size={14} />{status}</span>
          <label className="language-select"><Languages size={16} /><select value={language} onChange={(event) => setLanguage(event.target.value)} aria-label="Audience language">{audienceLanguages.map((item) => <option key={item.code} value={item.code}>{item.label}</option>)}</select></label>
        </div>
      </header>
      <main className="workspace audience-workspace">
        <section className="workspace-heading">
          <div><div className="eyebrow">LIVE AUDIENCE VIEW</div><h1 className="audience-title">Follow in your language.</h1></div>
          <div className="session-meta"><span className="live-badge">SHARED SESSION</span><span>{sessionId.slice(0, 8)} · Listener view</span></div>
        </section>
        <div className="workspace-grid audience-grid">
          <DiagramCanvas state={graph} changedKeys={changedKeys} translate={translate} />
          <TranscriptPanel entries={entries} onSubmit={() => {}} readOnly />
        </div>
      </main>
      {error && <div className="error-toast" role="alert"><AlertCircle size={17} /><span>{error}</span><button className="icon-button" onClick={() => setError('')} aria-label="Dismiss error"><X size={15} /></button></div>}
      <footer className="app-footer"><span>One speaker. A shared picture in every language.</span><span>Live semantic translation</span></footer>
    </div>
  )
}
