import { useEffect, useRef, useState } from 'react'
import { ArrowLeft, ArrowRight, ChevronLeft, ChevronRight, Maximize, Minimize, PanelLeft, StickyNote, X } from 'lucide-react'
import { Brand } from '../components/Brand'
import { architecture, designLines, LiveDemo, nexusLines, type LiveSession } from './LiveDemo'
import { Cases, Example, Opening, Tools } from './Examples'
import { Latency, Results, Savings } from './Evidence'
import './presentation.css'

const chapters = [
  { title: 'Problem & target users', pages: [
    ['opening', 'Who it helps', 'As We Speak helps sales teams show buyers how a product fits their business. It turns your answers into live diagrams and charts. Teachers can trace the water cycle. Founders can explain conversion rates. Investors can follow an earnings call.'],
    ['tools', 'Excalidraw & draw.io', 'You know the architecture diagrams people draw in Excalidraw or draw.io? In a sales meeting, the most important diagram is often the one you didn’t prepare. Now you can draw it by talking.'],
    ['cases', 'Ten benchmark cases', 'To test whether the picture matched what I said and kept up with me, I built Speak10. It includes material from Discord, Stripe, Cloudflare and Microsoft’s quarterly earnings call.'],
  ] },
  { title: 'System design', pages: [
    ['design', 'Live architecture', 'Let’s have As We Speak draw its own architecture. Open Audience view, choose Chinese, then start speaking.\n\n' + designLines.join('\n') + '\n\nStop the microphone. I spoke English. Each listener can follow the same diagram and transcript in one of nine languages.'],
  ] },
  { title: 'Use cases', pages: [
    ['education', 'Education', 'Here’s a saved geography lesson. A student can follow both trade routes from one country to two destinations.'],
    ['finance', 'Earnings call', 'Cloud grew twenty-one percent. Productivity grew fourteen percent. Even if you missed the first number, you can still compare the two.'],
    ['pitch', 'Investor pitch', 'A founder reports that both channels improved. Why did overall conversion fall by half? Look at the signups. Most shifted to self-service, where the conversion rate is lower.'],
  ] },
  { title: 'Design & Nexus integration', pages: [
    ['nexus', 'Continue the live diagram', 'That was the app in action. Now I’ll add the tools I used to build it to the same diagram. Start speaking.\n\n' + nexusLines.join('\n') + '\n\nStop the microphone. My favorite feature about Fireworks Nexus is Ultra-fast mode. I could change the interface in Codex and replay the same test right away.'],
    ['roadmap', 'Architecture & roadmap', 'At runtime, the server sends each phrase and the current diagram through the Fireworks Inference API gateway on the Ultra-fast tier. The model returns just the change. My server checks it, then streams the update to everyone. The dashed line is my next experiment with streaming voice AI.'],
  ] },
  { title: 'Speed & cost', pages: [
    ['benchmark', 'Benchmark results', 'I replayed timed transcripts and streamed the responses from Fireworks. On DeepSeek V4.1 Flash, Ultra-fast cut median time to first token from 416 milliseconds to 179. Both tiers matched 54 of 73 edits exactly.'],
    ['latency', '188.9 ms & WebRTC', 'WebRTC helps keep browser video calls in sync. Here the diagram has to keep up with my voice. The median full model response took under 189 milliseconds. At 150 words a minute, that’s less than half a word. Speech recognition adds time.'],
    ['savings', 'Nexus savings', 'For development, Nexus shows ten dollars in spend against an estimated fifty-two dollars on GPT-6 Astra. That’s forty-two dollars saved. Separately, 146 DeepSeek Ultra-fast requests cost an estimated two cents.'],
  ] },
  { title: 'Closing', pages: [
    ['closing', 'As We Speak', 'We think in branches. We speak in sequences. Now your audience can see the connections. As We Speak. Close every deal. Win every opportunity.'],
  ] },
]
const pages = chapters.flatMap(chapter => chapter.pages.map(([id, label, notes]) => ({ id, label, notes, chapter: chapter.title })))
function currentPage() {
  return Math.max(0, pages.findIndex(page => page.id === location.hash.slice(1)))
}

