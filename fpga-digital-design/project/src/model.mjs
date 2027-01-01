// Every formula in the lesson. Plain functions: inputs in, all outputs out. No drawing code.
// Page numbers are the printed pages of I. Grout, Digital Systems Design with FPGAs and CPLDs (2008).

export const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));

/* 1. Look-up table: section 1.6.3 (p. 28) holding the circuit of Figures 6.28 and 6.29 (p. 370) */
export const OPS = { AND: (a, b) => a & b, OR: (a, b) => a | b, XOR: (a, b) => a ^ b };
export function lut({ A, B, C, op1, op2 }) {
  const f = (a, b, c) => OPS[op2](OPS[op1](a, b), c);
  const bits = Array.from({ length: 8 }, (_, i) => f((i >> 2) & 1, (i >> 1) & 1, i & 1));
  const address = A * 4 + B * 2 + C;
  return { bits, address, out1: bits[address], out2: 1 - bits[address], ones: bits.reduce((s, b) => s + b, 0), word: bits.join(""), terms: productTerms(bits), transistors: 8 * 5 };
}
/** Fewest AND terms that cover a 3-input function: what a PLA or PAL block needs. Tries every cube. */
export function productTerms(bits) {
  const want = bits.reduce((m, b, i) => m | (b << i), 0);
  if (!want) return 0;
  const cubes = [];
  for (let c = 0; c < 27; c++) {
    const lit = [Math.floor(c / 9), Math.floor(c / 3) % 3, c % 3];
    let mask = 0;
    for (let i = 0; i < 8; i++) if (lit.every((l, k) => l === 2 || l === ((i >> (2 - k)) & 1))) mask |= 1 << i;
    if ((mask & ~want) === 0) cubes.push(mask);
  }
  let reach = new Set([0]);
  for (let n = 1; n <= 8; n++) {
    const next = new Set();
    for (const r of reach) for (const c of cubes) next.add(r | c);
    if (next.has(want)) return n;
    reach = next;
  }
  return 8;
}

/* 2. Clock divider: Figures 8.53 to 8.55 (pp. 598-601). The delay sum is added: FIXED_NS + bits x stage. */
export const FIXED_NS = 3;
export function divider({ clock, count, stage, gate, now }) {
  const bits = Math.ceil(Math.log2(count));
  const period = 1000 / clock;                    // ns
  const tickHz = (clock * 1e6) / count;
  const tickMs = 1000 / tickHz;
  const need = FIXED_NS + bits * stage;           // ns
  return { bits, last: count - 1, word: (count - 1).toString(2), period, tickHz, tickMs, cycleMs: 20 * tickMs, need, slack: period - need, maxClock: 1000 / need, met: period >= need, pulse: now === gate ? 1 : 0, delayMs: gate * tickMs, locked: Math.abs(20 * tickMs - 20) < 1e-9 };
}

/* 3. UART receiver: a clock-by-clock copy of the code in Figure 6.85 (pp. 436-437) */
export const PHASE = 0.5; // where the clock edge falls after the start of the bit, in ticks
export function uart({ byte, error, first, stops }) {
  const bit = 16 / (1 + error / 100);             // sender's bit length in receiver clock ticks
  const frame = [0, ...Array.from({ length: 8 }, (_, i) => (byte >> i) & 1)];
  const gap = (9 + stops) * bit;                  // start of the second byte
  const inFrame = (t) => (t >= 0 && t < 9 * bit ? frame[Math.min(8, Math.floor(t / bit))] : 1);
  const rx = (t) => inFrame(t) & inFrame(t - gap);
  const shift = first - 24;
  let count = 0, held = 0, out = 0, dr = 0;
  const seen = [], got = []; let rise = 0;
  const end = Math.ceil(gap + 9 * bit + 40);
  for (let k = 0; k <= end; k++) {
    const t = k + PHASE, r = rx(t), c = count;
    count = r === 1 && (c === 0 || c === 171 + shift) ? 0 : (c + 1) & 255;
    const i = (c - first) / 16;
    if (Number.isInteger(i) && i >= 0 && i < 8) { held = (held & ~(1 << i)) | (r << i); if (seen.length < 8) seen.push({ i, t, r }); }
    if (c === 152 + shift) out = held;
    if (c === 168 + shift) { dr = 1; rise = k; got.push({ value: out, t, width: 0 }); }
    if ((c === 170 + shift || c <= 1) && dr) { dr = 0; got[got.length - 1].width = k - rise; }
  }
  const margin = Math.min(...seen.map(({ i, t }) => Math.min(t - (1 + i) * bit, (2 + i) * bit - t)));
  const value = got.length ? got[0].value : 0;
  const second = got.length > 1 && got[1].value === byte ? 1 : 0;
  return { bit, frame, gap, rx, samples: seen, value, right: value === byte ? 1 : 0, wrong: [...Array(8)].reduce((s, _, i) => s + (((value ^ byte) >> i) & 1), 0), margin, second, frames: got, drWidth: got.length ? got[0].width : 0 };
}

