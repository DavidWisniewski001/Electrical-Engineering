// Every formula in the lesson, as plain functions. Book: Maral and Bousquet, Satellite Communications Systems, 5th ed.
// Numbers in brackets are the book's equations. Angles are in degrees unless a name says otherwise. dB values end in dB.
const PI = Math.PI, RAD = PI / 180;
const sin = d => Math.sin(d * RAD), cos = d => Math.cos(d * RAD), tan = d => Math.tan(d * RAD);
const cap = (x, a, b) => Math.min(b, Math.max(a, x));
const asin = x => Math.asin(cap(x, -1, 1)) / RAD, acos = x => Math.acos(cap(x, -1, 1)) / RAD;
export const dB = x => 10 * Math.log10(x), un = x => 10 ** (x / 10);

export const RE = 6378.1, R0 = 35786.1, RGEO = RE + R0, MU = 398600.4418, SIDEREAL = 86164.1; // km, km3/s2, s
export const C = 3e8, K_DB = -228.6; // the book's rounded values, m/s and dBW/(Hz K)

/* 1. Circular orbit over the equator. Section 2.2.5, Table 2.6 and Table 2.7 */
export function orbit({ h, lat, emin }) {
  const a = RE + h, period = 2 * PI * Math.sqrt(a ** 3 / MU), speed = Math.sqrt(MU / a);
  const reach = acos(RE / a * cos(emin)) - emin;            // (2.45) earth-centre angle to the edge of view
  const lead = 360 / period - 360 / SIDEREAL;               // satellite's drift over the ground, degrees per second
  const seen = Math.abs(lat) < reach, half = seen ? acos(cos(reach) / cos(lat)) : 0; // (2.46)
  const fixed = Math.abs(period - SIDEREAL) < 60;
  const visible = !seen ? 0 : fixed ? Infinity : 2 * half / Math.abs(lead) / 3600;
  return { a, period: period / 3600, speed: speed * 1000, reach, area: (1 - cos(reach)) / 2 * 100, visible, fixed, seen, passes: fixed ? 0 : Math.abs(SIDEREAL / period - 1), delay: 2 * h * 1000 / C * 1000 };
}

/* 2. Look angles and delay to a geostationary satellite. Sections 2.2.5.1 to 2.2.5.4 and 8.3.5 */
// The book rounds the edge of view to 81.3 degrees, so an elevation that rounds to 0.0 still counts as in view.
export function look({ lat, lon }) {
  const cphi = cos(lat) * cos(lon), phi = acos(cphi), sphi = sin(phi);           // (2.63)
  const R = Math.sqrt(R0 ** 2 + 2 * RE * RGEO * (1 - cphi));                     // (2.61)
  const E = sphi < 1e-9 ? 90 : Math.atan2(cphi - RE / RGEO, sphi) / RAD;         // (8.21)
  const overhead = sphi < 1e-9;
  let A = overhead ? 0 : Math.atan2(sin(lon), -sin(lat) * cos(lon)) / RAD; if (A < 0) A += 360; // (8.20) with Table 2.8
  return { phi, R, ratio: (R / R0) ** 2, extra: dB((R / R0) ** 2), E, A, overhead, visible: E > -0.05, nadir: asin(RE * sphi / R), delay: 2 * R * 1000 / C * 1000 };
}

/* Dishes. (5.3), (5.4b), (5.5), (5.6) */
export const gainOf = (eff, D, f) => eff * (PI * D * f * 1e9 / C) ** 2;
export const gainFromBeam = (eff, th) => eff * (70 * PI / th) ** 2;
export const beamOf = (D, f) => 70 * C / (f * 1e9 * D);
export const offAxis = (th, bw) => 12 * (th / bw) ** 2;
export const freeSpace = (Rkm, f) => 2 * dB(4 * PI * Rkm * 1000 * f * 1e9 / C);  // (5.13)

/* 3. Beam from orbit. Section 5.4.3, example 2 */
export function beam({ width, P, f, off }) {
  const R = 40000, G = gainFromBeam(0.55, width), GdB = dB(G), D = 70 * C / (f * 1e9) / width;
  const loss = offAxis(off * width / 2, width), eirp = GdB + dB(P) - loss;
  const nad = width / 2, s = RGEO * sin(nad) / RE, across = s >= 1 ? 2 * RE * (90 - asin(RE / RGEO)) * RAD : 2 * RE * (asin(s) - nad) * RAD;
  const spread = dB(4 * PI * (R * 1000) ** 2), lfs = freeSpace(R, f), gr = dB(gainOf(0.6, 4, f)), pr = eirp - lfs + gr;
  return { G, GdB, D, loss, eirp, flux: eirp - spread, lfs, gr, pr, pW: un(pr) * 1e12, across, whole: s >= 1 };
}

