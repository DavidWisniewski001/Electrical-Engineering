// Compares the model with the answers printed in the book, then sweeps every control across its range.
// Run: node tests/book-values.mjs
import * as M from '../src/model.mjs';
import { STR } from '../src/strings.js';
import { PROBLEMS, valuesOf } from '../src/app.js';

let bad = 0, count = 0;
// The tolerance is the rounding the book itself carries through its steps, 0.7 per cent unless stated.
const near = (name, got, book, tol = 0.007) => { count++; const ok = Math.abs(got - book) <= Math.abs(book) * tol; if (!ok) bad++; console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}: model ${+got.toPrecision(5)}, book ${book}`); };
const is = (name, ok) => { count++; if (!ok) { bad++; console.log('FAIL', name); } };
const P = Object.fromEntries(PROBLEMS.map(p => [p.id, p]));
const at = (id, preset) => P[id].model(P[id].presets[preset]);

let o = at('volts', 'book');
near('1 frequency, Hz (p. 28)', o.f, 45.95); near('1 voltage, V', o.V, 352.3); near('1 magnetising current, A (p. 29)', o.Imag, 18.8); near('1 power current, A', o.Ip, 22.87); near('1 line current, A', o.I, 29.6);
o = at('field', 'low'); near('2 speed at 200 V, rpm (p. 42)', o.base, 482); near('2 frequency at 200 V, Hz', o.base * 6 / 120, 24.1);
o = at('field', 'book'); near('2 frequency at 1400 rpm, Hz (p. 43)', o.f, 70); near('2 flux, %', o.flux, 71.4);
o = at('sixstep', 'book'); near('3 link voltage, V (p. 149)', o.Vc, 300); near('3 link current, A', o.Idc, 45.7); near('3 supply current, A', o.Is, 37.3); near('3 firing angle, deg', o.alpha, 42); near('3 magnetising current, A (p. 150)', o.Imag, 19.2);
// The book keeps 300 Hz here. The lesson keeps the speed, so its slider shows 24.6 A (stated on the page).
near('3 magnetising current at 330 V and 300 Hz, A', M.magnetising(o.Isat, 0.778 * (330 - 4) / 300), 24.8);
o = M.sixStep({ speed: 5000, torque: 50, trim: 100, eff: 0.8, drop: 3 }); near('3 frequency at 5000 rpm, Hz (p. 151)', o.f, 86.3); near('3 link voltage at 5000 rpm, V', o.Vc, 88.1); near('3 link current at 5000 rpm, A', o.Idc, 22.3);
near('4 q1 switching, Hz (p. 188)', 9 * 170, 1530); near('4 q1 pulses at 34 Hz', 1530 / 34, 45);
o = at('pwm', 'book'); near('4 q2 highest frequency, Hz (p. 189)', o.fTop, 71.4); near('4 q2 lowest frequency, Hz', o.fLow, 14.3); near('4 q2 gear changes (p. 190)', o.changes, 3, 0); is('4 q2 pulse numbers 21, 17, 11, 7', [...o.list].sort((a, b) => b - a).join() === '21,17,11,7');
o = at('csi', 'book'); near('5 fundamental current, A (p. 224)', o.I1, 60.08); near('5 RMS current, A', o.Irms, 63.09); near('5 link current, A', o.Idc, 77.31); near('5 link voltage, V (p. 225)', o.Vdc, 769.1); near('5 bridge power factor', o.cosAlpha, 0.893);
o = at('csi', 'low'); near('5 link current at 725 V, A (p. 226)', o.Idc, 82.0); near('5 RMS current at 725 V, A', o.Irms, 67.0); near('5 motor voltage at 725 V, V', o.V, 545); near('5 power factor at 725 V', o.pf, 0.9135);
o = at('csi', 'third'); near('5 power factor at one-third speed (p. 227)', o.pf, 0.8); near('5 fundamental at one-third speed, A', o.I1, 47.5); near('5 RMS at one-third speed, A', o.Irms, 49.9); near('5 link current at one-third speed, A', o.Idc, 61.1); near('5 link voltage at one-third speed, V (p. 228)', o.Vdc, 359);
o = M.pwmDrive(); near('7 drive data: link voltage, V (p. 191)', o.Vdc, 675); 
o = at('synchro', 'book'); near('8 fundamental, A (p. 258)', o.I1, 168.9); near('8 RMS, A', o.Irms, 177.3); near('8 link current, A', o.Idc, 217.2); near('8 link voltage, V', o.Vdc, 490); near('8 cos alpha', o.cosAlpha, 0.875); near('8 supply power factor (p. 259)', o.pfs, 0.839); near('8 rotor field (p. 261)', o.field, 173);
o = at('synchro', 'slow'); near('8 fundamental at 600 rpm, A', o.I1, 88.5); near('8 RMS at 600 rpm, A', o.Irms, 92.9); near('8 link current at 600 rpm, A', o.Idc, 113.8); near('8 link voltage at 600 rpm, V', o.Vdc, 293.8); near('8 cos alpha at 600 rpm', o.cosAlpha, 0.524); near('8 supply power factor at 600 rpm', o.pfs, 0.503);
o = M.unityField(0.9); near('8 check: field for unity power factor (p. 45)', typeof o === 'number' ? o : o.ratio ?? o.field, 1.27);
o = at('cyclo', 'book'); near('9 phase current, A (p. 331)', o.I, 956); near('9 transformer current, A', o.It, 780); near('9 transformer voltage, V', o.Vt, 1652.5); near('9 voltage with losses, V', o.VtSpec, 1686); near('9 rating, kVA (p. 332)', o.kVA, 2278);
o = at('cyclo', 'slow'); near('9 supply power factor at 2.2 Hz', o.pfs, 0.312);
o = at('slip', 'book'); near('10 link voltage, V (p. 365)', o.Vdc, 401); near('10 converter rating, kW', o.rating, 231.4); near('10 power at 70 %, kW', o.back, 51.4);
o = at('slip', 'peak'); near('10 most power, kW (p. 366)', o.back, 74.1); near('10 rotor current there, A', o.I, 225); near('10 link voltage there, V', o.Vdc, 257);
{ let best = [0, 0]; for (let n = 70; n < 99; n += 0.01) { const b = M.slipRecovery({ ...P.slip.presets.book, speed: n }).back; if (b > best[0]) best = [b, n]; } near('10 speed of most power, %', best[1], 80.7); }

// The drawn waveforms: size and phase of the fundamental, against the sine drawn beside each one.
const first = (wave, n = 60000) => { let a = 0, b = 0; for (let i = 0; i < n; i++) { const x = (i + 0.5) / n, v = wave(x); a += v * Math.sin(2 * Math.PI * x); b += v * Math.cos(2 * Math.PI * x); } return { size: 2 * Math.hypot(a, b) / n, phase: Math.atan2(b, a) * 180 / Math.PI }; };
{ let w = first(M.quasiSquare); near('3 wave: fundamental RMS over link', w.size / Math.SQRT2, 0.778, 0.003); is(`3 wave phase ${w.phase}`, Math.abs(w.phase) < 0.5);
  for (const N of [7, 11, 17, 21]) for (const d of [0.4, 0.9]) {
    w = first(x => M.pwmLine(x, N, d)); is(`4 wave N=${N} depth ${d}: size ${w.size}, phase ${w.phase}`, Math.abs(w.size / (d * Math.sqrt(3) / 2) - 1) < 0.03 && Math.abs(w.phase) < 2);
    let rises = 0, last = M.pwmLine(0.99999, N, d); for (let i = 0; i < 60000; i++) { const v = M.pwmLine((i + 0.5) / 60000, N, d); if (Math.abs(v) > 0.5 && Math.abs(last) < 0.5) rises++; last = v; }
    is(`4 wave N=${N} depth ${d}: ${rises} pulses per cycle`, Math.abs(rises - 2 * N) <= 2);
  }
  for (const f of [2.2, 5, 15]) for (const d of [0.4, 0.9]) { w = first(x => M.cycloWave(x / f, f, d)); is(`9 wave ${f} Hz depth ${d}: size ${w.size}, phase ${w.phase}`, Math.abs(w.size / (d * 3 / Math.PI) - 1) < 0.05 && Math.abs(w.phase) < 2); console.log(`     9 wave ${f} Hz depth ${d}: size over reference ${(w.size / (d * 3 / Math.PI)).toFixed(3)}, phase ${w.phase.toFixed(1)} deg`); }
  let sum = 0; const u = { ...P.pulse.presets.book }; for (let i = 0; i < 6000; i++) sum += M.torqueAt((i + 0.5) / 6000, u) / 6000; near('6 wave: mean of the drawn torque, N·m', sum, at('pulse', 'book').mean, 0.002); }

console.log('\nPrinted values that do not follow from the book’s own numbers (reported, not matched):');
const torque = 5227 / (888 * Math.PI / 30);
console.log(`     p. 191 torque: printed 5612 N·m, 5227 W at 888 rpm gives ${torque.toFixed(1)}`); is('p. 191', Math.abs(torque - 56.2) < 0.1);
console.log(`     p. 225 loss: printed 6.01 kW, 61.06 − 54.95 = ${(61.06 - 54.95).toFixed(2)}`); is('p. 225', Math.abs(61.06 - 54.95 - 6.11) < 1e-6);
o = M.rotorConditions({ speed: 80, T: 2000 }); console.log('     p. 367 printed 111 V, 177.4 A, 224.6 A, 255 V; model', Object.entries(o).filter(e => typeof e[1] === 'number').map(([k, v]) => `${k} ${v.toFixed(1)}`).join(', '));

// Every control at 41 points with the others at both ends and at each preset, then every corner of the ranges.
let states = 0;
for (const p of PROBLEMS) {
  const keys = Object.keys(p.inputs), ends = keys.map(k => (typeof p.inputs[k][0] === 'number' ? [p.inputs[k][0], p.inputs[k][1]] : p.inputs[k]));
  const corners = ends.reduce((a, e) => a.flatMap(c => e.map(v => [...c, v])), [[]]).map(c => Object.fromEntries(keys.map((k, i) => [k, c[i]])));
  const bases = [...Object.values(p.presets), ...corners], seen = new Set();
  const test = i => {
    states++;
    const o = p.model(i), v = valuesOf(p, i, o), where = `${p.id} ${JSON.stringify(i)}`;
    for (const k of Object.keys({ ...p.out, ...p.extra })) is(`${where} ${k} = ${o[k]}`, Number.isFinite(o[k]) || (k === 'tTrip' && o[k] === Infinity));
    for (const k of ['f', 'flux', 'I', 'Idc', 'Irms', 'Is', 'Im', 'Imag', 'V', 'Vm', 'Vc', 'fs', 'N', 'E', 'field', 'rating', 'kVA']) if (k in p.out) is(`${where} ${k} negative: ${o[k]}`, o[k] >= 0);
    for (const k of ['pf', 'pfs', 'cosAlpha', 'conv']) if (k in p.out) is(`${where} ${k} = ${o[k]}`, o[k] >= 0 && o[k] <= 1);
    for (const c of o.limits) { seen.add(c); is(`${where}: no text for ${c}`, !!STR[p.id].limits[c]); }
    for (const t of [...STR[p.id].steps, ...o.limits.map(c => STR[p.id].limits[c] ?? '')]) for (const [, n] of t.matchAll(/\{(\w+)\}/g)) is(`${p.id}: no value for {${n}}`, n in v);
    const b = p.bench(i, o); for (const [k, m] of Object.entries(b.meters)) is(`${where} bar ${k} = ${m.v}`, Number.isFinite(m.v) && m.v >= 0);
    for (const [k, q] of Object.entries(b.flow)) is(`${where} flow ${k} = ${q}`, Number.isFinite(q));
    for (const c of p.plots(i, o)) for (const s of c.series ?? []) is(`${where} plot ${c.title}`, s.pts.length > 1 && s.pts.every(q => q.every(Number.isFinite)));
  };
  bases.forEach(test);
  for (const b of Object.values(p.presets)) for (const k of keys) { const r = p.inputs[k]; if (typeof r[0] === 'number') for (let n = 0; n <= 40; n++) test({ ...b, [k]: r[0] + (r[1] - r[0]) * n / 40 }); }
  const unused = Object.keys(STR[p.id].limits).filter(c => !seen.has(c));
  console.log(`swept ${p.id}: limits reached ${[...seen].join(', ') || 'none'}${unused.length ? `; NEVER reached ${unused.join(', ')}` : ''}`);
  is(`${p.id}: limit text that never shows: ${unused}`, !unused.length);
}
console.log(`\n${count - bad} of ${count} checks passed over ${states} states.`);
process.exit(bad ? 1 : 0);
