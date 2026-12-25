// Chapter 15: power factor correction. Pure models in SI units, boards as data, sliders and challenges. Text is in ch15.en.mjs.
import { span, pack, load, centre, box } from "./lib.mjs";
const c = (key, sym, unit, min, max, step, val, scale = 1, source = "book") => ({ key, sym, unit, min, max, step, val, scale, source });
const PI = Math.PI, W = 2 * PI * 60, TL = 1 / 60, rad = PI / 180;

// ---- Rectifier straight into a capacitor, Fig. 15.2. The book gives no values, so all of these are added. The load is a converter that draws constant power.
const Vd = 0.9, NS = 1000; // drop of one bridge diode, steps in half a line cycle
function capin({ V, P, C, L, R }) {
  const dt = TL / 2 / NS, pk = V * Math.SQRT2; let i = 0, v = pk * 0.95, rec = [];
  for (let n = 0, v0 = 0; n < 60; n++) {
    v0 = v; const i0 = i, sg = n % 2 ? -1 : 1; rec = [[0, i * sg, v]];
    for (let k = 1; k <= NS; k++) {
      const vs = sg * pk * Math.sin((PI * k) / NS); let j = i;
      if (i !== 0 || Math.abs(vs) > v + 2 * Vd) { const s = i !== 0 ? Math.sign(i) : Math.sign(vs); j = (i + (dt * (vs - s * (v + 2 * Vd))) / L) / (1 + (dt * R) / L); if (j * s < 0) j = 0; }
      i = j; v += (dt * (Math.abs(i) - (v > 20 ? P / v : 0))) / C; if (v < 0) v = 0; rec.push([k * dt, i * sg, v]);
    }
    if (n > 6 && Math.abs(v - v0) < 2e-3 && Math.abs(Math.abs(i) - Math.abs(i0)) < 0.01) break;
  }
  let e = 0, q = 0, b = [0, 0, 0, 0], a = [0, 0, 0, 0], lo = 1e9, hi = 0, Ipk = 0, width = 0;
  for (let k = 1; k <= NS; k++) { const [, x, y] = rec[k], th = (PI * k) / NS; e += (x * x) / NS; q += (x * pk * Math.sin(th)) / NS; [1, 3, 5, 7].forEach((h, m) => { b[m] += (2 * x * Math.sin(h * th)) / NS; a[m] += (2 * x * Math.cos(h * th)) / NS; }); lo = Math.min(lo, y); hi = Math.max(hi, y); Ipk = Math.max(Ipk, Math.abs(x)); if (Math.abs(x) > 1e-3) width += 1 / NS; }
  const Irms = Math.sqrt(e), Pin = q, h = b.map((x, m) => Math.hypot(x, a[m])), pf = Pin / (V * Irms);
  return { T: TL, Ton: TL, Tr: 0, rec, pf, Irms, Ipk, Iideal: P / V, h3: h[1] / h[0], h5: h[2] / h[0], h7: h[3] / h[0], over: Irms / (P / V), PR: Irms * Irms * R, Vlo: lo, Vhi: hi, rip: hi - lo, width, Pin, bad: lo < 0.7 * pk, waves: capinWaves };
}
function capinWaves(s, r) {
  const { rec } = r, pk = s.V * Math.SQRT2, g = (t) => {
    const x = (t % TL) / (TL / 2), up = x < 1, f = (up ? x : x - 1) * NS, k = Math.min(NS - 1, Math.floor(f)), m = f - k, z = (n) => rec[k][n] + (rec[k + 1][n] - rec[k][n]) * m, i = (up ? 1 : -1) * z(1), v = z(2), vs = pk * Math.sin(W * t), on = Math.abs(i) > 1e-3, vb = on ? Math.sign(i) * (v + 2 * Vd) : vs;
    return { Line: [vs, i], Ls: [on ? vs - i * s.R - vb : 0, i], Br: [i > 1e-3 ? Vd : Math.min(0, on ? -v - Vd : (vs - v) / 2), Math.max(0, i)], Co: [v, Math.abs(i) - s.P / v], Load: [v, s.P / v] };
  }, list = pack(TL, span(0, TL, 240), g, ["Line", "Ls", "Br", "Co", "Load"]);
  centre(list.find((q) => q.part === "Co")); centre(list.find((q) => q.part === "Ls"), "v"); return { T: TL, on: 0.5, list };
}

