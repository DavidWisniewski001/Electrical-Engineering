// Every formula in the lesson, as plain functions. SI units throughout, temperatures as named.
// Equation numbers are those of J. O. Attia, PSPICE and MATLAB for Electronics, 2nd edition.

const K_OVER_Q = 1.380649e-23 / 1.602176634e-19;
export const T_NOM = 300.15;                       // 27 °C, the temperature PSPICE assumes unless told otherwise
export const thermalVoltage = TK => K_OVER_Q * TK; // equations 6.2 and 8.3
export const VT27 = thermalVoltage(T_NOM);

/** Root of f on [lo, hi] when f falls (or rises) through zero once. */
function bisect(f, lo, hi, n = 80) {
  const rising = f(hi) > f(lo);
  for (let i = 0; i < n; i++) { const m = (lo + hi) / 2; if ((f(m) > 0) === rising) hi = m; else lo = m; }
  return (lo + hi) / 2;
}

/** Current through a source V, a resistance R and n junctions in series. Zero when V is not positive. */
export function seriesDiode(V, R, Is, n = 1, Vt = VT27) {
  if (V <= 0) return 0;
  // Solve for u = ln(i/Is + 1), so that i can span many decades.
  const f = u => n * Vt * u + R * Is * Math.expm1(u) - V;
  let u = Math.min(V / (n * Vt), Math.log(V / (R * Is) + 1));
  for (let i = 0; i < 60; i++) { const d = f(u) / (n * Vt + R * Is * Math.exp(u)); u -= d; if (Math.abs(d) < 1e-12) break; }
  return Is * Math.expm1(Math.max(u, 0));
}

/* 1. Thermistor divider: example 3.4, equation 3.9 */
export function thermistor({ T, B, RS, VS }, invT0 = 1 / 298) {
  const RT = 25000 * Math.exp(B * (1 / T - invT0));
  const V = VS * RT / (RS + RT), I = VS / (RS + RT);
  const slope = -V * (RS / (RS + RT)) * B / (T * T);   // dV/dT
  return { RT, V, I, slope, P: V * I };
}

/* 2. Diode fed through a divider, against temperature: example 6.2 */
export const D4009 = { Is: 1e-13, Rs: 4 };
/** PSPICE's own law for saturation current against temperature, with its default XTI = 3, EG = 1.11 eV. */
export function isAt(Is, TK, N = 1) {
  const r = TK / T_NOM;
  return Is * r ** (3 / N) * Math.exp((r - 1) * 1.11 / (N * thermalVoltage(TK)));
}
export const isBookLaw = (Is, TC) => Is * Math.exp(0.072 * (TC - 27)); // equation 6.6
export function diodeTemp({ TC, VS, R3, R1 = 50e3, R2 = 20e3 }, law = 'spice') {
  const TK = TC + 273.15, Vt = thermalVoltage(TK);
  const Is = law === 'spice' ? isAt(D4009.Is, TK) : isBookLaw(D4009.Is, TC);
  const Vth = VS * R2 / (R1 + R2), Rth = R1 * R2 / (R1 + R2) + R3;
  const I = seriesDiode(Vth, Rth + D4009.Rs, Is, 1, Vt);
  const V = Vth - I * Rth;
  return { Vth, Rth, I, V, Is, Vt, rd: I > 0 ? Vt / I + D4009.Rs : Infinity };
}

