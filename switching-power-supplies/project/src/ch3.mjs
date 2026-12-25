// Chapter 3: half and full bridges, with the rectifier that feeds them. Pure functions in SI units, no drawing and no text.
import { trace, flat, lmOf, CORE2 } from "./ch2.mjs";

// Line rectifier, Fig. 3.1. S1 closed: each capacitor charges on its own half cycle. S1 open: both in series, as in a full bridge.
// Stepped in time with 1 V per diode, 0.5 ohm in the line and a converter that draws constant power.
// Below Vreg the converter runs at its longest on-time and loads the supply like a resistor.
export const M3 = { fl: 60, Rl: 0.5, eff: 0.8, n: 480, Vreg: 200 };
export function mains({ Vac, Po, C, sw }) {
  const { fl, Rl, eff, n, Vreg } = M3, T = 1 / fl, dt = T / n, Pk = 1.41 * Vac, dbl = sw === "closed", P = Po / eff, top = dbl ? 2 * (Pk - 1) : Pk - 2; let a = top / 2, b = top / 2, pts = [];
  for (let c = 0; c < 25; c++) {
    if (c === 24) pts = [];
    for (let k = 0; k < n; k++) {
      const v = Pk * Math.sin((2 * Math.PI * k) / n), bus = a + b, il = bus > Vreg ? P / bus : (P * bus) / (Vreg * Vreg), dA = dbl ? Math.max(0, v - 1 - a) / Rl : Math.max(0, v - 2 - a - b) / Rl, dB = dbl ? Math.max(0, -v - 1 - b) / Rl : Math.max(0, -v - 2 - a - b) / Rl;
      const ca = (dbl ? dA : dA + dB) - il, cb = (dbl ? dB : dA + dB) - il; if (c === 24) pts.push({ v, a, b, dA, dB, il, ca, cb });
      a = Math.max(0, a + (ca * dt) / C); b = Math.max(0, b + (cb * dt) / C);
    }
  }
  const bus = pts.map((q) => q.a + q.b), lo = Math.min(...bus), hi = Math.max(...bus);
  return { hb: "mains", dbl, T, Ton: T / 2, Tr: T / 2, pts, Vpk: top, Vlo: lo, rip: hi - lo, Vst: 1.15 * top, Iline: Math.max(...pts.map((q) => Math.max(q.dA, q.dB))), Irms: Math.sqrt(pts.reduce((s, q) => s + q.dA ** 2 + q.dB ** 2, 0) / n), Po };
}

// Blocking capacitor, Eq. 3.4. off: how far the capacitor junction sits from the middle of the supply.
export function block({ Cb, Po, f, off, Vdc, fit }) {
  const T = 1 / f, Ton = 0.4 * T, Ip = (3.13 * Po) / Vdc, half = Vdc / 2, on = fit === "yes", dV = on ? (Ip * Ton) / Cb : 0;
  return { hb: "half", T, h: T / 2, Ton, Tr: T / 2 - Ton, Ip, half, dV, droop: dV / half, Vcb: on ? off * half : 0, Cdes: (Ip * Ton) / (0.1 * half), gain: on ? 0 : 2 * off, bad: !on && off > 0, off: on ? 0 : off, jo: off, bus: Vdc, ov: 0 };
}

// Both transistors of one side on together: only the wiring inductance holds the current back.
export function shoot({ share, ts, f, Lw }) {
  const T = 1 / f, h = T / 2, Ton = share * h, gap = h - Ton, dead = Math.abs(gap - ts) < 1e-12 ? 0 : gap - ts, ov = Math.min(Ton, Math.max(0, -dead)), bus = 336;
  return { hb: "half", T, h, Ton, Tr: gap, gap, dead, ov, Ish: (bus * ov) / Lw, safe: Math.max(0, 1 - ts / h), Ip: (3.13 * 300) / bus, half: bus / 2, dV: 0, Vcb: 0, off: 0, bus, ts };
}

// Bridges against the double-ended forward, Eqs. 3.1, 3.2, 3.7 and 3.8, all from a doubled line.
export function bridge({ Vac, Po, trans, kind }) {
  const T = 20e-6, up = 1.1 * (1 + trans), bus = 2 * 1.41 * Vac, Vhi = bus * up, Vlo = bus / up, half = kind === "half", fwd = kind === "double", Ae = 3.53e-4;
  const Ip = ((kind === "full" ? 1.56 : 3.13) * Po) / Vlo, Irms = Ip * Math.sqrt(fwd ? 0.4 : 0.8), Np = Math.ceil((((half ? Vlo / 2 - 1 : Vlo - 2) * 0.4 * T) / ((fwd ? 0.16 : 0.32) * Ae))), Ton = (0.4 * T * Vlo) / Vhi;
  const o = { T, Ton, Vhi, Vlo, Vq: Vhi, Ip, Irms, cmil: 500 * Irms, Np, qn: kind === "full" ? 4 : 2, va: (Vhi * Ip * (kind === "full" ? 4 : 2)) / Po, bus: Vhi, half: half ? Vhi / 2 : Vhi, Vdc: Vhi };
  if (fwd) return { ...o, pw: "double", h: T, Tr: T - Ton, Tset: Ton, n: 1, ok: true, Im: ((Vhi - 1) * Ton) / (lmOf(Np, 1e-4) * (Ae / CORE2.Ae)), dB: (Vhi * Ton) / (Np * Ae) };
  return { ...o, hb: kind, h: T / 2, Tr: T / 2 - Ton, dV: 0, Vcb: 0, off: 0, ov: 0 };
}

