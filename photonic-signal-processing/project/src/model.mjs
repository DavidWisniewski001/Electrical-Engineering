// Pure models: inputs in, every output out. Equation numbers are the book's.
export const TAU = 2 * Math.PI;
export const C0 = 3e8; // the book rounds c to 3e8 m/s (its beta''L = 4.3335e-21 needs this)
export const LAMBDA = 1550e-9;
export const dB = (x) => 10 * Math.log10(Math.max(x, 1e-30)); // power ratio
const cx = (re, im = 0) => [re, im];
const add = (a, b) => [a[0] + b[0], a[1] + b[1]];
const mul = (a, b) => [a[0] * b[0] - a[1] * b[1], a[0] * b[1] + a[1] * b[0]];
const div = (a, b) => { const d = b[0] * b[0] + b[1] * b[1]; return [(a[0] * b[0] + a[1] * b[1]) / d, (a[1] * b[0] - a[0] * b[1]) / d]; };
const abs = (a) => Math.hypot(a[0], a[1]);
const cis = (t, r = 1) => [r * Math.cos(t), r * Math.sin(t)];
const root = (a) => { const r = Math.sqrt(abs(a)), t = Math.atan2(a[1], a[0]) / 2; return cis(t, r); };
export const wrap = (t) => ((t % TAU) + TAU) % TAU;

/** |sum b_k z^-k| / |sum a_k z^-k| at z = e^{jw} */
export function magnitude(b, a, w) {
  const at = (c) => c.reduce((s, v, k) => add(s, cis(-k * w, v)), cx(0));
  const d = abs(at(a));
  return abs(at(b)) / Math.max(d, 1e-9);
}
/** Impulse response of b(z)/a(z), a[0] = 1. */
export function impulse(b, a, n) {
  const h = [];
  for (let k = 0; k < n; k++) { let v = b[k] ?? 0; for (let j = 1; j < a.length; j++) if (k >= j) v -= a[j] * h[k - j]; h.push(v); }
  return h;
}

// 1. Tunable coupler, a Mach-Zehnder interferometer: Eqs. 2.1, 3.24 to 3.27, 3.69
export function coupler({ phi, d, gamma }) {
  const a = 2 * d * (1 - d) * (1 + Math.cos(phi));
  const arms = [1 - d, d]; // share of light in the plain arm and in the heated arm
  const p3 = gamma * (1 - a), p4 = gamma * a;
  return { a, p3, p4, arms, lost: 1 - gamma, amax: 4 * d * (1 - d), dB4: dB(p4), theta: Math.atan2(Math.sin(phi), Math.cos(phi) - 1) };
}
export const phaseFor = (a, d = 0.5) => Math.acos(Math.min(1, Math.max(-1, a / (2 * d * (1 - d)) - 1))); // Eq. 3.27
export const thetaFor = (phi) => Math.atan(Math.sin(phi) / (Math.cos(phi) - 1)); // Eq. 3.69

// 2. One fibre loop, incoherent: Eqs. 5.10 to 5.21
export function singleLoop({ k, G, ta }) {
  const pole = k * ta * G, T = ta * G;
  const num = [k, (1 - 2 * k) * T], den = [1, -pole];
  const zero = -((1 - 2 * k) * T) / k;
  const h = impulse(num, den, 16);
  const pulse = h.map((_, n) => h[n] + (h[n - 1] ?? 0) + (h[n - 2] ?? 0));
  return { pole, zero, num, den, h, pulse, first: h[1], ninth: h[9], Gmax: 1 / (k * ta), margin: 1 - pole, state: pole < 0.9995 ? 0 : pole <= 1.0005 ? 1 : 2 };
}

