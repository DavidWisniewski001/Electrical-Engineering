import * as ch from "../src/ch8.mjs"; import { tester } from "./check.mjs";
const t = tester(ch), { near, run, each, int } = t; const { tau } = ch.B8;
// Section 8.2.2: the current reaches its value in 3, 0.69 and 0.4 time constants for overdrives of 1, 2 and 3.
near("p426 overdrive 2", run("drive", { Ib: 1.25, Ic: 10, beta: 16 }).tr / tau, 0.69, 0.005); near("p426 overdrive 3", run("drive", { Ib: 1.875, Ic: 10 }).tr / tau, 0.4, 0.01); near("Fig 8.5c storage, us", run("drive").ts * 1e6, 3, 0.4);
const b = run("baker"); near("p439 R1 current A", b.Ip, 0.656, 0.002); near("p439 magnetizing A", b.Im, 0.328, 0.002); near("p439 base current at the end A", b.Iend, 1.64, 0.01); near("p439 reverse A", b.Irev, 1.64, 0.01); near("p440 turns", b.Np, 23, 0.4);
near("p434 forward bias, 0.5 A and 3 A", 0.95 - 0.61, 0.34, 1e-9); near("the same from the model", run("baker", { beta: 28, Ic: 14, R1: 5.25 / 1.028 }).bias, 0.34, 0.03);
const p = run("baker", { clamp: "tap", n: 10, Vh: 15.75, R1: 16, L: 390e-6 }); near("p442 primary A", p.Ip, 0.328, 0.001); near("p442 magnetizing A", p.Im, 0.164, 0.001); near("p442 turns", p.Np, 35, 0.3); near("p442 with 509 uH, reverse A", run("baker", { clamp: "tap", n: 10, Vh: 15.75, R1: 16, L: 509e-6 }).Irev, 1.26, 0.01);
const q = run("prop"); near("p449 turns", q.Np, 36, 0); near("Eq 8.8a", 12 / 36, 0.333, 0.001); near("p449 C1 uF", ((4 * 12) / 12 / 36) * 0.3, 0.033, 0.001); near("p450 Lp uH", 10 / (2 * (1 / 36 + 0.033 / 10)), 162, 1.5); console.log("prop", q.i0, q.i1, q.vt, q.hold, q.kick, q.share, q.lo, q.Ph);
const Q = ["Q1", "Q2", "D1", "D2", "D3", "D4", "R1", "R2"];
each("drive", 300, { amps: ["Cin"], semi: ["Q1", "R1", "R2"], more: (s, r, g, say) => { if (r.end > r.T) say("does not finish", r.end); const P = int(g("Q1").p); if (Math.abs(P - r.Pq) > 0.04 * r.Pq + 0.3) say("heat", P, r.Pq); } });
each("baker", 400, { volts: ["T1", "P"], semi: Q, tol: 0.02, more: (s, r) => { if (r.Ton + r.tsw + r.treset > r.T) console.log("no reset", JSON.stringify(s)); } });
each("prop", 400, { volts: ["T1", "P"], amps: ["C1"], semi: ["Q2"], tol: 0.05 });
t.done(8);
