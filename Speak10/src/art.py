from html import escape
from decimal import Decimal
from src.data import cases
I='#142e34';M='#526c70';G='#dce6e2';P='#f0f5f3';A='#126c62';L='#d4f78a';W='#ffffff';B='#2856b6';C='#e6efff';O='#b04423';R='#ffebe0'
def put(x):out.append(x)
def rect(x,y,w,h,f=W,r=11,b='none',sw=1):
 put(f'<rect x="{x}" y="{y}" width="{w}" height="{h}" fill="{f}" rx="{r}" stroke="{b}" stroke-width="{sw}"/>')
def txt(x,y,v,sz=17,col=I,b=500,a='middle',ls=0):
 put(f'<text x="{x}" y="{y}" fill="{col}" text-anchor="{a}" font-weight="{b}" font-size="{sz}" letter-spacing="{ls}">{escape(str(v))}</text>')
def small(x,y,v,col=M,a='start'):txt(x,y,v.upper(),13,col,700,a,1.35)
def dot(x,y,r=5,f=A):put(f'<circle cx="{x}" cy="{y}" r="{r}" fill="{f}"/>')
def path(d,col=A,sw=2.4,arrow=True,dash=False):
 put(f'<path d="{d}" stroke="{col}" stroke-width="{sw}" fill="none" stroke-linejoin="round" stroke-linecap="round"'+(f' marker-end="url(#m{col[1:]})"' if arrow else '')+(' stroke-dasharray="6 6"' if dash else '')+'/>')
def line(x,y,u,v,col=A,sw=2.4,arrow=True,dash=False):path(f'M{x} {y} L{u} {v}',col,sw,arrow,dash)
def pill(x,y,label,col=A,fill=P,width=None):
 w=width or len(label)*7.9+23;rect(x-w/2,y-13,w,25,fill,12);txt(x,y+4,label,13.5,col,650)
def box(x,y,title,sub='',w=150,h=66,f=W,col=I,stroke=G):
 rect(x-w/2,y-h/2,w,h,f,12,stroke,1.4)
 txt(x,y+6 if not sub else y-3,title,17 if len(title)<16 else 15,col,700)
 if sub:txt(x,y+18,sub,14,M if col==I else col,450)
def on(*a):return any(k in s for k in a)
def has(n):return any(n in k.split('>')for k in s if '>' in k)
def edge(k,d,c=A,dash=False):
 if k in s:path(d,c,3 if k in patch else 2.25,True,dash)
def label(k,x,y,v,col=A,fill=P):
 if k in s:pill(x,y,v,col,fill)
def horizon(y=400):line(34,y,1086,y,G,1,False)
def strip(title,desc,when=True):
 if when:
  rect(30,406,1060,47,I,9);txt(50,436,title,16,L,700,'start');txt(1069,436,desc,16,W,500,'end')
def graphnodes(items):
 for n,args in items.items():
  if has(n):box(*args)
def draw(c,i):
 global s,patch,out
 i=i%len(c["steps"]);st=c['steps'][i];s=st['state'];patch=st['patch'];out=[]
 put('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1120 470" width="1120" height="470" role="img" style="font-family:Inter,Arial,Helvetica,sans-serif;font-variant-numeric:tabular-nums"><title>'+escape(c['title'])+'</title><defs>')
 for co in (A,I,M,B,O):
  put(f'<marker id="m{co[1:]}" markerWidth="8" markerHeight="8" refX="7" refY="4" orient="auto" markerUnits="userSpaceOnUse"><path d="M0 0 L8 4 L0 8Z" fill="{co}"/></marker>')
 put('</defs>');rect(0,0,1120,470,W,0)
 globals()['d'+c['id']](i)
 put('</svg>');return ''.join(out)
