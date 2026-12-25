// Chapter 5: current-mode control and current-fed converters. Pure functions in SI units, no drawing and no text.
import { trace, flat } from "./ch2.mjs";

// Peak-current control of a buck stage, Figs. 5.5 and 5.6. The outer loop is frozen: it holds the level that gave 10 A at 30 V.
// comp: slope taken off the control level, as a share of the choke's down-slope. The book's choice is one half.
export const M5 = { Vo: 12, Io: 10, V0: 30, T: 20e-6 };
export function peak({ Vdc, comp, L, dist }) {
  const { Vo, Io, V0, T } = M5, m1 = (Vdc - Vo) / L, m2 = Vo / L, mc = comp * m2, D = Vo / Vdc, Ton = D * T, t0 = (Vo / V0) * T, Ic = Io + (m2 * (T - t0)) / 2 + mc * t0;
  const Iav0 = Ic - mc * Ton - (m2 * (T - Ton)) / 2, v0 = Iav0 - (m1 * Ton) / 2, g = (m2 - mc) / (m1 + mc), left = Math.abs(g), pulses = []; let v = v0 + dist;
  const step = () => { const t = Math.min(T, Math.max(0, (Ic - v) / (m1 + mc))), pk = v + m1 * t, z = Math.min(T, t + pk / m2), e = Math.max(0, pk - m2 * (T - t)), o = { v, t, pk, z, e }; v = e; return o; };
  for (let i = 0; i < 12; i++) pulses.push(step()); for (let i = 0; i < 1500; i++) step();
  const late = Array.from({ length: 256 }, step), pks = late.map((q) => q.pk), hunt = Math.max(...pks) - Math.min(...pks), two = late.slice(-2), mean = (q) => ((q.v + q.pk) * q.t + (q.pk + q.e) * (q.z - q.t)) / 2 / T;
  return { cf: "peak", T: 2 * T, Tp: T, Ton, D, left, need: Math.max(0, (m2 - m1) / 2 / m2), Iav: late.reduce((a, q) => a + mean(q), 0) / 256, hunt: hunt < 1e-6 ? 0 : hunt, dI: m1 * Ton, Ic, mc, m1, m2, v0, pulses, two, Il: (mean(two[0]) + mean(two[1])) / 2, bad: left >= 1 - 1e-9 };
}

// Turn-on of the buck transistor in front of a bridge, Eqs. 5.10 to 5.12. L2 in the diode's path takes the voltage instead of Q5.
export function turnon({ V1, IL, tr, f, L2, Rc, fit }) {
  const T = 1 / f, V2 = 200, on = fit === "yes", l = on ? L2 : 0, tau = on ? L2 / Rc : 0; let e = 0, te = tr, Vx = V1, Ton = 0;
  // How far L2 charges depends on the off-time, and the on-time depends on that charge, so step to where both agree.
  for (let i = 0; i < 60; i++) { const li = l * IL * (1 - e); te = Math.max(tr, li / V1); Vx = on ? Math.max(1, V1 - li / te) : V1; Ton = Math.min(0.97 * T, (V2 * T + li + Vx * te) / V1); if (on) e = (e + Math.exp(-(T - Ton) / tau)) / 2; }
  const toff = T - Ton;
  const Pq = (Vx * IL * te) / 2 / T, Pr = on ? ((l * IL * IL) / 2 / T) * (1 - e * e) : 0;
  return { cf: "turnon", T, Ton, toff, te, Vx, V2, tau, e, Pq, Pr, Pt: Pq + Pr, Vq: V1 + (on ? Rc * IL : 0), chg: 1 - e, t95: 3 * tau, Ldes: (V1 * tr) / IL, on };
}

