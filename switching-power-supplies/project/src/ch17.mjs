// Chapter 17: small regulators with the switch inside the chip. Pure models in SI units, boards as data, sliders and challenges. Text is in ch17.en.mjs.
import { span, pack, load, centre, bisect } from "./lib.mjs";
const c = (key, sym, unit, min, max, step, val, scale = 1, source = "book") => ({ key, sym, unit, min, max, step, val, scale, source });
const PI = Math.PI, T5 = 1e-5; // 100 kHz for the LT1170 and LT1074

// ---- LT1170 boost, Figs. 17.3 to 17.5: 50 uH, 12 V out. Switch resistance, base drive and control current follow the book; the diode and coil losses are added.
export const B17 = { Vo: 12.35, Rsw: 0.16, Vd: 0.5, Rl: 0.03, Ilim: 5, beta: 40 };
const chipAmps = (I, D) => 0.006 + 0.0015 * I + (I * D) / B17.beta;
function chipboost({ Vin, Io, L }) {
  const { Vo, Rsw, Vd, Rl, Ilim } = B17, T = T5, D0 = bisect((d) => (Vo + Vd) * (1 - d) - Vin + (Io / (1 - d)) * (Rsw * d + Rl), 0.02, 0.86, 50), Iav = Io / (1 - D0), Von = Vin - Iav * (Rsw + Rl), dI0 = (Von * D0 * T) / L, dry = Iav < dI0 / 2;
  let ton = D0 * T, toff = T - ton, hi = Iav + dI0 / 2, lo = Iav - dI0 / 2; if (dry) { hi = Math.sqrt((2 * Io * T * (Vo + Vd - Vin)) / L); lo = 0; ton = (L * hi) / Vin; toff = (L * hi) / (Vo + Vd - Vin); }
  const D = ton / T, ms = (hi * hi + hi * lo + lo * lo) / 3, Psw = Rsw * ms * D, Pcc = Vin * chipAmps((hi + lo) / 2, D), Pd = Vd * Io, Pl = Rl * ms * ((ton + toff) / T), Po = Vo * Io, Pin = Po + Psw + Pcc + Pd + Pl;
  return { T, Ton: ton, Tr: dry ? toff : 0, ton, toff, D, hi, lo, dry, dI: hi - lo, Iav, Iin: Pin / Vin, Psw, Pcc, Pd, Po, Pchip: Psw + Pcc, eff: Po / Pin, Icrit: (dI0 / 2) * (1 - D0), Vo, Io, bad: hi > Ilim || D0 > 0.85, waves: boostW };
}
// Waveforms of a boost stage; r gives T, ton, toff, hi, lo, dry, Vo, Io, s.Vin; r.esr and r.C add the ripple of the output capacitor.
function boostW(s, r) {
  const { T, ton, toff, hi, lo, dry, Vo, Io } = r, Vin = s.Vin, e2 = dry ? ton + toff : T, Vd = r.Vd ?? B17.Vd, von = r.Rsw ?? B17.Rsw, vl = Vin * ton, m = dry ? 0 : (vl - (Vo + Vd - Vin) * (T - ton)) / T, ic = (t) => (t < ton ? 0 : t < e2 ? hi + ((lo - hi) * (t - ton)) / (e2 - ton) : 0) - Io, g = (t) => {
    const on = t < ton, fall = !on && t < e2, i = on ? lo + ((hi - lo) * t) / ton : fall ? ic(t) + Io : 0, q = on ? -Io * t : -Io * ton + (fall ? ((hi + i) / 2) * (t - ton) - Io * (t - ton) : ((hi + lo) / 2) * (e2 - ton) - Io * (t - ton)), rip = r.esr ? r.esr * ((fall ? i : 0) - Io) + q / r.C : 0;
    return { L: [on ? Vin - m : fall ? Vin - Vo - Vd - m : 0, i], U1: [on ? Math.max(0.1, von * i) : fall ? Vo + Vd : Vin, on ? i : 0], D1: [on ? -Vo : fall ? B17.Vd : Vin - Vo, fall ? i : 0], Co: [Vo + rip, (fall ? i : 0) - Io, 0, rip], Cin: [Vin, 0] };
  }, list = pack(T, [...span(0, ton, 12), ...span(ton, e2, 24)], g, ["L", "U1", "D1", "Co"], { p: ["U1"], x: r.esr ? { Co: { k: "ripple17", un: "mV", f: 1000 } } : {} });
  centre(list.find((q) => q.part === "Co")); return { T, on: ton / T, list: [...list, load(Vo, Io)] };
}