def d01(i):
 for x,l in [(36,'01   Incoming'),(208,'02   Routing'),(455,'03   In-flight work'),(782,'04   Read'),(952,'05   Reply')]:small(x,39,l)
 horizon(55)
 if has('service'):rect(420,77,319,302,P,16);small(443,104,'Data service  /  01',A)
 for l,y in zip('ABC',[115,222,329]):
  if has(l):
   box(100,y,'Reader '+l,'Same channel',133,67)
   path(f'M167 {y} C190 {y} 190 222 209 222',A)
 box(289,222,'Hash router','By channel ID',157,85,I,W,I)
 edge('router>service','M368 222 H442')
 if has('service'):box(501,222,'One host','Channel key',116,75,W,I,G)
 for row,y in [('X',162),('Y',298)]:
  if not has(row):continue
  people=[k for k in 'ABC' if k+'>'+row in s]
  group=' + '.join(people)
  path(f'M559 222 H574 V{y} H595',B)
  box(656,y,'Row '+row,group,116,72,L if row=='X' else C)
  if row+'>db' in s:
   line(715,y,775,y);box(842,y,'1 read','ScyllaDB',128,70,I,W,I)
  targets=[k for k in 'ABC' if row+'>'+k in s]
  if targets:
   for k,j in zip(targets,range(len(targets))):
    yy=y+(j-(len(targets)-1)/2)*54
    path(f'M906 {y} H932 V{yy} H955');box(1016,yy,'Reader '+k,'',120,42,P)
 if has('X'):
  txt(577,360,'First reader starts the job. Others join.',14,M)
 if i>=4:strip('3 requests   /   2 database reads','Same channel  ≠  same row')
 elif i>=2:strip('3 readers   /   '+str(1+int(has('Y')))+' active worker'+('s' if has('Y') else ''),'Group concurrent reads by row')
 else:strip('3 readers','Routing key  /  Channel ID')
def d02(i):
 small(32,36,'Voice agent    /    speculative execution')
 pill(963,33,'Early TTS  •  '+('on' if i>=5 else 'off'),A,L if i>=5 else P,180)
 rect(25,63,1070,121,P);small(40,88,'Generation',A)
 rect(25,206,1070,181,'#f5f7fd');small(40,230,'Turn control',B)
 edge('mic>stt','M139 136 H180')
 edge('stt>draft','M291 136 H361')
 edge('stt>turn','M235 165 V264',B)
 edge('draft>check','M425 165 V264',B)
 edge('turn>check','M301 294 H355',B)
 edge('check>synth','M495 279 H561 V136 H601',A)
 label('check>synth',559,208,'valid')
 edge('synth>speaker','M728 136 H959')
 edge('check>discard','M425 324 V355 H775 V324',O)
 label('check>discard',581,355,'tools changed',O,R)
 edge('discard>retry','M705 294 H658',O)
 edge('retry>synth','M593 263 V193 H664 V166',O,True)
 edge('draft>synth','M489 136 H601')
 edge('synth>buffer','M728 136 H780')
 edge('check>buffer','M495 279 H514 V214 H840 V166',B,True)
 label('check>buffer',699,214,'approve',B,C)
 if 'check>buffer' in s:
  path('M585 214 Q593 198 601 214',W,8,False);path('M585 214 Q593 198 601 214',B,2.5,False)
 edge('buffer>speaker','M900 136 H959')
 edge('buffer>discard','M873 166 V294 H846',O,True)
 label('buffer>discard',931,252,'invalidate',O,R)
 graphnodes({'mic':(85,136,'Mic','',107,57),'stt':(235,136,'STT','',110,57),'draft':(425,136,'LLM draft','',128,57,L),'synth':(664,136,'Synthesis','',126,57),'buffer':(840,136,'Buffer','',120,57,C),'speaker':(1020,136,'Speaker','',120,57,I,W,I),'turn':(235,294,'Turn end','confirmed',130,60,C),'check':(425,294,'Check','context + tools',140,60,I,W,I),'discard':(775,294,'Discard','old draft',140,60,R),'retry':(593,294,'Regenerate','new context',130,60,W)})
 strip('Generation can start early','Revised path  /  hold audio until approved' if i>=5 else 'Default path  /  wait before synthesis')
