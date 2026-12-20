import json,os
from src.art import draw
from src.data import cases
def js(a):return json.dumps(a,ensure_ascii=False,indent=2)
inputs=[];gold=[];key=['# As We Speak · Answer key for ten scenarios\n','Run the model on inputs.json before consulting this key. The scripts adapt public sources or use original examples. Corrections, hypothetical questions, and tentative transcripts are test fixtures. Alternative layouts can represent the same facts.\n']
for c in cases:
 id=c['id'];steps=c['steps']
 inputs.append({**{k:c[k] for k in ['id','category','entities','fields']},'turns':[{k:x[k] for k in ['turn','durationMs','partial','text']}for x in steps]})
 gold.append({**{k:c[k] for k in ['id','org','title','question','lesson','scope','sources']},'turns':[{k:x[k]for k in ['turn','kind','patch','state','note']}for x in steps]})
 svg=[draw(c,i)for i in range(len(steps))]
 for i,e in enumerate(steps):
  if e['kind']=='hold':svg[i]=svg[i-1]
  e['svg']=svg[i]
  open(f'answers/{id}-{i+1:02}.svg','w').write(svg[i])
 open('visuals/'+id+'.svg','w').write(svg[-1])
 key+=['## '+id+' '+c['org']+' · '+c['title']+'\n',c['question']+'\n',c['lesson']+'\n',c['scope']+'\n',' '.join('['+a['title']+']('+a['url']+')'for a in c['sources'])+'\n',f'![{id}](visuals/{id}.svg)\n','| Turn | Transcript | Expected change |','| --- | --- | --- |']+[f"| {e['turn']} | {e['text']} | {e['note']} |"for e in steps]+['\nFinal state\n','```json',js(steps[-1]['state']),'```\n']
open('inputs.json','w').write(js(inputs));open('answers/gold.json','w').write(js(gold));open('KEY.md','w').write('\n'.join(key))
if os.path.exists('src/frame.html'):open('Speak10.html','w').write(open('src/frame.html').read().replace('/*PAYLOAD*/',json.dumps(cases,ensure_ascii=False)))