/* 4. Clear-sky uplink. Section 5.6.2 */
export function uplink({ P, D, point, off, F }) {
  const f = 14, R = 40000, G = dB(gainOf(0.6, D, f)), bw = beamOf(D, f), rawLT = offAxis(point, bw), valid = point <= bw / 2 + 1e-9, LT = Math.min(rawLT, 3);
  const eirp = dB(P) + G - LT - 0.5, L = freeSpace(R, f) + 0.3;
  const gr = dB(gainFromBeam(0.55, 2)), LR = offAxis(off, 2), Te = (un(F) - 1) * 290, T = 290 / un(1) + 290 * (1 - 1 / un(1)) + Te, gt = gr - LR - 1 - dB(T);
  const cu = eirp - L + gr - LR - 1;
  return { G, bw, LT, valid, eirp, L, gr, LR, Te, T, gt, cn0: eirp - L + gt - K_DB, cu, n0: dB(T) + K_DB, steps: [dB(P), dB(P) - 0.5, eirp, eirp - L, eirp - L + gr - LR, cu] };
}

/* 5. System noise temperature. Sections 5.5.4, 5.5.5 and 5.6.3 */
export function noise({ TA, L, Te }) {
  const l = un(L), sky = TA / l, feeder = 290 * (1 - 1 / l), T = sky + feeder + Te; // (5.32)
  const G = 51.8 - 0.6;                                                            // the 4 m, 12 GHz dish of section 5.6.3
  return { sky, feeder, rx: Te, T, n0: dB(T) + K_DB, gt: G - L - dB(T), lost: L + dB(T) - dB(TA + Te) };
}

/* 6. Downlink in rain. Sections 5.6.3 and 5.7.4.2 */
function groundStation(A, D, F) {
  const f = 12, G = dB(gainOf(0.6, D, f)), bw = beamOf(D, f), LR = Math.min(3, offAxis(0.1, bw)), Te = (un(F) - 1) * 290, a = un(A);
  const sky = 20 / a, rain = 275 * (1 - 1 / a), TA = sky + rain + 45, T = TA / un(0.5) + 290 * (1 - 1 / un(0.5)) + Te; // (5.49), (5.32)
  const eirp = dB(10) + dB(gainFromBeam(0.55, 2)) - 3 - 1, L = freeSpace(40000, f) + 0.3 + A, gt = G - LR - 0.5 - dB(T);
  return { G, bw, LR, Te, sky, rain, TA, T, eirp, L, gt, cn0: eirp - L + gt - K_DB };
}
export function rain({ A, D, F }) {
  const wet = groundStation(A, D, F), dry = groundStation(0, D, F);
  return { ...wet, dry: dry.cn0, dryT: dry.T, drop: dry.cn0 - wet.cn0, fade: A, hotter: dB(wet.T / dry.T), rate: rateFor(A) };
}
// Table 5.1, fixed points only. The book's formulas in between are straight lines on log scales, as here.
const TAB = [[10, .0101, .00887, 1.276, 1.264], [12, .0188, .0168, 1.217, 1.2], [15, .0367, .0335, 1.154, 1.128], [20, .0751, .0691, 1.099, 1.065], [25, .124, .1113, 1.061, 1.03], [30, .187, .167, 1.021, 1]];
export function rainCoefficients(f) {
  const j = Math.max(1, TAB.findIndex(r => r[0] >= f)), a = TAB[j - 1], b = TAB[j], u = Math.log(f / a[0]) / Math.log(b[0] / a[0]);
  const g = n => a[n] * (b[n] / a[n]) ** u, l = n => a[n] + (b[n] - a[n]) * u; return { kH: g(1), kV: g(2), aH: l(3), aV: l(4) };
}
/** Steps 2 to 9 of section 5.7.1.1: attenuation exceeded for 0.01% of the year, circular polarisation. */
export function rainFade({ rate, f = 12, E = 10, top = 2.86, lat = 45 }) {
  if (rate <= 0) return 0;
  const { kH, kV, aH, aV } = rainCoefficients(f), k = (kH + kV) / 2, al = (kH * aH + kV * aV) / (2 * k), g = k * rate ** al;
  const Ls = top / sin(E), LG = Ls * cos(E), r = 1 / (1 + 0.78 * Math.sqrt(LG * g / f) - 0.38 * (1 - Math.exp(-2 * LG)));
  const zeta = Math.atan(top / (LG * r)) / RAD, LR = zeta > E ? LG * r / cos(E) : top / sin(E), chi = Math.abs(lat) < 36 ? 36 - Math.abs(lat) : 0;
  const v = 1 / (1 + Math.sqrt(sin(E)) * (31 * (1 - Math.exp(-(E / (1 + chi)))) * Math.sqrt(LR * g) / f ** 2 - 0.45));
  return g * LR * v;
}
export function rateFor(A, o = {}) { if (A <= 0) return 0; let a = 0, b = 400; for (let j = 0; j < 50; j++) { const m = (a + b) / 2; rainFade({ ...o, rate: m }) < A ? a = m : b = m; } return a; }

