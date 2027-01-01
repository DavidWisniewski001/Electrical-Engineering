// Every formula in the lesson, as plain functions. Inputs in, all outputs out. No drawing code.
// Page and equation numbers are the printed ones in Freeman, Fundamentals of Telecommunications, 2nd ed. (Wiley, 2005).
export const log10 = (x) => Math.log(x) / Math.LN10;
export const toDb = (ratio) => 10 * log10(ratio);
export const fromDb = (db) => Math.pow(10, db / 10);

/* 1. Levels. Eq. (3.6) p. 51, section C.6 p. 625, section C.10 p. 634 */
export const combineDbm = (levels) => toDb(levels.reduce((sum, l) => sum + fromDb(l), 0));
export function levels({ s0, lx, noise, n }) {
  const at = s0 + lx;
  return { at, mw: fromDb(at), mw0: fromDb(s0), snr: at - noise, total: at + toDb(n), totalMw: n * fromDb(at), good: at - noise >= 40, over: s0 > 3.17 };
}

/* 2. Subscriber loop. Pages 94 to 100, tables 5.1, 5.2 and 5.4 */
export const GAUGES = {
  28: { ohm: 132, db: 0.615, mm: 0.32 },
  26: { ohm: 83.5, db: 0.51, mm: 0.405, dbKmH88: 1.09 },
  24: { ohm: 51.9, db: 0.41, mm: 0.511, dbKmH88: 0.69 },
  22: { ohm: 32.4, db: 0.32, mm: 0.644, dbKmH88: 0.44 },
  19: { ohm: 16.1, db: 0.21, mm: 0.91, dbKmH88: 0.26 },
};
export const LOOP = { iMin: 0.02, bridge: 400, set: 300, maxDb: 8, coil: 15, firstCoil: 3, coilEvery: 6 };
export const coilCount = (kft) => (kft < LOOP.firstCoil ? 0 : Math.floor((kft - LOOP.firstCoil) / LOOP.coilEvery) + 1);
export function loop({ awg, kft, volts, loaded }) {
  const g = GAUGES[awg], db1 = loaded ? g.dbKmH88 * 0.3048 : g.db;
  const wire = (len) => g.ohm * len + (loaded ? LOOP.coil * coilCount(len) : 0);
  const rMax = volts / LOOP.iMin - LOOP.bridge - LOOP.set;
  let sigLimit = rMax / g.ohm; // with coils the resistance climbs in steps, so step back from the unloaded answer
  if (loaded) while (sigLimit > 0 && wire(sigLimit) > rMax) sigLimit -= 0.01;
  const lossLimit = LOOP.maxDb / db1, r = wire(kft), current = volts / (LOOP.bridge + LOOP.set + r);
  return { r, rMax, mA: current * 1000, loss: db1 * kft, dbPerKft: db1, ohmPerKft: g.ohm, coils: loaded ? coilCount(kft) : 0, sigLimit, lossLimit,
    reach: Math.min(sigLimit, lossLimit), first: sigLimit < lossLimit ? "signaling" : "loss", dialTone: current >= LOOP.iMin - 1e-12, loud: db1 * kft <= LOOP.maxDb + 1e-9 };
}
export const wireDiameterInches = (ohmPerMile) => Math.sqrt(0.1095 / ohmPerMile); // Eq. (5.1)
export function twoGauges({ kft, limit, coarse, fine, coils, coilOhm }) { // p. 100
  const x = (limit - coils * coilOhm - coarse * kft) / (fine - coarse);
  return { fine: x, coarse: kft - x };
}

