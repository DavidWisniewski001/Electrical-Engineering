// Every control: its key, book value and range. Wording lives in strings.js.
const r = (key, book, min, max, step) => ({ key, book, min, max, step });
const o = (key, book, opts) => ({ key, book, opts });
export const INPUTS = {
  core: [r("over", 5, 0, 20, 1), r("under", 5, 0, 10, 1), r("B", 1.7, 1.4, 1.9, 0.01), r("A", 0.22, 0.12, 0.4, 0.005)],
  loss: [r("B", 1.7, 1.3, 1.85, 0.01), r("t", 0.27, 0.18, 0.5, 0.01), r("g", 0, 0, 3, 0.1), o("lay", 2, [1, 2, 4]), o("f", 50, [50, 60])],
  inrush: [r("angle", 0, 0, 90, 1), r("resid", 0.8, 0, 0.9, 0.01), r("B", 1.7, 1.4, 1.8, 0.01), r("R", 0.9, 0.2, 5, 0.1)],
  reactance: [r("gap", 50, 25, 100, 1), r("T1", 70, 40, 110, 1), r("Hw", 1260, 900, 1700, 10), o("taps", 1, [1, 0])],
  strands: [r("t", 2.4, 1.2, 3.5, 0.1), r("n", 8, 2, 10, 1), r("turns", 3, 1, 6, 1), o("trans", 0, [0, 1])],
  plate: [r("I", 780, 100, 4000, 10), r("d", 150, 100, 400, 5), r("t", 6, 3, 20, 1), o("mat", "ms", ["ms", "ss"])],
  short: [r("Z", 10, 5, 20, 0.5), r("J", 3.5, 2, 5, 0.1), r("time", 2, 0.5, 4, 0.1), r("t", 2.5, 1.5, 4, 0.1), r("Ns", 24, 6, 48, 2)],
  surge: [o("wind", "cont", ["cont", "inter"]), r("tp", 1, 0.5, 4, 0.1), r("gap", 50, 25, 100, 1), o("grounded", 1, [1, 0])],
  insulation: [r("BIL", 550, 250, 1300, 10), r("gap", 50, 25, 140, 1), r("n", 4, 0, 6, 1), r("tb", 2, 1, 4, 0.5)],
  hot: [r("amb", 13.3, -10, 45, 0.1), r("oil", 60, 30, 65, 1), r("wind", 65, 50, 75, 1), r("H", 1.1, 1, 1.5, 0.05), r("hours", 6, 0, 12, 0.5), r("peak", 106, 80, 140, 1)],
};
