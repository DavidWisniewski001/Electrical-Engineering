// Page logic: state, controls, board, plots, questions. No physics here and no visible text.
const kit = { iso, segment, radialTicks, slabOf, cylinder, haloOf, corners, depthOf, planOutline, insetPlan, ring, sideSeam, sideArc, sideRing, lineOnTop, onTop, topTicks, topMatrix, faceTextSvg, fitProjection, boxCorners, solidSvg, lineSvg, dotsSvg };
const B = boardKit(kit, PLANS), still = matchMedia("(prefers-reduced-motion: reduce)");
const $ = (q, el = document) => el.querySelector(q), $$ = (q, el = document) => [...el.querySelectorAll(q)];
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const num = (v) => { if (!isFinite(v)) return "–"; const a = Math.abs(v); if (a < 1e-9) return "0"; return String(+v.toFixed(a >= 100 ? 0 : a >= 10 ? 1 : a >= 1 ? 2 : 3)); };
const N = "\u202f", un = (k, t) => (v) => num(v * k) + N + t;
const fine = (v) => { const a = Math.abs(v); return a >= 10 && a < 100 ? String(+v.toFixed(2)) : a >= 100 && a < 1000 ? String(+v.toFixed(1)) : num(v); };
const u = { n: fine, V: un(1, "V"), A: un(1, "A"), W: un(1, "W"), pc: un(100, "%"), us: un(1e6, "µs"), uH: un(1e6, "µH"), mV: un(1e3, "mV"), mR: un(1e3, "mΩ"), uJ: un(1e6, "µJ"), mJ: un(1e3, "mJ"), mA: un(1e3, "mA") };

const sinkH = (w, k) => clamp(13 + w * k, 13, 84), cube = (e, ref, k = 1) => clamp(k * Math.cbrt(e / ref), 0.5, 1.42);
const SPEC = {
  linear: { fn: linear, outs: { Vhigh: u.V, drop: u.V, Pq: u.W, Po: u.W, eff: u.pc }, parts: { Q1: ["Pq"] },
    cfg: { s1: "Q1", lit: "s1", ctl: "AMP" }, size: (s, r) => ({ Q1: sinkH(r.Pq, 0.24), C: 0.55 }), bar: (r) => [r.Po, r.Pq] },
  loss: { fn: buckLoss, outs: { Pq: u.W, Pd: u.W, Pac: u.W, Pdc: u.W, eff: u.pc, effLinear: u.pc }, parts: { Q1: ["Pq"], D1: ["Pd"] },
    cfg: { s1: "Q1", mid: "D1", s2: "L", lit: "s1" }, size: (s, r) => ({ Q1: sinkH(r.Pq, 1), D1: sinkH(r.Pd, 1), L: 0.85, C: 1 }), bar: (r) => [r.Po, r.Pdc, r.Pac], cycle: true },
  choke: { fn: buckChoke, outs: { dI: u.A, Ipk: u.A, Icrit: u.A, Ton: u.us, E: u.mJ, Lneed: u.uH }, parts: { L: ["E"] },
    cfg: { s1: "Q1", mid: "D1", s2: "L", lit: "s2" }, size: (s, r) => ({ Q1: 26, D1: 22, L: cube(r.E, 2.27e-3), C: 1 }), cycle: true, win: 80 },
  cap: { fn: (s) => ({ ...outCap(s), Ton: s.D / s.f, Tr: (1 - s.D) / s.f, Tdead: 0 }), outs: { Ro: u.mR, Vesr: u.mV, Vcap: u.mV, total: u.mV }, parts: {},
    cfg: { s1: "Q1", mid: "D1", s2: "L", lit: "co" }, size: (s) => ({ Q1: 26, D1: 22, L: 1, C: s.C / 1e-3 }), cycle: true, win: 80 },
  boost: { fn: boost, outs: { Ton: u.us, Tr: u.us, Tdead: u.us, Ipk: u.A, Pstored: u.W, Pdirect: u.W }, parts: { L: ["E"] }, bar: (r) => [r.Pstored, r.Pdirect],
    cfg: { s1: "L", mid: "Q1", s2: "D1", lit: "s1" }, size: (s, r) => ({ Q1: 24, D1: 20, L: cube(r.E, 70e-6, 0.85), C: 1 }), cycle: true, win: 40 },
  invert: { fn: inverter, outs: { Ton: u.us, Tr: u.us, Tdead: u.us, Ipk: u.A, Vq: u.V, Pstored: u.W }, parts: { L: ["E"] },
    cfg: { s1: "Q1", mid: "L", s2: "D1", lit: "mid" }, size: (s, r) => ({ Q1: 24, D1: 20, L: cube(r.E, 100e-6, 0.85), C: 1 }), cycle: true, win: 40 },
};
const FLY = { fly: true, s1: "Q1", mid: "L", s2: "D1", lit: "mid" }, flyL = (r) => Math.min(1.18, cube(r.E, 1.25e-3, 0.95));
Object.assign(SPEC, {
  stress: { fn: flyStress, outs: { Vms: u.V, peak: u.V, margin: u.V, Ipk: u.A, TonMax: u.us, Vd: u.V }, parts: { L: ["E"], Q1: ["peak"] }, cfg: { ...FLY, lit: "s1" }, size: (s, r) => ({ Q1: 26, D1: 24, L: flyL(r), split: s.n, C: 1 }), cycle: true, win: 40, alarm: (s, r) => (r.margin < 0 ? "Q1" : "") },
  dcm: { fn: flyback, outs: { Ton: u.us, Tr: u.us, Tdead: u.us, Ipk: u.A, Is: u.A, Irms: u.A, Isrms: u.A }, parts: { L: ["E"] }, cfg: FLY, size: (s, r) => ({ Q1: 26, D1: 24, L: flyL(r), split: s.n, C: 1 }), cycle: true, win: 40 },
  fcap: { fn: flyCap, outs: { Ro: u.mR, droop: u.mV, spike: u.V, ripRms: u.A, Tr: u.us }, parts: { L: ["E"] }, cfg: { ...FLY, lit: "co" }, size: (s, r) => ({ Q1: 26, D1: 24, L: flyL(r), split: s.n, C: s.C / 2.8e-3 }), cycle: true, win: 40 },
  ccm: { fn: flyback, outs: { Ipk: u.A, Is: u.A, Isrms: u.A, Ton: u.us, Tdead: u.us, Lcont: u.uH }, parts: { L: ["E"] }, cfg: FLY, size: (s, r) => ({ Q1: 26, D1: 24, L: flyL(r), split: s.n, C: 1 }), cycle: true, win: 40 },
  core: { fn: mppCore, outs: { NI: num, lim: num, use: u.pc, L0: u.uH, Lnow: u.uH, Nmax: num }, parts: {}, cfg: { ...FLY, toroid: true }, size: (s) => ({ Q1: 26, D1: 24, L: 1, C: 1, N: s.N }), alarm: (s, r) => (r.use > 1 ? "L" : "") },
});
const deg = un(1, "°C"), gauss = un(1, "G"), mH = un(1e3, "mH"), times = (v) => num(v), sq = un(1e6, "µΩ"), mil = un(1, "mil"), chokeCfg = { s1: "Q1", mid: "D1", s2: "L", lit: "s2" };
Object.assign(SPEC, {
  xcore: { fn: xcore, bench: true, px: "B", outs: { Po: u.W, Pv: un(1, "mW/cm³"), Pc: u.W, rise: deg }, parts: {}, cfg: { bench: "core" }, size: (s, r) => ({ L: 1.35 * Math.cbrt(r.vol / 43.5), rise: r.rise }), cycle: true, alarm: (s, r) => (r.rise > 75 ? "L" : "") },
  layers: { fn: layers, bench: true, outs: { d: mil, X: times, Fr: times, Rdc: sq, Rac: sq, best: mil }, parts: {}, cfg: { bench: "layers", txt: STR.skinBar }, size: (s, r) => ({ p: s.p, h: s.h, d: r.d }), cycle: true },
  gap: { fn: gapChoke, px: "Io", mag: "mT", outs: { L: u.uH, Bpk: un(1e3, "mT"), gap: un(1e3, "mm"), R: u.mR, P: u.W, rise: deg }, parts: { L: ["gap"] }, cfg: chokeCfg, size: (s, r) => ({ Q1: 26, D1: 22, L: 1.05, gap: Math.min(10, 0.5 + r.gap * 1.6e3), C: 1 }), cycle: true, win: 80, alarm: (s, r) => (r.Bpk > 0.2500001 ? "L" : "") },
  kool: { fn: koolChoke, px: "Io", mag: "G", outs: { L: mH, H: un(1, "Oe"), pct: u.pc, dI: u.A, P: u.W, rise: deg }, parts: { L: ["L"] }, cfg: { ...chokeCfg, toroid: true }, size: (s) => ({ Q1: 26, D1: 22, L: 1, N: s.N * 0.3, C: 1 }), cycle: true, win: 80 },
  powder: { fn: powder, px: "N", mag: "G", outs: { G: gauss, Pc: u.W, Pw: u.W, total: u.W, rise: deg, L: mH, dI: u.A }, parts: { L: ["total"] }, bar: (r) => [r.Pw, r.Pc], cfg: { s1: "L", mid: "Q1", s2: "D1", lit: "s1" }, size: (s) => ({ Q1: 24, D1: 20, L: s.mix === 60 ? 1.06 : 1.12, C: 1 }), cycle: true, win: 40 },
  swing: { fn: swingChoke, px: "Io", mag: "G", outs: { H: un(1, "Oe"), pct: u.pc, L: mH, dI: u.A, dry: u.mA, P: u.W }, parts: { L: ["L"] }, cfg: chokeCfg, size: () => ({ Q1: 26, D1: 22, L: 1.15, C: 1 }), cycle: true, win: 80 },
});
SPEC.linear.px = "Vo";
const uJ = un(1e6, "µJ"), nF = un(1e9, "nF"), snR = (P) => ({ rs: Math.max(0.62, Math.min(1.18, Math.cbrt(P / 9.5))), heat: P / 32 });
Object.assign(SPEC, {
  off: { fn: hardOff, snub: true, view: "edge", px: "tf", outs: { Ip: u.A, Ppk: u.W, E: uJ, share: u.pc, P: u.W }, parts: {}, cfg: { snub: "none", lit: "Q1" }, ids: ["Q1", "L", "Cin", "Ctl"], size: (s, r) => ({ Q1: sinkH(r.P, 1) }), cycle: true, win: 20 },
  rcd: { fn: rcd, snub: true, view: "edge", px: "C", outs: { Pq: u.W, Pr: u.W, total: u.W, v0: u.V, peak: u.V, Cdes: nF }, parts: {}, bar: (r) => [r.Pq, r.Pr], cfg: { snub: "rcd", lit: "C1" }, ids: ["Q1", "C1", "D1", "R1", "L", "Cin", "Ctl"], size: (s, r) => ({ Q1: sinkH(r.Pq, 1), C: s.C, ...snR(r.Pr) }), cycle: true, win: 20 },
  spike: { fn: spike, snub: true, view: "edge", outs: { peak: u.V, margin: u.V, Zo: un(1, "Ω"), Pq: u.W, Pr: u.W }, parts: {}, cfg: { snub: "rcd", lit: "Q1" }, ids: ["Q1", "C1", "D1", "R1", "L", "Cin", "Ctl"], size: (s, r) => ({ Q1: sinkH(r.Pq, 1), C: s.C, ...snR(r.Pr) }), cycle: true, win: 20, alarm: (s, r) => (r.margin < 0 ? "Q1" : "") },
  lossless: { fn: lossless, snub: true, view: "on", outs: { half: u.us, Ton: u.us, I1: u.A, v0: u.V, Pq: u.W, saved: u.W }, parts: {}, cfg: { snub: "lossless", lit: "C1" }, ids: ["Q1", "C1", "D1", "L1", "L", "Cin", "Ctl"], size: (s, r) => ({ Q1: sinkH(r.Pq, 1), C: s.C, ls: Math.max(0.7, Math.min(1.15, Math.cbrt(s.L1 / 150e-6))) }), cycle: true, win: 20, alarm: (s, r) => (r.done ? "" : "C1") },
  clamp: { fn: clamped, snub: true, view: "edge", px: "C", outs: { peak: u.V, Pq: u.W, Pr: u.W, total: u.W, It: u.A, Pret: u.W }, parts: {}, bar: (r) => [r.Pq, r.Pr], cfg: { snub: "clamp", lit: "Tc" }, ids: ["Q1", "C1", "D1", "R1", "Tc", "L", "Cin", "Ctl"], size: (s, r) => ({ Q1: sinkH(r.Pq, 1), C: s.C, on: s.on === "yes", ...snR(r.Pr) }), cycle: true, win: 20 },
});
const dBs = un(1, "dB"), degr = (v) => num(v) + "°", settled = (v) => (isFinite(v) ? u.us(v) : STR.never), Hz = (v) => (!isFinite(v) ? "–" : v >= 1000 ? num(v / 1e3) + N + "kHz" : num(v) + N + "Hz"), kR = (v) => (v >= 1000 ? num(v / 1e3) + N + "kΩ" : num(v) + N + "Ω"), pF = (v) => (v >= 1e-9 ? num(v * 1e9) + N + "nF" : num(v * 1e12) + N + "pF");
const parts12 = (r) => Object.fromEntries(Object.entries(r.a).map(([k, v]) => [k, (k[0] === "R" ? kR(v) : pF(v)).replace(N, "")])), coS = (C, ref) => clamp(Math.cbrt(C / ref), 0.72, 1.3), meter = (r) => ({ dial: clamp(r.pm / 90, 0, 1), bad: r.pm < 30 });
const LOOP = { loop: true, cycle: true, view: "cycle", parts: {}, win: 1 }, ids12 = ["Co", "L", "Load", "D1", "EA", "Ctl", "R2", "C1", "C2"], wob = (s, r) => (r.pm < 0 ? "EA" : "");
Object.assign(SPEC, {
  lcf: { ...LOOP, fn: lcFilter, px: "f", outs: { Fo: Hz, Fe: Hz, g: dBs, gt: dBs, lag: degr }, cfg: { loop: "sine" }, ids: ["Co", "L", "Load", "D1"], size: (s, r) => ({ L: clamp(0.8 * Math.cbrt(s.L / 15e-6), 0.55, 1), C: coS(s.C, 2.6e-3), dial: r.lag / 180, bad: false }) },
  type2: { ...LOOP, fn: loop2, px: "F", outs: { Fc: Hz, pm: degr, slack: dBs, g120: dBs, dip: u.mV, settle: settled, rip: u.V }, cfg: { loop: "t2" }, ids: ids12, size: (s, r) => ({ L: 0.8, C: coS(s.C, 2.6e-3), txt: parts12(r), ...meter(r) }), alarm: wob },
  type3: { ...LOOP, fn: loop3, px: "F", outs: { Fc: Hz, pm: degr, slack: dBs, g120: dBs, dip: u.mV, settle: settled }, cfg: { loop: "t3" }, ids: [...ids12, "C3"], size: (s, r) => ({ L: 0.95, C: coS(s.C, 2.6e-3), txt: parts12(r), ...meter(r) }), alarm: wob },
  cond: { ...LOOP, fn: condLoop, px: "f", noDrag: true, outs: { slack: dBs, Fw: (v) => (v ? Hz(v) : "–"), Fc: Hz, pm: degr, pmFull: degr, g120: dBs }, cfg: { loop: "t3" }, ids: [...ids12, "C3"], size: (s, r) => ({ L: 0.95, C: 1, txt: parts12(r), ...meter(r) }), alarm: wob },
  flyloop: { ...LOOP, fn: flyLoop, px: "f", noDrag: true, outs: { Gdc: times, F1: Hz, F1true: Hz, Fc: Hz, pm: degr, g120: dBs, dip: u.mV, settle: settled }, cfg: { loop: "fly" }, ids: ["Co", "Load", "L", "EA", "Ctl", "R2", "C1", "C2"], size: (s, r) => ({ L: 0.8, C: coS(s.C, 5e-3) * 1.1, txt: parts12(r), ...meter(r) }), alarm: wob },
});
const PWR = { pw: true, cycle: true, mag: "G", parts: {}, win: 20 }, kW = { D1: 22, L: 0.72, T: 0.86 }, qs = (r) => sinkH(1.2 * r.Ip, 1);
Object.assign(SPEC, {
  master: { ...PWR, px: "Im", fn: slaves, outs: { Vs: u.V, Ton: u.us, step: u.V, dry: u.A, dryS: u.A, duty: u.pc }, cfg: { pw: "slave", lit: "L" }, ids: ["L", "Ls", "Q1", "Q2", "T1", "D1", "D2", "Ds", "Co", "Cs", "Load", "Lb", "Cin", "Ctl"], size: (s) => ({ ...kW, Q1: 26, L: clamp(0.72 * Math.cbrt(s.Lm / 2.5e-6), 0.55, 1) }), alarm: (s, r) => (r.isDry ? "L" : "") },
  walk: { ...PWR, noDrag: true, px: "dt", fn: walk, outs: { I1: u.A, I2: u.A, uneven: u.pc, Bpk: un(1e4, "G"), step: un(1e4, "G"), Pr: u.W }, cfg: { pw: "push", lit: "T1" }, ids: ["T1", "Q1", "Q2", "D1", "D2", "L", "Co", "Load", "Cin", "Ctl"], size: (s, r) => ({ ...kW, Q1: clamp(24 + 3 * (r.I1 - r.If - 1), 18, 60), Q2: clamp(24 + 3 * (r.I2 - r.If - 1), 14, 60) }), alarm: (s, r) => (r.uneven > 0.2 ? "Q1" : "") },
  pheat: { ...PWR, px: "Ts", fn: pushHeat, outs: { Pac: u.W, Pdc: u.W, P: u.W, ratio: (v) => num(v) + " : 1", Ip: u.A, Vp: u.V }, bar: (r) => [r.Pdc, r.Pac], cfg: { pw: "push", lit: "Q1" }, ids: ["Q1", "Q2", "T1", "D1", "D2", "L", "Co", "Load", "Cin", "Ctl"], size: (s, r) => ({ ...kW, Q1: sinkH(r.P, 1.3) }) },
  reset: { ...PWR, fn: reset, outs: { Ip: u.A, Vms: u.V, use: u.pc, Dmax: num, Im: u.A, dB: un(1e4, "G") }, cfg: { pw: "one", lit: "T1" }, ids: ["T1", "Da", "Q1", "D1", "D2", "L", "Co", "Load", "Cin", "Ctl"], size: (s, r) => ({ ...kW, Q1: qs(r) }), alarm: (s, r) => (r.ok ? "" : "T1") },
  ends: { ...PWR, noDrag: true, px: "Vo", fn: ends, outs: { Vq: u.V, Ip: u.A, Vfw: u.V, sw: num, Vhi: u.V, Vlo: u.V }, cfg: { pw: "one", lit: "Q1" }, ids: ["Q1", "Q2", "Da", "Db", "T1", "T2", "D1", "D2", "D3", "L", "Co", "Load", "Cin", "Ctl"], size: (s, r) => ({ ...kW, Q1: qs(r), kind: s.kind }) },
});
Object.assign(SPEC, {
  mains: { ...PWR, mag: "", win: 33, fn: mains, outs: { Vpk: u.V, Vlo: u.V, rip: u.V, Vst: u.V, Iline: u.A, Irms: u.A }, cfg: { pw: "mains", lit: "S1" }, ids: ["C1", "C2", "D1", "D2", "D3", "D4", "S1", "Line", "Load"], size: (s, r) => ({ C: s.C, open: s.sw === "open" }), alarm: (s, r) => (r.Vst > 450 ? "C1" : "") },
  block: { ...PWR, px: "Cb", fn: block, outs: { dV: u.V, droop: u.pc, Vcb: u.V, Cdes: un(1e6, "µF"), Ip: u.A, gain: u.pc }, cfg: { pw: "half", lit: "Cb" }, ids: ["Cb", "T1", "Q1", "Q2", "C1", "C2", "D1", "D2", "L", "Co", "Load", "Ctl"], size: (s, r) => ({ ...kW, Q1: qs(r), Cb: clamp(0.72 * Math.cbrt(s.Cb / 0.49e-6), 0.45, 0.95), noCb: s.fit === "no" }), alarm: (s, r) => (r.bad ? "T1" : "") },
  shoot: { ...PWR, px: "ts", fn: shoot, outs: { gap: u.us, dead: u.us, ov: u.us, Ish: u.A, safe: u.pc }, cfg: { pw: "half", lit: "Q1" }, ids: ["Q1", "Q2", "T1", "Cb", "C1", "C2", "D1", "D2", "L", "Co", "Load", "Ctl"], size: (s, r) => ({ ...kW, Q1: 26 }), alarm: (s, r) => (r.ov > 0 ? "Q1" : "") },
  bridge: { ...PWR, noDrag: true, px: "Vac", fn: bridge, outs: { Ip: u.A, Vq: u.V, qn: num, Irms: u.A, cmil: num, Np: num }, cfg: { pw: "half", lit: "Q1" }, ids: ["Q1", "Q2", "Q3", "Q4", "Da", "Db", "T1", "Cb", "C1", "C2", "D1", "D2", "L", "Co", "Load", "Cin", "Ctl"], size: (s, r) => ({ ...kW, Q1: qs(r) }) },
});
Object.assign(SPEC, {
  peak: { ...PWR, mag: "", win: 40, px: "Vdc", fn: peak, outs: { left: u.pc, hunt: u.A, Iav: u.A, need: u.pc, D: u.pc, dI: u.A }, cfg: { pw: "buck", s1: "Q1", mid: "D1", s2: "L", sense: true, lit: "s2" }, ids: ["L", "Rs", "Q1", "D1", "Co", "Load", "Cin", "Ctl"], size: (s) => ({ Q1: 24, D1: 22, L: clamp(0.8 * Math.cbrt(s.L / 4e-5), 0.6, 1.15), C: 1 }), alarm: (s, r) => (r.bad ? "L" : "") },
  turnon: { ...PWR, mag: "", px: "L2", fn: turnon, outs: { Pq: u.W, Pr: u.W, Pt: u.W, Vq: u.V, chg: u.pc, t95: u.us }, cfg: { pw: "buck", s1: "Q1", mid: "D1", s2: "L", soft: true, lit: "s1" }, ids: ["Q1", "D1", "L2", "Rc", "L", "Load", "Cin", "Ctl"], size: (s, r) => ({ Q1: sinkH(r.Pq, 1.1), D1: 22, L: 0.95, C: 1, fit: r.on, heat: r.Pr / 40 }), alarm: (s, r) => (r.on && r.chg < 0.95 ? "L2" : r.Pq > 60 ? "Q1" : "") },
  overlap: { ...PWR, px: "ov", fn: overlap, outs: { Ish: u.A, Pz: u.W, Pq: u.W, Pe: u.W, Ip: u.A, Vtop: u.V }, cfg: { pw: "full", lit: "Q1" }, ids: ["Q1", "Q2", "Q3", "Q4", "T1", "L1", "Dz", "Cb", "C1", "C2", "D1", "D2", "L", "Co", "Load", "Ctl"], size: (s, r) => ({ ...kW, Q1: sinkH(r.Pe, 0.35) }), alarm: (s, r) => (r.bad ? (r.cf ? "Dz" : "Q1") : "") },
  feed: { ...PWR, px: "Vdc", fn: feed, outs: { Ton: u.us, D: u.pc, I: u.A, Irms: u.A, Vq: u.V, gapI: u.pc }, cfg: { pw: "feed", lit: "Q1" }, ids: ["Q1", "Q2", "T1", "T2", "D1", "D2", "D3", "Co", "Load", "Cin", "Ctl"], size: (s, r) => ({ ...kW, Q1: qs({ Ip: r.Irms * 1.3 }) }) },
});
const isFly = (id) => PROBLEMS.find((q) => q.id === id).ch === 4;
const flows = (id, st, s, r) => {
  if (id === "core") return [["fly-pri"], [s.Ip]];
  if (isFly(id)) { const io = r.Io ?? s.Io; return st === "on" ? [["fly-pri", "co-load"], [1, io]] : st === "off" ? [["fly-sec"], [1]] : [["co-load"], [io]]; }
  const io = r.Io ?? s.Io ?? 5, mean = r.Ipk !== undefined ? (r.Ipk + r.Imin) / 2 : io;
  if (id === "linear") return [["in-s1-s2-load"], [io]];
  if (id === "boost" || id === "powder") return st === "on" ? [["in-mid", "co-load"], [mean, io]] : st === "off" ? [["in-s1-s2-load"], [mean]] : [["co-load"], [io]];
  if (id === "invert") return st === "on" ? [["in-mid", "co-load-neg"], [mean, io]] : st === "off" ? [["inv-off"], [mean]] : [["co-load-neg"], [io]];
  return st === "on" ? [["in-s1-s2-load"], [mean]] : st === "off" ? [["buck-off"], [mean]] : [["co-load"], [io]];
};
const MORE = { turnon: { Ldes: u.uH }, feed: { Ipk: u.A, Vb: u.V, cmil: num }, bridge: { va: num, Vlo: u.V }, walk: { Lm: u.uH, Ims: u.A }, reset: { Tset: u.us }, ends: { Vfwh: u.V }, loss: { balance: (v) => num(v) + " : 1" }, choke: { margin: (v) => num(v) + " : 1" }, cap: { share: (v) => num(v) + " : 1" }, boost: { dead: u.pc }, invert: { dead: u.pc, Po: u.W }, dcm: { dead: u.pc, Vms: u.V }, fcap: { Is: u.A, ripBook: u.A }, ccm: { dead: u.pc, mid: u.A, midS: u.A }, core: { H: (v) => num(v) }, layers: { over: (v) => "× " + num(v) }, gap: { Bac: un(1e3, "mT") }, powder: { ratio: (v) => num(v) + " : 1" }, swing: { ratio: (v) => num(v) + " : 1" }, rcd: { Pq0: u.W, Ix: u.A, book: u.V }, spike: { book: u.V, over: u.V }, lossless: { full: u.us }, clamp: { over: u.V }, lcf: { Q: times }, type2: { pmBook: degr }, type3: { pmBook: degr } };
const family = { linear: "linear", loss: "buck", choke: "buck", cap: "buck", boost: "boost", invert: "invert", stress: "fly", dcm: "fly", fcap: "fly", ccm: "fly", core: "fly", xcore: "", layers: "", gap: "buck", kool: "buck", powder: "boost", swing: "buck", off: "snub", rcd: "snub", spike: "snub", lossless: "snub", clamp: "snub", master: "pw", walk: "pw", pheat: "pw", reset: "pw", ends: "pw", mains: "pw", block: "pw", shoot: "pw", bridge: "pw", peak: "pw", turnon: "pw", overlap: "pw", feed: "pw", lcf: "loop", type2: "loop", type3: "loop", cond: "loop", flyloop: "loop" };
/*CHAPTERS*/

