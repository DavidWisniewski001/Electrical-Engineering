// Chapter 2: push-pull and forward converters. Pure functions in SI units, no drawing and no text.
const MU0 = 4e-7 * Math.PI, sat = { lo: 38, hi: 60 };
// The core of the book's gap example, Ferroxcube 783E608-3C8: area m2, path m, permeability (p. 90; area from Table 7.1).
export const CORE2 = { Ae: 1.81e-4, lm: 0.097, mu: 2300 };
export const lmOf = (N, gap = 0) => (MU0 * N * N * CORE2.Ae) / (gap + CORE2.lm / CORE2.mu);   // Eqs. 2.38 and 2.39

// Buck-type output fed by pulses of height V (after the diode), h apart. Returns the on-time that holds Vt at Io.
const pulse = (V, Vt, Io, L, h) => { const ccm = (Vt / V) * h, dI = (Vt * (h - ccm)) / L; if (Io >= dI / 2) return { ton: ccm, dI, dry: 0, tf: h - ccm, crit: dI / 2 }; const ton = Math.sqrt((2 * L * h * Io * Vt) / (V * (V - Vt))), tf = (ton * (V - Vt)) / Vt; return { ton, dI: ((V - Vt) * ton) / L, tf, dry: h - ton - tf, crit: dI / 2 }; };

// Master and slave outputs, Eqs. 2.1 to 2.3, plus winding resistance and a choke that can run dry.
export const M2 = { Np: 16, Nm: 3, Vm: 5, Rm: 5e-3, Rs: 0.15, Ls: 75e-6, T: 20e-6 };
export function slaves({ Vdc, Im, Is, Ns, Lm }) {
  const { Np, Nm, Vm, Rm, Rs, Ls, T } = M2, h = T / 2, V = ((Vdc - 1) * Nm) / Np - 0.5, a = pulse(V, Vm + Im * Rm, Im, Lm, h), ton = a.ton;
  const Vp = ((Vdc - 1) * Ns) / Np, W = Vp - 1, flat = (W * ton) / h, dI = (flat * (h - ton)) / Ls;
  let Vx = flat, sdry = false; if (Is < dI / 2) { const k = (ton * ton * W) / (2 * Ls * h); Vx = (W * k) / (Is + k); sdry = true; }
  const Vs = Vx - Is * Rs, dIs = ((W - Vx) * ton) / Ls, tfs = Math.min(h - ton, (ton * (W - Vx)) / Vx);
  return { pw: "slave", T, h, Ton: ton, Tr: h - ton, a, V, Vs, step: ((Vdc - 1) * 2 * ton) / (Np * T), duty: ton / h, dry: a.crit, dryS: dI / 2, isDry: a.dry > 1e-12, W, Vx, dIs, tfs, sdry, Ipk: ((Im + (a.dry ? 0 : 0)) * Nm + Is * Ns) / Np, Vsp: V + 0.5, Vp };
}

