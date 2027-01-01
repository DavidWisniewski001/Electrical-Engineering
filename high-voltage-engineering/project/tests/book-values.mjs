// Compares the model with the numbers printed in the book, then sweeps every input. Run: node tests/book-values.mjs
import { MODELS as M, defaults, impulseTimes, impulseResistors, airFit } from '../src/model.mjs';
let pass = 0, fail = 0, differ = 0;
const near = (what, got, want, tol) => { const ok = Math.abs(got - want) <= tol; ok ? pass++ : fail++; console.log(`${ok ? 'ok  ' : 'FAIL'} ${what}: ${+got.toPrecision(5)} (book ${want} ± ${tol})`); };
const is = (what, ok) => { ok ? pass++ : fail++; if (!ok) console.log('FAIL ' + what); else console.log('ok   ' + what); };
/** A place where the book disagrees with its own equation. We assert the correct value and print both. */
const differs = (what, got, correct, tol, book) => { const ok = Math.abs(got - correct) <= tol; ok ? differ++ : fail++; console.log(`${ok ? 'DIFF' : 'FAIL'} ${what}: model ${+got.toPrecision(5)}, book prints ${book}`); };
const run = (id, o = {}) => M[id].run({ ...defaults(id), ...o });

console.log('\n1. Cascade, page 19');
differs('optimum stages with the printed 7 µF', run('cascade').nopt, Math.sqrt(700), 1e-6, 10);
near('optimum stages with 1 µF', run('cascade', { C: 1 }).nopt, 10, 0.5);
near('output at the optimum, share of 2nVmax, %', run('cascade', { C: 1 }).share, 66.7, 0.5);

console.log('\n2. Resonant set, page 47');
const r = run('resonant');
near('weight per kVA, kg', 300 / r.kVA, 0.25, 0.005); near('current at rated load, A', r.I, 6, 0.05); near('frequency at rated load, Hz', r.f, 100, 0.5);
near('Vt/Vn at Ct = 4 Cn, figure 2.21', run('resonant', { Ct: 4 * r.Cn }).Vt / 200, 0.5, 0.005); near('f/fn at Ct = 4 Cn, figure 2.21', run('resonant', { Ct: 4 * r.Cn }).f / 100, 0.5, 0.005);

console.log('\n3. Impulse generator, table on page 58');
for (const [T1, T2, a, b] of [[1.2, 5, 3.48, 0.80], [1.2, 50, 68.2, 0.405], [1.2, 200, 284, 0.381], [250, 2500, 2877, 104]]) { const t = impulseTimes(a, b); near(`T1 of ${T1}/${T2}`, t.T1, T1, T1 * 0.005); near(`T2 of ${T1}/${T2}`, t.T2, T2, T2 * 0.005); }
{ const t = impulseTimes(3155, 62.5); near('Tp of 250/2500', t.tp, 250, 1); near('T2 of 250/2500, from the true origin', t.T2actual, 2500, 5); }
const R = impulseResistors(68.2, 0.405, 10, 1); near('R1 from eqn (2.38) against the lesson start value', R.R1, 446, 1); near('R2 from eqn (2.39) against the lesson start value', R.R2, 6200, 10);
near('time constant 1/a1', run('impulse').tau1, 68.2, 0.2); near('time constant 1/a2', run('impulse').tau2, 0.405, 0.002);
near('efficiency at C2/C1 = 0.1, read from figure 2.27, %', run('impulse').eta, 88, 2);

console.log('\n4. Crest voltmeter, page 115');
const c = run('crest');
near('discharge error, %', c.ed, 1, 0.05); near('recharge error, %', c.er, 0.5, 0.05); near('potential error, %', c.ep, 0.5, 0.005); near('divider error, %', c.efd, 2.25, 0.01); near('sum, %', c.total, 4.25, 0.05);
near('discharge error at 150 Hz, page 114, %', run('crest', { f: 150 }).ed, 0.33, 0.01); near('discharge error at 300 Hz, page 114, %', run('crest', { f: 300 }).ed, 0.17, 0.005);

console.log('\n5. Coaxial busbar, pages 211 to 214');
near('efficiency at r2/r1 = e, %', run('busbar', { r1: 31 / Math.E }).eta, 58, 0.5);
for (const [p, v] of [[1, 105], [1.5, 155], [2, 205], [2.5, 247]]) near(`peak of figure 4.6 at ${p} bar, kV (read from the figure)`, run('busbar', { p }).Vopt, v, v * 0.05);
near('sphere for 1 MV r.m.s. at 15 kV/cm, m', 2 * 1000 * Math.SQRT2 / 15 / 100, 1.9, 0.05); near('sphere for 1 MV r.m.s. at 12 kV/cm, m', 2 * 1000 * Math.SQRT2 / 12 / 100, 2.4, 0.05);

console.log('\n6. Paschen, pages 332 to 338');
near('minimum voltage for air, V', run('paschen').Vmin, 325, 0.5);
differs('pd at the minimum, torr cm (Table 5.12 is measured)', run('paschen').pdmin, Math.E / 12 * Math.log(51), 1e-9, 0.55);
near('fitted formula at 1 cm against the measured 31.6 kV of Table 5.10', run('paschen').Vfit, 31.6, 0.5);
differs('Townsend formula at 1 cm and 760 torr, kV', run('paschen').Vb, 35.8, 0.1, '31.6 measured');
near('square root of 45.16', Math.sqrt(45.16), 6.72, 0.005);

