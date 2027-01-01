// Every formula in the lesson: inputs in, outputs out. No drawing, no wording.
// Comments give the equation or section of the book each function follows.
// Values marked "derived" are not printed in the book.

/* ---------- shared maths ---------- */

/** Complementary error function: Taylor series near zero, continued fraction further out. */
export function erfc(x) {
  if (x < 0) return 2 - erfc(-x);
  if (x > 27) return 0;
  if (x < 2.2) {
    let term = x, sum = x;
    for (let n = 1; n < 80; n++) { term *= -x * x / n; const add = term / (2 * n + 1); sum += add; if (Math.abs(add) < 1e-17) break; }
    return 1 - 2 / Math.sqrt(Math.PI) * sum;
  }
  let f = 0;
  for (let n = 80; n > 0; n--) f = (n / 2) / (x + f);
  return Math.exp(-x * x) / Math.sqrt(Math.PI) / (x + f);
}
/** Area of the standard normal curve above x. */
export const Q = (x) => 0.5 * erfc(x / Math.SQRT2);
export const fromDb = (db) => 10 ** (db / 10);
export const toDb = (ratio) => 10 * Math.log10(ratio);
export const sinc = (x) => (Math.abs(x) < 1e-9 ? 1 : Math.sin(Math.PI * x) / (Math.PI * x));
const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));

/** Small repeatable random source, so every drawing and test sees the same noise. */
export function randomSource(seed) {
  let a = seed >>> 0;
  const uniform = () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const normal = () => Math.sqrt(-2 * Math.log(1 - uniform())) * Math.cos(2 * Math.PI * uniform());
  return { uniform, normal };
}

/** Eb/N0 in dB that gives a target error rate, for a falling curve ber(gamma). */
export function requiredDb(ber, target, lo = -20, hi = 80) {
  if (ber(fromDb(hi)) > target) return null;
  for (let i = 0; i < 70; i++) { const mid = (lo + hi) / 2; if (ber(fromDb(mid)) > target) lo = mid; else hi = mid; }
  return (lo + hi) / 2;
}

/* ---------- 1. Sampling (Section 7.3) ---------- */

export const VOICE_BAND = 4; // kHz, one-sided bandwidth B of the book's sound signal
/** Weight of the nth copy of the spectrum: Fourier coefficient of a unit pulse train, eq. (7.1). Derived. */
export const copyWeight = (n, duty) => duty * sinc(n * duty);
const triangle = (f) => Math.max(0, 1 - Math.abs(f) / VOICE_BAND);

export function sampling({ fs, duty, tone }) {
  const B = VOICE_BAND, copies = Math.ceil(2 * B / fs) + 1;
  const alias = (f) => { let s = 0; for (let n = -copies; n <= copies; n++) if (n) s += copyWeight(n, duty) * triangle(f - n * fs); return s; };
  let wrong = 0, wanted = 0;
  const steps = 800;
  for (let i = 0; i <= steps; i++) {
    const f = -B + 2 * B * i / steps, w = i === 0 || i === steps ? 0.5 : 1;
    wanted += w * (duty * triangle(f)) ** 2; wrong += w * alias(f) ** 2;
  }
  // Tones left after the low-pass filter. The cosine has lines at +tone and -tone.
  const found = new Map();
  for (let n = -60; n <= 60; n++) {
    const f = Math.abs(tone - n * fs);
    if (f <= B + 1e-9) { const key = f.toFixed(4); found.set(key, (found.get(key) || 0) + copyWeight(n, duty)); }
  }
  const tones = [...found].map(([f, amplitude]) => ({ f: +f, amplitude })).filter((t) => Math.abs(t.amplitude) > 1e-9).sort((a, b) => a.f - b.f);
  return {
    minimumRate: 2 * B, clean: fs >= 2 * B - 1e-9, gain: duty, spacing: fs, highestSafe: fs / 2,
    overlap: Math.max(0, 2 * B - fs), aliasPercent: 100 * wrong / wanted, tones,
    falseTones: tones.filter((t) => Math.abs(t.f - tone) > 1e-6),
    spectrum: (f) => { let s = 0; const near = Math.round(f / fs); for (let n = near - copies; n <= near + copies; n++) s += Math.abs(copyWeight(n, duty)) * triangle(f - n * fs); return s; },
    ownCopy: (f) => duty * triangle(f),
    input: (t) => Math.cos(2 * Math.PI * tone * t),
    gate: (t) => { const u = t * fs - Math.round(t * fs); return Math.abs(u) <= duty / 2 ? 1 : 0; },
    output: (t) => tones.reduce((s, c) => s + c.amplitude * Math.cos(2 * Math.PI * c.f * t), 0),
  };
}