// Fig. 5.8 against Fig. 5.10: a bridge fed from a capacitor and one fed from a choke, both 2 kW from a doubled 120 V line.
export const O5 = { V1: 336, tf: 0.3e-6, Vz: 30, Lw: 200e-9, L1: 500e-6, Vo: 200, T: 20e-6 };
export function overlap({ ov, Po, tf, kind }) {
  const { V1, Vz, Lw, T, Vo } = O5, h = T / 2, Vhi = 1.1 * V1, Vlo = 0.9 * V1, d = Math.max(0, -ov), o = Math.max(0, ov);
  if (kind === "full") { const Ip = (1.56 * Po) / Vlo; return { hb: "full", T, h, Ton: h - d, Tr: d, Ip, half: Vhi, bus: Vhi, dV: 0, Vcb: 0, off: 0, ov: o, Ish: (Vhi * o) / Lw, Pq: (4 * Vhi * Ip * tf) / 2 / T, Pe: (Vhi * Ip * tf) / 2 / T, Pz: 0, Vtop: Vhi, bad: o > 0, Vo }; }
  const V2 = 0.75 * Vlo, IL = Po / 0.8 / (V2 * (1 - (d + o) / h)), Vc = Vhi + Vz;
  return { cf: "cfed", T, h, Ton: h - d, Tr: d, V2, IL, Ip: IL, Vc, ov: o, d, Ish: 0, Pe: (Vc * IL * tf) / 2 / T, Pq: (2 * Vc * IL * tf) / 2 / T, Pz: (2 * Vc * IL * d) / T, Vtop: Vc, bad: d > 0 };
}

// Flyback current-fed push-pull, Figs. 5.19 to 5.23. N1 is the push-pull's turns ratio and N2 the flyback transformer's.
export const F5 = { Vo: 48, Vs: 49, T: 20e-6, Lp: 49e-6, eff: 0.8, Vn: 160, Vm: 100 };
export function feed({ Vdc, Po, mode }) {
  const { Vs, T, Lp, eff, Vn, Vm } = F5, wide = mode === "wide", N1 = wide ? Vn / Vs : 2, N2 = wide ? 2 * (N1 - Vm / Vs) : N1, Vct = N1 * Vs, over = Vdc < Vct, D = over ? 1 - Vdc / (2 * Vct) : (0.5 * N2 * Vs) / (Vdc - Vct + N2 * Vs), Ton = D * T, h = T / 2, t1 = over ? Ton - h : Ton, Pin = Po / eff;
  const I = over ? Pin / Vct / (2 * (1 - D)) : Pin / (2 * D * Vdc), dI = over ? (Vdc * t1) / Lp : ((Vdc - Vct) * t1) / Lp, Irms = I * Math.sqrt(over ? 1 - D + (2 * D - 1) / 4 : D);
  return { cf: "feed", T, h, D, Ton, Tr: h - Math.min(h, t1), t1, over, N1, N2, Vct, I, Ipk: I + dI / 2, dI, Irms, Vq: over ? 2 * Vct : Math.max(2 * Vct, Vdc + N2 * Vs), Vb: Vdc + (N1 + N2) * Vs, cmil: 500 * Irms, gapI: over ? 0 : 1 - 2 * D };
}

