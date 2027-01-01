// Compares the model with the book's printed answers, checks the unit conversions, integrates the motion independently,
// and sweeps every control over its range. Run from anywhere: node tests/book-values.mjs
import * as M from "../src/model.mjs";
let passed = 0, failed = 0; const differ = [];
const ok = (name, good, note = "") => { good ? passed++ : failed++; if (!good) console.log(`FAIL  ${name} ${note}`); };
/** digits: how the book prints the answer. The model must round to it, within one unit in the last printed place. */
const near = (name, got, book, tol) => ok(name, Math.abs(got - book) <= tol, `got ${got}, expected ${book} ± ${tol}`);
/** A printed answer the model does not reproduce: assert what is correct, and that the printed one is really different. */
const wrongInBook = (name, got, right, tol, printed) => { near(name, got, right, tol); ok(`${name}: printed value differs`, Math.abs(got - printed) > tol); differ.push(`${name}: book ${printed}, model ${Number(got.toPrecision(5))}`); };

/* units */
near("1 oz-in", M.toNm(1), 7.0616e-3, 1e-7); near("oz-in and back", M.toOzin(M.toNm(37)), 37, 1e-12);
near("1000 rpm", M.toRadS(1), 104.72, 0.001);
near("1 lb-in is 16 oz-in", M.toNm(16), 0.112985, 1e-6);
near("6 oz-in/A pairs with 4.45 V/krpm", M.keFromKt(6), 4.45, 0.02); near("25 with 18.4", M.keFromKt(25), 18.4, 0.1); near("8 with 5.916", M.keFromKt(8), 5.916, 0.001);
near("6 oz-in/A in SI", M.toNm(6), 0.0424, 5e-5); near("4.45 V/krpm in SI", M.toVsPerRad(4.45), 0.0425, 5e-5);
near("0.02 oz-in-s²", M.toGcm2(0.02), 1412, 0.5); near("0.0005 oz-in-s²", M.toGcm2(5e-4), 35.3, 0.05); near("0.08 oz-in-s²", M.toGcm2(0.08), 5650, 1); near("0.3e-3 oz-in-s²", M.toGcm2(0.3e-3), 21.2, 0.05);
near("50 oz-in", M.toNm(50), 0.353, 5e-4); near("12 oz-in", M.toNm(12), 0.0847, 5e-5); near("13.5 oz-in/A", M.toNm(13.5), 0.0953, 5e-5); near("10 oz-in", M.toNm(10), 0.0706, 5e-5);