export function waves03(id, s, r) {
  if (r.hb === "mains") {
    const n = r.pts.length, c = (f) => { const o = r.pts.filter((_, i) => i % 4 === 0).map((q, i) => [(i * 4) / n, f(q)]); o.push([1, f(r.pts[0])]); return o; }, d = r.dbl, off = (q, x) => (x > 0 ? 1 : 0);
    const part = (p, v, i) => ({ part: p, v: c(v), i: c(i) });
    // Diode voltages: negative while blocking. With S1 closed the B side is tied to the middle, so D3 and D4 never conduct.
    const list = [part("Line", (q) => q.v, (q) => q.dA - q.dB), part("D1", (q) => (off(q, q.dA) ? 1 : d ? q.v - q.a : Math.min(0, (q.v - q.a - q.b) / 2)), (q) => q.dA), part("D2", (q) => (off(q, q.dB) ? 1 : d ? -q.v - q.b : Math.min(0, (-q.v - q.a - q.b) / 2)), (q) => q.dB)];
    list.push(part("D3", (q) => (d ? -q.a : off(q, q.dB) ? 1 : Math.min(0, (-q.v - q.a - q.b) / 2)), (q) => (d ? 0 : q.dB)), part("D4", (q) => (d ? -q.b : off(q, q.dA) ? 1 : Math.min(0, (q.v - q.a - q.b) / 2)), (q) => (d ? 0 : q.dA)));
    list.push(part("S1", (q) => (d ? 0 : (q.v >= 0 ? -1 : 1) * Math.min(Math.abs(q.v), (q.a + q.b)) / 2), (q) => (d ? q.dA - q.dB : 0)), part("C1", (q) => q.a, (q) => q.ca), part("C2", (q) => q.b, (q) => q.cb), part("Load", (q) => q.a + q.b, (q) => q.il));
    return { T: r.T, on: 0, list };
  }
  const { T, h, Ton, Ip, half, bus, dV } = r, full = r.hb === "full", Vo = r.Vo ?? 12, Io = (s.Po ?? 300) / Vo, V = (Vo * h) / Ton, Vsp = V + 0.5, L = (0.5 * Vo * T) / Io, dI = (Vo * (h - Ton)) / L, k = Ip / Io, e = r.ov, x = r.Vcb, jo = r.jo ?? 0;
  const iL = (t) => { const q = t % h; return Io - dI / 2 + (q < Ton ? (dI * q) / Ton : dI * (1 - (q - Ton) / (h - Ton))); }, cb = (t) => { const q = t % h, z = q < Ton ? -dV / 2 + (dV * q) / Ton : dV / 2; return x + (t < h ? z : -z); }, Bp = 0.16, B = (t) => { const q = t % h, z = Math.min(1, q / Ton) * 2 * Bp, up = 2 * Bp * (1 + r.off); return t < h ? -Bp + z * (1 + r.off) : -Bp + up - z * (1 - r.off); };
  const mean = (Ip * 2 * Ton) / T, g = (t) => {
    const q = t % h, one = t < h, on = q < Ton, a = on && one, b = on && !one, l = iL(t), ip = on ? l * k : 0, sh = q < e ? r.Ish * (q / e) : 0, o = {};
    const v1 = half * (1 + jo), v2 = half * (1 - jo), vp = a ? v1 - cb(t) - 1 : b ? -(v2 + cb(t) - 1) : 0;
    o.Q1 = [a || sh ? 1 : b ? bus - 1 : bus / 2, (a ? ip : 0) + sh]; o.Q2 = [b || sh ? 1 : a ? bus - 1 : bus / 2, (b ? ip : 0) + sh]; if (full) { o.Q4 = o.Q1; o.Q3 = o.Q2; }
    o.T1 = [sh ? 0 : vp, a ? ip : -ip, B(t)]; o.Cb = [cb(t), a ? ip : b ? -ip : 0]; o.D1 = [b ? 0.5 - 2 * Vsp : 0.5, a ? l : b ? 0 : l / 2]; o.D2 = [a ? 0.5 - 2 * Vsp : 0.5, b ? l : a ? 0 : l / 2]; o.L = [on ? V - Vo : -Vo, l]; o.Co = [Vo, l - Io];
    const is = full ? mean : mean / 2; o.C1 = [(bus / 2) * (1 + jo), is - (full ? ip : a ? ip : 0) - sh]; o.C2 = [(bus / 2) * (1 - jo), is - (full ? ip : b ? ip : 0) - sh]; return o;
  };
  const cuts = [Ton, h, h + Ton]; if (e) cuts.push(e, h + e); const tr = (p, j) => trace(T, cuts, g, p, j), D = Ton / T, w = (a, z, d) => (a ? [[0, 0], [a, 0], [a, 1], [a + d, 1], [a + d, 0], [1, 0]] : [[0, 1], [d, 1], [d, 0], [1, 0]]);
  const names = ["C1", "C2", "Q1", "Q2", ...(full ? ["Q3", "Q4"] : []), "T1", ...(id === "block" && s.fit === "no" ? [] : ["Cb"]), "D1", "D2", "L", "Co"];
  const list = names.map((p) => ({ part: p, v: tr(p, 0), i: tr(p, 1), ...(p === "T1" ? { vk: "priV", fx: tr(p, 2) } : {}) })), fixMean = (q) => { let m = 0; for (let j = 1; j < q.i.length; j++) m += ((q.i[j][0] - q.i[j - 1][0]) * (q.i[j][1] + q.i[j - 1][1])) / 2; q.i = q.i.map(([a, b]) => [a, b - m]); }; fixMean(list[0]); fixMean(list[1]);
  return { T, on: D, on2: [0.5, 0.5 + D], list: [{ part: "Ctl", saw: [[0, 0], [0.5, 3], [0.5, 0], [1, 3]], level: 6 * D, gate: w(0, 0, D), gate2: w(0.5, 0, D) }, ...list, { part: "Load", v: flat(Vo), i: flat(Io) }] };
}