/* ---------- 2. Deciding a bit (Sections 16.1 and 16.2) ---------- */

export const bell = (z, mean, variance) => Math.exp(-((z - mean) ** 2) / (2 * variance)) / Math.sqrt(2 * Math.PI * variance);
export function detection({ a1, a2, variance, p1, rule }) {
  const sigma = Math.sqrt(variance), middle = (a1 + a2) / 2;
  const best = middle + variance / (a1 - a2) * Math.log((1 - p1) / p1); // derived from eqs. (16.5) and (16.7)
  const errorAt = (T) => p1 * Q((a1 - T) / sigma) + (1 - p1) * Q((T - a2) / sigma);
  const threshold = rule === "best" ? best : middle;                       // eq. (16.9) when "middle"
  return { sigma, middle, best, threshold, missed: Q((a1 - threshold) / sigma), falseOne: Q((threshold - a2) / sigma),
    ber: errorAt(threshold), berMiddle: errorAt(middle), berBest: errorAt(best), argument: (a1 - a2) / (2 * sigma),
    equalPriorBer: Q((a1 - a2) / (2 * sigma)), errorAt }; // eq. (16.11)
}

/* ---------- 3. Pulse shaping (Sections 20.1 and 20.2) ---------- */

/** Raised cosine pulse, T = 1. */
export function raisedCosine(t, r) {
  const edge = 2 * r * t;
  if (r > 0 && Math.abs(Math.abs(edge) - 1) < 1e-7) return Math.PI / 4 * sinc(1 / (2 * r));
  return sinc(t) * Math.cos(Math.PI * r * t) / (1 - edge * edge);
}
/** Its spectrum, 1 at the centre, f in units of the symbol rate. */
export function raisedCosineSpectrum(f, r) {
  const a = Math.abs(f), lo = (1 - r) / 2, hi = (1 + r) / 2;
  if (r === 0) return a < 0.5 ? 1 : a === 0.5 ? 0.5 : 0;
  return a <= lo ? 1 : a >= hi ? 0 : 0.5 * (1 + Math.cos(Math.PI / r * (a - lo)));
}
export const NEIGHBOURS = 6;
export function pulseShaping({ rolloff, offset, levels }) {
  const own = raisedCosine(offset, rolloff), neighbours = [];
  for (let k = -NEIGHBOURS; k <= NEIGHBOURS; k++) if (k) neighbours.push(Math.abs(raisedCosine(offset - k, rolloff)));
  const isi = neighbours.reduce((s, v) => s + v, 0), top = levels - 1;
  // Half the gap between levels is 1. An outer neighbour is worth `top`.
  // Worst case shift: neighbours at full swing, plus this symbol's own droop.
  const opening = levels === 2 ? own - isi : 1 - top * Math.abs(1 - own) - top * isi;
  const edge = (1 + rolloff) / 2;
  const at20 = rolloff === 0 ? 0.5 : (1 - rolloff) / 2 + rolloff / Math.PI * Math.acos(-0.8);
  return { own, isi, opening, eyePercent: 100 * clamp(opening, 0, 1), bandwidth: edge, sixDb: 0.5, twentyDb: at20,
    atHalfRate: raisedCosineSpectrum(0.5, rolloff), neighbours };
}
export function eyeTraces({ rolloff, levels }, count = 48, points = 49) {
  const rnd = randomSource(20), size = count + 2 * NEIGHBOURS + 3;
  const data = Array.from({ length: size }, () => 2 * Math.floor(rnd.uniform() * levels) - (levels - 1));
  return Array.from({ length: count }, (_, c) => Array.from({ length: points }, (_, i) => {
    const t = -1 + 2 * i / (points - 1); let v = 0;
    for (let k = -NEIGHBOURS; k <= NEIGHBOURS; k++) v += data[c + NEIGHBOURS + 1 + k] * raisedCosine(t - k, rolloff);
    return [t, v];
  }));
}

