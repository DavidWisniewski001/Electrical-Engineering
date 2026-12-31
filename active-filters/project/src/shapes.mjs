// Filter shapes for Chapter 3. Frequencies are ratios: W = 1 is the passband edge.
// Each shape gives |H|^2 as a function of W.
const PI = Math.PI, acosh = Math.acosh;
// Ripple factor squared, Eq. 3.30. "3 dB" means half power, which is 3.0103 dB.
export const ripple2 = (Ap) => (Ap === 3 ? 1 : 10 ** (Ap / 10) - 1);
export const cheb = (n, x) => (Math.abs(x) <= 1 ? Math.cos(n * Math.acos(x)) : Math.cosh(n * acosh(Math.abs(x))));
const agm = (a, b) => { for (let i = 0; i < 40 && Math.abs(a - b) > 1e-15 * a; i++) [a, b] = [(a + b) / 2, Math.sqrt(a * b)]; return a; };
export const ellK = (k) => PI / 2 / agm(1, Math.sqrt(1 - k * k));
// Jacobi cd(u K, k) by descending Landen steps
function cd(u, k) { const v = []; for (let q = k; q > 1e-16 && v.length < 12;) { const kp = Math.sqrt(1 - q * q); q = (q * q) / (1 + kp) ** 2; v.push(q); } let w = Math.cos(u * PI / 2); for (let i = v.length - 1; i >= 0; i--) w = ((1 + v[i]) * w) / (1 + v[i] * w * w); return w; }
function ellipticR(n, ws) {
  const z = []; for (let i = 1; i <= Math.floor(n / 2); i++) z.push(cd((2 * i - 1) / n, 1 / ws) ** 2);
  const raw = (w) => z.reduce((p, q) => (p * (w * w - q)) / (w * w - ws * ws / q), n % 2 ? w : 1), M = 1 / raw(1);
  return (w) => M * raw(w);
}
export function shape(type, n, Ap, ws) {
  const e2 = ripple2(Ap);
  if (type === "mfm") return (W) => 1 / (1 + e2 * W ** (2 * n));                                   // Eq. 3.33
  if (type === "cheb") return (W) => 1 / (1 + e2 * cheb(n, W) ** 2);                               // Eq. 3.48
  if (type === "icheb") { const c = 1 / (e2 * cheb(n, ws) ** 2); return (W) => { if (W === 0) return 1; const v = c * cheb(n, ws / W) ** 2; return isFinite(v) ? v / (1 + v) * 1 : 1; }; }
  const R = ellipticR(n, ws); return (W) => { const r = R(W); return isFinite(r) ? 1 / (1 + e2 * r * r) : 0; }; // Eq. 3.57
}
export const loss = (h2) => -10 * Math.log10(h2 + 1e-24);
// Order needed before rounding up: Eqs. 3.35 and 3.50, and the exact elliptic form behind Eq. 3.60
export function orderFor(type, Ap, As, ws) {
  const eta = (10 ** (As / 10) - 1) / ripple2(Ap);
  if (type === "mfm") return Math.log10(eta) / (2 * Math.log10(ws));
  if (type === "cheb" || type === "icheb") return acosh(Math.sqrt(eta)) / acosh(ws);
  const k = 1 / ws, k1 = 1 / Math.sqrt(eta), c = (q) => Math.sqrt(1 - q * q);
  return (ellK(k) * ellK(c(k1))) / (ellK(c(k)) * ellK(k1));
}
export const roundUp = (x) => Math.max(1, Math.ceil(x - 1e-4));
// The book's own approximation for the elliptic order, Eqs. 3.59 and 3.60
export function orderEllipticBook(Ap, As, ws) {
  const eta = (10 ** (As / 10) - 1) / ripple2(Ap), F = (x) => Math.log(x + 2 * x ** 5 + 15 * x ** 9) / PI;
  return F((1 / (16 * eta)) * (1 + 1 / (2 * eta))) * F((Math.sqrt(ws) - 1) / (2 * (Math.sqrt(ws) + 1)));
}
// Pole positions, Eqs. 3.40 and 3.53. [real, imaginary]
export function poles(type, n, Ap) {
  const e = Math.sqrt(ripple2(Ap)), a = Math.asinh(1 / e) / n, r = e ** (-1 / n), out = [];
  for (let k = 1; k <= n; k++) { const t = ((2 * k - 1) / (2 * n)) * PI; out.push(type === "mfm" ? [-r * Math.sin(t), r * Math.cos(t)] : [-Math.sinh(a) * Math.sin(t), Math.cosh(a) * Math.cos(t)]); }
  return out;
}
export const poleCurve = (type, n, Ap) => { const e = Math.sqrt(ripple2(Ap)), a = Math.asinh(1 / e) / n, r = e ** (-1 / n); return type === "mfm" ? [r, r] : [Math.sinh(a), Math.cosh(a)]; };
// Low-pass frequency W that each real frequency maps to, Eqs. 3.63 and 3.67
export const mapHigh = (f, fc) => fc / f;
export const mapBand = (f, f1, f2) => Math.abs(f * f - f1 * f2) / ((f2 - f1) * f);

