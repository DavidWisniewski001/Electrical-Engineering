// Chapter 13: resonant converters. Models, boards and problems; text is in ch13.en.mjs.
import { trace, flat } from "./ch2.mjs"; import { span, pack, load, mean, centre, box, bisect } from "./lib.mjs";
const c = (key, sym, unit, min, max, step, val, scale = 1, source = "book") => ({ key, sym, unit, min, max, step, val, scale, source });
const K8 = 8 / (Math.PI * Math.PI);

// ---- Resonant forward converter, Figs. 13.1 and 13.2, stepped through time until the cycle repeats. Values are seen from the primary.
// The book's Lm, 25 µH, follows from the core marking in Fig. 13.2: 250 nH per turn squared and 10 turns.
export const F13 = { n: 10, Vd: 0.5, steps: 600 };
function resfwd({ V, L, C, Io, tg, f, Lm }) {
  const { n, Vd, steps } = F13, T = 1 / f, dt = T / steps, Cp = C / (n * n), I = Io / n; let i = 0, v = 0, m = 0, rec, Ioff = 0, v0 = 0, m0 = 0, first = 0, second = 0, lost = 0;
  for (let k = 0; k < 80; k++) {
    // Meeting halfway finds the state that repeats, also where the free-running circuit would alternate between two.
    if (k) { v = (v + v0) / 2; m = (m + m0) / 2; } rec = []; Ioff = 0; v0 = v; m0 = m; first = second = 0; lost = i; let gone = false;
    for (let j = 0; j < steps; j++) {
      const on = (j + 0.5) * dt < tg; if (!on && !gone) { gone = true; if (i > 0) { Ioff = i; i = 0; } }
      const was = i; i += (dt / L) * (V - v); if (!on && i > 0) i = 0; if (!first && was > 0 && i <= 0 && v > 0) first = j * dt; if (first && !second && was < 0 && i >= 0) second = j * dt;
      const net = i - m; let id = 0, w = v;
      if (v > 0) id = I; if (v === 0) { if (net > 0 && net <= I) id = net; else if (net > I) id = I; } w = v + (dt / Cp) * (net - id); if ((v < 0 && w >= 0) || (v > 0 && w <= 0)) { w = 0; id = Math.max(0, Math.min(I, net)); }
      v = w; m += (dt / Lm) * v; rec.push([i, v, m, id, on]);
    }
    if (Math.abs(m - m0) < 1e-3 && Math.abs(v - v0) < 0.1) break;
  }
  const Vo = rec.reduce((a, q) => a + Math.max(0, q[1]), 0) / steps / n - Vd, Ipk = Math.max(...rec.map((q) => q[0])), Vq = Math.max(...rec.map((q) => (q[4] || q[0] < 0 ? 0 : V - q[1]))), Z = Math.sqrt(L / Cp), early = Ioff > 0.1 && !(first && tg > first), late = Ioff > 0.1 && !early, noreset = Math.abs(v0) > 0.1 * V, Poff = 0.5 * L * Ioff * Ioff * f;
  return { T, Ton: Math.min(tg, 0.97 * T), Tr: 0, rec, Vo, Po: Vo * Io, Ipk, Vq, Z, half: Math.PI * Math.sqrt(L * Cp), fr: 1 / (2 * Math.PI * Math.sqrt(L * Cp)), first: first || null, second: second || null, Ioff, Poff, early, late, noreset, calm: !noreset, Ipwm: (3.13 * Vo * Io) / V, bad: early || late, waves: resfwdWaves };
}
function resfwdWaves(s, r) {
  const { T, rec, Vo } = r, { n, Vd, steps } = F13, dt = T / steps, I = s.Io / n, vr = rec.map((q) => Math.max(0, q[1]) / n - Vd), g = (t) => {
    const j = Math.max(0, Math.min(steps - 1, Math.floor(t / dt))), [i, v, m, id, on] = rec[j], o = {}, dr = i < 0, vds = on ? 0.5 : dr ? -1 : s.V - v;
    o.Q1 = [vds, on ? Math.max(0, i) : 0]; o.D3 = [-vds, Math.max(0, -i)]; o.Lr = [on || dr ? s.V - v : 0, i]; o.T1 = [v, i]; o.Cr = [v / n, (i - m - id) * n]; o.D1 = [v < 0 ? v / n + Vd : Vd, id * n]; o.D2 = [v > 0 ? -v / n + Vd : Vd, (I - id) * n]; o.L = [vr[j] - Vo, s.Io]; o.Co = [Vo, 0]; o.Cin = [s.V, -i]; return o;
  }, cuts = Array.from({ length: steps }, (_, j) => j * dt), list = pack(T, cuts, g, ["Q1", "D3", "Lr", "T1", "Cr", "D1", "D2", "L", "Co", "Cin"], { pri: ["T1"] }); centre(list.at(-1));
  return { T, on: r.Ton / T, list: [{ part: "Ctl", saw: [[0, 0], [1, 3]], level: (3 * r.Ton) / T, gate: box(0, r.Ton / T) }, ...list, load(Vo, s.Io)] };
}

