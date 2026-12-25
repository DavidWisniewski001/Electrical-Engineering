// Chapter 9: MOSFETs and IGBTs. Models, boards and problems; text is in ch9.en.mjs.
import { trace, flat } from "./ch2.mjs"; import { span, pack, load, mean, centre, box, bisect } from "./lib.mjs";
const c = (key, sym, unit, min, max, step, val, scale = 1, source = "book") => ({ key, sym, unit, min, max, step, val, scale, source });

// ---- A transistor with a choke in its drain and a diode across the choke's side of the circuit. Each edge is a list of straight pieces
// { t0, t1, g: [gate volts], i: [amps], v: [volts], a: [gate amps] }.
const edge = () => { let t = 0, g = 0, i = 0, v = 0; const list = []; return { list, set: (o) => { g = o.g ?? g; i = o.i ?? i; v = o.v ?? v; }, add: (dt, o, a0, a1 = a0) => { const n = { g: o.g ?? g, i: o.i ?? i, v: o.v ?? v }; if (dt > 1e-15) list.push({ t0: t, t1: t + dt, g: [g, n.g], i: [i, n.i], v: [v, n.v], a: [a0, a1] }); t += dt; g = n.g; i = n.i; v = n.v; }, end: () => t }; };
const look = (list, t, k) => { let j = 0; while (j < list.length - 1 && t > list[j].t1) j++; const p = list[j], f = Math.max(0, Math.min(1, (t - p.t0) / (p.t1 - p.t0))); return p[k][0] + (p[k][1] - p[k][0]) * f; };
const heat = (list) => list.reduce((e, p) => e + ((p.t1 - p.t0) * (2 * p.v[0] * p.i[0] + 2 * p.v[1] * p.i[1] + p.v[0] * p.i[1] + p.v[1] * p.i[0])) / 6, 0);
// up and down are the two edges, von the voltage while on. The load sits in series with the choke, so the choke's volts balance.
function cell({ T, ton, up, down, V, I, von, vg, pull = 0 }, more = () => ({}), names = [], opt = {}) {
  const eu = up.at(-1).t1, ed = ton + down.at(-1).t1, at = (t, k) => (t < eu ? look(up, t, k) : t < ton ? { g: vg, i: I, v: von, a: 0 }[k] : t < ed ? look(down, t - ton, k) : { g: 0, i: 0, v: V, a: pull }[k]);
  const cuts = [...up.map((p) => p.t1), ton, ...down.map((p) => ton + p.t1)].filter((t) => t < T); let av = 0; const all = [0, ...cuts, T]; for (let j = 1; j < all.length; j++) { const d = all[j] - all[j - 1], e = d * 1e-6; av += (d * (at(all[j - 1] + e, "v") + at(all[j] - e, "v"))) / 2 / T; }
  const Vo = V - av, g = (t) => { const v = at(t, "v"), i = at(t, "i"); return { Q1: [v, i], G: [at(t, "g"), at(t, "a")], D1: [v - V, I - i], L: [V - Vo - v, I], Cin: [V, -i], ...more(t, at) }; }, list = pack(T, cuts, g, ["G", ...names, "Q1", "D1", "L", "Cin"], { p: ["Q1"], ...opt }); centre(list.at(-1));
  return { T, on: ton / T, list: [{ part: "Ctl", saw: [[0, 0], [1, 3]], level: (3 * ton) / T, gate: box(0, ton / T) }, ...list, load(Vo, I)] };
}

