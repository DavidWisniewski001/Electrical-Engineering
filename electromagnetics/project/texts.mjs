// Collects every English text the page can show, and reports what a language file is missing. Run: node texts.mjs
import { readFileSync } from "node:fs";
const here = new URL("./", import.meta.url), read = (f) => readFileSync(new URL(f, here), "utf8");
export function collect() {
  const all = new Set(), add = (x) => typeof x === "string" && /[A-Za-z]/.test(x) && all.add(x);
  const { LABS, CHAPTERS } = new Function(read("physics.js") + "const DICT={};" + read("i18n.js") + read("labs.js") + "return {LABS,CHAPTERS}")();
  const literals = (src) => [...src.matchAll(/"((?:[^"\\]|\\.)*)"/g)].map((m) => JSON.parse(`"${m[1]}"`));
  for (const c of CHAPTERS) add(c[1]);
  for (const l of LABS) {
    [l.nav, l.title, l.plain, l.src, l.ask, l.answer, l.recap].forEach(add);
    for (const q of [l.predict, l.check]) { add(q.q); q.a.forEach(add); add(q.why); }
    for (const p of l.presets || []) add(p.name);
    for (const f of [...l.steps.map((s) => s.eq), ...l.outs.map((o) => o.fmt || o.f), ...l.vars.map((v) => v.show)]) for (const m of f.toString().matchAll(/\bt\("([^"]+)"\)/g)) add(JSON.parse(`"${m[1]}"`));
    for (const v of l.vars) add(v.name);
    for (const o of l.outs) add(o.name);
    literals(l.note.toString()).filter((x) => / /.test(x)).forEach(add);
    for (const p of l.plots) {
      add(p.title); add(p.x?.label); add(p.rule?.[1]); add(p.axis); add(p.also); p.key?.forEach((k) => add(k[1])); add(p.unit === "flux" ? "flux" : null);
      for (const f of [p.band, p.marks, p.list]) if (f) literals(f.toString()).filter((x) => x.length > 1).forEach(add);
    }
    for (const s of l.steps) { add(s.h); add(s.p); }
    for (const k of l.tasks) { add(k.t); add(k.why); }
  }
  const rigs = read("rigs.js");
  for (const m of rigs.matchAll(/label: ("(?:[^"\\]|\\.)*")/g)) add(JSON.parse(m[1]));
  for (const m of rigs.matchAll(/tags: [^\n]*/g)) for (const k of m[0].matchAll(/\["((?:[^"\\]|\\.)*)", \[/g)) add(JSON.parse(`"${k[1]}"`));
  for (const m of read("app.js").matchAll(/(?:\b[tT]|vars|part)\((?:[^"()]*\? )?("(?:[^"\\]|\\.)*")(?: : ("(?:[^"\\]|\\.)*"))?/g)) { add(JSON.parse(m[1])); if (m[2]) add(JSON.parse(m[2])); }
  add(/id="foot"[^>]*>([^]*?)<\/p>/.exec(read("body.html"))?.[1].trim());
  return [...all];
}
export const EXTRA = ["and", "load", "probe", "The book\u2019s values", "Electromagnetics at the bench", "Language", "Lessons"];   // reach t() through a variable
export const dictionaries = () => new Function("const DICT={};" + ["es", "pt", "tl"].map((l) => read(`lang/${l}.js`)).join("\n") + "return DICT")();
export const lessons = () => [...read("labs.js").matchAll(/^  id: "([^"]+)"/gm)].map((m) => m[1]);
if (process.argv[1]?.endsWith("texts.mjs")) {
  const texts = [...new Set([...collect(), ...EXTRA])], DICT = dictionaries();
  let bad = 0;
  for (const l of ["es", "pt", "tl"]) {
    const d = DICT[l], missing = texts.filter((x) => !d[x]), extra = Object.keys(d).filter((x) => !texts.includes(x));
    const holes = texts.filter((x) => d[x] && (x.match(/\{\d\}/g) || []).sort().join() !== (d[x].match(/\{\d\}/g) || []).sort().join());
    console.log(l, texts.length, "texts,", missing.length, "missing,", extra.length, "unused,", holes.length, "with the wrong blanks"); bad += missing.length + extra.length + holes.length;
    [...missing, ...extra, ...holes].slice(0, 10).forEach((x) => console.log("  ", x));
  }
  process.exit(bad ? 1 : 0);
}
