/* keep numbers and units together */
const glue = (v) => (typeof v === "string" ? v.replace(/(\d|\}) (%|V|A|Ω|°|kV|MVA|kVA|kVAr|MVAr|kW|MW|pu)(?![\w])/g, "$1\u00a0$2") : Array.isArray(v) ? v.map(glue) : v && typeof v === "object" ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, glue(x)])) : v);
const LANG = "en", T = glue(STR[LANG]), $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const rich = (s) => s.replace(/<r>/g, '<span class="rt">√<span>').replace(/<\/r>/g, "</span></span>").replace(/\[\[(.*?)\/\/(.*?)\]\]/g, '<span class="fr"><span>$1</span><span>$2</span></span>');
const fill = (s, v) => s.replace(/\{(\w+)\}/g, (m, k) => (k in v ? v[k] : m));
const nf = (x, d) => (!isFinite(x) ? T.ui.none : (Object.is(+x.toFixed(d), -0) ? 0 : x).toLocaleString("en-US", { minimumFractionDigits: d, maximumFractionDigits: d }).replace(/-/g, "−"));
const sig = (x, n = 3) => { if (!isFinite(x)) return T.ui.none; if (!x) return "0"; const e = Math.floor(Math.log10(Math.abs(x) * (1 + 1e-12))); return nf(x, Math.max(0, n - 1 - e)); };
const still = matchMedia("(prefers-reduced-motion: reduce)");

