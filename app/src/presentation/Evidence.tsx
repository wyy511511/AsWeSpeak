import { ArrowLeft, ArrowRight, ExternalLink, PlaneLanding, Mic, Network, Users, Video, Workflow, Zap } from 'lucide-react'
import matrix from '../../../Speak10/results/2026-12-20-streaming-matrix/summary.json'
import { details, recordings } from './recordings'

const fast = matrix.runs.find(run => run.name === 'deepseek-1214-ultra')!.summary
const standard = matrix.runs.find(run => run.name === 'deepseek-1214-standard')!.summary

export function Results({ explain = false }: { explain?: boolean }) {
  return <>
    <h1>{explain ? 'A late edit can miss its connection.' : 'Can the canvas keep up?'}</h1>
    {!explain && <p>10 timed transcripts, {matrix.runs.length} configurations and {matrix.requests} real streaming requests to Fireworks.</p>}
    <div className="talk-table">
      <table>
        <thead><tr><th>Model</th><th>Tier</th><th>First token</th><th>Full response</th><th>Exact edits</th><th>On time</th></tr></thead>
        <tbody>{matrix.runs.filter(run => !explain || run.name.startsWith('deepseek-') || run.name === 'kimi-k3p1-pro-ultra').map(({ name, model, mode, summary }) =>
          <tr key={name} className={summary === fast ? 'talk-highlight' : undefined}>
            <td>{model.replace(' 1214','')}</td><td>{mode === 'ultra' ? 'Ultra-fast' : 'Standard'}</td>
            <td>{summary.p50TTFT.toFixed(1)} ms</td><td>{summary.p50RT.toFixed(1)} ms</td>
            <td>{summary.edits}</td><td>{summary.onTime}</td>
          </tr>)}</tbody>
      </table>
    </div>
    {explain ? <OnTime/> : <p className="talk-caption">Median timings exclude speech recognition. Select Next to see how we score on-time visuals.</p>}
    <div className="talk-case-links">
      {explain && <a href="#on-time-formulas">See timing formulas &amp; examples <ArrowRight size={15}/></a>}
      <a className="talk-source" href={explain ? details('06', recordings[5].events[1].frameMs) : details()} target="_blank" rel="noreferrer">{explain ? 'Inspect this water cycle frame' : 'Open the interactive Speak10 replay'} <ExternalLink size={15}/></a>
    </div>
  </>
}

export function Latency() {
  return <>
    <h1>Keep the picture in sync with the speaker.</h1>
    <div className="talk-latency">
      <strong>{fast.p50RT.toFixed(1)}<small> ms</small></strong>
      <div><b>Median full response</b><br/>DeepSeek V4.1 Flash Ultra-fast<br/>Down from {standard.p50RT.toFixed(1)} ms on Standard.</div>
    </div>
    <div className="talk-timing">
      <div><Video/>Camera</div><ArrowRight/><div><Network/>WebRTC</div><ArrowRight/><div><Users/>Video meeting</div>
      <div><Mic/>Speech to text</div><ArrowRight/><div><Zap/>Fast inference</div><ArrowRight/><div><Workflow/>Live canvas</div>
    </div>
    <p>At 150 words a minute, one word takes 400 ms. The median model response took less than half that time.</p>
    <small>Timed transcript replay · {fast.p50TTFT.toFixed(1)} ms to first token · {fast.p50Frame.toFixed(1)} ms to browser frame acknowledgment · Speech recognition and translation excluded</small>
  </>
}

