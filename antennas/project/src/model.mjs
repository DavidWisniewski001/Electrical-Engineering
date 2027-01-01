// Every formula in the lesson, as plain functions: inputs in, all outputs out.
// Equation numbers refer to Huang and Boyle, Antennas: From Theory to Practice (Wiley, 2008).
// Lengths are in the unit each input names. Nothing here touches the page.

export const C = 3e8;              // m/s, the value the book uses
const MU0 = 4e-7 * Math.PI;
const SIGMA_CU = 5.7e7;            // S/m, Example 5.1
const PI = Math.PI;
export const dB = x => 10 * Math.log10(x);
export const undB = x => 10 ** (x / 10);
const clamp = (x, a, b) => Math.min(b, Math.max(a, x));

// Complex numbers as [re, im]
const add = (p, q) => [p[0] + q[0], p[1] + q[1]];
const sub = (p, q) => [p[0] - q[0], p[1] - q[1]];
const mul = (p, q) => [p[0] * q[0] - p[1] * q[1], p[0] * q[1] + p[1] * q[0]];
const div = (p, q) => { const d = q[0] ** 2 + q[1] ** 2; return [(p[0] * q[0] + p[1] * q[1]) / d, (p[1] * q[0] - p[0] * q[1]) / d]; };
const abs = p => Math.hypot(p[0], p[1]);

export const VSWR_CAP = 99;        // shown as "over 99"
export const RL_CAP = 60;          // dB, shown as "over 60"
/** Equation 2.41, capped so that total reflection stays a number. */
export const vswrOf = g => g >= (VSWR_CAP - 1) / (VSWR_CAP + 1) ? VSWR_CAP : (1 + g) / (1 - g);
/** Equation 2.40, capped so that a perfect match stays a number. */
export const returnLossOf = g => g <= 10 ** (-RL_CAP / 20) ? RL_CAP : -20 * Math.log10(g);
export const gammaOf = (z, z0) => div(sub(z, [z0, 0]), add(z, [z0, 0]));   // 4.37
/** Equation 2.33 multiplied through by cos, so a quarter wave needs no special case. */
export const lineInput = (zl, z0, lenWl) => {
  const c = Math.cos(2 * PI * lenWl), s = Math.sin(2 * PI * lenWl);
  return mul([z0, 0], div(add([zl[0] * c, zl[1] * c], [0, z0 * s]), add([z0 * c, 0], mul([0, s], zl))));
};

/* 1. Mismatch: Examples 2.1, 2.4 and 2.6 */
function mismatch({ r, x, z0, len }) {
  const zl = [r, x], g = gammaOf(zl, z0), mag = abs(g), zin = lineInput(zl, z0, len);
  return { mag, gRe: g[0], gIm: g[1], phase: Math.atan2(g[1], g[0]), vswr: vswrOf(mag), rl: returnLossOf(mag),
    reflected: mag ** 2, delivered: 1 - mag ** 2, rin: zin[0], xin: zin[1], ztransform: Math.sqrt(r * z0) };
}

/* 2. Stub matching: Example 2.9. Load 10 - j100 ohms on a 50 ohm line, centre 1 GHz. */
const STUB_LOAD = [0.2, -2];
export function stubAt(f, l1, l2, open) {           // f is relative to 1 GHz, lengths in wavelengths at 1 GHz
  const z = lineInput(STUB_LOAD, 1, l1 * f), y = div([1, 0], z);
  const t = 2 * PI * l2 * f, bs = open ? Math.sin(t) / nz(Math.cos(t)) : -Math.cos(t) / nz(Math.sin(t));
  const yt = [y[0], y[1] + bs], g = abs(div(sub([1, 0], yt), add([1, 0], yt)));
  return { y, bs, yt, g: Math.min(g, 1), vswr: vswrOf(Math.min(g, 1)) };
}
const nz = v => Math.abs(v) < 1e-6 ? (v < 0 ? -1e-6 : 1e-6) : v;
function stub({ l1, l2, f, end }) {
  const open = end === 'open', now = stubAt(f / 1000, l1, l2, open), mid = stubAt(1, l1, l2, open);
  let lo = null, hi = null;
  if (mid.vswr < 2) {
    const edge = s => { let k = 1; while (Math.abs(k - 1) < 0.5 && stubAt(k, l1, l2, open).vswr < 2) k += s * 1e-4; return k * 1000; };
    lo = edge(-1); hi = edge(1);
  }
  return { vswr: now.vswr, mag: now.g, delivered: 1 - now.g ** 2, gLine: now.y[0], bLine: now.y[1], bStub: now.bs,
    bLeft: now.yt[1], vswrMid: mid.vswr, matched: lo !== null, lo: lo ?? 0, hi: hi ?? 0, band: lo === null ? 0 : (hi - lo) / 10,
    l1cm: l1 * 30, l2cm: l2 * 30 };
}

