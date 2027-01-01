// Compares the model with the answers printed in the book, then sweeps every control. Run: node tests/book-values.mjs
import * as M from '../src/model.mjs';
import { DEF, F, defaults } from '../src/app.js';
import { S, ORDER } from '../src/strings.js';
import { compose } from '../src/figures.js';
let ok = 0, bad = 0; const worst = {};
const check = (pass, msg) => { pass ? ok++ : (bad++, console.log('FAIL ' + msg)); };
/** tol is the tolerance in the unit of the value: half to one unit in the last printed digit, unless a reason is given. */
const near = (name, got, want, tol) => { const g = name.split(':')[0]; worst[g] = Math.max(worst[g] || 0, Math.abs(got - want) / Math.max(Math.abs(want), 1e-12)); check(Math.abs(got - want) <= tol, `${name}: model ${got}, book ${want}, allowed ${tol}`); };
const differs = (name, got, want, note) => { console.log(`KNOWN DIFFERENCE ${name}: model ${+got.toPrecision(4)}, book ${want}. ${note}`); };

/* ---------- printed answers ---------- */
const T310 = [4.734, 3.689, 2.809, 2.110, 1.577, 1.180, .888, .673, .515, .398, .311];
T310.forEach((v, i) => near('Table 3.10 with the listing’s 0.00336', M.thermistor({ T: 300 + 10 * i, B: 4000, RS: 25e3, VS: 10 }, .00336).V, v, .0011));
differs('Example 3.4 at 300 K, V', M.thermistor({ T: 300, B: 4000, RS: 25e3, VS: 10 }).V, 4.734, 'The listing rounds 1/298 to 0.00336.');
[.5476, .5250, .5023, .4796, .4568, .4339, .4110, .3881, .3651, .3421, .3190].forEach((v, i) => near('Table 6.2', M.diodeTemp({ TC: 10 * i, VS: 5, R3: 5e4 }).V, v, 1.01e-4));
{ const b = t => M.diodeTemp({ TC: t, VS: 5, R3: 5e4 }, 'book').V; differs('Equation 6.6, slope in mV per °C', (b(100) - b(0)) * 10, -2.3, 'The 7.2% per degree law does not reproduce the book’s own table.'); }
{ const c = M.charger({ Vm: 16, VB: 12, R: 50 }); differs('Example 6.3 peak, mA', c.peak * 1e3, 63.27, 'The book samples every 0.5 ms.'); differs('Example 6.3 average, mA', c.avg * 1e3, 8.670, 'Same cause.'); differs('Example 6.3 charge, µC', c.charge50 * 1e6, 437.8, 'Same cause.');
  const at = ms => 1e3 * M.seriesDiode(16 * Math.sin(2 * Math.PI * 60 * ms / 1e3) - 12, 52, 1e-13);
  for (const [ms, a] of [[3, 33.85], [4, 61.48], [5, 47.23], [6, 2.06]]) differs(`Table 6.3 at ${ms} ms, mA`, at(ms), a, 'The book’s samples come from a coarse time step.'); }
{ const r = M.rectifier({ RL: 1e4, C: 1e-4 }); differs('Example 6.4 average at 10 kΩ, V', r.avg, 16.08, 'Read from figure 6.10.'); differs('Example 6.4 ripple at 10 kΩ, V rms', r.rms, .108, 'Read from figure 6.10. The book’s run skips some mains peaks.');
  near('Table 6.4 droop rate, V in 5 ms', r.avg / 1e4 / 1e-4 * .005, .08, .005); }