/* 3. Half-wave battery charger: example 6.3 */
export const D4448 = { Is: 1e-13, Rs: 2 };
export function charger({ Vm, VB, R, f = 60 }, n = 720) {
  const i = new Float64Array(n + 1), T = 1 / f;
  let peak = 0, sum = 0, on = 0;
  for (let k = 0; k <= n; k++) {
    const v = Vm * Math.sin(2 * Math.PI * k / n);
    i[k] = seriesDiode(v - VB, R + D4448.Rs, D4448.Is);
    if (i[k] > peak) peak = i[k];
    if (k < n) { sum += i[k]; }
  }
  const avg = sum / n;
  // Conduction angle: where the source is above the battery plus 0.6 V, the usual silicon estimate.
  const x = (VB + 0.6) / Vm;
  on = x < 1 ? 180 - 2 * Math.asin(x) * 180 / Math.PI : 0;
  return { i, peak, avg, charge50: avg * 0.05, angle: on, piv: Vm + VB, T, PR: rmsOf(i, n) ** 2 * R };
}
function rmsOf(a, n) { let s = 0; for (let k = 0; k < n; k++) s += a[k] * a[k]; return Math.sqrt(s / n); }

/* 4. Bridge rectifier with a smoothing capacitor: example 6.4 */
export const D4150 = { Is: 1e-14, Rs: 1 };
/** Peak secondary voltage: 169 V primary, 2 H and 22 mH windings, coupling 0.999 (the simulation listing). */
export const V_SEC = 169 * 0.999 * Math.sqrt(0.022 / 2);
/** Steps the circuit through time from an empty capacitor, 10 µs a step. */
export function rectifierRun({ RL, C, full = true, f = 60 }, tEnd = 0.1, dt = 1e-5, v0 = 0) {
  const n = Math.round(tEnd / dt), v = new Float64Array(n + 1), i = new Float64Array(n + 1);
  const Rser = 2 * D4150.Rs + 0.011;       // two diodes and the primary's 1 Ω seen from the secondary
  let vc = v0; v[0] = vc;
  for (let k = 1; k <= n; k++) {
    const s = V_SEC * Math.sin(2 * Math.PI * f * k * dt), src = full ? Math.abs(s) : s;
    // Implicit step: vNew = (vc + dt*i/C) / (1 + dt/(RL C)); i depends on src - vNew.
    const g = 1 / (1 + dt / (RL * C)), open = vc * g, Rk = g * dt / C;
    const id = seriesDiode(src - open, Rser + Rk, D4150.Is, 2);
    vc = open + id * Rk; v[k] = vc; i[k] = id;
  }
  return { v, i, dt, n };
}
/** Settled behaviour: finds the starting voltage that comes back to itself after one mains period, then measures two periods. */
export function rectifier({ RL, C, full = true, f = 60 }) {
  const dt = 1 / f / 834, per = 834, after = v0 => rectifierRun({ RL, C, full, f }, 1 / f, dt, v0).v[per] - v0;
  let x0 = 0, y0 = after(x0), x1 = V_SEC, y1 = after(x1), v0 = x1;
  for (let k = 0; k < 40; k++) {           // false position with the Illinois correction
    v0 = (x0 * y1 - x1 * y0) / (y1 - y0); const y = after(v0);
    if (Math.abs(y) < 1e-5 * Math.min(1, 1 / (RL * C * f))) break;
    if (y * y1 < 0) { x0 = x1; y0 = y1; } else y0 /= 2;
    x1 = v0; y1 = y;
  }
  const run = rectifierRun({ RL, C, full, f }, 2 / f, dt, v0), a = run.v, ia = run.i;
  let hi = -Infinity, lo = Infinity, s = 0, ip = 0;
  for (let k = 0; k < 2 * per; k++) { hi = Math.max(hi, a[k]); lo = Math.min(lo, a[k]); s += a[k]; ip = Math.max(ip, ia[k]); }
  const avg = s / (2 * per); let q = 0;
  for (let k = 0; k < 2 * per; k++) q += (a[k] - avg) ** 2;
  return { v: a, i: ia, dt, per, avg, hi, lo, pp: hi - lo, rms: Math.sqrt(q / (2 * per)), Iload: avg / RL, Ipeak: ip, tau: RL * C,
    gap: 1 / f / (full ? 2 : 1), estimate: avg / RL / C / f / (full ? 2 : 1) };
}