// 3. Two couplers, a loop and an amplifier (RFOSP): Eqs. 2.19 to 2.36
export function loopLoss({ L, splices = 3, fibre = 0.2, splice = 0.1 }) { return 10 ** (-(fibre * L / 1000 + splice * splices) / 10); }
export function rfosp({ k1, k2, gain, L, gamma = 0.95 }) {
  const loss = loopLoss({ L }), G = gain * loss, g2 = gamma * gamma;
  const pole = g2 * (1 - k1) * (1 - k2) * G, zero = (g2 * (1 - 2 * k1) * (1 - k2) * G) / (1 - k1);
  const A = gamma * (1 - k1), B = g2 * k1 * k2 * G;
  const num2 = [A, -A * zero], den = [1, -pole], num7 = [0, B];
  const T = (L / 1000) * 5e-6; // 5 us per km, page 10
  return { loss, G, pole, zero, num2, num7, den, T, fsr: 1 / T, Gmax: 1 / (g2 * (1 - k1) * (1 - k2)), gainMax: 1 / (g2 * (1 - k1) * (1 - k2) * loss),
    dc7: pole < 1 ? B / (1 - pole) : Infinity, contrast: pole < 1 ? dB((1 + pole) / (1 - pole)) : Infinity, h: impulse(num7, den, 16), h2: impulse(num2, den, 16), state: pole < 0.9995 ? 0 : pole <= 1.0005 ? 1 : 2, gaindB: dB(gain) };
}
/** Coupling of DC1 for a wanted pole/zero ratio r: solves r = (1-k)^2/(1-2k) (Eq. 2.36, negative r: the root below 1) */
export const couplingFor = (r) => 1 - r - Math.sqrt(-r * (1 - r)) > 0 && 1 - r - Math.sqrt(-r * (1 - r)) < 1 ? 1 - r - Math.sqrt(-r * (1 - r)) : 1 - r + Math.sqrt(-r * (1 - r));

// 4. Two couplers, two rings (DCDR), one amplifier: Eqs. 5.51 to 5.53
export function doubleRing({ k1, k2, G1 }) {
  const lead = (1 - k1) * (1 - k2) * G1 + k1 * k2, y = k1 * k2 * G1 + (1 - k1) * (1 - k2);
  const cross = (1 - 2 * k1) * (1 - 2 * k2) * G1;
  const num = [0, lead, 0, -cross], den = [1, 0, -y], z2 = cross / lead;
  const polemag = Math.sqrt(y), zeromag = Math.sqrt(Math.abs(z2));
  return { y, polemag, zeromag, zeroImag: z2 < 0, zeros: z2 >= 0 ? [[zeromag, 0], [-zeromag, 0]] : [[0, zeromag], [0, -zeromag]], poles: [[0, 0], [polemag, 0], [-polemag, 0]],
    num, den, h: impulse(num, den, 16), Gmax: (1 - (1 - k1) * (1 - k2)) / (k1 * k2), loop1: k1 * k2 * G1, loop2: (1 - k1) * (1 - k2),
    peak: dB(magnitude(num, den, 0)), dip: dB(magnitude(num, den, Math.PI / 2)), state: polemag < 0.9995 ? 0 : polemag <= 1.0005 ? 1 : 2 };
}

// 5. Newton-Cotes integrators: Eq. 4.42, Tables 4.2 and 4.3
export const COTES = {
  11: { p: 1, b: [1, 1], s: 1 / 2 }, 21: { p: 1, b: [5, 8, -1], s: 1 / 12 }, 31: { p: 1, b: [9, 19, -5, 1], s: 1 / 24 },
  41: { p: 1, b: [251, 646, -264, 106, -19], s: 1 / 720 }, 51: { p: 1, b: [475, 1427, -798, 482, -173, 27], s: 1 / 1440 },
  22: { p: 2, b: [1, 4, 1], s: 1 / 3 }, 42: { p: 2, b: [29, 124, 24, 4, -1], s: 1 / 90 }, 52: { p: 2, b: [28, 129, 14, 14, -6, 1], s: 1 / 90 },
  33: { p: 3, b: [1, 3, 3, 1], s: 3 / 8 }, 44: { p: 4, b: [7, 32, 12, 32, 7], s: 2 / 45 }, 55: { p: 5, b: [95, 375, 250, 250, 375, 95], s: 1 / 288 },
};
/** Optical taps, Eqs. 4.45 to 4.47: b^_k = b_k + b^_{k-p}, k <= m. Only these need light to pass. */
export function opticalTaps(fam) { const { p, b, s } = COTES[fam], o = []; b.forEach((v, k) => o.push(v * s + (k >= p ? o[k - p] : 0))); return o; }
/** Output for x[n] = n^r. Taps k <= m-p feed forward once; the last p taps recirculate with loop gain a (Eq. 4.49). */
export function integrate({ fam = 11, r = 1, e0 = 0, e1 = 0, a = 1, N = 20 }) {
  const { p } = COTES[fam], t = opticalTaps(fam), m = t.length - 1;
  t[0] *= 1 + e0; t[1] *= 1 + e1;
  const h = (n) => { if (n <= m - p) return t[n]; const k = m - p + 1 + ((n - (m - p + 1)) % p); return t[k] * a ** ((n - k) / p); };
  const y = [], truth = [], err = [];
  for (let n = 0; n <= N; n++) {
    let s = 0; for (let k = 0; k <= n; k++) s += h(k) * (n - k) ** r;
    y.push(s); truth.push(n ** (r + 1) / (r + 1)); err.push(n ? ((truth[n] - s) / truth[n]) * 100 : 0);
  }
  return { taps: t, y, truth, err, last: err[N], one: err[1], two: err[2], out: y[N], want: truth[N], arms: m + 1 };
}

