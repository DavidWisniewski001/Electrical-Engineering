// Chapter 16: electronic ballasts for fluorescent lamps. Pure models in SI units, boards as data, sliders and challenges. Text is in ch16.en.mjs.
import { span, pack, centre, bisect } from "./lib.mjs";
const c = (key, sym, unit, min, max, step, val, scale = 1, source = "book") => ({ key, sym, unit, min, max, step, val, scale, source });
const PI = Math.PI, sin = Math.sin, cos = Math.cos;

// ---- The lamp: 101 V at 430 mA from the book, and less voltage at more current. The exponent is added.
export const LAMP = { V: 101, I: 0.43, k: 0.25 };
const lampV = (I) => LAMP.V * Math.pow(LAMP.I / Math.max(I, 1e-3), LAMP.k);
// Current through a lamp fed from Vs (RMS) through a capacitor (cap) or a resistor of X ohms. The larger of the two crossings is the stable one.
function lampFrom(Vs, X, cap = true) {
  const room = (I) => (cap ? Math.sqrt(Math.max(0, Vs * Vs - (I * X) ** 2)) : Math.max(0, Vs - I * X)) - lampV(I), Imax = Vs / X; let k = 40; while (k > 0 && room((Imax * k) / 40) < 0) k--;
  if (!k) return { I: 0, V: 0, out: true }; const I = bisect(room, (Imax * k) / 40, (Imax * (k + 1)) / 40, 50); return { I, V: lampV(I), out: false };
}
function ballast({ Vs, Cb, f, bal }) {
  const cap = bal === "cap", X = 1 / (2 * PI * f * Cb), z = lampFrom(Vs, X, cap), { I, V } = z, need = Math.sqrt(Vs * Vs - LAMP.V ** 2) / LAMP.I;
  return { T: 1 / f, Ton: 0.5 / f, Tr: 0, ...z, X, P: V * I, Pb: cap ? 0 : I * I * X, Vb: I * X, Ibook: (Vs - LAMP.V) / X, eff: cap ? 1 : V / Vs, ang: cap ? Math.acos(Math.min(1, V / Vs)) : 0, rel: I / LAMP.I, Cneed: 1 / (2 * PI * f * need), R: V / Math.max(I, 1e-3), lampV, bad: z.out || I > 1.15 * LAMP.I, waves: ballastWaves };
}
function ballastWaves(s, r) {
  const { T, I, V, X, ang } = r, w = 2 * PI / T, q = Math.SQRT2, res = s.bal !== "cap", g = (t) => { const i = q * I * sin(w * t + ang); return { T1: [q * s.Vs * sin(w * t), i], Cb: [res ? i * X : -q * I * X * cos(w * t + ang), i], Rb: [i * X, i], La: [q * V * sin(w * t + ang), i] }; };
  return { T, on: 0.5, list: pack(T, span(0, T, 96), g, ["T1", res ? "Rb" : "Cb", "La"]) };
}

