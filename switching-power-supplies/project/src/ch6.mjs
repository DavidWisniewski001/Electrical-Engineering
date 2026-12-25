// Chapter 6: thyristor resonant converters, the Cuk converter and the Royer oscillator. Models, boards and problems; text is in ch6.en.mjs.
import { trace, flat } from "./ch2.mjs"; import { span, pack, load, mean, centre, box, bisect } from "./lib.mjs";
const c = (key, sym, unit, min, max, step, val, scale = 1, source = "book") => ({ key, sym, unit, min, max, step, val, scale, source });

// ---- Half bridge with a series-resonant primary, Figs. 6.10 and 6.13. The rectified output clamps the primary at E.
// Solved exactly for the ideal circuit: with a gap between pulses, and without one, when the next thyristor cuts the diode current short.
export const S6 = { Vo: 48, Vd: 2, tq: 6e-6 };
function scr({ Vdc, Io, N, C, L }) {
  const Vs = Vdc / 2, E = N * (S6.Vo + S6.Vd), Z = Math.sqrt(L / C), w = 1 / Math.sqrt(L * C), tr = (2 * Math.PI) / w, ok = E < 0.985 * Vs, e = Math.min(E, 0.985 * Vs), A = Vs - e, B = Vs + e, edge = (4 * N * C * Vs) / tr;
  // Vp is the capacitor's peak. It is 2 Vs while there is a gap and grows once the pulses run together.
  const geo = (Vp) => { const V0 = (e * Vp) / Vs, R1 = Vp - A, R2 = Vp - B, a = Math.PI - Math.acos(Math.max(-1, Math.min(1, (V0 + A) / R1))), b = Math.acos(Math.max(-1, Math.min(1, (V0 - B) / R2))); return { V0, R1, R2, t1: a / w, t2: b / w, I0: Math.sqrt(Math.max(0, R1 * R1 - (V0 + A) ** 2)) / Z }; };
  const need = Io / N, gap = Io <= edge; let Vp = 2 * Vs, q = { V0: 2 * e, R1: Vs + e, R2: Vs - e, t1: tr / 2, t2: tr / 2, I0: 0 }, h = (2 * C * Vp) / need;
  if (!gap) { Vp = bisect((v) => { const g = geo(v); return (2 * C * v) / (g.t1 + g.t2) - need; }, 2 * Vs * (1 + 1e-9), 40 * Vs, 80); q = geo(Vp); h = q.t1 + q.t2; }
  const T = 2 * h, Ipk = q.I0 > 0 && q.t1 * w < Math.PI / 2 ? q.I0 : q.R1 / Z, Id = q.t2 * w < Math.PI / 2 ? q.I0 : q.R2 / Z, n = 400; let sq = 0; const phi = Math.PI - q.t1 * w; for (let i = 0; i < n; i++) sq += ((q.R1 / Z) * Math.sin(phi + (q.t1 * w * (i + 0.5)) / n)) ** 2;
  const Irms = Math.sqrt((sq / n) * (q.t1 / T));
  return { T, h, Ton: q.t1, Tr: q.t2, f: 1 / T, fr: 1 / tr, tr, E: e, Vs, Z, w, Vp, ...q, Ipk, Id, Irms, off: q.t2, spare: q.t2 - S6.tq, rest: h - q.t1 - q.t2, gap, ok, bad: !ok || q.t2 < S6.tq, waves: scrWaves };
}
function scrWaves(s, r) {
  const { T, h, t1, t2, w, Z, E, Vs, R1, R2, V0 } = r, A = Vs - E, B = Vs + E, ph0 = Math.PI - t1 * w, Io = s.Io, top = Math.min(2 * Vs, Vs + V0);
  const g = (t) => {
    const one = t < h, x = one ? t : t - h, sg = one ? 1 : -1, a = x < t1, b = !a && x < t1 + t2, i = a ? (R1 / Z) * Math.sin(ph0 + w * x) : b ? (-R2 / Z) * Math.sin(w * (x - t1)) : 0, vc = a ? A - R1 * Math.cos(ph0 + w * x) : b ? B + R2 * Math.cos(w * (x - t1)) : V0, vp = a ? E : b ? -E : 0, vl = a ? A - vc : b ? B - vc : 0, o = {}, qv = a || b ? 0 : 2 * Vs - top, ov = a || b ? 2 * Vs : top, I = sg * i;
    const up = [qv + (a ? 1 : b ? -1 : 0), a ? i : 0], dn = [ov, 0], du = [b ? 1 : -qv - (a ? 1 : 0), b ? -i : 0], dd = [-ov, 0];
    o.Q1 = one ? up : dn; o.Q2 = one ? dn : up; o.D3 = one ? du : dd; o.D4 = one ? dd : du; o.L1 = [sg * vl, I]; o.C3 = [sg * vc, I]; o.T1 = [sg * vp, I];
    o.C1 = [Vs, -I / 2]; o.C2 = [Vs, I / 2]; const p = I > 0, idle = !a && !b; o.D1 = [idle ? -S6.Vo : p ? 1 : -2 * S6.Vo, p ? I * s.N : 0]; o.D2 = [idle ? -S6.Vo : p ? -2 * S6.Vo : 1, !p ? -I * s.N : 0]; o.Co = [S6.Vo, Math.abs(I) * s.N - Io]; return o;
  }, half = [...span(0, t1, 16), ...span(t1, t1 + t2, 12)], cuts = [...half, h, ...half.map((t) => t + h)], g1 = Math.min(1, (t1 * 0.2) / T), list = pack(T, cuts, g, ["Q1", "D3", "Q2", "D4", "C3", "L1", "T1", "C1", "C2", "D1", "D2", "Co"], { pri: ["T1"] });
  return { T, on: t1 / T, on2: [0.5, 0.5 + t1 / T], list: [{ part: "Ctl", saw: [[0, 0], [1, 3]], level: 0, gate: box(0, g1), gate2: box(0.5, 0.5 + g1) }, ...list, load(S6.Vo, Io)] };
}

