// Opens the built page in headless Chrome, solves all 11 practice problems and checks key numbers, in every language. Run: node test.mjs
import { spawnSync } from "node:child_process";
import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { codeTexts } from "./texts.mjs";
const run = (lang, texts) => {
  lessonI18N.use(lang);
  const out = [], $ = (id) => document.getElementById(id), ok = (c, m) => out.push((c ? "ok    " : "FAIL  ") + m);
  const set = (id, v) => { const e = $(id); e.value = v; e.dispatchEvent(new Event("input", { bubbles: true })); };
  const check = (p) => { document.querySelector(`#${p} [data-do=check]`).click(); return document.querySelector(`#${p} .fb`).textContent; };
  const solved = (p) => { const t = check(p); ok($(p).hasAttribute("data-ok"), `${p}: right answer accepted (${t})`); };
  for (const p of document.querySelectorAll(".prob")) { check(p.id); ok(!p.hasAttribute("data-ok"), `${p.id}: blank answer refused`); }
  set("d-T", 2); solved("p-period");
  for (const [p, a] of [["p-rate", ["3.82"]], ["p-steps", ["1", "0.8", "0.14", "0.112"]], ["p-chain", ["1", "7", "10", "-1", "-5"]], ["p-gain", ["2.12", "45"]]]) { a.forEach((v, i) => set(`${p}-${i}`, v)); solved(p); }
  for (const [p, a] of [["p-sort", [0, 0, 0, 0, 0, 1, 1, 0, 0, 1, 1, 1]], ["p-verdict", [0, 1, 2, 0]]]) { document.querySelectorAll(`#${p} [data-c]`).forEach((s, i) => s.children[a[i]].click()); solved(p); }
  for (const [p, id, a, step] of [["p-pulse", "b-pulse", [0, 0, 1, 1, 1, 0, 0, 1, 1, 1, 1], 1], ["p-trap", "b-trap", [0, 0, 1, 2, 2, 2, 2, 1, 0, 0, 0], 1], ["p-tri", "b-tri", [0, 2, 4, 6, 4, 2, 0, 0], 1], ["p-bars", "b-bars", [0, 2, 0, 0, 1, 0, 0], .5]]) {
    const key = (k) => $(id).dispatchEvent(new KeyboardEvent("keydown", { key: k, bubbles: true })); a.forEach(() => key("ArrowLeft"));
    a.forEach((v, i) => { for (let j = 0; j < Math.round(v / step); j++) key("ArrowUp"); if (i < a.length - 1) key("ArrowRight"); }); solved(p); }
  const says = (id, t) => ok($(id).textContent.includes(t), `${id} says "${t}"`);
  for (const [k, peak] of [[1, "1.137"], [3, "1.100"], [15, "1.090"]]) { set("h-k", k); says("h-say", peak); }                 // Sundararajan, figure 7.5
  [20, 5, 27, 21, 11, 12, 4].forEach((y, n) => { set("c-n", n); ok($("c-say").textContent.endsWith("= " + y), `convolution y(${n}) = ${y}`); }); // section 4.3
  set("f-0", 2); set("f-c", 2); says("f-say", "0.707"); says("f-say", "45°");
  set("m-f", 9); set("m-s", 10); says("m-say", " 1 Hz");
  // Visit the settings that change the wording, open every hint and answer every check, then look for English left behind
  const click = (q) => document.querySelectorAll(q).forEach((b) => b.click());
  click("[data-do=hint]"); click("[data-do=hint]"); click("[data-do=hint]"); click(".opts button"); click(".seg:not(.board .seg) button[data-v]"); click("[data-set]");
  for (const [id, vs] of [["s-shift", [-3, -1, 0, 1, 3]], ["m-f", [3, 5]], ["w-p", [-60, 0]], ["z-a", [0, 180, 30]], ["z-r", [0, .3, .9, 1, 1.2]], ["g-a1", [0, 1, 1.5]], ["h-k", [1, 2]]]) for (const v of vs) set(id, v);
  if (lang !== "en") { const I = lessonI18N, gone = texts.filter((t) => !(t in I.cat[lang])); ok(!gone.length, "every text in the code is translated " + gone.slice(0, 3)); ok(!I.missing.size, "every text shown is translated " + [...I.missing].slice(0, 3));
    const keys = Object.keys(I.cat.es); ok(Object.keys(I.cat[lang]).join() === keys.join(), "same entries as the other languages"); const marks = (t) => (t.match(/\{\d+\}|<[^>]+>|\d+(\.\d+)?/g) || []).sort().join(); const off = keys.filter((k) => marks(k) !== marks(I.cat[lang][k])); ok(!off.length, "same numbers and markup as the English " + off.slice(0, 2));
    const page = document.body.cloneNode(true); page.querySelectorAll("script,style,i,#langs").forEach((e) => e.remove()); const left = page.textContent.match(/[^.]{0,30}\b(the|with|from|this|which)\b[^.]{0,30}/gi) || []; ok(!left.length, "no English sentences left " + left.slice(0, 3)); }
  const wide = [...document.querySelectorAll("button,label,h1,h2,h3,p,td,th")].filter((e) => e.getClientRects().length && (e.scrollWidth > e.clientWidth + 2 && e.clientWidth && getComputedStyle(e).display !== "inline" || (!e.closest("nav") && e.getBoundingClientRect().right > innerWidth + 1))); ok(!wide.length, "text fits its box " + wide.slice(0, 4).map((e) => e.tagName + " " + e.textContent.slice(0, 40)).join(" / "));
  lessonI18N.use("en"); ok(document.querySelector("h1").textContent === "Signals and systems, from zero", "switching back restores the English"); lessonI18N.use(lang); ok(document.documentElement.lang === (lang === "tl" ? "fil" : lang), "page language is set");
  ok(document.documentElement.scrollWidth <= innerWidth, "no sideways scrolling");
  return out.join("\n");
};
const dir = fileURLToPath(new URL(".", import.meta.url)), steps = join(mkdtempSync(join(tmpdir(), "signals-")), "steps.json");
let bad = 0;
for (const lang of process.argv[2] ? [process.argv[2]] : ["en", "es", "pt", "tl"]) for (const width of ["1280", "360"]) {
  writeFileSync(steps, JSON.stringify([["wait", 800], ["eval", `(${run})(${JSON.stringify(lang)}, ${JSON.stringify(codeTexts())})`]]));
  const r = spawnSync(process.execPath, [join(dir, "tools/drive.mjs"), join(dir, "../signals-and-systems.html"), "--actions", steps, "--width", width, "--height", "900"], { encoding: "utf8" });
  const text = r.stdout + r.stderr, line = text.split("\n").find((l) => l.startsWith("eval: ")), lines = line ? JSON.parse(line.slice(6)).split("\n") : [];
  const fails = lines.filter((l) => l.startsWith("FAIL")); console.log(`${lang}, ${width} px wide: ${lines.length - fails.length} of ${lines.length} checks passed`); fails.forEach((l) => console.log(l));
  if (!lines.length || fails.length || !/console: clean/.test(text)) { bad++; if (!lines.length || !/console: clean/.test(text)) console.log(text.slice(-1500)); }
}
process.exit(bad ? 1 : 0);
