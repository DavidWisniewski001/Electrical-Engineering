// Circuit models for Chapter 5. Plain functions: part values in, behaviour out.
// Each returns { H(w) -> [re, im], wp, Q, parts, ... }. Q < 0 means the circuit oscillates.
export const TAU = 2 * Math.PI;
export const cdiv = (a, b) => { const d = b[0] * b[0] + b[1] * b[1]; return [(a[0] * b[0] + a[1] * b[1]) / d, (a[1] * b[0] - a[0] * b[1]) / d]; };
export const cmul = (a, b) => [a[0] * b[0] - a[1] * b[1], a[0] * b[1] + a[1] * b[0]];
export const mag = (a) => Math.hypot(a[0], a[1]);
// Second-order response (n2 s^2 + n1 s + n0) / (s^2 + b s + wp^2)
export const biquad = (n2, n1, n0, b, wp) => (w) => cdiv([n0 - n2 * w * w, n1 * w], [wp * wp - w * w, b * w]);
const qOf = (wp, b) => (Math.abs(b) < 1e-9 * wp ? Infinity : wp / b);

// Sallen-Key low-pass, Eq. 5.13
export function skLow({ R1, R3, C2, C4, K }) {
  const wp = 1 / Math.sqrt(R1 * R3 * C2 * C4);
  const b = 1 / (R1 * C2) + 1 / (R3 * C2) + (1 - K) / (R3 * C4);
  return { H: biquad(0, 0, K * wp * wp, b, wp), wp, b, Q: qOf(wp, b), H0: K, parts: { R1, R3, C2, C4, K } };
}
// Sallen-Key high-pass, Fig. 5.5
export function skHigh({ C1, C3, R2, R4, K }) {
  const wp = 1 / Math.sqrt(R2 * R4 * C1 * C3);
  const b = 1 / (R4 * C3) + 1 / (R4 * C1) + (1 - K) / (R2 * C1);
  return { H: biquad(K, 0, 0, b, wp), wp, b, Q: qOf(wp, b), H0: K, parts: { C1, C3, R2, R4, K } };
}
// KHN state-variable filter, Eqs. 5.33 to 5.39
export function khn({ R1, R2, R3, R4, R5, R6, C1, C2 }, tap = "BP") {
  const r = R6 / R5, wp = Math.sqrt(r / (R1 * R2 * C1 * C2));
  const b = (1 + r) / (1 + R4 / R3) / (R1 * C1), g = (1 + r) / (1 + R3 / R4);
  const H = { HP: biquad(g, 0, 0, b, wp), BP: biquad(0, -g / (R1 * C1), 0, b, wp), LP: biquad(0, 0, g / (R1 * R2 * C1 * C2), b, wp) };
  const H0 = { HP: g, BP: -R4 / R3, LP: g / r };
  return { H: H[tap], wp, b, Q: qOf(wp, b), H0: H0[tap], parts: { R1, R2, R3, R4, R5, R6, C1, C2 } };
}
// Unity-gain design, Eq. 5.18. sign +1: R3 larger; -1: R1 larger.
export function unityDesign({ Q, m, wp, C2, sign = 1 }) {
  const mMax = 1 / (4 * Q * Q), C4 = m * C2;
  if (m > mMax * (1 + 1e-9)) return { ok: false, mMax, C2, C4 };
  const a = 1 / (2 * m * Q * Q), root = Math.sqrt(Math.max(0, 1 - 4 * m * Q * Q));
  const big = a - 1 + a * root, n = sign > 0 ? big : 1 / big;
  const R1 = 1 / (Math.sqrt(m * n) * wp * C2);
  return { ok: true, mMax, n, R1, R3: n * R1, C2, C4 };
}
// Tow-Thomas with op amps whose gain is A(s) = wt/s. Eqs. 5.56 to 5.67, Ko = 1.
export function towThomas({ fp, Q, gb }) {
  const wp = TAU * fp, wt = TAU * gb;
  const lag = (w, k) => { const x = k * w / wt; return { M: 1 / Math.sqrt(1 + x * x), p: Math.atan(x) }; };
  const one = lag(wp, 2), three = lag(wp, 1), M1 = one.M, M3 = three.M, ph = 2 * three.p + one.p;
  const root = Math.sqrt(M1 * Math.cos(ph));
  const den = M3 * Math.cos(three.p) - Q * M3 * M3 * M1 * Math.sin(ph);
  const wHat = wp * M3 * root;
  const qHat = Math.abs(den) < 1e-9 ? Infinity : Q * M3 * root / den;
  const qMax = Math.cos(three.p) / (M3 * M1 * Math.sin(ph));
  const e = (M, p) => [M * Math.cos(p), -M * Math.sin(p)];
  const H = (w) => {
    const a = lag(w, 2), c = lag(w, 1), T = e(c.M, c.p), I = e(a.M, a.p), jw = [0, w];
    const N = cmul([-wp / Q, 0], cmul(jw, T)), d1 = cmul([wp / Q, 0], cmul(jw, T)), d2 = cmul([wp * wp, 0], cmul(cmul(T, T), I));
    return cdiv(N, [-w * w + d1[0] + d2[0], d1[1] + d2[1]]);
  };
  const C = 1e-9, R = 1 / (wp * C);
  return { H, wp: wHat, Q: qHat, b: wHat / qHat, M1, M3, cos: Math.cos(ph), sin: Math.sin(ph), qMax, H0: -1,
    parts: { R1: Q * R, R2: R, R3: R, R4: Q * R, C1: C, C2: C, r1: 1e4, r2: 1e4 } };
}
// OTA-C band-pass, Eqs. 5.70 and 5.71. gm = I / (2 VT) for a mirror-loaded bipolar pair.
export const VT = 0.025;
export function otaBand({ I12, I3, C }) {
  const gm = I12 / (2 * VT), gm3 = I3 / (2 * VT), wp = gm / C, b = gm3 / C;
  return { H: biquad(0, gm / C, 0, b, wp), wp, b, Q: wp / b, H0: gm / gm3, parts: { gm1: gm, gm2: gm, gm3, C1: C, C2: C } };
}
// Sensitivity by a small two-sided nudge: percent out per percent in
export function sens(f, x) { const h = 1e-5; return (Math.log(Math.abs(f(x * (1 + h)))) - Math.log(Math.abs(f(x * (1 - h))))) / (Math.log(1 + h) - Math.log(1 - h)); }
