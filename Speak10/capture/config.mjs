import {readFileSync} from 'node:fs'

export const modelConfigs={
 'deepseek-1214-standard':{
  label:'DeepSeek V4.1 Flash 1214',mode:'standard',tier:'Standard serverless',
  model:'accounts/fireworks/models/deepseek-v4p1-flash-1214',maxTokens:512,reasoningEffort:'none',
  usdPerMillion:{input:0.15,cached:0.003,output:0.60}
 },
 'deepseek-1214-ultra':{
  label:'DeepSeek V4.1 Flash 1214',mode:'ultra',tier:'Ultra-fast router',
  model:'accounts/fireworks/routers/deepseek-v4p1-flash-1214-ultrafast',maxTokens:512,reasoningEffort:'none',
  usdPerMillion:{input:0.375,cached:0.0075,output:1.50}
 },
 'kimi-k3p1-pro-standard':{
  label:'Kimi K3.1 Pro',mode:'standard',tier:'Standard serverless',
  model:'accounts/fireworks/models/kimi-k3p1-pro',maxTokens:512,reasoningEffort:'none',
  usdPerMillion:{input:1,cached:0.1,output:5}
 },
 'kimi-k3p1-pro-ultra':{
  label:'Kimi K3.1 Pro',mode:'ultra',tier:'Ultra-fast router',
  model:'accounts/fireworks/routers/kimi-k3p1-pro-ultrafast',maxTokens:512,reasoningEffort:'none',
  usdPerMillion:{input:5,cached:0.5,output:25}
 },
 'glm-5p3-flash-standard':{
  label:'GLM 5.3 Flash',mode:'standard',tier:'Standard serverless',
  model:'accounts/fireworks/models/glm-5p3-flash',maxTokens:2048,reasoningEffort:'low',
  usdPerMillion:{input:0.15,cached:0.03,output:0.50}
 },
 'minimax-m3p1-flash-standard':{
  label:'MiniMax M3.1 Flash',mode:'standard',tier:'Standard serverless',
  model:'accounts/fireworks/models/minimax-m3p1-flash',maxTokens:512,reasoningEffort:'none',
  usdPerMillion:{input:0.15,cached:0.015,output:0.60}
 }
}
export const configOrder=Object.keys(modelConfigs)
const system=readFileSync(new URL('../DIRECTOR.txt',import.meta.url),'utf8')+
 '\nThe segment has a phase. For "partial" it is tentative, so always return {"patch":{}}. For "final" use the complete segment as the new utterance.'
export function getSettings(name='deepseek-1214-standard'){
 const config=modelConfigs[name]
 if(!config)throw Error('Unknown config '+name+'. Choose '+configOrder.join(', '))
 return {
  name,provider:'Fireworks AI',label:config.label,mode:config.mode,tier:config.tier,
  endpoint:'https://api.fireworks.ai/inference/v1/chat/completions',
  params:{model:config.model,temperature:0,max_tokens:config.maxTokens,top_k:40,presence_penalty:0,frequency_penalty:0,stream:true,stream_options:{include_usage:true},reasoning_effort:config.reasoningEffort},
  system,speed:1,partialFraction:0.42,concurrency:1,timeoutMs:30000,
  usdPerMillion:config.usdPerMillion,pricing:'https://fireworks.ai/pricing'
 }
}
export const settings=getSettings()
export function estimate(u,rates=settings.usdPerMillion){
 if(!Number.isFinite(u?.prompt_tokens)||!Number.isFinite(u?.completion_tokens))return null
 const cached=u.prompt_tokens_details?.cached_tokens??u.cached_prompt_tokens??u.cached_tokens??null
 const usd=((u.prompt_tokens-(cached??0))*rates.input+(cached??0)*rates.cached+u.completion_tokens*rates.output)/1e6
 return {cached,usd}
}