/* 3. Far field: Q4.7, Equation 4.9, Table 4.1, Equation 7.7 */
export const phaseSpread = (D, lam, l) => 2 * PI / lam * (Math.hypot(l, D / 2) - l);
export const ERR_CAP = 30;
/** Added, not from the book: loss of boresight gain for a uniform round aperture with that phase spread. */
export const readingError = phi => { const h = phi / 2, s = h < 1e-9 ? 1 : Math.sin(h) / h; return Math.max(-ERR_CAP, 20 * Math.log10(Math.max(Math.abs(s), 1e-9))); };
function farfield({ D, f, l }) {
  const lam = C / (f * 1e9), reactive = lam / (2 * PI), aperture = 2 * D * D / lam, wave = 3 * lam;
  const far = Math.max(aperture, wave), phi = phaseSpread(D, lam, l);
  return { lam, reactive, aperture, wave, far, phi, phiDeg: phi * 180 / PI, waves: phi / (2 * PI), err: readingError(phi),
    region: l < reactive ? 'reactive' : l < far ? 'near' : 'far', ratio: l / far };
}

/* 4. Gain: Examples 4.1, 4.2 and 4.3 */
export const FLOOR = -40;
const dbFloor = x => x <= 1e-4 ? FLOOR : dB(x);
function gain({ eff, vswr, ps, theta }) {
  const g = (vswr - 1) / (vswr + 1), match = 1 - g * g, e = eff / 100;       // 2.42, 4.41
  const accepted = ps * match, radiated = accepted * e, D0 = 1.5, G = e * D0; // 4.16
  const shape = Math.sin(theta * PI / 180) ** 2, dir = D0 * shape;            // Example 4.1
  const eirp = accepted * G;                                                  // = radiated x D0
  return { g, match, accepted, reflected: ps - accepted, radiated, heat: accepted - radiated, D0, G, GdBi: dB(G),
    dir, dirDb: dbFloor(dir), gTheta: e * dir, gThetaDb: dbFloor(e * dir), total: match * e, eirp, eirpDb: dB(eirp),
    erpDb: dB(eirp) - 2.15, bookEirp: radiated * G, towards: accepted * e * dir };
}

/* 5. Dish and link budget: Q5.13, Equations 4.21, 4.29, 5.78, 5.79 */
function dish({ dia, eta, f, eirp, r }) {
  const lam = C / (f * 1e9), Ap = PI * (dia / 2) ** 2, Ae = eta / 100 * Ap, D = 4 * PI * Ae / lam ** 2, m = r * 1000;
  const S = undB(eirp) / (4 * PI * m * m), pr = S * Ae, loss = 20 * Math.log10(4 * PI * m / lam);
  return { lam, Ap, Ae, D, DdBi: dB(D), hpbw: 70 * lam / dia, S, SdB: dB(S), loss, pr, prDbm: dB(pr) + 30, prFriis: eirp - loss + dB(D) + 30 };
}

