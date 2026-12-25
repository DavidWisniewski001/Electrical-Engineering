// Pure models for the six problems. SI units inside unless a name says otherwise.
// Every function: inputs in, all outputs out. No drawing, no text.

// 1. Linear regulator, worst case at high line. Sec. 1.2.3-1.2.4, Eqs. 1.1-1.2
export function linear({ Vo, Io, T, Vr, head }) {
  const Vlow = Vo + head + Vr / 2;                          // DC level at low line
  const Vhigh = ((1 + 0.01 * T) / (1 - 0.01 * T)) * Vlow;   // DC level at high line
  const Pin = Vhigh * Io, Po = Vo * Io;
  return { Vlow, Vhigh, drop: Vhigh - Vo, Pin, Po, Pq: Pin - Po, eff: Po / Pin };
}

// 2. Buck losses. Sec. 1.3.3-1.3.4, Eqs. 1.3-1.7. 1 V drop in Q1 and in D1.
export function buckLoss({ Vdc, Vo, Io, f, Ts, worst, Vd = 1 }) {
  const T = 1 / f, D = Vo / Vdc, Ton = D * T;
  const Po = Vo * Io;
  const Pq_dc = Vd * Io * D, Pd = Vd * Io * (1 - D);
  const Pac = (worst ? 2 : 1 / 3) * Vdc * Io * Ts / T;
  const Pq = Pq_dc + Pac, Ploss = Pq + Pd;
  const edges = worst ? 2 * Ts : Ts;                        // length of one transition
  return { T, D, Ton, Po, Pdc: Vd * Io, Pq_dc, Pd, Pac, Pq, Ploss, eff: Po / (Po + Ploss),
    balance: Pac / (Vd * Io), effDc: Vo / (Vo + Vd), effLinear: Vo / Vdc, valid: Ton >= edges && T - Ton >= edges };
}

// 3. Buck output choke. Sec. 1.3.6, Eq. 1.8, plus the discontinuous-mode formula in the p. 24 tip.
export function buckChoke({ Vdc, Vo, Io, f, L }) {
  const T = 1 / f, Dc = Vo / Vdc;
  const dIc = (Vdc - Vo) * Dc * T / L, Icrit = dIc / 2;
  const Lneed = 5 * (Vdc - Vo) * Vo * T / (Vdc * Io);       // Eq. 1.8 with Ion = Io
  const cont = Io >= Icrit * (1 - 1e-9);
  let D = Dc, Ipk = Io + dIc / 2, Imin = Io - dIc / 2, dI = dIc, Tfall = (1 - Dc) * T;
  if (!cont) {
    const R = Vo / Io, M = Vo / Vdc, K = 2 * L / (R * T);
    D = M * Math.sqrt(K / (1 - M));
    Ipk = (Vdc - Vo) * D * T / L; Imin = 0; dI = Ipk; Tfall = Ipk * L / Vo;
  }
  const Ton = D * T;
  return { T, D, Ton, dI, Ipk, Imin, Icrit, Lneed, cont, margin: Io / Icrit, Tfall, Tdead: Math.max(0, T - Ton - Tfall), E: 0.5 * L * Ipk * Ipk };
}

// 4. Output capacitor. Sec. 1.3.7, Eqs. 1.9-1.10. RC = the Ro*Co product in ohm-farads.
export function outCap({ dI, C, RC, f, D = 0.25 }) {
  const T = 1 / f, Ro = RC / C, Vesr = dI * Ro;
  const half = (dI / 4) * (T / 2) / C;                      // charge in one half period / C
  const n = 480, pts = [];
  let lo = Infinity, hi = -Infinity;
  for (let i = 0; i <= n; i++) {
    const t = (i / n) * T, on = t <= D * T;
    const i_ = on ? dI * (t / (D * T) - 0.5) : dI * (0.5 - (t - D * T) / (T - D * T));
    // integral of the ripple current from the start of the period
    const q = on ? dI * (t * t / (2 * D * T) - t / 2)
      : dI * ((t - D * T) / 2 - (t - D * T) ** 2 / (2 * (T - D * T)));
    const vr = i_ * Ro, vc = q / C, v = vr + vc;
    lo = Math.min(lo, v); hi = Math.max(hi, v);
    pts.push({ t, vr, vc, v });
  }
  return { T, D, Ro, Vesr, Vcap: half, total: hi - lo, share: half / Vesr, pts, lo, hi, esrRules: RC >= Math.max(D * T, T - D * T) / 2 };
}