// ---- Current-fed push-pull with a parallel tank, Fig. 16.14. The feed choke makes the center tap a rectified sine with its average at Vdc.
export const T16 = { E: 0.9, Lcf: 4e-3 };
function tank({ Vdc, C1, Cb, Lt, n }) {
  const lamps = +n, Vr = (PI * Vdc) / Math.SQRT2, at = (m) => { let f = 25e3, z = { I: 0, V: 0 }, Cr = 0; for (let j = 0; j < 40; j++) { if (m) { z = lampFrom(Vr, 1 / (2 * PI * f * Cb)); const a = (2 * PI * f * Cb * z.V) / Math.max(z.I, 1e-3); Cr = Cb / (1 + a * a); } f = 1 / (2 * PI * Math.sqrt(Lt * (C1 + m * Cr))); } return { f, Cr: m * Cr, ...z }; }, all = [0, 1, 2].map(at), z = all[lamps], { f } = z, IL = Vr / (2 * PI * f * Lt), Po = lamps * z.V * z.I, Idc = Po / (T16.E * Vdc);
  return { T: 1 / f, Ton: 0.5 / f, Tr: 0, ...z, lamps, f0: all[0].f, f1: all[1].f, f2: all[2].f, spread: all[0].f / all[2].f, IL, Ir: Po / T16.E / Vr, Vr, Vct: (PI / 2) * Vdc, Vq: PI * Vdc, Po, Idc, Ct: C1 + z.Cr, X: 1 / (2 * PI * f * Cb), bad: f < 20e3, waves: ppWaves };
}
// Shared by the tank, feed choke and core problems: s gives Vdc, r gives f, IL, Idc, the lamps and the parts.
function ppWaves(s, r) {
  const { T, Vq, IL, Idc, lamps, I, V } = r, Vdc = s.Vdc ?? r.Vdc, Vct = Vq / 2, w = (2 * PI) / T, q = Math.SQRT2, L = r.Lcf || T16.Lcf, Cb = s.Cb ?? r.Cb, C1 = s.C1 ?? r.C1, ang = lamps ? Math.acos(Math.min(1, V / r.Vr)) : 0, rip = (x) => (Vdc * x - Vct * (1 - cos(w * x)) / w) / L;
  const g = (t) => {
    const a = t < T / 2, x = a ? t : t - T / 2, vt = Vq * sin(w * t), i = Idc + rip(x), on = [0.5, i], off = [Math.abs(vt), 0], il = lamps ? q * I * sin(w * t + ang) : 0, ic = w * C1 * Vq * cos(w * t);
    return { L1: [Vdc - Math.abs(vt) / 2, i], Q1: a ? on : off, Q2: a ? off : on, T1: [vt, -q * IL * cos(w * t)], C1: [vt, ic], Cb: [lamps ? (-q * I * cos(w * t + ang)) / (w * Cb) : 0, il], La: [lamps ? q * V * sin(w * t + ang) : vt, il] };
  }, half = span(0, T / 2, 40), list = pack(T, [...half, ...half.map((t) => t + T / 2)], g, ["L1", "Q1", "T1", "C1", "Q2", "Cb", "La"], { pri: [] });
  return { T, on: 0.5, on2: [0.5, 1], list };
}
const lampsAt = (Vdc, f, P) => { const Vr = (PI * Vdc) / Math.SQRT2, n = 2, I = P / n / LAMP.V, X = Math.sqrt(Vr * Vr - LAMP.V ** 2) / Math.max(I, 1e-3); return { Vr, I, V: LAMP.V, lamps: n, Cb: 1 / (2 * PI * f * X), C1: 1.5e-8 }; };

// ---- Feed choke of the same circuit, Secs. 16.6.3 and 16.6.4, on the book's 3019 ferrite pot core with a 35 mil gap.
export const P16 = { Al: 210, cliff: 170, Ae: 1.38, vol: 6.19 };
function lchoke({ L, P, Vdc, f }) {
  const { Al, cliff, Ae } = P16, Vct = (PI / 2) * Vdc, w = 2 * PI * f, a = Math.asin(2 / PI), area = (Vct / w) * (2 * cos(a) - (2 / PI) * (PI - 2 * a)), dI = area / L, Idc = P / (T16.E * Vdc), N = 1000 * Math.sqrt((L * 1e3) / Al), Imax = 2 * Idc + dI / 2, NI = N * Imax;
  return { T: 1 / f, Ton: 0.5 / f, Tr: 0, f, Vdc, Vct, Vq: 2 * Vct, area, dI, Idc, rel: dI / 2 / Idc, N, Imax, NI, room: cliff / NI - 1, dB: (area * 1e8) / (N * Ae) / 1e4, Lneed: area / (0.4 * Idc), IL: (PI * Vdc) / Math.SQRT2 / (w * 1.5e-3), Lcf: L, ...lampsAt(Vdc, f, P), bad: NI > cliff || dI / 2 > Idc, waves: ppWaves };
}

