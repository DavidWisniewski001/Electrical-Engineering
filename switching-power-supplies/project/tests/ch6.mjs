import * as ch from "../src/ch6.mjs"; import { tester } from "./check.mjs";
const t = tester(ch), { near, run, each, int } = t, a = run("scr");
near("p247 turns ratio", (0.6 * 270) / 2 / 50, 1.62, 1e-9); near("p247 impedance", a.Z, 3.34, 0.01); near("p247 peak A", a.Ipk, 64.7, 0.1); near("p248 diode peak, a quarter", a.Id, 16.2, 0.1); near("p248 RMS A", a.Irms, 22.9, 0.1); near("p245 resonant period us", a.tr * 1e6, 20, 0.1); near("p244 no gap at full load: rate kHz", a.f / 1e3, 25, 0.2);
near("p246 the quarter follows from E = 0.6 of half the input", run("scr", { Io: 20 }).Id / run("scr", { Io: 20 }).Ipk, 0.25, 1e-9);
// Table 6.1: twice the input over (1 - tr/tt), when the capacitor just runs empty.
for (const [q, b] of [[0.7, 911], [0.6, 690], [0.5, 552], [0.4, 455], [0.3, 393]]) near("Table 6.1 at " + q, (2 * 138) / (1 - q), b, 10);
const bk = run("single", { N: 8.44, C: 0.024e-6, L: 275e-6 }); near("p254 impedance", bk.Z, 107.8, 1); console.log("the example's own parts: rate", bk.f, "peak", bk.Vmax, "latched", bk.latch);
near("p254 parts do not release", +bk.latch, 1, 0);
{ const r = run("cuk", { D: 0.6, Vdc: 10 }); near("Eq 6.18", r.Vo, 15, 1e-9); near("Eq 6.16b", r.Vp, 25, 1e-9); const q = run("cuk", { wind: "one", k: 0.98 }); near("equal coupled windings keep half the ripple", q.dI1, 0.6 / 1.98, 1e-9); near("null at k = sqrt(L2/L1)", run("cuk", { wind: "one", k: 0.8, L2: 128e-6 }).dI1, 0, 1e-9); }
near("p270 voltage-fed, V", run("royer", { ts: 1e-6 }).Vo, 10.99, 0.4); near("p270 voltage-fed, efficiency %", run("royer").eff * 100, 50.6, 1.5); near("p270 mA in", run("royer").Iin * 1e3, 124, 8);
for (const [V, vo, e, i] of [[38, 11.24, 69.6, 96], [50, 15.05, 71.4, 127], [60, 18.08, 72.7, 151]]) { const r = run("royer", { fed: "cur", Vdc: V, Ro: 49.8 }); near("Table 6.2 output at " + V, r.Vo, vo, 0.07 * vo); near("Table 6.2 efficiency", r.eff * 100, e, 2.7); }
near("Eq 6.22 kHz", (38 * 1e8) / (2 * 54 * 1100) / 1e3, run("royer", { fed: "cur", Vdc: 38 }).f / 1e3, 0.01);
const Q = ["Q1", "Q2", "D1", "D2", "D3", "D4"];
each("scr", 300, { volts: ["L1", "T1"], amps: ["C3", "C1", "C2", "Co"], semi: Q, tol: 0.02, more: (s, r, g, say) => { const P = int(g("Q1").i) - int(g("D3").i); if (r.ok && Math.abs(P * s.Vdc - s.Io * 50) > 0.02 * s.Io * 50) say("power", P * s.Vdc, s.Io * 50); if (r.ok && Math.abs(Math.sqrt(int(g("Q1").i.map(([x, y]) => [x, y * y]))) - r.Irms) > 0.02 * r.Irms) say("RMS"); } });
let live = 0; each("single", 600, { volts: ["L3", "L2"], amps: ["C1", "Co"], semi: Q, tol: 0.03, more: (s, r, g, say) => { if (r.latch) return; live++; const P = r.I * s.Vdc; if (Math.abs(P - s.Io * 49) > 0.04 * s.Io * 49) say("power", P, s.Io * 49); } }); console.log("single: working settings", live);
each("cuk", 300, { volts: ["L1", "L2"], amps: ["C1", "Co", "Cin"] }); each("royer", 300, { volts: ["L1", "T1"], amps: ["Co"], semi: Q, more: (s, r, g, say) => { const P = int(g("Q1").i) + int(g("Q2").i); if (Math.abs(P * s.Vdc - r.Pin) > 0.01 * r.Pin) say("input", P * s.Vdc, r.Pin); if (r.Po > r.Pin) say("free energy"); } });
t.done(6);