// ---------- plots ----------
function plot(el, { x, y, xl, yl, series = [], areas = [], hlines = [], vlines = [], dots = [], texts = [], cursor = false, label, xt }) {
  const w = el.clientWidth || 600, h = w < 480 ? 230 : 250, m = { l: 46, r: 14, t: 26, b: 40 };
  const X = (v) => m.l + ((v - x[0]) / (x[1] - x[0])) * (w - m.l - m.r), Y = (v) => h - m.b - ((v - y[0]) / (y[1] - y[0])) * (h - m.t - m.b);
  const nice = (a, b, n) => { const raw = (b - a) / n, p = 10 ** Math.floor(Math.log10(raw)), st = [1, 2, 2.5, 5, 10].map((q) => q * p).find((q) => q >= raw - 1e-12), o = []; for (let v = Math.ceil(a / st - 1e-9) * st; v <= b + st * 1e-6; v += st) o.push(Math.abs(v) < st * 1e-6 ? 0 : v); return o; };
  const o = [], d = (pts) => "M" + pts.map(([a, b]) => X(a).toFixed(1) + " " + Y(b).toFixed(1)).join("L");
  for (const v of nice(y[0], y[1], 4)) o.push(`<line class="grid" x1="${m.l}" x2="${w - m.r}" y1="${Y(v)}" y2="${Y(v)}"/><text class="tick" x="${m.l - 7}" y="${Y(v) + 4}" text-anchor="end">${num(v)}</text>`);
  if (xt) { for (const [v, t] of xt) o.push(`<line class="grid" x1="${X(v)}" x2="${X(v)}" y1="${m.t}" y2="${h - m.b}"/><text class="tick" x="${X(v)}" y="${h - m.b + 17}" text-anchor="middle">${t}</text>`); } else if (xl) for (const v of nice(x[0], x[1], w < 480 ? 4 : 8)) o.push(`<text class="tick" x="${X(v)}" y="${h - m.b + 17}" text-anchor="middle">${num(v)}</text>`);
  o.push(`<line class="axis" x1="${m.l}" x2="${w - m.r}" y1="${Y(Math.max(0, y[0]))}" y2="${Y(Math.max(0, y[0]))}"/>`);
  o.push(`<text class="axl" x="${m.l - 38}" y="14">${yl}</text><text class="axl" x="${w - m.r}" y="${h - 6}" text-anchor="end">${xl || ""}</text>`);
  for (const a of areas) o.push(`<path class="${a.cls}" d="${d(a.pts)}Z"/>`);
  for (const l of hlines) o.push(`<line class="${l.cls}" x1="${m.l}" x2="${w - m.r}" y1="${Y(l.v)}" y2="${Y(l.v)}"/>`);
  for (const l of vlines) o.push(`<line class="${l.cls}" x1="${X(l.v)}" x2="${X(l.v)}" y1="${m.t}" y2="${h - m.b}"/>`);
  for (const s of series) o.push(`<path class="ln ${s.cls}" d="${d(s.pts)}"/>`);
  for (const p of dots) o.push(`<circle class="${p.cls}" cx="${X(p.x)}" cy="${Y(p.y)}" r="5"/>`);
  for (const t of texts) o.push(`<text class="lab ${t.cls || ""}" x="${clamp(X(t.x) + (t.dx || 0), m.l + 2, w - m.r - 2)}" y="${clamp(Y(t.y) + (t.dy || 0), 26, h - m.b - 4)}" text-anchor="${t.a || "start"}">${t.t}</text>`);
  if (cursor) o.push(`<line class="cursor" y1="${m.t}" y2="${h - m.b}" x1="-9" x2="-9"/>`);
  el.innerHTML = `<svg width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" role="img" aria-label="${label}">${o.join("")}</svg>`;
  X.inv = (px) => clamp(x[0] + ((px - m.l) / (w - m.l - m.r)) * (x[1] - x[0]), x[0], x[1]);
  X.Y = Y; return X;
}
const wave = (r, winUs) => {
  const T = r.T * 1e6, ton = r.Ton * 1e6, tr = (r.Tr ?? r.Tfall) * 1e6, pts = [];
  for (let t0 = 0; t0 < winUs - 1e-9; t0 += T) pts.push([t0, r.Imin], [t0 + ton, r.Ipk], [t0 + ton + tr, r.Imin], [t0 + T, r.Imin]);
  const out = []; for (let i = 0; i < pts.length; i++) { if (pts[i][0] <= winUs + 1e-9) out.push(pts[i]); else { const [a, b] = [pts[i - 1], pts[i]]; out.push([winUs, a[1] + ((b[1] - a[1]) * (winUs - a[0])) / (b[0] - a[0])]); break; } }
  return out;
};