// ---- Continuous-mode boost corrector, Figs. 15.3 to 15.9. One switching cycle at a chosen angle of the line voltage.
export const B15 = { E: 0.85, Vo: 1.1 * 1.41 * 250, Rs: 0.25, Vmax: 250 };
function boostpf({ V, P, L, f, th }) {
  const { E, Vo } = B15, T = 1 / f, pk = V * Math.SQRT2, Irms = P / (E * V), Ip = Irms * Math.SQRT2;
  const cell = (a) => { const s = Math.abs(Math.sin(a * rad)), vin = Math.max(0.5, pk * s), avg = Math.max(1e-4, (Ip * vin) / pk), D = 1 - vin / Vo, dI = (vin * D * T) / L; if (dI / 2 <= avg) return { vin, avg, ton: D * T, toff: T - D * T, hi: avg + dI / 2, lo: avg - dI / 2, dI, dry: false }; const ton = Math.sqrt((2 * L * T * avg * (Vo - vin)) / (vin * Vo)), h = (vin * ton) / L; return { vin, avg, ton, toff: (h * L) / (Vo - vin), hi: h, lo: 0, dI: h, dry: true }; };
  const z = cell(th), top = cell(90); let worst = 0; for (let a = 2; a <= 90; a += 2) worst = Math.max(worst, cell(a).dI); let edge = 0; for (let a = 1; a <= 90; a++) if (cell(a).dry) edge = a;
  return { T, Ton: z.ton, Tr: z.toff, ...z, cell, D: z.ton / T, Irms, Ip, rip: top.dI / Ip, worst, edge, Vo, Io: P / Vo, Vs: Ip * B15.Rs, need: (pk * (1 - pk / Vo) * T) / (0.2 * Ip), bad: top.dry, waves: boostWaves };
}
function boostWaves(s, r) {
  const { T, vin, ton, toff, hi, lo, dry, Vo, Io } = r, e1 = ton, e2 = dry ? ton + toff : T, g = (t) => {
    const on = t < e1, fall = !on && t < e2, i = on ? lo + ((hi - lo) * t) / e1 : fall ? hi + ((lo - hi) * (t - e1)) / (e2 - e1) : 0;
    return { L: [on ? vin : fall ? vin - Vo : 0, i], Q1: [on ? 0.5 : fall ? Vo : vin, on ? i : 0], D1: [on ? -Vo : fall ? 1 : vin - Vo, fall ? i : 0], Co: [Vo, (fall ? i : 0) - Io], Rs: [-i * B15.Rs, i], Br: [vin, i] };
  }, list = pack(T, [e1, e2], g, ["Br", "L", "Q1", "D1", "Co", "Rs"]);
  return { T, on: ton / T, list: [{ part: "Ctl", saw: [[0, 0], [1, 5]], level: (5 * ton) / T, gate: box(0, ton / T) }, ...list, load(Vo, Io)] };
}

// ---- Output capacitor: hold-up time and 120 Hz ripple, Sec. 15.4.7. "cut" shows the line failing.
export const H15 = { Ec: 0.85, Vn: 1.1 * 1.41 * 250, before: 10e-3, win: 80e-3 };
function holdup({ P, C, V1, V2, cut }) {
  const { Ec, win } = H15, Pin = P / Ec, tu = (C * Math.max(0, V1 * V1 - V2 * V2)) / (2 * Pin), Iav = (2 * Pin) / (V1 + V2), Idc = Pin / V1, off = cut === "yes";
  return { T: off ? win : TL, Ton: TL, Tr: 0, Pin, tu, Iav, Idc, Cneed: (0.03 * 2 * Pin) / Math.max(1, V1 * V1 - V2 * V2), rip: Idc / (W * C), Irip: Idc / Math.SQRT2, E: 0.5 * C * V1 * V1, use: Math.max(0, 1 - (V2 * V2) / (V1 * V1)), at: (t) => Math.sqrt(Math.max(V2 * V2, V1 * V1 - (2 * Pin * t) / C)), bad: tu < 0.03, latch: off, waves: holdWaves };
}
function holdWaves(s, r) {
  const { T, Pin, Idc, rip, tu, at } = r, off = s.cut === "yes", { before } = H15, pk = 120 * Math.SQRT2, Ip = (Pin / 120) * Math.SQRT2, w = (t) => W * (t - (off ? before : 0)) , g = (t) => {
    const live = !off || t < before, x = w(t), i = live ? Idc * (1 - Math.cos(2 * x)) : 0, v = live ? s.V1 - (rip / 2) * Math.sin(2 * x) : at(t - before), run = live || t - before < tu, il = run ? Pin / v : 0;
    return { Line: live ? [pk * Math.sin(x), Ip * Math.sin(x)] : [0, 0], D1: [live ? (i > 0.02 * Idc ? 1 : -s.V1) : -v, i], Co: [v, off ? i - il : i - Idc], Load: [v, off ? il : Idc] };
  }, list = pack(T, [...span(0, off ? before : T, off ? 60 : 120), ...(off ? [...span(before, Math.min(T, before + tu), 40)] : [])], g, ["Line", "D1", "Co", "Load"]);
  return { T, on: 0.5, list };
}

