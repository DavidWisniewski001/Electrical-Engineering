// Controls in display units. scale converts a display value to SI.
// source: "book" = value printed in the book; "added" = value chosen for this lesson.
const c = (key, sym, unit, min, max, step, val, scale = 1, source = "book") => ({ key, sym, unit, min, max, step, val, scale, source });
export const PROBLEMS = [
  { id: "linear", controls: [c("Vo", "V<sub>o</sub>", "V", 3, 30, 0.5, 5), c("Io", "I<sub>o</sub>", "A", 1, 12, 0.5, 10), c("T", "T", "%", 0, 20, 1, 15), c("Vr", "V<sub>r</sub>", "V", 0, 8, 0.5, 0)],
    toggle: { key: "head", options: [2.5, 0.5], val: 2.5 } },
  { id: "loss", controls: [c("Vdc", "V<sub>dc</sub>", "V", 15, 60, 1, 48), c("f", "f", "kHz", 20, 200, 5, 50, 1e3), c("Ts", "T<sub>s</sub>", "µs", 0.02, 0.5, 0.02, 0.3, 1e-6), c("Vo", "V<sub>o</sub>", "V", 3, 14, 0.5, 5), c("Vd", "V<sub>d</sub>", "V", 0.2, 1.5, 0.1, 1), c("Io", "I<sub>o</sub>", "A", 1, 10, 0.5, 5, 1, "added")],
    fixed: {}, toggle: { key: "worst", options: [true, false], val: true } },
  { id: "choke", controls: [c("Io", "I<sub>o</sub>", "A", 0.1, 8, 0.1, 5), c("Vdc", "V<sub>dc</sub>", "V", 8, 40, 1, 20), c("L", "L<sub>o</sub>", "µH", 20, 300, 5, 150, 1e-6), c("f", "f", "kHz", 20, 200, 5, 25, 1e3), c("Vo", "V<sub>o</sub>", "V", 3, 7, 0.5, 5)] },
  { id: "cap", controls: [c("C", "C<sub>o</sub>", "µF", 100, 3000, 50, 1000, 1e-6), c("dI", "dI", "A", 0.2, 3, 0.1, 1), c("RC", "R<sub>o</sub>C<sub>o</sub>", "µΩF", 5, 80, 5, 50, 1e-6), c("f", "f", "kHz", 20, 200, 5, 25, 1e3), c("D", "D", "", 0.1, 0.9, 0.05, 0.25)] },
  { id: "boost", controls: [c("Io", "I<sub>o</sub>", "A", 0.05, 1.2, 0.05, 0.5, 1, "added"), c("Vdc", "V<sub>dc</sub>", "V", 3, 10, 0.5, 5), c("L", "L1", "µH", 4, 60, 0.1, 15.6, 1e-6, "added"), c("f", "f", "kHz", 25, 150, 5, 50, 1e3, "added"), c("Vo", "V<sub>o</sub>", "V", 11, 30, 0.5, 12)] },
  { id: "invert", controls: [c("Io", "I<sub>o</sub>", "A", 0.1, 2.5, 0.1, 1, 1, "added"), c("Vdc", "V<sub>dc</sub>", "V", 6, 24, 1, 12, 1, "added"), c("Vo", "V<sub>o</sub>", "V", 3, 15, 0.5, 5, 1, "added"), c("L", "L<sub>o</sub>", "µH", 4, 60, 0.1, 15.9, 1e-6, "added"), c("f", "f", "kHz", 25, 150, 5, 50, 1e3, "added")] },
  // Chapter 4
  { id: "stress", ch: 4, controls: [c("n", "N<sub>p</sub>/N<sub>s</sub>", "", 1, 25, 0.5, 10), c("Vdc", "V<sub>dc</sub>", "V", 30, 400, 5, 60), c("spike", "Spike", "%", 0, 50, 5, 25), c("Vr", "Rating", "V", 100, 1000, 10, 200), c("Vo", "V<sub>o</sub>", "V", 3, 24, 0.5, 5)] },
  { id: "dcm", ch: 4, controls: [c("Io", "I<sub>o</sub>", "A", 1, 16, 0.5, 10), c("Vdc", "V<sub>dc</sub>", "V", 20, 75, 1, 38), c("n", "N<sub>p</sub>/N<sub>s</sub>", "", 4, 15, 0.5, 10), c("L", "L<sub>p</sub>", "µH", 15, 200, 0.2, 56.6, 1e-6), c("f", "f", "kHz", 25, 150, 5, 50, 1e3)], fixed: { Vo: 5 } },
  { id: "fcap", ch: 4, controls: [c("C", "C<sub>o</sub>", "µF", 500, 10000, 100, 2800, 1e-6), c("RC", "R<sub>esr</sub>C<sub>o</sub>", "µΩF", 5, 80, 5, 65, 1e-6), c("Io", "I<sub>o</sub>", "A", 1, 12, 0.5, 10), c("L", "L<sub>p</sub>", "µH", 20, 900, 0.2, 56.6, 1e-6)], fixed: { Vo: 5, Vdc: 38, n: 10, f: 50e3 } },
  { id: "ccm", ch: 4, controls: [c("L", "L<sub>p</sub>", "µH", 20, 900, 1, 791, 1e-6), c("Io", "I<sub>o</sub>", "A", 0.5, 12, 0.5, 10), c("Vdc", "V<sub>dc</sub>", "V", 30, 75, 1, 38), c("n", "N<sub>p</sub>/N<sub>s</sub>", "", 4, 15, 0.5, 9), c("f", "f", "kHz", 25, 150, 5, 50, 1e3)], fixed: { Vo: 5 } },
  { id: "core", ch: 4, controls: [c("N", "N", "", 10, 200, 1, 90), c("Ip", "I<sub>p</sub>", "A", 1, 15, 0.01, 7.33)], toggle: { key: "mu", options: [125, 60, 26, 14], val: 14 } },
];
export const initial = (p) => { const s = { ...(p.fixed || {}) }; for (const q of p.controls) s[q.key] = q.val * q.scale; if (p.toggle) s[p.toggle.key] = p.toggle.val; return s; };

