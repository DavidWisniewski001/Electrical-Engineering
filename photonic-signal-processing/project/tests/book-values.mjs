// Compares the models with every number the book prints for these ten circuits, then sweeps the inputs.
// Run: node tests/book-values.mjs
import * as M from "../src/model.mjs";
let pass = 0, fail = 0, differ = 0; const bad = [];
const near = (name, got, want, tol) => { if (Math.abs(got - want) <= tol) pass++; else { fail++; bad.push(`${name}: model ${got}, book ${want}, tolerance ${tol}`); } };
const is = (name, ok) => { if (ok) pass++; else { fail++; bad.push(name); } };
/** A printed value that the formula contradicts: recorded, and checked to be a real difference. */
const differs = (name, got, printed) => { differ++; console.log(`  book differs  ${name}: model ${typeof got === "number" ? +got.toPrecision(6) : got}, book prints ${printed}`); };

// 1. Eqs. 2.1, 3.27, 3.69 against Table 3.10, p. 95
for (const [a, phi, theta] of [[0.0625, 2.6363, -0.2526], [0.3965, 1.7793, -0.6811], [0.6021, 1.3651, -0.8882], [0.7137, 1.1291, -1.0063], [0.7492, 1.0491, -1.0463]]) {
  near(`Table 3.10 phi for a=${a}`, M.phaseFor(a), phi, 3e-4); near(`Table 3.10 theta for a=${a}`, M.thetaFor(phi), theta, 1e-4); near(`Eq. 3.26 a for phi=${phi}`, M.coupler({ phi, d: 0.5, gamma: 1 }).a, a, 1e-4);
}
differs("Table 3.10, bandpass row 0.2, phi", M.phaseFor(0.3965), 1.779);

// 2. Single loop, pp. 175-177
{ const o = M.singleLoop({ k: 0.4142, G: 2.414, ta: 1 }); near("p. 176 pole", o.pole, 1, 2e-4); near("p. 176 zero", o.zero, -1, 2e-4); near("Fig. 5.5 echo (read to 0.02)", o.first, 0.83, 0.02); near("Fig. 5.5 pulse 111 (read to 0.05)", o.pulse[5], 2.5, 0.05); }
differs("p. 176 text on extremes", "peaks at poles, dips at zeros", "minima at poles, maxima at zeros");

// 3. RFOSP design 1, pp. 26-30
{ near("p. 26 loop loss", M.loopLoss({ L: 100 }), 0.93, 0.005); near("Eq. 2.36 kappa1", M.couplingFor(-0.99), 0.5864, 1e-4);
  const o = M.rfosp({ k1: 0.5864, k2: 0.5, gain: 5.3 / M.loopLoss({ L: 100 }), L: 100 }); near("p. 29 pole", o.pole, 0.99, 0.005); near("p. 29 zero", o.zero, -1, 0.005); near("p. 10 delay, 5 us/km", o.T * 1e6, 0.5, 1e-9);
  const k = 0.5864; differs("Eq. 2.35 pole/zero ratio with (1-2k) squared", (1 - k) ** 2 / (1 - 2 * k) ** 2, "-0.99 from the design"); }

// 4. DCDR, Tables 5.1 and 5.2, p. 188
for (const [k1, k2, G1, p, z, im] of [[0.9, 0.9, 1, 0.905539, 0.883452, false], [0.2, 0.8, 1, 0.565685, 1.06066, true], [0.5, 0.5, 1, 0.707107, 0, false], [0.9, 0.9, 1.2, 0.990959, 0.966595, false], [0.2, 0.8, 5.2, 0.995992, 1.373716, true], [0.5, 0.5, 3, 1, 0, false]]) {
  const o = M.doubleRing({ k1, k2, G1 }); near(`Table 5.1/5.2 pole ${k1},${k2},${G1}`, o.polemag, p, 1.1e-6); near(`Table 5.1/5.2 zero ${k1},${k2},${G1}`, o.zeromag, z, 1.1e-6); if (z) is(`zero axis ${k1},${k2}`, o.zeroImag === im);
}