// ---- The voltage loop of the corrector, Secs. 15.3.3 and 15.4.9. A loop that crosses over at fc passes 120 Hz ripple with a gain of fc / 120 and turns it into third harmonic. Values added.
export const S15 = { V: 120, Vo: 385, E: 0.95, P: 250 };
function slowloop({ fc, C, dP }) {
  const { V, Vo, E, P } = S15, m = fc / 120, Idc = P / Vo, rip = Idc / (W * C), step = dP / Vo, sag = step / (2 * PI * fc * C);
  return { T: TL, Ton: TL, Tr: 0, m, h3: m / 2, pf: 1 / Math.sqrt(1 + (m * m) / 2), rip, sag, Idc, Ip: (P / (E * V)) * Math.SQRT2, ts: 3 / (2 * PI * fc), dip: Vo - sag, bad: m / 2 > 0.05 || sag > 40, waves: slowWaves };
}
function slowWaves(s, r) {
  const { V, Vo } = S15, { m, Idc, Ip, rip } = r, g = (t) => {
    const x = W * t, k = 1 + m * Math.sin(2 * x), i = Ip * Math.sin(x) * k, d = Idc * (1 - Math.cos(2 * x)) * k; void Vo;
    return { Line: [V * Math.SQRT2 * Math.sin(x), i], D1: [Math.sin(x) ** 2 > 0.01 ? 1 : -Vo, d], Co: [Vo - (rip / 2) * Math.sin(2 * x), d - Idc, 0, -(rip / 2) * Math.sin(2 * x)], Ctl: [5 * k, 0], Load: [Vo, Idc] };
  }, list = pack(TL, span(0, TL, 160), g, ["Line", "D1", "Co", "Load", "Ctl"], { x: { Co: { k: "ripple15", un: "V", f: 1 } } }); centre(list.find((q) => q.part === "Co"));
  return { T: TL, on: 0.5, list };
}

// ---- Corrector at the edge of continuous current (MC 34261), Figs. 15.11 and 15.12. The on-time stays fixed over the line cycle and the frequency follows.
export const E15 = { E: 0.95, Vcs: 0.5, Vmax: 138 };
function edgepf({ V, P, L, Vo, th }) {
  const { E, Vcs } = E15, pk = V * Math.SQRT2, ton = (2 * L * P) / (E * V * V), at = (a) => { const vin = Math.max(0.5, pk * Math.abs(Math.sin(a * rad))), toff = (ton * vin) / (Vo - vin); return { vin, toff, f: 1 / (ton + toff), Ipk: (vin * ton) / L }; }, z = at(th), top = at(90);
  return { T: ton + z.toff, Ton: ton, Tr: z.toff, ton, ...z, at, Imax: top.Ipk, flo: top.f, fhi: at(10).f, ratio: at(10).f / top.f, Irms: P / (E * V), R9: Vcs / top.Ipk, Vo, Io: P / Vo, bad: top.f < 20e3, waves: edgeWaves };
}
function edgeWaves(s, r) {
  const { T, ton, vin, Ipk, toff, Io } = r, Vo = s.Vo, g = (t) => { const on = t < ton, i = on ? (Ipk * t) / ton : Ipk * (1 - (t - ton) / toff); return { T1: [on ? vin : vin - Vo, i], Q1: [on ? 0.5 : Vo, on ? i : 0], D1: [on ? -Vo : 1, on ? 0 : i], Co: [Vo, (on ? 0 : i) - Io], Rs: [on ? i * r.R9 : 0, on ? i : 0], Br: [vin, i] }; }, list = pack(T, [ton], g, ["Br", "T1", "Q1", "D1", "Co", "Rs"]);
  return { T, on: ton / T, list: [{ part: "Ctl", saw: [[0, 0], [ton / T, 3], [ton / T, 0], [1, 0]], level: 3, gate: box(0, ton / T) }, ...list, load(Vo, Io)] };
}
export const MODEL = { capin, boostpf, holdup, slowloop, edgepf };