export default function Presentation({ live, onExit }: { live: LiveSession; onExit: () => void }) {
  const [index, setIndex] = useState(currentPage)
  const [rail, setRail] = useState(() => window.innerWidth > 900)
  const [notes, setNotes] = useState(false)
  const [zoom, setZoom] = useState('')
  const [full, setFull] = useState(!!document.fullscreenElement)
  const stage = useRef<HTMLElement>(null)
  const page = pages[index]
  const { stop } = live.speech

  function go(to: number) {
    if (!pages[to]) return
    if (window.innerWidth <= 900) setRail(false)
    if (to === index) return
    stop()
    setZoom('')
    setIndex(to)
    history.replaceState(null, '', '#' + pages[to].id)
  }

  useEffect(() => {
    const sync = () => { stop(); setZoom(''); setIndex(currentPage()) }
    const fullscreen = () => setFull(!!document.fullscreenElement)
    window.addEventListener('hashchange', sync)
    document.addEventListener('fullscreenchange', fullscreen)
    return () => {
      window.removeEventListener('hashchange', sync)
      document.removeEventListener('fullscreenchange', fullscreen)
    }
  }, [stop])

  useEffect(() => {
    stage.current?.scrollTo(0, 0)
    document.querySelector('.talk-nav [aria-current]')?.scrollIntoView({ block: 'nearest' })
  }, [index, rail])

  useEffect(() => {
    function key(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        if (zoom) setZoom('')
        else if (notes) setNotes(false)
        else if (window.innerWidth <= 900) setRail(false)
        return
      }
      if (zoom || e.altKey || e.metaKey || e.ctrlKey || (e.target as HTMLElement).matches('input, textarea, select, [contenteditable]')) return
      if (['ArrowRight', 'PageDown', 'ArrowLeft', 'PageUp'].includes(e.key)) {
        e.preventDefault()
        go(index + (e.key === 'ArrowRight' || e.key === 'PageDown' ? 1 : -1))
      }
    }
    window.addEventListener('keydown', key)
    return () => window.removeEventListener('keydown', key)
  })

  function content() {
    switch (page.id) {
      case 'opening': return <Opening show={setZoom}/>
      case 'tools': return <Tools show={setZoom}/>
      case 'cases': return <Cases show={setZoom}/>
      case 'design':
      case 'nexus': return <>
        <h1>{page.id === 'design' ? 'As We Speak draws itself.' : 'How I built it with Fireworks Nexus'}</h1>
        <LiveDemo key={page.id} live={live} nexus={page.id === 'nexus'}/>
      </>
      case 'roadmap': return <>
        <h1>How speech becomes a shared visual</h1>
        <button className="talk-zoom" onClick={() => setZoom(architecture)}><img src={architecture} alt="Live system, future streaming voice AI and Codex development path"/></button>
        <p>Next, test streaming voice AI to shorten the wait between a spoken phrase and its first visual update.</p>
      </>
      case 'benchmark': return <Results/>
      case 'latency': return <Latency/>
      case 'savings': return <Savings/>
      case 'closing': return <div className="talk-close">
        <Brand/>
        <h1>We think in branches.<br/>We speak in sequences.<br/><em>Now you can see the connections.</em></h1>
        <p>Close every deal. Win every opportunity.</p>
      </div>
      default: return <Example key={page.id} id={page.id} show={setZoom}/>
    }
  }

  return <div className="talk" data-page={page.id}>
    {rail && <><button aria-label="Dismiss navigation" className="talk-shade" onClick={() => setRail(false)}/>
      <aside className="talk-rail">
        <Brand/>
        <nav className="talk-nav" aria-label="Presentation chapters">
          {chapters.map(({ title, pages: items }, i) => <section key={title}>
            <button className="talk-chapter" onClick={() => go(pages.findIndex(p => p.chapter === title))}>
              <span>{String(i + 1).padStart(2,'0')}</span>{title}
            </button>
            {items.map(([id, label]) => <button key={id} className="talk-link" aria-current={id === page.id ? 'page' : undefined}
              onClick={() => go(pages.findIndex(p => p.id === id))}>{label}</button>)}
          </section>)}
        </nav>
        <button className="talk-return" onClick={onExit}><ArrowLeft size={16}/>Back to workspace</button>
      </aside></>}
    <div className="talk-body">
      <header>
        <button title="Toggle navigation" aria-label="Toggle navigation" aria-expanded={rail} onClick={() => setRail(!rail)}><PanelLeft size={18}/></button>
        <b>{page.chapter}</b><span>{page.label}</span>
        <button aria-pressed={notes} title="Speaker notes" aria-label="Speaker notes" onClick={() => setNotes(!notes)}><StickyNote size={18}/></button>
        {document.fullscreenEnabled && <button title="Full screen" aria-label="Full screen" onClick={() => full ? document.exitFullscreen() : document.documentElement.requestFullscreen()}>{full ? <Minimize size={18}/> : <Maximize size={18}/>}</button>}
        <button title="Exit presentation" aria-label="Exit presentation" onClick={onExit}><X size={19}/></button>
      </header>
      <main ref={stage} className="talk-stage">
        <div className="talk-sheet" key={page.id}>{content()}</div>
      </main>
      {notes && <section className="talk-notes" key={page.id} aria-label="Speaker notes">{page.notes}</section>}
      <footer>
        <span>{String(index+1).padStart(2,'0')} / {pages.length}</span>
        <progress max={pages.length} value={index+1} aria-label="Presentation progress"/>
        <button aria-label="Previous page" disabled={!index} onClick={() => go(index-1)}><ChevronLeft size={20}/></button>
        <button className="talk-next" aria-label={index === pages.length-1 ? 'Restart presentation' : 'Next page'} onClick={() => go((index+1)%pages.length)}>
          {index === pages.length-1 ? <>Restart <ArrowRight size={16}/></> : <>Next <ChevronRight size={17}/></>}
        </button>
      </footer>
    </div>
    {zoom && <button className="talk-lightbox" onClick={() => setZoom('')} aria-label="Close enlarged image" autoFocus>
      <X size={28}/><img src={zoom} alt={page.label}/>
    </button>}
  </div>
}