/* 5. Zener shunt regulator: example 6.7 */
export const Z4742 = { BV: 12, IBV: 5e-6, Rs: 9 };
export const ZENER_WATTS = 1;  // 1N4742 data-sheet rating, not from the book
export function zener({ VS, RS, RL }) {
  const Vopen = VS * RL / (RS + RL), Rth = RS * RL / (RS + RL);
  // Breakdown current in PSPICE: IBV exp((v - BV)/Vt), with 9 Ω in series.
  const f = j => j + Z4742.IBV * Math.exp(Math.min((j - Z4742.BV) / VT27, 600)) * (Rth + Z4742.Rs) - Vopen;
  const j = bisect(f, 0, Math.max(Vopen, 0.001));
  const IZ = Z4742.IBV * Math.exp((j - Z4742.BV) / VT27);
  const V = Vopen - IZ * Rth;
  return { V, IZ, IL: V / RL, IS: (VS - V) / RS, PZ: V * IZ, PRS: (VS - V) ** 2 / RS, Vopen,
    rz: Z4742.Rs + VT27 / IZ, regulating: IZ > 1e-3, RLmin: VS > 12.2 ? RS * 12.2 / (VS - 12.2) : Infinity };
}

/* 6. Inverting amplifier with an output that can run out of supply: example 7.1 */
export const A0 = 2e5;            // typical 741 open-loop gain, not from the book's listing
export const HEADROOM = 0.39;     // 15 V supply less the book's 14.61 V limit
export function inverting({ Vin, R1, R2, VCC }) {
  const ideal = -R2 / R1, gain = ideal / (1 + (1 + R2 / R1) / A0), limit = VCC - HEADROOM;
  const want = gain * Vin, Vo = Math.max(-limit, Math.min(limit, want));
  return { ideal, gain, limit, want, Vo, clipped: Math.abs(want) > limit, vinMax: limit / Math.abs(gain),
    I1: Vin / R1, Vminus: Math.abs(want) > limit ? (Vin * R2 + Vo * R1) / (R1 + R2) : -Vo / A0 };
}

/* 7. Op-amp gain against frequency: example 7.2 */
export const GBW = 0.993e6, FP2 = 1.727e6; // fitted to two rows of table 7.2 (100 kHz and 1 MHz)
export const openLoop = f => A0 / Math.hypot(1, f * A0 / GBW) / Math.hypot(1, f / FP2);
export function closedGain(f, G) {
  // A/(1 + A/G), A = A0 / ((1 + jf/fp)(1 + jf/FP2)), fp = GBW/A0
  const a = f * A0 / GBW, b = f / FP2, re = (1 - a * b) / A0 + 1 / G, im = (a + b) / A0;
  return 1 / Math.hypot(re, im);
}
export function noninverting({ R1, R2, f }) {
  const G = 1 + R2 / R1, mid = closedGain(0.1, G);
  const lf = x => closedGain(10 ** x, G);
  const f3 = 10 ** bisect(x => lf(x) - mid / Math.SQRT2, 2, 7.5);
  const f0 = 10 ** bisect(x => lf(x) - 0.9999, 4.5, 7.5);
  const gain = closedGain(f, G);
  return { G, mid, gain, f3, funity: f0, product: G * f3, open: openLoop(f), loop: openLoop(f) / G };
}

/* 8. MOSFET bias: examples 8.2 and 8.5, equations 8.5 to 8.10, 8.22, 8.23 */
export const M4351 = { kn: 125e-6 / 2 * 59 / 10, VT: 2.24, lambda: 5e-3 };
export function drainCurrent(VGS, VDS, VT = M4351.VT) {
  const ov = VGS - VT; if (ov <= 0 || VDS <= 0) return 0;
  const m = 1 + M4351.lambda * VDS;
  return VDS < ov ? M4351.kn * (2 * ov * VDS - VDS * VDS) * m : M4351.kn * ov * ov * m;
}
export function mosBias({ VDD, RS, RD, VT, RG1 = 9e6, RG2 = 9e6 }) {
  const VG = VDD * RG2 / (RG1 + RG2);
  const ID = bisect(i => drainCurrent(VG - i * RS, VDD - i * (RS + RD), VT) - i, 0, VDD / (RS + RD));
  const VGS = VG - ID * RS, VDS = VDD - ID * (RS + RD), ov = VGS - VT;
  const region = ov <= 0 || ID < 1e-9 ? 'cutoff' : VDS < ov ? 'triode' : 'saturation';
  return { VG, ID: region === 'cutoff' ? 0 : ID, VGS, VDS, ov, region, gm: region === 'saturation' ? 2 * ID / ov : region === 'triode' ? 2 * M4351.kn * VDS : 0 };
}