/* ---------- 4. Matched filter and timing (Sections 20.3, 21.1 and 21.4) ---------- */

export const PER_SYMBOL = 16; // samples per symbol, L in the book
/** Square-root raised cosine pulse, T = 1. */
export function rootRaisedCosine(t, r) {
  if (Math.abs(t) < 1e-9) return 1 - r + 4 * r / Math.PI;
  if (r > 0 && Math.abs(Math.abs(4 * r * t) - 1) < 1e-7) return r / Math.SQRT2 * ((1 + 2 / Math.PI) * Math.sin(Math.PI / (4 * r)) + (1 - 2 / Math.PI) * Math.cos(Math.PI / (4 * r)));
  const x = 4 * r * t;
  return (Math.sin(Math.PI * t * (1 - r)) + x * Math.cos(Math.PI * t * (1 + r))) / (Math.PI * t * (1 - x * x));
}
const pulseCache = new Map();
/** The book's sampled pulse, cut at three symbols each side, scaled to unit energy. */
export function sampledPulse(r) {
  const key = r.toFixed(4);
  if (!pulseCache.has(key)) {
    const raw = Array.from({ length: 6 * PER_SYMBOL + 1 }, (_, i) => rootRaisedCosine(i / PER_SYMBOL - 3, r));
    const size = Math.sqrt(raw.reduce((s, v) => s + v * v, 0) / PER_SYMBOL);
    if (pulseCache.size > 200) pulseCache.clear();
    pulseCache.set(key, raw.map((v) => v / size));
  }
  return pulseCache.get(key);
}
/** Pulse after the matched filter, at a lag in samples. */
export function filteredPulse(lag, r) {
  const p = sampledPulse(r), m = Math.abs(Math.round(lag)); let s = 0;
  for (let i = 0; i + m < p.length; i++) s += p[i] * p[i + m];
  return s / PER_SYMBOL;
}
const pulseAt = (lag, r) => sampledPulse(r)[Math.round(lag) + 3 * PER_SYMBOL] ?? 0;
const timingCache = new Map();
export function matchedFilter({ ebn0, rolloff, offset, filter }) {
  const key = [ebn0, rolloff, offset, filter].join();
  if (timingCache.has(key)) return timingCache.get(key);
  const matched = filter === "matched", gamma = fromDb(ebn0), at = matched ? filteredPulse : pulseAt;
  const own = at(offset, rolloff), taps = [];
  for (let k = -6; k <= 6; k++) if (k) { const v = at(offset - k * PER_SYMBOL, rolloff); if (Math.abs(v) > 1e-12) taps.push(v); }
  // Noise standard deviation with Eb = 1: N0/2 after a unit-energy matched filter,
  // N0/(2 t_step) for raw samples, eq. (21.1).
  const sigma = Math.sqrt((matched ? 1 : PER_SYMBOL) / (2 * gamma));
  // Exact average over every pattern of neighbouring bits.
  let total = 0; const patterns = 1 << taps.length;
  for (let bits = 0; bits < patterns; bits++) { let mean = own; for (let i = 0; i < taps.length; i++) mean += bits >> i & 1 ? taps[i] : -taps[i]; total += Q(mean / sigma); }
  const out = { own, taps, isi: taps.reduce((s, v) => s + Math.abs(v), 0), sigma, ber: total / patterns, ideal: Q(Math.sqrt(2 * gamma)),
    snrDb: toDb(own * own / (sigma * sigma)), offsetFraction: offset / PER_SYMBOL };
  if (timingCache.size > 4000) timingCache.clear();
  timingCache.set(key, out);
  return out;
}

/* ---------- 5. PSK and carrier phase (Sections 21.5 and 22.1 to 22.5) ---------- */