def d03(i):
 for x,l in [(33,'Triggers'),(346,'Shared handler'),(640,'Payment decision'),(901,'Order state')]:small(x,37,l)
 horizon(56)
 edge('checkout>hook','M157 148 H212')
 edge('checkout>page','M94 181 V280 H212',B,True)
 edge('hook>fulfill','M339 148 H371')
 edge('page>fulfill','M339 280 H438 V182',B,True)
 edge('fulfill>lookup','M505 148 H544')
 edge('lookup>paid','M668 148 H705')
 edge('paid>wait','M770 181 V246',O)
 label('paid>wait',816,214,'unpaid',O,R)
 edge('wait>hook','M705 280 H644 V354 H183 V94 H276 V114',O,True)
 label('wait>hook',422,354,'async payment succeeded',O,R)
 edge('paid>unique','M836 148 H910')
 label('paid>unique',873,112,'eligible')
 edge('unique>skip','M986 182 V215 H1044 V254',O)
 edge('unique>ship','M986 182 V215 H908 V254')
 edge('ship>record','M908 306 V364 H955')
 graphnodes({'checkout':(94,148,'Checkout','completed',126),'hook':(276,148,'Webhook','server event',126,66,L),'page':(276,280,'Return page','optional',126,66,C),'fulfill':(438,148,'Fulfill','by session ID',133,66,I,W,I),'lookup':(606,148,'Retrieve','session + items',123),'paid':(770,148,'Status','eligible?',130),'wait':(770,280,'Wait','no shipment',130,68,R),'unique':(986,148,'Session guard','first attempt?',150,66,L),'skip':(1044,280,'Stop','duplicate',97,51,R),'ship':(908,280,'Ship','first',98,51),'record':(1021,364,'Record','',130,44,I,W,I)})
 if i>=6:txt(270,282,'Tab closed',17,M,650);line(226,276,314,276,M,1.3,False)
 strip('Session ID  /  single fulfillment','Webhook still works without the browser' if i>=6 else 'Two entry points can race' if i>=1 else 'The buyer may never return')
def d04(i):
 small(31,35,'Live migration     /     active routes')
 phases=['Original','Mirror','Backfill','Compare','Read cut','Reverse','Retire']
 i=i-1 if i>4 else i
 for j,v in enumerate(phases):
  x=31+152*j;rect(x,57,145,33,I if j==i else L if j<i else P,7)
  txt(x+72,79,v,15,W if j==i else I if j<i else M,650)
 edge('reads>old','M194 164 H430',B)
 if on('writes>old'):
  edge('reads>new','M194 164 H255 V239 H328 Q336 227 344 239 H387 V306 H430',B)
 else:edge('reads>new','M194 164 H387 V306 H430',B)
 edge('writes>old','M194 323 H336 V181 H430',O)
 if on('reads>new') and on('writes>old'):
  path('M328 239 Q336 223 344 239',W,8,False);path('M328 239 Q336 223 344 239',B,2.5,False)
 edge('writes>new','M194 323 H430',O)
 edge('old>new','M485 198 V288',O)
 label('old>new',485,244,'mirror',O,R)
 edge('new>old','M485 288 V198',O)
 label('new>old',485,243,'archive',O,R)
 edge('old>backfill','M610 164 H762 V210',B,True)
 edge('backfill>new','M762 276 V323 H610',B,True)
 edge('old>compare','M610 164 H762 V210',B,True)
 edge('new>compare','M610 323 H762 V276',B,True)
 edge('compare>alert','M841 243 H920',O)
 box(114,164,'Production reads','',159,57,C);box(114,323,'Live writes','',159,57,R)
 graphnodes({'old':(520,164,'Customers','old store',179,67),'new':(520,323,'Subscriptions','new store',179,67,L),'compare':(762,243,'Scientist','shadow reads',156,65,C),'alert':(1003,243,'Alert','on mismatch',163,65,R),'backfill':(762,243,'Backfill','historical rows',155,65,C)})
 if i==6:txt(520,170,'Old path retired',16,M)
 strip('READ  /  '+('Subscriptions' if 'reads>new' in s else 'Customers'),'PRIMARY WRITE  /  '+('Subscriptions' if 'writes>new' in s else 'Customers'))