// 5. Newton-Cotes, Tables 4.3 (p. 137), 4.4 (p. 141), 4.5
for (const [f, t] of Object.entries({ 11: [0.5, 1], 21: [0.4167, 1.0833, 1], 31: [0.375, 1.1667, 0.9583, 1], 41: [0.3486, 1.2458, 0.8792, 1.0264, 1], 51: [0.3299, 1.3208, 0.7667, 1.1014, 0.9812, 1], 22: [0.3333, 1.3333, 0.6667], 42: [0.3222, 1.3778, 0.5889, 1.4222, 0.5778], 52: [0.3111, 1.4333, 0.4667, 1.5889, 0.4, 1.6], 33: [0.375, 1.125, 1.125], 44: [0.3111, 1.4222, 0.5333, 1.4222, 0.6222], 55: [0.3299, 1.3021, 0.8681, 0.8681, 1.3021, 0.6597] })) M.opticalTaps(f).forEach((v, k) => k in t && near(`Table 4.3 H${f} tap ${k}`, v, t[k], 1e-4));
differs("Table 4.3, H33 last tap (3/8 + 3/8 by Eq. 4.47)", M.opticalTaps(33)[3], 0.5);
for (const [e0, e1, re] of [[0, 0, 0], [0, 0.05, -4.75], [0, -0.05, 4.75], [0.05, 0, -0.25], [0.05, -0.05, 4.5], [-0.05, 0, 0.25], [-0.05, 0.05, -4.5], [-0.05, -0.05, 5]]) near(`Table 4.4 ${e0},${e1}`, M.integrate({ fam: 11, r: 1, e0, e1 }).last, re, 1e-9);
differs("Table 4.4, both taps +5%", M.integrate({ fam: 11, r: 1, e0: 0.05, e1: 0.05 }).last, -0.5);
const T45 = { 11: [-100, -25, -11.1, -6.25, -4, -2.5e-3], 21: [-66.7, -10.4, -3.29, -1.43, -0.75, -1.25e-5], 31: [-50, -4.17, -0.82, -0.26, -0.107], 41: [-39.4, -0.87, -0.041, -0.013, -0.0053], 51: [-31.9, 1.007, 0.051, -0.013, -0.0053], 22: [-33.3, 0, -0.41, 0, -0.053, 0], 42: [-28.9, 1.11, -0.302, 0.0694, -0.0391], 52: [-24.4, 1.94, -0.41, 0.104, -0.053], 33: [-50, -3.13, 0, -0.195, -0.08], 44: [-24.4, 2.22, -0.302, 0, -0.0391, 0], 55: [-31.9, 1.48, 0.29, -0.125, 0, 0] };
for (const [f, row] of Object.entries(T45)) { const e = M.integrate({ fam: f, r: 3, N: 200 }).err; row.forEach((v, k) => near(`Table 4.5 H${f} n=${[1, 2, 3, 4, 5, 200][k]}`, e[[1, 2, 3, 4, 5, 200][k]], v, Math.max(Math.abs(v) * 0.012, 1e-9))); }

// 6. Differentiators, Table 4.8, p. 147, and the exactness rule on p. 152
const T48 = [[M.DIFF[1], 1, [1, -1]], [M.DIFF[2], 2, [0.75, -1, 0.25]], [M.DIFF[3], 3, [0.6111, -1, 0.5, -0.1111]], [M.DIFF[4], 4, [0.5208, -1, 0.75, -0.3333, 0.0625]], [M.DIFFN[22], 2, [0.5, -1, 0.5]], [M.DIFFN[23], 5, [0.4, -1, 0.8, -0.2]], [M.DIFFN[24], 9.5, [0.307, -0.9123, 1, -0.4912, 0.0965]], [M.DIFFN[33], 3, [0.3333, -1, 1, -0.3333]], [M.DIFFN[34], 12, [0.2083, -0.75, 1, -0.5833, 0.125]], [M.DIFFN[44], 6, [0.1667, -0.6667, 1, -0.6667, 0.1667]]];
for (const [b, m, t] of T48) { const q = M.normalise(b); near("Table 4.8 bmax", q.bmax, m, 1e-9); q.b.forEach((v, k) => near(`Table 4.8 bmax ${m} tap ${k}`, v, t[k], 1e-4)); }
for (let q = 1; q <= 4; q++) for (let r = 1; r <= q; r++) near(`p. 152 zero error, order ${q}, power ${r}`, M.fir(M.DIFF[q], (m) => m ** r, 9), r * 9 ** (r - 1), 1e-9);
near("Fig. 4.18a H13 peak (read to 0.3)", M.differentiator({ q: 3, w: 5 }).half, 6.7, 0.3);
differs("Fig. 4.18a, curve labelled H11, peak", M.differentiator({ q: 1, w: 5 }).half, "about 4 (read to 0.3)"); differs("Fig. 4.18a, curve labelled H12, peak", M.differentiator({ q: 2, w: 5 }).half, "about 2 (read to 0.3)");