// ---- A tank driven by a square wave of plus and minus E, with the load as one resistor (Fig. 13.5). Solved harmonic by harmonic.
const mul = ([a, b], [x, y]) => [a * x - b * y, a * y + b * x], inv = ([a, b]) => { const d = a * a + b * b; return [a / d, -b / d]; }, mag = ([a, b]) => Math.hypot(a, b);
export function tank({ E, f, L, Cs, Cp, R }, top = 1) {
  const o = []; for (let n = 1; n <= top; n += 2) { const w = 2 * Math.PI * f * n, zp = inv([1 / R, w * Cp]), z = [zp[0], zp[1] + w * L - (Cs ? 1 / (w * Cs) : 0)], i = mul([(4 * E) / (Math.PI * n), 0], inv(z)); o.push({ w, i, vr: mul(i, zp), vs: Cs ? mul(i, [0, -1 / (w * Cs)]) : [0, 0] }); }
  const sum = (k, t) => o.reduce((a, q) => a + q[k][0] * Math.sin(q.w * t) + q[k][1] * Math.cos(q.w * t), 0); return { one: o[0], at: (t) => ({ i: sum("i", t), vr: sum("vr", t), vs: sum("vs", t) }) };
}
// The highest voltage the curve offers, and where. The curves have one peak above lo.
const peakOf = (g, lo, hi) => { let b = lo, m = -1; for (let k = 0; k <= 160; k++) { const f = lo * Math.pow(hi / lo, k / 160), y = g(f); if (y > m) { m = y; b = f; } } let a = b / 1.03, z = b * 1.03; for (let k = 0; k < 30; k++) { const p = a + (z - a) / 3, q = z - (z - a) / 3; if (g(p) < g(q)) a = p; else z = q; } const f = (a + z) / 2; return [f, g(f)]; };