/* Definitions: inputs [min, max, step, book, decimals, unit], outputs [decimals or "s", unit, badge, moves with] */
const DEF = {
  synth: { model: M.synth, in: { w: [60, 180, 1, 120, 0, "°"], n: [1, 13, 2, 13, 0, ""], a: [.5, 1.2, .05, 1, 2, ""] },
    out: { b1: [3, "", "A"], b3: [3, "", "B"], b5: [3, "", "C"], b7: [3, "", "D"], rms: [3, "", "E"], thd: [1, "%", "E"] }, touch: { w: ["w0", "w1", "w2", "w3", "w4", "paper"], n: ["w1", "w2", "w3", "w4", "paper"], a: ["w0", "w2", "w3", "w4", "paper"] }, tryv: { w: 180 },
    vals: (s, o) => ({ w2: nf(s.w / 2, 1), w5: nf(s.w * 2.5, 1), rms2: nf(o.rms ** 2, 4), b12: nf(o.b1 ** 2 / 2, 4), rmsn: nf(o.rmsn, 3) }) },
  drive: { model: M.drive, in: { i5: [0, 40, .5, 17.5, 1, "%"], i7: [0, 30, .1, 11.1, 1, "%"], i11: [0, 15, .1, 4.5, 1, "%"], i13: [0, 10, .1, 2.4, 1, "%"], hi: [0, 3, .1, 1, 1, "×"], side: ["pri", "sec"] },
    out: { ccf: [3, "", "A"], thd: [1, "%", "B"], it: [1, "", "C"], irms: [3, "", "D"], loss: [3, "", "D"] }, touch: { i5: ["reeds", "dthd", "dit", "cable"], i7: ["reeds", "dthd", "dit", "cable"], i11: ["reeds", "dthd", "dit", "cable"], i13: ["reeds", "dthd", "dit", "cable"], hi: ["reeds", "dthd", "dit", "cable"], side: [] }, tryv: { i11: 0 },
    vals: (s, o) => ({ sq: nf(o.thd ** 2, 1), t2: nf((o.thd / 100) ** 2, 4), w5: nf(s.i5 * 2.25, 1), w11: nf(s.i11 * 22.6, 1) }) },
  wires: { model: (s) => ({ ...M.wires(s), seq: M.seqOf(s.h) }), in: { p3: [0, 80, 1, 35, 0, "%"], p5: [0, 40, 1, 20, 0, "%"], i1: [20, 200, 5, 100, 0, "A"], h: [1, 15, 1, 1, 0, ""], conn: ["wye", "delta"] },
    out: { line: [1, "A", "A"], n: [1, "A", "B"], ratio: [2, "", "B"], heat: [2, "×", "B"], circ: [1, "A", "C"], seq: ["t", "", "D"] }, touch: { p3: ["phase", "neut", "loads"], p5: ["phase", "loads"], i1: ["phase", "neut", "loads"], h: ["seq"], conn: ["phase", "neut", "loads"] }, tryv: { p3: 0 }, tryBack: { p3: 35 },
    vals: (s, o) => { const v = { i3: nf(o.i3, 1), i5: nf(o.i5, 1), i1: nf(s.i1, 0), ang: nf(s.h * 120, 0), rem: (s.h * 120) % 360, seq: T.p.wires.seqs[o.seq] }; return { ...v, neq: fill(T.p.wires.neq[s.conn], v), leq: fill(T.p.wires.leq[s.conn], v) }; } },
  power: { model: (s) => ({ ...M.power(s), q: s.qv, p: s.p }), in: { ti: [0, 60, 1, 24, 0, "%"], tv: [0, 10, .1, 1.1, 1, "%"], p: [2, 15, .1, 6.1, 1, "kW"], qv: [0, 35, .1, 26.5, 1, "kVAr"], v: [200, 480, 1, 227, 0, "V"] },
    out: { q: [1, "kVAr", "A"], p: [1, "kW", "B"], d: [1, "kVA", "C"], s: [1, "kVA", "D"], i: [1, "A", "E"], pfd: [3, "", "E"], pf: [3, "", "E"] }, touch: { ti: ["d", "s", "meter"], tv: ["d", "s", "meter"], p: ["p", "d", "s", "meter"], qv: ["q", "d", "s", "meter"], v: ["meter"] }, tryv: { ti: 60 },
    vals: (s, o) => ({ s1: nf(o.s1, 2), s: nf(o.s, 2) }) },
  rlc: { model: M.rlc, in: { mode: ["ser", "par"], h: [1, 49, .1, 1, 1, ""], xl: (s) => (s.mode === "ser" ? [.02, .2, .001, .064, 3, "Ω"] : [.1, 1, .005, .495, 3, "Ω"]), xc: (s) => (s.mode === "ser" ? [.5, 5, .05, 1.6, 2, "Ω"] : [10, 400, 1, 60, 0, "Ω"]), qf: (s) => (s.mode === "ser" ? [5, 100, 1, 100, 0, ""] : [.5, 10, .1, 3, 1, ""]) },
    out: { z: ["s", "Ω", "A"], xlh: ["s", "Ω", "B"], xch: ["s", "Ω", "C"], r: ["s", "Ω", "D"], hr: [2, "", "E"], xr: ["s", "Ω", "E"] }, touch: { h: ["gen", "ind", "cap"], xl: ["ind"], xc: ["cap"], qf: ["res"], mode: ["ind", "cap", "res"] }, tryv: { mode: "ser", h: 5, xl: .064, xc: 1.6, qf: 100 },
    presets: { e28: { mode: "ser", h: 1, xl: .064, xc: 1.6, qf: 100 }, e29: { mode: "par", h: 1, xl: .495, xc: 60, qf: 3 }, p29: { mode: "ser", h: 7, xl: .05, xc: 2.45, qf: 100 }, p210: { mode: "par", h: 24, xl: .5, xc: 288, qf: 3 } },
    vals: (s, o) => { const v = { xr: sig(o.xr, 3), qf: nf(s.qf, s.mode === "ser" ? 0 : 1) }; return { ...v, req: fill(T.p.rlc.req[s.mode], v) }; } },
  sub: { model: (s) => { const o = M.sub(s); return { ...o, near: [5, 7, 11, 13].find((h) => Math.abs(h - o.hr) <= .5) || Infinity }; }, in: { qc: [0, 500, 100, 200, 0, "kVAr"], scc: [10, 200, 5, 20, 0, "MVA"], xt: [4, 10, .5, 6.5, 1, "%"] },
    out: { xs: [3, "pu", "A"], xT: [3, "pu", "B"], sccb: [1, "MVA", "C"], dv: [2, "%", "C"], hr: [2, "", "D"], near: [0, "", "E"] }, touch: { qc: ["caps", "bus"], scc: ["grid", "bus", "caps"], xt: ["xf", "bus", "caps"] }, tryv: { qc: 500 },
    vals: (s, o) => { const v = { x: nf(o.x, 3), xT: nf(o.xT, 3), qcm: nf(s.qc / 1000, 1), sccb: nf(o.sccb, 2), hr: nf(o.hr, 2) }; return { ...v, heq: fill(s.qc ? T.p.sub.heq : T.p.sub.heq0, v) }; } },
  pfc: { model: M.pfc, in: { pf2: [.85, .99, .01, .95, 2, ""], pf1: [.75, .95, .01, .9, 2, ""], sl: [20, 60, 1, 50, 0, "MVA"], scc: [500, 5000, 50, 2000, 0, "MVA"] },
    out: { sccb: [0, "MVA", "A"], i2: [0, "A", "B"], s2: [1, "MVA", "B"], qc: [2, "MVAr", "C"], hr: [2, "", "C"], dv: [2, "%", "C"], p: [1, "MW", "D"] }, touch: { pf2: ["caps", "line"], pf1: ["caps", "line", "load"], sl: ["caps", "line", "load"], scc: ["xf"] }, tryv: { pf2: .99 },
    vals: (s, o) => { const a = (x) => nf(Math.acos(x) * 180 / Math.PI, 1), v = { xs: nf(100 / s.scc, 3), x: nf(o.x, 3), f1: a(s.pf1), f2: a(s.pf2), i1: nf(o.i1, 0), p: nf(o.p, 1), qc: nf(o.qc, 2), sccb: nf(o.sccb, 0), hr: nf(o.hr, 2) }; const z = o.qc <= 1e-9; return { ...v, qeq: fill(z ? T.p.pfc.qeq0 : T.p.pfc.qeq, v), heq: fill(z ? T.p.pfc.heq0 : T.p.pfc.heq, v) }; } },
};
Object.assign(DEF, {
  recti: { model: M.recti, in: { al: [0, 150, 1, 60, 0, "°"], ld: ["big", "zero"] }, out: { i1: [3, "", "A"], thd: [1, "%", "B"], lag: [1, "°", "C"], pf: [3, "", "C"], rms: [3, "", "D"], vo: [1, "V", "E"] }, touch: { al: ["fire", "mot", "ac"], ld: ["choke", "scr", "mot"] }, tryv: { al: 90 }, vals: (s) => ({ veq: fill(T.p.recti.veq[s.ld], { al: s.al }) }) },
  pulse: { model: M.pulse, in: { sh: [0, 30, 1, 30, 0, "°"], n: [1, 4, 1, 2, 0, ""], un: [0, 30, 1, 0, 0, "%"] }, presets: { p6: { n: 1, sh: 0, un: 0 }, p12: { n: 2, sh: 30, un: 0 }, p18: { n: 3, sh: 20, un: 0 }, p24: { n: 4, sh: 15, un: 0 } },
    out: { ideal: [0, "°", "A"], i5: [1, "%", "B"], i7: [1, "%", "B"], i11: [1, "%", "C"], i13: [1, "%", "C"], first: [0, "", "C"], thd: [1, "%", "D"] }, touch: { sh: ["tx", "br", "paper"], n: ["tx", "br", "bus", "paper"], un: ["br", "paper"] }, tryv: { sh: 0 }, vals: (s) => ({ p: 6 * s.n, t5: 6 * s.sh }) },
  amp: { model: M.amp, in: { qc: [.5, 10, .1, 3.8, 1, "MVAr"], scc: [1000, 5000, 100, 4000, 0, "MVA"], xr: [4, 20, .5, 7, 1, ""], h: [1, 25, .1, 5, 1, ""] }, out: { sc20: [0, "MVA", "B"], xr20: [1, "", "C"], hr: [2, "", "D"], zc: [2, "pu", "D"], af: [0, "", "D"], gain: ["s", "", "E"] }, touch: { qc: ["caps", "meter"], scc: ["grid", "bus", "meter"], xr: ["grid", "bus", "meter"], h: ["meter"] }, tryv: { qc: 8.5 }, vals: (s, o) => ({ r: nf(o.r, 4), x: nf(o.x, 3), xc: nf(o.xc, 2) }) },
  gen: { model: M.gen, in: { be: [90, 180, 1, 160, 0, "°"], nq: [1, 10, 1, 10, 0, ""], a3: [0, 30, .5, 21, 1, "%"], a5: [0, 20, .5, 10, 1, "%"], a7: [0, 10, .5, 3.5, 1, "%"] }, out: { k1: [3, "", "A"], k3: [3, "", "A"], k5: [3, "", "A"], eph: [3, "kV", "B"], el: [3, "kV", "B"], thd: [1, "%", "C"], thl: [1, "%", "C"] }, touch: { be: ["coil", "cols"], nq: ["coil", "cols"], a3: ["cols"], a5: ["cols"], a7: ["cols"] }, tryv: { be: 180 },
    vals: (s, o) => { const k = M.genK(1, s); return { alp: nf(60 / s.nq, 1), hb: nf(s.be / 2, 1), d1: nf(k.kd, 3), p1: nf(k.kp, 3), e1: nf(o.E[0], 0), e3: nf(Math.abs(o.E[1]), 0), e5: nf(Math.abs(o.E[2]), 1) }; } },
  kfac: { model: M.kfac, in: { i5: [0, 60, .5, 19, 1, "%"], i7: [0, 40, .5, 13, 1, "%"], i11: [0, 20, .5, 8, 1, "%"], i13: [0, 15, .5, 5, 1, "%"], hi: [0, 3, .1, 1, 1, "×"], ld: [20, 120, 1, 100, 0, "%"] }, out: { kn: [2, "", "A"], heat: [2, "×", "A"], thd: [1, "%", "B"], d: [1, "%", "C"], amax: [0, "A", "C"], over: [2, "×", "C"] }, touch: { i5: ["wind", "load"], i7: ["wind", "load"], i11: ["wind", "load"], i13: ["wind", "load"], hi: ["wind", "load"], ld: ["wind", "load"] }, tryv: { i11: 0 },
    vals: (s, o) => ({ f5: nf(s.i5 / 100, 3), f7: nf(s.i7 / 100, 3), k: nf(o.k, 3), t2: nf((o.thd / 100) ** 2, 4), amps: nf(o.amps, 0) }) },
  tuned: { model: M.tuned, in: { hn: [3, 13, .1, 11, 1, ""], qc: [2, 12, .1, 6.2, 1, "MVAr"], qf: [30, 100, 1, 60, 0, ""], scc: [200, 2000, 10, 750, 0, "MVA"] }, out: { h0: [2, "", "A"], hp: [2, "", "A"], xc: [1, "Ω", "B"], qfil: [2, "MVAr", "B"], xl: [2, "Ω", "C"], xn: [2, "Ω", "C"], r: [3, "Ω", "D"] }, touch: { hn: ["reac", "res"], qc: ["caps", "reac", "res"], qf: ["res"], scc: ["src"] }, tryv: { scc: 750 }, vals: () => ({}) },
  damp: { model: M.damp, in: { qf: [.5, 5, .1, 2, 1, ""], h: [1, 25, .5, 11, 1, ""], hn: [3, 17, .5, 4, 1, ""], qc: [2, 12, .1, 6.8, 1, "MVAr"] }, out: { z: ["s", "Ω", "A"], z20: ["s", "Ω", "A"], xc: [1, "Ω", "B"], qfil: [2, "MVAr", "B"], xl: [2, "Ω", "C"], il: [0, "%", "C"], r: [1, "Ω", "D"], ir: [0, "%", "D"] }, touch: { qf: ["res"], h: ["src", "res", "reac"], hn: ["reac", "res"], qc: ["caps", "reac", "res"] }, tryv: { qf: 5 }, vals: (s, o) => ({ xn: nf(o.xn, 2) }) },
  limits: { model: M.limits, in: { i1: [.5, 10, .1, 4, 1, "A"], i5: [0, 100, 1, 80, 0, "%"], i7: [0, 100, 1, 60, 0, "%"], i11: [0, 50, 1, 25, 0, "%"], i13: [0, 30, 1, 13, 0, "%"], std: ["iec", "ieee"], ra: [10, 1500, 10, 30, 0, ""] }, out: { u5: [2, "×", "A"], u7: [2, "×", "B"], u11: [2, "×", "C"], u13: [2, "×", "D"], worst: [2, "×", "E"], thd: [1, "%", "E"], irms: [2, "A", "E"] }, touch: { i1: ["r0", "r1", "r2", "r3"], i5: ["r0"], i7: ["r1"], i11: ["r2"], i13: ["r3"], std: ["plate", "r0", "r1", "r2", "r3"], ra: ["plate"] }, tryv: { i1: 1 },
    vals: (s, o) => { const v = {}; [5, 7, 11, 13].forEach((h, i) => { v["a" + h] = nf(o.amps[i], 2); v["l" + h] = nf(o.lim[i], 2); }); return v; } },
  motor: { model: M.motor, in: { h: [1, 19, 1, 5, 0, ""], n: [0, 2990, 10, 2970, 0, "rpm"], rr: [.1, 1, .002, .306, 3, "Ω"], xr: [2, 8, .1, 5.5, 1, "Ω"] }, out: { field: [0, "rpm", "A"], seq: ["t", "", "A"], slip: [3, "", "B"], z: [2, "Ω", "C"], zr: [2, "Ω", "C"], zx: [2, "Ω", "C"], lock: [2, "Ω", "C"] }, touch: { h: ["field", "meter"], n: ["rotor", "meter"], rr: ["rotor", "meter"], xr: ["rotor", "meter"] }, tryv: { h: 5 },
    vals: (s, o) => { const p = T.p.motor, v = { h: s.h, n: nf(s.n, 0), slip: nf(o.slip, 3), sg: o.seq > 0 ? "−" : "+", z: nf(o.z, 2), zr: nf(o.zr, 2), zx: nf(o.zx, 2) }; return { seq2: fill(o.seq ? p.sl : p.sl0, v), zz: o.seq ? fill(p.zf, v) : p.zo }; } },
  vec: { model: M.vec, in: { h: [1, 13, 1, 1, 0, ""], conn: ["dy1", "dy11", "yy0"], load: [1, 10, .5, 10, 1, "MVA"] }, out: { ip: [1, "A", "A"], seq: ["t", "", "A"], is: [1, "A", "C"], shift: [0, "°", "C"] }, touch: { h: ["hv", "lv"], conn: ["xf", "lv"], load: ["hv", "lv"] }, tryv: { h: 5 },
    vals: (s, o) => { const p = T.p.vec, v = { ip: nf(o.ip, 1), is: nf(o.is, 1), shift: nf(o.shift, 0) }; return { rem: (s.h * 120) % 360, sz: fill(o.blocked ? p.sz0 : p.sz, v), an: fill(o.blocked ? p.an0 : p.an, v) }; } },
  line: { model: M.line, in: { len: [50, 600, 10, 300, 0, "km"], h: [1, 40, .5, 11, 1, ""], scc: [500, 12000, 100, 1000, 0, "MVA"], md: ["eq", "nom"] }, out: { hr: [2, "", "A"], hn: [2, "", "A"], lamh: [0, "km", "B"], waves: [2, "", "B"], fo: [1, "×", "B"], zc: [0, "Ω", "B"], gain: ["s", "×", "C"] }, touch: { len: ["pyl", "cond", "end"], h: ["cond", "end"], scc: ["src", "end"], md: ["end"] }, tryv: { len: 600 }, vals: (s, o) => ({ lam: nf(o.lam, 0), q: nf(o.fo / 4, 1) }) },
  scan: { model: M.scan, in: { n: [0, 4, 1, 4, 0, ""], qc: [0, 8, .1, 3.8, 1, "MVAr"], scc: [1500, 4000, 100, 4000, 0, "MVA"], ld: [0, 40, 1, 40, 0, "MVA"] }, out: { ph: [1, "", "A"], pk: [2, "Ω", "A"], z5: [2, "Ω", "B"], z7: [2, "Ω", "B"], z11: [2, "Ω", "B"], z13: [2, "Ω", "B"], qfil: [2, "MVAr", "D"], thd: [2, "%", "E"] }, touch: { n: ["filt", "drv"], qc: ["caps", "drv"], scc: ["grid", "drv"], ld: ["bus", "drv"] }, tryv: { n: 0 }, vals: (s, o) => ({ nn: s.n, i5: nf(57.735, 1), v5: nf(o.V[0] * 200, 0) }) },
  rate: { model: M.rate, in: { qf: [.5, 5, .1, 5, 1, ""], k: [0, 200, 5, 100, 0, "%"], pr: [1, 20, .1, 3.7, 1, "kW"] }, out: { irms: [1, "A", "A"], thd: [1, "%", "A"], cap: [3, "×", "B"], il: [1, "A", "C"], r: [1, "Ω", "D"], ir: [2, "A", "D"], p1: [2, "kW", "D"], p: [2, "kW", "D"], load: [0, "%", "D"] }, touch: { qf: ["res", "reac"], k: ["src", "caps", "reac", "res"], pr: ["res"] }, tryv: { qf: 1 }, vals: (s, o) => ({ xn: nf(o.xn, 2), ir1: nf(o.ir1, 2) }) },
});
const CH = { 2: ["synth", "drive", "wires", "power", "rlc", "sub", "pfc"], 3: ["recti", "pulse"], 4: ["amp", "gen"], 5: ["kfac", "tuned", "damp"], 6: ["limits"], 7: ["motor"], 8: ["vec"], 9: ["line"], 10: ["scan", "rate"] };
const IDS = Object.keys(DEF), STATE = {};
const inDef = (id, k, s) => { const d = DEF[id].in[k]; return typeof d === "function" ? d(s) : d; };
const isSwitch = (d) => typeof d[0] === "string";
const bookOf = (id, s) => { const b = {}; for (const k in DEF[id].in) { const d = inDef(id, k, { ...s, ...b }); b[k] = isSwitch(d) ? d[0] : d[3]; } if (id === "rlc" && s) { b.mode = s.mode; for (const k of ["xl", "xc", "qf"]) b[k] = inDef(id, k, b)[3]; } return b; };
const show = (id, k, v) => { const [d] = DEF[id].out[k]; if (typeof v === "number" && !isFinite(v) && T.p[id].none) return T.p[id].none; if (d === "t") return T.p[id].seqs[v]; return d === "s" ? sig(v) : nf(v, d); };
const unit = (u) => (u ? (u === "°" || u === "%" ? (u === "%" ? " %" : u) : " " + u) : "");

