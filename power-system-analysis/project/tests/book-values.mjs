// Compares the model with the answers printed in the book, then sweeps every control. Run: node tests/book-values.mjs
// near() uses the book's own rounding: half a unit in the last printed digit, or a stated tolerance where the book multiplies rounded numbers.
import { LESSON, ORDER, bookInputs, view, threePhase, lineConstants, lineVoltage, powerFlow, yBus, abs, arg, add, toSequence, toPhases } from '../src/model.mjs';
import { STR } from '../src/strings.js';
import { drawFigure, drawPlots } from '../src/figures.js';

let pass = 0, fail = 0; const differs = [];
const ok = (c, what) => { if (c) pass++; else { fail++; console.log('FAIL', what); } };
const near = (got, book, tol, what) => ok(Math.abs(got - book) <= tol * (1 + 1e-9), `${what}: model ${got}, book ${book}, allowed ${tol}`);
/** A printed answer that is not the unrounded result. The model must give `right`, and must not give the printed value. */
const differ = (got, right, tol, printed, what) => { near(got, right, tol, what); ok(Math.abs(got - printed) > tol, `${what} should differ from the printed ${printed}`); differs.push(`${what}: printed ${printed}, computed ${+got.toPrecision(5)}`); };
const run = (id, i) => view(id, bookInputs(id, i));
let v;

// 1. Examples 2-1 and 2-2
v = run('threephase', 0);
near(v.IL, 7.94, .005, '2-1 current'); near(v.Iang, -37.1, .05, '2-1 angle'); near(v.Vy, 119.1, .1, '2-1 phase voltage'); near(v.VLL, 206.3, .15, '2-1 line voltage');
near(v.P, 2270, 5, '2-1 P'); near(v.Q, 1702, 5, '2-1 Q'); near(v.pf, .8, .0005, '2-1 pf'); near(v.Pl, 11.3, .1, '2-1 line loss'); near(v.Ql, 22.7, .1, '2-1 line var'); near(v.Sl, 25.3, .1, '2-1 line VA');
near(v.Pg, 2281, 5, '2-1 generator P'); near(v.Qg, 1725, 5, '2-1 generator Q'); near(v.pfg, .798, .0005, '2-1 generator pf');
differ(v.S, 2834.4, .1, 2839, '2-1 load VA');
v = run('threephase', 1);
near(v.IL, 23.4, .05, '2-2 current'); near(v.Iang, -37.5, .05, '2-2 angle'); near(v.Vy, 117, .5, '2-2 phase voltage'); near(v.VLL, 203, .5, '2-2 line voltage'); near(v.Pl, 98.6, .5, '2-2 line loss'); near(v.pfg, .792, .001, '2-2 generator pf');
differ(v.P, 6590.9, .1, 6571, '2-2 load P'); differ(v.Q, 4943.2, .1, 4928, '2-2 load Q'); differ(v.S, 8238.6, .1, 8213, '2-2 load VA');
v = threePhase({ conn: 'D', R: 4, X: 3, Rl: 0, Xl: 0 });   // solutions manual, problem 2-1, scaled from 120 V to the exact 208 V
{ const q = 208 / Math.sqrt(3) / 120; near(v.IL * q, 72.05, .01, 'manual 2-1 line current'); near(v.Iph * q, 41.6, .01, 'manual 2-1 phase current'); near(v.P * q * q / 1e3, 20.77, .01, 'manual 2-1 P'); near(v.S * q * q / 1e3, 25.96, .01, 'manual 2-1 S'); }

// 2. Example 2-3
v = run('triangle');
near(v.I1, 48, .05, '2-3 I1'); near(v.I2, 55.4, .05, '2-3 I2'); near(v.P1k, 59.9, .05, '2-3 P1'); near(v.Q1k, 34.6, .05, '2-3 Q1'); near(v.P2k, 36.8, .1, '2-3 P2'); near(v.Q2k, -27.6, .1, '2-3 Q2');
near(v.Pk, 96.7, .05, '2-3 P'); near(v.pf, .997, .0005, '2-3 pf'); near(v.IL, 117, .5, '2-3 current'); differ(v.Qk, 6.91, .005, 7.00, '2-3 total kvar'); differ(v.th, 4.09, .005, 4.14, '2-3 angle');

