// EMI filter lesson: every number on the page comes from these functions.
// SI units throughout unless a name says otherwise.
export const TAU = 2 * Math.PI;
const inv = (a, b) => { const m = a * a + b * b; return [a / m, -b / m]; };
const add = (a, b) => [a[0] + b[0], a[1] + b[1]], mul = (a, b) => [a[0] * b[0] - a[1] * b[1], a[0] * b[1] + a[1] * b[0]], mag = (a) => Math.hypot(a[0], a[1]), par = (a, b) => inv(...add(inv(...a), inv(...b)));
export const db = (x) => 20 * Math.log10(x);

// 1. Balanced line-to-ground capacitors (section 3.4, eq 3.1-3.2)
export function leakage({ V, F, tol, C, limit, open }) {
  const w = TAU * F;
  const cHi = C * (1 + tol), cLo = C * (1 - tol);
  const iHi = V * w * cHi, iLo = open ? 0 : V * w * cLo;
  const ground = iHi - iLo;
  return { cHi, cLo, iHi, iLo, ground, Cmax: limit / (2 * tol * V * w), ok: ground <= limit * 1.0001 };
}

// 2. L filter for a DC-fed switcher (section 6.2, eq 6.2-6.5)
export function switcher({ Vdc, ipk, F, ton, ratio }) {
  const Ron = Vdc / ipk, w = TAU * F, T = 1 / F;
  const tMax = T / 2, t = Math.min(ton, tMax);
  const C = ratio / (w * Ron), L = (ratio * Ron) / w;
  return { Ron, Xc: Ron / ratio, Xl: Ron * ratio, C, L, Lhalf: L / 2, T, t, clipped: ton > tMax, Iavg: (2 * ipk * t) / T, f0: 1 / (TAU * Math.sqrt(L * C)) };
}

// 3. Common-mode choke on a toroid (section 10.4, eq 10.2-10.8). AL in mH per 1000 turns.
// ID is the figure the book uses. The maker's catalogue lists it as the outside diameter (OD); "hole" is the real inside diameter.
export const CORES = [
  { id: "42915-TC", ID: 1.142, OD: 1.142, hole: 0.748, H: 0.598, AL: 3868 },
  { id: "43615-TC", ID: 1.417, OD: 1.417, hole: 0.906, H: 0.59, AL: 4040 },
];
export const awg = (n) => 0.005 * Math.pow(92, (36 - n) / 39);          // bare wire, inch
export function choke({ core, d, target, real, stack = 1 }) {
  const { hole } = CORES[core], AL = CORES[core].AL * stack, ID = real ? hole : CORES[core].ID;
  const all = (Math.PI * ID) / d, half = all / 2, fit = Math.floor(half);
  const Lmax = (AL * fit * fit) / 1e6;
  const need = Math.ceil(1000 * Math.sqrt(target / AL) - 1e-9);
  const ok = need <= fit, turns = ok ? need : fit;
  return { all, half, fit, Lmax, need, ok, turns, L: (AL * turns * turns) / 1e6, gap: (half - turns) * d, ID, AL };
}

// 4. Transient suppressor (section 12.5.1, eq 12.2-12.3)
export function tvs({ Vin, Vcl, Ipp, t1, T2, Vcap }) {
  const VBR = 1.2 * Vin, tail = T2 - t1;
  const Eramp = 0.5 * Vcl * Ipp * t1, Etail = 1.4 * Vcl * Ipp * tail, E = Eramp + Etail;
  return { VBR, VclGuide: 1.4 * VBR, Rdyn: Vcl / Ipp, P: Vcl * Ipp, tail, Eramp, Etail, E, rating: 1.2 * E,
    works: Vcl > VBR, capOk: Vcap >= Math.max(1.2 * VBR, Vcl), capMin: Math.max(1.2 * VBR, Vcl) };
}
export const surge = (t, t1, tail) => (t < 0 ? 0 : t < t1 ? t / t1 : Math.pow(0.5, (t - t1) / tail));

