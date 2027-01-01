import { STR } from "./text.mjs"; import { makeBench } from "./bench.mjs"; import { makeGauge } from "./gauge.mjs"; import * as M from "./model.mjs"; import * as F from "./shapes.mjs"; import * as k from "../kit/iso-kit.mjs"; import * as G from "../kit/lathe.mjs";
const T = STR.en, U = T.ui, g_ = T.g, bench = makeBench(k, G), gauge = makeGauge(k, G), VIN = .1, RAIL = 13;
const sig = (v, n = 3) => { if (!isFinite(v)) return "∞"; if (v === 0) return "0"; const s = Math.abs(v) >= 10 ** n ? String(Math.round(v)) : String(Number(v.toPrecision(n))); return s.replace(/^(-?\d+)(\d{3})$/, (m, a, b) => (Math.abs(v) >= 1e4 ? a.replace(/\B(?=(\d{3})+$)/g, "\u202f") + "\u202f" + b : m)).replace("-", "−"); };
const eng = (v, u) => { if (!isFinite(v)) return "∞"; const e = Math.max(-4, Math.min(3, Math.floor(Math.log10(Math.abs(v) * 1.0005) / 3))); return sig(v / 1000 ** e) + "\u00a0" + ["p", "n", "µ", "m", "", "k", "M", "G"][e + 4] + u; };
const hz = (w) => eng(w / TAU, "Hz"), ohm = (v) => eng(v, "Ω"), far = (v) => eng(v, "F"), num = (v) => sig(v), rad = (v) => sig(v) + "\u00a0rad/s";
const times = (v) => sig(v) + "×", pct = (v) => (v > 0 ? "+" : "") + sig(v, 3) + "%";
const qf = (q) => (q < 0 || !isFinite(q) ? U.oscShort : sig(q));
const Rp = (value, n) => ({ kind: "R", value, label: `${n} ${ohm(value)}` }), Cp = (value, n) => ({ kind: "C", value, label: `${n} ${far(value)}` });
const sub = (n) => n.replace(/^([RCr])(.)/, (_, a, b) => a + "₁₂₃₄₅₆".charAt("123456".indexOf(b)));
const L = T.labels, w_ = "ω<sub>p</sub>", q_ = "Q<sub>p</sub>";
const log = (id, sym, min, max, unit) => ({ id, sym, min, max, log: true, unit }), lin = (id, sym, min, max, step, unit) => ({ id, sym, min, max, step, unit }), pick = (id, vals) => ({ id, vals });
const tone = (min, max) => ({ id: "tone", sym: U.toneSym, min, max, log: true, unit: "Hz" });
const o = (label, val, f) => ({ label, val, f }), qOut = (q) => o(L.Q, q, qf);
const skParts = (R1, R3, C2, C4, K) => ({ s1: Rp(R1, "R₁"), s3: Rp(R3, "R₃"), s2: Cp(C2, "C₂"), s4: Cp(C4, "C₄"), ...(K === 1 ? { rb: { kind: "link" } } : { ra: Rp(1e4, "Ra"), rb: Rp((K - 1) * 1e4, "Rb") }) });
const all = (p) => Object.fromEntries(Object.entries(p).map(([n, v]) => [n, n[0] === "C" ? Cp(v, sub(n)) : Rp(v, sub(n))]));

// ---- Chapter 3: the limit gauge
const dB = (v) => (Math.abs(v) < .005 ? "0" : v > 239 ? "> 200" : sig(v, v >= 100 ? 4 : 3)) + "\u00a0dB", yes = (v) => (v ? g_.yes : g_.no), hzf = (f) => eng(f, "Hz"), rds = (f) => sig(f) + "\u00a0rad/s", sec = (t) => eng(t, "s"), Fr = (min, max, name = "fs", sym = "f") => ({ ...log(name, sym, min, max, "Hz") });
const chk = (min, max, unit = "Hz") => ({ ...tone(min, max), unit, name: "chk" });
const ladder = (x0, x1, f, list) => { const u = (v) => Math.log(v / x0) / Math.log(x1 / x0), t = []; if (list) return list.map((v) => ({ u: u(v), text: f(v) })); for (let e = Math.floor(Math.log10(x0)); 10 ** e <= x1; e++) for (let m = 1; m < 10; m++) { const v = m * 10 ** e; if (v >= x0 * .999 && v <= x1 * 1.001) t.push({ u: u(v), text: m === 1 ? f(v) : "" }); } return t; };
const rackText = (n) => { const p = Math.floor(n / 2), a = []; if (p) a.push(`${p} ${p > 1 ? g_.pairs : g_.pair}`); if (n % 2) a.push(g_.single); return `${g_.order} ${n}: ${a.join(", ")}`; };
// Lay a filter against its limits. pass and stop are lists of [from, to] in the axis unit.
function onGauge(c, s, { h2, pass, stop, Ap, As, n, fmt = hzf, plate }) {
  const [x0, x1] = c.x, ls = (f) => F.loss(h2(f)), lim = Ap === 3 ? 3.0103 : Ap, u = (f) => Math.max(0, Math.min(1, Math.log(f / x0) / Math.log(x1 / x0))), inn = (z, f) => z.some(([a, b]) => f >= a * .9999 && f <= b * 1.0001), v = (d) => 1 - d / c.depth;
  const fails = (f) => (inn(pass, f) && ls(f) > lim + .002) || (inn(stop, f) && ls(f) < As - .002);
  let ok = true; for (const z of [...pass, ...stop]) for (let i = 0; i <= 160; i++) if (fails(z[0] * (z[1] / z[0]) ** (i / 160))) ok = false;
  const zones = [...pass.map(([a, b]) => ({ x0: u(a), x1: u(b), y0: 0, y1: v(lim), text: g_.tooLow })), ...stop.map(([a, b]) => ({ x0: u(a), x1: u(b), y0: v(As), y1: 1, text: g_.tooHigh }))];
  const beads = Array.from({ length: gauge.N }, (_, i) => { const f = x0 * (x1 / x0) ** (i / (gauge.N - 1)); return { v: v(ls(f)), bad: fails(f) }; });
  return { ok, ls, r: { Q: 1, g: (f) => Math.sqrt(h2(f)), pass, stop, lim, As }, spec: { beads, zones, mark: { u: u(s.tone), v: v(ls(s.tone)) }, ticks: ladder(x0, x1, fmt, c.ticks), n, rackText: rackText(n), ...plate } };
}
const pegs = (t, n, Ap) => ({ poles: F.poles(t, n, Ap), curve: F.poleCurve(t, n, Ap), poleText: g_.polesT });
const eta_ = (s) => (10 ** (s.As / 10) - 1) / F.ripple2(s.Ap);
const etaStep = (s) => `η = (10<sup>${sig(s.As / 10)}</sup> − 1) / ${sig(F.ripple2(s.Ap))} = <b>${eta_(s) > 1e5 ? sig(eta_(s) / 10 ** Math.floor(Math.log10(eta_(s)))) + " × 10<sup>" + Math.floor(Math.log10(eta_(s))) + "</sup>" : sig(eta_(s))}</b>`;
const nStep = (fam, s, ws) => { const raw = F.orderFor(fam, s.Ap, s.As, ws); return `n ≥ ${fam === "mfm" ? `log η / (2 log ${sig(ws)})` : fam === "ell" ? `${sig(F.orderEllipticBook(s.Ap, s.As, ws))} by Eq. 3.60` : `cosh<sup>−1</sup>√η / cosh<sup>−1</sup>${sig(ws)}`}${fam === "ell" ? "" : ` = ${sig(raw)}`}, so take <b>${F.roundUp(raw)}</b>`; };
const verdict = (d) => o(L.ok, d.ok ? 1 : 0, yes);
const zoomLow = (from, edge) => (s) => ({ x: [from, edge * 1.2], top: s.Ap });

