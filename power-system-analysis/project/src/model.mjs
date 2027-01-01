// Every formula in the lesson, as plain functions. No drawing or page code here.
// Equation numbers are those of Chapman, Electric Machinery and Power System Fundamentals.

// ---- complex numbers, stored as [real, imaginary] ----
export const cx = (re, im = 0) => [re, im];
export const polar = (mag, deg) => [mag * Math.cos(deg * Math.PI / 180), mag * Math.sin(deg * Math.PI / 180)];
export const add = (...z) => z.reduce((a, b) => [a[0] + b[0], a[1] + b[1]], [0, 0]);
export const sub = (a, b) => [a[0] - b[0], a[1] - b[1]];
export const mul = (a, b) => [a[0] * b[0] - a[1] * b[1], a[0] * b[1] + a[1] * b[0]];
export const div = (a, b) => { const d = b[0] * b[0] + b[1] * b[1]; return [(a[0] * b[0] + a[1] * b[1]) / d, (a[1] * b[0] - a[0] * b[1]) / d]; };
export const scale = (a, k) => [a[0] * k, a[1] * k];
export const conj = a => [a[0], -a[1]];
export const abs = a => Math.hypot(a[0], a[1]);
// A zero phasor has no angle. Rounding dust must not be reported as one.
export const arg = a => abs(a) < 1e-9 ? 0 : Math.atan2(a[1], a[0]) * 180 / Math.PI;
const S3 = Math.sqrt(3), A1 = polar(1, 120), A2 = polar(1, 240);

// ---- 1. Per-phase circuit, Examples 2-1 and 2-2 ----
export function threePhase({ conn, R, X, Rl, Xl }) {
  const V = 120;                                     // the book rounds 208/sqrt(3) to 120 V
  const Z = cx(R, X), Zy = conn === 'D' ? scale(Z, 1 / 3) : Z, Zl = cx(Rl, Xl);
  const I = div(cx(V), add(Zl, Zy)), IL = abs(I), Vy = IL * abs(Zy);
  const P = 3 * IL * IL * Zy[0], Q = 3 * IL * IL * Zy[1];
  const Pl = 3 * IL * IL * Rl, Ql = 3 * IL * IL * Xl, Pg = P + Pl, Qg = Q + Ql, Sg = Math.hypot(Pg, Qg);
  return {
    V, Zy: abs(Zy), Ry: Zy[0], Xy: Zy[1], IL, Iang: arg(I), Iph: conn === 'D' ? IL / S3 : IL,
    Vy, VLL: S3 * Vy, Vph: conn === 'D' ? S3 * Vy : Vy,
    P, Q, S: Math.hypot(P, Q), pf: Math.cos(Math.atan2(X, R)),
    Pl, Ql, Sl: Math.hypot(Pl, Ql), Pg, Qg, Sg, pfg: Pg / Sg,
  };
}

// ---- 2. Power triangle, Example 2-3 ----
export function powerTriangle({ Z1, th1, Z2, th2 }) {
  const V = 480, r = Math.PI / 180;
  const I1 = V / Z1, I2 = V / S3 / Z2;               // phase currents: load 1 delta, load 2 wye
  const S1 = 3 * V * I1, S2 = 3 * V / S3 * I2;
  const P1 = S1 * Math.cos(th1 * r), Q1 = S1 * Math.sin(th1 * r);
  const P2 = S2 * Math.cos(th2 * r), Q2 = S2 * Math.sin(th2 * r);
  const P = P1 + P2, Q = Q1 + Q2, S = Math.hypot(P, Q);
  return { V, I1, I2, IL1: S3 * I1, IL2: I2, S1, S2, P1, Q1, P2, Q2, P, Q, S, th: Math.atan2(Q, P) / r, pf: P / S, IL: S / (S3 * V), Isum: S3 * I1 + I2 };
}

// ---- 3. Two governors sharing a load, Example 6-2, equation 6-2 ----
export function droop({ f1, f2, s1, s2, PL }) {
  const f = (s1 * f1 + s2 * f2 - PL) / (s1 + s2);
  const P1 = s1 * (f1 - f), P2 = s2 * (f2 - f);
  return { f, P1, P2, PL, motoring: P1 < -1e-9 ? 1 : P2 < -1e-9 ? 2 : 0 };
}