/* 3. Trunks. Eq. (4.1) p. 57, table 4.1 p. 62. The book gives the table but not the Erlang B formula. */
export function erlangB(a, n) { let b = 1; for (let k = 1; k <= n; k++) b = (a * b) / (k + a * b); return b; }
export function trunksFor(a, target) { let b = 1, k = 0; while (b > target && k < 5000) { k++; b = (a * b) / (k + a * b); } return k; }
export function loadFor(n, target) { let lo = 0, hi = 3 * n + 5; for (let i = 0; i < 60; i++) { const m = (lo + hi) / 2; erlangB(m, n) < target ? (lo = m) : (hi = m); } return (lo + hi) / 2; }
export function trunks({ calls, hold, n, target }) {
  const a = (calls * hold) / 60, b = erlangB(a, n), carried = a * (1 - b), each = [];
  let was = 1;
  for (let k = 1; k <= n; k++) { const now = (a * was) / (k + a * was); each.push(a * (was - now)); was = now; }
  const need = trunksFor(a, target);
  return { a, ccs: a * 36, b, lost: calls * b, carried, perTrunk: carried / n, each, need, spare: n - need, meets: b <= target };
}

/* 4. Frames. Pages 116, 117 and 122 */
export function frame({ slots, bits, framing, rate, signaling }) {
  const speech = signaling === "slot" ? slots - 2 : slots; // one slot for framing and one for signaling, as in E1
  const frameBits = slots * bits + framing, bps = frameBits * rate;
  const frameUs = 1e6 / rate;
  const sigPerChannel = signaling === "robbed" ? rate / 6 : (bits * rate) / speech;
  return { speech, frameBits, bps, frameUs, slotUs: (frameUs * bits) / frameBits, gateUs: frameUs / slots, bitNs: 1e9 / bps, channelBps: bits * rate, speechBps: speech * bits * rate,
    overhead: 1 - (speech * bits) / frameBits, highestHz: rate / 2, steps: Math.pow(2, bits), sigPerChannel, stepGainDb: 20 * log10(2) };
}
export const HIERARCHY = { T: [[1, 24, 1.544], [2, 96, 6.312], [3, 672, 44.736], [4, 4032, 274.176]], E: [[1, 30, 2.048], [2, 120, 8.448], [3, 480, 34.368], [4, 1920, 139.264]] };

/* 5. Slips. Pages 138 to 144, table 6.4 */
export const CLOCKS = { perfect: 0, s1: 1e-11, s2: 1.6e-8, hold3: 0.37e-6, s3: 4.6e-6, s4: 32e-6 };
export function slips({ far, near, opposed, days, links }) {
  const f = CLOCKS[far], g = CLOCKS[near], offset = (opposed ? f + g : Math.abs(f - g));
  const perDay = offset * 8000 * 86400, everyDays = perDay > 0 ? 1 / perDay : null;
  const drift = offset * days * 86400 * 8000; // frames gained or lost since the buffer was centred
  return { offset, perDay: perDay * links, perLinkDay: perDay, everyDays: everyDays === null ? null : everyDays / links, slipped: Math.floor(drift + 1e-9) * links, fill: drift - Math.floor(drift + 1e-9), driftFrames: drift,
    faster: opposed || f >= g, driftUsPerDay: offset * 86400 * 1e6 };
}

