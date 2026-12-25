import * as ch from "../src/ch9.mjs"; import { tester } from "./check.mjs";
const t = tester(ch), { near, run, each, int } = t; const g = run("gate");
near("p466 gate current for 50 ns, A", g.need, 0.924, 0.001); near("p466 at 0.924 A the gate takes 50 ns", g.tup * 1e9, 50, 1.2); near("p468 current rise ns", g.tri * 1e9, 5.3, 6);
const q = run("gate", { V: 60, C1: 2000e-12, C2: 200e-12 }); near("p466 effective capacitance pF", q.Ceff * 1e12, 3400, 1); near("p466 A", q.need, 0.68, 0.001);
near("p469 fall with 200 ohm, 3RC, us", 3 * 200 * 4500e-12 * 1e6, 2.7, 1e-9);
near("p485 divider V", run("spikeback").lim, 28.6, 0.1);
const r = run("rds"); near("p479 A", r.Ip, 3.45, 0.01); near("p479 ohm at 25", r.need, 0.49, 0.005); near("p480 ohm at 25, 5 degrees", r.needB, 0.78, 0.02); near("p480 RMS A", r.Irms, 0.632 * 3.45, 0.01);
{ const s = run("para", { mis: 0 }); near("equal parts share", s.sa, 0.5, 1e-9); const x = run("igbt", { f: run("igbt").fx }); near("losses cross", x.Pm, x.Pi, 1e-6 * x.Pm); }
const power = (s, r, g, say) => { if (r.latch) return; const a = g("Q1").v, b = g("Q1").i; let e = 0; for (let k = 1; k < a.length; k++) e += ((a[k][0] - a[k - 1][0]) * (2 * a[k][1] * b[k][1] + 2 * a[k - 1][1] * b[k - 1][1] + a[k][1] * b[k - 1][1] + a[k - 1][1] * b[k][1])) / 6; if (Math.abs(e - r.P) > 0.06 * r.P + 0.1) say("heat", e, r.P); };
each("gate", 400, { volts: ["L"], amps: ["Cin", "G"], semi: ["Q1", "D1"], more: power, tol: 0.02 });
each("spikeback", 300, { semi: ["Q1", "Dz", "Rg"] }); each("rds", 300, { volts: ["T1", "L"], amps: ["Co", "Cin"], semi: ["Q1", "D1", "D2", "D3"] });
each("para", 300, { volts: ["L"], amps: ["Cin"], semi: ["Qa", "Qb", "D1"] }); each("igbt", 300, { volts: ["L"], amps: ["Cin"], semi: ["Q1", "D1"], more: power });
t.done(9);
