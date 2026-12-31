/* Models for Chapters 3 to 10. Same rules as model.js: inputs in, all outputs out. */
Object.assign(M, (() => {
  const R = Math.PI / 180, q = Math.sqrt, sum = (a, f) => a.reduce((s, x) => s + f(x), 0);
  /* complex numbers as [re, im] */
  const C = { add: (a, b) => [a[0] + b[0], a[1] + b[1]], sub: (a, b) => [a[0] - b[0], a[1] - b[1]], mul: (a, b) => [a[0] * b[0] - a[1] * b[1], a[0] * b[1] + a[1] * b[0]], abs: (a) => Math.hypot(a[0], a[1]), ang: (a) => Math.atan2(a[1], a[0]) / R,
    inv: (a) => { const d = a[0] ** 2 + a[1] ** 2; return [a[0] / d, -a[1] / d]; }, k: (s, a) => [s * a[0], s * a[1]], pol: (m, d) => [m * Math.cos(d * R), m * Math.sin(d * R)],
    sqrt: (a) => { const m = q(Math.hypot(a[0], a[1])), t = Math.atan2(a[1], a[0]) / 2; return [m * Math.cos(t), m * Math.sin(t)]; }, cosh: (a) => [Math.cosh(a[0]) * Math.cos(a[1]), Math.sinh(a[0]) * Math.sin(a[1])], sinh: (a) => [Math.sinh(a[0]) * Math.cos(a[1]), Math.cosh(a[0]) * Math.sin(a[1])] };
  C.div = (a, b) => C.mul(a, C.inv(b)); C.par = (...z) => C.inv(z.map(C.inv).reduce(C.add));

  /* 3. Single-phase centre-tap controlled rectifier, 220 V. Examples 3.1 to 3.4 */
  const VM = 220 * Math.SQRT2;
  const rectAt = (deg, { al, ld }) => { const x = ((deg % 360) + 360) % 360; if (ld === "big") return x >= al && x < al + 180 ? 1 : -1; const y = x % 180; return y < al ? 0 : Math.sin(x * R); };
  const rectAB = (h, { al, ld }) => { /* cosine and sine coefficients, per unit of the peak current */
    if (!(h % 2)) return [0, 0]; const a = al * R, pi = Math.PI;
    if (ld === "big") return [-4 / (pi * h) * Math.sin(h * a), 4 / (pi * h) * Math.cos(h * a)];
    if (h === 1) return [-(Math.sin(a) ** 2) / pi, (2 / pi) * ((pi - a) / 2 + Math.sin(2 * a) / 4)];
    const F = (x) => (Math.cos((h - 1) * x) / (h - 1) - Math.cos((h + 1) * x) / (h + 1)) / 2, S = (x) => (Math.sin((h - 1) * x) / (h - 1) - Math.sin((h + 1) * x) / (h + 1)) / 2;
    return [2 / pi * (F(pi) - F(a)), 2 / pi * (S(pi) - S(a))];
  };
  const recti = (s) => {
    const a = s.al * R, big = s.ld === "big", rms = big ? 1 : q(((Math.PI - a) / 2 + Math.sin(2 * a) / 4) / Math.PI), [A, B] = rectAB(1, s), i1 = Math.hypot(A, B) / Math.SQRT2, lag = Math.atan2(-A, B) / R;
    return { vo: big ? 2 * VM / Math.PI * Math.cos(a) : VM / Math.PI * (1 + Math.cos(a)), rms, i1, thd: q(Math.max(0, (rms / i1) ** 2 - 1)) * 100, lag, dpf: Math.cos(lag * R), pf: i1 / rms * Math.cos(lag * R) };
  };

  /* 3. n six-pulse bridges in parallel, bridge k shifted by k*s degrees. Bridge 1 may carry a different share */
  const six = (h) => h === 1 || h % 6 === 1 || h % 6 === 5;
  const pulseH = (h, { n, sh, un }) => { /* phasor of harmonic h on the primary, per unit of total fundamental, and one entry per bridge */
    const w = Array.from({ length: n }, (_, k) => (k ? 1 : 1 + un / 100)), W = w.reduce((a, b) => a + b, 0), m = h % 6 === 1 ? h - 1 : h + 1, sg = [1, 11, 13, 23, 25, 35, 37, 47, 49].includes(h) ? 1 : -1;
    const each = w.map((x, k) => C.pol(sg * x / W / h, -m * k * sh)); return { each, tot: each.reduce(C.add) };
  };
  const PH = Array.from({ length: 49 }, (_, i) => i + 1).filter(six);
  const pulse = (s) => { const I = PH.map((h) => [h, C.abs(pulseH(h, s).tot) * 100]), g = (h) => I.find((x) => x[0] === h)[1], f = I.slice(1).find((x) => x[1] > 0.02 * 100 / x[0]); return { I, i5: g(5), i7: g(7), i11: g(11), i13: g(13), thd: q(sum(I.slice(1), (x) => x[1] ** 2)), first: f ? f[0] : Infinity, ideal: 60 / s.n }; };
  const pulseAt = (deg, s) => sum(PH, (h) => { const t = pulseH(h, s).tot; return t[0] * Math.sin(h * deg * R) + t[1] * Math.cos(h * deg * R); });

  /* 4. Capacitor on the 20 kV bus behind 110/20 kV, 31.5 MVA, 0.3 + j13.997 %. Base 100 MVA. Examples 4.1, 4.2 */
  const net20 = (scc, xr) => { const z = 100 / scc, a = Math.atan(xr); return [z * Math.cos(a) + 0.003 * 100 / 31.5, z * Math.sin(a) + 0.13997 * 100 / 31.5]; };
  const amp = ({ scc, xr, qc, h }) => { const [r, x] = net20(scc, xr), xc = 100 / qc, hr = q(xc / x); return { r, x, xc, hr, zc: q(x * xc), xr20: x / r, sc20: 100 / x, af: hr * x / r, gain: ampAt(h, { scc, xr, qc }) }; };
  const ampAt = (h, { scc, xr, qc }) => { const [r, x] = net20(scc, xr), xc = 100 / qc; return (xc / h) / Math.hypot(r, h * x - xc / h); };

  /* 4. Synchronous generator, 4 poles, 50 Hz, 160 turns per phase, 0.06 Wb per pole. Examples 4.3, 4.4 */
  const GH = [1, 3, 5, 7];
  const genK = (h, { be, nq }) => { const a = 60 / nq, kd = nq === 1 ? 1 : Math.sin(nq * a * h / 2 * R) / (nq * Math.sin(a * h / 2 * R)), kp = Math.sin(be * h / 2 * R); return { kd, kp, kw: kd * kp }; };
  const gen = (s) => {
    const A = { 1: 100, 3: s.a3, 5: s.a5, 7: s.a7 }, E = GH.map((h) => 4.44 * 50 * 160 * 0.06 * A[h] / 100 * genK(h, s).kw), k = GH.map((h) => genK(h, s).kw);
    const e2 = sum(E, (x) => x * x), l2 = 3 * (e2 - E[1] ** 2);
    return { E, k1: k[0], k3: k[1], k5: k[2], k7: k[3], eph: q(e2) / 1000, el: q(l2) / 1000, thd: q(e2 / E[0] ** 2 - 1) * 100, thl: q(Math.max(0, l2 / (3 * E[0] ** 2) - 1)) * 100 };
  };
  const genAt = (deg, s) => { const E = gen(s).E; return sum(GH, (h) => { const i = GH.indexOf(h); return E[i] / E[0] * Math.sin(h * deg * R); }); };

  /* 5. Transformer K-factor, 3 MVA, 11/0.69 kV. Example 5.1 */
  const KT = { 17: 3, 19: 2, 23: 1, 25: 0.9 };
  const kspec = (s) => [[1, 100], [5, s.i5], [7, s.i7], [11, s.i11], [13, s.i13], ...[17, 19, 23, 25].map((h) => [h, KT[h] * s.hi])];
  const kfac = (s) => { const I = kspec(s), t2 = sum(I.slice(1), ([, i]) => i * i) / 1e4, k = sum(I, ([h, i]) => (h * i / 100) ** 2), kn = k / (1 + t2), d = Math.min(1, 1.15 / (1 + 0.15 * kn)); return { I, thd: q(t2) * 100, k, kn, d: d * 100, amax: d * 2510, amps: s.ld / 100 * 2510, over: s.ld / (d * 100), heat: (s.ld / 100) ** 2 * (1 + 0.15 * kn) / 1.15 }; };

  /* 5. Series-tuned and second-order damped filters at 33 kV. Examples 5.2 to 5.7 */
  const tuned = ({ qc, hn, qf, scc }) => { const xc = 33 * 33 / qc, xl = xc / hn ** 2, xn = q(xc * xl), xs = 33 * 33 / scc; return { xc, xl, xn, r: xn / qf, xs, h0: q(xc / xs), hp: q(xc / (xl + xs)), qfil: hn ** 2 / (hn ** 2 - 1) * qc }; };
  const zTuned = (h, s) => { const t = tuned(s); return [t.r, h * t.xl - t.xc / h]; };
  const zBus = (h, s) => { const xs = 33 * 33 / s.scc; return C.abs(C.par([h * xs / 15, h * xs], zTuned(h, s))); };
  const damped = (h, { r, xl, xc }) => { const x = h * xl, d = r * r + x * x; return [r * x * x / d, r * r * x / d - xc / h]; };
  const dampEl = (kv, qc, hn, qf) => { const xc = kv * kv / qc, xl = xc / hn ** 2, xn = xc / hn; return { xc, xl, xn, r: xn * qf, qfil: hn ** 2 / (hn ** 2 - 1) * qc }; };
  const damp = (s) => { const e = dampEl(33, s.qc, s.hn, s.qf), u = s.h / s.hn; return { ...e, z: C.abs(damped(s.h, e)), ir: 100 * u / q(s.qf ** 2 + u * u), il: 100 * s.qf / q(s.qf ** 2 + u * u), z20: C.abs(damped(20, e)) }; };
  const dampAt = (h, s) => C.abs(damped(h, dampEl(33, s.qc, s.hn, s.qf)));

  /* 6. Limits as printed in the book: IEC 61000-3-2 class D (Table 6.6), IEEE 519 general distribution (Table 6.8) */
  const IEC = { 5: 1.14, 7: 0.77, 11: 0.33, 13: 0.21 }, ROW = [[20, 4, 2, 5], [50, 7, 3.5, 8], [100, 10, 4.5, 12], [1000, 12, 5.5, 15], [Infinity, 15, 7, 20]];
  const ieeeRow = (r) => (r < 20 ? ROW[0] : r <= 50 ? ROW[1] : r <= 100 ? ROW[2] : r <= 1000 ? ROW[3] : ROW[4]);
  const limits = (s) => { const p = { 5: s.i5, 7: s.i7, 11: s.i11, 13: s.i13 }, t2 = sum(Object.values(p), (x) => x * x) / 1e4, row = ieeeRow(s.ra), lim = (h) => (s.std === "iec" ? IEC[h] : s.i1 * (h < 11 ? row[1] : row[2]) / 100), u = {}; for (const h of [5, 7, 11, 13]) u["u" + h] = s.i1 * p[h] / 100 / lim(h);
    return { ...u, lim: [5, 7, 11, 13].map(lim), amps: [5, 7, 11, 13].map((h) => s.i1 * p[h] / 100), thd: q(t2) * 100, irms: s.i1 * q(1 + t2), tdd: row[3], worst: Math.max(...Object.values(u)) }; };

  /* 7. Induction motor, 11 kV, 3.2 MW, 2 poles, 50 Hz. Examples 7.10 to 7.12 */
  const motor = ({ h, n, rr, xr }) => { const sq = seqOf(h); if (!sq) return { slip: Infinity, z: Infinity, zr: Infinity, zx: Infinity, field: 0, lock: h * (3.73 + xr), rel: Infinity, seq: 0 };
    const s = 1 - sq * n / (h * 3000), Zs = [0.253, h * 3.73], Zr = [rr / s, h * xr], Zm = C.par([6840, 0], [0, h * 162]), Z = C.add(Zs, C.par(Zm, Zr));
    return { slip: s, z: C.abs(Z), zr: Z[0], zx: Z[1], field: sq * h * 3000, rel: Math.abs(sq * h * 3000 - n), lock: h * (3.73 + xr), seq: sq }; };
  const seqOf = (h) => (h % 3 === 0 ? 0 : h % 3 === 1 ? 1 : -1);

  /* 8. 72/14.5 kV transformer currents by the book's matrices. Example 8.8 */
  const TM = { dy1: [[1, 0, -1], [-1, 1, 0], [0, -1, 1]], dy11: [[1, -1, 0], [0, 1, -1], [-1, 0, 1]] };
  const vec = ({ h, conn, load }) => { const ip = load * 1000 / (q(3) * 72), I = [0, 1, 2].map((k) => C.pol(ip, -120 * k * h)), sq = seqOf(h); let S;
    if (conn === "yy0") S = I.map((x) => C.k(72 / 14.5, x)); else S = TM[conn].map((row) => C.k(72 / 14.5 / q(3), row.map((c, j) => C.k(c, I[j])).reduce(C.add)));
    const m = C.abs(S[0]), blocked = m < 1e-9 * ip + 1e-9; return { I, S, ip, is: blocked ? 0 : m, shift: blocked ? Infinity : C.ang(S[0]), seq: sq, blocked }; };

  /* 9. 300 kV, 50 Hz line, z = 0.1 + j0.5 ohm/km, y = j3.2e-6 S/km. Section 9.18.1 */
  const lineK = (h) => { const z = [0.1, 0.5 * h], y = [0, 3.2e-6 * h]; return { g: C.sqrt(C.mul(z, y)), zc: C.sqrt(C.div(z, y)), z, y }; };
  const zSys = (h, scc) => { const Z = 90000 / scc, a = Math.atan(40); return [Z * Math.cos(a), h * Z * Math.sin(a)]; };
  const lineGain = (h, { len, scc, md }) => { const k = lineK(h), zs = zSys(h, scc); let A, Cc; if (md === "eq") { const gl = C.k(len, k.g); A = C.cosh(gl); Cc = C.div(C.sinh(gl), k.zc); } else { const Z = C.k(len, k.z), Y = C.k(len, k.y), ZY = C.k(.5, C.mul(Z, Y)); A = C.add([1, 0], ZY); Cc = C.mul(Y, C.add([1, 0], C.k(.5, ZY))); } return 1 / C.abs(C.add(A, C.mul(zs, Cc))); };
  const firstPeak = (f, a, b, d) => { let p = f(a), c = f(a + d); for (let h = a + 2 * d; h <= b; h += d) { const n = f(h); if (c > p && c >= n) return h - d; p = c; c = n; } return Infinity; };
  const line = (s) => { const k = lineK(1), kh = lineK(s.h); return { lam: 2 * Math.PI / k.g[1], lamh: 2 * Math.PI / kh.g[1], waves: s.len * kh.g[1] / (2 * Math.PI), zc: C.abs(k.zc), fo: 2 * Math.PI / k.g[1] / s.len, hr: firstPeak((h) => lineGain(h, { ...s, md: "eq" }), 1, 60, .02), hn: firstPeak((h) => lineGain(h, { ...s, md: "nom" }), 1, 60, .02), gain: lineGain(s.h, s) }; };
  const lineAt = (km, s) => { /* voltage km from the open end, per unit of the source */ const k = lineK(s.h); return C.abs(C.cosh(C.k(km, k.g))) * lineGain(s.h, { ...s, md: "eq" }); };

  /* 10. 110/20 kV system with a four-branch filter. Example 10.1 */
  const BR = [[5, 2.4], [7, 1.2], [11, 0.62], [13, 0.62]], SP = [[5, 20], [7, 11], [11, 6.4], [13, 4.3], [17, 2.3], [19, 1.6], [23, 0.9], [25, 0.7]];
  const scanZ = (h, { scc, n, qc, ld }) => { const [r, x] = net20(scc, scc <= 1500 ? 6.5 : scc >= 4000 ? 7 : 6), ys = [C.inv([r, h * x])]; if (qc) ys.push([0, h * qc / 100]); if (ld) ys.push([ld / 100, 0]); for (const [hn, c] of BR.slice(0, n)) { const xc = 400 / c, xl = xc / hn ** 2; ys.push(C.inv([(xc / hn / 30) / 4, (h * xl - xc / h) / 4])); } return C.abs(C.inv(ys.reduce(C.add))) * 4; };
  const scan = (s) => { let pk = 0, ph = 0; for (let h = 2; h <= 25; h += .02) { const z = scanZ(h, s); if (z > pk) { pk = z; ph = h; } } const z = (h) => scanZ(h, s), i1 = 10e6 / (q(3) * 20e3), V = SP.map(([h, p]) => q(3) * i1 * p / 100 * z(h) / 20000 * 100); return { z5: z(5), z7: z(7), z11: z(11), z13: z(13), pk, ph, V, thd: q(sum(V, (v) => v * v)), qfil: sum(BR.slice(0, s.n), ([hn, c]) => hn ** 2 / (hn ** 2 - 1) * c) }; };

  /* 10. Rating a 34 kV, 7.2 MVAr damped filter tuned to 10.7. Examples 10.2, 10.4, 10.5 */
  const FI = [[1, 122.3], [5, 9.5], [7, 24.5], [11, 31.2], [13, 22.3], [17, 1.3], [19, 1.1], [23, 5.6], [25, 4.8], [29, .9], [31, .8], [35, 2.9], [37, 1.7]];
  const rate = ({ qf, k, pr }) => { const e = dampEl(34, 7.2, 10.7, qf), I = FI.map(([h, i]) => [h, h === 1 ? i : i * k / 100]), fr = (h) => (h / 10.7) / q(qf ** 2 + (h / 10.7) ** 2), r2 = sum(I, ([h, i]) => (fr(h) * i) ** 2), l2 = sum(I, ([h, i]) => i * i * (1 - fr(h) ** 2)), i2 = sum(I, ([, i]) => i * i);
    return { ...e, I, fr, irms: q(i2), thd: q(i2 / I[0][1] ** 2 - 1) * 100, ir: q(r2), ir1: fr(1) * 122.3, il: q(l2), p: e.r * r2 / 1000, p1: e.r * (fr(1) * 122.3) ** 2 / 1000, load: e.r * r2 / 1000 / pr * 100, shr: I.map(([h, i]) => (fr(h) * i) ** 2 / r2 * 100), cap: sum(I, ([h, i]) => i / h) / 122.3 }; };
  return { C, rectAt, rectAB, recti, pulse, pulseH, pulseAt, PH, amp, ampAt, gen, genK, genAt, GH, kspec, kfac, tuned, zTuned, zBus, damp, dampAt, limits, motor, vec, line, lineAt, lineGain, scan, scanZ, SP, rate };
})());
