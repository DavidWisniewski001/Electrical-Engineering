// Every formula in the lesson, as plain functions. Inputs in, all outputs out. No drawing code here.
// Page and equation numbers are printed ones from HB214/D Rev. 2 (ON Semiconductor, Nov 2001).
// Points marked "traced" were taken from the drawn curve in the book and carry the reading error stated beside them.

const TAU = Math.PI * 2;
const lerp = (a, b, t) => a + (b - a) * t;

/** Straight-line interpolation on log-log paper; end slopes carry on past the ends. */
export function logLog(points, x) {
  let i = 0;
  while (i < points.length - 2 && x > points[i + 1][0]) i++;
  const [x0, y0] = points[i], [x1, y1] = points[i + 1];
  return y0 * Math.pow(x / x0, Math.log(y1 / y0) / Math.log(x1 / x0));
}

// ---------------------------------------------------------------- 1. Heat sink plate (pages 211 to 218)

function bessel(kind, x) { // Abramowitz and Stegun 9.8 polynomials, good to about 1e-7
  const t = (x / 3.75) ** 2;
  if (kind === 'I0') return x < 3.75
    ? 1 + t * (3.5156229 + t * (3.0899424 + t * (1.2067492 + t * (0.2659732 + t * (0.0360768 + t * 0.0045813)))))
    : (Math.exp(x) / Math.sqrt(x)) * (0.39894228 + (3.75 / x) * (0.01328592 + (3.75 / x) * (0.00225319 + (3.75 / x) * (-0.00157565 + (3.75 / x) * (0.00916281 + (3.75 / x) * (-0.02057706 + (3.75 / x) * (0.02635537 + (3.75 / x) * (-0.01647633 + (3.75 / x) * 0.00392377))))))));
  if (kind === 'I1') return x < 3.75
    ? x * (0.5 + t * (0.87890594 + t * (0.51498869 + t * (0.15084934 + t * (0.02658733 + t * (0.00301532 + t * 0.00032411))))))
    : (Math.exp(x) / Math.sqrt(x)) * (0.39894228 + (3.75 / x) * (-0.03988024 + (3.75 / x) * (-0.00362018 + (3.75 / x) * (0.00163801 + (3.75 / x) * (-0.01031555 + (3.75 / x) * (0.02282967 + (3.75 / x) * (-0.02895312 + (3.75 / x) * (0.01787654 - (3.75 / x) * 0.00420059))))))));
  const y = (x * x) / 4, z = 2 / x;
  if (kind === 'K0') return x <= 2
    ? -Math.log(x / 2) * bessel('I0', x) + (-0.57721566 + y * (0.4227842 + y * (0.23069756 + y * (0.0348859 + y * (0.00262698 + y * (0.0001075 + y * 0.0000074))))))
    : (Math.exp(-x) / Math.sqrt(x)) * (1.25331414 + z * (-0.07832358 + z * (0.02189568 + z * (-0.01062446 + z * (0.00587872 + z * (-0.0025154 + z * 0.00053208))))));
  return x <= 2
    ? Math.log(x / 2) * bessel('I1', x) + (1 / x) * (1 + y * (0.15443144 + y * (-0.67278579 + y * (-0.18156897 + y * (-0.01919402 + y * (-0.00110404 - y * 0.00004686))))))
    : (Math.exp(-x) / Math.sqrt(x)) * (1.25331414 + z * (0.23498619 + z * (-0.0365562 + z * (0.01504268 + z * (-0.00780353 + z * (0.00325614 - z * 0.00068245))))));
}

/** Efficiency of a flat round fin heated over radius ri, with natural radius R (the analysis behind figure 206). */
export function finEfficiency(ri, ro, R) {
  const a = ri / R, b = ro / R;
  const { I0, I1, K0, K1 } = { I0: bessel('I0', a), K0: bessel('K0', a), I1: bessel('I1', b), K1: bessel('K1', b) };
  return ((2 * ri * R) / (ro * ro - ri * ri)) * ((bessel('K1', a) * I1 - bessel('I1', a) * K1) / (I0 * K1 + K0 * I1));
}