// ---- 4. Line constants from geometry, Example 9-1, equations 9-1, 9-22 and 9-41 ----
export function lineConstants({ rad, D, len, f }) {
  const rho = 2.83e-8, mu = 4e-7 * Math.PI, eps = 8.854e-12, a = rad / 100, w = 2 * Math.PI * f;
  const r = rho * 1000 / (Math.PI * a * a);
  const l = mu / Math.PI * (0.25 + Math.log(D / a)) * 1000;     // H per km
  const c = Math.PI * eps / Math.log(D / a) * 1000;             // F per km
  const x = w * l, y = w * c;
  return { r, l, c, x, y, lm: l * 1e3, cn: c * 1e9, yu: y * 1e6, R: r * len, X: x * len, Y: y * len, Ys: y * len * 1e6, Xc: 1 / (y * len) / 1000, Ic: 8000 * y * len };
}

// ---- 5. Short and medium line, Examples 9-2 and 9-3, equations 9-49, 9-66 and 9-73 ----
export function lineVoltage({ S, th, len, model }, k = { r: 0.12, x: 0.88, y: 4.1e-6, VLL: 210 }) {
  const Z = cx(k.r * len, k.x * len), Y = cx(0, model === 'M' ? k.y * len : 0);
  const VR = k.VLL * 1000 / S3, I = S * 1e6 / (S3 * k.VLL * 1000), IR = polar(I, -th);
  const A = add(cx(1), scale(mul(Z, Y), 0.5)), C = mul(Y, add(cx(1), scale(mul(Z, Y), 0.25)));
  const VS = add(scale(A, VR), mul(Z, IR)), IS = add(scale(C, VR), mul(A, IR));
  const Pout = 3 * VR * I * Math.cos(th * Math.PI / 180), Pin = 3 * mul(VS, conj(IS))[0];
  const Vnl = abs(VS) / abs(A);                       // equation 9-66 with IR = 0
  return {
    Z, R: Z[0], X: Z[1], Yt: Y[1], A, C, Amag: abs(A), VR: VR / 1000, I, IRv: IR, VSv: VS,
    VS: abs(VS) / 1000, delta: arg(VS), VSLL: abs(VS) * S3 / 1000, IS: abs(IS), ISang: arg(IS),
    VRbook: (abs(VS) / VR - 1) * 100, VRtrue: (Vnl / VR - 1) * 100, VnlLL: Vnl * S3 / 1000,
    Pout: Pout / 1e6, Pin: Pin / 1e6, loss: (Pin - Pout) / 1e6, eff: Pout / Pin * 100, pf: Math.cos(th * Math.PI / 180),
    drop: (1 - VR / abs(VS)) * 100,
  };
}

// ---- 6. Per-unit system, Example 10-2, equations 10-6 to 10-8 ----
export function perUnit({ Sb, Vb, Rline, Xline }) {
  const V1 = Vb, V2 = V1 * 110 / 13.8, V3 = V2 * 14.4 / 120;
  const Zb = v => v * v / Sb, conv = (z, vg, sg, vn) => z * (vg / vn) ** 2 * (Sb / sg);
  const o = {
    V1, V2, V3, Z1: Zb(V1), Z2: Zb(V2), Z3: Zb(V3), I2: Sb * 1000 / (S3 * V2),
    RG: conv(.1, 13.8, 100, V1), XG: conv(.9, 13.8, 100, V1), RT1: conv(.01, 13.8, 100, V1), XT1: conv(.05, 13.8, 100, V1),
    RL: Rline / Zb(V2), XL: Xline / Zb(V2),
    RT2: conv(.01, 14.4, 50, V3), XT2: conv(.05, 14.4, 50, V3), RM: conv(.1, 13.8, 50, V3), XM: conv(1.1, 13.8, 50, V3),
    XGohm: .9 * 13.8 ** 2 / 100, XMohm: 1.1 * 13.8 ** 2 / 50, XLohm: Xline,
  };
  o.Xsum = o.XG + o.XT1 + o.XL + o.XT2 + o.XM; o.Xsumohm = o.Xsum * o.Z2;
  return o;
}