/* 4. Noise margins: definitions p. 82, Table 2.3 p. 83, pull-up p. 85. Worst-case limits at 5.0 V. */
export const FAMILIES = {
  "4000B": { vil: 1.5, vih: 3.5, vol: 0.05, voh: 4.95 },
  "74HC": { vil: 1.0, vih: 3.5, vol: 0.1, voh: 4.9 },
  "74HCT": { vil: 0.8, vih: 2.0, vol: 0.1, voh: 4.9 },
  "74AC": { vil: 1.5, vih: 3.5, vol: 0.1, voh: 4.9 },
  "74ACT": { vil: 0.8, vih: 2.0, vol: 0.1, voh: 4.9 },
  "74LS": { vil: 0.8, vih: 2.0, vol: 0.5, voh: 2.7 },
  "74AS": { vil: 0.8, vih: 2.0, vol: 0.5, voh: 2.7 },
};
export function levels({ driver, receiver, pull, noise }) {
  const d = FAMILIES[driver], r = FAMILIES[receiver];
  const voh = pull ? 5.0 : d.voh, vol = d.vol;
  const nmh = voh - r.vih, nml = r.vil - vol;
  return { voh, vol, vih: r.vih, vil: r.vil, nmh, nml, spare: Math.min(nmh, nml) - noise, highOk: nmh - noise >= -1e-9 ? 1 : 0, lowOk: nml - noise >= -1e-9 ? 1 : 0 };
}

/* 5. Track resistance: R = rho L / (W T), p. 135; example p. 136; thicknesses Table 3.1 p. 134; resistivity Table 3.2 p. 135 */
export const METALS = { Copper: 1.72e-8, Aluminum: 2.63e-8, Gold: 2.44e-8, Silver: 1.47e-8, Tin: 1.15e-7 };
export function track({ length, width, thick, metal, amps }) {
  const area = width * 1e-3 * thick * 1e-6;       // m2
  const ohms = (METALS[metal] * length * 1e-3) / area;
  const drop = amps * ohms;
  return { ohms, drop, share: (drop / 3.3) * 100, watts: amps * drop, density: amps / (area * 1e6), left: drop > 3.3 ? null : 3.3 - drop, areaMm: area * 1e6 };
}
/** Exercise 8.10, p. 614: steady heat flow through thermal resistances in series. */
export const heat = (tj, ta, ...r) => (tj - ta) / r.reduce((s, x) => s + x, 0);

/* 6. DAC: step size p. 549, ideal and measured outputs Tables 8.2 and 8.3 p. 551, INL and DNL Table 8.5 p. 553 */
export const vlsb = (bits, vfs) => vfs * 2 ** -bits;
export const snr = (bits) => 6.02 * bits + 1.76;  // p. 554
export const MEASURED = [0.05, 0.3125, 1.25, 1.875, 2.7, 3.0, 4.0, 4.34];
const DEV = MEASURED.map((v, i) => v / 0.625 - i); // error of each code, in LSB
export function dac({ code, vfs, scale }) {
  const lsb = vlsb(3, vfs);
  const inl = DEV.map((d) => d * scale);
  const dnl = inl.map((d, i) => (i ? d - inl[i - 1] : 0));
  const ideal = inl.map((_, i) => i * lsb), actual = inl.map((d, i) => (i + d) * lsb);
  const big = (list) => list.reduce((m, v) => (Math.abs(v) > Math.abs(m) + 1e-12 ? v : m), 0);
  return { lsb, ideal, actual, inl, dnl, out: actual[code], want: ideal[code], err: (actual[code] - ideal[code]) * 1000, inlHere: inl[code], dnlHere: dnl[code], maxInl: big(inl), maxDnl: big(dnl), mono: dnl.every((d, i) => !i || d > -1) ? 1 : 0 };
}

