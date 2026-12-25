// Chapter 12: the feedback loop. Frequency response from exact transfer functions, and an averaged time-domain model
// of a load step. "Averaged" means the switching ripple is left out. Gains are ratios, phases radians, unless named otherwise.
const PI2 = 2 * Math.PI, dB = (x) => 20 * Math.log10(Math.max(x, 1e-12)), DEG = 180 / Math.PI;
export const RAMP = 4.2, VSEC = 14;                             // 14 V behind the rectifiers and a 4.2 V ramp give the book's gain of 1.67 and leave the duty room to rise
const G0 = (0.5 * VSEC / RAMP) * 0.5;                           // modulator, Eq. 12.1, times the sampling divider: 0.833, or -1.6 dB
export const lcGain = ({ L, C, rc, R, G }, f) => { const w = PI2 * f, n = w * rc * C, a = 1 - w * w * L * C * (1 + rc / R), b = w * (L / R + rc * C); return [(G * Math.hypot(1, n)) / Math.hypot(a, b), Math.atan(n) - Math.atan2(b, a)]; };
const lcBook = ({ L, C, rc, G }, f) => { const Fo = 1 / (PI2 * Math.sqrt(L * C)), Fe = rc > 0 ? 1 / (PI2 * rc * C) : Infinity; return G * (f <= Fo ? 1 : (Fo / f) ** 2) * (f <= Fe ? 1 : f / Fe); };   // straight lines, Fig. 12.5
// Error amplifier. Type 2: R1, R2, C1, C2. Type 3 adds R3 and C3 (Eqs. 12.4 and 12.10, without the C1 >> C2 shortcut).
export const eaGain = (a, f) => { const w = PI2 * f, z = w * a.R2 * a.C1, p = (z * a.C2) / (a.C1 + a.C2); let g = Math.hypot(1, z) / (w * a.R1 * (a.C1 + a.C2) * Math.hypot(1, p)), h = -Math.PI / 2 + Math.atan(z) - Math.atan(p); if (a.C3) { const z2 = w * (a.R1 + a.R3) * a.C3, p2 = w * a.R3 * a.C3; g *= Math.hypot(1, z2) / Math.hypot(1, p2); h += Math.atan(z2) - Math.atan(p2); } return [g, h]; };
const type2 = (R1, R2, Fz, Fp) => ({ R1, R2, C1: 1 / (PI2 * R2 * Fz), C2: 1 / (PI2 * R2 * Fp) });
const type3 = (R1, R2, Fz, Fp) => { const C3 = 1 / (PI2 * R1 * Fz); return { ...type2(R1, R2, Fz, Fp), C3, R3: 1 / (PI2 * C3 * Fp) }; };
// Bode table, crossover, phase margin, and how much gain can be lost before the loop oscillates (Sec. 12.15).
const N12 = 340, FLO = 10, FHI = 3e7;
export function margins(plant, a, k = 1) {
  const at = (f) => { const x = plant(f), y = eaGain(a, f); return { f, g: dB(x[0] * y[0] * k), ph: 180 + (x[1] + y[1]) * DEG, x: dB(x[0]), y: dB(y[0] * k) }; };
  const pts = Array.from({ length: N12 + 1 }, (_, i) => at(FLO * (FHI / FLO) ** (i / N12)));
  let Fc = 0, pm = 0, slack = Infinity, Fw = 0;
  const root = (lo, hi, up) => { for (let j = 0; j < 40; j++) { const m = Math.sqrt(lo * hi); up(at(m)) ? (lo = m) : (hi = m); } return at(Math.sqrt(lo * hi)); };
  for (let i = 1; i <= N12; i++) if (pts[i - 1].g > 0 && pts[i].g <= 0) { const q = root(pts[i - 1].f, pts[i].f, (z) => z.g > 0); Fc = q.f; pm = q.ph; }
  for (let i = 1; i <= N12; i++) if (pts[i - 1].ph * pts[i].ph < 0) { const s = Math.sign(pts[i - 1].ph), q = root(pts[i - 1].f, pts[i].f, (z) => z.ph * s > 0); if (q.g > 0 && q.g < slack && q.f < Fc) { slack = q.g; Fw = q.f; } }
  // Loss of gain k moves the crossover down. The loop is stable only while the phase at the crossover stays short of 360 degrees.
  return { pts, Fc, pm, slack: pm <= 0 ? 0 : Fw ? slack : 80, Fw, cond: Fw > 0, stable: Fc > 0 && pm > 0, at };
}
// Averaged step response. st: { L, C, rc } or flyback { K, C, rc }. IA to IB amps at t = 0.
export function stepSim({ kind, L, C, rc, K }, a, { IA, IB, win, k = () => 1 }) {
  const tau = Math.min(a.R2 * a.C2, a.C3 ? a.R3 * a.C3 : 1, kind === "fly" ? 1 : Math.sqrt(L * C) / 6), n = Math.round(Math.min(9000, Math.max(1200, win / (0.6 * tau)))), dt = win / n, fly = kind === "fly";
  const vm = fly ? 3 : RAMP, VE = fly ? 5 / (K * Math.sqrt(5 / IA)) : 5 / (0.5 * VSEC) * RAMP, out = [];
  const f = (x, t) => {
    const [i, v, v1, v2, v3] = x, R = 5 / (t >= 0 ? IB : IA), vea = Math.max(0, Math.min(vm, VE + v2));
    let is = i, vo; if (fly) { const P = (K * vea) ** 2; vo = v; for (let j = 0; j < 3; j++) { is = P / Math.max(0.5, vo); vo = (v + rc * is) / (1 + rc / R); } } else vo = (v + rc * i) / (1 + rc / R);
    const e = 0.5 * (vo - 5), io = vo / R, ic = is - io, i3 = a.C3 ? (e - v3) / a.R3 : 0, ia = (e / a.R1 + i3) * k(t), i2 = (v2 - v1) / a.R2;
    let d2 = (-ia - i2) / a.C2; if ((v2 + VE >= vm && d2 > 0) || (v2 + VE <= 0 && d2 < 0)) d2 = 0;
    const vs = fly ? 0 : (0.5 * VSEC * vea) / RAMP; let di = fly ? 0 : (vs - vo) / L; if (!fly && i <= 0 && di < 0) di = 0;
    return [[di, ic / C, i2 / a.C1, d2, i3 / (a.C3 || 1)], { t, vo, vea, is, ic, io, vs, i2, icap2: d2 * a.C2, v1, v2, i1: e / a.R1, i3 }];
  };
  let x = [fly ? 0 : IA, 5, 0, 0, 0]; const t0 = -win * 0.1, every = Math.max(1, Math.floor(n / 600));
  let lo = 5, hi = 5, settle = 0;
  for (let j = 0; j <= n; j++) { const t = t0 + j * dt, [d1, o] = f(x, t); if (j % every === 0 || j === n) out.push(o); if (t > 0) { lo = Math.min(lo, o.vo); hi = Math.max(hi, o.vo); if (Math.abs(o.vo - 5) > 0.01) settle = t; } const [d2] = f(x.map((q, m) => q + (d1[m] * dt) / 2), t + dt / 2); x = x.map((q, m) => q + d2[m] * dt); if (!fly) x[0] = Math.max(0, x[0]); x[3] = Math.max(-VE, Math.min(vm - VE, x[3])); }
  return { out, dip: 5 - lo, over: hi - 5, settle: settle > 0.85 * win ? Infinity : settle, win };
}
const lag = (x) => (x[1] * -DEG);