/* 7. Back-off through a transparent satellite. Section 5.9.3, with (5.75) */
export const obo = ibo => ibo + 6 - 6 * Math.exp(ibo / 6);
export const SAT = { U: -90 + 30 - 44.4 + 3.4 - K_DB - 30, D: 50 - 206 + 25 - K_DB };
export function backoff({ ibo, up, down, carriers }) {
  const total = ibo - up, two = carriers === 'two', share = two ? dB(2) : 0, o = obo(total);
  const U = total - share + SAT.U, D = o - share + SAT.D - down;
  const IM = two ? 11 + 70 - 2 * o : Infinity;               // added: Table 9.2 level, 10 MHz carriers, third-order slope
  const T = -dB(un(-U) + un(-D) + (two ? un(-IM) : 0));
  return { ibo: total, obo: o, watts: 10 * un(o), U, D, IM, T, ok: T >= 80 - 0.05 };
}
/** Clear-sky input back-off that gives a wanted overall ratio, single carrier. */
export function solveIbo(goal, down = 0) { let a = -40, b = 0; for (let j = 0; j < 60; j++) { const m = (a + b) / 2; backoff({ ibo: m, up: 0, down, carriers: 'one' }).T < goal ? a = m : b = m; } return b; }

/* 8. Sharing one 36 MHz channel. Sections 6.6.5.3 and 6.7.5.3 */
export function tdma(N, bits, ms, R = 120.832) { const room = R * 1000 * ms, waste = (N + 2) * bits / room; return { eff: Math.max(0, 1 - waste), waste, room, full: waste >= 1 }; } // (6.12)
export function cdma(ebdB, Rb = 64, Rc = 36000) { const nmax = 1 + Rc / Rb / un(ebdB); return { nmax, users: Math.floor(nmax + 1e-9), eff: Math.floor(nmax + 1e-9) * Rb / Rc, gain: Rc / Rb }; } // (6.31), (6.35)
export function share({ N, bits, frame, eb }) {
  const t = tdma(N, bits, frame), c = cdma(eb), got = N > 1 ? dB(c.gain / (N - 1)) : Infinity;
  return { tEff: t.eff * 100, tRate: t.eff * 120.832, each: t.eff * 120.832 / N, waste: Math.min(1, t.waste) * 100, full: t.full, burst: frame * 1000 * t.eff / N, delay: 278 + 2 * frame, users: c.users, cEff: c.eff * 100, cRate: c.users * 0.064, got, ok: N <= c.users, spread: c.gain };
}

/* 9. Eclipse and battery. Sections 2.2.5.5 and 10.4.4.3 */
export const cell = { C: 93, V: 1.3, eff: 0.95 };
export const cellsFor = (P, hours, dod) => P * hours / (cell.C * cell.V * dod * cell.eff);
export function eclipse({ sun, P, n }) {
  const x = Math.sqrt(1 - (RE / RGEO) ** 2) / cos(sun), dark = x < 1, half = dark ? acos(x) : 0;                       // (2.66)
  const full = 8 * half, minutes = dark ? full + 2 : 0, need = P * minutes / 60, store = n * cell.C * cell.V * cell.eff; // book's 2 minutes of penumbra
  const dod = need / store * 100, worst = P * 1.2;
  return { half, full, minutes, need, store, dod: Math.min(100, dod), flat: dod > 100, over: dod > 80, lasts: Math.min(minutes, store / P * 60), min: Math.ceil(cellsFor(P, 1.2, 0.8) - 1e-9), exact: cellsFor(P, 1.2, 0.8), mass: worst / (0.8 * cell.eff) / 55, dark };
}
/** Days from the equinox to a solar declination, for a circular earth orbit. */
export const sunAt = days => asin(sin(23.44) * sin(days * 360 / 365.25));

