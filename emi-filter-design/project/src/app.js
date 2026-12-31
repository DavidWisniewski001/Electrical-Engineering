/* Lesson engine: controls, live figure, readouts, plot, worked steps, quiz. */
const $ = (s, r = document) => r.querySelector(s);
const el = (h) => { const t = document.createElement("template"); t.innerHTML = h.trim(); return t.content.firstChild; };
const log = (lo, hi, sig = 3) => ({ to: (t) => +(lo * Math.pow(hi / lo, t)).toPrecision(sig), from: (v) => Math.log(v / lo) / Math.log(hi / lo) });
const lin = (lo, hi, step) => ({ to: (t) => +(Math.round((lo + (hi - lo) * t) / step) * step).toPrecision(8), from: (v) => (v - lo) / (hi - lo), n: Math.round((hi - lo) / step) });
const R = (key, book, scale, fmt, sym) => ({ key, book, ...scale, fmt, sym }), W = (key, book, opts) => ({ key, book, opts });
const deg = (v, unit) => +v.toFixed(2) + unit;

const DEF = [
  { id: "leakage", fn: M.leakage, ins: (t) => [R("tol", 0.05, lin(0.01, 0.2, 0.005), pct, "t"), R("C", 1.15e-6, log(1e-8, 2e-6), uf, "C"), R("V", 115, lin(24, 277, 1), volt, "V"), R("F", 60, lin(50, 400, 1), hz, "F"), R("limit", 0.005, log(1e-4, 0.01), amp, "I"), W("open", 0, [[0, t.openOpts[0]], [1, t.openOpts[1]]])],
    outs: [["ground", amp], ["iHi", amp], ["iLo", amp], ["Cmax", uf]],
    plot: (i, o, t) => { const f = (x) => M.leakage({ ...i, tol: x }).ground * 1e3, top = Math.max(f(0.2), i.limit * 1300); return { x: [0, 0.2], y: [0, top], xl: t.x, yl: t.y, xf: pct, lines: [{ f, c: "now", l: t.a }], h: [{ y: i.limit * 1e3, l: t.lim }], pts: [{ x: i.tol, y: o.ground * 1e3 }] }; } },
  { id: "switcher", fn: M.switcher, ins: () => [R("F", 60e3, log(2e4, 5e5), hz, "F"), R("ipk", 1.2, log(0.2, 20), amp, "î"), R("Vdc", 60, log(12, 400), volt, "V"), R("ton", 4e-6, log(5e-7, 2e-5), (v) => u(v, "s"), "t"), R("ratio", 10, lin(2, 20, 0.5), (v) => v + "×", "")],
    outs: [["Ron", ohm], ["C", uf], ["L", uh], ["Iavg", amp], ["f0", hz]],
    plot: (i, o, t) => { const T0 = o.T * 1e6, w = o.t * 1e6, a = i.ipk, p = [[0, a], [w, a], [w, 0], [T0 / 2, 0], [T0 / 2, a], [T0 / 2 + w, a], [T0 / 2 + w, 0], [T0, 0]]; return { x: [0, T0], y: [0, a * 1.25], xl: t.x, yl: t.y, lines: [{ p, c: "now", l: t.a, area: 1 }], h: [{ y: o.Iavg, l: t.b }] }; } },
  { id: "choke", fn: M.choke, ins: (t) => [W("core", 1, M.CORES.map((c, k) => [k, c.id])), W("real", 0, [[0, t.realOpts[0]], [1, t.realOpts[1]]]), W("stack", 1, [[1, t.stackOpts[0]], [2, t.stackOpts[1]]]), R("d", 0.0429, log(0.018, 0.09), (v) => v.toFixed(4) + " in", "Wd"), R("target", 8, log(0.5, 30), (v) => +v.toPrecision(3) + " mH", "L")],
    outs: [["need", String], ["fit", String], ["L", (v) => v.toFixed(2) + " mH"], ["Lmax", (v) => v.toFixed(2) + " mH"], ["gap", (v) => v.toFixed(2) + " in"]],
    plot: (i, o, t) => { const f = (n) => (o.AL * n * n) / 1e6, X = Math.max(o.fit, o.need, 20) * 1.2; return { x: [0, X], y: [0, f(X)], xl: t.x, yl: t.y, lines: [{ f, c: "now", l: t.a }], h: [{ y: i.target, l: t.lim }], v: [{ x: o.fit, l: t.fit }], pts: [{ x: o.turns, y: o.L }] }; } },
  { id: "tvs", fn: M.tvs, ins: () => [R("T2", 1e-3, log(2e-4, 3e-3), (v) => u(v, "s"), "τ"), R("Ipp", 100, log(5, 500), amp, "Ipp"), R("Vcl", 160, lin(20, 800, 5), volt, "Vcl"), R("Vin", 100, lin(12, 400, 1), volt, "V"), R("t1", 1e-5, log(1e-6, 1e-4), (v) => u(v, "s"), "t"), R("Vcap", 200, lin(50, 1000, 10), volt, "")],
    outs: [["rating", (v) => u(v, "J")], ["P", (v) => u(v, "W")], ["Rdyn", ohm], ["VBR", volt], ["capMin", volt]],
    plot: (i, o, t) => { const p = []; for (let k = 0; k <= 160; k++) { const x = k < 20 ? (k / 20) * i.t1 : i.t1 + ((k - 20) / 140) * (4e-3 - i.t1); p.push([x * 1e3, i.Ipp * M.surge(x, i.t1, o.tail)]); } return { x: [0, 4], y: [0, i.Ipp * 1.2], xl: t.x, yl: t.y, lines: [{ p, c: "now", l: t.a, area: 1 }], pts: [{ x: i.T2 * 1e3, y: i.Ipp / 2 }] }; } },
  { id: "pi", fn: (i) => M.piFilter({ f1: 160e3, f2: 250e3, ...i }), ins: () => [R("a2", 25, lin(0, 60, 0.5), dB, ""), R("a1", 12, lin(0, 60, 0.5), dB, ""), R("margin", 3, lin(1, 12, 0.5), dB, ""), R("R", 50, log(10, 200), ohm, "R")],
    outs: [["K1", d1], ["K2", d1], ["f0", hz], ["L", uh], ["end", uf]],
    plot: (i, o, t) => ({ x: [1e4, 1e6], log: 1, y: [0, Math.max(80, M.piLoss(1e6 / o.f0))], xl: t.x, yl: t.y, xf: hz, lines: [{ f: (x) => M.piLoss(x / o.f0), c: "now", l: t.a, at: 6e5, an: "end" }], pts: [{ x: 160e3, y: i.a1 + i.margin, l: t.m1, c: "need", left: 1 }, { x: 250e3, y: i.a2 + i.margin, l: t.m2, c: "need" }] }) },
  { id: "flyback", fn: (i) => M.flyback({ eta: 0.9, ...i }), ins: (t) => [R("limit", 2e-3, log(2e-5, 2e-2), amp, "I"), R("F", 150e3, log(5e4, 1e6), hz, "Fsw"), R("P", 100, log(5, 300), (v) => u(v, "W"), "P"), R("Vmin", 18, lin(9, 48, 0.5), volt, "V"), R("margin", 6, lin(0, 12, 0.5), dB, ""), W("shape", "triangle", Object.entries(t.shapeOpts))],
    outs: [["loss", dB], ["fc", hz], ["L", uh], ["C", uf], ["Rin", ohm], ["I1", amp]],
    plot: (i, o, t) => { const f = (x) => { const q = x / o.fc; return M.db(Math.hypot(1 - q * q, q)); }; return { x: [100, 2e6], log: 1, y: [-5, Math.max(120, f(2e6))], xl: t.x, yl: t.y, xf: hz, lines: [{ f, c: "now", l: t.a, at: 1e6, an: "end" }], pts: [{ x: i.F, y: o.loss, l: t.m1, c: "need" }] }; } },
  { id: "damping", fn: (i) => { const Rn = (i.Vin * i.Vin * 0.9) / 100; return { Rn, ...M.damping({ L: 190e-6, C: 22e-6, r: i.r, n: i.n, Rd: i.Rd, Rn }) }; }, ins: () => [R("Rd", 3, log(0.2, 30), ohm, "Rd"), R("n", 4, lin(0, 8, 0.25), (v) => v + "×", "n"), R("Vin", 18, lin(16, 32, 0.5), volt, "V"), R("r", 0.03, log(0.005, 0.3), ohm, "r")],
    outs: [["GpkdB", dB], ["Zpk", ohm], ["Rn", ohm], ["Ropt", ohm], ["Q0", (v) => v.toFixed(0)], ["Cd", uf]],
    plot: (i, o, t) => { const g = (n) => (x) => M.db(M.shuntAt(x, { L: 190e-6, C: 22e-6, r: i.r, n, Rd: i.Rd }).G); return { x: [300, 3e4], log: 1, y: [-50, 50], xl: t.x, yl: t.y, xf: hz, n: 500, lines: [{ f: g(0), c: "old", l: t.b, at: o.f0 }, { f: g(i.n), c: "now", l: t.a, at: 500 }] }; } },
  { id: "stages", fn: (i) => { const o = M.stages(i); return { ...o, Lsum: o.L1 + o.L2, Csum: o.C1 + o.C2 }; }, ins: () => [R("loss", 72, lin(30, 100, 1), dB, "α"), R("k", 3, lin(1, 6, 0.1), (v) => +v.toFixed(1) + "×", "k"), R("F", 150e3, log(5e4, 5e5), hz, "F"), R("Z", 3, log(1, 50), ohm, "Z")],
    outs: [["Lsum", uh], ["L0", uh], ["Csum", uf], ["C0", uf], ["f1", hz], ["f2", hz]],
    plot: (i, o, t) => ({ x: [300, 2e6], log: 1, y: [-160, 20], xl: t.x, yl: t.y, xf: hz, n: 300, lines: [{ f: (x) => M.db(M.chain(x, [{ L: o.L0, C: o.C0 }], i.Z)), c: "old", l: t.b, at: 1.6e6, dy: -14 }, { f: (x) => M.db(M.chain(x, [{ L: o.L1, C: o.C1 }, { L: o.L2, C: o.C2 }], i.Z)), c: "now", l: t.a, at: 6e5, an: "end" }], pts: [{ x: i.F, y: -i.loss, l: t.m1, c: "need", left: 1, dy: 22 }] }) },
];