export const QPSK_POINTS = [ // Table 22.1
  { bits: "11", i: 1, q: 1 }, { bits: "10", i: 1, q: -1 }, { bits: "01", i: -1, q: 1 }, { bits: "00", i: -1, q: -1 },
];
export const BPSK_POINTS = [{ bits: "1", i: 1, q: 0 }, { bits: "0", i: -1, q: 0 }];
export const qpskBer = (gamma, theta) => { const a = Math.sqrt(2 * gamma), c = Math.cos(theta), s = Math.sin(theta); return 0.5 * (Q(a * (c + s)) + Q(a * (c - s))); }; // derived, asked for in 5.C-5
export const bpskBer = (gamma, theta = 0) => Q(Math.sqrt(2 * gamma) * Math.cos(theta));
export function psk({ ebn0, phase, scheme }) {
  const gamma = fromDb(ebn0), theta = phase * Math.PI / 180, quad = scheme === "qpsk";
  const Eb = 16, N0 = Eb / gamma; // the book's Eb and 1/256 s sample step
  const points = (quad ? QPSK_POINTS : BPSK_POINTS).map((p) => ({ ...p, x: p.i * Math.cos(theta) - p.q * Math.sin(theta), y: p.q * Math.cos(theta) + p.i * Math.sin(theta) }));
  const margin = quad ? Math.cos(theta) - Math.abs(Math.sin(theta)) : Math.cos(theta);
  return { gamma, points, sigma: 1 / Math.sqrt(2 * gamma), margin, ber: quad ? qpskBer(gamma, theta) : bpskBer(gamma, theta), berAligned: bpskBer(gamma),
    lossDb: margin > 1e-9 ? -20 * Math.log10(margin) : null, sampleVariance: N0 / (2 / 256) };
}
export const maxBpskLoss = (phase) => -20 * Math.log10(Math.cos(phase * Math.PI / 180));

/* ---------- 6. QAM (Section 23.1 and 23.4) ---------- */

const gray = (i) => i ^ (i >> 1);
const ones = (n) => { let c = 0; while (n) { c += n & 1; n >>>= 1; } return c; };
export const averageSymbolEnergy = (M) => 2 * (M - 1) / 3; // printed in 1.B-4(b)
export function qam({ ebn0, gain, order }) {
  const side = Math.sqrt(order), perAxis = Math.log2(side), bits = Math.log2(order);
  const Es = averageSymbolEnergy(order), Eb = Es / bits, gamma = fromDb(ebn0), N0 = Eb / gamma, sigma = Math.sqrt(N0 / 2);
  const level = (i) => 2 * i - (side - 1);
  const fences = Array.from({ length: side - 1 }, (_, i) => 2 * i - (side - 2));
  // The gain comes after the noise is added, so it scales both. The fences stay put.
  let wrong = 0, symbolRight = 0;
  for (let i = 0; i < side; i++) for (let j = 0; j < side; j++) {
    const lo = j === 0 ? -Infinity : fences[j - 1], hi = j === side - 1 ? Infinity : fences[j];
    const chance = (lo === -Infinity ? 1 : Q((lo / gain - level(i)) / sigma)) - (hi === Infinity ? 0 : Q((hi / gain - level(i)) / sigma));
    wrong += chance * ones(gray(i) ^ gray(j)); if (i === j) symbolRight += chance;
  }
  const points = [];
  for (let i = 0; i < side; i++) for (let j = 0; j < side; j++) {
    const x = level(i), y = level(j);
    const bitsI = gray(i).toString(2).padStart(perAxis, "0"), bitsQ = gray(side - 1 - j).toString(2).padStart(perAxis, "0"); // 0000 sits at (-3, 3)
    const read = (v) => clamp(Math.floor((v * gain + side) / 2), 0, side - 1);
    points.push({ x: x * gain, y: y * gain, bits: bitsI + bitsQ, energy: x * x + y * y, correct: read(x) === i && read(y) === j });
  }
  return { Es, Eb, N0, sigma, gamma, points, fences, ber: wrong / side / perAxis, symbolError: 1 - (symbolRight / side) ** 2, bitsPerSymbol: bits,
    sampleVariance: N0 / (2 / 100), efficiency: bits, bookEfficiency: 2 * bits, reach: (side - 1) * gain };
}

/* ---------- 7. Convolutional code (Sections 24.1 and 24.3) ---------- */