// ---- How hot the chip gets, Sec. 17.3.3. A continuous boost whose switch current is given.
export const H17 = { Ta: 50, Tj: 90, jc: 2, L: 50e-6 };
function chipheat({ Isw, Vin, Vo, th }) {
  const { Ta, Tj, jc, L } = H17, T = T5, D = 1 - Vin / Vo, V = B17.Rsw * Isw, Psw = V * Isw * D, Icc = chipAmps(Isw, D), Pcc = Vin * Icc, P = Psw + Pcc, dI = Math.min((Vin * D * T) / L, 2 * Isw), tj = Ta + P * th + jc * Psw, Io = Isw * (1 - D);
  return { T, Ton: D * T, Tr: 0, ton: D * T, toff: T - D * T, hi: Isw + dI / 2, lo: Isw - dI / 2, dry: false, D, V, Psw, Icc, Pcc, P, tj, tcase: Ta + P * th, need: (Tj - jc * Psw - Ta) / P, Io, Vo, Po: Vo * Io, bad: tj > Tj, waves: boostW };
}

// ---- Output ripple of a boost comes from the ESR, Sec. 17.3.6.2. ESR = k / (C V^0.6).
export const R17 = { Vo: 15, L: 50e-6, k: { vpr: 200e-6, spr: 400e-6 } };
function esrboost({ C, Vr, Io, Vin, type }) {
  const { Vo, L } = R17, T = T5, esr = R17.k[type] / (C * Math.pow(Vr, 0.6)), D = 1 - Vin / Vo, Iin = Io / (1 - D), dI0 = (Vin * D * T) / L; let ton = D * T, hi = Iin + dI0 / 2, lo = Iin - dI0 / 2, toff = T - ton; const dry = lo < 0;
  if (dry) { hi = Math.sqrt((2 * Io * T * (Vo - Vin)) / L); lo = 0; ton = (L * hi) / Vin; toff = (L * hi) / (Vo - Vin); }
  const step = esr * hi, sag = (Io * ton) / C, ms = ((hi * hi + hi * lo + lo * lo) / 3) * (toff / T); let mx = -1e9, mn = 1e9; for (let j = 0; j <= 80; j++) { const x = (toff * j) / 80, i = hi + ((lo - hi) * x) / toff, v = esr * (i - Io) + (-Io * ton + ((hi + i) / 2 - Io) * x) / C; mx = Math.max(mx, v); mn = Math.min(mn, v); } mn = Math.min(mn, -esr * Io - sag, -esr * Io);
  if (dry) mx = Math.max(mx, -esr * Io - (Io * ton - ((hi / 2) * toff - Io * toff)) / C);
  return { T, Ton: ton, Tr: dry ? toff : 0, ton, toff, hi, lo, dry, D: ton / T, esr, step, sag, pp: mx - mn, book: Io * (1 + Vo / Vin) * esr, Irms: Math.sqrt(Math.max(0, ms - Io * Io)), Pc: Math.max(0, ms - Io * Io) * esr, Io, Vo, C, Rsw: 0.1, Vd: 0, bad: mx - mn > 0.15, waves: boostW };
}

