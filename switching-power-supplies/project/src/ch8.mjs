// Chapter 8: base drive for bipolar power transistors. Models, boards and problems; text is in ch8.en.mjs.
import { trace, flat } from "./ch2.mjs"; import { span, pack, load, mean, centre, box, bisect } from "./lib.mjs";
const c = (key, sym, unit, min, max, step, val, scale = 1, source = "book") => ({ key, sym, unit, min, max, step, val, scale, source });

// ---- One transistor and its stored charge, Sections 8.2.1 to 8.2.3. One time constant covers both edges; it is set so that 2 A into a transistor
// of gain 16 at 10 A takes 3 µs to let go with almost no reverse current, the storage time in Fig. 8.5c.
export const B8 = { V: 160, tau: 2.82e-6, T: 20e-6, ton: 8e-6, Vs: 0.5 };
function drive({ Ib, beta, Ib2, Ic }) {
  const { V, tau, T, ton, Vs } = B8, need = Ic / beta, full = Ib * (1 - Math.exp(-ton / tau)), sat = full >= need, tr = sat ? -tau * Math.log(1 - need / Ib) : ton, q0 = sat ? need : full, ts = sat ? tau * Math.log((full + Ib2) / (need + Ib2)) : 0, tf = tau * Math.log((q0 + Ib2) / Ib2);
  // Base charge divided by tau, so it reads in amps of steady base current.
  const q = (t) => (t < ton ? Ib * (1 - Math.exp(-t / tau)) : Math.max(0, (full + Ib2) * Math.exp(-(t - ton) / tau) - Ib2)), ic = (t) => Math.min(Ic, beta * q(t)), vce = (t) => Math.max(Vs, V * (1 - ic(t) / Ic));
  const E = (a, b) => { let e = 0; const n = 60; for (let i = 0; i < n; i++) { const t = a + ((b - a) * (i + 0.5)) / n; e += vce(t) * ic(t); } return (e * (b - a)) / n; }, Pac = (E(0, tr) + E(ton + ts, ton + ts + tf)) / T, Pdc = E(tr, ton + ts) / T;
  return { T, Ton: ton, Tr: 0, need, sat, tr, ts, tf, over: Ib / need, Pac: sat ? Pac : 0, Pdc: sat ? Pdc : Pac + Pdc, Pq: Pac + Pdc, late: ts + tf, end: ton + ts + tf, Qs: full * tau, q, ic, vce, bad: !sat, waves: driveWaves };
}
function driveWaves(s, r) {
  const { T, ton, tau, V } = B8, off = ton + r.ts + r.tf, g = (t) => { const on = t < ton, out = t >= ton && t < off, i = r.ic(t), o = {}; o.B = [on || out ? 0.9 : -5, on ? s.Ib : out ? -s.Ib2 : 0, 0, r.q(t) * tau]; o.R1 = [on ? 4.1 : 0, on ? s.Ib : 0]; o.R2 = [out ? 5.9 : 0, out ? s.Ib2 : 0]; o.Q1 = [r.vce(t), i]; o.Load = [V - r.vce(t), i]; o.Cin = [V, -i]; return o; };
  const cuts = [...span(0, r.tr, 14), ...span(r.tr, ton, 10), ton, ...span(ton, ton + r.ts, 8), ...span(ton + r.ts, off, 16)], list = pack(T, cuts, g, ["B", "Q1", "R1", "R2", "Load", "Cin"], { p: ["Q1"], x: { B: { k: "charge", un: "µC", f: 1e6 } } }); centre(list.at(-1));
  return { T, on: ton / T, list: [{ part: "Ctl", saw: [[0, 0], [1, 3]], level: (3 * ton) / T, gate: box(0, ton / T) }, ...list] };
}