export const K_ALUMINIUM = 5.34; // W/(in °C), aluminium 68S in table 26, page 212

/** A flat aluminium plate cooled by still air. mount: 'short' (4 in side upright), 'long' (6 in side upright), 'flat'. */
export function plate({ ts, ta, mount, emissivity, thickness, short = 4, long = 6, ri = 0.22 }) {
  const rise = ts - ta, oneSide = short * long, area = 2 * oneSide;
  const L = mount === 'short' ? short : mount === 'long' ? long : oneSide / (short + long); // table 27
  const h0 = 2.21e-3 * Math.pow(rise / L, 0.25);                                            // eq 13.5
  const hc = mount === 'flat' ? (h0 * (0.9 + 0.45)) / 2 : h0;                               // table 27, averaged over both faces
  const k4 = t => ((t + 273.15) / 100) ** 4;
  const hr = (3.68e-3 * emissivity * (k4(ts) - k4(ta))) / rise;                             // eq 13.7
  const ht = hc + hr;
  const ro = Math.sqrt((oneSide + (short + long) * thickness) / Math.PI);                   // table 29
  const R = Math.sqrt((K_ALUMINIUM * thickness) / (2 * ht));                                // eq 13.11
  const eta = finEfficiency(ri, ro, R);
  return { rise, area, L, h0, hc, hr, ht, ro, R, eta, rConv: 1 / (hc * area), rRad: 1 / (hr * area),
    rIdeal: 1 / (ht * area), rSA: 1 / (eta * ht * area), watts: eta * area * ht * rise,
    wConv: eta * area * hc * rise, wRad: eta * area * hr * rise };
}
/** Forced air, eq 13.6. Speed in feet per minute, length in inches. */
export const forcedCoefficient = (speed, length) => 6.63e-3 * Math.pow(speed ** 3 / length, 0.25);

// ---------------------------------------------------------------- 2. Transient junction temperature (pages 38 to 44)

// Values of r(t) printed in the book's two worked examples (pages 43 and 44), t in ms.
export const R_USED = [[0.1, 0.02], [0.2, 0.027], [1, 0.054], [1.2, 0.056], [1.3, 0.058], [2.2, 0.066], [3.2, 0.072], [3.4, 0.073],
  [3.5, 0.074], [5.5, 0.083], [6.92, 0.088], [7.92, 0.091], [9.34, 0.096], [156.92, 0.315], [159.34, 0.317]];
// Figure 38(a) as drawn, traced; about 5 % reading error.
export const R_DRAWN = [[0.5, 0.0131], [0.612, 0.0146], [0.772, 0.0167], [1.04, 0.0196], [1.47, 0.0234], [2.18, 0.0283], [3.29, 0.034], [5.01, 0.0402], [7.56, 0.0463],
  [11.2, 0.0513], [23.6, 0.0602], [47.1, 0.0697], [84.2, 0.0787], [130, 0.0868], [182, 0.0958], [252, 0.111], [441, 0.146], [844, 0.202], [1590, 0.283], [2470, 0.369], [3040, 0.419],
  [5080, 0.527], [9420, 0.638], [18900, 0.752], [50000, 0.973]];
