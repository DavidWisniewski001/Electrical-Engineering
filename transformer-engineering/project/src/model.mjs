// Every formula in the lesson, as plain functions: inputs in, all outputs out.
// Equation numbers are those of Kulkarni and Khaparde, Transformer Engineering (2004).
export const MU0 = 4e-7 * Math.PI, EPS0 = 8.854e-12, RHO_CU = 0.0211e-6;

// The 31.5 MVA, 132/33 kV, 50 Hz, Yd1 transformer of Examples 1.2, 2.1 and 3.1.
export const T31 = {
  VhvLine: 132e3, S: 31.5e6, Ihv: 31.5e6 / (Math.sqrt(3) * 132e3), vpt: 76.21,
  coreD: 0.56, lvID: 0.606, lvT: 0.07, gap: 0.05, hvT: 0.1, Hw: 1.26, yokeClear: 0.13,
};
const VPH = T31.VhvLine / Math.sqrt(3);
const NI = T31.Ihv * 1000; // HV ampere-turns of Example 3.1
const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));

/* 1. Volts per turn, core area and over-excitation. Example 1.1, section 2.4. */
export const KNEE = 1.9, BSAT = 2.03;
export function core({ over, under, B, A }) {
  const vpt = 4.44 * 50 * B * A;
  const turns = VPH / vpt;
  const ratio = (1 + over / 100) / (1 - under / 100);
  const Bstress = B * ratio;
  // Net iron fills 82% of the circle: 76.21 V/turn at 1.7 T inside the 560 mm core of Example 3.1.
  const D = Math.sqrt((4 * A) / (Math.PI * 0.82));
  return { vpt, turns, ratio, Bstress, Bmax: KNEE / ratio, margin: (KNEE - Bstress) / KNEE, D };
}

/* 2. Core loss. Equations 2.3 to 2.5, joint and stacking data of section 2.1.2. */
const GAPS = [[0, 1], [1.5, 1.015], [2, 1.035], [3, 1.1]]; // middle of each range the book quotes
export const gapFactor = (g) => {
  for (let i = 1; i < GAPS.length; i++) if (g <= GAPS[i][0]) {
    const [x0, y0] = GAPS[i - 1], [x1, y1] = GAPS[i];
    return y0 + ((y1 - y0) * (g - x0)) / (x1 - x0);
  }
  return 1.1;
};
export const LAY = { 1: 0.975, 2: 1, 4: 1.035 };
export function coreLoss({ B, f, t, g, lay }) {
  const A = VPH / 920 / (4.44 * f * B); // same volts per turn as Example 2.1, so the flux is fixed
  const D = Math.sqrt((4 * A) / (Math.PI * 0.82));
  const length = 3 * (T31.Hw + 2 * T31.yokeClear) + 4 * 1.1 + 2 * D; // three limbs, two yokes, 1.1 m between limb centres
  const mass = 7650 * A * length;
  const hyst = 0.525 * (f / 50) * (B / 1.7) ** 3; // equation 2.4
  const eddy = 0.525 * (f / 50) ** 2 * (t / 0.27) ** 2 * (B / 1.7) ** 2; // equation 2.3
  const w = hyst + eddy;
  const Kb = 1.18 * gapFactor(g) * LAY[lay];
  const loss = mass * Kb * w; // equation 2.5
  return { A, D, mass, hyst, eddy, w, Kb, loss, energy: loss * 8.76 }; // energy in Wh/1000 per year -> kWh
}

/* 3. Inrush. Example 2.1, equations 2.31 and 2.34 to 2.38. */
export const K1 = 0.9, K2 = 1.15, K3 = 2.26;
export function inrush({ angle, resid, B, R }, cycles = 5) {
  const N = 920, Aw = (Math.PI / 4) * 0.98 ** 2, hw = 1.25;
  const Xs = ((MU0 * N * N * Aw) / hw) * 2 * Math.PI * 50; // 2.35
  const offset = B * Math.cos((angle * Math.PI) / 180); // equation 2.31: the part of the swing that starts displaced
  let Br = resid * B;
  const peaks = [], Bpeaks = [], residuals = [];
  let theta1 = 0;
  for (let i = 0; i < cycles; i++) {
    const theta = K1 * Math.acos(clamp((BSAT - offset - Br) / B, -1, 1)); // 2.36
    if (!i) theta1 = theta;
    peaks.push(((K2 * VPH * Math.SQRT2) / Xs) * (1 - Math.cos(theta))); // 2.37
    Bpeaks.push(offset + B + Br);
    residuals.push(Br);
    Br = Math.max(0, Br - ((B * K3 * R) / Xs) * 2 * (Math.sin(theta) - theta * Math.cos(theta))); // 2.38
  }
  const first = peaks[0];
  const quick = Math.max(0, ((offset + B + resid * B - BSAT) * 0.22 * hw) / (MU0 * Aw * N)); // 2.34
  return { Xs, theta: theta1, peaks, first, line: (first * 2) / 3, fifth: peaks[Math.min(4, cycles - 1)], times: ((first * 2) / 3) / (T31.Ihv * Math.SQRT2), Bpeak: Bpeaks[0], residuals, quick };
}