[[1, 12.181], [6, 12.311], [11, 12.321], [16, 12.325], [21, 12.327], [26, 12.328], [31, 12.329], [36, 12.329], [41, 12.330], [46, 12.330], [51, 12.331]].forEach(([k, v]) => near('Table 6.7', M.zener({ VS: 18, RS: 400, RL: k * 1e3 }).V, v, 1e-3));
{ const o = Vin => M.inverting({ Vin, R1: 1e3, R2: 5e3, VCC: 15 }); near('Example 7.1 gain', o(1).gain, -4.99949, 6e-4); near('Example 7.1 clean input range', o(1).vinMax, 2.9223, 5e-4);
  for (const [i, v] of [[-14, 14.61], [-5, 14.61], [-3, 14.60], [-1, 5.0], [1, -4.999], [3, -14.60], [5, -14.61], [14, -14.61]]) near('Table 7.1', o(i).Vo, v, .0101);
  differs('Example 7.1 gain with the text’s R1 = 2 kΩ', M.inverting({ Vin: 1, R1: 2e3, R2: 5e3, VCC: 15 }).gain, -4.9995, 'The listing uses 1 kΩ.'); }
{ const db = f => 20 * Math.log10(M.closedGain(f, 10)); // two model constants were fitted to the rows at 1e5 and 1e6
  for (const [f, v] of [[1e4, 19.96], [3.981e4, 19.42], [3.981e5, 7.931], [1e6, -.962], [3.981e6, -19.97], [1e7, -35.41], [3.981e7, -59.34]]) near('Table 7.2 to 40 MHz, dB', db(f), v, .03);
  near('Table 7.2 at 100 MHz, dB', db(1e8), -75.55, .3);
  const r = M.noninverting({ R1: 1e3, R2: 9e3, f: 1e4 }); differs('Example 7.2 3 dB frequency, kHz', r.f3 / 1e3, 100, 'The book gives the nearest sweep point.'); differs('Example 7.2 unity gain, kHz', r.funity / 1e3, 1000, 'The book gives the nearest sweep point.'); }
[[2.5, 2.555e-5], [3, 2.183e-4], [3.5, 6.001e-4], [4, 1.171e-3], [4.5, 1.931e-3], [5, 2.879e-3]].forEach(([g, i]) => { let id = 0; id = M.drainCurrent(g, 5); near('Table 8.3', id, i, i * .003); });
[[5, 3.576], [6, 3.094], [7, 2.731], [8, 2.447], [9, 2.218], [10, 2.030]].forEach(([k, i]) => near('Table 8.6', M.mosBias({ VDD: 10, RS: k * 1e3, RD: 8e3, VT: 2.24 }).ID * 1e4, i, 1.1e-3));
[[.4996, 1.999], [1.05, 2.005], [5, 2.044], [10, 2.094]].forEach(([v, i]) => near('Table 8.2, 2 µA row', M.outputCurve(2e-6, v) * 1e4, i, 1.1e-3));
{ const q = { VCC: 10, RB1: 4e4, RB2: 1e4, RE: 1e3, RC: 6e3, bf: 100 }, ic = o => M.bjtBias({ ...q, ...o }).IC;
  [[100, 1.257], [125, 1.278], [150, 1.292]].forEach(([bf, i]) => near('Example 8.3 collector current, mA', ic({ bf }) * 1e3, i, 6e-4));
  for (const [k, want] of [['RB1', -3.632e-8], ['RB2', 1.363e-7], ['RE', -1.139e-6], ['RC', -7.796e-10], ['VCC', 1.8e-4], ['bf', 1.012e-6]]) { const h = q[k] * 1e-3; near('Example 8.3 sensitivities', (ic({ [k]: q[k] + h }) - ic({ [k]: q[k] - h })) / 2 / h, want, Math.abs(want) * .005); } }
[[5.430, 5.169], [5.208, 10.01], [5.004, 14.45], [4.817, 18.52], [4.644, 22.28], [4.484, 25.76], [4.336, 28.98], [4.198, 31.97], [4.070, 34.77], [3.950, 37.38]].forEach(([i, g], k) => { const a = M.ceAmp({ RF: (k + 1) * 1e3, RL: 1e4, RC: 5e3, f: 1e3 }); near('Table 8.12 input current, µA', a.Iin * 1e3, i, 1.1e-3); near('Table 8.12 output, mV', a.gain, g, .011); });

