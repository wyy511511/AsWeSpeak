from html import escape
from src.data import cases
from playwright.sync_api import sync_playwright
import os
html="""<!doctype html><html lang="en"><meta charset="utf-8"><style>
@page{size:1180px 1490px;margin:0}
*{box-sizing:border-box}body{margin:0;color:#142e34;font-family:Arial,'Noto Sans CJK SC',sans-serif;-webkit-print-color-adjust:exact}
section{width:1180px;height:1490px;position:relative;break-after:page;padding:43px 60px 42px;display:flex;flex-direction:column}section:last-child{break-after:auto}header,footer,.strap{display:flex;align-items:center;justify-content:space-between}header{font-size:19px;font-weight:600;letter-spacing:-.4px;padding-bottom:19px;border-bottom:1.5px solid #adc2be}small{font-size:15px;letter-spacing:1.5px;font-weight:700;color:#126c62;text-transform:uppercase}
h1{font-size:35px;letter-spacing:-1px;margin:24px 0 10px;line-height:1.4}.strap{font-size:18px;color:#526c70;padding-bottom:10px}svg{width:1060px;height:445px;display:block;flex-shrink:0}aside{background:#f0f6ed;border-left:5px solid #82b92a;font-size:21px;font-weight:500;line-height:1.53;padding:15px 20px;margin:9px 0 22px}
table{border-collapse:collapse;width:100%;font-size:18px;line-height:1.36}
th{text-align:left;font-size:16px;font-weight:600;letter-spacing:.6px;color:#126c62;padding:9px 8px}td{padding:10px 8px;vertical-align:middle;border-top:1px solid #d5dfdc}td:first-child{font-weight:700;width:5%;color:#126c62}td:nth-child(2){width:50%;padding-right:23px}td:nth-child(3){font-size:17px;line-height:1.45}.long td{padding-top:8px;padding-bottom:8px}.focus{background:#edf9d6}footer{margin-top:auto;padding-top:16px;border-top:1px solid #c9d8d7;gap:10px;font-size:16px;line-height:1.55;color:#465e63}footer div{max-width:910px}footer p{margin:0 0 4px}footer b{font-size:27px;color:#142e34;letter-spacing:-1px}footer a{color:#146b60;padding-right:17px;font-size:15px}
section:last-child td{padding-top:4px;padding-bottom:4px}section:last-child aside{margin-bottom:10px}section:last-child footer a{font-size:14px}</style><body>"""
for c,h in zip(cases,[6,7,6,5,5,6,5,5,5,8]):
 svg=open('answers/%s-%02d.svg'%(c['id'],h)).read().replace('url(#m','url(#id'+c['id']+'m').replace('id="m','id="id'+c['id']+'m')
 html+=f"""<section><header><strong>As We Speak  /  Visual benchmark</strong><small>{c['category']}  ·  {c['org']}</small></header>
 <h1>{c['question']}</h1><div class="strap"><span>{escape(c['title'])}</span><small>Frame {h} of {len(c['steps'])}</small></div>
 {svg}<aside>{c['lesson']}</aside><table class="{'long' if len(c['steps'])>=8 else ''}"><thead><tr><th>#</th><th>Adapted transcript</th><th>Expected change</th></tr></thead><tbody>"""
 for j,t in enumerate(c['steps'],1):
  html+=f"""<tr class="{'focus' if j==h else ''}"><td>{j:02}</td><td>{escape(t['text'])}</td><td>{t['note']}</td></tr>"""
 html+='</tbody></table><footer><div><p>'+c['scope']+'</p>'+''.join('<a href="'+s['url']+'">'+s['title']+' ↗</a>'for s in c['sources'])+'</div><b>'+c['id']+' / 10</b></footer></section>'
html+='</body></html>'
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.getenv('CHROME_BIN') or None,args=['--no-sandbox'])
 pg=b.new_page(viewport=dict(width=1180,height=1490));pg.set_content(html)
 pg.evaluate('document.fonts.ready')
 print(pg.evaluate("""Array.from(document.querySelectorAll('section')).map(s=>[s.scrollHeight,s.querySelector('footer').getBoundingClientRect().top-s.querySelector('table').getBoundingClientRect().bottom])"""))
 pg.pdf(path='Speak10_Answers.pdf',print_background=True,prefer_css_page_size=True)
 b.close()
