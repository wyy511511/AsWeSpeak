import {inputs} from './core.mjs'
import {timeline,replay} from './replay.mjs'
import {readFileSync,writeFileSync} from 'node:fs'
import {setTimeout as sleep} from 'node:timers/promises'
import {parseArgs} from 'node:util'

const {values:opts}=parseArgs({options:{
  mode:{type:'string',default:'ultra'}, case:{type:'string'}, speed:{type:'string'},
  live:{type:'boolean'}, serial:{type:'boolean'}, 'mock-ms':{type:'string'},
  model:{type:'string'}, label:{type:'string'}, 'reasoning-effort':{type:'string'},
  'max-tokens':{type:'string',default:'512'}
}})
const {mode,serial=false,live=false}=opts
const speed=Number(opts.speed ?? 1)
const mock=opts['mock-ms']!==undefined, mockMs=Number(opts['mock-ms'])
const maxTokens=Number(opts['max-tokens'])
if(!Number.isInteger(maxTokens)||maxTokens<1)throw Error('Use a positive integer for --max-tokens')
if(mock && (live || !Number.isInteger(mockMs) || mockMs<0 || mockMs>2147483647))
  throw Error('Use --mock-ms with a nonnegative integer and without --live')
if(serial && opts.speed!==undefined) throw Error('--speed applies only to simulated streaming')
const ids={standard:'accounts/fireworks/models/deepseek-v4p1-flash-1017',ultra:'accounts/fireworks/routers/deepseek-v4p1-flash-1017-ultrafast'}
if(!Object.hasOwn(ids,mode))throw Error('Choose ultra or standard')
const model=opts.model??ids[mode]
const label=(opts.label??(opts.model?'custom':mode)).replace(/[^a-zA-Z0-9._-]/g,'-')
if(!label)throw Error('Use a nonempty label with letters, numbers, dots, underscores or dashes')
const data=inputs.filter(c=>opts.case===undefined||c.id===opts.case)
if(!data.length)throw Error('Use two digit case IDs 01–10')
const count=data.reduce((a,x)=>a+x.turns.length,0)
const duration=serial?0:data.reduce((a,c)=>a+timeline(c.turns,speed).at(-1).dueMs,0)
console.log(serial?'Serial finals':`Simulated stream ${speed}×, ${(duration/1000).toFixed(2)}s of speech`,
  '|',data.length,'case(s),',count,'finals,',serial?0:count,'partials')
if(!live&&!mock){
  console.log('Dry run. No API calls. --live would send',serial?count:2*count,mode,'requests. Use --mock-ms=300 for local replay.')
  process.exit(0)
}
if(live&&!process.env.FIREWORKS_API_KEY)throw Error('Set FIREWORKS_API_KEY in your local environment.')
console.log('Model',model,'| max_tokens='+maxTokens,opts['reasoning-effort']?'| reasoning_effort='+opts['reasoning-effort']:'')
const director=readFileSync(new URL('DIRECTOR.txt',import.meta.url),'utf8')+
  (serial?'':'\nThe segment has a phase. For "partial" it is tentative, so always return {"patch":{}}. For "final" use the complete segment as the new utterance.')
const path='pred-'+label+'-'+mode+'-'+(serial?'serial':'stream')+'-'+Date.now()+'.json',results=[]
let responseMeta={}
async function ask(input){
 const r=await fetch('https://api.fireworks.ai/inference/v1/chat/completions',{method:'POST',headers:{'Content-Type':'application/json','Authorization':'Bearer '+process.env.FIREWORKS_API_KEY},signal:AbortSignal.timeout(20000),body:JSON.stringify({model,temperature:0,max_tokens:maxTokens,stream:false,...(opts['reasoning-effort']?{reasoning_effort:opts['reasoning-effort']}:{}),messages:[{role:'system',content:director},{role:'user',content:JSON.stringify(input)}]})})
 if(!r.ok)throw Error('HTTP '+r.status+' '+(await r.text()).slice(0,500))
 const response=await r.json(),c=response.choices[0]
 responseMeta={model:response.model,usage:response.usage}
 if(c.finish_reason!=='stop')throw Error('truncated')
 let obj
 try{obj=JSON.parse(c.message.content)}catch{throw Error('non-JSON')}
 if(!obj||Object.keys(obj).length!==1||!obj.patch)throw Error('invalid shape')
 return obj.patch
}
if(mock)console.log('Offline mock. Empty patches only. No API calls or scores.')
for(const c of data){
  const row={id:c.id,mode,model,input:serial?'serial':'stream',...(serial?{}:{speed}),turns:[]}
  results.push(row)
  await replay(c,{
    speed,serial,
    ask:mock?async()=>{await sleep(mockMs);return {}}:ask,
    onArrival:e=>console.log(c.id,e.turn,e.phase,'arrived',Math.round(e.arrivedMs),'ms',e.segment),
    onResult(phase,item,turns){
      const timing=serial?'':`queue ${Math.round(item.queueMs)} ms, lag ${Math.round(item.lagMs)} ms`
      console.log(c.id,item.turn,phase,'request',Math.round(item.ms),'ms',timing,item.error||'parsed')
      row.turns=turns
      if(live){item.responseModel=responseMeta.model;item.usage=responseMeta.usage}
      if(phase==='partial')row.pendingPartial=item
      else delete row.pendingPartial
      if(live)writeFileSync(path,JSON.stringify(results,null,2))
      if(item.error?.startsWith('HTTP ')||item.error==='fetch failed')throw Error('Stopped. Check API access and quota. Partial output in '+path)
    }
  })
}
if(live)console.log('Evaluate with: node score.mjs '+path+(data.length===1?' '+data[0].id:''))
