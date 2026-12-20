import {readFileSync} from 'node:fs'
import {isDeepStrictEqual} from 'node:util'
export const load=name=>JSON.parse(readFileSync(new URL(name,import.meta.url),'utf8'))
export const inputs=load('inputs.json')
export const same=isDeepStrictEqual
export function apply(before,patch){
 if(!patch||Array.isArray(patch)||typeof patch!=='object'||Object.keys(patch).length>32)throw Error('invalid patch')
 const next={...before}
 for(const [k,v] of Object.entries(patch)){
  if(!/^[a-zA-Z0-9.>_-]{1,64}$/.test(k)||k in Object.prototype)throw Error('invalid key')
  if(v===null){if(!Object.hasOwn(next,k))throw Error('invalid removal');delete next[k]}
  else if(typeof v==='string'&&v.length>0&&v.length<=90)next[k]=v
  else throw Error('expected string or null')
 }
 return next
}
function f1(a,b){
 let x=Object.keys(a),y=Object.keys(b)
 if(!x.length&&!y.length)return 1
 return 2*x.filter(k=>b[k]===a[k]).length/(x.length+y.length)
}
export function score(gold,pred){
 if(!Array.isArray(pred))throw Error('Expected a JSON array of cases')
 const uniq=new Map(pred.map(x=>[x.id,x]))
 if(uniq.size!==pred.length||pred.some(p=>!gold.find(x=>x.id===p.id)))throw Error('Unknown or repeated case')
 const rows=[],table=[]
 for(const c of gold){
  const prediction=uniq.get(c.id)
  const streamed=prediction?.input==='stream'
  const speed=streamed?prediction.speed:1
  if(!Number.isFinite(speed)||speed<=0)throw Error('Invalid replay speed')
  const p=prediction?.turns||[]
  if(!Array.isArray(p)||p.some((x,i)=>x.turn!==i+1)||p.length>c.turns.length)throw Error('Expected ordered turns starting at 1')
  let board={}
  const n=rows.length
  for(const [i,t]of c.turns.entries()){
   const r=p[i],deadline=inputs.find(x=>x.id===c.id).turns[i+1]?.durationMs / speed
   let error=r?r.error:'missing',patch=r?.patch
   if(!error)try{board=apply(board,patch)}catch(e){error=e.message}
   const valid=!error
   const exact=valid&&same(board,t.state),edit=valid&&same(patch,t.patch)
   const elapsed=Number.isFinite(r?.ms)&&r.ms>=0?r.ms:null
   const lagMs=streamed ? (Number.isFinite(r?.lagMs)&&r.lagMs>=0?r.lagMs:null) : elapsed
   const partial=r?.partial
   rows.push({id:c.id,turn:i+1,kind:t.kind,valid,edit,exact,patchF1:valid?f1(patch,t.patch):0,stateF1:valid?f1(board,t.state):0,
    ms:elapsed,lagMs,deadline:t.kind!=='hold'&&deadline?deadline:null,
    ...(streamed?{speed,queueMs:r?.queueMs,partialHold:!partial?.error&&same(partial?.patch,{})}:{}),
    error:error||undefined,...(!edit||!exact?{wanted:t.patch,received:patch,expectedState:t.state,actualState:board}:{})})
  }
  table.push({id:c.id,source:c.org,...summary(rows.slice(n))})
 }
 return {overall:summary(rows),table,rows}
}
function summary(r){
 const frac=(a,fn)=>a.filter(fn).length+'/'+a.length
 const holds=r.filter(x=>x.kind==='hold'),rewires=r.filter(x=>x.kind==='revise'),time=r.filter(x=>x.deadline!==null)
 const correct=r.filter(x=>x.exact&&x.edit&&x.kind!=='hold')
 const stream=r.filter(x=>x.partialHold!==undefined)
 function percentile(rows,key,p){
  const ts=rows.map(x=>x[key]).filter(Number.isFinite).sort((a,b)=>a-b)
  const value=ts[Math.ceil(ts.length*p)-1]
  return value===undefined?null:Math.round(value*100)/100
 }
 const mean=k=>Number((r.reduce((s,x)=>s+x[k],0)/r.length).toFixed(4))
 return {edits:frac(r,x=>x.edit),states:frac(r,x=>x.exact),patchF1:mean('patchF1'),stateF1:mean('stateF1'),holds:frac(holds,x=>x.edit),revisions:frac(rewires,x=>x.edit&&x.exact),errors:r.filter(x=>!x.valid).length,
  onTime:time.some(x=>x.lagMs!==null)?frac(time,x=>x.lagMs!==null&&x.lagMs<x.deadline&&x.edit&&x.exact):'n/a',
  p50ms:percentile(correct,'ms',.5),p95ms:percentile(correct,'ms',.95),
  ...(stream.length?{partialHolds:frac(stream,x=>x.partialHold),p95QueueMs:percentile(stream,'queueMs',.95),
    p50LagMs:percentile(correct,'lagMs',.5),p95LagMs:percentile(correct,'lagMs',.95)}:{})}
}
