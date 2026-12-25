// Chapter 14: waveforms from real supplies. Models are fitted to the book's scope photos; text is in ch14.en.mjs.
import { trace, flat } from "./ch2.mjs"; import { span, pack, load, mean, centre, box, bisect } from "./lib.mjs";
const c = (key, sym, unit, min, max, step, val, scale = 1, source = "book") => ({ key, sym, unit, min, max, step, val, scale, source });

// ---- Push-pull with two outputs, Figs. 14.8 to 14.16. Turns 6 + 6, 1 + 1 and 4 + 4; both chokes are seen from the one-turn winding.
// The drops of the two outputs follow from the three load points in Figs. 14.9, 14.13 and 14.15.
export const L14 = { T: 5e-6, n: 6, k: 4, L1: 1.65e-6, L2: 14.1e-6, V5: 5, d: 0.45, r: 0.108, d2: 0.82, r2: 0.39 };
function ledge({ I5, I2, Lm, Vdc, C }) {
  const { T, n, k, L1, L2, V5, d, r, d2, r2 } = L14, h = T / 2, Vs = Vdc / n, U = V5 + d + r * I5, La = L1, Lb = L2 / (k * k), Le = 1 / (1 / La + 1 / Lb), M = Lm / (n * n), It = I5 + k * I2, Vf = (U * M) / (M + Le), w = Math.sqrt((1 / Le + 1 / M) / (C * n * n)), Im = (U * h) / (2 * M);
  // Shape of the ledge: x seconds after the clamp lets go. It cannot pull the opposite drain below ground.
  const tcap = Vf * 2 > Vs ? Math.acos(1 - Vs / Vf) / w : Infinity, v = (x) => (x <= 0 ? 0 : x >= tcap ? Vs : Vf * (1 - Math.cos(w * Math.min(x, Math.PI / w)))), area = (x) => { if (x <= 0) return 0; const a = Math.min(x, tcap, Math.PI / w), A = Vf * (a - Math.sin(w * a) / w); return A + (x - a) * v(x); };
  // The loop shortens the on-time by the ledge's volt-seconds. Going down from the clean on-time, take the first balance; there may be none.
  const ton0 = (U * h) / Vs, at = (ton) => { const top = It + ((Vs - U) * ton) / Le / 2, tx = top > Im ? ((top - Im) * Le) / U : 0, A = area(h - ton - tx); return { top, tx, A, F: Vs * ton + A - U * h }; };
  let ton = ton0, lost = false; if (at(ton0).F > 1e-12) { let a = ton0; lost = true; for (let j = 1; j <= 80; j++) { const b = ton0 * (1 - j / 82); if (at(b).F <= 0) { ton = bisect((x) => at(x).F, b, a, 40); lost = false; break; } a = b; } if (lost) ton = 0.3 * ton0; }
  const { top, tx, A } = at(ton);
  const dead = h - ton, on = tx < dead, peak = on ? v(dead - tx) : 0, V2 = k * U - d2 - r2 * I2, V2n = (k * Vs * ton) / h - d2 - r2 * I2 , need = Im + (U * (h - ton0)) / Le - ((Vs - U) * ton0) / Le / 2;
  return { T, h, Ton: ton, Tr: 0, ton, ton0, cut: 1 - ton / ton0, Vs, U, Le, La, Lb, M, It, Im, top, tx: on ? tx : null, tx0: Math.min(tx, dead), A, dead, vl: v, area, peak, low: Vdc - n * peak, dbl: on && dead - tx > tcap, lost, V2, V2n, need: Math.max(0, need), Ipk: (top + Im) / n, Po: V5 * I5 + V2 * I2, ledge: on, bad: lost || (on && dead - tx > tcap), latch: lost, waves: ledgeWaves };
}
function ledgeWaves(s, r) {
  const { T, n, k, V5 } = L14, { h, ton, tx0, Vs, U, Le, La, Lb, M, Im, top, dead, vl, area, V2, dbl } = r, Vdc = s.Vdc, ra = 1 / La, rb = 1 / Lb, g = (t) => {
    const a = t < h, x = a ? t : t - h, on = x < ton, y = x - ton, q = Math.max(0, y - tx0), v = on ? Vs : y < tx0 ? 0 : vl(q), dv = on ? top - ((Vs - U) * (ton - x)) / Le : top - (U * y) / Le + area(q) / Le, dI = dv - s.I5 - k * s.I2, i1 = Math.max(0, s.I5 + dI * (Le * ra)), i2 = Math.max(0, s.I2 + (dI * Le * rb) / k), im = on ? Im - (Vs * (ton - x)) / M : Im - area(q) / M, o = {}, tied = !on && y < tx0, sh = Math.max(0, Math.min(1, dv > 1e-6 ? im / dv : 1));
    const qa = on ? [0.3, (dv + im) / n] : [Vdc + n * v, 0], qb = on ? [2 * Vdc, 0] : [Math.max(0, Vdc - n * v), dbl && v >= Vs * 0.9999 ? -Math.max(0, dv - im) / n : 0]; o.Q1 = a ? qa : qb; o.Q2 = a ? qb : qa; const sg = a ? 1 : -1; o.T1 = [on ? sg * Vdc : -sg * n * v, on ? (sg * (dv + im)) / n : 0];
    const dg = (i, u) => { const hi = [0.5, on ? i : tied ? (i * (1 + sh)) / 2 : 0, 0, u * v], lo = [on ? -2 * u * Vs : tied ? 0.5 : -2 * u * v, on ? 0 : tied ? (i * (1 - sh)) / 2 : i, 0, u * v]; return on ? (a ? hi : lo) : tied ? (a ? lo : hi) : a ? [0.5, i, 0, u * v] : [-2 * u * v, 0, 0, u * v]; };
    const off = (q) => (tied ? [q[0], q[1], 0, 0] : q); o.D1 = off(dg(i1, 1)); o.D3 = off(dg(i2, k)); o.L = [v - U, i1]; o.L2 = [k * (v - U), i2]; o.Co = [V5, i1 - s.I5]; o.C2 = [V2, i2 - s.I2]; return o;
  }, half = [...span(ton, h, 24), Math.min(h, ton + tx0)].filter((t) => t < h), list = pack(T, [...half, h, ...half.map((t) => t + h)], g, ["Q1", "Q2", "T1", "D1", "L", "Co", "D3", "L2", "C2"], { pri: ["T1"], x: { D1: { k: "cath", un: "V", f: 1 }, D3: { k: "cath", un: "V", f: 1 } } });
  for (const p of ["Co", "C2"]) centre(list.find((q) => q.part === p)); // at the lightest loads a choke current just touches zero
  return { T, on: ton / T, on2: [0.5, 0.5 + ton / T], list: [...list, load(V5, s.I5), { part: "Load2", v: flat(V2), i: flat(s.I2) }] };
}

