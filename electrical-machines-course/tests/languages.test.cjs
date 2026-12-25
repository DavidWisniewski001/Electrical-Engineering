// Every language must keep the same values, markup and answers as the English, in every lesson and problem.
process.chdir(__dirname + "/.."); const fs = require("fs");
const src = ["i18n.js", "lang-es.js", "lang-pt.js", "lang-tl.js", "model.js", "kit.js", "bench.js", "content.js", "content-more.js"].map((f) => fs.readFileSync(f, "utf8")).join("\n");
const { COURSE, I18N } = new Function("module", "document", src + ";return{COURSE,I18N}")({ exports: {} }, undefined);
let bad = 0; const fail = (...a) => { bad++; console.log("FAIL", ...a); };
const list = (o, r = []) => { if (typeof o === "string") r.push(o); else if (o && typeof o === "object") Object.values(o).forEach((x) => list(x, r)); return r; };
const en = list(COURSE), keys = Object.keys(I18N.cat.es);
for (const l of ["es", "pt", "tl"]) {
  if (Object.keys(I18N.cat[l]).sort().join() !== [...keys].sort().join()) fail(l, "has different entries");
  for (const [k, v] of Object.entries(I18N.cat[l])) for (const re of [/\{\d+\}/g, /<\/?\w+/g]) if ((k.match(re) || []).sort().join() !== (v.match(re) || []).sort().join()) fail(l, k);
  I18N.apply(l); const now = list(COURSE); let same = 0; now.forEach((t, i) => { if (t === en[i] && /\b(the|and|of|is)\b/.test(t)) { same++; } });
  const titles = COURSE.reduce((a, c) => a + c.read.filter((r) => /\b(the|and|of|is)\b/.test(r[0])).length, 0); if (same > titles) fail(l, same - titles, "lesson texts still in English");
  for (const c of COURSE) { for (const g of c.calcs) { const seq = [], a = g.gen((x, y) => { seq.push(x); return x; }); I18N.apply("en"); const b = g.gen((x) => x); I18N.apply(l); if (a.a !== b.a || a.q === b.q || /\{\d+\}|undefined/.test(JSON.stringify(a))) fail(l, g.t); } for (const q of c.quiz) if (new Set(q[1]).size !== 4) fail(l, "options repeat:", q[0]); for (const m of c.more) if (new Set(m[6]).size !== 3) fail(l, "options repeat:", m[5]); }
}
I18N.apply("en"); if (list(COURSE).join("|") !== en.join("|")) fail("English is not restored"); console.log(bad ? bad + " problems" : `languages ok, ${keys.length} texts each`); process.exit(bad ? 1 : 0);
