"""Open every chapter, move every control to both ends and press every button. Needs Python Playwright and Chrome."""
import os, pathlib, shutil, sys
from playwright.sync_api import sync_playwright

page_url = (pathlib.Path(__file__).resolve().parents[2] / "power-systems-harmonics.html").as_uri()
chrome = os.environ.get("CHROME") or shutil.which("google-chrome") or shutil.which("chromium")
SWEEP = """() => { const out = []; let n = 0;
  const scan = (t) => { const x = ['top', 'probs', 'recap'].map((i) => document.getElementById(i).innerHTML).join(''); for (const m of x.match(/.{0,50}(NaN|undefined|Infinity|\\{\\w+\\}).{0,20}/g) || []) out.push(t + ': ' + m); };
  for (const e of document.querySelectorAll('#probs input')) { n++; if (e.type === 'range') for (const v of [e.min, e.max]) { e.value = v; e.dispatchEvent(new Event('input', { bubbles: true })); scan(e.id + v); } else { e.click(); scan(e.id); } }
  for (const b of [...document.querySelectorAll('#probs button')]) { n++; if (!b.disabled) b.click(); scan(b.id); }
  for (const b of [...document.querySelectorAll('.try')]) { n++; b.click(); scan('try'); }
  return { n, out: out.slice(0, 5), wide: document.documentElement.scrollWidth - innerWidth }; }"""
bad = 0
with sync_playwright() as p:
    browser = p.chromium.launch(executable_path=chrome, args=["--no-sandbox"])
    for width in [int(w) for w in sys.argv[1:]] or (390, 1280):
        for chapter in range(2, 11):
            page, errors = browser.new_page(viewport={"width": width, "height": 900}, reduced_motion="reduce"), []
            page.on("pageerror", lambda e: errors.append(str(e)))
            page.goto(page_url + f"#ch{chapter}")
            page.wait_for_timeout(300)
            r = page.evaluate(SWEEP)
            ok = not r["out"] and not errors and r["wide"] <= 0
            bad += not ok
            print("ok  " if ok else "FAIL", width, "chapter", chapter, r["n"], "controls", r["out"], errors)
            page.close()
    browser.close()
sys.exit(1 if bad else 0)
