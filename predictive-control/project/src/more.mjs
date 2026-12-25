// Extra converters: three-level inverter (Ch 5), active rectifier (Ch 6), motor torque control (Ch 8, App B), future references (12.4)
import * as M from "./model.mjs";
const SQ3 = Math.sqrt(3), W0 = 2 * Math.PI;
const abc = (a, b, c) => [(2 * a - b - c) / 3, (b - c) / SQ3];
const phases = ([x, y]) => [x, -x / 2 + (SQ3 / 2) * y, -x / 2 - (SQ3 / 2) * y];
const L3 = []; for (const a of [1, 0, -1]) for (const b of [1, 0, -1]) for (const c of [1, 0, -1]) L3.push([a, b, c]);
export function npc(o) {
  const w = W0 * o.f, N = Math.round(o.T / o.Ts), sub = 5, h = o.Ts / sub, A = Math.exp(-o.R * h / o.L), B = (1 - A) / o.R, a1 = 1 - o.R * o.Ts / o.L, b1 = o.Ts / o.L;
  let i = [0, 0], S = [0, 0, 0], v1 = o.Vdc / 2 + o.gap / 2, v2 = o.Vdc / 2 - o.gap / 2, steps = 0, e = 0, m = 0, stop = 0, dmax = 0, c1 = 0, s1 = 0;
  const t = [], ia = [], ref = [], on = [], vc1 = [], vc2 = [];
  const V = L3.map((q) => abc(...q).map((x) => x * o.Vdc / 2));
  for (let k = 0; k < N; k++) {
    const tk = k * o.Ts, r = [o.Iamp * Math.sin(w * tk), -o.Iamp * Math.cos(w * tk)], r1 = [o.Iamp * Math.sin(w * (tk + o.Ts)), -o.Iamp * Math.cos(w * (tk + o.Ts))], p = phases(i);
    if (tk >= o.warm) { e += Math.hypot(r[0] - i[0], r[1] - i[1]); m++; dmax = Math.max(dmax, Math.abs(v1 - v2)); s1 += i[0] * Math.sin(w * tk); c1 += i[0] * Math.cos(w * tk); }
    let g0 = Infinity, best = S;
    for (let j = 0; j < 27; j++) {
      const q = L3[j], x = a1 * i[0] + b1 * V[j][0], y = a1 * i[1] + b1 * V[j][1];
      const mid = (q[0] ? 0 : p[0]) + (q[1] ? 0 : p[1]) + (q[2] ? 0 : p[2]);
      const n = (Math.abs(q[0] - S[0]) + Math.abs(q[1] - S[1]) + Math.abs(q[2] - S[2])) * (o.per ?? 1);
      const g = Math.abs(r1[0] - x) + Math.abs(r1[1] - y) + (o.stiff ? 0 : o.ldc) * Math.abs(v1 - v2 + mid * o.Ts / o.C) + o.ln * n;
      if (g < g0 - 1e-12) { g0 = g; best = q; }
    }
    if (tk >= o.warm) steps += Math.abs(best[0] - S[0]) + Math.abs(best[1] - S[1]) + Math.abs(best[2] - S[2]);
    S = best;
    for (let s = 0; s < sub; s++) {
      const lv = S.map((q) => (q > 0 ? v1 : q < 0 ? -v2 : 0)), v = abc(...lv), q = phases(i), mid = S.reduce((z, b, n) => z + (b ? 0 : q[n]), 0);
      if (!o.stiff) { v1 += mid * h / o.C / 2; v2 -= mid * h / o.C / 2; }
      i = [A * i[0] + B * v[0], A * i[1] + B * v[1]];
      const tt = tk + (s + 1) * h; t.push(tt); ia.push(i[0]); ref.push(o.Iamp * Math.sin(w * tt)); on.push(S[0]); vc1.push(v1); vc2.push(v2);
    }
  }
  return { t, ia, ref, on, vc1, vc2, err: e / m, fsw: steps / 12 / (o.T - o.warm), gap: Math.abs(v1 - v2), gapMax: dmax, fund: 2 * Math.hypot(s1, c1) / m };
}
export function afe(o) { // P and Q from amplitude-invariant vectors, so the factor 3/2 applies
  const w = W0 * o.f, N = Math.round(o.T / o.Ts), sub = 5, h = o.Ts / sub, A = Math.exp(-o.R * h / o.L), B = o.R ? (1 - A) / o.R : h / o.L, a1 = 1 - o.R * o.Ts / o.L, b1 = o.Ts / o.L;
  const vs = (t) => [o.Vs * Math.cos(w * t), o.Vs * Math.sin(w * t)], V = M.STATES.map((_, j) => M.vectorOf(j, o.Vdc)), k15 = 1.5;
  const pq = (v, i) => [k15 * (v[0] * i[0] + v[1] * i[1]), k15 * (v[1] * i[0] - v[0] * i[1])];
  const P0 = o.step ? o.step.from : o.P; let i = [P0 / k15 / o.Vs, -(o.step ? 0 : o.Q) / k15 / o.Vs], x = 0, sw = 0, n = 0, sp = 0, sq = 0, ep = 0, eq = 0, ii = 0;
  const t = [], P = [], Q = [], Pr = [], on = [], ia = [];
  for (let k = 0; k < N; k++) {
    const tk = k * o.Ts, v = vs(tk), v1 = vs(tk + o.Ts), Pt = o.step && tk < o.step.t ? o.step.from : o.P; let g0 = Infinity, best = 0;
    for (let j = 0; j < 8; j++) { const q = [a1 * i[0] + b1 * (v[0] - V[j][0]), a1 * i[1] + b1 * (v[1] - V[j][1])], [p, r] = pq(v1, q), g = Math.abs(o.Q - r) + Math.abs(Pt - p); if (g < g0 - 1e-9) { g0 = g; best = j; } }
    if (tk >= o.warm) sw += M.STATES[best].reduce((s, b, c) => s + Math.abs(b - M.STATES[x][c]), 0);
    x = best;
    for (let s = 0; s < sub; s++) {
      const tt = tk + (s + 1) * h, u = vs(tt - h / 2); i = [A * i[0] + B * (u[0] - V[x][0]), A * i[1] + B * (u[1] - V[x][1])];
      const [p, q] = pq(vs(tt), i); t.push(tt); P.push(p); Q.push(q); Pr.push(Pt); on.push(M.STATES[x][0]); ia.push(i[0]);
      if (tk >= o.warm) { n++; sp += p; sq += q; ep += (p - Pt) ** 2; eq += (q - o.Q) ** 2; }
    }
  }
  const mp = sp / n, mq = sq / n; return { t, P, Q, Pr, on, ia, P_: mp, Q_: mq, rip: Math.sqrt(ep / n), ripQ: Math.sqrt(eq / n), fsw: sw / 6 / (o.T - o.warm), amp: Math.hypot(mp, mq) / k15 / o.Vs, pf: mp / Math.hypot(mp, mq) };
}
export const IM = { Lm: 0.17, Ls: 0.175, Lr: 0.175, Rs: 1.2, Rr: 1, p: 1, Tn: 20, Fn: 0.71 };
export function ptc(o) { // speed is held by the load machine
  const m = IM, sg = 1 - m.Lm ** 2 / (m.Lr * m.Ls), kr = m.Lm / m.Lr, tr = m.Lr / m.Rr, Rk = m.Rs + kr * kr * m.Rr, ts = sg * m.Ls / Rk, we = o.rpm * Math.PI / 30 * m.p, N = Math.round(o.T / o.Ts), sub = 4, h = o.Ts / sub;
  const V = M.STATES.map((_, j) => M.vectorOf(j, o.Vdc)), K = 1.5 * m.p, lam = o.k * m.Tn / m.Fn;
  // start magnetised: stator flux at its target, rotor flux in line with it
  let is = [o.F / m.Ls, 0], fr = [m.Lm * o.F / m.Ls, 0], x = 0, sw = 0, n = 0, sT = 0, eT = 0, sF = 0, eF = 0, cm = 0, si = 0, hT = 1, hF = 1;
  const t = [], Te = [], Tr = [], Fs = [], on = [], ia = [];
  const fsOf = () => [kr * fr[0] + sg * m.Ls * is[0], kr * fr[1] + sg * m.Ls * is[1]], tq = (f, i) => K * (f[0] * i[1] - f[1] * i[0]);
  const A1 = 1 / (1 + o.Ts / ts), B1 = o.Ts / (ts + o.Ts) / Rk;
  for (let k = 0; k < N; k++) {
    const tk = k * o.Ts, Tt = tk < o.t0 ? 0 : o.Tref, f = fsOf(), d = [kr * (fr[0] / tr + we * fr[1]), kr * (fr[1] / tr - we * fr[0])]; let g0 = Infinity, best = 0, any = 0;
    for (let j = 0; j < 8; j++) {
      const F = [f[0] + o.Ts * (V[j][0] - m.Rs * is[0]), f[1] + o.Ts * (V[j][1] - m.Rs * is[1])], I = [A1 * is[0] + B1 * (d[0] + V[j][0]), A1 * is[1] + B1 * (d[1] + V[j][1])], mag = Math.hypot(...I);
      let g = o.sq ? ((Tt - tq(F, I)) / m.Tn) ** 2 + o.k * ((o.F - Math.hypot(...F)) / m.Fn) ** 2 : Math.abs(Tt - tq(F, I)) + lam * Math.abs(o.F - Math.hypot(...F)); if (mag > o.imax) g += 1e6 * (1 + mag); else any = 1;
      if (g < g0 - 1e-12) { g0 = g; best = j; }
    }
    if (o.dtc) { const T = tq(f, is), m = Math.hypot(...f); if (T < Tt - o.bT / 2) hT = 1; else if (T > Tt + o.bT / 2) hT = -1; if (m < o.F - o.bF / 2) hF = 1; else if (m > o.F + o.bF / 2) hF = -1; best = o.dtc(f, hF, hT); }
    if (tk >= o.warm) sw += M.STATES[best].reduce((s, b, c) => s + Math.abs(b - M.STATES[x][c]), 0);
    x = best;
    for (let s = 0; s < sub; s++) { // midpoint integration
      const D = (i, r) => [[(-i[0] + (kr * (r[0] / tr + we * r[1]) + V[x][0]) / Rk) / ts, (-i[1] + (kr * (r[1] / tr - we * r[0]) + V[x][1]) / Rk) / ts], [(-r[0] + m.Lm * i[0]) / tr - we * r[1], (-r[1] + m.Lm * i[1]) / tr + we * r[0]]];
      const [a, b] = D(is, fr), [c, e] = D([is[0] + a[0] * h / 2, is[1] + a[1] * h / 2], [fr[0] + b[0] * h / 2, fr[1] + b[1] * h / 2]);
      is = [is[0] + c[0] * h, is[1] + c[1] * h]; fr = [fr[0] + e[0] * h, fr[1] + e[1] * h];
      const F = fsOf(), T = tq(F, is), fm = Math.hypot(...F), im = Math.hypot(...is); t.push(tk + (s + 1) * h); Te.push(T); Tr.push(Tt); Fs.push(fm); on.push(M.STATES[x][0]); ia.push(is[0]); cm = Math.max(cm, im);
      if (tk >= o.warm) { n++; sT += T; eT += (T - Tt) ** 2; sF += fm; eF += (fm - o.F) ** 2; si += im * im; }
    }
  }
  return { t, Te, Tr, Fs, on, ia, Tm: sT / n, ripT: Math.sqrt(eT / n), Fm: sF / n, ripF: Math.sqrt(eF / n), fsw: sw / 6 / (o.T - o.warm), imax: cm, iamp: Math.sqrt(si / n) };
}
export const guess = { hold: (r) => r, line: (r, r1, r2) => [0, 1].map((n) => 6 * r[n] - 8 * r1[n] + 3 * r2[n]), turn: (r, r1, r2, a) => [r[0] * Math.cos(a) - r[1] * Math.sin(a), r[0] * Math.sin(a) + r[1] * Math.cos(a)] };