// 6. Ring on a chip, coherent: Eqs. 6.1 to 6.3 and 6.39
export function ringAt(wt, { kappa, t, tau }) {
  // kappa is the coupling that closes the loop (one round trip keeps sqrt(t*kappa) of the field); q is the phase from resonance
  const q = Math.sqrt(t * kappa), s = Math.sin(wt);
  const power = (kappa + t + 2 * q * s) / (1 + kappa * t + 2 * q * s);
  const u = kappa + t + 2 * q * s, v = 1 + kappa * t + 2 * q * s;
  // the book plots -d(phase)/dw with z^-1 = e^{+jwt}; the physical delay has the opposite sign
  const delay = u < 1e-12 ? NaN : -tau * ((kappa + q * s) / u - (1 + q * s) / v);
  const slope = u < 1e-12 ? NaN : -tau * tau * q * Math.cos(wt) * ((t - kappa) / (u * u) + (1 - t * kappa) / (v * v));
  return { power, delay, slope };
}
export function ring({ L, ng, kappa, t, off }) {
  const tau = (ng * L) / C0, p = { kappa, t, tau };
  const res = ringAt(-Math.PI / 2, p), at = ringAt(-Math.PI / 2 + off, p);
  let peak = 0, where = 0;
  for (let i = 1; i < 2400; i++) { const v = Math.abs(ringAt(-Math.PI / 2 + (i / 2400) * Math.PI, p).slope); if (v > peak) { peak = v; where = (i / 2400) * Math.PI; } }
  const toPs = (s) => (-TAU * C0 / LAMBDA ** 2) * s * 1e3; // s/m to ps/nm
  return { tau, fsr: 1 / tau, notch: dB(res.power), power: at.power, delay: at.delay, D: toPs(at.slope), Dpeak: Math.abs(toPs(peak)), where, peakTau: (peak / tau ** 2), delayTau: res.delay / tau, km: toPs(at.slope) / 17, over: kappa < t, loopField: Math.sqrt(t * kappa) };
}

// 7. FIR differentiators, coherent: Eqs. 4.83 to 4.97, Table 4.8
export const DIFF = { 1: [1, -1], 2: [3 / 2, -2, 1 / 2], 3: [11 / 6, -3, 3 / 2, -1 / 3], 4: [25 / 12, -4, 3, -4 / 3, 1 / 4] };
export const DIFFN = { 22: [1, -2, 1], 23: [2, -5, 4, -1], 24: [35 / 12, -104 / 12, 114 / 12, -56 / 12, 11 / 12], 33: [1, -3, 3, -1], 34: [5 / 2, -9, 12, -7, 3 / 2], 44: [1, -4, 6, -4, 1] };
export function normalise(b) { const m = Math.max(...b.map(Math.abs)); return { bmax: m, b: b.map((v) => v / m) }; }
export function fir(b, x, n) { return b.reduce((s, v, k) => s + v * x(n - k), 0); }
export function differentiator({ q, w, slip = 0 }) {
  const { bmax, b } = normalise(DIFF[q]);
  const taps = b.map((v, k) => ({ v, heater: Math.acos(1 - 2 * v * v), sign: v < 0 ? -1 : 1, delay: k }));
  const x = (n) => Math.exp(-(n * n) / (2 * w * w)), dx = (n) => (-n / (w * w)) * x(n);
  const field = (n) => { let re = 0, im = 0; b.forEach((v, k) => { const e = k === 1 ? slip : 0; re += v * x(n - k) * Math.cos(e); im += v * x(n - k) * Math.sin(e); }); return [re * bmax, im * bmax]; };
  const N = Math.ceil(4 * w), y = [], truth = [], input = [];
  let worst = 0; const top = Math.abs(dx(w));
  for (let n = -N; n <= N + q; n++) { const f = field(n), s = Math.hypot(...f) * Math.sign(f[0] || 1); y.push([n, s]); truth.push([n, dx(n)]); input.push([n, x(n)]); worst = Math.max(worst, Math.abs(s - dx(n))); }
  const mag = (f) => { let s = cx(0); b.forEach((v, k) => { s = add(s, cis(-TAU * f * k + (k === 1 ? slip : 0), v)); }); return abs(s) * bmax; };
  return { b, bmax, taps, y, truth, input, worst: (100 * worst) / top, mag, half: mag(0.5), leak: mag(0), Gopt: bmax * bmax * (q + 1) ** 2, GdB: dB(bmax * bmax * (q + 1) ** 2), arms: q + 1, top };
}