/* 7. Successive approximation ADC: pp. 573-574; transition points Table 8.9 p. 570 */
export function adc({ vin, bits, step }) {
  const vfs = 5, lsb = vlsb(bits, vfs), aim = vin + lsb / 2;
  let code = 0; const trials = [];
  for (let i = 0; i < bits; i++) {
    const weight = 2 ** (bits - 1 - i), kept = aim + 1e-9 >= (code + weight) * lsb ? 1 : 0;
    if (kept) code += weight;
    trials.push({ weight, volts: weight * lsb, kept, code });
  }
  const done = Math.min(step, bits);
  const now = done ? trials[done - 1].code : 0;
  return { lsb, code, trials, done, now, nowVolts: now * lsb, volts: code * lsb, err: (vin - code * lsb) * 1000, clocks: bits, ramp: code, rampMax: 2 ** bits - 1, comparators: 2 ** bits - 1, binary: code.toString(2).padStart(bits, "0") };
}
/** Section 8.3.4, p. 577: the frequency a sampled tone appears at. */
export const alias = (f, fs) => Math.abs(f - fs * Math.round(f / fs));

/* 8. PI motor speed control: pp. 662-671. Motor 1/(1+0.1s); Tustin integrator p. 670; command step as in Figure 10.12 */
export const TAU = 0.1, STEP_AT = 2.5, END = 5;
export function pi({ kp, ki, rate, limit, time }) {
  const T = 1 / rate, a = Math.exp(-T / TAU), b = 1 - a, g = (ki * T) / 2;
  const n = Math.round(END * rate), pts = [];
  let y = 0, sum = 0, last = 0, turn = 0, burst = false; // burst: the speed ran off the scale, so this point is the last
  for (let k = 0; k <= n; k++) {
    const t = k * T, r = t < STEP_AT - 1e-9 ? -1 : 1, e = r - y;
    sum += g * (e + last); last = e;
    const p = kp * e, want = p + sum, u = limit ? clamp(want, -2.5, 2.5) : want;
    pts.push({ t, r, y, e, p, i: sum, u, turn });
    if (Math.abs(y) > 10 || Math.abs(sum) > 1000) { burst = true; break; }
    turn += y * T; y = a * y + b * u;
  }
  // closed-loop poles: z2 + B z + C = 0
  const B = -1 - a + b * kp + b * g, C = a - b * kp + b * g, disc = B * B - 4 * C;
  const radius = disc >= 0 ? Math.max(Math.abs((-B + Math.sqrt(disc)) / 2), Math.abs((-B - Math.sqrt(disc)) / 2)) : Math.sqrt(C);
  const stable = (ki > 0 ? radius : Math.abs(a - b * kp)) < 1 - 1e-9 ? 1 : 0;
  const after = pts.filter((q) => q.t >= STEP_AT - 1e-9);
  const endY = pts[pts.length - 1].y;
  let settle = null;
  if (stable) { let i = after.length; while (i > 0 && Math.abs(1 - after[i - 1].y) <= 0.04) i--; settle = i < after.length ? after[i].t - STEP_AT : null; }
  const peak = after.length ? Math.max(...after.map((q) => q.y)) : endY;
  const at = pts[clamp(Math.round(time * rate), 0, pts.length - 1)];
  return { gain: g, pts, stable, burst, settle, over: stable ? Math.max(0, ((peak - 1) / 2) * 100) : null, left: stable ? 1 - endY : null, effort: Math.max(...pts.map((q) => Math.abs(q.u))), now: at, radius };
}