// 5. Single pi filter from two failed test points (section 17.3, eq 17.10-17.12)
export const piLoss = (K) => db(Math.sqrt(64 + K ** 6) / 8);
export const piK = (loss) => {
  const x = (8 * Math.pow(10, loss / 20)) ** 2 - 64;
  return x <= 0 ? 0 : Math.pow(x, 1 / 6);
};
export const upTenth = (K) => Math.ceil(K * 10 - 1e-9) / 10;             // the book reads K off a table in steps of 0.1
export function piFilter({ f1, a1, f2, a2, margin, R }) {
  const K1 = upTenth(piK(a1 + margin)), K2 = upTenth(piK(a2 + margin));
  const c1 = f1 / K1, c2 = f2 / K2, f0 = Math.min(c1, c2);
  const L = R / (TAU * f0), C = L / (R * R);
  return { K1, K2, c1, c2, f0, rules: c1 < c2 ? 1 : 2, L, C, end: C / 2, got1: piLoss(f1 / f0), got2: piLoss(f2 / f0) };
}

// 6. Two-pole filter for the flyback (section 19.4)
export const SHAPE = { square: 2 / Math.PI, triangle: 1 / Math.PI };     // book: triangle is about 6 dB below square
export function flyback({ Vmin, P, eta, F, limit, margin, shape }) {
  const Rin = (Vmin * Vmin * eta) / P, Iav = P / (Vmin * eta), Ipk = 2 * Iav;
  const I1 = SHAPE[shape] * Ipk, need = db(I1 / limit), loss = Math.max(need + margin, 1);
  const fc = F / Math.pow(10, loss / 40), w = TAU * fc;
  const C = 1 / (w * Rin), L = Rin / w;
  return { Rin, Iav, Ipk, I1, need, loss, fc, C, L, Zo: Math.sqrt(L / C), dBuV: db(limit * 50 / 1e-6), slack: need + margin < 1 };
}

// 7. RC shunt damping (section 19.4.6.4-5). Converter drawn as a constant-power load of -Rn.
export function shuntAt(f, { L, C, r, n, Rd }) {
  const w = TAU * f, yl = inv(r, w * L), yd = n > 0 ? inv(Rd, -1 / (w * n * C)) : [0, 0];
  const z = inv(yl[0] + yd[0], yl[1] + w * C + yd[1]), Z = Math.hypot(z[0], z[1]);
  return { Z, G: Z / Math.hypot(r, w * L) };
}
export function damping({ L, C, r, n, Rd, Rn }) {
  const R0 = Math.sqrt(L / C), f0 = 1 / (TAU * Math.sqrt(L * C)), Cd = n * C;
  let Zpk = 0, Gpk = 0;
  const seek = (lo, hi, N) => { let b = lo; for (let i = 0; i <= N; i++) { const f = lo * Math.pow(hi / lo, i / N), p = shuntAt(f, { L, C, r, n, Rd }); if (p.Z > Zpk) { Zpk = p.Z; b = f; } if (p.G > Gpk) Gpk = p.G; } return b; };
  const b = seek(f0 / 12, f0 * 6, 500); seek(b * 0.98, b * 1.02, 200);
  const Qopt = n > 0 ? Math.sqrt(((2 + n) * (4 + 3 * n)) / (2 * n * n * (4 + n))) : NaN;
  const T = n > 0 ? Rd * Cd : 0, g = -1 / Rn, a0 = 1 + g * r, a1 = C * r + g * L, a2 = L * C;
  const c0 = a0, c1 = a1 + T * a0 + Cd * r, c2 = a2 + T * a1 + Cd * L, c3 = T * a2;
  const stable = n > 0 ? c0 > 0 && c1 > 0 && c2 > 0 && c1 * c2 > c0 * c3 : a0 > 0 && a1 > 0;
  return { R0, f0, Cd, Q0: R0 / r, Zpk, Gpk, GpkdB: db(Gpk), Qopt, Ropt: Qopt * R0, stable, clear: Zpk < Rn };
}