// ---- Which core holds the winding, Sec. 16.6.6. The winding carries the tank current, not the load current. Sizes in inches and square centimeters as in the book.
export const CORES = { E21: { Ae: 1.49, w: 0.734, h: 0.256, vol: 11.5 }, E625: { Ae: 2.34, w: 0.85, h: 0.251, vol: 20.8 }, 783: { Ae: 1.81, w: 1.024, h: 0.27, vol: 17.8 }, ETD44: { Ae: 1.74, w: 1.165, h: 0.283, vol: 18 } };
const dia = (cm) => (1.1 * Math.sqrt(cm)) / 1000; // enamelled wire, inches from circular mils
function tankcore({ core, Lt, B, J }) {
  const q = CORES[core], Vdc = 205, f = 25e3, Vq = PI * Vdc, Vr = Vq / Math.SQRT2, IL = Vr / (2 * PI * f * Lt), Np = Math.ceil((((2 / PI) * (Vq / 2) * 0.5) / f / (2 * B * q.Ae)) * 1e4 - 0.35), d1 = dia(IL * J), d2 = dia(0.86 * J), lay = (d) => Math.ceil((2 * Np) / Math.floor(q.w / d)), n1 = lay(d1), n2 = lay(d2), H = n1 * d1 + n2 * d2, Ct = 1 / ((2 * PI * f) ** 2 * Lt), Ir = 94 / Vr, d0 = dia((94 / (Vq / 2 / Math.SQRT2)) * Math.SQRT1_2 * J);
  return { T: 1 / f, Ton: 0.5 / f, Tr: 0, f, Vdc, Vq, IL, Ir, Np, n1, n2, d1, H, left: q.h - H, fill: H / q.h, Pc: 0.077 * q.vol * Math.pow(B / 0.2, 2.6), Ct, C1x: Ct - 15.4e-9, gap: (4e-7 * PI * (2 * Np) ** 2 * q.Ae * 1e-4) / Lt, trap: lay(d0) * d0 + n2 * d2 < q.h - 0.04, Idc: 80 / (T16.E * Vdc), ...lampsAt(Vdc, f, 80), C1: Math.max(1e-10, Ct - 15.4e-9), bad: q.h - H < 0.04 || Ct < 15.4e-9, waves: ppWaves };
}

// ---- Voltage-fed push-pull with a series tank, Fig. 16.21, before and after the lamp lights. The book gives the circuit and "5 to 10 times" for the starting current; the values are added.
export const V16 = { n: 0.73 };
function vfed({ Vdc, L1, C1, Rc, Rw, lit }) {
  const f = 1 / (2 * PI * Math.sqrt(L1 * C1)), X = Math.sqrt(L1 / C1), Vs = V16.n * Vdc, V1 = (4 / PI / Math.SQRT2) * Vs; // square wave: RMS of its fundamental
  const solve = (R) => { const Q = R / X, Rs = R / (1 + Q * Q), Xs = X - (X * Q * Q) / (1 + Q * Q), Z = Math.hypot(Rs + Rw, Xs), I = V1 / Z; return { Q, Rs, I, phi: Math.atan2(Xs, Rs + Rw), Va: (I * R) / Math.sqrt(1 + Q * Q), R }; };
  let R = 235; for (let j = 0; j < 200; j++) { const z = solve(R); R = 0.7 * R + 0.3 * Math.min(5000, z.Va / Math.max(0.01, (LAMP.I * Math.pow(LAMP.V / Math.max(z.Va, 1), 1 / LAMP.k)))); if (!(R > 5)) R = 5; }
  const Il = V1 / X, hot = solve(lampV(Il) / Il), cold = solve(Rc), z = lit === "yes" ? hot : cold;
  return { T: 1 / f, Ton: 0.5 / f, Tr: 0, f, X, Vs, V1, ...z, Istart: cold.I, Irun: hot.I, ratio: cold.I / hot.I, Vstart: cold.Va, Vrun: hot.Va, Ilamp: z.Va / z.R, Pl: hot.Va ** 2 / hot.R, Vq: 2 * Vdc, bad: cold.I > 10 * hot.I, waves: vfedWaves };
}
function vfedWaves(s, r) {
  const { T, Vs, I, phi, Q, R, Va, Vq } = r, w = (2 * PI) / T, q = Math.SQRT2, g = (t) => {
    const a = t < T / 2, vin = a ? Vs : -Vs, th = w * t - phi, i = q * I * sin(th), va = q * Va * sin(th - Math.atan(Q)), ip = i * V16.n, on = [0.5, a ? ip : -ip], off = [Vq, 0];
    return { Q1: a ? on : off, Q2: a ? off : on, T1: [a ? s.Vdc : -s.Vdc, ip], L1: [vin - i * s.Rw - va, i], C1: [va, i - va / R], La: [va, va / R] };
  }, half = span(0, T / 2, 40);
  return { T, on: 0.5, on2: [0.5, 1], list: pack(T, [...half, ...half.map((t) => t + T / 2)], g, ["Q1", "Q2", "T1", "L1", "C1", "La"]) };
}
export const MODEL = { ballast, tank, lchoke, tankcore, vfed };

