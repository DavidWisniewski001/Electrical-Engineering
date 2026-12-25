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
  // Chapter 2
  { id: "master", ch: 2, controls: [c("Im", "I<sub>m</sub>", "A", 0.5, 20, 0.5, 20, 1, "added"), c("Is", "I<sub>s</sub>", "A", 0.1, 2, 0.1, 2, 1, "added"), c("Vdc", "V<sub>dc</sub>", "V", 38, 60, 1, 48, 1, "added"), c("Ns", "N<sub>s</sub>", "", 5, 14, 1, 9, 1, "added"), c("Lm", "L<sub>m</sub>", "µH", 1, 15, 0.5, 2.5, 1e-6, "added")] },
  { id: "walk", ch: 2, controls: [c("dt", "Δt", "ns", 0, 300, 10, 0, 1e-9, "added"), c("Rx", "R<sub>x</sub>", "mΩ", 0, 250, 10, 0, 1e-3, "added"), c("gap", "Gap", "mil", 0, 8, 1, 0, 2.54e-5, "added"), c("Po", "P<sub>o</sub>", "W", 50, 300, 10, 200, 1, "added")] },
  { id: "pheat", ch: 2, controls: [c("Ts", "T<sub>s</sub>", "µs", 0.02, 0.6, 0.01, 0.3, 1e-6), c("f", "f", "kHz", 10, 200, 5, 50, 1e3), c("Po", "P<sub>o</sub>", "W", 50, 500, 10, 150), c("Vhi", "V<sub>dc,max</sub>", "V", 40, 100, 1, 60)] },
  { id: "reset", ch: 2, controls: [c("n", "N<sub>r</sub>/N<sub>p</sub>", "", 0.6, 1.6, 0.05, 1), c("D", "T<sub>on</sub>/T", "", 0.2, 0.6, 0.01, 0.4), c("Po", "P<sub>o</sub>", "W", 50, 400, 10, 200), c("Vlo", "V<sub>dc,min</sub>", "V", 20, 60, 1, 38), c("Vhi", "V<sub>dc,max</sub>", "V", 60, 150, 5, 60)] },
  { id: "ends", ch: 2, controls: [c("Vac", "V<sub>ac</sub>", "V", 100, 240, 5, 120), c("Po", "P<sub>o</sub>", "W", 50, 1000, 10, 400), c("trans", "Transient", "%", 0, 25, 5, 15, 0.01), c("Vo", "V<sub>o</sub>", "V", 5, 200, 1, 48, 1, "added")], toggle: { key: "kind", options: ["one", "double", "pair"], val: "one" } },
  // Chapter 3
  { id: "mains", ch: 3, controls: [c("Vac", "V<sub>ac</sub>", "V", 90, 264, 2, 120), c("Po", "P<sub>o</sub>", "W", 50, 500, 10, 300, 1, "added"), c("C", "C1, C2", "µF", 200, 3000, 10, 470, 1e-6, "added")], toggle: { key: "sw", options: ["closed", "open"], val: "closed" } },
  { id: "block", ch: 3, controls: [c("Cb", "C<sub>b</sub>", "µF", 0.1, 2, 0.01, 0.49, 1e-6), c("Po", "P<sub>o</sub>", "W", 50, 500, 10, 150), c("f", "f", "kHz", 20, 400, 10, 100, 1e3), c("off", "Offset", "%", 0, 10, 0.5, 0, 0.01, "added"), c("Vdc", "V<sub>dc</sub>", "V", 240, 400, 1, 272)], toggle: { key: "fit", options: ["yes", "no"], val: "yes" } },
  { id: "shoot", ch: 3, controls: [c("share", "Limit", "%", 50, 98, 1, 80, 0.01), c("ts", "t<sub>s</sub>", "µs", 0, 6, 0.1, 1, 1e-6, "added"), c("f", "f", "kHz", 20, 500, 10, 50, 1e3, "added"), c("Lw", "L<sub>w</sub>", "nH", 50, 1000, 10, 200, 1e-9, "added")] },
  { id: "bridge", ch: 3, controls: [c("Po", "P<sub>o</sub>", "W", 100, 2000, 20, 500), c("Vac", "V<sub>ac</sub>", "V", 100, 130, 1, 120), c("trans", "Transient", "%", 0, 25, 1, 15, 0.01)], toggle: { key: "kind", options: ["half", "full", "double"], val: "half" } },
  // Chapter 4
  { id: "stress", ch: 4, controls: [c("n", "N<sub>p</sub>/N<sub>s</sub>", "", 1, 25, 0.5, 10), c("Vdc", "V<sub>dc</sub>", "V", 30, 400, 5, 60), c("spike", "Spike", "%", 0, 50, 5, 25), c("Vr", "Rating", "V", 100, 1000, 10, 200), c("Vo", "V<sub>o</sub>", "V", 3, 24, 0.5, 5)] },
  { id: "dcm", ch: 4, controls: [c("Io", "I<sub>o</sub>", "A", 1, 16, 0.5, 10), c("Vdc", "V<sub>dc</sub>", "V", 20, 75, 1, 38), c("n", "N<sub>p</sub>/N<sub>s</sub>", "", 4, 15, 0.5, 10), c("L", "L<sub>p</sub>", "µH", 15, 200, 0.2, 56.6, 1e-6), c("f", "f", "kHz", 25, 150, 5, 50, 1e3)], fixed: { Vo: 5 } },
  { id: "fcap", ch: 4, controls: [c("C", "C<sub>o</sub>", "µF", 500, 10000, 100, 2800, 1e-6), c("RC", "R<sub>esr</sub>C<sub>o</sub>", "µΩF", 5, 80, 5, 65, 1e-6), c("Io", "I<sub>o</sub>", "A", 1, 12, 0.5, 10), c("L", "L<sub>p</sub>", "µH", 20, 900, 0.2, 56.6, 1e-6)], fixed: { Vo: 5, Vdc: 38, n: 10, f: 50e3 } },
  { id: "ccm", ch: 4, controls: [c("L", "L<sub>p</sub>", "µH", 20, 900, 1, 791, 1e-6), c("Io", "I<sub>o</sub>", "A", 0.5, 12, 0.5, 10), c("Vdc", "V<sub>dc</sub>", "V", 30, 75, 1, 38), c("n", "N<sub>p</sub>/N<sub>s</sub>", "", 4, 15, 0.5, 9), c("f", "f", "kHz", 25, 150, 5, 50, 1e3)], fixed: { Vo: 5 } },
  { id: "core", ch: 4, controls: [c("N", "N", "", 10, 200, 1, 90), c("Ip", "I<sub>p</sub>", "A", 1, 15, 0.01, 7.33)], toggle: { key: "mu", options: [125, 60, 26, 14], val: 14 } },
  // Chapter 5
  { id: "peak", ch: 5, controls: [c("Vdc", "V<sub>dc</sub>", "V", 13.5, 60, 0.5, 30), c("comp", "Slope", "%", 0, 150, 5, 0, 0.01), c("L", "L", "µH", 20, 200, 2, 40, 1e-6), c("dist", "ΔI", "A", 0.1, 2, 0.1, 1)] },
  { id: "turnon", ch: 5, controls: [c("L2", "L2", "µH", 0.5, 20, 0.1, 7.9, 1e-6), c("Rc", "R<sub>c</sub>", "Ω", 1, 40, 0.2, 9.6), c("IL", "I<sub>L</sub>", "A", 2, 25, 0.5, 12.5), c("tr", "t<sub>r</sub>", "µs", 0.05, 1, 0.05, 0.3, 1e-6), c("f", "f", "kHz", 20, 200, 5, 50, 1e3), c("V1", "V1", "V", 270, 400, 5, 330)], toggle: { key: "fit", options: ["no", "yes"], val: "no" } },
  { id: "overlap", ch: 5, controls: [c("ov", "Overlap", "µs", -2, 2, 0.1, -2, 1e-6), c("Po", "P<sub>o</sub>", "W", 500, 5000, 50, 2000), c("tf", "t<sub>f</sub>", "µs", 0.05, 1, 0.05, 0.3, 1e-6)], toggle: { key: "kind", options: ["full", "cfed"], val: "full" } },
  { id: "feed", ch: 5, controls: [c("Vdc", "V<sub>dc</sub>", "V", 50, 200, 1, 160), c("Po", "P<sub>o</sub>", "W", 600, 3000, 50, 2000)], toggle: { key: "mode", options: ["narrow", "wide"], val: "narrow" } },
  // Chapter 7
  { id: "xcore", ch: 7, controls: [c("B", "B<sub>max</sub>", "G", 600, 1600, 50, 1600), c("f", "f", "kHz", 50, 200, 5, 200, 1e3), c("Dc", "D<sub>cma</sub>", "cmil/A", 300, 1000, 50, 500)], toggle: { key: "core", options: ["813E343", "EC35", "EC41", "EC52", "E55", "EC70"], val: "E55" } },
  { id: "layers", ch: 7, controls: [c("p", "p", "", 1, 6, 1, 2), c("h", "h", "mil", 2, 40, 1, 36, 1, "added"), c("f", "f", "kHz", 25, 500, 5, 100, 1e3, "added")] },
  { id: "gap", ch: 7, controls: [c("N", "N", "", 10, 80, 1, 37), c("Io", "I<sub>o</sub>", "A", 2, 20, 0.5, 10), c("rip", "ΔI", "%", 5, 60, 5, 20), c("f", "f", "kHz", 20, 150, 5, 25, 1e3), c("Vdc", "V<sub>dc</sub>", "V", 10, 40, 1, 25)] },
  { id: "kool", ch: 7, controls: [c("N", "N", "", 30, 350, 1, 70), c("Io", "I<sub>o</sub>", "A", 1, 20, 0.5, 10), c("f", "f", "kHz", 20, 100, 5, 25, 1e3)], fixed: { Vdc: 25 } },
  { id: "powder", ch: 7, controls: [c("N", "N", "", 30, 120, 1, 53), c("Idc", "I<sub>dc</sub>", "A", 1, 15, 0.5, 10)], toggle: { key: "mix", options: [40, 8, 60], val: 40 }, fixed: { Vdc: 100, Vo: 200, f: 50e3 } },
  { id: "swing", ch: 7, controls: [c("Io", "I<sub>o</sub>", "A", 0.05, 25, 0.05, 10), c("N", "N", "", 40, 150, 1, 98), c("f", "f", "kHz", 20, 100, 5, 25, 1e3)], fixed: { Vdc: 25 } },
  // Chapter 11
  { id: "off", ch: 11, controls: [c("tf", "t<sub>f</sub>", "ns", 50, 2000, 10, 300, 1e-9), c("hang", "Delay", "ns", 0, 500, 25, 0, 1e-9, "added"), c("Po", "P<sub>o</sub>", "W", 50, 300, 10, 150), c("Vdc", "V<sub>dc</sub>", "V", 136, 184, 2, 184), c("f", "f", "kHz", 20, 200, 5, 100, 1e3)] },
  { id: "rcd", ch: 11, controls: [c("C", "C1", "nF", 0.3, 4, 0.1, 1.4, 1e-9), c("R", "R1", "Ω", 100, 3000, 2, 714), c("tf", "t<sub>f</sub>", "ns", 50, 1000, 10, 300, 1e-9), c("Vdc", "V<sub>dc</sub>", "V", 136, 184, 2, 184)] },
  { id: "spike", ch: 11, controls: [c("C", "C1", "nF", 0.3, 4, 0.1, 1.4, 1e-9), c("L", "L<sub>l</sub>", "µH", 2, 40, 1, 15, 1e-6), c("Ip", "I<sub>p</sub>", "A", 1, 10, 0.05, 3.45)], toggle: { key: "bias", options: ["rev", "none"], val: "rev" }, fixed: { Vdc: 184 } },
  { id: "lossless", ch: 11, controls: [c("L1", "L1", "µH", 20, 1500, 10, 150, 1e-6, "added"), c("C", "C1", "nF", 0.3, 6, 0.1, 1.4, 1e-9), c("Vdc", "V<sub>dc</sub>", "V", 136, 184, 2, 184)], fixed: { Ip: 3.45 } },
  { id: "clamp", ch: 11, controls: [c("C", "C1", "nF", 0.3, 4, 0.1, 1.4, 1e-9), c("L", "L<sub>l</sub>", "µH", 2, 40, 1, 15, 1e-6), c("Lt", "L<sub>c</sub>", "µH", 0, 10, 0.5, 0, 1e-6, "added")], toggle: { key: "on", options: ["no", "yes"], val: "no" }, fixed: { Vdc: 184 } },
  // Chapter 12
  { id: "lcf", ch: 12, controls: [c("f", "f", "kHz", 0.2, 50, 0.1, 20, 1e3), c("C", "C<sub>o</sub>", "µF", 200, 6000, 100, 2600, 1e-6), c("RC", "R<sub>esr</sub>C<sub>o</sub>", "µΩF", 5, 200, 5, 65, 1e-6), c("L", "L<sub>o</sub>", "µH", 5, 60, 1, 15, 1e-6), c("Io", "I<sub>o</sub>", "A", 0.5, 10, 0.5, 10)], toggle: { key: "esr", options: ["yes", "no"], val: "yes" } },
  { id: "type2", ch: 12, controls: [c("K", "K", "", 1.5, 10, 0.5, 4), c("F", "F<sub>co</sub>", "kHz", 5, 40, 1, 20, 1e3), c("RC", "R<sub>esr</sub>C<sub>o</sub>", "µΩF", 5, 200, 5, 65, 1e-6), c("C", "C<sub>o</sub>", "µF", 500, 6000, 100, 2600, 1e-6), c("Io", "I<sub>o</sub>", "A", 1, 10, 0.5, 10)] },
  { id: "type3", ch: 12, controls: [c("K", "K", "", 2, 10, 0.5, 5), c("F", "F<sub>co</sub>", "kHz", 2, 20, 0.5, 10, 1e3), c("RC", "R<sub>esr</sub>C<sub>o</sub>", "µΩF", 0, 65, 1, 0, 1e-6), c("C", "C<sub>o</sub>", "µF", 500, 6000, 100, 2600, 1e-6), c("Io", "I<sub>o</sub>", "A", 1, 10, 0.5, 10)] },
  { id: "cond", ch: 12, controls: [c("drop", "Drop", "dB", 0, 40, 1, 0, 1, "added"), c("K", "K", "", 3, 20, 0.5, 5), c("Io", "I<sub>o</sub>", "A", 1, 10, 0.5, 10)] },
  { id: "flyloop", ch: 12, controls: [c("Io", "I<sub>o</sub>", "A", 0.5, 10, 0.5, 10), c("Vdc", "V<sub>dc</sub>", "V", 38, 60, 1, 49), c("Fp", "F<sub>p</sub>", "kHz", 0.3, 5, 0.1, 1, 1e3), c("Fz", "F<sub>z</sub>", "Hz", 50, 1000, 10, 300), c("C", "C<sub>o</sub>", "µF", 1000, 8000, 100, 5000, 1e-6)] },
];
export const initial = (p) => { const s = { ...(p.fixed || {}) }; for (const q of p.controls) s[q.key] = q.val * q.scale; if (p.toggle) s[p.toggle.key] = p.toggle.val; return s; };

