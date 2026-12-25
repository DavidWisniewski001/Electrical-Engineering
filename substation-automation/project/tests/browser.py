# Moves every control and presses every button in every language, at up to four screen widths.
import asyncio, os, sys
from playwright.async_api import async_playwright
PAGE=os.path.abspath(os.path.join(os.path.dirname(__file__),'../../substation-automation.html'))
FAIL=[]
JS='''async(lang)=>{lesson.setLang(lang,true);const L=lesson,out=[];const wait=(m)=>new Promise(r=>setTimeout(r,m));const bad=(id,why)=>out.push(id+': '+why);
const chk=(id,tag)=>{const m=document.querySelector('main');if(/NaN|undefined|\\[object/.test(m.innerHTML))bad(id,'NaN/undefined '+tag+' '+(m.innerHTML.match(/.{40}(NaN|undefined|\\[object).{30}/)||[''])[0]);
 if(document.documentElement.scrollWidth>innerWidth+1)bad(id,'sideways '+tag+' '+document.documentElement.scrollWidth);
 const box=[...document.querySelectorAll('.lab .lb text.t')].filter(t=>getComputedStyle(t).display!='none').map(t=>[t.textContent,t.getBoundingClientRect()]);const pins=[...document.querySelectorAll('.lab .lb .pin circle')].filter(t=>getComputedStyle(t.parentNode).display!='none').map((t,i)=>['pin'+(i+1),t.getBoundingClientRect()]);
 const a=[...box,...pins];const f=document.querySelector('.lab .fig').getBoundingClientRect();
 for(let i=0;i<a.length;i++){const p=a[i][1];if(p.left<f.left-1||p.right>f.right+1||p.top<f.top-1||p.bottom>f.bottom+1)bad(id,'label cut '+a[i][0]+' '+tag);for(let j=i+1;j<a.length;j++){const q=a[j][1];const w=Math.min(p.right,q.right)-Math.max(p.left,q.left),h=Math.min(p.bottom,q.bottom)-Math.max(p.top,q.top);if(w>2&&h>4)bad(id,'overlap '+a[i][0]+' / '+a[j][0]+' '+tag)}}
 const pt=[...document.querySelectorAll('.plot text')].map(t=>[t.textContent,t.getBoundingClientRect()]);for(let i=0;i<pt.length;i++)for(let j=i+1;j<pt.length;j++){const p=pt[i][1],q=pt[j][1];const w=Math.min(p.right,q.right)-Math.max(p.left,q.left),h=Math.min(p.bottom,q.bottom)-Math.max(p.top,q.top);if(w>2&&h>5)bad(id,'plot overlap '+pt[i][0]+' / '+pt[j][0]+' '+tag)}
};
for(const id of L.ORDER){location.hash=id;await wait(60);chk(id,'start');
 for(const [k,...r] of L.CFG[id].ctl){const vs=Array.isArray(r[0])?r[0]:[r[0],r[1]];for(const v of vs){L.set(k,v);await wait(12);chk(id,k+'='+v)} L.set(k,L.startOf(id)[k])}
 // combos of extremes
 for(let n=0;n<12;n++){for(const [k,...r] of L.CFG[id].ctl){const vs=Array.isArray(r[0])?r[0]:[r[0],r[1]];L.set(k,vs[Math.floor(Math.random()*vs.length)])}await wait(8);chk(id,'combo '+n)}
 for(const e of document.querySelectorAll('main .lab input[type=range]')){for(const v of [e.min,e.max]){e.value=v;e.dispatchEvent(new Event('input',{bubbles:true}))}}
 for(const e of document.querySelectorAll('main button')){e.click();await wait(4)} chk(id,'buttons');
 if(document.querySelectorAll('.why b').length!=2)bad(id,'quiz');}
return [...new Set(out)]}'''
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch(args=['--no-sandbox'])
    for w,rm,lang in ((1280,'reduce','en'),(390,'reduce','en'),(1024,'no-preference','en'),(768,'reduce','en'),*((w,'reduce',l) for l in ('es','pt','tl') for w in (1280,390))):
      pg=await b.new_page(viewport={'width':w,'height':900},reduced_motion=rm)
      pg.on('pageerror',lambda e:FAIL.append(str(e)));       await pg.goto('file://'+PAGE+''); r=await pg.evaluate(JS,lang); print(lang,w,'px:',len(r),'problems'); FAIL.extend(f'{lang} {w} {x}' for x in r)
    await b.close()
asyncio.run(main())
print('\n'.join(FAIL) or 'passed'); sys.exit(bool(FAIL))