/* 9. Third-order CIC decimator: Figures 10.27 to 10.30, pp. 690-692; word length pp. 698-702 */
export const cicBits = (m) => Math.floor(Math.log2(m ** 3) + 1e-9) + 2; // signed bits that hold +M^3
export function cic({ m, density, word, mode, sample }) {
  const top = 2 ** (word - 1) - 1, low = -top - 1, size = 2 ** word;
  const wrap = (v) => ((v - low) % size + size) % size + low;
  const fit = mode === "wrap" ? wrap : (v) => clamp(v, low, top);
  const run = (f) => {
    const I = [0, 0, 0], D = [0, 0, 0]; const out = []; let acc = 0, hit = 0;
    for (let n = 0; n < 24 * m; n++) {
      acc += density; const x = acc >= 0 ? 1 : -1; acc -= x;
      let v = x;
      for (let i = 0; i < 3; i++) { const raw = I[i] + v; I[i] = f(raw); if (I[i] !== raw && !hit) hit = n + 1; v = I[i]; }
      if ((n + 1) % m === 0) {
        const c = [];
        for (let i = 0; i < 3; i++) { const d = f(v - D[i]); if (d !== v - D[i] && !hit) hit = n + 1; D[i] = v; v = d; c.push(d); }
        out.push({ y: v, I: [...I], c });
      }
    }
    return { out, hit };
  };
  const real = run(fit), exact = run((v) => v), full = m ** 3, k = clamp(sample, 1, 24) - 1;
  const errs = real.out.map((o, i) => Math.abs(o.y - exact.out[i].y));
  return { full, need: cicBits(m), enough: word >= cicBits(m) ? 1 : 0, outs: real.out.map((o) => o.y / full), exact: exact.out.map((o) => o.y / full), y: real.out[k].y, want: exact.out[k].y, regs: [...real.out[k].I, ...real.out[k].c].map((v) => v / 2 ** (word - 1)), raw: [...real.out[k].I, ...real.out[k].c], hit: real.hit, worst: Math.max(...errs), wrong: errs.filter((e) => e > 0).length, top };
}
export const outRate = (fs, m) => fs / m;         // p. 687

/* 10. Stuck-at faults: p. 627, applied to the circuit of Figure 6.28 (this pairing is added) */
export const NODES = ["A", "B", "C", "N1", "N2", "Out2"];
export function gates(v, fault) {
  const s = (name, x) => (fault && fault.node === name ? fault.level : x);
  const A = s("A", (v >> 2) & 1), B = s("B", (v >> 1) & 1), C = s("C", v & 1);
  const N1 = s("N1", A & B), N2 = s("N2", N1 | C), Out2 = s("Out2", 1 - N2);
  return { A, B, C, N1, N2, Out2 };
}
const outs = (g) => g.N2 * 2 + g.Out2;
export const FAULTS = NODES.flatMap((node) => [{ node, level: 0 }, { node, level: 1 }]);
export const DETECT = FAULTS.map((f) => Array.from({ length: 8 }, (_, v) => (outs(gates(v)) !== outs(gates(v, f)) ? 1 : 0)));
export function testing({ vector, node, level, set }) {
  const good = gates(vector), bad = gates(vector, { node, level });
  const caught = DETECT.map((row) => (row.some((d, v) => d && (set >> v) & 1) ? 1 : 0));
  const found = caught.reduce((s, c) => s + c, 0), at = FAULTS.findIndex((f) => f.node === node && f.level === level);
  return { good, bad, seen: DETECT[at][vector], excited: good[node] !== level ? 1 : 0, caught, found, total: 12, coverage: (found / 12) * 100, vectors: [...Array(8)].reduce((s, _, v) => s + ((set >> v) & 1), 0), setSees: caught[at] };
}
export function smallestSet() {
  let best = [];
  for (let set = 1; set < 256; set++) {
    const n = [...Array(8)].reduce((s, _, v) => s + ((set >> v) & 1), 0);
    if (DETECT.every((row) => row.some((d, v) => d && (set >> v) & 1))) { if (!best.length || n < best[0].n) best = [{ set, n }]; else if (n === best[0].n) best.push({ set, n }); }
  }
  return best;
}