const CFG = {
  "scale-it": { bk: U.fixed, x: [10, 5e3], y: [-50, 35], book: { fpt: 1e3 / TAU, a: 1e3, tone: 150 },
    ctl: [log("a", "a", 10, 1e6, ""), log("fpt", "fₚ", 20, 2e3, "Hz"), tone(10, 5e3)],
    run(s) { const b = s.fpt * TAU / .5, C = 2 / (b * s.a), r = M.skLow({ R1: s.a, R3: s.a, C2: C, C4: C, K: 2.9 });
      return { r, spec: { board: "sk", tap: "out", parts: { s1: Rp(s.a, "R₁"), s3: Rp(s.a, "R₂"), s2: Cp(C, "C₁"), s4: Cp(C, "C₂"), ra: Rp(1e4, "Ra"), rb: Rp(1.9e4, "Rb") } }, outs: [o(L.fp, r.wp, hz), qOut(r.Q), o(L.b, b, num), o(L.cap, C, far)],
        steps: [`b = ${sig(s.fpt * TAU)} / 0.5 = <b>${sig(b)}</b>`, `Frequency scaling: C = 2 F / ${sig(b)} = ${eng(2 / b, "F")}, with 1 Ω resistors`, `Impedance scaling: R = ${sig(s.a)} × 1 Ω = <b>${ohm(s.a)}</b>`, `C = ${eng(2 / b, "F")} / ${sig(s.a)} = <b>${far(C)}</b>`, `Check: 1 / RC = <b>${rad(r.wp)}</b>`] }; } },
  "how-many-sections": { fig: "gauge", depth: 140, x: [1e3, 3e5], y: [-140, 10], zoom: zoomLow(1e3, 1e4), book: { n: 5, Ap: 3, As: 100, fs: 1e5, tone: 2e4 },
    ctl: [lin("n", "n", 1, 12, 1, ""), lin("Ap", "Aₚ", .1, 3, .1, "dB"), lin("As", "Aₛ", 20, 120, 1, "dB"), Fr(1.5e4, 2.5e5, "fs", "fₛ"), chk(1e3, 3e5)],
    run(s) { const c = CFG["how-many-sections"], ws = s.fs / 1e4, h = F.shape("mfm", s.n, s.Ap), d = onGauge(c, s, { h2: (f) => h(f / 1e4), pass: [[c.x[0], 1e4]], stop: [[s.fs, c.x[1]]], Ap: s.Ap, As: s.As, n: s.n, plate: pegs("mfm", s.n, s.Ap) }), raw = F.orderFor("mfm", s.Ap, s.As, ws);
      return { r: d.r, spec: d.spec, outs: [verdict(d), o(L.lossS, d.ls(s.fs), dB), o(L.need, F.roundUp(raw), num), o(L.exact, raw, num)],
        steps: [`Ω<sub>s</sub> = ${hzf(s.fs)} / 10 kHz = <b>${sig(ws)}</b>`, `ε² = <b>${sig(F.ripple2(s.Ap))}</b>`, etaStep(s), nStep("mfm", s, ws), `With n = ${s.n}, loss at ${hzf(s.fs)} = 10 log(1 + ε² × ${sig(ws)}<sup>${2 * s.n}</sup>) = <b>${dB(d.ls(s.fs))}</b>`] }; } },
  "allow-a-ripple": { fig: "gauge", depth: 100, x: [300, 1e5], y: [-100, 8], zoom: zoomLow(300, 3e3), book: { fam: "cheb", n: 3, Ap: .5, As: 60, fs: 3e4, tone: 6e3 },
    ctl: [pick("fam", ["mfm", "cheb"]), lin("n", "n", 1, 10, 1, ""), lin("Ap", "Aₚ", .1, 3, .1, "dB"), lin("As", "Aₛ", 20, 90, 1, "dB"), Fr(4e3, 9e4, "fs", "fₛ"), chk(300, 1e5)],
    run(s) { const c = CFG["allow-a-ripple"], ws = s.fs / 3e3, h = F.shape(s.fam, s.n, s.Ap), d = onGauge(c, s, { h2: (f) => h(f / 3e3), pass: [[c.x[0], 3e3]], stop: [[s.fs, c.x[1]]], Ap: s.Ap, As: s.As, n: s.n, plate: pegs(s.fam, s.n, s.Ap) }), raw = F.orderFor(s.fam, s.Ap, s.As, ws);
      return { r: d.r, spec: d.spec, outs: [verdict(d), o(L.lossS, d.ls(s.fs), dB), o(L.need, F.roundUp(raw), num), o(L.exact, raw, num)],
        steps: [`Ω<sub>s</sub> = ${hzf(s.fs)} / 3 kHz = <b>${sig(ws)}</b>`, `ε = √(10<sup>${sig(s.Ap / 10)}</sup> − 1) = <b>${sig(Math.sqrt(F.ripple2(s.Ap)))}</b>`, etaStep(s), nStep(s.fam, s, ws), s.fam === "cheb" ? `C<sub>${s.n}</sub>(${sig(ws)}) = ${sig(F.cheb(s.n, ws))}, so the loss at ${hzf(s.fs)} is <b>${dB(d.ls(s.fs))}</b>` : `Loss at ${hzf(s.fs)} = <b>${dB(d.ls(s.fs))}</b>`] }; } },
  "four-shapes": { fig: "gauge", depth: 60, x: [200, 5e3], y: [-60, 6], zoom: zoomLow(200, 1e3), ticks: [200, 500, 1e3, 2e3, 5e3], book: { fam: "mfm", Ap: 3, As: 22, fs: 1300, tone: 1300 },
    ctl: [pick("fam", ["mfm", "cheb", "icheb", "ell"]), lin("Ap", "Aₚ", .1, 3, .1, "dB"), lin("As", "Aₛ", 10, 50, 1, "dB"), Fr(1150, 4e3, "fs", "fₛ"), chk(200, 5e3)],
    run(s) { const c = CFG["four-shapes"], ws = s.fs / 1e3, raw = F.orderFor(s.fam, s.Ap, s.As, ws), n = F.roundUp(raw), h = F.shape(s.fam, n, s.Ap, ws), d = onGauge(c, s, { h2: (f) => h(f / 1e3), pass: [[c.x[0], 1e3]], stop: [[s.fs, c.x[1]]], Ap: s.Ap, As: s.As, n, plate: { sheet: [g_.spec, `≤ 1 kHz: max ${sig(s.Ap)} dB`, `≥ ${hzf(s.fs)}: min ${sig(s.As)} dB`, T.choice[s.fam]] } });
      const every = ["mfm", "cheb", "icheb", "ell"].map((t) => `${T.choice[t]} ${F.roundUp(F.orderFor(t, s.Ap, s.As, ws))}`).join(", ");
      return { r: d.r, spec: d.spec, outs: [o(L.need, n, num), o(L.sect, Math.ceil(n / 2), num), o(L.exact, raw, num), o(L.lossS, d.ls(s.fs), dB)],
        steps: [`Ω<sub>s</sub> = ${hzf(s.fs)} / 1 kHz = <b>${sig(ws)}</b>`, etaStep(s), nStep(s.fam, s, ws), `${Math.floor(n / 2)} × two poles${n % 2 ? " + one pole" : ""} = <b>${Math.ceil(n / 2)} cards</b>`, `All four now: <b>${every}</b>`] }; } },
  "flip-the-axis": { fig: "gauge", depth: 140, x: [2e3, 5e6], y: [-140, 10], zoom: (s) => ({ x: s.kind === "hp" ? [s.fc / 1.2, s.fc * 10] : [s.fc / 10, s.fc * 1.2], top: 3 }), book: { kind: "hp", n: 5, fc: 1e5, As: 100, tone: 5e4 },
    ctl: [pick("kind", ["lp", "hp"]), lin("n", "n", 1, 12, 1, ""), lin("As", "Aₛ", 20, 120, 1, "dB"), Fr(4e4, 2.5e5, "fc", "f꜀"), chk(2e3, 5e6)],
    run(s) { const c = CFG["flip-the-axis"], hp = s.kind === "hp", fs = hp ? s.fc / 10 : s.fc * 10, h = F.shape("mfm", s.n, 3), W = (f) => (hp ? F.mapHigh(f, s.fc) : f / s.fc), d = onGauge(c, s, { h2: (f) => h(W(f)), pass: [hp ? [s.fc, c.x[1]] : [c.x[0], s.fc]], stop: [hp ? [c.x[0], fs] : [fs, c.x[1]]], Ap: 3, As: s.As, n: s.n, plate: { sheet: [g_.spec, `${hp ? "≥" : "≤"} ${hzf(s.fc)}: max 3 dB`, `${hp ? "≤" : "≥"} ${hzf(fs)}: min ${sig(s.As)} dB`, T.choice[s.kind]] } });
      return { r: d.r, spec: d.spec, outs: [verdict(d), o(L.ws, 10, times), o(L.lossC, d.ls(s.fc), dB), o(L.lossS, d.ls(fs), dB)],
        steps: [hp ? `Ω<sub>s</sub> = ω<sub>c</sub>/ω<sub>s</sub> = ${hzf(s.fc)} / ${hzf(fs)} = <b>10</b>` : `Ω<sub>s</sub> = ω<sub>s</sub>/ω<sub>c</sub> = ${hzf(fs)} / ${hzf(s.fc)} = <b>10</b>`, `Low-pass order ${s.n} loses 10 log(1 + 10<sup>${2 * s.n}</sup>) = <b>${dB(d.ls(fs))}</b> at Ω = 10`, `At the check frequency, Ω = ${hp ? `${hzf(s.fc)} / ${hzf(s.tone)}` : `${hzf(s.tone)} / ${hzf(s.fc)}`} = <b>${sig(W(s.tone))}</b>, so the loss is <b>${dB(d.ls(s.tone))}</b>`] }; } },
  "pass-a-band": { fig: "gauge", depth: 100, unit: "rad/s", x: [200, 1300], y: [-100, 8], ticks: [200, 350, 500, 700, 1000, 1300], zoom: (s) => ({ x: [s.w1 / 1.06, s.w2 * 1.06], top: .5 }), book: { n: 5, w1: 430, w2: 600, As: 40, tone: 508 },
    ctl: [lin("n", "n", 1, 8, 1, "", ), lin("w1", "ω꜀₁", 380, 480, 1, "rad/s"), lin("w2", "ω꜀₂", 550, 660, 1, "rad/s"), lin("As", "Aₛ", 20, 70, 1, "dB"), chk(200, 1300, "rad/s")],
    run(s) { const c = CFG["pass-a-band"], h = F.shape("cheb", s.n, .5), W = (f) => F.mapBand(f, s.w1, s.w2), ws = Math.min(W(350), W(700)), d = onGauge(c, s, { h2: (f) => h(W(f)), pass: [[s.w1, s.w2]], stop: [[c.x[0], 350], [700, c.x[1]]], Ap: .5, As: s.As, n: 2 * s.n, fmt: (v) => sig(v), plate: { sheet: [g_.spec, `${s.w1}–${s.w2}: max 0.5 dB`, `≤ 350: min ${sig(s.As)} dB`, `≥ 700: min ${sig(s.As)} dB`, "rad/s"] } }), w0 = Math.sqrt(s.w1 * s.w2), B = s.w2 - s.w1, q = { Ap: .5, As: s.As };
      return { r: d.r, spec: d.spec, outs: [verdict(d), o(L.c0, w0, rds), o(L.lo, d.ls(350), dB), o(L.hi, d.ls(700), dB), o(L.need, F.roundUp(F.orderFor("cheb", .5, s.As, ws)), num)],
        steps: [`ω<sub>0</sub> = √(${s.w1} × ${s.w2}) = <b>${sig(w0, 4)} rad/s</b>, B = ${s.w2} − ${s.w1} = <b>${B} rad/s</b>`, `700 pairs with ω<sub>0</sub>²/700 = <b>${sig(w0 * w0 / 700)}</b>, and 350 with ${sig(w0 * w0 / 350)}`, `Ω at 350 = ${sig(W(350))} and at 700 = ${sig(W(700))}. The smaller one counts: Ω<sub>s</sub> = <b>${sig(ws)}</b>`, etaStep(q), nStep("cheb", q, ws), `Band-pass order = 2 × ${s.n} = <b>${2 * s.n}</b>`] }; } },
  "keep-the-shape": { fig: "gauge", plotY: g_.delayY, val: (r, f) => r.delay(TAU * f) * 1e9, x: [1e5, 2e7], y: (s) => (s.fam === "cheb" ? [0, 800] : [0, 300]), step: (s) => (s.fam === "cheb" ? 200 : 50), book: { fam: "bessel", n: 6, tau: 7e-8, band: 4.5e6, tone: 4.5e6 },
    ctl: [pick("fam", ["bessel", "mfm", "cheb"]), lin("n", "n", 2, 10, 1, ""), log("tau", "τ₀", 2e-8, 2e-7, "s"), { ...log("band", "f", 1e6, 1e7, "Hz") }, chk(1e5, 2e7)],
    run(s) { const w = TAU * s.band, d = F.delayFilter(s.fam, s.n, s.tau, w), dc = d.delay(1), de = d.delay(w), L0 = -20 * Math.log10(M.mag(d.H(w))); let worst = 0; for (let i = 0; i <= 60; i++) { const e = d.delay(w * i / 60) / dc - 1; if (Math.abs(e) > Math.abs(worst)) worst = e; }
      const N = gauge.N, period = 1.2e-6, t = Array.from({ length: N }, (_, i) => -2e-7 + i * 8e-7 / (N - 1)), y = F.pulseThrough(d.H, { period, width: 1.6e-7, rise: 1.6e-8 }, t), v = (a) => .2 + .55 * a, u = (x) => (x + 2e-7) / 8e-7, ok = L0 <= 1.5 && Math.abs(worst) <= .01, be = s.fam === "bessel";
      return { r: { Q: 1, H: d.H, delay: d.delay, band: s.band }, spec: { beads: y.map((q) => ({ v: v(q[1]) })), behind: y.map((q) => v(q[0])), zones: [], ticks: [-2e-7, 0, 2e-7, 4e-7, 6e-7].map((x) => ({ u: u(x), text: x ? sec(x) : "0" })), n: s.n, rackText: rackText(s.n), sheet: [g_.spec, `${sec(s.tau)} ± 1%`, `≤ ${hzf(s.band)}: max 1.5 dB`, g_.inP] },
        outs: [o(L.ok, ok ? 1 : 0, yes), o(L.edge, L0, dB), o(L.d0, dc, sec), o(L.d1, de, sec), o(L.derr, worst * 100, (x) => (Math.abs(x) < .005 ? "0%" : pct(Number(x.toFixed(2)))))],
        steps: [be ? `p = 2π × ${hzf(s.band)} × ${sec(s.tau)} = <b>${sig(w * s.tau)}</b>` : `This shape has no delay setting. Its edge is at ${hzf(s.band)} with 1.5 dB of loss.`, be ? `B<sub>${s.n}</sub>(0) = <b>${sig(F.bessel(s.n)[0])}</b>` : `Delay at low frequency = <b>${sec(dc)}</b>`, `Loss at ${hzf(s.band)} = <b>${dB(L0)}</b>. The limit is 1.5 dB.`, `Delay at ${hzf(s.band)} = <b>${sec(de)}</b>, against ${sec(dc)} at low frequency`, `Largest delay error in the band = <b>${pct(Number((worst * 100).toFixed(2)))}</b>. The limit is 1%.`] }; } },

  "corner-and-peak": { x: [100, 2e4], y: [-50, 30], book: { R1: 16e3, R3: 1e3, C: 25e-9, tone: 1500 },
    ctl: [log("R1", "R₁", 1e3, 6e4, "Ω"), log("R3", "R₃", 250, 1e4, "Ω"), log("C", "C", 2e-9, 2.5e-7, "F"), tone(100, 2e4)],
    run(s) { const r = M.skLow({ R1: s.R1, R3: s.R3, C2: s.C, C4: s.C, K: 2 });
      return { r, spec: { board: "sk", tap: "out", parts: skParts(s.R1, s.R3, s.C, s.C, 2) }, outs: [o(L.fp, r.wp, hz), qOut(r.Q), o(L.dc, 2, times)],
        steps: [`${w_} = 1 / √(${ohm(s.R1)} × ${ohm(s.R3)} × ${far(s.C)} × ${far(s.C)}) = <b>${rad(r.wp)}</b>`, `f = ${w_} / 2π = <b>${hz(r.wp)}</b>`, `${q_} = √(${ohm(s.R1)} / ${ohm(s.R3)}) = √${sig(s.R1 / s.R3)} = <b>${sig(r.Q)}</b>`, `Gain at low frequency = K = <b>2</b>`] }; } },
  "gain-and-oscillation": { bk: U.fixed, x: [100, 2e4], y: [-50, 40], book: { K: 2.75, R: 100, C: 1e-6, tone: 1500 },
    ctl: [lin("K", "K", 1.05, 3.2, .01, "×"), { ...log("R", "R", 20, 1e3, "Ω"), name: "Req" }, log("C", "C", 1e-7, 1e-5, "F"), tone(100, 2e4)],
    run(s) { const r = M.skLow({ R1: s.R, R3: s.R, C2: s.C, C4: s.C, K: s.K });
      return { r, spec: { board: "sk", tap: "out", parts: skParts(s.R, s.R, s.C, s.C, s.K) }, outs: [o(L.fp, r.wp, hz), qOut(r.Q), o(L.dc, s.K, times)],
        steps: [`${w_} = 1 / (${ohm(s.R)} × ${far(s.C)}) = <b>${rad(r.wp)}</b>, which is ${hz(r.wp)}`, `3 − K = 3 − ${sig(s.K)} = <b>${sig(Number((3 - s.K).toFixed(4)))}</b>`, Math.abs(3 - s.K) < 1e-9 ? `No loss is left. The circuit sits exactly on the edge, so ${q_} has no finite value.` : s.K > 3 ? `The loss is negative: feedback puts in more than the circuit loses, so <b>it oscillates</b>.` : `${q_} = 1 / ${sig(3 - s.K)} = <b>${sig(r.Q)}</b>`, `Rb/Ra = K − 1 = <b>${sig(s.K - 1)}</b>`] }; } },
  "unity-gain": { bk: U.fixed, x: [100, 2e4], y: [-50, 30], book: { Qt: 4, m: .001, fpt: 1e4 / TAU, sol: "big3", tone: 1500 },
    ctl: [lin("Qt", "Qₚ", .6, 10, .1, ""), log("m", "m", 1e-4, .1, ""), { ...log("fpt", "fₚ", 200, 1e4, "Hz") }, pick("sol", ["big3", "big1"]), tone(100, 2e4)],
    run(s) { const wp = s.fpt * TAU, d = M.unityDesign({ Q: s.Qt, m: s.m, wp, C2: 1e-7, sign: s.sol === "big3" ? 1 : -1 });
      const lim = `Limit: 1 / (4 × ${sig(s.Qt)}²) = <b>${sig(d.mMax)}</b>. You chose m = ${sig(s.m)}.`;
      if (!d.ok) return { r: null, spec: { board: "sk", tap: "out", parts: { s1: { kind: "none", label: "R₁ ?" }, s3: { kind: "none", label: "R₃ ?" }, s2: Cp(1e-7, "C₂"), s4: Cp(d.C4, "C₄"), rb: { kind: "link" } } }, outs: [o(L.mmax, d.mMax, num), o(L.r1, NaN, () => U.noDesign), o(L.r3, NaN, () => U.noDesign)], steps: [lim, `m is over the limit, so the square root in Eq. 5.18c is of a negative number. Lower m or lower the target ${q_}.`] };
      const r = M.skLow({ ...d, K: 1 });
      return { r, spec: { board: "sk", tap: "out", parts: skParts(d.R1, d.R3, d.C2, d.C4, 1) }, outs: [o(L.mmax, d.mMax, num), o(L.r1, d.R1, ohm), o(L.r3, d.R3, ohm)],
        steps: [lim, `n = R₃/R₁ from Eq. 5.18c = <b>${sig(d.n)}</b>`, `R₁ = 1 / (√(mn) × ${w_} × C₂) = <b>${ohm(d.R1)}</b>`, `R₃ = n × R₁ = <b>${ohm(d.R3)}</b>, and C₄ = m × C₂ = <b>${far(d.C4)}</b>`, `Check: 1 / [(n + 1)√(m/n)] = <b>${sig(r.Q)}</b>`] }; } },
  "low-pass-to-high-pass": { bk: U.fixed, x: [100, 2e4], y: [-50, 30], book: { kind: "hp", a: 1e4, fpt: 1e4 / TAU, K: 2.75, tone: 1500 },
    ctl: [pick("kind", ["lp", "hp"]), log("a", "a", 1e3, 1e7, ""), log("fpt", "fₚ", 200, 1e4, "Hz"), lin("K", "K", 1.05, 3.2, .01, "×"), tone(100, 2e4)],
    run(s) { const wp = s.fpt * TAU, R = 1 / (wp * wp * 1e-6) * s.a * (wp / 1e4), Cc = .01 / s.a, hp = s.kind === "hp", h = K(s.K);
      const r = hp ? M.skHigh({ C1: Cc, C3: Cc, R2: R, R4: R, K: s.K }) : M.skLow({ R1: R, R3: R, C2: Cc, C4: Cc, K: s.K });
      const parts = hp ? { s1: Cp(Cc, "C₁"), s3: Cp(Cc, "C₃"), s2: Rp(R, "R₂"), s4: Rp(R, "R₄"), ra: h.ra, rb: h.rb } : skParts(R, R, Cc, Cc, s.K);
      return { r, spec: { board: "sk", tap: "out", parts }, outs: [o(L.fp, r.wp, hz), qOut(r.Q), o(L.dc, hp ? 0 : s.K, times), o(L.hf, hp ? s.K : 0, times)],
        steps: [`Before scaling: C = 0.01 F and R = 1 / (${w_} × C) = ${ohm(R / s.a)}`, `Scale: C ÷ ${sig(s.a)} = <b>${far(Cc)}</b>, R × ${sig(s.a)} = <b>${ohm(R)}</b>`, `${w_} = 1 / RC = 1 / (${ohm(R)} × ${far(Cc)}) = <b>${rad(r.wp)}</b>, the same for any a`, `${q_} = 1 / (3 − K) = <b>${qf(r.Q)}</b>`, hp ? "The capacitors are in the signal path, so <b>high</b> frequencies get through." : "The resistors are in the signal path, so <b>low</b> frequencies get through."] };
      function K(g) { return { ra: Rp(1e4, "Ra"), rb: Rp((g - 1) * 1e4, "Rb") }; } } },
  "three-outputs": { x: [10, 2e3], y: [-50, 45], book: { R4: 19e3, R12: 1e5, C: 1e-8, tap: "BP", tone: 159 },
    ctl: [pick("tap", ["HP", "BP", "LP"]), log("R4", "R₄", 1e3, 6e4, "Ω"), log("R12", "R₁, R₂", 2e4, 1e6, "Ω"), log("C", "C", 2e-9, 1e-7, "F"), tone(10, 2e3)],
    run(s) { const p = { R1: s.R12, R2: s.R12, R3: 1e3, R4: s.R4, R5: 1e3, R6: 1e3, C1: s.C, C2: s.C }, r = M.khn(p, s.tap);
      return { r, spec: { board: "khn", tap: s.tap, parts: all(p) }, outs: [o(L.fc, r.wp, hz), qOut(r.Q), o(L.bw, r.b, hz), o(s.tap === "BP" ? L.peak : s.tap === "LP" ? L.dc : L.hf, r.H0, times)],
        steps: [`${w_} = 1 / (${ohm(s.R12)} × ${far(s.C)}) = <b>${rad(r.wp)}</b>, which is ${hz(r.wp)}`, `${q_} = (1 + ${ohm(s.R4)} / 1 kΩ) / 2 = <b>${sig(r.Q)}</b>`, `Bandwidth = ${hz(r.wp)} / ${sig(r.Q)} = <b>${hz(r.b)}</b>`, s.tap === "BP" ? `Centre gain = −R₄/R₃ = <b>${sig(r.H0)}</b>` : `Gain of this output = (2${q_} − 1)/${q_} = <b>${sig(r.H0)}</b>`] }; } },
  "part-drift": { x: [100, 2e4], y: [-50, 40], ref: true, book: { circ: "sk", Qd: 4, d1: 0, dg: 0, tone: 1500 },
    ctl: [pick("circ", ["sk", "khn"]), lin("dg", "ΔR", -20, 20, .5, "%"), lin("d1", "ΔR₁", -20, 20, .5, "%"), lin("Qd", "Qₚ", 1, 10, .1, ""), tone(100, 2e4)],
    refOf: (s) => ({ ...s, d1: 0, dg: 0 }),
    run(s) { const sk = s.circ === "sk", K = 3 - 1 / s.Qd, g = 1 + s.dg / 100, d = 1 + s.d1 / 100;
      const f = (x1, xg) => sk ? M.skLow({ R1: 100 * x1, R3: 100, C2: 1e-6, C4: 1e-6, K: 1 + (K - 1) * xg }) : M.khn({ R1: 1e4 * x1, R2: 1e4, R3: 1e3, R4: (2 * s.Qd - 1) * 1e3 * xg, R5: 1e3, R6: 1e3, C1: 1e-8, C2: 1e-8 }, "LP");
      const r = f(d, g), r0 = f(1, 1), S1 = M.sens((x) => f(x, 1).Q, 1), Sg = M.sens((x) => f(1, x).Q, 1), bad = r.Q < 0 || !isFinite(r.Q), gn = sk ? "Rb" : "R₄";
      return { r, spec: { board: sk ? "sk" : "khn", tap: sk ? "out" : "LP", parts: sk ? skParts(100 * d, 100, 1e-6, 1e-6, 1 + (K - 1) * g) : all(r.parts) },
        outs: [o(L.df, (r.wp / r0.wp - 1) * 100, pct), o(L.dq, bad ? Infinity : (r.Q / r0.Q - 1) * 100, (v) => (isFinite(v) ? pct(v) : U.oscShort)), o(L.sq, S1, num), o(L.sg, Sg, num)],
        steps: [sk ? `S of ${q_} to R₁ = −½ + ${sig(s.Qd)} = <b>${sig(S1)}</b>` : `S of ${q_} to R₁ = <b>½</b> at any ${q_}`, sk ? `S of ${q_} to Rb = ${q_}(K − 1) = ${sig(s.Qd)} × ${sig(K - 1)} = <b>${sig(Sg)}</b>` : `S of ${q_} to R₄ = 1 / (1 + R₃/R₄) = <b>${sig(Sg)}</b>`, `Estimate: ${sig(S1)} × ${sig(s.d1)}% + ${sig(Sg)} × ${sig(s.dg)}% = <b>${pct(S1 * s.d1 + Sg * s.dg)}</b>`, bad ? `Exact result: the drift in ${gn} has cancelled all the loss, so <b>the filter oscillates</b>. The estimate only holds for small drifts.` : `Exact result: ${q_} goes from ${sig(r0.Q)} to <b>${sig(r.Q)}</b>, ${pct((r.Q / r0.Q - 1) * 100)}. The estimate is good only for small drifts.`] }; } },
  "slow-op-amp": { bk: U.ours, ghost: (s) => M.towThomas({ fp: s.fc, Q: s.Qd, gb: 1e13 }), x: [2e3, 1e6], y: [-50, 40], book: { Qd: 10, fc: 5e4, gb: 1e6, tone: 4.5e4 },
    ctl: [log("gb", "GB", 1e6, 5e7, "Hz"), lin("Qd", "Qₚ", .6, 20, .1, ""), log("fc", "fₚ", 5e3, 1e5, "Hz"), tone(2e3, 1e6)],
    run(s) { const r = M.towThomas({ fp: s.fc, Q: s.Qd, gb: s.gb });
      return { r, spec: { board: "tt", tap: "out", parts: all(r.parts) }, outs: [o(L.fc, r.wp, hz), qOut(r.Q), o(L.qmax, r.qMax, num), o(L.ratio, s.gb / s.fc, times)],
        steps: [`At ${hz(s.fc * TAU)}: φ₁ = ${sig(Math.atan(2 * s.fc / s.gb))} rad and φ₃ = ${sig(Math.atan(s.fc / s.gb))} rad`, `M₁ = ${sig(r.M1, 5)}, M₃ = ${sig(r.M3, 5)}, sin(2φ₃ + φ₁) = ${sig(r.sin, 4)}, cos = ${sig(r.cos, 4)}`, `Real centre = ${eng(s.fc, "Hz")} × M₃√(M₁cos) = <b>${hz(r.wp)}</b>`, r.Q > 0 && isFinite(r.Q) ? `Real ${q_} = <b>${sig(r.Q)}</b> for a design value of ${sig(s.Qd)}` : `The bottom of the fraction is negative, so ${q_} = <b>${sig(r.Q)}</b> and the filter oscillates`, `Short form: ${sig(s.Qd)} / (1 − ${sig(4 * s.Qd * s.fc / s.gb)})`] }; } },
  "tuned-by-current": { bk: U.ours, x: [50, 2e4], y: [-40, 45], book: { i12: 2.5e-6, i3: 2.5e-7, C: 1e-8, tone: 795.8 },
    ctl: [log("i12", "I₁, I₂", 2.5e-7, 2.5e-5, "A"), log("i3", "I₃", 5e-8, 5e-6, "A"), log("C", "C", 2e-9, 1e-7, "F"), tone(50, 2e4)],
    run(s) { const r = M.otaBand({ I12: s.i12, I3: s.i3, C: s.C }), p = r.parts, an = (i) => -2.4 + 3.2 * Math.log10(i / 5e-8) / 2.7;
      return { r, spec: { board: "ota", tap: "out", bias: { gm1: an(s.i12), gm2: an(s.i12), gm3: an(s.i3) }, ampNames: { gm1: "gm₁", gm2: "gm₂", gm3: "gm₃" }, parts: { C1: Cp(s.C, "C₁"), C2: Cp(s.C, "C₂") } },
        outs: [o(L.fc, r.wp, hz), qOut(r.Q), o(L.bw, r.b, hz), o(L.peak, r.H0, times)],
        steps: [`g<sub>m1</sub> = g<sub>m2</sub> = ${eng(s.i12, "A")} / 50 mV = <b>${eng(p.gm1, "S")}</b>`, `g<sub>m3</sub> = ${eng(s.i3, "A")} / 50 mV = <b>${eng(p.gm3, "S")}</b>`, `${w_} = ${eng(p.gm1, "S")} / ${far(s.C)} = <b>${rad(r.wp)}</b>`, `Bandwidth = ${eng(p.gm3, "S")} / ${far(s.C)} = ${rad(r.b)}, so ${q_} = <b>${sig(r.Q)}</b>`, `Centre gain = g<sub>m2</sub> / g<sub>m3</sub> = <b>${sig(r.H0)}</b>`] }; } },
};