// ---- Boards. The line enters at the left, the bridge follows, and the boost stage ends in the capacitor and the load at the right.
const rail = [[11, -146, -40, 146, -40], [11, -146, 46, 146, 46]], br = { id: "Br", t: "block", x: -104, y: 4, o: { w: 13, d: 34, h: 26 }, lab: ["Bridge", -104, 64, 8] };
const line = (at) => ({ id: "Line", t: "term", x: -140, y: -40, lab: ["Line", -137, 64, 8], at }), ret = { id: "_ret", t: "term", x: -140, y: 46 };
const boost = (name, chip, L) => ({
  cu: [...rail, [9, -104, -40, -104, 46], [9, -8, -40, -8, 46], [9, 86, -40, 86, 46], [9, 128, -40, 128, 46]], via: [[[-44, 18], [-24, 18], [-14, 14]], [[-62, 30], [-62, 42]]],
  parts: [line(), br, L, { id: "Q1", t: "sink", x: -8, y: 8, lab: ["Q1", -8, 64, 10], at: [2, 0] }, { id: "D1", t: "diode", x: 40, y: -40, lab: ["D1", 40, -14, 10], at: [3, 0] }, { id: "Rs", t: "hot", x: -44, y: 46, s: 0.6, lab: [name, -44, 64, 8], at: [172, 1] }, { id: "Ctl", t: "chip", x: -58, y: 18, lab: [chip, -66, -4, 7], at: [14, 1] }, ret, { id: "Co", t: "can", x: 86, y: 4, s: 1.05, lab: ["Co", 86, 64, 10], at: [4, 0] }, { id: "Load", t: "load", x: 128, y: 4, lab: ["Load", 126, 64, 9], at: [606, 1] }].map((p) => (p.id === "Br" ? { ...p, at: [0, 0] } : p)),
  loops: [["Q1", 1, [[-104, -40], [-8, -40], [-8, 46], [-104, 46], [-104, -40]]], ["D1", 1, [[-104, -40], [128, -40], [128, 46], [-104, 46], [-104, -40]]]],
});
const slowB = { ...boost("Rs", "PFC", { id: "_L", t: "choke", x: -58, y: -40, s: 0.78, lab: ["L1", -84, -22, 9] }) };
slowB.parts = slowB.parts.map((p) => { const q = { ...p }; delete q.at; const at = { Line: [0, 0], D1: [2, 0], Co: [3, 0], Load: [4, 0], Ctl: [14, 1] }[p.id]; if (at) q.at = at; if (["Br", "Q1", "Rs"].includes(p.id)) q.id = "_" + p.id; return q; }); slowB.loops = [["D1", 1, slowB.loops[1][2]]];
const holdB = { ...slowB, parts: slowB.parts.map((p) => (p.id === "Ctl" ? { ...p, id: "_Ctl", at: undefined, lab: ["PFC", -66, -4, 8] } : p.id === "Load" ? { ...p, lab: ["DC/DC", 122, 64, 8] } : p)).map((p) => { if (!p.at) delete p.at; return p; }) };
export const PLAN = {
  capin: {
    cu: [...rail, [9, -14, -40, -14, 46], [9, 60, -40, 60, 46], [9, 120, -40, 120, 46]], via: [],
    parts: [line([0, 0]), { id: "Ls", t: "choke", x: -82, y: -40, s: 0.6, lab: ["Ls", -82, -14, 9], at: [1, 0] }, { ...br, x: -14, lab: ["Bridge", -14, 64, 8], at: [2, 0] }, ret, { id: "Co", t: "can", x: 60, y: 2, s: 1.15, lab: ["Co", 60, 64, 10], at: [3, 0] }, { id: "Load", t: "load", x: 120, y: 4, lab: ["DC/DC", 116, 64, 8], at: [4, 0] }],
    loops: [["Line", 1, [[-140, -40], [60, -40], [60, 46], [-140, 46]]], ["Load", 1, [[60, -40], [120, -40], [120, 46], [60, 46], [60, -40]]]],
  },
  boostpf: boost("Rs", "UC3854", { id: "L", t: "choke", x: -58, y: -40, s: 0.78, lab: ["L1", -84, -22, 9], at: [1, 0] }),
  holdup: holdB, slowloop: slowB,
  edgepf: boost("R9", "MC34261", { id: "T1", t: "choke", x: -58, y: -40, s: 0.72, lab: ["T1", -84, -22, 9], at: [1, 0] }),
};