/** Share of the final temperature rise reached t ms after a steady power starts. */
export function thermalResponse(t, reading) {
  if (t <= 0) return 0;
  const p = reading === 'axis' ? R_DRAWN : R_USED;
  if (t < p[0][0]) return p[0][1] * Math.sqrt(t / p[0][0]); // page 38: rise goes as the square root of time
  return Math.min(1, logLog(p, t));
}
/** Three rectangular pulses, eq 2.10. Times in ms. */
export function pulses({ p1, p2, p3, w1 = 0.1, gap, w2, rth, reading }) {
  const t = [0, w1]; t.push(w1 + gap); t.push(t[2] + w2); t.push(t[3] + 2); t.push(t[4] + 0.2);
  const P = [p1, p2, p3], r = x => thermalResponse(x, reading);
  const parts = at => P.map((p, i) => rth * p * (r(at - t[2 * i]) - r(at - t[2 * i + 1])));
  const rise = at => parts(at).reduce((a, b) => a + b, 0);
  const ends = [1, 3, 5].map(i => ({ t: t[i], rise: rise(t[i]), parts: parts(t[i]) }));
  const hottest = ends.reduce((b, e, i) => (e.rise > ends[b].rise ? i : b), 0);
  return { t, P, ends, rise, hottest, peak: ends[hottest].rise, energy: [p1 * w1, p2 * w2, p3 * 0.2] };
}

// ---------------------------------------------------------------- 3. Thermal runaway (pages 45 to 46)

// Fit to curve A of figure 46, traced. Largest miss 0.04 W between 20 and 94 °C.
export const HEAT = { a: 0.572, b: 0.270, c: 20.6 };
export const heatMade = (tj, scale = 1) => scale * (HEAT.a + HEAT.b * Math.exp((tj - 60) / HEAT.c));
export function runaway({ ta, rth, scale }) {
  const f = tj => heatMade(tj, scale), slope = tj => (scale * HEAT.b * Math.exp((tj - 60) / HEAT.c)) / HEAT.c;
  const tEdge = 60 + HEAT.c * Math.log(HEAT.c / (scale * HEAT.b * rth)); // where dP/dT = 1/Rth, eq 2.12
  const taMax = tEdge - rth * f(tEdge);
  const stable = ta < taMax;
  let tj = null, upper = null;
  if (stable) {
    const g = x => ta + rth * f(x) - x;
    const root = (lo, hi) => { for (let i = 0; i < 80; i++) { const m = (lo + hi) / 2; (g(lo) > 0) === (g(m) > 0) ? (lo = m) : (hi = m); } return (lo + hi) / 2; };
    tj = root(ta, tEdge); upper = root(tEdge, tEdge + 400);
  }
  const steps = [ta]; // the climb: heat sets temperature, temperature sets heat
  for (let i = 0; i < 40 && steps[steps.length - 1] < 150; i++) steps.push(Math.min(150, ta + rth * f(steps[steps.length - 1])));
  return { stable, tj, upper, tEdge, taMax, margin: taMax - ta, watts: stable ? f(tj) : null, loop: stable ? rth * slope(tj) : null, steps };
}
/** Page 46: highest ambient for a Schottky bridge with a capacitor filter. */
export const ambientLimit = ({ tr, rth, pf }) => tr - rth * pf; // eq 2.15
export const equivalentReverse = (vrms, fv) => 1.41 * vrms * fv; // eq 2.16

// ---------------------------------------------------------------- 4. Polyphase circuits (chapter 6)