def d05(i):
 xx=[95,280,465,651]
 for x,v in zip(xx,['Client','Relay','Gateway','Origin']):
  if has(v.lower()):
   box(x,58,v,'',130,46,I,W,I);line(x,82,x,374,G,2,False,True)
 for j,(a,b,v) in enumerate([(0,1,'Wrapped request'),(1,2,'Forward'),(2,3,'Readable request'),(3,2,'Response'),(2,1,'Sealed reply'),(1,0,'Return')]):
  if ('client relay gateway origin'.split()[a]+'>'+'client relay gateway origin'.split()[b]) in s:
   y=122+48*j;co=A if j<3 else B;line(xx[a],y,xx[b],y,co,2.5);txt((xx[a]+xx[b])/2,y-10,v,15,co,650)
 rect(748,32,342,345,P,17);small(771,67,'Visibility matrix')
 for x,v in [(930,'Client IP'),(1030,'Body')]:txt(x,119,v,15,I,700)
 for j,role in enumerate(['relay','gateway']):
  y=178+85*j;txt(772,y+5,role.title(),17,I,700,'start')
  for a,x in zip(['ip','body'],[930,1030]):
   v=s.get(role+'.'+a)
   rect(x-43,y-29,86,58,L if v=='yes' else C if v else W,9)
   txt(x,y+6,{'yes':'Visible','no':'Hidden',None:'–'}[v],16,I if v else M,650)
 txt(919,340,'Relay and gateway operate separately.',14,M)
 strip('Oblivious HTTP','Request travels right   /   response travels left')
def d06(i):
 rect(22,20,1076,369,'#eff7fc',18)
 put('<path fill="#d5e9db" d="M22 315 L198 196 L318 249 L556 144 L747 222 L851 99 L1098 275 V368 Q1098 389 1076 389 H44 Q22 389 22 368Z"/><path fill="#e5dcca" d="M309 337 Q640 247 1098 290 V370 Q1098 389 1078 389 H315Z"/><path fill="#aad7ed" d="M22 270 Q150 261 345 331 L345 389 H44 Q22 389 22 367Z"/><path fill="white" d="M786 170 L851 99 L941 162 L878 146 L844 164 L828 149Z"/>')
 edge('ocean>vapor','M109 267 V89 H167',B)
 edge('vapor>clouds','M309 89 H432',B)
 edge('clouds>rain','M505 114 V164',B)
 edge('rain>runoff','M436 191 H351',A)
 edge('runoff>river','M280 216 V253 H342 V284')
 edge('river>ocean','M272 310 H184')
 edge('rain>soil','M575 191 H646',O)
 edge('soil>aquifer','M711 217 V261 H826 V311',O)
 edge('aquifer>river','M744 335 H531 V310 H412',O)
 edge('aquifer>ocean','M826 359 V377 H108 V318',O,True)
 edge('soil>plants','M711 165 V122')
 edge('plants>vapor','M711 70 V40 H239 V63')
 edge('clouds>snow','M551 64 V24 H982 V81',B,True)
 edge('snow>runoff','M982 131 V144 H278 V166',B,True)
 graphnodes({'ocean':(109,292,'Ocean','',147,49,I,W,I),'vapor':(238,89,'Water vapor','',142,49),'clouds':(505,89,'Clouds','',144,49),'rain':(505,191,'Rain','',137,49,C),'runoff':(280,191,'Runoff','',139,49,L),'river':(342,310,'River','',138,49,L),'soil':(711,191,'Soil','',128,49,R),'aquifer':(826,335,'Aquifer','',161,47,R),'plants':(711,96,'Plants','',130,49,L),'snow':(982,106,'Snow','',139,49)})
 label('aquifer>river',620,335,'baseflow',O,R);label('soil>aquifer',772,261,'recharge',O,R);label('plants>vapor',392,40,'transpiration');label('snow>runoff',893,144,'melt',B,C)
 strip('Water cycle','Paths show direction, not volume')