// ---- Ringing at a rectifier that has just been turned off, Figs. 14.8 and 14.11. The snubber parts are the book's; the diode and leakage values are added.
export const R14 = { V: 16, T: 5e-6, ton: 1.7e-6, Rp: 150, limit: 45, Io: 8, N: 1400, dt: 0.5e-9 };
function rering({ L, Cd, Irr, R, Cs, snub }) {
  const { V, T, Rp, N, dt, limit } = R14, sn = snub === "yes", f = (i, v, u) => [(V - v) / L, (i - v / Rp - (sn ? (v - u) / R : 0)) / Cd, sn ? (v - u) / (R * Cs) : 0]; let q = [Irr, 0, 0], pk = 0, tail = 0, loss = 0; const rec = [[...q]];
  for (let j = 0; j < N; j++) { const a = f(...q), b = f(...q.map((z, m) => z + (dt / 2) * a[m])), d = f(...q.map((z, m) => z + (dt / 2) * b[m])), e = f(...q.map((z, m) => z + dt * d[m])); q = q.map((z, m) => z + (dt / 6) * (a[m] + 2 * b[m] + 2 * d[m] + e[m])); rec.push([...q]); pk = Math.max(pk, q[1]); if (Math.abs(q[1] - V) > 0.1 * V) tail = (j + 1) * dt; if (sn) loss += ((q[1] - q[2]) ** 2 / R) * dt; }
  const Z = Math.sqrt(L / Cd), Pr = sn ? (loss + 0.5 * Cs * V * V) / T : 0; return { T, Ton: R14.ton, Tr: 0, rec, pk, over: pk / V - 1, tail, Z, fr: 1 / (2 * Math.PI * Math.sqrt(L * Cd)), fchoke: 1 / (2 * Math.PI * Math.sqrt(L14.L1 * Cd)), Pr, P0: (Cs * V * V) / T, spare: limit - pk, bad: pk > limit, waves: reringWaves };
}
function reringWaves(s, r) {
  const { V, T, ton, Rp, N, dt, Io } = R14, { rec } = r, sn = s.snub === "yes", end = N * dt, tau = s.R * s.Cs, g = (t) => {
    const o = {}, up = t < ton, z = up ? rec[Math.min(N, Math.floor(t / dt))] : [0, 0, 0], v = up ? z[1] : 0, u = !sn ? 0 : up ? z[2] : V * Math.exp(-(t - ton) / tau), is = sn ? (up ? (v - u) / s.R : -u / s.R) : 0, h = T / 2, fwd = t < ton ? 0 : t < h ? Io / 2 : t < h + ton ? Io : Io / 2;
    o.D2 = [up ? -v : 0.5, up ? -(z[0] - is) * (t < end ? 1 : 0) : fwd]; o.C6 = [u, is]; o.R6 = [is * s.R, is]; o.Lk = [up && t < end ? V - v : 0, up ? z[0] : 0]; const v1 = up ? Math.max(0, v / 2) : t > h && t < h + ton ? V / 2 : 0; o.L = [v1 - 5.5, Io]; void Rp; return o;
  }, cuts = [...span(0, end, 350), ton, ...span(ton, Math.min(ton + 6 * tau, T * 0.49), 20), T / 2, T / 2 + ton], list = pack(T, cuts, g, ["D2", ...(sn ? ["R6", "C6"] : []), "Lk", "L"], {});
  return { T, on: ton / T, list: [...list, load(5, Io)] };
}

