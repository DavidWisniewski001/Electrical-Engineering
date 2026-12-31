"""Moves every control to both ends, presses every button and looks for errors.
Needs Python with Playwright, and Chrome. Run after `npm run build`."""
import pathlib, sys
from playwright.sync_api import sync_playwright

PAGE = (pathlib.Path(__file__).resolve().parents[2] / "active-filters.html").as_uri()
SWEEP = """async () => {
  const out = [], frame = () => new Promise(requestAnimationFrame);
  for (const S of lesson.secs) {
    S.show(); const el = S.el;
    const look = (what) => {
      const t = el.textContent + [...el.querySelectorAll('svg *')].map((x) => ['d', 'cx', 'cy', 'x', 'y', 'width', 'height'].map((a) => x.getAttribute(a) || '').join(' ')).join(' ');
      const m = t.match(/.{0,30}(NaN|undefined|Infinity|\\[object|null).{0,20}/); if (m) out.push(S.id + ' | ' + what + ' | ' + m[0]);
    };
    look('start');
    for (const i of el.querySelectorAll('input[type=radio]')) {
      i.click(); S.job?.(); look(i.id);
      for (const r of el.querySelectorAll('input[type=range]')) for (const v of [r.min, r.max]) { r.value = v; r.dispatchEvent(new Event('input', { bubbles: true })); S.job?.(); look(i.id + ' ' + r.id + '=' + v); }
      el.querySelector('.reset').click();
    }
    for (const r of el.querySelectorAll('input[type=range]')) { for (const v of [r.min, r.max]) { r.value = v; r.dispatchEvent(new Event('input', { bubbles: true })); S.job?.(); look(r.id + '=' + v); } }
    for (const b of el.querySelectorAll('button')) { b.click(); look('button'); }
    el.querySelector('.reset').click(); await frame();
  }
  return { out, count: lesson.secs.length, wide: document.documentElement.scrollWidth - innerWidth };
}"""

bad = []
with sync_playwright() as p:
    browser = p.chromium.launch(channel="chrome", args=["--no-sandbox"])
    for width, height in ((1280, 900), (390, 844)):
        for scheme in ("light", "dark"):
            page = browser.new_page(viewport={"width": width, "height": height}, color_scheme=scheme)
            page.on("pageerror", lambda e: bad.append(f"{width} {scheme}: {e}"))
            page.on("request", lambda r: bad.append(f"loads {r.url}") if r.url.startswith("http") else None)
            page.goto(PAGE); page.wait_for_timeout(400)
            res = page.evaluate(SWEEP)
            bad += res["out"]
            if res["wide"] > 0: bad.append(f"{width}: page is {res['wide']} px too wide")
            if res["count"] != 15: bad.append(f"{res['count']} problems, expected 15")
            page.close()
    browser.close()
print("\n".join(bad) if bad else "All controls work at both sizes, in light and dark.")
sys.exit(bool(bad))
