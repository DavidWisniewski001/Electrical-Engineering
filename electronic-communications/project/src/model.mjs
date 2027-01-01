// Every formula in the lesson, as plain functions. Inputs in, all outputs out. No drawing, no text.
// Page numbers are the printed pages of Frenzel, Principles of Electronic Communication Systems.

export const log10 = (x) => Math.log10(x);
export const K_BOLTZMANN = 1.38e-23; // the book's value, p. 318

// 1. Decibels along a signal chain. Fig. 2-7 p. 36, dBm p. 39.
export function decibels({ pin, a1, pad, a3 }) {
  const levels = [pin, pin + a1, pin + a1 - pad, pin + a1 - pad + a3]; // dBm
  const total = a1 - pad + a3;
  const watts = (dbm) => 1e-3 * 10 ** (dbm / 10);
  return { levels, total, ratio: 10 ** (total / 10), pinW: watts(pin), pout: levels[3], poutW: watts(levels[3]), vratio: 10 ** (total / 20) };
}
export function powerGainFromVolts(vin, rin, vout, rout) { // Example 2-10 p. 39
  const pin = vin ** 2 / rin, pout = vout ** 2 / rout;
  return { pin, pout, ap: pout / pin, dB: 10 * log10(pout / pin), naive: 20 * log10(vout / vin) };
}

// 2. Series tuned circuit. Fig. 2-18 pp. 50-51. XL = XC = 500 ohm at resonance with C = Cbook.
// The 1 MHz resonance is an added value: the book gives the reactances only.
export const TUNED = { f0: 1e6, x: 500 };
TUNED.L = TUNED.x / (2 * Math.PI * TUNED.f0);
TUNED.C = 1 / (2 * Math.PI * TUNED.f0 * TUNED.x);
export function tuned({ f, c, r, vs }) { // f kHz, c pF
  const L = TUNED.L, C = c * 1e-12, w = 2 * Math.PI * f * 1e3;
  const xl = w * L, xc = 1 / (w * C), z = Math.hypot(r, xl - xc), i = vs / z;
  const fr = 1 / (2 * Math.PI * Math.sqrt(L * C)), q = 2 * Math.PI * fr * L / r, bw = fr / q;
  // exact half-power frequencies of a series circuit
  const h = Math.sqrt(1 + 1 / (4 * q * q)), f1 = fr * (h - 1 / (2 * q)), f2 = fr * (h + 1 / (2 * q));
  return { xl, xc, z, i, vl: i * xl, vc: i * xc, vr: i * r, fr: fr / 1e3, q, bw: bw / 1e3, f1: f1 / 1e3, f2: f2 / 1e3, ipeak: vs / r, phase: Math.atan2(xl - xc, r) * 180 / Math.PI };
}

// 3. AM power, Examples 3-4 to 3-6 pp. 107-108. mode: am | dsb | ssb (same power in each sideband sent).
export function am({ ic, r, m, mode }) {
  const mm = m / 100, pc = ic * ic * r, one = pc * mm * mm / 4;
  const carrier = mode === 'am' ? pc : 0, n = mode === 'ssb' ? 1 : 2;
  const sidebands = n * one, pt = carrier + sidebands;
  return { pc, one, carrier, sidebands, pt, it: Math.sqrt(pt / r), useful: pt > 0 ? 100 * sidebands / pt : 0, n };
}
export const modulationFromCurrent = (it, ic) => Math.sqrt(2 * ((it / ic) ** 2 - 1)); // Example 3-5