// ---- Gate charge and the Miller effect, Sections 9.2.3 to 9.2.5. MTM7N45: threshold 2.5 V, 2.5 A at 5 V.
export const G9 = { Vg: 10, th: 2.5, gm: 1, Re: 200, D: 0.5, Ron: 1.28 };
function gate({ Ig, V, C2, C1, Id, f, drv }) {
  const { Vg, th, gm, Re, D, Ron } = G9, T = 1 / f, ton = D * T, pl = Math.min(9, th + Id / gm), von = Id * Ron, C = C1 + C2, pullR = drv === "source", src = (g) => (pullR ? Ig - g / Re : Ig), snk = (g) => (pullR ? g / Re : Ig);
  const run = (e, a, b, I, i0, i1, sg, n = 8) => { for (let j = 0; j < n; j++) { const x = a + ((b - a) * j) / n, y = a + ((b - a) * (j + 1)) / n, m = I((x + y) / 2); e.add((C * Math.abs(y - x)) / m, { g: y, i: i0 + ((i1 - i0) * (j + 1)) / n }, sg * m); } };
  const up = edge(); up.set({ g: 0, i: 0, v: V }); run(up, 0, th, src, 0, 0, 1); const td = up.end(); run(up, th, pl, src, 0, Id, 1); const t1 = up.end(); up.add((C2 * (V - von)) / src(pl), { v: von }, src(pl)); const t2 = up.end(); run(up, pl, Vg, src, Id, Id, 1);
  const lo = pullR ? 0.3 : 0, dn = edge(); dn.set({ g: Vg, i: Id, v: von }); run(dn, Vg, pl, snk, Id, Id, -1); const s1 = dn.end(); dn.add((C2 * (V - von)) / snk(pl), { v: V }, -snk(pl)); const s2 = dn.end(); run(dn, pl, th, snk, Id, 0, -1); const s3 = dn.end(); run(dn, th, lo, snk, 0, 0, -1, 14);
  const Q1 = C1 * Vg, Q2 = C2 * (V + Vg), Q = Q1 + Q2, latch = up.end() > ton || dn.end() > T - ton, Eon = heat(up.list), Eoff = heat(dn.list), Psw = (Eon + Eoff) * f;
  return { T, Ton: ton, Tr: 0, pl, von, up: up.list, down: dn.list, tup: up.end(), tdn: dn.end(), td, tri: t1 - td, tfv: t2 - t1, plat: t2 - t1, tof: s3, Q, need: Q / 50e-9, share: Q2 / Q, Pg: Q * Vg * f, Psw, Pc: von * Id * Math.max(0, D - up.end() * f), P: Psw + von * Id * Math.max(0, D - up.end() * f), Ceff: Q / Vg, latch, bad: latch, waves: gateWaves };
}
function gateWaves(s, r) {
  if (!r.latch) return cell({ T: r.T, ton: r.Ton, up: r.up, down: r.down, V: s.V, I: s.Id, von: r.von, vg: G9.Vg }, (t, at) => ({ Re: [at(t, "g"), at(t, "g") / G9.Re] }), s.drv === "source" ? ["Re"] : []);
  const one = (v, i) => ({ v: flat(v), i: flat(i) }); return { T: r.T, on: r.Ton / r.T, list: [{ part: "Ctl", saw: [[0, 0], [1, 3]], level: 1.5, gate: box(0, 0.5) }, { part: "G", v: [[0, 5], [0.5, 9], [1, 5]], i: [[0, 0.02], [0.5, 0.02], [0.5, -0.02], [1, -0.02]] }, { part: "Q1", ...one(r.von, s.Id), p: flat(r.von * s.Id) }, { part: "D1", ...one(r.von - s.V, 0) }, { part: "L", ...one(0, s.Id) }, { part: "Cin", ...one(s.V, 0) }, load(s.V - r.von, s.Id)] };
}

