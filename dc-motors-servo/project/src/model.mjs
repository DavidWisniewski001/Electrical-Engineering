// Every formula in the lesson, as plain functions: inputs in, all outputs out.
// Book units go in (oz-in, V/krpm, oz-in-s²) and are converted to SI once, at the top of each function.
// Equation numbers refer to the 1977 Pergamon printing of the handbook.

/* ---------- units ---------- */
export const OZIN = 0.0070615518; // N·m in one oz-in (28.349523 g × 9.80665 m/s² × 25.4 mm). Also kg·m² in one oz-in-s².
export const KRPM = (1000 * 2 * Math.PI) / 60; // rad/s in 1000 rpm
export const toNm = (ozin) => ozin * OZIN;
export const toOzin = (nm) => nm / OZIN;
export const toKgm2 = (ozins2) => ozins2 * OZIN;
export const toGcm2 = (ozins2) => ozins2 * OZIN * 1e7;
export const toVsPerRad = (vPerKrpm) => vPerKrpm / KRPM;
export const toRadS = (krpm) => krpm * KRPM;
/** The voltage constant [V/krpm] that belongs to a torque constant [oz-in/A]. In SI the two are the same number. */
export const keFromKt = (kt) => toNm(kt) * KRPM;

const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));

/* ---------- 1. Speed-torque line, section 2.3.5 ---------- */
export const LINE = { KT: 13.5, KE: 10 };
export function speedTorque({ V, T, R }) {
  const { KT, KE } = LINE;
  const n0 = V / KE; // krpm, (2.3.85)
  const stall = (V * KT) / R; // oz-in, (2.3.86)
  const Rm = R / (KT * KE); // krpm per oz-in, (2.3.88)
  const stalled = T >= stall;
  const n = stalled ? 0 : n0 - Rm * T; // (2.3.87)
  const I = stalled ? V / R : T / KT;
  const torque = Math.min(T, stall); // a stalled motor cannot supply more than this
  const Pin = V * I, heat = I * I * R, Pout = toNm(torque) * toRadS(n);
  return { n, n0, stall, Rm, stalled, I, torque, Pin, heat, Pout, eff: Pin > 0 ? Pout / Pin : 0 };
}

/* ---------- 2. Mechanical time constant, example on page 4-7 ---------- */
export const MOTORS = {
  A: { KT: 9.5, KE: 7, R: 0.5, J: 0.68e-3 },
  B: { KT: 12, KE: 8.9, R: 0.75, J: 2.4e-3 },
};
export function timeConstant({ motor, JL, f }) {
  const m = MOTORS[motor];
  const J = toKgm2(m.J + JL);
  const tau = (J * m.R) / (toVsPerRad(m.KE) * toNm(m.KT)); // s, (2.3.29)
  const fb = 1 / (2 * Math.PI * tau); // Hz, (4.1.26)
  const ratio = 1 / Math.hypot(1, f / fb);
  return { J, tau, fb, ratio, dB: 20 * Math.log10(ratio), phase: (-Math.atan(f / fb) * 180) / Math.PI, reach95: 3 * tau };
}

/* ---------- 3. Pulsed heating, example on page 2-43 ---------- */
export const THERMAL = { R1: 1, R2: 0.8, tau1: 15, tau2: 900, ambient: 25, limit: 155 };
/** Highest temperature rise of one thermal path once the pulses have repeated for a long time, (2.5.24). */
export function pulsePeak(Rth, tau, P, on, period) {
  return (Rth * P * -Math.expm1(-on / tau)) / -Math.expm1(-period / tau);
}
export function pulsedHeat({ P, on, period }) {
  const { R1, R2, tau1, tau2, ambient, limit } = THERMAL;
  const t1 = Math.min(on, period);
  const rise1 = pulsePeak(R1, tau1, P, t1, period);
  const rise2 = pulsePeak(R2, tau2, P, t1, period);
  const Pav = (P * t1) / period;
  const peak = ambient + rise1 + rise2;
  const low = ambient + rise1 * Math.exp(-(period - t1) / tau1) + rise2 * Math.exp(-(period - t1) / tau2);
  return { t1, duty: t1 / period, rise1, rise2, rise2book: R2 * Pav, Pav, peak, low, swing: peak - low, steady: ambient + (R1 + R2) * Pav, over: peak > limit };
}
/** Armature temperature at time t inside one settled period. */
export function heatAt({ P, on, period }, t) {
  const { R1, R2, tau1, tau2, ambient } = THERMAL;
  const t1 = Math.min(on, period);
  const part = (R, tau) => {
    const top = pulsePeak(R, tau, P, t1, period), start = top * Math.exp(-(period - t1) / tau);
    return t <= t1 ? R * P + (start - R * P) * Math.exp(-t / tau) : top * Math.exp(-(t - t1) / tau);
  };
  return ambient + part(R1, tau1) + part(R2, tau2);
}
/** Torque left in a hot motor at the same allowed heat, (2.6.8), example on pages 2-46 and 2-47. */
export function hotTorque({ KT, R, Pmax, windingRise, magnetRise, copper = 0.00393, magnet = -0.002 }) {
  const Icold = Math.sqrt(Pmax / R);
  const factor = (1 + magnet * magnetRise) / Math.sqrt(1 + copper * windingRise);
  return { Icold, cold: Icold * KT, factor, hot: Icold * KT * factor };
}