// ---- Baker clamp driven by a transformer, Figs. 8.7, 8.8 and 8.10. Diode drops at 100 °C from Table 8.1.
export const K8 = { T: 20e-6, ton: 6.4e-6, V: 136, Al: 315e-3, knee: 12, amps: [0, 0.5, 1, 2, 3], hv: [0.7, 0.75, 0.8, 0.9, 0.95], lv: [0.57, 0.61, 0.65, 0.7, 0.73] };
const drop = (tab, i) => { const a = K8.amps; let k = 1; while (k < 4 && i > a[k]) k++; return tab[k - 1] + ((tab[k] - tab[k - 1]) * (i - a[k - 1])) / (a[k] - a[k - 1]); };
function baker({ Ic, beta, R1, L, n, Vh, clamp }) {
  const { T, ton, V, Al, knee } = K8, tap = clamp === "tap", Vs = tap ? 1 : 1.75, Vq = tap ? 0.5 : 1, Ip = Math.max(0, (Vh - n * Vs - Vq) / R1), t1 = Math.min(ton, (Ip * L) / (n * Vs)), Im = (n * Vs * t1) / L, need = Ic / beta, Iend = Math.max(0, n * (Ip - Im)), ib = Math.min(need, Iend), I3 = Math.max(0, Iend - need) / (tap ? 2 : 1), Irev = n * Im;
  const bias = I3 > 0 ? drop(K8.hv, I3) - (tap ? 1 : drop(K8.lv, ib)) : 0.7, Vce = I3 > 0 ? 1 - bias : 0.3, tsw = Irev > 0.02 ? B8.tau * Math.log((ib + Irev) / Irev) : 4e-6, Vr = tap ? 1.6 : 2.35, treset = (Im * L) / (n * Vr), Np = 1000 * Math.sqrt(L / Al), NI = Im * Np, start = n * Ip;
  return { T, Ton: ton, Tr: treset, tap, Vs, Vq, Ip, t1, Im, need, Iend, ib, I3, Irev, bias, Vce, tsw, Vr, treset, Np, NI, start, Vq1: Vh + n * Vr, Ph: (Vh * Ip * ton) / T, spare: Iend / need, bad: Iend < need, soak: NI > knee, waves: bakerWaves };
}
function bakerWaves(s, r) {
  const { T, ton, V } = K8, { tap, Vs, Ip, L = s.L, Im, t1, tsw, treset, Vr } = r, n = s.n, t2 = ton + tsw, t3 = t2 + treset, marks = [t1, ...(r.bad ? span(0, ton, 24) : [0, ton])].sort((a, q) => a - q);
  // The primary has to reset over the same volt-seconds it saw while Q2 was on, also when Q2 is starved and only half on.
  const on = (t) => { const im = Math.min(Im, (n * Vs * t) / L), sec = n * (Ip - im), ic = s.Ic * (0.8 + (0.2 * t) / ton); return sec < (ic / s.beta) * 0.999 ? V * (1 - (sec * s.beta) / ic) : r.Vce; };
  let area = 0; for (let j = 1; j < marks.length; j++) { const d = marks[j] - marks[j - 1], e = d * 1e-6; area += (d * (2 * V - on(marks[j - 1] + e) - on(marks[j] - e))) / 2; }
  const end = Math.min(t2 + area / V, T), Vz = end > t2 + 1e-12 ? area / (end - t2) : 0, g = (t) => {
    const live = t < ton, sw = !live && t < t2, rs = !live && !sw && t < t3, im = live ? Math.min(Im, (n * Vs * t) / L) : sw ? Im : rs ? Im * (1 - (t - t2) / treset) : 0, up = live && t < t1, ic = live ? s.Ic * (0.8 + (0.2 * t) / ton) : sw ? s.Ic * (1 - (t - ton) / tsw) : 0, sec = live ? n * (Ip - im) : 0, ib = Math.min(ic / s.beta, sec), i3 = live ? (sec - ib) / (tap ? 2 : 1) : 0, starve = live && sec < ic / s.beta * 0.999, vce = live ? on(t) : sw ? 1 : t < end ? V + Vz : V, o = {};
    o.Q1 = [live ? r.Vq : s.Vh + (rs ? n * Vr : 0), live ? Ip : 0]; o.R1 = [live ? Ip * s.R1 : 0, live ? Ip : 0]; o.T1 = [up ? n * Vs : rs ? -n * Vr : 0, live ? Ip : 0]; o.D2 = [live ? 0.75 : -0.75, live ? ib : 0]; o.D1 = [live ? -0.75 : sw || rs ? 0.75 : 0, sw || rs ? n * im : 0]; o.D3 = [live ? 0.8 : -vce, i3 * (starve ? 0 : 1)];
    o.D4 = [live || sw ? -1 : rs ? 1.6 : 0, rs ? n * im : 0]; o.B = [live || sw ? 1 : rs ? -1.6 : 0, live ? ib : sw ? -n * Im : 0]; o.Q2 = [vce, ic + (live ? i3 : 0)]; o.P = [live ? V - vce : sw ? 0 : t < end ? -Vz : 0, ic]; return o;
  }, cuts = [...marks, t2, t3, end], names = ["Q1", "R1", "T1", ...(tap ? [] : ["D2", "D1"]), "D3", "D4", "B", "Q2", "P"];
  return { T, on: ton / T, list: [{ part: "Ctl", saw: [[0, 0], [1, 3]], level: (3 * ton) / T, gate: box(0, ton / T) }, ...pack(T, cuts, g, names, { pri: ["T1"] })] };
}