// ---- The drain pushes back, Section 9.2.12: MTH7N45, 372 V, 150 pF and 1800 pF. The drain's rise time and the gate resistor are added.
export const D9 = { z: 18, max: 20, th: 2.5, Id: 3.5, ton: 6e-6, T: 20e-6 };
function spikeback({ dV, tr, Rg, C2, C1, zen }) {
  const { z, max, th, ton, T } = D9, C = C1 + C2, tau = Rg * C, top = Rg * C2 * (dV / tr), raw = (t) => (t < tr ? top * (1 - Math.exp(-t / tau)) : top * (1 - Math.exp(-tr / tau)) * Math.exp(-(t - tr) / tau)), Vpk = raw(tr), lim = (dV * C2) / C, on = zen === "yes", clip = on && Vpk > z;
  const vz = on ? Math.min(z, Vpk) : Vpk, tz = clip ? -tau * Math.log(1 - z / top) : tr, vg = (t) => (t < tr ? Math.min(vz, raw(t)) : vz * Math.exp(-(t - tr) / tau)), over = vz > th ? tr + tau * Math.log(vz / th) + tau * Math.log(1 - th / top) : 0;
  return { T, Ton: ton, Tr: 0, tau, Vpk: vz, raw: Vpk, lim, tz, vg, clip, over, Im: (C2 * dV) / tr, Iz: clip ? (C2 * dV) / tr - z / Rg : 0, slew: dV / tr, span: tr, bad: vz > max, again: vz > th, waves: spikeWaves };
}
function spikeWaves(s, r) {
  const { Id, ton, T } = D9, { tau, tz, Iz, clip } = r, V = s.dV / 2, tr = s.tr, tg = 60e-9, ts = ton + tg, end = Math.min(ts + tr + ton, T), tl = Math.min(5 * tau, T - ts - tr - 1e-7);
  const g = (t) => { const x = t - ts, o = {}, on = t < ton, off = t >= ton && t < ts, vg = on ? 10 : off ? 10 * (1 - (t - ton) / tg) : r.vg(x), rise = x >= 0 && x < tr, vd = t < ts ? 2 : rise ? 2 + (s.dV - 2) * (x / tr) : t < end ? s.dV : V, z = clip && rise && x > tz ? Iz : 0, ir = x > 0 ? vg / s.Rg : 0; o.Q1 = [vd, t < ts ? Id : rise ? Id * (1 - x / tr) : 0]; o.G = [vg, rise ? r.Im : 0]; o.Rg = [x > 0 ? vg : 0, ir]; o.Dz = [vg, z]; o.P = [V - vd, t < ts ? Id : rise ? Id * (1 - x / tr) : 0]; return o; };
  const cuts = [ton, ts, ts + tr, end, ...span(ts, ts + tr, 16), ts + tz, ...span(ts + tr, ts + tr + tl, 16)], list = pack(T, cuts, g, ["G", "Rg", ...(s.zen === "yes" ? ["Dz"] : []), "Q1", "P"]);
  return { T, on: ton / T, list: [{ part: "Ctl", saw: [[0, 0], [1, 3]], level: (3 * ton) / T, gate: box(0, ton / T) }, ...list] };
}

// ---- Choosing a MOSFET for a 150 W forward converter, Section 9.2.9. Resistance grows 1.6 times from 25 to 100 °C (Fig. 9.10).
export const R9 = { k: 1.6, D: 0.4, T: 20e-6, Vo: 5, Rjc: 0.83, hot: 150 };
const grow = (k, T) => Math.pow(k, (T - 25) / 75);
function rds({ Po, Vdc, R25, Rth, Ta }) {
  const { k, D, T, Vo, Rjc, hot } = R9, Ip = (3.13 * Po) / Vdc, Irms = Ip * Math.sqrt(D), cold = Irms * Irms * R25; let Tj = Ta; for (let i = 0; i < 400; i++) { const n = Ta + cold * grow(k, Tj) * Rth; Tj = Math.min(400, n); if (n > 400) break; }
  const run = Tj >= 399, Tq = Math.min(Tj, 250), Rhot = Math.min((0.5 * Vdc) / Ip, R25 * grow(k, Tq)), Von = Ip * Rhot, P = Irms * Irms * Rhot;
  return { T, Ton: D * T, Tr: 0, Ip, Irms, Tj: Tq, run, Rhot, Von, pct: Von / Vdc, P, cold, need: (0.02 * Vdc) / Ip / k, needB: 5 / (Irms * Irms * Rjc) / k, Io: Po / Vo, bad: Tj > hot, waves: rdsWaves };
}
function rdsWaves(s, r) {
  const { D, T, Vo } = R9, ton = D * T, { Ip, Io, Von } = r, V = s.Vdc, Vp = V - Von, Vs = (Vo + 1) / D, dI = 0.2, Im = 0.05 * Ip, end = ton + (ton * Vp) / V, g = (t) => {
    const on = t < ton, rs = t >= ton && t < end, x = on ? t / ton - 0.5 : 0.5 - (t - ton) / (T - ton), il = Io * (1 + dI * x), m = on ? (Im * t) / ton : rs ? Im * (1 - (t - ton) / (end - ton)) : 0, o = {};
    o.Q1 = [on ? Von : rs ? 2 * V : V, on ? Ip * (1 + dI * x) + m : 0]; o.T1 = [on ? Vp : rs ? -V : 0, on ? Ip * (1 + dI * x) + m : 0]; o.D3 = [on ? -V - Vp : rs ? 1 : -V, rs ? m : 0]; o.D1 = [on ? 1 : rs ? -(Vs * V) / Vp : 0, on ? il : 0]; o.D2 = [on ? 1 - Vs : 1, on ? 0 : il]; o.L = [on ? Vs - 1 - Vo : -Vo - 1, il]; o.Co = [Vo, il - Io]; o.Cin = [V, -(on ? Ip * (1 + dI * x) + m : -m)]; return o;
  }, list = pack(T, [ton, end], g, ["Q1", "T1", "D3", "D1", "D2", "L", "Co", "Cin"], { pri: ["T1"], p: ["Q1"] }); centre(list.at(-1));
  return { T, on: D, list: [{ part: "Ctl", saw: [[0, 0], [1, 3]], level: 3 * D, gate: box(0, D) }, ...list, load(Vo, Io)] };
}

