import { readFileSync } from "node:fs";
const M = new Function(readFileSync(new URL("../src/model.js", import.meta.url), "utf8") + ";return M")();
let bad = 0; const near = (name, got, want, tol) => { const ok = Math.abs(got - want) <= tol; if (!ok) bad++; console.log(ok ? "ok  " : "FAIL", name, got, "book", want); };
let r = M.phasor({ A1: 1.7, p1: 70, A2: 1.9, p2: 200, f: 10 });
near("2-6.3 A", r.A, 1.5322, 5e-5); near("phi", r.phi, 141.79, .006); near("re", r.re, -1.204, 5e-4); near("im", r.im, .9477, 1e-4); near("tm ms", r.tm, -39.4, .05); near("T", r.T, 100, 0);
for (const [a, p, w] of [[1.7, 70, -19.4], [1.9, 200 - 0, -55.6]]) near("tm part", -p / 360 * 100, w, .05);
r = M.beat({ fc: 200, fd: 20, A: 1, B: 1 }); near("3-2.2 null gap", r.gap, 25, 0); near("f1", r.f1, 180, 0); near("f2", r.f2, 220, 0);
r = M.beat({ fc: 200, fd: 9, A: 1, B: 1 }); near("Ex 3-3 gap", r.gap, 55.6, .05);
for (let t = 0; t < .05; t += .0013) { const s = { fc: 200, fd: 20, A: 1, B: 1 }; if (Math.abs(M.beatX(s, t) - 2 * Math.cos(2 * Math.PI * 20 * t) * Math.cos(2 * Math.PI * 200 * t)) > 1e-9) bad++;
  const q = { fc: 200, fd: 20, A: 1, B: -1 }; if (Math.abs(M.beatX(q, t) - 2 * Math.sin(2 * Math.PI * 20 * t) * Math.sin(2 * Math.PI * 200 * t)) > 1e-9) { bad++; console.log("FAIL P-3.7c"); } }
r = M.strobe({ fm: 750, fs: 806 }); near("4-5 true", r.trueStep, -335, .05); near("seen", r.seen, 25, .05); console.log("rpm", r.rpm);
for (const fs of [805.97, 388.49, 255.92, 190.81]) near("4.25 " + fs, M.strobe({ fm: 750, fs }).seen, 25, .03);
for (const fs of [750, 375, 250, 187.5, 150, 125]) near("still " + fs, M.strobe({ fm: 750, fs }).seen, 0, 1e-9);
near("9x", M.strobe({ fm: 750, fs: 6750 }).seen, -40, 1e-9);
r = M.strobe({ fm: 13, fs: 15 }); near("P-4.23 step (own calc)", r.seen, 48, 1e-9); near("P-4.23 rev/s", r.rpm, 2, 1e-9);
r = M.fir({ input: "tri", b0: 2, b1: 2, b2: 2, n: 4 }); [2 / 3, 2, 4, 14 / 3, 4, 2, 2 / 3, 0, 0].forEach((w, n) => near("5.3 y" + n, r.all[n], w, 1e-12));
r = M.resp({ f: 25, L: 11, fs: 1000 }); near("6-8.1 |H25|", r.mag, .8811, 5e-5); near("phase", r.phase, -45, 1e-6);
r = M.resp({ f: 250, L: 11, fs: 1000 }); near("|H250|", r.mag, .0909, 5e-5); near("phase", r.phase, -90, 1e-6);
near("Ex 6-11 L5", M.resp({ f: 100, L: 5, fs: 1000 }).mag, .6472, 5e-5); near("Ex 6-11 L4", M.resp({ f: 100, L: 4, fs: 1000 }).mag, .7694, 5e-5);
near("P-6.16c null (own calc)", M.resp({ f: 400, L: 5, fs: 2000 }).mag, 0, 1e-9);
for (const [win, m, wp, ws, tw] of [["rect", 24, .3646, .4383, .0737], ["rect", 48, .3824, .4192, .0368], ["rect", 96, .3909, .41, .0191], ["hamming", 24, .2596, .5361, .2765], ["hamming", 48, .3308, .4687, .1379], ["hamming", 96, .366, .434, .068]]) { r = M.lpf({ win, M: m, wc: .4 }); const n = "Ex 7-7 " + win + m; near(n + " wp", r.wp, wp, 1.6e-3); near(n + " ws", r.ws, ws, 1.6e-3); near(n + " tw", r.tw, tw, 2.6e-3); if (m === 24) console.log("   ripples", r.dp, r.ds, "book", win === "rect" ? ".104 .077" : ".003 .0033"); }
{ const D = (o) => M.dft({ win: "hann", L: 301, gap: .027, A2: 1.5, ...o }); near("8-22 L301 peaks", D({}).peaks, 2, 0); near("L75 peaks", D({ L: 75 }).peaks, 1, 0); near(".6/.7 spacing L75", D({ L: 75, gap: .1 }).peaks, 2, 0); near("Hann 40 lobe", M.dft({ win: "hann", L: 40, gap: .1, A2: 1 }).lobe, .2, .01); near("Hann peak 20.5", D({ L: 40 }).sum, 20.5, 0);
  const X = Array.from({ length: 80 }, (_, k) => { let a = 0, b = 0; for (let n = 0; n < 32; n++) { const x = 1 + 7 * Math.cos(.2 * Math.PI * n); a += x * Math.cos(Math.PI * k * n / 40); b += x * Math.sin(Math.PI * k * n / 40); } return Math.hypot(a, b); }), mx = Math.max(...X); near("P-8.10 k (own calc)", X.findIndex((v) => v > mx - 1e-6), 8, 0); console.log("   max", mx, X[72]); }
