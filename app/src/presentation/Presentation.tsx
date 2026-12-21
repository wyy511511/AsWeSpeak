import { useEffect, useRef, useState } from 'react'
import { ArrowLeft, ArrowRight, ChevronLeft, ChevronRight, Maximize, Minimize, PanelLeft, StickyNote, X } from 'lucide-react'
import { designLines, LiveDemo, nexusLines, type LiveSession } from './LiveDemo'
import { Cases, Opening, Tools } from './Examples'
import { Latency, Results, Savings, TimingFormulas } from './Evidence'
import { Replay } from './Replay'
import { Roadmap } from './Roadmap'
import { Brand } from '../components/Brand'
import './presentation.css'

const chapters = [
  { title: 'Problem & target users', pages: [
    ['opening', 'Who it helps', 'Turn a spoken explanation into a diagram or slide that changes as the speaker thinks out loud. As We Speak helps sales teams show buyers how a product fits their business, in their own language. Teachers can trace the water cycle. Founders can explain conversion rates. Investors can follow an earnings call.'],
    ['tools', 'Excalidraw & draw.io', 'You know the architecture diagrams and slides people prepare in Excalidraw or draw.io? In a sales meeting, the most important slide is often the one you didn’t prepare. Now you can draw it by talking.'],
    ['cases', 'Ten benchmark cases', 'To test whether the picture matched what I said and kept up with me, I built Speak10. I built nine answer keys from official sources, including engineering posts from Discord, Stripe and Cloudflare, and Microsoft’s earnings call. The investor pitch uses synthetic data.'],
  ] },
  { title: 'Building with Fireworks', pages: [
    ['design', 'Live architecture', 'Now I’ll show you how I built As We Speak with Fireworks Nexus. I’ll let the app draw the explanation as I go.\n\n[Open Audience view in a second window. Choose a language and click Start speaking.]\n\n' + designLines.join('\n\n') + '\n\n[Stop speaking. Click Beautify to reveal the prepared diagram.]\n\nI’m speaking English, but each listener can follow the same diagram in their own language.'],
  ] },
  { title: 'Use cases', pages: [
    ['education', 'Education', 'Watch this recorded water cycle lesson. First you see the rain. Then the drawing splits into surface runoff and groundwater. The student can trace both routes back to the ocean. At the end, Beautify reveals the illustrated reference slide.'],
    ['finance', 'Earnings call', 'Here’s a replay based on Microsoft’s earnings call. Watch the reported numbers fill in first. When the speaker switches to the outlook, investors can compare next quarter’s guidance with this quarter’s results.'],
    ['pitch', 'Investor pitch', 'A founder reports that both channels improved. Why did overall conversion fall by half? Look at the signups. Most shifted to self-service, where the conversion rate is lower.'],
  ] },
  { title: 'Design & Nexus integration', pages: [
    ['nexus', 'Continue the live diagram/slide', 'Let’s go back to the development branch.\n\n[Start speaking in the same session.]\n\n' + nexusLines.join('\n\n') + '\n\n[Stop speaking.]\n\nMy favorite feature of Fireworks Nexus is Ultra-fast mode. I could change the interface in Codex, replay the same example, and see right away whether the change helped.'],
    ['roadmap', 'Architecture & roadmap', 'At runtime, the server sends each phrase and the current canvas through the Fireworks Inference API gateway on the Ultra-fast tier. The model returns just the change. My server checks it, then streams the update to everyone. The dashed line is my next experiment with streaming voice AI.'],
  ] },
  { title: 'Speed & cost', pages: [
    ['benchmark', 'Benchmark results', 'I replayed timed transcripts and streamed the responses from Fireworks. On DeepSeek V4.1 Flash, Ultra-fast cut median time to first token from 416 milliseconds to 179. Both tiers matched 54 of 73 edits exactly.'],
    ['on-time', 'What counts as on time?', 'Think of a connecting flight. Even if you land at the right airport, you miss the flight if the gate has closed. When I say “follow this arrow,” the right arrow has to be there. Speak10 uses the end of the next phrase as a deadline. Both DeepSeek tiers passed 38 of 61 checks. Kimi Ultra-fast passed 52 of 61.'],
    ['latency', '188.9 ms & WebRTC (Why Ultra-fast Matters)', 'WebRTC helps keep browser video calls in sync. Here the diagram has to keep up with my voice. The median full model response took under 189 milliseconds. At 150 words a minute, that’s less than half a word. Speech recognition adds time.'],
    ['savings', 'Nexus savings', 'Nexus estimates I saved about eighty-one percent on development compared with OpenAI’s GPT-6 Astra. I spent ten dollars instead of an estimated fifty-two. Separately, 146 DeepSeek Ultra-fast requests cost an estimated two cents.'],
  ] },
  { title: 'Closing', pages: [
    ['closing', 'As We Speak', 'We think in branches. We speak in sequences. Now your audience can follow every step and see the big picture behind your pitch. Auto-edit live diagrams and slides in real time, as we speak. Close every deal. Win every opportunity.'],
  ] },
]
const pages = chapters.flatMap(chapter => chapter.pages.map(([id, label, notes]) => ({ id, label, notes, chapter: chapter.title })))
function currentPage() {
  const formulas = location.hash === '#on-time-formulas'
  const id = formulas ? 'on-time' : location.hash.slice(1)
  return { index: Math.max(0, pages.findIndex(page => page.id === id)), formulas }
}

