// Models for the AC motor drives lesson. Plain functions: inputs in, all outputs out.
// Equation numbers and pages are the printed ones in Finney, Variable Frequency AC Motor Drive Systems.
// Every function returns `limits`: codes for the states where the model stops being valid.

const R3 = Math.sqrt(3), R2 = Math.SQRT2;
export const rad = d => d * Math.PI / 180;
export const deg = r => r * 180 / Math.PI;
const clamp = (x, a, b) => Math.min(b, Math.max(a, x));

// The book's rounded constants for a three-phase bridge.
export const K = {
  bridge: 1.35,        // mean DC volts per line volt at zero delay, 3 sqrt2 / pi
  fund: 0.778,         // fundamental line volts per link volt (or line amps per link amp)
  rms: Math.sqrt(2 / 3), // RMS of the same quasi-square wave
  square: 1.05,        // RMS over fundamental
};

/** Magnetising current from the saturation curve, eq. 1.19 / 4.5. u is flux as a fraction of Vsat at rated frequency. */
export const magnetising = (Isat, u) => -0.75 * Isat * Math.log(1 - u);

// 1. Volts per hertz and slip: section 1.2.6, examples 1 and 2, pages 28 and 29.
export const M1 = { kW: 20, poles: 4, V: 460, f: 60, n: 1770, pf: 0.84, eff: 0.86 };
export function voltsPerHertz({ speed, torque, vhz = 100 }) {
  const m = M1, limits = [], t = torque / 100, flux = vhz / 100;
  const ns0 = 120 * m.f / m.poles, slip0 = ns0 - m.n;
  const slip = slip0 * t / flux ** 2;           // torque is flux times rotor current, and rotor current is flux times slip
  const sync = speed + slip, f = sync * m.poles / 120;
  const V = m.V * f / m.f * flux;
  const Pout = m.kW * t * speed / m.n, Pin = Pout / m.eff;
  const kvar0 = m.kW / m.eff / m.pf * Math.sin(Math.acos(m.pf));
  const Imag = kvar0 * 1000 / (m.V * R3) * flux;
  const Ip = Pin * 1000 / (V * R3), I = Math.hypot(Ip, Imag);
  const I0 = m.kW * 1000 / m.eff / m.pf / (m.V * R3);
  if (flux > 1.05) limits.push('saturates');
  if (V > m.V * 1.005) limits.push('overVolts');
  if (I > I0 * 1.1) limits.push('overCurrent');
  if (f < 6) limits.push('resistanceDrop');
  return { sync, slip, f, V, flux: flux * 100, Pout, Imag, Ip, I, slipPct: 100 * slip / sync, limits };
}

// 2. Field weakening: section 1.3.4, example 1, pages 42 and 43.
export const M2 = { kW: 100, poles: 6, V: 415, f: 50 };
export function fieldWeakening({ speed, vmax, load = 70 }) {
  const m = M2, limits = [];
  const f = speed * m.poles / 120, ratio0 = m.V / m.f;
  const base = 120 * (vmax / ratio0) / m.poles;
  const V = Math.min(vmax, ratio0 * f), flux = V / f / ratio0;
  const T0 = m.kW * 1000 / (2 * Math.PI * (120 * m.f / m.poles) / 60);
  const Tmax = T0 * flux, T = T0 * load / 100;
  const I = 100 * (load / 100) / flux;
  const Pmax = Tmax * 2 * Math.PI * speed / 60 / 1000;
  if (speed > base + 1e-9) limits.push('weakened');
  if (I > 100.0001) limits.push('overCurrent');
  return { f, V, ratio: V / f, flux: flux * 100, base, Tmax, T, I, Pmax, limits };
}

