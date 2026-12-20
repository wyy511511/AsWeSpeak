import {readFileSync,writeFileSync} from 'node:fs'
import {join} from 'node:path'
import {createHash} from 'node:crypto'
import {configOrder} from './config.mjs'
const dir=process.argv[2]??'results/2026-12-20-streaming-matrix'
const read=p=>readFileSync(join(dir,p),'utf8')
const runs=configOrder.map(name=>{
 const trace=JSON.parse(read(name+'/view.json'))
 if(!trace.endedUTC||trace.actualRequests!==146||trace.settings?.params?.stream!==true)throw Error('Incomplete or non-streaming run: '+name)
 if(trace.cases.length!==10||trace.cases.some(c=>c.events.length!==2*c.turns.length))throw Error('Bad case count: '+name)
 const derived=JSON.parse(read(name+'/summary.json')),scores=JSON.parse(read(name+'/scores.json'))
 if(!derived.overall||!scores.overall)throw Error('Run capture/report.mjs first: '+name)
 trace.summary=derived.overall;trace.scores=scores.overall;trace.frameOnTime=derived.overall.frameOnTime
 trace.summary.sseEvents=trace.cases.flatMap(c=>c.events).reduce((n,e)=>n+(e.sseEvents??0),0)
 return trace
})
const requests=runs.reduce((n,r)=>n+r.actualRequests,0)
if(requests!==876)throw Error('Expected 876 requests, got '+requests)
const manifest={benchmark:'Speak10',capture:'Real Fireworks SSE + headless Chrome double-rAF frames',stream:true,requests,runs:runs.map(r=>({name:r.settings.name,model:r.settings.label,mode:r.settings.mode,endpoint:r.settings.params.model,startedUTC:r.startedUTC,endedUTC:r.endedUTC,requests:r.actualRequests,sseEvents:r.summary.sseEvents,traceSha256:createHash('sha256').update(read(r.settings.name+'/trace.json')).digest('hex'),summary:r.summary,scores:r.scores,frameOnTime:r.frameOnTime}))}
writeFileSync(join(dir,'summary.json'),JSON.stringify(manifest,null,2))
const graph=readFileSync(new URL('graph.js',import.meta.url),'utf8')
const template=readFileSync(new URL('stream-matrix-view.html',import.meta.url),'utf8')
writeFileSync(join(dir,'index.html'),template.replace('/*GRAPH*/',()=>graph).replace('/*DATA*/',()=>JSON.stringify(runs).replaceAll('<','\\u003c')))
const show=n=>Number.isFinite(n)?n.toFixed(1):'—'
const md=`# Speak10 · six real streaming runs

Six independent complete Speak10 captures, **876 billable streaming requests**. Open [the model-switching SSE and frame replay](index.html). The older \`2026-12-20-model-matrix\` directory is a separate non-streaming historical result and is not included here.

| Model / mode | Requests | SSE events | Exact edits | Exact states | Frame on time | TTFT p50 / p95 ms | RT p50 ms | Frame lag p95 ms | Errors | Est. USD |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
${runs.map(r=>`| ${r.settings.label} / ${r.settings.mode} | ${r.actualRequests} | ${r.summary.sseEvents} | ${r.scores.edits} | ${r.scores.states} | ${r.frameOnTime} | ${show(r.summary.p50TTFT)} / ${show(r.summary.p95TTFT)} | ${show(r.summary.p50RT)} | ${show(r.summary.p95Frame)} | ${r.scores.errors} | $${r.summary.usd.toFixed(6)} |`).join('\n')}

## Evidence

Each model directory contains the raw \`trace.json\` (request payloads, response IDs, raw SSE data events, content deltas, usage and timestamps), 146 response SVGs, per-request and per-second CSV ledgers, a gzipped millisecond index, scores, a derived \`view.json\` for playback and a standalone single-model replay. The raw trace is not rewritten by reporting. \`summary.json\` records SHA-256 hashes of the six raw traces.

TTFT is fetch start to first nonempty content delta. RT ends at SSE body close. Frame lag is scheduled input due time to a double-rAF acknowledgment after the corresponding DOM update. Frame on time additionally requires exact patch and state before the next final. Costs are estimates from returned token usage and the configured public list rates, not invoice totals. No ASR or physical-display latency is included.
`
writeFileSync(join(dir,'README.md'),md)
console.log(md)
