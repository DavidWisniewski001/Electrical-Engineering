// Checks the simulators against the worked answers printed in the book. Run: node tests/book.test.cjs
// Table 6.3 is misprinted at k = 5, 0.8, 0.6 and 0.4, so those four rows are expected to differ.
const { M, MU0, TAU, RAD } = require("../model.js");
let bad = 0; const MISPRINT = new Set(["T6.3 k=5", "T6.3 k=0.8", "T6.3 k=0.6", "T6.3 k=0.4"]);
const ok = (n, got, want, tol = 0.01) => { const e = Math.abs(got - want) / Math.max(1e-9, Math.abs(want)), known = MISPRINT.has(n); if ((e > tol) !== known) bad++; console.log((known ? "misprint " : e > tol ? "FAIL " : "ok ") + n, got.toPrecision(5), "book", want); };
for (const [d, T] of [[10, -0.013], [60, -0.044], [120, 2.494e-3]]) ok("1.8 @" + d, M.deviceTorque(1.2, 0.04, d * RAD).total, T, 0.05);
let t = M.transformer(1, 0.8, false); ok("2.3 reg", t.reg, 2.23, 0.03); ok("2.3 eta", t.eta * 100, 98.2, 0.002);
ok("2.3 R", t.R, .4); 
ok("3.3 B", M.srB(7.4), 1.49); ok("3.3 T", M.srPhase(-15, 0, 7.4, -30, 30).T, 0.888, 0.02);
ok("4.7 V", (() => { let lo = 0, hi = 220; for (let i = 0; i < 50; i++) { const m = (lo + hi) / 2; M.dcSolve("sep", m, 1, 0, M.dcRated()).rpm < 600 ? lo = m : hi = m } return lo })(), 115.45);
ok("5.2 kw", M.winding(3, 4, 7).kw, .902); ok("5.3 kw11", M.winding(3, 4, 7, 11).kw, -.136, .02); ok("5.3 kw13", M.winding(3, 4, 7, 13).kw, -.038, .03);
ok("6.3 Tst", M.imAt(1).T, 43.06); ok("6.3 Tst5", M.imAt(1, { f: 5, v: .1 }).T, 28.12); ok("6.3 Tst75", M.imAt(1, { f: 75, v: 1.5 }).T, 31.21, .02);
ok("6.3 Ist phase", M.imAt(1).Iph, 41.91, .03);
for (const [k, T] of [[5, 154.1], [3, 145.33], [2, 139.39], [1.5, 133.72], [1.2, 128.32], [1, 123.17], [.8, 105.07], [.6, 87.26], [.4, 55.12], [.2, 55.12], [.1, 30.23]]) ok("T6.3 k=" + k, M.imBreakdown({ f: 50 * k, v: k }).T, T);
const s = M.imSlip(7500 / (TAU * 1450 / 60)); ok("rated n", M.imAt(s).n, 1450, .01);
let g = M.sgAt(11700, 18 * RAD, false); ok("7.2 Ia", g.Ia, 282.46); ok("7.2 pf", g.pf, .753); ok("7.2 P", g.P / 1e6, 5.083); ok("7.2 Pmax", M.sgMax(11700).P / 1e6, 16.45); ok("7.2 Iamax", M.sgAt(11700, Math.PI / 2).Ia, 832.66);
ok("8.7 n", M.blSolve(42, M.blkT() * 10.5, 0).rpm, 1500, .01);
console.log(bad ? bad + " unexpected" : "all as expected"); process.exit(bad ? 1 : 0);