// ---- Two in parallel, Section 9.2.10. Values added. The heat path to the air is 2 °C/W shared, or 4 °C/W each on separate sinks.
export const M9 = { V: 100, T: 10e-6, D: 0.5, gm: 8, Rs: 2, Rjc: 0.8, Ta: 40, R: 0.06, hot: 150 };
function para({ It, mis, k, dth, tr, sink }) {
  const { V, T, D, gm, Rs, Rjc, Ta, R, hot } = M9, ton = D * T, x = Math.min(1, 0.5 + (gm * dth) / (2 * It)), one = sink === "one", Es = V * It * tr; let a = Ta, b = Ta, ia = It / 2, pa = 0, pb = 0;
  for (let n = 0; n < 900; n++) { const ra = R * grow(k, a), rb = R * (1 + mis) * grow(k, b); ia = (It * rb) / (ra + rb); pa = ia * ia * ra * D + (x * Es) / T; pb = (It - ia) ** 2 * rb * D + ((1 - x) * Es) / T; const ta = one ? Ta + Rs * (pa + pb) + Rjc * pa : Ta + (2 * Rs + Rjc) * pa, tb = one ? Ta + Rs * (pa + pb) + Rjc * pb : Ta + (2 * Rs + Rjc) * pb; a = 0.85 * a + 0.15 * Math.min(320, ta); b = 0.85 * b + 0.15 * Math.min(320, tb); }
  const ra = R * grow(k, a), rb = R * (1 + mis) * grow(k, b), von = (It * ra * rb) / (ra + rb); return { T, Ton: ton, Tr: 0, ia, ib: It - ia, sa: ia / It, pa, pb, a, b, gapT: a - b, von, x, tr, P: pa + pb, bad: Math.max(a, b) > hot, waves: paraWaves };
}
function paraWaves(s, r) {
  const { V, T, D } = M9, ton = D * T, I = s.It, { von, x, tr } = r, half = tr / 2, up = edge(); up.set({ g: 4, i: 0, v: V }); up.add(half, { i: I, g: 5 }, 0.5); up.add(half, { v: von }, 0.5); up.add(half, { g: 10 }, 0.5); const dn = edge(); dn.set({ g: 10, i: I, v: von }); dn.add(half, { g: 5 }, -0.5); dn.add(half, { v: V }, -0.5); dn.add(half, { i: 0, g: 4 }, -0.5); dn.add(half, { g: 0 }, -0.5);
  const sa = (t) => (t < tr || (t > ton + half && t < ton + 1.5 * tr) ? x : r.sa), sh = (t, at) => { const i = at(t, "i"), v = at(t, "v"); return { Qa: [v, i * sa(t)], Qb: [v, i * (1 - sa(t))] }; }, W = cell({ T, ton, up: up.list, down: dn.list, V, I, von, vg: 10 }, sh, ["Qa", "Qb"], { p: ["Qa", "Qb"] });
  W.list = W.list.filter((q) => q.part !== "Q1"); return W;
}