/* 6. Echo. Pages 188 to 192. The curve is read from figure 8.19, p. 190 (about 0.3 dB reading error). */
export const ECHO_CURVE = [[0, 1.1], [2, 2.5], [4, 3.76], [5, 4.35], [6, 4.89], [8, 5.98], [10, 6.94], [12, 7.9], [15, 9.21], [20, 11.24], [25, 13.07], [30, 14.85], [35, 16.42], [40, 17.84], [45, 19.22], [50, 20.44], [55, 21.61], [60, 22.8]];
export const MEDIA = { radio: 186, fiber: 125, carrier: 105, pair: 50, loaded: 14 }; // miles per millisecond, p. 191
export const returnLoss = (zn, zl) => (Math.abs(zn - zl) < 1e-9 ? null : 20 * log10((zn + zl) / Math.abs(zn - zl))); // Eq. (8.1)
export function curveLoss(ms) {
  if (ms >= 60) return null;
  for (let i = 1; i < ECHO_CURVE.length; i++) { const [x1, y1] = ECHO_CURVE[i]; if (ms <= x1) { const [x0, y0] = ECHO_CURVE[i - 1]; return y0 + ((y1 - y0) * (ms - x0)) / (x1 - x0); } }
  return null;
}
export function curveDelay(db) {
  for (let i = 1; i < ECHO_CURVE.length; i++) { const [x1, y1] = ECHO_CURVE[i]; if (db <= y1) { const [x0, y0] = ECHO_CURVE[i - 1]; return Math.max(0, x0 + ((x1 - x0) * (db - y0)) / (y1 - y0)); } }
  return 60;
}
export const MEAN_RETURN_LOSS = 11;
export function echo({ miles, medium, loss, zl, zn = 600 }) {
  const delay = (2 * miles) / MEDIA[medium], rl = returnLoss(zn, zl);
  const base = curveLoss(delay);
  // Added, not from the book: the pad acts twice on the echo and the hybrid once, so 1 dB of return loss replaces half a dB of pad.
  const credit = rl === null ? Infinity : (rl - MEAN_RETURN_LOSS) / 2;
  const canceler = delay > 45;
  const need = base === null ? null : Math.max(4, base - credit);
  const margin = need === null ? null : loss - need;
  const path = rl === null ? null : 2 * loss + rl;
  const verdict = loss < 4 ? "sing" : canceler ? "canceler" : margin >= 0 ? "ok" : margin >= -0.5 ? "edge" : "echo";
  return { delay, oneWay: delay / 2, rl, base, need, margin, path, canceler, verdict };
}

/* 7. Microwave hop. Pages 201 to 213 */
export const MODS = { qpsk: { bits: 2, eb: 10.5 }, qam16: { bits: 4, eb: 14.4 }, qam64: { bits: 6, eb: 18.8 } }; // Eb/N0 for a BER of 1e-6, read from figure 9.13, p. 211
export const freeSpaceLoss = (ghz, miles) => 96.6 + 20 * log10(ghz) + 20 * log10(miles); // Eq. (9.4a)
export const dishGain = (ghz, feet) => 20 * log10(feet) + 20 * log10(ghz) + 7.5; // Eq. (9.17a)
export const earthBulge = (d1, d2, k) => (0.667 * d1 * d2) / k; // Eq. (9.2a)
export const fresnel = (ghz, d1, d2) => 72.1 * Math.sqrt((d1 * d2) / (ghz * (d1 + d2))); // Eq. (9.3a)
export const availability = (marginDb) => (marginDb < -30 ? 0 : Math.exp(-Math.LN2 / fromDb(marginDb))); // Rayleigh fading about the median
export const fadeMargin = (avail) => toDb(Math.LN2 / -Math.log(avail));
export const hopAvailability = (system, hops) => 1 - (1 - system) / hops;
export function microwave({ miles, ghz, dish, watts, mod, k, mbps = 48, lineLoss = 3.5, nf = 2 }) {
  const fsl = freeSpaceLoss(ghz, miles), gain = dishGain(ghz, dish), dbw = toDb(watts);
  const eirp = dbw - lineLoss + gain, irl = eirp - fsl, rsl = irl + gain - lineLoss, n0 = -204 + nf;
  const ebno = rsl - toDb(mbps * 1e6) - n0, margin = ebno - MODS[mod].eb, usable = margin - 2;
  const avail = availability(usable), half = miles / 2;
  const bulge = earthBulge(half, half, k), clear = 0.6 * fresnel(ghz, half, half), tower = bulge + clear + 60;
  return { fsl, gain, dbw, eirp, irl, rsl, n0, ebno, margin, usable, avail, outageMin: (1 - avail) * 43200, bulge, clear, tower, tall: tower > 300, bandwidth: (mbps / MODS[mod].bits) * 1.5, need: MODS[mod].eb };
}