/* ---------- plots ---------- */
function plot(el, { x, y, log, series = [], v = [], h = 200, xl = "", dot, xt, yt, yf = (n) => sig(n, 2) }) {
  const W = Math.max(280, el.clientWidth), H = h, L = 44, R = 18, Tp = 12, B = 38, ly = Math.log10;
  const X = (a) => L + (a - x[0]) / (x[1] - x[0]) * (W - L - R), Y = (b) => { const f = log ? (ly(Math.max(b, y[0])) - ly(y[0])) / (ly(y[1]) - ly(y[0])) : (b - y[0]) / (y[1] - y[0]); return H - B - Math.max(0, Math.min(1, f)) * (H - B - Tp); };
  let g = "";
  for (const t of yt) g += `<line class="grid" x1="${L}" x2="${W - R}" y1="${Y(t)}" y2="${Y(t)}"/><text x="${L - 7}" y="${Y(t) + 4}" text-anchor="end">${yf(t)}</text>`;
  for (const t of xt) g += `<text x="${X(t)}" y="${H - B + 17}" text-anchor="middle">${nf(t, t % 1 ? (Math.round(t * 10) === t * 10 ? 1 : 2) : 0)}</text>`;
  for (const t of v) g += `<line class="vh" x1="${X(t)}" x2="${X(t)}" y1="${Tp}" y2="${H - B}"/><text class="vt" x="${X(t) + 3}" y="${Tp + 9}">${t}</text>`;
  g += `<line class="axis" x1="${L}" x2="${W - R}" y1="${H - B}" y2="${H - B}"/>`;
  for (const s of series) g += `<path class="ln ${s.c}" d="${s.p.map(([a, b], i) => `${i ? "L" : "M"}${X(a).toFixed(1)} ${Y(b).toFixed(1)}`).join("")}"/>`;
  if (dot) g += `<circle class="dot" r="5" cx="${X(dot[0])}" cy="${Y(dot[1])}"/>`;
  g += `<text x="${(L + W - R) / 2}" y="${H - 4}" text-anchor="middle">${xl}</text>`;
  el.innerHTML = `<svg width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" role="img" aria-label="${el.dataset.label}">${g}</svg>`;
}
const pts = (a, b, n, f) => Array.from({ length: n + 1 }, (_, i) => { const x = a + (b - a) * i / n; return [x, f(x)]; });
const rows = (el, list, cls = "") => { el.innerHTML = `<div class="bars ${cls}">${list.map(([n, now, was, txt]) => `<div class="b"><span class="bn">${n}</span><span class="bt"><i style="width:${now.toFixed(1)}%"></i>${was == null ? "" : `<u style="left:${was.toFixed(1)}%"></u>`}</span><span class="bv">${txt}</span></div>`).join("")}</div>`; };
const PLOT = {
  synth(E, s, o, b, g) { const f = (a, w, h) => Math.abs(M.blockB(h, w, 1)); rows(E[0], [1, 3, 5, 7, 9, 11, 13, 15, 17, 19].map((h) => [h, f(0, s.w, h) / 1.28 * 100, g ? f(0, b.w, h) / 1.28 * 100 : null, nf(M.blockB(h, s.w, 1), 3)])); },
  drive(E, s, o, b, g) { plot(E[0], { x: [0, 360], y: [-1.6, 1.6], xl: T.p.drive.px, xt: [0, 90, 180, 270, 360], yt: [-1, 0, 1], series: [...(g ? [{ c: "gh", p: pts(0, 360, 240, (d) => M.driveAt(d, b)) }] : []), { c: "a", p: pts(0, 360, 360, (d) => M.driveAt(d, s)) }] });
    const t2 = o.thd ** 2 || 1; E[1].innerHTML = `<div class="key"><span class="k1">${T.p.drive.l1}</span><span class="k2">${T.p.drive.l2}</span></div><div class="bars two">${o.I.slice(1).map(([h, i], k) => `<div class="b"><span class="bn">${h}</span><span class="bt"><i class="ink" style="width:${(i * i / t2 * 100).toFixed(1)}%"></i><i style="width:${o.share[k + 1].toFixed(1)}%"></i></span><span class="bv">${nf(i * i / t2 * 100, 0)}<br>${nf(o.share[k + 1], 0)}</span></div>`).join("")}</div>`; },
  wires(E, s, o, b, g) { const m = 10 ** Math.ceil(Math.log10(o.line * 2.2)), top = [.2, .3, .5, .7, 1].map((k) => k * m).find((v) => v >= Math.max(...pts(0, 360, 180, (d) => Math.abs(M.wiresAt(d, 0, s))).map((p) => p[1]), o.n * 1.42)) || m; plot(E[0], { x: [0, 360], y: [-top, top], xl: T.p.wires.px, h: 230, xt: [0, 90, 180, 270, 360], yt: [-top, 0, top], series: [...(g ? [{ c: "gh", p: pts(0, 360, 240, (d) => M.wiresAt(d, 3, b)) }] : []), ...[0, 1, 2].map((k) => ({ c: "thin t" + k, p: pts(0, 360, 240, (d) => M.wiresAt(d, k, s)) })), { c: "hot", p: pts(0, 360, 240, (d) => M.wiresAt(d, 3, s)) }] }); },
  power(E, s, o, b, g) { const f = (u) => (t) => M.power({ ...u, ti: t }).pf; const top = Math.max(.3, Math.ceil(Math.max(o.pfd, g ? M.power(b).pfd : 0) * 10 + .5) / 10); plot(E[0], { x: [0, 60], y: [0, Math.min(1, top)], xl: T.p.power.px, xt: [0, 20, 40, 60], yt: [0, Math.min(1, top) / 2, Math.min(1, top)], yf: (n) => nf(n, 2), series: [...(g ? [{ c: "gh", p: pts(0, 60, 60, f(b)) }] : []), { c: "thin", p: [[0, o.pfd], [60, o.pfd]] }, { c: "hot", p: pts(0, 60, 60, f(s)) }], dot: [s.ti, o.pf] }); },
  rlc(E, s, o, b, g) { const ser = s.mode === "ser", y = ser ? [.001, 10] : [.1, 10000]; const c = (u) => { const hr = M.rlc(u).hr; return [...pts(1, 49, 500, (h) => M.zAt(h, u)), [hr, M.zAt(hr, u)]].sort((p, q) => p[0] - q[0]); }; plot(E[0], { x: [1, 49], y, log: 1, h: 230, xl: T.p.rlc.px, xt: [1, 5, 11, 17, 25, 37, 49], yt: ser ? [.001, .01, .1, 1, 10] : [.1, 1, 10, 100, 1000, 10000], yf: (n) => String(n), series: [...(g ? [{ c: "gh", p: c(b) }] : []), { c: "hot", p: c(s) }], dot: [s.h, o.z] }); },
  sub(E, s, o, b, g) { const c = (u) => { const hr = M.sub(u).hr, p = pts(1, 30, 580, (h) => M.subZ(h, u)); if (isFinite(hr) && hr < 30) p.push([hr, M.subZ(hr, u)]); return p.sort((x, y) => x[0] - y[0]); }; const now = c(s), m = Math.max(...now.map((p) => p[1]), ...(g ? c(b).map((p) => p[1]) : [0])), top = Math.max(4, Math.ceil(m / 4) * 4); plot(E[0], { x: [1, 30], y: [0, top], h: 240, xl: T.p.sub.px, xt: [1, 5, 10, 15, 20, 25, 30], yt: [0, top / 2, top], v: [5, 7, 11, 13], series: [...(g ? [{ c: "gh", p: c(b) }] : []), { c: "a", p: now }] }); },
  pfc(E, s, o, b, g) {
    const el = E[0], W = Math.max(280, el.clientWidth), H = 215, k = Math.min((W - 120) / 60, 165 / 42), x0 = 14, y0 = H - 34, xp = x0 + o.p * k, q1 = y0 - o.q1 * k, q2 = y0 - o.q2 * k;
    let t = ""; if (g) { const c = M.pfc(b), a = x0 + c.p * k; t = `<path class="ln gh" d="M${x0} ${y0}H${a}V${y0 - c.q1 * k}ZM${x0} ${y0}L${a} ${y0 - c.q2 * k}"/>`; }
    el.innerHTML = `<svg width="${W}" height="${H}" role="img" aria-label="${el.dataset.label}">${t}<path class="ln thin" d="M${x0} ${y0}H${xp}V${q1}Z"/><path class="ln a" d="M${x0} ${y0}L${xp} ${q2}"/><path class="ln hot" d="M${xp} ${q1}V${q2}"/><text x="${(x0 + xp) / 2}" y="${y0 + 20}" text-anchor="middle">P ${nf(o.p, 1)} MW</text><text x="${xp + 10}" y="${(q1 + q2) / 2 + 4}">Q<tspan dy="4" font-size="10">C</tspan><tspan dy="-4"> ${nf(o.qc, 1)}</tspan></text><text x="${xp + 10}" y="${Math.max((q2 + y0) / 2, (q1 + q2) / 2 + 20) + 4}">${nf(o.q2, 1)} MVAr</text></svg>`;
    const f = (u) => pts(.85, .99, 140, (x) => Math.min(30, M.pfc({ ...u, pf2: x }).hr)).filter((p) => p[1] < 20); plot(E[1], { x: [.85, .99], y: [0, 20], xl: T.p.pfc.px, xt: [.85, .9, .95, .99], yt: [0, 5, 10, 15, 20], yf: (n) => nf(n, 0), v: [], series: [...[5, 7, 11].map((n) => ({ c: "vh", p: [[.85, n], [.99, n]] })), ...(g ? [{ c: "gh", p: f(b) }] : []), { c: "a", p: f(s) }], dot: o.hr <= 20 ? [s.pf2, o.hr] : null }); },
};

