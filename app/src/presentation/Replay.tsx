import { useEffect, useState } from 'react'
import { ExternalLink, Pause, Play, RotateCcw, Sparkles, StepBack, StepForward } from 'lucide-react'
import { details, recordings } from './recordings'
import waterCycle from '../../../Speak10/visuals/06.svg?url'
import { Sources } from './Examples'

const frames = import.meta.glob<string>(
  '../../../Speak10/results/2026-12-20-streaming-matrix/deepseek-1214-ultra/frames/{06,08,10}-*.svg',
  { eager: true, query: '?url', import: 'default' },
)
const examples = {
  education: { index: 5, title: 'Where does rain go?' },
  finance: { index: 9, title: 'Microsoft earnings, line by line' },
  pitch: { index: 7, title: 'Why did overall conversion fall?' },
}
function SpeechCue({ active }: { active: boolean }) {
  return <span className="speech-cue" data-playing={active} aria-hidden="true">
    {[6, 11, 18, 10, 21, 15, 8, 14, 19, 8, 5].map((height, i) =>
      <i key={i} style={{height, animationDelay: (-i * .17) + 's'}}/>)}
  </span>
}

const time = (ms: number) => (ms / 1000).toFixed(2) + 's'

export function Replay({ id, show }: { id: keyof typeof examples; show: (src: string) => void }) {
  const { index, title } = examples[id]
  const recording = recordings[index]
  const { events, end } = recording
  const [speed, setSpeed] = useState(2)
  const [playing, setPlaying] = useState(true)
  const finals = events.filter(event => event.phase === 'final')
  // Start on a drawn first turn. Keep the original clock and earlier partial accessible by scrubbing.
  const start = finals[0].frameMs
  const [ms, setMs] = useState(start)
  const [designed, setDesigned] = useState(false)
  const [autoReveal, setAutoReveal] = useState(true)
  const lesson = id === 'education'

  useEffect(() => {
    if (!playing) return
    let last = performance.now()
    let request: number
    const tick = (now: number) => {
      const elapsed = (now - last) * speed
      last = now
      setMs(value => Math.min(end, value + elapsed))
      request = requestAnimationFrame(tick)
    }
    request = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(request)
  }, [playing, speed, end])
  useEffect(() => { if (ms >= end) setPlaying(false) }, [ms, end])

  useEffect(() => {
    if (!lesson || !autoReveal || playing || ms < end) return
    const timer = window.setTimeout(() => setDesigned(true), 1100)
    return () => window.clearTimeout(timer)
  }, [lesson, autoReveal, playing, ms, end])

  function toggleDesign() {
    setPlaying(false)
    setAutoReveal(false)
    setDesigned(value => !value)
  }
  function seek(value: number) {
    setDesigned(false)
    setAutoReveal(false)
    setPlaying(false)
    setMs(value)
  }
  function restart() {
    setDesigned(false)
    setAutoReveal(true)
    setMs(start)
    setPlaying(true)
  }
  function togglePlayback() {
    if (ms >= end) return restart()
    setDesigned(false)
    setAutoReveal(true)
    setPlaying(!playing)
  }
  const latest = events.filter(event => event.arrivedMs <= ms).at(-1)
  const painted = events.filter(event => event.frameMs <= ms).at(-1)
  const frame = painted && frames['../../../Speak10/results/2026-12-20-streaming-matrix/deepseek-1214-ultra/' + painted.file]
  const text = latest?.chunks.filter(chunk => chunk.at <= ms).map(chunk => chunk.text).join('')
  return <>
    <h1>{title}</h1>
    <div className="talk-case-links">
      <b>Speak10 · {recording.id}</b><Sources index={index}/>
      <a href={details(recording.id, ms)} onClick={() => setPlaying(false)} target="_blank" rel="noreferrer">
        Inspect stream &amp; accuracy <ExternalLink size={14}/>
      </a>
    </div>
    <div className="talk-replay-status">
      <b>DeepSeek V4.1 Flash Ultra-fast</b>
      <span>{recording.edits} exact edits</span>
      <span>{recording.states} exact states</span>
      {lesson && <button className="beautify-action" aria-pressed={designed} onClick={toggleDesign}>
        <Sparkles size={16}/>{designed ? 'Recorded view' : 'Beautify'}
      </button>}
      <span>{designed ? 'Designed reference' : 'Recorded replay'}</span>
    </div>
    {frame || designed ? <button className="talk-zoom replay-art" onClick={() => {
      setPlaying(false)
      setAutoReveal(false)
      show(designed ? waterCycle : frame!)
    }}>
      {frame && painted && <img src={frame} alt={'Recorded ' + painted.phase + ' frame for turn ' + painted.turn} aria-hidden={designed}/>}
      {designed && <img className="reference-reveal" src={waterCycle} alt="Designed water cycle reference"/>}
    </button> : <div className="talk-wait">Waiting for the first recorded frame…</div>}
    <div className="talk-narration">
      <div><b><SpeechCue active={playing}/>{latest ? 'Turn ' + latest.turn + ' · ' + latest.phase : 'Timed input'}</b>
        {latest ? latest.segment + (latest.phase === 'partial' ? '…' : '') : 'The transcript will appear here.'}</div>
      <code>{latest && ms >= latest.doneMs ? (latest.rtMs?.toFixed(1) ?? '—') + ' ms · ' + latest.sseEvents + ' SSE events' : 'Streaming response'} · {text || 'Waiting for tokens…'}</code>
    </div>
    <div className="talk-player">
      <button aria-label="Replay from start" onClick={restart}><RotateCcw size={17}/></button>
      <button aria-label="Previous frame" onClick={() => seek(finals.filter(e => e.frameMs < ms - 1).at(-1)?.frameMs ?? 0)}><StepBack size={18}/></button>
      <button aria-label={playing ? 'Pause replay' : 'Play replay'} onClick={togglePlayback}>
        {playing ? <Pause size={19}/> : <Play size={19}/>}
      </button>
      <button aria-label="Next frame" onClick={() => seek(finals.find(e => e.frameMs > ms + 1)?.frameMs ?? end)}><StepForward size={18}/></button>
      <input type="range" aria-label="Recording time" min={0} max={end} value={Math.round(ms)} onChange={e => seek(Number(e.target.value))}/>
      <span>{time(ms)} / {time(end)}</span>
      <select aria-label="Playback speed" value={speed} onChange={e => setSpeed(Number(e.target.value))}>
        {[0.5, 1, 2, 4].map(x => <option key={x} value={x}>{x}×</option>)}
      </select>
    </div>
  </>
}