/* ---------- claims made in the lesson’s own words ---------- */
const claim = (name, got, lo, hi) => check(got >= lo && got <= hi, `claim ${name}: ${got} outside ${lo} to ${hi}`);
claim('thermistor best near 350 K with 3.3 kΩ', Math.max(...[3300, 25e3, 25e4].map((RS, i) => i ? -M.thermistor({ T: 350, B: 4000, RS, VS: 10 }).slope : 0)) / -M.thermistor({ T: 350, B: 4000, RS: 3300, VS: 10 }).slope, 0, .9);
claim('ten times the current, mV', 1e3 * M.VT27 * Math.log(10), 58, 61);
claim('saturation current growth per degree', M.isAt(1, 298.15) / M.isAt(1, 297.15), 1.165, 1.175);
claim('conduction angle', M.charger({ Vm: 16, VB: 12, R: 50 }).angle, 75.5, 76.5);
claim('added charger question', 180 - 2 * Math.asin(12 / 18) * 180 / Math.PI, 96.3, 96.5);
claim('ripple with 1 kΩ against 10 kΩ', M.rectifier({ RL: 1e3, C: 1e-4 }).pp / M.rectifier({ RL: 1e4, C: 1e-4 }).pp, 7, 10);
claim('ripple with two diodes', M.rectifier({ RL: 1e4, C: 1e-4, full: false }).pp / M.rectifier({ RL: 1e4, C: 1e-4 }).pp, 1.9, 2.2);
claim('zener slope at 1 kΩ', M.zener({ VS: 18, RS: 400, RL: 1e3 }).rz, 19, 20.4); claim('zener slope at 51 kΩ', M.zener({ VS: 18, RS: 400, RL: 51e3 }).rz, 10.6, 11.4);
claim('gain 100 bandwidth, Hz', M.noninverting({ R1: 1e3, R2: 99e3, f: 1e3 }).f3, 9.8e3, 10.2e3);
{ let f = 1e4; while (M.closedGain(f, 10) ** 2 / 100 > Math.SQRT1_2) f += 100; claim('two stages of 10, Hz', f, 67.5e3, 68.5e3); }
claim('example 8.9 asked current, mA', 1e3 * M.icHand({ VCC: 10, RB1: 1e5, RB2: 1e5, RE: 1500, bf: 100 }, .63), 2.1, 2.25); claim('example 8.9 saturates', M.bjtBias({ VCC: 10, RB1: 1e5, RB2: 1e5, RE: 1500, RC: 8e3, bf: 100 }).VCE, 0, .2);
{ const g = (on, bf) => M.ceAmp({ RF: 5e3, RL: 1e4, RC: 5e3, f: 1e3, on, bf }).gain; claim('β doubled, no feedback', g(false, 200) / g(false, 100), 1.06, 1.075); claim('β doubled, feedback', g(true, 200) / g(true, 100), 1.018, 1.025); claim('gain without feedback', g(false, 100), 113.5, 114.5); }