const MM = (v) => +v.toPrecision(3);
DEF.push(
  { id: "supply", fn: M.supply, ins: () => [R("div", 2.5, lin(1, 5, 0.1), (v) => String(+v.toFixed(1)), ""), R("R", 2, log(0.5, 10), ohm, "R"), R("L", 2 / (M.TAU * 1800), log(2e-5, 2e-3), uh, "L")],
    outs: [["peak", ohm], ["C", uf], ["fx", hz], ["fr", hz]],
    plot: (i, o, t) => { const f = (k) => (x) => M.supplyZ(x, { L: i.L, C: o.C, R: i.R })[k]; return { x: [20, 1e5], log: 1, y: [0, i.R * 3], xl: t.x, yl: t.y, xf: hz, lines: [{ f: f("bare"), c: "old", l: t.b, at: o.fx * 1.7, an: "end" }, { f: f("fixed"), c: "now", l: t.a, at: o.fr * 0.55, dy: 12 }], h: [{ y: i.R, l: t.lim }] }; } },
  { id: "rectifier", fn: M.rectifier, ins: () => [R("C", 1e-3, log(1e-4, 5e-3), uf, "C"), R("RL", 22, log(10, 200), ohm, "RL"), R("Rs", 1, log(0.2, 5), ohm, "Rs"), R("V", 120, lin(90, 265, 1), volt, "V"), R("F", 60, lin(50, 400, 1), hz, "F")],
    outs: [["Ipk", amp], ["Irms", amp], ["crest", (v) => v.toFixed(2)], ["ripple", volt], ["pf", (v) => v.toFixed(2)]],
    plot: (i, o, t) => ({ x: [0, 180], y: [0, Math.max(30, o.Ipk * 1.1)], xl: t.x, yl: t.y, lines: [{ p: o.wave.filter((_, k) => k % 4 === 0).map(([a, b]) => [(a * 180) / Math.PI, b]), c: "now", l: t.a, area: 1, tag: [o.B * 57.3, o.Ipk * 0.6] }], h: [{ y: o.Irms, l: t.lim }], pts: [{ x: (o.peakAt * 180) / Math.PI, y: o.Ipk }] }) },
  { id: "spectrum", fn: M.spectrum, ins: () => [R("tr", 4e-7, log(1e-8, 2e-6), (v) => u(v, "s"), "τ"), R("a", 4e-6, log(5e-7, 2e-5), (v) => u(v, "s"), "a"), R("I", 1.2, log(0.1, 20), amp, "I"), R("f", 120e3, log(2e4, 1e6), hz, "f")],
    outs: [["at10", (v) => d1(v) + " dBµA"], ["h1", (v) => d1(v) + " dBµA"], ["F1", hz], ["F2", hz]],
    plot: (i, o, t) => ({ x: [2e4, 5e7], log: 1, y: [20, 140], xl: t.x, yl: t.y, xf: hz, lines: [{ f: (x) => M.db(M.envelope(x, o.q) / 1e-6), c: "now", l: t.a, at: o.F1 * 1.4 }], pts: [{ x: 1e7, y: o.at10, l: t.m1, c: "need" }], bars: Array.from({ length: 60 }, (_, k) => [(k + 1) * i.f, M.db(Math.max(M.harmonic(k + 1, o.q), 1e-6) / 1e-6)]) }) },
  { id: "foil", fn: M.foil, ins: (t) => [W("ext", 0, [[0, t.extOpts[0]], [1, t.extOpts[1]]]), R("lead", 0, lin(0, 3, 0.1), (v) => +v.toFixed(1) + " in", ""), R("len", 100, log(10, 300), (v) => MM(v) + " ft", ""), R("w", 0.5, lin(0.25, 3, 0.05), (v) => +v.toFixed(2) + " in", ""), R("t", 0.00023, log(1e-4, 1e-3), (v) => +v.toPrecision(3) + " in", "")],
    outs: [["ESR", ohm], ["ESL", uh], ["SRF", hz], ["C", uf]],
    plot: (i, o, t) => ({ x: [1e3, 5e7], log: 1, y: [-60, 100], xl: t.x, yl: t.y, xf: hz, n: 400, lines: [{ f: (x) => M.db(1 / (M.TAU * x * o.C)), c: "old", l: t.b, at: 2e6, dy: -14 }, { f: (x) => M.db(M.capZ(x, o)), c: "now", l: t.a, at: 8e6, an: "end" }] }) },
  { id: "inductor", fn: M.inductor, ins: () => [W("wire", 23, [24, 23, 22, 21, 20].map((g) => [g, "No. " + g])), R("L", 0.8, log(0.05, 5), (v) => MM(v) + " mH", "L"), R("AL", 51, log(20, 300), (v) => String(MM(v)), "AL"), R("I", 1, log(0.2, 3), amp, "I")],
    outs: [["N", String], ["fill", pct], ["area", cmil], ["dens", (v) => cmil(v)]],
    plot: (i, o, t) => { const f = (n) => (M.WIRE[i.wire].ins * n) / 400, X = Math.max(200, o.N * 1.25); return { x: [0, X], y: [0, Math.max(400, f(X))], xl: t.x, yl: t.y, lines: [{ f, c: "now", l: t.a }], h: [{ y: 293.8, l: t.lim }], pts: [{ x: o.N, y: f(o.N) }] }; } },
  { id: "strands", fn: M.strands, ins: () => [R("gauge", 20, lin(14, 30, 1), String, ""), R("F", 30e3, log(1e3, 1e6), hz, "F"), R("I", 10, log(1, 30), amp, "I"), R("dens", 500, lin(200, 1000, 50), String, "")],
    outs: [["n", String], ["dMax", (v) => v.toFixed(3) + " in"], ["d", (v) => v.toFixed(3) + " in"], ["Rsolid", (v) => v.toFixed(2)], ["Rstrand", (v) => v.toFixed(2)]],
    plot: (i, o, t) => { const f = (k) => (x) => M.strands({ ...i, F: x })[k]; return { x: [1e3, 1e6], log: 1, y: [0, Math.max(8, f("Rsolid")(1e6))], xl: t.x, yl: t.y, xf: hz, lines: [{ f: f("Rstrand"), c: "old", l: t.b, at: 1.2e5, dy: 20 }, { f: f("Rsolid"), c: "now", l: t.a, at: 2.5e5, an: "end" }], pts: [{ x: i.F, y: o.Rsolid }] }; } },
  { id: "transformer", fn: (i) => M.transformer({ f1: 600, ...i }), ins: (t) => [R("need", 60, lin(20, 100, 1), dB, ""), R("f", 20e3, log(5e3, 1e5), hz, "f"), R("d1", 6, lin(0, 20, 0.5), dB, ""), R("A", 1.993, lin(1.2, 2.2, 0.01), (v) => v.toFixed(2), "A"), W("el", 4, [[2, t.elOpts[2]], [4, t.elOpts[4]]])],
    outs: [["got", dB], ["short", dB], ["fc", hz]],
    plot: (i, o, t) => { const g = (x) => i.d1 + 10 * i.A * Math.log10(Math.max(x, 600) / 600); return { x: [600, 1e5], log: 1, y: [0, 120], xl: t.x, yl: t.y, xf: hz, lines: [{ f: g, c: "old", l: t.b, at: 1600, dy: 12, an2: 1 }, { f: (x) => g(x) + (o.none ? 0 : Math.max(0, 6 * i.el * Math.log2(x / o.fc))), c: "now", l: t.a, at: Math.min(8e4, i.f * 1.7), an: "end" }], pts: [{ x: i.f, y: i.need, l: t.m1, c: "need" }] }; } },
  { id: "cmTrade", fn: M.cmTrade, ins: () => [R("Cmax", 2e-8, log(1e-9, 1e-6), mf, "Cmax"), R("F0", 1e4, log(1e3, 1e5), hz, "F0"), R("R", 50, log(10, 200), ohm, "R")],
    outs: [["m", (v) => v.toFixed(2)], ["Luse", uh], ["Cuse", mf], ["Z", ohm]],
    plot: (i, o, t) => { const f = (x) => M.cmTrade({ ...i, Cmax: x }).Luse * 1e3, top = f(5e-9); return { x: [1e-9, 1e-6], log: 1, y: [0, Math.max(top, o.Luse * 1200)], xl: t.x, yl: t.y, xf: mf, lines: [{ f, c: "now", l: t.a, at: 9e-9 }], pts: [{ x: i.Cmax, y: o.Luse * 1e3 }] }; } },
  { id: "doubleL", fn: (i) => M.doubleL({ F: 80e3, ...i }), ins: (t) => [R("Rline", 50, log(1, 100), ohm, ""), W("on", 0, [[0, t.onOpts[0]], [1, t.onOpts[1]]]), R("fs", 17e3, log(5e3, 1e5), hz, "fs"), R("loss", 60, lin(30, 90, 1), dB, ""), R("R", 50, log(5, 200), ohm, "R")],
    outs: [["rise", (v) => (Math.abs(v) < 0.05 ? 0 : v).toFixed(1) + " dB"], ["got", dB], ["f0", hz], ["L", uh], ["C", mf]],
    plot: (i, o, t) => ({ x: [2e3, 3e5], log: 1, y: [-100, 20], xl: t.x, yl: t.y, xf: hz, n: 300, lines: [{ f: (x) => M.llGain(x, { ...o.p, on: 0, Rline: 50 }), c: "old", l: t.b, at: 5e4, dy: -10 }, { f: (x) => M.llGain(x, o.p), c: "now", l: t.a, at: 4e4, an: "end" }], pts: [{ x: 80e3, y: -i.loss, l: t.m1, c: "need", left: 1, dy: 22 }] }) },
  { id: "butter", fn: M.butter, ins: (t) => [W("scaled", 0, [[0, t.scaledOpts[0]], [1, t.scaledOpts[1]]]), R("RL", 50, log(1, 5000), ohm, "RL"), R("RS", 50, log(1, 1000), ohm, "RS"), R("f0", 1000, log(100, 1e5), hz, ""), R("R", 50, log(10, 600), ohm, "R")],
    outs: [["f", hz], ["Q", (v) => v.toFixed(3)], ["peak", dB], ["L", uh], ["C", uf]],
    plot: (i, o, t) => ({ x: [i.f0 / 30, i.f0 * 30], log: 1, y: [-60, 20], xl: t.x, yl: t.y, xf: hz, n: 300, lines: [{ f: (x) => M.db(0.5) - 10 * Math.log10(1 + (x / i.f0) ** 4), c: "old", l: t.b, at: i.f0 * 2.6, an: "end", dy2: 1 }, { f: (x) => M.butterH(x, o), c: "now", l: t.a, at: i.f0 * 3.4 }] }) },
  { id: "ground", fn: M.ground, ins: (t) => [R("len", 6, lin(0, 24, 0.5), (v) => (v ? v + " in" : "bolted"), ""), R("f", 1.5e6, log(1e5, 3e7), hz, "f"), W("est", "book", Object.entries(t.estOpts)), R("Cy", 2.2e-8, log(1e-9, 1e-7), mf, "C"), R("L", 1.8e-3, log(1e-4, 1e-2), uh, "L")],
    outs: [["got", dB], ["ideal", dB], ["Lg", uh], ["fr", (v) => (Number.isFinite(v) ? hz(v) : "any")]],
    plot: (i, o, t) => ({ x: [1e4, 3e7], log: 1, y: [0, 140], xl: t.x, yl: t.y, xf: hz, n: 400, lines: [{ f: (x) => M.cmLoss(x, { ...o.p, Lg: 0 }), c: "old", l: t.b, at: 1.6e7, an: "end" }, { f: (x) => M.cmLoss(x, o.p), c: "now", l: t.a, at: 2.2e6, dy: 26 }], pts: [{ x: i.f, y: o.got }] }) },
  { id: "volume", fn: M.volume, ins: (t) => [W("whole", 0, [[0, t.wholeOpts[0]], [1, t.wholeOpts[1]]]), R("Ip", 5, log(1, 30), amp, "I"), R("L", 250e-6, log(2e-5, 2e-3), uh, "L"), R("n", 6, lin(1, 8, 1), String, ""), W("core", "power", Object.entries(t.coreOpts))],
    outs: [["box", cm3], ["cores", cm3], ["kg", (v) => v.toFixed(2) + " kg"], ["Ap", (v) => v.toFixed(3)], ["E", (v) => u(v, "J")]],
    plot: (i, o, t) => { const X = Math.max(10, i.Ip * 1.4), f = (x) => M.volume({ ...i, Ip: x }).box; return { x: [0, X], y: [0, f(X)], xl: t.x, yl: t.y, lines: [{ f, c: "now", l: t.a }], pts: [{ x: i.Ip, y: o.box }] }; } },
);
/* Reading order, grouped for the contents list. */
const GROUPS = T.ui.groups.map((g, k) => [g, [["leakage", "supply", "rectifier", "switcher", "spectrum"], ["foil", "inductor", "strands", "choke", "transformer", "tvs"], ["cmTrade", "pi", "doubleL", "butter", "flyback", "damping", "stages"], ["ground", "volume"]][k]]);
const ORDER = GROUPS.flatMap(([, l]) => l);
DEF.sort((a, b) => ORDER.indexOf(a.id) - ORDER.indexOf(b.id));