// 8. Chebyshev bandpass: Eqs. 3.1 to 3.9
export function chebyshev({ centre, half, gap, ripple, stop }) {
  const f = (l) => 1 / l, fs = 4 * f(centre), warp = (l) => Math.tan((Math.PI * f(l)) / fs);
  const w1 = warp(centre + half), w2 = warp(centre - half), ws = warp(centre - half - gap);
  const B = w2 - w1, w0 = Math.sqrt(w1 * w2), eps = Math.sqrt(10 ** (ripple / 10) - 1);
  const wst = (ws * ws - w0 * w0) / (B * ws);
  const exact = Math.acosh(Math.max(1, Math.sqrt(10 ** (stop / 10) - 1) / eps)) / Math.acosh(wst), n = Math.max(1, Math.ceil(exact - 1e-9));
  const al = Math.asinh(1 / eps) / n, poles = [];
  for (let k = 1; k <= n; k++) {
    const th = ((2 * k - 1) * Math.PI) / (2 * n), p = cx(-Math.sinh(al) * Math.sin(th), Math.cosh(al) * Math.cos(th));
    const half2 = mul(p, cx(B / 2)), disc = root(add(mul(half2, half2), cx(-w0 * w0)));
    for (const s of [add(half2, disc), add(half2, mul(disc, cx(-1)))]) poles.push(div(add(cx(1), s), add(cx(1), mul(s, cx(-1))))); // z = (1+s)/(1-s)
  }
  const Cn = (x) => (Math.abs(x) <= 1 ? Math.cos(n * Math.acos(x)) : Math.cosh(n * Math.acosh(Math.abs(x))));
  const gain = (l) => { const w = warp(l), x = (w * w - w0 * w0) / (B * w), c = Cn(x); return 1 / (1 + eps * eps * c * c); };
  const radius = Math.max(...poles.map(abs));
  let den = [cx(1)]; for (const p of poles) { const next = [...den, cx(0)]; den.forEach((c, k) => { next[k + 1] = add(next[k + 1], mul(c, mul(p, cx(-1)))); }); den = next; }
  return { eps, B, wst, exact, n, rings: 2 * n, poles, radius, den: den.map((c) => c[0]), gain, atStop: dB(gain(centre - half - gap)), trips: -1 / Math.log(radius) };
}

