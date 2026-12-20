import {createRequire} from 'node:module'
import {readFileSync} from 'node:fs'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
const {chromium}=createRequire(import.meta.url)('playwright')
const dir=process.argv[2]
const trace=JSON.parse(readFileSync(dir+'/trace.json'))
const browser=await chromium.launch({executablePath:process.env.CHROME_BIN||'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',headless:true})
try{
 const page=await browser.newPage({viewport:{width:1370,height:1050}})
 const errors=[]
 page.on('pageerror',e=>errors.push(e.message))
 await page.goto(pathToFileURL(resolve(dir,'index.html')).href)
 assert.deepEqual(errors,[])
 for(const [i,c] of trace.cases.entries()){
  await page.locator('nav button').nth(i).click()
  for(const [j,e] of c.events.entries()){
   await page.locator('tbody button').nth(j).evaluate(b=>b.click())
   assert.equal(await page.locator('#raw').textContent(),e.content)
   const speaker=c.events.filter(x=>x.arrivedMs<=Math.ceil(e.frameMs)).at(-1)
   assert.equal(await page.locator('#speech').textContent(),speaker.segment+(speaker.phase==='partial'?'…':''))
   assert.equal(Number(await page.locator('#seek').inputValue()),Math.ceil(e.frameMs))
   const same=await page.evaluate(s=>{const div=document.createElement('div');div.innerHTML=s;return div.innerHTML===document.querySelector('#canvas').innerHTML},readFileSync(dir+'/'+e.file,'utf8'))
   assert(same)
   if(j===5||j===11){
    await page.evaluate(()=>scrollTo(0,0))
    await page.screenshot({path:'/private/tmp/aswespeak-review-'+i+'-'+j+'.png',clip:{x:0,y:0,width:1370,height:850}})
   }
  }
  await page.keyboard.press('ArrowLeft')
  assert.equal(Number(await page.locator('#seek').inputValue()),Math.ceil(c.events.at(-1).frameMs)-1)
  await page.locator('#restart').click()
  await page.waitForFunction(()=>Number(document.querySelector('#seek').value)>150)
  await page.locator('#play').click()
 }
 await page.setViewportSize({width:390,height:850})
 assert(await page.evaluate(()=>document.documentElement.scrollWidth<=390))
 assert.deepEqual(errors,[])
 console.log('All',trace.cases.reduce((n,c)=>n+c.events.length,0),'recorded graphs, deltas, timestamps, playback, keyboard and mobile checks passed.')
}finally{await browser.close()}
