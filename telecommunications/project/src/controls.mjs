// The inputs of each problem: ranges, steps and the starting values. Words are in strings.js.
const r = (key, min, max, step, value) => ({ key, min, max, step, value });
const o = (key, options, value) => ({ key, options: options.map((x) => [x]), value });
export const CONTROLS = {
  levels: [r("s0", -30, 6, 1, -10), r("lx", -30, 10, 1, -22), r("noise", -90, -40, 1, -72), r("n", 1, 60, 1, 12)],
  loop: [r("kft", 3, 60, 0.5, 15), o("awg", [26, 24, 22, 19], 26), o("loaded", [false, true], false), o("volts", [48, 84, 96], 48)],
  trunks: [r("calls", 20, 900, 10, 400), r("hold", 0.5, 5, 0.1, 2.5), r("n", 1, 60, 1, 30), o("target", [0.001, 0.005, 0.01, 0.02, 0.05], 0.001)],
  frame: [r("slots", 4, 40, 1, 24), r("bits", 4, 12, 1, 8), r("framing", 0, 8, 1, 1), r("rate", 4000, 16000, 500, 8000), o("signaling", ["robbed", "slot"], "robbed")],
  slips: [o("far", ["s1", "s2", "hold3", "s3", "s4"], "hold3"), o("near", ["perfect", "s1", "s2", "hold3", "s3"], "perfect"), o("opposed", [true, false], true), r("days", 0.01, 2, 0.01, 1), r("links", 1, 12, 1, 1)],
  echo: [r("miles", 50, 3500, 1, 578), o("medium", ["radio", "fiber", "carrier", "pair", "loaded"], "carrier"), r("loss", 0, 15, 0.5, 7), r("zl", 100, 1800, 4, 336)],
  microwave: [r("miles", 5, 40, 0.5, 21), r("ghz", 2, 11, 0.1, 4.1), r("dish", 2, 12, 0.5, 6.5), r("watts", 0.5, 10, 0.5, 2), o("mod", ["qpsk", "qam16", "qam64"], "qam64"), o("k", [1.33, 1, 0.66], 1.33)],
  fiber: [r("km", 5, 250, 1, 161), o("mbps", [34, 45, 140, 274, 650, 1200], 140), o("window", [1550, 1330], 1550), r("gain", 0, 40, 1, 40), r("margin", 0, 8, 0.5, 4), r("width", 0.1, 4, 0.1, 0.5)],
  voip: [o("codec", ["g711", "g726", "g728", "g729"], "g711"), r("frames", 1, 6, 1, 1), o("line", [64, 128, 256, 512, 1544], 1544), r("routers", 0, 12, 1, 4), r("queue", 0, 150, 5, 20), r("km", 0, 20000, 250, 5000)],
  cells: [o("n", [3, 4, 7, 9, 12, 13], 7), o("sectors", [1, 3, 6], 1), r("radius", 0.6, 10, 0.2, 6), r("slope", 2, 5, 0.1, 4)],
};
export const defaults = (id) => Object.fromEntries(CONTROLS[id].map((c) => [c.key, c.value]));