/* 8. Fiber link. Pages 237, 238, 243 and 244. Dispersion figures are added, not from the book. */
export const PIN = { 34: -52.5, 45: -49.9, 140: -46, 274: -43, 650: -36, 1200: -33.2 }; // table 9.7, InGaAs PIN, 1.3 µm
export const WINDOWS = { 1550: { db: 0.25, ps: 17, edfa: true }, 1330: { db: 0.5, ps: 2, edfa: false } };
export function fiber({ mbps, window, gain, margin, width, km, tx = -0.3, splice = 0.25, connectors = 1 }) {
  const w = WINDOWS[window], g = w.edfa ? gain : 0, budget = tx - PIN[mbps] + g, left = budget - connectors - margin;
  const perKm = w.db + splice, lossKm = Math.max(0, Math.floor((left + splice) / perKm + 1e-9)); // one fewer splice than reels
  const spread = w.ps * width * km, bitPs = 1e6 / mbps, dispKm = bitPs / 4 / (w.ps * width);
  const loss = km * w.db + Math.max(0, km - 1) * splice, spare = left - loss;
  return { g, budget, left, perKm, lossKm, dispKm, reach: Math.min(lossKm, dispKm), first: lossKm <= dispKm ? "loss" : "dispersion", loss, spare, rx: tx + g - connectors - loss, sens: PIN[mbps], spread, bitPs, share: spread / bitPs, ok: spare >= -1e-9 && spread <= bitPs / 4 };
}

/* 9. Voice in packets. Pages 390 to 394 */
export const CODECS = { g711: { kbps: 64, bytes: 80 }, g726: { kbps: 32, bytes: 40 }, g728: { kbps: 16, bytes: 20 }, g729: { kbps: 8, bytes: 10 } }; // table 15.1: every frame is 10 ms
export const packetMs = (bytes, kbps) => (bytes * 8) / kbps;
export function voip({ codec, frames, line, routers, queue, km }) {
  const c = CODECS[codec], payload = c.bytes * frames, total = payload + 48, fill = packetMs(payload, c.kbps);
  const pps = 1000 / fill, rate = (total * 8) / fill, ser = packetMs(total, line);
  const send = ser * (routers + 1), prop = km / 200, jitter = fill;
  const sum = fill + send + queue + jitter + prop, load = rate / line;
  return { payload, total, fill, pps, rate, ser, send, queue, jitter, prop, sum, load, fits: load <= 1, efficiency: payload / total, calls: Math.floor(line / rate), verdict: load > 1 ? "overload" : sum <= 100 ? "goal" : sum <= 150 ? "ok" : sum <= 400 ? "poor" : "bad" };
}

/* 10. Cells. Pages 460, 476 to 478 */
export const reuseRatio = (n) => Math.sqrt(3 * n); // hexagon geometry, added: the book gives D/R and N but not this link
export const ratioFor = (ciDb, interferers = 6, slope = 4) => Math.pow(interferers * fromDb(ciDb), 1 / slope); // Eq. (18.8) solved for a
export const validCluster = (n) => { for (let i = 0; i * i <= n; i++) for (let j = 0; j <= i; j++) if (i * i + i * j + j * j === n) return true; return false; };
export function cells({ n, sectors, radius, slope, channels = 395, target = 0.02 }) {
  const a = reuseRatio(n), interferers = { 1: 6, 3: 2, 6: 1 }[sectors], ci = toDb(Math.pow(a, slope) / interferers);
  const perSet = Math.floor(channels / (n * sectors)), perCell = perSet * sectors, erl = loadFor(perSet, target) * sectors, area = 1.5 * Math.sqrt(3) * radius * radius;
  return { a, d: a * radius, interferers, ci, meets: ci >= 18, sets: n * sectors, perSet, perCell, erl, area, erlPerSqMi: erl / area, need: ratioFor(18, interferers, slope) };
}
