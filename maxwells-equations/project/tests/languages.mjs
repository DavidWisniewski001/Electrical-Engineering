// Opens every lesson in every language at desktop and phone width. Needs Playwright and Chrome (set CHROME to its path if it is not found).
import { createRequire } from "node:module";
import { collect } from "../texts.mjs";
const require = createRequire(process.env.PLAYWRIGHT_FROM || import.meta.url), { chromium } = require("playwright");
const page = new URL("../../maxwells-equations.html", import.meta.url).href, shots = process.env.SHOTS;
const ids = ["gauss", "no-monopoles", "faraday", "ampere", "displacement", "waves", "rogowski", "check"], english = collect();
const same = new Set(["Zero", "Frequency", "Wavelength", "Dielectric constant", "Faraday", "Ampère", "Reading", "coil", "Mutual inductance", "Total", "turning point", "average", "phase (degrees)"]);
const b = await chromium.launch({ executablePath: process.env.CHROME, args: ["--no-sandbox"] });
let bad = 0; const fail = (...a) => { bad++; console.log("FAIL", ...a); };
for (const width of [1280, 390]) for (const lang of ["en", "es", "pt", "tl"]) {
  const c = await b.newContext({ viewport: { width, height: 844 } }), p = await c.newPage(); let outside = 0;
  p.on("pageerror", (e) => fail(lang, e.message)); p.on("request", (r) => /^https?:/.test(r.url()) && outside++);
  await p.goto(page + "#gauss"); await p.selectOption("#lang", lang);
  for (const id of ids) {
    await p.evaluate((h) => (location.hash = h), id); await p.waitForTimeout(250);
    if (id === "check") for (let i = 0; i < 8; i++) await p.click(`#q${i}-0`);
    else for (const f of [150, 850]) { await p.evaluate((f) => document.querySelectorAll("[data-var]").forEach((e) => { e.value = f; e.dispatchEvent(new Event("input", { bubbles: true })); }), f); await p.waitForTimeout(120); }
    const r = await p.evaluate(() => {
      const own = [...document.querySelectorAll("body *")].filter((e) => !e.closest("script,style,select,math") && e.childElementCount === 0 && e.textContent.trim()).map((e) => e.textContent.trim());
      const clip = [...document.querySelectorAll("svg.plot text")].filter((e) => { const a = e.getBoundingClientRect(), s = e.ownerSVGElement.getBoundingClientRect(); return a.right > s.right + 3 || a.left < s.left - 3; }).map((e) => e.textContent);
      const key = [...document.querySelectorAll("svg.plot")].flatMap((s) => { const t = [...s.querySelectorAll("text")].map((e) => [e.textContent, e.getBoundingClientRect()]); return t.flatMap(([x, a], i) => t.slice(i + 1).filter(([, q]) => a.left < q.right - 1 && q.left < a.right - 1 && a.top < q.bottom - 3 && q.top < a.bottom - 3).map(([y]) => x + " / " + y)); });
      const slip = [...document.querySelectorAll('.reads dd')].filter((e) => e.getBoundingClientRect().right > e.closest('dl').getBoundingClientRect().right + 1).length;
      return { own, clip, key, slip, wide: document.documentElement.scrollWidth - innerWidth, nan: /NaN|undefined|Infinity/.test(document.querySelector("#lesson").innerHTML), html: document.documentElement.lang };
    });
    if (r.wide > 0) fail(width, lang, id, "page wider than the screen by", r.wide);
    if (r.slip) fail(width, lang, id, r.slip, "readings past the edge");
    if (r.nan) fail(width, lang, id, "bad number"); if (r.clip.length) fail(width, lang, id, "clipped", r.clip.join(" | ")); if (r.key.length) fail(width, lang, id, "labels overlap", r.key.join(" | "));
    if (lang !== "en") { const left = r.own.filter((x) => english.includes(x) && !same.has(x) && !/\(cm\)|\(mm\)|^frequency \(GHz\)$/.test(x)); if (left.length) fail(lang, id, "still English:", [...new Set(left)].join(" | ")); }
    if (shots) await p.screenshot({ path: `${shots}/${id}-${lang}-${width}.png`, fullPage: true });
  }
  if (outside) fail(lang, outside, "requests left the page");
  await p.reload(); if ((await p.inputValue("#lang")) !== lang) fail(lang, "language was not remembered");
  await c.close();
}
await b.close(); console.log(bad ? bad + " problems" : "all languages pass"); process.exit(bad ? 1 : 0);
