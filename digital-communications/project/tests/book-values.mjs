// Checks the models against the numbers the book prints, then against exact formulas and
// simulation where it prints none, then sweeps every input. Run: node tests/book-values.mjs
import * as m from '../src/model.mjs';
import { FIGURES } from '../src/figures.js';
import { STRINGS } from '../src/strings.js';
import { PROBLEMS, fmt, plotSvg } from '../src/app.js';

let passed = 0, failed = 0;
const near = (name, got, want, tolerance) => { const ok = Math.abs(got - want) <= tolerance; ok ? passed++ : failed++; console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}: ${typeof got === 'number' ? Number(got.toPrecision(7)) : got} (expected ${want})`); };
const truth = (name, ok) => { ok ? passed++ : failed++; console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}`); };
const between = (f, a, b, n = 20000) => { let s = 0; const h = (b - a) / n; for (let i = 0; i < n; i++) s += f(a + (i + 0.5) * h); return s * h; };

console.log('\nPrinted in the book');
{
  const r = m.sampling({ fs: 8, duty: 0.1, tone: 3 });
  near('p. 69 lowest clean rate 2B, kHz', r.minimumRate, 8, 0); near('p. 73 output scale', r.gain, 0.1, 1e-12); truth('p. 73 no distortion at 8 kHz', r.aliasPercent < 1e-9 && r.clean);
  for (const a of [0.01, 0.25, 0.5, 0.75, 1]) near(`p. 216 amplitude at half the symbol rate is -6 dB, roll-off ${a}`, m.raisedCosineSpectrum(0.5, a), 0.5, 1e-9);
  near('p. 256 16-QAM energy per bit', m.qam({ ebn0: 10, gain: 1, order: 16 }).Eb, 2.5, 1e-12); near('p. 263 noise setting at 10 dB', m.qam({ ebn0: 10, gain: 1, order: 16 }).sampleVariance, 12.5, 1e-9);
  near('p. 265 error rate about 1/4 at ten times the size', m.qam({ ebn0: 100, gain: 10, order: 16 }).ber, 0.25, 1e-3);
  truth('p. 272 one 1 gives 110111', m.encode([1, 0, 0]).join('') === '110111');
  const book = [1, 1, ...Array(12).fill(0)]; truth('p. 277-280 the first two bits flipped: every message recovered', [...Array(32).keys()].every((n) => m.coding({ message: [0, 1, 2, 3, 4].map((i) => (n >> i) & 1), errors: book }).wrongBits === 0));
  for (const d of [0, 10, 20]) near(`p. 292 eq. 25.6 added up equals eq. 25.7, ${d} dB`, between((c) => m.Q(Math.sqrt(2 * m.fromDb(d) * c)) * Math.exp(-c), 0, 40, 200000), m.fadingBer(m.fromDb(d)), 1e-5);
  const s = [1, 3, 5].map((L) => m.combinedBer('sdc', 1, L)); truth('p. 297 strongest-only is slightly worse at low power as L grows', s[0] < s[1] && s[1] < s[2]);
  const o = (guard, ebn0 = 18) => m.ofdm({ guard, delay: 12.5, carriers: 16, ebn0 });
  near('p. 322 guard 1/8 same as 1/2', o(12.5).ber, o(50).ber, 1e-12); truth('p. 322 error rate rises for 1/32, 1/64, 0', o(12.5).ber < o(3.125).ber && o(3.125).ber < o(1.5625).ber && o(1.5625).ber < o(0).ber); truth('p. 322 errors remain without noise', o(3.125).floor > 1e-3);
}
console.log('\nNot printed: checked against exact formulas');
{
  near('Q(1)', m.Q(1), 0.15865525393, 1e-9); near('Q(3)', m.Q(3), 0.00134989803, 1e-9); near('Q(6) relative', m.Q(6) / 9.8658764e-10, 1, 1e-5);
  const c = (a1, a2, variance) => m.detection({ a1, a2, variance, p1: 0.5, rule: 'middle' }).ber;
  for (const [i, x] of [[1, [8, -8, 4]], [2, [2, -2, 0.25]], [4, [4, 0, 0.25]], [5, [10, -6, 4]]]) near(`1.E case ${i}`, c(...x), 3.1671242e-5, 1e-10);
  near('1.E case 3', c(1, -1, 0.5), 0.0786496, 1e-6);
  const d = m.detection({ a1: 1, a2: -1, variance: 1.5, p1: 0.1, rule: 'best' }); let low = 1; for (let t = -5; t < 6; t += 0.001) low = Math.min(low, d.errorAt(t)); near('2.D best threshold beats a search', d.ber, low, 1e-7);
  near('2.E 20 dB point really is -20 dB', m.raisedCosineSpectrum(m.pulseShaping({ rolloff: 0.25, offset: 0, levels: 2 }).twentyDb, 0.25), 0.1, 1e-9);
  near('4.C at 45° QPSK, high power', m.qpskBer(m.fromDb(30), Math.PI / 4), 0.25, 1e-9); near('5.C BPSK loss at 45°, dB', m.maxBpskLoss(45), 3.0103, 1e-4);
  const g = 10, q = (k) => m.Q(k * Math.sqrt(4 * g / 5)); near('16-QAM exact formula, 10 dB', m.qam({ ebn0: 10, gain: 1, order: 16 }).ber, (3 * q(1) + 2 * q(3) - q(5)) / 4, 1e-12);
  near('free distance', m.freeDistance(), 5, 0);
  let bad = 0, ruleBad = 0, n = 0; for (let w = 0; w < 32; w++) for (let i = 0; i < 14; i++) for (let j = i; j < 14; j++) { const errors = Array(14).fill(0); errors[i] = 1; errors[j] = 1; const r = m.coding({ message: [0, 1, 2, 3, 4].map((b) => (w >> b) & 1), errors }); n++; if (r.wrongBits) bad++; if (r.bookWrongBits) ruleBad++; }
  near('one or two flips tried', n, 3360, 0); near('  wrong when the end state is known', bad, 0, 0); near('  wrong with the rule on page 280', ruleBad, 96, 0);
  // Two equal paths combined by strength: gain has a gamma distribution.
  near('MRC, L = 3, 9 dB, by adding up', between((x) => m.Q(Math.sqrt(2 * m.fromDb(9) / 3 * x)) * x * x / 2 * Math.exp(-x), 0, 60, 100000), m.combinedBer('mrc', m.fromDb(9), 3), 1e-7);
  near('SDC, L = 3, 9 dB, by adding up', between((x) => m.Q(Math.sqrt(2 * m.fromDb(9) / 3 * x)) * 3 * (1 - Math.exp(-x)) ** 2 * Math.exp(-x), 0, 60, 100000), m.combinedBer('sdc', m.fromDb(9), 3), 1e-7);
  { const x = m.fromDb(9) / 2, e = 0.5 * (1 - Math.sqrt(x * (x + 2)) / (x + 1)); near('EGC, L = 2, closed form (relative)', m.combinedBer('egc', m.fromDb(9), 2) / e, 1, 2e-3); }
}
console.log('\nNot printed: checked by simulation with fixed random numbers');
{
  const rnd = m.randomSource(5), N = 400000, sim = (f) => { let e = 0; for (let i = 0; i < N; i++) e += f(); return e / N; };
  const S = Math.sqrt(1.5); near('2.A', sim(() => { const b = rnd.uniform() < 0.5; return ((b ? 1 : -1) + S * rnd.normal() > 0) !== b ? 1 : 0; }), 0.2071, 0.003);
  const f = m.matchedFilter({ ebn0: 4, rolloff: 0.5, offset: 4, filter: 'matched' }), taps = []; for (let k = -6; k <= 6; k++) if (k) taps.push(m.filteredPulse(4 - 16 * k, 0.5));
  near('4.C, 4 samples late, roll-off 0.5', sim(() => { let v = f.own + f.sigma * rnd.normal(); for (const t of taps) v += rnd.uniform() < 0.5 ? t : -t; return v < 0 ? 1 : 0; }), f.ber, 0.0012);
  near('Rayleigh fading, 10 dB', sim(() => { const c = (rnd.normal() ** 2 + rnd.normal() ** 2) / 2; return Math.sqrt(c) + rnd.normal() * Math.sqrt(1 / 20) < 0 ? 1 : 0; }), m.fadingBer(10), 0.0009);
  near('Equal weights, L = 3, 9 dB', sim(() => { let v = 0; for (let k = 0; k < 3; k++) v += Math.sqrt((rnd.normal() ** 2 + rnd.normal() ** 2) / 2) / 3; return v + rnd.normal() * Math.sqrt(1 / (2 * m.fromDb(9))) < 0 ? 1 : 0; }), m.combinedBer('egc', m.fromDb(9), 3), 0.0004);
}
console.log('\nEvery input over its range');
{
  let states = 0; const faults = new Set();
  const wrong = (v, path) => { if (typeof v === 'number') { if (!Number.isFinite(v) && !/history|metric/i.test(path)) faults.add(path); } else if (Array.isArray(v)) v.forEach((x) => wrong(x, `${path}[]`)); else if (v && typeof v === 'object') for (const [k, x] of Object.entries(v)) wrong(x, `${path}.${k}`); };
  for (const p of PROBLEMS) {
    const t = STRINGS.problems[p.id], slow = p.id === 'ofdm', list = [p.start, ...Object.values(p.presets).map((x) => ({ ...p.start, ...x }))];
    const options = p.controls.map((c) => c.kind === 'slider' ? [c.key, Array.from({ length: slow ? 5 : 7 }, (_, i) => Number((c.min + Math.round((c.max - c.min) * i / (slow ? 4 : 6) / c.step) * c.step).toFixed(6)))] : c.kind === 'choice' ? [c.key, Object.keys(t.choices[c.key]).map((v) => (['levels', 'order', 'carriers'].includes(c.key) ? Number(v) : v))] : c.kind === 'next' ? [c.key, [0, 1, 7]] : [c.key, c.key === 'message' ? [[0, 0, 0, 0, 0], [1, 1, 1, 1, 1], [0, 1, 0, 0, 1]] : [Array(14).fill(1), Array(14).fill(0), [0, 0, 0, 0, 0, 1, 1, 1, 1, 0, 0, 0, 0, 0]]]);
    const all = options.reduce((acc, [k, values]) => acc.flatMap((s) => values.map((v) => ({ ...s, [k]: v }))), [{}]); list.push(...all);
    // Each slider alone, at every step it can stop on.
    for (const c of p.controls) if (c.kind === 'slider') for (let v = c.min; v <= c.max + 1e-9; v += slow ? Math.max(c.step, (c.max - c.min) / 40) : c.step) list.push({ ...p.start, [c.key]: Number(v.toFixed(6)) });
    const drawEvery = Math.ceil(list.length / 60);
    list.forEach((s, i) => {
      const r = p.run(s); states++; wrong(r, p.id);
      for (const k of ['ber', 'average', 'steady', 'now', 'missed', 'falseOne', 'symbolError', 'single', 'floor']) if (typeof r[k] === 'number' && (r[k] < 0 || r[k] > 1)) faults.add(`${p.id}.${k} outside 0..1`);
      const text = t.steps(s, r, fmt).join(' ') + Object.entries(p.outputs).map(([k, f]) => f(r[k])).join(' '); if (/NaN|undefined|Infinity/.test(text)) faults.add(`${p.id} text`);
      if (i % drawEvery === 0) {
        const f = FIGURES[p.id](p.id === 'diversity' ? { ...s, same: s.same === 'true' } : s, t.words); if (/NaN|undefined|Infinity/.test(f.svg + JSON.stringify(f.labels)) || f.labels.some((l) => !Number.isFinite(l.x + l.y) || l.x < 0 || l.x > 100 || l.y < 0 || l.y > 100)) faults.add(`${p.id} figure`);
        if (p.plots) for (const q of p.plots(s, r, t.plot)) if (/NaN|undefined|Infinity/.test(plotSvg({ ...q, key: 0 }, 420))) faults.add(`${p.id} plot`);
      }
    });
  }
  truth(`${states} settings: no NaN, infinity, rate outside 0 to 1, or label outside its figure${faults.size ? ': ' + [...faults].join('; ') : ''}`, faults.size === 0);
}
console.log(`\n${passed} passed, ${failed} failed`); process.exitCode = failed ? 1 : 0;