// Challenges. keep: inputs that must hold these values (display units). need: [output, test, limit in SI].
// sol: display values, on top of keep and the start values, that meet every condition. test.mjs proves each one.
export const CHALLENGES = {
  linear: [
    { keep: { Vo: 5, head: 2.5 }, need: [["eff", ">=", 0.6]], sol: { T: 5 } },
    { keep: { Vo: 5, Io: 12, T: 15 }, need: [["Pq", "<=", 40]], sol: { head: 0.5 } },
    { keep: { Vr: 8, T: 15, head: 2.5 }, need: [["eff", ">=", 0.55]], sol: { Vo: 20 } }],
  loss: [
    { keep: { Vdc: 48, Vo: 5, Vd: 1, worst: true }, need: [["eff", ">=", 0.8]], sol: { Ts: 0.04 } },
    { keep: { Vdc: 48, Vo: 5, Vd: 1, f: 150, worst: true }, need: [["eff", ">=", 0.672]], sol: { Ts: 0.1 } },
    { keep: { Vdc: 48, Vd: 1, Ts: 0.3, worst: true }, need: [["balance", ">=", 0.95], ["balance", "<=", 1.05]], sol: { f: 35 } }],
  choke: [
    { keep: { Io: 0.2, Vdc: 20, Vo: 5 }, need: [["cont", "is", true], ["L", "<=", 150e-6]], sol: { f: 75 } },
    { keep: { L: 40, Vdc: 20, Vo: 5 }, need: [["Icrit", "<=", 0.5]], sol: { f: 95 } },
    { keep: { Vdc: 20, Vo: 5, L: 150, f: 25 }, need: [["margin", ">=", 0.98], ["margin", "<=", 1.02]], sol: { Io: 0.5 } }],
  cap: [
    { keep: { dI: 1, f: 25 }, need: [["total", "<=", 0.02], ["C", "<=", 1000e-6]], sol: { RC: 10 } },
    { keep: { RC: 50, dI: 3, f: 25 }, need: [["total", "<=", 0.0501]], sol: { C: 3000 } },
    { keep: { C: 1000, dI: 1 }, need: [["share", ">=", 1.1]], sol: { RC: 5, f: 20 } }],
  boost: [
    { keep: { Vdc: 3, Vo: 12, Io: 0.5, f: 50 }, need: [["dead", ">=", 0.2]], sol: { L: 7 } },
    { keep: { Vdc: 5, Vo: 12, f: 50, L: 15.6 }, need: [["cont", "is", false], ["dead", "<=", 0.03]], sol: { Io: 0.75 } },
    { keep: { Vdc: 5, Vo: 12, Io: 0.5, f: 50 }, need: [["Ipk", "<=", 2]], sol: { L: 60 } }],
  invert: [
    { keep: { Vdc: 12, Vo: 12, Io: 1, f: 50 }, need: [["dead", ">=", 0.2], ["Ipk", "<=", 5.2]], sol: { L: 19 } },
    { keep: { f: 50 }, need: [["Po", ">=", 10], ["Vq", "<=", 17], ["cont", "is", false]], sol: { Io: 2, L: 7.9 } },
    { keep: { Vdc: 12, Vo: 5, Io: 1, f: 50 }, need: [["Ipk", "<=", 3], ["cont", "is", false]], sol: { L: 24 } }],
  stress: [
    { keep: { Vdc: 60, Vo: 5, Vr: 150, spike: 25 }, need: [["margin", ">=", 10]], sol: { n: 8.5 } },
    { keep: { Vdc: 60, Vo: 5, Vr: 250, spike: 25 }, need: [["Ipk", "<=", 5.6], ["margin", ">=", 20]], sol: { n: 17.5 } },
    { keep: { Vdc: 375, Vo: 5, Vr: 800, spike: 25 }, need: [["Ipk", "<=", 1.75], ["margin", ">=", 100]], sol: { n: 24 } }],
  dcm: [
    { keep: { Vdc: 30, Io: 10, n: 10, f: 50 }, need: [["dead", ">=", 0.2]], sol: { L: 41 } },
    { keep: { Vdc: 38, n: 10, L: 56.6, f: 50 }, need: [["cont", "is", false], ["dead", "<=", 0.03]], sol: { Io: 15 } },
    { keep: { Vdc: 38, Io: 10, f: 50 }, need: [["Ipk", "<=", 5], ["cont", "is", false]], sol: { n: 13, L: 101 } }],
  fcap: [
    { keep: { Io: 10, L: 56.6 }, need: [["spike", "<=", 0.3], ["C", "<=", 2800e-6]], sol: { RC: 10 } },
    { keep: { Io: 10, L: 56.6, RC: 65 }, need: [["droop", "<=", 0.03]], sol: { C: 4700 } },
    { keep: { Io: 10, C: 2800, RC: 65 }, need: [["spike", "<=", 0.7]], sol: { L: 800 } }],
  ccm: [
    { keep: { Vdc: 38, Io: 10, n: 9, f: 50 }, need: [["cont", "is", false], ["dead", ">=", 0.19], ["dead", "<=", 0.21]], sol: { L: 52 } },
    { keep: { Vdc: 38, Io: 10, n: 9, f: 50 }, need: [["Is", "<=", 40], ["L", "<=", 150e-6]], sol: { L: 145 } },
    { keep: { Vdc: 38, Io: 1, n: 9, L: 400 }, need: [["cont", "is", true]], sol: { f: 105 } }],
  core: [
    { keep: { Ip: 10 }, need: [["Lnow", ">=", 100e-6], ["use", "<=", 1]], sol: { N: 78 } },
    { keep: { mu: 26 }, need: [["Lnow", ">=", 139e-6], ["use", "<=", 1]], sol: { N: 70, Ip: 6.8 } },
    { keep: { Ip: 2 }, need: [["Lnow", ">=", 139e-6], ["use", "<=", 1], ["N", "<=", 40]], sol: { mu: 125, N: 31 } }],
};
export const meets = (s, r, [k, op, v]) => { const q = k in r ? r[k] : s[k]; return op === "is" ? q === v : op === ">=" ? q >= v * (1 - 1e-9) : q <= v * (1 + 1e-9); };