// 3. Six-step voltage source inverter: section 4.3.3, examples 1 to 3, pages 148 to 151.
export const M3 = { W: 10000, V: 230, f: 300, poles: 2, slip: 0.02, pf: 0.85, eff: 0.81, inv: 0.9, Vs: 300, Vsat: 300, drop: 4 };
export function sixStep({ speed, torque, trim = 100, eff = M3.eff, inv = M3.inv, drop = M3.drop }) {
  const m = M3, limits = [], t = torque / 100;
  const ns0 = 120 * m.f / m.poles, n0 = ns0 * (1 - m.slip);
  const Pin0 = m.W / m.eff, I0 = Pin0 / m.pf / (m.V * R3), Imag0 = I0 * Math.sin(Math.acos(m.pf));
  const Isat = Imag0 / magnetising(1, m.V / m.Vsat);
  // The link is set for rated flux, then trimmed. A higher flux needs less slip for the same torque.
  let slip = ns0 * m.slip * t, f, Vc, Vm, flux;
  for (let i = 0; i < 60; i++) {
    f = (speed + slip) * m.poles / 120;
    Vc = (m.V * f / m.f / K.fund + drop) * trim / 100;
    Vm = K.fund * (Vc - drop);                         // eq. 4a
    flux = Vm / f / (m.V / m.f);
    slip = ns0 * m.slip * t / flux ** 2;
  }
  const Imag = magnetising(Isat, flux * m.V / m.Vsat); // eq. 5
  const Pout = m.W * t * speed / n0, Pin = Pout / eff, Pdc = Pin / inv;
  const It = Pin / (Vm * R3), Im = Math.hypot(It, Imag);
  const Idc = Pdc / Vc, Is = Idc * K.rms;              // eq. 13a, 15
  const c = Vc / (K.bridge * m.Vs);
  const alpha = deg(Math.acos(clamp(c, -1, 1)));       // eq. 1
  if (flux > 1.05) limits.push('saturates');
  if (flux < 0.9) limits.push('underFluxed');
  if (Im > I0 * 1.2) limits.push('overCurrent');       // 120 per cent, section 4.6.1
  return { f, Vc, Vm, flux: flux * 100, Pout, Pin, Pdc, Idc, Is, alpha, Imag, Im, pf: It / Im, slip, Isat, limits };
}
/** Line voltage of a six-step inverter as a fraction of the link, x in cycles. Fundamental peaks at 0.25. */
export function quasiSquare(x) {
  const p = ((x % 1) + 1) % 1;
  return p > 1 / 12 && p < 5 / 12 ? 1 : p > 7 / 12 && p < 11 / 12 ? -1 : 0;
}

// 4. PWM switching and gear changes: section 5.3.4, example 1, pages 188 to 190.
export const M4 = { low: 300, top: 7, bottom: 21 };
/** Fewest odd pulse numbers that keep switching between low and fmax. null when no step fits. */
export function gears(fmax, { low, top, bottom } = M4) {
  const list = [top];
  while (list.at(-1) < bottom) {
    let next = Math.min(bottom, Math.floor(list.at(-1) * fmax / low + 1e-9));
    if (next % 2 === 0) next--;
    if (next <= list.at(-1)) return null;
    list.push(next);
  }
  return list;
}
export function pwm({ f, fmax = 500, volts = 100 }) {
  const limits = [], list = gears(fmax);
  const fTop = fmax / M4.top, fLow = M4.low / M4.bottom;
  let N = M4.top;
  for (const g of list) if (g * f <= fmax + 1e-9) N = g;
  const fs = N * f;
  if (f > fTop + 1e-9) limits.push('tooFast');
  if (f < fLow - 1e-9) limits.push('belowBand');
  const want = f / fTop * volts / 100, depth = Math.min(1, want);
  if (want > 1 + 1e-9) limits.push('overModulated');
  return { list, N, fs, fTop, fLow, changes: list.length - 1, pulses: 2 * fs, depth: depth * 100, gap: 1e6 / (2 * fs), limits };
}
/** Constant carrier: switching frequency for at least n line pulses per half cycle at f. */
export const constantCarrier = (f, n) => f * n * 2 / 2;
/** PWM line voltage (fraction of link) from a triangle carrier at N times the output, x in cycles. */
export function pwmLine(x, N, depth) {
  const tri = 1 - 4 * Math.abs((((x * N) % 1) + 1) % 1 - 0.5);
  const leg = shift => (depth * Math.sin(2 * Math.PI * (x + shift)) > tri ? 0.5 : -0.5);
  return leg(-1 / 12) - leg(-1 / 12 - 1 / 3); // legs 120 degrees apart, set so the difference is in phase with sin(2 pi x)
}