// ---- One thyristor, Figs. 6.9 and 6.15. The input choke's current recharges the capacitor through the transformer, so it also reaches the output.
export const O6 = { Vo: 48, Vd: 1, tq: 6e-6, L3: 5e-3 };
function single({ Vdc, Io, N, C, L }) {
  const E = N * (O6.Vo + O6.Vd), Z = Math.sqrt(L / C), w = 1 / Math.sqrt(L * C), tr = (2 * Math.PI) / w;
  const run = (T) => {
    let I = 0, v0 = Vdc / Math.max(0.02, 1 - tr / T) + E, o = null;
    for (let k = 0; k < 90; k++) {
      const zi = Z * I, Ra = Math.hypot(v0 + E, zi), va = Ra - E, a = Math.atan2(zi, v0 + E) / w, Rc = va - 3 * E; if (Rc <= zi) return { fail: true };
      const as = Math.asin(zi / Rc), td = (Math.PI - as) / w, ton = a + Math.PI / w + td, toff = T - ton; if (toff <= 0.01 * T) return { fail: true };
      const vm = Math.sqrt(Rc * Rc - zi * zi) - E, vb = 2 * E - va; o = { I, v0, va, vb, vm, a, td, ton, toff, Rc, free: (Math.PI - 2 * as) / w, zi, Ra };
      const mid = (Vdc * T) / toff - E, In = (C * 2 * (mid - vm)) / toff; const nv = vm + (In * toff) / C; I = 0.5 * I + 0.5 * Math.max(0, In); v0 = 0.5 * v0 + 0.5 * nv;
    }
    return { ...o, Iout: (N * C * (o.v0 - o.vm + (o.va - o.v0) + 2 * (o.va - E) + (o.vm - o.vb))) / T };
  };
  // The loop sets the trigger rate that carries the load. Below a certain rate the diode never conducts, so search upward from there.
  let q = null, T = 0; const f0 = Io / (4 * N * C * Vdc + Io * tr), T0 = 1 / f0, ok = (t) => { const a = run(t); return !a.fail && a.Iout >= Io * 0.999; };
  let lo = T0; if (!ok(lo)) { lo = null; for (const m of [0.98, 0.95, 0.9, 0.85]) if (T0 * m > tr * 1.05 && ok(T0 * m)) { lo = T0 * m; break; } }
  if (lo) { let hi = lo; for (let i = 0; i < 40 && ok(hi); i++) hi *= 1.05; T = lo; for (let i = 0; i < 50; i++) { const m = (T + hi) / 2; if (ok(m)) T = m; else hi = m; } q = run(T); if (q.fail || Math.abs(q.Iout / Io - 1) > 0.005 || Math.abs((q.I * N * Vdc) / (E * Io) - 1) > 0.02) q = null; }
  if (!q) { const X = Vdc * (1 + (Io * tr) / (4 * N * C * Vdc)); return { T: T0, Ton: tr / 2, f: f0, tr, E, Z, w, Vmax: X + 2 * E, Ipk: X / Z, Id: 0, off: 0, spare: -O6.tq, I3: (E * Io) / (N * Vdc), bad: true, latch: true, share: tr / T0, waves: singleWaves }; }
  return { T, Ton: q.a + Math.PI / w, f: 1 / T, tr, E, Z, w, ...q, Vmax: q.v0 + E, Ipk: (q.va - E) / Z + q.I, Id: q.Rc / Z - q.I, off: q.free, spare: q.free - O6.tq, I3: q.I, share: tr / T, latch: false, bad: q.free < O6.tq, waves: singleWaves };
}
function singleWaves(s, r) {
  const { T, E, Z, w } = r, { Vo } = O6, N = s.N, Io = s.Io; let g, cuts, names = ["Q1", "D3", "L3", "C1", "L2", "T1", "D1", "D2", "Co"];
  if (r.latch) { const half = Math.PI / w, up = (s.Vdc * T) / O6.L3; g = (t) => { const a = t < half, i = a ? r.Ipk * Math.sin(w * t) : 0, o = {}; o.Q1 = [1.5, r.I3 + (up * t) / T + i]; o.D3 = [-1.5, 0]; o.L3 = [s.Vdc, r.I3 + (up * t) / T]; o.C1 = [a ? E + r.Ipk * Z * Math.cos(w * t) : E - r.Ipk * Z, -i]; o.L2 = [a ? r.Ipk * Z * Math.cos(w * t) : 0, i]; o.T1 = [a ? E : 0, i]; o.D1 = [a ? 1 : -Vo, i * N]; o.D2 = [a ? -2 * Vo : -Vo, 0]; o.Co = [Vo, i * N - Io]; return o; }; cuts = span(0, half, 20).slice(1); }
  else {
    const { a, ton, toff, I, v0, va, vm, vb, Ra, Rc, zi } = r, tb = a + Math.PI / w, th0 = Math.atan2(zi, v0 + E), t0 = tb + (Math.asin(zi / Rc)) / w, t2 = ton;
    g = (t) => {
      let i, vc, sg; if (t < a) { const p = w * t - th0; i = (Ra / Z) * Math.sin(p); vc = Ra * Math.cos(p) - E; sg = -1; } else if (t < tb) { const p = w * (t - a); i = ((va - E) / Z) * Math.sin(p); vc = E + (va - E) * Math.cos(p); sg = 1; } else if (t < ton) { const p = w * (t - tb); i = (-Rc / Z) * Math.sin(p); vc = -E - Rc * Math.cos(p); sg = -1; } else { i = -I; vc = vm + ((v0 - vm) * (t - ton)) / toff; sg = -1; }
      const on = t < ton, net = on ? I + i : 0, node = on ? (net > 0 ? 1.5 : -1) : vc + E, o = {}; o.Q1 = [node, Math.max(0, net)]; o.D3 = [-node, Math.max(0, -net)]; o.L3 = [s.Vdc - (on ? 0 : node), I]; o.C1 = [vc, -i]; o.L2 = [on ? vc - sg * E : 0, i]; o.T1 = [sg * E, i]; o.D1 = [sg > 0 ? 1 : -2 * Vo, sg > 0 ? i * N : 0]; o.D2 = [sg < 0 ? 1 : -2 * Vo, sg < 0 ? -i * N : 0]; o.Co = [Vo, Math.abs(i) * N - Io]; return o;
    }; cuts = [a / 2, a, ...span(a, tb, 18), ...span(tb, ton, 18), t0, t2 - (t0 - tb)]; void vb;
  }
  const list = pack(T, cuts, g, names, { pri: ["T1"] });
  return { T, on: r.Ton / T, list: [{ part: "Ctl", saw: [[0, 0], [1, 3]], level: 0, gate: box(0, Math.min(0.1, (0.1 * r.tr) / T)) }, ...list, load(Vo, Io)] };
}