// 5. Boost. Sec. 1.4, Eqs. 1.11-1.19. The loop holds Vo.
export function boost({ Vdc, Vo, Io, f, L }) {
  const T = 1 / f, Po = Vo * Io;
  let Ton = Math.sqrt(2 * T * L * Io * (Vo - Vdc)) / Vdc;
  let Tr = Vdc * Ton / (Vo - Vdc);
  const cont = Ton + Tr > T * (1 + 1e-9);
  let Ipk, Imin = 0;
  if (cont) {
    Ton = T * (1 - Vdc / Vo); Tr = T - Ton;
    const dI = Vdc * Ton / L, Iav = Po / Vdc;
    Ipk = Iav + dI / 2; Imin = Iav - dI / 2;
  } else Ipk = Vdc * Ton / L;
  const Pstored = 0.5 * L * (Ipk * Ipk - Imin * Imin) / T;
  return { T, Ton, Tr, D: Ton / T, Tdead: Math.max(0, T - Ton - Tr), dead: Math.max(0, 1 - (Ton + Tr) / T), cont, Ipk, Imin, Po, Pstored, Pdirect: Vdc * ((Ipk + Imin) / 2) * Tr / T, E: 0.5 * L * Ipk * Ipk };
}
export function boostDesign({ Vdc, Vo, Io, f, k = 0.8 }) {
  const T = 1 / f, Ton = k * T * (Vo - Vdc) / Vo;           // Eq. 1.19
  const L = k * (Vo / Io) * Ton / 2 * (Vdc / Vo) ** 2;      // Eq. 1.16 solved for L1
  return { Ton, Tr: k * T - Ton, L, Ipk: Vdc * Ton / L };
}

// 6. Polarity inverter. Sec. 1.5, Eqs. 1.20-1.25. Vo is the size of the negative output.
export function inverter({ Vdc, Vo, Io, f, L }) {
  const T = 1 / f, Po = Vo * Io;
  let Ipk = Math.sqrt(2 * Po * T / L), Imin = 0, Ton = L * Ipk / Vdc, Tr = L * Ipk / Vo;
  const cont = Ton + Tr > T * (1 + 1e-9);
  if (cont) {
    const D = Vo / (Vdc + Vo); Ton = D * T; Tr = T - Ton;
    const dI = Vdc * Ton / L, Iav = Io / (1 - D);
    Ipk = Iav + dI / 2; Imin = Iav - dI / 2;
  }
  return { T, Ton, Tr, D: Ton / T, Tdead: Math.max(0, T - Ton - Tr), dead: Math.max(0, 1 - (Ton + Tr) / T), cont, Ipk, Imin, Po, Pstored: 0.5 * L * (Ipk * Ipk - Imin * Imin) / T, Pdirect: 0, Vq: Vdc + Vo, E: 0.5 * L * Ipk * Ipk };
}
export function inverterDesign({ Vdc, Vo, Io, f, k = 0.8 }) {
  const T = 1 / f, Ton = k * Vo * T / (Vdc + Vo);           // Eq. 1.25
  const L = (Vdc * Ton) ** 2 * (Vo / Io) / (2 * T * Vo * Vo); // Eq. 1.22 solved for Lo
  return { Ton, Tr: k * T - Ton, L, Ipk: Vdc * Ton / L };
}

// Voltage across and current through every part at one instant. ph runs 0 to 1 over a cycle.
// V is the size of the voltage the part sees; i > 0 into a capacitor means it is charging.
export function phaseState(r, ph) { const t = ph * r.T, tr = r.Tr ?? r.Tfall ?? r.T - r.Ton; return t < r.Ton ? "on" : t < r.Ton + tr * (1 + 1e-9) ? "off" : "dead"; }
export function instant(id, s, r, ph) {
  const Vo = s.Vo ?? 5, Io = s.Io ?? 5;
  if (id === "linear") return { st: "on", iL: Io, Q1: [r.drop, Io], Co: [Vo, 0], Load: [Vo, Io], Cin: [r.Vhigh, 0], Ctl: null };
  const st = phaseState(r, ph), t = ph * r.T, tr = r.Tr ?? r.Tfall ?? r.T - r.Ton;
  const lo = id === "loss" ? Io : id === "cap" ? Io - s.dI / 2 : r.Imin, hi = id === "loss" ? Io : id === "cap" ? Io + s.dI / 2 : r.Ipk;
  const iL = st === "on" ? lo + ((hi - lo) * t) / r.Ton : st === "off" ? hi - ((hi - lo) * (t - r.Ton)) / tr : 0;
  const Vdc = id === "cap" ? Vo / s.D : s.Vdc, drop = id === "loss" ? s.Vd : 0, Iin = (Vo * Io) / Vdc;
  const on = st === "on", off = st === "off", buck = id !== "boost" && id !== "invert", boostT = id === "boost";
  const draw = boostT ? iL : on ? iL : 0;
  const Vq = on ? drop : buck ? (off ? Vdc : Vdc - Vo) : boostT ? (off ? Vo : Vdc) : off ? Vdc + Vo : Vdc;
  const Vdd = off ? drop : buck ? (on ? Vdc : Vo) : boostT ? (on ? Vo : Vo - Vdc) : on ? Vdc + Vo : Vo;
  const Vl = st === "dead" ? 0 : buck ? (on ? Vdc - Vo : Vo) : on ? Vdc : boostT ? Vo - Vdc : Vo;
  return { st, iL, Q1: [Vq, on ? iL : 0], D1: [Vdd, off ? iL : 0], L: [Vl, iL], Co: [Vo, (buck ? iL : off ? iL : 0) - Io], Load: [Vo, Io], Cin: [Vdc, Iin - draw], Ctl: null };
}