const $ = (q, r = document) => r.querySelector(q), $$ = (q, r = document) => [...r.querySelectorAll(q)];
const secs = [], calm = matchMedia("(prefers-reduced-motion: reduce)");
const fmtCtl = (c, v) => (c.vals ? T.choice[v] : c.unit === "×" ? sig(v) : c.unit === "%" ? pct(v) : c.unit === "dB" ? sig(v) + "\u00a0dB" : c.unit === "rad/s" ? rds(v) : c.unit ? eng(v, c.unit) : c.id === "a" ? sig(v) : sig(v));
const nameOf = (c) => (c.id === "tone" && !c.name ? U.tone : T.ctl[c.name ?? c.id]);
const pos = (c, v) => (c.log ? Math.round(600 * Math.log(v / c.min) / Math.log(c.max / c.min)) : Math.round((v - c.min) / c.step));
const val = (c, p) => (c.log ? Number((c.min * (c.max / c.min) ** (p / 600)).toPrecision(3)) : Number((c.min + p * c.step).toFixed(3)));
const quiz = (id, kind, title, q, opts) => `<div class="quiz" data-quiz="${kind}"><h4 id="${id}-${kind}">${title}</h4><p>${q}</p><div class="opts" role="group" aria-labelledby="${id}-${kind}">${opts.map((x, i) => `<button type="button" data-i="${i}" aria-pressed="false">${x[0]}</button>`).join("")}</div><p class="fb" aria-live="polite"></p></div>`;

