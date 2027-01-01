// Compares the model with the numbers printed in the book, then sweeps every input. Run: node tests/book-values.mjs
import * as M from "../src/model.mjs";
import { PROBLEMS } from "../src/config.mjs";
let pass = 0, fail = 0;
const ok = (name, good, note = "") => { good ? pass++ : fail++; if (!good || process.argv.includes("-v")) console.log(good ? "ok  " : "FAIL", name, note); };
const near = (name, got, want, tol) => ok(name, Math.abs(got - want) <= tol, `model ${got}, book ${want}`);
const D = Object.fromEntries(PROBLEMS.map((p) => [p.id, p.start]));

// p. 370, Figure 6.29: Out1 = (A AND B) OR C, Out2 = NOT Out1; order of Figure 6.30
for (let i = 0; i < 8; i++) { const A = i >> 2, B = (i >> 1) & 1, C = i & 1, r = M.lut({ A, B, C, op1: "AND", op2: "OR" }); ok(`6.29 row ${i}`, r.out1 === ((A && B) || C ? 1 : 0) && r.out2 === 1 - r.out1); }
ok("p. 30 five transistors per cell", M.lut(D.lut).transistors === 40);
ok("two product terms for AB + C", M.lut(D.lut).terms === 2);
// pp. 598-601
let d = M.divider(D.divider);
ok("8.55 terminal count", d.word === "1100001101001111", d.word);
near("p. 598 divided clock, Hz", d.tickHz, 1000, 1e-9); near("p. 599 cycle, ms", d.cycleMs, 20, 1e-9); ok("8.55 Divider is 16 bits", d.bits === 16);
// pp. 435-440
let u = M.uart({ byte: 0xfd, error: 0, first: 24, stops: 2 });
ok("p. 435 sample counts 24, 40 ... 136", u.samples.map((s) => Math.floor(s.t)).join() === "24,40,56,72,88,104,120,136");
ok("6.86 test bench byte 11111101", u.value === 0xfd && u.second === 1);
ok("6.86 test bench byte 11111111", M.uart({ byte: 0xff, error: 0, first: 24, stops: 2 }).value === 0xff);
// Table 2.3, p. 83: limits used as printed; pull-up p. 85
ok("p. 85 TTL cannot drive 74HC directly", M.levels({ driver: "74LS", receiver: "74HC", pull: 0, noise: 0 }).highOk === 0);
ok("p. 85 with the pull-up it can", M.levels({ driver: "74LS", receiver: "74HC", pull: 1, noise: 0 }).highOk === 1);
for (const r of ["74HCT", "74ACT"]) ok(`p. 85 TTL drives ${r}`, M.levels({ driver: "74LS", receiver: r, pull: 0, noise: 0 }).highOk === 1);
for (const r of ["74HC", "74AC", "4000B", "74HCT", "74ACT"]) { const v = M.levels({ driver: r, receiver: "74LS", pull: 0, noise: 0 }); ok(`p. 86 ${r} drives TTL`, v.highOk && v.lowOk); }
// p. 136
near("p. 136 track, ohm", M.track(D.track).ohms, 0.393, 0.0005);
// pp. 549-554
near("p. 549 8 bits, mV", M.vlsb(8, 5) * 1e3, 19.53, 0.005); near("p. 549 16 bits, uV", M.vlsb(16, 5) * 1e6, 76.29, 0.005); near("p. 550 3 bits, V", M.vlsb(3, 5), 0.625, 1e-12);
near("p. 554 SNR 8", M.snr(8), 49.92, 1e-9); near("p. 554 SNR 16", M.snr(16), 98.08, 1e-9);
const c = M.dac(D.dac);
[0, 0.625, 1.25, 1.875, 2.5, 3.125, 3.75, 4.375].forEach((v, i) => near(`Table 8.2 code ${i}`, c.ideal[i], v, 1e-12));
[0.05, 0.3125, 1.25, 1.875, 2.7, 3, 4, 4.34].forEach((v, i) => near(`Table 8.3 code ${i}`, c.actual[i], v, 1e-12));
ok("Table 8.3 device never steps down", c.mono === 1);
// Table 8.9, p. 570: each printed transition point gives its code, and just below gives the one before
[[0.3125, 1], [0.9375, 2], [1.5625, 3], [2.1875, 4], [3.4375, 6], [4.0625, 7]].forEach(([v, k]) => ok(`Table 8.9 at ${v}`, M.adc({ vin: v, bits: 3, step: 3 }).code === k && M.adc({ vin: v - 1e-4, bits: 3, step: 3 }).code === k - 1));
ok("Table 8.9 ends", M.adc({ vin: 0, bits: 3, step: 3 }).code === 0 && M.adc({ vin: 5, bits: 3, step: 3 }).code === 7);
ok("p. 575 flash needs 2^n - 1 comparators", M.adc({ vin: 1, bits: 3, step: 3 }).comparators === 7);
ok("p. 577 limit 24 kHz at 48 kHz", M.alias(24, 48) === 24 && M.alias(30, 48) === 18);
// pp. 663-671
const p = M.pi(D.pi); near("10.14 integrator gain", p.gain, 0.04, 1e-12);
const y = (t) => p.pts[Math.round(t * 100)].y;
[[0.5, -0.93], [1, -0.98], [2.7, 0.67], [3, 0.87], [3.5, 0.965], [4, 0.995]].forEach(([t, v]) => near(`Figure 10.12 read at ${t} s`, y(t), v, 0.03));
ok("p. 666 overdamped", p.over === 0); ok("p. 662 no steady error with I", Math.abs(p.left) < 0.005);
near("p. 662 steady error with P only (1/(1+Kp))", M.pi({ ...D.pi, ki: 0 }).left, 1 / 3, 1e-6);
{ let worst = 0; for (const q of p.pts) if (q.t > 2.5) { const t = q.t - 2.5, s = Math.sqrt(9 - 3.2), s1 = (-3 + s) / 0.2, s2 = (-3 - s) / 0.2, r1 = (20 * (s1 + 4)) / (s1 * (s1 - s2)), r2 = (20 * (s2 + 4)) / (s2 * (s2 - s1)); worst = Math.max(worst, Math.abs(q.y - (-1 + 2 * (1 + r1 * Math.exp(s1 * t) + r2 * Math.exp(s2 * t))))); } ok("sampled model within 0.08 V of the continuous loop", worst < 0.08, worst.toFixed(4)); console.log("  PI: sampled against continuous, worst gap", worst.toFixed(4), "V"); }
// pp. 687-702
near("p. 687 rate, kHz", M.outRate(10, 5), 2, 1e-12);
{ const w = M.cic({ m: 5, density: 0.6, word: 16, mode: "wrap", sample: 24 }), s = M.cic({ m: 5, density: 0.6, word: 16, mode: "saturate", sample: 24 }); ok("CIC gain M^3", w.full === 125); ok("wrapping stays exact although the integrators overflow", w.worst === 0 && w.hit > 0); ok("saturating does not", s.worst > 0 && s.hit === w.hit, `first overflow at input ${s.hit}`); }
for (let m = 2; m <= 40; m++) for (const word of [6, 8, 12, 16, 20]) { const r = M.cic({ m, density: 1, word, mode: "wrap", sample: 24 }); ok(`word length rule M=${m} W=${word}`, (r.worst === 0) === (r.enough === 1), `need ${r.need}`); }
// p. 627
ok("12 single stuck-at faults", M.FAULTS.length === 12);
ok("smallest full test has 4 vectors", M.smallestSet().every((s) => s.n === 4), JSON.stringify(M.smallestSet()));
near("Exercise 8.10 (no printed answer), W", M.heat(125, 30, 0.8, 1.8), 95 / 2.6, 1e-12);