// ---- Chapter 4: flyback. 80% efficiency and 1 V drops, as in the book. n = Np/Ns.
// Sec. 4.4-4.6 (Eqs. 4.1-4.12) when discontinuous, Sec. 4.8 (Eqs. 4.16-4.22) when continuous.
export function flyback({ Vdc, Vo, Io, n, f, L }) {
  const T = 1 / f, Po = Vo * Io, Vref = n * (Vo + 1);
  let Ipk = Math.sqrt(2.5 * Po * T / L), Imin = 0, Ton = L * Ipk / Vdc, Tr = (Vdc - 1) * Ton / Vref;
  const cont = Ton + Tr > T * (1 + 1e-9);
  let mid = Ipk / 2, midS = n * Ipk / 2, Is = n * Ipk, IsMin = 0, dI = Ipk;
  if (cont) {
    const d = Vref / (Vdc - 1 + Vref); Ton = d * T; Tr = T - Ton;     // Eq. 4.17
    dI = (Vdc - 1) * Ton / L; mid = 1.25 * Po / (Vdc * d); midS = Io / (1 - d);   // Eqs. 4.20, 4.19
    Ipk = mid + dI / 2; Imin = Math.max(0, mid - dI / 2); Is = midS + n * dI / 2; IsMin = Math.max(0, midS - n * dI / 2);
  }
  const rms = (a, b, share) => Math.sqrt(share * (a * a + a * b + b * b) / 3);
  // Secondary current scaled so its average is exactly the load current; used for the capacitor.
  const k = Io / ((Is + IsMin) / 2 * Tr / T);
  return { T, Po, Ton, Tr, D: Ton / T, Tdead: Math.max(0, T - Ton - Tr), dead: Math.max(0, 1 - (Ton + Tr) / T), cont, Ipk, Imin, mid, midS, Is, IsMin, sA: Is * k, sB: IsMin * k,
    Irms: rms(Ipk, Imin, Ton / T), Isrms: rms(Is, IsMin, Tr / T), Vms: Vdc + Vref, E: 0.5 * L * Ipk * Ipk, Lcont: Lcrit({ Vdc, Vo, n, T }, Po / 10) };
}
const Lcrit = ({ Vdc, Vo, n, T }, Pmin) => { const V = n * (Vo + 1), ton = T * V / (Vdc - 1 + V); return (Vdc - 1) * Vdc * ton * ton / (2.5 * Pmin * T); };   // Eq. 4.22

// Turns ratio against transistor stress. 50 W at 50 kHz; lowest input is 38/60 of the highest, as in Sec. 4.6.
export function flyStress({ Vdc, n, Vo, spike, Vr, Po = 50, f = 50e3 }) {
  const T = 1 / f, Vmin = Vdc * 38 / 60, Vref = n * (Vo + 1), Vms = Vdc + Vref, peak = Vms * (1 + spike / 100);
  const TonMax = 0.8 * T * Vref / (Vmin - 1 + Vref);                  // Eq. 4.7
  const L = (Vmin * TonMax) ** 2 / (2.5 * T * Po), Ipk = Vmin * TonMax / L;   // Eqs. 4.8, 4.9
  const Ton = TonMax * Vmin / Vdc, Tr = (Vdc - 1) * Ton / Vref;       // at the highest input
  const Is = n * Ipk, Io = Po / Vo, k = Io / (Is / 2 * Tr / T);
  return { T, Vmin, Vref, Vms, peak, margin: Vr - peak, TonMax, L, Ipk, Imin: 0, Ton, Tr, Tdead: T - Ton - Tr, Is, sA: Is * k, sB: 0, Io, Vd: Vo + (Vdc - 1) / n, E: 0.5 * L * Ipk * Ipk };
}