const two = (n) => nf(n, n && Math.abs(n) < 10 && n % 1 ? 1 : 0), nice = (m) => { const e = 10 ** Math.floor(Math.log10(m || 1)); return [1, 2, 4, 5, 6, 8, 10].map((k) => k * e).find((v) => v >= m * .999) || 10 * e; };
const curve = (E, f, s, b, g, o) => plot(E, { ...o, series: [...(g ? [{ c: "gh", p: pts(o.x[0], o.x[1], o.n || 300, (h) => f(h, b)) }] : []), ...(o.under || []), { c: "hot", p: [...pts(o.x[0], o.x[1], o.n || 300, (h) => f(h, s)), ...(o.extra || []).map((h) => [h, f(h, s)])].sort((p, q) => p[0] - q[0]) }] });
const SPAN = [0, 90, 180, 270, 360], ORD = [1, 5, 10, 15, 20, 25];
Object.assign(PLOT, {
  recti(E, s, o, b, g) { curve(E[0], M.rectAt, s, b, g, { x: SPAN.filter((_, i) => i % 4 === 0), y: [-1.2, 1.2], xl: T.p.recti.px, xt: SPAN, yt: [-1, 0, 1], n: 720 }); const f = (ld) => pts(0, 150, 150, (al) => M.recti({ al, ld }).thd); plot(E[1], { x: [0, 150], y: [0, 300], xl: T.p.recti.px2, xt: [0, 30, 60, 90, 120, 150], yt: [0, 100, 200, 300], series: [{ c: "a", p: f("zero") }, { c: "hot", p: f("big") }], dot: [s.al, o.thd] }); },
  pulse(E, s, o, b, g) { const B = M.pulse(b).I; rows(E[0], o.I.slice(1, 13).map(([h, v], i) => [h, v / 20 * 100, g ? B[i + 1][1] / 20 * 100 : null, nf(v, 1)])); },
  amp(E, s, o, b, g) { const f = (h, u) => M.ampAt(h, u); curve(E[0], f, s, b, g, { x: [1, 25], y: [.01, 1000], log: 1, h: 230, xl: T.p.amp.px, xt: ORD, yt: [.01, .1, 1, 10, 100, 1000], yf: String, extra: [o.hr].filter((h) => h < 25), dot: [s.h, o.gain], n: 500 }); },
  gen(E, s, o, b, g) { curve(E[0], M.genAt, s, b, g, { x: [0, 360], y: [-1.4, 1.4], xl: T.p.gen.px, xt: SPAN, yt: [-1, 0, 1], under: [{ c: "thin", p: pts(0, 360, 180, (d) => Math.sin(d * RAD)) }] }); },
  kfac(E, s, o, b, g) { const sh = (u) => { const q = M.kfac(u); return q.I.map(([h, i]) => (h * i / 100) ** 2 / q.k * 100); }, a = sh(s), c = sh(b), m = Math.max(...a, ...(g ? c : [0])); rows(E[0], o.I.map(([h], i) => [h, a[i] / m * 100, g ? c[i] / m * 100 : null, nf(a[i], 0)])); },
  tuned(E, s, o, b, g) { const f = (h, u) => M.zBus(h, u); curve(E[0], f, s, b, g, { x: [1, 25], y: [.1, 1000], log: 1, h: 240, xl: T.p.tuned.px, xt: ORD, yt: [.1, 1, 10, 100, 1000], yf: String, n: 700, extra: [s.hn, o.hp], under: [{ c: "thin", p: [...pts(1, 25, 500, (h) => M.C.abs(M.zTuned(h, s))), [s.hn, o.r]].sort((p, q) => p[0] - q[0]) }] }); },
  damp(E, s, o, b, g) { const f = (h, u) => M.dampAt(h, u), t = { xc: o.xc, xl: o.xl, r: o.xn / 100 }; curve(E[0], f, s, b, g, { x: [1, 25], y: [0, 200], h: 230, xl: T.p.damp.px, xt: ORD, yt: [0, 50, 100, 150, 200], under: [{ c: "thin", p: pts(1, 25, 480, (h) => Math.hypot(t.r, h * t.xl - t.xc / h)) }], dot: [s.h, o.z] }); },
  limits(E, s, o) { const m = Math.max(...o.amps, ...o.lim) || 1; E[0].innerHTML = `<div class="bars two">${[5, 7, 11, 13].map((h, i) => `<div class="b"><span class="bn">${h}</span><span class="bt"><i style="width:${(o.amps[i] / m * 100).toFixed(1)}%"></i><i class="ink" style="width:${(o.lim[i] / m * 100).toFixed(1)}%"></i></span><span class="bv">${nf(o.amps[i], 2)}<br>${nf(o.lim[i], 2)}</span></div>`).join("")}</div>`; },
  motor(E, s, o, b, g) { const H = Array.from({ length: 19 }, (_, i) => i + 1).filter((h) => h % 3), top = nice(19 * (3.73 + s.xr)), L = (u, k) => H.map((h) => [h, Math.min(top, M.motor({ ...u, h })[k])]); plot(E[0], { x: [1, 19], y: [0, top], xl: T.p.motor.px, xt: [1, 5, 7, 11, 13, 17, 19], yt: [0, top / 2, top], yf: two, series: [...(g ? [{ c: "gh", p: L(b, "z") }] : []), { c: "thin", p: L(s, "lock") }, { c: "hot", p: L(s, "z") }], dot: o.seq ? [s.h, o.z] : null }); },
  vec(E, s, o) { const f = (v, m) => (d) => (m ? Math.cos(s.h * d * RAD + M.C.ang(v) * RAD) : 0); plot(E[0], { x: [0, 360], y: [-1.2, 1.2], xl: T.p.vec.px, xt: SPAN, yt: [-1, 0, 1], series: [{ c: "a", p: pts(0, 360, 540, f(o.I[0], 1)) }, { c: "hot", p: pts(0, 360, 540, f(o.S[0], !o.blocked)) }] }); },
  line(E, s, o, b, g) { const f = (md) => (h, u) => M.lineGain(h, { ...u, md }), c = { x: [1, 40], y: [.01, 100], log: 1, h: 230, xl: T.p.line.px, xt: [1, 5, 10, 15, 20, 25, 30, 35, 40], yt: [.01, .1, 1, 10, 100], yf: String, n: 600 }; curve(E[0], f("eq"), s, b, g, { ...c, under: [{ c: "thin", p: pts(1, 40, 400, (h) => f("nom")(h, s)) }], dot: [s.h, o.gain] }); },
  scan(E, s, o, b, g) { curve(E[0], M.scanZ, s, b, g, { x: [1, 25], y: [0, 12], h: 230, xl: T.p.scan.px, xt: ORD, yt: [0, 4, 8, 12], v: [5, 7, 11, 13], n: 480, extra: [5, 7, 11, 13, o.ph] }); },
  rate(E, s, o, b, g) { const B = M.rate(b).shr, m = Math.max(...o.shr, ...(g ? B : [0])); rows(E[0], o.I.map(([h], i) => [h, o.shr[i] / m * 100, g ? B[i] / m * 100 : null, nf(o.shr[i], 1)])); const top = nice(Math.max(...pts(.5, 5, 45, (qf) => M.rate({ ...s, qf }).p).map((p) => p[1]), s.pr * 1.1)); curve(E[1], (qf, u) => M.rate({ ...u, qf }).p, s, b, g, { x: [.5, 5], y: [0, top], xl: T.p.rate.px, xt: [.5, 1, 2, 3, 4, 5], yt: [0, top / 2, top], yf: two, n: 90, under: [{ c: "thin", p: [[.5, s.pr], [5, s.pr]] }], dot: [s.qf, o.p] }); },
});
const KEYS = { recti: "second", tuned: 1, damp: 1, limits: 1, motor: 1, vec: 1, line: 1 };
/* ---------- page ---------- */
const card = (id, n) => {
  const p = T.p[id], u = T.ui, d = DEF[id], add = p.added;
  const ctl = Object.keys(d.in).map((k) => { const [sy, name, opt] = p.in[k], c = `${id}-${k}`;
    if (opt) return `<fieldset class="sw"><legend>${name}</legend>${Object.keys(opt).map((v) => `<label><input type="radio" name="${c}" value="${v}" data-k="${k}" id="${c}-${v}"><span>${opt[v]}</span></label>`).join("")}</fieldset>`;
    return `<div class="ct"><label for="${c}"><span class="sy">${sy}</span> ${name}</label><output id="${c}-v" for="${c}"></output><input type="range" id="${c}" data-k="${k}"></div>`; }).join("");
  const trs = Object.keys(d.out).map((k, i, all) => { const b = d.out[k][2], first = !i || d.out[all[i - 1]][2] !== b, span = all.filter((q) => d.out[q][2] === b).length; return `<tr data-o="${k}"${first ? ' class="gp"' : ""}>${first ? `<th rowspan="${span}" scope="rowgroup"><b class="bdg">${b}</b><span class="pn">${p.parts[k]}</span></th>` : ""}<td class="nm">${p.out[k]}</td><td class="now"></td><td class="bk"></td><td class="ar"></td></tr>`; }).join("");
  const [plot1, plot2 = ""] = [p.plot, p.plot2].filter(Boolean).map((t, i) => `<div class="pl"><h4>${t}</h4>${id === "wires" ? `<div class="key">${p.lg.map((l, j) => `<span class="w${j}">${l}</span>`).join("")}</div>` : ""}${KEYS[id] && !(KEYS[id] === "second" && !i) ? `<div class="key kx"><span class="k2">${p.l1}</span><span class="k1">${p.l2}</span></div>` : ""}${id === "power" ? `<div class="key"><span class="k2">${p.l1}</span><span class="k1">${p.l2}</span></div>` : ""}<div class="pc" data-label="${t}"></div>${p.lines && (id !== "pfc" || i) ? `<p class="small">${p.lines}</p>` : ""}</div>`);
  const quiz = (q, o, r, kind) => `<div class="quiz" data-kind="${kind}"><p class="q">${rich(q)}</p><div class="opts">${o.map((x, i) => `<button type="button" data-i="${i}" id="${id}-${kind}${i}">${rich(x)}</button>`).join("")}</div><p class="fb" aria-live="polite"></p></div>`;
  return `<section class="prob" id="${id}"><header><p class="ref">${n}. ${p.ref}, ${fill(u.page, { p: p.page })}${add ? ` (${u.added})` : ""}</p><h2>${p.title}</h2></header>
  <div class="lead"><div>${p.text.map((x) => `<p>${x}</p>`).join("")}</div><div class="pred"><h3>${u.predict}</h3>${quiz(p.pq, p.po, p.pr, "p")}</div></div>
  <div class="bench"><figure class="fig iso"><div class="figh"><h3>${u.machine}</h3>${FIG[id].spin ? `<button type="button" class="mot" id="${id}-mot"></button>` : ""}</div><div class="art"></div><figcaption>${T.notes[FIG[id].note]}</figcaption></figure>
  <div class="panel">${ctl}${p.presets ? `<div class="pre"><span>${u.presets}</span>${Object.keys(p.presets).map((k) => `<button type="button" data-pre="${k}" id="${id}-${k}">${p.presets[k]}</button>`).join("")}</div>` : ""}<button type="button" class="reset" id="${id}-reset">${add ? u.resetA : u.reset}</button></div>
  <p class="cause" aria-live="polite"></p>
  <div class="tbl"><table class="read"><thead><tr><th scope="col">${u.part}</th><th scope="col">${u.qty}</th><th scope="col">${u.now}</th><th scope="col">${add ? u.start : u.book}</th><th scope="col">${u.chg}</th></tr></thead><tbody>${trs}</tbody></table>${plot2}</div>
  <div class="plots">${plot1}<label class="gh-t"><input type="checkbox" id="${id}-ghost" checked> ${add ? u.ghostA : u.ghost}</label></div></div>
  <div class="learn"><div class="theory"><h3>${u.why}</h3><p>${p.theory[0]}</p>${p.theory[1] ? `<p>${p.theory[1]}</p>` : ""}<div class="eq scroll">${rich(p.eq)}</div><dl>${p.sym.map(([a, b]) => `<div><dt>${a}</dt><dd>${b}</dd></div>`).join("")}</dl><p>${p.after}</p></div>
  <div class="work"><h3>${u.work}</h3><p class="small">${u.workSub}</p><ol>${p.steps.map(() => "<li></li>").join("")}</ol><p class="limit"></p></div></div>
  <div class="check"><h3>${u.check}</h3>${quiz(p.cq, p.co, p.cr, "c")}</div></section>`;
};