function drawPlot(svg, o) {
  const w = Math.max(260, svg.clientWidth), h = 250, m = { l: 46, r: 14, t: 26, b: 40 }, X0 = o.x[0], X1 = o.x[1];
  const nice = (span, n) => { const s = 10 ** Math.floor(Math.log10(span / n)), q = span / n / s; return (q < 1.5 ? 1 : q < 3.5 ? 2 : q < 7.5 ? 5 : 10) * s; };
  const ys = nice(o.y[1] - o.y[0], 5), y0 = Math.floor(o.y[0] / ys + 1e-9) * ys, y1 = Math.ceil(o.y[1] / ys - 1e-9) * ys;
  const x = (v) => m.l + (w - m.l - m.r) * (o.log ? Math.log(v / X0) / Math.log(X1 / X0) : (v - X0) / (X1 - X0)), y = (v) => h - m.b - (h - m.t - m.b) * ((v - y0) / (y1 - y0));
  const cy = (v) => Math.min(h - m.b, Math.max(m.t, y(v)));
  const cid = "clip-" + ++uid;
  let s = `<clipPath id="${cid}"><rect x="${m.l}" y="${m.t - 2}" width="${w - m.l - m.r}" height="${h - m.t - m.b + 4}"/></clipPath>`;
  for (let v = y0; v <= y1 + ys / 2; v += ys) s += `<path class="grid${Math.abs(v) < ys / 1e6 ? " zero" : ""}" d="M${m.l} ${y(v).toFixed(1)}H${w - m.r}"/><text class="ax" x="${m.l - 7}" y="${(y(v) + 4).toFixed(1)}" text-anchor="end">${String(+v.toPrecision(4)).replace("-", "−")}</text>`;
  const xt = []; if (o.log) { for (let d = Math.ceil(Math.log10(X0) - 1e-9); 10 ** d <= X1 * 1.0001; d++) xt.push(10 ** d); } else { const st = nice(X1 - X0, w < 420 ? 4 : 6); for (let v = 0; v <= X1 + st / 1e3; v += st) xt.push(v); }
  for (const v of xt) s += `<path class="tick" d="M${x(v).toFixed(1)} ${h - m.b}v5"/><text class="ax" x="${x(v).toFixed(1)}" y="${h - m.b + 18}" text-anchor="${x(v) > w - m.r - 12 ? "end" : "middle"}">${(o.xf || ((q) => +q.toPrecision(3)))(v)}</text>`;
  s += `<text class="axn" x="${m.l - 40}" y="13">${o.yl}</text><text class="axn" x="${w - m.r}" y="${h - 5}" text-anchor="end">${o.xl}</text>`;
  const lab = (px, py, t, c, a) => { const need = t.length * 6.8; let an = a || (px + need > w - m.r ? "end" : "start"); if (an === "end" && px - need < m.l) { an = "start"; px = m.l + 4; } s += `<text class="lb ${c}" x="${px.toFixed(1)}" y="${Math.min(h - m.b - 5, Math.max(m.t + 11, py)).toFixed(1)}" text-anchor="${an}">${t}</text>`; };
  for (const q of o.h || []) { s += `<path class="lim" d="M${m.l} ${cy(q.y).toFixed(1)}H${w - m.r}"/>`; lab(w - m.r - 2, cy(q.y) - 6, q.l, "need", "end"); }
  for (const q of o.v || []) { s += `<path class="lim" d="M${x(q.x).toFixed(1)} ${m.t}V${h - m.b}"/>`; lab(x(q.x) - 6, h - m.b - 8, q.l, "need", "end"); }
  for (const [bx, by] of o.bars || []) if (bx <= X1 && by > y0) s += `<path class="bar1" d="M${x(bx).toFixed(1)} ${y(y0)}V${cy(by).toFixed(1)}"/>`;
  for (const l of o.lines) {
    const N = o.n || 160, p = l.p || Array.from({ length: N + 1 }, (_, k) => { const v = o.log ? X0 * (X1 / X0) ** (k / N) : X0 + ((X1 - X0) * k) / N; return [v, l.f(v)]; });
    const d = "M" + p.map(([a, b]) => x(a).toFixed(1) + " " + Math.min(2000, Math.max(-2000, y(b))).toFixed(1)).join("L");
    if (l.area) s += `<path class="area" clip-path="url(#${cid})" d="${d}L${x(p[p.length - 1][0]).toFixed(1)} ${y(0)}L${x(p[0][0]).toFixed(1)} ${y(0)}Z"/>`;
    s += `<path class="ln ${l.c}" clip-path="url(#${cid})" d="${d}"/>`;
    if (l.at) { const a = Math.min(X1, Math.max(X0, l.at)); l.an ? lab(x(a) - 10, cy(l.f(a)) + 2, l.l, l.c, l.an) : lab(x(a) + 8, cy(l.f(a)) - (l.dy ? -l.dy : l.c === "old" ? -4 : 9), l.l, l.c); }
    else if (l.tag) lab(x(l.tag[0]) - 4, cy(l.tag[1]), l.l, l.c);
    else if (l.p) lab(x(l.p[1][0]) + 8, cy(l.p[1][1]) + 2, l.l, l.c);
    else { const a = o.log ? Math.sqrt(X0 * X1) : X0 + (X1 - X0) * 0.4; lab(x(a) - 8, cy(l.f(a)) - 8, l.l, l.c, "end"); }
  }
  (o.pts || []).forEach((q) => { s += `<circle class="pt ${q.c || "now"}" cx="${x(q.x).toFixed(1)}" cy="${cy(q.y).toFixed(1)}" r="5"/>`; if (q.l) q.left ? lab(x(q.x) - 10, cy(q.y) - 4 + (q.dy || 0), q.l, "need", "end") : lab(x(q.x) + 10, cy(q.y) + 5, q.l, "need"); });
  svg.setAttribute("viewBox", `0 0 ${w} ${h}`); svg.setAttribute("height", h); svg.innerHTML = s;
}

