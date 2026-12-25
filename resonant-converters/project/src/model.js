// Pure models. SI units in, SI units out.
const PI = Math.PI, W = 2 * Math.PI;
const M_ = {};
// Problems 6.1-6.4: series tank driven by a sine source
M_.tank = ({ L, C, Ri, f, Vm = 100, rL = 1.4, rC = 0.05 }) => {
  const r = rL + rC, R = Ri + r, w0 = 1 / Math.sqrt(L * C), f0 = w0 / W, Z0 = Math.sqrt(L / C);
  const w = W * f, X = w * L - 1 / (w * C), Z = Math.hypot(R, X), Im = Vm / Z;
  return { f0, Z0, QL: Z0 / R, Q0: Z0 / r, QLo: Z0 / rL, QCo: Z0 / rC, X, Z, psi: Math.atan2(X, R) * 180 / PI, Im,
    VL: Im * w * L, VC: Im / (w * C), VR: Im * Ri, P: Im * Im * R / 2, Po: Im * Im * Ri / 2, Pr: Im * Im * r / 2, Qx: Im * Im * w * L / 2, eta: Ri / R, R, r };
};
// Example 6.2: half-bridge inverter. L and C come from the book's own design equations.
M_.hbDesign = () => {
  const Vi = 100, P = 50, f = 110e3, QL = 5.5, psi = 30 * PI / 180, eta = 0.9;
  const Pi = P / eta, R = 2 * Vi * Vi / (PI * PI * Pi) * Math.cos(psi) ** 2, Ri = eta * R, r = R - Ri;
  const t = Math.tan(psi) / QL, fr = (t + Math.sqrt(t * t + 4)) / 2, f0 = f / fr, w0 = W * f0;
  return { Pi, R, Ri, r, fr, f0, L: QL * R / w0, C: 1 / (w0 * QL * R), Ii: Pi / Vi, Vmax: 2 * Vi * QL / PI };
};
const HB = M_.hbDesign();
M_.hb = ({ Vi, f, Ri, parts = 0 }) => {
  const { L, C } = HB, w = W * f, rDS = 0.5, rL = w * L / 300, rC = 1 / (w * C * 1200);
  const rp = rDS + rL + rC, r = parts ? rp : HB.r, R = Ri + r, X = w * L - 1 / (w * C), Z = Math.hypot(R, X);
  const Im = 2 * Vi / PI / Z, psi = Math.atan2(X, R), w0 = 1 / Math.sqrt(L * C), Z0 = Math.sqrt(L / C);
  const Po = Im * Im * Ri / 2, Pr = Im * Im * r / 2;
  return { f0: w0 / W, Z0, r, rp, rDS, rL, rC, R, X, Z, Im, psi: psi * 180 / PI, QL: Z0 / R, Po, Pr, Pi: Po + Pr, Ii: Im * Math.cos(psi) / PI,
    VC: Im / (w * C), VL: Im * w * L, eta: Ri / R, Pmax: 2 * Vi * Vi * Ri / (PI * PI * R * R), Imax: 2 * Vi / (PI * R) };
};
// Example 6.1: charge and loss in the MOSFET output capacitance
M_.sw = ({ Vi, f, C25, below = 1 }) => {
  const Cds = 5 * C25 / Math.sqrt(Vi), Q = 2 * Vi * Cds, WI = Vi * Q, Wj = 2 / 3 * Cds * Vi * Vi;
  const PonB = f * Wj, PchB = f * (WI - Wj);
  return { Cds, C0: 6.7 * C25, Q, WI, Wj, Pon: below ? PonB : 0, Pch: below ? PchB : 0, Psw: below ? PonB + PchB : 0 };
};
// Example 2.1: Class D half-wave rectifier with transformer
const K4 = PI * PI / 4 - 1;
M_.rect = ({ Vo, Io, VF, RF, rC = 0.02, n = 5, etr = 0.96 }) => {
  const RL = Vo / Io, Po = Vo * Io, Pvf = 2 * VF * Io, Prf = 2 * PI * PI * Io * Io * RF / 4, PC = rC * Io * Io * K4;
  const eta = Po * etr / (Po + Pvf + Prf + PC), Pi = Po / eta;
  return { RL, Po, PD: (Pvf + Prf) / 2, Pvf, Prf, PC, Ptr: Pi * (1 - etr), Pi, eta, Ri: 2 * n * n * RL / (PI * PI * eta), MVR: PI * eta / (n * Math.SQRT2), IDM: PI * Io, IRm: PI * Io / n };
};
// Example 2.2: ripple across the output capacitor
M_.ripple = ({ f, Io, Cf, rC }) => {
  const N = 720, w = W * f, a = Io / (w * Cf), es = [], vc = [], tot = [];
  for (let i = 0; i <= N; i++) {
    const t = i / N * W;
    es.push(t < PI ? rC * Io * (PI * Math.sin(t) - 1) : -rC * Io);
    vc.push(t < PI ? a * (PI * (1 - Math.cos(t)) - t) - PI * Io / (2 * w * Cf) : a * (2 * PI - t) - PI * Io / (2 * w * Cf));
    tot.push(es[i] + vc[i]);
  }
  const pp = (v) => Math.max(...v) - Math.min(...v);
  const VC = 0.55 * Io / (f * Cf), VE = PI * rC * Io;
  return { VC, VE, Vr: VC + VE, pp: pp(tot), ppC: pp(vc), es, vc, tot, IDM: PI * Io };
};
M_.ripple.Cmin = ({ f, Io, rC, Vr }) => { const v = Vr - PI * rC * Io; return v > 0 ? 0.55 * Io / (f * v) : Infinity; };
// Example 15.2: the whole converter. L and C from the book's design steps.
M_.srcDesign = () => {
  const Vi = 180, Vo = 100, RL = 200, VF = 0.7, RF = 0.1, rC = 0.025, f0 = 100e3, x = 1.1, eI = 0.92;
  const loss = 1 + 2 * VF / Vo + PI * PI * RF / (2 * RL) + rC / RL * K4, eR = 1 / loss, Ri = 2 * RL / (PI * PI) * loss;
  const MVR = PI * eR / Math.SQRT2, MVr = Vo / Vi / (Math.SQRT2 / PI * MVR), QL = Math.sqrt((eI / MVr) ** 2 - 1) / (x - 1 / x), R = Ri / eI, w0 = W * f0;
  return { eR, Ri, MVR, MVr, QL, R, r: R - Ri, L: QL * R / w0, C: 1 / (w0 * QL * R), f0, eta: eI * eR };
};
// The book prints 0.563 where its own numbers give 0.565, so QL is 6.78 there; the lesson uses the printed parts.
const SR = { L: 483.4e-6, C: 5.24e-9, r: 3.6, VF: 0.7, RF: 0.1, rC: 0.025 };
M_.src = ({ Vi, f, RL }) => {
  const { L, C, r, VF, RF, rC } = SR, w = W * f, X = w * L - 1 / (w * C), g = 2 / (PI * PI);
  const Rq = g * (RL + PI * PI * RF / 2 + rC * K4), E = 4 * VF / PI, V = 2 * Vi / PI, R = Rq + r;
  const a = R * R + X * X, b = 2 * E * R, c = E * E - V * V;
  const Im = (-b + Math.sqrt(b * b - 4 * a * c)) / (2 * a), Io = Im / PI, Vo = Io * RL, Ri = Rq + E / Im;
  const Po = Vo * Io, Pr = Im * Im * r / 2, Pd = 2 * VF * Io + PI * PI * Io * Io * RF / 2 + rC * Io * Io * K4, Z0 = Math.sqrt(L / C);
  return { f0: 1 / (W * Math.sqrt(L * C)), Z0, X, Im, Io, Vo, Ri, QL: Z0 / (Ri + r), psi: Math.atan2(X, Ri + r) * 180 / PI, Po, Pr, Pd, Pi: Po + Pr + Pd, eta: Po / (Po + Pr + Pd), eI: Ri / (Ri + r), eR: Po / (Po + Pd), VC: Im / (w * C), IDM: Im };
};
// Frequency above resonance that brings Vo back to `want`; null when it cannot be reached.
M_.src.regulate = ({ Vi, RL }, want) => {
  let lo = M_.src({ Vi, f: 1e5, RL }).f0, hi = 1e7;
  if (M_.src({ Vi, f: lo, RL }).Vo < want) return null;
  for (let i = 0; i < 60; i++) { const m = (lo + hi) / 2; M_.src({ Vi, f: m, RL }).Vo > want ? lo = m : hi = m; }
  return (lo + hi) / 2;
};