export const PROBLEMS = [
  { id: "capin", ch: 15, controls: [c("C", "C<sub>o</sub>", "µF", 400, 1500, 20, 680, 1e-6, "added"), c("L", "L<sub>s</sub>", "mH", 0.1, 7, 0.1, 0.1, 1e-3, "added"), c("R", "R<sub>line</sub>", "Ω", 0.3, 3, 0.1, 0.5, 1, "added"), c("P", "P", "W", 50, 300, 10, 250, 1, "added"), c("V", "V<sub>rms</sub>", "V", 110, 250, 5, 120, 1, "added")] },
  { id: "boostpf", ch: 15, controls: [c("th", "θ", "°", 2, 178, 1, 90, 1, "added"), c("L", "L<sub>1</sub>", "µH", 100, 1500, 4, 928, 1e-6), c("V", "V<sub>rms</sub>", "V", 90, 250, 5, 90), c("P", "P<sub>o</sub>", "W", 25, 400, 25, 250), c("f", "f<sub>s</sub>", "kHz", 50, 200, 5, 100, 1e3)] },
  { id: "holdup", ch: 15, controls: [c("C", "C<sub>o</sub>", "µF", 50, 1000, 10, 390, 1e-6), c("V1", "V<sub>o</sub>", "V", 360, 400, 2, 370), c("V2", "V<sub>mhu</sub>", "V", 200, 350, 5, 300), c("P", "P<sub>c</sub>", "W", 50, 500, 10, 250)], toggle: { key: "cut", options: ["yes", "no"], val: "yes" } },
  { id: "slowloop", ch: 15, controls: [c("fc", "f<sub>c</sub>", "Hz", 2, 60, 0.5, 30, 1, "added"), c("C", "C<sub>o</sub>", "µF", 50, 1000, 10, 390, 1e-6), c("dP", "ΔP", "W", 25, 250, 5, 200, 1, "added")] },
  { id: "edgepf", ch: 15, controls: [c("th", "θ", "°", 2, 178, 1, 90, 1, "added"), c("V", "V<sub>rms</sub>", "V", 92, 138, 1, 92), c("L", "L<sub>1</sub>", "µH", 100, 1000, 10, 500, 1e-6), c("Vo", "V<sub>o</sub>", "V", 205, 400, 5, 245), c("P", "P<sub>o</sub>", "W", 20, 160, 5, 80)] },
];
export const CHALLENGE = {
  capin: [
    { keep: { P: 250, V: 120, R: 0.5, C: 680 }, need: [["pf", ">=", 0.72]], sol: { L: 6 } },
    { keep: { P: 250, V: 120, C: 680, L: 0.1 }, need: [["pf", ">=", 0.7]], sol: { R: 3 } },
    { keep: { P: 250, C: 680, R: 0.5, L: 0.1 }, need: [["PR", "<=", 3.5]], sol: { V: 230 } }],
  boostpf: [
    { keep: { P: 250, V: 90, f: 100, th: 90 }, need: [["rip", "<=", 0.3], ["L", "<=", 700e-6]], sol: { L: 660 } },
    { keep: { P: 250, V: 90, L: 300, th: 90 }, need: [["rip", "<=", 0.35]], sol: { f: 190 } },
    { keep: { P: 250, L: 928, f: 100, V: 250 }, need: [["dI", ">=", 1.03]], sol: { th: 33 } }],
  holdup: [
    { keep: { P: 400, V1: 370, V2: 300 }, need: [["tu", ">=", 0.03], ["C", "<=", 650e-6]], sol: { C: 610 } },
    { keep: { P: 250, C: 200, V1: 370 }, need: [["tu", ">=", 0.03]], sol: { V2: 210 } },
    { keep: { P: 250, V2: 300, C: 300 }, need: [["tu", ">=", 0.03]], sol: { V1: 390 } }],
  slowloop: [
    { keep: { C: 390, dP: 200 }, need: [["h3", "<=", 0.05], ["sag", "<=", 25]], sol: { fc: 10 } },
    { keep: { dP: 200 }, need: [["h3", "<=", 0.02], ["sag", "<=", 30]], sol: { fc: 4.5, C: 700 } },
    { keep: { C: 100, dP: 100 }, need: [["h3", "<=", 0.06], ["sag", "<=", 40]], sol: { fc: 14 } }],
  edgepf: [
    { keep: { V: 92, Vo: 245, P: 80, th: 90 }, need: [["flo", ">=", 100e3]], sol: { L: 220 } },
    { keep: { V: 138, L: 500, P: 80, th: 90 }, need: [["ratio", "<=", 2]], sol: { Vo: 400 } },
    { keep: { V: 92, L: 500, P: 80, Vo: 245 }, need: [["f", ">=", 90e3]], sol: { th: 10 } }],
};