/* 6. Short wires: Example 5.1, Equations 5.13, 5.19, 5.20 */
export function wireAt(type, L, d, fMHz) {           // L is the whole length of wire in cm, d in mm
  const f = fMHz * 1e6, lam = C / f, len = L / 100, dia = d / 1000, w = 2 * PI * f;
  const Rs = Math.sqrt(PI * f * MU0 / SIGMA_CU), skin = Math.sqrt(1 / (PI * f * MU0 * SIGMA_CU));  // 3.50
  let Rr, X, RL = Rs * len / (PI * dia), D = 1.5;    // the same as 2l sqrt(f mu) / (d sqrt(pi sigma))
  if (type === 'loop') {
    const a = len / (2 * PI), b = dia / 2;           // b is the wire radius; the book's page 144 says diameter
    Rr = 20 * PI ** 2 * (len / lam) ** 4;
    X = w * MU0 * a * (Math.log(8 * a / b) - 2) + a / b * Math.sqrt(w * MU0 / (2 * SIGMA_CU));
  } else {
    const bl = PI * len / lam;
    Rr = 20 * bl * bl; X = -120 * (Math.log(len / dia) - 1) / bl;
    if (type === 'monopole') { Rr /= 2; X /= 2; RL /= 2; D = 3; }  // section 5.1.2.2: half the dipole
  }
  const g = abs(gammaOf([Rr + RL, X], 50));
  return { Rr, RL, X, D, skin, lam, eff: Rr / (Rr + RL), Rin: Rr + RL, electrical: len / lam, delivered: Math.max(0, 1 - g * g) };
}
function wire({ type, L, d, f }) {
  const o = wireAt(type, L, d, f), G = o.eff * o.D;
  return { ...o, effDb: dB(o.eff), G, GdBi: dB(G) };
}

/* 7. Sleeve balun: section 5.4.2 and Q5.7. The current split is an added, simplified model. */
export const ARM = 36.5;
export const OUTSIDE = 100;              // ohms: half of a 73 ohm dipole; assumed cable outside
export const chokeX = (fMHz, mm, zs) => { const t = 2 * PI * fMHz * 1e6 / C * mm / 1000; return zs * Math.sin(t) / nz(Math.cos(t)); };
export const leakOf = X => ARM / Math.hypot(ARM + OUTSIDE, X);
function balun({ fit, mm, f, zs }) {
  const has = fit === 'sleeve', X = has ? chokeX(f, mm, zs) : 0, leak = leakOf(X);
  return { X, Xabs: Math.min(Math.abs(X), 1e5), leak, leakDb: 20 * Math.log10(leak), lam: C / (f * 1e6) * 1000, quarter: C / (f * 1e6) * 250, bare: leakOf(0),
    turns: mm / (C / (f * 1e6) * 1000) };
}

/* 8. Optimum pyramidal horn: Example 5.5, Equations 5.60 to 5.73. WR-90 feed. Millimetres. */
export const WG = { a: 22.86, b: 10.16 };
export const ETA_HORN = 0.51;
const S = 0.25, T = 0.375;
export function hornEquation(D, lam) {               // 5.70 as Y(A)
  const k1 = T * WG.b * D * lam ** 2 / (4 * PI * S * ETA_HORN), k0 = T * D * D * lam ** 4 / (16 * S * PI ** 2 * ETA_HORN ** 2);
  return { k1, k0, Y: A => A ** 4 - WG.a * A ** 3 + k1 * A - k0 };
}
function horn({ gain: G, f, method }) {
  const lam = C / (f * 1e9) * 1000, D = undB(G), { Y, k1, k0 } = hornEquation(D, lam);
  let A;
  if (method === 'guess') A = 0.45 * lam * Math.sqrt(D);                    // 5.71
  else { let lo = WG.a, hi = lam * Math.sqrt(D) * 2; for (let i = 0; i < 80; i++) { const m = (lo + hi) / 2; Y(m) > 0 ? hi = m : lo = m; } A = (lo + hi) / 2; }
  const B = D * lam ** 2 / (4 * PI * ETA_HORN * A);                         // 5.67 solved for B
  const R1 = A * A / (3 * lam), R2 = B * B / (2 * lam);                     // 5.62, 5.65
  const lH = Math.hypot(R1, A / 2), lE = Math.hypot(R2, B / 2);
  const RH = (A - WG.a) * R1 / A, RE = (B - WG.b) * R2 / B;                 // 5.60 and 5.63, simplified
  return { lam, D, A, B, R1, R2, lH, lE, RH, RE, gap: RH - RE, k1, k0, hpH: 78 * lam / A, hpE: 54 * lam / B,
    Ae: ETA_HORN * A * B / 100, check: 4 * PI * ETA_HORN * A * B / lam ** 2 };
}