export const CIRCUITS = {
  single: { m: 2, legs: 4, kind: 'bridge', phases: 1 },
  star: { m: 3, legs: 3, kind: 'star', phases: 3 },
  bridge: { m: 6, legs: 6, kind: 'bridge', phases: 3 },
  twelve: { m: 12, legs: 12, kind: 'series', phases: 6 },
};
/** Ideal diodes, resistive load. Everything is worked out from the waveforms, then scaled to the wanted output. */
export function polyphase({ circuit, volts, amps, line = 60 }) {
  const c = CIRCUITS[circuit], N = 1440;
  const legV = (set, k, x) => Math.sin(x - (TAU * k) / 3 - (set * Math.PI) / 6);
  const out = new Float64Array(N), on = new Uint8Array(N); let back = 0;
  const three = (set, x) => { // one three-phase bridge from phase voltages
    const v = [0, 1, 2].map(k => legV(set, k, x)), hi = v.indexOf(Math.max(...v)), lo = v.indexOf(Math.min(...v));
    return { v: v[hi] - v[lo], hi, reverse: v[hi] - v[0] };
  };
  for (let i = 0; i < N; i++) {
    const x = ((i + 0.5) / N) * TAU;
    if (circuit === 'single') { out[i] = Math.abs(Math.sin(x)); on[i] = Math.sin(x) > 0 ? 1 : 0; back = Math.max(back, -Math.sin(x)); }
    else if (circuit === 'star') { const v = [0, 1, 2].map(k => legV(0, k, x)), hi = Math.max(...v); out[i] = hi; on[i] = v[0] === hi ? 1 : 0; back = Math.max(back, hi - v[0]); }
    else { const a = three(0, x); on[i] = a.hi === 0 ? 1 : 0; back = Math.max(back, a.reverse); out[i] = a.v + (circuit === 'twelve' ? three(1, x).v : 0); }
  }
  let s = 0, s2 = 0, d = 0, d2 = 0, dp = 0, top = 0, bottom = Infinity;
  for (let i = 0; i < N; i++) { const o = out[i], q = on[i] ? o : 0; s += o; s2 += o * o; d += q; d2 += q * q; dp = Math.max(dp, q); top = Math.max(top, o); bottom = Math.min(bottom, o); }
  const mean = s / N, rms = Math.sqrt(s2 / N), k = volts / mean, ka = amps / mean, avg = (d / N) * ka, dr = Math.sqrt(d2 / N) * ka;
  const wave = Array.from(out, v => v * k);
  return { ...c, wave, on: Array.from(on), top: top * k, bottom: bottom * k, ripple: Math.sqrt(Math.max(0, (rms / mean) ** 2 - 1)), rippleHz: c.m * line,
    average: avg, rms: dr, peak: dp * ka, form: dr / avg, inverse: back * k, legVolts: (k / Math.SQRT2), ratio: mean ** 2 / rms ** 2 };
}
export const formFactor = m => Math.sqrt((Math.PI / 2) * (Math.PI / m + 0.5 * Math.sin(TAU / m))) / Math.sin(Math.PI / m); // eq 6.8
export const singleHarmonic = (n, m) => Math.SQRT2 / ((n * m) ** 2 - 1); // eq 6.15

// ---------------------------------------------------------------- 5 and 6. Bridge with a capacitor (chapter 7)

