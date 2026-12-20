// Combine disjoint case recordings without sending requests or rescoring old frames.
import {copyFileSync,readFileSync,writeFileSync,mkdirSync} from 'node:fs'
import {join} from 'node:path'
import assert from 'node:assert/strict'
import {inputs,apply} from '../core.mjs'
import {timeline} from '../replay.mjs'

const [target,...sources]=process.argv.slice(2)
if(sources.length<2)throw Error('Usage: node capture/merge.mjs NEW_DIR RUN1 RUN2 [RUN3 ...]')
const recordings=sources.map(dir=>({dir,data:JSON.parse(readFileSync(join(dir,'trace.json'),'utf8'))}))
recordings.sort((a,b)=>a.data.startedUTC.localeCompare(b.data.startedUTC))
const first=recordings[0].data
const merged={...first,endedUTC:recordings.at(-1).data.endedUTC,batches:[],cases:[]}
const files=new Map(),requests=new Set(),ids=new Set()
for(const {dir,data} of recordings){
 assert(data.endedUTC && !data.batches,'Use complete original runs')
 for(const key of ['settings','os','node','chrome'])assert.deepEqual(data[key],first[key],'Different '+key)
 const batch={startedUTC:data.startedUTC,endedUTC:data.endedUTC,ids:data.cases.map(c=>c.id)}
 merged.batches.push(batch)
 for(const c of data.cases){
  assert(!ids.has(c.id),'Duplicate case '+c.id)
  ids.add(c.id)
  const input=inputs.find(x=>x.id===c.id)
  const plan=timeline(input.turns,c.speed)
  assert.equal(c.speed,data.settings.speed)
  assert.equal(c.events.length,plan.length)
  assert.equal(c.turns.length,input.turns.length)
  let state={},previous=''
  for(const [i,e] of c.events.entries()){
   const {segment,phase,turn,dueMs}=plan[i]
   assert.deepEqual({segment:e.segment,phase:e.phase,turn:e.turn,dueMs:e.dueMs},plan[i])
   assert.deepEqual(e.request,{entities:input.entities,fields:input.fields,state,previous,segment,phase})
   assert(e.responseId&&!requests.has(e.responseId),'Missing or repeated response ID')
   requests.add(e.responseId)
   assert.equal(e.status,200)
   if(e.phase==='final'){
    if(!e.error)state=apply(state,e.patch)
    previous=e.segment
   }
   assert.deepEqual(state,e.state)
   assert.equal(e.file,'frames/'+c.id+'-'+String(e.turn).padStart(2,'0')+'-'+e.phase+'.svg')
   files.set(e.file,join(dir,e.file))
  }
  merged.cases.push(c)
 }
}
merged.cases.sort((a,b)=>a.id.localeCompare(b.id))
mkdirSync(target)
mkdirSync(join(target,'frames'))
for(const [name,file] of files)copyFileSync(file,join(target,name))
copyFileSync(new URL('graph.js',import.meta.url),join(target,'graph.js'))
writeFileSync(join(target,'trace.json'),JSON.stringify(merged,null,2))
console.log('Verified',ids.size,'unique scenarios and',requests.size,'distinct responses across',merged.batches.length,'runs.')