export default function Presentation({ live, onExit }: { live: LiveSession; onExit: () => void }) {
  const [{ index, formulas }, setRoute] = useState(currentPage)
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
    if (to === index && !formulas) return
    stop()
    setZoom('')
    setRoute({ index: to, formulas: false })
    history.replaceState(null, '', '#' + pages[to].id)
  }

  useEffect(() => {
    const sync = () => { stop(); setZoom(''); setRoute(currentPage()) }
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
  }, [index, rail, formulas])

  useEffect(() => {
    function key(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        if (zoom) setZoom('')
        else if (notes) setNotes(false)
        else if (formulas) go(index)
        else if (window.innerWidth <= 900) setRail(false)
        return
      }
      if (zoom || e.altKey || e.metaKey || e.ctrlKey || (e.target as HTMLElement).matches('input, textarea, select, [contenteditable]')) return
      if (['ArrowRight', 'PageDown', 'ArrowLeft', 'PageUp'].includes(e.key)) {
        e.preventDefault()
        go(index + (e.key === 'ArrowRight' || e.key === 'PageDown' ? 1 : formulas ? 0 : -1))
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
        <h1>{page.id === 'design' ? 'How I built As We Speak with Fireworks' : 'How I used Nexus to build and test the canvas'}</h1>
        <LiveDemo key={page.id} live={live} nexus={page.id === 'nexus'}/>
      </>
      case 'roadmap': return <Roadmap show={setZoom}/>
      case 'education':
      case 'finance':
      case 'pitch': return <Replay key={page.id} id={page.id} show={setZoom}/>
      case 'benchmark': return <Results/>
      case 'on-time': return formulas ? <TimingFormulas/> : <Results explain/>
      case 'latency': return <Latency/>
      case 'savings': return <Savings show={setZoom}/>
      case 'closing': return <div className="talk-close">
        <img className="talk-wordmark" alt="As We Speak" src="/presentation-media/wordmark.svg"/>
        <h1>We think in branches.<br/>We speak in sequences.</h1>
        <p>Now your audience can follow every step and see the big picture behind your pitch.</p>
        <div className="talk-benefits">
          <img src="/presentation-media/flow.svg" alt=""/>
          <ul>
            <li>Auto-edit live diagrams and slides in real time, as we speak.</li>
            <li>Close every deal.</li>
            <li>Win every opportunity.</li>
          </ul>
        </div>
      </div>
    }
  }

  return <div className="talk" data-page={page.id}>
    {rail && <><button aria-label="Dismiss navigation" className="talk-shade" onClick={() => setRail(false)}/>
      <aside className="talk-rail">
        <Brand workspace />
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
        <b>{page.chapter}</b><span>{formulas ? 'Timing formulas' : page.label}</span>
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
        <button aria-label="Previous page" disabled={!index} onClick={() => go(formulas ? index : index-1)}><ChevronLeft size={20}/></button>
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