// ---- 7. Power flow, Example 11-2, equation 11-8 ----
export const PF_LINES = [[1, 2, .1, .4], [2, 3, .1, .5], [2, 4, .1, .4], [3, 4, .05, .2], [4, 1, .05, .2]];
export function yBus(lines = PF_LINES) {
  const Y = Array.from({ length: 4 }, () => Array.from({ length: 4 }, () => cx(0)));
  for (const [a, b, r, x] of lines) {
    const y = div(cx(1), cx(r, x)), i = a - 1, j = b - 1;
    Y[i][i] = add(Y[i][i], y); Y[j][j] = add(Y[j][j], y); Y[i][j] = sub(Y[i][j], y); Y[j][i] = sub(Y[j][i], y);
  }
  return Y;
}
/** Y can be passed in, so that a test can use the four-decimal matrix the book prints. */
export function powerFlow({ P2, P3, Q3, line5, rule }, Y = yBus(PF_LINES.filter((_, i) => line5 === 'in' || i !== 4))) {
  const load = [cx(0), cx(P2, .15), cx(P3, Q3), cx(.2, .1)];
  let V = Array.from({ length: 4 }, () => cx(1)), n = 0, ok = false;
  const history = [V.map(abs)];
  while (n < 400) {
    n++;
    const old = V.slice(), nw = V.slice();
    for (let i = 1; i < 4; i++) {
      const src = rule === 'new' ? nw : old;
      let t = div(scale(conj(load[i]), -1), conj(old[i]));
      for (let k = 0; k < 4; k++) if (k !== i) t = sub(t, mul(Y[i][k], src[k]));
      nw[i] = div(t, Y[i][i]);
    }
    V = nw; history.push(V.map(abs));
    if (V.some(v => !Number.isFinite(v[0] + v[1]) || abs(v) < .05 || abs(v) > 3)) break;
    if (V.every((v, i) => Math.abs(v[0] - old[i][0]) <= 1e-4 && Math.abs(v[1] - old[i][1]) <= 1e-4)) { ok = true; break; }
  }
  // A settled answer must also satisfy the power balance at every load bus.
  const inj = i => mul(V[i], conj(add(...Y[i].map((y, k) => mul(y, V[k])))));
  if (ok) ok = [1, 2, 3].every(i => abs(add(inj(i), load[i])) < 5e-3);
  if (!ok) return { ok: 0, n: null, V2: null, V3: null, V4: null, a2: null, a3: null, a4: null, Ps: null, Qs: null, loss: null, flows: PF_LINES.map(() => null), history };
  const s = inj(0);
  const flows = PF_LINES.map(([a, b, r, x], i) => i === 4 && line5 !== 'in' ? 0 : abs(div(sub(V[a - 1], V[b - 1]), cx(r, x))));
  return { ok: 1, n, V2: abs(V[1]), V3: abs(V[2]), V4: abs(V[3]), a2: arg(V[1]), a3: arg(V[2]), a4: arg(V[3]), Ps: s[0], Qs: s[1], loss: s[0] - P2 - P3 - .2, flows, history };
}

// ---- 8. Generator short circuit, Example 12-1, equations 12-1 to 12-4 ----
export function genFault({ Xpp, Xp, Xs, Tp, cyc }) {
  const Ib = 100e6 / (S3 * 13800), t = cyc / 60, Tpp = .04;
  const Ipp = Ib / Xpp, Ip = Ib / Xp, Iss = Ib / Xs;
  const at = s => { const a = (Ipp - Ip) * Math.exp(-s / Tpp), b = (Ip - Iss) * Math.exp(-s / Tp); return { a, b, I: a + b + Iss }; };
  const n = at(t);
  return { Ib, t, Ipp, Ip, Iss, Itot: 1.5 * Ipp, sub: n.a, tr: n.b, I: n.I, Ik: n.I / 1000, Ipu: n.I / Ib, at };
}

// ---- 9. Symmetrical components, Example 13-1, equations 13-23 to 13-29 ----
export function toSequence(Ia, Ib, Ic) {
  const t = 1 / 3;
  return [scale(add(Ia, Ib, Ic), t), scale(add(Ia, mul(A1, Ib), mul(A2, Ic)), t), scale(add(Ia, mul(A2, Ib), mul(A1, Ic)), t)];
}
export function toPhases(I0, I1, I2) {
  return [add(I0, I1, I2), add(I0, mul(A2, I1), mul(A1, I2)), add(I0, mul(A1, I1), mul(A2, I2))];
}
export function sequence({ Ia, Ib, angB, neutral, Ic, angC }) {
  const a = polar(Ia, 0), b = polar(Ib, angB);
  const c = neutral === 'on' ? polar(Ic, angC) : scale(add(a, b), -1);   // no neutral: the three must sum to zero
  const [z, p, n] = toSequence(a, b, c), N = add(a, b, c);
  return {
    a, b, c, z, p, n, Ia: abs(a), Ib: abs(b), Ic: abs(c) < 1e-9 ? 0 : abs(c), angC: arg(c),
    I0: abs(z) < 1e-9 ? 0 : abs(z), I1: abs(p) < 1e-9 ? 0 : abs(p), I2: abs(n) < 1e-9 ? 0 : abs(n), a0: arg(z), a1: arg(p), a2: arg(n), IN: abs(N) < 1e-9 ? 0 : abs(N),
    b1: mul(A2, p), c1: mul(A1, p), b2: mul(A1, n), c2: mul(A2, n),
  };
}

