/* Checks the models and all nine problems against independent arithmetic.  node test.mjs */
import { readFileSync } from "node:fs";
import assert from "node:assert/strict";
const src = ["stations.js", "problems.js"].map((f) => readFileSync(new URL(f, import.meta.url), "utf8")).join("\n");
const helpers = "const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));const SC={x:5,z:71,w:92,h:43,y:-42};";
const M = new Function(`${helpers}${src}\nreturn {potV,capPF,lv,hallRead,HX,tof,tofR,bitsAt,decode,gray,PROB};`)();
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
/* problems, at their starting numbers */
const want = [20e6 / 864000, 500 * Math.sqrt(0.01 + 0.0025 + 0.0225) / 100, 10 * (60 / 23) / (60 / 23 + 2), 8.854 * 0.8, 3, 45, 292, 1, 1000 / 3276.8];
assert.equal(M.PROB.length, want.length);
M.PROB.forEach((D, i) => {
  const x = Object.fromEntries(D.v.map((v) => [v[0], v[6]])); near(D.f(x), want[i], 1e-9);
  assert.ok(!D.goal[1](x, D.f(x)), `target ${i} is already met at the start`);
  let ok = false; for (let n = 0; n < 4e5 && !ok; n++) { const q = Object.fromEntries(D.v.map((v) => [v[0], v[3] + v[5] * Math.floor(Math.random() * (Math.round((v[4] - v[3]) / v[5]) + 1))])); ok = D.goal[1](q, D.f(q)); }
  assert.ok(ok, `target ${i} cannot be met`);
});
console.log("All model and problem checks passed.");