/* ---------- laws that must hold in any state ---------- */
const eq0 = (name, a, b, rel = 1e-3) => check(Math.abs(a - b) <= rel * Math.max(Math.abs(a), Math.abs(b), 1e-12), `${name}: ${a} against ${b}`);
const laws = {
  thermistor: (p, r) => eq0('thermistor divider', r.I * (p.RS + r.RT), p.VS),
  diode: (p, r) => eq0('diode loop', r.V + r.I * r.Rth, r.Vth, 1e-6),
  charger: (p, r) => check(r.peak <= Math.max(0, p.Vm - p.VB) / p.R && r.avg <= r.peak, 'charger current bound'),
  rectifier: (p, r) => { let q = 0; for (let k = 0; k < 2 * r.per; k++) q += r.i[k]; eq0('rectifier charge balance ' + JSON.stringify(p), q / (2 * r.per), r.Iload, .01); check(r.hi < M.V_SEC && r.lo > -.01, 'rectifier output bound'); },
  zener: (p, r) => { eq0('zener currents', r.IS, r.IL + r.IZ, 1e-6); check(r.V <= p.VS && r.IZ >= 0, 'zener bounds'); },
  inverting: (p, r) => check(r.peak <= p.VCC && r.lost >= 0, 'op amp inside supplies'),
  noninverting: (p, r) => check(r.gain <= r.G * 1.3 && r.f3 > 0 && r.funity > 0, `op amp gain bound ${r.gain} ${r.G}`),
  mosfet: (p, r) => check(r.ID >= 0 && r.VDS >= 0 && r.VDS <= p.VDD, 'MOSFET bounds'),
  bjt: (p, r) => { check(r.VCE > 0 && r.VCE < 10 && r.IC > 0 && r.IC <= r.ICmax * 1.001, 'BJT bounds ' + JSON.stringify(p)); eq0('BJT collector loop', 10, r.IC * p.RC + r.VCE + r.IE * p.RE, 1e-4); },
  feedback: (p, r) => check(r.gain > 0 && (!p.on || r.gain <= p.RF / 150 * 1.3 + .5) && r.fL > 0 && r.Rin > 150, `feedback bounds ${JSON.stringify(p)} ${r.gain}`),
};
const finite = (o, path) => { for (const [k, v] of Object.entries(o)) { if (typeof v === 'number') { if (!Number.isFinite(v) && !(k === 'RLmin' || k === 'rz')) check(false, `${path}.${k} = ${v}`); else ok++; } else if (v && typeof v === 'object' && !ArrayBuffer.isView(v)) finite(v, path + '.' + k); else if (ArrayBuffer.isView(v)) check(v.every(Number.isFinite), `${path}.${k} has a bad sample`); } };
const word = { v: String, a: String, w: String, f: String, hz: String, ohm: String, volts: x => `${x} V`, short: String, kelvin: String, celsius: String }, clashes = new Set();
let states = 0, drawings = 0;
for (const id of ORDER) {
  const c = DEF[id].controls, keys = Object.keys(c), all = k => c[k].flag ? [true, false] : c[k].list, d = defaults(id);
  for (const k of keys) check(c[k].flag || c[k].list.includes(c[k].def), `${id}.${k}: the book value is not on the slider`);
  const run = (p, draw) => {
    const r = DEF[id].run(p); states++; finite(r, id); laws[id](p, r);
    const steps = S.problems[id].work(p, r, F); check(!/NaN|undefined|∞|null/.test(steps.join()), `${id} worked steps ${JSON.stringify(p)}: ${steps.join(' | ')}`);
    if (draw) { const x = compose(id, { p, r, t: { ...word, ...S.problems[id].fig }, up: () => '' }); drawings++; check(!x.cyclic, `${id}: drawing order has a cycle`); check(!/NaN|undefined|Infinity/.test(x.svg), `${id}: bad number in drawing ${JSON.stringify(p)}`); x.clashes.forEach(q => clashes.add(`${id}: ${q.join(' and ')}`));
      for (const s of DEF[id].plots(p, r)) check([...s.series.flat(), s.mark || [0, 0]].flat().every(Number.isFinite), `${id}: bad plot point`); }
  };
  const slow = id === 'rectifier' || id === 'feedback';
  for (const k of keys) all(k).forEach((x, i, l) => { if (!slow || i % 4 === 0 || i === l.length - 1) run({ ...d, [k]: x }, i % 9 === 0 || i === l.length - 1); });
  const ends = keys.map(k => c[k].flag ? [true, false] : [c[k].list[0], c[k].list[c[k].list.length >> 1], c[k].list[c[k].list.length - 1]]); // every corner, and the middles
  const corner = (i, p) => i === keys.length ? run(p, true) : ends[i].forEach(x => corner(i + 1, { ...p, [keys[i]]: x })); corner(0, {});
}
check(!clashes.size, 'parts overlap in space: ' + [...clashes].join('; '));
console.log('\nLargest relative difference from each set of printed answers:'); for (const [k, v] of Object.entries(worst)) console.log(`  ${k}: ${(v * 100).toFixed(3)}%`);
console.log(`\n${states} states swept, ${drawings} drawings checked. ${ok} checks passed, ${bad} failed.`); process.exit(bad ? 1 : 0);