// ---- Proportional base drive, Figs. 8.12 and 8.13. Q1 on means Q2 off. Np : Nb is 6 for a 2 V reverse pulse from 12 V, and Q2 needs a sixth of its collector current.
export const P8 = { Vh: 12, T: 20e-6, toff: 0.3e-6, k: 6, beta: 6, V: 145, Vbe: 1 };
function prop({ Ic, nb, ton, R1, C, L }) {
  const { Vh, T, toff, k, beta, Vbe } = P8, off = T - ton, Np = k * nb, Irv = (2 * Ic) / Np, n = 160, need = Ic / beta, path = [];
  // While Q1 is on: C1 and R1 feed the magnetizing inductance, plus the current that empties Q2's base for the first 0.3 µs.
  const cyc = (i0, v0, keep) => { let v = v0, i = i0, lo = v0, vt = v0, area = 0; const ts = [...span(0, toff, 30), ...span(toff, off, n).slice(1)]; for (let j = 0; j < ts.length; j++) { const t = ts[j]; if (keep) path.push([t, v, i, t < toff - 1e-12 ? Irv : 0]); if (j === ts.length - 1) break; const h = ts[j + 1] - t, x = t < toff - 1e-12 ? Irv : 0, f = (vv, ii) => [((Vh - vv) / R1 - ii - x) / C, vv / L]; const [a1, b1] = f(v, i), [a2, b2] = f(v + (a1 * h) / 2, i + (b1 * h) / 2), [a3, b3] = f(v + (a2 * h) / 2, i + (b2 * h) / 2), [a4, b4] = f(v + a3 * h, i + b3 * h), w = v; v += (h * (a1 + 2 * a2 + 2 * a3 + a4)) / 6; i += (h * (b1 + 2 * b2 + 2 * b3 + b4)) / 6; area += (h * (v + w)) / 2; if (t < toff) vt = v; lo = Math.min(lo, v); } return { v, i, lo, vt, area }; };
  let i0 = 0, v0 = Vh, e; for (let m = 0; m < 30; m++) { e = cyc(i0, v0); i0 = e.i - (k * Vbe * ton) / L; v0 = Vh - (Vh - e.v) * Math.exp(-ton / (R1 * C)); } e = cyc(i0, v0, true);
  const kick = e.i * k, end = Ic / nb + i0 * k, hold = end / need, Vrev = e.vt / k, share = v0 / Vh; let Q = 0; for (let j = 1; j < path.length; j++) Q += ((path[j][0] - path[j - 1][0]) * (2 * Vh - path[j][1] - path[j - 1][1])) / 2 / R1; Q += C * (v0 - e.v);
  return { T, Ton: ton, Tr: 0, off, Np, Irv, need, i0, i1: e.i, v0, v1: e.v, vt: e.vt, lo: e.lo, kick, start: Ic / nb + kick, hold, Vrev, share, over: (Ic / nb + kick) / need, Ph: (Vh * Q) / T, Ib: Ic / nb, path, weak: kick < Ic / nb * 0.999, starve: hold < 0.995, shy: Vrev < 0.99, bad: hold < 0.995 || kick < 0.5 * need || e.lo < -3.6, waves: propWaves };
}
function propWaves(s, r) {
  const { Vh, T, toff, k, V, Vbe } = P8, { ton } = s, rc = s.R1 * s.C, end = Math.min(2 * ton + toff, T), Vz = ((V - 0.5) * ton) / (end - ton - toff), g = (t) => {
    const o = {}, on = t < ton, x = t - ton; let v, i, rv = 0, ir; if (on) { v = Vh - (Vh - r.v1) * Math.exp(-t / rc); i = r.i1 - (k * Vbe * t) / s.L; } else { const p = r.path; let j = 1; while (j < p.length - 1 && p[j][0] < x) j++; const a = p[j - 1], b = p[j], f = (x - a[0]) / (b[0] - a[0]); v = a[1] + (b[1] - a[1]) * f; i = a[2] + (b[2] - a[2]) * f; rv = a[3]; }
    ir = (Vh - v) / s.R1; const vn = on ? -k * Vbe : v, tail = !on && x < toff, ic = on ? s.Ic : tail ? s.Ic * (1 - x / toff) : 0;
    o.Q1 = [on ? v + k * Vbe : 0, on ? 0 : i + rv]; o.R1 = [Vh - v, ir]; o.C1 = [v, on ? ir : ir - i - rv]; o.T1 = [vn, i]; o.B = [on ? Vbe : -v / k, on ? s.Ic / s.nb + k * i : tail ? -(k * rv - s.Ic / s.nb) : 0]; o.Q2 = [on ? 0.5 : tail ? 1 : t < end ? V + Vz : V, ic]; o.P = [on ? V - 0.5 : tail ? 0 : t < end ? -Vz : 0, ic]; return o;
  }, cuts = [ton, end, ...span(0, Math.min(ton, 6 * rc), 30), ton + toff, ...r.path.filter((_, j) => j < 60 || j % 6 === 0).map((q) => ton + q[0])];
  return { T, on: ton / T, list: [{ part: "Ctl", saw: [[0, 0], [1, 3]], level: (3 * ton) / T, gate: box(ton / T, 1) }, ...pack(T, cuts, g, ["B", "Q2", "Q1", "T1", "C1", "R1", "P"], { pri: ["T1"] })] };
}
export const MODEL = { drive, baker, prop };

