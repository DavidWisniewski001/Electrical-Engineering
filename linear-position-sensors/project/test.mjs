/* Checks the models and all twelve problems against independent arithmetic.  node test.mjs */
import { readFileSync } from "node:fs";
import assert from "node:assert/strict";
const src = ["models.js", "stations.js", "problems.js", "book.js", "waves.js"].map((f) => readFileSync(new URL(f, import.meta.url), "utf8")).join("\n");
const helpers = "const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));const SC={x:5,z:71,w:92,h:43,y:-42};";
const M = new Function(`${helpers}${src}\nreturn {potV,capPF,lv,hallRead,HX,tof,tofR,bitsAt,decode,gray,PROB,MD,BOOK,indL,indV,indFalse,WAVE,motionAt};`)();
const near = (a, b, e = 1e-6) => assert.ok(Math.abs(a - b) <= e, `${a} is not ${b}`);
/* sensors */
near(M.potV(50, { load: "none", element: "film" }), 2.5);
near(M.potV(66, { load: "2", element: "film" }), (5 * (3300 * 10000 / 13300)) / (3300 * 10000 / 13300 + 1700), 1e-9);
{ let at = 0, worst = 0; for (let x = 0; x <= 100; x += 0.1) { const e = x / 20 - M.potV(x, { load: "50", element: "film" }); if (e > worst) { worst = e; at = x; } } near(at, 200 / 3, 0.5); }
near(M.capPF(60, { plate: "equal", sheet: "air", shift: 0 }), 8.854 * 30 * 60 / 1000);
near(M.capPF(40, { plate: "narrow", sheet: "air", shift: 3 }), M.capPF(40, { plate: "narrow", sheet: "air", shift: 0 }));
{ const [a, b] = M.lv(0); near(a, b); const [c, d] = M.lv(7), [e, f] = M.lv(-7); near(c - d, -(e - f)); assert.ok(c > d); }
for (const type of ["hall", "mr"]) for (const face of ["N", "S"]) for (let p = 0; p <= 100; p += 2.5) near(M.hallRead(p, { type, face }).pos, p, 0.02);
near(M.tof(55), 25); near(M.tof(80), 100 / 3);
for (let n = 1; n < 32; n++) assert.equal((M.gray(n) ^ M.gray(n - 1)).toString(2).replace(/0/g, "").length, 1);
for (let p = 0; p < 95.5; p += 0.1) { const t = Math.floor(p / 3), g = M.decode(M.bitsAt(p, { code: "gray" }), { code: "gray" }); assert.ok(Math.abs(g - t) <= 1); }
/* inductive bench */
near(M.indL(0), 8); near(M.indL(30), 3); near(M.indV(15, { coils: "two", wire: "copper" }, false), 0);
near(M.indFalse(15, { coils: "two", wire: "copper", temp: "80" }), 0); assert.ok(M.indFalse(28, { coils: "one", wire: "copper", temp: "80" }) < -0.2);
for (let p = 0; p <= 30; p++) assert.ok(Math.abs(M.indFalse(p, { coils: "one", wire: "manganin", temp: "80" })) < 0.03);
/* the book's own numbers */
near(M.MD.mA(0, 0, 0), 4); near(M.MD.mA(100, 0, 0), 20); near(M.MD.mA(51, 0, 0) - M.MD.mA(50, 0, 0), 0.16); /* 16 mA over 100 mm */
near(M.MD.mA(0, 1, 1), 4.16); near(M.MD.mA(100, 1, 1), 20.32);
near(M.MD.step(7, 2, 5), 0.632, 0.001); assert.ok(M.MD.step(27, 2, 5) > 0.99);
near(M.MD.rel(44000, 250000, 1), 0.84, 0.002); near(M.MD.rel(44000, 250000, 3), 0.59, 0.002); /* the book prints 28% for three */
near(M.MD.loop(0, 24, 0, 250).v, 1); near(M.MD.loop(100, 24, 0, 250).v, 5); assert.ok(M.MD.loop(100, 24, 500, 250).short); assert.ok(!M.MD.loop(100, 24, 60, 250).short);
near(M.MD.rate(3), 983.6, 0.1); near(M.MD.rate(0.2), 5000);
near(M.MD.lvOut(1.1, true), M.MD.lvOut(0.9, true)); assert.ok(M.MD.lvOut(1.1, false) > M.MD.lvOut(0.9, false));
for (const v of [12, 24, 120, 250]) for (const d of [true, false]) assert.ok(M.MD.barrier(v, d, true).v <= 28); near(M.MD.barrier(250, true, false).v, 250); assert.ok(M.MD.barrier(120, true, true).blow && !M.MD.barrier(24, true, true).blow);
near(M.MD.capOf("area", 60), M.MD.capOf("gap", 1)); near(M.MD.capOf("die", 60) / M.MD.capOf("die", 0), 3 / 1.0006, 1e-9);
near(M.MD.elem("plastic", "div", 80, 1e9, "no"), 60, 1e-3); near(M.MD.elem("plastic", "two", 70, 100, "no"), 61.2, 1e-9);
near(M.MD.five([1, 2, 9, 3, 1], "slide")[4], 2);
near(M.MD.shake(0, 180, 0.04), 1); near(M.MD.coreErr(0, 100), 0);
/* oscilloscope: every channel agrees with the bench at the bench's own drive settings, and stays finite and on screen */
{ const at = (key, o, i, t, p) => { const x = Object.fromEntries(M.WAVE[key].ctl.map((c) => [c[0], c[2][3]])); return M.WAVE[key].ch(o, x)[i].f(t, p, () => p); };
  near(at("pot", { load: "2", element: "film" }, 0, 3, 40), M.potV(40, { load: "2", element: "film" }));
  const co = { plate: "equal", sheet: "air", shift: 0 }; near(at("cap", co, 1, 0, 40), 5 * 0.693 * M.capPF(40, co) / 100);
  near(at("lvdt", { demod: "dc" }, 2, 0, 9), (M.lv(9)[0] - M.lv(9)[1]) * 5); near(at("lvdt", { demod: "raw" }, 0, 0.25, 9), M.lv(9)[0] * Math.SQRT2);
  for (const temp of ["20", "80"]) for (const coils of ["one", "two"]) { const o = { coils, wire: "copper", temp }; near(at("ind", o, coils === "one" ? 1 : 2, 0, 12), M.indV(12, o, temp === "80")); }
  near(at("hall", { type: "hall", face: "N" }, 3, 0, 37), 37, 0.02); assert.equal(at("mag", { damper: "on" }, 1, 0.0249, 55), 5); assert.equal(at("mag", { damper: "on" }, 1, 0.0251, 55), 0);
  near(M.motionAt("sine", 50, 20, 40, 50, 0, 100)(6.25), 70); near(M.motionAt("ramp", 50, 20, 40, 50, 0, 100)(50), 70); near(M.motionAt("sine", 90, 20, 40, 50, 0, 100)(6.25), 100); }