// ---- Cuk converter, Figs. 6.16 and 6.17. Both chokes see the same voltage, so coupling them shifts ripple from one to the other.
function cuk({ Vdc, D, L1, L2, k, Io, f, wind }) {
  const T = 1 / f, Ton = D * T, Vp = Vdc / (1 - D), Vo = Vp * D, K = wind === "one" ? k : 0, M = K * Math.sqrt(L1 * L2), det = L1 * L2 - M * M, area = Vdc * Ton, d1 = (area * (L2 - M)) / det, d2 = (area * (L1 - M)) / det, Iin = (Vo * Io) / Vdc, kin = Math.sqrt(L2 / L1);
  return { T, Ton, Tr: T - Ton, Vp, Vo, dI1: Math.abs(d1), dI2: Math.abs(d2), d1, d2, Iin, Iq: Iin + Io + Math.abs(d1 + d2) / 2, sum: Math.abs(d1 + d2), kin: Math.min(1, kin), M, Po: Vo * Io, bad: Iin + Io < Math.abs(d1 + d2) / 2, waves: cukWaves };
}
function cukWaves(s, r) {
  const { T, Ton, Vp, Vo, d1, d2, Iin } = r, Io = s.Io, g = (t) => {
    const on = t < Ton, x = on ? t / Ton - 0.5 : 0.5 - (t - Ton) / (T - Ton), a = Iin + d1 * x, b = Io + d2 * x, o = {};
    o.L1 = [on ? s.Vdc : s.Vdc - Vp, a]; o.L2 = [on ? Vp - Vo : -Vo, b]; o.Q1 = [on ? 0 : Vp, on ? a + b : 0]; o.D1 = [on ? -Vp : 0, on ? 0 : a + b]; o.C1 = [Vp, on ? -b : a]; o.Co = [Vo, b - Io]; o.Cin = [s.Vdc, Iin - a]; return o;
  }, list = pack(T, [Ton], g, ["L1", "Q1", "C1", "D1", "L2", "Co", "Cin"]);
  return { T, on: Ton / T, list: [{ part: "Ctl", saw: [[0, 0], [1, 3]], level: 3 * s.D, gate: box(0, s.D) }, ...list, load(Vo, Io)] };
}

