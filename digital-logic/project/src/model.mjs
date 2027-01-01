// Every rule the lesson uses, as plain functions. No drawing code and no text for the page.
// References are to Roth and Kinney, Fundamentals of Logic Design, 7th edition (printed pages).

export const bit = (n, i) => Math.floor(n / 2 ** i) % 2;
export const bitsOf = (n, w) => Array.from({ length: w }, (_, i) => bit(n, w - 1 - i)); // most significant first
export const binary = (n, w) => bitsOf(n, w).join('');

// ---------- 1. Signed addition: section 1.4, pages 16 to 20; Problem 1.7, page 24 ----------
export function signedRange(n, system) {
  const top = 2 ** (n - 1) - 1;
  return { min: system === 'ones' ? -top : -top - 1, max: top };
}
export function encodeSigned(v, n, system) {
  const { min, max } = signedRange(n, system);
  if (v < min || v > max) return null;
  if (v >= 0) return v;
  return system === 'ones' ? 2 ** n - 1 + v : 2 ** n + v; // eq. 1-4 and eq. 1-2
}
export function decodeSigned(code, n, system) {
  if (code < 2 ** (n - 1)) return code;
  const v = system === 'ones' ? code - (2 ** n - 1) : code - 2 ** n;
  return v === 0 ? 0 : v; // all ones in 1's complement is a second zero
}
export function signedAdd({ A, B, n, system }) {
  const range = signedRange(n, system), a = encodeSigned(A, n, system), b = encodeSigned(B, n, system);
  const base = { range, trueSum: A + B, a, b };
  if (a === null || b === null) return { ...base, valid: false };
  const ripple = (cin) => {
    const carries = [cin], sum = [];
    for (let i = 0; i < n; i++) {
      const x = bit(a, i), y = bit(b, i), c = carries[i];
      sum.push(x ^ y ^ c); carries.push((x & y) | (x & c) | (y & c));
    }
    return { code: sum.reduce((s, v, i) => s + v * 2 ** i, 0), carries };
  };
  const first = ripple(0), carryOut = first.carries[n];
  const endAround = system === 'ones' && carryOut === 1;
  const last = endAround ? ripple(1) : first;
  const sign = c => bit(c, n - 1);
  const overflow = sign(a) === sign(b) && sign(last.code) !== sign(a);
  return { ...base, valid: true, first: first.code, carryOut, endAround, carries: last.carries, code: last.code, result: decodeSigned(last.code, n, system), overflow };
}

// ---------- 2. Flow sensor: Problem 4.2, page 114 ----------
export const FAULTS = ['none', 'B0', 'C0', 'E1'];
export function flowSensor({ flow, fault = 'none' }) {
  const bits = [10, 20, 30, 40, 50].map(t => (flow >= t ? 1 : 0));
  if (fault === 'B0') bits[1] = 0;
  if (fault === 'C0') bits[2] = 0;
  if (fault === 'E1') bits[4] = 1;
  const [A, B, C, D, E] = bits, n = x => 1 - x;
  const Yterms = [n(A) & n(B) & n(C) & n(D) & n(E), A & n(B) & n(C) & n(D) & n(E), A & B & n(C) & n(D) & n(E)];
  const Zterms = [A & B & n(C) & n(D) & n(E), A & B & C & n(D) & n(E), A & B & C & D & n(E)];
  const legal = bits.every((b, i) => i === 0 || b <= bits[i - 1]);
  return {
    bits, legal, Yshort: n(C), Zshort: B & n(E), Ylong: Math.max(...Yterms), Zlong: Math.max(...Zterms),
    Ywant: flow < 30 ? 1 : 0, Zwant: flow >= 20 && flow < 50 ? 1 : 0,
  };
}

