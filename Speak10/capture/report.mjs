import {readFileSync,writeFileSync,existsSync} from 'node:fs'
import {join} from 'node:path'
import {gzipSync} from 'node:zlib'
import {score,load,same} from '../core.mjs'
import assert from 'node:assert/strict'
const dir=process.argv[2]
const read=p=>readFileSync(join(dir,p),'utf8')
const write=(p,s)=>writeFileSync(join(dir,p),s)
const trace=JSON.parse(read('trace.json')), cases=trace.cases
assert(trace.endedUTC,'Wait for the recording to finish')
const gold=load('answers/gold.json').filter(g=>cases.some(c=>c.id===g.id))
const scores=score(gold,cases)
write('scores.json',JSON.stringify(scores,null,2))
const series=[],all=cases.flatMap(c=>c.events),events=[]
const quantile=(a,key,p)=>a.map(x=>x[key]).filter(Number.isFinite).sort((a,b)=>a-b)[Math.ceil(a.filter(x=>Number.isFinite(x[key])).length*p)-1]
const sum=(a,fn)=>a.reduce((n,e)=>n+fn(e),0)
const show=x=>Number.isFinite(x)?x.toFixed(1):'—'
function summary(a){
 const finals=a.filter(e=>e.phase==='final')
 return {requests:a.length,ok:a.filter(e=>e.status===200&&!e.error).length,
  prompt:sum(a,e=>e.usage.prompt_tokens),cached:sum(a,e=>e.cost.cached??0),output:sum(a,e=>e.usage.completion_tokens),
  usd:sum(a,e=>e.cost.usd),p50TTFT:quantile(a,'ttftMs',.5),p95TTFT:quantile(a,'ttftMs',.95),
  p50RT:quantile(a,'rtMs',.5),p95RT:quantile(a,'rtMs',.95),p50Frame:quantile(finals,'frameLagMs',.5),p95Frame:quantile(finals,'frameLagMs',.95)}
}
function csv(file,rows){
 const keys=Object.keys(rows[0])
 const cell=v=>'"'+String(v??'').replaceAll('"','""')+'"'
 write(file,[keys.join(','),...rows.map(r=>keys.map(k=>cell(r[k])).join(','))].join('\n')+'\n')
}
for(const c of cases){
 const g=gold.find(x=>x.id===c.id)
 c.title=g.org+' · '+g.title
 c.summary=summary(c.events)
 c.scores=scores.table.find(x=>x.id===c.id)
 const ev=c.events
 assert.equal(ev.length,2*g.turns.length)
 for(const [i,e] of ev.entries()){
  const t=g.turns[e.turn-1]
  assert(existsSync(join(dir,e.file)))
  assert(e.fetchMs>=e.arrivedMs && e.frameMs>=e.doneMs)
  assert.equal(e.model,trace.settings.params.model)
  assert.equal(e.chunks.map(x=>x.text).join(''),e.content)
  assert.equal(e.usage.total_tokens,e.usage.prompt_tokens+e.usage.completion_tokens)
  e.edit=!e.error&&same(e.patch,e.phase==='partial'?{}:t.patch)
  e.exact=e.phase==='final'?!e.error&&same(e.state,t.state):null
  e.expected=e.phase==='partial'?{}:t.patch
  e.frameOverheadMs=e.frameMs-e.doneMs
  e.deadlineMs=e.phase==='final'&&t.kind!=='hold'?ev[i+2]?.dueMs:null
  e.onTime=e.deadlineMs!=null?e.edit&&e.exact&&e.frameMs<e.deadlineMs:null
  events.push({case:c.id,title:c.title,turn:e.turn,phase:e.phase,provider:trace.settings.provider,model:e.model,requestId:e.responseId,
   arrivalUTC:e.utc,requestUTC:e.requestUTC,doneUTC:e.doneUTC,frameUTC:e.frameUTC,
   ...Object.fromEntries(['dueMs','arrivedMs','sentMs','queueMs','fetchMs','headersMs','firstByteMs','firstContentMs','lastContentMs','endMs','doneMs','renderStartMs','frameMs','ttftMs','rtMs','frameOverheadMs','frameLagMs','deadlineMs'].map(k=>[k,e[k]?.toFixed(3)])),
   input:e.segment,response:e.content,status:e.status,finish:e.finish,error:e.error,edit:e.edit,stateExact:e.exact,frameOnTime:e.onTime,
   prompt:e.usage.prompt_tokens,cached:e.cost.cached,completion:e.usage.completion_tokens,estimateUSD:e.cost.usd.toFixed(10),frame:e.file})
 }
 c.end=Math.ceil(Math.max(...ev.map(e=>e.frameMs)))
 for(let ms=0;ms<=Math.ceil(c.end/1000)*1000;ms+=1000){
  const t=Math.min(ms,c.end),arrived=ev.filter(e=>e.arrivedMs<=t),started=ev.filter(e=>e.fetchMs<=t),rendered=ev.filter(e=>e.frameMs<=t).at(-1),last=started.at(-1)
  series.push({case:c.id,ms:t,utc:new Date(Date.parse(c.startUTC)+t).toISOString(),arrivals:arrived.length,queued:arrived.length-started.length,
   pending:started.filter(e=>e.endMs>t).length,transcript:arrived.at(-1)?.segment,output:last?.chunks.filter(x=>x.at<=t).map(x=>x.text).join(''),
   frame:rendered?.file,state:JSON.stringify(rendered?.state||{})})
 }
}
csv('events.csv',events);csv('seconds.csv',series)
// Millisecond sampling of the recorded event timeline, not a claim of 1 kHz paints.
const index=['case,ms,utc,latest_arrival,queue_depth,request,received_deltas,rt_elapsed_ms,visible_frame']
const tag=e=>e?e.turn+'-'+e.phase:''
for(const c of cases){
 const a=c.events
 for(let t=0;t<=c.end;t++){
  const arrivals=a.filter(e=>e.arrivedMs<=t)
  const started=arrivals.filter(e=>e.fetchMs<=t)
  const req=started.at(-1)
  const frame=a.findLast(e=>e.frameMs<=t)
  index.push([c.id,t,new Date(Date.parse(c.startUTC)+t).toISOString(),tag(arrivals.at(-1)),arrivals.length-started.length,
    tag(req),req?.chunks.filter(x=>x.at<=t).length??0,req?Math.min(req.rtMs,t-req.fetchMs).toFixed(3):'',frame?.file].join(','))
 }
}
write('milliseconds.csv.gz',gzipSync(index.join('\n')+'\n'))
trace.summary=summary(all)
trace.scores=scores.overall
const windows=all.filter(e=>e.onTime!=null)
trace.frameOnTime=windows.filter(e=>e.onTime).length+'/'+windows.length
const rows=[...cases.map(c=>[c.title,c.summary,c.scores]),['Overall',trace.summary,trace.scores]]
const r=trace.settings
const md=`# As We Speak · Fireworks inference recording

${trace.startedUTC} through ${trace.endedUTC} (UTC). Open [the standalone replay](index.html) locally. All diagrams use model predictions. The answer key is loaded after inference for scoring only.

## Conditions

- Provider and tier — ${r.provider}, ${r.tier}. Model ID \`${r.params.model}\`. Endpoint \`${r.endpoint}\`.
- Parameters — \`${JSON.stringify(r.params)}\`. Text only. The benchmark caps short JSON edits at 512 tokens. The sample image is excluded.
- Sequential cases 02, 03, 04, one run each at 1×, no pre-warm or retries. Each utterance releases one partial at 42% and one final at 100%. One FIFO consumer. Every response is recorded. Only valid finals modify state. Request timeout ${r.timeoutMs} ms.
- Host — ${trace.os}, Node ${trace.node}, headless Chrome ${trace.chrome}. One page is reused and reset to an empty graph for each case. Audio, ASR and physical display latency are excluded.
- The system prompt, user payloads, returned model and request IDs, SSE deltas, token usage, finish reasons, errors, committed states and relative timings are in [trace.json](trace.json). Relative times use a monotonic clock reset at each case. UTC timestamps use the client clock.

## Latency in milliseconds

| Case | Valid JSON edits | TTFT p50 / p95 | RT p50 / p95 | Final to frame p50 / p95 | Exact edits | Exact states | Partial holds |
| --- | --- | --- | --- | --- | --- | --- | --- |
${rows.map(([name,s,q])=>'| '+[name,s.ok+'/'+s.requests,show(s.p50TTFT)+' / '+show(s.p95TTFT),show(s.p50RT)+' / '+show(s.p95RT),show(s.p50Frame)+' / '+show(s.p95Frame),q.edits,q.states,q.partialHolds].join(' | ')+' |').join('\n')}

TTFT is fetch start to first nonempty content chunk. RT ends when the SSE body closes. Both include all requests. Chunk timestamps reflect client receipt, so several deltas may share a timestamp. Frame lag includes scheduling, queueing, inference, JSON validation, browser rendering and the return trip after two animation frame callbacks. It covers all finals including holds and incorrect answers. A frame acknowledgment is a proxy for a paint opportunity. All percentiles use nearest rank.

${trace.frameOnTime} eligible edits had both a correct patch and correct state confirmed on canvas before the next final was due. The [benchmark scores](scores.json) use processing completion instead of frame confirmation, and their latency percentiles cover only correct nonempty edits. Inspect [events.csv](events.csv) for the full request ledger and [seconds.csv](seconds.csv) for snapshots every second plus the final instant. Each SVG in frames/ records the actual rendered graph for that response.

[milliseconds.csv.gz](milliseconds.csv.gz) samples the recorded timeline at each integer millisecond. Each row references the latest acknowledged SVG, arriving speech, queue depth, latest request, elapsed RT and number of received SSE deltas. This derived index repeats a frame until the next one arrives. It does not imply a 1,000 Hz screen.

## Estimated cost in USD

[Fireworks list pricing](${r.pricing}) per million tokens for this model on Standard — $0.15 uncached input, $0.003 cached input, $0.60 output. Cached tokens are included in prompt totals. The estimate uses (prompt − cached) × input rate + cached × cache rate + completion × output rate, divided by one million. ${all.filter(e=>e.cost.cached===null).length} responses lacked cache counts and were treated as uncached. Credits, taxes, account discounts, and invoice rounding are outside this estimate.

| Case | Prompt | Cached | Output | Estimate USD |
| --- | ---: | ---: | ---: | ---: |
${rows.map(([name,s])=>'| '+[name,s.prompt,s.cached,s.output,s.usd.toFixed(8)].join(' | ')+' |').join('\n')}
`
write('REPORT.md',md)
console.log(md.split('## Latency')[1].split('TTFT is')[0],trace.summary,trace.frameOnTime)
const template=readFileSync('capture/view.html','utf8')
write('index.html',template.replace('/*GRAPH*/',()=>read('graph.js')).replace('/*TRACE*/',()=>JSON.stringify(trace).replaceAll('<','\\u003c')))
