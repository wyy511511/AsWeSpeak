import {spawn} from 'node:child_process'
import {existsSync,mkdirSync,readFileSync} from 'node:fs'
import {join} from 'node:path'
import {configOrder} from './config.mjs'
if(!process.argv.includes('--live'))throw Error('Refusing billable requests without --live')
const root=process.argv.find(x=>x.startsWith('--output='))?.slice(9)??'results/2026-12-20-streaming-matrix'
mkdirSync(root,{recursive:true})
const run=(args)=>new Promise((resolve,reject)=>{
 const child=spawn(process.execPath,args,{stdio:'inherit'})
 child.on('error',reject)
 child.on('exit',code=>code===0?resolve():reject(Error(args[0]+' exited '+code)))
})
for(const [i,name] of configOrder.entries()){
 const dir=join(root,name),tracePath=join(dir,'trace.json')
 if(existsSync(tracePath)){
  const trace=JSON.parse(readFileSync(tracePath,'utf8'))
  if(trace.endedUTC&&trace.actualRequests===146&&trace.settings?.params?.stream===true){
   console.log('SKIP complete',name,dir)
   continue
  }
  throw Error('Incomplete output already exists: '+dir+'. Move it aside before rerunning.')
 }
 console.log('\nMATRIX',i+1+'/'+configOrder.length,name,new Date().toISOString())
 await run(['capture/record.mjs','--live','--config='+name,'--output='+dir])
}
console.log('\nALL SIX STREAMING RUNS COMPLETE',root,new Date().toISOString())
