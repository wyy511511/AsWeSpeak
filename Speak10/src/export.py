import json,os
from src.art import draw
from src.data import cases
def js(a):return json.dumps(a,ensure_ascii=False,indent=2)
inputs=[];gold=[]
key=[
    '# Speak10 · Task definitions and answer keys for ten scenarios\n',
    'Each task pairs a spoken explanation with a reference visual. Follow the transcript one turn at a time to see what should change, what should stay visible and when a question should leave the visual alone. Nine tasks draw on published sources. The founder pitch in case 08 uses synthetic data.\n',
    'For an independent evaluation, run the model on [the inputs](inputs.json) before consulting the answers. The diagrams show expected states. Other layouts can represent the same facts.\n',
    'Next, [compare actual results by case](CASES.md), [inspect all six runs](results/2026-12-20-streaming-matrix/README.md) or [replay the recorded requests and frames](../README.md#replay-a-run-without-an-api-key).\n',
]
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