// ---- Series-loaded half bridge, Figs. 13.4a and 13.6. The transformer, output and resonant parts are added.
export const S13 = { N: 2, Vo: 48 };
function series({ f, R, Vin, L, Cs }) {
  const E = Vin / 2, { N } = S13, RL = R * N * N, Rac = K8 * RL, w0 = 1 / Math.sqrt(L * Cs), Q = (w0 * L) / RL, fr = w0 / (2 * Math.PI), gain = (fn) => 1 / Math.hypot(1, (Q / K8) * (fn - 1 / fn)), fn = f / fr, G = gain(fn), Vo = (G * E) / N, tk = { E, f, L, Cs, Cp: 0, R: Rac }, one = tank(tk).one, Ipk = mag(one.i), goal = (S13.Vo * N) / E, F = (Math.sqrt(1 / (goal * goal) - 1) * K8) / Q, fneed = fr * (F / 2 + Math.sqrt((F * F) / 4 + 1));
  const Ioff = tank(tk, 25).at(0.5 / f - 1e-12).i, T = 1 / f; return { T, h: T / 2, Ton: T / 2, Tr: 0, E, Q, fr, fn, G, Vo, Io: Vo / R, Po: (Vo * Vo) / R, Ipk, Irms: Ipk / Math.SQRT2, Vcs: mag(one.vs), fneed, Ioff, soft: Ioff > 0, off: Vo - S13.Vo, tk, N, bad: Ioff <= 0, waves: tankWaves };
}
function tankWaves(s, r) {
  const { T, h, E, tk, N, Vo, Io } = r, w = tank(tk, 25), g = (t) => {
    const q = w.at(t), up = t < h, sq = up ? E : -E, o = {}, p = q.vr > 0; o.Q1 = [up ? 0.5 : 2 * E, up ? q.i : 0]; o.Q2 = [up ? 2 * E : 0.5, up ? 0 : -q.i]; o.L1 = [sq - q.vr - q.vs, q.i]; o.C3 = [q.vs, q.i]; o.C1 = [E, -q.i / 2]; o.C2 = [E, q.i / 2];
    if (r.par) { const v = (Math.abs(q.vr) / N) * r.fix, it = q.vr / tk.R; o.C4 = [q.vr, q.i - it]; o.T1 = [q.vr, it]; o.D1 = [p ? 0.5 : -2 * v, p ? Io : 0]; o.D2 = [p ? -2 * v : 0.5, p ? 0 : Io]; o.L = [v - Vo, Io]; o.Co = [Vo, 0]; }
    else { const d = Math.abs(q.i) * N; o.T1 = [q.vr, q.i]; o.D1 = [p ? 0.5 : -2 * Vo, p ? d : 0]; o.D2 = [p ? -2 * Vo : 0.5, p ? 0 : d]; o.Co = [Vo, d - Io]; } return o;
  }; const zero = bisect((t) => w.at(t).vr, r.par ? 0 : 0, h, 1) * 0, cross = []; let a = w.at(1e-6 * T).vr; for (let k = 1; k <= 120; k++) { const t = (T * k) / 120, b = w.at(Math.min(t, T * 0.999999)).vr; if (a * b < 0) cross.push(bisect((x) => w.at(x).vr, t - T / 120, t, 30)); a = b; }
  if (r.par) { const m = mean([...cross, ...span(0, T, 240)].sort((x, y) => x - y).map((t) => [t / T, Math.abs(w.at(t).vr)])); r.fix = (Vo * N) / m; } void zero;
  const names = ["Q1", "Q2", "L1", ...(tk.Cs ? ["C3"] : []), ...(r.par ? ["C4"] : []), "T1", "C1", "C2", "D1", "D2", ...(r.par ? ["L"] : []), "Co"], list = pack(T, [...span(0, T, 72), ...cross], g, names, { pri: ["T1"] }); centre(list.at(-1));
  return { T, on: 0.5, on2: [0.5, 1], list: [{ part: "Ctl", saw: [[0, 0], [1, 3]], level: 0, gate: box(0, 0.49), gate2: box(0.5, 0.99) }, ...list, load(Vo, Io)] };
}

// ---- Parallel-loaded and series-parallel (LCC) half bridges with a choke at the output, Figs. 13.4b, 13.5c, 13.7 and 13.8. All values are added.
export const P13 = { N: 6, Vo: 12, L: 100e-6 };
const parV = ({ E, L, Cs, Cp, R, N = P13.N }, f) => { return ((2 / Math.PI) * mag(tank({ E, f, L, Cs, Cp, R: (R * N * N) / K8 }).one.vr)) / N; };
// The highest frequency that still gives V, or nothing when even the peak is too low.
const above = (g, V, pk) => (pk[1] < V ? null : g(2e6) > V ? 2e6 : bisect((f) => g(f) - V, pk[0], 2e6, 50));
function lcc({ f, R, Cp, Cs, Vin, tk: kind }) {
  const { N, L } = P13, E = Vin / 2, cs = kind === "lcc" ? Cs : 0, q = { E, L, Cs: cs, Cp, R }, g = (x) => parV(q, x), Vo = g(f), pk = peakOf(g, 30e3, 1.5e6), fneed = above(g, P13.Vo, pk), amp = (R_, x) => mag(tank({ E, f: x, L, Cs: cs, Cp, R: (R_ * N * N) / K8 }).one.i), lt = { ...q, R: 10 * R }, gl = (x) => parV(lt, x), fl = above(gl, P13.Vo, peakOf(gl, 30e3, 1.5e6)), Ipk = amp(R, f), Ia = fneed ? amp(R, fneed) : null, Ib = fl ? amp(10 * R, fl) : null, tk = { E, f, L, Cs: cs, Cp, R: (R * N * N) / K8 }, Ioff = tank(tk, 25).at(0.5 / f - 1e-12).i, T = 1 / f;
  return { T, h: T / 2, Ton: T / 2, Tr: 0, E, Vo, Io: Vo / R, Po: (Vo * Vo) / R, G: (N * Vo) / E, fpk: pk[0], Vpk: pk[1], fneed, fl, Ipk, Irms: Ipk / Math.SQRT2, Ia, Ib, keep: Ia && Ib ? Ib / Ia : null, Vlight: gl(f), Ioff, tk, N, par: true, fix: 1, off: Vo - P13.Vo, bad: Ioff <= 0, waves: tankWaves };
}

