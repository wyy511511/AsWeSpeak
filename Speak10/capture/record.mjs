import {createRequire} from 'node:module'
import {mkdirSync,writeFileSync,readFileSync} from 'node:fs'
import {platform,arch,release} from 'node:os'
import {inputs} from '../core.mjs'
import {replay} from '../replay.mjs'
import {settings,estimate} from './config.mjs'
const require=createRequire(import.meta.url)
const {chromium}=require('playwright')
const key=process.env.FIREWORKS_API_KEY||readFileSync('.env','utf8').match(/^FIREWORKS_API_KEY=(.+)$/m)?.[1].trim()
if(!key||!process.argv.includes('--live'))throw Error('Needs --live and FIREWORKS_API_KEY')
const dir='recordings/'+new Date().toISOString().replace(/[:.]/g,'-')
mkdirSync(dir+'/frames',{recursive:true,mode:0o700})
const save=(path,data)=>writeFileSync(dir+'/'+path,typeof data==='string'?data:JSON.stringify(data,null,2).replaceAll(key,'[redacted]'))
const browser=await chromium.launch({executablePath:process.env.CHROME_BIN||'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',headless:true})
const report={settings,startedUTC:new Date().toISOString(),node:process.version,os:[platform(),arch(),release()].join(' '),chrome:browser.version(),cases:[]}
const graph=readFileSync('capture/graph.js','utf8')
save('graph.js',graph)
console.log(dir)
try {
 const page=await browser.newPage({viewport:{width:1100,height:490}})
 await page.setContent('<style>body{margin:0}</style><main></main>')
 await page.addScriptTag({content:graph})
 for(const c of inputs.filter(c=>['02','03','04'].includes(c.id))){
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
    e.chunks=[];e.content=''
    function parse(line,at){
     if(!line.startsWith('data:'))return
     const raw=line.slice(5).trim()
     if(raw==='[DONE]'){e.doneSignalMs=at;return}
     const part=JSON.parse(raw), choice=part.choices?.[0]
     const text=choice?.delta?.content||''
     e.chunks.push({at,text,finish:choice?.finish_reason||undefined})
     if(text){e.firstContentMs??=at;e.lastContentMs=at;e.content+=text}
     e.responseId??=part.id;e.model??=part.model
     if(choice?.finish_reason)e.finish=choice.finish_reason
     if(part.usage)e.usage=part.usage
    }
    let buffer=''
    const decoder=new TextDecoder()
    for await(const chunk of res.body){
     const at=now()
     e.firstByteMs??=at
     buffer+=decoder.decode(chunk,{stream:true})
     const lines=buffer.split('\n');buffer=lines.pop()
     for(const line of lines)parse(line,at)
    }
    if(buffer.trim())parse(buffer,now())
    e.endMs=now();e.rtMs=e.endMs-e.fetchMs
    e.ttftMs=e.firstContentMs===undefined?null:e.firstContentMs-e.fetchMs
    e.cost=estimate(e.usage)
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
    console.log(c.id,item.turn,phase,e.status,Math.round(e.ttftMs),Math.round(e.rtMs),item.error||'ok',e.usage?.total_tokens)
    if(!e.status||e.status>=400)throw Error('Inference failed. Stopped before further requests.')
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
 save('trace.json',report)
}finally{
 await browser.close()
}