// ---- 24 to 15 V buck: the Darlington switch of the LT1074 against a pair of MOSFETs, Secs. 17.3.7 to 17.3.9 and Fig. 17.10c.
export const D17 = { Vo: 15, Ta: 50, Tj: 90, jc: 2.5, ts: 0.06e-6, L: 50e-6, Rds: 0.05 };
const vce = (I) => 1.49 + 0.142 * I; // through the book's 1.7 V at 1.5 A and 2.2 V at 5 A
function darl({ Vin, Io, th, sw }) {
  const { Vo, Ta, Tj, jc, ts, L, Rds } = D17, T = T5, D = Vo / Vin, fet = sw === "fet", V = fet ? Rds * Io : vce(Io), Psw = V * Io * D, Icc = fet ? 0.004 : 0.007 + 0.005 * D + (2 * Io * ts) / T, Pcc = Vin * Icc, Pd = fet ? Rds * Io * Io * (1 - D) : 0.5 * Io * (1 - D), Pts = fet ? (Vin * Io * 2 * ts) / 2 / T : 0, P = Psw + Pcc + Pts, dI = Math.min((Vo * (1 - D) * T) / L, 2 * Io), Po = Vo * Io;
  return { T, Ton: D * T, Tr: 0, D, V, Psw: Psw + Pts, Icc, Pcc, Pd, P, tj: Ta + P * th + jc * (Psw + Pts), tcase: Tj - jc * (Psw + Pts), need: Math.max(0, (Tj - jc * (Psw + Pts) - Ta) / P), Po, eff: Po / (Po + P + Pd), dI, bad: Ta + P * th + jc * (Psw + Pts) > Tj, waves: buckW, hi: Io + dI / 2, lo: Io - dI / 2, ton: D * T, toff: T - D * T, Vo, Vq: V, Vf: fet ? Rds * Io : 0.5, first: "U1", second: "D1" };
}
// Waveforms of a buck stage; first and second name the two switches. r.sleep adds a pause.
function buckW(s, r) {
  const { T, ton, toff, hi, lo, Vo, Vq, Vf } = r, Io = s.Io, Vin = s.Vin, e2 = r.sleep ? ton + toff : T, g = (t) => {
    const on = t < ton, fall = !on && t < e2, i = on ? lo + ((hi - lo) * t) / ton : fall ? hi + ((lo - hi) * (t - ton)) / (e2 - ton) : 0, k = (((Vin - Vo) * ton) - Vo * (e2 - ton)) / e2, o = { L: [on ? Vin - Vo - k : fall ? -Vo - k : 0, i], Co: [Vo, i - Io], Rs: [i * (s.Rs || 0), i] };
    o[r.first] = [on ? Vq : fall ? Vin : Vin - Vo, on ? i : 0]; o[r.second] = r.second === "D1" ? [on ? -Vin : Vf, fall ? i : 0] : [on ? Vin : fall ? -Vf : Vo, fall ? i : 0]; return o;
  }, list = pack(T, [ton, e2], g, [r.first, r.second, "L", "Co", ...(s.Rs ? ["Rs"] : [])]);
  return { T, on: ton / T, list: [...list, load(Vo, Io)] };
}

// ---- LTC1148: fixed off-time, variable frequency, Fig. 17.12 and Eqs. 17.5 to 17.9.
export const F17 = { Vo: 5, It: 0.25e-3, dVt: 3, Vmax: 0.1, Vmin: 0.025 };
function fixoff({ Vin, Io, Ct, L, Rs }) {
  const { Vo, It, dVt, Vmax, Vmin } = F17, toff = (Ct * dVt) / It, D = Vo / Vin, f0 = (1 - D) / toff, T0 = 1 / f0, dI = (Vo * toff) / L, Ip = Math.max(Vmin / Rs, dI), burst = Io < Ip / 2, lim = Vmax / Rs; let T = T0, ton = T0 - toff, tf = toff, hi = Io + dI / 2, lo = Io - dI / 2;
  if (burst) { hi = Ip; lo = 0; ton = (L * Ip) / (Vin - Vo); tf = (L * Ip) / Vo; T = Math.max(ton + tf, ((Ip / 2) * (ton + tf)) / Io); }
  return { T, Ton: ton, Tr: burst ? tf : 0, ton, toff: tf, tset: toff, f: 1 / T, f0, D, dI, hi, lo, sleep: burst, nap: burst ? 1 - (ton + tf) / T : 0, Imin: Ip / 2, lim, room: lim - hi, Lneed: (Vo * toff) / (Vmin / Rs), Prs: Rs * Io * Io, Vo, Vq: 0.05 * Io, Vf: 0.05 * Io, first: "Q1", second: "Q2", bad: hi > lim || (!burst && f0 < 20e3), waves: buckW };
}

