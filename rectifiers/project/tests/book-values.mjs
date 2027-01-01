// Compares the model with the book's printed answers, checks every number the text claims, then sweeps every control.
// Run: node tests/book-values.mjs. "known" lines are places where the book itself does not add up; the README lists them.
import * as M from '../src/model.mjs';
import { PROBLEMS, defaults, solve, num, plotSvg } from '../src/app.js';
import { S } from '../src/strings.js';
import { scene } from '../src/figures.js';
let pass = 0, fail = 0, known = 0;
const near = (name, got, want, tol, page) => { const ok = Math.abs(got - want) <= tol; ok ? pass++ : fail++; console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}: model ${num(got, 4)}, book ${num(want, 4)} (allowed ±${num(tol)}) ${page}`); };
const differs = (name, got, printed, why) => { known++; console.log(`known ${name}: model ${num(got, 4)}, printed ${printed}. ${why}`); };
const claim = (name, got, want, tol) => { const ok = Math.abs(got - want) <= tol; ok ? pass++ : fail++; if (!ok) console.log(`FAIL claim ${name}: model ${got}, text ${want}`); };
const at = (id, s = {}) => solve(id, { ...defaults(id), ...s });

console.log('--- 1 plate');
const pl = { ts: 120, ta: 60, emissivity: 0.9, thickness: 1 / 32 }, up = M.plate({ ...pl, mount: 'short' });
near('convection only, 4 in upright', up.rConv, 4.74, 0.15, 'p. 213, read from a graph');
near('convection only, lying flat', M.plate({ ...pl, mount: 'flat' }).rConv, 6.15, 0.2, 'p. 213');
near('radiation only', up.rRad, 3.3, 0.1, 'p. 215');
near('equivalent radius, in', up.ro, 2.78, 0.01, 'p. 217');
near('fin efficiency, %', up.eta * 100, 50, 4, 'p. 217, read from figure 206, ±4 points');
near('fin efficiency with 2 in discs, %', M.plate({ ...pl, mount: 'short', ri: 1 }).eta * 100, 80, 4, 'p. 218, same figure');
near('forced-air coefficient', M.forcedCoefficient(2000, 4), 1.4, 0.03, 'p. 214');
near('ideal plate with a fan, °C/W', 1 / (48 * M.forcedCoefficient(2000, 4)), 0.015, 0.0003, 'p. 214');
differs('sink to air, °C/W', up.rSA, 3.9, 'Follows from reading 50 % where the curve is 53 %.');

console.log('--- 2 pulses');
const e = at('pulses').r.ends;
near('after pulse 1', e[0].rise, 50, 0.6, 'p. 43'); near('after pulse 2', e[1].rise, 72, 0.6, 'p. 43'); near('after pulse 3', e[2].rise, 60.14, 0.6, 'p. 43');
differs('peak with figure 38(a) as its axis is printed', at('pulses', { reading: 'axis' }).r.peak, 72, 'The examples use values read at ten times the time.');

console.log('--- 3 runaway');
const ra = at('runaway').r;
near('settled junction', ra.tj, 48, 1, 'p. 45, read from figure 46'); near('highest room temperature', ra.taMax, 49, 1.5, 'p. 45, graph'); near('junction there', ra.tEdge, 85, 2.5, 'p. 45, graph');
const rb = at('runaway', { rth: 40 }).r; near('highest room temperature at 40 °C/W', rb.taMax, 29, 1.5, 'p. 45, graph'); near('junction there', rb.tEdge, 75, 2.5, 'p. 45, graph');
near('Schottky bridge ambient limit', M.ambientLimit({ tr: 108, rth: 7, pf: 10 }), 38, 0.01, 'p. 46'); near('equivalent reverse voltage', M.equivalentReverse(20, 0.65), 18.3, 0.05, 'p. 46');

console.log('--- 4 polyphase');
const st = M.polyphase({ circuit: 'star', volts: 1, amps: 1 }), br = M.polyphase({ circuit: 'bridge', volts: 1, amps: 1 }), tw = M.polyphase({ circuit: 'twelve', volts: 1, amps: 1 });
near('star ripple, %', st.ripple * 100, 18.2, 0.15, 'p. 104'); near('star reverse voltage', st.inverse, 2.09, 0.01, 'p. 104'); near('star rms', st.rms, 0.587, 0.003, 'p. 104'); near('star winding', st.legVolts, 0.855, 0.002, 'p. 104');
near('bridge ripple, %', br.ripple * 100, 4.2, 0.05, 'p. 104'); near('bridge reverse voltage', br.inverse, 1.05, 0.005, 'p. 104'); near('bridge rms', br.rms, 0.579, 0.003, 'p. 104'); near('bridge winding', br.legVolts, 0.428, 0.002, 'p. 104');
near('form factor formula, m = 3', M.formFactor(3), st.form, 0.002, 'p. 102, eq 6.8 against the waveform');
differs('12-pulse series form factor', tw.form, 2.46, 'Impossible for a diode carrying the full load current for a third of the cycle.'); differs('12-pulse series reverse voltage', tw.inverse, 1.05, 'Each bridge makes half the output.'); differs('12-pulse series peak over average', tw.peak / tw.average, 6.3, 'As above.');

console.log('--- 5 filter');
const fi = at('filter').r, idle = at('filter', { rl: 500 }).r;
near('output, V', fi.dc, 40, 0.6, 'p. 126'); near('idle output, % of peak', idle.dcRatio * 100, 97, 1, 'p. 126'); near('surge, A', fi.surge, 50, 0.01, 'p. 127'); near('time constant, ms', fi.tau, 0.5, 0.001, 'p. 127');
near('idle ripple, %', idle.ripple * 100, 0.8, 0.1, 'p. 126, read from figure 110');
differs('peak over average', fi.peakRatio, 7, 'Curve entered with RS/RL instead of RS/(2 RL).'); differs('form factor', fi.form, 2.1, 'As above.'); differs('transformer VA', at('filter').v.va, 77, 'Follows from the form factor.');

console.log('--- 6 line current');
for (const z in M.TABLE20) { const r = M.lineCurrent({ vrms: 120, watts: 500, zr: +z }); r.harmonics.forEach((x, i) => near(`ZR ${z * 100} %, harmonic ${i * 2 + 3}, %`, x * 100, M.TABLE20[z][i] * 100, 1.5, 'table 20, p. 121')); }
near('28° pulse form factor', M.pulseShape(28).form, 3.9, 0.2, 'p. 82, read from figure 76'); near('28° pulse peak ratio', M.pulseShape(28).peakRatio, 20, 1, 'p. 82, figure 75'); near('average current allowed, A', M.RMS_LIMIT / M.pulseShape(28).form, 10, 0.3, 'p. 82');

console.log('--- 7 doubler');
const d1 = at('doubler').r, d2 = at('doubler', { kind: 'cascade' }).r;
near('surge resistor, Ω', M.surgeResistor(130, 10), 19, 0.7, 'p. 131'); near('output, V', d1.dc, 200, 2, 'p. 131'); near('ωCRL', d1.wcr, 7.54, 0.01, 'p. 131'); near('ripple, %', d1.ripple * 100, 13, 1.2, 'p. 132, graph'); near('peak ratio', d1.peakRatio, 5.5, 0.4, 'p. 132, graph'); near('form factor', d1.form, 2.2, 0.1, 'p. 132, graph');
near('cascade output, V', d2.dc, 160, 5, 'table 22, p. 133, graph'); near('cascade ripple, %', d2.ripple * 100, 16, 1.6, 'table 22, p. 133, graph');
differs('conventional output in table 22, V', d1.dc, 255, '205 mA into 1 kΩ is 205 V.');

console.log('--- 8 fuse');
const fu = at('fuse').r;
near('I²t let through', fu.i2t, 9500, 475, 'p. 150, graph, 5 %'); near('peak let through', fu.letThrough, 2000, 100, 'p. 150, graph, 5 %'); near('clearing time from the printed values, ms', M.clearingTime(9500, 2000) * 1e3, 7.1, 0.05, 'p. 150');
near('I²t of a 3600 A half sine', M.surgeI2t(3600) / 1e3, 54, 0.3, 'p. 150'); near('fuse-clearing surge, V', M.fuseSurge(120, 1.3), 390, 1, 'p. 144');
differs('clearing time from the traced graph, ms', fu.tc * 1e3, 7.1, 'Within the reading error: 5 % on current is 10 % on time.');

console.log('--- 9 recovery');
const same = M.recovery({ volts: 400, amps: 20, rise: 100, life: 50, khz: 100 }); near('loss ratio when IRM equals the load current', same.ratio, 4, 1e-9, 'p. 166');
for (const [t, g] of [[0.4, 4], [2, 11], [4, 20]]) { const r = M.recovery({ volts: 400, amps: 20, rise: 100, life: t * 100, khz: 100 }); differs(`loss ratio at τ/tri = ${t}`, r.ratio, `${g} on figure 164, ${num(r.printed)} from eq 10.5`, 'The square root in eq 10.5 is √2 too large.'); }

console.log('--- 10 snubber');
near('inductive kick, V', M.kick(0.2e-6, 20, 20e-9), 200, 1e-6, 'p. 159');
const sn = at('snubber').r; near('peak over supply, both base values', sn.peak / 400, 1.5, 0.06, 'p. 169'); near('peak over supply, no resistor', at('snubber', { r: 0 }).r.peak / 400, 2.4, 0.05, 'p. 170, graph'); near('loss, µJ', sn.joules, 120, 0.01, 'p. 170, eq 10.13');

// Numbers quoted in the lesson text.
claim('1/8 in plate', at('plate', { thickness: 0.125 }).r.watts, 25, 0.5); claim('plate', at('plate').r.watts, 16.5, 0.1); claim('discs', M.plate({ ...pl, mount: 'short', ri: 1 }).eta, 0.82, 0.005);
{ const R = Math.sqrt((5.34 / 32) / 2.8), n = M.finEfficiency(0.22, 2.78, R); claim('fan efficiency', n, 0.02, 0.003); claim('fan plate', 1 / (48 * 1.4 * n), 0.72, 0.01); }
claim('axis reading', at('pulses', { reading: 'axis' }).r.peak, 26, 0.3); claim('runaway at 40', rb.stable ? 1 : 0, 0, 0); claim('taMax 40', rb.taMax, 29.8, 0.06); claim('double heat', at('runaway', { scale: 2 }).r.taMax, 19.5, 0.06);
claim('star piv', at('phases').r.inverse, 209, 0.5); claim('bridge piv', at('phases', { circuit: 'bridge' }).r.inverse, 105, 0.5); claim('12 form', tw.form, 1.73, 0.005); claim('12 peak', tw.peak / tw.average, 3.04, 0.01); claim('12 piv', tw.inverse, 0.52, 0.005);
claim('double C surge', at('filter', { c: 1000 }).r.surge, 50, 0); claim('10 mF tau', at('filter', { c: 10000 }).r.tau, 10, 1e-9); claim('VA', at('filter').v.va, 90, 0.5); claim('form', fi.form, 2.5, 0.05); claim('idle', idle.ripple * 100, 0.86, 0.005);
claim('pf 1', at('line').r.powerFactor, 0.66, 0.005); claim('pf 10', at('line', { zr: 10 }).r.powerFactor, 0.77, 0.005); claim('cascade', d2.dc, 156, 0.5); claim('cascade ripple', d2.ripple * 100, 17, 0.5);
claim('fuse x10', at('fuse', { fault: 30000 }).r.i2t / fu.i2t, 1.2, 0.01); claim('fuse 30 kA', at('fuse', { fault: 30000 }).r.i2t, 11300, 60);
claim('slow 100', at('recovery', { life: 200 }).r.watts, 360, 0.5); claim('slow 50', at('recovery', { life: 200, rise: 50 }).r.watts, 293, 0.5); claim('irm', at('recovery', { life: 200, rise: 50 }).r.irm, 57, 0.5); claim('irm40', at('recovery', { life: 200 }).r.irm, 40, 0.01);
claim('ringing', at('snubber', { r: 0 }).r.peak, 965, 5); claim('universal', 2 * Math.SQRT2 * 230, 650, 1);
{ let best = [9, 0]; for (let r = 5; r < 60; r++) { const p = at('snubber', { r }).r.peak / 400; if (p < best[0]) best = [p, r / 20]; } claim('best peak', best[0], 1.51, 0.006); claim('best R', best[1], 1.3, 0.06); }

// Sweep: each control across its whole range with the others at the start, at both ends, and 60 random mixes.
let states = 0; const bad = [], seed = (() => { let x = 7; return () => (x = (x * 16807) % 2147483647) / 2147483647; })();
const steps = (p, n) => (p.values ? p.values : Array.from({ length: n }, (_, i) => { const v = p.log ? p.min * (p.max / p.min) ** (i / (n - 1)) : p.min + ((p.max - p.min) * i) / (n - 1); return p.log ? v : Number((Math.round(v / p.step) * p.step).toPrecision(6)); }));
for (const id in PROBLEMS) {
  const d = PROBLEMS[id], keys = Object.keys(d.params), list = [];
  for (const base of [k => d.params[k].def, k => (d.params[k].values ? d.params[k].values[0] : d.params[k].min), k => (d.params[k].values ? d.params[k].values.at(-1) : d.params[k].max)]) for (const k of keys) for (const v of steps(d.params[k], 15)) list.push({ ...Object.fromEntries(keys.map(q => [q, base(q)])), [k]: v });
  for (let i = 0; i < 60; i++) list.push(Object.fromEntries(keys.map(k => { const o = steps(d.params[k], 15); return [k, o[Math.floor(seed() * o.length)]]; })));
  for (const s of list) {
    states++; const say = m => bad.push(`${id} ${m} ${JSON.stringify(s)}`);
    const r = solve(id, s), v = r.v;
    for (const k in v) if (typeof v[k] === 'number' && !Number.isFinite(v[k])) say(`${k} = ${v[k]}`);
    for (const t of [r.say, ...r.steps]) if (/NaN|undefined|Infinity|\{|n\/a/.test(t)) say('text: ' + t);
    const svg = scene(id, d.fig(s, r.r)); if (/NaN|Infinity|undefined/.test(svg)) say('drawing');
    for (const p of d.plots(s, r.r, S.p[id])) if (/NaN|Infinity|undefined/.test(plotSvg(p, null, 400, '').svg)) say('plot');
    const q = r.r; // states that cannot happen
    if (id === 'plate' && !(q.eta > 0 && q.eta <= 1 && q.watts > 0)) say('efficiency');
    if (id === 'pulses' && q.ends.some(x => x.rise < -0.5)) say('cooler than the lead ' + q.ends.map(x => x.rise));
    if (id === 'runaway' && q.stable && !(q.tj > s.ta && q.tj < q.tEdge && q.loop < 1)) say('settling');
    if (id === 'filter' && !(q.dc > 0 && q.dc < 50 && q.vmin > 0)) say('output');
    if (id === 'line' && !(q.powerFactor > 0.3 && q.powerFactor <= 1 && Math.abs(q.power / s.watts - 1) < 0.02)) say(`power ${q.power}, pf ${q.powerFactor}`);
    if (id === 'doubler' && !(q.dc > 0 && q.ratio < 2)) say('doubler');
    if (id === 'fuse' && q.covered && !(q.letThrough < q.bare && q.i2t > 0)) say(`fuse lets through ${q.letThrough} of ${q.bare}`);
    if (id === 'fuse' && q.covered && (q.tc > 0.0092) !== r.say.includes('longer than half a cycle')) say('wrong explanation of ' + q.tc);
    if (id === 'recovery' && !(q.ratio >= 1)) say('ratio');
    if (id === 'snubber' && !(q.peak > s.volts && q.watts > 0)) say(`peak ${q.peak} watts ${q.watts}`);
  }
}
for (const b of bad.slice(0, 25)) console.log('FAIL sweep', b);
console.log(`\n${pass} passed, ${fail} failed, ${known} known differences with the book. Sweep: ${states} states, ${bad.length} problems.`);
process.exit(fail || bad.length ? 1 : 0);
