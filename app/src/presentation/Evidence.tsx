import { ArrowRight, ExternalLink, Mic, Network, Users, Video, Workflow, Zap } from 'lucide-react'
import matrix from '../../../Speak10/results/2026-12-20-streaming-matrix/summary.json'
import replay from '../../../Speak10/results/2026-12-20-streaming-matrix/index.html?url'

const fast = matrix.runs.find(run => run.name === 'deepseek-1214-ultra')!.summary
const standard = matrix.runs.find(run => run.name === 'deepseek-1214-standard')!.summary

export function Results() {
  return <>
    <h1>Can the canvas keep up?</h1>
    <p>10 timed transcripts, {matrix.runs.length} configurations and {matrix.requests} real streaming requests to Fireworks.</p>
    <div className="talk-table">
      <table>
        <thead><tr><th>Model</th><th>Tier</th><th>First token</th><th>Full response</th><th>Exact edits</th><th>On time</th></tr></thead>
        <tbody>{matrix.runs.map(({ name, model, mode, summary }) =>
          <tr key={name} className={summary === fast ? 'talk-highlight' : undefined}>
            <td>{model.replace(' 1214','')}</td><td>{mode === 'ultra' ? 'Ultra-fast' : 'Standard'}</td>
            <td>{summary.p50TTFT.toFixed(1)} ms</td><td>{summary.p50RT.toFixed(1)} ms</td>
            <td>{summary.edits}</td><td>{summary.onTime}</td>
          </tr>)}</tbody>
      </table>
    </div>
    <p className="talk-caption">Median timings exclude speech recognition. On time means the correct edit and diagram appeared before the next statement.</p>
    <a className="talk-source" href={replay + '?run=deepseek-1214-ultra'} target="_blank" rel="noreferrer">Open the interactive Speak10 replay <ExternalLink size={15}/></a>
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

export function Savings() {
  return <>
    <h1>What did it cost to build?</h1>
    <p>Fireworks Nexus estimates how much the same development usage would have cost on GPT-6 Astra.</p>
    <div className="talk-cost">
      <strong>$42 <span>estimated savings</span></strong>
      <div className="talk-bar"><b>GPT-6 Astra estimate</b><i/><b>$52</b></div>
      <div className="talk-bar"><b>Nexus spend</b><i style={{width: '19.23%'}}/><b>$10</b></div>
      <small>Fireworks Nexus Savings · Billing period shown in the dashboard · 97% cache hit rate</small>
    </div>
    <p className="talk-caption"><b>Separate inference test</b> · {fast.requests} DeepSeek Ultra-fast requests cost an estimated ${fast.usd.toFixed(4)} at the recorded token rates.</p>
  </>
}