// ---- Stabilizing by looking, Sec. 17.3.12 and Fig. 17.15: a 10% load step at 50 Hz on the 12 V boost. Amplifier and switch gains, and the right-half-plane zero of the boost, are added.
export const S17 = { gm: 4.4e-3, gi: 8, D: 0.6, beta: 1.24 / 12, C: 1e-3, esr: 0.02, R: 14.6, dI: 0.08, wz: 2 * PI * 7400, tau: 16e-6, T: 20e-3 };
const openLoop = (R3, C2, w) => { const { gm, gi, D, beta, C, esr, R, wz, tau } = S17, k = gi * (1 - D) * gm * beta, mul = ([a, b], [x, y]) => [a * x - b * y, a * y + b * x], inv = ([a, b]) => { const m = a * a + b * b; return [a / m, -b / m]; }; let h = [k * R3, -k / (w * C2)]; h = mul(h, inv([1, w * tau])); h = mul(h, [1, -w / wz]); const zc = [esr, -1 / (w * C)]; return mul(h, inv([1 / R + inv(zc)[0], inv(zc)[1]])); };
function rctune({ R3, C2 }) {
  const { gm, gi, D, beta, C, esr, R, dI, wz, tau, T } = S17, k = gi * (1 - D), dt = 5e-6, N = T / dt; let v = 0, q = 0, y = 0, out = [], blow = false;
  for (let p = 0; p < 6; p++) { out = []; for (let j = 0; j <= N; j++) { const st = j < N / 2 ? dI : 0, vc = -gm * beta * (v + 0) * R3 + q, dy = (vc - y) / tau, io = k * (y - dy / wz) - st, vo = (v + esr * io) / (1 + esr / R), ic = io - vo / R; out.push([vo, ic, y]); if (j === N) break; const vc2 = -gm * beta * vo * R3 + q; q += (-gm * beta * vo * dt) / C2; y += (dt * (vc2 - y)) / tau; v += (dt * ic) / C; if (Math.abs(v) > 0.6 || Math.abs(y) > 2) { blow = true; v = Math.max(-0.6, Math.min(0.6, v)); y = Math.max(-2, Math.min(2, y)); q = Math.max(-2, Math.min(2, q)); } } }
  const mean = out.reduce((a, b) => a + b[0], 0) / out.length, h = out.slice(0, N / 2), pk = Math.max(...h.map((x) => -x[0])), back = Math.max(0, ...h.map((x) => x[0])); let ts = 0; h.forEach((x, j) => { if (Math.abs(x[0]) > 5e-3) ts = j * dt; });
  const mag = (w) => Math.hypot(...openLoop(R3, C2, w)); let a = Math.log(2 * PI * 5), b = Math.log(2 * PI * 80e3); for (let j = 0; j < 50; j++) { const m = (a + b) / 2; if (mag(Math.exp(m)) > 1) a = m; else b = m; } const wc = Math.exp(a), H = openLoop(R3, C2, wc); let ph = (Math.atan2(H[1], H[0]) * 180) / PI; if (ph > 0) ph -= 360; const pm = 180 + ph;
  return { T, Ton: T / 2, Tr: 0, out, mean, pk, back, ts, slow: ts > 9.5e-3, fc: wc / 2 / PI, fz: 1 / (2 * PI * R3 * C2), pm, ring: back / Math.max(pk, 1e-6), blow, latch: blow, bad: pm < 20 || blow, waves: stepW };
}
function stepW(s, r) {
  const { T, out } = r, { dI, D } = S17, N = out.length - 1, Io = 0.8, Vo = 12, g = (t) => { const j = Math.min(N, Math.round((t / T) * N)), [v, ic, y] = out[j], st = t < T / 2 ? dI : 0; return { Load: [Vo + v, Io + st, 0, v], Co: [Vo + v, ic, 0, v], Ctl: [1.3 + y, 0], U1: [5, (Io + st + ic) / (1 - D)] }; };
  const cuts = [...span(0, T / 2, 220), ...span(T / 2, T, 220)], list = pack(T, cuts, g, ["U1", "Ctl", "Co", "Load"], { x: { Load: { k: "dev17", un: "mV", f: 1000 } } }); if (!r.blow) centre(list.find((q) => q.part === "Co"));
  return { T, on: 0.5, list };
}
export const MODEL = { chipboost, chipheat, esrboost, darl, fixoff, rctune };