// ---- Boards
const power = [[11, 146, -40, 92, -40], [9, 118, -40, 118, 46], [11, 146, 46, 14, 46], [9, 66, -40, 34, -40], [9, 34, -40, 34, 46]];
const powerParts = (id, x = 32) => [{ id, t: "sink", x, y: 8, lab: [id, x, 64, 10], at: [3, 0] }, { id: "P", t: "xfmr", x: 79, y: -40, s: 0.8, lab: ["Primary", 68, -10, 8], at: [4, 0] }, { id: "_in", t: "term", x: 140, y: -40 }, { id: "_cin", t: "can", x: 116, y: 6, s: 0.95, lab: ["Cin", 112, 64, 9] }, { id: "_ret", t: "term", x: 140, y: 46 }];
const pwr = (id) => [id, 1, [[140, -40], [34, -40], [34, 46], [140, 46]]];
export const PLAN = {
  drive: {
    cu: [[11, 146, -40, 50, -40], [9, 56, -40, 56, 18], [9, 60, 18, 6, 18], [9, 6, 14, 6, 46], [11, 146, 46, 2, 46], [9, 110, -40, 110, 46]], via: [[[-110, -14], [-98, -14], [-92, -22]], [[-110, 10], [-98, 10], [-92, 22]], [[-80, -22], [-66, -22], [-60, -6]], [[-80, 22], [-66, 22], [-60, 6]], [[-44, 0], [-20, 0], [-4, 10]]],
    parts: [{ id: "Ctl", t: "chip", x: -124, y: 0, lab: ["Driver", -124, 28, 9] }, { id: "R1", t: "chipR", x: -86, y: -22, s: 1, lab: ["R1", -86, -34, 9], at: [0, 0] }, { id: "R2", t: "chipR", x: -86, y: 22, lab: ["R2", -86, 40, 9], at: [14, 1] }, { id: "B", t: "term", x: -52, y: 0, lab: ["Base", -52, 26, 10], at: [1, 0] }, { id: "Q1", t: "sink", x: 4, y: 6, lab: ["Q1", -12, 64, 10], at: [172, 1] }, { id: "Load", t: "load", x: 56, y: -10, lab: ["Load", 80, 0, 9], at: [2, 0] }, { id: "Cin", t: "can", x: 110, y: 4, lab: ["Cin", 104, 64, 10], at: [606, 1] }, { id: "_in", t: "term", x: 140, y: -40 }, { id: "_ret", t: "term", x: 140, y: 46 }],
    loops: [["R1", 1, [[-124, -14], [-86, -14], [-66, 0], [-4, 0]]], ["R2", 1, [[-4, 0], [-66, 0], [-86, 14], [-124, 14]]], ["Q1", 1, [[140, -40], [56, -40], [56, 18], [6, 18], [6, 46], [140, 46]]]],
  },
  baker: {
    cu: [[9, -146, -40, -122, -40], [8, -106, -40, -92, -40], [9, -146, 46, -84, 46], [9, -88, -20, -88, 46], [8, -60, -46, -4, -46], [8, -8, -46, -8, 4], [8, -60, 40, 34, 40], [8, -60, 40, -60, -26], ...power],
    via: [[[-116, 14], [-104, 14], [-96, 16]], [[-58, -58], [20, -58], [20, -20]], [[-8, 2], [10, 2], [24, 10]]],
    parts: [{ id: "_vh", t: "term", x: -140, y: -40, lab: ["Vh", -138, -14, 9] }, { id: "R1", t: "chipR", x: -114, y: -40, lab: ["R1", -112, -24, 9] }, { id: "Ctl", t: "chip", x: -126, y: 14, lab: ["PWM", -114, 34, 8] }, { id: "Q1", t: "block", x: -88, y: 14, o: { w: 10, d: 9, h: 11 }, lab: ["Q1", -88, 64, 10], at: [14, 1] }, { id: "T1", t: "xfmr", x: -76, y: -40, s: 0.62, lab: ["T1", -72, -14, 10], at: [0, 0] }, { id: "D2", t: "small", x: -34, y: -46, o: { along: true }, lab: ["D2", -36, -58, 8] }, { id: "D1", t: "small", x: -34, y: -22, o: { along: true }, lab: ["D1", -34, -8, 8] }, { id: "D3", t: "small", x: 6, y: -58, o: { along: true }, lab: ["D3", 6, -42, 8], at: [1, 0] }, { id: "B", t: "term", x: -8, y: 0, lab: ["Base", -8, 64, 9], at: [2, 0] }, { id: "D4", t: "small", x: -40, y: 22, lab: ["D4, D5", -40, 64, 8], at: [172, 1] }, ...powerParts("Q2")],
    loops: [["R1", 1, [[-140, -40], [-88, -40], [-88, 46], [-140, 46]]], ["D2", 1, [[-60, -46], [-8, -46], [-8, 2], [28, 2]]], ["D1", 1, [[-8, 2], [-8, -46], [-60, -46]]], ["D3", 1, [[-60, -58], [20, -58], [20, -20], [34, -20], [34, 40]]], pwr("Q2")],
  },
  prop: {
    cu: [[9, -146, -40, -122, -40], [8, -106, -40, -92, -40], [9, -146, 46, -64, 46], [9, -100, -40, -100, 46], [9, -70, -20, -70, 46], [8, -54, -46, -4, -46], [8, -8, -46, -8, 4], [8, -50, 40, 34, 40], ...power], via: [[[-120, 14], [-112, 26], [-84, 26], [-78, 20]], [[-56, -58], [22, -58], [22, -14], [34, -14]], [[-8, 2], [10, 2], [24, 10]]],
    parts: [{ id: "_vh", t: "term", x: -140, y: -40, lab: ["Vh", -138, -14, 9] }, { id: "R1", t: "chipR", x: -114, y: -40, lab: ["R1", -114, -24, 9] }, { id: "Ctl", t: "chip", x: -130, y: 14, lab: ["PWM", -126, 34, 8] }, { id: "C1", t: "film", x: -100, y: 6, s: 0.62, lab: ["C1", -100, 64, 10], at: [14, 1] }, { id: "Q1", t: "block", x: -70, y: 16, o: { w: 10, d: 9, h: 11 }, lab: ["Q1", -70, 64, 10], at: [172, 1] }, { id: "T1", t: "xfmr", x: -70, y: -40, s: 0.72, lab: ["T1", -52, -14, 10], at: [0, 0] }, { id: "B", t: "term", x: -8, y: 0, lab: ["Base", -8, 64, 9], at: [2, 0] }, ...powerParts("Q2")],
    loops: [["Q1", 1, [[-100, -40], [-70, -40], [-70, 46], [-100, 46]]], ["R1", 1, [[-140, -40], [-100, -40]]], ["B", 1, [[-54, -46], [-8, -46], [-8, 2], [28, 2]]], ["B", -1, [[28, 2], [-8, 2], [-8, -46], [-54, -46]]], pwr("Q2")],
  },
};

