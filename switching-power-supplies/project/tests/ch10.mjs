import * as ch from "../src/ch10.mjs"; import { tester } from "./check.mjs";
const t = tester(ch), { near, run, each, int } = t, r = run("magamp"), o = run("magamp", { mode: "off" });
near("p537 output V", r.Vout, 15, 1e-9); near("p537 firing us", r.tf * 1e6, 3, 1e-6); near("p537 blocking us", r.tb * 1e6, 1, 1e-6); near("p538 turns", (51 * 4e-6) / (0.118e-4 * 1.2), 14, 0.5); near("p538 whole turns", r.need, 15, 0); near("p539 RMS A", r.Irms, 5.48, 0.01); near("p539 circular mils", r.cmil, 2739, 1); near("p539 coercive mA", r.Ic * 1e3, 56.3, 0.1); near("p539 gain", r.gain, 178, 0.5); near("p539 loss W", o.Pc, 1, 0.03); near("p539 rise", o.rise, 40, 1); console.log("off:", o.Vout, o.leak);
const m = run("mapwm"); near("on-time by Faraday us", m.ton * 1e6, 8.3, 1e-6); near("output V", m.Vo, 5, 0.03);
const D = ["D1", "D2", "D3", "Q1", "Q2"];
each("magamp", 400, { volts: ["T1", "MA", "L"], amps: ["Co"], semi: D }); each("mapwm", 300, { volts: ["Ma", "Mb", "T1", "L"], amps: ["Co", "Cin"], semi: D, tol: 0.03 });
t.done(10);