// ---- Flyback with a slave output, Figs. 14.18 to 14.22. The two secondary leakages are fitted to the two load points in Fig. 14.21.
export const F14 = { Np: 14, N1: 3, N2: 9, Lp: 37e-6, T: 20e-6, V5: 5, d1: 0.5, r1: 0.02, d2: 0.9, Vc: 70 };
function flyrun(Ip, U1, U2, La, Lb) {
  const { Np, N1, N2, Lp, Vc } = F14, k = (Np * Np) / Lp, ec = Vc / Np, A0 = Np * Ip, s1 = (N1 * ec - U1) / La, s2 = Math.max(0, (N2 * ec - U2) / Lb), t0 = A0 / (N1 * s1 + N2 * s2 + k * ec); let i1 = s1 * t0, i2 = s2 * t0, q1 = (i1 * t0) / 2, q2 = (i2 * t0) / 2, t = t0; const seg = [[0, 0, 0, ec, Ip], [t0, i1, i2, 0, 0]];
  for (let n = 0; n < 5 && (i1 > 1e-9 || i2 > 1e-9); n++) {
    const a = i1 > 1e-9 ? 1 : 0, b = i2 > 1e-9 ? 1 : 0, e = ((a * N1 * U1) / La + (b * N2 * U2) / Lb) / (k + (a * N1 * N1) / La + (b * N2 * N2) / Lb), x = a ? (N1 * e - U1) / La : 0, y = b ? (N2 * e - U2) / Lb : 0, dt = Math.min(x < 0 ? -i1 / x : 1, y < 0 ? -i2 / y : 1); seg.at(-1)[3] = e;
    q1 += (dt * (2 * i1 + x * dt)) / 2; q2 += (dt * (2 * i2 + y * dt)) / 2; const e1 = i1 + x * dt, e2 = i2 + y * dt; i1 = e1 < 1e-7 ? 0 : e1; i2 = e2 < 1e-7 ? 0 : e2; t += dt; seg.push([t, i1, i2, 0, 0]);
  }
  return { q1, q2, t, t0, seg };
}
function flyslave({ I5, I2, La, Lb, Vdc }) {
  const { N1, N2, Np, Lp, T, V5, d1, r1, d2, Vc } = F14, U1 = V5 + d1 + r1 * I5, ipFor = (u) => bisect((x) => flyrun(x, U1, u, La, Lb).q1 / T - I5, 0.05, 40, 40), top = (N2 * Vc) / Np * 0.9995, U2 = bisect((u) => I2 - flyrun(ipFor(u), U1, u, La, Lb).q2 / T, 1, top, 40), Ip = ipFor(U2), q = flyrun(Ip, U1, U2, La, Lb), ton = (Lp * Ip) / Vdc, V2 = U2 - d2, turns = (U1 * N2) / N1 - d2, Pc = (Vc * Ip * q.t0) / 2 / T, Po = V5 * I5 + V2 * I2;
  return { T, Ton: ton, Tr: q.t, ton, Ip, ...q, U1, U2, V2, turns, rise: V2 - turns, Pc, Po, share: q.q2 / (q.q1 + q.q2), Vpk: Vdc + Vc, idle: T - ton - q.t, bad: ton + q.t > T, waves: flyWaves };
}
function flyWaves(s, r) {
  const { N1, N2, Np, Vc, V5 } = F14, { seg, U1, U2, V2, Ip } = r, over = r.bad, T = over ? (r.ton + r.t) * 1.02 : r.T, ton = r.ton, g = (t) => {
    const o = {}, on = t < ton, y = t - ton; let e = 0, i1 = 0, i2 = 0, ic = 0; if (!on) { let j = -1; while (j + 1 < seg.length && seg[j + 1][0] <= y) j++; if (j < seg.length - 1) { const a = seg[j], b = seg[j + 1], m = (y - a[0]) / (b[0] - a[0]); e = a[3]; i1 = a[1] + (b[1] - a[1]) * m; i2 = a[2] + (b[2] - a[2]) * m; ic = j === 0 ? Ip * (1 - m) : 0; } } else e = -s.Vdc / Np;
    const ip = on ? (Ip * t) / ton : ic, k1 = i1 > 0 || (!on && y < seg[1][0]), k2 = i2 > 0; o.Q1 = [on ? 0.3 : s.Vdc + Np * e, on ? ip : 0]; o.Cc = [Vc, ic]; o.T1 = [-Np * e, ip]; o.D1 = [k1 ? 0.5 : Math.min(0.4, N1 * e - V5), i1, 0, k1 ? U1 : N1 * e]; o.D3 = [k2 ? 0.9 : Math.min(0.8, N2 * e - V2), i2, 0, k2 ? U2 : N2 * e]; o.Co = [V5, i1 - s.I5]; o.C2 = [V2, i2 - s.I2]; o.Cin = [s.Vdc, on ? -ip : 0]; return o;
  }, list = pack(T, [ton, ...seg.map((q) => ton + q[0])], g, ["Q1", "Cc", "T1", "D1", "D3", "Co", "C2", "Cin"], { pri: ["T1"], x: { D1: { k: "wind", un: "V", f: 1 }, D3: { k: "wind", un: "V", f: 1 } } }); for (const p of ["Co", "C2", "Cin"]) centre(list.find((q) => q.part === p));
  return { T, on: ton / T, list: [...list, load(V5, s.I5), { part: "Load2", v: flat(V2), i: flat(s.I2) }] };
}
export const MODEL = { ledge, rering, flyslave };