// Places where the book disagrees with itself: assert the difference is real
console.log("\nDifferences from the book:");
const diff = (text, real) => { ok(text, real); console.log("  -", text); };
diff(`p. 136 calls 17.5 um 1 oz; Table 3.1 gives 1 oz as 35 um, which halves the answer to ${M.track({ ...D.track, thick: 35 }).ohms.toFixed(3)} ohm`, M.track({ ...D.track, thick: 35 }).ohms < 0.2);
diff("Table 8.3 prints 4.35 V as the ideal output of code 7; Table 8.2 and the formula give 4.375 V", c.ideal[7] === 4.375);
diff("Table 8.9 prints 2.8175 V for the 5th transition; 4.5 x 0.625 is 2.8125 V", M.adc({ vin: 2.8125, bits: 3, step: 3 }).code === 5 && M.adc({ vin: 2.8124, bits: 3, step: 3 }).code === 4);
diff(`p. 438 step 11 says DR stays high for 4 clocks; the code in Figure 6.85 gives ${u.drWidth}`, u.drWidth === 2);
diff("the receiver of Figure 6.85 loses a second byte that follows after one stop bit", M.uart({ byte: 0xfd, error: 0, first: 24, stops: 1 }).second === 0);
diff("pp. 698-702 prevent integrator overflow by limiting or saturating; the CIC needs neither, and saturating breaks it", M.cic({ m: 5, density: 0.6, word: 16, mode: "wrap", sample: 24 }).worst === 0 && M.cic({ m: 5, density: 0.6, word: 16, mode: "saturate", sample: 24 }).wrong > 0);