// 3. Example 6-2
[[60, 1.5, 1], [59.5, 2, 1.5], [59.75, 1.75, 1.75]].forEach(([f, a, b], i) => { v = run('droop', i); near(v.f, f, 1e-9, `6-2 part ${i} f`); near(v.P1, a, 1e-9, `6-2 part ${i} P1`); near(v.P2, b, 1e-9, `6-2 part ${i} P2`); });

// 4. Example 9-1, and manual problems 9-3 and 9-5
v = run('geometry');
near(v.r, .0225, .00005, '9-1 r'); near(v.lm, 1.738, .0005, '9-1 l'); near(v.cn, 6.794, .0005, '9-1 c'); near(v.x, .655, .0005, '9-1 x'); near(v.R, .675, .001, '9-1 R'); near(v.X, 19.7, .05, '9-1 X'); near(v.yu, 2.561, .0005, '9-1 y'); near(v.Ys, 76.84, .02, '9-1 Y'); near(v.Xc, 13, .05, '9-1 Xc');
v = lineConstants({ rad: 1.5, D: 2, len: 50, f: 50 }); near(v.lm, 2.057, .0015, 'manual 9-3 l'); near(v.X, 32.3, .05, 'manual 9-3 X'); near(v.yu, 1.79, .01, 'manual 9-5 y'); near(v.Ys, 89.5, .3, 'manual 9-5 Y');

// 5. Examples 9-2 and 9-3
[[158.6, 14.4, 275, 31.1], [137.6, 21.6, 238, 13.7], [110.5, 25, 191, -8.7]].forEach(([VS, d, L, r], i) => { v = run('line', i); near(v.I, 412, .5, '9-2 current'); near(v.VS, VS, .35, `9-2 case ${i} VS`); near(v.delta, d, .05, `9-2 case ${i} angle`); near(v.VSLL, L, .9, `9-2 case ${i} line voltage`); near(v.VRtrue, r, .06, `9-2 case ${i} regulation`); });
v = run('line', 0); near(v.Pout, 127.5, .05, '9-2 Pout'); near(v.Pin, 135.7, .4, '9-2 Pin'); near(v.eff, 93.6, .15, '9-2 efficiency');
v = run('line', 3); near(v.A[0], .9646, .0001, '9-3 A real'); near(v.A[1], .0048, .0001, '9-3 A imag'); near(v.C[1], 5.638e-4, 2e-7, '9-3 C'); near(v.VS, 154.6, .4, '9-3 VS'); near(v.delta, 15, .05, '9-3 angle'); { const w = lineVoltage({ ...bookInputs('line', 3), S: 412 * Math.sqrt(3) * .21 }); near(w.IS, 366, .5, '9-3 IS from the book\'s rounded 412 A'); } differ(v.IS, 366.6, .05, 366, '9-3 IS (A), unrounded current'); near(v.ISang, -22.4, .05, '9-3 IS angle'); near(v.VSLL, 268, .5, '9-3 line voltage'); near(v.Pin, 134.9, .6, '9-3 Pin'); near(v.eff, 94.1, .15, '9-3 efficiency');
near(v.VRbook, 27.6, .2, '9-3 regulation, the book\'s way'); differ(v.VRtrue, 32.44, .01, 27.6, '9-3 regulation (%)');
v = lineVoltage({ S: 200, th: Math.acos(.9) * 180 / Math.PI, len: 100, model: 'M' }, { r: .103, x: .525, y: 3.3e-6, VLL: 138 });
near(v.VS, 111.8, .1, 'manual 9-11 VS'); near(v.delta, 18.75, .05, 'manual 9-11 angle'); near(v.IS, 818.7, .5, 'manual 9-11 IS'); near(v.Pin, 201.5, .2, 'manual 9-11 Pin'); near(v.eff, 89.3, .1, 'manual 9-11 efficiency'); near(v.VRbook, 40.3, .1, 'manual 9-11 regulation, the manual\'s way');