// ---- Royer oscillator, Figs. 6.22 to 6.25. Core and turns from Fig. 6.23: 1100 maxwells end to end, 54 and 18 turns, 28 ohms in each emitter.
export const R6 = { flux: 1.1e-5, n: 3, Re: 28, Rx: 1950, over: 5 };
function royer({ Vdc, Np, ts, Ro, fed }) {
  const { flux, n, Re, Rx, over } = R6, cur = fed === "cur", h = cur ? Math.max((Np * flux) / Vdc, ts * 1.02) : (Np * flux) / (Vdc - 1) + ts, t1 = h - ts, T = 2 * h, Vct = cur ? (Vdc * h) / t1 : Vdc, Ix = Vdc / Rx; let Vo = Vdc / n, I = 0;
  for (let k = 0; k < 200; k++) { I = ((Vo / Ro / n) * h) / t1 + Ix; Vo = 0.6 * Vo + 0.4 * Math.max(0.2, (Vct - 1 - Re * I) / n - 1); }
  const Isp = cur ? I : over * I, Iin = cur ? I : (I * t1 + Isp * ts) / h, Io = Vo / Ro, Po = Vo * Io, Pin = Vdc * Iin, Psp = cur ? 0 : (Vdc * Isp * ts) / T, Pq = Psp + (I * 1 * t1) / T;
  return { T, h, Ton: h, Tr: 0, t1, f: 1 / T, Vct, Vo, Io, Po, Pin, Iin, eff: Po / Pin, Isp, I, Psp, Pq, Vq: 2 * Vct - 1 - Re * I, cur, bad: !cur && Psp > 0.3, waves: royerWaves };
}
function royerWaves(s, r) {
  const { T, h, t1, I, Isp, Vct, Vo, Io, cur, Vq } = r, { n, Re } = R6, Ip = (Io * h) / t1 / n, g = (t) => {
    const one = t < h, x = one ? t : t - h, run = x < t1, sg = one ? 1 : -1, o = {}, V = Vct - 1 - Re * I, end = !run;
    const on = run ? [1, I] : cur ? [0, I / 2] : [s.Vdc, Isp], no = run ? [Vq, 0] : cur ? [0, I / 2] : [s.Vdc, 0]; o.Q1 = one ? on : no; o.Q2 = one ? no : on;
    o.L1 = [s.Vdc - (run ? Vct : 0), I]; const fl = run ? (x / t1) * 2 - 1 : 1; o.T1 = [run ? sg * V : 0, run ? sg * I : end && !cur ? sg * Isp : 0, (sg * fl * 0.6)];
    const d = [run ? 1 : -Vo, run ? Ip * n : 0], f = [run ? -2 * Vo - 1 : -Vo, 0]; o.D1 = one ? d : f; o.D2 = one ? f : d; o.Co = [Vo, (run ? Ip * n : 0) - Io]; o.Cin = [s.Vdc, 0]; return o;
  }, list = pack(T, [t1, h, h + t1], g, [...(cur ? ["L1"] : []), "Q1", "Q2", "T1", "D1", "D2", "Co"], { pri: ["T1"], fx: ["T1"], p: ["Q1"] });
  return { T, on: 0.5, on2: [0.5, 1], list: [...list, load(Vo, Io)] };
}
export const MODEL = { scr, single, cuk, royer };