/* 9. Rectangular patch: Example 5.7, Equations 5.88 to 5.97, 2.78, 2.80, 2.81. Millimetres. */
export function stripWidth(Z, er, d) {               // 2.80 and 2.81 solved for the strip width
  const z = u => u < 1 ? 60 / Math.sqrt(er) * Math.log(8 / u + u / 4) : 120 * PI / (Math.sqrt(er) * (u + 1.393 + 0.667 * Math.log(u + 1.44)));
  let lo = 1e-7, hi = 100; for (let i = 0; i < 90; i++) { const m = Math.sqrt(lo * hi); z(m) > Z ? lo = m : hi = m; }
  return Math.sqrt(lo * hi) * d;
}
const eff = (er, d, W) => (er + 1) / 2 + (er - 1) / (2 * Math.sqrt(1 + 12 * d / W));   // 2.78, 5.92
function patch({ f, er, d, feed }) {
  const lam = 300 / f, W = lam / 2 * Math.sqrt(2 / (er + 1)), ee = eff(er, d, W), u = W / d;
  const dL = 0.412 * d * (ee + 0.3) * (u + 0.264) / ((ee - 0.258) * (u + 0.8)), L = lam / 2 / Math.sqrt(ee) - 2 * dL;
  const Za = 90 * er * er / (er - 1) * (L / W) ** 2, ZT = Math.sqrt(50 * Za), WT = stripWidth(ZT, er, d);
  const LT = lam / 4 / Math.sqrt(eff(er, d, WT)), Wm = stripWidth(50, er, d);
  const x0 = L / PI * Math.acos(Math.sqrt(clamp(50 / Za, 0, 1)));
  const band = 3.77 * (er - 1) / er ** 2 * L * d / (lam * W);
  return { lam, W, ee, dL, L, Za, ZT, WT, LT, Wm, x0, x0rel: x0 / L, band, bandMHz: band * f * 1000, D: 6.6, thin: feed === 'line' && WT < 0.1,
    direct: vswrOf(Math.abs((Za - 50) / (Za + 50))) };
}

/* 10. Uniform linear array: section 5.3.2, Equations 5.104 to 5.106 */
export function arrayFactor(N, d, phi, thetaDeg) {   // d in wavelengths, phi in degrees
  const h = PI * d * Math.sin(thetaDeg * PI / 180) + phi * PI / 360, s = Math.sin(h);
  return Math.abs(s) < 1e-9 ? 1 : Math.min(1, Math.abs(Math.sin(N * h) / (N * s)));
}
function array({ N, d, phi }) {
  const s0 = -phi / 360 / d, visible = Math.abs(s0) <= 1, beam = visible ? Math.asin(s0) * 180 / PI : 0;
  const beams = [];
  for (let m = -4; m <= 4; m++) { const s = s0 + m / d; if (Math.abs(s) <= 1 + 1e-12) beams.push(Math.asin(clamp(s, -1, 1)) * 180 / PI); }
  let avg = N; const bd = 2 * PI * d, p = phi * PI / 180;
  for (let n = 1; n < N; n++) avg += 2 * (N - n) * Math.cos(n * p) * Math.sin(n * bd) / (n * bd);
  let peak = 0, at = 0; for (let t = -90; t <= 90; t += 0.1) { const v = arrayFactor(N, d, phi, t); if (v > peak + 1e-9) { peak = v; at = t; } }
  if (visible) { peak = 1; at = beam; }
  const half = peak / Math.SQRT2, walk = s => { let t = at; while (Math.abs(t) <= 90 && arrayFactor(N, d, phi, t) >= half) t += s * 0.02; return clamp(t, -90, 90); };
  const lo = walk(-1), hi = walk(1);
  return { visible, beam: at, grating: Math.max(0, beams.length - (visible ? 1 : 0)), beams, D: (peak * N) ** 2 / avg, DdBi: dB((peak * N) ** 2 / avg),
    lo, hi, hpbw: hi - lo, rough: -phi / 360 / d * 180 / PI, length: (N - 1) * d };
}

