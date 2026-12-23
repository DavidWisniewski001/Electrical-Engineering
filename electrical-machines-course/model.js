// Physics for every bench. Pure functions, SI units unless a name says otherwise.
// Each one is checked against the book's own examples in test.mjs.
const MU0 = 4e-7 * Math.PI, TAU = Math.PI * 2, RAD = Math.PI / 180;
const M = {
  // Ch 1: doubly-excited rotary device, inductances of Problem 1.8
  device: { La1: 2e-3, L0: 0.5, La2: 15 },
  deviceTorque(i1, i2, th) {
    const d = M.device;
    const syn = -i1 * i2 * d.L0 * Math.sin(th);
    const rel = -(i1 * i1 * d.La1 + i2 * i2 * d.La2) * Math.sin(2 * th);
    return { syn, rel, total: syn + rel };
  },

  // Ch 2: 150 kVA, 2400/240 V transformer of Problem 2.3
  xf: { S: 150e3, V1: 2400, V2: 240, R1: 0.2, R2: 0.002, X1: 0.45, X2: 0.0045, RFe: 10e3, Xm: 1555 },
  transformer(load, pf, lead, V1 = 2400) {
    const t = M.xf, a = t.V1 / t.V2, R = t.R1 + a * a * t.R2, X = t.X1 + a * a * t.X2;
    const Ir = t.S / t.V1, I = load * Ir, s = lead ? -Math.sqrt(1 - pf * pf) : Math.sqrt(1 - pf * pf);
    // solve |V2' + I(R+jX)| = V1 for V2'
    const along = I * (R * pf + X * s), across = I * (X * pf - R * s);
    const V2r = Math.sqrt(Math.max(0, V1 * V1 - across * across)) - along;
    const Pw = I * I * R, PFe = V1 * V1 / t.RFe, Pout = V2r * I * pf, Pin = Pout + Pw + PFe;
    const Iphi = V1 / t.Xm, Ife = V1 / t.RFe;
    const I1 = Math.hypot(I * pf + Ife, I * s + Iphi);
    return { V2: V2r / a, reg: (V1 - V2r) / V1 * 100, Pw, PFe, Pout, Pin, eta: Pin > 1 ? Pout / Pin : 0, I1, I2: I * a, I0: Math.hypot(Iphi, Ife), R, X, Ir };
  },

  // Ch 3: three-phase 6-4 SRM of Problem 3.3, idealised trapezoidal inductance
  sr: { Ns: 6, Nr: 4, beta: 30, Np: 80, g: 0.5e-3, D: 48e-3, L: 42e-3, Lu: 0.1 },
  srLa() { const s = M.sr; return MU0 * (2 * s.Np) ** 2 * (s.beta * RAD * s.D / 2 * s.L) / (2 * s.g); },
  // x = rotor angle in degrees relative to this phase, 0 = aligned, period 90
  srInductance(x) {
    const s = M.sr, La = M.srLa(), Lu = 0;
    let u = ((x + 45) % 90 + 90) % 90 - 45;
    const over = Math.max(0, 1 - Math.abs(u) / s.beta);
    const slope = Math.abs(u) < s.beta ? (u < 0 ? 1 : -1) * La / (s.beta * RAD) : 0;
    return { L: Lu + La * over, dL: slope, u };
  },
  srB: (i) => MU0 * 2 * M.sr.Np * i / (2 * M.sr.g),
  // phase k conducts while u is in [on, on+dwell]; on is degrees before (-) or after (+) alignment
  srPhase(theta, k, i, on, dwell) {
    const q = M.srInductance(theta + k * 30); // poles at 60 k, rotor pitch 90: phases fire A, C, B for forward motion
    const from = ((q.u - on) % 90 + 90) % 90;
    const cur = from < dwell ? i : 0;
    return { ...q, i: cur, T: 0.5 * cur * cur * q.dL };
  },
  srTorque(theta, i, on, dwell) { let T = 0; for (let k = 0; k < 3; k++) T += M.srPhase(theta, k, i, on, dwell).T; return T; },
  srAverage(i, on, dwell) {
    let s = 0, lo = 1e9, hi = -1e9; const n = 360;
    for (let j = 0; j < n; j++) { const T = M.srTorque((j + 0.5) * 90 / n, i, on, dwell); s += T; lo = Math.min(lo, T); hi = Math.max(hi, T); }
    return { avg: s / n, ripple: hi - lo, lo, hi };
  },

  // Ch 4: 22 kW, 220 V, 111 A, 1200 rpm, Ra = 0.1 ohm (Problem 4.7); series mode reuses the same frame, linear flux
  dc: { V: 220, I: 111, n: 1200, Ra: 0.1 },
  dcSolve(kind, V, field, Rx, T) {
    const d = M.dc, w0 = d.n * TAU / 60, k0 = (d.V - d.I * d.Ra) / w0, R = d.Ra + Rx;
    let Ia, k;
    if (kind === "series") {
      const c = k0 / d.I * field; Ia = Math.sqrt(Math.max(T, 0) / c); k = c * Ia;
    } else { k = k0 * field; Ia = T / k; }
    const E = V - Ia * R, w = k > 1e-6 ? E / k : Infinity;
    return { Ia, E, k, rpm: w * 60 / TAU, Pout: T * w, Pin: V * Ia, heat: Ia * Ia * R, Istall: V / R };
  },
  dcRated: () => { const d = M.dc; return (d.V - d.I * d.Ra) / (d.n * TAU / 60) * d.I; },

  // Ch 5: windings
  winding(q, p, y, nu = 1) {
    const tau = 3 * q, al = Math.PI / tau;
    const kd = Math.sin(q * nu * al / 2) / (q * Math.sin(nu * al / 2));
    const kp = Math.sin(nu * y / tau * Math.PI / 2);
    return { kd, kp, kw: kd * kp, tau, slots: 6 * p * q };
  },
  // current-sheet MMF (per unit of one coil's peak) of a double-layer winding at time angle wt
  mmf(q, p, y, wt) {
    const tau = 3 * q, S = 2 * p * tau, a = new Array(S).fill(0);
    const top = M.slotPhases(q, p);
    const cur = [Math.sin(wt), Math.sin(wt - TAU / 3), Math.sin(wt + TAU / 3)];
    for (let s = 0; s < S; s++) { const c = cur[top[s].ph] * top[s].sign; a[s] += c; a[(s + y) % S] -= c; }
    const F = []; let sum = 0;
    for (let s = 0; s < S; s++) { sum += a[s]; F.push(sum); }
    const mean = F.reduce((x, z) => x + z, 0) / S;
    return { F: F.map((f) => f - mean), slot: a, cur, top };
  },
  // mechanical angle where the winding's own field leaves the rotor most strongly (B = -F with current out of the page positive)
  fieldAxis(q, p, y, wt) {
    const { F } = M.mmf(q, p, y, wt), S = F.length; let a = 0, b = 0;
    F.forEach((f, s) => { const t = p * (s + 0.5) / S * TAU; a -= f * Math.cos(t); b -= f * Math.sin(t); });
    return Math.atan2(b, a) / p;
  },
  slotPhases(q, p) {
    const order = [[0, 1], [2, -1], [1, 1], [0, -1], [2, 1], [1, -1]], out = [];
    for (let s = 0; s < 6 * p * q; s++) { const b = order[Math.floor(s / q) % 6]; out.push({ ph: b[0], sign: b[1] }); }
    return out;
  },

  // Ch 6: 7.5 kW, 380 V, delta, 1450 rpm, 50 Hz cage motor of Example 6.3, eqn (6.99)
  im: { R1: 2.144, R2: 1.323, X1: 2.891, X2: 5.487, Xm: 116.3, V: 380, f: 50, p: 2, n: 1450 },
  imAt(s, { f = 50, v = 1, r2 = 1, star = false } = {}) {
    const m = M.im, k = f / m.f, ns = f / m.p, tau = m.X1 / m.Xm;
    const V = m.V * v / (star ? Math.sqrt(3) : 1), R2 = m.R2 * r2, X1 = m.X1 * k, X2 = m.X2 * k, Xm = m.Xm * k;
    if (Math.abs(s) < 1e-7) s = 1e-7;
    const D = (m.R1 + R2 / s * (1 + tau)) ** 2 + (X1 + X2 * (1 + tau)) ** 2;
    const T = 3 / (TAU * ns) * V * V * (R2 / s) / D;
    // input impedance of the T circuit, for current and power factor
    const a = R2 / s, b = X2, dn = a * a + (b + Xm) ** 2;
    const zr = m.R1 + (a * Xm * (b + Xm) - a * b * Xm) / dn, zx = X1 + (a * a * Xm + b * Xm * (b + Xm)) / dn;
    const Iph = V / Math.hypot(zr, zx), pf = zr / Math.hypot(zr, zx);
    const I2 = Iph * Xm / Math.hypot(a, b + Xm);
    return { T, Iph, Iline: star ? Iph : Iph * Math.sqrt(3), pf, P2w: 3 * I2 * I2 * R2, P1w: 3 * Iph * Iph * m.R1, ns: ns * 60, n: ns * 60 * (1 - s) };
  },
  imBreakdown(o = {}) {
    const m = M.im, k = (o.f ?? 50) / m.f, tau = m.X1 / m.Xm, R2 = m.R2 * (o.r2 ?? 1);
    const X = (m.X1 + m.X2 * (1 + tau)) * k, scr = R2 * (1 + tau) / Math.hypot(m.R1, X);
    return { scr, T: M.imAt(scr, o).T, Tgen: M.imAt(-scr, o).T };
  },
  imSlip(T, o = {}) { // stable slip for a load torque, or null if the motor stalls
    const b = M.imBreakdown(o);
    if (T >= b.T || T <= b.Tgen) return null;
    let lo = -b.scr, hi = b.scr;
    for (let i = 0; i < 60; i++) { const mid = (lo + hi) / 2; if (M.imAt(mid, o).T < T) lo = mid; else hi = mid; }
    return (lo + hi) / 2;
  },

  // Ch 7: 13.8 kV, 3000 rpm, Xs = 17 ohm generator of Problem 7.2 on an infinite bus. delta > 0 generates.
  sg: { V: 13800 / Math.sqrt(3), Xd: 17, Xq: 10, n: 3000 },
  sgAt(Ef, delta, salient) {
    const m = M.sg, Xd = m.Xd, Xq = salient ? m.Xq : m.Xd, V = m.V;
    const Id = (Ef - V * Math.cos(delta)) / Xd, Iq = V * Math.sin(delta) / Xq;
    const Psyn = 3 * V * Ef / Xd * Math.sin(delta), Prel = 1.5 * V * V * (1 / Xq - 1 / Xd) * Math.sin(2 * delta);
    const P = Psyn + Prel, Q = 3 * (V * Id * Math.cos(delta) - V * Iq * Math.sin(delta));
    const Ia = Math.hypot(Id, Iq), S = 3 * V * Ia;
    return { P, Q, Psyn, Prel, Ia, Id, Iq, pf: S > 1 ? Math.abs(P) / S : 1, T: P / (TAU * m.n / 60) };
  },
  sgMax(Ef, salient) { let best = { P: -1, d: 0 }; for (let d = 0; d <= Math.PI; d += 0.002) { const P = M.sgAt(Ef, d, salient).P; if (P > best.P) best = { P, d }; } return best; },
  sgDelta(Ef, P, salient) {
    const m = M.sgMax(Ef, salient); if (Math.abs(P) >= m.P) return null;
    let lo = 0, hi = m.d; for (let i = 0; i < 50; i++) { const c = (lo + hi) / 2; if (M.sgAt(Ef, c, salient).P < Math.abs(P)) lo = c; else hi = c; }
    return Math.sign(P) * (lo + hi) / 2;
  },

  // Ch 8: 42 V brushless motor of Problem 8.7 (kE = 0.021 V/rpm, R = 1 ohm); kT taken equal to kE in SI
  bl: { V: 42, kE: 0.021, R: 1, In: 10.5 },
  blkT: () => M.bl.kE * 60 / TAU,
  trap(e) { // trapezoidal EMF, unit height, 120 degree flat top, e in electrical degrees
    e = ((e % 360) + 360) % 360;
    if (e < 30) return e / 30; if (e < 150) return 1; if (e < 210) return (180 - e) / 30; if (e < 330) return -1; return (e - 360) / 30;
  },
  STEPS: [[0, 1], [0, 2], [1, 2], [1, 0], [2, 0], [2, 1]], // AB AC BC BA CA CB
  // line EMF seen by the conducting pair, per unit of its flat top
  blPair(e, step) { const [a, b] = M.STEPS[step], ph = (k) => M.trap(e - 120 * k); return (ph(a) - ph(b)) / 2; },
  blStep: (e) => Math.floor((((e - 30) % 360) + 360) % 360 / 60),
  blShape(adv) { let s = 0, lo = 9, hi = -9; for (let j = 0; j < 120; j++) { const e = 30 + (j + 0.5) / 2; const v = M.blPair(e, M.blStep(e + adv)); s += v; lo = Math.min(lo, v); hi = Math.max(hi, v); } return { avg: s / 120, ripple: hi - lo }; },
  blSolve(V, T, adv) {
    const g = M.blShape(adv).avg, k = M.blkT() * g, Ia = T / k, E = V - Ia * M.bl.R, rpm = E / k * 60 / TAU;
    return { Ia, rpm, Istall: V / M.bl.R, eta: V * Ia > 0 ? (T * rpm * TAU / 60) / (V * Ia) : 0, k };
  },
  gcd: (a, b) => (b ? M.gcd(b, a % b) : a),
};
if (typeof module !== "undefined") module.exports = { M, MU0, TAU, RAD };