// ---- The loop on the wrong side of the peak, Sections 13.4.1, 13.5.3 and 13.5.5. A loop that lowers the frequency whenever the output is low.
export const L13 = { R: 1.2, Cs: 22e-9, Cp: 22e-9, dip: 0.7, N: 12 };
function slip({ Vin, tol, R, floor, hist }) {
  const { Cs, Cp, N } = L13, L = P13.L * (1 + tol), top = 400e3, V = P13.Vo, curve = (E) => (f) => parV({ E, L, Cs, Cp, R, N }, f);
  const settle = (E, f0) => { const g = curve(E), pk = peakOf(g, 30e3, 1.5e6), aim = above(g, V, pk); return !aim || (f0 < pk[0] && g(f0) < V) ? floor : Math.max(floor, aim); };
  const E = Vin / 2, g = curve(E), pk = peakOf(g, 30e3, 1.5e6), f1 = hist === "dip" ? settle(E * L13.dip, top) : top, f = Math.min(top, settle(E, f1)), Vo = g(f), wrong = f < pk[0] * 0.999, tk = { E, f, L, Cs, Cp, R: (R * N * N) / K8 }, one = tank(tk).one, Ioff = tank(tk, 25).at(0.5 / f - 1e-12).i, T = 1 / f, ok = Math.abs(Vo - V) < 0.02 * V;
  return { T, h: T / 2, Ton: T / 2, Tr: 0, E, f, f1, Vo, Io: Vo / R, Po: (Vo * Vo) / R, fpk: pk[0], Vpk: pk[1], room: pk[1] / V - 1, gap: floor / pk[0] - 1, Ipk: mag(one.i), Irms: mag(one.i) / Math.SQRT2, Ioff, wrong, ok, soft: Ioff > 0, tk, N, par: true, fix: 1, g, gd: hist === "dip" ? curve(E * L13.dip) : null, bad: !ok, waves: tankWaves };
}

