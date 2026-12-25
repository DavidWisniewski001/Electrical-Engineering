// Chapter 10: magnetic amplifiers. Models, boards and problems; text is in ch10.en.mjs.
import { trace, flat } from "./ch2.mjs"; import { span, pack, load, mean, centre, box, bisect } from "./lib.mjs";
const c = (key, sym, unit, min, max, step, val, scale = 1, source = "book") => ({ key, sym, unit, min, max, step, val, scale, source });

// ---- Postregulator, Figs. 10.3 and 10.13. The forward converter's main loop keeps input times on-time constant: 51 V for 0.4 of a cycle at the lowest line.
export const A10 = { Vsp: 51, D: 0.4, Bs: 0.6, Hc: 0.18, lp: 5.5, Rk: 40 };
function magamp({ line, N, A, Vo, Io, f, mode }) {
  const { Vsp, D, Bs, Hc, lp, Rk } = A10, T = 1 / f, V = Vsp * line, th = (D * T) / line, off = mode === "off", tmax = (N * A * 2 * Bs) / V, tw = (Vo * T) / (V - 1), want = off ? th : th - tw, tb = Math.max(0, Math.min(want, tmax, th)), tf = th - tb, Vout = ((V - 1) * tf) / T, dB = (V * tb) / (N * A), B1 = Bs - dB, I = (Io * Vout) / Vo, Ic = (Hc * lp) / (0.4 * Math.PI * N), Pc = Math.pow(dB / 1.2, 2) * Math.pow(f / 1e5, 1.5) * (A / 0.118e-4), Irms = I * Math.sqrt(tf / T);
  const short = want < -1e-12, leak = want > tmax * 1.0001; return { T, Ton: th, Tr: 0, V, th, tb, tf, tmax, want, Vout, dB, B1, I, Ic, gain: I / Ic, Pc, rise: Pc * Rk, Irms, cmil: 500 * Irms, need: Math.ceil((V * th) / (A * 2 * Bs) - 1e-9), use: want / tmax, short, leak, off, bad: short || leak, waves: magampWaves };
}
function magampWaves(s, r) {
  const { T, th, tb, tf, V, I, Ic, B1, Vout, dB } = r, { Bs } = A10, dI = Math.min(0.2 * I, 2 * I), end = Math.min(2 * th, T), g = (t) => {
    const blk = t < tb, fire = !blk && t < th, rs = !blk && !fire && t < end, x = fire ? (t - tb) / tf - 0.5 : 0.5 - ((t < tb ? t + T : t) - th) / (T - tf), il = I + dI * x, Vr = (V * tb) / th, o = {};
    o.T1 = [t < th ? V : rs ? -V : 0, blk ? 2 * Ic : fire ? il : rs && tb > 0 ? -Ic : 0]; o.MA = [blk ? V : rs ? -Vr : 0, o.T1[1], 0, (blk ? B1 + (dB * t) / tb : fire ? Bs : rs ? Bs - (dB * (t - th)) / th : B1)]; const node = o.T1[0] - o.MA[0], on = blk || fire;
    o.D1 = [on ? 1 : node + 1, on ? o.T1[1] : 0]; o.D2 = [fire ? -(V - 1) : 1, fire ? 0 : Math.max(0, il - (blk ? 2 * Ic : 0))]; o.D3 = [on ? -(V - 5) : rs && tb > 0 ? 1 : 0, rs && tb > 0 ? Ic : 0]; o.L = [(fire ? V - 1 : 0) - Vout, il]; o.Co = [Vout, il - I]; return o;
  }, names = ["T1", "MA", "D1", "D2", "D3", "L", "Co"], list = pack(T, [tb, th, end], g, names, { x: { MA: { k: "flux", un: "T", f: 1 } } });
  return { T, on: th / T, list: [{ part: "Ctl", saw: [[0, 0], [1, 3]], level: (3 * th) / T, gate: box(0, th / T) }, ...list, load(Vout, I)] };
}