/* Solar array at end of life. Section 10.4.4 */
export const solarCells = ({ P, loss, eff, wiring, area, form = 1 }) => P * form / ((1 - loss) * 1370 * 0.89 * eff * wiring * area);

/* 10. Redundant amplifiers. Section 13.3.3.4 */
export function spare({ lp, lr, ls, years, fit }) {
  const t = years * 8760, a = lp * 1e-9 * t, r = lr * 1e-9 * t, one = Math.exp(-a), bare = Math.exp(-2 * a);
  const grown = r < 1e-9 ? 2 * a : 2 * lp / lr * (1 - Math.exp(-r));            // (13.29)
  const RA = bare * (1 + grown), sw = Math.exp(-ls * 1e-9 * t), withSpare = RA * sw * sw;
  return { one, bare, RA, sw, withSpare, R: fit === 'spare' ? withSpare : bare, gain: withSpare - bare };
}
/** Table 13.2. */
export function fleet({ U, T, tr = 0.25, p = 0.9 }) { const life = T * (1 - Math.exp(-U / T)); return { life, Pf: life / T, rate: 1 / (p * life), A: 1 - tr / (p * T), rate2: 2 / (p * life), A2: 1 - 2 * tr ** 2 / (p * T) ** 2 }; } // (13.14) to (13.18)

const n = (min, max, step, book, more = {}) => ({ min, max, step, book, ...more }), pick = (options, book) => ({ options, book });
export const PROBLEMS = {
  orbit: { inputs: { h: n(400, 42000, 0.1, 35786.1, { log: true }), lat: n(0, 80, 1, 0), emin: n(0, 30, 1, 0) }, run: orbit, shown: ['period', 'speed', 'reach', 'visible', 'delay'] },
  look: { inputs: { lat: n(-85, 85, 0.1, 81.3), lon: n(-85, 85, 0.1, 0) }, run: look, shown: ['E', 'A', 'R', 'delay', 'extra'] },
  beam: { inputs: { width: n(0.5, 17.4, 0.1, 2), P: n(1, 100, 1, 10, { log: true }), f: n(4, 30, 0.5, 12), off: n(0, 1, 0.05, 0) }, run: beam, shown: ['GdB', 'D', 'across', 'eirp', 'flux', 'pr'] },
  uplink: { inputs: { P: n(1, 1000, 1, 100, { log: true }), D: n(1.2, 7, 0.1, 4), point: n(0, 0.2, 0.01, 0.1), off: n(0, 1, 0.05, 1), F: n(0.5, 6, 0.1, 3) }, run: uplink, shown: ['eirp', 'L', 'T', 'gt', 'cn0'] },
  noise: { inputs: { TA: n(5, 290, 1, 50), L: n(0, 3, 0.05, 1), Te: n(10, 300, 1, 50) }, run: noise, shown: ['sky', 'feeder', 'rx', 'T', 'gt'] },
  rain: { inputs: { A: n(0, 20, 0.1, 7), D: n(1.2, 7, 0.1, 4), F: n(0.5, 5, 0.1, 1) }, run: rain, shown: ['L', 'TA', 'T', 'gt', 'cn0', 'drop'] },
  backoff: { inputs: { ibo: n(-25, 0, 0.1, -16.4), up: n(0, 10, 0.5, 0), down: n(0, 12, 0.5, 0), carriers: pick(['one', 'two'], 'one') }, run: backoff, shown: ['obo', 'watts', 'U', 'D', 'IM', 'T'] },
  share: { inputs: { N: n(2, 100, 1, 50), bits: n(100, 1000, 4, 688), frame: n(0.75, 20, 0.05, 2, { log: true }), eb: n(4, 12, 0.1, 9.6) }, run: share, shown: ['tEff', 'each', 'users', 'got', 'cEff'] },
  eclipse: { inputs: { sun: n(0, 23.4, 0.1, 0), P: n(1000, 10000, 50, 4000), n: n(20, 140, 1, 52) }, run: eclipse, shown: ['minutes', 'need', 'dod', 'min', 'mass'] },
  spare: { inputs: { lp: n(100, 10000, 10, 2300, { log: true }), lr: n(0, 2000, 10, 0), ls: n(0, 1000, 10, 50), years: n(1, 20, 0.5, 10), fit: pick(['spare', 'none'], 'spare') }, run: spare, shown: ['one', 'bare', 'RA', 'sw', 'R'] },
};
export const bookInputs = id => Object.fromEntries(Object.entries(PROBLEMS[id].inputs).map(([key, s]) => [key, s.book]));