// 9. Tunable second-order Butterworth: Eqs. 3.41, 3.59 to 3.72, Tables 3.9 and 3.10
export function butterworth({ bw, shift, stop, loss, c = 0.25, L = 4 }) {
  const eL = 10 ** ((-loss * L) / 20), w = Math.tan((Math.PI * bw) / 2);
  const s = cis((3 * Math.PI) / 4, w), low = div(add(cx(1), s), add(cx(1), mul(s, cx(-1))));
  const p = mul(low, cx(-1)), r = abs(p), ang = Math.abs(Math.atan2(p[1], p[0]));
  const zeroAt = stop ? Math.PI : 0;
  // digital amplitude: unity at the passband centre (bandpass: z = -1; bandstop: z = 1)
  const ref = cx(stop ? 1 : -1), pc = [p[0], -p[1]];
  const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
  const A = (dist(ref, p) * dist(ref, pc)) / dist(ref, cis(zeroAt)) ** 2;
  const rmax = Math.sqrt(1 - c) * eL, ok = r <= rmax;
  const a = 1 - (r * r) / ((1 - c) * eL * eL), g = 1 / (1 + eL * eL);
  const phi = ok ? Math.acos(2 * a - 1) : NaN, theta = ok ? thetaFor(phi) : NaN;
  const Phi = Math.acos(2 * g - 1);
  const phi1 = ok ? wrap(-ang - theta + shift) : NaN, phi2 = ok ? wrap(ang - theta + shift) : NaN;
  const Psi = (stop ? 1.5 : 0.5) * Math.PI + shift;
  const amp = ok ? eL ** 2 * c * a * 0.5 * (1 - g) : NaN; // Eq. 3.57 with b = 0.5
  const H = (f) => { const z = cis(TAU * f - shift); return (A * dist(z, cis(zeroAt)) ** 2) / (dist(z, p) * dist(z, pc)); };
  return { p, r, ang, A, rmax, ok, a, g, phi, theta, Phi, phi1, phi2, Psi, amp, H, eL, centre: ((0.5 + shift / TAU) % 1 + 1) % 1, peak: ok ? 2 * dB(amp / A) : NaN, poles: [p, pc].map((q) => mul(q, cis(shift))), zero: cis(zeroAt + shift), T: (1.5 * L * 0.01) / C0 };
}

