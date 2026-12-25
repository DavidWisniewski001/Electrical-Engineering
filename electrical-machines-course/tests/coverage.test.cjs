// Every numbered section of the book must be taught by a main lesson or a topic, and every topic must be complete.
process.chdir(__dirname + "/..");
const fs = require("fs"), src = ["i18n.js", "model.js", "kit.js", "bench.js", "content.js", "content-more.js"].map((f) => fs.readFileSync(f, "utf8")).join("\n");
const { COURSE } = new Function("module", src + ";return{COURSE}")({ exports: {} });
// last section number at each level, from the table of contents: chapter -> sections -> subsections (0 = none)
const TOC = {
  1: [3, 0, 0, 2, 0, 0, 7, 3, 0], 2: [7, 4, 0, 0], 3: [0, 0, 0, 0, 0, 4, 0, 0, 0, 0], 4: [0, 0, 0, 0, 10, 0, 0, 2, 2, 2, 2, 6],
  5: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0], 6: [0, 19, 0, 2, 9, 2, 2, 4, 0, 3, 0, 0, 3, 5], 7: [0, 6, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 6, 6, 0, 3, 0, 0], 8: [0, 0, 7, 0, 0, 3, 12],
};
const all = Object.entries(TOC).flatMap(([c, s]) => s.flatMap((n, i) => [`${c}.${i + 1}`, ...Array.from({ length: n }, (_, k) => `${c}.${i + 1}.${k + 1}`)]));
const expand = (t) => t.split(", ").flatMap((x) => { const [a, b] = x.split("–"); if (!b) return [a]; const p = a.split("."), n = +p.pop(); return Array.from({ length: +b.split(".").pop() - n + 1 }, (_, i) => [...p, n + i].join(".")); });
let bad = 0; const fail = (m) => { bad++; console.log("FAIL", m); }, got = new Set();
COURSE.forEach((c, i) => {
  if (c.secs.length !== c.lessons.length) fail(c.id + ": lesson without a section");
  const [lo, hi] = c.pages.split("–").map(Number);
  for (const s of [...c.secs, ...c.more.map((m) => m[1])]) for (const x of expand(s)) { if (x[0] !== String(i + 1) || !all.includes(x)) fail(`${c.id}: no section ${x} in the book`); got.add(x); }
  for (const m of c.more) { const [h, , t, , p, q, o, w] = m; if (![h, t, q, w].every((x) => x && x.length > 3) || p < lo || p > hi || o.length !== 3 || new Set(o).size !== 3) fail(`${c.id}: ${h}`); }
});
const done = (s) => got.has(s) || (all.some((x) => x.startsWith(s + ".")) && all.filter((x) => x.startsWith(s + ".")).every(done));
const miss = all.filter((s) => !done(s)); if (miss.length) fail("not covered: " + miss.join(", "));
console.log(bad ? bad + " problems" : `coverage ok: ${all.length} sections, ${COURSE.reduce((a, c) => a + c.lessons.length, 0)} lessons, ${COURSE.reduce((a, c) => a + c.more.length, 0)} topics, ${COURSE.reduce((a, c) => a + c.calcs.length, 0)} calculation types`);
process.exit(bad ? 1 : 0);
