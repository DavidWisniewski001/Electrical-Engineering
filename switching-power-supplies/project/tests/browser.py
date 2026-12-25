"""Moves every control to both ends, presses every button, solves every challenge, at two screen sizes.

Give chapter numbers to test only those, for example: python3 tests/browser.py 7 12"""
import os, sys
from pathlib import Path
from playwright.sync_api import sync_playwright

u = (Path(__file__).resolve().parents[2] / "switching-power-supplies.html").as_uri()
chapters = sys.argv[1:]
errs = []
bad = []
with sync_playwright() as p:
    b=p.chromium.launch(executable_path=os.environ.get("CHROME_PATH") or None)
    for w,cs in [(1280,"light"),(360,"dark")]:
        pg=b.new_page(viewport={"width":w,"height":900},color_scheme=cs,reduced_motion="reduce" if w==360 else "no-preference");pg.on("console",lambda m:errs.append(m.text));pg.on("pageerror",lambda e:errs.append(str(e)))
        pg.goto(u);pg.wait_for_timeout(500);pg.add_style_tag(content='.prob[hidden]{display:block!important}')
        if chapters: pg.evaluate("c=>document.querySelectorAll('.prob').forEach(s=>c.includes(s.dataset.c)||s.remove())", chapters)
        pg.wait_for_timeout(500)
        r=pg.evaluate("""()=>{const bad=[];let cur=document.querySelector('main');const scan=(tag)=>{const h=cur.innerHTML;if(/NaN|Infinity|undefined/.test(h))bad.push(tag+' '+h.match(/.{60}(NaN|Infinity|undefined).{40}/)?.[0]);if(document.documentElement.scrollWidth>innerWidth)bad.push(tag+' overflow '+document.documentElement.scrollWidth)};
        scan('init');for(const s of document.querySelectorAll('.prob')){cur=s;const rs=[...s.querySelectorAll('.panel input[type=range]')],tg=[...s.querySelectorAll('input[type=radio]')];
          for(let t=0;t<Math.max(1,tg.length);t++){if(tg[t])tg[t].click();for(let m=0;m<(1<<Math.min(rs.length,6));m++){rs.forEach((i,j)=>{i.value=(m>>j)&1?i.max:i.min;i.dispatchEvent(new Event('input',{bubbles:true}))});if(m%5==0)s.querySelectorAll('.seg button:not(:disabled)').forEach(b=>b.click());scan(s.id+m)}}
          s.querySelector('.reset').click();if(!/book|start/.test(s.querySelector('.cause').textContent)||s.querySelector('tr.up,tr.down'))bad.push('reset '+s.id);
          s.querySelectorAll('.opts button').forEach(b=>b.click());s.querySelectorAll('.quiz').forEach(q=>{if(!q.querySelector('.fb').textContent)bad.push('fb')});const tr=s.querySelector('.try');tr.click();scan('try '+s.id);s.querySelector('.reset').click()}
        return bad}""");bad+=r; print(w,"controls",r[:5] or "ok")
        x=(pg.evaluate('''()=>{const bad=[];for(const s of document.querySelectorAll('.prob')){const ev=(e,t)=>e.dispatchEvent(new Event(t,{bubbles:true}));
          s.querySelectorAll('[data-g]').forEach((b,i)=>{b.click();if(s.querySelector('.won'))bad.push(s.id+i+' presolved');if(s.querySelectorAll('.conds ul:last-child li:not(.ok)').length)bad.push(s.id+i+' keep');s.querySelector('[data-act=show]').click();if(!s.querySelector('.won'))bad.push(s.id+i+' unsolved');s.querySelector('.save').click();if(!b.classList.contains('done'))bad.push('done')});
          if(s.querySelectorAll('.runs thead th').length!==4)bad.push(s.id+' runs');
          const x=s.querySelector('[id$=-sx]'),y=s.querySelector('[id$=-sy]');for(const a of x.options)for(const b of y.options){x.value=a.value;y.value=b.value;ev(x,'change');if(/NaN|Infinity|undefined/.test(s.querySelector('.sw').innerHTML))bad.push(s.id+a.value+b.value)}
          s.querySelectorAll('[data-part]:not([hidden])').forEach(b=>{b.click();if(!s.querySelector('.part.sel')&&s.id!=='core')bad.push(s.id+' sel '+b.dataset.part);const t=s.querySelector('[id$=-time]');for(let q=0;q<1;q+=.05){if(t){t.value=q;ev(t,'input')}if(/NaN|undefined/.test(s.querySelector('.read').textContent))bad.push(s.id+b.dataset.part)}});
          s.querySelector('.rt [data-act=load]').click();s.querySelectorAll('.rt [data-act=cut]').length;while(s.querySelector('.rt [data-act=cut]'))s.querySelector('.rt [data-act=cut]').click();s.querySelector('.reset').click();if(document.documentElement.scrollWidth>innerWidth)bad.push(s.id+' overflow')}return bad}'''))
        bad+=x; print(w,"exploration tools",x[:5] or "ok")
        pg.close()
    b.close()
print("page errors", errs or "none")
sys.exit(1 if bad or errs else 0)