/* ---------- 4. Losses in a repeated move, example on pages 2-35 and 2-36 ---------- */
export const MOVE = { KT: 25, KE: 18.4, R: 1.2, Tf: 6, D: 4, t2: 0.2, t3: 0.04, f: 2 };
export function moveLosses({ rpm, t1, J, TL }) {
  const m = MOVE, KT = toNm(m.KT), KE = toVsPerRad(m.KE), w = toRadS(rpm / 1000);
  const Tf = toNm(m.Tf), D = toNm(m.D) / KRPM, load = toNm(TL), j = toKgm2(J), { R, t2, t3, f } = m;
  const T0 = Tf + load, c = (f * R) / (KT * KT);
  const P1 = c * j * j * w * w * (1 / t1 + 1 / t3); // (2.4.12b)
  const P2 = c * (T0 + D * w) ** 2 * t2; // (2.4.12c)
  const P3 = c * (T0 * T0 + T0 * D * w + (D * D * w * w) / 3) * (t1 + t3); // (2.4.12d)
  const P4 = ((f * KE * Tf * w) / (2 * KT)) * (t1 + 2 * t2 + t3); // (2.4.12e)
  const P5 = ((f * KE * D * w * w) / (3 * KT)) * (t1 + 3 * t2 + t3); // (2.4.12f)
  const Iup = ((j * w) / t1 + T0 + D * w) / KT, Irun = (T0 + D * w) / KT, Idown = ((-j * w) / t3 + T0 + D * w) / KT;
  return { P1, P2, P3, P4, P5, total: P1 + P2 + P3 + P4 + P5, Iup, Irun, Idown, turns: (w * (t1 / 2 + t2 + t3 / 2)) / (2 * Math.PI), busy: f * (t1 + t2 + t3), move: t1 + t2 + t3 };
}
/** Speed [rad/s] and current [A] at time t in one period of the move. Used by the plot and to check the five terms by integration. */
export function moveAt({ rpm, t1, J, TL }, t) {
  const m = MOVE, KT = toNm(m.KT), w = toRadS(rpm / 1000), D = toNm(m.D) / KRPM, j = toKgm2(J), T0 = toNm(m.Tf + TL);
  const { t2, t3 } = m;
  if (t < t1) return { w: (w * t) / t1, I: ((j * w) / t1 + T0 + (D * w * t) / t1) / KT };
  if (t < t1 + t2) return { w, I: (T0 + D * w) / KT };
  const left = t1 + t2 + t3 - t;
  if (left > 0) return { w: (w * left) / t3, I: ((-j * w) / t3 + T0 + (D * w * left) / t3) / KT };
  return { w: 0, I: 0 };
}