// 6. Example 10-2
v = run('perunit');
for (const [k, b, t] of [['V1', 13.8, 1e-9], ['V2', 110, 1e-9], ['V3', 13.2, 1e-9], ['Z1', 1.904, .0005], ['Z2', 121, 1e-9], ['Z3', 1.743, .001], ['RG', .1, 1e-9], ['XG', .9, 1e-9], ['RT1', .01, 1e-9], ['XT1', .05, 1e-9], ['RL', .124, .0005], ['XL', .62, .0005], ['XT2', .119, .0005], ['RM', .219, .0005], ['XM', 2.405, .0005]]) near(v[k], b, t, `10-2 ${k}`);
differ(v.RT2, .0238, .00005, .238, '10-2 T2 resistance');

// 7. Example 11-2
// With the matrix rounded to four decimals, as the book prints it, the model gives every printed digit.
v = powerFlow(bookInputs('flow'), yBus().map(r => r.map(z => z.map(q => +q.toFixed(4)))));
near(v.V2, .89837, .000005, '11-2 V2'); near(v.V3, .87191, .000005, '11-2 V3'); near(v.V4, .91346, .000005, '11-2 V4'); near(v.a2, -5.3553, .00005, '11-2 a2'); near(v.a3, -7.7492, .00005, '11-2 a3'); near(v.a4, -4.8938, .00005, '11-2 a4'); near(v.n, 25, 0, '11-2 iterations');
v = run('flow'); near(v.V2, .89837, .00005, '11-2 V2, exact matrix'); near(v.V3, .87191, .00005, '11-2 V3, exact matrix'); near(v.V4, .91346, .00005, '11-2 V4, exact matrix'); near(v.n, 25, 0, '11-2 iterations, exact matrix'); differ(v.a2, -5.3542, .00005, -5.3553, '11-2 angle of V2, exact matrix');
{ const Y = yBus(); near(Y[0][0][1], -7.0588, .00005, '11-2 Y11'); differ(Y[0][0][1], -7.0588, .00005, -7.0558, '11-2 matrix, p. 521, Y11'); }

// 8. Example 12-1
v = run('genfault', 1); near(v.Ib, 4184, .5, '12-1 base current'); near(v.Ipp, 34900, 50, '12-1 subtransient'); near(v.Ip, 16700, 50, '12-1 transient'); near(v.Iss, 4184, .5, '12-1 steady'); near(v.Itot, 52350, 75, '12-1 first instant'); near(v.I, 24236, 5, '12-1 after 2 cycles');
near(run('genfault', 2).I, 4317, 1, '12-1 after 5 s'); near(run('genfault', 0).I, v.Ipp, 1e-6, '12-1 at once');

// 9. Example 13-1
v = run('sequence'); near(v.I0, 0, 1e-9, '13-1 I0'); near(v.I1, 5.77, .005, '13-1 I1'); near(v.a1, -30, .01, '13-1 I1 angle'); near(v.I2, 5.77, .005, '13-1 I2'); near(v.a2, 30, .01, '13-1 I2 angle');
near(Math.abs(arg(v.b1)), 150, .01, '13-1 B1'); near(arg(v.b2), 150, .01, '13-1 B2'); near(arg(v.c1), 90, .01, '13-1 C1'); near(arg(v.c2), -90, .01, '13-1 C2'); near(abs(add(v.c1, v.c2)), 0, 1e-9, '13-1 line C');