// ---- Boards. Power enters at the left; the chip is the part with the heat sink.
const rail = [[11, -146, -40, 146, -40], [11, -146, 46, 146, 46], [9, -108, -40, -108, 46], [9, 82, -40, 82, 46], [9, 128, -40, 128, 46]];
const ends = [{ id: "_in", t: "term", x: -140, y: -40 }, { id: "_cin", t: "can", x: -108, y: 4, s: 0.8, lab: ["Cin", -106, 64, 8] }, { id: "_ret", t: "term", x: -140, y: 46, lab: ["In", -136, 64, 9] }], tail = [{ id: "Co", t: "can", x: 82, y: 4, lab: ["Co", 82, 64, 10], at: [3, 0] }, { id: "Load", t: "load", x: 128, y: 4, lab: ["Load", 126, 64, 9], at: [4, 0] }];
const div = [{ id: "_ra", t: "chipR", x: 40, y: 12 }, { id: "_rb", t: "chipR", x: 40, y: 28, lab: ["Divider", 46, 1, 7] }], boost = (more = [], cu = []) => ({
  cu: [...rail, [9, -16, -40, -16, 46], ...cu], via: [[[40, 6], [40, -32]], [[34, 20], [2, 20]]],
  parts: [...ends, { id: "L", t: "choke", x: -62, y: -40, s: 0.62, lab: ["L1", -62, -16, 10], at: [0, 0] }, { id: "U1", t: "sink", x: -16, y: 10, lab: ["Regulator", -20, 64, 9], at: [1, 0] }, { id: "D1", t: "small", x: 34, y: -40, o: { along: true }, lab: ["D1", 34, -24, 9], at: [2, 0] }, ...div, ...tail, ...more],
  loops: [["U1", 1, [[-140, -40], [-16, -40], [-16, 46], [-140, 46]]], ["D1", 1, [[-140, -40], [128, -40], [128, 46], [-140, 46]]]],
});
const buck = (fet) => ({
  cu: [...rail, [9, -10, -40, -10, 46]], via: [[[40, 6], [40, -32]], [[34, 20], [8, 20], [8, 30], [-40, 30]]],
  parts: [...ends, { id: fet ? "Q1" : "U1", t: "sink", x: -62, y: -40, ...(fet ? { s: 15 } : {}), lab: [fet ? "Q1" : "Regulator", -62, -16, fet ? 10 : 8], at: [0, 0] }, { id: fet ? "Q2" : "D1", t: fet ? "sink" : "diode", x: -10, y: 10, s: fet ? 15 : 20, lab: [fet ? "Q2" : "D1", -10, 64, 10], at: [1, 0] }, { id: "L", t: "choke", x: 34, y: -40, s: 0.62, lab: ["L1", 34, -16, 10], at: [2, 0] }, ...(fet ? [{ id: "Rs", t: "chipR", x: 62, y: -40, lab: ["Rs", 62, -26, 8], at: [448, 1] }, { id: "_u", t: "chip", x: -54, y: 26, lab: ["LTC1148", -50, 0, 7] }, { id: "_ct", t: "chipC", x: -72, y: 38, s: 0.7 }] : []), ...div, ...tail],
  loops: [[fet ? "Q1" : "U1", 1, [[-140, -40], [128, -40], [128, 46], [-140, 46]]], [fet ? "Q2" : "D1", 1, [[-10, 46], [-10, -40], [128, -40], [128, 46], [-10, 46]]]],
});
const rc = boost([{ id: "Ctl", t: "chipR", x: -62, y: 14, lab: ["R3", -46, 6, 8], at: [172, 1] }, { id: "_c2", t: "chipC", x: -62, y: 32, s: 0.9, lab: ["C2", -78, 38, 8] }]);
rc.parts = rc.parts.map((p) => { const q = { ...p }; if (p.id === "L" || p.id === "D1") { q.id = "_" + p.id; delete q.at; } return q; }); rc.loops = [["U1", 1, [[-140, -40], [128, -40], [128, 46], [-140, 46]]]];
export const PLAN = { chipboost: boost(), chipheat: boost(), esrboost: boost(), darl: buck(false), fixoff: buck(true), rctune: rc };