function view(p) {
  const c = CFG[p.id];
  const ctl = c.ctl.map((q) => q.vals
    ? `<fieldset class="pick"><legend>${nameOf(q)}</legend>${q.vals.map((v) => `<label><input type="radio" id="${p.id}-${q.id}-${v}" name="${p.id}-${q.id}" value="${v}" data-c="${q.id}"><span>${T.choice[v]}</span></label>`).join("")}</fieldset>`
    : `<div class="sl${q.id === "tone" ? " tone" : ""}"><label for="${p.id}-${q.id}">${nameOf(q)} <i>${q.sym}</i></label><output for="${p.id}-${q.id}"></output><input type="range" id="${p.id}-${q.id}" data-c="${q.id}" min="0" max="${q.log ? 600 : Math.round((q.max - q.min) / q.step)}" step="1"></div>`).join("");
  const fig = c.fig === "gauge" ? gauge : bench;
  return `<section id="${p.id}" aria-labelledby="${p.id}-t"><div class="wrap"><h3 class="t" id="${p.id}-t">${p.title}</h3><p class="ref">${U.num} ${p.no}. ${U.bookRef}, ${p.ref}</p>
<div class="two"><div><h4>${U.problem}</h4><p>${p.problem}</p></div>${quiz(p.id, "predict", U.predict, p.ask, p.opts)}</div></div>
<div class="band"><div class="wrap lab"><div class="stage iso bench" data-theme="light"><svg class="iso-svg" viewBox="0 0 ${fig.W} ${fig.HT}" role="img" aria-label="${p.title}"><g data-r="rear"></g><g data-r="board"></g></svg><p class="cause" aria-live="polite">${U.start}</p></div>
<div class="panel"><div class="ctls">${ctl}</div><button type="button" class="reset">${U.reset}</button></div>
<div class="out"><dl></dl><p class="partlist"></p></div>
<figure class="plot${c.zoom ? " pair" : ""}"><figcaption><span class="kn">${U.now}</span><span class="kb">${c.ref ? T.beforeDrift : c.ghost ? T.ideal : c.bk ?? U.book}</span></figcaption><div><p>${c.plotY ?? U.plotY}</p><svg data-p="main" role="img" aria-label="${c.plotY ?? U.plotY}, ${U.plotX}"></svg></div>${c.zoom ? `<div><p>${g_.close}</p><svg data-p="zoom" role="img" aria-label="${g_.close}"></svg></div>` : ""}</figure></div></div>
<div class="wrap two"><div class="theory"><h4>${U.theory}</h4>${p.theory}<p class="eq">${p.eq}</p><dl class="sym">${p.sym.map(([a, b]) => `<div><dt>${a}</dt><dd>${b}</dd></div>`).join("")}</dl></div>
<div><h4>${U.work}</h4><ol class="steps"></ol>${p.note ? `<div class="note"><h4>${U.note}</h4><p>${p.note}</p></div>` : ""}</div></div>
<div class="wrap">${quiz(p.id, "check", U.check, p.cq, p.copts)}</div></section>`;
}

