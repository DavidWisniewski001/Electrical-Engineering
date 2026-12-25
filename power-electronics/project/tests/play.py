# Tests the hands-on parts: dragging, sweeps, mystery settings and the live lab. Usage: python3 play.py [screenshot folder]
import sys,os,pathlib
from playwright.sync_api import sync_playwright
U='file://'+str(pathlib.Path(__file__).resolve().parents[2]/'power-electronics.html');out=sys.argv[1] if len(sys.argv)>1 else None
bad=[]
with sync_playwright() as p:
    b=p.chromium.launch()
    pg=b.new_page(viewport={'width':1400,'height':1000},reduced_motion='reduce');pg.on('pageerror',lambda e:bad.append(str(e)));pg.on('console',lambda m:m.type=='error' and bad.append(m.text))
    drags=dots=0
    for ch in range(1,24):
        pg.goto(U+f'#ch{ch}');pg.reload();pg.wait_for_timeout(120)
        for n in(1,2):
            id=f'{ch}.{n}';H=f'[id="p{id}"]'
            box=pg.locator(H+' .stage');box.scroll_into_view_if_needed()
            if out:
                pg.locator(H+' .fig').first.screenshot(path=f'{out}/{id}.png')
            vals=lambda:pg.evaluate("h=>[...document.querySelectorAll(h+' [data-k]')].map(e=>e.type==='radio'?e.checked:e.value).join()",H)
            parts=pg.evaluate("id=>Object.keys(PROBLEMS.find(p=>p.id===id).parts)",id)
            for k in parts:
                pt=pg.evaluate("""([h,k])=>{const S=document.querySelector(h+' .stage');S.scrollIntoView({block:'center'});const r=S.getBoundingClientRect();for(let y=4;y<r.height;y+=5)for(let x=4;x<r.width;x+=5){const e=document.elementFromPoint(r.x+x,r.y+y),t=e&&e.closest('[data-part],[data-bar]');if(t&&(t.dataset.part||t.dataset.bar)===k)return[r.x+x,r.y+y]}return null}""",[H,k])
                if not pt: bad.append(f'{id} part {k} cannot be grabbed');continue
                a=vals();pg.mouse.move(*pt);pg.mouse.down()
                pg.mouse.move(pt[0]+60,pt[1],steps=3);pg.mouse.up();m=vals()
                if a==m:
                    pg.mouse.move(*pt);pg.mouse.down();pg.mouse.move(pt[0]-80,pt[1],steps=3);pg.mouse.up();m=vals()
                if a==m: pg.mouse.move(*pt);pg.mouse.down();pg.mouse.up();m=vals()
                if a==m: bad.append(f'{id} part {k} does nothing')
                drags+=1;pg.wait_for_timeout(15)
            for j in range(pg.locator(H+' .ph.dg').count()):
                g=pg.locator(H+' .ph.dg').nth(j);g.evaluate("e=>e.scrollIntoView({block:'center'})");r=g.bounding_box();a=vals()
                pg.mouse.move(r['x']+r['width']*.3,r['y']+60);pg.mouse.down();pg.mouse.move(r['x']+r['width']*.7,r['y']+60,steps=3);pg.mouse.up()
                if a==vals(): pg.mouse.move(r['x']+r['width']*.4,r['y']+60);pg.mouse.down();pg.mouse.up()
                if a==vals(): bad.append(f'{id} graph {j} dot does nothing')
                dots+=1
            # sweep after predicting
            gn=pg.evaluate("h=>document.querySelectorAll(h+' .play .ok').length",H)
            pg.locator(H+' .pre button[data-i]').first.click();w=pg.locator(H+' .pre .watch')
            if w.count(): w.click()
            else: bad.append(f'{id} no watch button')
            pg.wait_for_timeout(40)
            ok=pg.evaluate("""([h,id])=>{const p=PROBLEMS.find(p=>p.id===id),[k,to]=p.run,i=p.inputs.find(i=>i.k===k),e=document.querySelector(`${h} [data-k="${k}"]`+(i.type==='switch'?':checked':''));const x=i.type?+e.value:i.scale==='log'?i.min*(i.max/i.min)**(e.value/1000):+e.value;return Math.abs(x-to)<=.02*Math.abs(to)+(i.step||0)}""",[H,id])
            if not ok: bad.append(f'{id} sweep did not end where it should')
            if pg.evaluate("h=>document.querySelectorAll(h+' .play .ok').length",H)!=gn: bad.append(f'{id} sweep earned a goal')
            pg.locator(H+' .mb').click();t=pg.locator(H+' .mt').inner_text()
            if 'reads' not in t or 'NaN' in t: bad.append(f'{id} mystery: {t}')
            if pg.evaluate("h=>/NaN|undefined/.test(document.querySelector(h).innerText)",H): bad.append(f'{id} NaN')
    # lab
    pg.goto(U+'#lab');pg.reload();pg.wait_for_timeout(1500)
    st=lambda:pg.evaluate("""()=>{const s=__lab.s,m=labMeas(s,2e-3);return{v:m.v,i:m.i,pp:m.pp,z:m.z,blown:s.blown}}""")
    r=st();print('lab buck',r)
    if abs(r['v']-24*.5)>.6: bad.append('lab buck voltage')
    if out: pg.locator('.lab').screenshot(path=f'{out}/lab.png')
    for sel in('dbl','dip','nl','nl','slow','slow','pow','pow'): pg.locator(f'[data-b={sel}]').click();pg.wait_for_timeout(250)
    # lab simulation against closed formulas, and every lab goal reached
    res=pg.evaluate("""()=>{const out=[];const run=(q,T,f)=>{const s=labNew({...LAB0,...q});f&&f(s);labRun(s,T);return s};
      const ex=(k,D,V,R,q)=>{const s=run({kind:k,D,Vg:V,R,...q},.06),m=labMeas(s,3e-3),Dp=1-D,A=RON,W=RW,Vd=VDI;const v=k===0?(D*V-Dp*Vd)/(1+(D*A+W)/R):k===1?(V-Dp*Vd)/(Dp+(D*A+W)/(R*Dp)):(D*V-Dp*Vd)/(Dp+(D*A+W)/(R*Dp));out.push([['buck','boost','bb'][k],m.v,v])};
      ex(0,.5,24,4);ex(1,.4,24,20);ex(2,.4,24,10);
      {const s=run({D:.3,R:60,L:10e-6},.08),m=labMeas(s,3e-3),K=2*10e-6*1e5/60,M=2/(1+Math.sqrt(1+4*K/.09));out.push(['buck DCM (ideal formula)',m.v,24*M])}
      return out}""")
    for n,a,e in res:
        print(f'  {n}: simulated {a:.2f} V, formula {e:.2f} V')
        if abs(a/e-1)>(.05 if 'DCM' in n else .005): bad.append(f'lab {n}')
    def goals(): return pg.evaluate("()=>[...document.querySelectorAll('.gl [data-g]')].map(e=>e.classList.contains('ok')?1:0)")
    def setp(js,ms=2500): pg.evaluate("()=>__lab.act.rst()");pg.evaluate("()=>{"+js+";__lab.paint()}");pg.wait_for_timeout(ms)
    P='Object.assign(__lab.p,'
    lk=lambda i:pg.locator(f'input[name=lk][value="{i}"]').check(force=True);lp=lambda i:pg.locator(f'input[name=lp][value="{i}"]').check(force=True)
    setp(P+'{D:.52})',5000);lk(1);pg.evaluate("()=>{Object.assign(__lab.p,{D:.41,R:40});__lab.paint()}");pg.wait_for_timeout(9000)
    setp(P+'{R:60,L:10e-6})',5000)
    setp('');lp(1);pg.evaluate("()=>{Object.assign(__lab.p,{Cap:1000e-6,kp:2,ki:500,kd:.05});__lab.paint()}");pg.wait_for_timeout(5000);pg.locator('[data-b=dbl]').click();pg.wait_for_timeout(2000)
    pg.evaluate("()=>{Object.assign(__lab.p,{Cap:220e-6,kp:1,ki:30000,kd:0});__lab.paint()}");pg.wait_for_timeout(6000);print('osc',st())
    if out: pg.locator('.lab').screenshot(path=f'{out}/lab-osc.png')
    setp('');lk(1);pg.wait_for_timeout(1500);pg.locator('[data-b=nl]').click();pg.wait_for_timeout(5000)
    setp('');lk(1);pg.evaluate("()=>{Object.assign(__lab.p,{D:.95,Vg:48});__lab.paint()}");pg.wait_for_timeout(3000);print('fuse',st())
    if out: pg.locator('.lab').screenshot(path=f'{out}/lab-fuse.png')
    print('lab goals',goals())
    if 0 in goals(): bad.append('lab goals not all reached '+str(goals()))
    # phone
    ph=b.new_page(viewport={'width':390,'height':844},has_touch=True,is_mobile=True);ph.on('pageerror',lambda e:bad.append(str(e)))
    for h in('lab','ch5'):
        ph.goto(U+'#'+h);ph.reload();ph.wait_for_timeout(900)
        if ph.evaluate("()=>document.documentElement.scrollWidth>innerWidth"): bad.append(h+' phone overflow')
        if out: ph.screenshot(path=f'{out}/ph-{h}.png',full_page=True)
    b.close()
print(drags,'parts dragged,',dots,'graph dots dragged,',len(bad),'bad');[print(' ',x) for x in bad];sys.exit(bool(bad))