/* ---------- 5. Gear ratio, example 1 on pages 4-57 and 4-58 ---------- */
export const DRIVES = {
  book: { KT: 6, R: 1, J: 5e-4 },
  m1030: { KT: 5.8, R: 0.85, J: 0.45e-3 },
  m1438: { KT: 9.5, R: 0.55, J: 0.65e-3 },
};
export const TRAPEZOID = 0.889, STEP = { angle: 0.2, time: 0.05 };
export function gearRatio({ motor, N, JL, TL }) {
  const m = DRIVES[motor], KT = toNm(m.KT), Jm = toKgm2(m.J), jl = toKgm2(JL), load = toNm(TL), eta = TRAPEZOID;
  const { angle, time: tc } = STEP;
  const gamma = (eta / 12) * ((load * tc * tc) / (angle * jl)) ** 2; // (4.8.14)
  const N0 = Math.sqrt((jl / Jm) * Math.sqrt(1 + gamma)); // (4.8.16)
  const energy = (n) => (m.R / (KT * KT)) * ((12 / eta) * (((Jm + jl / (n * n)) ** 2 * (n * angle) ** 2) / tc ** 3) + (load / n) ** 2 * tc); // (4.8.13)
  const W = energy(N), Wbest = energy(N0);
  const peak = (1.5 * N * angle) / tc; // rad/s, top of the trapezoid in Fig. 4.8.3
  return { gamma, N0, W, Wbest, ratio: W / Wbest, ratioNoLoad: 0.25 * (N / N0 + N0 / N) ** 2, reflected: JL / (N * N), Jm: m.J, peakRpm: (peak / KRPM) * 1000, energy };
}
/** Energy factor of a velocity profile: 12 parabolic (4.8.5), 16 triangular (4.8.6), 13.5 trapezoidal (4.8.7). */
export const PROFILE = { parabolic: 12, triangular: 16, trapezoidal: 13.5 };
/** Term that ranks motors for a capstan drive, (4.8.62). J in 1e-4 oz-in-s², as on page 4-65. */
export const capstanTerm = (KT, R, J, beta) => (R * J ** beta) / KT ** 2;

/* ---------- 6. Amplifiers and form factor, section 3.3 ---------- */
export const AMP = { KT: 8, KE: 5.916, R: 2, L: 0.002, Vs: 30, drop: 1.5 }; // L, Vs and drop are added values
export const extraLoss = (k) => k * k - 1; // from (3.3.12) and (3.3.14)
/** One steady PWM cycle of a series R-L-E load with a freewheeling diode, for a given on fraction. */
export function chopper(E, duty, freq) {
  const { R, L, Vs } = AMP, tau = L / R, T = 1 / freq, on = duty * T, off = T - on;
  const up = (Vs - E) / R, dn = -E / R; // where the current heads in each part
  const a = Math.exp(-on / tau), b = Math.exp(-off / tau);
  let i0 = (up * (1 - a) * b + dn * (1 - b)) / (1 - a * b), gap = off;
  if (i0 < 0) i0 = 0;
  const i1 = up + (i0 - up) * a;
  if (i0 === 0) gap = Math.min(off, E > 0 ? tau * Math.log((i1 - dn) / -dn) : off);
  // exact integrals of i and i² for i = s + (c)·exp(-t/tau)
  const area = (s, c, t) => s * t + c * tau * -Math.expm1(-t / tau);
  const sq = (s, c, t) => s * s * t + 2 * s * c * tau * -Math.expm1(-t / tau) + ((c * c * tau) / 2) * -Math.expm1((-2 * t) / tau);
  const Iav = (area(up, i0 - up, on) + area(dn, i1 - dn, gap)) / T;
  const Irms = Math.sqrt(Math.max(0, (sq(up, i0 - up, on) + sq(dn, i1 - dn, gap)) / T));
  return { Iav, Irms, i0, i1, on, gap, T, up, dn, tau, broken: gap < off - 1e-12, onArea: area(up, i0 - up, on) / T };
}
export function chopperAt(c, t) {
  const x = ((t % c.T) + c.T) % c.T;
  if (x <= c.on) return c.up + (c.i0 - c.up) * Math.exp(-x / c.tau);
  if (x - c.on < c.gap) return Math.max(0, c.dn + (c.i1 - c.dn) * Math.exp(-(x - c.on) / c.tau));
  return 0;
}
/** Form factor of phase-controlled rectified sine current into a resistive load, as in Fig. 3.3.19. angle: conduction angle in degrees per half wave. */
export function scrFormFactor(angle, waves = 2) {
  const th = (clamp(angle, 1, 180) * Math.PI) / 180, share = waves / (2 * Math.PI);
  const avg = share * (1 - Math.cos(th)), ms = (share * (th - Math.sin(2 * th) / 2)) / 2;
  return Math.sqrt(ms) / avg;
}
export function amplifier({ kind, T, rpm, freq, angle }) {
  const { KT, KE, R, Vs, drop } = AMP, I = T / KT, E = KE * (rpm / 1000), V = R * I + E;
  let k = 1, amp = 0, wave = null, duty = V / Vs;
  if (kind === "linear") amp = (Vs - V) * I;
  if (kind === "pwm") {
    let lo = 0, hi = 1;
    for (let i = 0; i < 60; i++) { const mid = (lo + hi) / 2; if (chopper(E, mid, freq).Iav < I) lo = mid; else hi = mid; }
    duty = (lo + hi) / 2; wave = chopper(E, duty, freq); k = wave.Irms / wave.Iav; amp = drop * wave.onArea;
  }
  if (kind === "scr") { k = scrFormFactor(angle); amp = drop * I; }
  const motor = R * k * k * I * I; // (3.3.12)
  return { I, E, V, k, duty, wave, Irms: k * I, motor, motorPure: R * I * I, extra: extraLoss(k), amp, total: motor + amp, headroom: Vs - V, out: toNm(T) * toRadS(rpm / 1000) };
}