/* 9. BJT characteristics and bias: examples 8.1 and 8.3 */
export const Q2222 = { Is: 3.295e-14, VAF: 200, BR: 1 };
/** Collector and base current as PSPICE computes them: equations 8.1 and 8.2 plus the collector junction. */
export function bjt(vbe, vce, bf) {
  const ef = Math.exp(Math.min(vbe / VT27, 200)), vbc = vbe - vce, er = Math.exp(Math.min(vbc / VT27, 200));
  return { ic: Q2222.Is * (ef - er) * (1 - vbc / Q2222.VAF) - Q2222.Is / Q2222.BR * (er - 1),
    ib: Q2222.Is / bf * (ef - 1) + Q2222.Is / Q2222.BR * (er - 1) };
}
/** Collector current for a set base current, as in example 8.1. */
export function outputCurve(IB, vce, bf = 100) { const vbe = bisect(v => bjt(v, vce, bf).ib - IB, 0, 1.2); return bjt(vbe, vce, bf).ic; }
export function bjtBias({ VCC, RB1, RB2, RE, RC, bf }) {
  const VBB = VCC * RB2 / (RB1 + RB2), RB = RB1 * RB2 / (RB1 + RB2);
  const vceOf = vbe => bisect(vce => { const { ic, ib } = bjt(vbe, vce, bf); return VCC - ic * RC - (ic + ib) * RE - vce; }, 0, VCC, 50);
  const vbe = bisect(v => { const { ic, ib } = bjt(v, vceOf(v), bf); return VBB - ib * RB - v - (ic + ib) * RE; }, 0.2, 0.95, 55);
  const VCE = vceOf(vbe), { ic: IC, ib: IB } = bjt(vbe, VCE, bf);
  const region = VCE < vbe - 0.4 ? 'saturation' : 'active';
  return { VBB, RB, VBE: vbe, VCE, IC, IB, IE: IC + IB, VE: (IC + IB) * RE, VC: VCC - IC * RC, VB: vbe + (IC + IB) * RE,
    Isupply: IC + (VCC - vbe - (IC + IB) * RE) / RB1, region, ratio: IC / IB, ICmax: VCC / (RC + RE) };
}
/** Equation 8.13 with a set VBE. */
export const icHand = ({ VCC, RB1, RB2, RE, bf }, VBE) =>
  (VCC * RB2 / (RB1 + RB2) - VBE) / (RB1 * RB2 / (RB1 + RB2) / bf + (bf + 1) / bf * RE);