/* 4. Leakage reactance. Example 3.1, equations 3.1, 3.12 and 3.16 to 3.18. */
const rogowski = (h, w) => 1 - (1 - Math.exp((-Math.PI * h) / w)) / ((Math.PI * h) / w);
export function reactance({ gap, T1, Hw, taps }) { // mm
  const f = 50, t1 = T1 / 10, tg = gap / 10, t2 = 10, H = Hw / 10; // centimetres, as in the book
  const id = T31.lvID * 100, D1 = id + t1, Dg = id + 2 * t1 + tg, D2 = id + 2 * t1 + 2 * tg + t2;
  const KR = rogowski(H, t1 + tg + t2), Heq = H / KR;
  const parts = [(t1 * D1) / 3, tg * Dg, (t2 * D2) / 3], ATD = parts[0] + parts[1] + parts[2];
  const Xmain = (2.48e-5 * f * NI * ATD) / (Heq * T31.vpt);
  let Xtap = 0, KRt = 0, ATDt = 0;
  if (taps) { // two halves, each 5% of the ampere-turns, set across the winding
    const a = (0.45 * Hw) / 10, b = (0.05 * Hw) / 10;
    KRt = rogowski(t2, a + b);
    ATDt = ((a + b) / 3) * 0.05 ** 2 * D2;
    Xtap = (2 * 2.48e-5 * f * NI * ATDt) / ((t2 / KRt) * T31.vpt);
  }
  const X = Xmain + Xtap;
  return { D1, Dg, D2, KR, Heq, parts, ATD, Xmain, Xtap, KRt, ATDt, X, Isc: 100 / X, Bgap: (Math.SQRT2 * MU0 * NI) / (Hw / 1000) };
}

/* 5. Eddy and circulating current loss in a disk winding. Sections 4.5.1 and 4.6.1. */
export const delta = (rho, mur, f) => Math.sqrt(rho / (Math.PI * f * MU0 * mur));
export const layerFactor = (L) => { const a = (L - 1) / L; return a * a + a + 1; }; // 4.101, layer next to the gap
export function strands({ t, n, turns, trans }) { // t in mm, n strands in parallel, turns per disk
  const f = 50, ti = 0.7, hr = 0.8, tm = t / 1000, d = delta(RHO_CU, 1, f);
  const m = n * turns;
  // Equation 4.99 divided by the I2R loss per unit volume, with the gap field written in terms of current density.
  const eddy = ((tm / d) ** 4 * m * m * hr * hr) / 9;
  const R = (n * (t + ti)) / 1000;
  const k = 0.48e-4 * Math.sqrt((hr * t * f) / ((t + ti) * RHO_CU)); // 4.116, with the coefficient the book's working uses
  const circ = trans ? 0 : (2.4e6 / 180) * (k * R) ** 4 * (1 - 5 / n ** 2 + 4 / n ** 4); // 4.115
  const I2R = (130 * 8 * 2.4) / (n * t); // kW; same current and strand width, so resistance follows copper depth
  return { d, m, eddy, R, k, circ, I2R, Peddy: eddy * I2R, Pcirc: circ * I2R, total: I2R * (1 + eddy + circ), hot: layerFactor(turns), hotEddy: eddy * layerFactor(turns), depth: R * turns };
}

/* 6. Bushing mounting plate. Section 5.7 (5.29), loss from sections 4.5.1 and 5.1.1. */
export const PLATES = { ms: { sigma: 7e6, mur: 100, al: 1.4 }, ss: { sigma: 1.136e6, mur: 1, al: 1 } };
export const slabLoss = (xi) => (xi < 1e-3 ? xi ** 3 / 6 : (Math.sinh(xi) - Math.sin(xi)) / (Math.cosh(xi) + Math.cos(xi)));
export function plate({ I, d, t, mat }) { // A, mm, mm
  const p = PLATES[mat], dm = d / 1000, tm = t / 1000;
  const Imax = 2460 * dm * (Math.sqrt(1 + 3.9 * (1 + (2.4 * Math.sqrt(tm)) / dm)) - 1);
  const skin = delta(1 / p.sigma, p.mur, 50), xi = tm / skin;
  const H = (3.527 * I) / (2 * Math.PI * dm); // r.m.s., half way between two leads, three-phase sum
  const heat = (p.al * 2 * H * H * slabLoss(xi)) / (p.sigma * skin); // W per m2 of plate, both faces
  return { Imax, use: I / Imax, skin, xi, H, heat, ok: mat === "ss" || I <= Imax };
}