/* ---------- 7. Velocity loop, example on pages 3-14 to 3-16 ---------- */
export const LOOP = { KT: 8, KE: 5.916, KG: 5.916, R: 2, n: 2, T: 6, A: 1000 };
export const loopCommand = () => LOOP.KG * LOOP.n + ((LOOP.R * LOOP.T) / LOOP.KT + LOOP.KE * LOOP.n) / LOOP.A; // (3.3.8)
export function velocityLoop({ T, A, drift, Vc = loopCommand() }) {
  const m = LOOP, Kg = m.KG * (1 + drift / 100), I = T / m.KT;
  const raw = (A * Vc - m.R * I) / (m.KE + A * Kg); // from V = A·e, e = Vc − Kg·n and V = R·I + KE·n
  const n = Math.max(0, raw), Vg = Kg * n, e = Vc - Vg, V = A * e;
  const open = Math.max(0, m.n - (m.R * (I - m.T / m.KT)) / m.KE); // same motor held at the fixed voltage it needs for 6 oz-in
  return { n, rpm: n * 1000, I, V, Vc, Vg, e, stalled: raw < 0, change: (n - m.n) * 1000, open: open * 1000, openChange: (open - m.n) * 1000, regulation: Math.abs(n - m.n) / m.n };
}

/* ---------- 8. Position servo, example on pages 4-9 to 4-13 ---------- */
/** Denominator s(s+1)(s+3)(s+4) + 2K(1 + T·s). With T = 0.5 s this is the book's s(s+1)(s+3)(s+4) + K(s+2). */
export const servoPoly = (K, Td) => [1, 8, 19, 12 + 2 * K * Td, 2 * K];
export function polyRoots(c) {
  const n = c.length - 1, a = c.map((x) => x / c[0]), size = 1 + Math.max(...a.map(Math.abs));
  let r = Array.from({ length: n }, (_, i) => { const t = (2 * Math.PI * i) / n + 0.4, m = Math.min(size, 4 * size ** 0.5); return [m * Math.cos(t) * 0.5, m * Math.sin(t) * 0.5]; });
  for (let it = 0; it < 500; it++) {
    let move = 0;
    r = r.map(([x, y], i) => {
      let p = [1, 0], q = [1, 0];
      for (let k = 1; k <= n; k++) p = [p[0] * x - p[1] * y + a[k], p[0] * y + p[1] * x];
      r.forEach(([u, v], j) => { if (j !== i) { const dx = x - u, dy = y - v; q = [q[0] * dx - q[1] * dy, q[0] * dy + q[1] * dx]; } });
      const d = q[0] * q[0] + q[1] * q[1] || 1e-300, sx = (p[0] * q[0] + p[1] * q[1]) / d, sy = (p[1] * q[0] - p[0] * q[1]) / d;
      move = Math.max(move, Math.hypot(sx, sy)); return [x - sx, y - sy];
    });
    if (move < 1e-12 * size) break;
  }
  return r.sort((p, q) => q[0] - p[0] || q[1] - p[1]);
}
/** Highest stable gain: put s = jw in the characteristic equation, (4.1.55) and (4.1.56). */
export function servoLimit(Td) {
  // real: w⁴ − 19w² + 2K = 0, imaginary: 8w² = 12 + 2K·Td  →  x² − (19 − 8/Td…) solved as a quadratic in x = w²
  const X = (() => { const a = Td, b = 8 - 19 * Td, c = -12; return a < 1e-9 ? 12 / 8 : (-b + Math.sqrt(b * b - 4 * a * c)) / (2 * a); })();
  return { K: (19 * X - X * X) / 2, w: Math.sqrt(X) };
}
/** Where two real roots meet and leave the axis: 3s⁴ + 24s³ + 67s² + 76s + 24 = 0 for the book's zero at −2, (4.1.45). */
export function breakaway(poly, lo = -1, hi = 0) {
  const f = (s) => poly.reduce((sum, c) => sum * s + c, 0);
  let a = lo, b = hi; const sign = Math.sign(f(a));
  for (let i = 0; i < 80; i++) { const m = (a + b) / 2; if (Math.sign(f(m)) === sign) a = m; else b = m; }
  return (a + b) / 2;
}
export function positionServo({ K, Td }) {
  const roots = polyRoots(servoPoly(K, Td)), limit = servoLimit(Td), worst = roots[0], stable = worst[0] < -1e-9 && K < limit.K;
  const osc = Math.abs(worst[1]) > 1e-6;
  return { roots, limit, stable, worst, damping: -worst[0] / Math.hypot(worst[0], worst[1]), period: osc ? (2 * Math.PI) / Math.abs(worst[1]) : Infinity, decay: worst[0] < 0 ? -1 / worst[0] : Infinity, margin: limit.K / K };
}
/** Step response of the servo, scaled so the command is 1. The pointer stops at the end stops, ±stop. */
export function servoSteps({ K, Td }, seconds = 20, dt = 0.005, stop = 2.6) {
  const out = [0]; let th = 0, w = 0, y = 0, v = 0; const ref = 1 / 6;
  const f = ([p, o, a, b]) => [o, -o + K * (ref - a), b, 2 * (p + Td * o) - 7 * b - 12 * a];
  const n = Math.round(seconds / dt), axpy = (s, k, h) => s.map((x, i) => x + k[i] * h);
  for (let i = 0; i < n; i++) {
    const s = [th, w, y, v], k1 = f(s), k2 = f(axpy(s, k1, dt / 2)), k3 = f(axpy(s, k2, dt / 2)), k4 = f(axpy(s, k3, dt));
    [th, w, y, v] = s.map((x, j) => x + ((k1[j] + 2 * k2[j] + 2 * k3[j] + k4[j]) * dt) / 6);
    if (Math.abs(th) > stop) { th = Math.sign(th) * stop; w = 0; }
    if (i % 5 === 4) out.push(th);
  }
  return { values: out, dt: dt * 5 };
}
export function overshoot(values) { return Math.max(0, Math.max(...values) - 1); }
export function settleTime({ values, dt }, band = 0.05) {
  let last = -1; values.forEach((v, i) => { if (Math.abs(v - 1) > band) last = i; });
  return last === values.length - 1 ? Infinity : (last + 1) * dt;
}