// ---- 10. Four kinds of fault on one line, Example 13-6, equations 13-38 to 13-40 and 13-65 to 13-69 ----
export function lineFault({ type, pos, X0L, gnd }) {
  const Zb = 138 ** 2 / 100, Ib = 100e3 / (S3 * 138), m = pos / 100, par = (a, b) => a * b / (a + b);
  const x1 = 19 / Zb, x0 = X0L / Zb;
  const Z1 = par(.15 + .08 + m * x1, .16 + .30 + (1 - m) * x1), Z2 = Z1;
  const left0 = .05 + .08 + m * x0;
  const Z0 = gnd === 'on' ? par(left0, .16 + (1 - m) * x0) : left0;      // ungrounded wye: no zero-sequence path on that side
  const j = x => cx(0, x), zero = cx(0);
  const calc = t => {
    let i1, i2 = zero, i0 = zero;
    if (t === '3P') i1 = div(cx(1), j(Z1));
    if (t === 'SLG') i1 = i2 = i0 = div(cx(1), j(Z1 + Z2 + Z0));
    if (t === 'LL') { i1 = div(cx(1), j(Z1 + Z2)); i2 = scale(i1, -1); }
    if (t === 'LLG') { i1 = div(cx(1), j(Z1 + par(Z2, Z0))); const v = sub(cx(1), mul(i1, j(Z1))); i2 = scale(div(v, j(Z2)), -1); i0 = scale(div(v, j(Z0)), -1); }
    const v1 = sub(cx(1), mul(i1, j(Z1))), v2 = scale(mul(i2, j(Z2)), -1), v0 = scale(mul(i0, j(Z0)), -1);
    const I = toPhases(i0, i1, i2), V = toPhases(v0, v1, v2);
    const mags = I.map(abs).map(x => x < 1e-9 ? 0 : x);
    return { i0, i1, i2, I, V, mags, vm: V.map(abs).map(x => x < 1e-9 ? 0 : x), Ig: 3 * abs(i0), max: Math.max(...mags) };
  };
  const r = calc(type), all = Object.fromEntries(['SLG', 'LL', 'LLG', '3P'].map(t => [t, calc(t).max * Ib]));
  return {
    Zb, Ib, Z1, Z2, Z0, I1: abs(r.i1), I2: abs(r.i2), I0: abs(r.i0), Ia: r.mags[0], Ib_: r.mags[1], Ic: r.mags[2],
    IaA: r.mags[0] * Ib, IbA: r.mags[1] * Ib, IcA: r.mags[2] * Ib, IgA: r.Ig * Ib, If: r.max, IfA: r.max * Ib,
    Va: r.vm[0], Vb: r.vm[1], Vc: r.vm[2], angB: arg(r.I[1]), angC: arg(r.I[2]), all,
  };
}

