"""Moves every slider of every problem, wide and narrow. Usage: python tests/sliders.py 1 18"""
import pathlib
PAGE=(pathlib.Path(__file__).resolve().parents[2]/'circuit-analysis.html').as_uri()
import sys
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    b=p.chromium.launch(channel='chrome',args=['--no-sandbox'])
    for w,theme in ((1280,'light'),(375,'dark')):
        pg=b.new_page(viewport={'width':w,'height':900},color_scheme=theme);errs=[]
        pg.on('pageerror',lambda e:errs.append(str(e)[:200]));pg.route('**/*googleapis*/**',lambda r:r.abort())
        for c in range(int(sys.argv[1]),int(sys.argv[2])):
            pg.goto(PAGE+'#ch-%d'%c);pg.reload();pg.wait_for_timeout(250)
            r=pg.evaluate("""async()=>{const out=[];const sl=t=>new Promise(r=>setTimeout(r,t));for(const l of document.querySelectorAll('.lab')){l.scrollIntoView();await sl(60);const no=l.querySelector('.no')?.textContent;if(!no){out.push('UNRENDERED '+l.id);continue}
              if(l.querySelector('.bad'))out.push(no+' bad at start');if(!l.querySelector('.pl svg'))out.push(no+' no plot');
              const t0=performance.now();const before=l.querySelector('.outs').textContent;let changed=0;
              const rs=[...l.querySelectorAll('.vars input[type=range]')];for(const r of rs){const v=r.value;for(const q of [0,1000,650]){r.value=q;r.dispatchEvent(new Event('input',{bubbles:true}));await sl(20);if(/NaN|undefined|Infinity/.test(l.querySelector('.rgt').textContent+l.querySelector('.how').textContent))out.push(no+' NaN text '+r.id+' '+q);if(l.querySelector('.outs').textContent!==before)changed=1}l.querySelector('.rs').click();await sl(20)}
              if(!changed)out.push(no+' outputs never change');const ms=(performance.now()-t0)/Math.max(1,rs.length*4);if(ms>75)out.push(no+' slow '+ms.toFixed(0)+'ms');
              for(const v of l.querySelectorAll('.tabs button')){v.click()}for(const v of ['db','time','ph','sweep']){const q=l.querySelector(`.tabs [data-v=${v}]`);if(q){q.click();await sl(5);if(/NaN/.test(l.querySelector('.pl').innerHTML))out.push(no+' NaN plot '+v)}}
              l.querySelector('.nw').click();await sl(25);if(l.querySelector('.bad'))out.push(no+' bad after new');l.querySelector('.rs').click();
              const g=l.querySelector('.el');if(g){g.dispatchEvent(new MouseEvent('click',{bubbles:true}));}
              if(l.scrollWidth>innerWidth+1)out.push(no+' wide '+l.scrollWidth)}
              return {out,ov:document.documentElement.scrollWidth-innerWidth}}""")
            print(w,c,r['ov'],r['out'],errs);errs.clear()
        pg.close()
    b.close()
