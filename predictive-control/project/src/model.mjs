// Pure model: no drawing code. Space vectors are [alpha, beta].
export const SQ3 = Math.sqrt(3);
export const STATES = [[0,0,0],[1,0,0],[1,1,0],[0,1,0],[0,1,1],[0,0,1],[1,0,1],[1,1,1]];
export function legs(S, Vdc) {
  const pole = S.map((s) => s * Vdc), vnN = (pole[0] + pole[1] + pole[2]) / 3;
  return { pole, vnN, phase: pole.map((v) => v - vnN), v: [(2 * pole[0] - pole[1] - pole[2]) / 3, (pole[1] - pole[2]) / SQ3], index: STATES.findIndex((q) => q.every((x, i) => x === S[i])) };
}
export const vectorOf = (j, Vdc) => legs(STATES[j], Vdc).v;
export function predict(i, v, e, { R, L, Ts }) {
  const a = 1 - (R * Ts) / L, b = Ts / L;
  return [a * i[0] + b * (v[0] - e[0]), a * i[1] + b * (v[1] - e[1])];
}
export const cost = (ref, i) => Math.abs(ref[0] - i[0]) + Math.abs(ref[1] - i[1]);
// one decision: all eight states, first minimum wins (as in Code A.2)
export function decide(ref, i, e, p) {
  const all = STATES.map((_, j) => { const next = predict(i, vectorOf(j, p.Vdc), e, p); return { j, next, g: cost(ref, next) }; });
  let best = 0;
  for (const c of all) if (c.g < all[best].g - 1e-12) best = c.j;
  return { all, best };
}
export const estimateEmf = (vOld, i, iOld, { R, L, Ts }) => [0, 1].map((n) => vOld[n] - (L / Ts) * i[n] - (R - L / Ts) * iOld[n]);
/* Closed loop. plant: exact solution of v = Ri + L di/dt + e over sub-steps.
   o: {Vdc,R,L,E,f,Ts,Iamp, Rm,Lm (controller's model), lam (switch-change weight), sq (squared error), delay:0|1, comp:bool, useEmf, step:{t,from}} */
// reference two samples ahead: hold it, extrapolate (eq 12.10) or rotate it (eq 12.16)
export function future(o, w, r, r1, r2) {
  if (o.fut === "line") return [0, 1].map((n) => 6 * r[n] - 8 * r1[n] + 3 * r2[n]);
  if (o.fut === "turn") { const c = Math.cos(2 * w * o.Ts), s = Math.sin(2 * w * o.Ts); return [r[0] * c - r[1] * s, r[0] * s + r[1] * c]; }
  return r;
}
export function run(o) {
  const w = 2 * Math.PI * o.f, m = { R: o.Rm ?? o.R, L: o.Lm ?? o.L, Ts: o.Ts, Vdc: o.Vdc };
  const T = o.T ?? 0.06, warm = o.warm ?? 0.02, sub = Math.max(4, Math.round(o.Ts / 5e-6)), h = o.Ts / sub;
  const A = Math.exp((-o.R * h) / o.L), B = o.R > 0 ? (1 - A) / o.R : h / o.L;
  const refAt = (t) => { const a = o.step && t < o.step.t ? o.step.from : o.Iamp; return [a * Math.sin(w * t), -a * Math.cos(w * t)]; };
  const emfAt = (t) => [o.E * Math.sin(w * t), -o.E * Math.cos(w * t)];
  const V = STATES.map((_, j) => vectorOf(j, o.Vdc));
  let i = [0, 0], iOld = [0, 0], x = 0, pending = 0, sw = 0, n = 0, sum = 0, sumA = 0, big = 0;
  const t = [], ia = [], ib = [], ref = [], refb = [], state = [];
  const N = Math.round(T / o.Ts), F = [1, 0, 0], corr = [0,0,0,0], hits = new Array(8).fill(0);
  const steps = [];
  for (let k = 0; k < N; k++) {
    const tk = k * o.Ts, r = o.fut ? future(o, w, refAt(tk), refAt(Math.max(0, tk - o.Ts)), refAt(Math.max(0, tk - 2 * o.Ts))) : refAt(tk);
    const e = o.useEmf === false ? [0, 0] : estimateEmf(V[x], i, iOld, m);
    iOld = i;
    const prev = o.delay ? pending : x; // state that will be on when the choice takes over
    let start = i;
    if (o.delay && o.comp) start = predict(i, V[pending], e, m);
    let best = 0, gBest = Infinity;
    for (let j = 0; j < 8; j++) {
      const q = predict(start, V[j], e, m), da = r[0] - q[0], db = r[1] - q[1];
      let g = o.sq ? da * da + db * db : Math.abs(da) + Math.abs(db);
      if (o.lam) g += o.lam * STATES[j].reduce((s, b, c) => s + Math.abs(b - STATES[prev][c]), 0);
      if (g < gBest - 1e-12) { gBest = g; best = j; }
    }
    const next = o.delay ? pending : best;
    if (o.delay) pending = best;
    const change = STATES[next].reduce((s, b, c) => s + Math.abs(b - STATES[x][c]), 0);
    if (tk >= warm) { sw += change; hits[next]++; }
    x = next; state.push(x);
    for (let s = 0; s < sub; s++) {
      const tt = tk + s * h, em = emfAt(tt + h / 2);
      i = [A * i[0] + B * (V[x][0] - em[0]), A * i[1] + B * (V[x][1] - em[1])];
      const rr = refAt(tt + h);
      t.push(tt + h); ia.push(i[0]); ib.push(i[1]); ref.push(rr[0]); refb.push(rr[1]);
      if (tk >= warm) { const d = i[0] - rr[0], q = i[1] - rr[1]; sum += (d * d + q * q) / 2; n++; big = Math.max(big, Math.hypot(d, q));
        const a = w * (tt + h); corr[0] += i[0] * Math.sin(a); corr[1] += i[0] * Math.cos(a); sumA += i[0] * i[0]; }
    }
  }
  const s1 = (2 * corr[0]) / n, c1 = (2 * corr[1]) / n, fund = Math.hypot(s1, c1);
  return { t, ia, ib, ref, refb, state, sub, err: Math.sqrt((2 * sum) / n), rms: Math.sqrt(sum / n), peak: big, lag: (-Math.atan2(c1, s1) / w) * 1e6, fsw: sw / 6 / (T - warm), fund, // six devices, each on+off pair = one cycle; 'sw' leg changes
    ripple: Math.sqrt(Math.max(0, sumA / n - (fund * fund) / 2)), fs: 1 / o.Ts };
}
