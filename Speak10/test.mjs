import {load,score,apply,inputs} from './core.mjs'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
const g=load('answers/gold.json')
const preds=g.map(c=>({id:c.id,turns:c.turns.map(t=>({turn:t.turn,patch:t.patch}))}))
const report=score(g,preds)
console.table([report.overall])
assert.equal(g.length,10)
assert.equal(report.rows.length,73)
assert.equal(report.overall.edits,'73/73');assert.equal(report.overall.states,'73/73')
assert.equal(report.overall.holds,'11/11');assert.equal(report.overall.revisions,'8/8')
assert.equal(report.rows.filter(r=>r.deadline).length,61)
for(const [i,c] of inputs.entries()){
 assert.equal(g[i].turns.length,c.turns.length)
 for(const t of c.turns){
  assert.deepEqual(Object.keys(t).sort(),['durationMs','partial','text','turn'])
  const svg=readFileSync('answers/'+c.id+'-'+String(t.turn).padStart(2,'0')+'.svg','utf8')
  assert(svg.startsWith('<svg')&&svg.endsWith('</svg>')&&!svg.includes('<script'))
 }
}
function change(i,j,p){const copy=structuredClone(preds);copy[i-1].turns[j-1].patch=p;return score(g,copy).rows.find(x=>+x.id===i&&x.turn===j)}
assert(!change(1,4,{'C>Y':'create'}).exact)
assert(!change(10,9,{'total.rev':'76.5'}).edit)
assert(!change(4,5,{'writes>old':null,'writes>new':'primary'}).exact)
assert(!change(3,8,{'skip>ship':'first'}).exact)
assert(!change(8,3,{'q2.self.paid':'0'}).exact)
assert(!change(5,4,{'relay.body':'yes','relay.ip':'yes'}).exact)
assert(!change(9,5,{'FY20.ndr':'46%'}).exact)
assert.equal(score(g,[]).overall.errors,73)
const slow=structuredClone(preds);slow.forEach(c=>c.turns.forEach(t=>t.ms=999999))
assert.equal(score(g,slow).overall.onTime,'0/61')
assert.throws(()=>apply({},JSON.parse('{"__proto__":"a"}')))
assert.throws(()=>apply({},{nope:null}))
const state=i=>g[i-1].turns.at(-1).state
assert.equal(state(1)['Y>C'],'deliver')
assert(!('synth>speaker'in state(2)))
assert(!('page>fulfill'in state(3)))
assert.deepEqual(state(4),{'reads>new':'read','writes>new':'primary'})
assert.equal(state(6)['plants>vapor'],'transpire')
const w=state(7)
for(const [a,id]of [[.5,1],[.99,2]]){
 const values=[0,1,2,3,4].map(x=>(1-a)*w['k.'+x]+a*w['v.'+x])
 assert.equal(values.indexOf(Math.max(...values)),id)
}
const f=state(8)
for(const [q,expect]of [['q1',.37],['q2',.185]]){
 const sum=k=>Number(f[q+'.self.'+k])+Number(f[q+'.sales.'+k])
 assert.equal(sum('paid')/sum('signup'),expect)
}
const m=state(10)
assert.equal(+m['total.rev'],76.4);assert.equal(['ic','pbp','mpc'].reduce((s,k)=>s+Number(m[k+'.rev']),0).toFixed(1),'76.5')
console.log('Reference replay, missing answers, timing penalty, corrupted patches, calculation checks and 73 SVG files passed. No model called.')

// Hold the first response until every transcript has arrived. No wall-clock
// threshold is needed to prove that slow inference cannot pause the speaker.
const {timeline,replay}=await import('./replay.mjs')
const sample={...inputs[0],turns:inputs[0].turns.slice(0,2)}
const plan=timeline(sample.turns,2)
assert.deepEqual(plan.map(e=>e.dueMs),[903,2150,3053,4300])
assert.throws(()=>timeline(sample.turns,0))
assert.throws(()=>timeline(sample.turns,NaN))
const arrivals=[],sent=[]
let release
const blocked=new Promise(resolve=>{release=resolve})
const turns=await replay(sample,{
 speed:100,
 onArrival(e){
  arrivals.push(e.segment)
  if(arrivals.length===4)release()
 },
 async ask(input){
  sent.push(input)
  if(sent.length===1)await blocked
  if(input.phase==='partial')return {unconfirmed:'ignored'}
  return sent.length===2?{confirmed:'yes'}:{}
 }
})
assert.deepEqual(arrivals,sample.turns.flatMap(t=>[t.partial,t.text]))
assert.deepEqual(sent.map(x=>x.segment),arrivals)
assert.deepEqual(sent.map(x=>x.phase),['partial','final','partial','final'])
assert.deepEqual(sent.map(x=>x.previous),['','',sample.turns[0].text,sample.turns[0].text])
assert.deepEqual(sent.map(x=>x.state),[{},{},{confirmed:'yes'},{confirmed:'yes'}])
assert(turns[0].sentMs>=turns[1].arrivedMs)
assert(turns[0].queueMs>0)
assert.equal(turns[0].lagMs,turns[0].doneMs-turns[0].dueMs)
assert.deepEqual(turns[0].partial.patch,{unconfirmed:'ignored'})
const serial=await replay(sample,{serial:true,async ask(input){
 assert(!('phase' in input));return {}
}})
assert.equal(serial.length,2)
assert(!('partial' in serial[0]))
const streamPred=structuredClone(preds[0])
Object.assign(streamPred,{input:'stream',speed:2})
for(const t of streamPred.turns)Object.assign(t,{ms:100,queueMs:0,lagMs:100,partial:{patch:{}}})
Object.assign(streamPred.turns[0],{lagMs:2150,queueMs:2050,partial:{patch:{unexpected:'change'}}})
streamPred.turns[1].partial={error:'timeout'}
const timed=score([g[0]],[streamPred])
assert.equal(timed.rows[0].deadline,2150)
assert.equal(timed.overall.partialHolds,'5/7')
assert.equal(timed.overall.p95QueueMs,2050)
assert.equal(timed.overall.p95LagMs,2150)
assert.equal(timed.overall.p95ms,100)
const windows=timed.rows.filter(t=>t.deadline!==null).length
assert.equal(timed.overall.onTime,(windows-1)+'/'+windows)
streamPred.speed=1
assert.equal(score([g[0]],[streamPred]).overall.onTime,windows+'/'+windows)
console.log('Stream timing, backlog, final-only commits, partial scoring and serial compatibility passed.')
