// Fixed node positions keep the graph stable. Edges and labels come only from the model.
const layouts={
 '01':{A:[95,75],B:[95,230],C:[95,390],router:[320,230],service:[540,230],X:[767,92],Y:[767,365],db:[1005,230]},
 '05':{client:[110,116],relay:[400,116],gateway:[700,116],origin:[990,116]},
 '06':{ocean:[100,275],vapor:[100,65],clouds:[405,65],rain:[405,242],runoff:[720,242],river:[720,425],soil:[405,425],aquifer:[1000,425],plants:[198,393],snow:[720,65]},
 '07':{query:[92,121],bm25:[313,50],vector:[313,190],lexical:[535,50],semantic:[535,190],fusion:[767,121],ranking:[1003,121]},
 '08':{},'09':{},'10':{},
 '02':{mic:[76,226],stt:[246,226],turn:[430,70],draft:[430,226],check:[623,70],discard:[847,70],retry:[1020,70],synth:[623,355],buffer:[847,355],speaker:[1020,355]},
 '03':{checkout:[80,222],hook:[256,120],page:[256,339],fulfill:[435,222],lookup:[613,222],paid:[788,222],wait:[788,48],unique:[788,380],skip:[1020,380],ship:[1020,222],record:[1020,48]},
 '04':{reads:[92,96],writes:[92,340],old:[486,96],new:[486,340],backfill:[240,222],compare:[792,222],alert:[1010,222]}
}
const names={db:'Database',bm25:'BM25',stt:'STT',synth:'TTS',turn:'Turn check',check:'Context',mic:'Mic',hook:'Webhook',unique:'Guard',page:'Page',old:'Customers',new:'Subscriptions'}
const esc=x=>String(x).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')
function graph(id,state,patch={}){
 const layout=layouts[id], active=new Set(), extra=[]
 let edges='',nodes='',labels=''
 const routes={
 '01':{'X>A':[[767,26],[95,26]],'X>B':[[575,146],[239,146]],'X>C':[[645,305],[260,305]],'Y>C':[[767,451],[95,451]],'A>X':[[428,80]],'B>X':[[353,184]],'C>X':[[582,354]],'C>Y':[[459,391]]},
 '05':{'client>relay':[[256,48]],'relay>gateway':[[550,48]],'gateway>origin':[[845,48]],'origin>gateway':[[845,187]],'gateway>relay':[[550,187]],'relay>client':[[256,187]]},
 '06':{'river>ocean':[[571,317],[166,317]],'soil>aquifer':[[405,473],[1000,473]],'aquifer>ocean':[[995,300],[175,300]],'plants>vapor':[[202,196]],'aquifer>river':[[860,423]]},
 '02':{'check>synth':[[623,210]],'retry>synth':[[1020,260],[710,260]],'check>buffer':[[746,190]],'buffer>discard':[[847,195]],'draft>synth':[[430,355]],'synth>speaker':[[623,450],[1020,450]]},
 '03':{'wait>hook':[[256,48]]},
 '04':{'writes>old':[[92,222],[365,222]],'reads>new':[[92,222],[365,222]],'writes>new':[[278,340]],'old>new':[[486,222]],'new>old':[[486,222]]}
 }
 const text=(x,y,s,size,color,weight=600)=>`<text x="${x}" y="${y}" text-anchor="middle" dominant-baseline="central" fill="${color}" font-family="Arial,sans-serif" font-size="${size}" font-weight="${weight}">${esc(s)}</text>`
 const panel=metricPanel(id,state,patch,text)
 const trim=([x,y],[u,v])=>{const dx=u-x,dy=v-y,k=1/Math.max(Math.abs(dx)/68,Math.abs(dy)/24);return [x+dx*k,y+dy*k]}
 for(const [key,label] of Object.entries(state)){
  if(panel.keys.has(key))continue
  const [a,b,...rest]=key.split('>')
  if(!Object.hasOwn(layout,a)||!Object.hasOwn(layout,b)||a===b||rest.length){extra.push(key+' = '+label);continue}
  active.add(a); active.add(b)
  const point=[layout[a],...(routes[id]?.[key]||[]),layout[b]]
  point[0]=trim(point[0],point[1]); point[point.length-1]=trim(point.at(-1),point.at(-2))
  const fresh=Object.hasOwn(patch,key),color=fresh?'#008672':'#69809b'
  edges+=`<polyline points="${point.join(' ')}" fill="none" stroke="${color}" stroke-width="${fresh?3:2}" stroke-linejoin="round" marker-end="url(#${fresh?'fresh':'prior'})"/>`
  const mid=point.length===2?[(point[0][0]+point[1][0])/2,(point[0][1]+point[1][1])/2]:point.length===3?point[1]:[(point[1][0]+point[2][0])/2,(point[1][1]+point[2][1])/2]
  const [x,y]=mid, w=label.length*7.5+12
  const dy=point.length===2&&Math.abs(point[1][1]-point[0][1])<30?-21:0
  labels+=`<rect x="${x-w/2}" y="${y+dy-10}" width="${w}" height="20" rx="6" fill="#f4f8fb"/>`+text(x,y+dy,label,13,color)
 }
 for(const n of active){
  const [x,y]=layout[n]
  nodes+=`<rect x="${x-66}" y="${y-22}" width="132" height="44" rx="11" fill="#102b41"/>`+text(x,y,names[n]||n[0].toUpperCase()+n.slice(1),16,'white')
 }
 const defs=['prior','fresh'].map((k,i)=>`<marker id="${k}" orient="auto" refX="8" refY="4" markerWidth="10" markerHeight="8" markerUnits="userSpaceOnUse"><path d="M0,0 L9,4 L0,8Z" fill="${i?'#008672':'#69809b'}"/></marker>`).join('')
 return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1100 490" width="100%" role="img" aria-label="Committed model state"><rect width="1100" height="490" fill="#f4f8fb"/><defs>${defs}</defs>${edges+nodes+labels+panel.svg}${active.size||panel.svg?'':text(550,235,'Waiting for the first committed edit',20,'#658197')}${extra.length?text(550,478,extra.join(' · '),13,'#aa4433'):''}</svg>`
}

