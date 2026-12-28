"""Moves every control to both ends in all 8 problems, 4 languages and 2 screen sizes. Needs Python with Playwright, and Chrome."""
import os, sys
from pathlib import Path
from playwright.sync_api import sync_playwright
URL = (Path(__file__).resolve().parents[2] / "soft-switching-converters.html").as_uri()
SWEEP = """()=>{const bad=[],lang=document.querySelector('#lang').value;const seen=()=>document.body.innerText+document.querySelector('#scope').innerHTML+document.querySelector('#more').innerHTML;
const chk=t=>{const m=seen().match(/.{0,40}(NaN|undefined|Infinity).{0,20}/);if(m)bad.push(t+': '+m[0]);if(document.documentElement.scrollWidth>innerWidth)bad.push(t+': wider than the screen');
 for(const e of document.querySelectorAll('.segs span,#badges li,.partlist button,.next'))if(e.scrollWidth>e.clientWidth+1)bad.push(t+': text cut off: '+e.textContent);
 for(const v of document.querySelectorAll('#scope .lane.val')){const a=v.getBoundingClientRect();for(const n of document.querySelectorAll('#scope .lane:not(.val)')){const b=n.getBoundingClientRect();if(a.width&&Math.abs(a.top-b.top)<8&&b.right>a.left)bad.push(t+': labels touch: '+n.textContent)}}};
const fire=e=>e.dispatchEvent(new Event('input',{bubbles:true})),pos=document.querySelector('#pos'),scrub=()=>{for(let k=0;k<=1000;k+=50){pos.value=k;pos.oninput({target:pos});if(k%200==0)chk('t'+k)}};
chk('start');const R=[...document.querySelectorAll('form input[type=range]')],S=[...document.querySelectorAll('form input[type=radio]')];
for(const r of R)for(const q of [r.min,r.max]){r.value=q;fire(r);scrub();chk(r.id+'='+q)}
for(const s of S){s.checked=true;fire(s);scrub();chk(s.id)}
document.querySelector('#reset').click();chk('reset');for(const b of document.querySelectorAll('.partlist button')){b.click();chk('part '+b.dataset.p)}
for(const q of document.querySelectorAll('.quiz input'))q.click();chk('quiz');return [...new Set(bad)]}"""
errors, problems, runs = [], 0, 0
with sync_playwright() as p:
    b = p.chromium.launch(executable_path=os.environ.get("CHROME"), channel=None if os.environ.get("CHROME") else "chrome", args=["--no-sandbox"])
    for w in (1280, 390):
        pg = b.new_context(viewport={"width": w, "height": 900}, reduced_motion="reduce").new_page()
        pg.on("pageerror", lambda e: errors.append(str(e))); pg.on("console", lambda m: errors.append(m.text) if m.type == "error" else None)
        pg.on("request", lambda r: errors.append("asked the network for " + r.url) if r.url.startswith("http") else None)
        for lang in ("en", "es", "pt", "tl"):
            for i in range(1, 9):
                pg.goto("about:blank"); pg.goto(f"{URL}#ch{i}"); pg.select_option("#lang", lang); pg.wait_for_timeout(60)
                runs += 1
                for x in pg.evaluate(SWEEP): problems += 1; print(w, lang, i, x)
    b.close()
for e in set(errors): print("ERROR", e)
print(runs, "runs,", problems, "problems,", len(errors), "errors"); sys.exit(1 if problems or errors else 0)