// The 25 HP PWM drive of section 5.3.4, example 2, pages 190 and 191.
export const M7 = { hp: 25, poles: 4, V: 460, f: 60, Vs: 500, I: 20, pf: 0.8, Vline: 230, f1: 30, inv: 0.85, eff: 0.82, slip: 12 };
export function pwmDrive(m = M7) {
  const Pin = m.Vline * m.I * R3 * m.pf, Pdc = Pin / m.inv, Vdc = K.bridge * m.Vs;
  const Pout = Pin * m.eff, n = 120 * m.f1 / m.poles - m.slip;
  return { Pin, Pdc, Vdc, Idc: Pdc / Vdc, Pout, n, T: Pout * 60 / (2 * Math.PI * n) };
}

// 5. Current source inverter: section 6.3.5, examples 1 to 3, pages 224 to 228.
export const M5 = { kW: 50, V: 600, eff: 0.91, pf: 0.88, Vs: 660, inv: 0.9, supplyShare: 0.25 };
export function csiRated() {
  const m = M5, Pin = m.kW / m.eff, I1 = Pin * 1000 / m.pf / (m.V * R3);
  const loss = Pin / m.inv - Pin, Pdc = Pin + loss * (1 - m.supplyShare);
  return { Pin, I1, loss, Pdc, Irms: I1 * K.square, Idc: I1 * K.square / K.rms, Imag: I1 * Math.sin(Math.acos(m.pf)), invEff: Pin / Pdc };
}
/** Efficiencies between the book's two cases (one third and full frequency). The straight line is the lesson's own. */
export function csiEff(freq) {
  const x = clamp((freq / 100 - 1 / 3) / (2 / 3), 0, 1), r = csiRated();
  return { eff: 0.76 + (M5.eff - 0.76) * x, invEff: 0.6 + (r.invEff - 0.6) * x };
}
export function csi({ freq, torque, trim = 100, eff, invEff }) {
  const m = M5, limits = [], r = csiRated(), k = freq / 100, e = csiEff(freq);
  eff ??= e.eff; invEff ??= e.invEff;
  const Pout = m.kW * k * torque / 100, Pin = Pout / eff, Pdc = Pin / invEff;
  const V0 = m.V * k, It0 = Pin * 1000 / (R3 * V0), I0 = Math.hypot(It0, r.Imag);
  const Vright = Pdc * 1000 / (I0 * K.square / K.rms);
  let Vdc = Vright * trim / 100;
  let Idc = Pdc * 1000 / Vdc, Irms = Idc * K.rms, I1 = Irms / K.square;
  // Power fixes Vph cos(phi); a straight magnetisation line fixes I1 sin(phi). Together they fix sin(2 phi).
  const Vcos = Pin * 1000 / (3 * I1), slope = r.Imag / (V0 / R3);
  const s2 = 2 * Vcos * slope / I1;
  const collapsed = s2 > 1;
  if (collapsed) limits.push('fluxLost');
  // The working point has more flux than torque needs at light load, so the branch follows the correct setting.
  const heavy = It0 >= r.Imag, a = Math.asin(Math.min(1, s2)) / 2, phi = heavy ? a : Math.PI / 2 - a;
  const pf = Math.cos(phi), V = collapsed ? 0 : Vcos / pf * R3, flux = V / V0;
  const Imag = I1 * Math.sin(phi), It = I1 * pf;
  const c = Vdc / (K.bridge * m.Vs) + 0.03 * Irms / r.Irms;  // eq. 4
  if (c > 1) limits.push('noHeadroom');
  if (I1 > r.I1 * 1.1) limits.push('overCurrent');
  if (flux > 1.1) limits.push('saturates');
  if (freq < 20) limits.push('steps');
  return { Pout, Pin, Pdc, Vdc, Vright, Idc, Irms, I1, pf: collapsed ? 0 : pf, V, flux: flux * 100, Imag: collapsed ? 0 : Imag, It: collapsed ? 0 : It, cosAlpha: Math.min(1, c), alpha: deg(Math.acos(clamp(c, -1, 1))), limits };
}