// ---- Boards
const sec = [[11, 19, -40, 146, -40], [11, 19, 46, 146, 46], [9, 104, -40, 104, 46], [9, 134, -40, 134, 46], [9, 24, -40, 24, 46]];
const priBr = [[11, -146, -69, -99, -69], [11, -146, -4, -10, -4], [9, -138, -69, -138, -4], [8, -105, -35, -15, -35], [9, -15, -35, -15, -4], [8, -142, -21, -36, -21]];
const secLoops = [["D1", 1, [[24, -40], [134, -40], [134, 46], [24, 46]]], ["D2", 1, [[24, 46], [24, -40], [134, -40], [134, 46], [24, 46]]]];
export const PLAN = {
  scr: {
    cu: [...priBr, ...sec], via: [[[-56, -54], [-56, -64], [12, -64], [12, -46]], [[-50, -30], [-50, 16], [12, 16]], [[-60, 26], [-86, 26], [-99, 8], [-99, -34]], [[-46, 28], [-30, 28], [-26, 8], [-26, -34]]],
    parts: [{ id: "_in", t: "term", x: -138, y: -68, lab: ["In", -126, 13, 9] }, { id: "C1", t: "can", x: -138, y: -47, s: 0.84 }, { id: "C2", t: "can", x: -138, y: -25, s: 0.84, lab: ["C1, C2", -122, 30, 7] }, { id: "_ret", t: "term", x: -138, y: -3 },
      { id: "Q1", t: "sink", x: -104, y: -40, lab: ["Q1", -100, 13, 10], at: [0, 0] }, { id: "L1", t: "drum", x: -115, y: -18, s: 0.85, lab: ["L1", -114, 13, 8], at: [14, 1] }, { id: "D3", t: "small", x: -88, y: -21, lab: ["D3", -84, 13, 8] }, { id: "T1", t: "xfmr", x: -62, y: -42, lab: ["T1", -62, 13, 10], at: [1, 0] }, { id: "C3", t: "film", x: -42, y: -14, s: 0.72, lab: ["C3", -40, 13, 8], at: [172, 1] }, { id: "Q2", t: "sink", x: -20, y: -40, lab: ["Q2", -16, 13, 10], at: [2, 0] }, { id: "D4", t: "small", x: 4, y: -21, lab: ["D4", 6, 4, 8] },
      { id: "Ctl", t: "chip", x: -64, y: 32, lab: ["Driver", -64, 57, 8] }, { id: "D1", t: "diode", x: 24, y: -40, lab: ["D1", 48, -20, 9], at: [3, 0] }, { id: "D2", t: "diode", x: 24, y: 12, lab: ["D2", 24, 64, 10], at: [4, 0] }, { id: "Co", t: "can", x: 104, y: 2, lab: ["Co", 98, 64, 10], at: [606, 1] }, { id: "Load", t: "load", x: 134, y: 4, lab: ["Load", 132, 64, 9] }],
    loops: [["Q1", 1, [[-138, -47], [-138, -69], [-104, -69], [-104, -35], [-42, -35], [-42, -21], [-138, -21]]], ["D3", 1, [[-138, -21], [-42, -21], [-42, -35], [-88, -35], [-88, -69], [-138, -69], [-138, -47]]], ["Q2", 1, [[-138, -36], [-138, -21], [-42, -21], [-42, -35], [-20, -35], [-15, -35], [-15, -4], [-138, -4]]], ["D4", 1, [[-138, -4], [4, -4], [4, -35], [-42, -35], [-42, -21], [-138, -21]]], ...secLoops],
  },
  single: {
    cu: [[11, -146, -40, -120, -40], [11, -98, -40, 26, -40], [11, -146, 46, 36, 46], [9, -76, -40, -76, 46], [9, -46, -40, -46, 46], [9, 28, -40, 28, 46], [11, 56, -40, 146, -40], [11, 56, 46, 146, 46], [9, 62, -40, 62, 46], [9, 102, -40, 102, 46], [9, 134, -40, 134, 46]], via: [[[36, -54], [36, -64], [50, -64], [50, -46]], [[42, -34], [42, 16], [50, 16]], [[-104, 30], [-90, 30], [-82, 20]]],
    parts: [{ id: "_in", t: "term", x: -140, y: -40, lab: ["In", -141, -14, 9] }, { id: "L3", t: "choke", x: -108, y: -40, s: 0.62, lab: ["L3", -108, -14, 9], at: [0, 0] }, { id: "Q1", t: "sink", x: -76, y: 10, lab: ["Q1", -78, 64, 10], at: [14, 1] }, { id: "D3", t: "small", x: -46, y: 10, lab: ["D3", -46, 64, 9], at: [172, 1] }, { id: "C1", t: "film", x: -54, y: -42, s: 0.8, lab: ["C1", -60, -14, 9], at: [1, 0] }, { id: "L2", t: "drum", x: -20, y: -40, s: 1.05, lab: ["L2", -18, -14, 9], at: [2, 0] }, { id: "T1", t: "xfmr", x: 24, y: -40, s: 0.78, lab: ["T1", 8, 12, 10], at: [3, 0] },
      { id: "Ctl", t: "chip", x: -118, y: 26, lab: ["Trigger", -117, 64, 8] }, { id: "_ret", t: "term", x: -140, y: 46 }, { id: "D1", t: "diode", x: 64, y: -40, lab: ["D1", 88, -20, 9], at: [4, 0] }, { id: "D2", t: "diode", x: 64, y: 12, lab: ["D2", 62, 64, 10] }, { id: "Co", t: "can", x: 102, y: 2, lab: ["Co", 98, 64, 10], at: [606, 1] }, { id: "Load", t: "load", x: 134, y: 4, lab: ["Load", 132, 64, 9] }],
    loops: [["Q1", 1, [[-54, -40], [-76, -40], [-76, 46], [28, 46], [28, -40], [-46, -40]]], ["D3", 1, [[-46, 46], [-46, -40], [28, -40], [28, 46], [-46, 46]]], ["L3", 1, [[-140, -40], [-76, -40]]], ["D1", 1, [[62, -40], [134, -40], [134, 46], [62, 46]]], ["D2", 1, [[62, 46], [62, -40], [134, -40], [134, 46], [62, 46]]]],
  },
  cuk: {
    cu: [[11, -146, -40, -96, -40], [11, -74, -40, -28, -40], [11, -18, -40, 34, -40], [11, 56, -40, 146, -40], [11, -146, 46, 146, 46], [9, -116, -40, -116, 46], [9, -48, -40, -48, 46], [9, 6, -40, 6, 46], [9, 92, -40, 92, 46], [9, 128, -40, 128, 46]], via: [[[-72, 24], [-62, 24], [-54, 20]]],
    parts: [{ id: "_in", t: "term", x: -140, y: -40, lab: ["In", -136, 64, 9] }, { id: "Cin", t: "can", x: -116, y: 6, s: 0.9, lab: ["Cin", -114, 64, 9] }, { id: "L1", t: "choke", x: -84, y: -40, s: 0.7, lab: ["L1", -78, -13, 10], at: [0, 0] }, { id: "Q1", t: "sink", x: -48, y: 10, lab: ["Q1", -48, 64, 10], at: [172, 1] }, { id: "C1", t: "film", x: -23, y: -40, s: 0.95, lab: ["C1", -16, -13, 10], at: [1, 0] }, { id: "D1", t: "diode", x: 6, y: 10, lab: ["D1", 6, 64, 10], at: [2, 0] }, { id: "L2", t: "choke", x: 45, y: -40, s: 0.7, lab: ["L2", 52, -13, 10], at: [3, 0] }, { id: "Core", t: "bar", x: -19, y: -40, o: { w: 134, d: 8, z: 24.6, h: 5, dz: 1 } },
      { id: "Ctl", t: "chip", x: -84, y: 24, lab: ["PWM", -82, 64, 8], at: [14, 1] }, { id: "_ret", t: "term", x: -140, y: 46 }, { id: "Co", t: "can", x: 92, y: 4, lab: ["Co", 90, 64, 10], at: [606, 1] }, { id: "Load", t: "load", x: 128, y: 4, lab: ["Load", 126, 64, 9], at: [4, 0] }],
    loops: [["Q1", 1, [[-140, -40], [-48, -40], [-48, 46], [-140, 46]]], ["Q1", 1, [[6, -40], [-48, -40], [-48, 46], [128, 46], [128, -40], [6, -40]]], ["D1", 1, [[-140, -40], [6, -40], [6, 46], [-140, 46]]], ["D1", 1, [[6, -40], [6, 46], [128, 46], [128, -40], [6, -40]]]],
  },
  royer: {
    cu: [[11, -146, -69, -57, -69], [11, -146, -4, -4, -4], [9, -138, -69, -138, -4], [8, -104, -35, -70, -35], [9, -107, -35, -107, -4], [8, -54, -35, -20, -35], [9, -15, -35, -15, -4], ...sec], via: [[[-56, -54], [-56, -64], [12, -64], [12, -46]], [[-50, -30], [-50, 16], [12, 16]], [[-74, 26], [-92, 26], [-99, 8], [-99, -34]], [[-46, 26], [-30, 26], [-26, 8], [-26, -34]]],
    parts: [{ id: "_in", t: "term", x: -138, y: -68, lab: ["In", -126, 13, 9] }, { id: "L1", t: "choke", x: -138, y: -37, s: 0.55, lab: ["L1", -122, -14, 9], pad: [20, 12], keep: true, at: [14, 1] }, { id: "_ret", t: "term", x: -138, y: -3 }, { id: "Q1", t: "sink", x: -104, y: -40, lab: ["Q1", -98, 13, 10], at: [0, 0] }, { id: "T1", t: "xfmr", x: -62, y: -42, lab: ["T1", -62, -14, 10], at: [1, 0] }, { id: "Q2", t: "sink", x: -20, y: -40, lab: ["Q2", -8, 13, 10], at: [2, 0] },
      { id: "_r1", t: "chipR", x: -74, y: 26, lab: ["R1", -74, 44, 8] }, { id: "_r2", t: "chipR", x: -46, y: 26, lab: ["R2", -46, 44, 8] }, { id: "_r3", t: "chipR", x: -60, y: 50, lab: ["R3", -60, 68, 8] }, { id: "D1", t: "diode", x: 24, y: -40, lab: ["D2", 48, -20, 9], at: [3, 0] }, { id: "D2", t: "diode", x: 24, y: 12, lab: ["D3", 24, 64, 10], at: [4, 0] }, { id: "Co", t: "can", x: 104, y: 2, lab: ["Co", 98, 64, 10], at: [606, 1] }, { id: "Load", t: "load", x: 134, y: 4, lab: ["Load", 132, 64, 9] }],
    loops: [["Q1", 1, [[-138, -69], [-67, -69], [-67, -35], [-104, -35], [-107, -4], [-138, -4]]], ["Q2", 1, [[-138, -69], [-57, -69], [-57, -35], [-20, -35], [-15, -4], [-138, -4]]], ...secLoops],
  },
};