// Flux walking. One half conducts dt longer than the other. The primary's resistance is what stops the walk.
const W2 = { N: 5, Vdc: 38, ton: 8e-6, T: 20e-6, R: 0.02, Bk: 0.36 };
const magI = (B, gap) => { const q = (B / W2.Bk) ** 2, k = q * q * q; return (B * ((CORE2.lm / (MU0 * CORE2.mu)) * (1 + k * k) + gap / MU0)) / W2.N; };
function halfRun(B, sign, ton, If, R, gap, out, n = 40) {
  const h = ton / n, k = W2.N * CORE2.Ae, f = (b) => (sign * (W2.Vdc - 1 - (If + sign * magI(b, gap)) * R)) / k, cap = (b) => Math.max(-0.6, Math.min(0.6, b));
  for (let i = 0; i < n; i++) { if (out) out.push([(i / n) * ton, B]); const a = f(B), b = f(cap(B + a * h)); B = cap(B + ((a + b) / 2) * h); }
  if (out) out.push([ton, B]); return B;
}
// Between pulses the rectifiers share the choke current, and that holds the flux, but only for a magnetizing current up to If.
// Any excess flows through the diode across the other transistor and drives the flux back at once. dead: time available.
const holdB = (sign, If, gap) => { let lo = 0, hi = 0.6; for (let i = 0; i < 22; i++) { const m = (lo + hi) / 2; if (magI(m, gap) > If) hi = m; else lo = m; } return sign * lo; };
const slew = (W2.Vdc + 1) / (W2.N * CORE2.Ae), rest = (B, bh, dead) => (Math.abs(B) <= Math.abs(bh) ? [B, 0] : (Math.abs(B - bh) / slew <= dead ? [bh, Math.abs(B - bh) / slew] : [B - Math.sign(B) * slew * dead, dead]));
const cycle2 = (B, dt, If, R, gap, bh, o) => {
  const a = halfRun(B, 1, W2.ton + dt, If, R, gap, o && o.b1), [b, x1] = rest(a, a > 0 ? bh : -bh, W2.T / 2 - W2.ton - dt), c = halfRun(b, -1, W2.ton, If, R, gap, o && o.b2), [d, x2] = rest(c, c > 0 ? bh : -bh, W2.T / 2 - W2.ton);
  if (o) Object.assign(o, { top: a, x1, low: c, x2, B2: b, B1: d }); return d;
};
export function stair(s, cycles = 300) { const If = (1.56 * s.Po) / W2.Vdc, R = W2.R + s.Rx, bh = holdB(1, If, s.gap), o = []; let B = -halfB(); for (let k = 0; k <= cycles; k++) { const q = {}; B = cycle2(B, s.dt, If, R, s.gap, bh, q); o.push([k, q.top]); } return o; }
const halfB = () => ((W2.Vdc - 1) * W2.ton) / (2 * W2.N * CORE2.Ae);
export function walk(s) {
  const { dt, Rx, gap, Po } = s, If = (1.56 * Po) / W2.Vdc, R = W2.R + Rx, bh = holdB(1, If, gap); let lo = -0.6, hi = 0.6;
  for (let i = 0; i < 30; i++) { const m = (lo + hi) / 2; if (cycle2(m, dt, If, R, gap, bh) > m) lo = m; else hi = m; }
  const o = { b1: [], b2: [] }; cycle2((lo + hi) / 2, dt, If, R, gap, bh, o);
  const { b1, b2, top, low, x1, x2 } = o, I1 = If + magI(top, gap), I2 = If - magI(low, gap), rms = (q, z) => q.reduce((a, [, B]) => a + (If + z * magI(B, gap)) ** 2, 0) / q.length;
  return { pw: "walk", T: W2.T, h: W2.T / 2, Ton: W2.ton + dt, Tr: W2.T / 2 - W2.ton - dt, If, b1, b2, x1, x2, B2: o.B2, B1: o.B1, gap, step: ((W2.Vdc - 1) * dt) / (W2.N * CORE2.Ae), Bpk: Math.max(top, -low), I1, I2, uneven: I1 / I2 - 1, Pr: Rx * (rms(b1, 1) * (W2.ton + dt) + rms(b2, -1) * W2.ton) / W2.T, Lm: lmOf(W2.N, gap), Ims: magI(halfB(), gap) };
}

// Transistor stress and heat in a push-pull, Eqs. 2.9 and 2.15 to 2.17. Current is set at the lowest input, overlap loss at the highest.
export function pushHeat({ Po, Vhi, Ts, f }) {
  const T = 1 / f, Ip = (1.56 * Po) / sat.lo, Pdc = (0.624 * Po) / sat.lo, Pac = 2 * Ip * Vhi * Ts * f, Ton = (0.4 * T * (sat.lo - 1)) / (Vhi - 1);
  return { pw: "heat", T, h: T / 2, Ton, Tr: T / 2 - Ton, Ip, Vp: 2.6 * Vhi, Pdc, Pac, P: Pdc + Pac, ratio: Pac / Pdc, fits: Ton + 2 * Ts < T / 2 };
}