// ---- Zero-voltage-switching half bridge, Fig. 13.9. The book gives no values.
export const Z13 = { n: 10 };
function zvs({ R, L, C, Vs, f, td }) {
  const { n } = Z13, E = Vs / 2, Ct = 2 * C, w = 1 / Math.sqrt(L * Ct), Z = Math.sqrt(L / Ct), T = 1 / f, h = T / 2;
  // I is the load current seen from the primary. The node first rises steadily to the middle, then rings on with L alone.
  const run = (I) => {
    const t1 = (Ct * E) / I, amp = I * Z, reach = amp >= E, tr = reach ? Math.asin(E / amp) / w : Math.PI / 2 / w, I1 = reach ? Math.sqrt(I * I - (E / Z) ** 2) : 0, hold = reach ? (I1 * L) / E : 0, need = t1 + tr;
    const v = (t) => (t < t1 ? (E * t) / t1 : t < need || !reach ? E + amp * Math.sin(w * (t - t1)) : t < need + hold ? Vs : E + E * Math.cos(w * (t - need - hold))), j = (t) => (t < t1 ? I : t < need || !reach ? I * Math.cos(w * (t - t1)) : t < need + hold ? I1 - ((t - need) * E) / L : (-E / Z) * Math.sin(w * (t - need - hold)));
    const slow = td < t1, vt = Math.max(0, Math.min(Vs, v(td))), jt = j(td), a = td, ramp = Math.max(0, ((jt + I) * L) / E), end = a + ramp; return { I, t1, need, hold, reach, amp, v, j, vt, jt, end, slow, sec: (E * (slow ? (td / 2) * (1 + (E - vt) / E) : t1 / 2) + E * Math.max(0, h - end)) / h };
  };
  const I = bisect((x) => run(x).sec / n / R / n - x, 1e-3, E / n / R / n, 50), q = run(I), Vo = q.sec / n, left = Vs - q.vt, Psw = Ct * left * left * f, Phard = Ct * Vs * Vs * f;
  return { T, h, Ton: h, Tr: 0, E, ...q, w, Z, td, Vo, Io: Vo / R, Po: (Vo * Vo) / R, left, Psw, Phard, Ineed: (E / Z) * n, lost: Math.min(1, (q.end - q.t1) / h), win: q.hold, late: q.reach && td > q.need + q.hold, bad: left > 0.05 * Vs, waves: zvsWaves };
}
function zvsWaves(s, r) {
  const { T, h, E, I, t1, td, end, v, j, Vo, Io, jt, w } = r, { n } = Z13, Vs = s.Vs, g = (t) => {
    const a = t < h, x = a ? t : t - h, sg = a ? 1 : -1, dead = x < td, nv = dead ? Math.max(0, Math.min(Vs, v(x))) : Vs, node = a ? nv : Vs - nv, ip = dead ? -j(x) : x < end ? (-jt + ((x - td) * E) / s.L) : I, vp = x < t1 && dead ? nv - E : x >= end ? E : 0, clampd = dead && nv >= Vs * 0.99999, o = {}, on = !dead || clampd, vl = nv - E - vp;
    const qa = [Vs - nv, on ? ip : ip / 2], qb = [nv, on ? 0 : -ip / 2]; o.Q1 = a ? qa : qb; o.Q2 = a ? qb : qa; o.L1 = [sg * vl, sg * ip]; o.T1 = [sg * vp, sg * ip]; o.C1 = [E, (-sg * ip) / 2]; o.C2 = [E, (sg * ip) / 2]; const d = (Io + n * sg * ip) / 2; o.D1 = [vp ? (sg * vp > 0 ? 0 : (-2 * Math.abs(vp)) / n) : 0, Math.max(0, d)]; o.D2 = [vp ? (sg * vp > 0 ? (-2 * Math.abs(vp)) / n : 0) : 0, Math.max(0, Io - d)]; o.L = [Math.abs(vp) / n - Vo, Io]; o.Co = [Vo, 0]; return o;
  }, half = [t1, r.need, r.need + r.hold, td, end, ...span(0, td, 20)].filter((t) => t > 0 && t < h), list = pack(T, [...half, h, ...half.map((t) => t + h)], g, ["Q1", "Q2", "L1", "T1", "C1", "C2", "D1", "D2", "L", "Co"], { pri: ["T1"] }); void w;
  return { T, on: 0.5, on2: [0.5, 1], list: [{ part: "Ctl", saw: [[0, 0], [1, 3]], level: 0, gate: box(Math.min(0.49, td / T), 0.5), gate2: box(0.5 + Math.min(0.49, td / T), 1) }, ...list, load(Vo, Io)] };
}
export const MODEL = { resfwd, series, lcc, slip, zvs };

