// Collects every English text the page can show, and reports what a language file is missing. Run: node texts.mjs
import { readFileSync } from "node:fs";
const here = new URL("./", import.meta.url), read = (f) => readFileSync(new URL(f, here), "utf8");
export function collect() {
  const strip = (s) => s.replace(/<[^>]+>/g, "").replace(/\s+$/g, "").trim(), all = new Set(), add = (x) => typeof x === "string" && x && all.add(x);
  const { LABS, QUIZ, CHAPTERS } = new Function(read("physics.js") + read("physics2.js") + "const DICT={};" + read("i18n.js") + read("labs.js") + read("labs2.js") + "return {LABS,QUIZ,CHAPTERS}")();
  const literals = (src) => [...src.matchAll(/"((?:[^"\\]|\\.)*)"/g)].map((m) => JSON.parse(`"${m[1]}"`));
  for (const c of CHAPTERS) add(c[1]);
  for (const l of LABS) {
    [l.nav, l.title, l.plain, l.ask].forEach(add);
    for (const m of l.steps.map((s) => s.eq.toString()).join().matchAll(/\$\{t\("([^"]+)"\)\}/g)) add(m[1]);
    for (const v of l.vars) add(v.name);
    for (const o of l.outs) add(o.name);
    literals(l.note.toString()).forEach(add);
    for (const p of l.plots) {
      add(p.title); add(p.x?.label); add(p.rule?.[1]); add(p.axis); add(p.also); p.key?.forEach((k) => add(k[1]));
      for (const f of [p.band, p.marks, p.list]) if (f) literals(f.toString()).forEach(add);
    }
    for (const s of l.steps) { add(s.h); add(s.p); }
    for (const k of l.tasks) { add(k.t); add(k.why); }
  }
  for (const m of (read("rigs.js") + read("rigs2.js")).matchAll(/label: ("(?:[^"\\]|\\.)*")/g)) add(JSON.parse(m[1]));
  for (const q of QUIZ) { add(q.q); q.a.forEach(add); add(q.why); }
  const app = read("app.js");
  for (const m of app.matchAll(/\b[tT]\((?:[^"()]*\? )?("(?:[^"\\]|\\.)*")(?: : ("(?:[^"\\]|\\.)*"))?/g)) { add(JSON.parse(m[1])); if (m[2]) add(JSON.parse(m[2])); }
  for (const m of app.matchAll(/\["(?:gauss|no-monopoles|faraday|displacement)", ("[^"]+")\]/g)) add(JSON.parse(m[1]));
  add(strip(/id="foot">([^]*?)<\/p>/.exec(read("body.html"))[1]));
  for (const x of ["1%"]) all.delete(x);
  return [...all];
}
export const lessons = () => [...read("labs2.js").match(/const ORDER = \[([^\]]+)\]/)[1].matchAll(/"([^"]+)"/g)].map((m) => m[1]);
export const dictionaries = () => new Function("const DICT={};" + ["es", "pt", "tl"].map((l) => read(`lang/${l}.js`)).join("\n") + "return DICT")();
if (process.argv[1]?.endsWith("texts.mjs")) {
  const texts = collect(), DICT = dictionaries();
  let bad = 0;
  for (const l of ["es", "pt", "tl"]) {
    const d = DICT[l], missing = texts.filter((x) => !d[x]), extra = Object.keys(d).filter((x) => !texts.includes(x));
    const holes = texts.filter((x) => d[x] && (x.match(/\{\d\}/g) || []).sort().join() !== (d[x].match(/\{\d\}/g) || []).sort().join());
    console.log(l, texts.length, "texts,", missing.length, "missing,", extra.length, "unused,", holes.length, "with the wrong blanks"); bad += missing.length + extra.length + holes.length;
    [...missing, ...extra, ...holes].slice(0, 10).forEach((x) => console.log("  ", x));
  }
  process.exit(bad ? 1 : 0);
}
