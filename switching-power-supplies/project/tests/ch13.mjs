import * as ch from "../src/ch13.mjs"; import { tester } from "./check.mjs";
const t = tester(ch), { near, run, each } = t, m = run("resfwd", { V: 120, Io: 4.2 }), r = run("resfwd");
near("p612 resonance MHz", r.fr / 1e6, 2.5, 0.01); near("p612 half period us", r.half * 1e6, 0.2, 0.001); near("p613 measured output V", m.Vo, 3.56, 0.3); near("p614 measured peak A", m.Ipk, 1.5, 0.1); near("p614 PWM peak A", (3.13 * 15) / 120, 0.39, 0.005); near("p611 drain V", r.Vq, 300, 12);
const g = (Q, fn) => 1 / Math.hypot(1, Q * (Math.PI * Math.PI / 8) * (fn - 1 / fn)); near("p620 series gain, Q 2 at 1.3", run("series", { f: 1.3 * run("series").fr }).G, 0.6, 0.02); near("p621 Q 1 at 1.62", g(1, 1.62), 0.6, 0.04); near("p621 Q 5 at 1.15, read from the chart", g(5, 1.15), 0.6, 0.11);
const D = ["D1", "D2", "D3"], HB = { volts: ["T1", "L1", "L", "C3", "C4"], amps: ["Co", "C1", "C2", "C3", "C4"], semi: D };
each("resfwd", 200, { volts: ["L", "T1"], amps: ["Cin"], semi: D, tol: 0.03, more: (s, r, g, say) => { const w = g("Lr").v; if (!r.Ioff && Math.abs(t.int(w)) > 0.03 * t.abs(w) + 0.5) say("Lr", t.int(w), t.abs(w)); } }); each("series", 200, HB); each("lcc", 250, HB); each("slip", 150, HB); each("zvs", 400, { ...HB, tol: 0.02 });
t.done(13);