/** Encoder of Figure 24.1: u1 = D1+D3, u2 = D1+D2+D3 (modulo 2). */
export const branchOutput = (input, d2, d3) => [input ^ d3, input ^ d2 ^ d3];
export function encode(bits) { let d2 = 0, d3 = 0; const out = []; for (const b of bits) { out.push(...branchOutput(b, d2, d3)); d3 = d2; d2 = b; } return out; }
export const STATES = [[0, 0], [1, 0], [0, 1], [1, 1]]; // a, b, c, d as [D2, D3]
/** Viterbi decoding with hard decisions, following 3.B-3. Ties keep the second branch, as the book's code does. */
export function viterbi(z, { end = "smallest" } = {}) {
  let metric = [0, Infinity, Infinity, Infinity], path = [[], [], [], []];
  const history = [metric], steps = [];
  for (let k = 0; k < z.length / 2; k++) {
    const nextMetric = [Infinity, Infinity, Infinity, Infinity], nextPath = [[], [], [], []], from = [null, null, null, null];
    for (let s = 0; s < 4; s++) for (const input of [0, 1]) {
      if (metric[s] === Infinity) continue;
      const [d2, d3] = STATES[s], out = branchOutput(input, d2, d3), to = input + 2 * d2;
      const total = metric[s] + (out[0] ^ z[2 * k]) + (out[1] ^ z[2 * k + 1]);
      if (total <= nextMetric[to]) { nextMetric[to] = total; nextPath[to] = [...path[s], input]; from[to] = s; }
    }
    metric = nextMetric; path = nextPath; history.push(metric); steps.push(from);
  }
  const last = end === "zero" ? 0 : metric.indexOf(Math.min(...metric));
  const states = [last]; for (let k = steps.length - 1; k >= 0; k--) states.unshift(steps[k][states[0]]);
  return { decoded: path[last], states, metric: metric[last], history, steps, last };
}
export const correctable = (freeDistance) => Math.floor((freeDistance - 1) / 2); // 1.D-9
/** Smallest weight of any path that leaves state 00 and comes back to it. */
export function freeDistance(maxLength = 14) {
  let best = Infinity, metric = [Infinity, 2, Infinity, Infinity];
  for (let k = 0; k < maxLength; k++) {
    const next = [Infinity, Infinity, Infinity, Infinity];
    for (let s = 1; s < 4; s++) for (const input of [0, 1]) { const [d2, d3] = STATES[s], o = branchOutput(input, d2, d3), to = input + 2 * d2; next[to] = Math.min(next[to], metric[s] + o[0] + o[1]); }
    best = Math.min(best, next[0]); metric = next;
  }
  return best;
}
export function coding({ message, errors }) {
  const data = [...message, 0, 0], sent = encode(data), received = sent.map((b, i) => b ^ errors[i]);
  const result = viterbi(received, { end: "zero" }), bookResult = viterbi(received);
  const wrongBits = message.filter((b, i) => b !== result.decoded[i]).length;
  return { data, sent, received, result, bookResult, trueStates: data.reduce((s, b) => [...s, b + 2 * STATES[s[s.length - 1]][0]], [0]),
    flipped: errors.reduce((s, e) => s + e, 0), wrongBits, bookWrongBits: message.filter((b, i) => b !== bookResult.decoded[i]).length, rate: 1 / 2, freeDistance: 5, correctable: correctable(5) };
}

/* ---------- 8. Rayleigh fading (Section 25.1) ---------- */

export const fadingBer = (gamma) => 0.5 / (1 + gamma) / (1 + Math.sqrt(gamma / (1 + gamma))); // eq. (25.7), rearranged so it stays exact at high gamma
/** Fraction of all errors that happen while |h|^2 is below c. Integrates eq. (25.6). */
export function errorShareBelow(c, gamma) {
  const n = 600, top = Math.sqrt(c); let s = 0; // c = u^2 removes the square-root corner at zero
  for (let i = 0; i <= n; i++) { const u = top * i / n, w = i === 0 || i === n ? 1 : i % 2 ? 4 : 2; s += w * 2 * u * Math.exp(-u * u) * Q(Math.sqrt(2 * gamma) * u); }
  return clamp(s * top / n / 3 / fadingBer(gamma), 0, 1);
}
export function fading({ ebn0, strength }) {
  const gamma = fromDb(ebn0), average = fadingBer(gamma), steady = bpskBer(gamma);
  const need = requiredDb((g) => bpskBer(g), average);
  return { gamma, average, steady, now: bpskBer(gamma * strength), nowDb: strength > 0 ? toDb(strength * gamma) : null, ratio: average / steady, gapDb: ebn0 - need,
    chanceBelow: 1 - Math.exp(-strength), shareBelow: errorShareBelow(strength, gamma),
    density: (c) => Math.exp(-c), errorDensity: (c) => Math.exp(-c) * bpskBer(gamma * c) / average };
}

