import {createRequire} from 'node:module'
import {readFileSync,existsSync} from 'node:fs'
import {resolve,join} from 'node:path'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
import {configOrder} from './config.mjs'
const {chromium}=createRequire(import.meta.url)('playwright')
const dir=process.argv[2]??'results/2026-12-20-streaming-matrix'
const traces=configOrder.map(name=>JSON.parse(readFileSync(join(dir,name,'trace.json'),'utf8')))
let requests=0,sse=0,frames=0
for(const trace of traces){
 assert.equal(trace.settings.params.stream,true)
 assert.equal(trace.actualRequests,146)
 assert.equal(trace.cases.length,10)
 assert(trace.endedUTC)
 for(const c of trace.cases){
  assert.equal(c.events.length,c.turns.length*2)
  for(const e of c.events){
   requests++;sse+=e.sseEvents??0
   assert.equal(e.sseEvents,e.sse?.length)
   assert.equal(e.contentDeltas,e.chunks?.filter(x=>x.text).length)
   assert.equal(e.chunks?.map(x=>x.text).join('')??'',e.content??'')
   assert(Number.isFinite(e.fetchMs)&&Number.isFinite(e.frameMs)&&Number.isFinite(e.frameLagMs))
   assert(Math.abs(e.frameLagMs-(e.frameMs-e.dueMs))<0.001)
   assert(existsSync(join(dir,trace.settings.name,e.file)))
   if(!e.error){assert(Number.isFinite(e.ttftMs));assert(e.sseEvents>0);assert(e.usage)}
   frames++
  }
 }
}
assert.equal(requests,876)
const browser=await chromium.launch({executablePath:process.env.CHROME_BIN||'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',headless:true})
try{
 const page=await browser.newPage({viewport:{width:1440,height:1000}})
 const errors=[]
 page.on('pageerror',e=>errors.push(e.message))
 await page.goto(pathToFileURL(resolve(dir,'index.html')).href)
 assert.deepEqual(errors,[])
 assert.equal(await page.locator('#run option').count(),6)
 for(const [r,trace] of traces.entries()){
  await page.locator('#run').selectOption(String(r))
  for(const [i,c] of trace.cases.entries()){
   await page.locator('#cases button').nth(i).click()
   for(const [j,e] of c.events.entries()){
    await page.locator('#rows button').nth(j).evaluate(b=>b.click())
    assert.equal(await page.locator('#raw').textContent(),e.content??'')
    assert.equal(Number(await page.locator('#seek').inputValue()),Math.ceil(e.frameMs))
    assert((await page.locator('#metrics').textContent()).includes(String(e.sseEvents)+' / '+String(e.sseEvents)))
    const same=await page.evaluate(s=>{const div=document.createElement('div');div.innerHTML=s;return div.innerHTML===document.querySelector('#canvas').innerHTML},readFileSync(join(dir,trace.settings.name,e.file),'utf8'))
    assert(same,trace.settings.name+' '+e.file)
   }
  }
  await page.locator('#restart').click()
  await page.waitForFunction(()=>Number(document.querySelector('#seek').value)>100)
  await page.locator('#play').click()
 }
 await page.screenshot({path:'/private/tmp/aswespeak-streaming-matrix.png',fullPage:false})
 await page.setViewportSize({width:390,height:850})
 assert(await page.evaluate(()=>document.documentElement.scrollWidth<=390))
 assert.deepEqual(errors,[])
 console.log('PASS:',requests,'real streaming requests,',sse,'raw SSE events,',frames,'matching SVGs; model switching, delta replay, frame timing, playback and mobile checks passed.')
}finally{await browser.close()}