const STATE = {}, VIEWS = {};
function quiz(box, q, opts, ans, why) {
  box.append(el(`<p class="ask">${q}</p>`));
  const row = el(`<div class="opts"></div>`), say = el(`<p class="say" aria-live="polite"></p>`);
  opts.forEach((o, k) => { const b = el(`<button type="button">${o}</button>`); b.onclick = () => { row.querySelectorAll("button").forEach((x) => (x.className = "")); b.className = k === ans ? "right" : "wrong"; b.setAttribute("aria-pressed", "true"); say.innerHTML = `<b>${k === ans ? "Yes." : "Not quite."}</b> ${Array.isArray(why) ? why[k] : why}`; }; row.append(b); });
  box.append(row, say);
}

function build(def) {
  const t = T.p[def.id], U = T.ui, sec = $("#" + def.id + " .wrap"), ins = def.ins(t), book = Object.fromEntries(ins.map((i) => [i.key, i.book]));
  const cur = (STATE[def.id] = { ...book, ...(STATE[def.id] || {}) }), B = def.fn(book);
  sec.innerHTML = `<header><h2>${t.h}</h2><p class="ref">${t.ref}</p></header><div class="intro"><p class="lead">${t.problem}</p><div class="card pre"><h3>${U.predict}</h3></div></div>
  <div class="lab"><div class="fig iso"></div><div class="side"><div class="ctl"></div><button type="button" class="reset">${U.reset}</button></div><p class="cause" aria-live="polite">${U.idle}</p><dl class="outs"></dl></div>
  <div class="two"><div class="why"><h3>${U.theory}</h3>${t.theory}</div><div class="calc"><h3>${U.work}</h3><ol class="steps"></ol><svg class="plot" role="img" aria-label="${t.plot.y} against ${t.plot.x.toLowerCase()}"></svg>${t.after ? `<p class="small">${t.after}</p>` : ""}</div></div>
  ${t.warn ? `<p class="warn">${t.warn}</p>` : ""}${t.note ? `<div class="note"><h3>${t.noteH || U.note}</h3>${t.note}</div>` : ""}<div class="card chk"><h3>${U.check}</h3></div>`;
  quiz($(".pre", sec), t.ask, t.opts, t.ans, t.why); quiz($(".chk", sec), t.q, t.qo, t.qa, t.qw);
  const ctl = $(".ctl", sec), outs = $(".outs", sec), fig = $(".fig", sec), svg = $(".plot", sec), cause = $(".cause", sec), sync = [];
  let from = null, active = null, raf = 0, near = false;
  const change = (key, v) => { if (active !== key) { active = key; from = { v: cur[key], o: def.fn(cur) }; } cur[key] = v; if (!raf) raf = requestAnimationFrame(() => { raf = 0; paint(); tell(); }); };
  for (const n of ins) {
    const id = def.id + "-" + n.key, name = t.inputs[n.key];
    if (n.opts) {
      const f = el(`<fieldset><legend>${name}</legend><div class="seg">${n.opts.map(([v, l]) => `<label><input type="radio" name="${id}" id="${id}-${v}" value="${v}"><span>${l}</span></label>`).join("")}</div></fieldset>`);
      f.addEventListener("change", (e) => change(n.key, n.opts[[...f.querySelectorAll("input")].indexOf(e.target)][0]));
      sync.push(() => f.querySelectorAll("input").forEach((e, k) => (e.checked = n.opts[k][0] === cur[n.key]))); ctl.append(f);
    } else {
      const N = n.n || 200, f = el(`<div class="rng"><label for="${id}">${name}</label><output for="${id}"></output><div class="track"><i></i><input type="range" id="${id}" min="0" max="${N}" step="1"></div></div>`), r = $("input", f), out = $("output", f);
      $("i", f).style.left = `calc(11px + (100% - 22px) * ${n.from(n.book).toFixed(4)})`;
      r.addEventListener("input", () => { const near = Math.abs(r.value / N - n.from(n.book)) < 0.5 / N; change(n.key, near ? n.book : n.to(r.value / N)); });
      sync.push(() => { const p = Math.round(n.from(cur[n.key]) * N); if (+r.value !== p && document.activeElement !== r) r.value = p; const s = n.fmt(cur[n.key]); out.textContent = s; r.setAttribute("aria-valuetext", s); f.classList.toggle("moved", cur[n.key] !== n.book); });
      ctl.append(f);
    }
  }
  const cells = def.outs.map(([k, f]) => { const c = el(`<div><dt>${t.outs[k]}</dt><dd></dd><dd class="bk"></dd></div>`); outs.append(c); return { k, f, dd: $("dd", c), bk: $(".bk", c), c }; });
  const dir = (a, b) => (!Number.isFinite(a) || !Number.isFinite(b) ? (Object.is(a, b) ? 0 : 1) : Math.abs(a - b) <= Math.abs(b) * 1e-6 + 1e-15 ? 0 : a > b ? 1 : -1);
  function tell() {
    if (!active) return;
    const o = def.fn(cur), n = ins.find((i) => i.key === active), g = { 1: [], "-1": [], 0: [] };
    for (const c of cells) g[dir(o[c.k], from.o[c.k])].push(t.outs[c.k].replace(/^[A-Z](?=[a-z])/, (m) => m.toLowerCase()));
    const list = (a) => (a.length < 2 ? a.join("") : a.slice(0, -1).join(", ") + " and " + a[a.length - 1]);
    const d = n.opts ? U.changed : { 1: U.up, "-1": U.down, 0: U.changed }[dir(cur[active], from.v)];
    const bits = []; if (g[1].length) bits.push(`${list(g[1])} <b>${U.up}</b>`); if (g[-1].length) bits.push(`${list(g[-1])} <b>${U.down}</b>`);
    cause.innerHTML = `<b>${t.inputs[active]} ${d}</b>${bits.length ? ", so " + bits.join(", ") : ""}. ${g[0].length ? `<span>${U.same} ${list(g[0])}.</span>` : ""}`;
  }
  function paint() {
    const o = def.fn(cur); sync.forEach((f) => f());
    for (const c of cells) { c.dd.textContent = c.f(o[c.k]); const d = dir(o[c.k], B[c.k]); c.bk.textContent = d ? (d > 0 ? "▲ " : "▼ ") + U.book + " " + c.f(B[c.k]) : ""; c.c.className = d ? "off" : ""; }
    if (near) fig.innerHTML = SCENES[def.id](cur, o, B);
    $(".steps", sec).innerHTML = t.steps(cur, o).map(([a, b]) => `<li><span>${a}</span><div>${b}</div></li>`).join("");
    drawPlot(svg, def.plot(cur, o, t.plot));
  }
  $(".reset", sec).onclick = () => { Object.assign(cur, book); active = null; document.activeElement?.blur?.(); paint(); cause.textContent = U.back; };
  /* the plot goes under the shorter column */
  paint(); const why = $(".why", sec), calc = $(".calc", sec); if (why.offsetHeight < calc.offsetHeight - 250) why.append(svg);
  new IntersectionObserver((e, io) => { if (e.some((x) => x.isIntersecting)) { near = true; io.disconnect(); paint(); } }, { rootMargin: "900px" }).observe(fig);
  VIEWS[def.id] = { paint, show() { near = true; paint(); }, plot: () => drawPlot(svg, def.plot(cur, def.fn(cur), t.plot)) };
  paint();
}