// 10. Fibre dispersion and the eigenfilter: Eqs. 5.98 to 5.116
/** Smallest-eigenvalue vector of a symmetric matrix, by Jacobi rotations. */
function smallest(A) {
  const n = A.length, V = A.map((_, i) => A.map((__, j) => +(i === j)));
  for (let sweep = 0; sweep < 60; sweep++) {
    let off = 0;
    for (let p = 0; p < n; p++) for (let q = p + 1; q < n; q++) {
      off += A[p][q] ** 2; if (Math.abs(A[p][q]) < 1e-15) continue;
      const th = (A[q][q] - A[p][p]) / (2 * A[p][q]), t = Math.sign(th || 1) / (Math.abs(th) + Math.sqrt(th * th + 1)), c = 1 / Math.sqrt(t * t + 1), s = t * c;
      for (let k = 0; k < n; k++) { const x = A[k][p], y = A[k][q]; A[k][p] = c * x - s * y; A[k][q] = s * x + c * y; }
      for (let k = 0; k < n; k++) { const x = A[p][k], y = A[q][k]; A[p][k] = c * x - s * y; A[q][k] = s * x + c * y; }
      for (let k = 0; k < n; k++) { const x = V[k][p], y = V[k][q]; V[k][p] = c * x - s * y; V[k][q] = s * x + c * y; }
    }
    if (off < 1e-24) break;
  }
  let best = 0; for (let i = 1; i < n; i++) if (A[i][i] < A[best][best]) best = i;
  return V.map((row) => row[best]);
}
/** Tap weights for phase D(wT - pi/2)^2 over a full band, Eqs. 5.107 to 5.112. N odd. */
export function eigenTaps(Dhat, N) {
  const key = `${Dhat},${N}`; if (key === eigenTaps.key) return eigenTaps.taps;
  const M = (N - 1) / 2, ph = (w) => Dhat * (w - Math.PI / 2) ** 2, K = 480;
  let w0 = 0.32 * Math.PI; // the book's example reference frequency
  for (let i = 0; i < 40 && Math.min(Math.abs(Math.sin(ph(w0))), Math.abs(Math.cos(ph(w0)))) < 0.35; i++) w0 -= 0.01 * Math.PI;
  const solve = (basis, trig) => {
    const n = basis.length, Q = basis.map(() => new Array(n).fill(0)), at0 = basis.map((f) => f(w0) / trig(ph(w0)));
    for (let i = 0; i <= K; i++) { const w = (i / K) * Math.PI, d = trig(ph(w)), e = basis.map((f, k) => at0[k] * d - f(w)), wt = i === 0 || i === K ? 0.5 : 1; for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) Q[r][c] += wt * e[r] * e[c]; }
    const v = smallest(Q), s = v.reduce((t, x, k) => t + x * at0[k], 0); return v.map((x) => x / s);
  };
  const even = [], odd = []; for (let k = 0; k <= M; k++) (k % 2 ? odd : even).push(k);
  const a = new Array(N).fill(0);
  solve(even.map((k) => (w) => Math.cos(k * w)), Math.cos).forEach((v, i) => { const k = even[i]; if (!k) a[M] = v; else a[M - k] = a[M + k] = v / 2; });
  solve(odd.map((k) => (w) => Math.sin(k * w)), Math.sin).forEach((v, i) => { const k = odd[i]; a[M - k] = v / 2; a[M + k] = -v / 2; });
  eigenTaps.key = key; return (eigenTaps.taps = a);
}
export function tapsResponse(a, w) { const M = (a.length - 1) / 2; let h = cx(0); a.forEach((v, n) => { h = add(h, cis((M - n) * w, v)); }); return h; }
export const oddNear = (x) => 2 * Math.round((x - 1) / 2) + 1;
export function dispersion({ L, N, tm, T = 20.63, D = 17 }) {
  const Ls = L * 1e3, Ds = D * 1e-6, Ts = T * 1e-12;
  const b2L = (Ds * LAMBDA ** 2 * Ls) / (TAU * C0); // Eq. 5.103
  const Dhat = (Ds * Ls * LAMBDA ** 2) / (4 * Math.PI * C0 * Ts * Ts); // Eq. 5.105, magnitude
  const need = 6.7 * Dhat + 4.3, needN = oddNear(need), band = 1 / (2 * Ts); // Eq. 5.115
  const spread = Math.sqrt(1 + (b2L / (tm * 1e-12) ** 2) ** 2); // Eq. 5.98 with V = 0
  const taps = eigenTaps(-Dhat, N);
  // pulse after the fibre, and after the fibre and the taps: numerical Fourier sum over one filter band
  const tms = tm * 1e-12, S = 360, wmax = Math.PI / 2 / Ts, spec = [];
  for (let i = 0; i <= S; i++) {
    const x = -wmax + (2 * wmax * i) / S, env = Math.exp((-x * x * tms * tms) / 2), fib = cis(-Dhat * -1 * (x * Ts) ** 2), eq = tapsResponse(taps, x * Ts + Math.PI / 2);
    spec.push({ x, env, fib: mul(cx(env), fib), out: mul(mul(cx(env), fib), eq) });
  }
  const span = Math.max(6 * tms, 3.2 * tms * spread), shape = (key) => {
    const p = []; for (let j = -60; j <= 60; j++) { const t = (j / 60) * span; let s = cx(0); for (const q of spec) s = add(s, mul(key === "env" ? cx(q.env) : q[key], cis(q.x * t))); p.push([t * 1e12, abs(s) ** 2]); } return p;
  };
  const inn = shape("env"), top = Math.max(...inn.map((p) => p[1])), norm = (p) => p.map(([t, v]) => [t, v / top]);
  const a = norm(inn), b = norm(shape("fib")), c = norm(shape("out"));
  const rms = (p) => { let s = 0, m = 0, v = 0; for (const [t, y] of p) { s += y; m += t * y; } m /= s; for (const [t, y] of p) v += (t - m) ** 2 * y; return Math.sqrt((2 * v) / s); }; // equals tau for exp(-t^2/tau^2)
  let lo = Infinity, hi = -Infinity; for (let i = 0; i <= 200; i++) { const m = 2 * dB(abs(tapsResponse(taps, (i / 200) * Math.PI))); lo = Math.min(lo, m); hi = Math.max(hi, m); }
  return { b2L, Dhat, need, needN, band, spread, after: tm * spread, repaired: rms(c), sent: rms(a), taps, input: a, blurred: b, fixed: c, ripple: hi - lo, peakIn: 1, peakOut: Math.max(...c.map((p) => p[1])), peakBlur: 1 / spread };
}
/** Relative group delay of a tap set at x = wT - pi/2, in units of T. */
export function tapsDelay(a, x) { const e = 1e-4, f = (w) => { const h = tapsResponse(a, w); return Math.atan2(h[1], h[0]); }; let d = f(x + Math.PI / 2 + e) - f(x + Math.PI / 2 - e); d -= TAU * Math.round(d / TAU); return -d / (2 * e); }
/** Fibre length a filter of N taps and bandwidth band (Hz) can repair, Eq. 5.116, in km */
export const reach = (N, band, D = 17) => ((Math.PI * C0) / (6.7 * D * 1e-6 * LAMBDA ** 2)) * ((N - 4.3) / band ** 2) / 1e3;