/** The controls. `book` is the starting value; `log` sliders move by ratio. `added` marks values that are not the book's. */
export const PROBLEMS = [
  { id: 'mismatch', solve: mismatch, inputs: {
    r: { min: 5, max: 300, step: 1, book: 75 }, x: { min: -200, max: 200, step: 5, book: 0 },
    z0: { min: 25, max: 120, step: 1, book: 50 }, len: { min: 0, max: 1, step: 0.005, book: 0 } } },
  { id: 'stub', solve: stub, inputs: {
    l1: { min: 0, max: 0.5, step: 0.0005, book: 0.1455 }, l2: { min: 0.005, max: 0.495, step: 0.0005, book: 0.0325 },
    end: { options: ['short', 'open'], book: 'short' }, f: { min: 900, max: 1100, step: 1, book: 1000 } } },
  { id: 'farfield', solve: farfield, inputs: {
    D: { min: 0.1, max: 1.5, step: 0.05, book: 0.6 }, f: { min: 1, max: 30, step: 0.5, book: 12 },
    l: { min: 1, max: 300, log: true, digits: 2, book: 3 } } },
  { id: 'gain', solve: gain, inputs: {
    eff: { min: 5, max: 100, step: 1, book: 50 }, vswr: { min: 1, max: 10, step: 0.1, book: 3 },
    ps: { min: 0.1, max: 10, step: 0.1, book: 1 }, theta: { min: 0, max: 180, step: 1, book: 90, added: true } } },
  { id: 'dish', solve: dish, inputs: {
    dia: { min: 0.2, max: 3, step: 0.05, book: 0.4 }, eta: { min: 30, max: 82, step: 1, book: 70 },
    f: { min: 4, max: 30, step: 0.5, book: 12 }, eirp: { min: 30, max: 65, step: 1, book: 50, added: true },
    r: { min: 500, max: 40000, log: true, digits: 2, book: 38000, added: true } } },
  { id: 'wire', solve: wire, inputs: {
    type: { options: ['dipole', 'monopole', 'loop'], book: 'dipole' }, L: { min: 2, max: 7, step: 0.1, book: 3 },
    d: { min: 0.5, max: 3, step: 0.1, book: 2 }, f: { min: 50, max: 1000, log: true, digits: 2, book: 1000 } } },
  { id: 'balun', solve: balun, inputs: {
    fit: { options: ['none', 'sleeve'], book: 'none' }, mm: { min: 50, max: 340, step: 1, book: 173 },
    f: { min: 250, max: 650, step: 1, book: 433 }, zs: { min: 20, max: 120, step: 1, book: 60, added: true } } },
  { id: 'horn', solve: horn, inputs: {
    gain: { min: 13, max: 23, step: 0.5, book: 20 }, f: { min: 8.2, max: 12.4, step: 0.1, book: 10 },
    method: { options: ['solve', 'guess'], book: 'solve' } } },
  { id: 'patch', solve: patch, inputs: {
    f: { min: 1.5, max: 4, step: 0.05, book: 2.45 }, er: { min: 2, max: 10.2, step: 0.1, book: 2.2 },
    d: { min: 0.4, max: 3.2, step: 0.001, book: 1.588 }, feed: { options: ['line', 'inset'], book: 'line' } } },
  { id: 'array', solve: array, inputs: {
    N: { min: 2, max: 20, step: 1, book: 10 }, d: { min: 0.1, max: 1.2, step: 0.01, book: 0.5 },
    phi: { min: -180, max: 180, step: 1, book: 45 } } },
];
export const bookInputs = p => Object.fromEntries(Object.entries(p.inputs).map(([k, v]) => [k, v.book]));