console.log('\n7. Void, pages 228, 229, 382');
{ const f = (x, e) => e / (x * (e - 1) + 1); near('E1/(V/d) for a very thin layer, ratio 4', f(0, 4), 4, 1e-9); const o = run('cavity', { er: 4, t: 0.1, Va: 10 }); near('model field ratio void/solid equals er', o.Ecav / o.Es, 4, 1e-6); near('model against eqn (4.30)', o.Ecav, 1 * f(0.01, 4), 1e-6); }
near('eqn (6.10) by hand, kV', run('cavity').Vi, airFit(0.1) * (1 + 9 / 2.3), 1e-9);

console.log('\n8. Oil, figure 6.15');
near('strength at 20 angstrom, kV/mm (read)', run('oil', { dia: 20 }).Ec, 100, 5); near('strength at 92 angstrom, kV/mm (read)', run('oil', { dia: 92 }).Ec, 10, 0.5); near('strength at 50 angstrom, kV/mm (read)', run('oil').Ec, 25, 1.5);

console.log('\n9. Schering bridge, page 414');
{ const o = run('bridge'); near('tan delta read from C4', o.tread, 0.005, 1e-6); near('capacitance read from R3, pF', o.Cread, 1000, 0.5); is('balanced at the start', o.balanced); near('loss is V²ωC tanδ, W', o.P, 1e10 * 100 * Math.PI * 1e-9 * 0.005, 0.01);
  for (const tan of [0.0005, 0.005, 0.05]) for (const Cx of [200, 1000, 5000]) { const n = M.bridge.need({ tan, Cx }); is(`eqns (7.31) and (7.33) balance the full bridge at tan ${tan}, ${Cx} pF`, run('bridge', { tan, Cx, ...n }).balanced); } }
{ const t = 0.3, w = 1, Cs = 1, Rs = t; const Cp = Cs / (1 + t * t), Y = [Rs / (Rs * Rs + 1), 1 / (Rs * Rs + 1)]; near('eqn (7.35)', Cp, Y[1], 1e-12); differs('parallel resistance for tan 0.3, eqn (7.36)', Rs * (1 + 1 / (t * t)), 1 / Y[0], 1e-9, +(Rs * (1 + 1 / (1 + t * t))).toPrecision(4)); }

console.log('\n10. Arrester, pages 482, 494, 501, 502');
near('ZnO voltage rise over five decades of current, %', run('arrester').rise, 56, 1); near('V10/V50 with sigma 3 %', 1 - 1.3 * 0.03, 0.96, 0.005);

console.log('\nSweep of every input');
let states = 0, bad = 0;
const badVal = (id, s, k, v) => { bad++; if (bad < 20) console.log('BAD', id, JSON.stringify(s), k, v); };
const impossible = {
  cascade: o => o.V0 < 0 || o.V0 > o.V00 || o.drop < 0, resonant: o => o.f <= 0 || o.Vt > 200, impulse: o => o.eta <= 0 || o.eta >= 100 || o.T1 <= 0 || o.T2 <= o.T1 || o.tau2 >= o.tau1,
  crest: o => o.total <= 0 || (o.valid && (o.Vm <= 0 || o.Vm > o.V2)), busbar: o => o.Emax <= 0 || o.eta <= 0 || o.eta > 100 || o.Vb > o.Vopt * 1.000001, paschen: o => o.Vb !== null && o.Vb * 1e3 < o.Vmin * 0.999999,
  cavity: o => o.count < 0 || (o.active !== o.count > 0) || (o.qm !== null && o.qm > o.q), oil: o => o.Ec <= 0 || (o.crowd !== null && o.crowd < 1), bridge: o => o.P <= 0 || o.tread <= 0, arrester: o => o.pf < 0 || o.pf > 100 || o.Vres <= 0,
};
for (const id of Object.keys(M)) {
  const m = M[id], d = defaults(id), seen = new Set();
  const vals = i => i.options ?? [0, 0.1, 0.25, 0.5, 0.75, 0.9, 1].map(q => { const v = i.log ? i.min * (i.max / i.min) ** q : i.min + (i.max - i.min) * q; return i.step ? +(Math.round(v / i.step) * i.step).toFixed(6) : v; });
  const combos = m.inputs.reduce((a, i) => a.flatMap(s => vals(i).map(v => ({ ...s, [i.key]: v }))), [{}]);
  for (const s of combos) {
    states++; const o = m.run(s); seen.add(m.status(o));
    for (const [k, v] of Object.entries(o)) if (typeof v === 'number' && !Number.isFinite(v)) badVal(id, s, k, v);
    if (impossible[id](o)) badVal(id, s, 'impossible', JSON.stringify(o));
  }
  for (const i of m.inputs) for (const v of vals(i)) { const p = m.plot({ ...d, [i.key]: v }, d); for (const q of p.series) for (const [x, y] of q.pts) if (!Number.isFinite(x) || !Number.isFinite(y)) badVal(id, i.key, 'plot ' + q.key, y); }
  console.log(`  ${id}: ${combos.length} states, statuses seen: ${[...seen].join(', ')}`);
}
bad ? fail++ : pass++;
console.log(`\n${states} states swept, ${bad} bad.`);
console.log(`${pass} checks passed, ${fail} failed, ${differ} places where the book differs and the correct value is kept.`);
process.exit(fail ? 1 : 0);