// Challenges. keep: inputs that must hold these values (display units). need: [output, test, limit in SI].
// sol: display values, on top of keep and the start values, that meet every condition. test.mjs proves each one.
export const CHALLENGES = {
  mains: [
    { keep: { Vac: 220, Po: 300 }, need: [["Vst", "<=", 390]], sol: { sw: "open" } },
    { keep: { Vac: 120, Po: 500 }, need: [["Vlo", ">=", 268]], sol: { C: 760 } },
    { keep: { Vac: 120, Po: 300 }, need: [["Iline", "<=", 15], ["Vlo", ">=", 240]], sol: { C: 340 } }],
  block: [
    { keep: { Po: 150, f: 100, off: 0, Vdc: 272 }, need: [["droop", "<=", 0.05]], sol: { Cb: 1.05 } },
    { keep: { Cb: 0.49, off: 0, Vdc: 272 }, need: [["Po", ">=", 300], ["droop", "<=", 0.105]], sol: { Po: 300, f: 200 } },
    { keep: { Cb: 0.2, Po: 150, Vdc: 272 }, need: [["droop", "<=", 0.1]], sol: { f: 260 } }],
  shoot: [
    { keep: { ts: 3, f: 50 }, need: [["dead", ">=", 0]], sol: { share: 70 } },
    { keep: { ts: 1, share: 80 }, need: [["f", ">=", 1e5], ["dead", ">=", 0]], sol: { f: 100 } },
    { keep: { share: 90 }, need: [["f", ">=", 4e5], ["dead", ">=", 0]], sol: { f: 400, ts: 0.1 } }],
  bridge: [
    { keep: { Vac: 120, Po: 1000, trans: 15 }, need: [["Ip", "<=", 6]], sol: { kind: "full" } },
    { keep: { Vac: 120, Po: 500 }, need: [["Vq", "<=", 400]], sol: { trans: 7 } },
    { keep: { Vac: 120, trans: 15 }, need: [["Po", ">=", 1000], ["qn", "<=", 2], ["Ip", "<=", 12]], sol: { Po: 1000 } }],
  master: [
    { keep: { Im: 1, Is: 2, Vdc: 48, Ns: 9 }, need: [["Vs", ">=", 14.8]], sol: { Lm: 10 } },
    { keep: { Im: 20, Is: 2, Vdc: 48, Lm: 2.5 }, need: [["Vs", ">=", 11.5], ["Vs", "<=", 12.5]], sol: { Ns: 7 } },
    { keep: { Im: 20, Vdc: 48, Ns: 9, Lm: 2.5 }, need: [["Vs", ">=", 18]], sol: { Is: 0.2 } }],
  walk: [
    { keep: { dt: 50, gap: 0, Po: 200 }, need: [["uneven", "<=", 0.2]], sol: { Rx: 140 } },
    { keep: { dt: 50, Rx: 0, Po: 200 }, need: [["Bpk", "<=", 0.25]], sol: { gap: 8 } },
    { keep: { dt: 100, Po: 200 }, need: [["Bpk", "<=", 0.25], ["Pr", "<=", 6.5]], sol: { Rx: 100, gap: 4 } }],
  pheat: [
    { keep: { Po: 150, f: 50, Vhi: 60 }, need: [["P", "<=", 5]], sol: { Ts: 0.05 } },
    { keep: { Po: 150, Ts: 0.3, Vhi: 60 }, need: [["ratio", "<=", 1]], sol: { f: 10 } },
    { keep: { Po: 400, f: 50, Vhi: 60 }, need: [["P", "<=", 13.6]], sol: { Ts: 0.07 } }],
  reset: [
    { keep: { Po: 200, Vlo: 38, Vhi: 60 }, need: [["Ip", "<=", 14], ["rule", "is", true]], sol: { n: 0.6, D: 0.5 } },
    { keep: { Po: 200, Vlo: 38, Vhi: 60 }, need: [["Vms", "<=", 130], ["rule", "is", true]], sol: { n: 1.5, D: 0.32 } },
    { keep: { Po: 200, Vlo: 38, Vhi: 100 }, need: [["Vms", "<=", 250], ["Ip", "<=", 17.5], ["rule", "is", true]], sol: { n: 1.1, D: 0.38 } }],
  ends: [
    { keep: { Vac: 240, Po: 400, trans: 15 }, need: [["Vq", "<=", 450]], sol: { kind: "double" } },
    { keep: { Vac: 120, trans: 15 }, need: [["Vq", "<=", 220], ["Ip", "<=", 5], ["Po", ">=", 200]], sol: { kind: "double", Po: 210 } },
    { keep: { Vac: 120, Vo: 200, trans: 15 }, need: [["Vfw", "<=", 250]], sol: { kind: "pair" } }],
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
  peak: [
    { keep: { Vdc: 18 }, need: [["hunt", "<=", 0.05], ["Iav", ">=", 9.9]], sol: { comp: 50 } },
    { keep: { Vdc: 18 }, need: [["left", "<=", 0.05]], sol: { comp: 100 } },
    { keep: { comp: 0 }, need: [["D", ">=", 0.42], ["left", "<=", 0.8]], sol: { Vdc: 28 } }],
  turnon: [
    { keep: { V1: 330, IL: 12.5, tr: 0.3, f: 50 }, need: [["Pq", "<=", 1], ["Vq", "<=", 450]], sol: { fit: "yes" } },
    { keep: { V1: 330, IL: 12.5, tr: 0.3 }, need: [["Pt", "<=", 16]], sol: { f: 25 } },
    { keep: { V1: 330, IL: 12.5, f: 200, fit: "yes" }, need: [["chg", ">=", 0.95], ["Vq", "<=", 520], ["Pq", "<=", 8]], sol: { Rc: 15 } }],
  overlap: [
    { keep: { Po: 2000, tf: 0.3 }, need: [["Pq", "<=", 70], ["Ish", "<=", 0], ["Pz", "<=", 0]], sol: { kind: "cfed", ov: 0.2 } },
    { keep: { Po: 2000, kind: "full" }, need: [["Pq", "<=", 40], ["Ish", "<=", 0]], sol: { tf: 0.1 } },
    { keep: { kind: "cfed" }, need: [["Po", ">=", 4000], ["Pe", "<=", 40], ["Pz", "<=", 0]], sol: { Po: 4000, tf: 0.15, ov: 0.5 } }],
  feed: [
    { keep: { Vdc: 200, Po: 2000 }, need: [["Ton", ">=", 7e-6]], sol: { mode: "wide" } },
    { keep: { Po: 2000, mode: "narrow" }, need: [["Vq", "<=", 240], ["Irms", "<=", 15.5]], sol: { Vdc: 136 } },
    { keep: { Po: 2000 }, need: [["gapI", "<=", 0], ["Irms", "<=", 13]], sol: { mode: "wide", Vdc: 150 } }],
  xcore: [
    { keep: { core: "E55", f: 200 }, need: [["rise", "<=", 40], ["Po", ">=", 3000]], sol: { B: 650 } },
    { keep: { core: "EC35" }, need: [["Po", ">=", 500], ["rise", "<=", 40]], sol: { f: 200, B: 900, Dc: 400 } },
    { keep: { core: "813E343", B: 1600, Dc: 500 }, need: [["rise", "<=", 30], ["Po", ">=", 70]], sol: { f: 115 } }],
  layers: [
    { keep: { p: 2, f: 100 }, need: [["over", "<=", 1.05]], sol: { h: 9 } },
    { keep: { p: 6, f: 100 }, need: [["Fr", "<=", 1.5]], sol: { h: 5 } },
    { keep: { h: 36, f: 100 }, need: [["Fr", "<=", 4.1]], sol: { p: 1 } }],
  gap: [
    { keep: { Io: 10, Vdc: 25, f: 25 }, need: [["gap", "<=", 1.05e-3], ["Bpk", "<=", 0.25]], sol: { rip: 60, N: 15 } },
    { keep: { Io: 10, Vdc: 25, rip: 20 }, need: [["rise", "<=", 30], ["Bpk", "<=", 0.25]], sol: { f: 35, N: 27 } },
    { keep: { Io: 20, Vdc: 25, rip: 10, f: 25 }, need: [["Bpk", "<=", 0.25]], sol: { N: 72 } }],
  kool: [
    { keep: { Io: 10, f: 25 }, need: [["L", ">=", 1.2e-3]], sol: { N: 222 } },
    { keep: { Io: 20, f: 25 }, need: [["L", ">=", 0.8e-3]], sol: { N: 190 } },
    { keep: { Io: 10, f: 25 }, need: [["pct", ">=", 0.9], ["L", ">=", 0.29e-3]], sol: { N: 105 } }],
  powder: [
    { keep: { mix: 40, Idc: 10 }, need: [["ratio", ">=", 0.85], ["ratio", "<=", 1.15]], sol: { N: 84 } },
    { keep: { Idc: 10 }, need: [["total", "<=", 6], ["L", ">=", 0.6e-3]], sol: { mix: 60, N: 66 } },
    { keep: { mix: 40, Idc: 3 }, need: [["total", "<=", 4.2]], sol: { N: 118 } }],
  swing: [
    { keep: { Io: 15, f: 25 }, need: [["L", ">=", 1e-3]], sol: { N: 116 } },
    { keep: { Io: 10, f: 25 }, need: [["ratio", ">=", 4.5]], sol: { N: 125 } },
    { keep: { Io: 10, f: 25 }, need: [["P", "<=", 5], ["L", ">=", 0.8e-3]], sol: { N: 75 } }],
  off: [
    { keep: { Po: 150, Vdc: 184, f: 100, hang: 0 }, need: [["P", "<=", 5]], sol: { tf: 70 } },
    { keep: { Po: 150, Vdc: 184, tf: 300 }, need: [["P", "<=", 6]], sol: { f: 30 } },
    { keep: { Po: 150, Vdc: 184, f: 100, hang: 75 }, need: [["P", "<=", 19.1]], sol: { tf: 150 } }],
  rcd: [
    { keep: { tf: 300, Vdc: 184 }, need: [["Pq", "<=", 2.8], ["v0", "<=", 10]], sol: { C: 2, R: 500 } },
    { keep: { tf: 300, Vdc: 184 }, need: [["total", "<=", 11]], sol: { C: 0.8 } },
    { keep: { tf: 100, Vdc: 184 }, need: [["total", "<=", 5.7], ["peak", "<=", 700]], sol: { C: 0.7, R: 1400 } }],
  spike: [
    { keep: { bias: "none", L: 15, Ip: 3.45 }, need: [["margin", ">=", 0]], sol: { C: 2.6 } },
    { keep: { bias: "none", C: 1.4, Ip: 3.45 }, need: [["margin", ">=", 0]], sol: { L: 8 } },
    { keep: { bias: "rev", L: 15, Ip: 8 }, need: [["margin", ">=", 0]], sol: { C: 2.4 } }],
  lossless: [
    { keep: { C: 3, Vdc: 184 }, need: [["I1", "<=", 0.65], ["done", "is", true]], sol: { L1: 290 } },
    { keep: { Vdc: 184 }, need: [["Pq", "<=", 2], ["done", "is", true]], sol: { C: 2.4 } },
    { keep: { C: 6, Vdc: 184 }, need: [["done", "is", true], ["I1", "<=", 1.25]], sol: { L1: 140 } }],
  clamp: [
    { keep: { on: "no", L: 15 }, need: [["peak", "<=", 450]], sol: { C: 2.6 } },
    { keep: { L: 15 }, need: [["Pr", "<=", 4], ["peak", "<=", 400]], sol: { on: "yes", C: 0.5 } },
    { keep: { on: "yes", L: 15, Lt: 5 }, need: [["peak", "<=", 430]], sol: { C: 3 } }],
  lcf: [
    { keep: { esr: "yes", f: 20, L: 15, C: 2600 }, need: [["g", "<=", -45]], sol: { RC: 25 } },
    { keep: { esr: "yes", L: 15 }, need: [["lag", "<=", 120], ["f", "<=", 5e3]], sol: { RC: 65, f: 4.8 } },
    { keep: { L: 15, C: 2600 }, need: [["g", ">=", 20]], sol: { f: 0.8, Io: 0.5, esr: "no" } }],
  type2: [
    { keep: { RC: 65, C: 2600, Io: 10 }, need: [["rip", "<=", 0.45], ["pm", ">=", 45]], sol: { F: 10 } },
    { keep: { RC: 30, C: 2600, Io: 10 }, need: [["pm", ">=", 45]], sol: { F: 34, K: 7 } },
    { keep: { K: 4, RC: 65, C: 6000, Io: 10 }, need: [["pm", ">=", 47]], sol: { F: 38 } }],
  type3: [
    { keep: { RC: 0, C: 2600, Io: 10 }, need: [["pm", ">=", 60], ["g120", ">=", 54]], sol: { K: 7.5, F: 12 } },
    { keep: { RC: 0, C: 1300, Io: 10, F: 10 }, need: [["pm", ">=", 50]], sol: { K: 8 } },
    { keep: { RC: 0, K: 5, F: 10, Io: 10 }, need: [["dip", "<=", 0.05], ["pm", ">=", 40]], sol: { C: 4000 } }],
  cond: [
    { keep: { drop: 25, Io: 10 }, need: [["safe", "is", true], ["K", "<=", 8]], sol: { K: 7 } },
    { keep: { Io: 10 }, need: [["cond", "is", false], ["g120", ">=", 49]], sol: { K: 9.5 } },
    { keep: { Io: 1 }, need: [["cond", "is", false]], sol: { K: 15 } }],
  flyloop: [
    { keep: { Io: 1, Vdc: 49 }, need: [["Fc", ">=", 5e3], ["pm", ">=", 60]], sol: { C: 2800 } },
    { keep: { Io: 10, Vdc: 38, C: 5000 }, need: [["settle", "<=", 60e-6]], sol: { Fp: 0.3 } },
    { keep: { Io: 10, Vdc: 49, C: 5000 }, need: [["g120", ">=", 55], ["pm", ">=", 75]], sol: { Fz: 1000 } }],
};
export const meets = (s, r, [k, op, v]) => { const q = k in r ? r[k] : s[k]; return op === "is" ? q === v : op === ">=" ? q >= v * (1 - 1e-9) : q <= v * (1 + 1e-9); };