// 8. One stage against two (section 19.5.1, eq 19.52-19.53)
export function stages({ loss, k, F, Z }) {
  const A = Math.pow(10, loss / 20), fOne = F / Math.sqrt(A);
  const f1 = F / Math.sqrt(k * Math.sqrt(A)), f2 = k * f1;
  const L = (f) => Z / (TAU * f), C = (f) => 1 / (TAU * f * Z);
  return { A, fOne, L0: L(fOne), C0: C(fOne), f1, f2, L1: L(f1), L2: L(f2), C1: C(f1), C2: C(f2) };
}
// Open-circuit voltage gain of a chain of L sections driven from a stiff source, each shunted by R + Cd = 4C.
export function chain(f, secs, Rd) {
  let v = [1, 0], i = [0, 0]; const w = TAU * f;
  const mul = (a, b) => [a[0] * b[0] - a[1] * b[1], a[0] * b[1] + a[1] * b[0]];
  for (const { L, C } of [...secs].reverse()) {
    const d = inv(Rd, -1 / (w * 4 * C)), y = [d[0], d[1] + w * C], j = mul(v, y);
    i = [i[0] + j[0], i[1] + j[1]];
    const u = mul(i, [0.02, w * L]); v = [v[0] + u[0], v[1] + u[1]];
  }
  return 1 / Math.hypot(v[0], v[1]);
}

// 9. Damping the output of a DC supply (section 4.5). The supply is Rs + L, with Rhf across it.
export function supplyZ(f, { L, C, R }) {
  const w = TAU * f, bare = par([0.02, w * L], [20, 0]);
  return { bare: mag(bare), fixed: mag(par(bare, [R, -1 / (w * C)])) };
}
export function supply({ R, L, div }) {
  const fx = R / (TAU * L), fr = fx / div, C = 1 / (TAU * fr * R);
  let peak = 0, fpk = 0;
  for (let k = 0; k <= 600; k++) { const f = 20 * Math.pow(5000, k / 600), z = supplyZ(f, { L, C, R }).fixed; if (z > peak) { peak = z; fpk = f; } }
  return { fx, fr, C, peak, fpk, over: peak / R };
}

// 10. Off-line rectifier into a storage capacitor (section 5.2). One half cycle, solved for the steady state.
export function rectifier({ V, F, Rs, RL, C }) {
  const Em = V * Math.SQRT2, w = TAU * F, N = 720, dt = Math.PI / N / w;
  const half = (v0, keep) => {
    let v = v0, sum = 0, pk = 0, at = 0, A = 0, B = 0, P = 0, lo = 1e9, hi = 0; const wave = [];
    for (let k = 0; k < N; k++) {
      const th = ((k + 0.5) * Math.PI) / N, e = Em * Math.sin(th);
      /* exact step of the RC network with the source held at its mid-step value */
      const on = e > v, g = on ? 1 / Rs + 1 / RL : 1 / RL, vinf = on ? e / Rs / g : 0, v1 = vinf + (v - vinf) * Math.exp((-g * dt) / C);
      const i = on ? Math.max(0, (e - (v + v1) / 2) / Rs) : 0;
      if (i > 0) { if (!A) A = (k * Math.PI) / N; B = ((k + 1) * Math.PI) / N; }
      sum += i * i; P += i * e; if (i > pk) { pk = i; at = th; }
      v = v1; lo = Math.min(lo, v); hi = Math.max(hi, v); if (keep) wave.push([th, i, e, v]);
    }
    return { v, wave, rms: Math.sqrt(sum / N), pk, at, A, B, P: P / N, lo, hi };
  };
  let a = 0, b = Em; for (let k = 0; k < 40; k++) { const m = (a + b) / 2; half(m).v > m ? (a = m) : (b = m); }
  const r = half((a + b) / 2, true);
  return { wave: r.wave, A: r.A, B: r.B, peakAt: r.at, Ipk: r.pk, Irms: r.rms, crest: r.pk / r.rms, ripple: r.hi - r.lo, Vdc: (r.hi + r.lo) / 2, pf: r.P / (V * r.rms) };
}

// 11. Spectrum of a pulse with sloping edges (sections 14.2-14.4, eq 14.4-14.8)
export const harmonic = (n, { I, a, tr, f }) => {
  const s = (x) => (x === 0 ? 1 : Math.abs(Math.sin(x) / x));
  return 2 * I * a * f * s(Math.PI * n * f * a) * s(Math.PI * n * f * tr);
};
export const envelope = (F, { I, a, tr, f }) => 2 * I * a * f * Math.min(1, 1 / (Math.PI * F * a)) * Math.min(1, 1 / (Math.PI * F * tr));
export function spectrum(p) {
  const a = Math.min(p.a, 0.95 / p.f), tr = Math.min(p.tr, a), q = { ...p, a, tr }, uA = (x) => db(Math.max(x, 1e-12) / 1e-6);
  return { q, F1: 1 / (Math.PI * a), F2: 1 / (Math.PI * tr), flat: uA(2 * p.I * a * p.f), h1: uA(harmonic(1, q)), at10: uA(envelope(1e7, q)), clipped: a < p.a || tr < p.tr };
}

