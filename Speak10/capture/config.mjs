import {readFileSync} from 'node:fs'
export const settings={
 provider:'Fireworks AI',tier:'Standard serverless',endpoint:'https://api.fireworks.ai/inference/v1/chat/completions',
 params:{model:'accounts/fireworks/models/deepseek-v4p1-flash-1214',temperature:0,max_tokens:512,top_k:40,presence_penalty:0,frequency_penalty:0,stream:true,reasoning_effort:'none'},
 system:readFileSync(new URL('../DIRECTOR.txt',import.meta.url),'utf8')+
  '\nThe segment has a phase. For "partial" it is tentative, so always return {"patch":{}}. For "final" use the complete segment as the new utterance.',
 speed:1, partialFraction:0.42, concurrency:1, timeoutMs:30000,
 usdPerMillion:{input:0.15,cached:0.003,output:0.60},pricing:'https://fireworks.ai/pricing'
}
export function estimate(u,rates=settings.usdPerMillion){
 if(!Number.isFinite(u?.prompt_tokens)||!Number.isFinite(u?.completion_tokens))return null
 const cached=u.prompt_tokens_details?.cached_tokens??u.cached_prompt_tokens??u.cached_tokens??null
 const usd=((u.prompt_tokens-(cached??0))*rates.input+(cached??0)*rates.cached+u.completion_tokens*rates.output)/1e6
 return {cached,usd}
}