// ---------- 3. Karnaugh map: sections 5.3 and 5.4, pages 141 to 148; Problem 5.5, page 160 ----------
export const OPS = {
  OR: (x, y) => x | y, XOR: (x, y) => x ^ y, AND: (x, y) => x & y,
  EQU: (x, y) => 1 - (x ^ y), NAND: (x, y) => 1 - (x & y), NOR: (x, y) => 1 - (x | y),
};
/** A term is {mask, val}: mask has a 1 for every variable that is present. */
export const covers = (t, m) => (m & t.mask) === t.val;
const ones = n => { let c = 0; while (n) { c += n & 1; n >>= 1; } return c; };
export function primeImplicants(minterms, vars) {
  const full = 2 ** vars - 1, set = new Set(minterms), out = [];
  for (let mask = 0; mask <= full; mask++) for (let val = 0; val <= full; val++) {
    if (val & ~mask) continue;
    const t = { mask, val };
    let all = true;
    for (let m = 0; m <= full && all; m++) if (covers(t, m) && !set.has(m)) all = false;
    if (all) out.push(t);
  }
  return out.filter(t => !out.some(u => u !== t && (u.mask & t.mask) === u.mask && u.mask !== t.mask && (t.val & u.mask) === u.val));
}
export function minimumCovers(minterms, vars) {
  const primes = primeImplicants(minterms, vars);
  if (!minterms.length) return { primes: [], essential: [], covers: [[]] };
  const essential = primes.filter(p => minterms.some(m => covers(p, m) && primes.filter(q => covers(q, m)).length === 1));
  let best = [], cost = Infinity;
  const literals = c => c.reduce((s, t) => s + ones(t.mask), 0);
  const walk = (chosen) => {
    if (chosen.length * 100 > cost) return;
    const gap = minterms.find(m => !chosen.some(t => covers(t, m)));
    if (gap === undefined) {
      const c = chosen.length * 100 + literals(chosen);
      if (c < cost) { cost = c; best = []; }
      if (c === cost) best.push(chosen);
      return;
    }
    for (const p of primes) if (covers(p, gap)) walk([...chosen, p]);
  };
  walk(essential);
  const key = c => c.map(t => t.mask * 100 + t.val).sort((x, y) => x - y).join();
  return { primes, essential, covers: [...new Map(best.map(c => [key(c), c])).values()] };
}
export function termLiterals(t, names) {
  const w = names.length;
  return names.map((name, i) => ({ name, on: bit(t.mask, w - 1 - i), neg: 1 - bit(t.val, w - 1 - i) })).filter(l => l.on);
}
export function sopCost(terms) {
  const lits = terms.map(t => ones(t.mask));
  const ands = lits.filter(l => l > 1);
  return { gates: ands.length + (terms.length > 1 ? 1 : 0), inputs: ands.reduce((a, b) => a + b, 0) + (terms.length > 1 ? terms.length : 0) };
}
export function functionUnit({ ops, C1, C2, X1, X2, pick = 0 }) {
  const minterms = [];
  for (let m = 0; m < 16; m++) if (OPS[ops[m >> 2]](bit(m, 1), bit(m, 0))) minterms.push(m);
  const min = minimumCovers(minterms, 4);
  const index = pick % min.covers.length, terms = min.covers[index], now = C1 * 8 + C2 * 4 + X1 * 2 + X2;
  return { minterms, ...min, index, terms, now, Z: OPS[ops[C1 * 2 + C2]](X1, X2), active: terms.map(t => (covers(t, now) ? 1 : 0)), ...sopCost(terms) };
}

