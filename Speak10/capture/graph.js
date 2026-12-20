// Fixed node positions keep the graph stable. Edges and labels come only from the model.
const layouts={
 '02':{mic:[76,226],stt:[246,226],turn:[430,70],draft:[430,226],check:[623,70],discard:[847,70],retry:[1020,70],synth:[623,355],buffer:[847,355],speaker:[1020,355]},
 '03':{checkout:[80,222],hook:[256,120],page:[256,339],fulfill:[435,222],lookup:[613,222],paid:[788,222],wait:[788,48],unique:[788,380],skip:[1020,380],ship:[1020,222],record:[1020,48]},
 '04':{reads:[92,96],writes:[92,340],old:[486,96],new:[486,340],backfill:[240,222],compare:[792,222],alert:[1010,222]}
}
const names={stt:'STT',synth:'TTS',turn:'Turn check',check:'Context',mic:'Mic',hook:'Webhook',unique:'Guard',page:'Page',old:'Customers',new:'Subscriptions'}
const esc=x=>String(x).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')
function graph(id,state,patch={}){
 const layout=layouts[id], active=new Set(), extra=[]
 let edges='',nodes='',labels=''
 const routes={
 '02':{'check>synth':[[623,210]],'retry>synth':[[1020,260],[710,260]],'check>buffer':[[746,190]],'buffer>discard':[[847,195]],'draft>synth':[[430,355]],'synth>speaker':[[623,450],[1020,450]]},
 '03':{'wait>hook':[[256,48]]},
 '04':{'writes>old':[[92,222],[365,222]],'reads>new':[[92,222],[365,222]],'writes>new':[[278,340]],'old>new':[[486,222]],'new>old':[[486,222]]}
 }
 const text=(x,y,s,size,color,weight=600)=>`<text x="${x}" y="${y}" text-anchor="middle" dominant-baseline="central" fill="${color}" font-family="Arial,sans-serif" font-size="${size}" font-weight="${weight}">${esc(s)}</text>`
 const trim=([x,y],[u,v])=>{const dx=u-x,dy=v-y,k=1/Math.max(Math.abs(dx)/68,Math.abs(dy)/24);return [x+dx*k,y+dy*k]}
 for(const [key,label] of Object.entries(state)){
  const [a,b,...rest]=key.split('>')
  if(!Object.hasOwn(layout,a)||!Object.hasOwn(layout,b)||a===b||rest.length){extra.push(key+' = '+label);continue}
  active.add(a); active.add(b)
  const point=[layout[a],...(routes[id][key]||[]),layout[b]]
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
 return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1100 490" width="100%" role="img" aria-label="Committed model state"><rect width="1100" height="490" fill="#f4f8fb"/><defs>${defs}</defs>${edges+nodes+labels}${active.size?'':text(550,235,'Waiting for the first committed edit',20,'#658197')}${extra.length?text(550,478,extra.join(' · '),13,'#aa4433'):''}</svg>`
}
