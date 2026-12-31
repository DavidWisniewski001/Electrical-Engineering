# Moves every control to both ends at three widths, presses every button, and looks for errors.
import os, pathlib, sys
from playwright.sync_api import sync_playwright
PAGE = (pathlib.Path(__file__).resolve().parents[2] / 'emi-filter-design.html').as_uri()
failed = False
with sync_playwright() as p:
  b=p.chromium.launch(executable_path=os.environ.get('CHROME') or None,args=['--no-sandbox'])
  for w in (375,768,1280):
    pg=b.new_page(viewport={'width':w,'height':900});errs=[]
    pg.on('pageerror',lambda e:errs.append(str(e)));pg.goto(PAGE);pg.wait_for_timeout(500);pg.evaluate('Object.values(VIEWS).forEach(v=>v.show())')
    bad=pg.evaluate('''async()=>{const bad=[],f=()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));let n=0;
     const look=(k)=>{n++;for(const s of document.querySelectorAll('section.prob')){const h=s.innerHTML;if(/NaN|undefined|Infinity/.test(h))bad.push(k+' '+s.id+' '+h.match(/.{30}(NaN|undefined|Infinity).{10}/)?.[0])}
      for(const d of document.querySelectorAll('.outs dd'))if(d.scrollWidth>d.parentNode.clientWidth)bad.push(k+' clip '+d.textContent);
      for(const t of document.querySelectorAll('.tag')){const b=t.getBBox();if(b.x<0||b.x+b.width>640||b.y<0)bad.push(k+' tag '+t.textContent+' '+Math.round(b.x)+','+Math.round(b.y))}
      if(document.documentElement.scrollWidth>innerWidth)bad.push(k+' overflow')};
     for(const s of document.querySelectorAll('section.prob')){for(const r of s.querySelectorAll('input')){for(const v of (r.type==='radio'?['on']:[r.min,r.max])){if(r.type==='radio')r.click();else{r.value=v;r.dispatchEvent(new Event('input',{bubbles:true}))}await f();look(r.id+'='+v)}
       if(r.type!=='radio'){}} s.querySelector('.reset').click();await f();
      for(const r of s.querySelectorAll('input[type=range]')){r.value=r.max;r.dispatchEvent(new Event('input',{bubbles:true}));await f();look(r.id+' alone');s.querySelector('.reset').click();await f();if(s.querySelector('.outs .off'))bad.push('reset '+s.id)}
      s.querySelectorAll('.opts button').forEach(b=>b.click());if(s.querySelectorAll('.say:not(:empty)').length!==2)bad.push('quiz')}
     return [n,...new Set(bad)]}''')
    print(w, 'px:', bad[0], 'states checked', errs or '', bad[1:] or ''); failed = failed or bool(errs) or len(bad) > 1
sys.exit(1 if failed else 0)