/* ---------- 9. Diversity (Sections 25.3 and 25.4) ---------- */

const choose = (n, k) => { let v = 1; for (let i = 1; i <= k; i++) v = v * (n - k + i) / i; return v; };
/** Maximum ratio combining, exact. gc is the mean Eb/N0 on one branch. Derived. */
export function mrcBer(gc, L) { const p = fadingBer(gc), q = 1 - p; let s = 0; for (let k = 0; k < L; k++) s += choose(L - 1 + k, k) * q ** k; return p ** L * s; }
/** Selection combining: average of eq. (25.6) over the largest of L strengths. Derived. */
export function sdcBer(gc, L) {
  const n = 1200, top = 6.5; let s = 0;
  for (let i = 1; i < n; i++) { const u = top * i / n, tail = Math.exp(-u * u); s += (i % 2 ? 4 : 2) * L * (-Math.expm1(-u * u)) ** (L - 1) * 2 * u * tail * Q(Math.sqrt(2 * gc) * u); }
  return s * top / n / 3;
}
const sumCache = new Map(), STEP = 0.01;
/** Density of the sum of L Rayleigh amplitudes, eq. (25.4), by repeated convolution. */
function amplitudeSum(L) {
  if (sumCache.has(L)) return sumCache.get(L);
  const one = Array.from({ length: 461 }, (_, i) => 2 * i * STEP * Math.exp(-((i * STEP) ** 2)));
  if (L === 1) { sumCache.set(1, one); return one; }
  const prev = amplitudeSum(L - 1), out = new Array(prev.length + one.length - 1).fill(0);
  for (let i = 0; i < prev.length; i++) for (let j = 0; j < one.length; j++) out[i + j] += prev[i] * one[j] * STEP;
  sumCache.set(L, out); return out;
}
/** Equal gain combining, numerical average. Derived. */
export function egcBer(gc, L) { const f = amplitudeSum(L); let s = 0; for (let i = 1; i < f.length; i++) s += f[i] * Q(Math.sqrt(2 * gc / L) * i * STEP) * STEP; return s; }
export const COMBINERS = ["sdc", "egc", "mrc"];
export function combinedBer(method, gamma, L, same = false) {
  if (L === 1) return fadingBer(gamma);
  const gc = gamma / L; // the book splits the energy: each copy carries Es/L
  if (same) return fadingBer(method === "sdc" ? gc : gamma);
  return method === "sdc" ? sdcBer(gc, L) : method === "egc" ? egcBer(gc, L) : mrcBer(gc, L);
}
export function branchDraw(index, L, same) {
  const rnd = randomSource(500 + index), all = Array.from({ length: 5 }, () => Math.hypot(rnd.normal(), rnd.normal()) / Math.SQRT2);
  return Array.from({ length: L }, (_, k) => (same ? all[0] : all[k]));
}
export function diversity({ ebn0, branches, method, same, draw }) {
  const gamma = fromDb(ebn0), h = branchDraw(draw, branches, same), power = h.map((v) => v * v), L = branches;
  const bestIndex = power.indexOf(Math.max(...power));
  const weights = h.map((v, k) => (method === "sdc" ? (k === bestIndex ? 1 : 0) : method === "egc" ? 1 : v));
  const signal = weights.reduce((s, w, k) => s + w * h[k], 0), noise = weights.reduce((s, w) => s + w * w, 0);
  const factor = noise > 0 ? signal * signal / noise / L : 0; // multiplies Eb/N0
  return { gamma, h, power, weights, bestIndex, factor, now: bpskBer(gamma * factor), ber: combinedBer(method, gamma, L, same),
    all: Object.fromEntries(COMBINERS.map((m) => [m, combinedBer(m, gamma, L, same)])), single: fadingBer(gamma), steady: bpskBer(gamma), order: same ? 1 : L };
}

/* ---------- 10. OFDM with a cyclic prefix (Chapters 26 and 27) ---------- */