function start(saved) {
  for (const d of DEF) if (saved && saved[d.id]) STATE[d.id] = saved[d.id];
  $(".tabs").innerHTML = DEF.map((d) => `<a href="#${d.id}">${T.p[d.id].nav}</a>`).join("");
  $(".toc").innerHTML = GROUPS.map(([g, l]) => `<div><h2>${g}</h2><ul>${l.map((id) => `<li><a href="#${id}">${T.p[id].nav}</a></li>`).join("")}</ul></div>`).join("");
  DEF.forEach(build);
  let w = innerWidth; addEventListener("resize", () => { if (innerWidth !== w) { w = innerWidth; Object.values(VIEWS).forEach((v) => v.plot()); } });
  const seen = new IntersectionObserver((es) => { for (const e of es) if (e.isIntersecting) document.querySelectorAll(".tabs a").forEach((a) => { const on = a.hash === "#" + e.target.id; if (on !== a.hasAttribute("aria-current")) { on ? a.setAttribute("aria-current", "true") : a.removeAttribute("aria-current"); if (on) { const n = a.parentNode; n.scrollLeft = a.offsetLeft - n.clientWidth / 2 + a.clientWidth / 2; } } }); }, { rootMargin: "-30% 0px -65% 0px" });
  document.querySelectorAll("section.prob").forEach((s) => seen.observe(s));
  window.claude?.hot?.snapshot?.(() => STATE);
}
window.claude?.hot?.ready ? window.claude.hot.ready(start) : start(window.claude?.hot?.data);
