import asyncio, pathlib
PAGE=(pathlib.Path(__file__).resolve().parents[2]/'power-electronics.html').as_uri()
from playwright.async_api import async_playwright
JS='''async()=>{const bad=[];const w=()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));
const scan=t=>{const m=document.querySelector('main');const x=m.innerText;if(/undefined|NaN|\\[object|\\$\\$|\\\\text|\\\\frac/.test(x))bad.push(t+': '+x.match(/.{0,30}(undefined|NaN|\\[object|\\$\\$|\\\\text|\\\\frac).{0,30}/)[0]);if(/_[A-Za-z{]/.test(x))bad.push(t+' raw sub: '+x.match(/.{0,20}_[A-Za-z{].{0,10}/)[0]);for(const e of m.querySelectorAll('svg path[d]'))if(/NaN|undefined|Infinity/.test(e.getAttribute('d'))){bad.push(t+' path '+(e.className.baseVal||e.outerHTML.slice(0,80)));break}
 for(const S of document.querySelectorAll('.stage')){const L=[...S.querySelectorAll('[data-t]')].filter(e=>getComputedStyle(e).display!='none').map(e=>[e.textContent,e.getBoundingClientRect()]);for(let i=0;i<L.length;i++)for(let j=i+1;j<L.length;j++){const a=L[i][1],b=L[j][1];if(a.left<b.right-1&&a.right>b.left+1&&a.top<b.bottom-1&&a.bottom>b.top+1)bad.push(t+' labels '+L[i][0]+' / '+L[j][0])}}
 if(document.documentElement.scrollWidth>innerWidth)bad.push(t+' overflow')};
let n=0;scan('base');for(const a of document.querySelectorAll('article')){for(const b of a.querySelectorAll('.op button')){b.click();n++}
 for(const r of a.querySelectorAll('input[type=range]'))for(const v of[r.min,r.max]){const o=r.value;r.value=v;r.dispatchEvent(new Event('input'));await w();scan(a.id+' '+r.dataset.k+'='+v);n++;r.value=o;r.dispatchEvent(new Event('input'))}
 for(const r of a.querySelectorAll('input[type=radio]')){r.click();await w();scan(a.id+' radio '+r.dataset.k+r.value);n++}
 for(const s of a.querySelectorAll('select'))for(const o of s.options){s.value=o.value;s.dispatchEvent(new Event('change'));await w();scan(a.id+' sel'+o.value);n++}
 const b=a.querySelector('.reset');if(!b.disabled)b.click();await w();if(!b.disabled)bad.push(a.id+' reset');if([...a.querySelectorAll('.chg')].some(c=>c.textContent!='same'))bad.push(a.id+' reset leaves change')}
return[n,bad]}'''
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(); tot=0
        for w in (1400,390):
            c=await b.new_context(viewport={'width':w,'height':900}); g=await c.new_page()
            g.on('console',lambda m:print('CON',m.text) if m.type=='error' else None); g.on('pageerror',lambda e:print('ERR',e))
            for n in range(1,24):
                await g.goto(f'{PAGE}#ch{n}'); await g.reload(); r=await g.evaluate(JS); tot+=r[0]
                for x in dict.fromkeys(r[1]): print(w,n,x)
        print('actions',tot); await b.close()
asyncio.run(main())