// Bessel-Thomson polynomial coefficients, lowest power first, Eq. 3.83
export function bessel(n) { const F = (m) => { let p = 1; for (let i = 2; i <= m; i++) p *= i; return p; }; return Array.from({ length: n + 1 }, (_, k) => F(2 * n - k) / (2 ** (n - k) * F(k) * F(n - k))); }
const mul = (a, b) => [a[0] * b[0] - a[1] * b[1], a[0] * b[1] + a[1] * b[0]], div = (a, b) => { const d = b[0] ** 2 + b[1] ** 2; return [(a[0] * b[0] + a[1] * b[1]) / d, (a[1] * b[0] - a[0] * b[1]) / d]; };
// All-pole low-pass seen as a delay: H(w) and group delay in seconds, w in rad/s
export function delayFilter(type, n, tau, wEdge, Ap = 1.5) {
  if (type === "bessel") {
    const c = bessel(n), at = (w) => { let D = [0, 0], E = [0, 0]; for (let i = n; i >= 0; i--) { D = mul(D, [0, w * tau]); D[0] += c[i]; } for (let i = n; i >= 1; i--) { E = mul(E, [0, w * tau]); E[0] += i * c[i]; } return [D, E]; };
    return { H: (w) => div([c[0], 0], at(w)[0]), delay: (w) => { const [D, E] = at(w); return tau * div(E, D)[0]; } };
  }
  const p = poles(type, n, Ap), dc = type === "cheb" && n % 2 === 0 ? 1 / Math.sqrt(1 + ripple2(Ap)) : 1;
  return { H: (w) => p.reduce((h, [s, q]) => mul(h, div([Math.hypot(s, q), 0], [-s, w / wEdge - q])), [dc, 0]),
    delay: (w) => p.reduce((t, [s, q]) => t + -s / (s * s + (w / wEdge - q) ** 2), 0) / wEdge };
}
// A repeating pulse and what the filter makes of it, summed from harmonics
export function pulseThrough(H, { period, width, rise }, times) {
  const a = []; for (let i = 0; i <= 80; i++) { const f = i / period, x = PI * f * width, g = Math.exp(-((TAU2 * f * rise) ** 2) / 2); a.push([(i ? 2 : 1) * (width / period) * (i ? Math.sin(x) / x : 1) * g, TAU2 * f]); }
  return times.map((t) => { let u = 0, v = 0; for (const [m, w] of a) { u += m * Math.cos(w * t); const h = H(w); v += m * (h[0] * Math.cos(w * t) - h[1] * Math.sin(w * t)); } return [u, v]; });
}
const TAU2 = 2 * PI;