// ---- controls: range, step, book value ----
export const LESSON = {
  threephase: { solve: threePhase, inputs: {
    conn: { opts: ['Y', 'D'], book: 'Y' }, R: { min: 3, max: 30, step: .5, book: 12 }, X: { min: 0, max: 30, step: .5, book: 9 },
    Rl: { min: 0, max: 1, step: .02, book: .06 }, Xl: { min: 0, max: 2, step: .02, book: .12 } },
    cases: [{}, { conn: 'D' }] },
  triangle: { solve: powerTriangle, inputs: {
    Z1: { min: 5, max: 40, step: .5, book: 10 }, th1: { min: 0, max: 60, step: 1, book: 30 },
    Z2: { min: 2.5, max: 20, step: .5, book: 5 }, th2: { min: -60, max: 0, step: .01, book: -36.87 } }, cases: [{}] },
  droop: { solve: droop, inputs: {
    PL: { min: .5, max: 5, step: .1, book: 2.5 }, f1: { min: 60, max: 63, step: .1, book: 61.5 }, f2: { min: 60, max: 63, step: .1, book: 61 },
    s1: { min: .5, max: 3, step: .1, book: 1 }, s2: { min: .5, max: 3, step: .1, book: 1 } },
    cases: [{}, { PL: 3.5 }, { PL: 3.5, f2: 61.5 }] },
  geometry: { solve: lineConstants, inputs: {
    D: { min: .3, max: 5, step: .1, book: 1.2 }, rad: { min: .5, max: 4, step: .1, book: 2 }, len: { min: 5, max: 80, step: 1, book: 30 }, f: { opts: [50, 60], book: 60 } }, cases: [{}] },
  line: { solve: lineVoltage, inputs: {
    th: { min: -45, max: 45, step: .01, book: 31.79 }, S: { min: 10, max: 200, step: 5, book: 150 }, len: { min: 20, max: 240, step: 5, book: 140 }, model: { opts: ['S', 'M'], book: 'S' } },
    cases: [{}, { th: 0 }, { th: -31.79 }, { model: 'M' }] },
  perunit: { solve: perUnit, inputs: {
    Sb: { min: 25, max: 200, step: 5, book: 100 }, Vb: { min: 10, max: 20, step: .1, book: 13.8 }, Xline: { min: 10, max: 150, step: 1, book: 75 }, Rline: { min: 0, max: 40, step: 1, book: 15 } }, cases: [{}] },
  flow: { solve: powerFlow, inputs: {
    P3: { min: 0, max: .8, step: .02, book: .3 }, Q3: { min: -.3, max: .5, step: .05, book: .15 }, P2: { min: 0, max: .6, step: .02, book: .2 },
    line5: { opts: ['in', 'out'], book: 'in' }, rule: { opts: ['old', 'new'], book: 'old' } }, cases: [{}] },
  genfault: { solve: genFault, inputs: {
    cyc: { min: 0, max: 300, step: 1, book: 2 }, Xpp: { min: .08, max: .24, step: .01, book: .12 }, Xp: { min: .25, max: .5, step: .01, book: .25 },
    Xs: { min: .6, max: 2, step: .05, book: 1 }, Tp: { min: .3, max: 2, step: .05, book: 1.1 } },
    cases: [{ cyc: 0 }, {}, { cyc: 300 }] },
  sequence: { solve: sequence, inputs: {
    Ia: { min: 0, max: 20, step: .5, book: 10 }, Ib: { min: 0, max: 20, step: .5, book: 10 }, angB: { min: -180, max: 180, step: 5, book: -180 },
    neutral: { opts: ['off', 'on'], book: 'off' }, Ic: { min: 0, max: 20, step: .5, book: 0, when: { neutral: 'on' } }, angC: { min: -180, max: 180, step: 5, book: 0, when: { neutral: 'on' } } }, cases: [{}] },
  fault: { solve: lineFault, inputs: {
    type: { opts: ['SLG', 'LL', 'LLG', '3P'], book: 'SLG' }, pos: { min: 0, max: 100, step: 5, book: 100 }, X0L: { min: 19, max: 100, step: 1, book: 50 }, gnd: { opts: ['on', 'off'], book: 'on' } },
    cases: [{ type: '3P' }, {}, { type: 'LL' }, { type: 'LLG' }] },
};
export const ORDER = Object.keys(LESSON);
export const bookInputs = (id, i = 0) => ({ ...Object.fromEntries(Object.entries(LESSON[id].inputs).map(([k, v]) => [k, v.book])), ...LESSON[id].cases[i] });

/** Everything the page can show for one set of inputs: the inputs, the results, and the same results in the units used on the page. */
export function view(id, inputs) {
  const v = { ...inputs, ...LESSON[id].solve(inputs) };
  if (id === 'triangle') Object.assign(v, { P1k: v.P1 / 1e3, Q1k: v.Q1 / 1e3, P2k: v.P2 / 1e3, Q2k: v.Q2 / 1e3, Pk: v.P / 1e3, Qk: v.Q / 1e3, Sk: v.S / 1e3 });
  if (id === 'geometry') Object.assign(v, { am: v.rad / 100, ratio: v.D * 100 / v.rad, lnr: Math.log(v.D * 100 / v.rad) });
  if (id === 'line') Object.assign(v, { thn: -v.th, far: Math.abs(v.delta) > 30, volt: v.drop > 5 });
  if (id === 'flow') Object.assign(v, { Pload: v.P2 + v.P3 + .2, nosol: !v.ok });
  if (id === 'sequence') v.angCo = v.angC;
  return v;
}