// ---------- 4. Two and three levels: sections 7.1 to 7.4; Problem 7.1, page 218 ----------
// A net is a list of gates, inputs first. An input is a literal such as "a'" or a gate number.
const NETS = {
  sop: [['AND', ["a'", 'b', "d'"], 2], ['AND', ["a'", 'b', 'c'], 2], ['AND', ['a', "b'", "c'"], 2], ['AND', ['a', "b'", "d'"], 2], ['OR', [0, 1, 2, 3], 1]],
  pos: [['OR', ['a', 'b'], 2], ['OR', ["a'", "b'"], 2], ['OR', ['a', 'c', "d'"], 2], ['OR', ["a'", "c'", "d'"], 2], ['AND', [0, 1, 2, 3], 1]],
  three: [['OR', ['c', "d'"], 3], ['OR', ["c'", "d'"], 3], ['AND', ["a'", 'b', 0], 2], ['AND', ['a', "b'", 1], 2], ['OR', [2, 3], 1]],
};
const flip = l => (l.endsWith("'") ? l.slice(0, -1) : l + "'");
export const GATE = {
  AND: v => (v.every(Boolean) ? 1 : 0), OR: v => (v.some(Boolean) ? 1 : 0),
  NAND: v => (v.every(Boolean) ? 0 : 1), NOR: v => (v.some(Boolean) ? 0 : 1),
};
export function netFor(form, family) {
  const net = NETS[form].map(([kind, inputs, level]) => ({ kind, inputs: [...inputs], level }));
  if (family === 'andor') return net;
  // Section 7.4: with an OR output every gate becomes NAND (with an AND output, NOR), and the
  // literals that enter the odd-numbered levels are complemented.
  const to = net.at(-1).kind === 'OR' ? 'NAND' : 'NOR';
  for (const g of net) { g.kind = to; if (g.level % 2 === 1) g.inputs = g.inputs.map(i => (typeof i === 'string' ? flip(i) : i)); }
  return net;
}
// CMOS: one n-channel and one p-channel transistor per input of a NAND or NOR (Appendix A, page 716).
// AND and OR add an inverter, which takes two more.
export const transistors = g => 2 * g.inputs.length + (g.kind === 'AND' || g.kind === 'OR' ? 2 : 0);
export function levels({ form, family, a, b, c, d, tp }) {
  const net = netFor(form, family), env = { a, b, c, d }, out = [];
  const read = i => (typeof i === 'number' ? out[i] : i.endsWith("'") ? 1 - env[i[0]] : env[i]);
  const ins = net.map(g => { const v = g.inputs.map(read); out.push(GATE[g.kind](v)); return v; });
  const depth = Math.max(...net.map(g => g.level));
  return {
    net, ins, out, f: out.at(-1), gates: net.length, inputs: net.reduce((s, g) => s + g.inputs.length, 0), levels: depth,
    transistors: net.reduce((s, g) => s + transistors(g), 0), delay: depth * tp,
  };
}
export const F71 = [4, 6, 7, 8, 9, 10];

// ---------- 5. Hazard: section 8.4, pages 234 to 236; Problem 8.3, page 243 ----------
// A wave is [[time, value], ...] with rising times; the first entry starts at 0.
export const valueAt = (w, t) => { let v = w[0][1]; for (const [s, x] of w) { if (s <= t + 1e-9) v = x; else break; } return v; };
const clean = w => w.filter((p, i) => i === 0 || p[1] !== w[i - 1][1]);
export function gateWave(fn, inputs, delay, inertial = false) {
  const times = [...new Set(inputs.flatMap(w => w.map(p => p[0])))].sort((a, b) => a - b);
  let w = clean(times.map(t => [t === 0 ? 0 : +(t + delay).toFixed(6), fn(inputs.map(i => valueAt(i, t)))]));
  if (inertial) { // drop pulses no longer than the gate's own delay (page 235)
    for (let i = 1; i < w.length - 1;) if (w[i + 1][0] - w[i][0] <= delay + 1e-9) { w.splice(i, 2); i = 1; } else i++;
    w = clean(w);
  }
  return w;
}
export function hazard({ A, B, D, fall, tInv, tGate, fix, inertial }) {
  const c0 = fall ? 1 : 0, at = 2, end = 20;
  const wC = [[0, c0], [at, 1 - c0]], wA = [[0, A]], wB = [[0, B]], wD = [[0, D]], not = v => 1 - v[0];
  const Cn = gateWave(not, [wC], tInv), An = gateWave(not, [wA], tInv);
  const E = gateWave(GATE.AND, [wB, wC], tGate, inertial), F = gateWave(GATE.AND, [Cn, An, wD], tGate, inertial);
  const H = gateWave(GATE.AND, [An, wB, wD], tGate, inertial);
  const G = gateWave(GATE.OR, fix ? [E, F, H] : [E, F], tGate, inertial);
  const before = G[0][1], after = G.at(-1)[1], glitch = G.length > 2;
  return { waves: { C: wC, Cn, E, F, H, G }, An: An[0][1], before, after, glitch, start: glitch ? G[1][0] : null, stop: glitch ? G[2][0] : null, width: glitch ? +(G[2][0] - G[1][0]).toFixed(6) : 0, end, adjacent: B && !A && D ? 1 : 0 };
}