function mount(p) {
  const el = document.getElementById(p.id), c = CFG[p.id], s = { ...c.book }, svg = $(".stage svg", el), onG = c.fig === "gauge";
  const S = { id: p.id, el, s, seen: false, phase: 0, answers: {} };
  let cur, from = null, fromId = null, keyAt = -1e9;
  const ref = () => c.run(c.refOf ? c.refOf(s) : c.book), bookParts = () => c.run(c.refOf ? c.refOf(s) : c.book).spec;
  const bad = (x) => x.r && (x.r.Q < 0 || !isFinite(x.r.Q));
  const atTone = (x, f) => (c.val ? sec(x.r.delay(TAU * f)) : dB(-20 * Math.log10(x.r.g(f) + 1e-12)));
  function draw() {
    cur = c.run(s);
    const sp = cur.spec;
    if (onG) $('[data-r="board"]', svg).innerHTML = gauge.board(sp);
    else {
      const B = bookParts(), same = B.board === sp.board;
      for (const [n, q] of Object.entries(sp.parts)) { const b = B.parts[n]; q.changed = same && b && (b.kind !== q.kind || (q.value && Math.abs(q.value / b.value - 1) > .004)); }
      if (sp.bias) sp.ampChanged = Object.keys(sp.bias).filter((n) => Math.abs(sp.bias[n] - B.bias[n]) > .01);
      sp.over = bad(cur);
      $('[data-r="board"]', svg).innerHTML = bench.board(sp);
      $('[data-r="fin"] text', svg).textContent = eng(s.tone, "Hz");
      const tc = c.ctl.find((q) => q.id === "tone");
      $('[data-r="tune"]', svg).innerHTML = bench.tune(-2.3 + 4.6 * pos(tc, s.tone) / 600);
    }
    const bo = ref().outs, g = cur.r && !onG ? M.mag(cur.r.H(TAU * s.tone)) : null;
    const rows = cur.outs.map((x, i) => { const v = x.f(x.val), b = c.ref ? null : bo[i].label === x.label ? bo[i].f(bo[i].val) : null; return `<div${v === U.oscShort || v === U.noDesign || (x.f === yes && !x.val) ? ' class="alarm"' : ""}><dt>${x.label}</dt><dd>${v}${b && b !== v ? `<small>${c.bk ?? U.book} ${b}</small>` : ""}</dd></div>`; });
    if (onG) rows.push(`<div><dt>${c.val ? g_.delayAt : g_.lossAt}</dt><dd>${atTone(cur, s.tone)}</dd></div>`);
    else rows.push(`<div><dt>${U.gainAt}</dt><dd>${g === null ? U.noDesign : bad(cur) ? U.oscShort : times(g)}</dd></div>`);
    $(".out dl", el).innerHTML = rows.join("");
    $(".partlist", el).innerHTML = Object.values(sp.parts ?? {}).filter((q) => q.label).map((q) => `<span${q.changed ? ' class="ch"' : ""}>${q.label}</span>`).join("");
    $(".steps", el).innerHTML = cur.steps.map((t) => `<li>${t}</li>`).join("");
    for (const q of c.ctl) {
      if (q.vals) $$(`[data-c="${q.id}"]`, el).forEach((i) => { i.checked = i.value === s[q.id]; });
      else { const i = $(`[data-c="${q.id}"]`, el), t = fmtCtl(q, s[q.id]); i.value = pos(q, s[q.id]); i.setAttribute("aria-valuetext", t); i.style.setProperty("--p", 100 * i.value / i.max + "%"); i.parentNode.querySelector("output").textContent = t; }
    }
    wave(); curve();
  }
  // the scope: two traces on the same volts-per-division scale
  function wave() {
    if (onG) return;
    const over = bad(cur), f = TAU * s.tone, h = cur.r ? cur.r.H(f) : [0, 0], amp = over ? RAIL * 1.3 : M.mag(h) * VIN, ph = over ? 0 : Math.atan2(h[1], h[0]);
    const top = Math.max(Math.min(amp, RAIL), VIN), div = [.05, .1, .2, .5, 1, 2, 5, 10].find((d) => top <= 1.95 * d) ?? 10, u = bench.SH / 6 / div, mid = -bench.SH / 2, n = 90;
    const line = (a, q) => { let d = ""; for (let i = 0; i <= n; i++) { const y = Math.max(-RAIL, Math.min(RAIL, a * Math.sin(TAU * (3 * i / n - S.phase) + q))); d += (i ? "L" : "M") + (bench.SW * i / n).toFixed(1) + " " + (mid - y * u).toFixed(2); } return d; };
    $('[data-r="tin"]', svg).setAttribute("d", line(VIN, 0)); $('[data-r="tout"]', svg).setAttribute("d", line(amp, ph));
    $('[data-r="vdiv"]', svg).textContent = `${eng(div, "V")}/div` + (over ? "  " + U.oscShort : amp > RAIL ? "  " + U.clipped : "");
  }
  function curve() {
    plotOn($('[data-p="main"]', el), c.x, typeof c.y === "function" ? c.y(s) : c.y, c.step?.(s) ?? 20);
    if (c.zoom) { const z = c.zoom(s), h = z.top * 1.7; plotOn($('[data-p="zoom"]', el), z.x, [-h, h * .12], h > 3 ? 1 : h > 1.2 ? .5 : h > .5 ? .2 : .1); }
  }
  function plotOn(plot, [x0, x1], [y0, y1], step) {
    const W = plot.clientWidth || 640, Hh = plot.clientHeight || 260, l = 44, b = 30, t = 10, rr = 12, fu = c.unit ?? "Hz";
    const X = (f) => l + (W - l - rr) * Math.log(f / x0) / Math.log(x1 / x0), Y = (d) => t + (Hh - t - b) * (y1 - Math.max(y0, Math.min(y1, d))) / (y1 - y0), val = c.val ?? ((r, f) => 20 * Math.log10((r.g ? r.g(f) : M.mag(r.H(TAU * f))) + 1e-12));
    let g = "";
    if (cur.r?.pass) { const box = (a, e, hi, lo) => { a = Math.max(a, x0); e = Math.min(e, x1); if (e > a) g += `<rect class="keep" x="${X(a)}" y="${Y(hi)}" width="${X(e) - X(a)}" height="${Y(lo) - Y(hi)}"/>`; }; cur.r.pass.forEach(([a, e]) => box(a, e, -cur.r.lim, y0)); cur.r.stop.forEach(([a, e]) => box(a, e, y1, -cur.r.As)); }
    for (let i = Math.ceil(y0 / step - 1e-9); i * step <= y1 + 1e-9; i++) { const d = Number((i * step).toFixed(3)); g += `<path class="${d ? "gr" : "gr z"}" d="M${l} ${Y(d)}H${W - rr}"/><text x="${l - 8}" y="${Y(d) + 4}" text-anchor="end">${String(d).replace("-", "−")}</text>`; }
    const wide = x1 / x0 > 12, marks = wide ? [1, 2, 5] : [1, 2, 3, 4, 5, 6, 7, 8]; let lastX = -99;
    for (let e = Math.floor(Math.log10(x0)); 10 ** e <= x1; e++) for (const m of marks) { const f = m * 10 ** e; if (f < x0 * .999 || f > x1 * 1.001 || (m > 1 && wide && W < 520)) continue; const px = X(f); g += `<path class="gr" d="M${px} ${t}V${Hh - b}"/>`; if (px - lastX < 62) continue; lastX = px < l + 16 ? px + 30 : px; g += `<text x="${px}" y="${Hh - 9}" text-anchor="${px > W - 40 ? "end" : px < l + 16 ? "start" : "middle"}">${fu === "Hz" ? eng(f, "Hz") : rds(f)}</text>`; }
    const path = (r) => { let d = "", off = true; for (let i = 0; i <= 600; i++) { const v = val(r, x0 * (x1 / x0) ** (i / 600)), out = v < y0 || v > y1; if (out && off) continue; d += (off ? "M" : "L") + X(x0 * (x1 / x0) ** (i / 600)).toFixed(1) + " " + Y(v).toFixed(1); off = out; } return d; };
    const bk = c.ghost ? { r: c.ghost(s) } : ref(); g += `<path class="bk" d="${path(bk.r)}"/>`;
    if (cur.r?.band) g += `<path class="tn dash" d="M${X(cur.r.band)} ${t}V${Hh - b}"/>`;
    if (cur.r && !bad(cur)) { const v = val(cur.r, s.tone); g += `<path class="nw" d="${path(cur.r)}"/>`; if (s.tone >= x0 && s.tone <= x1 && v >= y0) g += `<path class="tn" d="M${X(s.tone)} ${Hh - b}V${Y(v)}"/><circle cx="${X(s.tone)}" cy="${Y(v)}" r="6"/>`; }
    else g += `<text class="msg" x="${l + (W - l - rr) / 2}" y="${t + 24}" text-anchor="middle">${cur.r ? U.osc : U.noDesign}</text>`;
    plot.innerHTML = g;
  }
  const lower = (t) => (/^[A-Z][a-z]/.test(t) ? t[0].toLowerCase() + t.slice(1) : t);
  function tell(q, was, now, a, b) {
    const line = $(".cause", el);
    if (q.id === "tone" && onG) { line.innerHTML = g_.chk(fmtCtl(q, now), atTone(b, now) + (c.val ? "" : " " + g_.loss)); return; }
    if (q.id === "tone") { line.innerHTML = b.r && !bad(b) ? U.toneLine(eng(now, "Hz"), times(M.mag(b.r.H(TAU * now)))) : bad(b) ? U.osc : U.none; return; }
    const ch = [], no = [], B = bad(b), A = bad(a);
    b.outs.forEach((x, i) => { const y = a.outs.find((z) => z.label === x.label); if (!y || x.f === yes) return; const u = Math.abs(x.val), v = Math.abs(y.val); if (!isFinite(u) || !isFinite(v) || (x.f === qf && (A || B))) return; const diff = Math.abs(x.val - y.val) > .004 * Math.max(u, v, x.f === pct ? 5 : 0); diff ? ch.push(`${lower(x.label)} ${(x.f === pct ? x.val > y.val : u > v) ? U.up : U.down}`) : no.push(lower(x.label)); });
    let t = q.vals ? `${U.switched} ${T.choice[now]}` : was === now ? U.nothing : `${nameOf(q)} ${now > was ? U.up : U.down}`;
    if (ch.length) t += `: ${ch.join(", ")}`; t = t.replace(/\.$/, "") + ".";
    if (no.length) { const j = no.length > 1 ? no.slice(0, -1).join(", ") + ` ${U.and} ` + no.at(-1) : no[0]; t += ` ${j[0].toUpperCase() + j.slice(1)} ${U.unchanged}.`; }
    if (!b.r) t += " " + U.none; else if (B) t += " " + (A ? U.still : U.osc); else if (A) t += " " + U.calm;
    const okA = a.outs.find((z) => z.f === yes), okB = b.outs.find((z) => z.f === yes); if (okB) t += okA.val !== okB.val ? " " + (okB.val ? g_.met : g_.broken) : okB.val ? "" : " " + g_.stillOut;
    line.innerHTML = t;
  }
  const begin = (id) => { from = { ...s }; fromId = id; };
  el.addEventListener("pointerdown", (e) => { const id = e.target.dataset?.c; if (id) begin(id); });
  el.addEventListener("keydown", (e) => { const id = e.target.dataset?.c; if (id && (fromId !== id || e.timeStamp - keyAt > 1500)) begin(id); keyAt = e.timeStamp; });
  el.addEventListener("input", (e) => { const id = e.target.dataset?.c; if (!id) return; const q = c.ctl.find((z) => z.id === id);
    if (fromId !== id) begin(id);
    const next = q.vals ? e.target.value : val(q, Number(e.target.value)); if (q.vals) begin(id);
    s[id] = !q.vals && pos(q, c.book[id]) === Number(e.target.value) ? c.book[id] : next; const f0 = { ...from }; S.job = () => { S.job = null; draw(); tell(q, f0[id], s[id], c.run(f0), cur); }; if (!S.wait) { S.wait = true; requestAnimationFrame(() => { S.wait = false; S.job?.(); }); } });
  $(".reset", el).addEventListener("click", () => { S.job = null; Object.assign(s, c.book); from = fromId = null; draw(); $(".cause", el).textContent = U.start; });
  $$(".quiz", el).forEach((z) => { const kind = z.dataset.quiz, opts = kind === "predict" ? p.opts : p.copts;
    S.pick = S.pick ?? {}; S.pick[kind] = (i) => { S.answers[kind] = i; $$("button", z).forEach((b, j) => { b.setAttribute("aria-pressed", String(j === i)); b.dataset.s = j === i ? (opts[i][1] ? "ok" : "no") : ""; }); $(".fb", z).innerHTML = `<b>${opts[i][1] ? U.right : U.wrong}</b> ${opts[i][2]}`; };
    z.addEventListener("click", (e) => { const b = e.target.closest("button"); if (b) S.pick[kind](Number(b.dataset.i)); }); });
  S.show = () => { if (S.built) return; S.built = true; $('[data-r="rear"]', svg).innerHTML = (onG ? gauge : bench).rear(); if (!onG) $('[data-r="screen"]', svg).innerHTML = bench.screen(p.id + "-crt"); draw(); };
  S.wave = wave; S.curve = () => S.built && curve(); S.draw = draw;
  return S;
}