export const PROBLEMS = [
  { id: "chipboost", ch: 17, controls: [c("Io", "I<sub>o</sub>", "A", 0.02, 1.2, 0.002, 0.824), c("Vin", "V<sub>in</sub>", "V", 4, 8, 0.1, 5), c("L", "L<sub>1</sub>", "µH", 10, 200, 2, 50, 1e-6)] },
  { id: "chipheat", ch: 17, controls: [c("Isw", "I<sub>sw</sub>", "A", 0.5, 5, 0.1, 5), c("th", "θ<sub>sink</sub>", "°C/W", 1, 60, 0.5, 40), c("Vin", "V<sub>in</sub>", "V", 3, 12, 0.5, 5), c("Vo", "V<sub>o</sub>", "V", 13, 40, 1, 15)] },
  { id: "esrboost", ch: 17, controls: [c("C", "C<sub>1</sub>", "µF", 50, 2000, 10, 200, 1e-6), c("Vr", "V<sub>rated</sub>", "V", 16, 63, 1, 25), c("Io", "I<sub>o</sub>", "A", 0.1, 3, 0.02, 1.66), c("Vin", "V<sub>in</sub>", "V", 3, 12, 0.5, 5)], toggle: { key: "type", options: ["vpr", "spr"], val: "vpr" } },
  { id: "darl", ch: 17, controls: [c("Io", "I<sub>o</sub>", "A", 0.5, 5, 0.1, 5), c("th", "θ<sub>sink</sub>", "°C/W", 1, 60, 0.5, 10), c("Vin", "V<sub>in</sub>", "V", 17, 40, 1, 22)], toggle: { key: "sw", options: ["darl", "fet"], val: "darl" } },
  { id: "fixoff", ch: 17, controls: [c("Vin", "V<sub>in</sub>", "V", 5.5, 18, 0.1, 10), c("Io", "I<sub>o</sub>", "A", 0.02, 3, 0.02, 1.5), c("Ct", "C<sub>t</sub>", "pF", 100, 1000, 10, 470, 1e-12), c("L", "L", "µH", 20, 200, 2, 62, 1e-6), c("Rs", "R<sub>sense</sub>", "mΩ", 20, 100, 5, 50, 1e-3)] },
  { id: "rctune", ch: 17, controls: [c("R3", "R<sub>3</sub>", "kΩ", 0.2, 20, 0.2, 1, 1e3), c("C2", "C<sub>2</sub>", "µF", 0.01, 2, 0.01, 2, 1e-6)] },
];
export const CHALLENGE = {
  chipboost: [
    { keep: { Vin: 5, L: 50 }, need: [["dry", "is", true], ["Io", ">=", 0.09]], sol: { Io: 0.1 } },
    { keep: { Vin: 5, Io: 0.082 }, need: [["dry", "is", false]], sol: { L: 90 } },
    { keep: { Io: 0.824, L: 50 }, need: [["Pchip", "<=", 0.35]], sol: { Vin: 7.5 } }],
  chipheat: [
    { keep: { Isw: 5, Vin: 5, Vo: 15 }, need: [["tj", "<=", 90]], sol: { th: 10 } },
    { keep: { th: 40, Vin: 5, Vo: 15 }, need: [["tj", "<=", 90], ["Po", ">=", 9.5]], sol: { Isw: 2 } },
    { keep: { th: 25, Isw: 3, Vo: 15 }, need: [["Po", ">=", 28], ["tj", "<=", 95]], sol: { Vin: 10 } }],
  esrboost: [
    { keep: { Io: 1.66, Vin: 5, Vr: 25, type: "vpr" }, need: [["pp", "<=", 0.15]], sol: { C: 1200 } },
    { keep: { Io: 1.66, Vin: 5, C: 700, type: "vpr" }, need: [["pp", "<=", 0.15]], sol: { Vr: 50 } },
    { keep: { C: 400, Vr: 25, Vin: 5, type: "spr" }, need: [["pp", "<=", 0.3]], sol: { Io: 0.56 } }],
  darl: [
    { keep: { sw: "darl", Io: 5, Vin: 22 }, need: [["tj", "<=", 90]], sol: { th: 2 } },
    { keep: { sw: "darl", th: 10, Vin: 22 }, need: [["tj", "<=", 90], ["Po", ">=", 25]], sol: { Io: 2 } },
    { keep: { Io: 5, th: 10, Vin: 22 }, need: [["eff", ">=", 0.95]], sol: { sw: "fet" } }],
  fixoff: [
    { keep: { Io: 1.5, Ct: 470, L: 62, Rs: 50 }, need: [["f0", "<=", 40e3], ["f0", ">=", 25e3]], sol: { Vin: 6.2 } },
    { keep: { Vin: 10, Io: 1.5, Rs: 50 }, need: [["f0", ">=", 200e3], ["dI", "<=", 0.5]], sol: { Ct: 200, L: 30 } },
    { keep: { Vin: 10, Ct: 470, L: 62, Rs: 50 }, need: [["nap", ">=", 0.75]], sol: { Io: 0.06 } }],
  rctune: [
    { keep: { R3: 1 }, need: [["ts", "<=", 3.5e-3], ["ring", "<=", 0.2]], sol: { C2: 0.6 } },
    { keep: {}, need: [["pk", "<=", 0.015], ["pm", ">=", 50]], sol: { R3: 6, C2: 0.2 } },
    { keep: { C2: 0.1 }, need: [["pm", ">=", 60]], sol: { R3: 8 } }],
};