export const PROBLEMS = [
  { id: "drive", ch: 8, controls: [c("Ib", "I<sub>b1</sub>", "A", 0.4, 6, 0.1, 2, 1, "added"), c("Ib2", "I<sub>b2</sub>", "A", 0.1, 4, 0.1, 0.1, 1, "added"), c("beta", "β", "", 8, 32, 1, 16, 1, "added"), c("Ic", "I<sub>c</sub>", "A", 2, 15, 0.5, 10)] },
  { id: "baker", ch: 8, controls: [c("L", "L<sub>m</sub>", "µH", 40, 800, 1, 171, 1e-6), c("beta", "β", "", 7, 28, 1, 7), c("Ic", "I<sub>c</sub>", "A", 3, 15, 0.1, 11.5), c("R1", "R1", "Ω", 4, 40, 0.5, 8), c("n", "N<sub>p</sub>/N<sub>s</sub>", "", 3, 12, 0.5, 5), c("Vh", "V<sub>h</sub>", "V", 10, 20, 0.25, 15)], toggle: { key: "clamp", options: ["diode", "tap"], val: "diode" } },
  { id: "prop", ch: 8, controls: [c("Ic", "I<sub>c</sub>", "A", 1, 15, 0.5, 12), c("L", "L<sub>p</sub>", "µH", 40, 600, 1, 162, 1e-6), c("C", "C1", "µF", 0.01, 0.2, 0.001, 0.033, 1e-6), c("R1", "R1", "Ω", 10, 100, 1, 36), c("nb", "N<sub>b</sub>/N<sub>c</sub>", "", 3, 10, 0.5, 6), c("ton", "t<sub>on</sub>", "µs", 3, 10, 0.1, 10, 1e-6)] },
];
export const CHALLENGE = {
  drive: [
    { keep: { beta: 32, Ib: 4, Ic: 10 }, need: [["ts", "<=", 2e-6]], sol: { Ib2: 3.8 } },
    { keep: { beta: 8, Ic: 15 }, need: [["Pq", "<=", 55]], sol: { Ib: 5, Ib2: 4 } },
    { keep: { beta: 16, Ic: 10, Ib2: 1 }, need: [["tr", "<=", 2.2e-6], ["ts", "<=", 0.8e-6]], sol: { Ib: 1.2 } }],
  baker: [
    { keep: { Ic: 11.5, beta: 7, clamp: "diode" }, need: [["Iend", ">=", 1.64], ["Irev", ">=", 2.2]], sol: { L: 125, R1: 6.5 } },
    { keep: { Ic: 11.5, beta: 7 }, need: [["Iend", ">=", 1.64], ["Irev", ">=", 1.2], ["Ph", "<=", 1.8]], sol: { clamp: "tap", n: 10, R1: 16, Vh: 15.75, L: 400 } },
    { keep: { Ic: 11.5, beta: 28, clamp: "diode" }, need: [["bias", "<=", 0.12], ["Irev", ">=", 1.3], ["Iend", ">=", 0.41]], sol: { R1: 14, L: 200 } }],
  prop: [
    { keep: { Ic: 12, ton: 10, nb: 6 }, need: [["hold", ">=", 1], ["Vrev", ">=", 1]], sol: { L: 250 } },
    { keep: { Ic: 12, ton: 4, nb: 6 }, need: [["share", ">=", 0.95], ["Vrev", ">=", 1]], sol: { C: 0.05, R1: 25 } },
    { keep: { Ic: 3, ton: 10, nb: 6 }, need: [["hold", ">=", 1]], sol: { L: 400 } }],
};