// 4. FM sidebands. J_n by Miller's downward recurrence.
export function bessel(x, nmax) {
  const out = new Array(nmax + 1).fill(0);
  if (x < 1e-9) { out[0] = 1; return out; }
  let start = 2 * Math.ceil((Math.max(nmax, x) + 15 + Math.sqrt(40 * Math.max(nmax, x))) / 2);
  let jp = 0, j = 1e-300, sum = 0;
  for (let n = start; n > 0; n--) {
    const jm = 2 * n / x * j - jp; jp = j; j = jm;
    if (n - 1 <= nmax) out[n - 1] = j;
    if ((n - 1) % 2 === 0) sum += (n - 1 === 0 ? 1 : 2) * j;
    if (Math.abs(j) > 1e150) { j /= 1e150; jp /= 1e150; sum /= 1e150; for (let k = 0; k <= nmax; k++) out[k] /= 1e150; }
  }
  return out.map((v) => v / sum);
}
export function fm({ fd, fm: f }) { // kHz. Example 5-5 p. 163, Fig. 5-8 p. 159
  const mf = fd / f, J = bessel(mf, Math.ceil(mf) + 20);
  let n = 0; J.forEach((v, i) => { if (i && Math.abs(v) >= 0.01) n = i; }); // the book drops sidebands under 1 percent
  const carson = 2 * (fd + f), inside = Math.floor(carson / 2 / f + 1e-9);
  const share = (k) => J.reduce((s, v, i) => i > k ? s : s + (i ? 2 : 1) * v * v, 0);
  return { mf, J, n, bw: 2 * f * n, carson, inside, carsonShare: 100 * share(inside), carrierShare: 100 * J[0] ** 2 };
}

// 5. Synthesizer with a dual-modulus prescaler. R = MN + A, pp. 249-251.
export const VCO = { lo: 700, hi: 1100 }; // MHz, added: the book gives no tuning range
export function synth({ div, m, n, a }) {
  const fref = 10e3 / div; // kHz, from the 10-MHz crystal
  const r = m * n + a, fo = r * fref / 1e3; // MHz
  return { fref, r, fo, step: fref, coarse: m * fref / 1e3, locked: fo >= VCO.lo && fo <= VCO.hi, countsHigh: a * (m + 1), countsLow: (n - a) * m };
}

// 6. Superheterodyne, Example 9-1 p. 310, image and tuned-circuit selectivity pp. 307-308.
export const rejection = (q, f0, f, stages = 1) => stages * 10 * log10(1 + (q * (f / f0 - f0 / f)) ** 2);
export function superhet({ fs, if1, if2, q, stages }) {
  const lo1 = fs + if1, image = lo1 + if1, lo2 = if1 + if2;
  return { lo1, image, lo2, bw: fs / q, gap: 2 * if1, rej: rejection(q, fs, image, stages), pass: 10 ** (-rejection(q, fs, image, stages) / 20) };
}

// 7. Noise, Example 9-6 p. 322, with P = kTB from p. 318 for comparison.
export function noise({ vs, tc, b, nf, r }) { // microvolts, Celsius, MHz, dB, ohm
  const t = tc + 273, vn = Math.sqrt(4 * K_BOLTZMANN * t * b * 1e6 * r) * 1e6; // microvolts
  const pn = vn * vn / r, ps = vs * vs / r; // pW
  const sn = ps / pn, nr = 10 ** (nf / 10), out = sn / nr;
  return { t, vn, pn, ps, sn, snDb: 10 * log10(sn), nr, out, outDb: 10 * log10(out), tn: 290 * (nr - 1), ktb: K_BOLTZMANN * t * b * 1e6 * 1e12 };
}

// 8. Time-division multiplexing, Example 10-2 p. 369, T-1 p. 370. sync: word | bit
export function tdm({ ch, bits, fs, sync }) {
  const data = sync === 'word' ? ch - 1 : ch, frame = ch * bits + (sync === 'bit' ? 1 : 0);
  const syncBits = sync === 'word' ? bits : 1;
  return { data, frame, rate: frame * fs, tframe: 1e3 / fs, tbit: 1e3 / (frame * fs), levels: 2 ** bits, perCh: bits * fs, fmax: fs / 2, overhead: 100 * syncBits / frame };
}

