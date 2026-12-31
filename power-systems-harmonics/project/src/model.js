/* Models for Chapter 2. Pure functions: inputs in, all outputs out. No drawing code. */
const M = (() => {
  const R = Math.PI / 180, q = Math.sqrt, sum = (a, f) => a.reduce((s, x) => s + f(x), 0);
  const ODD = [1, 3, 5, 7, 9, 11, 13];

  /* Ex 2.2 / 2.5: rectangular block of width w degrees, height a, centred on 90 degrees */
  const blockB = (h, w, a) => { const b = (4 * a) / (Math.PI * h) * Math.sin(h * Math.PI / 2) * Math.sin(h * w / 2 * R); return h % 2 && Math.abs(b) > 1e-9 ? b : 0; };
  const blockAt = (deg, w, a) => { const x = ((deg % 360) + 360) % 360, s = x < 180 ? 1 : -1, y = x % 180; return Math.abs(y - 90) <= w / 2 ? s * a : 0; };
  const synth = ({ w, n, a }) => {
    const B = ODD.map((h) => blockB(h, w, a)), used = ODD.filter((h) => h <= n);
    const rms = a * q(w / 180), thd = q(Math.max(0, rms * rms / (B[0] * B[0] / 2) - 1)) * 100;
    return { B, b1: B[0], b3: B[1], b5: B[2], b7: B[3], rms, rmsn: q(sum(used, (h) => blockB(h, w, a) ** 2 / 2)), thd };
  };
  const synthAt = (deg, { w, n, a }) => sum(ODD.filter((h) => h <= n), (h) => blockB(h, w, a) * Math.sin(h * deg * R));

  /* Ex 2.7: six-pulse drive spectrum with telephone weights (Table 2.3) */
  const TH = { 1: 0.5, 5: 225, 7: 650, 11: 2260, 13: 3360, 17: 5100, 19: 5630, 23: 6370 };
  const HI = { 17: 1.5, 19: 1.0, 23: 0.9 }, NEG = { 5: 1, 7: 1, 17: 1, 19: 1 };
  const spec = (s) => [[1, 100], [5, s.i5], [7, s.i7], [11, s.i11], [13, s.i13], [17, HI[17] * s.hi], [19, HI[19] * s.hi], [23, HI[23] * s.hi]];
  const drive = (s) => {
    const I = spec(s), t2 = sum(I.slice(1), ([, i]) => i * i) / 1e4;
    const w = I.map(([h, i]) => (i / 100 * TH[h]) ** 2), W = w.reduce((a, b) => a + b, 0);
    return { I, share: w.map((x) => x / W * 100), thd: q(t2) * 100, irms: q(1 + t2), it: q(W), ccf: sum(I.slice(1), ([, i]) => i) / 100, loss: 1 + t2 };
  };
  const driveAt = (deg, s) => sum(spec(s), ([h, i]) => (s.side === "sec" && NEG[h] ? -1 : 1) * i / 100 * Math.sin(h * deg * R));

  /* Added problem: balanced three-phase four-wire system */
  const seqOf = (h) => (h % 3 === 0 ? 0 : h % 3 === 1 ? 1 : -1);
  const wires = ({ i1, p3, p5, conn }) => {
    const i3 = i1 * p3 / 100, i5 = i1 * p5 / 100, wye = conn === "wye", k = wye ? 1 : q(3);
    const line = k * q(i1 * i1 + i5 * i5 + (wye ? i3 * i3 : 0)), n = wye ? 3 * i3 : 0;
    return { line, n, ratio: n / line, heat: (n / line) ** 2, i3, i5, circ: wye ? 0 : i3 };
  };
  const wiresAt = (deg, k, s) => { /* rms amps -> instantaneous; k = 0,1,2 phase, 3 neutral */
    const leg = (j, x) => q(2) * (s.i1 * Math.cos((x - 120 * j) * R) + s.i1 * s.p3 / 100 * Math.cos(3 * (x - 120 * j) * R) + s.i1 * s.p5 / 100 * Math.cos(5 * (x - 120 * j) * R));
    if (s.conn === "wye") return k < 3 ? leg(k, deg) : leg(0, deg) + leg(1, deg) + leg(2, deg);
    return k < 3 ? leg(k, deg) - leg((k + 2) % 3, deg) : 0;
  };

  /* Problem 2.6: power with distortion. P and Q in kW, kVAr; V line-to-line; THD in % */
  const power = ({ p, qv, v, ti, tv }) => {
    const s1 = q(p * p + qv * qv), f = q(1 + (ti / 100) ** 2) * q(1 + (tv / 100) ** 2), s = s1 * f;
    return { s1, s, i: s * 1000 / (q(3) * v), d: q(Math.max(0, s * s - s1 * s1)), pfd: p / s1, pfx: 1 / f, pf: p / s };
  };

  /* Ex 2.8, 2.9: series and parallel RLC. XL, XC at the fundamental, ohms */
  const zAt = (h, { mode, xl, xc, qf }) => {
    const xr = q(xl * xc);
    if (mode === "ser") return Math.hypot(xr / qf, h * xl - xc / h);
    const r = qf * xr; return r * xl * xc / Math.hypot(r * (h * xl - xc / h), xl * xc);
  };
  const rlc = (s) => {
    const xr = q(s.xl * s.xc);
    return { hr: q(s.xc / s.xl), xr, r: s.mode === "ser" ? xr / s.qf : s.qf * xr, z: zAt(s.h, s), xlh: s.h * s.xl, xch: s.xc / s.h };
  };

  /* Ex 2.10 to 2.12: capacitor bank on the 400 V bus behind a 2 MVA transformer. SCC in MVA, qc in kVAr, xt in % */
  const SB = 2, sub = ({ scc, qc, xt }) => {
    const xs = SB / scc, xT = xt / 100, x = xs + xT, sccb = SB / x, c = qc / 1000;
    return { xs, xT, x, sccb, xc: c ? SB / c : Infinity, hr: c ? q(sccb / c) : Infinity, dv: c / sccb * 100 };
  };
  const RX = 0.1; /* added: R = X/10 at every order, so the peak is finite */
  const subZ = (h, s) => {
    const o = sub(s), r = h * o.x * RX, xl = h * o.x; if (!s.qc) return Math.hypot(r, xl);
    const xc = o.xc / h; /* (r + j xl) || (-j xc) */
    return Math.hypot(r, xl) * xc / Math.hypot(r, xl - xc);
  };

  /* Ex 2.13: correction at the 22 kV bus. S in MVA, base 100 MVA, 80 MVA transformer with X = 12 % */
  const pfc = ({ sl, pf1, pf2, scc }) => {
    const p = sl * pf1, t = (x) => Math.tan(Math.acos(x)), qc = Math.max(0, p * (t(pf1) - t(pf2)));
    const x = 100 / scc + 0.12 * 100 / 80, sccb = 100 / x, s2 = pf2 > pf1 ? p / pf2 : sl;
    return { p, q1: p * t(pf1), qc, q2: p * t(pf1) - qc, s2, i1: sl * 1000 / (q(3) * 22), i2: s2 * 1000 / (q(3) * 22), x, sccb, hr: qc > 1e-9 ? q(sccb / qc) : Infinity, dv: qc / sccb * 100 };
  };
  return { ODD, blockB, blockAt, synth, synthAt, TH, spec, drive, driveAt, seqOf, wires, wiresAt, power, zAt, rlc, sub, subZ, pfc };
})();
