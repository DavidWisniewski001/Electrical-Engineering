"""Moves every control to both ends and its middle, presses every button, and looks for errors, bad numbers and sideways scrolling."""
import pathlib
from playwright.sync_api import sync_playwright

PAGE = (pathlib.Path(__file__).resolve().parents[2] / "digital-signal-processing.html").as_uri()
SWEEP = """async () => {
  const bad = [], wait = (ms) => new Promise((r) => setTimeout(r, ms)); let checks = 0;
  const look = (lab, what) => { checks++; const m = lab.innerHTML.match(/.{0,30}(NaN|Infinity|undefined).{0,20}/); if (m) bad.push(what + ': ' + m[0]); };
  for (const lab of document.querySelectorAll('.lab')) {
    lab.scrollIntoView(); await wait(80);
    const set = (e, v) => { e.value = v; e.dispatchEvent(new Event('input', { bubbles: true })); };
    for (const e of lab.querySelectorAll('input, select'))
      for (const v of e.tagName === 'SELECT' ? [...e.options].map((o) => o.value) : [e.min, e.max, (+e.min + +e.max) / 2]) { set(e, v); await wait(10); look(lab, e.id + '=' + v); }
    for (const b of lab.querySelectorAll('button')) { b.click(); await wait(10); look(lab, b.id); }
    lab.querySelector('[data-reset]').click();
    if (lab.querySelector('tr.diff')) bad.push(lab.id + ': reset does not return to the book values');
  }
  const ids = [...document.querySelectorAll('[id]')].map((e) => e.id); if (new Set(ids).size !== ids.length) bad.push('repeated id');
  if (document.documentElement.scrollWidth > innerWidth) bad.push('page scrolls sideways');
  return { checks, bad };
}"""

failed = False
with sync_playwright() as p:
    browser = p.chromium.launch(channel="chrome")
    for width, height, theme in [(1280, 900, "light"), (390, 844, "dark")]:
        page = browser.new_page(viewport={"width": width, "height": height}, color_scheme=theme)
        errors, requests = [], []
        page.on("pageerror", lambda e: errors.append(str(e)))
        page.on("console", lambda m: errors.append(m.text) if m.type == "error" else None)
        page.on("request", lambda r: requests.append(r.url) if r.url.startswith("http") else None)
        page.goto(PAGE)
        result = page.evaluate(SWEEP)
        problems = result["bad"] + errors + ["loads " + u for u in requests]
        failed |= bool(problems)
        print(width, theme, result["checks"], "checks", problems[:5] or "all fine")
    browser.close()
raise SystemExit(1 if failed else 0)