// 6. Torque pulsation: added problem, from sections 3.2.5, 1.4.2 and 6.6.4. Uses the motor of problem 5.
export const M6 = { poles: 4, f: 50 };
export function pulsation({ freq, torque, wave = 'square', inertia = 2 }) {
  const limits = [], r = csiRated();
  const n = 120 * freq / M6.poles, w = 2 * Math.PI * n / 60;
  const Trated = M5.kW * 1000 / (2 * Math.PI * (120 * M6.f / M6.poles) / 60);  // the small rated slip is ignored
  const It = r.I1 * M5.pf * torque / 100, Im = r.Imag, I1 = Math.hypot(It, Im), phi = Math.atan2(Im, It);
  const unit = Trated / (r.I1 * M5.pf);                  // torque per amp of torque current at rated flux
  const at = x => wave === 'sine' ? unit * It : unit * I1 * Math.PI / 3 * Math.cos(x + phi); // x runs -30 to 30 deg, six times a cycle
  const S = 240, xs = Array.from({ length: S }, (_, i) => rad(-30 + 60 * (i + 0.5) / S)), T = xs.map(at);
  const mean = T.reduce((a, b) => a + b, 0) / S;
  const a = at(-Math.PI / 6), b = at(Math.PI / 6);
  const inside = wave !== 'sine' && phi < Math.PI / 6 ? unit * I1 * Math.PI / 3 : -Infinity;
  const hi = Math.max(a, b, inside), lo = Math.min(a, b);
  // Speed ripple: integrate the torque error over one sixth of a cycle, against a steady load.
  const dt = 1 / (6 * freq) / S; let v = 0, vmax = 0, vmin = 0;
  for (const t of T) { v += (t - mean) * dt / inertia; vmax = Math.max(vmax, v); vmin = Math.min(vmin, v); }
  const ripple = 100 * (vmax - vmin) / w;
  if (freq < 5 && wave !== 'sine') limits.push('steps');
  if (lo < -1e-9) limits.push('reverses');
  return { mean, hi, lo, pp: hi - lo, ppPct: 100 * (hi - lo) / Trated, meanPct: 100 * mean / Trated, fr: 6 * freq, n, ripple, phi: deg(phi), I1, Trated, limits };
}
export function torqueAt(x, o) { // x in cycles of the motor supply
  const r = csiRated(), p = pulsation(o);
  if (o.wave === 'sine') return p.mean;
  const y = ((x * 6) % 1 + 1) % 1, unit = p.Trated / (r.I1 * M5.pf);
  return unit * p.I1 * Math.PI / 3 * Math.cos(rad(-30 + 60 * y) + rad(p.phi));
}
/** Size of harmonic h of a quasi-square wave over its fundamental: 1/h for h = 6k plus or minus 1, else 0. */
export const harmonic = h => (h % 2 && h % 3 ? 1 / h : 0);

// 7. Braking: added problem on the drive of pages 190 and 191, from sections 5.4.2, 3.2.2 and 4.4.3.
export const M7b = { trip: 800, hold: 780, bleed: 22000, safe: 50, alphaMax: 150 };
export function braking({ inertia, speed, stop, C, route = 'none' }) {
  const d = pwmDrive(), m = M7, limits = [];
  const w = 2 * Math.PI * speed / 60, E = inertia * w * w / 2, back = E * m.eff * m.inv;
  const T = inertia * w / stop, Trated = m.hp * 745.7 / (2 * Math.PI * (120 * m.f / m.poles) / 60);
  const farad = C * 1e-6, V0 = d.Vdc, Vend = Math.sqrt(V0 ** 2 + 2 * back / farad);
  const Vlink = route === 'none' ? Math.min(M7b.trip, Vend) : route === 'resistor' ? Math.min(M7b.hold, Vend) : V0;
  // Constant braking torque, so the power falls in a straight line from its peak to zero.
  const Ppeak = 2 * back / stop, Pmean = back / stop;
  const need = (M7b.trip ** 2 - V0 ** 2) * farad / 2;
  const tTrip = back > need ? stop * (1 - Math.sqrt(1 - need / back)) : Infinity;
  const Rmax = M7b.hold ** 2 / Ppeak;
  const tBleed = M7b.bleed * farad * Math.log(Vlink / M7b.safe);
  const VsMin = V0 / (K.bridge * Math.cos(rad(180 - M7b.alphaMax)));
  if (route === 'none' && Vend > M7b.trip) limits.push('trips');
  if (T > 1.5 * Trated) limits.push('overTorque');
  return { E: E / 1000, back: back / 1000, T, Tpct: 100 * T / Trated, Vend, Vlink, Ppeak: Ppeak / 1000, Pmean: Pmean / 1000, tTrip, Rmax, tBleed, VsMin, stored: farad * Vlink ** 2 / 2, returned: route === 'feedback' ? back / 1000 : 0, limits };
}
/** Mean DC volts of a phase-controlled bridge, section 3.2.2. Negative past 90 degrees: power flows back. */
export const bridgeVolts = (Vs, alpha) => K.bridge * Vs * Math.cos(rad(alpha));

