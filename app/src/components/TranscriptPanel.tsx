import { useEffect, useRef, useState } from 'react'
import { ArrowUp, Check, LoaderCircle } from 'lucide-react'
import type { TranscriptEntry } from '../types'

interface TranscriptPanelProps {
  entries: TranscriptEntry[]
  interim?: string
  onSubmit: (text: string) => void
  disabled?: boolean
  readOnly?: boolean
}

export function TranscriptPanel({ entries, interim = '', onSubmit, disabled = false, readOnly = false }: TranscriptPanelProps) {
  const [draft, setDraft] = useState('')
  const scrollRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: 'smooth' })
  }, [entries, interim])

  function submit(event: React.FormEvent) {
    event.preventDefault()
    const text = draft.trim()
    if (!text || disabled) return
    onSubmit(text)
    setDraft('')
  }

  return (
    <aside className="transcript-panel">
      <div className="transcript-heading">
        <div>
          <h2>Live transcript</h2>
          <p>What the canvas is hearing</p>
        </div>
        <span className="transcript-count">{entries.length}</span>
      </div>
      <div className="transcript-scroll" ref={scrollRef} aria-live="polite">
        {entries.map((entry, index) => (
          <article className={`transcript-entry ${entry.status}`} key={entry.id}>
            <div className="entry-meta">
              <span>{String(index + 1).padStart(2, '0')}</span>
              <time>{entry.createdAt.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</time>
              {entry.status === 'processing' && <LoaderCircle className="spin" size={13} />}
              {entry.status === 'done' && <Check size={13} />}
            </div>
            <p>{entry.text}</p>
            {entry.latencyMs !== undefined && <span className="entry-latency">Canvas updated in {entry.latencyMs} ms</span>}
            {entry.proof && <span className="entry-proof">Proof #{entry.proof.sequence} · {entry.proof.github === 'queued' ? 'GitHub push queued' : 'Saved locally'}</span>}
            {entry.status === 'error' && <span className="entry-error">Couldn’t update the canvas. Try again.</span>}
          </article>
        ))}
        {interim && (
          <article className="transcript-entry interim">
            <div className="entry-meta"><span>Listening</span><span className="listening-dots">•••</span></div>
            <p>{interim}</p>
          </article>
        )}
        {!entries.length && !interim && (
          <div className="empty-transcript">
            <span className="quote-mark">“</span>
            <p>Your words will appear here,<br />ready to become a picture.</p>
          </div>
        )}
      </div>
      {!readOnly && <form className="composer" onSubmit={submit}>
        <label htmlFor="text-input">Or type a thought</label>
        <div className="composer-field">
          <textarea
            id="text-input"
            value={draft}
            onChange={(event) => setDraft(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === 'Enter' && !event.shiftKey) {
                event.preventDefault()
                event.currentTarget.form?.requestSubmit()
              }
            }}
            placeholder="Explain a process, system, or idea…"
            rows={3}
            disabled={disabled}
          />
          <button type="submit" className="send-button" aria-label="Send thought" title="Send thought" disabled={!draft.trim() || disabled}>
            <ArrowUp size={18} strokeWidth={2.2} />
          </button>
        </div>
        <span className="composer-hint">Enter to send · Shift + Enter for a new line</span>
      </form>}
    </aside>
  )
}