export function waves05(id, s, r) {
  const T = r.T, pack = (g, cuts, names, extra = {}) => names.map((p) => ({ part: p, v: trace(T, cuts, g, p, 0), i: trace(T, cuts, g, p, 1), ...(extra[p] ? { vk: "priV", ...(extra[p] === 2 ? { fx: trace(T, cuts, g, p, 2) } : {}) } : {}) })), box = (a, b) => (a > 0 ? [[0, 0], [a, 0], [a, 1], [b, 1], ...(b < 1 ? [[b, 0]] : []), [1, b < 1 ? 0 : 1]] : [[0, 1], [b, 1], ...(b < 1 ? [[b, 0], [1, 0]] : [])]);
  const zeroMean = (q) => { let m = 0; for (let j = 1; j < q.i.length; j++) m += ((q.i[j][0] - q.i[j - 1][0]) * (q.i[j][1] + q.i[j - 1][1])) / 2; q.i = q.i.map(([a, b]) => [a, b - m]); };
  if (r.cf === "peak") {
    const { Vo } = M5, P = r.Tp, [a, b] = r.two, Vdc = s.Vdc, g = (t) => {
      const q = t < P ? a : b, x = t < P ? t : t - P, on = x < q.t, dry = x >= q.z, i = on ? q.v + r.m1 * x : dry ? 0 : q.pk - r.m2 * (x - q.t), o = {};
      o.Q1 = [on ? 0 : dry ? Vdc - Vo : Vdc, on ? i : 0]; o.D1 = [on ? -Vdc : dry ? -Vo : 0, on ? 0 : i]; o.L = [on ? Vdc - Vo : dry ? 0 : -Vo, i]; o.Rs = [on ? 0.05 * i : 0, on ? i : 0]; o.Co = [Vo, i - r.Il]; o.Cin = [Vdc, -(on ? i : 0)]; return o;
    };
    const cuts = [a.t, a.z, P, P + b.t, P + b.z], c = (x, y) => [[0 + y, r.Ic * 0.05], [x / T + y, (r.Ic - r.mc * x) * 0.05]], list = pack(g, cuts, ["Q1", "Rs", "D1", "L", "Co", "Cin"]); zeroMean(list[5]);
    // The comparator's two inputs: the sensed current and the falling control level. Drawn as volts across 50 milliohms.
    const sense = list[1].v, level = [...c(P, 0), ...c(P, 0.5)];
    return { T, on: Math.min(a.t, P) / T, on2: [0.5, 0.5 + b.t / T], list: [{ part: "Ctl", saw: sense, lev: level, level: r.Ic * 0.05, gate: [...(a.t > 0 ? [[0, 1], [a.t / T, 1]] : [[0, 0]]), [a.t / T, a.t < P ? 0 : 1], [0.5, a.t < P ? 0 : 1], [0.5, b.t > 0 ? 1 : 0], [0.5 + b.t / T, b.t > 0 ? 1 : 0], [0.5 + b.t / T, b.t < P ? 0 : 1], [1, b.t < P ? 0 : 1]] }, ...list, { part: "Load", v: flat(Vo), i: flat(r.Il) }] };
  }
  if (r.cf === "turnon") {
    const { V1, IL, Rc } = s, { Ton, te, Vx, V2, tau, on } = r, off = Array.from({ length: 24 }, (_, k) => Ton + (tau * 6 * k * k) / 529).filter((t) => t < T), end = IL * r.e, g = (t) => {
      const up = t < te, run = t < Ton, d = run ? 0 : IL * (on ? Math.exp(-(t - Ton) / tau) : 0), q = up ? (IL * t) / te : run ? IL : 0, i2 = up ? (IL - end) * (1 - t / te) : run ? 0 : IL - d, node = up ? V1 - Vx : run ? V1 - 1 : -Rc * d, o = {};
      o.Q1 = [run ? (up ? Vx : 1) : V1 - node, q]; o.D1 = [up ? 0.8 : run ? -(V1 - 1) : 0.8, up ? IL - q : run ? 0 : IL]; o.L2 = [up ? -(V1 - Vx) : run ? 0 : Rc * d, i2]; o.Rc = [Rc * d, d]; o.L = [node - V2, IL]; o.Cin = [V1, -q]; return o;
    };
    const cuts = [te, Ton, ...off], list = pack(g, cuts, ["Q1", "D1", ...(on ? ["L2", "Rc"] : []), "L", "Cin"]); zeroMean(list.at(-1));
    list[0].p = [[0, 0], [0, 0], [te / T, Vx * IL], [te / T, IL], [Ton / T, IL], [Ton / T, 0], [1, 0]]; const D = Ton / T;
    return { T, on: D, list: [{ part: "Ctl", saw: [[0, 0], [1, 3]], level: 3 * D, gate: box(0, D) }, ...list, { part: "Load", v: flat(V2), i: flat(IL) }] };
  }
  if (r.cf === "cfed") {
    const { h, d, ov, V2, IL, Vc } = r, { Vo, L1 } = O5, Io = s.Po / Vo, act = h - d - ov, k = Io / (IL * (act / h)), mV = (V2 * act + Vc * d) / h, up = ((mV * ov) / L1), dn = ((V2 - mV) * act) / L1;
    const g = (t) => {
      const q = t % h, one = t < h, both = q < ov, dead = q >= h - d, x = both ? -up / 2 + (up * q) / ov : dead ? 0 : (up || 0) / 2 - (dn * (q - ov)) / act, i = IL + (d ? 0 : x), v = both ? 0 : dead ? Vc : V2, o = {}, run = !both && !dead, A = run && one, B = run && !one;
      o.L1 = [mV - v, i]; o.Dz = [dead ? Vc : v, dead ? i : 0]; const hi = [both ? 0 : A ? 1 : dead ? Vc / 2 : V2 - 1, both ? i / 2 : A ? i : 0], lo = [both ? 0 : B ? 1 : dead ? Vc / 2 : V2 - 1, both ? i / 2 : B ? i : 0];
      o.Q1 = hi; o.Q4 = hi; o.Q2 = lo; o.Q3 = lo; const f = Math.min(1, Math.max(0, (q - ov) / act)) * 0.32 - 0.16; o.T1 = [A ? V2 - 2 : B ? 2 - V2 : 0, A ? i : B ? -i : 0, one ? f : -f];
      o.D1 = [A ? 0.8 : B ? -2 * Vo : -Vo, A ? i * k : 0]; o.D2 = [B ? 0.8 : A ? -2 * Vo : -Vo, B ? i * k : 0]; o.Co = [Vo, (run ? i * k : 0) - Io]; return o;
    };
    const cuts = [ov, h - d, h, h + ov, T - d], e = ov / T, D = (h - d) / T;
    return { T, on: D, on2: [0.5, 0.5 + D], list: [{ part: "Ctl", saw: [[0, 0], [0.5, 3], [0.5, 0], [1, 3]], level: (3 * (h - d)) / h, gate: box(0, D + e), gate2: e ? [[0, 1], [e, 1], [e, 0], [0.5, 0], [0.5, 1], [1, 1]] : box(0.5, 0.5 + D) }, ...pack(g, cuts, ["L1", ...(d ? ["Dz"] : []), "Q1", "Q2", "Q3", "Q4", "T1", "D1", "D2", "Co"], { T1: 2 }), { part: "Load", v: flat(Vo), i: flat(Io) }] };
  }
  const { h, t1, over, N1, N2, Vct, I, dI } = r, { Vo, Vs } = F5, Vdc = s.Vdc, Io = s.Po / Vo, top = Vdc + N2 * Vs; let mean = 0; mean = over ? (I * N1 * (h - t1)) / h : (I * (N1 * t1 + N2 * (h - t1))) / h; const k = Io / mean;
  const g = (t) => {
    const q = t % h, one = t < h, a = q < t1, i = a ? I - dI / 2 + (dI * q) / t1 : I + dI / 2 - (dI * (q - t1)) / (h - t1), pw = over ? !a : a, both = over && a, idle = !over && !a, A = pw && one, B = pw && !one, V = both ? 0 : pw ? Vct : top, o = {};
    o.Q1 = [A || both ? 0 : idle ? top : 2 * Vct, both ? i / 2 : A ? i : 0]; o.Q2 = [B || both ? 0 : idle ? top : 2 * Vct, both ? i / 2 : B ? i : 0]; o.T2 = [Vdc - V, idle ? 0 : i];
    const f = (over ? Math.max(0, (q - t1) / (h - t1)) : Math.min(1, q / t1)) * 0.32 - 0.16; o.T1 = [A ? Vct : B ? -Vct : 0, A ? i : B ? -i : 0, one ? f : -f];
    o.D1 = [A ? 1 : B ? -Vs - Vo : -Vo, A ? i * N1 * k : 0]; o.D2 = [B ? 1 : A ? -Vs - Vo : -Vo, B ? i * N1 * k : 0]; o.D3 = [idle ? 1 : (V - Vdc) / N2 - Vo, idle ? i * N2 * k : 0]; o.Co = [Vo, (pw ? i * N1 * k : idle ? i * N2 * k : 0) - Io]; o.Cin = [Vdc, idle ? 0 : -i]; return o;
  };
  const e = over ? t1 / T : 0, D = Math.min(h, r.Ton) / T, list = pack(g, [t1, h, h + t1], ["Q1", "Q2", "T1", "T2", "D1", "D2", "D3", "Co", "Cin"], { T1: 2, T2: 1 }); zeroMean(list.at(-1));
  return { T, on: D, on2: [0.5, 0.5 + D], list: [{ part: "Ctl", saw: [[0, 0], [1, 3]], level: 3 * r.D, gate: box(0, r.D), gate2: e ? [[0, 1], [e, 1], [e, 0], [0.5, 0], [0.5, 1], [1, 1]] : box(0.5, 0.5 + D) }, ...list, { part: "Load", v: flat(Vo), i: flat(Io) }] };
}