/** Bridge, source resistance rs, source inductance ls, capacitor c, load rl. Steady state by time stepping. SI units. */
export function capacitorBridge({ vm, rs, ls = 0, c, rl, f = 60, n = 1440 }) {
  const w = TAU * f, h = 1 / f / n, vs = k => vm * Math.sin((TAU * k) / n);
  const v = new Float64Array(n + 1), i = new Float64Array(n + 1);
  let vc = vm * 0.9, il = 0;
  const run = (vc0, i0) => {
    let u = vc0, j = i0; v[0] = u; i[0] = j;
    for (let k = 1; k <= n; k++) {
      const e = vs(k);
      if (ls === 0) { // capacitor equation only, implicit so small rs is safe
        const g = Math.abs(e), off = u / (1 + h / (rl * c));
        if (g > off) { u = (u + (h * g) / (rs * c)) / (1 + h / (rs * c) + h / (rl * c)); j = Math.max(0, (g - u) / rs) * Math.sign(e); }
        else { u = off; j = 0; }
      } else {
        const sg = j !== 0 ? Math.sign(j) : Math.abs(e) > u ? Math.sign(e) : 0;
        if (sg) { // i and u solved together, implicit
          const a = ls / h + rs, b = c / h + 1 / rl; // a*i + sg*u = e + ls/h*j ; b*u - sg*i = c/h*u
          const p = e + (ls / h) * j, q = (c / h) * u;
          const ni = (p * b - sg * q) / (a * b + 1);
          if (ni * sg <= 0) { j = 0; u = u / (1 + h / (rl * c)); } else { j = ni; u = (q + sg * ni) / b; }
        } else { j = 0; u = u / (1 + h / (rl * c)); }
      }
      v[k] = u; i[k] = j;
    }
    return [u, j];
  };
  let prev = null;
  for (let q = 0; q < 600; q++) {
    const [u, j] = run(vc, il), d = u - vc;
    if (Math.abs(d) < 1e-7 * vm && Math.abs(j - il) < 1e-6 * (vm / rl)) break;
    if (prev !== null && q % 4 === 3 && Math.abs(d) < Math.abs(prev) && d * prev > 0) { const r = d / prev; vc = Math.min(vm * 1.6, vc + d / (1 - r)); } else vc = u;
    prev = d; il = j;
  }
  let s = 0, s2 = 0, a = 0, a2 = 0, pk = 0, power = 0, on = 0, vmax = 0, vmin = Infinity; const four = {};
  for (let k = 1; k <= n; k++) {
    const x = Math.abs(i[k]); s += v[k]; s2 += v[k] ** 2; a += x; a2 += x * x; pk = Math.max(pk, x); power += vs(k) * i[k]; if (x > 0) on++;
    vmax = Math.max(vmax, v[k]); vmin = Math.min(vmin, v[k]);
  }
  for (const m of [1, 3, 5, 7, 9, 11]) { let p = 0, q = 0; for (let k = 1; k <= n; k++) { p += i[k] * Math.sin((TAU * m * k) / n); q += i[k] * Math.cos((TAU * m * k) / n); } four[m] = (2 / n) * Math.hypot(p, q); }
  const dc = s / n, irms = Math.sqrt(a2 / n), iavg = a / n, perDiode = iavg / 2, diodeRms = irms / Math.SQRT2;
  return { v: Array.from(v), i: Array.from(i), dc, dcRatio: dc / vm, ripple: Math.sqrt(Math.max(0, s2 / n - dc * dc)) / dc, vmax, vmin,
    peak: pk, diodeAverage: perDiode, diodeRms, peakRatio: pk / perDiode, form: diodeRms / perDiode, lineRms: irms,
    angle: (180 * on) / n, powerFactor: power / n / ((vm / Math.SQRT2) * irms), power: power / n,
    harmonics: [3, 5, 7, 9, 11].map(m => four[m] / four[1]), thd: Math.sqrt(Math.max(0, 2 * irms * irms - four[1] ** 2)) / four[1], loadAmps: dc / rl, wcr: w * c * rl };
}
/** Page 122: worst switch-on surge. */
export const inrush = ({ vm, rs, c }) => ({ amps: vm / rs, tau: rs * c });
/** First half cycles after closing the switch at the voltage peak, capacitor empty. */
export function startUp({ vm, rs, c, rl, f = 60, cycles = 3, n = 720 }) {
  const h = 1 / f / n, i = [], v = []; let u = 0;
  for (let k = 0; k <= n * cycles; k++) {
    const g = Math.abs(vm * Math.cos((TAU * k) / n));
    if (k) { const off = u / (1 + h / (rl * c)); u = g > off ? (u + (h * g) / (rs * c)) / (1 + h / (rs * c) + h / (rl * c)) : off; }
    i.push(k ? Math.max(0, (g - u) / rs) : vm / rs); v.push(k ? u : 0);
  }
  return { i, v, seconds: cycles / f };
}

/** Half-sine current pulse of `angle` degrees, once per cycle (figures 75 and 76, page 81). */
export const pulseShape = angle => ({ peakRatio: (Math.PI / 2) * (360 / angle), form: (Math.PI / 2) * Math.sqrt(180 / angle) });
export const RMS_LIMIT = 39.3; // A, figure 77, page 82