// ---- A controller made of two cores, Figs. 10.15 and 10.16. 40 kHz and 40 turns are the book's; core area, supply and output are added.
export const W10 = { T: 25e-6, Bs: 0.7, n: 3, Vd: 1, Ig: 0.1, Io: 5, Vsat: 1 };
function mapwm({ dB, Vj, Ng, A, Vdc, load: amps }) {
  const { T, n, Vd, Vsat } = W10, h = T / 2, t = (Ng * A * dB) / Vj, ton = Math.min(t, h * 0.98), Vs = (Vdc - Vsat) / n - Vd, Vi = (Vdc - Vsat) / n, D2 = (2 * ton) / T, Vo = Vi * D2 - Vd, Io = amps, full = t > h * 0.98, k = D2; return { T, h, Ton: ton, Tr: 0, ton, raw: t, Vs, Vo, Io, off: Vo - 5, D: k, full, dBneed: ((5 + Vd) / Vi) * h * Vj / (Ng * A), Ip: Io / n, Vq: 2 * Vdc, bad: full || Math.abs(Vo - 5) > 0.25, waves: mapwmWaves };
}
function mapwmWaves(s, r) {
  const { T, n, Vd, Ig, Vsat, Bs } = W10, { h, ton, Vo, Vs, Io } = r, dI = 0.2 * Io, Vp = s.Vdc - Vsat, g = (t) => {
    const a = t < h, x = a ? t : t - h, on = x < ton, il = Io + dI * (on ? x / ton - 0.5 : 0.5 - (x - ton) / (h - ton)), o = {}, up = [on ? s.Vj : 0, on ? 0.002 : Ig, 0, on ? Bs - s.dB * (1 - x / ton) : Bs], dn = [on ? -s.Vj : 0, on ? -0.002 : 0, 0, on ? Bs - (s.dB * x) / ton : Bs - s.dB];
    o.Ma = a ? up : dn; o.Mb = a ? dn : up; const q = [on ? Vsat : s.Vdc, on ? il / n : 0], z = [on ? s.Vdc + Vp : s.Vdc, 0]; o.Q1 = a ? q : z; o.Q2 = a ? z : q; const sg = a ? 1 : -1; o.T1 = [on ? sg * Vp : 0, on ? (sg * il) / n : 0]; const d = [Vd, on ? il : il / 2], e = [on ? Vd - (2 * Vp) / n : Vd, on ? 0 : il / 2]; o.D1 = a ? d : e; o.D2 = a ? e : d; o.L = [(on ? Vs : -Vd) - Vo, il]; o.Co = [Vo, il - Io]; o.Cin = [s.Vdc, on ? -il / n : 0]; return o;
  }, list = pack(T, [ton, h, h + ton], g, ["Ma", "Mb", "Q1", "Q2", "T1", "D1", "D2", "L", "Co", "Cin"], { pri: ["T1"], x: { Ma: { k: "flux", un: "T", f: 1 }, Mb: { k: "flux", un: "T", f: 1 } } }); centre(list.at(-1));
  return { T, on: ton / T, on2: [0.5, 0.5 + ton / T], list: [...list, load(Vo, Io)] };
}
export const MODEL = { magamp, mapwm };