r = M.zeros({ th: 45, r: 1, w: 45 }); near("9.32 b1", r.b1, -1.41421, 1e-5); near("b2", r.b2, 1, 0); near("null", r.gain, 0, 0);
for (const q of [{ th: 45, r: 1, w: 90 }, { th: 100, r: .7, w: 33 }]) { r = M.zeros(q); near("gain = d1 d2", r.gain, r.d1 * r.d2, 1e-12); }
r = M.poles({ r: .5, th: 60 }); near("10-18 a1", r.a1, .5, 1e-12); near("a2", r.a2, -.25, 0); r.h.forEach((h, n) => near("10.73 h" + n, h, 2 / Math.sqrt(3) * .5 ** n * Math.cos(Math.PI * n / 3 - Math.PI / 6), 1e-12));
r = M.poles({ r: .9, th: 60 }); near("Ex 10-19 |H(pi/3)|", r.H(60) * Math.hypot(1.5, Math.sqrt(3) / 2), 10.522, 1e-3);
r = M.poles({ r: 1, th: 90 }); r.h.slice(0, 9).forEach((h, n) => near("10.71 h" + n, h, Math.cos(Math.PI / 2 * n), 1e-12));
// range ends
const fin = (o) => Object.entries(o).forEach(([key, v]) => { if (typeof v === "number" && !Number.isFinite(v)) { bad++; console.log("NONFINITE", key, v); } });
for (const A1 of [0, 2]) for (const A2 of [0, 2]) for (const p1 of [-180, 0, 200, 360]) for (const p2 of [-180, 180, 360]) for (const f of [2, 20]) fin(M.phasor({ A1, p1, A2, p2, f }));
for (const fc of [100, 300]) for (const fd of [0, 40]) for (const A of [0, 1.5]) for (const B of [-1.5, 0, 1.5]) { const s = { fc, fd, A, B }; fin(M.beat(s)); if (!Number.isFinite(M.beatEnv(s, .013))) bad++; }
for (const fm of [0, 1500]) for (const fs of [100, 7000]) fin(M.strobe({ fm, fs }));
for (const f of [0, 1000]) for (const L of [1, 16]) for (const fs of [400, 2000]) fin(M.resp({ f, L, fs }));
for (const win of ["rect", "hamming"]) for (const m of [4, 6, 10, 96]) for (const wc of [.1, .5, .9]) { r = M.lpf({ win, M: m, wc }); fin(r); if (r.tw === null || r.tw <= 0) console.log("   note", win, m, wc, r.wp, r.ws); }
for (const win of ["rect", "hann"]) for (const L of [25, 401]) for (const gap of [.01, .1]) for (const A2 of [.5, 2]) fin(M.dft({ win, L, gap, A2 }));
for (const th of [0, 180]) for (const q of [0, 1, 1.2]) for (const w of [0, 180]) fin(M.zeros({ th, r: q, w }));
for (const th of [0, 90, 180]) for (const q of [0, .99, 1, 1.1]) fin(M.poles({ r: q, th }));
console.log(bad ? "FAILED " + bad : "ALL PASS"); process.exit(bad ? 1 : 0);
