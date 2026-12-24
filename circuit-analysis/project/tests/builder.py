"""Draws a circuit by tapping and opens every problem in the circuit builder."""
import pathlib
PAGE=(pathlib.Path(__file__).resolve().parents[2]/'circuit-analysis.html').as_uri()
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    b=p.chromium.launch(channel='chrome',args=['--no-sandbox']);pg=b.new_page(viewport={'width':1200,'height':1000});errs=[]
    pg.on('pageerror',lambda e:errs.append(str(e)[:200]));pg.route('**/*googleapis*/**',lambda r:r.abort())
    pg.goto(PAGE+'#builder');pg.wait_for_timeout(400)
    pg.click('[data-act=clear]')
    def pt(x,y):
        q=pg.evaluate("([x,y])=>{const s=document.querySelector('.board svg'),m=s.getScreenCTM(),p=new DOMPoint(x*58,y*58).matrixTransform(m);return[p.x,p.y]}",[x,y]);pg.mouse.click(*q)
    for t,a,c in (('V',(0,0),(0,2)),('R',(0,0),(2,0)),('R',(2,0),(2,2)),('w',(0,2),(2,2)),('E',(4,0),(4,2)),('R',(4,0),(6,0)),('w',(6,0),(4,2))):
        pg.click(f'[data-tool={t}]');pt(*a);pt(*c)
    print(pg.input_value('#btext') if pg.locator('details.nt[open]').count() else pg.evaluate("document.querySelector('#btext').value"));print(pg.inner_text('.res')[:400])
    pg.click('tr[data-e=R1]');pg.fill('#bval','3k');pg.keyboard.press('Tab');print(pg.inner_text('.res table').split('\n')[2:4])
    bad=[]
    for c in range(1,18):
        ids=None;pg.goto(PAGE+'#ch-%d'%c);pg.wait_for_timeout(120);n=pg.locator('.lab').count()
        for i in range(n):
            pg.goto(PAGE+'#ch-%d'%c);pg.wait_for_timeout(60);pg.evaluate("i=>document.querySelectorAll('.lab')[i].scrollIntoView()",i);pg.wait_for_timeout(90)
            r=pg.evaluate("i=>{const l=document.querySelectorAll('.lab')[i],b=l.querySelector('.ed');if(!b)return 0;const n=l.querySelector('.no').textContent;b.click();return n}",i)
            if r:
                pg.wait_for_timeout(60)
                if pg.locator('.res .bad').count() or not pg.locator('.res table').count(): bad.append(r)
    print('builder import failures',bad,'errs',errs);b.close()