// 1. The filter alone, probed with a sine wave. Secs. 12.2.3 and 12.9.
export function lcFilter({ f, C, L, RC, Io, esr = "yes" }) {
  const rc = esr === "yes" ? RC / C : 0, p = { L, C, rc, R: 5 / Io, G: 1 }, x = lcGain(p, f), Fo = 1 / (PI2 * Math.sqrt(L * C)), Fe = rc ? 1 / (PI2 * RC) : Infinity;
  return { loop: "sine", T: 2 / f, Ton: 0, p, rc, Fo, Fe, g: dB(x[0]), lag: lag(x), gt: dB(x[0] * G0), gBook: dB(lcBook(p, f)), lagBook: 180 - (rc ? Math.atan(f / Fe) * DEG : 0), Q: p.R / Math.sqrt(L / C), x };
}
// 2 and 3. Forward converter with a Type 2 or Type 3 amplifier. The amplifier is designed for the book's parts; the sliders then change the real ones.
export const FWD = { L: 15e-6, C: 2600e-6, RC: 65e-6 }, FWD3 = { L: 30e-6, C: 2600e-6 };
const common = (m, s) => ({ ...m, g120: m.at(120).g, margin360: 360 - m.pm, dip: s.dip, settle: s.settle, sim: s, T: s.win, Ton: 0, loop: "step" });
export function loop2({ K, F, C, RC, Io }) {
  const need = 1 / lcBook({ ...FWD, rc: FWD.RC / FWD.C, G: G0 }, F), a = type2(1e3, 1e3 * need, F / K, F * K), rc = RC / C, p = { L: FWD.L, C, rc, R: 5 / Io, G: G0 }, m = margins((f) => lcGain(p, f), a);
  const s = stepSim({ L: p.L, C, rc }, a, { IA: Io / 2, IB: Io, win: 400e-6 }), Fe = 1 / (PI2 * RC);
  return { ...common(m, s), a, need: dB(need), Fz: F / K, Fp: F * K, Fe, Fo: 1 / (PI2 * Math.sqrt(p.L * C)), eaLag: 270 - Math.atan(K) * DEG + Math.atan(1 / K) * DEG, lcLag: 180 - Math.atan(F / Fe) * DEG, pmBook: 360 - (270 - Math.atan(K) * DEG + Math.atan(1 / K) * DEG) - (180 - Math.atan(F * PI2 * FWD.RC) * DEG), rip: 2 * rc * 0.5 * eaGain(a, 1e5)[0] };
}
export function loop3({ K, F, C, RC, Io }) {
  const need = 1 / lcBook({ ...FWD3, rc: 0, G: G0 }, F), a = type3(1e3, (1e3 * need) / K, F / K, F * K), rc = RC / C, p = { L: FWD3.L, C, rc, R: 5 / Io, G: G0 }, m = margins((f) => lcGain(p, f), a);
  const s = stepSim({ L: p.L, C, rc }, a, { IA: Io / 2, IB: Io, win: 1e-3 });
  return { ...common(m, s), a, need: dB(need), Fz: F / K, Fp: F * K, Fo: 1 / (PI2 * Math.sqrt(p.L * C)), eaLag: 270 - 2 * Math.atan(K) * DEG + 2 * Math.atan(1 / K) * DEG, lcLag: 180, pmBook: 180 - (270 - 2 * Math.atan(K) * DEG + 2 * Math.atan(1 / K) * DEG) };
}
// 4. The same Type 3 loop while some of its gain is missing. Sec. 12.15. The gain returns 2.4 ms after the step.
export const BACK = 2.4e-3;
export function condLoop({ K, drop, Io }) {
  const r = loop3({ K, F: 1e4, C: FWD3.C, RC: 0, Io }), k = 10 ** (-drop / 20), p = { L: FWD3.L, C: FWD3.C, rc: 0, R: 5 / Io, G: G0 }, m = margins((f) => lcGain(p, f), r.a, k), full = margins((f) => lcGain(p, f), r.a);
  const s = stepSim(p, r.a, { IA: Io / 2, IB: Io, win: 4e-3, k: (t) => (t < BACK ? k : 1) }), w = (A, B) => { const v = s.out.filter((q) => q.t >= A && q.t < B).map((q) => q.vo); return Math.max(...v) - Math.min(...v); };
  return { ...common(m, s), a: r.a, Fz: r.Fz, Fp: r.Fp, slack: full.slack, Fw: full.Fw, cond: full.cond, pmFull: full.pm, FcFull: full.Fc, full, Fo: r.Fo, swing: w(BACK * 0.7, BACK), safe: full.cond ? drop < full.slack : true };
}
// 5. Discontinuous flyback. Secs. 12.16 to 12.18. A fixed on-time delivers fixed power, not fixed current. That puts the pole at twice
// the book's frequency; the sampling divider, which the book leaves out, halves the gain. Above the pole the two cancel.
const LP = 56.6e-6, TF = 20e-6;
export function flyLoop({ Io, Vdc, Fz, Fp, C }) {
  const Ro = 5 / Io, rc = 65e-6 / C, K = (Vdc / 3) * Math.sqrt((0.4 * TF) / LP), Gdc = K * Math.sqrt(Ro), F1 = 1 / (PI2 * Ro * C), Fe = 1 / (PI2 * 65e-6);
  // Small-signal: a current source of 2P/(Vea Vo), with the load and the constant-power slope both damping the capacitor.
  const Vea = 5 / Gdc, gi = (2 * Io) / Vea, Rp = Ro, plant = (f) => { const w = PI2 * f, zr = rc, zi = -1 / (w * C), y1 = 1 / Ro + 1 / Rp, d = zr * zr + zi * zi, yr = y1 + zr / d, yi = -zi / d, m = Math.hypot(yr, yi); return [(0.5 * gi) / m, -Math.atan2(yi, yr)]; };
  const book = (f) => Gdc / Math.max(1, f / F1) * Math.max(1, f / Fe), G49 = (49 / 3) * Math.sqrt((0.4 * 0.5 * TF) / LP), need = 1 / (G49 * (1 / (PI2 * 0.5 * 5000e-6)) / Fe), R2 = 1e3 * need * (1e4 / Fp), a = type2(1e3, R2, Fz, Fp), m = margins(plant, a);
  const s = stepSim({ kind: "fly", C, rc, K }, a, { IA: Io / 2, IB: Io, win: 2e-3 });
  return { ...common(m, s), a, Gdc, F1, Fe, F1true: 2 * F1, book, Vea, need: dB(need), Ro, rc };
}
// Signals at every part, one point list per part over the window. Phase 0.1 is the moment of the step.
export function waves12(id, s, r) {
  const T = r.T; let rows, g;
  if (r.loop === "sine") {
    const n = 160, { p } = r, w = PI2 * s.f, H = r.x[0], h = r.x[1];              // 1 V sine on top of 5 V at the filter's input
    const vo = (q) => H * Math.sin(q + h);
    // capacitor voltage from Vo: Vc = Vo / (1 + s rc C)
    const wc = w * p.rc * p.C, A = 1 / Math.hypot(1, wc), th = -Math.atan(wc), ic = (q) => H * A * w * p.C * Math.cos(q + h + th);
    rows = Array.from({ length: n + 1 }, (_, k) => { const x = k / n, q = 4 * Math.PI * x; return { x, vi: Math.sin(q), vo: vo(q), ic: ic(q), il: ic(q) + vo(q) / p.R, io: vo(q) / p.R }; }); g = (f) => rows.map((q) => [q.x, f(q)]);
    return { T, on: 0, list: [{ part: "D1", v: g((q) => q.vi), i: g((q) => q.il) }, { part: "L", v: g((q) => q.vi - q.vo), i: g((q) => q.il) }, { part: "Co", v: g((q) => q.vo), i: g((q) => q.ic), ac: true }, { part: "Load", v: g((q) => q.vo), i: g((q) => q.io), ac: true }] };
  }
  const o = r.sim.out, a = r.a, fly = id === "flyloop", t3 = !!a.C3; g = (f) => o.map((q) => [Math.min(1, Math.max(0, q.t / T + 0.1)), f(q)]);
  const L = [{ part: "Load", v: g((q) => q.vo), i: g((q) => q.io) }, { part: "Co", v: g((q) => q.vo - 5), i: g((q) => q.ic), dev: true }];
  if (fly) L.push({ part: "L", v: g((q) => q.vo + 1), i: g((q) => q.is) }); else L.push({ part: "L", v: g((q) => q.vs - q.vo), i: g((q) => q.is) }, { part: "D1", v: g((q) => q.vs), i: g((q) => q.is) });
  L.push({ part: "EA", v: g((q) => q.vea), i: g((q) => -(q.i1 + q.i3)), micro: true }, { part: "R2", v: g((q) => q.i2 * a.R2), i: g((q) => q.i2), micro: true }, { part: "C1", v: g((q) => q.v1), i: g((q) => q.i2), micro: true }, { part: "C2", v: g((q) => q.v2), i: g((q) => q.icap2), micro: true });
  if (t3) L.push({ part: "C3", v: g((q) => 0.5 * (q.vo - 5) - q.i3 * a.R3), i: g((q) => q.i3), micro: true });
  L.push({ part: "Ctl", duty: g((q) => (fly ? q.vea / 3 : (0.5 * q.vea) / RAMP)) });
  return { T, on: 0, list: L };
}