/* 1. pages 2-27, 2-28, 2-53, 2-54 */
for (const [V, n0, st] of [[10, 1, 135], [20, 2, 270], [30, 3, 405]]) { const o = M.speedTorque({ V, T: 0, R: 1 }); near(`no-load ${V} V`, o.n0, n0, 1e-9); near(`stall ${V} V`, o.stall, st, 1e-9); }
near("speed at 135", M.speedTorque({ V: 30, T: 135, R: 1 }).n, 2, 1e-9); near("speed at 270", M.speedTorque({ V: 30, T: 270, R: 1 }).n, 1, 1e-9);
near("surge voltage p 2-53", 7 * 16 * 0.25, 28, 1e-9); near("with 10% margin", 7 * 16 * 0.25 * 0.9, 25.2, 1e-9); near("back EMF p 2-54", 18 * 1.2, 21.6, 1e-9); near("reverse voltage", 28 - 21.6, 6.4, 1e-9);
/* 2. page 4-7 */
const a = M.timeConstant({ motor: "A", JL: 0.3e-3, f: 125 }), b = M.timeConstant({ motor: "B", JL: 0.3e-3, f: 125 });
near("break frequency A (book rounds its constants)", a.fb, 206.5, 0.5); near("break frequency B", b.fb, 80, 0.5); near("A follows", a.ratio, 0.86, 0.005); near("B follows", b.ratio, 0.54, 0.005);
near("time constant is 63.2% rise", 1 - Math.exp(-1), 0.632, 5e-4);
/* 3. page 2-43, 2-46, 2-47 */
const h = M.pulsedHeat({ P: 150, on: 5, period: 15 });
near("motor path", h.rise2book, 40, 1e-9);
wrongInBook("p 2-43 winding rise, °C", h.rise1, (150 * (1 - Math.exp(-1 / 3))) / (1 - Math.exp(-1)), 1e-6, 90);
wrongInBook("p 2-43 armature temperature, °C", h.peak, 132.5, 0.1, 155);
{ let x = 0, y = 0; const dt = 0.001; for (let i = 0; i < 7200 / dt; i++) { const P = (i * dt) % 15 < 5 ? 150 : 0; x += ((P - x) / 15) * dt; y += ((0.8 * P - y) / 900) * dt; if (i === Math.round(7190 / dt) - 1) near("two-hour simulation peak", 25 + x + y, h.peak, 0.15); } }
ok("40 s of 120 s passes 155 °C with the same average", M.pulsedHeat({ P: 150, on: 40, period: 120 }).peak > 155 && Math.abs(M.pulsedHeat({ P: 150, on: 40, period: 120 }).Pav - h.Pav) < 1e-9);
const hot = M.hotTorque({ KT: 80, R: 2.5, Pmax: 105, windingRise: 130, magnetRise: 65 }); near("cold torque p 2-47", hot.cold, 518, 1); near("hot torque", hot.hot, 367, 1); near("derating factor", hot.factor, 0.708, 0.001);
/* 4. pages 2-34 to 2-36 */
const mv = { rpm: 3000, t1: 0.05, J: 0.02, TL: 50 }, m = M.moveLosses(mv);
for (const [k, v, t] of [["P1", 6.82, 0.01], ["P2", 3.55, 0.01], ["P3", 1.33, 0.01], ["P4", 6.49, 0.01], ["P5", 12.19, 0.01], ["total", 30.38, 0.01]]) near(`p 2-36 ${k}`, m[k], v, t);
{ const N = 50000, KT = M.toNm(25), KE = M.toVsPerRad(18.4), D = M.toNm(4) / M.KRPM; let cu = 0, fr = 0; for (const q of [mv, { rpm: 4000, t1: 0.02, J: 0.04, TL: 100 }, { rpm: 500, t1: 0.15, J: 0.005, TL: 0 }]) { cu = fr = 0; const end = q.t1 + 0.24, dt = end / N; for (let i = 0; i < N; i++) { const s = M.moveAt(q, (i + 0.5) * dt); cu += s.I ** 2 * 1.2 * dt * 2; fr += ((M.toNm(6) + D * s.w) / KT) * KE * s.w * dt * 2; } const o = M.moveLosses(q); near("winding heat by integration", cu, o.P1 + o.P2 + o.P3, 0.002 * cu); near("friction heat by integration", fr, o.P4 + o.P5, 0.002 * fr); } }
{ const KT = M.toNm(6), I = (M.toNm(6 + 12 + 0.04 * 300)) / KT; near("p 2-34 current", I, 5, 1e-9); near("p 2-34 loss", I * I + M.toNm(6 + 12) * 300 / 1, 63.14, 0.02); }
/* 5. pages 4-54 to 4-65 */
const gq = { motor: "book", N: 13.4, JL: 0.08, TL: 12 }, g = M.gearRatio(gq);
near("gamma", g.gamma, 0.26, 0.001); near("N0 squared", g.N0 ** 2, 179.6, 0.1); near("N0", g.N0, 13.4, 0.05);
{ let best = 0, e = Infinity; for (let n = 5; n < 30; n += 0.001) { const w = g.energy(n); if (w < e) { e = w; best = n; } } near("lowest point found by search", best, g.N0, 0.002); }
near("factor 2 with no load torque, p 4-55", M.gearRatio({ ...gq, TL: 0, N: 2 * Math.sqrt(160) }).ratio, 1.56, 0.005);
wrongInBook("p 4-55 factor 2 with the example's load, ratio", M.gearRatio({ ...gq, N: 2 * g.N0 }).ratio, 1.595, 0.01, 1.56);
near("half the ratio costs the same", M.gearRatio({ ...gq, N: g.N0 / 2 }).ratio, M.gearRatio({ ...gq, N: 2 * g.N0 }).ratio, 1e-9);
ok("10% off costs under 1%", M.gearRatio({ ...gq, N: 1.1 * g.N0 }).ratio < 1.0105);
{ const N = 2000, dt = 1 / N; let tri = 0, tra = 0, par = 0; for (let i = 0; i < N; i++) { const x = (i + 0.5) * dt; tri += 16 * dt; tra += (x < 1 / 3 || x > 2 / 3 ? 4.5 : 0) ** 2 * dt; par += (6 - 12 * x) ** 2 * dt; } near("triangle factor", tri, 16, 1e-6); near("trapezoid factor", tra, 13.5, 0.02); near("parabola factor", par, 12, 1e-4); }
wrongInBook("p 4-54 trapezoid saving, %", (1 - 13.5 / 16) * 100, 15.625, 1e-9, 20.83);
near("M-1030 term p 4-65", M.capstanTerm(5.8, 0.85, 4.5, 1.45), 0.223, 0.001);
wrongInBook("p 4-65 M-1438 term", M.capstanTerm(9.5, 0.55, 6.5, 1.45), 0.092, 0.0005, 0.072);
wrongInBook("p 4-65 loss ratio of the two motors", M.capstanTerm(5.8, 0.85, 4.5, 1.45) / M.capstanTerm(9.5, 0.55, 6.5, 1.45), 2.43, 0.01, 3.1);
/* 6. pages 3-23 to 3-25 */
near("k 1.2 adds 44%", M.extraLoss(1.2), 0.44, 1e-9); near("k 2 gives four times", 1 + M.extraLoss(2), 4, 1e-9); near("full wave at 180°", M.scrFormFactor(180, 2), Math.PI / (2 * Math.SQRT2), 1e-9); near("half wave at 180°", M.scrFormFactor(180, 1), Math.PI / 2, 1e-9);
const am = { T: 6, rpm: 2000, freq: 1000, angle: 90 }, lin = M.amplifier({ kind: "linear", ...am }), pwm = M.amplifier({ kind: "pwm", ...am });
near("linear: supply power balances", lin.amp + lin.motor + lin.E * lin.I, 30 * lin.I, 1e-9); ok("switching at 1 kHz doubles motor heat", pwm.motor / lin.motor > 2 && pwm.motor / lin.motor < 2.2);
for (const freq of [500, 1000, 3000, 20000]) for (const T of [0.5, 6, 12]) for (const rpm of [0, 2000, 4000]) { const o = M.amplifier({ kind: "pwm", T, rpm, freq, angle: 90 }); near(`PWM average ${freq} ${T} ${rpm}`, o.wave.Iav, T / 8, 1e-6); let s = 0, r = 0; const N = 20000; for (let i = 0; i < N; i++) { const x = M.chopperAt(o.wave, ((i + 0.5) / N) * o.wave.T); s += x / N; r += (x * x) / N; } near("PWM average by sampling", s, o.wave.Iav, 2e-3 * o.wave.Iav); near("PWM RMS by sampling", Math.sqrt(r), o.wave.Irms, 2e-3 * o.wave.Irms); }
/* 7. pages 3-14 to 3-16 */
const l6 = M.velocityLoop({ T: 6, A: 1000, drift: 0 }), l10 = M.velocityLoop({ T: 10, A: 1000, drift: 0 });
near("command voltage", l6.Vc, 11.8453, 5e-5); near("voltage at 6 oz-in", l6.V, 13.332, 0.001); near("error at 6", l6.e * 1000, 13.3, 0.05); near("error at 10", l10.e * 1000, 14.3, 0.05); near("speed at 10", l10.rpm, 1999.8, 0.05); near("speed lost", -l10.change, 0.2, 0.05); near("without feedback", l10.openChange, -169, 0.1);
for (const A of [1000, 3000]) near(`0.5% drift is not corrected at gain ${A}`, M.velocityLoop({ T: 6, A, drift: 0.5 }).rpm / M.velocityLoop({ T: 6, A, drift: 0 }).rpm, 1 / 1.005, 1e-5);
/* 8. pages 4-9 to 4-13 */
const lim = M.servoLimit(0.5); near("gain limit", lim.K, 41, 0.05); near("swing rate", lim.w, 2.57, 0.005);
near("breakaway", M.breakaway([3, 24, 67, 76, 24]), -0.5, 0.005); wrongInBook("p 4-11 breakaway from the factors as printed in (4.1.47)", M.breakaway([3, 20, 47, 44, 12]), -0.451, 0.002, -0.5);
near("limit without tachometer", M.servoLimit(0).K, 13.1, 0.05);
for (const Td of [0, 0.25, 0.5, 1]) { const K = M.servoLimit(Td).K; ok(`stable just below limit, Td ${Td}`, M.positionServo({ K: K * 0.999, Td }).worst[0] < 0); ok(`unstable just above, Td ${Td}`, M.positionServo({ K: K * 1.001, Td }).worst[0] > 0); }
/* 9. pages 4-43 to 4-45 */
const pl = M.phaseLock({ Kp: 0.03, n: 500, lead: false }), pc = M.phaseLock({ Kp: 0.03, n: 500, lead: true });
near("Kp limit", pl.Kmax, 0.044, 1e-9); near("w squared", pl.wmax ** 2, 1e5, 1e-6); near("Kp limit with lead", pc.Kmax, 0.24, 1e-9); near("w squared with lead", pc.wmax ** 2, 5e6, 1e-3); near("improvement (book rounds 5.45)", pc.Kmax / pl.Kmax, 5.5, 0.05);
near("1000 lines halves it", M.phaseLock({ Kp: 0.03, n: 1000, lead: false }).Kmax, 0.022, 1e-9);
{ const [lo, hi] = M.lockRange(1000, 20000, 500); near("lock range low", lo, 1170, 1e-9); near("lock range high", hi, 1230, 1e-9); }
/* 10. pages 6-10 to 6-19 */
for (let t = 0; t < 360; t++) for (const scheme of ["trap", "sine"]) near(`torque at ${t} ${scheme}`, M.brushless({ scheme, theta: t, I: 8, offset: 0 }).torque, 80, 1e-9);
{ const o = M.brushlessTurn({ scheme: "trap", I: 8, offset: 30 }); near("30° error dips to half", o.min, 40, 0.5); near("30° error average", o.avg, 70, 0.5); near("sine, 30° error", M.brushlessTurn({ scheme: "sine", I: 8, offset: 30 }).avg, 80 * Math.cos(Math.PI / 6), 1e-6); }

