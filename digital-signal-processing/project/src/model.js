// Pure models: inputs in, every output out. No drawing code here.
const M = (() => {
  const RAD = Math.PI / 180;
  const wrap = (deg) => { let a = ((deg % 360) + 360) % 360; if (a > 180 + 1e-9) a -= 360; return Math.abs(a) < 1e-9 ? 0 : a; };

  // Ch 2: add two cosines of the same frequency. Phases in degrees, f in Hz.
  function phasor({ A1, p1, A2, p2, f }) {
    const re1 = A1 * Math.cos(p1 * RAD), im1 = A1 * Math.sin(p1 * RAD);
    const re2 = A2 * Math.cos(p2 * RAD), im2 = A2 * Math.sin(p2 * RAD);
    const re = re1 + re2, im = im1 + im2;
    const A = Math.hypot(re, im), none = A < 1e-6;
    const phi = none ? null : wrap(Math.atan2(im, re) / RAD);
    const T = 1000 / f;                                   // ms
    return { re1, im1, re2, im2, re, im, A: none ? 0 : A, phi, T, tm: none ? null : -phi / 360 * T };
  }

  // Ch 3: A cos(2pi(fc-fd)t) + B cos(2pi(fc+fd)t)
  function beat({ fc, fd, A, B }) {
    const hi = Math.abs(A) + Math.abs(B), lo = Math.abs(Math.abs(A) - Math.abs(B));
    return { f1: fc - fd, f2: fc + fd, rate: 2 * fd, gap: fd > 0 && A && B ? 1000 / (2 * fd) : null, hi, lo, C: A + B, D: A - B };
  }
  const beatEnv = ({ fd, A, B }, t) => Math.sqrt(Math.max(0, A * A + B * B + 2 * A * B * Math.cos(4 * Math.PI * fd * t)));
  const beatX = ({ fc, fd, A, B }, t) => A * Math.cos(2 * Math.PI * (fc - fd) * t) + B * Math.cos(2 * Math.PI * (fc + fd) * t);

  // Ch 4: disk turning clockwise at fm rev/min, lamp at fs flashes/min. Counterclockwise is positive.
  function strobe({ fm, fs }) {
    const turns = fm / fs, trueStep = -360 * turns, seen = wrap(trueStep);
    return { turns, trueStep, seen, rpm: seen / 360 * fs, limit: 2 * fm, aliased: fs <= 2 * fm + 1e-9, half: Math.abs(Math.abs(seen) - 180) < 1e-6 };
  }

  // Ch 5: y[n] = b0 x[n] + b1 x[n-1] + b2 x[n-2]. Weights are whole sixths so 1/3 is exact.
  const INPUTS = { tri: [2, 4, 6, 4, 2], imp: [1], step: null };
  const xAt = (input, n) => input === "step" ? (n >= 0 ? 1 : 0) : (INPUTS[input][n] ?? 0);
  const yAt = (s, n) => (s.b0 * xAt(s.input, n) + s.b1 * xAt(s.input, n - 1) + s.b2 * xAt(s.input, n - 2)) / 6;
  function fir(s) {
    const win = [0, 1, 2].map((k) => ({ k, x: xAt(s.input, s.n - k), b: s["b" + k] / 6 }));
    return { win, y: yAt(s, s.n), sum: (s.b0 + s.b1 + s.b2) / 6, all: Array.from({ length: 9 }, (_, n) => yAt(s, n)) };
  }

  // Ch 6: L-point running average fed by a tone of f Hz sampled at fs.
  function resp({ f, L, fs }) {
    const w = 2 * Math.PI * f / fs; let re = 0, im = 0; const joints = [[0, 0]];
    for (let k = 0; k < L; k++) { re += Math.cos(w * k) / L; im -= Math.sin(w * k) / L; joints.push([re, im]); }
    const mag = Math.hypot(re, im), nil = mag < 1e-6;
    return { w, step: w / RAD, re, im, joints, mag: nil ? 0 : mag, phase: nil ? null : wrap(Math.atan2(im, re) / RAD), delay: (L - 1) / 2, delayMs: (L - 1) / 2 / fs * 1000, nyq: fs / 2, heard: Math.abs(f - fs * Math.round(f / fs)), aliased: f > fs / 2 + 1e-9, firstNull: L > 1 ? fs / L : null };
  }
  // Ch 7: ideal lowpass impulse response, cut to M+1 points and shaped by a window. wc in units of pi, M even.
  const winAt = (kind, n, M) => kind === "rect" ? 1 : .54 - .46 * Math.cos(2 * Math.PI * n / M);
  const sinc = (wc, k) => k === 0 ? wc : Math.sin(Math.PI * wc * k) / (Math.PI * k);
  function lpfAmp({ win, M, wc }) {                                     // signed amplitude; the phase is exactly -M/2 per rad
    const c = Array.from({ length: M / 2 + 1 }, (_, k) => sinc(wc, k) * winAt(win, k + M / 2, M) * (k ? 2 : 1));
    return (w) => { const x = Math.cos(Math.PI * w); let a = 1, b = x, t = c[0]; for (let k = 1; k < c.length; k++) { t += c[k] * b; [a, b] = [b, 2 * x * b - a]; } return t; };
  }
  function lpf(s) {
    const A = lpfAmp(s), N = 3000, g = Array.from({ length: N + 1 }, (_, i) => A(i / N)), c = s.wc * N; let dp = 0, ds = 0;
    for (let i = 0; i <= N; i++) { const l = g[Math.abs(i - 1)], r = g[i === N ? N - 1 : i + 1]; if ((g[i] - l) * (g[i] - r) < 0) continue; if (i < c) dp = Math.max(dp, Math.abs(g[i] - 1)); else ds = Math.max(ds, Math.abs(g[i])); }
    const cross = (i, j, v) => (i + (v - g[i]) / (g[j] - g[i]) * (j - i)) / N; let wp = null, ws = null;
    for (let i = Math.floor(c); i > 0; i--) if (g[i - 1] >= 1 - dp) { wp = cross(i, i - 1, 1 - dp); break; }
    for (let i = Math.ceil(c); i < N; i++) if (g[i + 1] <= ds) { ws = cross(i, i + 1, ds); break; }
    return { dp, ds, wp, ws, tw: wp === null || ws === null ? null : ws - wp, delay: s.M / 2, h: Array.from({ length: s.M + 1 }, (_, n) => sinc(s.wc, n - s.M / 2) * winAt(s.win, n, s.M)), mid: s.wc };
  }

  // Ch 8: two tones seen through an L-point window. Frequencies in units of pi; W1 = 0.2.
  const W1 = .2, hann = (kind, n, L) => kind === "rect" ? 1 : .5 - .5 * Math.cos(2 * Math.PI * (n + 1) / (L + 1));
  const toneAt = ({ L, gap, A2 }, n) => { const m = n - (L - 1) / 2; return Math.cos(Math.PI * W1 * m) + A2 * Math.cos(Math.PI * (W1 + gap) * m); };   // in step at the middle
  function spec({ win, L, gap, A2 }) {                                  // |X(w)| divided by the window's sum, so a unit tone reads 1/2
    const x = Array.from({ length: L }, (_, n) => hann(win, n, L) * toneAt({ L, gap, A2 }, n)), sum = win === "rect" ? L : (L + 1) / 2;
    return (w) => { const c = 2 * Math.cos(Math.PI * w); let a = 0, b = 0; for (let n = L - 1; n >= 0; n--) { const t = x[n] + c * a - b; b = a; a = t; } return Math.sqrt(Math.max(0, a * a + b * b - c * a * b)) / sum; };
  }
  function dft(s) {
    const X = spec(s), g = Array.from({ length: 513 }, (_, k) => X(k / 512)), top = Math.max(...g), pk = [];   // the book's 1024-point DFT
    for (let k = 1; k < 512; k++) if (g[k] >= .35 * top && g[k] > g[k - 1] && g[k] >= g[k + 1]) pk.push(k);
    const lobe = s.win === "rect" ? 4 / s.L : 8 / (s.L + 1);
    return { peaks: pk.length, pk, g, lobe, gapOut: s.gap, need: s.win === "rect" ? Math.ceil(4 / s.gap) : Math.ceil(8 / s.gap), apart: s.gap >= lobe, sum: s.win === "rect" ? s.L : (s.L + 1) / 2 };
  }

  // Ch 9: (1 - z1/z)(1 - z1*/z), zeros at r and angle +-th (degrees); tone at w degrees per sample
  function zeros({ th, r, w }) {
    const d = (a) => Math.hypot(Math.cos(w * RAD) - r * Math.cos(a * RAD), Math.sin(w * RAD) - r * Math.sin(a * RAD));
    const d1 = d(th), d2 = d(-th), b1 = -2 * r * Math.cos(th * RAD), b2 = r * r;
    const re = 1 + b1 * Math.cos(w * RAD) + b2 * Math.cos(2 * w * RAD), im = -b1 * Math.sin(w * RAD) - b2 * Math.sin(2 * w * RAD), gain = Math.hypot(re, im);
    return { b1, b2, d1, d2, gain: gain < 1e-9 ? 0 : gain, phase: gain < 1e-9 ? 0 : Math.atan2(im, re) };
  }

  // Ch 10: y[n] = a1 y[n-1] + a2 y[n-2] + x[n], poles at r and angle +-th (degrees)
  function poles({ r, th }) {
    const a1 = 2 * r * Math.cos(th * RAD), a2 = -r * r, h = [1]; for (let n = 1; n < 21; n++) h.push(a1 * h[n - 1] + a2 * (h[n - 2] ?? 0));
    const H = (w) => { const c = Math.cos(w * RAD), s = Math.sin(w * RAD), c2 = Math.cos(2 * w * RAD), s2 = Math.sin(2 * w * RAD); return 1 / Math.hypot(1 - a1 * c - a2 * c2, a1 * s + a2 * s2); };
    const stable = r < 1 - 1e-9; let peak = null; if (stable) { peak = 0; for (let w = 0; w <= 180; w += .1) peak = Math.max(peak, H(w)); }
    return { a1, a2, h, H, stable, edge: Math.abs(r - 1) <= 1e-9, peak, period: th > 0 ? 360 / th : null, fade: !stable ? null : r > 0 ? Math.log(.01) / Math.log(r) : 0 };
  }
  return { sinc, winAt, lpfAmp, lpf, W1, hann, toneAt, spec, dft, zeros, poles, RAD, wrap, phasor, beat, beatEnv, beatX, strobe, fir, xAt, yAt, resp };
})();