// Reset winding with its own number of turns, Eqs. 2.30 to 2.34. D is the longest on-time, as a share of the period.
export function reset({ n, D, Po, Vlo, Vhi }) {
  const T = 20e-6, Ton = D * T, Tset = n * Ton, use = D * (1 + n), N = 10, Lm = lmOf(N, 1.016e-4), Im = ((Vlo - 1) * Ton) / Lm;
  return { pw: "one", T, h: T, Ton, Tr: T - Ton, Tset, use, ok: use <= 1 + 1e-9, rule: use <= 0.8 + 1e-9, Ip: Po / (0.8 * Vlo * D), Vms: 1.3 * Vhi * (1 + 1 / n), Dmax: 0.8 / (1 + n), n, Im, dB: ((Vlo - 1) * Ton) / (N * CORE2.Ae), Vdc: Vlo };
}

// Three ways to build a forward converter from the AC line: one transistor, two in series, or two converters taking turns.
export function ends({ Vac, Po, Vo, trans, kind }) {
  const T = 20e-6, up = 1.1 * (1 + trans), Vhi = 1.41 * Vac * up, Vlo = (1.41 * Vac) / up, two = kind === "pair", D = 0.4;
  const Ip = (3.13 * Po) / Vlo / (two ? 2 : 1), Vq = kind === "double" ? Vhi : 2.6 * Vhi, Vfw = Vo / (two ? 0.8 : 0.4), Ton = (D * T * Vlo) / Vhi, N = Math.max(4, Math.round((Vlo * 8e-6) / (0.16 * CORE2.Ae))), Lm = lmOf(N, 1.016e-4);
  return { pw: kind, T, h: T, Ton, Tr: T - Ton, Tset: Ton, Vhi, Vlo, Ip, Vq, Vfw, Vfwh: (Vfw * Vhi) / Vlo, sw: (Vq * Ip * (kind === "one" ? 1 : 2)) / Po, fr: two ? 100e3 : 50e3, n: 1, Im: ((Vhi - 1) * Ton) / Lm, dB: ((Vhi - 1) * Ton) / (N * CORE2.Ae), Vdc: Vhi, ok: true, Io: Po / Vo };
}