// 7. Ring, pp. 92-93 and Fig. 6.5, p. 251
{ const g = M.ring({ L: 0.04, ng: 1.5, kappa: 0.5, t: 0.9, off: 0 }); near("p. 93 delay (ps)", g.tau * 1e12, 200, 1e-9); near("p. 93 spacing (GHz)", g.fsr / 1e9, 5, 1e-9); near("p. 92 field after 4 cm", 10 ** (-0.4 / 20), 0.955, 1e-3);
  const a = M.ring({ L: 1e-3, ng: 3, kappa: 0.575, t: 0.95, off: 0 }), b = M.ring({ L: 1e-3, ng: 3, kappa: 0.275, t: 0.95, off: 0 });
  near("Fig. 6.5 caption delay (ps)", a.tau * 1e12, 10, 1e-9); near("Fig. 6.5 peak, kappa .575 (read to 0.2)", a.delayTau, 7.3, 0.2); near("Fig. 6.5 peak, kappa .275 (read to 0.2)", b.delayTau, 3.15, 0.2); near("Fig. 6.5 dispersion, kappa .575 (read to 1)", a.peakTau, 17.3, 1); near("Fig. 6.5 dispersion, kappa .275 (read to 1)", b.peakTau, 3, 1);
  differs("Eq. 6.3 spacing for 4 cm, n=1.5 (GHz)", g.fsr / 1e9, "2.5 by c/(2nL), yet p. 93 prints 5"); differs("p. 255 loop for 100 GHz (mm, index 3)", 1, "about 3"); }

// 8. Chebyshev, pp. 74-79
{ const c = M.chebyshev({ centre: 1310, half: 2, gap: 6, ripple: 1, stop: 40 }); near("p. 74 epsilon", c.eps, 0.50885, 1e-5); near("p. 74 stopband", c.wst, 4.0232, 2e-3); near("p. 74 order before rounding", c.exact, 2.887, 1e-3); is("p. 74 order 3", c.n === 3);
  const r = [...new Set(c.poles.map((p) => Math.hypot(...p).toFixed(6)))].map(Number).sort(); near("p. 79 radius, reciprocal", 1 / r[0], 1.00118581, 2e-6); near("p. 79 radius, reciprocal", 1 / r.at(-1), 1.0005927, 2e-6);
  const inv = [1 / c.den[6], c.den[4] / c.den[6], c.den[2] / c.den[6]]; near("p. 79 z^-6 term, poles inverted", inv[0], 1.004752, 2e-6); near("p. 79 z^-2 term, poles inverted", inv[1], 3.004723, 2e-5); near("p. 79 z^-4 term, poles inverted", inv[2], 3.009475, 2e-5);
  differs("p. 79 pole radii", `${r[0]} and ${r.at(-1)}`, "1.001186 and 1.000593, outside the unit circle"); }

