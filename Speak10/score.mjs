import {score,load} from './core.mjs'
import {readFileSync,writeFileSync} from 'node:fs'
const file=process.argv[2]
if(!file)throw Error('Usage: node score.mjs PATH_TO_PREDICTIONS.json [01]')
const full=load('answers/gold.json')
const gold=process.argv[3]?full.filter(c=>c.id===process.argv[3]):full
if(!gold.length)throw Error('Unknown id')
const result=score(gold,JSON.parse(readFileSync(file,'utf8')))
console.table(result.table);console.table([result.overall])
const name='scores-'+Date.now()+'.json'
writeFileSync(name,JSON.stringify(result,null,2));console.log('Detailed mismatches in',name)