/** Problem 6: a line-fed bridge with reactance zr (share of load impedance V²/P) in the line. */
export function lineCurrent({ vrms, watts, zr, f = 60 }) {
  const vm = vrms * Math.SQRT2, z = (vrms * vrms) / watts, ls = (zr * z) / (TAU * f);
  // The load resistance that takes the wanted power depends on the output voltage, so close in on it.
  let rl = (vm * vm * 0.9) / watts, r;
  for (let k = 0; k < 12; k++) {
    r = capacitorBridge({ vm, rs: 0.002 * z, ls, c: 100 / (TAU * f * rl), rl, f });
    const next = (r.dc * r.dc) / watts;
    if (Math.abs(next / rl - 1) < 1e-5) break;
    rl = next;
  }
  return { ...r, z, ls, rl, c: 100 / (TAU * f * rl), sineAmps: watts / vrms };
}
export const TABLE20 = { 0.01: [0.83, 0.562, 0.292, 0.117, 0.086], 0.02: [0.763, 0.424, 0.154, 0.087, 0.071], 0.05: [0.635, 0.22, 0.081, 0.061, 0.035], 0.1: [0.498, 0.102, 0.073, 0.038, 0.025] };
/** Share of the rms current that is at line frequency. */
export const distortionFactor = h => 1 / Math.sqrt(1 + h.reduce((s, x) => s + x * x, 0));

// ---------------------------------------------------------------- 7. Voltage doublers (pages 131 to 133)

export function doubler({ kind, vrms, rs, c, rl, f = 60, n = 1440 }) {
  const vm = Math.SQRT2 * vrms, h = 1 / f / n;
  let a = vm * 0.7, b = kind === 'full' ? vm * 0.7 : vm * 1.4;
  const va = new Float64Array(n + 1), vb = new Float64Array(n + 1), i1 = new Float64Array(n + 1), i2 = new Float64Array(n + 1);
  const cycle = () => {
    va[0] = a; vb[0] = b;
    for (let k = 1; k <= n; k++) {
      const e = vm * Math.sin((TAU * k) / n); let p = 0, q = 0;
      if (kind === 'full') { // a: upper capacitor, b: lower. The load sees a + b.
        const il = (a + b) / rl;
        const up = a - (h * il) / c, dn = b - (h * il) / c;
        if (e > up) { const x = (up + (h * e) / (rs * c)) / (1 + h / (rs * c)); p = Math.max(0, (e - x) / rs); a = Math.max(0, x); } else a = Math.max(0, up);
        if (-e > dn) { const x = (dn + (h * -e) / (rs * c)) / (1 + h / (rs * c)); q = Math.max(0, (-e - x) / rs); b = Math.max(0, x); } else b = Math.max(0, dn);
      } else { // a: coupling capacitor (+ towards the diodes), b: output capacitor
        const g = 1 + h / (rl * c), off = b / g;
        if (e + a > off) { // D1: source, rs and the coupling capacitor in series into the output
          const r = rs + h / c + h / c / g; p = (e + a - off) / r; a -= (h * p) / c; b = (b + (h * p) / c) / g;
        } else { b = off; if (e + a < 0) { q = -(e + a) / (rs + h / c); a += (h * q) / c; } }
      }
      va[k] = a; vb[k] = b; i1[k] = p; i2[k] = q;
    }
  };
  for (let q = 0; q < 400; q++) { const a0 = a, b0 = b; cycle(); if (Math.abs(a - a0) + Math.abs(b - b0) < 1e-6 * vm) break; }
  const out = Array.from(va, (x, k) => (kind === 'full' ? x + vb[k] : vb[k]));
  let s = 0, s2 = 0, d = 0, d2 = 0, pk = 0;
  for (let k = 1; k <= n; k++) { s += out[k]; s2 += out[k] ** 2; d += i1[k]; d2 += i1[k] ** 2; pk = Math.max(pk, i1[k], i2[k]); }
  const dc = s / n, avg = d / n;
  return { vm, out, i1: Array.from(i1), i2: Array.from(i2), va: Array.from(va), vb: Array.from(vb), dc, ratio: dc / vm, loadAmps: dc / rl, ripple: Math.sqrt(Math.max(0, s2 / n - dc * dc)) / dc,
    peakRatio: pk / avg, form: Math.sqrt(d2 / n) / avg, peak: pk, average: avg, wcr: TAU * f * c * rl, inverse: 2 * vm, rippleHz: (kind === 'full' ? 2 : 1) * f };
}
export const surgeResistor = (vHigh, ifsm) => (1.41 * vHigh) / ifsm; // page 131