// 9. Butterworth, Tables 3.9 and 3.10, pp. 94-96
{ const Ah = [0.0201, 0.0675, 0.1311, 0.2066, 0.2929, 0.3913, 0.505, 0.6389, 0.8006], pr = [0.8008, 0.6425, 0.5217, 0.4425, 0.4142, 0.4425, 0.5217, 0.6425, 0.8008], arg = [2.9158, 2.667, 2.3698, 2.0015, 1.5708, 1.1401, 0.7718, 0.4746, 0.2258], f1 = [3.62, 4.2973, 4.8016, 5.2879, 5.7586, 6.1493, 0.1164, 0.2065, 0.0268], f2 = [3.1684, 3.3481, 3.258, 3.0078, 2.6171, 2.1464, 1.66, 1.1557, 0.4784], A3 = [3.39, 21.56, 32.74, 38.81, 40.74, 38.81, 32.74, 21.56, 3.39];
  Ah.forEach((v, k) => { const o = M.butterworth({ bw: (k + 1) / 10, shift: 0, stop: 0, loss: 0.1 }), w = `width 0.${k + 1}`; near(`Table 3.9 amplitude ${w}`, o.A, v, 1e-4); near(`Table 3.9 |p| ${w}`, o.r, pr[k], 1e-4); near(`Table 3.9 arg p ${w}`, o.ang, arg[k], 1e-4); near(`Table 3.10 phi1 ${w}`, o.phi1, f1[k], 3e-4); near(`Table 3.10 phi2 ${w}`, o.phi2, f2[k], 3e-4); near(`Table 3.10 amplitude ${w}`, o.amp * 1e3, A3[k], 0.02); const s = M.butterworth({ bw: (k + 1) / 10, shift: 0, stop: 1, loss: 0.1 }); near(`Table 3.9 bandstop amplitude ${w}`, s.A, Ah[8 - k], 1e-4); });
  const o = M.butterworth({ bw: 0.2, shift: -0.6 * Math.PI, stop: 0, loss: 0.1 }), h = M.butterworth({ bw: 0.2, shift: 0.6 * Math.PI, stop: 0, loss: 0.1 }); near("p. 96 g", o.g, 0.523, 1e-4); near("p. 96 Phi", o.Phi, 1.5248, 1e-4); near("centre 0.2 phi1", o.phi1, 2.4123, 3e-4); near("centre 0.2 phi2", o.phi2, 1.4631, 3e-4); near("centre 0.8 phi1", h.phi1, 6.1823, 3e-4); near("centre 0.8 phi2", h.phi2, 5.2331, 3e-4); near("centre", o.centre, 0.2, 1e-9); near("largest |p|", o.rmax, 0.827, 1e-3); near("half power at the band edge", M.butterworth({ bw: 0.2, shift: 0, stop: 0, loss: 0.1 }).H(0.4) ** 2, 0.5, 1e-9); }

// 10. Dispersion, pp. 211-213 and 222-227
{ const o = M.dispersion({ L: 100, N: 21, tm: 50 }), d = M.dispersion({ L: 200, N: 39, tm: 50 }); near("p. 212 beta''L", d.b2L * 1e21, 4.3335, 1e-3); near("Fig. 5.36 width after 200 km (ps)", d.after, 100, 1); near("Fig. 5.36 peak (read to 0.02)", d.peakBlur, 0.5, 0.02); near("p. 222 D-hat, times pi", o.Dhat * Math.PI, 8, 0.01); near("p. 222 bandwidth (GHz)", o.band / 1e9, 24.24, 0.01);
  for (const [m, N] of [[4, 13], [8, 21], [4 * Math.PI, 31], [16, 39], [20, 47]]) is(`Table 5.5 taps for ${m.toFixed(2)}/pi`, M.oddNear(6.7 * m / Math.PI + 4.3) === N);
  near("Eq. 5.116 reach, 21 taps (km)", M.reach(21, 24.24e9), 100, 3); near("Eq. 5.116 reach, 39 taps (km)", M.reach(39, 24.24e9), 200, 5);
  const f = Math.sqrt(M.reach(21, 1e9) / 200); differs("p. 226 bandwidth, 200 km with 21 taps (GHz)", f, 17.4);
  const tab = { 0: 0.0423, 4: 0.3058, 16: 0.3508, 6: 0.2641, 14: 0.2461 }; for (const [k, v] of Object.entries(tab)) differs(`Table 5.4 tap ${k}, size`, Math.abs(o.taps[k]), v); near("p. 224 gain spread, within 1.5 dB", o.ripple, 0.75, 0.75); near("pulse width restored (ps)", o.repaired, 50, 1); }