// Output capacitor of a flyback. Sec. 4.6, pp. 134-135, and Eq. 4.15.
export function flyCap(s) {
  const r = flyback(s), Ro = s.RC / s.C, { T, Ton, Tr } = r, N = 600, pts = [];
  let q = 0, sum = 0; const dt = T / N;
  for (let i = 0; i <= N; i++) { const t = i * dt, i_ = t > Ton && t < Ton + Tr ? r.sA + (r.sB - r.sA) * (t - Ton) / Tr - s.Io : -s.Io; pts.push({ t, i: i_, vc: q / s.C, v: q / s.C + i_ * Ro }); q += i_ * dt; }
  const mean = pts.reduce((a, b) => a + b.v, 0) / pts.length; for (const p of pts) { p.v -= mean; sum += p.i * p.i; }
  return { ...r, Ro, droop: s.Io * (T - Tr) / s.C, spike: r.Is * Ro, ripRms: Math.sqrt(Math.max(0, (r.sA ** 2 + r.sA * r.sB + r.sB ** 2) / 3 * Tr / T - s.Io ** 2)), ripBook: Math.sqrt(0.8) * s.Io, pts };
}

// Powdered permalloy toroid, Table 4.1: A_l in mH per 1000 turns, and the ampere-turns that cost 10% of the inductance.
export const MPP = { 125: { Al: 157, NI: 96, id: "55930" }, 60: { Al: 75, NI: 197, id: "55894" }, 26: { Al: 32, NI: 480, id: "55932" }, 14: { Al: 18, NI: 859, id: "55933" } };
export function mppCore({ mu, N, Ip }) {
  const c = MPP[mu], NI = N * Ip, L0 = c.Al * 1e-3 * (N / 1000) ** 2, use = NI / c.NI;
  const fall = Math.min(0.9, 0.1 * use * use);                        // through the table's 10% point; an estimate in between
  return { NI, lim: c.NI, use, H: 0.4 * Math.PI * NI / 6.35, L0, fall, Lnow: L0 * (1 - fall), Nmax: Math.floor(c.NI / Ip), E: 0.5 * L0 * Ip * Ip };
}
export function flyInstant(id, s, r, ph) {
  const Vo = s.Vo ?? 5, Io = r.Io ?? s.Io, st = phaseState(r, ph), on = st === "on", off = st === "off", t = ph * r.T, n = s.n, Vref = n * (Vo + 1);
  const ip = on ? r.Imin + ((r.Ipk - r.Imin) * t) / r.Ton : 0, is = off ? r.sA + ((r.sB - r.sA) * (t - r.Ton)) / r.Tr : 0, Iin = ((r.Ipk + r.Imin) / 2) * r.Ton / r.T;
  return { st, iL: on ? ip : is, Q1: [on ? 1 : off ? s.Vdc + Vref : s.Vdc, ip], D1: [on ? Vo + (s.Vdc - 1) / n : off ? 1 : Vo, is], L: [on ? s.Vdc - 1 : off ? Vref : 0, on ? ip : is], side: on ? "pri" : off ? "sec" : "", Co: [Vo, is - Io], Load: [Vo, Io], Cin: [s.Vdc, Iin - ip], Ctl: null };
}