/* ---------- 9. Phase-locked servo, example on pages 4-43 to 4-45 ---------- */
export const PLL = { filter: 1000, motorGain: 1000, motorPole: 100, H: 5, zero: 100, pole: 5000 };
export function phaseLock({ Kp, n, lead }) {
  const p = PLL, a = lead ? p.pole : p.motorPole, b = p.filter;
  const gain = (Kp * n * p.motorGain * p.filter * p.H * (lead ? p.pole / p.zero : 1)); // (4.6.19) and (4.6.25)
  const limitGain = a * b * (a + b); // s = jw in s(s+a)(s+b) + c = 0
  const Kmax = limitGain / (gain / Kp), roots = polyRoots([1, a + b, a * b, gain]);
  return { gain, a, b, Kmax, wmax: Math.sqrt(a * b), stable: Kp < Kmax, margin: Kmax / Kp, roots, slow: roots[0][0] < 0 ? -1 / roots[0][0] : Infinity, speedGain: gain / (a * b) };
}
/** Phase error left after the reference jumps ahead by 1, sampled over `time` seconds. */
export function lockSteps({ Kp, n, lead }, time = 0.1, points = 400) {
  const { a, b, gain } = phaseLock({ Kp, n, lead }), sub = Math.max(1, Math.ceil((time / points) * (a + b) / 0.4)), dt = time / points / sub;
  let x = [0, 0, 0]; const out = [1]; // output phase, its rate and its second rate
  const f = ([p, q, r]) => [q, r, gain * (1 - p) - a * b * q - (a + b) * r], axpy = (s, k, h) => s.map((v, i) => v + k[i] * h);
  for (let i = 0; i < points; i++) {
    for (let j = 0; j < sub; j++) {
      const k1 = f(x), k2 = f(axpy(x, k1, dt / 2)), k3 = f(axpy(x, k2, dt / 2)), k4 = f(axpy(x, k3, dt));
      x = x.map((v, m) => v + ((k1[m] + 2 * k2[m] + 2 * k3[m] + k4[m]) * dt) / 6);
      if (Math.abs(x[0]) > 20) x = [Math.sign(x[0]) * 20, 0, 0];
    }
    out.push(clamp(1 - x[0], -3, 3));
  }
  return { values: out, dt: time / points };
}
/** Speeds that stay locked, page 4-45: the encoder frequency may differ from the reference by the loop bandwidth. */
export const lockRange = (lines, fRef, bandwidth) => [((fRef - bandwidth) / lines) * 60, ((fRef + bandwidth) / lines) * 60];