// 8. Synchro-converter: section 7.3.5, examples 1 to 3, pages 257 to 261.
export const M8 = { kW: 100, n: 1000, V: 400, poles: 4, Vs: 415, eff: 0.95, share: 0.005, pf: 0.9, delta: 4 };
export function synchro({ speed, torque, angle }) {
  const m = M8, limits = [], pf = Math.cos(rad(angle));
  const Pout = torque * speed / 9550, Pin = Pout / m.eff;              // eq. 10
  const V = m.V * speed / m.n, I1 = Pin * 1000 / (R3 * V * pf);        // eq. 9
  const Irms = I1 * K.square, Idc = Irms / K.rms;                      // eq. 1, 2
  const Pdc = Pin / (1 - 2 * m.share), Vdc = Pdc * 1000 / Idc;         // eq. 8
  const cosAlpha = Vdc / (K.bridge * m.Vs), Ps = Pdc / (1 - m.share);  // eq. 3
  const kVA = Irms * m.Vs * R3 / 1000, pfs = Ps / kVA;
  const I0 = m.kW / m.eff * 1000 / (R3 * m.V * m.pf);
  const A = 100 * I1 / I0, lead = rad(angle + m.delta);                // MMF triangle of Fig. 7.11, resultant = 100
  const x = A * Math.cos(lead), y = 100 + A * Math.sin(lead);
  if (angle < 20) limits.push('commutation');
  if (I1 > I0 * 1.1) limits.push('overCurrent');
  if (speed < 100) limits.push('starting');
  return { Pout, Pin, V, I1, Irms, Idc, Pdc, Vdc, cosAlpha, alpha: deg(Math.acos(clamp(cosAlpha, -1, 1))), Ps, kVA, pfs, pf, field: Math.hypot(x, y), gamma: deg(Math.atan2(x, y)), arm: A, f: speed * m.poles / 120, limits };
}
/** Extra field to go from a lagging power factor to unity at the same power, pages 43 to 45. Returns applied field over resultant. */
export function unityField(pf) {
  const a = Math.acos(pf), AB = 2 * Math.sin(a), AC = AB * pf;
  return Math.hypot(1, AC);
}

