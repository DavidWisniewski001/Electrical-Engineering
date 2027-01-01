// Problems in order: controls with ranges and the starting values. Words are in strings.js, formulas in model.mjs.
const bit = (key) => ({ key, type: "choice", options: [0, 1] });
const range = (key, min, max, step, extra = {}) => ({ key, type: "range", min, max, step, ...extra });
const choice = (key, options) => ({ key, type: "choice", options });
const FAM = ["4000B", "74HC", "74HCT", "74AC", "74ACT", "74LS", "74AS"];
export const PROBLEMS = [
  { id: "lut", controls: [bit("A"), bit("B"), bit("C"), choice("op1", ["AND", "OR", "XOR"]), choice("op2", ["AND", "OR", "XOR"])], start: { A: 1, B: 1, C: 0, op1: "AND", op2: "OR" } },
  { id: "divider", controls: [range("clock", 5, 200, 5), range("count", 2000, 100000, 1000), range("stage", 0.05, 1, 0.05), range("gate", 0, 9, 1), range("now", 0, 19, 1, { play: 260 })], start: { clock: 50, count: 50000, stage: 0.2, gate: 1, now: 1 } },
  { id: "uart", controls: [range("byte", 0, 255, 1), range("error", -10, 10, 0.5), range("first", 16, 32, 1), choice("stops", [1, 2])], start: { byte: 253, error: 0, first: 24, stops: 1 } },
  { id: "levels", controls: [{ key: "driver", type: "select", options: FAM }, { key: "receiver", type: "select", options: FAM }, bit("pull"), range("noise", 0, 1.5, 0.05)], start: { driver: "74LS", receiver: "74HC", pull: 0, noise: 0 } },
  { id: "track", controls: [range("length", 10, 300, 5), range("width", 0.1, 5, 0.05), choice("thick", [17.5, 35, 70, 105]), { key: "metal", type: "select", options: ["Copper", "Aluminum", "Gold", "Silver", "Tin"] }, range("amps", 0, 3, 0.05)], start: { length: 100, width: 0.25, thick: 17.5, metal: "Copper", amps: 0.5 } },
  { id: "dac", controls: [range("code", 0, 7, 1), range("vfs", 1, 10, 0.5), range("scale", 0, 2.5, 0.1)], start: { code: 6, vfs: 5, scale: 1 } },
  { id: "adc", controls: [range("vin", 0, 5, 0.0125), range("bits", 3, 8, 1), range("step", 0, 8, 1, { play: 700 })], start: { vin: 3.2, bits: 3, step: 3 } },
  { id: "pi", controls: [range("kp", 0.5, 20, 0.5), range("ki", 0, 60, 1), range("rate", 10, 200, 10), bit("limit"), range("time", 0, 5, 0.05, { play: 50 })], start: { kp: 2, ki: 8, rate: 100, limit: 0, time: 3 } },
  { id: "cic", controls: [range("m", 2, 40, 1), range("density", -1, 1, 0.1), range("word", 6, 20, 1), choice("mode", ["saturate", "wrap"]), range("sample", 1, 24, 1, { play: 260 })], start: { m: 5, density: 0.6, word: 16, mode: "saturate", sample: 24 } },
  { id: "testing", controls: [range("vector", 0, 7, 1), choice("node", ["A", "B", "C", "N1", "N2", "Out2"]), choice("level", [0, 1]), { key: "set", type: "set" }], start: { vector: 6, node: "N1", level: 0, set: 64 } },
];