function mount(id) {
  const root = document.getElementById(id), d = DEF[id], p = T.p[id], fig = FIG[id], art = $(".art", root), u = T.ui;
  let s = (STATE[id] = { ...bookOf(id), ...(STATE[id] || {}) }), base = null, lastKey = null, lastAt = 0, running = !still.matches, seen = false, deg = 40, raf = 0, prevT = 0;
  const ghost = $(".gh-t input", root), cause = $(".cause", root), read = () => d.model(s), same = (a, b) => Object.keys(a).every((k) => a[k] === b[k]);
  art.innerHTML = `<svg class="iso-svg" viewBox="0 0 640 420" role="img" aria-label="${p.figd}"><g class="body"></g><g class="tags"></g></svg>`;
  const svg = $("svg", art), body = $(".body", svg), tags = $(".tags", svg); let live = {};
  const big = id === "synth", mg = big ? Math.abs : (x) => x; /* signed harmonics are compared by size */
  const paint = () => { for (const [k, v] of Object.entries(fig.live ? fig.live(deg, s, now) : {})) if (live[k]) live[k].innerHTML = v; };
  const mark = (keys) => { for (const g of $$("[data-part]", body)) g.classList.toggle("chg", keys.includes(g.dataset.part)); };
  let chg = [];
  let now = read();
  function draw(changed = chg) {
    chg = changed;
    const o = (now = read()), b = bookOf(id, s), bo = d.model(b);
    body.innerHTML = fig.draw(s, o); live = {}; for (const g of $$("[data-live]", body)) live[g.dataset.live] = g; paint(); mark(changed);
    tags.innerHTML = fig.badges(s, o).map(([l, at]) => { const [x, y] = fig.rg.at(at); return `<g class="tag" transform="translate(${x.toFixed(1)} ${y.toFixed(1)})"><circle r="10"/><text y="4.2" text-anchor="middle">${l}</text></g>`; }).join("");
    if (!fig.vb) { const bb = [], keep = body.innerHTML, kt = tags.innerHTML; for (const e of [0, 1]) { const u = {}; for (const k in d.in) { const q = inDef(id, k, { ...s, ...u }); u[k] = isSwitch(q) ? q[e] : q[e]; } const uo = (now = d.model(u)); body.innerHTML = fig.draw(u, uo); tags.innerHTML = fig.badges(u, uo).map(([l, at]) => { const [x, y] = fig.rg.at(at); return `<circle cx="${x}" cy="${y}" r="13"/>`; }).join(""); bb.push(svg.getBBox()); } now = o; fig.draw(s, o); body.innerHTML = keep; tags.innerHTML = kt; live = {}; for (const g of $$("[data-live]", body)) live[g.dataset.live] = g; paint(); bb.push(svg.getBBox()); const x0 = Math.min(...bb.map((r) => r.x)) - 12, y0 = Math.min(...bb.map((r) => r.y)) - 8; fig.vb = [x0, y0, Math.max(...bb.map((r) => r.x + r.width)) + 12 - x0, Math.max(...bb.map((r) => r.y + r.height)) + 14 - y0]; svg.setAttribute("viewBox", fig.vb.map((v) => v.toFixed(0)).join(" ")); }
    for (const k in d.in) { const q = inDef(id, k, s); if (isSwitch(q)) { $(`#${id}-${k}-${s[k]}`).checked = true; continue; } const e = $(`#${id}-${k}`); e.min = q[0]; e.max = q[1]; e.step = q[2]; e.value = s[k]; e.style.setProperty("--f", ((s[k] - q[0]) / (q[1] - q[0]) * 100).toFixed(2) + "%"); e.style.setProperty("--b", ((b[k] - q[0]) / (q[1] - q[0]))); const tx = nf(s[k], q[4]) + unit(q[5]); $(`#${id}-${k}-v`).textContent = tx; e.setAttribute("aria-valuetext", tx); }
    for (const tr of $$("[data-o]", root)) { const k = tr.dataset.o, un = d.out[k][1], a = show(id, k, o[k]), w = base ? show(id, k, base[k]) : a; $(".now", tr).innerHTML = a + (a === u.none || a === p.none ? "" : `<small>${unit(un)}</small>`); $(".bk", tr).textContent = show(id, k, bo[k]); const dir = a === w ? 0 : k === "seq" || !isFinite(o[k]) || !isFinite(base[k]) ? 2 : mg(o[k]) > mg(base[k]) ? 1 : -1; $(".ar", tr).innerHTML = !base ? "" : dir === 1 ? `▲ ${big ? u.larger : u.up}` : dir === -1 ? `▼ ${big ? u.smaller : u.down}` : dir === 2 ? "◆" : u.same; tr.classList.toggle("moved", !!base && dir !== 0); }
    const v = {}; for (const k in d.in) { const q = inDef(id, k, s); v[k] = isSwitch(q) ? s[k] : nf(s[k], q[4]); } for (const k in d.out) v[k] = show(id, k, o[k]); Object.assign(v, d.vals(s, o));
    $$(".work li", root).forEach((li, i) => (li.innerHTML = rich(fill(p.steps[i], v)))); $(".limit", root).innerHTML = `<b>${u.limit}.</b> ` + fill(p.limit, v);
    PLOT[id]([$(".plots .pc", root), $(".tbl .pc", root)], s, o, b, ghost.checked && !same(s, b));
    ghost.closest("label").hidden = id === "limits" || id === "vec"; $(".reset", root).disabled = same(s, b) && !base;
  }
  function say(k, from, before) {
    const o = read(), q = inDef(id, k, s), sw = isSwitch(q), name = p.in[k][1], up = [], dn = [], eq = [], other = [];
    for (const j in d.out) { const a = show(id, j, o[j]), w = show(id, j, before[j]), nm = p.out[j]; if (a === w) eq.push(nm); else if (j === "seq" || !isFinite(o[j]) || !isFinite(before[j])) other.push(`${nm}: ${a}.`); else (mg(o[j]) > mg(before[j]) ? up : dn).push(nm); }
    const val = (x) => (sw ? p.in[k][2][x] : nf(x, q[4]) + unit(q[5]));
    let t = `<b>${sw ? `${name}: ${val(s[k])}.` : fill(u.cause, { name: `${p.in[k][0] || name} ${s[k] > from ? u.up : u.down}`.trim(), dir: "", from: val(from), to: val(s[k]) }).replace(" ,", ",")}</b> `;
    if (up.length) t += fill(big ? u.causeUpL : u.causeUp, { list: up.join("; ") }) + " "; if (dn.length) t += fill(big ? u.causeDownL : u.causeDown, { list: dn.join("; ") }) + " "; if (other.length) t += other.join(" ") + " ";
    if (!up.length && !dn.length && !other.length) t += u.causeNone; else if (eq.length) t += fill(u.causeSame, { list: eq.join("; ") }); cause.innerHTML = t;
  }
  let from = null;
  function set(k, val) {
    const now = performance.now(); if (k !== lastKey || now - lastAt > 1500) { base = read(); from = s[k]; } lastKey = k; lastAt = now;
    s[k] = val; if (id === "rlc" && k === "mode") { base = null; Object.assign(s, bookOf(id, s), { h: 1 }); draw(d.touch.mode); cause.innerHTML = p.in.mode[2][val] + ". " + u.causeAt; return; }
    const parts = d.touch[k] || []; draw(parts); if (base) say(k, from, base); wake();
  }
  const reset = (v) => { base = null; lastKey = null; Object.assign(s, v || bookOf(id, s)); draw([]); cause.textContent = p.added ? u.causeAtA : u.causeAt; };
  root.addEventListener("input", (e) => { const k = e.target.dataset.k; if (k) set(k, e.target.type === "radio" ? e.target.value : +e.target.value); else if (e.target === ghost) draw(); });
  $(".reset", root).addEventListener("click", () => reset());
  for (const b of $$("[data-pre]", root)) b.addEventListener("click", () => { reset(d.presets[b.dataset.pre]); cause.textContent = b.textContent + "."; });
  for (const q of $$(".quiz", root)) q.addEventListener("click", (e) => { const b = e.target.closest("[data-i]"); if (b) { const i = +b.dataset.i, c = q.dataset.kind === "c", ok = i === (c ? p.cr : p.pr); for (const x of $$("[data-i]", q)) { x.classList.toggle("ok", x === b && ok); x.classList.toggle("no", x === b && !ok); x.setAttribute("aria-pressed", x === b); } $(".fb", q).innerHTML = `<b>${ok ? u.right : u.wrong}</b>${rich((c ? p.cf : p.pf)[i])}${c || id === "tuned" || id === "motor" ? "" : ` <button type="button" class="try">${u.tryit}</button>`}`; }
    if (e.target.closest(".try")) glide(); });
  function glide() { /* run the predicted change on the machine from the book's values */
    reset(id === "rlc" ? { mode: "ser", h: 1, xl: .064, xc: 1.6, qf: 100 } : bookOf(id)); const k = id === "rlc" ? "h" : Object.keys(d.tryv)[0], a = s[k], z = d.tryv[k], q = inDef(id, k, s), t0 = performance.now(), ms = still.matches ? 0 : 1600;
    $(".bench", root).scrollIntoView({ block: "start", behavior: still.matches ? "auto" : "smooth" });
    const go = (t) => { const f = ms ? Math.min(1, Math.max(0, (t - t0 - 500) / ms)) : 1, e = f * f * (3 - 2 * f), v = f >= 1 ? z : Math.round((a + (z - a) * e) / q[2]) * q[2]; if (v !== s[k]) set(k, +v.toFixed(4)); if (f < 1) requestAnimationFrame(go); }; ms ? requestAnimationFrame(go) : go(0); }
  /* motion */
  const mot = $(".mot", root), label = () => { if (mot) mot.textContent = running ? u.pause : u.play; };
  const tick = (t) => { raf = 0; if (!running || !seen || !fig.spin || !art.isConnected) return; deg += Math.min(60, t - (prevT || t)) / 1000 * fig.speed; prevT = t; paint(); mark2(); raf = requestAnimationFrame(tick); };
  const mark2 = () => {}, wake = () => { if (!raf && running && seen && fig.spin) { prevT = 0; raf = requestAnimationFrame(tick); } };
  if (mot) mot.addEventListener("click", () => { running = !running; label(); wake(); });
  still.addEventListener?.("change", () => { if (still.matches) { running = false; label(); } });
  const io = new IntersectionObserver((es) => { seen = es[es.length - 1].isIntersecting; wake(); }, { rootMargin: "80px" }); io.observe(art); watch.push(io);
  label(); draw(); cause.textContent = u.causeIdle; let w0 = 0; const ro = new ResizeObserver(() => { const w = root.clientWidth; if (w && w !== w0) { w0 = w; draw(); } }); ro.observe(root); watch.push(ro);
}