/* 7. Short circuit: heating, hoop stress, supports. Sections 6.1 to 6.3 and 6.5.2. */
export const E_CU = 1.1e11;
export function shortCircuit({ Z, J, time, t, Ns }) { // %, A/mm2, s, mm, supports
  const z = Z / 100, times = 1 / z, Jsc = J / z, k = 1.8;
  const T = 105 + (2 * (105 + 235)) / (106000 / (Jsc * Jsc * time) - 1); // 6.17
  const base = ((MU0 * NI * J * 1e6) / (2 * T31.Hw)) * (k / z) ** 2; // 6.22 with N x At = NI / J; times the mean diameter
  const hv = base * 0.946, lv = base * 0.676; // Pa
  const need = (676 / t) * Math.sqrt((12 * lv) / E_CU); // 6.36
  const crit = Ns > 2 ? (E_CU / 12) * ((t * Ns) / 676) ** 2 * ((Ns * Ns - 4) / (Ns * Ns)) : 0; // 6.35
  return { times, peak: times * k * Math.SQRT2, Jsc, T, hv, lv, need, crit, holds: crit >= lv, cool: T <= 250 };
}

/* 8. First instant of a surge. Sections 7.1 to 7.3. */
export const profile = (alpha, grounded, x) => { // x = 1 at the line end, 0 at the neutral
  if (alpha < 1e-3) return grounded ? x : 1;
  const e = Math.exp;
  return grounded
    ? (e(alpha * (x - 1)) - e(-alpha * (x + 1))) / (1 - e(-2 * alpha))
    : (e(alpha * (x - 1)) + e(-alpha * (x + 1))) / (1 + e(-2 * alpha));
};
export function surge({ wind, tp, gap, grounded }) { // tp: paper per turn, both sides, mm; gap to LV, mm
  const ND = 10, NDW = 100, Dm = 0.946, w = 9e-3, R = 0.1, ts = 3.5e-3, k = 0.65, epP = 3.5, epO = 2.2, epS = 4.5;
  const p = tp / 1000, g = gap / 1000, Dg = 0.746 + g;
  const CT = (EPS0 * epP * Math.PI * Dm * (w + p)) / p; // 7.16
  const CDA = EPS0 * (k / (p / epP + ts / epO) + (1 - k) / (p / epP + ts / epS)) * Math.PI * Dm * (R + ts); // 7.17
  const CS = wind === "cont"
    ? (CT * (ND - 1)) / (NDW * ND * ND) + ((4 * (NDW - 1)) / NDW ** 2) * (CDA / 3) // 7.28 with 7.23
    : ((CT / 4) * (ND + ((ND - 1) / ND) ** 2 * (ND - 2))) / (NDW / 2); // 7.39, disk pairs in series
  const solid = 0.16 * g;
  const CG = (EPS0 * Math.PI * Dg * T31.Hw) / ((g - solid) / epO + solid / epS); // 7.13
  const alpha = Math.sqrt(CG / CS); // 7.12
  const slope = grounded ? alpha / Math.tanh(alpha) : alpha * Math.tanh(alpha); // 7.6 and 7.10, times the even gradient
  const pair = 1 - profile(alpha, grounded, 1 - 2 / NDW);
  return { CT, CDA, CS, CG, alpha, slope, pair, mid: profile(alpha, grounded, 0.5) };
}

/* 9. Oil gap between LV and HV. Sections 8.4 and 8.5, equations 8.3, 8.18 and 8.20. */
export function insulation({ BIL, gap, n, tb }) { // kV peak, mm, barriers, mm
  const DIL = 0.44 * BIL; // table 8.2
  const solid = n * tb, oil = gap - solid;
  const duct = oil / (n + 1);
  const Eoil = DIL / (gap - 0.5 * solid); // 8.20, which is 8.3 with solid permittivity twice that of oil
  const Esolid = Eoil / 2;
  const strength = 18 * duct ** -0.38; // 8.18
  return { DIL, solid, oil, duct, Eoil, Esolid, strength, margin: strength / Eoil - 1, bare: 18 * gap ** -0.38, narrow: duct < 6, wide: duct > 12 };
}

/* 10. Hot spot and ageing. Section 9.5, Examples 9.1 and 9.2. */
export const P_AGE = 0.1155;
export const ageing = (T) => Math.exp(P_AGE * (T - 98)); // 9.12
export function hotSpot({ amb, oil, wind, H, hours, peak }) {
  const grad = wind - 0.8 * oil, base = amb + oil + H * grad;
  const Kbase = ageing(base), Kpeak = ageing(peak), rest = 24 - hours;
  const used = rest * Kbase + hours * Kpeak;
  const left = 24 - rest * Kbase;
  const allowed = hours > 0 && left > 0 ? 98 + Math.log(left / hours) / P_AGE : null;
  return { grad, base, Kbase, Kpeak, used, allowed, days: used / 24, hottest: hours > 0 ? Math.max(base, peak) : base };
}
