// Compares the model with the answers printed in the book, then sweeps every input.
import * as M from '../src/model.mjs';
const P = Object.fromEntries(M.PROBLEMS.map(p => [p.id, p]));
const run = (id, o = {}) => P[id].solve({ ...M.bookInputs(P[id]), ...o });
let ok = 0, bad = 0, known = 0;
const line = (s, n, v, b, w) => console.log(`${s} ${n}: model ${typeof v === 'number' ? +v.toPrecision(6) : v}, book ${b}${w ? '  ' + w : ''}`);
/** tol is the rounding of the printed figure, never more. */
const is = (n, v, b, tol) => { const p = Math.abs(v - b) <= tol; p ? ok++ : bad++; line(p ? 'ok  ' : 'FAIL', n, v, b); };
/** The book's figure is wrong or rounded early: assert that we do NOT match, and assert the figure we stand by. */
const differs = (n, v, b, tol, right, rtol, why) => { const p = Math.abs(v - b) > tol && Math.abs(v - right) <= rtol; p ? known++ : bad++; line(p ? 'DIFF' : 'FAIL', n, v, b, why); };
const truth = (n, c) => { c ? ok++ : bad++; if (!c) console.log('FAIL', n); };

console.log('Examples 2.1 to 2.6, pages 34 to 40');
is('reflection coefficient', run('mismatch').gRe, 0.2, 5e-4); is('return loss dB', run('mismatch').rl, 13.98, 0.005); is('VSWR', run('mismatch').vswr, 1.5, 1e-9);
is('R at a quarter wave', run('mismatch', { len: 0.25 }).rin, 33, 0.5); is('X at a quarter wave', run('mismatch', { len: 0.25 }).xin, 0, 1e-9);
is('quarter-wave section', run('mismatch').ztransform, 61.2, 0.05);
let xm = 0; for (let l = 0; l < 0.5; l += 0.001) xm = Math.max(xm, Math.abs(run('mismatch', { len: l }).xin));
is('largest reactance (read from a graph)', xm, 20, 1);
is('Table 2.1, 10 dB', M.vswrOf(0.3162), 1.9248, 2e-4); is('Table 2.1, 3 dB', M.vswrOf(0.7079), 5.847, 1e-3);

console.log('Example 2.9, pages 47 to 50, and page 125');
is('|reflection| of the load', M.stubAt(1, 0, 0.25, false).g, 0.9235, 5e-5);
is('conductance after l1', run('stub').gLine, 1.0, 0.05); is('susceptance after l1', run('stub').bLine, 4.8318, 0.001);
is('stub A susceptance', run('stub').bStub, -4.8318, 0.005); is('VSWR at 1 GHz, A', run('stub').vswr, 1, 0.01);
const B = run('stub', { l2: 0.2825, end: 'open' }); is('VSWR at 1 GHz, B', B.vswr, 1, 0.01);
is('A low edge MHz', run('stub').lo, 975, 0.5); is('A high edge MHz', run('stub').hi, 1026, 0.5); is('A band %', run('stub').band, 5.1, 0.05);
is('B low edge MHz', B.lo, 990, 0.5); is('B high edge MHz', B.hi, 1012, 0.5); is('B band %', B.band, 2.2, 0.05);
is('l1 cm', run('stub').l1cm, 4.365, 1e-9); is('l2 cm', run('stub').l2cm, 0.975, 1e-9);

console.log('Q4.7, page 126 (no printed answer; Equation 4.9 by hand gives 28.8 m)');
is('far field m', run('farfield').far, 28.8, 1e-9);
is('phase spread there is pi/8', run('farfield', { l: 28.8 }).phi, Math.PI / 8, 1e-4);

console.log('Examples 4.1 to 4.3, pages 115 to 118');
const g = run('gain'); is('directivity dBi', M.dB(g.D0), 1.76, 0.005); is('gain', g.G, 0.75, 1e-9);
differs('gain dBi', g.GdBi, -1.24, 0.005, -1.2494, 1e-4, 'rounding: 10 log 0.75 is -1.249');
is('reflection coefficient', g.g, 0.5, 1e-9); is('radiated W', g.radiated, 0.375, 1e-9); is('radiated dBW', M.dB(g.radiated), -4.26, 0.005);
differs('EIRP W', g.eirp, 0.2813, 5e-5, 0.5625, 1e-9, 'book multiplies radiated power by gain, so efficiency counts twice');
differs('ERP dBW', g.erpDb, -7.65, 0.01, -4.6488, 1e-3, 'follows from the EIRP');
is("the book's own product", g.bookEirp, 0.2813, 5.1e-5);