// ---------------------------------------------------------------- 8. Fuse and diode (pages 148 to 150)

// Ends of the drawn lines in figures 147 and 148, traced: [fault A, value]. About 5 % reading error.
const x147 = x => 1000 * 10 ** ((x - 207.7) / 102.65), y147 = y => 3000 * 10 ** ((684.4 - y) / (270.1 / Math.log10(700 / 3)));
const x148 = x => 30 * 10 ** ((x - 171.4) / (288.1 / Math.log10(1e5 / 30))), y148 = y => 30 * 10 ** ((343.9 - y) / (270.1 / 3));
const line = (fx, fy, [a, b, c, d]) => [[fx(a), fy(b)], [fx(c), fy(d)]];
export const FUSES = {
  50: { i2t: [216.7, 669.8, 413, 652.1], ip: [271.6, 230.9, 459.7, 168.4] },
  100: { i2t: [226.8, 648.3, 413, 633.4], ip: [311.5, 194.6, 459.7, 145.4] },
  150: { i2t: [243.1, 629.1, 413, 614.2], ip: [331.6, 182.8, 459.7, 135.3] },
  200: { i2t: [257.5, 585.9, 413, 571], ip: [336.4, 173.7, 459.7, 130.1] },
  250: { i2t: [267.6, 550.4, 413, 528.3], ip: [347.5, 156.6, 459.7, 115.1] },
  300: { i2t: [274.3, 530.2, 412.5, 509.6], ip: [355.1, 145.8, 459.7, 108.9] },
  400: { i2t: [288.7, 498.6, 412.5, 475.5], ip: [362.3, 135.1, 459.7, 100.7] },
};
export const FUSE_LIST = Object.keys(FUSES).map(Number);
export const clearingTime = (i2t, ip) => (3 * i2t) / (ip * ip);   // eq 9.1, seconds
export const surgeI2t = (ifsm, t = 0.0083) => (ifsm * ifsm * t) / 2; // eq 9.2
export function fuse({ rating, fault, diodeI2t }) {
  const l1 = line(x147, y147, FUSES[rating].i2t), l2 = line(x148, y148, FUSES[rating].ip);
  const from = Math.max(l1[0][0], l2[0][0]) * 0.97, covered = fault >= from;
  const i2t = logLog(l1, fault), letThrough = logLog(l2, fault), bare = fault * Math.SQRT2; // symmetrical peak without a fuse
  const tc = clearingTime(i2t, letThrough);
  // The diode's figure holds from 1 to 8.3 ms (page 150). Ten per cent either side allows for reading the graphs.
  const inWindow = tc >= 0.0009 && tc <= 0.0092, share = i2t / diodeI2t;
  return { covered, from, i2t, letThrough, bare, tc, inWindow, share, verdict: !covered || !inWindow ? 'outside' : share < 1 ? 'ok' : 'fail' };
}
export const fuseSurge = (vrms, factor) => Math.SQRT2 * vrms * (1 + factor); // page 144

// ---------------------------------------------------------------- 9. Reverse recovery (pages 164 to 167)