// ---------- 6. Decoder, three-state buffers and a shared wire: sections 9.2 to 9.4; Problem 9.24, page 288 ----------
/** Figure 9-14, page 267: what a wire carries when several outputs drive it. */
export function resolveBus(values) {
  const live = values.filter(v => v !== 'Z');
  if (!live.length) return 'Z';
  if (live.includes('X') || (live.includes(0) && live.includes(1))) return 'X';
  return live[0];
}
export function busMux({ A, B, I, stuck = -1, enabled = 1 }) {
  const y = [0, 1, 2, 3].map(k => (enabled && k === A * 2 + B ? 1 : 0));
  if (stuck >= 0) y[stuck] = 1;
  const drive = y.map((e, k) => (e ? I[k] : 'Z')), n = x => 1 - x;
  const formula = (n(A) & n(B) & I[0]) | (n(A) & B & I[1]) | (A & n(B) & I[2]) | (A & B & I[3]); // eq. 9-1, page 261
  return { y, drive, bus: resolveBus(drive), drivers: y.filter(Boolean).length, formula, selected: A * 2 + B };
}

// ---------- 7. Set-reset latch: section 11.2, pages 338 to 340; Problem 11.3, page 359 ----------
export function latch({ pulseS, pulseR, offset, again, dP, dQ, end = 220 }) {
  const wS = clean([[0, 0], ...(pulseS ? [[50, 1], [100, 0]] : []), ...(again ? [[140, 1]] : [])]);
  const wR = clean([[0, 0], ...(pulseR ? [[50, 1], [100 + offset, 0]] : [])]);
  const P = [[0, 1]], Q = [[0, 0]], gates = [
    { w: P, d: dP, v: 1, pend: null, fn: t => GATE.NOR([valueAt(wS, t), gates[1].v]) },
    { w: Q, d: dQ, v: 0, pend: null, fn: t => GATE.NOR([valueAt(wR, t), gates[0].v]) }];
  const inputs = [...wS, ...wR].map(p => p[0]).filter(t => t > 0);
  let t = 0;
  for (let guard = 0; guard < 400; guard++) {
    for (const g of gates) { // a gate ignores an input change that is undone before its delay has passed
      const want = g.fn(t);
      if (want === g.v) g.pend = null; else if (g.pend === null) g.pend = t + g.d;
    }
    const next = Math.min(...inputs.filter(x => x > t), ...gates.map(g => g.pend ?? Infinity));
    if (next > end) break;
    t = next;
    for (const g of gates) if (g.pend === t) { g.v = 1 - g.v; g.pend = null; g.w.push([t, g.v]); }
  }
  const settled = gates.every(g => g.pend === null), changes = Q.filter(p => p[0] > 100).length;
  return { waves: { S: wS, R: wR, P, Q }, settled, P: gates[0].v, Q: gates[1].v, complement: gates[0].v !== gates[1].v, changes, end };
}
export const latchNext = (S, R, Q) => (1 - R) & (S | Q); // eq. 11-3

// ---------- 8. Accumulator: section 12.1, page 379; Problem 12.1, page 402 ----------
export function accumulator({ Y, start, Ad, clear, edge, n = 6 }) {
  const mod = 2 ** n, steps = [{ X: start, carry: 0 }];
  let X = start;
  const before = []; // value in the register just before each edge
  for (let k = 1; k <= Ad.length; k++) {
    if (clear === k) X = 0; // ClrN acts at once, without the clock
    before.push(X);
    const total = X + Y, carry = Ad[k - 1] && total >= mod ? 1 : 0;
    if (Ad[k - 1]) X = total % mod;
    steps.push({ X, carry });
  }
  const now = steps[edge], upcoming = edge < Ad.length ? before[edge] : now.X;
  const carries = [0];
  for (let i = 0; i < n; i++) carries.push(bit(upcoming, i) + bit(Y, i) + carries[i] >= 2 ? 1 : 0);
  return { steps, before, X: now.X, upcoming, sum: (upcoming + Y) % mod, carries, final: X, target: 3 * Y, fits: 3 * Y < mod, right: X === 3 * Y, lost: steps.reduce((s, x) => s + x.carry, 0), adds: Ad.filter(Boolean).length };
}