export const PATHS = 5; // L in the book
export function channelDraw(index) { // equal-strength paths, first at zero delay, energy normalised (Section 27.1, decay_base = 1)
  const rnd = randomSource(900 + index), delays = [0, ...Array.from({ length: PATHS - 1 }, rnd.uniform).sort((a, b) => a - b)];
  return delays.map((d) => ({ delay: d, phase: 2 * Math.PI * rnd.uniform(), size: 1 / Math.sqrt(PATHS) }));
}
/** Gain and interference on every subcarrier for one channel. Lengths are fractions of the symbol time T. */
export function subcarriers(paths, guard, delay, Nc, step = 1) {
  const table = paths.map((p) => {
    const d = p.delay * delay, e = clamp(d - guard, 0, 1), cos = [], sin = [], now = [], before = [];
    // Correlation of two carriers q apart over the late part [0, e] of the window.
    for (let q = -(Nc - 1); q < Nc; q++) { const w = 2 * Math.PI * q; cos.push(q ? Math.sin(w * e) / w : e); sin.push(q ? (1 - Math.cos(w * e)) / w : 0); }
    for (let m = 0; m < Nc; m++) {
      const a = p.phase - 2 * Math.PI * m * d, b = a + 2 * Math.PI * m * guard;
      now.push([p.size * Math.cos(a), p.size * Math.sin(a)]); before.push([p.size * Math.cos(b), p.size * Math.sin(b)]);
    }
    return { e, cos, sin, now, before };
  });
  const late = table.some((p) => p.e > 0), out = [];
  for (let k = 0; k < Nc; k += step) {
    let gr = 0, gi = 0, interference = 0;
    for (let m = late ? 0 : k; m < (late ? Nc : k + 1); m++) {
      let cr = 0, ci = 0, pr = 0, pi = 0; const full = m === k ? 1 : 0, at = m - k + Nc - 1;
      for (const p of table) {
        const x = p.cos[at], y = p.sin[at], [ar, ai] = p.now[m], [br, bi] = p.before[m];
        cr += ar * (full - x) + ai * y; ci += ai * (full - x) - ar * y; // this symbol, minus its missing start
        pr += br * x - bi * y; pi += bi * x + br * y;                   // tail of the symbol before
      }
      if (full) { gr = cr; gi = ci; } else interference += cr * cr + ci * ci;
      interference += pr * pr + pi * pi;
    }
    out.push({ gain: Math.hypot(gr, gi), interference });
  }
  return out;
}
export const CHANNELS = 240; // random channels averaged for the error rate
const ofdmCache = new Map();
export function ofdmAverage(gamma, guard, delay, Nc, count = CHANNELS) {
  const key = [guard, delay, Nc, count].join();
  if (!ofdmCache.has(key)) { if (ofdmCache.size > 60) ofdmCache.clear(); ofdmCache.set(key, Array.from({ length: count }, (_, i) => subcarriers(channelDraw(i), guard, delay, Nc, Math.max(1, Nc / 16))).flat()); }
  const all = ofdmCache.get(key); let ber = 0, leak = 0;
  for (const s of all) { ber += Q(Math.sqrt(s.gain ** 2 / (1 / (2 * gamma) + s.interference))); leak += s.interference; }
  return { ber: ber / all.length, leak: leak / all.length };
}
export function ofdm({ guard, delay, carriers, ebn0 }) {
  const T = 100 * carriers / 16; // microseconds; keeps the bandwidth fixed, 3.E-4 of Section 27.3
  const g = guard / 100, d = delay / T, gamma = fromDb(ebn0), average = ofdmAverage(gamma, g, d, carriers), paths = channelDraw(0);
  return { T, guardTime: g * T, delay, spacing: 1000 / T, highest: (carriers - 1) * 1000 / T, bandwidth: carriers * 1000 / T, covered: g >= d - 1e-12, spill: Math.max(0, delay - g * T),
    overhead: 100 * g / (1 + g), paths: paths.map((p) => ({ ...p, time: p.delay * delay })), perCarrier: subcarriers(paths, g, d, carriers),
    ber: average.ber, leakPercent: 100 * average.leak, floor: ofdmAverage(1e12, g, d, carriers).ber, rayleigh: fadingBer(gamma), noFade: bpskBer(gamma) };
}
/** Only what the drawing needs: arrival times as fractions of the symbol. */
ofdm.scene = ({ delay, carriers }) => ({ paths: channelDraw(0).map((p) => ({ d: p.delay * delay / (100 * carriers / 16) })) });