// Table coordinates and scales are fixed. Blank fields never imply a zero.
function metricPanel(id,state,patch,text){
 const keys=new Set()
 let svg=''
 const tables={
  '05':['Visibility',['Role','Source IP','Application body'],[['Relay','relay.ip','relay.body'],['Gateway','gateway.ip','gateway.body']],236],
  '07':['Search scores',['Document ID','Keyword','Vector'],Array.from({length:5},(_,i)=>[String(i),'k.'+i,'v.'+i]),224],
  '08':['Account funnel',['Cohort','Signups','Activated','Paid'],['q1.self','q1.sales','q2.self','q2.sales'].map(k=>[k.slice(0,2).toUpperCase()+' · '+(k.endsWith('self')?'Self-serve':'Sales-led'),k+'.signup',k+'.active',k+'.paid']),30],
  '09':['Slack · Customer metrics',['Period','Paid','Large','Revenue share','Net retention'],['FY18','FY19','FY20'].map(k=>[k,k+'.paid',k+'.large',k+'.share',k+'.ndr']),30],
  '10':['Microsoft · FY25 Q4 actuals and FY26 Q1 outlook · USD billions',['Metric','Revenue','YoY','CC growth','Gross margin','Q1 low','Q1 high'],[['Company','total.rev','total.yoy','total.cc'],['Microsoft Cloud','cloud.rev',null,null,'cloud.gm'],['Productivity','pbp.rev','pbp.yoy',null,null,'pbp.low','pbp.high'],['Intelligent Cloud','ic.rev','ic.yoy',null,null,'ic.low','ic.high'],['Azure',null,'azure.yoy'],['More Personal Computing','mpc.rev','mpc.yoy',null,null,'mpc.low','mpc.high']],22]
 }
 if(!tables[id])return {keys,svg}
 const [title,cols,rows,top]=tables[id]
 for(const [, ...fields] of rows) for(const k of fields)if(k)keys.add(k)
 if(id==='07')keys.add('alpha')
 if(![...keys].some(k=>Object.hasOwn(state,k)))return {keys,svg}
 const first=id==='10'?255:230,w=(1032-first)/(cols.length-1), h=Math.min(90,(458-top-70)/rows.length)
 const box=(x,y,w,h,color)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${color}" rx="6"/>`
 const center=j=>j?34+first+w*(j-.5):34+first/2
 svg+=text(550,top+12,title+(id==='07'?'   ·   Vector weight '+(state.alpha??'—'):''),20,'#102b41')
 svg+=box(34,top+34,1032,32,'#102b41')
 cols.forEach((s,j)=>svg+=text(center(j),top+50,s,15,'white'))
 rows.forEach(([name,...fields],i)=>{
  const y=top+69+h*i
  svg+=box(34,y,1032,h-3,i%2?'#e6edf4':'white')+text(center(0),y+h/2,name,16,'#28435b')
  fields.forEach((k,j)=>{
   if(!k)return
   const v=state[k],changed=Object.hasOwn(patch,k)
   const max=id==='07'?1:id==='08'?1000:id==='09'?[130000,1000,100,160][j]:100
   const ratio=Math.min(1,Math.max(0,parseFloat(v)/max))
   if(ratio>0)svg+=box(center(j+1)-w*.43,y+h-11,w*.86*ratio,4,changed?'#008672':'#91adbf')
   svg+=text(center(j+1),y+h/2-2,v??'—',Math.max(10,Math.min(18,1.5*w/(v?.length||1))),changed?'#008672':v?'#173851':'#a1b3c4')
  })
 })
 return {keys,svg}
}
