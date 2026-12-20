// Build an offline response-complete replay from archived non-streaming runs.
import {readFileSync,writeFileSync} from 'node:fs'
import {join} from 'node:path'
import {inputs,apply,same,load} from '../core.mjs'
const dir=process.argv[2]
if(!dir)throw Error('Usage: node capture/matrix-report.mjs results/RUN_MATRIX')
const manifest=JSON.parse(readFileSync(join(dir,'summary.json'),'utf8'))
const gold=load('answers/gold.json')
const runs=[]
for(const summary of manifest.runs){
 const predictions=JSON.parse(readFileSync(join(dir,summary.files.predictions),'utf8'))
 const scores=JSON.parse(readFileSync(join(dir,summary.files.scores),'utf8'))
 const [inputRate,cachedRate,outputRate]=[summary.pricingPerMillion.input,summary.pricingPerMillion.cached,summary.pricingPerMillion.output]
 const cases=[]
 for(const p of predictions){
  const input=inputs.find(x=>x.id===p.id),reference=gold.find(x=>x.id===p.id)
  const events=[];let state={}
  for(const turn of p.turns){
   for(const [phase,e] of [['partial',turn.partial],['final',turn]]){
    if(!e)continue
    const source=input.turns[turn.turn-1],expected=phase==='partial'?{}:reference.turns[turn.turn-1].patch
    if(phase==='final'&&!e.error)state=apply(state,e.patch)
    const cached=e.usage?.prompt_tokens_details?.cached_tokens||0
    const prompt=e.usage?.prompt_tokens||0,completion=e.usage?.completion_tokens||0
    const scoreRow=scores.rows.find(x=>x.id===p.id&&x.turn===turn.turn)
    events.push({turn:turn.turn,phase,segment:phase==='partial'?source.partial:source.text,dueMs:e.dueMs,arrivedMs:e.arrivedMs,sentMs:e.sentMs,doneMs:e.doneMs,queueMs:e.queueMs,lagMs:e.lagMs,ms:e.ms,patch:e.patch,error:e.error,state:structuredClone(state),expected,edit:!e.error&&same(e.patch,expected),exact:phase==='final'?!e.error&&same(state,reference.turns[turn.turn-1].state):null,usage:e.usage,responseModel:e.responseModel,cost:((prompt-cached)*inputRate+cached*cachedRate+completion*outputRate)/1e6,onTime:phase==='final'?scoreRow?.lagMs!==null&&scoreRow?.lagMs<scoreRow?.deadline&&scoreRow?.edit&&scoreRow?.exact:null})
   }
  }
  cases.push({id:p.id,title:reference.org+' · '+reference.title,events,scores:scores.table.find(x=>x.id===p.id),cost:events.reduce((n,e)=>n+e.cost,0),end:Math.ceil(Math.max(...events.map(e=>e.doneMs)))})
 }
 runs.push({summary,cases})
}
const template=readFileSync(new URL('matrix-view.html',import.meta.url),'utf8')
const graph=readFileSync(new URL('graph.js',import.meta.url),'utf8')
writeFileSync(join(dir,'index.html'),template.replace('/*GRAPH*/',()=>graph).replace('/*DATA*/',()=>JSON.stringify(runs).replaceAll('<','\\u003c')))
console.log('Built',join(dir,'index.html'),'with',runs.length,'runs and',runs[0].cases.length,'cases. No network requests.')