def d07(i):
 for j,(x,l,w) in enumerate([(32,'Query',138),(233,'Two searches',170),(482,'Normalize',155),(712,'Fusion',144),(923,'Ranking',158)]):
  small(x,35,l)
 if i>=1:
  for y in (78,136):line(401,y,482,y)
 for y in (78,136):path(f'M170 107 H199 V{y} H232')
 if 'alpha' in s:
  for y in (78,136):path(f'M637 {y} H678 V107 H712')
  line(856,107,923,107)
 box(101,107,'Query','',136,56,I,W,I)
 box(317,78,'BM25','',167,44,C);box(317,136,'Vector','',167,44,L)
 if i>=1:box(559,78,'Lexical','',154,44);box(559,136,'Semantic','',154,44)
 if 'alpha'in s:
  box(784,107,'α = '+s['alpha'],'vector weight',142,69,I,W,I)
  box(1002,107,'Sorted results','',156,57,L)
 horizon(181)
 for x,l in [(42,'Document'),(225,'Keyword'),(514,'Vector'),(805,'Weighted score'),(1010,'Rank')]:small(x,211,l)
 ranks=[]
 if 'alpha'in s:
  a=Decimal(s['alpha']);vs=[Decimal(s[f'k.{n}'])*(1-a)+Decimal(s[f'v.{n}'])*a for n in range(5)]
  ranks=sorted(range(5),key=lambda k:-vs[k])
 if i>=2:
  for n in range(5):
   y=239+n*34
   if ranks and ranks[0]==n:rect(29,y-17,1060,33,'#eef9d7',6)
   txt(45,y+5,'Doc  '+str(n),16,I,650,'start')
   for k,x,col in [('k',224,B),('v',514,A)]:
    v=s.get(k+'.'+str(n))
    if v:
     rect(x,y-6,156,12,G,4);rect(x,y-6,156*float(v),12,col,4);txt(x+174,y+5,v,16,I,600,'start')
   if ranks:
    txt(861,y+5,f'{vs[n]:.4f}',17,I,700);txt(1030,y+6,'#'+str(ranks.index(n)+1),17,I,700)
 if ranks:strip('Winner  /  Document '+str(ranks[0]),'(1 − α) × keyword  +  α × vector')
 else:strip('Score fusion','Keep the document ID stable across rankings')
def d08(i):
 for j,q in enumerate(['q1','q2']):
  x=30+543*j;rect(x,25,518,348,P,16);small(x+23,60,'Quarter 0'+str(j+1))
  for k,cat in enumerate(['self','sales']):
   tag=q+'.'+cat+'.';nums=[s.get(tag+l) for l in ['signup','active','paid']]
   y=130+117*k
   if not nums[0]:continue
   co=[B,A][k]
   txt(x+23,y-27,['Self-serve','Sales-led'][k],17,co,700,'start')
   if nums[2]:txt(x+492,y-27,f'{100*int(nums[2])/int(nums[0]):g}% paid',17,co,700,'end')
   for m,v in enumerate(nums):
    u=x+23+162*m;rect(u,y-13,142,63,W,7)
    if v:
     rect(u,y+41,142*int(v)/900,9,co,3)
    txt(u+12,y+11,v or '—',20,I,700,'start');txt(u+12,y+32,['Signups','Active','Paid'][m],13,M,500,'start')
    if m<2:line(u+146,y+13,u+158,y+13,M,1.4)
  if q+'.sales.paid' in s:
   paid=sum(int(s[q+'.'+a+'.paid'])for a in ('self','sales'));total=sum(int(s[q+'.'+a+'.signup'])for a in ('self','sales'))
   txt(x+23,343,f'{paid:,} paid / {total:,} signups',17,I,600,'start')
   txt(x+492,346,f'{paid/total:.1%}',33,I,700,'end')
   rect(x+23,308,470,6,A,3);rect(x+23,308,470*int(s[q+'.self.signup'])/total,6,B,3)
 if i>=4:strip('Overall  −18.5 pp','Self-serve  +5 pp      /      Sales-led  +10 pp      /      Self-serve mix  10% → 90%')
 else:strip('Simulated cohorts','Conversion  =  paid ÷ signups     /     color strip  =  signup mix')