// ---- MOSFET or IGBT, Section 9.3. The book gives no numbers here; these are typical of 600 V parts.
export const I9 = { D: 0.5, V0: 1, r0: 0.08, te: 50e-9, tail: 0.2 };
function igbt({ f, I, V, Rh, tt, dev }) {
  const { D, V0, r0, te, tail } = I9, T = 1 / f, E2 = V * I * te, Et = V * I * tail * tt * (1 - Math.exp(-5)), Pcm = I * I * Rh * D, Pci = (V0 + r0 * I) * I * D, Pm = Pcm + E2 * f, Pi = Pci + (E2 + Et) * f, fx = (Pcm - Pci) / Et, ig = dev === "igbt", von = ig ? V0 + r0 * I : I * Rh;
  return { T, Ton: D * T, Tr: 0, von, Pm, Pi, P: ig ? Pi : Pm, Pc: ig ? Pci : Pcm, Psw: ig ? (E2 + Et) * f : E2 * f, Pt: ig ? Et * f : 0, fx: Math.max(0, fx), ig, tail: tt, better: Pi < Pm, waves: igbtWaves };
}
function igbtWaves(s, r) {
  const { D, te, tail } = I9, { T, von, ig } = r, V = s.V, I = s.I, up = edge(); up.set({ g: 3, i: 0, v: V }); up.add(te / 2, { i: I, g: 6 }, 0.4); up.add(te / 2, { v: von }, 0.6); up.add(te, { g: 12 }, 0.4); const dn = edge(); dn.set({ g: 12, i: I, v: von }); dn.add(te, { g: 6 }, -0.4); dn.add(te / 2, { v: V }, -0.6);
  if (ig) { dn.add((te / 2) * (1 - tail), { i: tail * I, g: 3 }, -0.4); const n = 20; for (let j = 1; j <= n; j++) dn.add((5 * s.tt) / n, { i: j === n ? 0 : tail * I * Math.exp((-5 * j) / n), g: 0 }, j === 1 ? -0.1 : 0); } else { dn.add(te / 2, { i: 0, g: 3 }, -0.4); dn.add(te / 2, { g: 0 }, -0.4); }
  return cell({ T, ton: D * T, up: up.list, down: dn.list, V, I, von, vg: 12 });
}
export const MODEL = { gate, spikeback, rds, para, igbt };