// 9. Cycloconverter: section 9.3.5, examples 1 and 2, pages 331 and 332.
export const M9 = { kW: 4000, V: 1500, f: 5, n: 20, eff: 0.93, conv: 0.98, fs: 50 };
/** Converter efficiency between the book's two cases. The straight line is the lesson's own. */
export const cycloEff = f => clamp(0.98 - 0.02 * (5 - f) / 2.8, 0.9, 0.98);
export function cyclo({ f, V, angle, load, conv }) {
  const m = M9, limits = [], pf = Math.cos(rad(angle));
  conv ??= cycloEff(f);
  const I0 = m.kW / m.eff * 1000 / 3 / m.V, I = I0 * load / 100;
  const It = I * K.rms;                                                // eq. 2
  const Vt = 1.05 * 0.742 * R2 * m.V, VtSpec = Vt / m.conv;            // eq. 3
  const kVA = I0 * K.rms * VtSpec * R3 / 1000;
  const Pin = 3 * V * I * pf / 1000, Is = 2.204 * I;
  const pfs = 0.713 * V / m.V * pf / conv;                             // eq. 7
  const flux = V / f / (m.V / m.f);
  if (flux > 1.1) limits.push('saturates');
  if (flux < 0.9) limits.push('underFluxed');
  if (f > 0.4 * m.fs) limits.push('tooFast');
  else if (f > 15) limits.push('distorts');
  return { I, It, Vt, VtSpec, kVA, total: 3 * kVA, Pin, Is, pfs, pf, conv, flux: flux * 100, ratio: m.fs / f, n: m.n * f / m.f, cut: 6 * m.fs / f, limits };
}
/** One output phase, built from slices of a six-pulse 50 Hz bridge. t in seconds. Volts are a fraction of the bridge peak. */
export function cycloWave(t, f, depth, fs = M9.fs) {
  const slice = 1 / (6 * fs), i = Math.floor(t / slice), ref = tt => clamp(depth * Math.sin(2 * Math.PI * f * tt), -0.97, 0.97);
  // Each slice follows one line-voltage crest, delayed by the firing angle that makes its mean match the reference.
  const at = (k, tt) => Math.cos(2 * Math.PI * fs * (tt - k * slice));
  const start = k => k * slice - slice / 2 + Math.acos(ref((k + 1) * slice)) / (2 * Math.PI * fs);
  for (let k = i + 1; k > i - 6; k--) if (t >= start(k)) return at(k, t);
  return at(i - 6, t);
}

// 10. Slip energy recovery: section 10.3.5, examples 1 and 2, pages 365 to 367.
export const M10 = { kW: 750, E: 1000, I: 450, poles: 4, f: 50, slip: 0.032, L: 0.0002, diode: 2 };
export function slipRecovery({ speed, low = 70, iLow = 100 }) {
  const m = M10, limits = [], s = 1 - speed / 100, sMax = 1 - low / 100;
  const volts = slip => Math.max(0, K.bridge * m.E * slip - 2 * m.diode);  // eq. 6
  const Er = m.E * s, Vdc = volts(s);
  // Rotor current falls in a straight line from 450 A at synchronous speed to iLow at 70 per cent, as in the book.
  const I = Math.max(0, iLow + (m.I - iLow) * (speed - 70) / 30), Idc = I / 0.78; // eq. 5
  const back = Vdc * Idc / 1000, Vmax = volts(sMax), Imax = m.I / 0.78, rating = Vmax * Imax / 1000;
  const gap = K.bridge * Er * Idc / 1000 / s, mech = gap * (1 - s);
  if (speed < low - 1e-9) limits.push('overVolts');
  if (Vdc < 40) limits.push('nearSync');
  return { s: s * 100, Er, Vdc, I, Idc, back, Vmax, Imax, rating, share: 100 * rating / m.kW, gap, mech, fr: m.f * s, n: 120 * m.f / m.poles * speed / 100, resist: 100 * (1 - s), limits };
}
/** Rotor conditions at a given torque, solved from the phasor triangle of Fig. 10.7. */
export function rotorConditions({ speed, T }) {
  const m = M10, s = 1 - speed / 100, E1 = m.E / R3, X = 2 * Math.PI * m.f * m.L;
  const R = m.kW * 1000 * m.slip / (3 * m.I ** 2 * (1 - m.slip));
  const Pm = 2 * Math.PI * (120 * m.f / m.poles) * speed / 100 * T / 60, per = Pm / 3 * s / (1 - s);
  let Vr = E1 * s, I, E2, a3;
  for (let i = 0; i < 100; i++) {
    I = (-Vr + Math.sqrt(Vr ** 2 + 4 * R * per)) / (2 * R);
    E2 = I * Math.hypot(R / s, X); a3 = Math.atan(X * s / R);
    const a2 = Math.asin(E2 * Math.sin(a3) / E1);
    Vr = (E1 * Math.cos(a2) - E2 * Math.cos(a3)) * s;
  }
  return { R, Pm, per, Vr, I, E2, a3: deg(a3), Idc: I / 0.78, Vdc: Vr * R3 * K.bridge - 2 * m.diode };
}