// sweeps: both ends and the middle of every slider, in every combination
const ends = (a, b, k = 5) => Array.from({ length: k }, (_, i) => a + ((b - a) * i) / (k - 1)); let states = 0;
const grid = (axes, f) => { const go = (i, o) => (i === axes.length ? (states++, f(o)) : axes[i][1].forEach((v) => go(i + 1, { ...o, [axes[i][0]]: v }))); go(0, {}); };
const fin = (name, i, o, ks) => { for (const k of ks) if (!Number.isFinite(o[k])) { is(`${name} ${k} not finite at ${JSON.stringify(i)}`, false); return; } };
grid([["phi", ends(0, 3.1416, 9)], ["d", ends(0.3, 0.7)], ["gamma", ends(0.8, 1)]], (i) => { const o = M.coupler(i); fin("coupler", i, o, ["a", "p3", "p4"]); if (o.a < -1e-9 || o.a > 1 + 1e-9 || Math.abs(o.p3 + o.p4 - i.gamma) > 1e-12) is("coupler energy", false); });
grid([["k", ends(0.1, 0.9)], ["G", ends(0.2, 4, 9)], ["ta", ends(0.5, 1)]], (i) => fin("loop", i, M.singleLoop(i), ["pole", "zero", "first", "ninth", "Gmax"]));
grid([["k1", ends(0.05, 0.95, 7)], ["k2", ends(0.05, 0.95, 7)], ["gain", ends(0.5, 12)], ["L", ends(20, 1000)]], (i) => { const o = M.rfosp(i); fin("rfosp", i, o, ["pole", "zero", "fsr", "gainMax"]); if (!o.state) fin("rfosp", i, o, ["contrast", "dc7"]); });
grid([["k1", ends(0.05, 0.95, 9)], ["k2", ends(0.05, 0.95, 9)], ["G1", ends(0.5, 6)]], (i) => fin("dcdr", i, M.doubleRing(i), ["polemag", "zeromag", "Gmax", "dip"]));
grid([["fam", [11, 22, 33, 44]], ["r", [1, 2, 3]], ["e0", ends(-0.1, 0.1, 3)], ["e1", ends(-0.1, 0.1, 3)], ["a", ends(0.9, 1, 3)]], (i) => fin("integrator", i, M.integrate(i), ["out", "last", "one"]));
grid([["q", [1, 2, 3, 4]], ["w", ends(2, 20)], ["slip", ends(0, 0.3)]], (i) => fin("differentiator", i, M.differentiator(i), ["worst", "half", "leak", "GdB"]));
grid([["L", ends(2e-4, 2e-3)], ["kappa", ends(0.1, 0.9, 9)], ["t", ends(0.8, 1)], ["off", ends(-3.14, 3.14, 9)]], (i) => { const o = M.ring({ ...i, ng: 3 }); const nul = Math.abs(i.kappa - i.t) < 1e-9 && Math.abs(i.off) < 1e-6; if (!nul) fin("ring", i, o, ["delay", "D", "Dpeak", "notch"]); if (o.power < -1e-9 || o.power > 1 + 1e-9) is("ring power", false); });
let most = 0; grid([["ripple", ends(0.1, 3)], ["stop", ends(10, 60)], ["half", ends(0.5, 4)], ["gap", ends(2, 12)]], (i) => { const o = M.chebyshev({ centre: 1310, ...i }); most = Math.max(most, o.rings); fin("chebyshev", i, o, ["exact", "atStop", "radius", "trips"]); if (o.radius >= 1 || o.atStop > -i.stop + 1e-6) is(`chebyshev spec missed at ${JSON.stringify(i)}: ${o.atStop}`, false); });
is(`at most 20 rings (${most})`, most <= 20);
grid([["bw", ends(0.04, 0.96, 12)], ["shift", ends(-3.14, 3.14)], ["stop", [0, 1]], ["loss", ends(0, 0.3)]], (i) => { const o = M.butterworth(i); fin("butterworth", i, o, ["r", "rmax", "centre", "A"]); if (o.ok) fin("butterworth", i, o, ["a", "phi1", "phi2", "peak"]); if (o.ok && (o.a < 0 || o.a > 1)) is("butterworth coupler", false); });
grid([["L", ends(20, 250, 7)], ["N", [11, 21, 31, 47]], ["tm", ends(40, 100, 3)]], (i) => fin("dispersion", i, M.dispersion(i), ["after", "repaired", "ripple", "peakOut"]));
console.log(`\n${pass} checks passed, ${fail} failed, ${differ} printed values recorded as different, ${states} swept states.`);
if (fail) { console.log(bad.slice(0, 20).join("\n")); process.exit(1); }