// 10. Example 13-6
v = run('fault', 0); near(v.Z1, .192, .0005, '13-6 Z1'); near(v.Z0, .114, .0005, '13-6 Z0'); near(v.If, 5.208, .005, '13-6 three-phase pu'); near(v.IfA, 2179, 1, '13-6 three-phase');
v = run('fault', 1); near(v.I1, 2.008, .001, '13-6 SLG I1'); near(v.Ia, 6.024, .005, '13-6 SLG pu'); near(v.IfA, 2520, 2, '13-6 SLG');
v = run('fault', 2); near(v.I1, 2.604, .002, '13-6 LL I1'); near(v.If, 4.51, .005, '13-6 LL pu'); near(v.IfA, 1887, 1, '13-6 LL');
v = run('fault', 3); near(v.I1, 3.8, .005, '13-6 LLG I1'); near(v.I2, 1.41, .005, '13-6 LLG I2'); near(v.I0, 2.38, .01, '13-6 LLG I0'); near(v.If, 5.76, .01, '13-6 LLG pu'); near(v.IfA, 2410, 3, '13-6 LLG'); near(v.angB, 141.6, .1, '13-6 LLG angle B'); near(v.angC, 38.4, .1, '13-6 LLG angle C');

// What the lesson's questions claim
{
  const at = (id, c) => view(id, { ...bookInputs(id), ...c });
  near(at('threephase', { conn: 'D' }).IL / at('threephase', {}).IL, 2.95, .01, 'star to delta current ratio');
  ok(at('droop', { PL: 3.5, f2: 61.5 }).P1 < at('droop', { PL: 3.5 }).P1, 'raising set point 2 unloads generator 1');
  { const a = at('droop', {}), b = at('droop', { f1: 61.7, f2: 61.2 }); near(b.f - a.f, .2, 1e-9, 'both set points up 0.2 Hz'); near(b.P1, a.P1, 1e-9, 'sharing unchanged'); }
  near(at('geometry', { D: 2.4 }).x / at('geometry', {}).x, 1.16, .005, 'double spacing');
  ok(at('line', { th: -31.79 }).VSLL < 210, 'leading load: sending below receiving'); ok(at('line', { model: 'M' }).Amag < 1, 'open medium line rises');
  { const a = at('perunit', {}), b = at('perunit', { Sb: 200 }); near(b.XG / a.XG, 2, 1e-9, 'double base'); near(b.Xsumohm, a.Xsumohm, 1e-9, 'ohms unchanged by base'); }
  { const a = at('flow', {}), b = at('flow', { P3: .4 }), c = at('flow', { Q3: 0 }); for (const k of ['V2', 'V3', 'V4']) { ok(b[k] < a[k], `more load at 3 lowers ${k}`); ok(c[k] > a[k], `capacitors at 3 raise ${k}`); } near(at('flow', { rule: 'new' }).n, 16, 0, 'immediate update passes'); ok(at('flow', { line5: 'out' }).ok === 0, 'book load has no solution with line 4-1 open'); }
  { const a = at('genfault', { cyc: 60 }); near(a.I, 9240, 5, 'current after 1 s'); near(a.tr, 5060, 10, 'field part after 1 s'); }
  { const a = at('sequence', { neutral: 'on', Ia: 5, Ib: 5, Ic: 5, angB: 0, angC: 0 }); near(a.I0, 5, 1e-9, 'pure zero sequence'); near(a.IN, 15, 1e-9, 'neutral three times'); near(a.I1 + a.I2, 0, 1e-9, 'no positive or negative'); }
  for (const t of ['LL', '3P', 'SLG', 'LLG']) { const a = at('fault', { type: t }), b = at('fault', { type: t, gnd: 'off' }); ok((Math.abs(a.IfA - b.IfA) < 1e-6) === (t === 'LL' || t === '3P'), `grounding and ${t}`); }
}