function hero(el) {
  const W = Math.max(300, el.clientWidth), H = Math.max(220, Math.min(330, W * .5)), I = M.spec({ i5: 17.5, i7: 11.1, i11: 4.5, i13: 2.4, hi: 1 }), P = (f) => pts(0, 720, 720, f).map(([a, b], i) => `${i ? "L" : "M"}${(a / 720 * W).toFixed(1)} ${(H / 2 - b * H * .4).toFixed(1)}`).join("");
  el.innerHTML = `<svg width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" role="img" aria-label="${T.intro.cap}"><line class="axis" x1="0" x2="${W}" y1="${H / 2}" y2="${H / 2}"/>${I.slice(0, 5).map(([h, i], k) => `<path class="ln h${k ? "x" : "1"}" d="${P((x) => i / 100 * Math.sin(h * x * RAD))}"/>`).join("")}<path class="ln big" d="${P((x) => M.driveAt(x, { i5: 17.5, i7: 11.1, i11: 4.5, i13: 2.4, hi: 1, side: "pri" }))}"/></svg>`;
}
const chOf = (k) => (CH[k.replace("ch", "")] ? k.replace("ch", "") : Object.keys(CH).find((c) => CH[c].includes(k)) || "2");
let shown = null; const watch = [];
function chapter(c) {
  if (shown === c) return; shown = c; while (watch.length) watch.pop().disconnect();
  const all = Object.keys(CH), x = T.ch[c], u = T.ui, i = T.intro, ids = CH[c], at = all.indexOf(c), nx = all[at + 1], pv = all[at - 1], list = ids.length < 2 ? "" : `<nav aria-label="${u.inCh}"><ol>${ids.map((k) => `<li><a href="#${k}">${T.p[k].short}</a></li>`).join("")}</ol></nav>`;
  $("#chaps").innerHTML = `<div class="tabs scroll">${all.map((k) => `<a href="#ch${k}"${k === c ? ' aria-current="page"' : ""}><b>${k}</b> ${T.ch[k].tab}</a>`).join("")}</div>`;
  $("#top").innerHTML = c === "2" ? `<div class="hero"><div><h1>${x.title}</h1><p>${i.sub}</p>${list}</div><figure><div class="wave"></div><figcaption>${i.cap}</figcaption><p class="safe">${i.safe}</p></figure></div>` : `<div class="hero slim"><div><h1>${x.title}</h1><p>${x.sub}</p></div>${list}</div>`;
  $("#probs").innerHTML = ids.map((k, n) => card(k, n + 1)).join("");
  $("#recap").innerHTML = `<div class="rc"><div><h2>${u.recapH}</h2><ul>${(c === "2" ? T.recap.list : x.recap).map((t) => `<li>${t}</li>`).join("")}</ul></div><div>${nx ? `<h2><a href="#ch${nx}">${fill(u.nextCh, { n: nx, t: T.ch[nx].title.toLowerCase() })}</a></h2><p>${x.next}</p>` : `<h2>${u.last}</h2>`}${pv ? `<p><a href="#ch${pv}">${fill(u.prevCh, { n: pv })}</a></p>` : ""}<p class="safe">${i.safe}</p></div></div>`;
  ids.forEach(mount); const w = $(".wave"); if (w) { hero(w); const ro = new ResizeObserver(() => { if (w.dataset.w != w.clientWidth) { w.dataset.w = w.clientWidth; hero(w); } }); ro.observe(w); watch.push(ro); }
  const cur = $("[aria-current]"); cur.parentNode.scrollLeft = cur.offsetLeft - 20;
}
function route(first) { const k = location.hash.slice(1); if (!k && first !== true) return; chapter(chOf(k || "ch2")); const t = document.getElementById(k); if (t && DEF[k]) t.scrollIntoView(); else if (first !== true) scrollTo(0, 0); }
function boot(saved) { if (saved && saved.STATE) for (const k of IDS) if (saved.STATE[k]) STATE[k] = saved.STATE[k]; addEventListener("hashchange", route); route(true); }
window.claude?.hot?.snapshot?.(() => ({ STATE }));
window.claude?.hot?.ready ? window.claude.hot.ready(boot) : boot(window.claude?.hot?.data);