// 9. Transmission line, Examples 1 and 2 pp. 496-499.
export const CABLES = { rg58: { z0: 53.5, vf: 0.66 }, rg11: { z0: 75, vf: 0.8 } };
export function line({ cable, rl, xl, len, f }) { // ohm, ft, MHz
  const { z0, vf } = CABLES[cable], lambda = 984 / f * vf, waves = len / lambda;
  const a = rl / z0, b = xl / z0, d = (a + 1) ** 2 + b * b;
  const gr = (a * a + b * b - 1) / d, gi = 2 * b / d, g = Math.hypot(gr, gi);
  const swr = g < 1 ? (1 + g) / (1 - g) : Infinity;
  const th = -4 * Math.PI * waves, c = Math.cos(th), s = Math.sin(th);
  const ir = gr * c - gi * s, ii = gr * s + gi * c; // reflection coefficient seen at the transmitter
  const e = (1 - ir) ** 2 + ii * ii, zr = (1 - ir * ir - ii * ii) / e, zi = 2 * ii / e;
  return { z0, vf, lambda, waves, frac: waves % 0.5, rn: a, xn: b, gr, gi, g, swr, refl: 100 * g * g, ir, ii, rin: zr * z0, xin: zi * z0, rnIn: zr, xnIn: zi };
}
export const swrResistive = (swr, z0) => [z0 * swr, z0 / swr]; // Example 13-5

// 10. Optical link, pp. 759-761.
export function fiber({ pt, len, att, conn, disp, rate }) { // microwatts, km, dB/km, count, ns/km, Mbps
  const cable = len * att, connLoss = 0.8 * conn, ends = 4, spare = 4;
  const loss = cable + connLoss + ends + spare, pr = pt / 10 ** (loss / 10);
  const rmax = 1e3 / (5 * disp * len), margin = 10 * log10(pr / 1);
  return { cable, connLoss, ends, spare, loss, pr, margin, rmax, light: pr >= 1, speed: rate <= rmax, works: pr >= 1 && rate <= rmax };
}

export const MODELS = { decibels, tuned, am, fm, synth, superhet, noise, tdm, line, fiber };

// Controls: [key, book or starting value, min, max, step, scale]. Lists are choices.
export const INPUTS = {
  decibels: { pin: [-50, -80, -20, 1], a1: [15, 0, 30, 1], pad: [20, 0, 40, 1], a3: [35, 0, 50, 1] },
  tuned: { f: [1000, 800, 1200, 1], c: [+(TUNED.C * 1e12).toFixed(1), 250, 400, 0.1], r: [10, 5, 100, 1], vs: [2, 0.5, 10, 0.5] },
  am: { mode: ['am', ['am', 'dsb', 'ssb']], m: [90, 0, 100, 1], ic: [4.8, 1, 10, 0.1], r: [40, 10, 100, 1] },
  fm: { fd: [30, 1, 50, 1], fm: [5, 2, 15, 0.5] },
  synth: { n: [285, 200, 350, 1], a: [63, 0, 100, 1], m: [32, [31, 32, 64]], div: [100, [50, 100, 200, 400]] },
  superhet: { fs: [220, 220, 224, 0.1], if1: [10.7, 2, 45, 0.1], if2: [1.5, 0.2, 1.9, 0.1], q: [20, 5, 100, 1], stages: [1, [1, 2, 3]] },
  noise: { vs: [8.3, 0.5, 50, 0.1], b: [6, 0.01, 10, 0.01], tc: [31, 0, 50, 1], nf: [2.8, 0, 12, 0.1], r: [75, [50, 75, 300]] },
  tdm: { ch: [16, 2, 32, 1], bits: [6, 3, 12, 1], fs: [3.5, 2, 48, 0.5], sync: ['word', ['word', 'bit']] },
  line: { cable: ['rg58', ['rg58', 'rg11']], rl: [40, 5, 300, 1], xl: [30, -150, 150, 1], len: [24, 1, 50, 0.1], f: [140, 50, 200, 1] },
  fiber: { pt: [30, 10, 2000, 10], len: [6, 0.5, 20, 0.1], att: [3, 0.2, 5, 0.1], conn: [4, 0, 10, 1], disp: [8, 1, 20, 1], rate: [3, 1, 20, 0.5] },
};
export const defaults = (id) => Object.fromEntries(Object.entries(INPUTS[id]).map(([k, v]) => [k, v[0]]));