// ---- Boards: the inverter at the left, the lamps lying at the right.
const inv = [[11, -146, -69, -57, -69], [11, -146, -4, -4, -4], [8, -104, -35, -70, -35], [9, -107, -35, -107, -4], [8, -54, -35, -20, -35], [9, -15, -35, -15, -4]], hot = [[10, 24, -62, 134, -62], [10, 24, 62, 134, 62]];
const invLoops = [["Q1", 1, [[-138, -69], [-67, -69], [-67, -35], [-104, -35], [-107, -4], [-138, -4]]], ["Q2", 1, [[-138, -69], [-57, -69], [-57, -35], [-20, -35], [-15, -35], [-15, -4], [-138, -4]]]];
const invParts = (feedL) => [{ id: "_in", t: "term", x: -138, y: -68, lab: ["In", -140, 30, 9] }, ...(feedL ? [{ id: "L1", t: "choke", x: -138, y: -37, s: 0.55, lab: ["Lcf", -138, 13, 8], at: [14, 1] }] : [{ id: "_c", t: "can", x: -138, y: -36, s: 0.8 }]), { id: "_ret", t: "term", x: -138, y: -3 }, { id: "Q1", t: "sink", x: -104, y: -40, lab: ["Q1", -98, 13, 10], at: [0, 0] }, { id: "T1", t: "xfmr", x: -62, y: -42, lab: ["T1", -62, 13, 10], at: [1, 0] }, { id: "Q2", t: "sink", x: -20, y: -40, lab: ["Q2", -8, 13, 10], at: [2, 0] }, { id: "_r1", t: "chipR", x: -112, y: 32 }, { id: "_r2", t: "chipR", x: -96, y: 32, lab: ["Base drive", -100, 52, 8] }];
const via = [[[-56, -54], [-56, -72], [24, -72], [24, -66]], [[-50, -30], [-50, 20], [10, 20], [10, 62], [20, 62]], [[-74, 24], [-90, 24], [-99, 8], [-99, -34]], [[-46, 24], [-34, 24], [-26, 8], [-26, -34]]];
const pp = {
  cu: [...inv, [8, -90, 2, -30, 2], ...hot, [8, 78, -62, 78, 62], [8, 124, -62, 124, 62]], via,
  parts: [...invParts(true), { id: "C1", t: "film", x: -62, y: -10, s: 0.62, lab: ["C1", -52, 30, 9], at: [172, 1] }, { id: "Cb", t: "film", x: 78, y: -48, s: 0.55, lab: ["Cb", 101, -46, 9], at: [3, 0] }, { id: "_cb", t: "film", x: 124, y: -48, s: 0.55 }, { id: "La", t: "lamp", x: 78, y: 12, o: { len: 82 }, lab: ["Lamps", 100, 70, 9], at: [4, 0] }, { id: "Lb", t: "lamp", x: 124, y: 12, o: { len: 82 } }],
  loops: [...invLoops, ["C1", 1, [[-104, -35], [-104, -14], [-20, -14], [-20, -35], [-104, -35]]], ["La", 1, [[24, -62], [78, -62], [78, 62], [24, 62]]]],
};
export const PLAN = {
  ballast: {
    cu: [[11, -110, -44, 140, -44], [11, -110, 50, 32, 50], [9, -110, -44, -110, 50], [9, 134, -44, 134, 12], [9, 26, 12, 26, 50]], via: [],
    parts: [{ id: "T1", t: "xfmr", x: -110, y: 2, s: 0.95, lab: ["Source", -108, 64, 9], at: [0, 0] }, { id: "Cb", t: "film", x: -40, y: -46, s: 0.9, lab: ["Ballast", -36, -20, 9], at: [1, 0], keep: true }, { id: "Rb", t: "hot", x: -40, y: -44, s: 0.95, at: [1, 0] }, { id: "La", t: "lamp", x: 80, y: 12, s: 1.25, o: { len: 116, along: "x" }, lab: ["Lamp", 82, 66, 10], at: [3, 0] }],
    loops: [["La", 1, [[-110, -44], [134, -44], [134, 12], [26, 12], [26, 50], [-110, 50], [-110, -44]]]],
  },
  tank: pp, lchoke: pp, tankcore: pp,
  vfed: {
    cu: [...inv, ...hot, [8, 66, -62, 66, 62], [8, 116, -62, 116, 62]], via,
    parts: [...invParts(false), { id: "L1", t: "choke", x: 32, y: -56, s: 0.5, lab: ["L1", 30, -34, 9], at: [3, 0] }, { id: "C1", t: "film", x: 66, y: 4, s: 0.75, lab: ["C1", 66, 74, 9], at: [448, 1] }, { id: "La", t: "lamp", x: 116, y: 4, s: 1.1, o: { len: 98 }, lab: ["Lamp", 116, 74, 9], at: [4, 0] }],
    loops: [...invLoops, ["C1", 1, [[24, -62], [66, -62], [66, 62], [24, 62]]], ["La", 1, [[24, -62], [116, -62], [116, 62], [24, 62]]]],
  },
};
export const PROBLEMS = [
  { id: "ballast", ch: 16, controls: [c("Vs", "V<sub>s</sub>", "V", 200, 600, 5, 455), c("Cb", "C<sub>b</sub>", "nF", 2, 20, 0.1, 7.7, 1e-9), c("f", "f", "kHz", 20, 60, 1, 25, 1e3)], toggle: { key: "bal", options: ["cap", "res"], val: "cap" } },
  { id: "tank", ch: 16, controls: [c("C1", "C<sub>1</sub>", "nF", 5, 60, 0.5, 15, 1e-9), c("Lt", "L<sub>t</sub>", "mH", 0.5, 4, 0.05, 1.5, 1e-3), c("Cb", "C<sub>b</sub>", "nF", 3, 12, 0.1, 7.7, 1e-9), c("Vdc", "V<sub>dc</sub>", "V", 160, 260, 5, 205)], toggle: { key: "n", options: ["0", "1", "2"], val: "2" } },
  { id: "lchoke", ch: 16, controls: [c("L", "L<sub>cf</sub>", "mH", 1, 12, 0.1, 4, 1e-3), c("P", "P", "W", 20, 160, 5, 80), c("Vdc", "V<sub>dc</sub>", "V", 160, 260, 5, 205), c("f", "f", "kHz", 20, 60, 1, 25, 1e3)] },
  { id: "tankcore", ch: 16, controls: [c("Lt", "L<sub>t</sub>", "mH", 0.8, 3, 0.05, 1.5, 1e-3), c("B", "B<sub>max</sub>", "G", 1000, 3000, 50, 2000, 1e-4), c("J", "wire", "cmil/A", 200, 700, 10, 500)], toggle: { key: "core", options: ["E21", "E625", "783", "ETD44"], val: "E21" } },
  { id: "vfed", ch: 16, controls: [c("Rc", "R<sub>cold</sub>", "kΩ", 0.5, 50, 0.5, 5, 1e3, "added"), c("Rw", "R<sub>w</sub>", "Ω", 2, 40, 1, 10, 1, "added"), c("L1", "L<sub>1</sub>", "mH", 1, 4, 0.05, 2, 1e-3, "added"), c("C1", "C<sub>1</sub>", "nF", 5, 40, 1, 20, 1e-9, "added"), c("Vdc", "V<sub>dc</sub>", "V", 160, 260, 5, 205)], toggle: { key: "lit", options: ["no", "yes"], val: "no" } },
];
export const CHALLENGE = {
  ballast: [
    { keep: { Vs: 455, f: 25, bal: "cap" }, need: [["I", ">=", 0.42], ["I", "<=", 0.44]], sol: { Cb: 6.2 } },
    { keep: { Cb: 7.7, f: 25, bal: "cap" }, need: [["I", ">=", 0.42], ["I", "<=", 0.44]], sol: { Vs: 370 } },
    { keep: { f: 25, bal: "res" }, need: [["Pb", "<=", 60], ["I", ">=", 0.4]], sol: { Vs: 235, Cb: 20 } }],
  tank: [
    { keep: { Vdc: 205, Cb: 7.7, n: "2" }, need: [["spread", "<=", 1.2], ["f2", ">=", 24e3]], sol: { C1: 40, Lt: 0.75 } },
    { keep: { Vdc: 205, Cb: 7.7, n: "2" }, need: [["IL", "<=", 1.4], ["f2", ">=", 22e3]], sol: { C1: 5, Lt: 2.4 } },
    { keep: { C1: 15, Lt: 1.5, Cb: 7.7, n: "2" }, need: [["Vq", "<=", 550]], sol: { Vdc: 175 } }],
  lchoke: [
    { keep: { P: 80, Vdc: 205, f: 25 }, need: [["rel", "<=", 0.22], ["NI", "<=", 155]], sol: { L: 4.6 } },
    { keep: { P: 120, Vdc: 205, f: 25 }, need: [["NI", "<=", 160], ["rel", "<=", 0.45]], sol: { L: 1.7 } },
    { keep: { P: 80, Vdc: 205, L: 2 }, need: [["rel", "<=", 0.25]], sol: { f: 50 } }],
  tankcore: [
    { keep: { Lt: 1.5, B: 2000, J: 500 }, need: [["left", ">=", 0.05]], sol: { core: "ETD44" } },
    { keep: { core: "E21", Lt: 1.5, B: 2000 }, need: [["left", ">=", 0.02]], sol: { J: 300 } },
    { keep: { core: "ETD44", Lt: 1.5, J: 500 }, need: [["Pc", "<=", 0.8], ["left", ">=", 0.02]], sol: { B: 1600 } }],
  vfed: [
    { keep: { Rc: 20, L1: 2, C1: 20, Vdc: 205, lit: "no" }, need: [["Istart", "<=", 4]], sol: { Rw: 30 } },
    { keep: { Rc: 5, Rw: 10, Vdc: 205, lit: "no" }, need: [["Vstart", "<=", 1000]], sol: { L1: 4, C1: 10 } },
    { keep: { Rw: 10, L1: 2, C1: 20, lit: "yes" }, need: [["Ilamp", "<=", 0.36]], sol: { Vdc: 170 } }],
};