// ---- Waveforms. g(t) returns every signal at time t; between two breakpoints each signal is a straight line.
export const trace = (T, cuts, g, k, j) => { const c = [...new Set([0, T, ...cuts.filter((t) => t > 0 && t < T)])].sort((a, b) => a - b), o = []; for (let i = 1; i < c.length; i++) { const e = (c[i] - c[i - 1]) * 1e-6; if (c[i] - c[i - 1] < T * 1e-9) continue; o.push([c[i - 1] / T, g(c[i - 1] + e)[k][j]], [c[i] / T, g(c[i] - e)[k][j]]); } o[0][0] = 0; o.at(-1)[0] = 1; return o; };
export const flat = (v) => [[0, v], [1, v]];
export function waves02(id, s, r) {
  const T = r.T, push = r.pw === "slave" || r.pw === "walk" || r.pw === "heat", pair = r.pw === "pair", h = T / 2;
  let g, cuts, Vdc = s.Vdc ?? r.Vdc, Vo, Io, parts, extra = [];
  if (push) {
    if (r.pw === "walk") Vdc = W2.Vdc; if (r.pw === "heat") Vdc = s.Vhi;
    const t1 = r.Ton, t2 = r.pw === "walk" ? W2.ton : r.Ton, sl = r.pw === "slave";
    Vo = 5; Io = sl ? s.Im : (r.pw === "walk" ? s.Po : s.Po) / 5;
    const V = sl ? r.V : (Vo * h) / t1, Vt = sl ? Vo + s.Im * M2.Rm : Vo, L = sl ? s.Lm : ((r.pw === "heat" ? 2 : 0.5) * Vo * T) / Io, tf = sl ? r.a.tf : h - t1, dI = sl ? r.a.dI : (Vt * (h - t1)) / L, dry = sl && r.a.dry > 1e-12, base = dry ? 0 : Io - dI / 2;
    const np = sl ? M2.Np / M2.Nm : 0, k = sl ? M2.Nm / M2.Np : (r.pw === "walk" ? r.If : r.Ip) / Io, Np = sl ? M2.Np : W2.N, Vsp = V + 0.5, Lm = sl ? lmOf(16) / 3 : r.pw === "walk" ? r.Lm : lmOf(5), dm = r.pw === "heat" ? 0.1 * r.Ip : ((Vdc - 1) * t1) / Lm / 2, x0 = sl ? np : Io / (k * Io);
    const iL = (t) => { const q = t % h; return q < t1 ? base + (dI * q) / t1 : q < t1 + tf ? base + dI * (1 - (q - t1) / tf) : base; };
    const Bw = (t) => { const q = t < h ? t : t - h, a = t < h ? r.b1 : r.b2, e = t < h ? t1 : t2; if (q >= e) { const z0 = a.at(-1)[1], z1 = t < h ? r.B2 : r.B1, w = t < h ? r.x1 : r.x2; return q - e < w ? z0 + ((z1 - z0) * (q - e)) / w : z1; } const j = Math.min(a.length - 2, Math.floor((q / e) * (a.length - 1))), z = (q - a[j][0]) / (a[j + 1][0] - a[j][0]); return a[j][1] + z * (a[j + 1][1] - a[j][1]); };
    const Bn = (t) => { const pk = r.pw === "heat" ? 0.16 : ((Vdc - 1) * t1) / (2 * Np * (sl ? 0.6e-4 : CORE2.Ae)), q = t % h, a = q < t1 ? -pk + (2 * pk * q) / t1 : pk; return t < h ? a : -a; }, B = r.pw === "walk" ? Bw : Bn;
    const im = (t) => (r.pw === "walk" ? magI(Bw(t), r.gap) : (Bn(t) / Bn(t1)) * dm);
    const iLs = (t) => { const q = t % h, b = r.sdry ? 0 : s.Is - r.dIs / 2; return q < t1 ? b + (r.dIs * q) / t1 : q < t1 + r.tfs ? b + r.dIs * (1 - (q - t1) / r.tfs) : b; };
    g = (t) => {
      const q = t % h, first = t < h, on = q < (first ? t1 : t2), a = on && first, b = on && !first, l = iL(t), ls = sl ? iLs(t) : 0, pk = l * k + (sl ? (ls * s.Ns) / M2.Np : 0), i1 = a ? pk + im(t) : 0, i2 = b ? pk - im(t) : 0;
      const x = Math.max(-l, Math.min(l, im(t) * x0)), dead = !on, back = r.pw === "walk" && dead && q - (first ? t1 : t2) < (first ? r.x1 : r.x2), i = { a: a ? l : dead ? (l - x) / 2 : 0, b: b ? l : dead ? (l + x) / 2 : 0 }, free = q < t1 + tf || !dry, o = {};
      o.Q1 = [a ? 1 : b ? 2 * Vdc - 1 : Vdc, i1]; o.Q2 = [b ? 1 : a ? 2 * Vdc - 1 : Vdc, i2]; o.T1 = [a ? Vdc - 1 : b ? 1 - Vdc : 0, i1, B(t)];
      o.D1 = [a ? 0.5 : b ? 0.5 - 2 * Vsp : free ? 0.5 : -Vt, i.a]; o.D2 = [b ? 0.5 : a ? 0.5 - 2 * Vsp : free ? 0.5 : -Vt, i.b];
      if (back) { const u = Vdc + 1, Z = [-1, -Math.max(0, Math.abs(im(t)) - pk)], Y = [2 * Vdc + 1, 0]; o.Q1 = first ? Y : Z; o.Q2 = first ? Z : Y; o.T1 = [first ? -u : u, 0, B(t)]; o.D1 = first ? [0.5 - 2 * Vsp, 0] : [0.5, l]; o.D2 = first ? [0.5, l] : [0.5 - 2 * Vsp, 0]; o.Cin = [Vdc, Z[1] * -1]; }
      const lon = q < t1; o.L = [lon ? V - Vt : free ? -Vt : 0, l]; o.Co = [Vo, l - Io]; if (!back) o.Cin = [Vdc, -i1 - i2];
      if (sl) { const lf = q < t1 + r.tfs || !r.sdry; o.Ls = [lon ? r.W - r.Vx : lf ? -r.Vx : 0, ls]; o.Ds = [a ? 1 : b ? 1 - 2 * r.Vp : lf ? 1 : -r.Vx, a ? ls : b ? 0 : ls / 2]; o.Cs = [r.Vs, ls - s.Is]; }
      return o;
    };
    cuts = [t1, h, h + t2, h + t1]; if (dry) cuts.push(t1 + tf, h + t1 + tf); if (sl && r.sdry) cuts.push(t1 + r.tfs, h + t1 + r.tfs);
    if (r.pw === "walk") for (let i = 1; i < 40; i++) cuts.push((t1 * i) / 40, h + (t2 * i) / 40); if (r.pw === "walk") cuts.push(t1 + r.x1, h + t2 + r.x2);
    parts = ["Q1", "Q2", "T1", "D1", "D2", "L", "Co"]; if (sl) extra = ["Ds", "Ls", "Cs"];
  } else {
    const two = r.pw === "double", ton = r.Ton, n = r.n, m = pair ? 2 : 1, H = T / m, end = pair && Math.abs(ton + r.Tset - h) < T * 1e-3 ? h : Math.min(T, ton + r.Tset), left = r.ok ? 0 : 1 - (T - ton) / r.Tset;
    Vo = s.Vo ?? 12; Io = s.Po / Vo; const V = (Vo * H) / ton, L = pair ? (0.5 * Vo * T) / Io : (3 * Vo * T) / Io, dI = (Vo * (H - ton)) / L, Vsp = V + 0.5, k = r.Ip / Io;
    const iL = (t) => { const q = t % H; return Io - dI / 2 + (q < ton ? (dI * q) / ton : dI * (1 - (q - ton) / (H - ton))); }, lon = (t) => t % H < ton;
    const st = (t) => { const q = ((t % T) + T) % T; return q < ton ? "on" : q < end ? "set" : "idle"; };                    // state of one converter
    const mag = (t) => { const q = ((t % T) + T) % T, lo = left / (1 - left || 1); const f = q < ton ? lo + q / ton : q < end ? 1 + lo - (q - ton) / r.Tset : 0; return f; };
    const conv = (t, i) => { const z = st(t), on = z === "on", f = mag(t); return { z, v: on ? Vdc - 1 : z === "set" ? -(Vdc - 1) / n : 0, sec: on ? Vsp : z === "set" ? -Vsp / n : 0, q: on ? i * k + r.Im * f : 0, im: z === "set" ? (r.Im * f) / n : 0, B: r.dB * f }; };
    g = (t) => {
      const l = iL(t), on = lon(t), a = conv(t, l), b = pair ? conv(t - h, l) : null, cath = on ? V : 0, o = {};
      if (two) { const v = a.z === "on" ? 0.5 : a.z === "set" ? Vdc : Vdc / 2, d = a.z === "on" ? 0.5 - Vdc : a.z === "set" ? 0.5 : -Vdc / 2; o.Q1 = [v, a.q]; o.Q2 = [v, a.q]; o.Da = [d, a.im]; o.Db = [d, a.im]; }
      else { const sw = (c) => [c.z === "on" ? 1 : c.z === "set" ? Vdc + (Vdc - 1) / n : Vdc, c.q], rd = (c) => [c.z === "on" ? -Vdc - (Vdc - 1) * n : c.z === "set" ? 1 : -Vdc, c.im]; o.Q1 = sw(a); o.Da = rd(a); if (pair) { o.Q2 = sw(b); o.Db = rd(b); } }
      o.T1 = [a.v, a.q, a.B]; o.D1 = [a.z === "on" ? 0.5 : a.sec - cath, a.z === "on" ? l : 0]; const fw = [on ? -V : 0.5, on ? 0 : l];
      if (pair) { o.T2 = [b.v, b.q, b.B]; o.D2 = [b.z === "on" ? 0.5 : b.sec - cath, b.z === "on" ? l : 0]; o.D3 = fw; } else o.D2 = fw;
      o.L = [on ? V - Vo : -Vo, l]; o.Co = [Vo, l - Io]; o.Cin = [Vdc, (two ? a.im : a.im + (b ? b.im : 0)) - a.q - (b ? b.q : 0)];
      return o;
    };
    cuts = [ton, end]; if (pair) cuts.push(h, h + ton, (h + end) % T);
    parts = pair ? ["Q1", "Q2", "T1", "T2", "Da", "Db", "D1", "D2", "D3", "L", "Co"] : two ? ["Q1", "Q2", "Da", "Db", "T1", "D1", "D2", "L", "Co"] : ["Q1", "Da", "T1", "D1", "D2", "L", "Co"];
  }
  const tr = (p, j) => trace(T, cuts, g, p, j), list = parts.map((p) => ({ part: p, v: tr(p, 0), i: tr(p, 1), ...(p[0] === "T" ? { vk: "priV", fx: tr(p, 2) } : {}) }));
  const cin = tr("Cin", 1); let mean = 0; for (let j = 1; j < cin.length; j++) mean += ((cin[j][0] - cin[j - 1][0]) * (cin[j][1] + cin[j - 1][1])) / 2;
  if (r.pw === "heat") {                                               // Fig. 2.9: the voltage climbs first, then the current falls
    const e = s.Ts / T, fix = (q, z) => { const D = r.Ton / T, I = at(q.i, z + D - 1e-9), wrap = (o) => o; q.v = q.v.flatMap((p, i, a) => { if (Math.abs(p[0] - z - D) < 1e-9 && i && Math.abs(a[i - 1][0] - p[0]) < 1e-9) return [[p[0] + e, 2 * Vdc], [p[0] + 2 * e, 2 * Vdc], [p[0] + 2 * e, Vdc]]; return [p]; }); q.i = q.i.flatMap((p, i, a) => { if (Math.abs(p[0] - z - D) < 1e-9 && i && Math.abs(a[i - 1][0] - p[0]) < 1e-9) return [[p[0], I], [p[0] + e, I], [p[0] + 2 * e, 0]]; return [p]; });
      const xs = [...new Set([...q.v.map((p) => p[0]), ...q.i.map((p) => p[0])])].sort((a, b) => a - b), side = (o, x, d) => at(o, Math.min(1, Math.max(0, x + d))); q.p = xs.flatMap((x, i) => { const v = [[x, side(q.v, x, -1e-9) * side(q.i, x, -1e-9)], [x, side(q.v, x, 1e-9) * side(q.i, x, 1e-9)]]; return i === 0 ? [v[1]] : i === xs.length - 1 ? [v[0]] : v; }); return wrap(q); };
    if (r.fits) { fix(list[0], 0); fix(list[1], 0.5); }
  }
  const D = r.Ton / T, dbl = push || pair, saw = dbl ? [[0, 0], [0.5, 3], [0.5, 0], [1, 3]] : [[0, 0], [1, 3]], gate = (z, d) => (z ? [[0, 0], [z, 0], [z, 1], [z + d, 1], [z + d, 0], [1, 0]] : [[0, 1], [d, 1], [d, 0], [1, 0]]), D2 = r.pw === "walk" ? W2.ton / T : D;
  const load = { part: "Load", v: flat(Vo), i: flat(Io) };
  const out = [{ part: "Ctl", saw, level: dbl ? 6 * D : 3 * D, gate: gate(0, D), ...(dbl ? { gate2: gate(0.5, D2) } : {}) }, { part: "Cin", v: flat(Vdc), i: cin.map(([x, y]) => [x, y - mean]) }, ...list, load];
  for (const p of extra) out.push({ part: p, v: tr(p, 0), i: tr(p, 1) }); if (extra.length) out.push({ part: "Lb", v: flat(r.Vs), i: flat(s.Is) });
  return { T, on: D, on2: dbl ? [0.5, 0.5 + D2] : null, list: out };
}
const at = (pts, x) => { for (let j = 1; j < pts.length; j++) if (x <= pts[j][0]) { const [a, b] = [pts[j - 1], pts[j]]; return b[0] - a[0] < 1e-12 ? b[1] : a[1] + ((b[1] - a[1]) * (x - a[0])) / (b[0] - a[0]); } return pts.at(-1)[1]; };