console.log('Q5.13, page 212 (no printed answer; by hand 0.7 (pi 0.4 / 0.025)^2 = 1769)');
const d = run('dish'); is('directivity', d.D, 0.7 * (Math.PI * 16) ** 2, 1e-6); is('two routes to the same power', d.prDbm, d.prFriis, 1e-9);
is('Equation 3.43 constant', 20 * Math.log10(4 * Math.PI / M.C), -147.6, 0.05);
is('dish power does not depend on frequency', run('dish', { f: 24 }).prDbm, d.prDbm, 1e-9);

console.log('Example 5.1, pages 135 to 137');
const w = run('wire'), lowF = run('wire', { f: 100 });
differs('Rr at 1 GHz', w.Rr, 1.93, 0.005, 1.9739, 1e-4, 'Equation 5.13 gives 1.97');
is('X at 1 GHz', w.X, -652, 0.5); is('loss resistance', w.RL, 0.04, 0.005); is('skin depth um', w.skin * 1e6, 2.1, 0.05);
differs('efficiency % at 1 GHz', w.eff * 100, 97.97, 0.005, 98.03, 0.005, 'follows from Rr');
is('Rr at 100 MHz', lowF.Rr, 0.0197, 5e-5); is('X at 100 MHz', lowF.X, -6524.3, 0.5); is('loss at 100 MHz', lowF.RL, 0.0126, 5e-5); is('skin depth at 100 MHz', lowF.skin * 1e6, 6.67, 0.005);
is('efficiency dB at 100 MHz', lowF.effDb, -2.14, 0.005); differs('efficiency % at 100 MHz', lowF.eff * 100, 60.99, 0.005, 61.10, 0.01, 'book rounds the resistances first');
is('monopole is half', run('wire', { type: 'monopole' }).Rr / w.Rr, 0.5, 1e-12);
is('loop, Equation 5.19 with C = 0.1 wavelength', run('wire', { type: 'loop' }).Rr, 20 * Math.PI ** 2 * 1e-4, 1e-12);

console.log('Section 5.4.2 and Q5.7, pages 205 to 212 (no printed answer)');
is('quarter wave at 433 MHz, mm', run('balun').quarter, 173.2, 0.05); truth('sleeve chokes', run('balun', { fit: 'sleeve' }).leakDb < -30);

console.log('Example 5.5, pages 171 to 174');
const h = run('horn'); for (const [k, b, t] of [['A', 133.96, 0.01], ['B', 104.82, 0.006], ['R1', 199.41, 0.006], ['R2', 183.14, 0.006], ['lH', 210.36, 0.006], ['lE', 190.49, 0.006], ['RH', 165.38, 0.01], ['RE', 165.38, 0.01], ['hpH', 17.47, 0.006], ['hpE', 15.45, 0.006]]) is(k, h[k], b, t);
is('coefficient of A', h.k1, 214020, 5); is('constant / 1e8', h.k0 / 1e8, 2.9581, 5e-5);
const hg = run('horn', { method: 'guess' }); is('first guess A', hg.A, 135, 1e-9); is('first guess RH', hg.RH, 168.21, 0.005); is('first guess RE', hg.RE, 162.73, 0.005);

console.log('Example 5.7, pages 189 to 191');
const p = run('patch'); for (const [k, b, t] of [['W', 48.4, 0.005], ['ee', 2.1082, 5e-5], ['dL', 0.837, 5e-4], ['L', 40.49, 0.01], ['Za', 254.04, 0.2], ['band', 0.0101, 5e-5]]) is(k, p[k], b, t);
differs('50 ohm strip mm', p.Wm, 4.367, 0.005, 4.346, 0.001, 'Equation 2.81 gives 49.9 ohms at 4.367 mm and 50.0 at 4.346');
differs('quarter-wave section ohms', p.ZT, 122.69, 0.05, 112.7, 0.05, 'the square root of 50 x 254 is 112.7');
differs('its width mm', p.WT, 0.615, 0.01, 0.79, 0.01, 'follows from 112.7 ohms');
is("strip width for the book's 122.69 ohms", M.stripWidth(122.69, 2.2, 1.588), 0.615, 0.005);
differs('its length mm', p.LT, 23.437, 0.005, 23.36, 0.02, 'follows from the width');
differs('inset mm', p.x0, 11.32, 0.01, 14.32, 0.01, 'book divides by 122.69 where Equation 5.97 needs the 254 ohm edge');