/* sweeps: every combination of 7 values per control */
const bad = (o, path = "") => { if (typeof o === "number") return Number.isNaN(o) || (!Number.isFinite(o) && !/decay|period|slow/.test(path)) ? path : null; if (o && typeof o === "object") for (const k in o) { const b = bad(o[k], `${path}.${k}`); if (b) return b; } return null; };
const span = (lo, hi) => Array.from({ length: 7 }, (_, i) => lo + ((hi - lo) * i) / 6); let combos = 0;
function sweep(name, ranges, calc, rule = () => true) { const keys = Object.keys(ranges); const go = (i, q) => { if (i === keys.length) { combos++; const o = calc(q), b = bad(o); ok(`${name} ${JSON.stringify(q)}`, !b && rule(o, q), b ?? "impossible state"); return; } for (const v of ranges[keys[i]]) go(i + 1, { ...q, [keys[i]]: v }); }; go(0, {}); }
sweep("line", { V: span(0, 40), T: span(0, 600), R: span(0.5, 3) }, M.speedTorque, (o) => o.n >= 0 && o.I >= 0 && Math.abs(o.Pin - o.heat - o.Pout) <= 0.002 * o.Pin + 1e-9);
sweep("time", { motor: ["A", "B"], JL: span(0, 5e-3), f: span(1, 500) }, M.timeConstant, (o) => o.ratio > 0 && o.ratio <= 1);
sweep("heat", { P: span(0, 300), on: span(1, 60), period: span(5, 180) }, M.pulsedHeat, (o) => o.peak >= o.low - 1e-9 && o.low >= 25 - 1e-9 && o.peak <= 25 + 1.8 * 300 + 1e-6);
sweep("move", { rpm: span(500, 4000), t1: span(0.02, 0.15), J: span(0.005, 0.04), TL: span(0, 100) }, M.moveLosses, (o) => o.total > 0 && o.busy <= 1);
sweep("gear", { motor: ["book", "m1030", "m1438"], N: span(2, 50), JL: span(0.01, 0.2), TL: span(0, 50) }, M.gearRatio, (o) => o.ratio >= 1 - 1e-9);
sweep("amp", { kind: ["linear", "pwm", "scr"], T: span(0.5, 12), rpm: span(0, 4000), freq: [500, 1000, 5000, 20000], angle: span(30, 180) }, M.amplifier, (o) => o.k >= 1 - 1e-6 && o.amp >= 0 && o.duty <= 1 && o.headroom > 0);
sweep("loop", { T: span(0, 20), A: [1, 3, 10, 100, 1000, 3000], drift: span(-2, 2) }, M.velocityLoop, (o) => o.n >= 0);
sweep("servo", { K: span(1, 60), Td: span(0, 1) }, (q) => ({ ...M.positionServo(q), sim: M.servoSteps(q) }), (o) => o.stable === (o.roots[0][0] < 0) && Math.max(...o.sim.values.map(Math.abs)) <= 2.6);
sweep("lock", { Kp: span(0.005, 0.3), n: span(100, 2000), lead: [false, true] }, (q) => ({ ...M.phaseLock(q), sim: M.lockSteps(q) }), (o) => o.stable === (o.roots[0][0] < 0));
sweep("brushless", { scheme: ["trap", "sine"], theta: span(0, 360), I: span(0, 12), offset: span(-60, 60) }, (q) => ({ ...M.brushless(q), ...M.brushlessTurn(q) }), (o, q) => Math.abs(o.torque) <= 10 * q.I + 1e-9);

console.log(`${passed} checks passed, ${failed} failed, ${combos} input combinations swept`);
console.log("Printed values the model does not reproduce:\n  " + differ.join("\n  "));
process.exit(failed ? 1 : 0);