export function recovery({ volts, amps, rise, life, khz }) { // rise and life in ns
  const x = Math.sqrt((2 * life) / rise);       // IRM/IO from Qa = ta IRM/2, ta/tri = IRM/IO and Qa = IO life
  const ta = x * rise, ideal = 0.5 * volts * amps * rise * 1e-9 * khz * 1e3;
  const ratio = (1 + x) ** 2;                   // eq 10.3
  const printed = 1 + (2 * life) / rise + Math.sqrt((16 * life) / rise); // eq 10.5 exactly as printed
  return { x, irm: x * amps, ta, charge: amps * life, ideal, ratio, printed, watts: ideal * ratio, extra: ideal * (ratio - 1), didt: amps / rise, peak: amps * (1 + x) };
}

// ---------------------------------------------------------------- 10. Ringing, snubber and clamp (pages 159, 169 to 171, 184)

export const kick = (l, i, t) => (l * i) / t; // page 159
/** volts, amps, l in µH, c in pF, r in ohm, khz, clamp in V. mode: 'none', 'snubber', 'zener'. */
export function snubber({ mode, volts, amps, l, c, r, khz, clamp, rating, n = 900 }) {
  const L = l * 1e-6, C = c * 1e-12, cb = L * (amps / volts) ** 2, rb = volts / amps, stored = 0.5 * L * amps * amps;
  const base = { cb: cb * 1e12, rb, stored: stored * 1e6 };
  const limited = level => { // whatever breaks down holds the voltage while the inductor empties
    const over = level - volts, joules = (stored * level) / over, t = (L * amps) / over;
    const span = Math.max(4 * t, 1e-7), wave = [];
    for (let k = 0; k <= n; k++) { const x = (k / n) * span; wave.push(x < t ? level : volts); }
    return { ...base, peak: level, joules: joules * 1e6, watts: joules * khz * 1e3, tau: t * 1e9, wave, span: span * 1e9 };
  };
  if (mode === 'none') return { ...limited(rating * 1.1), avalanche: true };          // the diode itself breaks down
  if (mode === 'zener') { const real = limited(Math.min(clamp, rating * 1.1)); return { ...real, avalanche: clamp > rating * 1.1 }; }
  const w0 = 1 / Math.sqrt(L * C), z = (r / 2) * Math.sqrt(C / L), span = 14 / w0, wave = []; let peak = 0;
  const N = 6000;
  let i = amps, v = 0; const h = span / N, f = (i, v) => [(volts - v - r * i) / L, i / C];
  for (let k = 0; k <= N; k++) {
    const d = v + r * i; peak = Math.max(peak, d); if (k % Math.round(N / n) === 0) wave.push(d);
    // exact trapezoid step
    const a = 1 + (h * r) / (2 * L) + (h * h) / (4 * L * C), ni = (i * (1 - (h * r) / (2 * L) - (h * h) / (4 * L * C)) + (h * (volts - v)) / L) / a;
    v += (h * (i + ni)) / (2 * C); i = ni;
  }
  const loss = stored + C * volts * volts; // eq 10.13
  return { ...base, peak, damping: z, joules: loss * 1e6, watts: loss * khz * 1e3, tau: r * C * 1e9, wave, span: span * 1e9, avalanche: peak > rating * 1.1 };
}
/** Page 184: rise on an overvoltage capacitor that catches the inductor's energy. */
export const catchRise = (i, l, c) => i * Math.sqrt(l / c);

/** Share of the root temperature rise left at radius r on the plate (same analysis as finEfficiency). */
export function finProfile(ri, ro, R, r) {
  const K1b = bessel('K1', ro / R), I1b = bessel('I1', ro / R), f = x => bessel('I0', x / R) * K1b + bessel('K0', x / R) * I1b;
  return f(r) / f(ri);
}

/** Radius in inches where the plate's rise has dropped to `share` of the rise at the diode; 99 if it never drops that far. */
export function radiusAt(share, ri, ro, R) {
  if (finProfile(ri, ro, R, ro) >= share) return 99;
  let lo = ri, hi = ro;
  for (let i = 0; i < 40; i++) { const m = (lo + hi) / 2; finProfile(ri, ro, R, m) > share ? (lo = m) : (hi = m); }
  return (lo + hi) / 2;
}