function OnTime() {
  const lesson = recordings.find(c => c.id === '06')!
  const event = lesson.events.find(e => e.onTime === true)!
  const lag = event.frameMs - event.dueMs
  const gap = event.deadlineMs! - event.dueMs
  return <div className="talk-deadline">
    <p className="deadline-hook">When I say <em>“Follow this arrow,”</em> you need the right arrow on screen <strong>right then.</strong></p>
    <div className="talk-race" aria-label="Connecting flight analogy">
      <div><b><PlaneLanding size={20}/> Connecting flight</b><span>The gate closes at 10:00.</span></div>
      <ArrowRight/>
      <div><b>10:05</b><span>You reach the right gate.</span></div>
      <ArrowRight/>
      <div><b>Missed connection</b><span>The plane has left.</span></div>
    </div>
    <div className="talk-race" aria-label="Recorded USGS water cycle example">
      <div><b><Workflow size={20}/> Live edit</b><span>“Rain falls.”</span></div>
      <ArrowRight/>
      <div><b>+{Math.round(lag)} ms</b><span>Clouds → Rain appears.</span></div>
      <ArrowRight/>
      <div><b>On time</b><span>Next phrase ends at +{(gap/1000).toFixed(1)} s.</span></div>
    </div>
    <p><b>DeepSeek {fast.onTime} · Kimi Ultra-fast 52/61.</b> The correct edit and full visual must appear before the next phrase ends.</p>
  </div>
}

export function Savings({ show }: { show: (src: string) => void }) {
  const screenshot = '/presentation-media/nexus-savings.png'
  return <>
    <h1>What did it cost to build?</h1>
    <div className="talk-saving-proof">
      <div><strong>81%</strong><b>Estimated savings</b><br/>vs. OpenAI GPT-6 Astra
        <p>I spent <b>$10</b> on Nexus. The dashboard estimates <b>$52</b> for the same usage on Astra.</p>
        <small>97% cache hit rate · Billing period shown</small>
      </div>
      <button className="talk-zoom" onClick={() => show(screenshot)}><img src={screenshot} alt="Fireworks Nexus Savings dashboard showing $42 saved, $10 spent and an estimated $52 on GPT-6 Astra"/></button>
    </div>
    <p className="talk-caption"><b>Separate inference test</b> · {fast.requests} DeepSeek Ultra-fast requests cost an estimated ${fast.usd.toFixed(4)} at the recorded token rates.</p>
  </>
}

export function TimingFormulas() {
  const event = recordings.find(c => c.id === '06')!.events.find(e => e.onTime === true)!
  const kimi = matrix.runs.find(r => r.name === 'kimi-k3p1-pro-ultra')!.summary
  const rate = (score: string) => {
    const [hits, total] = score.split('/').map(Number)
    return score + ' = ' + (100 * hits / total).toFixed(1) + '%'
  }
  return <>
    <a className="talk-source" href="#on-time"><ArrowLeft size={16}/> Back to the on-time comparison</a>
    <h1>How do we measure a live visual?</h1>
    <section className="timing-metric">
      <h2>Time to Correct Visual</h2>
      <p>Start when the speaker has said enough to identify the edit. Stop when the audience can see the correct result.</p>
      <div className="timing-equation">
        <span>T<sub>visual</sub></span> = <span>t<sub>correct visual visible</sub></span> − <span>t<sub>meaning established</sub></span>
      </div>
      <small>Live timing includes speech recognition, interpretation, network transit, model response, layout and rendering. Speak10 uses timed text and browser frame acknowledgment, so it excludes speech recognition and physical display delay.</small>
    </section>
    <section className="timing-metric">
      <h2>On-time Visual Rate</h2>
      <p>Can the audience see the right visual before the next point depends on it?</p>
      <div className="timing-equation">
        <span>Rate</span> = <span className="timing-fraction">
          <span>Correct updates visible before their deadline</span>
          <span>All eligible updates</span>
        </span> × 100%
      </div>
      <small>Speak10 uses the next scheduled final phrase as the deadline. Both the edit and full visual must match the answer key. We exclude holds and turns without a following phrase.</small>
      <div className="timing-scores"><b>DeepSeek Ultra-fast · {rate(fast.onTime)}</b><b>Kimi Ultra-fast · {rate(kimi.onTime)}</b></div>
    </section>
    <a className="talk-source" href={details('06', event.frameMs)} target="_blank" rel="noreferrer">
      Water cycle replay · {Math.round(event.frameMs - event.dueMs)} ms to the correct frame, {( (event.deadlineMs! - event.dueMs) / 1000).toFixed(1)} s to the deadline <ExternalLink size={15}/>
    </a>
  </>
}
