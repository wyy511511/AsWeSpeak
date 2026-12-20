import {createRequire} from 'node:module'
import {mkdirSync,writeFileSync,readFileSync} from 'node:fs'
import {platform,arch,release} from 'node:os'
import {inputs} from '../core.mjs'
import {replay} from '../replay.mjs'
import {getSettings,estimate} from './config.mjs'
const require=createRequire(import.meta.url)
const {chromium}=require('playwright')
const arg=name=>process.argv.find(x=>x.startsWith('--'+name+'='))?.slice(name.length+3)
const settings=getSettings(arg('config'))
const key=process.env.FIREWORKS_API_KEY||readFileSync('.env','utf8').match(/^FIREWORKS_API_KEY=(.+)$/m)?.[1].trim()
if(!key||!process.argv.includes('--live'))throw Error('Needs --live and FIREWORKS_API_KEY')
const ids=(arg('cases')??'01,02,03,04,05,06,07,08,09,10').split(',')
if(new Set(ids).size!==ids.length||ids.some(id=>!inputs.some(c=>c.id===id)))throw Error('Choose distinct case IDs from 01 to 10')
const selected=inputs.filter(c=>ids.includes(c.id))
const expected=selected.reduce((s,c)=>s+c.turns.length*2,0)
const dir=arg('output')??'recordings/'+new Date().toISOString().replace(/[:.]/g,'-')
console.log('Config',settings.name,'|',settings.params.model,'| stream',settings.params.stream,'| cases',ids.join(','),'| requests',expected,'| output',dir)
mkdirSync(dir+'/frames',{recursive:true,mode:0o700})
const save=(path,data)=>writeFileSync(dir+'/'+path,typeof data==='string'?data:JSON.stringify(data,null,2).replaceAll(key,'[redacted]'))
const browser=await chromium.launch({executablePath:process.env.CHROME_BIN||'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',headless:true})
const report={schema:2,capture:'fireworks-sse-browser-frames',settings,startedUTC:new Date().toISOString(),node:process.version,os:[platform(),arch(),release()].join(' '),chrome:browser.version(),expectedRequests:expected,cases:[]}
const graph=readFileSync('capture/graph.js','utf8')
save('graph.js',graph)
console.log(dir)
try {
 const page=await browser.newPage({viewport:{width:1100,height:490}})
 await page.setContent('<style>body{margin:0}</style><main></main>')
 await page.addScriptTag({content:graph})
 for(const c of selected){
  const row={id:c.id,input:'stream',speed:settings.speed,events:[],turns:[]}
  report.cases.push(row)
  const frames=[]
  let start,current
  const now=()=>performance.now()-start
  const utc=t=>new Date(performance.timeOrigin+start+t).toISOString()
  await page.evaluate(id=>document.querySelector('main').innerHTML=graph(id,{}),c.id)
  await replay(c,{
   speed:settings.speed,
   onStart(t){start=t;row.startUTC=utc(0)},
   onArrival(e){row.events.push({...e,utc:utc(e.arrivedMs)})},
   async ask(input){
    const e=current=row.events.find(e=>!e.request)
    e.request=input
    const payload=JSON.stringify({...settings.params,messages:[{role:'system',content:settings.system},{role:'user',content:JSON.stringify(input)}]})
    e.fetchMs=now();e.requestUTC=utc(e.fetchMs)
    const res=await fetch(settings.endpoint,{method:'POST',headers:{'Content-Type':'application/json',Accept:'text/event-stream',Authorization:'Bearer '+key},body:payload,redirect:'error',signal:AbortSignal.timeout(settings.timeoutMs)})
    e.headersMs=now();e.status=res.status
    e.headers=Object.fromEntries([...res.headers].filter(([k])=>['date','x-request-id','server-timing','x-fireworks-request-id','x-fireworks-server-time','x-fireworks-prompt-tokens','x-fireworks-cached-prompt-tokens','x-fireworks-completion-tokens','x-fireworks-routing-decision','x-fireworks-deployment','x-fireworks-model','x-fireworks-region'].includes(k)))
    if(!res.ok){
     const reason=(await res.text()).replaceAll(key,'[redacted]').replace(/fw_[\w-]+/g,'[redacted]')
     e.httpError=reason.slice(0,350)
     console.log(res.status,e.httpError)
     throw Error('HTTP '+res.status)
    }
    e.chunks=[];e.sse=[];e.content='';e.reasoning='';e.networkBytes=0;e.sseDataBytes=0
    function parse(line,at){
     if(!line.startsWith('data:'))return
     const raw=line.slice(5).trimStart().replace(/\r$/,'')
     e.firstSseMs??=at;e.sseDataBytes+=Buffer.byteLength(raw);e.sse.push({at,data:raw})
     if(raw==='[DONE]'){e.doneSignalMs=at;return}
     const part=JSON.parse(raw), choice=part.choices?.[0]
     const text=choice?.delta?.content||''
     const reasoning=choice?.delta?.reasoning_content||choice?.delta?.reasoning||''
     e.chunks.push({at,text,...(reasoning?{reasoning}:{}),finish:choice?.finish_reason||undefined})
     if(text){e.firstContentMs??=at;e.lastContentMs=at;e.content+=text}
     if(reasoning)e.reasoning+=reasoning
     e.responseId??=part.id;e.model??=part.model
     if(choice?.finish_reason)e.finish=choice.finish_reason
     if(part.usage)e.usage=part.usage
    }
    let buffer=''
    const decoder=new TextDecoder()
    for await(const chunk of res.body){
     const at=now()
     e.firstByteMs??=at;e.networkBytes+=chunk.byteLength
     buffer+=decoder.decode(chunk,{stream:true})
     const lines=buffer.split('\n');buffer=lines.pop()
     for(const line of lines)parse(line,at)
    }
    buffer+=decoder.decode()
    if(buffer.trim())parse(buffer,now())
    e.endMs=now();e.rtMs=e.endMs-e.fetchMs
    e.sseEvents=e.sse.length;e.contentDeltas=e.chunks.filter(x=>x.text).length
    e.ttftMs=e.firstContentMs===undefined?null:e.firstContentMs-e.fetchMs
    e.cost=estimate(e.usage,settings.usdPerMillion)
    if(e.finish!=='stop')throw Error('Incomplete response')
    let obj
    try{obj=JSON.parse(e.content)}catch{throw Error('Non-JSON response')}
    if(!obj?.patch||Object.keys(obj).length!==1)throw Error('Invalid response shape')
    return obj.patch
   },
   onResult(phase,item,turns,state){
    const e=current
    Object.assign(e,item,{state,doneUTC:utc(item.doneMs)})
    delete e.partial
    row.turns=turns
    save('trace.json',report)
    console.log(settings.name,c.id,item.turn,phase,e.status??'ERR','SSE',e.sseEvents??0,'TTFT',Math.round(e.ttftMs),'RT',Math.round(e.rtMs),item.error||'ok',e.usage?.total_tokens??'—')
    const file='frames/'+c.id+'-'+String(e.turn).padStart(2,'0')+'-'+phase+'.svg'
    e.renderStartMs=now()
    frames.push(page.evaluate(async ({id,phase,state,patch})=>{
     const svg=graph(id,state,phase==='final'?patch:{})
     const t=performance.now()
     document.querySelector('main').innerHTML=svg
     const domMs=performance.now()-t
     await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))
     return {svg,domMs,frameWaitMs:performance.now()-t}
    },{id:c.id,phase,state,patch:e.patch}).then(({svg,domMs,frameWaitMs})=>{
     e.frameMs=now();e.frameUTC=utc(e.frameMs);e.frameLagMs=e.frameMs-e.dueMs
     Object.assign(e,{file,domMs,frameWaitMs})
     save(file,svg);save('trace.json',report)
    }))
   }
  })
  await Promise.all(frames)
 }
 report.endedUTC=new Date().toISOString()
 report.actualRequests=report.cases.reduce((n,c)=>n+c.events.filter(e=>e.fetchMs!==undefined).length,0)
 save('trace.json',report)
 if(report.actualRequests!==expected)throw Error('Expected '+expected+' requests, recorded '+report.actualRequests)
 console.log('COMPLETE',settings.name,report.actualRequests,'streaming requests',dir)
}finally{
 await browser.close()
}