/* 10. Common-emitter amplifier with a feedback resistor: example 8.11 */
export const CE = { VCC: 15, RB1: 90e3, RB2: 20e3, RE: 2e3, C1: 2e-6, C2: 2e-6, CE: 50e-6, CF: 5e-6, RS: 150 };
/** Solve complex equations Y v = b by elimination with pivoting. Entries are [re, im]. */
function csolve(Y, b) {
  const n = b.length, mul = (p, q) => [p[0] * q[0] - p[1] * q[1], p[0] * q[1] + p[1] * q[0]];
  const div = (p, q) => { const d = q[0] ** 2 + q[1] ** 2; return [(p[0] * q[0] + p[1] * q[1]) / d, (p[1] * q[0] - p[0] * q[1]) / d]; };
  const M = Y.map((r, k) => [...r.map(x => [...x]), [...b[k]]]);
  for (let c = 0; c < n; c++) {
    let p = c; for (let r = c + 1; r < n; r++) if (Math.hypot(...M[r][c]) > Math.hypot(...M[p][c])) p = r;
    [M[c], M[p]] = [M[p], M[c]];
    for (let r = 0; r < n; r++) if (r !== c) {
      const k = div(M[r][c], M[c][c]);
      for (let j = c; j <= n; j++) { const t = mul(k, M[c][j]); M[r][j][0] -= t[0]; M[r][j][1] -= t[1]; }
    }
  }
  return M.map((r, k) => div(r[n], r[k]));
}
export function ceBias(RC = 5e3, bf = 100) { return bjtBias({ ...CE, RC, bf }); }
export function ceAmp({ RF, RL, RC, bf = 100, f, on = true }, q = ceBias(RC, bf)) {
  const w = 2 * Math.PI * f;
  // Small-signal values from the slopes of the device equations at the bias point.
  const h = 1e-6, a = bjt(q.VBE + h, q.VCE, bf), b = bjt(q.VBE - h, q.VCE, bf), c = bjt(q.VBE, q.VCE + h, bf), d = bjt(q.VBE, q.VCE - h, bf);
  const gm = (a.ic - b.ic) / (2 * h), gp = (a.ib - b.ib) / (2 * h), go = Math.max((c.ic - d.ic) / (2 * h), 0), gx = (c.ib - d.ib) / (2 * h);
  // Nodes: 0 source side (2), 1 base (3), 2 emitter (4), 3 collector (6), 4 output (7)
  const Y = Array.from({ length: 5 }, () => Array.from({ length: 5 }, () => [0, 0])), B = Array.from({ length: 5 }, () => [0, 0]);
  const add = (i, j, y) => { for (const [r, s, k] of [[i, i, 1], [j, j, 1], [i, j, -1], [j, i, -1]]) if (r >= 0 && s >= 0) { Y[r][s][0] += k * y[0]; Y[r][s][1] += k * y[1]; } };
  const G = -1, g = R => [1 / R, 0], cap = C => [0, w * C];
  add(0, G, g(CE.RS)); B[0][0] = 1 / CE.RS;                // 1 V source, folded into its resistor
  add(0, 1, cap(CE.C1)); add(1, G, g(CE.RB1)); add(1, G, g(CE.RB2));
  add(2, G, g(CE.RE)); add(2, G, cap(CE.CE)); add(3, G, g(RC)); add(3, 4, cap(CE.C2)); add(4, G, g(RL));
  if (on) { const x = -1 / (w * CE.CF), m = RF * RF + x * x; add(0, 3, [RF / m, -x / m]); }
  const dep = (r, dvbe, dvce) => { Y[r][1][0] += dvbe; Y[r][2][0] -= dvbe + dvce; Y[r][3][0] += dvce; };
  dep(3, gm, go); dep(1, gp, gx); dep(2, -gm - gp, -go - gx);
  const v = csolve(Y, B), mag = z => Math.hypot(z[0], z[1]);
  const iin = [(1 - v[0][0]) / CE.RS, -v[0][1] / CE.RS];
  return { gain: mag(v[4]), Iin: mag(iin), Rin: 1 / mag(iin), Rnode: mag(v[0]) / mag(iin), gm, rpi: 1 / gp, q, vnode: mag(v[0]) };
}
/** Lower cutoff: where the gain falls to 0.707 of its 100 kHz value. */
export function ceLow(p, q) {
  const mid = ceAmp({ ...p, f: 1e5 }, q).gain;
  let hi = 5; for (let x = 5; x >= -0.5; x -= 0.05) if (ceAmp({ ...p, f: 10 ** x }, q).gain < mid / Math.SQRT2) { hi = x; break; }
  return { mid, fL: 10 ** bisect(x => ceAmp({ ...p, f: 10 ** x }, q).gain - mid / Math.SQRT2, hi, hi + 0.05, 40) };
}
