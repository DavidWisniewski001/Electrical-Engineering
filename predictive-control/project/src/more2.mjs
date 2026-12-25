// Models for chapters 1, 2, 3, 7, 9 and 11
import * as M from "./model.mjs";
import { IM, npc, ptc } from "./more.mjs";
const SQ3 = Math.sqrt(3), W0 = 2 * Math.PI, D = Math.PI / 180;
const ab = (a, b, c) => [(2 * a - b - c) / 3, (b - c) / SQ3], ph = ([x, y]) => [x, -x / 2 + (SQ3 / 2) * y, -x / 2 - (SQ3 / 2) * y];

/* 1.4 one thyristor, resistive-inductive load */
export function scr(o) {
  const w = W0 * o.f, T = 1 / o.f, n = 2000, h = T / n, A = Math.exp(-o.R * h / o.L), B = (1 - A) / o.R; let i = 0, on = 0, beta = 0, sv = 0, si = 0, s2 = 0;
  const t = [], v = [], g = [], io = [], c = [], first = Math.round((o.alpha / 360) * n);
  for (let k = 0; k < 3 * n; k++) { const m = k % n, u = o.Vm * Math.sin((m + 0.5) / n * W0); if (m === first && u > 0) on = 1; if (on) { const q = A * i + B * u; if (q <= 0 && m !== first) { on = 0; if (k >= n) beta = (m / n) * 360; i = 0; } else i = Math.max(0, q); }
    if (k >= n) { const y = on ? u : 0; if (k < 2 * n) { sv += y; si += i; s2 += i * i; } t.push((k - n) * h); v.push(y); g.push(u); io.push(i); c.push(on); } }
  return { t, v, g, io, on: c, avg: sv / n, iavg: si / n, irms: Math.sqrt(s2 / n), beta: beta < o.alpha ? beta + 360 : beta };
}
/* 1.5 buck converter: ideal switch and diode, output capacitor large enough to hold the voltage during one period */
export function buck(o) {
  const Lc = (o.R * (1 - o.D)) / (2 * o.fs), ccm = o.L >= Lc, K = (2 * o.L * o.fs) / o.R, V = ccm ? o.D * o.Vs : (2 * o.Vs) / (1 + Math.sqrt(1 + (4 * K) / (o.D * o.D))), I = V / o.R, up = ((o.Vs - V) * o.D) / (o.L * o.fs), D2 = ccm ? 1 - o.D : (up * o.L * o.fs) / V, lo = ccm ? I - up / 2 : 0;
  const dv = ccm ? up / (8 * o.C * o.fs) : NaN, T = 1 / o.fs, t = [], v = [], il = [], on = [], tri = []; for (let k = 0; k < 1500; k++) { const x = (k / 1500) * 4, m = x % 1; t.push(x * T); const s = m < o.D ? 1 : m < o.D + D2 ? 0 : -1; on.push(s === 1 ? 1 : 0); v.push(s === 1 ? o.Vs : s === 0 ? 0 : V); il.push(s === 1 ? lo + (up * m) / o.D : s === 0 ? lo + up * (1 - (m - o.D) / D2) : 0); }
  // capacitor ripple from the charge above the average, valid in both modes
  let q = 0; for (const x of il.slice(0, 375)) q += Math.max(0, x - I) * (T / 375); return { t, v, il, on, V, I, up, ripple: q / o.C, Lc, ccm };
}
/* 2.1.1 three-phase hysteresis control, checked every Ts */
export function hyst(o) {
  const w = W0 * 50, N = Math.round(o.T / o.Ts), A = Math.exp(-o.R * o.Ts / o.L), B = (1 - A) / o.R; let i = [0, 0], S = [0, 0, 0], sw = 0, s = 0, n = 0, big = 0; const t = [], ia = [], ref = [], on = [], up = [], dn = [];
  for (let k = 0; k < N; k++) { const tk = k * o.Ts, r = [o.Iamp * Math.sin(w * tk), -o.Iamp * Math.cos(w * tk)], p = ph(i), q = ph(r); let c = 0; const S2 = S.map((x, j) => { const e = q[j] - p[j], y = e > o.band / 2 ? 1 : e < -o.band / 2 ? 0 : x; c += Math.abs(y - x); return y; });
    if (tk >= o.warm) { sw += c; s += (r[0] - i[0]) ** 2 + (r[1] - i[1]) ** 2; n++; big = Math.max(big, ...q.map((x, j) => Math.abs(x - p[j]))); } S = S2; const v = M.legs(S, o.Vdc).v; i = [A * i[0] + B * v[0], A * i[1] + B * v[1]];
    t.push(tk + o.Ts); ia.push(i[0]); const y = o.Iamp * Math.sin(w * (tk + o.Ts)); ref.push(y); on.push(S[0]); up.push(y + o.band / 2); dn.push(y - o.band / 2); }
  return { t, ia, ref, on, up, dn, err: Math.sqrt(s / n), fsw: sw / 6 / (o.T - o.warm), big };
}
/* 2.1.2.2 space vector modulation, equations 2.4 to 2.6 */
export function svm(o) {
  const mag = o.mag, th = ((o.th % 360) + 360) % 360, k = Math.min(5, Math.floor(th / 60)), d = (th - 60 * k) * D, c = (3 * mag) / (2 * o.Vdc);
  const t1 = o.T * c * (Math.cos(d) - Math.sin(d) / SQ3), t2 = (o.T * c * 2 * Math.sin(d)) / SQ3; return { k: k + 1, k2: ((k + 1) % 6) + 1, t1, t2, t0: o.T - t1 - t2, v: [mag * Math.cos(th * D), mag * Math.sin(th * D)] };
}
/* 2.2.1 field orientation, equations 2.7 and 2.8 with the motor of Code B.1 */
export function foc(o) {
  const tr = IM.Lr / o.Rr, T = 1.2, n = 1500, t = [], f = [], Te = [], on = [], K = 1.5 * IM.p * (IM.Lm / IM.Lr); let psi = 0; const h = T / n;
  for (let k = 0; k < n; k++) { psi += (h / tr) * (IM.Lm * o.isd - psi); const q = k * h >= o.tq ? o.isq : 0; t.push(k * h); f.push(psi); Te.push(K * psi * q); on.push(q ? 1 : 0); }
  const F = IM.Lm * o.isd; return { t, f, Te, on, F, Tq: K * F * o.isq, at: K * F * (1 - Math.exp(-o.tq / tr)) * o.isq, t95: 3 * tr, is: Math.hypot(o.isd, o.isq), slip: (IM.Lm * o.isq) / (tr * F) / W0 };
}
/* 2.2.2 direct torque control with Table 2.2 */
const TAB = [[2, 6, 3, 5], [3, 1, 4, 6], [4, 2, 5, 1], [5, 3, 6, 2], [6, 4, 1, 3], [1, 5, 2, 4]];
export const dtcPick = (F, hF, hT) => TAB[Math.floor((((Math.atan2(F[1], F[0]) / D + 30) % 360) + 360) % 360 / 60)][hF > 0 ? (hT > 0 ? 0 : 1) : hT > 0 ? 2 : 3];
/* 3.3.1 two ways to step the input filter of chapter 7: Euler and exact */
export function expm2(a, b, c, d) { // 2x2 matrix exponential by scaling and squaring
  let n = 0, s = Math.max(Math.abs(a) + Math.abs(b), Math.abs(c) + Math.abs(d)); while (s > 0.1) { s /= 2; n++; } const f = 2 ** -n, X = [a * f, b * f, c * f, d * f], mul = (p, q) => [p[0] * q[0] + p[1] * q[2], p[0] * q[1] + p[1] * q[3], p[2] * q[0] + p[3] * q[2], p[2] * q[1] + p[3] * q[3]]; let R = [1, 0, 0, 1], P = [1, 0, 0, 1];
  for (let k = 1; k < 9; k++) { P = mul(P, X).map((x) => x / k); R = R.map((x, i) => x + P[i]); } for (; n; n--) R = mul(R, R); return R;
}
export function filt(Lf, Cf, Rf, T) { // x = [vi, is], u = [vs, ii]
  const A = expm2(0, T / Cf, -T / Lf, (-Rf * T) / Lf), inv = [-Rf * Cf, -Lf, Cf, 0].map((x) => x), Z = [A[0] - 1, A[1], A[2], A[3] - 1]; // A_c^-1 (A - I) B_c
  const Ai = [-Rf * Cf, -Lf, Cf, 0], q = [Ai[0] * Z[0] + Ai[1] * Z[2], Ai[0] * Z[1] + Ai[1] * Z[3], Ai[2] * Z[0] + Ai[3] * Z[2], Ai[2] * Z[1] + Ai[3] * Z[3]]; void inv;
  return { A, B: [q[1] / Lf, -q[0] / Cf, q[3] / Lf, -q[2] / Cf] };
}
export function euler(o) {
  const N = Math.min(4000, Math.ceil(o.T / o.Ts)), F = filt(o.Lf, o.Cf, o.Rf, o.Ts), t = [0], ex = [0], eu = [0]; let x = [0, 0], y = [0, 0], worst = 0;
  for (let k = 0; k < N; k++) { x = [F.A[0] * x[0] + F.A[1] * x[1] + F.B[0] * o.Vs, F.A[2] * x[0] + F.A[3] * x[1] + F.B[2] * o.Vs]; y = [y[0] + (o.Ts / o.Cf) * y[1], y[1] + (o.Ts / o.Lf) * (o.Vs - y[0] - o.Rf * y[1])]; const z = Math.max(-1e6, Math.min(1e6, y[0])); y = y.map((q) => Math.max(-1e6, Math.min(1e6, q))); t.push((k + 1) * o.Ts); ex.push(x[0]); eu.push(z); worst = Math.max(worst, Math.abs(z - x[0])); }
  return { t, ex, eu, worst: Math.min(worst, 1e6), growth: Math.sqrt(Math.abs(1 - (o.Rf * o.Ts) / o.Lf + (o.Ts * o.Ts) / (o.Lf * o.Cf))), real: Math.exp((-o.Rf * o.Ts) / (2 * o.Lf)), f0: 1 / (W0 * Math.sqrt(o.Lf * o.Cf)), lim: o.Rf * o.Cf };
}
/* 3.2 horizon N: every sequence of N states, only the first one applied */
export function horizon(o) {
  const w = W0 * 50, K = Math.round(o.T / o.Ts), a = 1 - o.R * o.Ts / o.L, b = o.Ts / o.L, A = Math.exp(-o.R * o.Ts / o.L), B = (1 - A) / o.R, V = M.STATES.map((_, j) => M.vectorOf(j, o.Vdc)), H = M.STATES.map((s) => M.STATES.map((q) => s.reduce((z, x, i) => z + Math.abs(x - q[i]), 0)));
  let i = [0, -o.Iamp], x = 0, sw = 0, s = 0, n = 0, gT = 0; const t = [], ia = [], ref = [], on = [];
  for (let k = 0; k < K; k++) { const tk = k * o.Ts, R = []; for (let q = 1; q <= o.N; q++) R.push([o.Iamp * Math.sin(w * (tk + q * o.Ts)), -o.Iamp * Math.cos(w * (tk + q * o.Ts))]); let best = Infinity, pick = 0;
    const go = (d, p, q, c, f) => { for (let j = 0; j < 8; j++) { const u = a * p + b * V[j][0], v = a * q + b * V[j][1], g = c + (R[d][0] - u) ** 2 + (R[d][1] - v) ** 2 + o.lam * H[f][j]; if (g >= best - 1e-12) continue; const z = d ? pick0 : (pick0 = j); if (d + 1 < o.N) go(d + 1, u, v, g, j); else { best = g; pick = z; } if (!d) pick0 = j; } }; let pick0 = 0; go(0, i[0], i[1], 0, x);
    if (tk >= o.warm) { sw += H[x][pick]; } const h = H[x][pick]; x = pick; i = [A * i[0] + B * V[x][0], A * i[1] + B * V[x][1]]; if (tk >= o.warm) { const e = (R[0][0] - i[0]) ** 2 + (R[0][1] - i[1]) ** 2; s += e; gT += e + o.lam * h; n++; } t.push(tk + o.Ts); ia.push(i[0]); ref.push(R[0][0]); on.push(M.STATES[x][0]); }
  return { t, ia, ref, on, err: Math.sqrt(s / n), fsw: sw / 6 / (o.T - o.warm), cost: gT / n };
}
/* 7.2 nine switches: which input each output hangs on */
export function xbar(o) { const vi = [0, 1, 2].map((k) => o.Vi * Math.cos(o.thi * D + (k * W0) / 3)), io = [0, 1, 2].map((k) => o.Io * Math.cos(o.tho * D + (k * W0) / 3)), vo = o.pick.map((k) => vi[k]), ii = [0, 0, 0]; o.pick.forEach((k, j) => { ii[k] += io[j]; }); return { vi, io, vo, ii, P: vi.reduce((s, v, k) => s + v * ii[k], 0), cm: (vo[0] + vo[1] + vo[2]) / 3 }; }
/* 7.3 Venturini duty cycles; the three duties of an output must add to 1, hence the factor 1/3 */
export function venturini(o) { const vi = [0, 1, 2].map((k) => Math.cos(o.thi * D + (k * W0) / 3)), vj = [0, 1, 2].map((k) => o.q * Math.cos(o.tho * D + (k * W0) / 3)), m = vi.map((a) => vj.map((b) => (1 + 2 * a * b) / 3)); return { vi, vj, m, min: Math.min(...m.flat()), out: vj.map((_, j) => vi.reduce((s, v, k) => s + v * m[k][j], 0)) }; }
/* 7.4 predictive control of the matrix converter with the data of Code C.1 */
const S27 = []; for (let a = 0; a < 3; a++) for (let b = 0; b < 3; b++) for (let c = 0; c < 3; c++) S27.push([a, b, c]);
export function matrix(o) {
  const wi = W0 * 50, wo = W0 * o.fo, N = Math.round(o.T / o.Ts), F = filt(o.Lf, o.Cf, o.Rf, o.Ts), a1 = 1 - (o.R * o.Ts) / o.L, b1 = o.Ts / o.L, A = Math.exp(-o.R * o.Ts / o.L), B = (1 - A) / o.R, vs = (t) => [o.Vs * Math.cos(wi * t), o.Vs * Math.sin(wi * t)];
  let v = vs(0), is = [0, 0], io = [0, -o.Io], x = 0, n = 0, e = 0, sq = 0, scm = 0, sw = 0, s2 = 0, c1 = 0, s1 = 0, sp = 0, mq = 0; const t = [], ia = [], ref = [], iu = [], Q = [], on = [], vu = [], st = [], cm = [];
  for (let k = 0; k < N; k++) { const tk = k * o.Ts, u = vs(tk), r = [o.Io * Math.sin(wo * (tk + o.Ts)), -o.Io * Math.cos(wo * (tk + o.Ts))], vp = ph(v), ip = ph(io), fx = F.A[2] * v[0] + F.A[3] * is[0] + F.B[2] * u[0], fy = F.A[2] * v[1] + F.A[3] * is[1] + F.B[2] * u[1]; let g0 = Infinity, best = 0;
    for (let j = 0; j < 27; j++) { const q = S27[j], p = ab(vp[q[0]], vp[q[1]], vp[q[2]]), d = [0, 0, 0]; d[q[0]] += ip[0]; d[q[1]] += ip[1]; d[q[2]] += ip[2]; const ii = ab(d[0], d[1], d[2]), sx = fx + F.B[3] * ii[0], sy = fy + F.B[3] * ii[1], Qp = u[1] * sx - u[0] * sy;
      const g = Math.abs(r[0] - a1 * io[0] - b1 * p[0]) + Math.abs(r[1] - a1 * io[1] - b1 * p[1]) + o.A * Math.abs(o.Q - Qp) + (o.lcm || 0) * Math.abs((vp[q[0]] + vp[q[1]] + vp[q[2]]) / 3); if (g < g0 - 1e-12) { g0 = g; best = j; } }
    const q = S27[best], p = ab(vp[q[0]], vp[q[1]], vp[q[2]]), d = [0, 0, 0]; d[q[0]] += ip[0]; d[q[1]] += ip[1]; d[q[2]] += ip[2]; const ii = ab(...d), warm = tk >= o.warm; if (warm) sw += q.reduce((s, y, i) => s + (y !== S27[x][i]), 0); x = best; const vc = (vp[q[0]] + vp[q[1]] + vp[q[2]]) / 3;
    io = [A * io[0] + B * p[0], A * io[1] + B * p[1]]; const nx = [0, 1].map((m) => [F.A[0] * v[m] + F.A[1] * is[m] + F.B[0] * u[m] + F.B[1] * ii[m], F.A[2] * v[m] + F.A[3] * is[m] + F.B[2] * u[m] + F.B[3] * ii[m]]); v = [nx[0][0], nx[1][0]]; is = [nx[0][1], nx[1][1]];
    const T1 = tk + o.Ts, U = vs(T1), Qn = U[1] * is[0] - U[0] * is[1]; t.push(T1); ia.push(io[0]); ref.push(r[0]); iu.push(is[0]); Q.push(Qn); on.push(q[0]); vu.push(U[0]); st.push(best); cm.push(vc);
    if (warm) { n++; e += (r[0] - io[0]) ** 2 + (r[1] - io[1]) ** 2; sq += Qn * Qn; mq += Qn; sp += U[0] * is[0] + U[1] * is[1]; scm += vc * vc; s2 += is[0] ** 2; c1 += is[0] * Math.cos(wi * T1); s1 += is[0] * Math.sin(wi * T1); } }
  const f2 = 2 * ((c1 / n) ** 2 + (s1 / n) ** 2), ms = s2 / n; return { t, ia, ref, iu, Q, on, vu, st, cm, err: Math.sqrt(e / n), Qrms: Math.sqrt(sq / n), Qm: mq / n, P: sp / n, thd: 100 * Math.sqrt(Math.max(0, ms - f2) / Math.max(f2, 1e-9)), cmr: Math.sqrt(scm / n), fsw: sw / 9 / (o.T - o.warm), pf: sp / Math.hypot(sp, mq) };
}
/* 9 permanent magnet motor. mode 0: PI speed loop with predictive current control (9.16); mode 1: predictive speed control (9.24) */
export function pmsm(o) {
  const kT = 1.5 * o.p * o.psi, V = M.STATES.map((_, j) => M.vectorOf(j, o.Vdc)), N = Math.round(o.T / o.Ts), rpm = W0 / 60, sub = 2, h = o.Ts / sub; let d = 0, q = 0, wm = -o.rpm * rpm, th = 0, I = 0, ref = 0, x = 0, sw = 0, big = 0, sd = 0, n = 0, done = 0, sT = 0, over = 0, nR = 0, rq = 0, mean = 0, m2 = 0, nn = 0;
  const kp = o.kp ?? ((o.J / 0.003) * 0.9) / kT, ki = kp / 0.1, t = [], w = [], wr = [], iq = [], id = [], on = [], ia = [], hp = { x1: 0, x2: 0, y1: 0, y2: 0 }, k0 = Math.tan(Math.PI * 200 * o.Ts), nm = 1 / (1 + Math.SQRT2 * k0 + k0 * k0), a1 = 2 * (k0 * k0 - 1) * nm, a2 = (1 - Math.SQRT2 * k0 + k0 * k0) * nm;
  const every = Math.max(1, Math.round(5e-4 / o.Ts));
  for (let k = 0; k < N; k++) { const tk = k * o.Ts, W = (tk < o.t0 ? -1 : 1) * o.rpm * rpm, TL = tk >= o.tl ? o.TL : 0;
    if (!o.mode && k % every === 0) { const e = W - wm, u = kp * e + I; ref = Math.max(-o.imax, Math.min(o.imax, u)); if (u === ref) I += ki * e * every * o.Ts; }
    const we = o.p * wm, c = Math.cos(th + we * o.Ts / 2), s = Math.sin(th + we * o.Ts / 2); let g0 = Infinity, best = 0, fb = Infinity, bb = 0;
    for (let j = 0; j < 8; j++) { const vd = V[j][0] * c + V[j][1] * s, vq = -V[j][0] * s + V[j][1] * c, f = (a, b, z) => [(-o.R * a + vd) / o.L + z * b, (-o.R * b + vq - o.psi * z) / o.L - z * a, (o.p / o.J) * (kT * b)], k1 = f(d, q, we), p1 = [d + o.Ts * k1[0], q + o.Ts * k1[1], we + o.Ts * k1[2]], k2 = f(...p1), P = [d + (o.Ts / 2) * (k1[0] + k2[0]), q + (o.Ts / 2) * (k1[1] + k2[1]), we + (o.Ts / 2) * (k1[2] + k2[2])]; let g;
      if (!o.mode) g = P[0] ** 2 + (ref - P[1]) ** 2; else { const y = nm * (P[1] - 2 * hp.x1 + hp.x2) - a1 * hp.y1 - a2 * hp.y2; g = o.lw * (o.p * W - P[2]) ** 2 + o.li * P[0] ** 2 + o.lf * y * y; }
      const m = Math.max(Math.abs(P[0]), Math.abs(P[1])); if (m > o.imax) { if (m < fb) { fb = m; bb = j; } } else if (g < g0) { g0 = g; best = j; } }
    if (g0 === Infinity) best = bb; sw += M.STATES[best].reduce((z, b, i) => z + Math.abs(b - M.STATES[x][i]), 0); x = best;
    for (let m = 0; m < sub; m++) { const z = o.p * wm, c2 = Math.cos(th + z * h / 2), s2 = Math.sin(th + z * h / 2), vd = V[x][0] * c2 + V[x][1] * s2, vq = -V[x][0] * s2 + V[x][1] * c2, F = (a, b) => [(-o.R * a + vd) / o.L + z * b, (-o.R * b + vq - o.psi * z) / o.L - z * a], e1 = F(d, q), e2 = F(d + (h / 2) * e1[0], q + (h / 2) * e1[1]); d += h * e2[0]; q += h * e2[1]; wm += (h / o.J) * (kT * q - TL); th = (th + z * h) % W0; }
    const y = nm * (q - 2 * hp.x1 + hp.x2) - a1 * hp.y1 - a2 * hp.y2; hp.x2 = hp.x1; hp.x1 = q; hp.y2 = hp.y1; hp.y1 = y;
    t.push(tk + o.Ts); w.push(wm / rpm); wr.push(W / rpm); iq.push(q); id.push(d); on.push(M.STATES[x][0]); ia.push(d * Math.cos(th) - q * Math.sin(th)); big = Math.max(big, Math.hypot(d, q)); sd += d * d; n++;
    if (tk > o.t0 && !done && wm >= 0.98 * o.rpm * rpm) done = tk - o.t0; if (tk > o.t0) over = Math.max(over, wm / rpm - o.rpm); if (tk > o.T - 0.04) { m2 += q * q; mean += q; nn++; } }
  return { t, w, wr, iq, id, ia, on, tRev: done, big, idr: Math.sqrt(sd / n), over, fsw: sw / 6 / o.T, qrip: Math.sqrt(Math.max(0, m2 / nn - (mean / nn) ** 2)), end: w[w.length - 1], kT, ideal: (2 * o.rpm * rpm * o.J) / (kT * o.imax) };
}
/* 9.4.3 speed from encoder counts */
export function encoder(o) {
  const step = W0 / o.ppr, w = (o.rpm * W0) / 60, N = Math.round(o.T / o.Ts), rp = 60 / W0, a = o.tau ? 1 - Math.exp(-o.Ts / o.tau) : 1; let last = 0, f = o.rpm, s = 0, sf = 0, sm = 0, n = 0; const t = [], raw = [], fl = [], on = [];
  for (let k = 1; k <= N; k++) { const th = Math.floor((w * k * o.Ts) / step) * step, z = ((th - last) / o.Ts) * rp; last = th; f += a * (z - f); t.push(k * o.Ts); raw.push(z); fl.push(f); on.push(Math.round(th / step) % 2); if (k > N / 5) { s += (z - o.rpm) ** 2; sf += (f - o.rpm) ** 2; n++; } }
  return { t, raw, fl, on, lsb: (step / o.Ts) * rp, rms: Math.sqrt(s / n), frms: Math.sqrt(sf / n), per: (w * o.Ts) / step };
}
export { npc, ptc };
