"""Opens every bench in every language at two widths. Moves each control to both ends, presses the buttons,
and looks for script errors, broken numbers, untranslated text and sideways scrolling.
Needs Playwright for Python and Chrome."""
import pathlib, sys
from playwright.sync_api import sync_playwright
U = (pathlib.Path(__file__).resolve().parents[2] / "resonant-converters.html").as_uri()
CHECK = r"""(id) => { const s = document.getElementById(id), bad = [], scan = (t) => {
  for (const e of s.querySelectorAll("svg *")) for (const a of e.attributes) if (/NaN|Infinity|undefined/.test(a.value)) { bad.push(t + " svg " + a.name); break; }
  const m = s.innerText.match(/.{0,30}(NaN|Infinity|undefined|\\[a-z]|\$|\{\d\}).{0,20}/); if (m) bad.push(t + " text " + m[0]); };
  scan("start"); const R = [...s.querySelectorAll(".do input[type=range]")];
  for (let i = 0; i < 2 ** R.length; i++) { R.forEach((r, j) => { r.value = i >> j & 1 ? r.max : r.min; r.dispatchEvent(new Event("input", { bubbles: true })); }); scan("ends " + i); }
  for (const x of s.querySelectorAll(".do input[type=radio]")) { x.click(); scan("switch"); }
  s.querySelector(".rst").click(); s.querySelectorAll(".chips button").forEach((x) => x.click()); s.querySelectorAll(".qz button").forEach((x) => x.click()); scan("quiz");
  if (document.documentElement.scrollWidth > innerWidth) bad.push("sideways scroll");
  for (const e of s.querySelectorAll(".do label, .do button, .qz button, .read th")) if (e.scrollWidth > e.clientWidth + 2 && e.clientWidth) bad.push("cut off: " + e.innerText);
  const N = [...document.querySelectorAll("nav > *, nav .cur- > *")].filter((e) => !e.children.length || e.id === "lang" || e.matches("span")).map((e) => e.getBoundingClientRect()).filter((r) => r.width);
  if (N.some((a, i) => N.some((b, j) => j > i && a.left < b.right - 1 && b.left < a.right - 1 && a.top < b.bottom - 1 && b.top < a.bottom - 1))) bad.push("menu overlaps");
  if (document.documentElement.lang !== "en") { const w = s.innerText.match(/.{0,40}\b(the|which|with|than|does|when|from)\b.{0,40}/i); if (w) bad.push("English: " + w[0]); }
  return [...new Set(bad)].slice(0, 5); }"""
fails = 0
with sync_playwright() as p:
    b = p.chromium.launch(channel="chrome", args=["--no-sandbox"])
    for w in (1280, 390):
        g = b.new_page(viewport={"width": w, "height": 900}); err = []
        g.on("pageerror", lambda e: err.append(str(e))); g.goto(U)
        ids = g.evaluate("[...document.querySelectorAll('.gc-')].map((e) => e.dataset.id)")
        for lang in ("en", "es", "pt", "tl"):
            g.goto(U + "#contents"); g.select_option("#lang", lang)
            for i in ids:
                g.goto(U + "#" + i); g.wait_for_selector(f"#{i}"); g.wait_for_timeout(60)
                r = g.evaluate(CHECK, i) + err; err.clear()
                if r: fails += 1; print(w, lang, i, r)
    g = b.new_page(viewport={"width": 1280, "height": 900}); g.goto(U + "#cll"); g.select_option("#lang", "en")
    g.evaluate("""() => { const r = document.querySelector("#cll-Ri"); r.value = 1500; r.dispatchEvent(new Event("input", { bubbles: true })); }""")
    v = g.input_value("#cll-Ri"); g.select_option("#lang", "tl")
    if g.input_value("#cll-Ri") != v or g.locator(".prob").count() != 1: fails += 1; print("settings lost on language change")
    g.reload(); g.wait_for_selector("#cll")
    if g.evaluate("document.documentElement.lang") != "tl": fails += 1; print("language not remembered")
    b.close()
print(f"{len(ids)} benches, 4 languages, 2 widths, {fails} problems"); sys.exit(bool(fails))
