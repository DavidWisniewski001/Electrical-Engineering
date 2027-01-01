// Every formula of the lesson, as plain functions. Inputs in, all outputs out. No drawing and no wording here.
// Equation numbers are those of Kuffel, Zaengl and Kuffel, High Voltage Engineering: Fundamentals, 2nd edition.
// Input units are the units on the sliders. A null output means "this quantity does not exist in this state".

export const EPS0 = 8.8542e-12;
const TAU = 2 * Math.PI, SQ2 = Math.SQRT2;
export const logspace = (a, b, n) => Array.from({ length: n }, (_, i) => a * (b / a) ** (i / (n - 1)));
export const linspace = (a, b, n) => Array.from({ length: n }, (_, i) => a + (b - a) * i / (n - 1));

/** Standard normal cumulative distribution (Abramowitz and Stegun 7.1.26, error below 1.5e-7). */
export function phi(z) {
  const x = Math.abs(z) / SQ2, t = 1 / (1 + 0.3275911 * x);
  const e = 1 - ((((1.061405429 * t - 1.453152027) * t + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t * Math.exp(-x * x);
  return z >= 0 ? (1 + e) / 2 : (1 - e) / 2;
}

/** Breakdown of a uniform air gap, fitted formula, eqn (5.103). pd in bar cm, result in kV. */
export const airFit = pd => 6.72 * Math.sqrt(pd) + 24.36 * pd;

/** Time constants (µs) to the standard times T1 and T2 of figure 2.23 and the time to peak, solved numerically. */
export function impulseTimes(tau1, tau2) {
  const a = 1 / tau1, b = 1 / tau2, f = t => Math.exp(-a * t) - Math.exp(-b * t);
  const tp = Math.log(b / a) / (b - a), top = f(tp);                       // eqn (2.29)
  const solve = (lo, hi, y, rising) => { for (let i = 0; i < 70; i++) { const m = (lo + hi) / 2; (f(m) < y * top) === rising ? lo = m : hi = m; } return (lo + hi) / 2; };
  const t3 = solve(0, tp, 0.3, true), t9 = solve(0, tp, 0.9, true), t5 = solve(tp, tp + 40 * tau1, 0.5, false);
  const T = t9 - t3, T1 = T / 0.6, origin = t3 - 0.3 * T1;
  return { T1, T2: t5 - origin, tp, top, T2actual: t5, f };
}

/** Eqns (2.38) and (2.39): resistors that give two wanted time constants. µs, nF in; ohm out. */
export function impulseResistors(tau1, tau2, C1, C2) {
  const s = tau1 + tau2, q = Math.sqrt(s * s - 4 * (C1 + C2) * tau1 * tau2 / C1);
  return { R1: (s - q) / (2 * C2) * 1e3, R2: (s + q) / (2 * (C1 + C2)) * 1e3 };
}

const inp = (key, def, min, max, o = {}) => ({ key, def, min, max, ...o });
const LOG = { log: true };

export const MODELS = {
  /* 1. Cockcroft-Walton cascade, section 2.1.1 */
  cascade: {
    inputs: [inp('n', 10, 1, 30, { step: 1 }), inp('I', 500, 1, 1000, LOG), inp('f', 500, 50, 10000, LOG), inp('C', 7, 0.1, 10, LOG), inp('Vmax', 100, 10, 200, { step: 5 })],
    run({ n, I, f, C, Vmax }) {
      const perStage = I * 1e-3 / (f * C * 1e-6) / 1e3;                    // I/(fC) in kV
      const V00 = 2 * n * Vmax;
      const dropRaw = perStage * (2 * n ** 3 / 3 - n / 6);                 // eqn (2.10)
      const rippleRaw = perStage * n * (n + 1) / 4;                        // eqn (2.7a)
      const nopt = Math.sqrt(Vmax * 1e3 * f * C * 1e-6 / (I * 1e-3));      // eqn (2.12)
      const collapsed = V00 - dropRaw - rippleRaw * 2 <= 0;
      return { V00, perStage, drop: Math.min(dropRaw, V00), V0: collapsed ? 0 : V00 - dropRaw, ripple: collapsed ? null : rippleRaw, nopt, share: collapsed ? 0 : (V00 - dropRaw) / V00 * 100, collapsed, energy: collapsed ? 0 : (V00 - dropRaw) ** 2 * 1e6 * C * 1e-6 / n / 2 / 1e3 };
    },
    outputs: ['V00', 'drop', 'V0', 'ripple', 'nopt'],
    status: o => o.collapsed ? 'collapsed' : o.share < 200 / 3 + 0.5 ? 'deep' : 'ok',
    plot(s) {
      const xs = linspace(1, 30, 30), m = MODELS.cascade;
      return { x: [0, 30], xKey: 'n', y: [0, null], series: [{ key: 'noload', dash: true, pts: xs.map(n => [n, 2 * n * s.Vmax]) }, { key: 'V0', main: true, pts: xs.map(n => [n, m.run({ ...s, n }).V0]) }], at: q => [q.n, m.run(q).V0], clipTo: 'V0' };
    },
  },

  /* 2. Series resonant test set, section 2.2.2 */
  resonant: {
    Vn: 200, In: 6, fn: 100,
    inputs: [inp('Ct', 47.7, 5, 500, LOG), inp('V', 200, 20, 200, { step: 5 }), inp('Q', 100, 20, 150, { step: 5 })],
    run({ Ct, V, Q }) {
      const { Vn, In, fn } = MODELS.resonant;
      const Cn = In / (TAU * fn * Vn * 1e3) * 1e9;                         // from eqn (2.18), nF
      const Ln = 1 / ((TAU * fn) ** 2 * Cn * 1e-9);                        // eqn (2.17), H
      const f = 1 / (TAU * Math.sqrt(Ln * Ct * 1e-9));                     // eqn (2.16)
      const I = TAU * f * Ct * 1e-9 * V * 1e3;
      const Vt = Math.min(Vn, Vn / Math.sqrt(Ct / Cn));                    // eqn (2.21)
      return { Cn, Ln, f, I, Vt, kVA: V * I, feedV: V / Q, feed: V * I / Q, over: I > In * 1.002 };
    },
    outputs: ['f', 'I', 'Vt', 'kVA', 'feed'],
    status: o => o.over ? 'over' : 'ok',
    plot(s) {
      const m = MODELS.resonant, xs = logspace(5, 500, 80);
      return { x: [5, 500], xlog: true, xKey: 'Ct', y: [0, 250], series: [{ key: 'Vt', main: true, pts: xs.map(Ct => [Ct, m.run({ ...s, Ct }).Vt]) }, { key: 'f', dash: true, pts: xs.map(Ct => [Ct, m.run({ ...s, Ct }).f]).filter(p => p[1] <= 250) }], at: q => [q.Ct, q.V] };
    },
  },

  /* 3. Single-stage impulse generator, circuit (b) of figure 2.25 */
  impulse: {
    C1: 10,
    inputs: [inp('R1', 446, 50, 5000, LOG), inp('R2', 6200, 1000, 50000, LOG), inp('C2', 1, 0.2, 5, LOG), inp('V0', 200, 20, 250, { step: 5 })],
    run({ R1, R2, C2, V0 }) {
      const C1 = MODELS.impulse.C1, us = 1e-3;                             // ohm x nF = ns
      const a = 1 / (R1 * C1 * us) + 1 / (R1 * C2 * us) + 1 / (R2 * C1 * us), b = 1 / (R1 * R2 * C1 * C2 * us * us); // eqn (2.25)
      const q = Math.sqrt(a * a / 4 - b), a2 = a / 2 + q, a1 = b / a2;     // eqn (2.27), written to avoid cancellation
      const w = impulseTimes(1 / a1, 1 / a2), k = R1 * C2 * us;
      const eta = w.top / (k * (a2 - a1));                                 // eqns (2.26) and (2.28)
      const okFront = w.T1 >= 0.84 && w.T1 <= 1.56, okTail = w.T2 >= 40 && w.T2 <= 60;
      return { tau1: 1 / a1, tau2: 1 / a2, T1: w.T1, T2: w.T2, eta: eta * 100, simple: 100 / (1 + C2 / C1), Vp: V0 * eta, W: 0.5 * C1 * 1e-9 * (V0 * 1e3) ** 2, okFront, okTail, wave: t => V0 / (k * (a2 - a1)) * w.f(t) };
    },
    outputs: ['T1', 'T2', 'Vp', 'eta', 'W'],
    status: o => o.okFront && o.okTail ? 'ok' : !o.okFront && !o.okTail ? 'both' : o.okFront ? 'tail' : 'front',
    plot(s, d) {
      const m = MODELS.impulse, xs = logspace(0.05, 200, 160), r = m.run(s), rd = m.run(d);
      return { x: [0.05, 200], xlog: true, xKey: 'time', y: [0, null], series: [{ key: 'bookwave', dash: true, pts: xs.map(t => [t, rd.wave(t)]) }, { key: 'wave', main: true, pts: xs.map(t => [t, r.wave(t)]) }], at: null };
    },
  },

  /* 4. Passive crest voltmeter behind a capacitor divider, section 3.5.2 */
  crest: {
    C1: 100,
    inputs: [inp('R2', 150, 50, 1000, LOG), inp('Rd', 30, 10, 100, LOG), inp('Cs', 33, 10, 100, LOG), inp('f', 50, 25, 300, LOG), inp('V', 100, 10, 200, { step: 5 })],
    run({ R2, Rd, Cs, f, V }) {
      const C1 = 0.1, C2 = 100, tau = Rd * Cs * 1e-3;                      // nF, nF, s
      const ed = 1 / (2 * f * tau) * 100;                                  // half the ripple, as in eqn (2.6)
      const er = 2 * ed * Cs / (C1 + C2 + Cs);                             // eqn (3.26)
      const ep = R2 / (Rd * 1e3) * 100;
      const efd = 100 / (2 * (TAU * f * R2 * 1e3 * C2 * 1e-9) ** 2);       // eqn (3.27), last form
      const total = ed + er + ep + efd, valid = Math.max(ed, er, ep, efd) <= 10;
      const V2 = V * 1e3 * SQ2 * C1 / (C1 + C2);
      return { tau, ed, er, ep, efd, total, valid, V2, Vm: valid ? V2 * (1 - total / 100) : null };
    },
    outputs: ['ed', 'er', 'ep', 'efd', 'total', 'tau'],
    status: o => !o.valid ? 'invalid' : o.tau > 1.05 ? 'slow' : o.tau < 0.495 ? 'fast' : 'ok',
    plot(s) {
      const m = MODELS.crest, xs = logspace(50, 1000, 80), line = k => xs.map(R2 => [R2, m.run({ ...s, R2 })[k]]);
      return { x: [50, 1000], xlog: true, xKey: 'R2', y: [0, 12], series: [{ key: 'efd', dash: true, pts: line('efd') }, { key: 'ep', dash: true, pts: line('ep') }, { key: 'total', main: true, pts: line('total') }], at: q => [q.R2, m.run(q).total] };
    },
  },

  /* 5. Coaxial busbar in SF6, section 4.2.2 with eqn (5.114) */
  busbar: {
    Ebar: 88.5,
    inputs: [inp('V', 80, 10, 300, { step: 1 }), inp('r1', 11.4, 1.5, 19, { step: 0.1 }), inp('r2', 31, 20, 60, { step: 1 }), inp('p', 1, 0.5, 4, { step: 0.1 })],
    run({ V, r1, r2, p }) {
      const L = Math.log(r2 / r1), r1cm = r1 / 10;
      const Emax = V / (r1cm * L), Eb = MODELS.busbar.Ebar * p;            // eqn (4.12)
      const Eout = V / (r2 / 10 * L);
      return { ratio: r2 / r1, Emax, Eb, Eout, Vb: Eb * r1cm * L, eta: L / (r2 / r1 - 1) * 100, Vopt: Eb * r2 / 10 / Math.E, r1opt: r2 / Math.E, stress: Emax / Eb, thin: r1 / r2 < 0.1 };   // eqns (4.16)-(4.18)
    },
    outputs: ['ratio', 'Emax', 'Eb', 'Vb', 'eta'],
    status: o => o.stress < 1 ? 'ok' : o.thin ? 'corona' : 'break',
    plot(s) {
      const m = MODELS.busbar, xs = linspace(0.02, 0.95, 94);
      return { x: [0, 1], xKey: 'x', y: [0, null], series: [{ key: 'Vb', main: true, pts: xs.map(x => [x, m.run({ ...s, r1: x * s.r2 }).Vb]) }], h: { key: 'V', y: s.V }, v: { key: 'opt', x: 1 / Math.E }, at: q => [q.r1 / q.r2, m.run(q).Vb] };
    },
  },

  /* 6. Paschen's law, section 5.6 */
  paschen: {
    A: 12, B: 365,
    inputs: [inp('p', 760, 0.1, 1500, LOG), inp('d', 1, 0.1, 10, LOG), inp('g', 0.02, 0.001, 0.1, LOG), inp('V', 20, 0.1, 100, LOG)],
    run({ p, d, g, V }) {
      const { A, B } = MODELS.paschen, pd = p * d, K = Math.log(1 + 1 / g), arg = Math.log(A * pd / K);
      const Vb = arg > 0.02 ? B * pd / arg / 1e3 : null;                   // eqn (5.98), kV
      const bar = pd * 1.33322e-3;
      return { pd, K, bar, Vb, Vfit: bar >= 0.01 ? airFit(bar) : null, Vmin: Math.E * B / A * K, pdmin: Math.E / A * K, broke: Vb !== null && V >= Vb, side: pd < Math.E / A * K ? 'left' : 'right', long: pd > 1000 }; // eqns (5.99), (5.100)
    },
    outputs: ['pd', 'Vb', 'Vfit', 'Vmin', 'pdmin'],
    status: o => o.broke ? 'break' : o.Vb === null ? 'none' : 'ok',
    plot(s) {
      const m = MODELS.paschen, xs = logspace(0.1, 10000, 320), pts = k => xs.map(pd => [pd, m.run({ ...s, p: pd, d: 1 })[k]]).filter(q => q[1] !== null && q[1] <= 1000);
      return { x: [0.1, 10000], xlog: true, xKey: 'pd', y: [0.1, 1000], ylog: true, series: [{ key: 'Vfit', dash: true, pts: pts('Vfit') }, { key: 'Vb', main: true, pts: pts('Vb') }], h: { key: 'V', y: s.V }, at: q => [q.p * q.d, q.V] };
    },
  },

  /* 7. Gas-filled void in a solid, sections 6.1.6 and 7.3.1. d, void diameter and coupling capacitor are ours. */
  cavity: {
    d: 10, dia: 2,
    inputs: [inp('Va', 30, 2, 80, { step: 1 }), inp('t', 1, 0.1, 3, { step: 0.1 }), inp('er', 2.3, 2, 7, { step: 0.1 }), inp('Ct', 1, 0.1, 100, LOG), inp('Ck', 1, 0.1, 10, LOG)],
    run({ Va, t, er, Ct, Ck }) {
      const { d, dia } = MODELS.cavity;
      const share = 1 / (1 + (d / t - 1) / er);                            // Vc/Va, page 382
      const Vcb = airFit(t / 10);                                          // eqn (5.103), air at 1 bar
      const Vi = Vcb / share;                                              // eqn (6.10)
      const Cb = EPS0 * er * Math.PI * (dia / 2e3) ** 2 / ((d - t) * 1e-3);
      const q = Cb * Vcb * 1e3 * 1e12;                                     // eqn (7.45), full collapse, pC
      const sim = MODELS.cavity.cycle(Va, share, Vcb), active = Va >= Vi;
      return { share: share * 100, Es: (Va * (1 - share)) / (d - t), Ecav: Va * share / t, Vcb, Vi, q: active ? q : null, qm: active ? q * Ck / (Ct + Ck) : null, seen: Ck / (Ct + Ck) * 100, count: sim.count, active }; // eqn (7.48)
    },
    /** One mains cycle in the steady state. Each discharge is taken to empty the void completely. */
    cycle(Va, share, Vcb) {
      const N = 720, tr = []; let off = 0, count = 0;
      for (let i = 0; i <= 3 * N; i++) {
        const v = Va * share * Math.sin(TAU * i / N); let hit = 0;
        while (Math.abs(v - off) >= Vcb) { hit = Math.sign(v - off); off += hit * Vcb; if (i > 2 * N) count++; }
        if (i >= 2 * N) tr.push({ x: (i - 2 * N) / N, free: v, vc: v - off, hit });
      }
      return { trace: tr, count };
    },
    outputs: ['Vi', 'Ecav', 'count', 'q', 'qm'],
    status: o => o.active ? 'pd' : 'ok',
    plot(s) {
      const m = MODELS.cavity, xs = linspace(0.1, 3, 59);
      return { x: [0, 3], xKey: 't', y: [0, 80], series: [{ key: 'Vi', main: true, pts: xs.map(t => [t, m.run({ ...s, t }).Vi]).filter(p => p[1] <= 80) }], h: { key: 'Va', y: s.Va }, at: q => [q.t, q.Va] };
    },
  },

  /* 8. Suspended particles in oil, section 6.2.2. The book's equations are in Gaussian units. */
  oil: {
    inputs: [inp('E0', 15, 1, 100, LOG), inp('dia', 50, 20, 100, { step: 1 }), inp('T', 300, 270, 380, { step: 5 }), inp('g', 3, 1.5, 6, { step: 0.1 })],
    run({ E0, dia, T, g }) {
      const kT = 1.380649e-16 * T, r3 = (dia / 2 * 1e-8) ** 3;             // erg, cm3
      const Ec = Math.sqrt(2 * kT / ((g * g - 1) * r3)) * 0.0299792;       // eqn (6.21) with gE0 at the tip, kV/mm
      const x = (E0 / Ec) ** 2, crowd = x > 6.9 ? null : Math.exp(x);      // eqn (6.20)
      return { Ec, tip: g * E0, x, crowd, crowded: crowd === null, bridge: x >= 1 };
    },
    outputs: ['Ec', 'tip', 'crowd'],
    status: o => o.bridge ? 'bridge' : o.x > 0.5 ? 'near' : 'ok',
    plot(s) {
      const m = MODELS.oil, xs = logspace(20, 100, 50);
      return { x: [20, 100], xlog: true, xticks: [20, 50, 100], xKey: 'dia', y: [1, 1000], ylog: true, series: [{ key: 'Ec', main: true, pts: xs.map(dia => [dia, m.run({ ...s, dia }).Ec]) }], at: q => [q.dia, q.E0] };
    },
  },

  /* 9. Schering bridge, section 7.2.1 */
  bridge: {
    CN: 100, R4: 1000 / Math.PI, f: 50,
    inputs: [inp('tan', 0.005, 0.0005, 0.05, LOG), inp('Cx', 1000, 200, 5000, LOG), inp('V', 100, 5, 200, { step: 5 }), inp('R3', 31.83, 5, 200, { log: true, digits: 4 }), inp('C4', 50, 1, 1000, LOG)],
    need({ tan, Cx }) { const { CN, R4, f } = MODELS.bridge; return { R3: CN * R4 / Cx, C4: tan / (TAU * f * R4) * 1e9 }; }, // eqns (7.31), (7.33)
    run({ tan, Cx, V, R3, C4 }) {
      const { CN, R4, f } = MODELS.bridge, w = TAU * f;
      const mul = (a, b) => [a[0] * b[0] - a[1] * b[1], a[0] * b[1] + a[1] * b[0]], div = (a, b) => { const m = b[0] ** 2 + b[1] ** 2; return [(a[0] * b[0] + a[1] * b[1]) / m, (a[1] * b[0] - a[0] * b[1]) / m]; }, add = (a, b) => [a[0] + b[0], a[1] + b[1]];
      const cx = Cx * 1e-12, cn = CN * 1e-12, Rx = tan / (w * cx);         // eqn (7.30)
      const Zad = [Rx, -1 / (w * cx)], Zab = [0, -1 / (w * cn)], Zdc = [R3, 0], Zbc = div([R4, 0], [1, w * C4 * 1e-9 * R4]);
      const vd = div(Zdc, add(Zad, Zdc)), vb = div(Zbc, add(Zab, Zbc)), r = div(vd, vb);
      const mag = (r[0] - 1) * 100, phase = r[1] * 1e3;                    // per cent and milliradian, zero at balance
      const armV = V * 1e3 * Math.hypot(...vd), I = armV / R3;
      const balMag = Math.abs(mag) < 0.5, balPhase = Math.abs(phase) < Math.max(0.15, tan * 1e3 * 0.02);
      return { mag, phase, balMag, balPhase, balanced: balMag && balPhase, Cread: CN * R4 / R3, tread: w * C4 * 1e-9 * R4, P: I * I * Rx, I: I * 1e3, armV, Rx };
    },
    outputs: ['Cread', 'tread', 'mag', 'phase', 'P'],
    status: o => o.balanced ? 'ok' : !o.balMag && !o.balPhase ? 'both' : o.balMag ? 'phase' : 'mag',
    plot(s) {
      const n = MODELS.bridge.need(s);
      return { x: [1, 1000], xlog: true, xKey: 'C4', y: [5, 200], ylog: true, yticks: [5, 10, 20, 50, 100, 200], series: [], h: { key: 'needR3', y: n.R3 }, v: { key: 'needC4', x: n.C4 }, at: q => [q.C4, q.R3] };
    },
  },

  /* 10. Surge arrester and insulation level, sections 8.6 and 8.7 with table 8.3 */
  arrester: {
    Vop: 420 * SQ2 / Math.sqrt(3), exp: { zno: 26, sic: 5 },
    inputs: [inp('mat', 'zno', 0, 0, { options: ['zno', 'sic'] }), inp('J', 100, 0.1, 1000, LOG), inp('Vc', 900, 600, 1300, { step: 10 }), inp('bil', 1300, 1050, 1425, { options: [1050, 1175, 1300, 1425] })],
    run({ mat, J, Vc, bil }) {
      const { Vop, exp } = MODELS.arrester, b = exp[mat];
      const Vres = Vc * (J / 100) ** (1 / b);                              // eqns (8.38), (8.39)
      const Jop = 100 * (Vop / Vc) ** b;
      const V50 = bil / 0.96, pf = phi((Vres - V50) / (0.03 * V50)) * 100; // eqn (8.14), sigma 3 per cent
      return { b, Vop, Vres, Jop, V50, pf, ratio: Vres / bil, margin: (bil / Vres - 1) * 100, rise: (10 ** (5 / b) - 1) * 100, gap: Jop > 1e-3 };
    },
    outputs: ['Vres', 'ratio', 'margin', 'pf', 'Jop'],
    status: o => o.ratio >= 1 ? 'fail' : o.gap ? 'gap' : 'ok',
    plot(s) {
      const m = MODELS.arrester, xs = logspace(1e-3, 1000, 90), line = mat => xs.map(J => [J, m.run({ ...s, mat, J }).Vres]);
      return { x: [1e-3, 1000], xlog: true, xKey: 'J', y: [0, 1600], series: [{ key: 'sic', main: s.mat === 'sic', dash: s.mat !== 'sic', pts: line('sic') }, { key: 'zno', main: s.mat === 'zno', dash: s.mat !== 'zno', pts: line('zno') }], h: { key: 'bil', y: s.bil }, h2: { key: 'Vop', y: m.Vop }, at: q => [q.J, m.run(q).Vres] };
    },
  },
};

export const defaults = id => Object.fromEntries(MODELS[id].inputs.map(i => [i.key, i.def]));