// Sweep: every input across its whole range with the others at the start, then all pairs of extremes and random points
let runs = 0;
const finite = (v, path) => { if (typeof v === "number") { if (!Number.isFinite(v)) throw new Error(path + " = " + v); } else if (Array.isArray(v)) v.forEach((x, i) => finite(x, `${path}[${i}]`)); else if (v && typeof v === "object") for (const k in v) finite(v[k], path + "." + k); };
const sane = { lut: (o) => o.terms >= 0 && o.terms <= 4, divider: (o) => o.period > 0 && o.bits >= 11 && o.bits <= 17, uart: (o) => o.samples.length === 8 && o.value <= 255 && o.right === (o.wrong ? 0 : 1), levels: (o) => o.voh > o.vol, track: (o) => o.ohms > 0 && o.drop >= 0 && (o.left === null || o.left >= 0), dac: (o) => o.lsb > 0, adc: (o, i) => o.code >= 0 && o.code < 2 ** i.bits && Math.abs(o.err) <= o.lsb * 1000 + 1e-6, pi: (o) => o.pts.every((q) => Math.abs(q.y) < 200) && o.pts.length > 1 && (o.settle === null || o.settle >= 0), cic: (o, i) => Math.abs(o.y) <= 2 ** (i.word - 1) && o.regs.every((r) => Math.abs(r) <= 1), testing: (o) => o.found >= 0 && o.found <= 12 };
const values = (c, n) => (c.options ? c.options.map((o) => (o.value ?? o)) : c.type === "set" ? Array.from({ length: 256 }, (_, i) => i) : Array.from({ length: Math.min(n, Math.round((c.max - c.min) / c.step) + 1) }, (_, i, ) => { const steps = Math.round((c.max - c.min) / c.step), k = steps < n ? i : Math.round((i / (n - 1)) * steps); return +(c.min + k * c.step).toFixed(6); }));
for (const q of PROBLEMS) {
  const tryOne = (input) => { runs++; const o = M[q.id](input); try { finite(o, q.id); } catch (e) { ok("finite " + e.message, false, JSON.stringify(input)); } if (!sane[q.id](o, input)) ok("sane " + q.id, false, JSON.stringify(input)); };
  for (const c of q.controls) for (const v of values(c, 400)) tryOne({ ...q.start, [c.key]: v });
  let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let k = 0; k < 1500; k++) tryOne(Object.fromEntries(q.controls.map((c) => { const l = values(c, k % 2 ? 2 : 60); return [c.key, l[Math.floor(rnd() * l.length)]]; })));
}
console.log(`\n${pass} checks passed, ${fail} failed; ${runs} input combinations swept.`);
process.exit(fail ? 1 : 0);