// ---- Boards
const buckCu = [[11, 146, -40, 16, -40], [9, 112, -40, 112, 46], [11, 146, 46, 6, 46], [9, 22, -40, 22, 22], [9, 78, -40, 78, 22], [9, 82, 18, 6, 18], [9, 6, 14, 6, 46]];
const buckParts = [{ id: "D1", t: "diode", x: 24, y: -14, s: 20, lab: ["D1", 28, 6, 8], at: [3, 0] }, { id: "Load", t: "load", x: 78, y: -22, lab: ["Load", 92, 4, 8], at: [4, 0] }, { id: "L", t: "choke", x: 48, y: 20, s: 0.62, lab: ["L", 46, 40, 10], at: [606, 1] }, { id: "Cin", t: "can", x: 112, y: 6, lab: ["Cin", 106, 64, 10] }, { id: "_in", t: "term", x: 140, y: -40 }, { id: "_ret", t: "term", x: 140, y: 46 }];
const buckLoops = (q) => [...q.map((k) => [k, 1, [[140, -40], [78, -40], [78, 18], [6, 18], [6, 46], [140, 46]]]), ["D1", 1, [[78, 18], [22, 18], [22, -40], [78, -40], [78, 18]]]];
export const PLAN = {
  gate: {
    cu: buckCu, via: [[[-110, 0], [-92, 0], [-52, 0]], [[-74, 0], [-74, 24], [-74, 40]], [[-44, 0], [-20, 0], [-2, 12]]],
    parts: [{ id: "Ctl", t: "chip", x: -124, y: 0, lab: ["PWM", -124, 28, 9] }, { id: "Re", t: "chipR", x: -84, y: 28, lab: ["Re", -84, 46, 9], at: [14, 1] }, { id: "G", t: "term", x: -48, y: 0, lab: ["Gate", -46, 26, 10], at: [1, 0] }, { id: "Q1", t: "sink", x: 4, y: 8, lab: ["Q1", -6, 64, 10], at: [172, 1] }, ...buckParts], loops: [["G", 1, [[-124, 0], [-48, 0], [-2, 0]]], ["G", -1, [[-2, 0], [-48, 0], [-124, 0]]], ...buckLoops(["Q1"])],
  },
  spikeback: {
    cu: [[11, 146, -40, 92, -40], [9, 114, -40, 114, 46], [11, 146, 46, 14, 46], [9, 66, -40, 34, -40], [9, 34, -40, 34, 46], [8, -40, 46, 34, 46]], via: [[[-110, 0], [-92, 0], [-78, 0]], [[-60, 0], [-40, 0], [-18, 0]], [[4, 0], [14, 0], [26, 10]], [[-40, 0], [-40, 18]]],
    parts: [{ id: "Ctl", t: "chip", x: -124, y: 0, lab: ["Driver", -124, 28, 9] }, { id: "Rg", t: "chipR", x: -69, y: 0, lab: ["Rg", -69, 18, 9], at: [0, 0] }, { id: "Dz", t: "small", x: -40, y: 32, lab: ["Dz", -40, 60, 9], at: [14, 1], pad: [9, 16] }, { id: "G", t: "term", x: -8, y: -2, lab: ["Gate", -8, 64, 9], at: [2, 0] }, { id: "Q1", t: "sink", x: 32, y: 8, lab: ["Q1", 32, 64, 10], at: [3, 0] }, { id: "P", t: "xfmr", x: 79, y: -40, s: 0.8, lab: ["Primary", 68, -10, 8], at: [4, 0] }, { id: "_in", t: "term", x: 140, y: -40 }, { id: "_cin", t: "can", x: 114, y: 6, s: 0.95, lab: ["Cin", 110, 64, 9] }, { id: "_ret", t: "term", x: 140, y: 46 }],
    loops: [["Q1", 1, [[140, -40], [34, -40], [34, 46], [140, 46]]], ["Rg", 1, [[26, 0], [-8, 0], [-69, 0], [-124, 0]]], ["Dz", 1, [[-8, 0], [-40, 0], [-40, 46], [34, 46]]]],
  },
  rds: {
    cu: [[11, -146, -69, -57, -69], [11, -146, -4, -92, -4], [9, -138, -69, -138, -4], [8, -104, -35, -70, -35], [9, -107, -35, -107, -4], [11, 11, -40, 146, -40], [11, 11, 46, 146, 46], [9, 24, -40, 24, 46], [9, 104, -40, 104, 46], [9, 134, -40, 134, 46]], via: [[[-56, -54], [-56, -64], [8, -64], [8, -46]], [[-50, -30], [-50, 46], [8, 46]], [[-84, 30], [-99, 22], [-99, -30]], [[-82, -26], [-82, -4]]],
    parts: [{ id: "_in", t: "term", x: -138, y: -68, lab: ["In", -126, 14, 9] }, { id: "Cin", t: "can", x: -138, y: -36, s: 0.9 }, { id: "_ret", t: "term", x: -138, y: -3 }, { id: "Q1", t: "sink", x: -104, y: -40, lab: ["Q1", -106, 14, 10], at: [0, 0] }, { id: "D3", t: "small", x: -82, y: -15, lab: ["D3", -80, 6, 8] }, { id: "T1", t: "xfmr", x: -58, y: -42, lab: ["T1", -56, -12, 10], at: [1, 0] }, { id: "Ctl", t: "chip", x: -72, y: 32, lab: ["PWM", -72, 57, 8] }, { id: "D1", t: "diode", x: 24, y: -40, lab: ["D1", 44, -22, 9], at: [2, 0] }, { id: "D2", t: "diode", x: 24, y: 12, lab: ["D2", 24, 64, 10], at: [14, 1] }, { id: "L", t: "choke", x: 66, y: -40, s: 0.72, lab: ["Lo", 92, -58, 9], at: [3, 0] }, { id: "Co", t: "can", x: 104, y: 2, lab: ["Co", 98, 64, 10], at: [606, 1] }, { id: "Load", t: "load", x: 134, y: 4, lab: ["Load", 132, 64, 9], at: [4, 0] }],
    loops: [["Q1", 1, [[-138, -69], [-58, -69], [-58, -35], [-107, -35], [-107, -4], [-138, -4]]], ["D1", 1, [[11, -40], [134, -40], [134, 46], [11, 46]]], ["D2", 1, [[24, 46], [24, -40], [134, -40], [134, 46], [24, 46]]]],
  },
  para: {
    cu: [...buckCu, [9, -44, 18, 6, 18], [9, -44, 14, -44, 46], [11, -48, 46, 6, 46]], via: [[[-122, 0], [-106, 0], [-88, 0]], [[-80, 0], [-64, 0], [-52, 10]], [[-80, -8], [-60, -30], [-8, -30], [-6, 6]]],
    parts: [{ id: "Ctl", t: "chip", x: -132, y: 0, lab: ["Driver", -128, 28, 9] }, { id: "G", t: "term", x: -86, y: -2, lab: ["Gates", -84, 26, 10], at: [0, 0] }, { id: "Qa", t: "sink", x: -44, y: 8, lab: ["Qa", -44, 64, 10], at: [1, 0] }, { id: "Qb", t: "sink", x: 2, y: 8, lab: ["Qb", 2, 64, 10], at: [2, 0] }, ...buckParts], loops: [["Qa", 1, [[140, -40], [78, -40], [78, 18], [-44, 18], [-44, 46], [140, 46]]], ["Qb", 1, [[140, -40], [78, -40], [78, 18], [6, 18], [6, 46], [140, 46]]], buckLoops([])[0]],
  },
};
PLAN.igbt = { ...PLAN.gate, parts: PLAN.gate.parts.filter((p) => p.id !== "Re"), via: [PLAN.gate.via[0], PLAN.gate.via[2]] };