// 12. Foil capacitor: current along the foil, or straight across it (section 8.5). Inches in, as the book.
export function foil({ len, w, t, ext, lead }) {
  const cmil = (sq) => sq / 7.854e-7, inch = len * 12;
  const R = ext ? ((17 / cmil(inch * t)) / 12) * w : (17 / cmil(t * w)) * len;       // 17 ohm.cmil/ft for aluminium
  const Lf = ext ? 38.1e-9 * w : 1.5e-6 * len * 0.3048, ESL = Lf + 38.1e-9 * lead;
  const C = (2 * 8.854e-12 * 3.2 * len * 0.3048 * w * 0.0254) / (0.48e-3 * 0.0254);   // added: two 0.24 mil polyester films
  return { ESR: R, ESL, C, SRF: 1 / (TAU * Math.sqrt(ESL * C)), path: ext ? w : inch };
}
export const capZ = (f, o) => Math.hypot(o.ESR, TAU * f * o.ESL - 1 / (TAU * f * o.C));

// 13. Powder-core inductor (section 9.4, eq 9.10-9.12). ins = circular mils over insulation, cu = copper only.
export const WIRE = { 24: { ins: 515, cu: 404 }, 23: { ins: 650, cu: 511 }, 22: { ins: 810, cu: 640 }, 21: { ins: 1005, cu: 812 }, 20: { ins: 1246, cu: 1024 } };
export function inductor({ L, AL, I, wire, Ku = 0.4 }) {
  const N = Math.max(1, Math.round(1000 * Math.sqrt(L / AL))), area = (WIRE[wire].ins * N) / Ku, Wa = 293800;
  return { N, area, fill: area / Wa, fits: area <= Wa, Lgot: (AL * N * N) / 1e6, dens: WIRE[wire].cu / I };
}

// 14. Skin depth and stranded wire (sections 4.1 and 9.3, eq 4.1-4.4)
export const awgIn = (n) => 0.005 * Math.pow(92, (36 - n) / 39);
export function strands({ F, I, gauge, dens }) {
  const D = 6.61 / Math.sqrt(F), dMax = (2 * D) / 2.54, d = awgIn(gauge), cmil = (d * 1000) ** 2, need = I * dens, n = Math.ceil(need / cmil - 1e-9);
  const ratio = (dia) => { const R = (dia * 2.54) / 2; return R <= D ? 1 : (R * R) / (D * (2 * R - D)); }, solid = Math.sqrt(need) / 1000;
  return { D, dMax, d, cmil, need, n, solid, Rsolid: ratio(solid), Rstrand: ratio(d), fine: d <= dMax * 1.08 };
}

// 15. What a transformer already removes (section 11.6, eq 11.2-11.3)
export function transformer({ d1, f1, A, need, f, el }) {
  const got = f > f1 ? d1 + 10 * A * Math.log10(f / f1) : d1, short = Math.max(0, need - got), fc = f / Math.pow(2, short / (6 * el));
  return { ratio: f / f1, got, short, fc, none: short === 0 };
}

// 16. Common-mode choke when the capacitor to ground is capped (section 15.6, eq 15.6)
export function cmTrade({ R, F0, Cmax }) {
  const L = R / (TAU * F0), C = 1 / (TAU * F0 * R), m = Math.max(1, C / (2 * Cmax));
  return { L, C, Cuse: C / m, m, Luse: L * m, Z: R * m };
}