const plain = (t) => t.replace(/<[^>]+>/g, "");
// A curve of one output against one slider, with the dot on it, the start values drawn pale, and optional limits.
const versus = ({ S, base, cOf, sm }, fn, key, out, { k = 1, n = 90, top, low = 0, lim = [], more = [], bad = false, fmt, clip = true } = {}) => {
  const c = cOf(key), at = (s, f) => Array.from({ length: n }, (_, i) => { const v = c.min + ((c.max - c.min) * i) / (n - 1); return [v, k * f(fn({ ...s, [key]: v * c.scale }))]; }).filter((q) => isFinite(q[1])), get = typeof out === "function" ? out : (r) => r[out], a = at(S, get), g = at(base, get), mv = Object.keys(base).some((q) => q !== key && S[q] !== base[q]), x = S[key] / c.scale, y = k * get(fn(S)), ex = more.map((m) => ({ cls: m.cls, pts: at(S, m.get) }));
  const hi = top ?? 1.12 * Math.max(...a.map((q) => q[1]), y, ...lim.map((l) => l.v)), lo = low, cut = (o) => (clip ? o.map((q) => [q[0], clamp(q[1], lo, hi)]) : o), rt = x > c.min + (c.max - c.min) * 0.72;
  return { x: [c.min, c.max], y: [lo, hi], hlines: lim.map((l) => ({ cls: "limit", v: l.v })), series: [...(mv ? [{ cls: "ghost", pts: cut(g) }] : []), ...ex.map((e) => ({ ...e, pts: cut(e.pts) })), { cls: bad === 2 ? "hot" : "main", pts: cut(a) }], dots: [{ cls: bad ? "dot bad" : "dot", x, y: clamp(y, lo, hi) }], texts: [...lim.filter((l) => l.t).map((l) => ({ x: l.left ? c.min : c.max, y: l.v, dx: l.left ? 4 : 0, dy: l.dy ?? -6, a: l.left ? "start" : "end", cls: "lim", t: l.t })), { x, y: clamp(y, lo, hi), dx: rt ? -9 : 9, dy: y > lo + (hi - lo) * 0.85 ? 18 : -10, a: rt ? "end" : "start", t: fmt ? fmt(y / k) : num(y) }] };
};
const say = (t, bad) => (t ? `<b class="${bad ? "warn" : ""}">${t}</b>` : ""), keyed = (o) => Object.entries(o).map(([c, t]) => `<span class="key ${c}">${t}</span>`).join("");
// Two outputs against one slider in one plot: a in black, b in blue, each with its own dot.
const twin = (q, fn, key, a, b, o = {}) => { const c = q.cOf(key), va = versus({ ...q, base: q.S }, fn, key, a, { ...o, lim: [] }), vb = versus({ ...q, base: q.S }, fn, key, b, { ...o, lim: [] }), lim = o.lim || [], hi = o.top ?? Math.max(va.y[1], vb.y[1], ...lim.map((l) => l.v)), cut = (p) => p.map((z) => [z[0], clamp(z[1], 0, hi)]), x = q.S[key] / c.scale, dot = (v) => clamp(v.dots[0].y, 0, hi); return { x: va.x, y: [0, hi], hlines: lim.map((l) => ({ cls: "limit", v: l.v })), series: [{ cls: "volt", pts: cut(vb.series.at(-1).pts) }, { cls: "main", pts: cut(va.series.at(-1).pts) }], dots: [{ cls: "dot0", x, y: dot(vb) }, { cls: o.bad ? "dot bad" : "dot", x, y: dot(va) }], texts: lim.filter((l) => l.t).map((l) => ({ x: l.left ? c.min : c.max, y: l.v, dx: l.left ? 4 : 0, dy: -6, a: l.left ? "start" : "end", cls: "lim", t: l.t })), key: keyed({ main: q.L.a, volt: q.L.b }) }; };
const planFlow = (kind, i) => B.loops(kind).map(([name, part, sign]) => [name, sign ? sign * i(part) : Math.abs(i(part))]).filter((z) => z[1] > 0.02);
// ---------- one problem ----------
const labs = [];
function mount(p, index) {
  const X = STR.problems[p.id], Z = SPEC[p.id], root = $("#" + p.id), added = p.id === "boost" || p.id === "invert" || p.id === "layers" || p.id === "master" || p.id === "walk" || p.id === "shoot" || p.id === "peak" || !!Z.added, fly = p.ch === 4;
  const base = initial(p), r0 = Z.fn(base), S = { ...base };
  const own = Z.bench || Z.snub || Z.loop || Z.pw, cfg_ = () => (S.kind ? { ...Z.cfg, pw: S.kind } : Z.cfg); let phase = Z.loop ? 0.13 : 0, mode = Z.cycle ? (still.matches ? (own ? "scrub" : "on") : "run") : null, shown = "", xOf = null, drawn = "", pick = Z.pick || { linear: "Q1", loss: "Q1", choke: "L", cap: "Co", boost: "L", invert: "L", stress: "Q1", dcm: "L", fcap: "Co", ccm: "L", core: "L", rcd: "C1", spike: "Q1", off: "Q1", lossless: "L1", clamp: "Tc", type2: "Co", type3: "Co", cond: "Co", flyloop: "Co", lcf: "Co", walk: "T1", pheat: "Q1", reset: "T1", ends: "Q1", mains: "C1", block: "Cb", shoot: "Q1", bridge: "Q1", turnon: "Q1", overlap: "Q1", feed: "T2" }[p.id] || "L", goal = null; const solved = new Set(), runs = [];
  let view = Z.view; const pwN = (k, i) => ((STR.pwNames[cfg_().pw] || {})[k] || STR.pwNames.all[k] || [STR.partNames[k], STR.partShort[k]])[i], nm = (k) => (Z.pw ? pwN(k, 0) : Z.loop ? (p.id === "flyloop" && k === "L" ? STR.flySec : p.id === "lcf" && k === "D1" ? STR.probe : STR.loopNames[k] || STR.partNames[k]) : Z.snub ? STR.snubNames[k] || STR.partNames[k] : Z.bench ? "T1" : fly && k === "L" ? STR.flyName : STR.partNames[k]), sh = (k) => (Z.pw ? pwN(k, 1) : Z.loop ? (p.id === "flyloop" && k === "L" ? STR.flySecS : p.id === "lcf" && k === "D1" ? STR.probeS : STR.loopShort[k] || STR.partShort[k]) : Z.snub ? STR.snubShort[k] || STR.partShort[k] : Z.bench ? "T1" : fly && k === "L" ? STR.flyShort : STR.partShort[k]);
  const partIds = Z.ids ? Z.ids : p.id === "core" || Z.bench ? [] : [...new Set([Z.cfg.s1, Z.cfg.mid, Z.cfg.s2, "Co", "Load", "Cin", "Ctl"].filter(Boolean))], fmtOf = (k) => Z.outs[k] || (MORE[p.id] || {})[k], nameOf = (k) => X.outs[k] || (X.more || {})[k] || X.controls[k], cOf = (k) => p.controls.find((c) => c.key === k), unit = (c) => c.unit.replace("µΩF", "Ω·µF"), shown_ = (c, v) => num(v / c.scale) + (c.unit ? N + unit(c) : "");
  root.innerHTML = `
  <header class="ph"><h2><span class="pn">${STR.problem} ${index + 1}</span>${X.title}</h2><p class="ref">${X.ref}</p></header>
  <div class="intro"><div class="prose">${X.problem}</div>
    <fieldset class="quiz predict"><legend>${STR.predict}</legend><p>${X.predict.q}</p><div class="opts">${X.predict.options.map((o, i) => `<button type="button" data-i="${i}">${o}</button>`).join("")}</div><div class="fb" aria-live="polite"></div></fieldset></div>
  <div class="lab"><div class="board">
      <svg class="iso-svg" role="img"><g class="under"></g><g class="flow"></g><g class="over"></g><g class="minis" aria-hidden="true"></g></svg>
      ${p.id === "core" || p.id === "layers" ? "" : `<label class="ck"><input type="checkbox" id="${p.id}-mini" checked> ${STR.onBoard}</label>`}
      ${Z.snub || Z.zoom ? `<p class="ih zl" id="${p.id}-zl">${STR.viewLabel}</p><div class="zm" role="group" aria-labelledby="${p.id}-zl">${Object.entries(STR.views).filter(([k]) => (Z.zoom ? k === "cycle" || Z.zoom[k] : k !== "rise" && (p.id !== "off" || k !== "on"))).map(([k, t]) => `<button type="button" data-z="${k}">${t}</button>`).join("")}</div>` : ""}
      ${Z.cycle ? `<div class="seg" role="group" aria-label="${STR.stateLabel}">${Object.entries(own ? { run: STR.states.run, scrub: STR.pause } : STR.states).filter(([k]) => k !== "dead" || (p.id !== "loss" && p.id !== "cap")).map(([k, t]) => `<button type="button" data-st="${k}">${t}</button>`).join("")}</div>
      <div class="ctl scrub"><label for="${p.id}-time">${Z.loop ? (p.id === "lcf" ? STR.timeSine : STR.timeStep) : p.id === "mains" || Z.ms ? X.time || STR.timeLine : STR.time_}</label><output for="${p.id}-time"></output><input type="range" id="${p.id}-time" min="0" max="0.999" step="0.001" value="0"></div>` : ""}
      <div class="inspect" ${partIds.length ? "" : "hidden"}><p class="ih" id="${p.id}-ih">${STR.inspect}</p><div class="chips" role="group" aria-labelledby="${p.id}-ih">${partIds.map((k) => `<button type="button" data-part="${k}">${sh(k)}</button>`).join("")}</div><div class="read"></div></div>
      <p class="small cap">${Z.bench || Z.loop ? "" : fly ? STR.figHintFly : STR.figHint} ${X.cap}</p></div>
    ${p.id === "core" ? "" : `<div class="scope"><h3>${STR.scope}</h3><div class="lanes"></div><p class="small">${Z.loop ? `${STR.scopeHint} ${STR.scopeLoop[p.id] || STR.scopeLoop.step}` : p.id === "linear" ? STR.scopeLinear : `${STR.scopeHint} ${{ loss: STR.scopeLoss, xcore: STR.scopeCore, layers: STR.scopeLayers }[p.id] || (Z.pw ? STR.scopePw[p.id] : Z.snub ? STR.scopeSnub + " " + STR.scopeOwn[p.id] : STR.scopeIdeal)}`}${p.id === "linear" || (own && !Z.pw) ? "" : " " + STR.polarity}${Z.mag && !Z.pw ? " " + STR.scopeFlux : ""}</p></div>`}
    <div class="panel"><h3>${STR.lab}</h3>
      ${p.controls.map((c) => `<div class="ctl"><label for="${p.id}-${c.key}"><b>${c.sym}</b> ${X.controls[c.key]}</label><output for="${p.id}-${c.key}"></output><input type="range" id="${p.id}-${c.key}" min="${c.min}" max="${c.max}" step="${c.step}" value="${c.val}"><span class="mark" style="--at:${(c.val - c.min) / (c.max - c.min)}">${added ? STR.startVal : c.source === "added" ? STR.startVal : STR.bookVal} ${c.val}</span></div>`).join("")}
      ${p.toggle ? `<fieldset class="tog"><legend>${X.toggle.label}</legend>${p.toggle.options.map((o, i) => `<label><input type="radio" name="${p.id}-tog" id="${p.id}-tog${i}" value="${i}" ${o === p.toggle.val ? "checked" : ""}> ${X.toggle.options[i]}</label>`).join("")}</fieldset>` : ""}
      <button type="button" class="reset">${added ? STR.resetAdded : STR.reset}</button></div>
    <div class="goals"><h3>${STR.goals}</h3><div class="chips" role="group" aria-label="${STR.goals}">${X.goals.map((g, i) => `<button type="button" data-g="${i}">${g.t}</button>`).join("")}</div><div class="goal" aria-live="polite"></div></div>
    <div class="cause" role="status"></div>
    <div class="nums"><table><thead><tr><th scope="col">${STR.quantity}</th><th scope="col">${STR.now}</th><th scope="col">${added ? STR.start : STR.book}</th></tr></thead><tbody>${Object.keys(Z.outs).map((k) => `<tr data-k="${k}"><th scope="row">${X.outs[k]}</th><td class="now"></td><td>${Z.outs[k](r0[k])}</td></tr>`).join("")}</tbody></table>
      ${Z.bar ? `<div class="bar ${p.id === "linear" ? "losses one" : p.id === "loss" ? "losses" : p.id === "powder" || p.id === "pheat" ? "mag" : Z.snub ? "losses one" : ""}"><p>${X.bar.label}</p><div class="track"></div></div>` : ""}</div>
    <figure class="plot"><figcaption>${X.plot}</figcaption><div class="pl"></div>${Z.loop ? `<p class="cap2">${X.plot2 || STR.plot2}</p><div class="pl2"></div>` : ""}<p class="mode"></p>${p.id === "loss" || p.id === "core" || Z.noDrag ? (X.plotNote ? `<p class="small">${X.plotNote}</p>` : "") : `<p class="small">${p.id === "linear" ? STR.dragLinear : p.id === "layers" ? STR.layersPlot : p.id === "spike" ? STR.spikePlot : Z.px ? STR.dragSet[p.id] || STR.dragSet[Z.px] : STR.dragPlot}</p>`}</figure>
    <div class="sweep"><h3>${STR.sweep}</h3><div class="axes"><label>${STR.sweepY} <select id="${p.id}-sy">${Object.keys({ ...Z.outs, ...(MORE[p.id] || {}) }).map((k) => `<option value="${k}">${plain(nameOf(k))}</option>`).join("")}</select></label><label>${STR.sweepX} <select id="${p.id}-sx">${p.controls.map((c) => `<option value="${c.key}">${plain(X.controls[c.key])}</option>`).join("")}</select></label></div><div class="sw"></div><p class="small">${STR.sweepHint}</p></div>
    <div class="runs"><h3>${STR.saved}</h3><button type="button" class="save">${STR.save}</button><div class="rt"></div></div>
  </div>
  <div class="after"><div class="prose"><h3>${STR.theory}</h3>${X.theory}</div>
    <div class="work"><h3>${STR.work}</h3><ol></ol>${X.note ? `<p class="note">${X.note}</p>` : ""}</div>
    <fieldset class="quiz check"><legend>${STR.check}</legend><p>${X.check.q}</p><div class="opts">${X.check.options.map((o, i) => `<button type="button" data-i="${i}">${o}</button>`).join("")}</div><div class="fb" aria-live="polite"></div></fieldset></div>`;
  const el = { svg: $(".board svg", root), under: $(".under", root), flow: $(".flow", root), over: $(".over", root), pl: $(".pl", root), pl2: $(".pl2", root), mode: $(".mode", root), cause: $(".cause", root), ol: $(".work ol", root), track: $(".track", root), read: $(".read", root), time: $(`#${p.id}-time`), goal: $(".goal", root), minis: $(".minis", root), lanes: $(".lanes", root), mini: $(`#${p.id}-mini`), sw: $(".sw", root), sx: $(`#${p.id}-sx`), sy: $(`#${p.id}-sy`), rt: $(".rt", root), save: $(".save", root) };
  el.sy.value = Z.sy || { peak: "hunt", turnon: "Vq", overlap: "Pq", feed: "Irms", mains: "Vlo", block: "droop", shoot: "Ish", bridge: "Ip", master: "Vs", walk: "I1", pheat: "P", reset: "Vms", ends: "Vq", linear: "eff", loss: "eff", choke: "Icrit", cap: "total", boost: "Tdead", invert: "Ipk", stress: "Ipk", dcm: "Tdead", fcap: "spike", ccm: "Is", core: "Lnow", xcore: "Po", layers: "Rac", gap: "Bpk", kool: "L", powder: "total", swing: "dI", off: "P", rcd: "Pq", spike: "peak", lossless: "I1", clamp: "peak", lcf: "lag", type2: "pm", type3: "pm", cond: "slack", flyloop: "Fc" }[p.id]; el.sx.value = Z.sx || { peak: "comp", turnon: "Rc", overlap: "tf", feed: "Vdc", mains: "C", block: "f", shoot: "f", bridge: "Po", master: "Is", walk: "Rx", pheat: "f", reset: "n", ends: "Vac", linear: "Vo", loss: "f", choke: "L", cap: "C", boost: "Vdc", invert: "L", stress: "n", dcm: "L", fcap: "C", ccm: "L", core: "N", xcore: "f", layers: "h", gap: "N", kool: "N", powder: "Idc", swing: "Io", off: "f", rcd: "R", spike: "L", lossless: "L1", clamp: "L", lcf: "f", type2: "RC", type3: "K", cond: "K", flyloop: "Io" }[p.id];
  let r = r0, swX = null, goalSig = "", readSig = "";
  const phNow = () => mode === "on" ? r.Ton / r.T / 2 : mode === "off" ? (r.Ton + (r.Tr ?? r.Tfall ?? r.T - r.Ton) / 2) / r.T : mode === "dead" ? 1 - r.Tdead / r.T / 2 : phase;
  // Chapter 11 can look at the whole cycle, the on time or just the turn-off edge. span: the part of the period on show.
  const span = () => { if (Z.zoom) return Z.zoom[view] ? Z.zoom[view](r) : [0, 1]; if (!Z.snub || view === "cycle") return [0, 1]; const T = r.T; return view === "on" ? [0, Math.min(1, (r.Ton * 1.05) / T)] : [(r.Ton - 0.08e-6) / T, Math.min(1, (r.Ton + (r.e ? r.e.end : r.tot) * 1.2 + 0.04e-6) / T)]; };
  const clip = (q, a, b) => [[a, at01(q, a)], ...q.filter(([x]) => x > a + 1e-12 && x < b - 1e-12), [b, at01(q, b)]], zoomed = () => Z.loop || ((Z.snub || Z.zoom) && view !== "cycle"), t0 = () => (Z.zoom ? (Z.zoom[view] ? Z.zoom[view](r)[2] : 0) : r.loop === "step" ? 0.1 : Z.snub && view === "edge" ? r.Ton / r.T : 0);
  const now_ = (ph) => (Z.loop ? { st: "run", iL: 0, ...Object.fromEntries((W ? W.list : []).filter((q) => q.v).map((q) => [q.part, [at01(q.v, ph) + (q.dev ? 5 : 0), at01(q.i, ph)]])) } : Z.snub || Z.pw ? { st: ph < r.Ton / r.T || (W && W.on2 && ph >= 0.5 && ph < W.on2[1]) ? "on" : "off", iL: 0, ...Object.fromEntries((W ? W.list : []).filter((q) => !q.saw).map((q) => [q.part, [at01(q.v, ph), at01(q.i, ph)]])) } : Z.bench ? { st: "run", iL: 0 } : p.id === "core" ? { st: "on", iL: S.Ip } : fly ? flyInstant(p.id, S, r, ph) : instant(p.id, S, r, ph));
  // Small scopes standing over the board: voltage above, current below, two periods wide.
  let W = null, miniAt = [], laneX = null, laneOut = [];
  const tall = p.id === "linear" || p.id === "loss", MW = 140, MH = 78, yTop = tall ? -88 : -26, yBot = 372, frame = () => { const on = el.mini && el.mini.checked && innerWidth > 600; el.svg.setAttribute("viewBox", on ? `0 ${yTop - 4} ${B.W} ${(Z.bench ? B.H : yBot + MH + 8) - yTop}` : `0 ${tall || Z.loop || p.id === "layers" ? 0 : 62} ${B.W} ${tall || Z.loop || p.id === "layers" ? B.H : B.H - 62}`); el.minis.style.display = on ? "" : "none"; };
  const rng = (list) => { let a = 0, b = 0; for (const o of list) for (const q of o) { a = Math.min(a, q[1]); b = Math.max(b, q[1]); } return b - a < 1e-9 ? [a, a + 1] : [a, b]; };
  function minis() {
    if (!W) return; frame(); miniAt = [];
    const pr = B.probes(cfg_(), Z.size(S, r)), o = [];
    for (const k of Object.keys(pr)) {
      const ch = W.list.filter((q) => q.part === k); if (!ch.length) continue;
      const [x, row] = pr[k].at, y = row ? yBot : yTop, [tx, ty] = pr[k].tip, half = (MH - 24) / 2, [za, zb] = zoomed() ? span() : [0, 2], X = (t) => x + 6 + ((t - za) / (zb - za)) * (MW - 12), twice = (o) => (zoomed() ? clip(o, za, zb) : [...o, ...o.map(([x, y]) => [x + 1, y])]);
      const tr = (list, y0, cls) => { const [a, b] = rng(list.map(twice)), Y = (v) => y0 + half - 2 - ((v - a) / (b - a)) * (half - 4); return `<line class="mz" x1="${x + 6}" x2="${x + MW - 6}" y1="${Y(0).toFixed(1)}" y2="${Y(0).toFixed(1)}"/>` + list.map((q, i) => `<path class="mt ${cls[i]}" d="M${twice(q).map(([t, v]) => X(t).toFixed(1) + " " + Y(v).toFixed(1)).join("L")}"/>`).join(""); };
      const c = ch[0], up = c.duty ? tr([c.duty], y + 19, ["ctl"]) : c.saw ? tr([c.saw, c.lev || [[0, c.level], [1, c.level]]], y + 19, ["ctl", "volt"]) : tr([c.v], y + 19, ["volt"]), low = c.duty ? "" : c.saw ? tr([c.gate], y + 21 + half, ["ctl"]) : ch[1] ? tr([c.i, ch[1].i.map(([t, v]) => [t, v / S.n])], y + 21 + half, ["amps", "volt2"]) : c.fx && (Z.bench || Z.pw) ? tr([c.fx], y + 21 + half, ["ctl"]) : tr([c.i], y + 21 + half, ["amps"]);
      const cx = clamp(tx, x + 12, x + MW - 12), ey = row ? y : y + MH;
      o.push(`<g class="mini part" data-p="${k}"><path class="lead" d="M${cx.toFixed(1)} ${ey}L${tx.toFixed(1)} ${ty.toFixed(1)}"/><circle class="tip" cx="${tx.toFixed(1)}" cy="${ty.toFixed(1)}" r="2.6"/><rect class="ms" x="${x}" y="${y}" width="${MW}" height="${MH}" rx="3"/><text x="${x + 7}" y="${y + 14}">${c.saw ? (p.id === "linear" ? "" : STR.ctlName) : sh(k)}</text>${up}${low}${Z.cycle ? `<line class="mc" y1="${y + 18}" y2="${y + MH - 3}"/>` : ""}</g>`);
      miniAt.push([x + 6 - (za * (MW - 12)) / (zb - za), (MW - 12) / (zb - za)]);
    }
    el.minis.innerHTML = o.join(""); $$(".mini", el.minis).forEach((g) => g.classList.toggle("sel", g.dataset.p === pick));
  }
  // The full scope: one lane per signal, every lane on the same time axis.
  function lanes() {
    if (!el.lanes || !W || !el.lanes.clientWidth) return;
    const w = el.lanes.clientWidth, sm = w < 560, m = { l: sm ? 92 : 178, r: sm ? 66 : 84 }, lh = sm ? 46 : 50, gap = 9, per = W.T * 1e6, win = p.id === "linear" || Z.bench ? 2 : Z.loop ? 1 : Z.pw ? (W.on2 || w < 560 ? 1 : 2) : (p.id === "loss" ? 40 : Z.win) / per, [za, zb] = zoomed() ? span() : [0, win], X = (t) => m.l + ((t - za) / (zb - za)) * (w - m.l - m.r), o = [];
    const reps = (q) => { if (zoomed()) return clip(q, za, zb); const out = []; for (let k = 0; k < Math.ceil(win - 1e-9); k++) for (const [x, y] of q) { if (x + k > win + 1e-9) { const pv = out.at(-1); if (pv && pv[0] < win) out.push([win, at01(q, win - k)]); return out; } out.push([x + k, y]); } return out; };
    const nam = (q) => (q.saw ? STR.ctlName : q.win ? (sm ? STR[q.win === "pri" ? "priT" : "secT"] : `T1 ${STR[q.win === "pri" ? "priS" : "secS"]}`) : q.part === "L" ? (Z.snub && sm ? "T1" : sh("L")) : sm && (q.part === "Co" || q.part === "Cin") ? { Co: "Co", Cin: "Cin" }[q.part] : Z.loop && sm && STR.loopTiny[q.part] || sh(q.part)), L = [];
    const flux = (q) => { const g = Z.mag !== "mT"; L.push({ q, n: nam(q), k: STR.flux, tr: [[q.fx, "ctl"]], un: g ? "G" : "mT", f: g ? 1e4 : 1e3, rd: q.fx }); };
    const ext = (q) => { if (q.x) L.push({ q, n: nam(q), k: STR.extra[q.x.k], tr: [[q.x.q, "ctl"]], un: q.x.un, f: q.x.f, rd: q.x.q }); };
    for (const q of W.list) { if (q.face) { L.push({ q, n: `${STR.layer} ${q.part.slice(2)}`, k: STR.faces, tr: [[q.face[0], "amps thin"], [q.face[1], "amps"]], un: STR.timesAvg, f: 1, rd: q.face[1] }); continue; }
      if (q.duty) { L.push({ q, n: nam(q), k: STR.duty, tr: [[q.duty, "ctl"]], un: "%", f: 100, rd: q.duty }); continue; }
      if (q.vk) { L.push({ q, n: nam(q), k: STR[q.vk], tr: [[q.v, "volt"]], un: "V", f: 1, rd: q.v }); if (Z.pw) L.push({ q, n: nam(q), k: STR.priA, tr: [[q.i, "amps"]], un: "A", f: 1, rd: q.i }); if (q.fx) flux(q); ext(q); continue; }
      if (q.saw) { L.push({ q, n: nam(q), k: STR.ramp, tr: [[q.saw, "ctl"], [q.lev || [[0, q.level], [1, q.level]], "volt"]], un: "V", f: 1, rd: q.saw }); L.push({ q, n: nam(q), k: STR.drive, tr: [[q.gate, "ctl"]], sw: true, rd: q.gate }); if (q.gate2) L.push({ q, n: nam(q), k: STR.drive2, tr: [[q.gate2, "ctl"]], sw: true, rd: q.gate2 }); continue; }
      const rip = q.ripple || q.dev || (Z.loop && q.ac), big = rip && Math.max(...q.v.map((z) => Math.abs(z[1]))) >= 0.5; L.push({ q, n: nam(q), k: q.dev ? STR.dev : q.ripple ? STR.ripple : STR.volts, tr: [[q.v, "volt"]], un: rip && !big ? "mV" : "V", f: rip && !big ? 1e3 : 1, rd: q.v }); L.push({ q, n: nam(q), k: STR.amps, tr: [[q.i, "amps"]], un: q.micro ? "µA" : r.loop === "sine" ? "mA" : "A", f: q.micro ? 1e6 : r.loop === "sine" ? 1e3 : 1, rd: q.i }); if (q.p) L.push({ q, n: nam(q), k: STR.watts, tr: [[q.p, "pw"]], un: "W", f: 1, rd: q.p }); if (q.fx) flux(q); ext(q); }
    const H = 8 + L.reduce((a, q, i) => a + lh + (i && L[i - 1].q !== q.q ? gap : 2), 0) + 26; let y = 8; laneOut = [];
    const bot = H - 26; if (Z.loop) { if (r.loop === "step") o.push(`<rect class="onb" x="${m.l}" y="4" width="${X(0.1) - m.l}" height="${bot - 4}"/>`); } else if (zoomed()) o.push(`<rect class="onb" x="${m.l}" y="4" width="${Math.max(0, X(Math.min(zb, W.on)) - m.l)}" height="${bot - 4}"/>`); else if (Z.cycle && W.on) for (let k = 0; k < win - 1e-9; k++) o.push(W.on2 ? `<rect class="onb" x="${X(k + W.on2[0])}" y="4" width="${X(W.on2[1]) - X(W.on2[0])}" height="${bot - 4}"/>` : "", `<rect class="onb" x="${X(k)}" y="4" width="${Math.max(0, X(Math.min(win, k + W.on)) - X(k))}" height="${bot - 4}"/>`);
    L.forEach((c, i) => {
      if (i) y += lh + (L[i - 1].q !== c.q ? gap : 2); const [a, b] = rng(c.tr.map((t) => (zoomed() ? clip(t[0], za, zb) : t[0]))), Y = (v) => y + lh - 6 - ((v - a) / (b - a)) * (lh - 13), sel = c.q.part === pick;
      const fv = (v) => { const z = v * (c.f || 1); return Math.abs(z) < 5e-3 ? "0" : Math.abs(z) >= 100 ? z.toFixed(0) : Math.abs(z) >= 10 ? z.toFixed(1) : z.toFixed(2); }, first = !i || L[i - 1].q !== c.q;
      o.push(`<g class="lane${sel ? " sel" : ""}" data-p="${c.q.part}"><rect class="hit" x="0" y="${y}" width="${m.l - 6}" height="${lh}"/>${first && !sm ? `<text class="ln1" x="2" y="${y + 17}">${c.n}</text>` : ""}<text class="ln2" x="2" y="${y + (sm ? 17 : 35)}">${sm ? `${c.n} ${c.sw ? (Z.pw ? c.k : STR.drive.replace("Q1 ", "")) : c.un}` : c.k}</text>
        ${c.sw ? "" : `<text class="tick" x="${m.l - 8}" y="${Y(b) + 6}" text-anchor="end">${fv(b)}</text>${a < 0 || Math.abs(Y(a) - Y(b)) > 20 ? `<text class="tick" x="${m.l - 8}" y="${Y(a) + 3}" text-anchor="end">${fv(a)}</text>` : ""}`}
        <line class="mz" x1="${m.l}" x2="${w - m.r}" y1="${Y(0)}" y2="${Y(0)}"/>${c.tr.map(([q, cls]) => `<path class="tr ${cls}" d="M${(cls === "pw" ? [[za, 0], ...reps(q), [zb, 0]] : reps(q)).map(([t, v]) => X(t).toFixed(1) + " " + Y(v).toFixed(1)).join("L")}"/>`).join("")}<text class="rd" x="${w}" y="${y + lh / 2 + 5}" text-anchor="end"></text></g>`);
      laneOut.push((ph) => { const v = at01(c.rd, ph); return c.sw ? (v > 0.5 ? STR.onW : STR.offW) : fv(v) + N + c.un; });
    });
    const unit_ = p.id === "linear" || p.id === "mains" || Z.ms ? ["ms", W.T * 1e3] : ["µs", per]; if (zoomed()) { const z = t0(), a = (za - z) * per, b = (zb - z) * per, st = [0.05, 0.1, 0.2, 0.5, 1, 2, 5, 10, 20, 50, 100, 200, 500, 1000, 2000].find((q) => (b - a) / q <= (sm ? 5 : 9)) || 5000; for (let t = Math.ceil(a / st) * st; t <= b + 1e-9; t += st) o.push(`<text class="tick" x="${X(t / per + z)}" y="${H - 8}" text-anchor="middle">${num(Math.abs(t) < 1e-9 ? 0 : t)}</text>`); } else for (let k = 0; k <= 4; k++) o.push(`<text class="tick" x="${X((win * k) / 4)}" y="${H - 8}" text-anchor="middle">${num((win * k * unit_[1]) / 4)}${k === 4 ? "" : ""}</text>`);
    o.push(`<text class="tick" x="${w}" y="${H - 8}" text-anchor="end">${unit_[0]}</text>`, `<line class="cursor" y1="4" y2="${bot}" x1="-9" x2="-9"/>`);
    el.lanes.innerHTML = `<svg width="${w}" height="${H}" viewBox="0 0 ${w} ${H}" role="img" aria-label="${STR.scope}">${o.join("")}</svg>`;
    laneX = X; X.inv = (px) => clamp(za + ((px - m.l) / (w - m.l - m.r)) * (zb - za), za, zb - 1e-6); rds = $$(".rd", el.lanes); laneCur = $(".cursor", el.lanes);
  }
  let rds = [], laneCur = null;
  function scopeCursor(ph) {
    if (!W) return; if (laneCur && laneX) { const x = laneX(ph); laneCur.setAttribute("x1", x); laneCur.setAttribute("x2", x); rds.forEach((t, i) => { const v = laneOut[i](ph); if (t.textContent !== v) t.textContent = v; }); }
    const mc = $$(".mc", el.minis); mc.forEach((c, i) => { const [x, s] = miniAt[i], q = (x + ph * s).toFixed(1); c.setAttribute("x1", q); c.setAttribute("x2", q); });
  }
  let linPh = 0.1;
  function readView() {
    if (!partIds.length) return;
    const q = now_(Z.cycle ? phNow() : 0), v = (() => { if (!W || !q[pick]) return q[pick]; const c = W.list.filter((z) => z.part === pick), z = c[1] && q.side !== "pri" ? c[1] : c[0]; if (!z) return q[pick]; const ph = Z.cycle ? phNow() : linPh % 1; return [z.ripple || z.dev ? q[pick][0] : at01(z.v, ph), at01(z.i, ph)]; })(), cap = pick === "Co" || pick === "Cin" || pick === "Cs" || /^C\d/.test(pick), semi = !Z.loop && (Z.pw ? /^[QD]/.test(pick) : pick === "Q1" || pick === "D1"), mic = Z.loop && !!W && W.list.some((z) => z.part === pick && z.micro);
    const heat = Z.heat ? Z.heat(pick, r) ?? null : Z.snub ? (pick === "Q1" ? r.Pq ?? r.P : null) : p.id === "linear" && pick === "Q1" ? r.Pq : (p.id === "loss" && pick === "Q1") ? r.Pq : p.id === "pheat" && pick[0] === "Q" ? r.P : p.id === "loss" && pick === "D1" ? r.Pd : null;
    const amps = v && Math.abs(v[1]) < (mic ? 5e-9 : 5e-4) ? 0 : v && v[1], word = !v || p.id === "linear" || p.id === "lcf" ? "" : cap ? (amps > 0 ? STR.charging : amps < 0 ? STR.feeding : STR.idle) : semi ? (amps > 0 || (Z.pw && amps < 0 && Math.abs(v[0]) < 2) || (!Z.pw && (pick === "Q1" ? q.st === "on" : q.st === "off")) ? STR.conducting : STR.blocking) : fly && pick === "L" && q.side ? STR[q.side] : "";
    if (readSig !== pick + !!v + S.kind) { readSig = pick + !!v + S.kind; el.read.innerHTML = `<p><b>${nm(pick)}.</b> ${Z.pw ? (STR.parts["pw" + cfg_().pw] || {})[pick] || STR.parts.pw[pick] : STR.parts[family[p.id]][pick]}</p>${v ? `<dl><div><dt>${STR.across}</dt><dd class="v"></dd></div><div><dt>${STR.through}</dt><dd class="i"></dd></div>${heat !== null ? `<div><dt>${STR.heatAvg}</dt><dd class="h"></dd></div>` : ""}</dl>` : ""}`; }
    if (v) { const f = (x) => (Math.abs(x) >= 10 ? x.toFixed(1) : x.toFixed(2)); $(".v", el.read).textContent = (p.id === "lcf" ? num(v[0] * 1e3) : Z.loop ? v[0].toFixed(pick === "Co" || pick === "Load" ? 3 : 2) : f(Math.abs(v[0]))) + N + (p.id === "lcf" ? "mV" : "V"); $(".i", el.read).textContent = (p.id === "lcf" ? num(v[1] * 1e3) : mic ? f(Math.abs(amps) * 1e6) : f(Math.abs(amps))) + N + (mic ? "µA" : p.id === "lcf" ? "mA" : "A") + (word ? ", " + word : ""); if (heat !== null) $(".h", el.read).textContent = u.W(heat); }
  }
  const goalOk = (g) => Object.entries(g.keep).map(([k, v]) => { const c = cOf(k); return { t: c ? `${X.controls[k]} ${shown_(c, v * c.scale)}` : X.toggle.options[p.toggle.options.indexOf(v)], keep: true, ok: c ? Math.abs(S[k] / c.scale - v) < c.step / 100 : S[k] === v }; })
    .concat(g.need.map((q) => { const c = cOf(q[0]), f = c ? (v) => shown_(c, v) : fmtOf(q[0]); return { t: q[1] === "is" ? STR.is[q[0]][q[2]] : `${nameOf(q[0])} ${q[1] === ">=" ? STR.atLeast : STR.atMost} ${f(q[2])}`, ok: meets(S, r, q) }; }));
  function goalView() {
    const g = goal === null ? null : CHALLENGES[p.id][goal], list = g ? goalOk(g) : [], done = g && list.every((q) => q.ok); if (done) solved.add(goal);
    const sig = JSON.stringify([goal, list, [...solved]]); if (sig === goalSig) return; goalSig = sig;
    $$("[data-g]", root).forEach((b, i) => { b.setAttribute("aria-pressed", String(i === goal)); b.classList.toggle("done", solved.has(i)); });
    const li = (q) => `<li class="${q.ok ? "ok" : ""}"><span aria-hidden="true">${q.ok ? "✓" : "○"}</span> ${q.t}</li>`;
    el.goal.innerHTML = g ? `<div class="conds"><ul>${list.filter((q) => !q.keep).map(li).join("")}</ul><p class="kp">${STR.keep}</p><ul>${list.filter((q) => q.keep).map(li).join("")}</ul></div>${done ? `<p class="won"><b>${STR.met}</b> ${X.goals[goal].why}</p>` : ""}<div class="acts"><button type="button" data-act="again">${STR.startGoal}</button><button type="button" data-act="show">${STR.showGoal}</button><button type="button" data-act="end">${STR.endGoal}</button></div>` : `<p class="small">${STR.goalsIntro}</p>`;
  }
  function sweepView() {
    if (!el.sw.clientWidth) return;
    const c = cOf(el.sx.value), k = el.sy.value, f = fmtOf(k), K = { "%": 100, "µs": 1e6, "µH": 1e6, mV: 1e3, nF: 1e9, "µJ": 1e6, "mΩ": 1e3, kHz: 1e-3, "µΩ": 1e6, mJ: 1e3, mH: 1e3, mm: 1e3, mT: 1e3, mA: 1e3 }, un_ = (f(k[0] === "F" && Z.loop ? 1e4 : 1).split(N)[1] || (f(1).endsWith("°") ? "°" : "")), mul = K[un_] || 1;
    const curve = (s0) => Array.from({ length: 121 }, (_, i) => { const d = c.min + ((c.max - c.min) * i) / 120; return [d, mul * Z.fn({ ...s0, [c.key]: d * c.scale })[k]]; });
    const fin = (o) => { const q = o.filter((z) => isFinite(z[1])); return q.length ? q : [[c.min, 0]]; }, now = fin(curve(S)), old = runs.map((q) => ({ id: q.id, pts: fin(curve(q.s)) })), all = now.concat(...old.map((q) => q.pts)).map((q) => q[1]), low = Math.min(0, 1.12 * Math.min(...all)), top = Math.max(0, ...all) * 1.12 || (low < 0 ? 0 : 1), sx = S[c.key] / c.scale, sy = mul * r[k];
    swX = plot(el.sw, { x: [c.min, c.max], y: [low, top], xl: plain(X.controls[c.key]) + (c.unit ? ", " + unit(c) : ""), yl: plain(nameOf(k)) + (un_ && !un_.startsWith(":") ? ", " + un_ : ""), series: [...old.map((q) => ({ cls: "run", pts: q.pts })), { cls: "main", pts: now }], dots: isFinite(sy) ? [{ cls: "dot", x: sx, y: sy }] : [],
      texts: [...old.map((q, i) => { const j = Math.min(q.pts.length - 1, 104 - i * 22); return { x: q.pts[j][0], y: q.pts[j][1], dy: -6, a: "middle", cls: "gh", t: q.id }; }), { x: sx, y: isFinite(sy) ? sy : 0, dx: sx > (c.min + c.max) / 2 ? -9 : 9, dy: sy > top * 0.82 ? 20 : -10, a: sx > (c.min + c.max) / 2 ? "end" : "start", t: f(r[k]) }], label: `${plain(nameOf(k))}, ${plain(X.controls[c.key])}` });
  }
  function runsView() {
    el.save.disabled = runs.length > 2;
    if (!runs.length) { el.rt.innerHTML = `<p class="small">${STR.savedNone}</p>`; return; }
    const rs = runs.map((q) => ({ ...q, r: Z.fn(q.s) })), row = (n, cells) => `<tr><th scope="row" class="name">${n}</th>${cells.map((q) => `<td>${q}</td>`).join("")}</tr>`;
    const diff = p.controls.filter((c) => new Set(rs.map((q) => q.s[c.key])).size > 1 || rs.some((q) => q.s[c.key] !== base[c.key]));
    el.rt.innerHTML = `<div class="scroll"><table><thead><tr><th scope="col" class="name"></th>${rs.map((q) => `<th scope="col">${STR.run} ${q.id}</th>`).join("")}</tr></thead><tbody class="ins">${diff.map((c) => row(X.controls[c.key], rs.map((q) => shown_(c, q.s[c.key])))).join("")}${p.toggle && rs.some((q) => q.s[p.toggle.key] !== base[p.toggle.key]) ? row(X.toggle.name, rs.map((q) => X.toggle.options[p.toggle.options.indexOf(q.s[p.toggle.key])])) : ""}</tbody><tbody>${Object.keys(Z.outs).map((k) => row(X.outs[k], rs.map((q) => `<b>${Z.outs[k](q.r[k])}</b>`))).join("")}<tr><th></th>${rs.map((q) => `<td><button type="button" data-act="load" data-id="${q.id}" aria-label="${STR.load} ${STR.run} ${q.id}">${STR.load}</button><button type="button" data-act="cut" data-id="${q.id}" aria-label="${STR.remove} ${STR.run} ${q.id}">${STR.remove}</button></td>`).join("")}</tr></tbody></table></div>${runs.length > 2 ? `<p class="small">${STR.full}</p>` : ""}`;
  }
  const same = (a, b) => Math.abs(a - b) <= 1e-6 * Math.max(Math.abs(a), Math.abs(b), 1e-12);

  function drawPlot() {
    const gh = Object.keys(base).some((k) => S[k] !== base[k]), ghostTxt = added ? STR.ghostStart : STR.ghost, L = X.plotLabels;
    if (Z.draw) { const q = Z.draw({ S, r, r0, base, X, L, gh, ghostTxt, cOf, W, sm: (el.pl.clientWidth || 600) < 480 }); xOf = plot(el.pl, { xl: X.plotX, yl: X.plotY, label: X.plot, ...q }); el.mode.innerHTML = q.mode || ""; }
    else if (p.id === "linear") {
      const cur = (q) => Array.from({ length: 55 }, (_, i) => { const v = 3 + i * 0.5; return [v, 100 * linear({ ...q, Vo: v }).eff]; }), ser = [{ cls: "main", pts: cur(S) }];
      if (S.T !== base.T || S.Vr !== base.Vr || S.head !== base.head) ser.unshift({ cls: "ghost", pts: cur(base) });
      xOf = plot(el.pl, { x: [3, 30], y: [0, 100], xl: X.plotX, yl: X.plotY, series: ser, dots: [{ cls: "dot0", x: base.Vo, y: 100 * r0.eff }, { cls: "dot", x: S.Vo, y: 100 * r.eff }], texts: [{ x: S.Vo, y: 100 * r.eff, dx: S.Vo > 22 ? -4 : 6, dy: 24, a: S.Vo > 22 ? "end" : "start", t: u.pc(r.eff) }], label: X.plot });
    } else if (p.id === "loss") {
      const ts = S.Ts * 1e6, W = 1.1, gap = 0.12, x2 = W + gap, w2 = S.worst;
      const v1 = w2 ? [[0, 1], [ts, 1], [2 * ts, 0], [W, 0]] : [[0, 1], [ts, 0], [W, 0]], i1 = w2 ? [[0, 0], [ts, 1], [W, 1]] : [[0, 0], [ts, 1], [W, 1]];
      const v2 = w2 ? [[0, 0], [ts, 1], [W, 1]] : [[0, 0], [ts, 1], [W, 1]], i2 = w2 ? [[0, 1], [ts, 1], [2 * ts, 0], [W, 0]] : [[0, 1], [ts, 0], [W, 0]];
      const at = (pts, t) => { for (let j = 1; j < pts.length; j++) if (t <= pts[j][0]) { const [a, b] = [pts[j - 1], pts[j]]; return a[1] + ((b[1] - a[1]) * (t - a[0])) / (b[0] - a[0] || 1); } return pts.at(-1)[1]; };
      const area = (v, i, o) => [[o, 0], ...Array.from({ length: 111 }, (_, j) => { const t = (j / 110) * W; return [o + t, at(v, t) * at(i, t)]; }), [o + W, 0]], sh = (a) => a.map(([t, y]) => [t + x2, y]);
      plot(el.pl, { x: [0, W * 2 + gap], y: [0, 1.25], xl: "", yl: X.plotY, areas: [{ cls: "heat", pts: area(v1, i1, 0) }, { cls: "heat", pts: area(v2, i2, x2) }], series: [{ cls: "volt", pts: v1 }, { cls: "amps", pts: i1 }, { cls: "volt", pts: sh(v2) }, { cls: "amps", pts: sh(i2) }],
        texts: [{ x: W * 0.98, y: 1, dy: -7, a: "end", cls: "amps", t: L.i }, { x: W * 0.98, y: 0, dy: -6, a: "end", cls: "volt", t: L.v }, { x: W * 2 + gap, y: 1, dy: -7, a: "end", cls: "volt", t: L.v }, { x: W * 2 + gap, y: 0, dy: -6, a: "end", cls: "amps", t: L.i }], label: X.plot });
      const sv = $("svg", el.pl), w = +sv.getAttribute("width"), h = +sv.getAttribute("height"), px = (v) => 46 + (v / (W * 2 + gap)) * (w - 60);
      sv.insertAdjacentHTML("beforeend", [[0, L.on], [x2, L.off]].map(([o, t]) => `<text class="tick" x="${px(o)}" y="${h - 23}">0</text><text class="tick" x="${px(o + 0.5)}" y="${h - 23}" text-anchor="middle">0.5</text><text class="tick" x="${px(o + 1)}" y="${h - 23}" text-anchor="middle">1 µs</text><text class="axl" x="${px(o + W / 2)}" y="${h - 5}" text-anchor="middle">${t}</text>`).join(""));
    } else if (p.id === "cap") {
      const rep = (key, k = 1e3) => { const T = r.T * 1e6, o = []; for (let t0 = 0; t0 < 80 - 1e-6; t0 += T) for (let i = 0; i < r.pts.length; i += 8) { const t = t0 + r.pts[i].t * 1e6; if (t <= 80) o.push([t, r.pts[i][key] * k]); } return o; };
      const m = Math.max(35, 1.18e3 * Math.max(-r.lo, r.hi, r.Vesr / 2)), T = r.T * 1e6;
      xOf = plot(el.pl, { x: [0, 80], y: [-m, m], xl: STR.time, yl: X.plotY, hlines: [{ cls: "limit", v: 25 }, { cls: "limit", v: -25 }], series: [{ cls: "volt thin", pts: rep("vc") }, { cls: "amps thin", pts: rep("vr") }, { cls: "main", pts: rep("v") }], texts: [{ x: 80, y: 25, dy: -5, a: "end", cls: "lim", t: L.lim }], cursor: true, label: X.plot });
      el.mode.innerHTML = `<span class="key main">${L.v}</span><span class="key amps">${L.r}</span><span class="key volt">${L.c}</span><b class="${r.total <= 0.0500001 ? "" : "warn"}">${r.total <= 0.0500001 ? X.ok : X.over}</b>`;
    } else if (p.id === "stress") {
      const v = [], T = r.T * 1e6, on = r.Ton * 1e6, tr = r.Tr * 1e6, sp = Math.min(1.1, tr / 3); for (let t = 0; t < 40 - 1e-6; t += T) v.push([t, 0], [t + on, 0], [t + on, r.peak], [t + on + sp * 0.35, r.Vms + (r.peak - r.Vms) * 0.3], [t + on + sp, r.Vms], [t + on + tr, r.Vms], [t + on + tr, S.Vdc], [t + T, S.Vdc]);
      const top = Math.max(r.peak, S.Vr) * 1.12;
      xOf = plot(el.pl, { x: [0, 40], y: [0, top], xl: STR.time, yl: X.plotY, series: [{ cls: "volt", pts: v }], hlines: [{ cls: "limit rate", v: S.Vr }], texts: [{ x: 40, y: S.Vr, dy: -6, a: "end", cls: "lim", t: `${L.rating} ${u.V(S.Vr)}` }], cursor: true, label: X.plot });
      el.mode.innerHTML = `<b class="${r.margin < 0 ? "warn" : ""}">${r.margin < 0 ? X.badMode : X.okMode}</b>`;
    } else if (p.id === "fcap") {
      const v = []; for (let k = 0; k < 2; k++) for (const q of r.pts) v.push([(q.t + k * r.T) * 1e6, q.v]); const lo = Math.min(...v.map((q) => q[1])), hi = Math.max(...v.map((q) => q[1])), g = []; for (let k = 0; k < 2; k++) for (const q of r0.pts) g.push([(q.t + k * r0.T) * 1e6, q.v]);
      const lo0 = Math.min(lo, gh ? Math.min(...g.map((q) => q[1])) : lo), hi0 = Math.max(hi, gh ? Math.max(...g.map((q) => q[1])) : hi), pad = (hi0 - lo0) * 0.14;
      xOf = plot(el.pl, { x: [0, 40], y: [lo0 - pad, hi0 + pad], xl: STR.time, yl: X.plotY, series: [...(gh ? [{ cls: "ghost", pts: g }] : []), { cls: "main", pts: v }], texts: gh ? [{ x: 40, y: hi0 + pad, dy: 4, a: "end", cls: "gh", t: "– – " + ghostTxt }] : [], cursor: true, label: X.plot }); el.mode.innerHTML = "";
    } else if (p.id === "xcore") {
      const cur = (q) => Array.from({ length: 51 }, (_, i) => { const B = 600 + i * 20; return [B, xcore({ ...q, B }).rise]; }), c = cur(S), top = Math.max(90, c.at(-1)[1] * 1.1), g = cur(base), sm = S.core !== base.core || S.f !== base.f;
      xOf = plot(el.pl, { x: [600, 1600], y: [0, top], xl: X.plotX, yl: X.plotY, hlines: [{ cls: "limit", v: 75 }], series: [...(sm ? [{ cls: "ghost", pts: g.filter((q) => q[1] <= top) }] : []), { cls: "main", pts: c }], dots: [{ cls: r.rise > 75 ? "dot bad" : "dot", x: S.B, y: r.rise }], texts: [{ x: 600, y: 75, dx: 4, dy: -6, cls: "lim", t: L.lim }, { x: S.B, y: r.rise, dx: S.B > 1300 ? -9 : 9, dy: S.B > 1300 ? -4 : 20, a: S.B > 1300 ? "end" : "start", t: deg(r.rise) }], label: X.plot });
      el.mode.innerHTML = `<b class="${r.rise > 75 ? "warn" : ""}">${r.rise > 75 ? X.badMode : X.okMode}</b>`;
    } else if (p.id === "layers") {
      const n = 48, J = []; for (let m = 1; m <= S.p; m++) for (let i = 0; i <= n; i++) { const [a, b] = layerJ(r.X, m, i / n); J.push([m - 1 + 0.06 + (0.88 * i) / n, a, b]); }
      const env = J.map(([x, a, b]) => [x, Math.hypot(a, b)]), top = Math.max(...env.map((q) => q[1])) * 1.15, sm = (el.pl.clientWidth || 600) < 480, per = (list) => Array.from({ length: S.p }, (_, m) => list.slice(m * (n + 1), (m + 1) * (n + 1)));
      const X_ = plot(el.pl, { x: [0, S.p], y: [-top, top], xl: "", yl: X.plotY, areas: per(env).map((q) => ({ cls: "tint", pts: [...q, ...q.map(([x, y]) => [x, -y]).reverse()] })), series: [{ cls: "main jn", pts: [[0, 0]] }], texts: Array.from({ length: S.p }, (_, m) => ({ x: m + 0.5, y: -top, dy: 0, a: "middle", cls: "lim", t: sm && S.p > 3 ? String(m + 1) : `${STR.layer} ${m + 1}` })), label: X.plot });
      const line = $(".jn", el.pl); paintJ = (ph) => { const c = Math.cos(2 * Math.PI * ph), s = Math.sin(2 * Math.PI * ph); line.setAttribute("d", per(J).map((q) => "M" + q.map(([x, a, b]) => X_(x).toFixed(1) + " " + X_.Y(a * c - b * s).toFixed(1)).join("L")).join("")); };
      xOf = null; el.mode.innerHTML = `<span class="key main">${L.now}</span><span class="key env">${L.env}</span>`;
    } else if (p.id === "gap") {
      const line = (q) => (i) => (1e3 * q.L * i) / 1.06e-4, b = line(r), end = Math.min(40, Math.max(15, r.Ipk * 1.45)), top = Math.max(300, 1.15e3 * r.Bpk), k = (i) => b(i) / S.N, e2 = Math.min(end, top / k(1)), k0 = (i) => line(r0)(i) / base.N, e0 = Math.min(end, top / k0(1));
      xOf = plot(el.pl, { x: [0, end], y: [0, top], xl: X.plotX, yl: X.plotY, hlines: [{ cls: "limit", v: 250 }], series: [...(gh ? [{ cls: "ghost", pts: [[0, 0], [e0, k0(e0)]] }] : []), { cls: "main thin", pts: [[0, 0], [e2, k(e2)]] }, { cls: "amps wide", pts: [[r.Imin, k(r.Imin)], [r.Ipk, k(r.Ipk)]] }], dots: [{ cls: r.Bpk > 0.2500001 ? "dot bad" : "dot", x: r.Ipk, y: k(r.Ipk) }], texts: [{ x: 0, y: 250, dx: 4, dy: -6, cls: "lim", t: L.lim }, { x: (r.Imin + r.Ipk) / 2, y: k((r.Imin + r.Ipk) / 2), dx: 10, dy: 20, cls: "amps", t: L.sw }], label: X.plot });
      el.mode.innerHTML = `<b class="${r.Bpk > 0.2500001 ? "warn" : ""}">${r.Bpk > 0.2500001 ? X.badMode : X.okMode}</b>`;
    } else if (p.id === "kool" || p.id === "swing") {
      const sw = p.id === "swing", c = cOf("Io"), hi = c.max, fn_ = sw ? swingChoke : koolChoke, cur = (q) => Array.from({ length: 60 }, (_, i) => { const Io = c.min + ((hi - c.min) * i) / 59; return [Io, 1e3 * fn_({ ...q, Io }).L]; }), a = cur(S), g = cur(base), moved = S.N !== base.N, top = 1.12 * Math.max(a[0][1], moved ? g[0][1] : 0, sw ? 0 : 1.3), y = 1e3 * r.L, fix = 1e3 * fn_({ ...S, Io: 10 }).L;
      xOf = plot(el.pl, { x: [0, hi], y: [0, top], xl: X.plotX, yl: X.plotY, hlines: [{ cls: "limit", v: sw ? fix : 1.2 }], series: [...(moved ? [{ cls: "ghost", pts: g }] : []), { cls: "main", pts: a }], dots: [{ cls: !sw && r.L < 1.2e-3 ? "dot bad" : "dot", x: S.Io, y }], texts: [{ x: hi, y: sw ? fix : 1.2, dy: -6, a: "end", cls: "lim", t: sw ? L.fix : L.need }, { x: S.Io, y, dx: S.Io > hi * 0.75 ? -9 : 9, dy: sw ? -9 : 20, a: S.Io > hi * 0.75 ? "end" : "start", t: mH(r.L) }], label: X.plot });
      el.mode.innerHTML = sw ? `<b class="${r.cont ? "" : "warn"}">${r.cont ? X.modeC : X.modeD}</b>` : `<b class="${r.L < 1.2e-3 ? "warn" : ""}">${r.L < 1.2e-3 ? X.badMode : X.okMode}</b>`;
    } else if (p.id === "powder") {
      const c = cOf("N"), at = Array.from({ length: 91 }, (_, i) => powder({ ...S, N: 30 + i })), top = 1.12 * Math.max(r.total, Math.min(40, Math.max(...at.map((q) => q.total)))), line = (k) => at.map((q, i) => [30 + i, q[k]]).filter((q) => q[1] <= top);
      xOf = plot(el.pl, { x: [c.min, c.max], y: [0, top], xl: X.plotX, yl: X.plotY, series: [{ cls: "hot", pts: line("Pc") }, { cls: "amps", pts: line("Pw") }, { cls: "main", pts: line("total") }], dots: [{ cls: "dot", x: S.N, y: r.total }], texts: [{ x: S.N, y: r.total, dx: S.N > 95 ? -8 : 8, dy: -10, a: S.N > 95 ? "end" : "start", t: u.W(r.total) }], label: X.plot });
      el.mode.innerHTML = `<span class="key main">${L.t}</span><span class="key hot">${L.c}</span><span class="key amps">${L.w}</span><b class="${r.rise > 40.5 ? "warn" : ""}">${r.rise > 40.5 ? X.badMode : X.okMode}</b>`;
    } else if (p.id === "off") {
      const c = cOf("tf"), cur = (q) => [c.min, c.max].map((t) => [t, hardOff({ ...q, tf: t * 1e-9 }).P]), a = cur(S), g = cur(base), mv = S.hang !== base.hang || S.Po !== base.Po || S.Vdc !== base.Vdc || S.f !== base.f, top = 1.1 * a[1][1], x = S.tf * 1e9, cut = (q) => { const m = (q[1][1] - q[0][1]) / (q[1][0] - q[0][0]); return q[1][1] <= top ? q : [q[0], [q[0][0] + (top - q[0][1]) / m, top]]; };
      xOf = plot(el.pl, { x: [0, c.max], y: [0, top], xl: X.plotX, yl: X.plotY, series: [...(mv && g[0][1] < top ? [{ cls: "ghost", pts: cut(g) }] : []), { cls: "main", pts: a }], dots: [{ cls: "dot", x, y: r.P }], texts: [{ x, y: r.P, dx: x > 1500 ? -9 : 9, dy: x > 1500 ? -6 : 20, a: x > 1500 ? "end" : "start", t: u.W(r.P) }], label: X.plot });
      el.mode.innerHTML = "";
    } else if (p.id === "rcd" || p.id === "clamp") {
      const c = cOf("C"), cl = p.id === "clamp", n = 48, at = (q) => Array.from({ length: n }, (_, i) => { const C = c.min + ((c.max - c.min) * i) / (n - 1); return [C, Z.fn({ ...q, C: C * 1e-9 })]; }), x = S.C * 1e9;
      if (cl) {
        const no = at({ ...S, on: "no" }).map(([C, q]) => [C, q.peak]), yes = at({ ...S, on: "yes" }).map(([C, q]) => [C, q.peak]), top = Math.max(600, 1.08 * no[0][1]);
        xOf = plot(el.pl, { x: [c.min, c.max], y: [0, top], xl: X.plotX, yl: X.plotY, hlines: [{ cls: "limit", v: 2 * S.Vdc }], series: [{ cls: "hot", pts: no }, { cls: "main", pts: yes }], dots: [{ cls: "dot", x, y: r.peak }], texts: [{ x: c.max, y: 2 * S.Vdc, a: "end", dy: 18, cls: "lim", t: L.two }, { x, y: r.peak, dx: 9, dy: -9, t: u.V(r.peak) }], label: X.plot });
        el.mode.innerHTML = `<span class="key hot">${L.no}</span><span class="key main">${L.yes}</span>`;
      } else {
        const a = at(S), top = Math.min(1.1 * Math.max(...a.map((q) => q[1].total)), Math.max(44, 1.3 * r.total)), line = (k) => a.map(([C, q]) => [C, q[k]]).filter((q) => q[1] <= top);
        xOf = plot(el.pl, { x: [c.min, c.max], y: [0, top], xl: X.plotX, yl: X.plotY, series: [{ cls: "hot", pts: line("Pr") }, { cls: "amps", pts: line("Pq") }, { cls: "main", pts: line("total") }], dots: [{ cls: "dot", x, y: r.total }], texts: [{ x, y: r.total, dx: x > 4.8 ? -8 : 8, dy: x > 4.8 ? -8 : 20, a: x > 4.8 ? "end" : "start", t: u.W(r.total) }], label: X.plot });
        el.mode.innerHTML = `<span class="key main">${L.t}</span><span class="key hot">${L.r}</span><span class="key amps">${L.q}</span><b class="${r.v0 > 30 ? "warn" : ""}">${r.v0 > 30 ? X.badMode : ""}</b>`;
      }
    } else if (p.id === "spike") {
      const top = Math.max(5, S.Ip * 1.2), xm = Math.max(1000, Math.ceil((r.peak * 1.08) / 100) * 100), soa = (b) => { const o = []; for (let i = 0; i <= 80; i++) { const q = (Math.min(20, top) * i) / 80; o.push([soaV(b, q), q]); } return [[soaV(b, 0), 0], ...o]; }, bad = r.margin < 0;
      const X_ = plot(el.pl, { x: [0, xm], y: [0, top], xl: X.plotX, yl: X.plotY, areas: [{ cls: "tint2", pts: [[0, 0], ...soa(S.bias), [0, Math.min(20, top)]] }], series: [{ cls: "volt", pts: soa(S.bias) }, { cls: "sketch", pts: [[0, S.Ip / 2], [Math.min(xm, r.book), S.Ip / 2], [368, 0]] }, { cls: bad ? "hot" : "amps", pts: r.e.pts.map((q) => [q[1], q[2]]) }], dots: [{ cls: bad ? "dot bad jd" : "dot jd", x: 0, y: S.Ip }], texts: [{ x: r.peak, y: 0, dy: -10, a: "middle", t: u.V(r.peak) }], label: X.plot }), d = $(".jd", el.pl), qv = W.list.find((q) => q.part === "Q1");
      paintJ = (ph) => { d.setAttribute("cx", X_(at01(qv.v, ph)).toFixed(1)); d.setAttribute("cy", X_.Y(Math.min(top, at01(qv.i, ph))).toFixed(1)); };
      xOf = null; el.mode.innerHTML = `<span class="key ${bad ? "hot" : "amps"}">${L.path}</span><span class="key volt">${L.soa}</span><span class="key env2">${L.bk}</span><b class="${bad ? "warn" : ""}">${bad ? X.badMode : X.okMode}</b>`;
    } else if (p.id === "lossless") {
      const end = Math.max(4, Math.ceil(r.half * 1e6 * 1.05)), h = r.half * 1e6, V = S.Vdc, ton = r.Ton * 1e6, o = []; for (let i = 0; i <= 60; i++) o.push([(h * i) / 60, -V * Math.cos((Math.PI * i) / 60)]); o.push([end, V]);
      xOf = plot(el.pl, { x: [0, end], y: [-200, 200], xl: X.plotX, yl: X.plotY, series: [{ cls: "run", pts: [[ton, -200], [ton, 200]] }, { cls: r.done ? "main" : "hot", pts: o }], dots: [{ cls: r.done ? "dot" : "dot bad", x: Math.min(h, ton), y: r.done ? V : r.x }], texts: [{ x: ton, y: -200, dx: ton > end * 0.8 ? -6 : 6, dy: -8, a: ton > end * 0.8 ? "end" : "start", cls: "lim", t: L.off }, { x: Math.min(h, ton), y: r.done ? V : r.x, dx: 9, dy: 20, t: r.done ? u.us(r.half) : u.V(r.x) }], cursor: true, label: X.plot }); xOf.end = ton;
      el.mode.innerHTML = `<b class="${r.done ? "" : "warn"}">${r.done ? X.okMode : X.badMode}</b>`;
    } else if (p.id === "mains") {
      const f = (g) => { const n = r.pts.length, o = r.pts.map((q, i) => [(1e3 * r.T * i) / n, g(q)]); o.push([1e3 * r.T, g(r.pts[0])]); return o; }, bus = f((q) => q.a + q.b), top = Math.max(420, 1.12 * r.Vpk);
      xOf = plot(el.pl, { x: [0, 1e3 * r.T], y: [0, top], xl: X.plotX, yl: X.plotY, series: [{ cls: "volt", pts: f((q) => q.a) }, { cls: "amps", pts: f((q) => q.b) }, { cls: r.Vst > 450 ? "hot" : "main", pts: bus }], cursor: true, label: X.plot });
      el.mode.innerHTML = `<span class="key main">${L.bus}</span><span class="key volt">C1</span><span class="key amps">C2</span>${r.Vst > 450 ? `<b class="warn">${X.badMode}</b>` : r.Vlo < 200 ? `<b class="warn">${X.lowMode}</b>` : ""}`;
    } else if (p.id === "block") {
      const c = cOf("Cb"), a = Array.from({ length: 96 }, (_, i) => { const v = c.min + ((c.max - c.min) * i) / 95; return [v, 100 * block({ ...S, Cb: v * 1e-6, fit: "yes" }).droop]; }), top = Math.max(25, 135 * block({ ...S, fit: "yes" }).droop), x = S.Cb * 1e6, on = S.fit === "yes";
      xOf = plot(el.pl, { x: [0, c.max], y: [0, top], xl: X.plotX, yl: X.plotY, hlines: [{ cls: "limit", v: 10 }], series: [{ cls: "main", pts: a.filter((q) => q[1] <= top) }], dots: on ? [{ cls: r.droop > 0.11 ? "dot bad" : "dot", x, y: 100 * r.droop }] : [], texts: [{ x: c.max, y: 10, a: "end", dy: -6, cls: "lim", t: L.lim }, ...(on ? [{ x, y: 100 * r.droop, dx: 9, dy: -9, t: u.pc(r.droop) }] : [])], label: X.plot });
      el.mode.innerHTML = `<b class="${r.bad || r.droop > 0.11 ? "warn" : ""}">${!on ? (r.bad ? X.badMode : X.luckyMode) : r.droop > 0.11 ? X.droopMode : X.okMode}</b>`;
    } else if (p.id === "shoot") {
      const c = cOf("ts"), g = S.ts * 1e6, gap = r.gap * 1e6, at = (t) => shoot({ ...S, ts: t * 1e-6 }).Ish, top = Math.max(100, 1.25 * r.Ish, 0.4 * at(c.max)), e = Math.min(c.max, gap + (top * S.Lw) / 336 * 1e6), g0 = Math.min(gap, c.max);
      xOf = plot(el.pl, { x: [0, c.max], y: [0, top], xl: X.plotX, yl: X.plotY, series: [{ cls: "main", pts: [[0, 0], [g0, 0]] }, { cls: "hot", pts: [[g0, 0], [e, gap > c.max ? 0 : at(e)]] }], dots: [{ cls: r.ov ? "dot bad" : "dot", x: g, y: r.Ish }], texts: [{ x: g0, y: 0, dx: 6, dy: -8, cls: "lim", t: L.gap }, { x: g, y: r.Ish, dx: g > 4 ? -9 : 9, dy: r.ov ? 4 : -24, a: g > 4 ? "end" : "start", t: r.ov ? u.A(r.Ish) : "" }], label: X.plot });
      el.mode.innerHTML = `<b class="${r.ov ? "warn" : ""}">${r.ov ? X.badMode : X.okMode}</b>`;
    } else if (p.id === "peak") {
      const P = r.Tp * 1e6, a = [], lv = [], ref = []; r.pulses.forEach((q, i) => { const x = i * P; a.push([x, q.v], [x + q.t * 1e6, q.pk], [x + q.z * 1e6, q.z < r.Tp ? 0 : q.e]); if (q.z < r.Tp) a.push([x + P, 0]); lv.push([x, r.Ic], [x + P, r.Ic - r.mc * r.Tp]); ref.push([x, r.v0], [x + r.Ton * 1e6, r.v0 + r.dI]); }); ref.push([12 * P, r.v0]);
      const lo = Math.max(0, Math.floor(Math.min(...a.map((q) => q[1]), r.v0) - 1)), hi = Math.ceil(r.Ic + 0.6);
      plot(el.pl, { x: [0, 12 * P], y: [lo, hi], xl: X.plotX, yl: X.plotY, series: [{ cls: "ghost", pts: ref }, { cls: "volt thin", pts: lv }, { cls: r.bad ? "hot" : "main", pts: a }], label: X.plot }); xOf = null;
      el.mode.innerHTML = `<span class="key ${r.bad ? "hot" : "main"}">${L.i}</span><span class="key volt">${L.c}</span><b class="${r.bad ? "warn" : ""}">${r.bad ? X.badMode : r.left < 0.02 ? X.deadMode : X.okMode}</b>`;
    } else if (p.id === "turnon") {
      const c = cOf("L2"), at = (v) => turnon({ ...S, L2: v * 1e-6, fit: "yes" }), a = Array.from({ length: 80 }, (_, i) => c.min + ((c.max - c.min) * i) / 79), q = a.map((v) => [v, at(v)]), top = 1.2 * Math.max(turnon({ ...S, fit: "no" }).Pq, ...q.map((z) => z[1].Pr));
      xOf = plot(el.pl, { x: [0, c.max], y: [0, top], xl: X.plotX, yl: X.plotY, series: [{ cls: "amps", pts: q.map((z) => [z[0], z[1].Pr]) }, { cls: "main", pts: [[0, turnon({ ...S, fit: "no" }).Pq], ...q.map((z) => [z[0], z[1].Pq])] }], dots: [{ cls: "dot", x: r.on ? S.L2 * 1e6 : 0, y: r.Pq }], texts: [{ x: r.on ? S.L2 * 1e6 : 0, y: r.Pq, dx: 9, dy: -9, t: u.W(r.Pq) }], label: X.plot });
      el.mode.innerHTML = `<span class="key main">${L.q}</span><span class="key amps">${L.r}</span><b class="${r.on && r.chg < 0.95 ? "warn" : ""}">${!r.on ? X.noneMode : r.chg < 0.95 ? X.badMode : r.Vx > 2 ? X.partMode : X.okMode}</b>`;
    } else if (p.id === "overlap") {
      const c = cOf("ov"), cf = S.kind === "cfed", n = 81, a = Array.from({ length: n }, (_, i) => { const v = c.min + ((c.max - c.min) * i) / (n - 1), q = overlap({ ...S, ov: v * 1e-6 }); return [v, cf ? q.Pz : q.Ish]; }), top = 1.15 * Math.max(...a.map((q) => q[1])), x = S.ov * 1e6, y = cf ? r.Pz : r.Ish;
      xOf = plot(el.pl, { x: [c.min, c.max], y: [0, top], xl: X.plotX, yl: cf ? X.plotYc : X.plotY, vlines: [], series: [{ cls: "hot", pts: a }], dots: [{ cls: r.bad ? "dot bad" : "dot", x, y }], texts: [{ x, y, dx: x > 0.8 ? -9 : 9, dy: -9, a: x > 0.8 ? "end" : "start", t: (cf ? u.W : u.A)(y) }], label: X.plot });
      el.mode.innerHTML = `<b class="${r.bad ? "warn" : ""}">${cf ? (r.bad ? X.badC : X.okC) : r.bad ? X.badV : X.okV}</b>`;
    } else if (p.id === "feed") {
      const c = cOf("Vdc"), line = (m) => Array.from({ length: 76 }, (_, i) => { const v = c.min + ((c.max - c.min) * i) / 75; return [v, feed({ ...S, Vdc: v, mode: m }).Ton * 1e6]; });
      xOf = plot(el.pl, { x: [c.min, c.max], y: [0, 20], xl: X.plotX, yl: X.plotY, hlines: [{ cls: "limit", v: 10 }], series: [{ cls: "ghost", pts: line(S.mode === "wide" ? "narrow" : "wide") }, { cls: "main", pts: line(S.mode) }], dots: [{ cls: "dot", x: S.Vdc, y: r.Ton * 1e6 }], texts: [{ x: c.max, y: 10, a: "end", dy: -6, cls: "lim", t: L.half }, { x: S.Vdc, y: r.Ton * 1e6, dx: S.Vdc > 160 ? -9 : 9, dy: -9, a: S.Vdc > 160 ? "end" : "start", t: u.us(r.Ton) }], label: X.plot });
      el.mode.innerHTML = `<b>${r.over ? X.overMode : X.gapMode}</b>`;
    } else if (p.id === "master") {
      const at = (q) => Array.from({ length: 118 }, (_, i) => { const Im = 0.5 + i / 6; return [Im, slaves({ ...q, Im }).Vs]; }), a = at(S), g = at(base), mv = ["Is", "Vdc", "Ns", "Lm"].some((k) => S[k] !== base[k]), top = 1.15 * Math.max(...a.map((q) => q[1]), mv ? g.at(-1)[1] : 0), rt = S.Im > 14;
      xOf = plot(el.pl, { x: [0, 20], y: [0, top], xl: X.plotX, yl: X.plotY, hlines: [{ cls: "limit", v: 5 }], series: [...(mv ? [{ cls: "ghost", pts: g.filter((q) => q[1] <= top) }] : []), { cls: "main", pts: a }], dots: [{ cls: r.isDry ? "dot bad" : "dot", x: S.Im, y: r.Vs }], texts: [{ x: 20, y: 5, a: "end", dy: -6, cls: "lim", t: L.vm }, { x: S.Im, y: r.Vs, dx: rt ? -9 : 9, dy: 20, a: rt ? "end" : "start", t: u.V(r.Vs) }], label: X.plot });
      el.mode.innerHTML = `<b class="${r.isDry ? "warn" : ""}">${r.isDry ? X.badMode : X.okMode}</b>`;
    } else if (p.id === "walk") {
      const a = stair(S).map(([x, y]) => [x, y * 1e4]), end = a.at(-1)[1], bad = r.uneven > 0.2, top = Math.max(3000, 1.15 * Math.max(end, r.Bpk * 1e4));
      xOf = plot(el.pl, { x: [0, 300], y: [0, top], xl: X.plotX, yl: X.plotY, hlines: [{ cls: "limit", v: 2000 }], series: [{ cls: bad ? "hot" : "main", pts: a }], dots: [{ cls: bad ? "dot bad" : "dot", x: 300, y: end }], texts: [{ x: 300, y: 2000, a: "end", dy: 18, cls: "lim", t: L.lim }, { x: 300, y: end, dx: -9, dy: -10, a: "end", t: num(end) + N + "G" }], label: X.plot });
      el.mode.innerHTML = `<b class="${bad ? "warn" : ""}">${bad ? X.badMode : S.dt ? X.okMode : X.evenMode}</b>`;
    } else if (p.id === "pheat") {
      const c = cOf("Ts"), at = (k) => [c.min, c.max].map((t) => [t, pushHeat({ ...S, Ts: t * 1e-6 })[k]]), full = at("P"), top = Math.max(1.3 * r.P, Math.min(1.1 * full[1][1], 2.2 * r.P)), cut = (q) => { const m = (q[1][1] - q[0][1]) / (q[1][0] - q[0][0]); return q[1][1] <= top ? q : [q[0], [q[0][0] + (top - q[0][1]) / m, top]]; }, x = S.Ts * 1e6;
      xOf = plot(el.pl, { x: [0, c.max], y: [0, top], xl: X.plotX, yl: X.plotY, series: [{ cls: "hot", pts: cut(at("Pac")) }, { cls: "amps", pts: at("Pdc") }, { cls: "main", pts: cut(full) }], dots: [{ cls: "dot", x, y: r.P }], texts: [{ x, y: r.P, dx: x > 0.45 ? -9 : 9, dy: x > 0.45 ? -8 : 20, a: x > 0.45 ? "end" : "start", t: u.W(r.P) }], label: X.plot });
      el.mode.innerHTML = `<span class="key main">${L.t}</span><span class="key hot">${L.ac}</span><span class="key amps">${L.dc}</span>${r.fits ? "" : `<b class="warn">${X.badMode}</b>`}`;
    } else if (p.id === "reset") {
      const T = 20, a = r.Ton * 1e6, V = S.Vlo - 1, b = r.Tset * 1e6, e = Math.min(T, a + b), top = Math.max(V, V / S.n) * 1.2;
      xOf = plot(el.pl, { x: [0, T], y: [-top, top], xl: STR.time, yl: X.plotY, areas: [{ cls: "tint", pts: [[0, 0], [0, V], [a, V], [a, 0]] }, { cls: r.ok ? "tint2" : "heat", pts: [[a, 0], [a, -V / S.n], [e, -V / S.n], [e, 0]] }], series: [{ cls: "volt", pts: [[0, V], [a, V], [a, -V / S.n], [e, -V / S.n], ...(r.ok ? [[e, 0], [T, 0]] : [])] }], texts: [{ x: a / 2, y: V / 2, a: "middle", dy: 5, t: L.set }, { x: (a + e) / 2, y: -V / S.n / 2, a: "middle", dy: 5, t: L.back }], cursor: true, label: X.plot });
      el.mode.innerHTML = `<b class="${r.rule ? "" : "warn"}">${r.rule ? X.okMode : r.ok ? X.thinMode : X.badMode}</b>`;
    } else if (p.id === "ends" || p.id === "bridge") {
      const all = p.toggle.options.map((k) => [k, Z.fn({ ...S, kind: k })]), xm = 1.35 * all[0][1].Ip, ym = 1.25 * all[0][1].Vq;
      plot(el.pl, { x: [0, xm], y: [0, ym], xl: X.plotX, yl: X.plotY, dots: all.map(([k, q]) => ({ cls: k === S.kind ? "dot" : "dot0", x: q.Ip, y: q.Vq })), texts: all.map(([k, q]) => ({ x: q.Ip, y: q.Vq, dy: k === "double" && p.id === "bridge" ? -10 : 22, a: "middle", cls: k === S.kind ? "" : "gh", t: L[k] })), label: X.plot });
      el.mode.innerHTML = "";
    } else if (Z.loop) {
      const lx = Math.log10, sine = p.id === "lcf", x = sine ? [2, 5] : [1, 5.3], xt = [[1, "10"], [2, "100"], [3, "1k"], [4, "10k"], [5, "100k"]].filter((q) => q[0] >= x[0]), rng_ = (o) => o.filter((q) => q[0] >= x[0] && q[0] <= x[1]), P2 = 2 * Math.PI;
      if (sine) {
        const cur = (q) => Array.from({ length: 151 }, (_, i) => { const f = 10 ** (2 + i / 50), z = lcFilter({ ...q, f }); return [lx(f), z.g, z.gBook, z.lag]; }), a = cur(S), g = cur(base), y = [-80, 40], cut = (o) => o.map((q) => [q[0], clamp(q[1], ...y)]);
        const common_ = { x, xt, xl: STR.freq };
        xOf = plot(el.pl, { ...common_, y, yl: STR.gainAx, series: [...(gh ? [{ cls: "ghost", pts: cut(g) }] : []), { cls: "sketch", pts: cut(a.map((q) => [q[0], q[2]])) }, { cls: "amps", pts: cut(a) }], dots: [{ cls: "dot", x: lx(S.f), y: clamp(r.g, ...y) }], texts: [{ x: lx(S.f), y: r.g, dx: S.f > 2e4 ? -9 : 9, dy: -9, a: S.f > 2e4 ? "end" : "start", t: dBs(r.g) }], label: X.plot });
        plot(el.pl2, { ...common_, y: [0, 190], yl: STR.lagAx, series: [...(gh ? [{ cls: "ghost", pts: g.map((q) => [q[0], q[3]]) }] : []), { cls: "amps", pts: a.map((q) => [q[0], q[3]]) }], dots: [{ cls: "dot", x: lx(S.f), y: r.lag }], texts: [{ x: lx(S.f), y: r.lag, dx: S.f > 2e4 ? -9 : 9, dy: r.lag > 150 ? 20 : -9, a: S.f > 2e4 ? "end" : "start", t: degr(r.lag) }], label: X.plot2 || STR.plot2 });
        el.mode.innerHTML = `<span class="key amps">${L.real}</span><span class="key env2">${L.lines}</span>${gh ? `<span class="key">${ghostTxt}</span>` : ""}`; void P2;
      } else {
        const y = [-60, 90], c3 = (k) => rng_(r.pts.map((q) => [lx(q.f), clamp(q[k], ...y)])), g = rng_(r0.pts.map((q) => [lx(q.f), clamp(q.g, ...y)])), Y2 = [-60, 180], bad = r.pm < 30, half = p.id === "flyloop" ? 25e3 : p.id === "type2" ? 5e4 : 25e3, cd = p.id === "cond";
        xOf = plot(el.pl, { x, xt, xl: STR.freq, y, yl: STR.gainAx, series: [...(gh ? [{ cls: "ghost", pts: g }] : []), ...(cd && S.drop ? [{ cls: "run", pts: rng_(r.full.pts.map((q) => [lx(q.f), clamp(q.g, ...y)])) }] : []), { cls: "amps", pts: c3("x") }, { cls: "volt", pts: c3("y") }, { cls: "main", pts: c3("g") }], dots: [{ cls: bad ? "dot bad" : "dot", x: lx(r.Fc), y: 0 }], texts: [{ x: lx(r.Fc), y: 0, dx: 9, dy: -9, t: Hz(r.Fc) }], label: X.plot });
        const ph = (o) => rng_(o.map((q) => [lx(q.f), clamp(q.ph, ...Y2)]));
        plot(el.pl2, { x, xt, xl: STR.freq, y: Y2, yl: STR.leftAx, areas: [{ cls: "heat", pts: [[x[0], Y2[0]], [x[0], 0], [x[1], 0], [x[1], Y2[0]]] }], hlines: [{ cls: "limit", v: 45 }], series: [...(gh ? [{ cls: "ghost", pts: ph(r0.pts) }] : []), { cls: "main", pts: ph(r.pts) }], dots: [{ cls: bad ? "dot bad" : "dot", x: lx(r.Fc), y: clamp(r.pm, ...Y2) }], texts: [{ x: lx(r.Fc), y: r.pm, dx: 9, dy: -9, t: degr(r.pm) }, { x: x[0], y: 0, dx: 4, dy: 18, cls: "lim", t: STR.osc }], label: STR.plot2 });
        const msg = r.pm < 0 ? STR.unstable : r.Fc > half ? STR.tooFast : cd ? (r.cond ? X.condMode : X.okMode) : r.pm < 30 ? STR.thin : r.cond ? STR.condNote : STR.stableNote;
        el.mode.innerHTML = `<span class="key main">${STR.keyT}</span><span class="key amps">${STR.keyP}</span><span class="key volt">${STR.keyE}</span><b class="${r.pm < 30 || r.Fc > half ? "warn" : ""}">${msg}</b>`;
      }
    } else if (p.id === "core") {
      const cs = [125, 60, 26, 14], line = (mu) => { const o = [], end = Math.min(15, MPP[mu].NI / S.N); for (let i = 0; i <= 40; i++) { const I = (end * i) / 40; o.push([I, 1e6 * mppCore({ mu, N: S.N, Ip: I }).Lnow]); } return o; }, ls = cs.map((mu) => [mu, line(mu)]), top = Math.max(200, Math.min(1.12 * ls[0][1][0][1], 5 * Math.max(139, 1e6 * r.L0)));
      const cut = (o) => { const i = o.findIndex((q) => q[1] <= top); return i < 0 ? [] : o.slice(i); };
      plot(el.pl, { x: [0, 15], y: [0, top], xl: X.plotX, yl: X.plotY, hlines: [{ cls: "limit", v: 139 }, ], series: ls.map(([mu, o]) => ({ cls: mu === S.mu ? "amps" : "run", pts: cut(o).length ? cut(o) : [[0, top]] })), dots: [...ls.filter(([, o]) => o.at(-1)[1] <= top).map(([mu, o]) => ({ cls: "dot0", x: o.at(-1)[0], y: o.at(-1)[1] })), { cls: r.use > 1 ? "dot bad" : "dot", x: S.Ip, y: Math.min(top, 1e6 * r.Lnow) }],
        texts: [{ x: 15, y: 139, dy: -6, a: "end", cls: "lim", t: L.need }, ...ls.filter(([, o]) => o.at(-1)[1] <= top).map(([mu, o]) => ({ x: o.at(-1)[0], y: o.at(-1)[1], dx: o.at(-1)[0] > 13.5 ? -8 : 9, dy: o.at(-1)[0] > 13.5 ? 17 : 4, a: o.at(-1)[0] > 13.5 ? "end" : "start", cls: mu === S.mu ? "amps" : "volt", t: String(mu) }))], label: X.plot });
      el.mode.innerHTML = `<b class="${r.use > 1 ? "warn" : ""}">${r.use > 1 ? X.badMode : X.okMode}</b>`;
    } else if (fly) {
      const T = r.T * 1e6, a = r.Ton * 1e6, b = r.Tr * 1e6, k = r.Is / S.n / r.Ipk, pr = [], se = [], cap = (o) => o.map(([t, y]) => [Math.min(t, 40), y]); for (let t = 0; t < 40 - 1e-6; t += T) { pr.push(cap([[t, 0], [t, r.Imin], [t + a, r.Ipk], [t + a, 0]])); se.push(cap([[t + a, 0], [t + a, r.Is / S.n], [t + a + b, r.IsMin / S.n], [t + a + b, 0]])); }
      const g = wave(r0, 40), top = 1.18 * Math.max(r.Ipk, r0.Ipk, r.Is / S.n);
      xOf = plot(el.pl, { x: [0, 40], y: [0, top], xl: STR.time, yl: `${STR.axisFly} ${num(S.n)}`, areas: [...pr.map((q) => ({ cls: "tint", pts: q })), ...se.map((q) => ({ cls: "tint2", pts: q }))], series: [...(gh ? [{ cls: "ghost", pts: g }] : []), ...pr.map((q) => ({ cls: "amps", pts: q })), ...se.map((q) => ({ cls: "volt", pts: q }))], texts: gh ? [{ x: 40, y: top, dy: 4, a: "end", cls: "gh", t: "– – " + ghostTxt }] : [], cursor: true, label: X.plot });
      el.mode.innerHTML = `<span class="key amps">${STR.pri}</span><span class="key volt">${STR.sec}</span><b class="${r.cont && p.id === "dcm" ? "warn" : ""}">${r.cont ? X.modeC : X.modeD}</b>`;
    } else {
      const pts = wave(r, Z.win), g = wave(r0, Z.win), top = Math.max(r.Ipk, r0.Ipk) * 1.18, io = S.Io, buck = p.id === "choke";
      xOf = plot(el.pl, { x: [0, Z.win], y: [0, top], xl: STR.time, yl: STR.current, areas: [{ cls: "tint", pts: [[0, 0], ...pts, [Z.win, 0]] }], series: [...(gh ? [{ cls: "ghost", pts: g }] : []), { cls: "amps", pts }], hlines: buck ? [{ cls: "limit", v: io }] : [], texts: [...(buck ? [{ x: Z.win, y: io, dy: io > top * 0.12 ? 16 : -8, a: "end", cls: "lim", t: `load ${u.A(io)}` }] : []), ...(gh ? [{ x: Z.win, y: top, dy: 4, a: "end", cls: "gh", t: "– – " + ghostTxt }] : [])], cursor: true, label: X.plot });
      el.mode.innerHTML = `<b class="${r.cont && !buck ? "warn" : ""}">${r.cont ? X.modeC : X.modeD}</b>`;
    }
    if (p.id === "loss") el.mode.innerHTML = `<span class="key heat">${L.p}</span>${r.valid ? "" : `<b class="warn">${X.invalid}</b>`}`;
  }
  let paintJ = null, snKey = "";
  function benchFrame(ph) {
    $$(".seg button", root).forEach((b) => { const on = String(b.dataset.st === mode); if (b.getAttribute("aria-pressed") !== on) b.setAttribute("aria-pressed", on); });
    const [za, zb] = span(); el.time.value = (ph - za) / (zb - za); let t = ((ph - t0()) * r.T * 1e6).toFixed(2).replace("-0.00", "0.00") + N + "µs"; if (p.id === "mains" || Z.ms) t = (ph * r.T * 1e3).toFixed(2) + N + "ms"; $(".scrub output", root).textContent = t; el.time.setAttribute("aria-valuetext", t);
    if (p.id === "layers") {
      const c = Math.cos(2 * Math.PI * ph), s = Math.sin(2 * Math.PI * ph), q = $$(".jq", el.over), jf = $$(".jf", el.over), M = B.STRIPS, top = Math.hypot(...layerJ(r.X, S.p, 1));
      for (let m = 0; m < S.p; m++) for (let i = 0; i <= M; i++) { const [a, b] = layerJ(r.X, m + 1, i === M ? 1 : (i + 0.5) / M), v = a * c - b * s, f = Math.min(1, Math.abs(v) / top) ** 0.75; for (const e of i === M ? [jf[m]] : [q[2 * (m * M + i)], q[2 * (m * M + i) + 1]]) { e.style.fill = v < 0 ? "var(--volt)" : "var(--amp)"; e.style.fillOpacity = f.toFixed(3); } }
      if (paintJ) paintJ(ph);
    }
    if (Z.loop) {
      const q = now_(ph), sine = p.id === "lcf", iL = q.L[1], a = sine ? Math.abs(iL) * 40 : iL, key = String(iL < 0);
      if (key !== snKey || !el.flow.firstChild) { snKey = key; el.flow.innerHTML = B.flow([sine ? "lp-sine" : "lp-pow"], [a]); el.flow.classList.toggle("sec", iL < 0); } else { const w = B.ampWidth(a); $(".amp", el.flow).style.strokeWidth = w.toFixed(2); $(".amp-dash", el.flow).style.strokeWidth = Math.max(1.2, w * 0.42).toFixed(2); }
      readView();
    }
    if (Z.pw) {
      const q = now_(ph), kind = cfg_().pw, ms = Z.ms || p.id === "mains", i = (k) => (q[k] ? q[k][1] : 0), hb = kind === "half" ? "h-" : kind === "full" || kind === "cfed" ? "f-" : "", a = Z.plan ? planFlow(kind, i) : kind === "mains" ? [[(r.dbl ? "m-" : "m-f") + (q.Line[1] > 0 ? "up" : "dn"), Math.abs(q.Line[1])], ["m-load", q.Load[1]]].filter((z) => z[1] > 0.02) : kind === "buck" ? [["in-s1-s2-load", i("Q1")], ["buck-off", i("D1")]].filter((z) => z[1] > 0.02) : [[hb ? hb + "q1" : kind === "double" ? "pw-both" : "pw-q1", i("Q1")], [hb ? hb + "q2" : kind === "pair" ? "pw-pair" : "pw-q2", kind === "double" ? 0 : i("Q2")], ["pw-d1", i("D1") + (kind === "slave" ? i("D2") : 0)], ["pw-d2", kind === "slave" ? 0 : i("D2")], ["pw-d3", i("D3")]].filter((z) => z[1] > 0.02); if (!a.length && !Z.plan) a.push([kind === "buck" ? "co-load" : "pw-co", q.Load[1]]); const key = a.map((z) => z[0]).join();
      if (key !== snKey || !el.flow.firstChild) { snKey = key; el.flow.innerHTML = B.flow(a.map((z) => z[0]), a.map((z) => z[1])); } else { const w1 = $$(".amp", el.flow), w2 = $$(".amp-dash", el.flow); a.forEach((z, j) => { const w = B.ampWidth(z[1]); w1[j].style.strokeWidth = w.toFixed(2); w2[j].style.strokeWidth = Math.max(1.2, w * 0.42).toFixed(2); }); }
      const c = $(".cursor", el.pl); if (c && xOf && !Z.px) { const x = xOf(ph * r.T * (ms ? 1e3 : 1e6)); c.setAttribute("x1", x); c.setAttribute("x2", x); } readView();
    }
    if (Z.zoom) $$("[data-z]", root).forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.z === view)));
    if (Z.snub) {
      const q = now_(ph), ll = p.id === "lossless", a = [["sn-src", q.L[1]], ["sn-q", q.Q1[1]], [ll ? "sn-back" : "sn-cap", q.D1 ? q.D1[1] : 0], ["sn-dis", q.R1 ? q.R1[1] : q.L1 ? q.L1[1] : 0], ["sn-clamp", q.Tc ? q.Tc[1] : 0]].filter((z) => z[1] > 0.02), key = a.map((z) => z[0]).join();
      if (key !== snKey || !el.flow.firstChild) { snKey = key; el.flow.innerHTML = B.flow(a.map((z) => z[0]), a.map((z) => z[1])); } else { const w1 = $$(".amp", el.flow), w2 = $$(".amp-dash", el.flow); a.forEach((z, i) => { const w = B.ampWidth(z[1]); w1[i].style.strokeWidth = w.toFixed(2); w2[i].style.strokeWidth = Math.max(1.2, w * 0.42).toFixed(2); }); }
      $$("[data-z]", root).forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.z === view)));
      const c = $(".cursor", el.pl); if (c && xOf && !Z.px) { const x = xOf(Math.min(ph * r.T * 1e6, xOf.end)); c.setAttribute("x1", x); c.setAttribute("x2", x); } if (paintJ) paintJ(ph); readView();
    }
    scopeCursor(ph);
  }
  function drawFlow(force) {
    if (own) return benchFrame(phNow());
    const ph = Z.cycle ? phNow() : 0, q = now_(ph), st = q.st, amps = Z.cycle && p.id !== "loss" ? [q.iL, r.Io ?? S.Io ?? 5] : null;
    if (st !== shown || force) { shown = st; const [names, a] = flows(p.id, st, S, r); if (amps && st !== "dead") a[0] = q.iL; el.flow.classList.toggle("sec", fly && st === "off"); el.flow.innerHTML = B.flow(names, a); $$(".seg button", root).forEach((b) => { b.setAttribute("aria-pressed", String(b.dataset.st === mode)); b.classList.toggle("live", (mode === "run" || mode === "scrub") && b.dataset.st === st); }); }
    else if (amps && st !== "dead") { const w = B.ampWidth(q.iL); $(".amp", el.flow).style.strokeWidth = w.toFixed(2); $(".amp-dash", el.flow).style.strokeWidth = Math.max(1.2, w * 0.42).toFixed(2); }
    if (!force) $$(".seg button", root).forEach((b) => { const on = String(b.dataset.st === mode); if (b.getAttribute("aria-pressed") !== on) b.setAttribute("aria-pressed", on); });
    if (el.time) { el.time.value = ph; const t = u.us(ph * r.T); $(".scrub output", root).textContent = (ph * r.T * 1e6).toFixed(1) + N + "µs"; el.time.setAttribute("aria-valuetext", t + ", " + STR.states[st]); }
    const c = $(".cursor", el.pl); if (c && xOf && !Z.px) { const x = xOf(ph * r.T * 1e6); c.setAttribute("x1", x); c.setAttribute("x2", x); }
    readView(); scopeCursor(Z.cycle ? ph : linPh);
  }
  function update() {
    r = Z.fn(S);
    const alarm = Z.alarm ? Z.alarm(S, r) : ""; el.over.dataset.alarm = alarm;
    const parts = {}; for (const [k, ks] of Object.entries(Z.parts)) parts[k] = ks.some((q) => !same(r[q], r0[q])); if (p.id === "cap" || p.id === "fcap") parts.C = S.C !== base.C;
    const sig = JSON.stringify([Z.size(S, r), parts]);
    if (sig !== drawn) { drawn = sig; const sc = B.scene(cfg_(), Z.size(S, r), parts); if (!el.under.innerHTML || S.kind) el.under.innerHTML = sc.under; el.over.innerHTML = sc.over; $$(".part", el.over).forEach((g) => g.classList.toggle("sel", partIds.length > 0 && g.dataset.p === pick)); }
    p.controls.forEach((c) => { const i = $(`#${p.id}-${c.key}`), v = +(S[c.key] / c.scale).toFixed(4); if (+i.value !== v) i.value = v; const txt = num(v) + (c.unit ? N : "") + c.unit.replace("µΩF", "Ω·µF").trim(); i.setAttribute("aria-valuetext", txt); $(`output[for="${i.id}"]`, root).textContent = txt; i.closest(".ctl").classList.toggle("moved", S[c.key] !== base[c.key]); });
    goalView(); sweepView();
    if (p.toggle) p.toggle.options.forEach((o, i) => { $(`#${p.id}-tog${i}`).checked = o === S[p.toggle.key]; });
    const up = [], down = [], eq = [];
    for (const k of Object.keys(Z.outs)) { const row = $(`tr[data-k="${k}"]`, root), t = Z.outs[k](r[k]), q = same(r[k], r0[k]), dir = q ? "" : r[k] > r0[k] ? "up" : "down"; $(".now", row).innerHTML = `${t}<i class="${dir}">${dir === "up" ? "▲" : dir === "down" ? "▼" : ""}</i>`; row.className = dir; (q ? eq : dir === "up" ? up : down).push(X.outs[k]); }
    const ch = p.controls.filter((c) => S[c.key] !== base[c.key]).map((c) => `${X.controls[c.key]} ${num(base[c.key] / c.scale)} → ${num(S[c.key] / c.scale)}${N}${c.unit.replace("µΩF", "Ω·µF")}`);
    if (p.toggle && S[p.toggle.key] !== base[p.toggle.key]) ch.push(X.toggle.options[p.toggle.options.indexOf(S[p.toggle.key])]);
    const li = (t, a, c) => a.length ? `<span class="${c}"><b>${t}</b> ${a.join(", ")}</span>` : "";
    el.cause.innerHTML = ch.length ? `<strong>${ch.join("; ")}</strong>${li("▲ " + STR.up + ":", up, "up")}${li("▼ " + STR.down + ":", down, "down")}${li(STR.same + ":", eq, "eq")}` : added ? STR.atStart : STR.atBook;
    if (Z.bar) { const v = Z.bar(r), t = v.reduce((a, b) => a + b, 0); el.track.innerHTML = v.map((q, i) => q / t > 1e-6 ? `<span class="b${i}" style="flex:${(q / t).toFixed(4)}"></span>` : "").join("") + `<span class="barkey">${v.map((q, i) => `<span class="k${i}">${X.bar.items[i]} ${u.W(q)}</span>`).join("")}</span>`; }
    el.ol.innerHTML = STEPS[p.id](S, r, u).map(([a, b]) => `<li><span>${a}</span><div>${b}</div></li>`).join("");
    const db = own ? null : $('[data-st="dead"]', root); if (db) { db.disabled = r.Tdead < 1e-9; if (db.disabled && mode === "dead") mode = "off"; }
    el.svg.setAttribute("aria-label", `${X.title}. ` + Object.keys(Z.outs).map((k) => `${X.outs[k].replace(/<[^>]+>/g, "")}: ${Z.outs[k](r[k])}`).join("; "));
    if (p.id !== "core") { W = waves(p.id, S, r); if (S.kind || S.fit || Z.plan) { const has = (k) => W.list.some((q) => q.part === k); if (!has(pick)) pick = has("Q1") ? "Q1" : W.list.find((q) => !q.saw).part; $$("[data-part]", root).forEach((b) => { b.hidden = !has(b.dataset.part); b.textContent = has(b.dataset.part) ? sh(b.dataset.part) : ""; b.setAttribute("aria-pressed", String(b.dataset.part === pick)); }); $$(".part", el.over).forEach((g) => g.classList.toggle("sel", g.dataset.p === pick)); } minis(); lanes(); }
    if (Z.snub || Z.zoom) { const [a, b] = span(); if (phase <= a || phase >= b) phase = a + (view === "on" ? 0.25 : 0.45) * (b - a); }
    drawPlot(); drawFlow(true);
  }
  p.controls.forEach((c) => $(`#${p.id}-${c.key}`).addEventListener("input", (e) => { const v = +e.target.value; S[c.key] = v === c.val ? base[c.key] : v * c.scale; update(); }));
  if (p.toggle) $$(`input[name="${p.id}-tog"]`, root).forEach((i) => i.addEventListener("change", () => { S[p.toggle.key] = p.toggle.options[+i.value]; update(); }));
  $(".reset", root).addEventListener("click", () => { goal = null; Object.assign(S, base); update(); });
  $$(".seg button", root).forEach((b) => b.addEventListener("click", () => { mode = b.dataset.st; drawFlow(true); }));
  const scrub = (ph) => { mode = "scrub"; phase = clamp(ph, 0, 0.9999); drawFlow(false); };
  if (el.time) el.time.addEventListener("input", () => { const [a, b] = span(); scrub(a + +el.time.value * (b - a)); });
  $$("[data-z]", root).forEach((b) => b.addEventListener("click", () => { view = b.dataset.z; const [a, z] = span(); phase = a + (view === "on" ? 0.25 : 0.45) * (z - a); minis(); lanes(); drawFlow(true); }));
  const drag = (box, act) => { box.addEventListener("pointerdown", (e) => { if (e.button) return; const sv = $("svg", box), go = (ev) => act(ev.clientX - box.getBoundingClientRect().left); if (!sv) return; try { box.setPointerCapture(e.pointerId); } catch {} go(e); const mv = (ev) => go(ev), end = () => { box.removeEventListener("pointermove", mv); box.removeEventListener("pointerup", end); box.removeEventListener("pointercancel", end); }; box.addEventListener("pointermove", mv); box.addEventListener("pointerup", end); box.addEventListener("pointercancel", end); }); };
  const setTo = (c, v) => { const d = +(c.min + Math.round((v - c.min) / c.step) * c.step).toFixed(4); S[c.key] = d === c.val ? base[c.key] : clamp(d, c.min, c.max) * c.scale; update(); };
  if (p.id !== "loss" && p.id !== "core" && p.id !== "layers" && p.id !== "spike" && !Z.noDrag) { el.pl.classList.add("drag"); drag(el.pl, (px) => { const v = xOf.inv(px); if (Z.loop) { const c = cOf(Z.px); setTo(c, clamp(10 ** v / c.scale, c.min, c.max)); } else if (Z.px) setTo(cOf(Z.px), v); else scrub((v * (p.id === "mains" || Z.ms ? 1e-3 : 1e-6) / r.T) % 1); }); }
  el.sw.classList.add("drag"); drag(el.sw, (px) => setTo(cOf(el.sx.value), swX.inv(px)));
  el.sx.addEventListener("change", sweepView); el.sy.addEventListener("change", sweepView);
  if (el.lanes) { el.lanes.classList.add("drag"); drag(el.lanes, (px) => { if (!laneX) return; const x = laneX.inv(px); if (Z.cycle) scrub(x % 1); else { linPh = x; scopeCursor(x); } }); }
  if (el.mini) el.mini.addEventListener("change", () => { minis(); drawFlow(true); });
  el.minis.addEventListener("click", (e) => { const g = e.target.closest(".mini"); if (g && partIds.length) choose(g.dataset.p); });
  const choose = (k) => { pick = k; $$(".mini", el.minis).forEach((g) => g.classList.toggle("sel", g.dataset.p === k)); if (el.lanes) $$(".lane", el.lanes).forEach((g) => g.classList.toggle("sel", g.dataset.p === k)); $$("[data-part]", root).forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.part === k))); $$(".part", el.over).forEach((g) => g.classList.toggle("sel", g.dataset.p === k)); readView(); };
  $$("[data-part]", root).forEach((b) => b.addEventListener("click", () => choose(b.dataset.part)));
  if (partIds.length) el.over.addEventListener("click", (e) => { const g = e.target.closest(".part"); if (g) choose(g.dataset.p); });
  const setState = (vals) => { Object.assign(S, base); for (const [k, v] of Object.entries(vals)) { const c = cOf(k); S[k] = c ? (v === c.val ? base[k] : v * c.scale) : v; } update(); };
  $$("[data-g]", root).forEach((b) => b.addEventListener("click", () => { goal = +b.dataset.g; setState(CHALLENGES[p.id][goal].keep); }));
  el.goal.addEventListener("click", (e) => { const a = e.target.dataset.act; if (!a) return; const g = CHALLENGES[p.id][goal]; if (a === "end") { goal = null; update(); $("[data-g]", root).focus(); } else setState(a === "show" ? { ...g.keep, ...g.sol } : g.keep); });
  el.save.addEventListener("click", () => { if (runs.length < 3) { const id = "ABC".split("").find((q) => !runs.some((x) => x.id === q)); runs.push({ id, s: { ...S } }); runs.sort((a, b) => (a.id < b.id ? -1 : 1)); runsView(); sweepView(); } });
  el.rt.addEventListener("click", (e) => { const b = e.target.closest("button"); if (!b) return; const q = runs.find((x) => x.id === b.dataset.id); if (b.dataset.act === "load") { Object.assign(S, q.s); update(); } else { runs.splice(runs.indexOf(q), 1); runsView(); sweepView(); el.save.focus(); } });
  const quiz = (box, q, isPredict) => $$(".opts button", box).forEach((b) => b.addEventListener("click", () => {
    const i = +b.dataset.i, ok = i === q.a; $$(".opts button", box).forEach((o) => { o.setAttribute("aria-pressed", String(o === b)); o.classList.toggle("ok", +o.dataset.i === q.a && (ok || isPredict)); o.classList.toggle("no", o === b && !ok); });
    $(".fb", box).innerHTML = `<p><b>${ok ? STR.right : STR.wrong}</b> ${isPredict ? q.why : q.why[i]}</p>${isPredict ? `<button type="button" class="try">${STR.tryIt}</button>` : ""}`;
    if (isPredict) $(".try", box).addEventListener("click", () => { Object.assign(S, base, q.apply || {}); if (q.state) mode = q.state; update(); $(".lab", root).scrollIntoView({ behavior: still.matches ? "auto" : "smooth", block: "start" }); });
  }));
  quiz($(".predict", root), X.predict, true); quiz($(".check", root), X.check, false);
  const lab = { visible: false, step(dt) { if (!Z.cycle || mode !== "run") return; const [a, b] = span(); phase = phase + (dt / 7) * (b - a); if (phase >= b) phase = a; drawFlow(false); }, resize: () => { minis(); lanes(); drawPlot(); drawFlow(true); sweepView(); }, S, update, get r() { return r; } };
  const io = new IntersectionObserver((es) => { lab.visible = es.at(-1).isIntersecting; root.classList.toggle("off", !lab.visible); }, { rootMargin: "80px 0px" }); io.observe($(".board", root));
  let lastW = 0; const ro = new ResizeObserver(() => { const w = el.pl.clientWidth; if (w && w !== lastW) { lastW = w; lab.resize(); } }); ro.observe(el.pl);
  runsView(); update(); if (partIds.length) choose(pick); labs.push(lab);
}
for (const ch of CHAPTERS) PROBLEMS.filter((p) => (p.ch || 1) === ch).forEach(mount);
{ const c = SPEC.loss.cfg, sc = B.scene({ ...c, lit: "s2" }, { Q1: 30, D1: 24, L: 1.05, C: 1 }); $(".hero").innerHTML = sc.under + B.flow(["in-s1-s2-load"], [5]) + sc.over; }
let last = 0;
requestAnimationFrame(function tick(t) { const dt = Math.min(0.05, (t - last) / 1000 || 0); last = t; for (const l of labs) if (l.visible) l.step(dt); requestAnimationFrame(tick); });
// Theme: the page follows data-theme on the root if a host sets it, else the system.
const dark = matchMedia("(prefers-color-scheme: dark)"), theme = () => { document.body.dataset.theme = document.documentElement.dataset.theme || (dark.matches ? "dark" : "light"); };
theme(); dark.addEventListener("change", theme); const themeWatch = new MutationObserver(theme); themeWatch.observe(document.documentElement, { attributeFilter: ["data-theme"] });
window.__labs = labs;

// Chapters: one is shown at a time. The hash names a section and picks its chapter.
{ const sec = $$(".prob,.recap"), tabs = $$("[data-ch]"), links = $$("nav a"), spy = new IntersectionObserver((es) => { for (const e of es) links.find((a) => a.hash === "#" + e.target.id)?.toggleAttribute("aria-current", e.isIntersecting); }, { rootMargin: "-20% 0px -70% 0px" });
  const show = (ch) => { sec.forEach((q) => { q.hidden = q.dataset.c !== ch; }); links.forEach((a) => { a.hidden = a.dataset.c !== ch; }); tabs.forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.ch === ch))); };
  const go = () => { const t = sec.find((q) => "#" + q.id === location.hash); show(t ? t.dataset.c : "1"); if (t) t.scrollIntoView(); };
  tabs.forEach((b) => b.addEventListener("click", () => { show(b.dataset.ch); $("main").scrollIntoView(); }));
  $$("[data-goto]").forEach((b) => b.addEventListener("click", () => { show(b.dataset.goto); sec.find((q) => !q.hidden).scrollIntoView(); }));
  addEventListener("hashchange", go); sec.forEach((q) => spy.observe(q)); go(); }