def d09(i):
 small(32,37,'Operating metrics   /   fiscal years ended January 31')
 for n,(k,title,unit,base,high) in enumerate([('paid','Paid customers','rounded down to thousands',0,120000),('large','Large accounts','subset above $100k ARR',0,1000),('share','Revenue share','large accounts · approximate',0,50),('ndr','Net dollar retention','existing customer cohort',100,160)]):
  x=30+268*n
  rect(x,66,255,309,P,14);txt(x+20,102,title,19,I,700,'start');txt(x+20,126,unit,14,M,500,'start')
  pairs=[(x+48+80*j,s.get('FY'+str(18+j)+'.'+k))for j in range(3)]
  if k=='ndr':txt(x+15,357,'100% reference',12,M,500,'start')
  line(x+16,314,x+235,314,M,1,False,k=='ndr')
  prev=None
  for j,(u,v) in enumerate(pairs):
   txt(u,336,'FY'+str(18+j),14,M,550)
   if v:
    a=int(v.rstrip('%'));y=314-143*(a-base)/(high-base)
    if k in ['paid','large']:rect(u-21,y,42,314-y,[B,A][n],5)
    else:
     col=O if k=='ndr' else B
     if prev:line(*prev,u,y,col,3,False)
     dot(u,y,5,col);prev=(u,y)
    txt(u,y-13,f'{a:,}'+('%'if v.endswith('%')else ''),16,I,700)
 if i>=4:strip('FY18 → FY20','Large accounts  +595       /       Revenue share  ≈ +14 pp       /       NDR  −20 pp')
 else:strip('Slack   /   FY2020 Form 10-K','Each panel uses its own units')
def d10(i):
 small(32,36,'Microsoft  /  FY25 Q4');small(1089,36,'Revenue in USD billions',M,'end')
 for j,(l,k,k2,t2) in enumerate([('Reported revenue','total.rev','total.yoy','YoY'),('Constant currency','total.cc',None,''),('Microsoft Cloud','cloud.rev','cloud.gm','GM'),('Azure + other cloud','azure.yoy',None,'')]):
  x=31+j*268;rect(x,58,254,99,I if not j else P,13);txt(x+16,87,l,16,W if not j else M,600,'start')
  v=s.get(k,'—')
  txt(x+16,132,('$' if v!='—' and '%'not in v else '')+v,31,L if not j else I,700,'start')
  if k2 and k2 in s:txt(x+238,130,s[k2]+' '+t2,15,W if not j else M,600,'end')
  if not k2 and v!='—':txt(x+238,130,'YoY growth',15,M,550,'end')
 small(32,200,'Reporting segments');small(350,200,'Q4 actual');small(680,200,'YoY');small(805,200,'FY26 Q1 outlook',B)
 for j,(k,l) in enumerate([('pbp','Productivity & Business Processes'),('ic','Intelligent Cloud'),('mpc','More Personal Computing')]):
  y=242+j*59;horizon(y-27)
  if k+'.rev' in s:
   txt(32,y+6,l,17,I,650,'start')
   v=s[k+'.rev'];rect(350,y-9,211,18,P,4);rect(350,y-9,float(v)*211/35,18,A,4);txt(586,y+6,'$'+v,18,I,700,'start')
   txt(697,y+6,'+'+s[k+'.yoy'],17,A,650)
  if k+'.low'in s:
   a,b=s[k+'.low'],s[k+'.high'];rect(804,y-20,281,40,C,9)
   txt(944,y+6,'$'+a+'   –   $'+b,18,B,700)
 if i>=4:strip('Reported $76.4B   /   rounded parts $76.5B','Cloud overlaps the segments. Do not add it again.')
 else:strip('Actuals and outlook','Revenue, growth and margin stay separate')
