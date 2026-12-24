// Checks the motor builder. Run: node tests/design.test.cjs
process.chdir(__dirname + "/.."); const fs = require("fs");
global.matchMedia = () => ({ matches: false }); global.localStorage = { getItem: () => null, setItem() {} }; global.window = {};
const { M, DM, A } = new Function("module", "document", ["i18n.js","model.js", "design-model.js", "design-buy.js","design-app.js"].map((f) => fs.readFileSync(f, "utf8")).join("\n") + ";return{M,DM,A:DesignApp._}")({ exports: {} }, {});
let bad = 0; const ok = (n, v, w, t = 0.01) => { const g = Math.abs(v - w) <= Math.abs(w) * t; if (!g) bad++; console.log(g ? "ok  " : "FAIL", n, +v.toPrecision(5), "book", w); }, yes = (n, v) => { if (!v) bad++; console.log(v ? "ok  " : "FAIL", n); };
const emf = (f, N, kw, phi) => Math.PI * Math.SQRT2 * f * N * kw * phi;
const base = { kind: "cage", V: 400, conn: "Y", f: 60, P: 3000, n: 860, L: 150, D: 130, Do: 200, p: 4, q: 3, y: 7, zc: 40, bt: 3, hs: 15, dw: 0.6, str: 1, g: 0.4, Nr: 58, bb: 3, hb: 10, mat: "al" };
const o = DM.analyse(base); ok("Problem 5.2 turns", o.N1, 480); ok("Problem 5.2 kw", o.kw, 0.902); ok("Problem 5.2 EMF", emf(60, 480, o.kw, o.iron(0.711).phi), 400);
const big = DM.analyse({ ...base, p: 3, D: 330, L: 190, Do: 480, q: 2, y: 5, bt: 14, hs: 30, Nr: 44 }); ok("Problem 8.5 EMF (from its Iad)", emf(180, 24, 0.925, big.iron(0.65).phi), 241.2);
ok("Problem 1.1 field", DM.H(4e-4 / (Math.PI * 1e-4)), 322); ok("Problem 1.2 field", DM.H(1.23), 236);
const run = (j, d) => { const D = { ...A.JOBS[j].d, ...d }, r = DM.analyse(D); return !A.why(D, r) && A.results(j, D, r).every((q) => q.ok); };
yes("cage job can be met", run(0, { p: 2, D: 138, L: 155, Do: 215, q: 3, bt: 6.3, hs: 19.5, y: 8, zc: 34, dw: 1.45, g: 0.35, Nr: 28, bb: 4.6, hb: 18 }));
yes("rewind job can be met", run(1, { y: 8, zc: 38, dw: 1.45 }));
yes("magnet job can be met", run(2, { p: 2, D: 100, L: 95, Do: 160, q: 2, bt: 7.6, hs: 13.5, y: 5, zc: 22, dw: 1.4, g: 1.15, hM: 4, arc: 0.82, grade: "ndfeb" }));
for (let j = 0; j < 3; j++) yes("job " + (j + 1) + " starts unsolved", !run(j, {}));
let nan = 0; for (let k = 0; k < 4000; k++) { const u = (a, b, s) => +(a + Math.floor(Math.random() * ((b - a) / s + 1)) * s).toFixed(2), d = { ...A.JOBS[k % 2 ? 0 : 2].d, p: u(1, 4, 1), D: u(50, 200, 2), L: u(40, 250, 5), Do: u(90, 300, 5), q: u(1, 5, 1), bt: u(2, 14, .1), hs: u(6, 45, .5), zc: u(2, 160, 2), dw: u(.4, 1.6, .05), str: u(1, 6, 1), g: u(.5, 1.5, .1), Nr: u(10, 80, 1), bb: u(1.5, 14, .1), hb: u(4, 40, .5), hM: u(1, 10, .25) }; d.y = 3 * d.q; try { const r = DM.analyse(d); if (!A.why(d, r) && A.results(k % 2 ? 0 : 2, d, r).some((q) => !isFinite(q.v))) nan++; } catch (e) { nan++; if (nan < 3) console.log(e.message, JSON.stringify(d)); } }
yes("4000 random designs give an answer or a reason", nan === 0); process.exit(bad ? 1 : 0);