/* ---------- 10. Brushless commutation, sections 6.3 and 6.4 ---------- */
export const wrap = (deg) => ((deg % 360) + 360) % 360;
/** Torque function of the winding pair A to B in Fig. 6.3.8: flat for 60°, then 120° to the opposite flat. */
export function trapezoid(deg) {
  const x = wrap(deg);
  if (x <= 60) return 1;
  if (x < 180) return 1 - (x - 60) / 60;
  if (x <= 240) return -1;
  return -1 + (x - 240) / 60;
}
export const pairTorque = { AB: (d) => trapezoid(d), AC: (d) => trapezoid(d - 60), BC: (d) => trapezoid(d - 120) };
/** Which two transistors are on in each 60° sector, and which way the current runs, Fig. 6.3.8. */
export const SECTORS = [
  { on: [1, 5], pair: "AB", sign: 1 }, { on: [1, 6], pair: "AC", sign: 1 }, { on: [2, 6], pair: "BC", sign: 1 },
  { on: [2, 4], pair: "AB", sign: -1 }, { on: [3, 4], pair: "AC", sign: -1 }, { on: [3, 5], pair: "BC", sign: -1 },
];
export const BRUSHLESS = { KT: 10 }; // oz-in/A, an added value
export function brushless({ scheme, theta, I, offset }) {
  const seen = wrap(theta - offset); // the angle the sensor reports
  let share, sector = null, currents;
  if (scheme === "trap") {
    sector = Math.floor(seen / 60) % 6; const s = SECTORS[sector];
    share = s.sign * pairTorque[s.pair](theta);
    currents = { A: 0, B: 0, C: 0 }; currents[s.pair[0]] = I * s.sign; currents[s.pair[1]] = -I * s.sign;
  } else {
    const t = (theta * Math.PI) / 180, q = (seen * Math.PI) / 180;
    share = Math.sin(t) * Math.sin(q) + Math.cos(t) * Math.cos(q); // (6.4.6), with the currents set by the sensed angle
    currents = { one: I * Math.sin(q), two: I * Math.cos(q) };
  }
  return { share, torque: BRUSHLESS.KT * I * share, full: BRUSHLESS.KT * I, seen, sector, currents };
}
export function brushlessTurn(o) {
  const v = Array.from({ length: 720 }, (_, i) => brushless({ ...o, theta: i / 2 + 0.25 }).torque);
  const avg = v.reduce((a, b) => a + b, 0) / v.length, max = Math.max(...v), min = Math.min(...v);
  return { avg, max, min, ripple: avg > 1e-9 ? (max - min) / avg : 0 }; // (2.10.10)
}
