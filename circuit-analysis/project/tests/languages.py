import pathlib
PAGE=(pathlib.Path(__file__).resolve().parents[2]/'circuit-analysis.html').as_uri()
"""Every chapter in every language at phone width: overflow, page errors, leftover English, clipped buttons."""
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    b=p.chromium.launch(channel='chrome',args=['--no-sandbox']);pg=b.new_page(viewport={'width':375,'height':900});errs=[]
    pg.on('pageerror',lambda e:errs.append(str(e)[:200]));pg.route('**/*googleapis*/**',lambda r:r.abort())
    for l in ('es','pt','tl'):
        pg.goto(PAGE+'#start');pg.wait_for_timeout(300);pg.select_option('#lang',l);bad=[]
        for h in ['start','builder']+['ch-%d'%i for i in range(1,18)]:
            pg.evaluate("h=>{location.hash=h}",h);pg.wait_for_timeout(150)
            r=pg.evaluate("""async(tl)=>{const out=[],sl=t=>new Promise(r=>setTimeout(r,t));for(const q of document.querySelectorAll('.lab')){q.scrollIntoView();await sl(35)}
              const w=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT);let n;while(n=w.nextNode()){if(n.parentElement.closest('script,style,i,select'))continue;const s=n.nodeValue;if(/(^|[^\\p{L}])(the|of|with|and|find|each|from|then)(?=[^\\p{L}]|$)/iu.test(s.replace('end-of-chapter','')))out.push('EN: '+s.trim().slice(0,70))}
              if(document.documentElement.scrollWidth>innerWidth)out.push('overflow');for(const e of document.querySelectorAll('button,label'))if(e.scrollWidth>e.clientWidth+2&&getComputedStyle(e).display!=='inline'&&!e.closest('svg'))out.push('clip '+e.textContent.slice(0,40));return out}""",l=='tl')
            if r: bad.append((h,sorted(set(r))[:8]))
        print(l,pg.evaluate("[document.documentElement.lang,document.title]"),bad,errs)
    b.close()