/* every section of every chapter has a place on the page */
assert.deepEqual(M.BOOK.map(([, l]) => l.length), [6, 17, 11, 9, 10, 10, 9, 9, 12, 11]);
{ const page = readFileSync(new URL("lesson.html", import.meta.url), "utf8"); for (const [, l] of M.BOOK) for (const [id] of l) assert.ok(page.includes(`id="${id}"`), id); }
/* problems, at their starting numbers */
const want = [20e6 / 864000, 500 * Math.sqrt(0.01 + 0.0025 + 0.0225) / 100, 10 * (60 / 23) / (60 / 23 + 2), 8.854 * 0.8, 3, 45, 292, 1, 1000 / 3276.8, 100 * Math.exp(-131400 / 250000), 350 / 168 * 1000, 600 ** 2 * 4e-7 * Math.PI * 5 * Math.PI * 25e-6 / 0.05 * 1000];
assert.equal(M.PROB.length, want.length);
M.PROB.forEach((D, i) => {
  const x = Object.fromEntries(D.v.map((v) => [v[0], v[6]])); near(D.f(x), want[i], 1e-9);
  assert.ok(!D.goal[1](x, D.f(x)), `target ${i} is already met at the start`);
  let ok = false; for (let n = 0; n < 4e5 && !ok; n++) { const q = Object.fromEntries(D.v.map((v) => [v[0], v[3] + v[5] * Math.floor(Math.random() * (Math.round((v[4] - v[3]) / v[5]) + 1))])); ok = D.goal[1](q, D.f(q)); }
  assert.ok(ok, `target ${i} cannot be met`);
});
console.log("All model and problem checks passed.");