// 17. Double L filter between equal resistances, with an RC shunt (sections 7.6 and 16.11)
export const LL_A = (K) => { let v = [1, 0], i = [1, 0]; for (let k = 0; k < 2; k++) { i = add(i, mul(v, [0, K])); v = add(v, mul(i, [0, K])); } return mag(add(v, i)) / 2; };
export const llK = (loss) => { let a = 1, b = 200; const t = Math.pow(10, loss / 20); for (let k = 0; k < 60; k++) { const m = Math.sqrt(a * b); LL_A(m) < t ? (a = m) : (b = m); } return upTenth(b); };
export function llGain(f, { L, C, R, Rs, Cs, on, Rline }) {
  const w = TAU * f; let v = [1, 0], i = [1 / R, 0];
  if (on) i = add(i, inv(Rs, -1 / (w * Cs)));
  for (let k = 0; k < 2; k++) { i = add(i, mul(v, [0, w * C])); v = add(v, mul(i, [0, w * L])); }
  return db((R + Rline) / R / mag(add(v, mul(i, [Rline, 0]))));
}
export function doubleL({ loss, F, R, fs, on, Rline }) {
  const K = llK(loss), f0 = F / K, L = R / (TAU * f0), C = 1 / (TAU * f0 * R), Cs = 1 / (TAU * fs * R), p = { L, C, R, Rs: R, Cs, on, Rline };
  let rise = -1e9, fr = 0; for (let k = 0; k <= 200; k++) { const f = f0 * 0.7 * Math.pow(3.5, k / 200), g = llGain(f, p); if (g > rise) { rise = g; fr = f; } }
  return { K, f0, L, C, Cs, rise, fr, got: -llGain(F, p), p };
}

// 18. Matching a two-pole filter to a Butterworth response (section 18.6, eq 18.22-18.26)
export function butter({ R, f0, RS, RL, scaled }) {
  const w0 = TAU * f0, L = (Math.SQRT2 * R) / w0, C = (scaled ? Math.SQRT2 : Math.SQRT1_2) / (R * w0), b = (L + C * RL * RS) / (L * C * RL), c = (RL + RS) / (L * C * RL);
  const w = Math.sqrt(c), Q = w / b, k = RL / (RL + RS), pk = Q > Math.SQRT1_2 ? (Q * Q) / Math.sqrt(Q * Q - 0.25) : 1;
  return { L, C, Zf: Math.sqrt(L / C), Q, f: w / TAU, k, kdB: db(k), peak: db(pk), w };
}
export const butterH = (f, o) => { const x = (TAU * f) / o.w; return db(o.k / Math.hypot(1 - x * x, x / o.Q)); };

// 19. Common-mode filter whose ground is a length of wire (sections 13.7 and 19.4.6.8, eq 19.47-19.49)
export function cmLoss(f, { L, Cy, Lg }) {
  const w = TAU * f, sh = [0.02, w * Lg - 1 / (w * Cy)], z = par(sh, [50, 0]);
  return db(mag(add(z, [0, w * L])) / mag(z));
}
export function ground({ L, Cy, len, est, f }) {
  const mm = len * 25.4, Lg = len === 0 ? 0 : est === "book" ? 0.25e-6 * len : 0.2e-9 * mm * (Math.log(4 * mm) - 0.75);   // straight 1 mm wire
  const p = { L, Cy, Lg }, fc = 1 / (TAU * Math.sqrt(L * Cy));
  return { p, Lg, fc, ideal: db(1 + (f / fc) ** 2), got: cmLoss(f, p), lost: cmLoss(f, { ...p, Lg: 0 }) - cmLoss(f, p), fr: Lg ? 1 / (TAU * Math.sqrt(Lg * Cy)) : Infinity };
}

// 20. Size and weight (section 20.2-20.3, eq 20.1-20.5)
export const MCL = { power: { Kj: 403, X: 1.14, Kv: 13.1, Kw: 58.8, B: 0.7 }, ccore: { Kj: 323, X: 1.16, Kv: 17.9, Kw: 66.6, B: 1.2 }, tape: { Kj: 250, X: 1.15, Kv: 25, Kw: 82.3, B: 1.5 } };
export function volume({ L, Ip, n, core, whole }) {
  const m = MCL[core], E = (L * Ip * Ip) / 2, top = 2 * E * 1e4, bot = m.B * 0.4 * m.Kj, Ap = whole ? Math.pow(top / bot, m.X) : Math.pow(top, m.X) / bot, s = Math.pow(Ap, 0.75);
  return { E, Ap, one: m.Kv * s, cores: m.Kv * s * n, box: (m.Kv * s * n * 2) / 0.6, kg: (m.Kw * s * n * 2) / 1000, top, bot };
}