// ---- Boards
const sec = [[11, 19, -40, 146, -40], [11, 19, 46, 146, 46], [9, 104, -40, 104, 46], [9, 134, -40, 134, 46], [9, 24, -40, 24, 46]], pri = [[11, -146, -69, -99, -69], [11, -146, -4, -10, -4], [9, -138, -69, -138, -4], [8, -105, -35, -15, -35], [9, -15, -35, -15, -4], [8, -142, -21, -36, -21]];
const secLoops = [["D1", 1, [[24, -40], [134, -40], [134, 46], [24, 46]]], ["D2", 1, [[24, 46], [24, -40], [134, -40], [134, 46], [24, 46]]]];
const half = (cs, cp, lo) => ({
  cu: [...pri, ...(cp ? [[8, -84, -35, -84, -4]] : []), ...sec], via: [[[-56, -54], [-56, -64], [12, -64], [12, -46]], [[-50, -30], [-50, 16], [12, 16]], [[-60, 26], [-92, 26], [-99, 8], [-99, -34]], [[-46, 28], [-30, 28], [-26, 8], [-26, -34]]],
  parts: [{ id: "_in", t: "term", x: -138, y: -68, lab: ["In", -126, 13, 9] }, { id: "C1", t: "can", x: -138, y: -47, s: 0.84 }, { id: "C2", t: "can", x: -138, y: -25, s: 0.84, lab: ["C1, C2", -122, 30, 7] }, { id: "_ret", t: "term", x: -138, y: -3 },
    { id: "Q1", t: "sink", x: -104, y: -40, lab: ["Q1", -100, 13, 10], at: [0, 0] }, { id: "L1", t: "drum", x: -112, y: -18, s: 0.85, lab: [cs || cp ? "Lr" : "L", -114, 13, 8], at: [14, 1] }, ...(cp ? [{ id: "C4", t: "film", x: -84, y: -14, s: 0.6, lab: ["Cp", -82, 13, 8], at: [172, 1] }] : []), { id: "T1", t: "xfmr", x: -62, y: -42, lab: ["T1", -62, 13, 10], at: [1, 0] }, ...(cs ? [{ id: "C3", t: "film", x: -42, y: -14, s: 0.72, lab: ["Cs", -40, 13, 8], at: cp ? [330, 1] : [172, 1] }] : []), { id: "Q2", t: "sink", x: -20, y: -40, lab: ["Q2", -16, 13, 10], at: [2, 0] },
    { id: "Ctl", t: "chip", x: -64, y: 32, lab: ["Driver", -64, 57, 8] }, { id: "D1", t: "diode", x: 24, y: -40, lab: ["D1", 44, -22, 9], ...(lo ? {} : { at: [3, 0] }) }, { id: "D2", t: "diode", x: 24, y: 12, lab: ["D2", 24, 64, 10], at: [lo ? 3 : 4, 0] }, ...(lo ? [{ id: "L", t: "choke", x: 66, y: -40, s: 0.72, lab: ["Lo", 92, -58, 9], at: [4, 0] }] : []), { id: "Co", t: "can", x: 104, y: 2, lab: ["Co", 98, 64, 10], at: [606, 1] }, { id: "Load", t: "load", x: 134, y: 4, lab: ["Load", 132, 64, 9] }],
  loops: [["Q1", 1, [[-138, -47], [-138, -69], [-104, -69], [-104, -35], [-42, -35], [-42, -21], [-138, -21]]], ["Q2", 1, [[-138, -36], [-138, -21], [-42, -21], [-42, -35], [-20, -35], [-15, -35], [-15, -4], [-138, -4]]], ...secLoops],
});
export const PLAN = {
  resfwd: {
    cu: [[11, -146, -69, -57, -69], [11, -146, -4, -92, -4], [9, -138, -69, -138, -4], [8, -104, -35, -70, -35], [9, -107, -35, -107, -4], [11, -6, -40, 146, -40], [11, -6, 46, 146, 46], [9, 0, -40, 0, 46], [9, 40, -40, 40, 46], [9, 108, -40, 108, 46], [9, 136, -40, 136, 46]], via: [[[-50, -54], [-50, -62], [-10, -62], [-10, -44]], [[-44, -30], [-44, 46], [-10, 46]], [[-84, 34], [-99, 26], [-99, -30]], [[-90, -26], [-90, -4]]],
    parts: [{ id: "_in", t: "term", x: -138, y: -68, lab: ["In", -126, 14, 9] }, { id: "Cin", t: "can", x: -138, y: -36, s: 0.9 }, { id: "_ret", t: "term", x: -138, y: -3 }, { id: "Q1", t: "sink", x: -108, y: -40, lab: ["Q1", -108, 14, 10], at: [0, 0] }, { id: "D3", t: "small", x: -90, y: -14, lab: ["D3", -88, 6, 8] }, { id: "Lr", t: "drum", x: -78, y: -36, s: 0.7, lab: ["Lr", -72, -12, 8], at: [172, 1] }, { id: "T1", t: "xfmr", x: -50, y: -42, lab: ["T1", -46, -12, 10], at: [1, 0] }, { id: "Ctl", t: "chip", x: -72, y: 36, lab: ["Driver", -72, 60, 8] }, { id: "Cr", t: "film", x: 0, y: 6, s: 0.72, lab: ["Cr", 0, 64, 10], at: [14, 1] }, { id: "D1", t: "diode", x: 16, y: -40, lab: ["D1", 24, -20, 9], at: [2, 0] }, { id: "D2", t: "diode", x: 40, y: 12, lab: ["D2", 40, 64, 10], at: [3, 0] }, { id: "L", t: "choke", x: 74, y: -40, s: 0.72, lab: ["Lo", 98, -58, 9], at: [4, 0] }, { id: "Co", t: "can", x: 108, y: 2, lab: ["Co", 100, 64, 10], at: [606, 1] }, { id: "Load", t: "load", x: 136, y: 4, lab: ["Load", 134, 64, 9] }],
    loops: [["Q1", 1, [[-138, -69], [-50, -69], [-50, -35], [-107, -35], [-107, -4], [-138, -4]]], ["D3", 1, [[-138, -4], [-107, -4], [-107, -35], [-50, -35], [-50, -69], [-138, -69]]], ["D1", 1, [[-6, -40], [136, -40], [136, 46], [-6, 46]]], ["D2", 1, [[40, 46], [40, -40], [136, -40], [136, 46], [40, 46]]]],
  },
  series: half(true, false, false), lcc: half(true, true, true), slip: half(true, true, true), zvs: half(false, false, true),
};
export const PROBLEMS = [
  { id: "resfwd", ch: 13, controls: [c("tg", "t<sub>on</sub>", "ns", 100, 600, 5, 300, 1e-9, "added"), c("V", "V<sub>dc</sub>", "V", 90, 200, 5, 150), c("L", "L<sub>r</sub>", "µH", 1, 8, 0.1, 2.7, 1e-6), c("C", "C<sub>r</sub>", "µF", 0.05, 0.35, 0.01, 0.15, 1e-6), c("Io", "I<sub>o</sub>", "A", 0.5, 12, 0.1, 6.2), c("Lm", "L<sub>m</sub>", "µH", 15, 60, 1, 25, 1e-6), c("f", "f<sub>s</sub>", "kHz", 200, 1000, 4, 856, 1e3)] },
  { id: "series", ch: 13, controls: [c("f", "f", "kHz", 60, 400, 1, 130, 1e3, "added"), c("R", "R<sub>o</sub>", "Ω", 3, 100, 0.2, 9.6, 1, "added"), c("Vin", "V<sub>in</sub>", "V", 200, 380, 5, 320), c("L", "L<sub>r</sub>", "µH", 60, 250, 1, 122, 1e-6, "added"), c("Cs", "C<sub>s</sub>", "nF", 8, 47, 0.1, 20.7, 1e-9, "added")] },
  { id: "lcc", ch: 13, controls: [c("f", "f", "kHz", 60, 400, 1, 102, 1e3, "added"), c("R", "R<sub>o</sub>", "Ω", 0.3, 12, 0.1, 0.8, 1, "added"), c("Cp", "C<sub>p</sub>", "nF", 4, 60, 1, 22, 1e-9, "added"), c("Cs", "C<sub>s</sub>", "nF", 4, 60, 1, 22, 1e-9, "added"), c("Vin", "V<sub>in</sub>", "V", 200, 380, 5, 320)], toggle: { key: "tk", options: ["prc", "lcc"], val: "prc" } },
  { id: "slip", ch: 13, controls: [c("floor", "f<sub>min</sub>", "kHz", 60, 300, 1, 100, 1e3, "added"), c("Vin", "V<sub>in</sub>", "V", 160, 380, 5, 290), c("tol", "ΔL", "%", -30, 30, 1, 0, 0.01, "added"), c("R", "R<sub>o</sub>", "Ω", 0.1, 5, 0.05, 0.4, 1, "added")], toggle: { key: "hist", options: ["steady", "dip"], val: "steady" } },
  { id: "zvs", ch: 13, controls: [c("R", "R<sub>o</sub>", "Ω", 0.4, 12, 0.1, 1, 1, "added"), c("L", "L", "µH", 1, 40, 0.5, 15, 1e-6, "added"), c("C", "C<sub>1</sub>, C<sub>2</sub>", "pF", 50, 600, 10, 200, 1e-12, "added"), c("Vs", "V<sub>s</sub>", "V", 200, 400, 5, 320), c("f", "f", "kHz", 200, 1000, 10, 500, 1e3, "added"), c("td", "t<sub>d</sub>", "ns", 20, 400, 5, 150, 1e-9, "added")] },
];
export const CHALLENGE = {
  resfwd: [
    { keep: { L: 1.5, V: 150, Io: 6.2 }, need: [["Poff", "<=", 0.05], ["Vo", ">=", 3]], sol: { tg: 200 } },
    { keep: { f: 500, Io: 6.2, V: 150 }, need: [["calm", "is", true], ["Poff", "<=", 0.05]], sol: { Lm: 50 } },
    { keep: { V: 120, Io: 6.2 }, need: [["Vo", ">=", 5], ["Poff", "<=", 0.05]], sol: { C: 0.3, L: 3.5 } }],
  series: [
    { keep: { R: 38, Vin: 320, L: 122, Cs: 20.7 }, need: [["Vo", ">=", 47], ["Vo", "<=", 49]], sol: { f: 254 } },
    { keep: { R: 48, Vin: 320 }, need: [["Vo", ">=", 47], ["Vo", "<=", 49], ["fneed", "<=", 175e3]], sol: { f: 170, L: 250, Cs: 16 } },
    { keep: { R: 9.6, Vin: 320 }, need: [["Vo", ">=", 47], ["Vo", "<=", 49], ["Vcs", "<=", 120]], sol: { f: 170, L: 60, Cs: 40 } }],
  lcc: [
    { keep: { tk: "lcc", R: 0.8, Cp: 22, Cs: 22, Vin: 320 }, need: [["Vo", ">=", 11.8], ["Vo", "<=", 12.2]], sol: { f: 167 } },
    { keep: { R: 0.8, Vin: 320 }, need: [["Vo", ">=", 11.8], ["Vo", "<=", 12.2], ["keep", "<=", 0.6]], sol: { tk: "lcc", Cp: 8, f: 167 } },
    { keep: { tk: "prc", R: 0.8, Vin: 320 }, need: [["Vo", ">=", 11.8], ["Vo", "<=", 12.2], ["fl", "<=", 140e3]], sol: { Cp: 40, f: 98 } }],
  slip: [
    { keep: { hist: "dip", Vin: 290, R: 0.4, tol: 0 }, need: [["ok", "is", true]], sol: { floor: 145 } },
    { keep: { hist: "dip", floor: 100, Vin: 290, R: 0.4 }, need: [["ok", "is", true]], sol: { tol: -20 } },
    { keep: { hist: "dip", tol: 20, Vin: 290, R: 0.4 }, need: [["ok", "is", true]], sol: { floor: 130 } }],
  zvs: [
    { keep: { R: 4, Vs: 320, f: 500 }, need: [["Psw", "<=", 0.5]], sol: { L: 40, C: 50, td: 130 } },
    { keep: { C: 500, Vs: 320 }, need: [["Psw", "<=", 0.5], ["Vo", ">=", 10]], sol: { L: 30, td: 350, f: 300 } },
    { keep: { f: 1000, R: 1, Vs: 320 }, need: [["Psw", "<=", 0.1], ["Vo", ">=", 11]], sol: { L: 8, C: 100, td: 80 } }],
};