function start(saved) {
  $("#lessons").innerHTML = T.chapters.map((c) => `<div class="wrap chap" id="chapter-${c.n}"><h2>${U.chapter} ${c.n}: ${c.title}</h2><p>${c.intro}</p></div>${c.p.map(view).join("")}<div class="wrap recap"><h3 class="t">${c.recapT}</h3><ul>${c.recap.map((t) => `<li>${t}</li>`).join("")}</ul></div>`).join("").replace(/(\d) (?=(?:[kMGmµnp]?(?:Ω|F|Hz|V|A|s)|dB|rad\/s|000)\b|kΩ|Ω)/g, "$1\u00a0");
  $("#toc").innerHTML = T.chapters.map((c) => `<div><a class="c" href="#chapter-${c.n}">${U.chapter} ${c.n}: ${c.title}</a><ol>${c.p.map((p) => `<li><a href="#${p.id}">${p.no}. ${p.nav}</a></li>`).join("")}</ol></div>`).join("");
  $("#foot").innerHTML = T.foot;
  for (const p of T.p) secs.push(mount(p));
  for (const S of secs) { const v = saved?.[S.id]; if (v) { for (const key in S.s) if (typeof v.s?.[key] === typeof S.s[key]) S.s[key] = v.s[key]; for (const kind in v.a ?? {}) S.pick[kind]?.(v.a[kind]); } }
  const io = new IntersectionObserver((es) => { for (const e of es) { const S = secs.find((q) => q.el === e.target.closest("section")); S.seen = e.isIntersecting; if (S.seen) S.show(); } wake(); }, { rootMargin: "500px 0px" });
  secs.forEach((S) => io.observe($(".band", S.el)));
  const ro = new ResizeObserver(() => secs.forEach((S) => S.curve())); ro.observe($("#lessons"));
  let raf = 0, last = 0;
  function tick(t) { raf = 0; const dt = Math.min(.05, (t - last) / 1000 || 0); last = t; let on = false; for (const S of secs) if (S.seen && S.built) { S.phase += dt * .35; S.wave(); on = true; } if (on && !calm.matches && !document.hidden) raf = requestAnimationFrame(tick); }
  function wake() { if (!raf && !calm.matches) raf = requestAnimationFrame(tick); }
  document.addEventListener("visibilitychange", wake); calm.addEventListener("change", wake);
  window.claude?.hot?.snapshot?.(() => Object.fromEntries(secs.map((S) => [S.id, { s: S.s, a: S.answers }])));
  if (location.hash) document.getElementById(location.hash.slice(1))?.scrollIntoView();
}
window.lesson = { secs, CFG };
window.claude?.hot?.ready ? window.claude.hot.ready(start) : start(window.claude?.hot?.data);