// ---- Boards
export const PLAN = {
  magamp: {
    cu: [[11, -146, -40, -110, -40], [9, -56, -40, -40, -40], [11, -16, -40, 26, -40], [11, 48, -40, 146, -40], [11, -146, 46, 146, 46], [9, 6, -40, 6, 46], [9, 94, -40, 94, 46], [9, 128, -40, 128, 46], [8, -110, -40, -92, -40]], via: [[[-48, 20], [-48, -8], [-48, -34]], [[-58, 30], [-82, 30], [-96, 26]], [[-112, 30], [-130, 30], [-130, 60], [84, 60], [84, 30]]],
    parts: [{ id: "T1", t: "xfmr", x: -124, y: -38, s: 0.82, lab: ["T1", -132, -10, 10], at: [0, 0] }, { id: "MA", t: "ring", x: -74, y: -40, s: 0.72, lab: ["MA", -76, -12, 11], at: [1, 0] }, { id: "D1", t: "diode", x: -28, y: -37, lab: ["D1", -22, -16, 10], at: [2, 0] }, { id: "D3", t: "small", x: -48, y: 2, lab: ["D3", -34, 8, 8], at: [172, 1] }, { id: "_q2", t: "block", x: -52, y: 30, o: { w: 9, d: 8, h: 10 }, lab: ["Q2", -42, 32, 8] }, { id: "Ctl", t: "chip", x: -104, y: 26, lab: ["Error amp", -100, 46, 8] }, { id: "D2", t: "diode", x: 6, y: 8, lab: ["D2", 8, 64, 10], at: [3, 0] }, { id: "L", t: "choke", x: 37, y: -40, s: 0.72, lab: ["Ls", 40, -14, 10], at: [4, 0] }, { id: "Co", t: "can", x: 94, y: 2, lab: ["Co", 90, 64, 10], at: [606, 1] }, { id: "Load", t: "load", x: 128, y: 4, lab: ["Load", 126, 64, 9] }],
    loops: [["D1", 1, [[-146, -40], [128, -40], [128, 46], [-146, 46]]], ["D2", 1, [[6, 46], [6, -40], [128, -40], [128, 46], [6, 46]]], ["D3", 1, [[-48, 20], [-48, -40], [-146, -40]]]],
  },
  mapwm: {
    cu: [[11, -146, -69, -57, -69], [11, -146, -4, -4, -4], [9, -138, -69, -138, -4], [8, -104, -35, -70, -35], [9, -107, -35, -107, -4], [8, -54, -35, -20, -35], [9, -15, -35, -15, -4], [11, 14, -40, 54, -40], [11, 74, -40, 146, -40], [11, 14, 46, 146, 46], [9, 24, -40, 24, 46], [9, 104, -40, 104, 46], [9, 134, -40, 134, 46]], via: [[[-56, -54], [-56, -64], [8, -64], [8, -46]], [[-50, -30], [-50, 12], [14, 12]], [[-98, 24], [-99, 0], [-99, -30]], [[-50, 24], [-30, 14], [-26, -30]], [[-74, 58], [0, 58], [84, 58], [84, 30]]],
    parts: [{ id: "_in", t: "term", x: -138, y: -68, lab: ["In", -126, 14, 9] }, { id: "Cin", t: "can", x: -138, y: -36, s: 0.9 }, { id: "_ret", t: "term", x: -138, y: -3 }, { id: "Q1", t: "sink", x: -104, y: -40, lab: ["Q1", -104, 13, 9], at: [0, 0] }, { id: "T1", t: "xfmr", x: -62, y: -42, lab: ["T2", -62, -14, 9], at: [1, 0] }, { id: "Q2", t: "sink", x: -20, y: -40, lab: ["Q2", -6, 13, 9], at: [2, 0] }, { id: "_ck", t: "xfmr", x: -128, y: 38, s: 0.42, lab: ["Clock", -126, 64, 8] }, { id: "Ma", t: "ring", x: -94, y: 38, s: 0.5, lab: ["M1A", -92, 64, 8], at: [14, 1] }, { id: "Mb", t: "ring", x: -56, y: 38, s: 0.5, lab: ["M1B", -56, 64, 8], at: [172, 1] }, { id: "D1", t: "diode", x: 24, y: -40, lab: ["D1", 40, -20, 8] }, { id: "D2", t: "diode", x: 24, y: 12, lab: ["D2", 24, 64, 10], at: [3, 0] }, { id: "L", t: "choke", x: 64, y: -40, s: 0.72, lab: ["Lo", 90, -58, 9], at: [4, 0] }, { id: "Co", t: "can", x: 104, y: 2, lab: ["Co", 98, 64, 10], at: [606, 1] }, { id: "Load", t: "load", x: 134, y: 4, lab: ["Load", 132, 64, 9] }],
    loops: [["Q1", 1, [[-138, -69], [-67, -69], [-67, -35], [-107, -35], [-107, -4], [-138, -4]]], ["Q2", 1, [[-138, -69], [-57, -69], [-57, -35], [-15, -35], [-15, -4], [-138, -4]]], ["D1", 1, [[14, -40], [134, -40], [134, 46], [14, 46]]], ["D2", 1, [[24, 46], [24, -40], [134, -40], [134, 46], [24, 46]]]],
  },
};
export const PROBLEMS = [
  { id: "magamp", ch: 10, controls: [c("line", "V<sub>dc</sub>", "× lowest", 1, 1.6, 0.02, 1), c("N", "N<sub>m</sub>", "", 3, 30, 1, 14), c("A", "A<sub>e</sub>", "cm²", 0.04, 0.2, 0.002, 0.118, 1e-4), c("Vo", "V<sub>o</sub>", "V", 3, 24, 0.5, 15), c("Io", "I<sub>o</sub>", "A", 1, 20, 0.5, 10), c("f", "f", "kHz", 50, 200, 5, 100, 1e3)], toggle: { key: "mode", options: ["reg", "off"], val: "reg" } },
  { id: "mapwm", ch: 10, controls: [c("dB", "ΔB", "T", 0.4, 1.4, 0.01, 0.83, 1, "added"), c("Vj", "V<sub>be</sub>", "V", 1, 2, 0.02, 1.6), c("Ng", "N<sub>g</sub>", "", 30, 80, 1, 40), c("A", "A<sub>e</sub>", "mm²", 0.3, 1, 0.05, 0.4, 1e-6, "added"), c("Vdc", "V<sub>dc</sub>", "V", 22, 40, 0.5, 28, 1, "added"), c("load", "I<sub>o</sub>", "A", 1, 10, 0.5, 5, 1, "added")] },
];
export const CHALLENGE = {
  magamp: [
    { keep: { mode: "off", line: 1.3, f: 60 }, need: [["Vout", "<=", 0.01]], sol: { N: 24 } },
    { keep: { line: 1.4, Vo: 5, Io: 10, mode: "reg", N: 6 }, need: [["use", "<=", 1]], sol: { f: 200, A: 0.12 } },
    { keep: { Vo: 15, Io: 10, f: 100, mode: "reg", A: 0.05 }, need: [["gain", ">=", 300], ["rise", "<=", 45]], sol: { N: 24 } }],
  mapwm: [
    { keep: { Vj: 1.2, Vdc: 28, Ng: 40, A: 0.4 }, need: [["Vo", ">=", 4.9], ["Vo", "<=", 5.1]], sol: { dB: 0.62 } },
    { keep: { Vdc: 22, Vj: 1.6, A: 0.4, dB: 0.83 }, need: [["Vo", ">=", 4.9], ["Vo", "<=", 5.1]], sol: { Ng: 52 } },
    { keep: { Vdc: 36, Vj: 1.6, dB: 0.83, Ng: 40 }, need: [["Vo", ">=", 4.8], ["Vo", "<=", 5.2]], sol: { A: 0.3 } }],
};
