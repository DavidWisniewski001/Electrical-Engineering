import * as ch from "../src/ch14.mjs"; import { tester } from "./check.mjs";
const t = tester(ch), { near, run, each } = t, L = (I5, I2) => run("ledge", { I5, I2 }), F = (I5, I2) => run("flyslave", { I5, I2 });
near("p653 23 V output at light load", L(1.64, 0.43).V2, 21.52, 0.05); near("p657 at 5 A", L(5, 0.425).V2, 22.97, 0.05); near("p643 at full load", L(8.13, 1.91).V2, 23.74, 0.05); near("p657 no ledge at 5 A, share of on-time", L(5, 0.425).cut, 0, 0.001); near("p656 L1 from the slope, uH", ((7.5 - 5) * 1.45) / 1.8, 2, 0.02);
near("p651 overlap W", ((4.2 * 85) / 6) * (0.045 / 5), 0.48, 0.06); near("p633 center of the ramp A", (3.12 * 80) / 38, 6.57, 0.01); near("p638 choke ripple A", ((16 - 5) * 2.4) / 17, 1.55, 0.01);
near("p665 15 V output, light", F(2.08, 0.39).V2, 19.39, 0.35); near("p665 15 V output, heavy", F(6.58, 0.5).V2, 25.8, 0.4); near("p664 output W, light", F(2.08, 0.39).Po, 17.7, 0.5); near("p663 output W, heavy", F(6.58, 0.5).Po, 45.7, 0.5);
each("ledge", 300, { volts: ["T1", "L", "L2"], amps: ["Co", "C2"], semi: ["D1", "D3"], tol: 0.02 }); each("rering", 200, { amps: ["C6"], tol: 0.05 }); each("flyslave", 300, { volts: ["T1"], amps: ["Co", "C2", "Cin"], semi: ["D1", "D3"], tol: 0.02 });
t.done(14);