console.log('Section 5.3.2, pages 193 to 197');
const a = run('array'); differs('beam angle', a.beam, -14.3, 0.05, -14.478, 1e-3, 'book drops the arcsine of Equation 5.106');
is("the book's short form", a.rough, -14.3, 0.05);
const bs = run('array', { phi: 0 }); is('broadside directivity, Table 5.6', bs.D, 10, 1e-9); is('broadside beamwidth, Table 5.6', bs.hpbw, 2 * (90 - Math.acos(1.391 / (Math.PI * 5)) * 180 / Math.PI), 0.1);
let sl = 0; for (let t = 12; t < 24; t += 0.05) sl = Math.max(sl, M.arrayFactor(10, 0.5, 0, t)); is('first side lobe dB', 20 * Math.log10(sl), -13, 0.1);
is('grating lobes at one wavelength', run('array', { phi: 0, d: 1 }).grating, 2, 0);

console.log('\nSweeps');
const finite = o => Object.entries(o).every(([, v]) => typeof v === 'number' ? Number.isFinite(v) : Array.isArray(v) ? v.every(Number.isFinite) : true);
const LAWS = {
  mismatch: o => o.mag < 1 && o.vswr >= 1 && o.rl >= 0 && o.rin > 0, stub: o => o.vswr >= 1 && o.mag <= 1 && o.hi >= o.lo,
  farfield: o => o.far > o.reactive && o.err <= 0 && o.phi > 0, gain: o => o.radiated <= o.accepted && o.accepted <= 10 + 1e-9 && o.heat >= -1e-12,
  dish: o => o.pr > 0 && o.Ae < o.Ap && o.hpbw < 90, wire: o => o.eff > 0 && o.eff < 1 && o.delivered <= 1 && (o.D === 3 || o.D === 1.5), balun: o => o.leak <= o.bare + 1e-12 && o.leak > 0,
  horn: o => o.A > M.WG.a && o.B > M.WG.b && o.RH > 0 && o.RE > 0 && Math.abs(o.check / o.D - 1) < 1e-9,
  patch: o => o.L > 0 && o.L < o.W * 1.3 && o.x0 >= 0 && o.x0 <= o.L / 2 && o.WT > 0 && o.WT < o.Wm && o.band > 0,
  array: o => o.D > 0.99 && o.hpbw >= 0 && o.lo <= o.hi && Math.abs(o.beam) <= 90 };
let states = 0;
for (const pr of M.PROBLEMS) {
  const keys = Object.keys(pr.inputs), n = keys.length, k = n > 4 ? 6 : 12;
  const values = i => i.options || Array.from({ length: k }, (_, j) => i.log ? i.min * (i.max / i.min) ** (j / (k - 1)) : +(i.min + Math.round((i.max - i.min) * j / (k - 1) / i.step) * i.step).toFixed(6));
  const lists = keys.map(q => [...new Set([...values(pr.inputs[q]), pr.inputs[q].book])]); let miss = 0, count = 0;
  const go = (j, inp) => { if (j === n) { count++; const o = pr.solve(inp); if (!finite(o) || !LAWS[pr.id](o)) { if (!miss++) console.log('FAIL', pr.id, inp, o); } return; } for (const v of lists[j]) go(j + 1, { ...inp, [keys[j]]: v }); };
  go(0, {});
  // every step of every slider with the others at the book's values
  for (const q of keys) { const i = pr.inputs[q]; if (i.options) continue; const m = i.log ? 200 : Math.round((i.max - i.min) / i.step);
    for (let j = 0; j <= m; j++) { const v = i.log ? i.min * (i.max / i.min) ** (j / m) : +(i.min + j * i.step).toFixed(6); count++; const o = pr.solve({ ...M.bookInputs(pr), [q]: v }); if (!finite(o) || !LAWS[pr.id](o)) if (!miss++) console.log('FAIL', pr.id, q, v, o); } }
  states += count; miss ? bad++ : ok++; console.log(`${miss ? 'FAIL' : 'ok  '} ${pr.id}: ${count} states, ${miss} bad`);
}
console.log(`\n${ok} passed, ${known} known differences from the book confirmed, ${bad} failed. ${states} states swept.`);
process.exitCode = bad ? 1 : 0;