export const PROBLEMS = [
  { id: "gate", ch: 9, controls: [c("Ig", "I<sub>g</sub>", "A", 0.1, 2, 0.004, 0.924), c("V", "V<sub>dc</sub>", "V", 20, 400, 1, 178), c("C2", "C2", "pF", 10, 400, 5, 150, 1e-12), c("C1", "C1", "pF", 500, 4000, 50, 1800, 1e-12), c("Id", "I<sub>d</sub>", "A", 0.5, 6, 0.1, 2.5), c("f", "f", "kHz", 20, 500, 5, 200, 1e3, "added")], toggle: { key: "drv", options: ["both", "source"], val: "both" } },
  { id: "spikeback", ch: 9, controls: [c("Rg", "R<sub>g</sub>", "Ω", 2, 500, 1, 100, 1, "added"), c("tr", "t<sub>r</sub>", "ns", 10, 500, 5, 50, 1e-9, "added"), c("dV", "ΔV", "V", 50, 500, 2, 372), c("C2", "C2", "pF", 10, 400, 5, 150, 1e-12), c("C1", "C1", "pF", 500, 4000, 50, 1800, 1e-12)], toggle: { key: "zen", options: ["no", "yes"], val: "no" } },
  { id: "rds", ch: 9, controls: [c("R25", "r<sub>ds</sub>", "Ω", 0.1, 2, 0.05, 0.8), c("Po", "P<sub>o</sub>", "W", 50, 400, 5, 150), c("Vdc", "V<sub>dc</sub>", "V", 100, 400, 2, 136), c("Rth", "R<sub>th</sub>", "°C/W", 1, 20, 0.5, 6, 1, "added"), c("Ta", "T<sub>a</sub>", "°C", 20, 80, 1, 40, 1, "added")] },
  { id: "para", ch: 9, controls: [c("mis", "ΔR", "%", 0, 60, 1, 30, 0.01, "added"), c("k", "k", "", 0.6, 2.2, 0.05, 1.6), c("dth", "ΔV<sub>th</sub>", "V", 0, 3, 0.1, 0, 1, "added"), c("tr", "t<sub>sw</sub>", "ns", 20, 400, 10, 60, 1e-9, "added"), c("It", "I<sub>t</sub>", "A", 5, 40, 1, 20, 1, "added")], toggle: { key: "sink", options: ["one", "two"], val: "one" } },
  { id: "igbt", ch: 9, controls: [c("f", "f", "kHz", 5, 200, 1, 50, 1e3, "added"), c("I", "I", "A", 1, 30, 0.5, 10, 1, "added"), c("V", "V<sub>dc</sub>", "V", 100, 480, 5, 400, 1, "added"), c("Rh", "r<sub>ds</sub>", "Ω", 0.05, 1, 0.01, 0.4, 1, "added"), c("tt", "τ", "ns", 50, 480, 10, 300, 1e-9, "added")], toggle: { key: "dev", options: ["mos", "igbt"], val: "mos" } },
];
export const CHALLENGE = {
  gate: [
    { keep: { V: 178, C1: 1800, C2: 150, Id: 2.5, f: 200, drv: "both" }, need: [["Psw", "<=", 2]], sol: { Ig: 1.6 } },
    { keep: { V: 178, C1: 1800, C2: 150, Id: 2.5, drv: "source", Ig: 0.2 }, need: [["Psw", "<=", 8]], sol: { f: 20 } },
    { keep: { Id: 2.5, f: 200, V: 60, Ig: 0.5, drv: "both" }, need: [["tup", "<=", 50e-9]], sol: { C2: 100, C1: 1500 } }],
  spikeback: [
    { keep: { dV: 372, tr: 50, C2: 150, C1: 1800 }, need: [["Vpk", "<=", 2.5]], sol: { Rg: 2 } },
    { keep: { dV: 372, C2: 150, C1: 1800, Rg: 20, zen: "no" }, need: [["Vpk", "<=", 2.5]], sol: { tr: 480 } },
    { keep: { dV: 372, tr: 20, Rg: 100, C2: 150, C1: 1800 }, need: [["Vpk", "<=", 20]], sol: { zen: "yes" } }],
  rds: [
    { keep: { Po: 150, Vdc: 136 }, need: [["pct", "<=", 0.02]], sol: { R25: 0.4 } },
    { keep: { Po: 300, Vdc: 136, Ta: 60, R25: 0.4 }, need: [["Tj", "<=", 105]], sol: { Rth: 3 } },
    { keep: { R25: 0.8, Rth: 6, Ta: 40, Po: 300 }, need: [["Tj", "<=", 100]], sol: { Vdc: 270 } }],
  para: [
    { keep: { mis: 60, It: 20, k: 1.6, dth: 0, sink: "two" }, need: [["gapT", "<=", 10]], sol: { tr: 20 } },
    { keep: { dth: 1.5, It: 20, mis: 0, k: 1.6 }, need: [["gapT", "<=", 2]], sol: { sink: "one", tr: 20 } },
    { keep: { mis: 30, It: 30, k: 1.6, dth: 0 }, need: [["a", "<=", 125]], sol: { tr: 20 } }],
  igbt: [
    { keep: { I: 20, V: 400, Rh: 0.4, f: 50 }, need: [["P", "<=", 55]], sol: { dev: "igbt", tt: 100 } },
    { keep: { I: 10, V: 400, dev: "igbt", tt: 300, Rh: 0.4 }, need: [["P", "<=", 16]], sol: { f: 15 } },
    { keep: { I: 5, V: 400, f: 200, dev: "mos" }, need: [["P", "<=", 23]], sol: { Rh: 0.2 } }],
};