// ---------- 9. Counter: sections 12.4 and 12.5; Problems 12.7 and 12.8, page 403 ----------
export const COUNT_ORDER = [1, 3, 2, 6, 7, 5, 4];
const inv = x => 1 - x;
// Input equations from the answers on page 756, for flip-flops C, B and A.
export const COUNTER_INPUTS = {
  D: (C, B, A) => ({ C: [(C & A) | (B & inv(A))], B: [inv(C) | (B & inv(A))], A: [(inv(B) & inv(A)) | (C & B) | (inv(C) & inv(B))] }),
  T: (C, B, A) => ({ C: [(inv(B) & inv(A)) | (inv(C) & inv(A))], B: [(inv(C) & inv(B)) | (C & B & A)], A: [(C & inv(B)) | (C & inv(A)) | (inv(C) & B & A)] }),
  JK: (C, B, A) => ({ C: [inv(A), inv(B) & inv(A)], B: [inv(C), C & A], A: [C, (C & inv(B)) | (inv(C) & B)] }),
  SR: (C, B, A) => ({ C: [B & inv(A), inv(B) & inv(A)], B: [inv(C), C & A], A: [C & inv(A), (C & inv(B) & A) | (inv(C) & B)] }),
};
// Characteristic equations, page 358.
export const FLIPFLOP = {
  D: (q, [d]) => d, T: (q, [t]) => t ^ q, JK: (q, [j, k]) => (j & inv(q)) | (inv(k) & q), SR: (q, [s, r]) => s | (inv(r) & q),
};
export function counterStep(type, state) {
  const q = { C: bit(state, 2), B: bit(state, 1), A: bit(state, 0) }, inputs = COUNTER_INPUTS[type](q.C, q.B, q.A);
  const n = k => FLIPFLOP[type](q[k], inputs[k]);
  return { q, inputs, next: n('C') * 4 + n('B') * 2 + n('A') };
}
export function counter({ type, start, edge, edges = 10 }) {
  const states = [start];
  for (let i = 0; i < edges; i++) states.push(counterStep(type, states[i]).next);
  const state = states[edge], step = counterStep(type, state);
  return { states, state, ...step, fromZero: counterStep(type, 0).next, period: COUNT_ORDER.length, flips: ones(state ^ step.next) };
}

// ---------- 10. Sequence detector: section 14.1, pages 457 to 463 ----------
export const MACHINES = {
  mealy: { next: [[0, 1], [2, 1], [0, 1]], out: (s, x) => (s === 2 && x ? 1 : 0), code: ['00', '01', '10'] },
  moore: { next: [[0, 1], [2, 1], [0, 3], [2, 1]], out: s => (s === 3 ? 1 : 0), code: ['00', '01', '11', '10'] },
};
export function detector({ machine, overlap, bits, slot }) {
  const m = MACHINES[machine], states = [0], Z = [], after = [];
  const next = (s, x) => {
    if (!overlap && machine === 'mealy' && s === 2 && x) return 0; // the last 1 is not reused
    if (!overlap && machine === 'moore' && s === 3 && !x) return 0;
    return m.next[s][x];
  };
  bits.forEach((x, i) => { Z.push(m.out(states[i], x)); states.push(next(states[i], x)); after.push(m.out(states[i + 1], 0)); });
  const s = states[slot], x = bits[slot];
  return { states, Z, after, state: s, x, next: next(s, x), z: Z[slot], hits: (machine === 'mealy' ? Z : after).filter(Boolean).length, code: m.code, count: m.code.length, edges: m.next.map((r, i) => r.map((_, v) => next(i, v))), out: m.out };
}