export const PROBLEMS = [
  { id: "scr", ch: 6, controls: [c("Io", "I<sub>o</sub>", "A", 5, 80, 0.1, 41.7), c("Vdc", "V<sub>dc</sub>", "V", 200, 400, 5, 270), c("N", "N<sub>p</sub>/N<sub>s</sub>", "", 1, 2.4, 0.02, 1.62), c("C", "C3", "µF", 0.3, 2, 0.05, 0.95, 1e-6), c("L", "L1", "µH", 4, 30, 0.2, 10.6, 1e-6)] },
  { id: "single", ch: 6, controls: [c("N", "N<sub>p</sub>/N<sub>s</sub>", "", 1, 10, 0.1, 1.3, 1, "added"), c("C", "C1", "µF", 0.02, 0.5, 0.01, 0.3, 1e-6, "added"), c("L", "L2", "µH", 10, 300, 1, 22, 1e-6, "added"), c("Io", "I<sub>o</sub>", "A", 4, 25, 0.2, 20.8), c("Vdc", "V<sub>dc</sub>", "V", 120, 200, 1, 138)] },
  { id: "cuk", ch: 6, controls: [c("k", "k", "", 0, 0.98, 0.01, 0.8, 1, "added"), c("L2", "L2", "µH", 40, 400, 4, 200, 1e-6, "added"), c("L1", "L1", "µH", 40, 400, 4, 200, 1e-6, "added"), c("D", "D", "", 0.1, 0.8, 0.01, 0.5, 1, "added"), c("Vdc", "V<sub>dc</sub>", "V", 5, 40, 1, 12, 1, "added"), c("Io", "I<sub>o</sub>", "A", 0.5, 5, 0.1, 2, 1, "added")], toggle: { key: "wind", options: ["two", "one"], val: "two" }, fixed: { f: 50e3 } },
  { id: "royer", ch: 6, controls: [c("ts", "t<sub>s</sub>", "µs", 0.1, 2, 0.1, 1, 1e-6, "added"), c("Vdc", "V<sub>dc</sub>", "V", 30, 60, 0.2, 38.6), c("Np", "N<sub>p</sub>", "", 36, 120, 3, 54), c("Ro", "R<sub>o</sub>", "Ω", 15, 200, 1, 50)], toggle: { key: "fed", options: ["volt", "cur"], val: "volt" } },
];
export const CHALLENGE = {
  scr: [
    { keep: { Io: 70, Vdc: 270 }, need: [["off", ">=", 7e-6]], sol: { C: 1.5, L: 10.6 } },
    { keep: { Io: 41.7, Vdc: 370 }, need: [["f", ">=", 25e3], ["Ipk", "<=", 65]], sol: { C: 0.65, L: 13 } },
    { keep: { Io: 41.7, Vdc: 270 }, need: [["Irms", "<=", 18], ["off", ">=", 6e-6]], sol: { N: 2.3, C: 0.6, L: 28 } }],
  single: [
    { keep: { Io: 20.8, Vdc: 138 }, need: [["Vmax", "<=", 430], ["off", ">=", 6e-6]], sol: { N: 1.2, C: 0.42, L: 14 } },
    { keep: { Io: 20.8, Vdc: 138 }, need: [["Ipk", "<=", 41], ["off", ">=", 6e-6]], sol: { N: 1.6, C: 0.27, L: 28 } },
    { keep: { N: 2, Io: 20.8, Vdc: 138 }, need: [["off", ">=", 6e-6]], sol: { C: 0.14, L: 76 } }],
  cuk: [
    { keep: { Vdc: 12, D: 0.5, Io: 2, L1: 200 }, need: [["dI1", "<=", 0.01], ["dI2", "<=", 1.5]], sol: { wind: "one", k: 0.8, L2: 128 } },
    { keep: { Vdc: 12, D: 0.5, Io: 2, L2: 200 }, need: [["dI2", "<=", 0.01], ["dI1", "<=", 1.5]], sol: { wind: "one", k: 0.8, L1: 128 } },
    { keep: { Io: 1, L1: 200, L2: 200, wind: "two" }, need: [["Vo", ">=", 24], ["Vp", "<=", 40]], sol: { Vdc: 14, D: 0.64 } }],
  royer: [
    { keep: { Vdc: 38.6, Np: 54, Ro: 50, ts: 1 }, need: [["eff", ">=", 0.65]], sol: { fed: "cur" } },
    { keep: { Vdc: 38.6, Ro: 50, ts: 1, fed: "volt" }, need: [["eff", ">=", 0.56]], sol: { Np: 111 } },
    { keep: { Vdc: 60, ts: 1, fed: "cur" }, need: [["f", ">=", 60e3], ["Vq", "<=", 145]], sol: { Np: 45, Ro: 50 } }],
};