// Sweeps: every control over its whole range with the others at the book's values, then random combinations.
const f = (x, d = 0) => x == null ? 'none' : x.toFixed(d); let states = 0, drawn = 0;
const leaves = (o, path = '') => o === null || typeof o === 'string' || typeof o === 'boolean' || typeof o === 'function' ? [] : typeof o === 'number' ? [[path, o]] : Object.entries(o).flatMap(([k, x]) => leaves(x, `${path}.${k}`));
function check(id, i, draw) {
  states++; const v = view(id, i), at = `${id} ${JSON.stringify(i)}`, bad = leaves(id === 'flow' ? { ...v, history: 0 } : v).find(([, x]) => !Number.isFinite(x)); ok(!bad, `${at} ${bad}`);
  const no = c => ok(!c, `impossible state: ${at}`);
  if (id === 'threephase') no(v.P < 0 || v.Pl < 0 || v.pf > 1 + 1e-9 || Math.abs(v.Pg - v.P - v.Pl) > 1e-6);
  if (id === 'triangle') no(v.pf <= 0 || v.pf > 1 + 1e-9 || v.IL > v.Isum + 1e-9);
  if (id === 'droop') no(Math.abs(v.P1 + v.P2 - v.PL) > 1e-9);
  if (id === 'geometry') no(v.x <= 0 || v.y <= 0 || v.r <= 0 || v.ratio <= 2);
  if (id === 'line') no(v.eff <= 0 || v.eff > 100 || v.Pin < v.Pout);
  if (id === 'perunit') no(Math.abs(v.XG * v.Z1 - v.XGohm) > 1e-9);
  if (id === 'flow' && v.ok) no(v.loss < -1e-3 || v.V2 < .3 || v.V3 < .3 || v.V4 < .3);
  if (id === 'genfault') no(v.I < Math.min(v.Iss, v.Ip) - 1e-6 || v.I > v.Ipp + 1e-6 || v.Ip > v.Ipp);
  if (id === 'sequence') no(toPhases(...toSequence(v.a, v.b, v.c)).some((q, n) => abs(add(q, [-[v.a, v.b, v.c][n][0], -[v.a, v.b, v.c][n][1]])) > 1e-9) || i.neutral === 'off' && v.IN > 1e-9);
  if (id === 'fault') no(v.IfA <= 0 || v.type === 'LL' && v.IgA > 1e-6 || v.type === 'SLG' && v.Va > 1e-9);
  if (draw) { drawn++; const ctx = { v, b: run(id, 0), t: STR.fig, f, calc: c => view(id, { ...i, ...c }) }, s = drawFigure(id, ctx) + drawPlots(id, ctx).map(q => q.svg).join(''); ok(!/NaN|undefined|Infinity/.test(s), `drawing: ${at} ${s.match(/.{40}(NaN|undefined|Infinity)/)?.[0]}`); }
}
let seed = 7; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;
for (const id of ORDER) {
  const L = LESSON[id].inputs;
  for (const [key, c] of Object.entries(L)) for (let j = 0; j < LESSON[id].cases.length; j++) {
    const base = { ...bookInputs(id, j), ...(c.when || {}) };
    if (c.opts) for (const o of c.opts) check(id, { ...base, [key]: o }, true);
    else { const n = Math.min(400, Math.round((c.max - c.min) / c.step)); for (let s = 0; s <= n; s++) check(id, { ...base, [key]: c.min + (c.max - c.min) * s / n }, j === 0 && (s === 0 || s === n)); }
  }
  for (let n = 0; n < 400; n++) check(id, Object.fromEntries(Object.entries(L).map(([k, c]) => [k, c.opts ? c.opts[Math.floor(rnd() * c.opts.length)] : rnd() < .4 ? (rnd() < .5 ? c.min : c.max) : c.min + (c.max - c.min) * rnd()])), n < 6);
}
// Every {value|decimals} in the text must exist in the model.
for (const id of ORDER) { const v = run(id, 0); for (const m of JSON.stringify(STR.p[id]).matchAll(/\{(\w+)\|\d\}/g)) ok(m[1] in v, `text of ${id} uses unknown value ${m[1]}`); for (const [k] of STR.p[id].out) ok(k in v, `table of ${id} uses unknown value ${k}`); }

console.log(`${pass} checks passed, ${fail} failed. ${states} input states swept, ${drawn} of them drawn.`);
console.log('Printed values that the model does not reproduce:\n  ' + differs.join('\n  '));
process.exitCode = fail ? 1 : 0;
