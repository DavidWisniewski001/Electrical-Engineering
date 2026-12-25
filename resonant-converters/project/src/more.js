// Interactive layer: part ids for touch and drag, goals, faults. Words are in strings2.js.
const IDS = {
  tank: ["v", "", "", "L", "C", "R_i", "I_m", "f", ""],
  hb: ["V_I", "", "", "Q_1", "D_1", "Q_2", "D_2", "L", "C", "R_i", "f", "P", "", ""],
  sw: ["Q", "Q", "C_ds", "f"],
  rect: ["n:1", "", "", "C_c", "D_1", "D_2", "C_f", "R_L", "η", "", ""],
  ripple: ["", "", "D_1", "C_f", "R_L", "f", "", ""],
  src: ["V_I", "", "", "Q_1", "Q_2", "L", "C", "D_1", "D_2", "C_f", "R_L", "f", "V_O", "", ""],
};
// which control a part changes when it is dragged sideways
const GRAB = {
  tank: { L: "L", C: "C", R_i: "Ri", f: "f" }, hb: { V_I: "Vi", R_i: "Ri", f: "f" }, sw: { Q: "C25", C_ds: "Vi", f: "f" },
  rect: { D_1: "VF", D_2: "VF", R_L: "Io" }, ripple: { C_f: "Cf", R_L: "Io", f: "f" }, src: { V_I: "Vi", R_L: "RL", f: "f" },
};
// live numbers to show for a part
const SHOW = {
  tank: { v: ["Im", "psi"], L: ["VL"], C: ["VC"], R_i: ["Po", "eta"], f: ["f0", "psi"], I_m: ["Im"] },
  hb: { V_I: ["Ii"], Q_1: ["Im"], Q_2: ["Im"], D_1: ["psi"], D_2: ["psi"], L: ["Im"], C: ["VC"], R_i: ["Po", "eta"], f: ["f0", "psi"], P: ["Po"] },
  sw: { Q: ["Pon", "Psw"], C_ds: ["Cds", "Q", "Wj"], f: ["Psw"] },
  rect: { "n:1": ["Ri", "MVR"], C_c: ["IDM"], D_1: ["PD", "IDM"], D_2: ["PD", "IDM"], C_f: ["PC"], R_L: ["Po"], η: ["eta"] },
  ripple: { D_1: ["VE"], C_f: ["VE", "VC", "pp"], R_L: ["pp"], f: ["VC"] },
  src: { V_I: ["Im"], Q_1: ["Im"], Q_2: ["Im"], L: ["QL", "Im"], C: ["VC"], D_1: ["Im"], D_2: ["Im"], C_f: ["Vo"], R_L: ["Po", "Ri"], f: ["Vo"], V_O: ["Vo"] },
};
const near = (a, b, tol) => Math.abs(a - b) <= tol, eq = (a, b) => Math.abs(a / b - 1) < 0.002;
const GOALS = {
  tank: [(s, o) => near(o.f0, 7e5, 1e4) && Math.abs(o.psi) < 6, (s, o) => o.VC >= 1000, (s, o) => o.QL >= 10 && o.Po >= 50],
  hb: [(s, o) => eq(s.Ri, HB.Ri) && eq(s.Vi, 100) && near(o.Po, 25, 1) && o.psi > 0, (s, o) => o.Po >= 100 && o.Im <= 2.5 && o.psi > 0, (s, o) => !s.parts && o.eta >= 0.95 && o.Po >= 50 && o.QL >= 2.5],
  sw: [(s, o) => s.below && s.Vi >= 300 && o.Psw < 0.3, (s, o) => eq(s.C25, 220e-12) && near(o.Q, 48e-9, 1e-9), (s, o) => s.Vi >= 300 && s.f >= 4.975e5 && o.Psw < 1],
  rect: [(s, o) => near(s.Vo, 5, 0.1) && s.Io >= 9.95 && o.eta >= 0.8, (s, o) => near(o.Ri, 24.6, 1), (s, o) => near(s.VF, 0.5, 0.005) && near(s.RF, 0.025, 0.0005) && o.Po >= 300 && o.PD < 10],
  ripple: [(s, o) => s.Io >= 0.398 && o.pp <= 0.03, (s, o) => s.Io >= 0.398 && s.Cf <= 3.015e-6 && o.Vr <= 0.07, (s, o) => s.Io >= 1.99 && o.Vr <= 0.07],
  src: [(s, o) => near(s.RL, 400, 10) && near(o.Vo, 100, 2), (s, o) => near(s.Vi, 130, 1) && near(s.RL, 200, 5) && near(o.Vo, 100, 2) && o.psi > 0, (s, o) => near(s.RL, 100, 3) && near(o.Vo, 100, 2) && o.psi > 0],
};
const FUSE = 10; // amperes, added for the lesson
const FAULT = { hb: "Ri", src: "RL" };
// Hold-it-steady challenge: the same disturbances every time, so runs can be compared
const GAME = { T: 40, tau: 0.35, tol: 5,
  load: (t) => [200, 330, 210, 520, 280, 600, 240, 400][Math.min(7, Math.floor(t / 5))],
  vin: (t) => 180 + 9 * Math.sin(t / 40 * 4 * Math.PI),
  auto: (c, vo, dt) => { const e = clamp(vo / 100 - 1, -0.5, 0.8); c.i = clamp(c.i * (1 + 1.1 * e * dt), 100500, 3e5); return clamp(c.i * (1 + 0.12 * e), 100500, 3e5); } };