// ---- Boards: the 5 V output at the back right, the second output at the front right, a shared return between them.
const two = (chokes) => ({
  cu: [[10, 16, -52, 146, -52], [9, 16, 2, 146, 2], [9, 16, 52, 146, 52], [8, 100, -52, 100, 52], [8, 134, -52, 134, 52]],
  parts: [{ id: "D1", t: "diode", x: 28, y: -52, s: 24, lab: [chokes ? "D1, D2" : "D2", 40, -34, 8], at: [3, 0] }, ...(chokes ? [{ id: "L", t: "choke", x: 68, y: -52, s: 0.62, lab: ["L1", 70, -32, 8], at: [4, 0] }] : []), { id: "Co", t: "can", x: 100, y: -28, s: 0.86, ...(chokes ? {} : { at: [4, 0] }) }, { id: "Load", t: "load", x: 134, y: -24, lab: ["5 V", 118, -10, 8] },
    { id: "D3", t: "diode", x: 28, y: 48, s: 18, lab: [chokes ? "D3, D4" : "D3", 30, 68, 8], at: [290, 1] }, ...(chokes ? [{ id: "L2", t: "choke", x: 68, y: 50, s: 0.5, lab: ["L2", 68, 68, 8], at: [448, 1] }] : []), { id: "C2", t: "can", x: 100, y: 26, s: 0.7, ...(chokes ? {} : { at: [448, 1] }) }, { id: "Load2", t: "load", x: 134, y: 28, lab: [chokes ? "23 V" : "15 V", 128, 68, 9], at: [606, 1] }],
  loops: [["D1", 1, [[16, -52], [134, -52], [134, 2], [16, 2]]], ["D3", 1, [[16, 52], [134, 52], [134, 2], [16, 2]]]],
});
const pp = two(true), fb = two(false), via = [[[-52, -50], [-52, -62], [16, -62], [16, -54]], [[-46, -30], [-46, 2], [16, 2]], [[-56, -26], [-56, 52], [16, 52]]];
export const PLAN = {
  ledge: {
    cu: [[11, -146, -69, -57, -69], [11, -146, -4, -4, -4], [9, -138, -69, -138, -4], [8, -104, -35, -70, -35], [9, -107, -35, -107, -4], [8, -54, -35, -20, -35], [9, -15, -35, -15, -4], ...pp.cu], via: [...via, [[-98, 30], [-99, 8], [-99, -30]], [[-88, 38], [-30, 38], [-26, 10], [-26, -30]]],
    parts: [{ id: "_in", t: "term", x: -138, y: -68, lab: ["In", -126, 14, 9] }, { id: "_cin", t: "can", x: -138, y: -36, s: 0.9 }, { id: "_ret", t: "term", x: -138, y: -3 }, { id: "Q1", t: "sink", x: -104, y: -40, s: 28, lab: ["Q1", -104, 13, 9], at: [0, 0] }, { id: "T1", t: "xfmr", x: -62, y: -42, lab: ["T1", -66, -14, 9], at: [1, 0] }, { id: "Q2", t: "sink", x: -20, y: -40, s: 28, lab: ["Q2", -18, 13, 9], at: [2, 0] }, { id: "_pwm", t: "chip", x: -104, y: 38, lab: ["PWM", -104, 62, 8] }, ...pp.parts],
    loops: [["Q1", 1, [[-138, -69], [-67, -69], [-67, -35], [-107, -35], [-107, -4], [-138, -4]]], ["Q2", 1, [[-138, -69], [-57, -69], [-57, -35], [-15, -35], [-15, -4], [-138, -4]]], ...pp.loops],
  },
  rering: {
    cu: [[11, -146, -40, 146, -40], [11, -146, 40, 146, 40], [9, -128, -40, -128, 40], [9, -30, -40, -30, 40], [9, 6, -40, 6, 40], [9, 98, -40, 98, 40], [9, 132, -40, 132, 40]], via: [],
    parts: [{ id: "_T", t: "xfmr", x: -128, y: 0, s: 0.95, lab: ["T1", -126, 34, 11] }, { id: "Lk", t: "drum", x: -84, y: -40, s: 0.62, lab: ["Leakage", -78, -18, 10], at: [0, 0] }, { id: "D2", t: "diode", x: -30, y: 0, s: 30, lab: ["D2", -30, 62, 12], at: [1, 0] }, { id: "R6", t: "hot", x: 6, y: -22, s: 0.8, lab: ["R7", 22, -20, 9], at: [2, 0], pad: [12, 16] }, { id: "C6", t: "film", x: 6, y: 20, s: 0.7, lab: ["C7", 24, 24, 9], at: [172, 1], pad: [12, 16] }, { id: "L", t: "choke", x: 56, y: -40, s: 0.76, lab: ["L1", 58, -12, 11], at: [3, 0] }, { id: "_Co", t: "can", x: 98, y: 2, lab: ["Co", 96, 62, 11] }, { id: "Load", t: "load", x: 132, y: 4, lab: ["Load", 130, 62, 10], at: [4, 0] }],
    loops: [["Lk", 1, [[-128, -40], [-30, -40], [-30, 40], [-128, 40]]], ["R6", 1, [[-30, -40], [6, -40], [6, 40], [-30, 40]]], ["L", 1, [[-30, 40], [-30, -40], [132, -40], [132, 40], [-30, 40]]]],
  },
  flyslave: {
    cu: [[11, -146, -69, -57, -69], [11, -146, -4, -92, -4], [9, -138, -69, -138, -4], [8, -104, -35, -70, -35], [9, -107, -35, -107, -4], ...fb.cu], via: [...via, [[-98, 34], [-99, 10], [-99, -30]]],
    parts: [{ id: "_in", t: "term", x: -138, y: -68, lab: ["In", -126, 14, 9] }, { id: "Cin", t: "can", x: -138, y: -36, s: 0.9 }, { id: "_ret", t: "term", x: -138, y: -3 }, { id: "Q1", t: "sink", x: -104, y: -40, s: 30, lab: ["Q1", -106, 14, 10], at: [0, 0] }, { id: "Cc", t: "film", x: -82, y: -14, s: 0.62, lab: ["Clamp", -78, 8, 8], at: [14, 1] }, { id: "T1", t: "xfmr", x: -54, y: -42, lab: ["T1", -48, -14, 10], at: [1, 0] }, { id: "_pwm", t: "chip", x: -104, y: 40, lab: ["PWM", -104, 64, 8] }, ...fb.parts],
    loops: [["Q1", 1, [[-138, -69], [-54, -69], [-54, -35], [-107, -35], [-107, -4], [-138, -4]]], ...fb.loops],
  },
};
export const PROBLEMS = [
  { id: "ledge", ch: 14, controls: [c("I5", "I<sub>5</sub>", "A", 1.2, 10, 0.02, 1.64), c("I2", "I<sub>23</sub>", "A", 0.4, 2, 0.01, 0.43), c("Lm", "L<sub>m</sub>", "µH", 40, 400, 1, 70, 1e-6, "added"), c("Vdc", "V<sub>dc</sub>", "V", 41, 60, 0.5, 48), c("C", "C", "nF", 2, 20, 0.5, 7, 1e-9, "added")] },
  { id: "rering", ch: 14, controls: [c("R", "R<sub>7</sub>", "Ω", 5, 200, 1, 24), c("Cs", "C<sub>7</sub>", "nF", 0.2, 5, 0.1, 1, 1e-9), c("L", "L<sub>s</sub>", "nH", 20, 200, 5, 50, 1e-9, "added"), c("Cd", "C<sub>d</sub>", "pF", 200, 1000, 20, 400, 1e-12, "added"), c("Irr", "I<sub>rr</sub>", "A", 0, 5, 0.1, 1, 1, "added")], toggle: { key: "snub", options: ["no", "yes"], val: "no" } },
  { id: "flyslave", ch: 14, controls: [c("I5", "I<sub>5</sub>", "A", 0.5, 8, 0.02, 2.08), c("I2", "I<sub>15</sub>", "A", 0.05, 1.5, 0.01, 0.39), c("La", "L<sub>5</sub>", "nH", 10, 400, 5, 250, 1e-9, "added"), c("Lb", "L<sub>15</sub>", "nH", 20, 6000, 10, 150, 1e-9, "added"), c("Vdc", "V<sub>dc</sub>", "V", 38, 60, 1, 48)] },
];
export const CHALLENGE = {
  ledge: [
    { keep: { I5: 1.2, I2: 0.4, Vdc: 48 }, need: [["low", ">=", 28]], sol: { Lm: 200 } },
    { keep: { Lm: 70, I2: 0.43, Vdc: 48 }, need: [["cut", "<=", 0.0001]], sol: { I5: 6 } },
    { keep: { I2: 1.9, Vdc: 48 }, need: [["V2", ">=", 24.2]], sol: { I5: 9.6 } }],
  rering: [
    { keep: { snub: "yes", Irr: 3, L: 50, Cd: 400 }, need: [["pk", "<=", 30], ["Pr", "<=", 0.3]], sol: { Cs: 4, R: 12 } },
    { keep: { snub: "no", Irr: 3, Cd: 400 }, need: [["pk", "<=", 45]], sol: { L: 30 } },
    { keep: { snub: "yes", Irr: 1, L: 50, Cd: 400 }, need: [["tail", "<=", 30e-9], ["Pr", "<=", 0.1]], sol: { Cs: 1.6, R: 14 } }],
  flyslave: [
    { keep: { I5: 6.58, I2: 0.5, Lb: 150 }, need: [["V2", "<=", 17]], sol: { La: 30 } },
    { keep: { I5: 6.58, I2: 0.5, La: 250 }, need: [["V2", "<=", 18.5]], sol: { Lb: 3500 } },
    { keep: { I5: 6.58, La: 250, Lb: 150 }, need: [["V2", "<=", 20]], sol: { I2: 1.5 } }],
};