// ---- Waveforms. One period per part, as [phase 0..1, value] points, joined by straight lines.
// v and i are signed: a diode shows forward positive, a choke positive while it charges, a capacitor positive while it charges.
const seg = (r, f) => { const a = r.Ton / r.T, b0 = a + (r.Tr ?? r.Tfall ?? r.T - r.Ton) / r.T, b = b0 > 1 - 1e-6 ? 1 : b0, o = []; for (const [p, q] of [[0, a], [a, b], [b, 1]]) if (q - p > 1e-6) { const e = Math.min(1e-7, (q - p) / 10); o.push([p, f(p + e)], [q, f(q - e)]); } return o; };
export const at01 = (pts, x) => { for (let j = 1; j < pts.length; j++) if (x <= pts[j][0]) { const [a, b] = [pts[j - 1], pts[j]]; return b[0] - a[0] < 1e-12 ? b[1] : a[1] + ((b[1] - a[1]) * (x - a[0])) / (b[0] - a[0]); } return pts.at(-1)[1]; };
export function waves(id, s, r) {
  const Vo = s.Vo ?? 5;
  if (id === "linear") {                                              // 120 Hz ripple; the capacitor recharges for a fifth of each half cycle
    const c = 0.2, rip = (v) => [[0, v - s.Vr / 2], [c, v + s.Vr / 2], [1, v - s.Vr / 2]], flat = (v) => [[0, v], [1, v]];
    return { T: 1 / 120, on: 0, list: [{ part: "Cin", v: rip(r.Vhigh), i: [[0, (s.Io * (1 - c)) / c], [c, (s.Io * (1 - c)) / c], [c, -s.Io], [1, -s.Io]] }, { part: "Q1", v: rip(r.drop), i: flat(s.Io) }, { part: "Co", v: flat(Vo), i: flat(0) }, { part: "Load", v: flat(Vo), i: flat(s.Io) }] };
  }
  const fly = "n" in s, get = (ph) => (fly ? flyInstant(id, s, r, ph) : instant(id, s, r, ph)), T = r.T, D = r.Ton / T;
  const w = (k, n, g = (x) => x) => seg(r, (ph) => { const q = get(ph); return g(q[k][n], q); }), flat = (v) => [[0, v], [1, v]], Io = r.Io ?? s.Io ?? 5;
  const sign = (v, q) => (q.st === "on" ? v : -v), diode = (v, q) => (q.st === "off" ? v : -v);
  let q1 = { part: "Q1", v: w("Q1", 0), i: w("Q1", 1) }, d1 = { part: "D1", v: w("D1", 0, diode), i: w("D1", 1) }, l = { part: "L", v: w("L", 0, sign), i: w("L", 1) };
  if (id === "loss" && r.valid && r.Ton + (s.worst ? 2 : 1) * s.Ts < T) {   // real edges, as in the book's Fig. 1.5
    const e = s.Ts / T, k = s.worst ? 2 : 1, V = s.Vdc, d = s.Vd;
    q1.v = s.worst ? [[0, V], [e, V], [2 * e, d], [D, d], [D + e, V], [1, V]] : [[0, V], [e, d], [D, d], [D + e, V], [1, V]];
    q1.i = s.worst ? [[0, 0], [e, Io], [D + e, Io], [D + 2 * e, 0], [1, 0]] : [[0, 0], [e, Io], [D, Io], [D + e, 0], [1, 0]];
    const xs = [0, D, 1]; for (let j = 0; j <= 8 * k; j++) xs.push((j / 8) * e, D + (j / 8) * e); xs.sort((a, b) => a - b);
    q1.p = xs.map((x) => [x, at01(q1.v, x) * at01(q1.i, x)]);
    d1.i = q1.i.map(([x, y]) => [x, Io - y]);
    const node = (x) => V - at01(q1.v, x), nx = [...new Set([...q1.v.map((q) => q[0])])];
    d1.v = nx.map((x) => [x, node(x) < 1e-9 ? d : -node(x)]); l.v = nx.map((x) => [x, node(x) < 1e-9 ? -Vo - d : node(x) - Vo]);
  }
  if (id === "stress") { const e = Math.min(1.1e-6, r.Tr / 3) / T; q1.v = [[0, 1], [D, 1], [D, r.peak], [D + e, r.Vms], [D + r.Tr / T, r.Vms], [D + r.Tr / T, s.Vdc], [1, s.Vdc]]; }
  const co = { part: "Co", v: flat(Vo), i: w("Co", 1) };
  if (r.pts) { co.v = r.pts.map((q) => [q.t / T, q.v]); co.ripple = true; }
  const list = [{ part: "Ctl", saw: [[0, 0], [1, 3]], level: 3 * D, gate: [[0, 1], [D, 1], [D, 0], [1, 0]] }, { part: "Cin", v: flat(id === "cap" ? Vo / s.D : s.Vdc), i: w("Cin", 1) }, q1];
  if (fly) list.push({ part: "L", win: "pri", v: l.v, i: q1.i }, { part: "L", win: "sec", v: seg(r, (ph) => { const q = get(ph); return q.st === "on" ? -(s.Vdc - 1) / s.n : q.st === "off" ? Vo + 1 : 0; }), i: d1.i }, d1);
  else list.push(...(id === "boost" ? [l, d1] : [d1, l]));
  return { T, on: D, list: [...list, co, { part: "Load", v: flat(Vo), i: flat(Io) }] };
}
