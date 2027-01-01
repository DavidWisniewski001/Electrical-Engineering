// Compares the model with the answers printed in the book, then sweeps every input.
// Expected values were typed from the page images, not from the model.
import * as M from '../src/model.mjs';
let pass = 0; const fails = [];
const eq = (name, got, want) => { const a = JSON.stringify(got), b = JSON.stringify(want); if (a === b) pass++; else fails.push(`${name}: got ${a}, book ${b}`); };
const ok = (name, c) => { if (c) pass++; else fails.push(name); };
const rng = (a, b, s = 1) => Array.from({ length: Math.floor((b - a) / s + 1e-9) + 1 }, (_, i) => a + i * s);
const lit = (env, l) => (l.endsWith("'") ? 1 - env[l.slice(0, -1)] : env[l]);

// Problem 1.7, answers on page 730
for (const [part, A, B, a, b, first, carry, over] of [
  ['a', 21, 11, '010101', '001011', '100000', 0, true], ['b', -14, -32, '110010', '100000', '010010', 1, true],
  ['c', -25, 18, '100111', '010010', '111001', 0, false], ['d', -12, 13, '110100', '001101', '000001', 1, false],
  ['e', -11, -21, '110101', '101011', '100000', 1, false]]) {
  const o = M.signedAdd({ A, B, n: 6, system: 'twos' });
  eq(`1.7(${part}) 2's`, [M.binary(o.a, 6), M.binary(o.b, 6), M.binary(o.code, 6), o.carryOut, o.overflow], [a, b, first, carry, over]);
}
for (const [part, A, B, a, b, first, carry, last, over] of [
  ['a', 21, 11, '010101', '001011', '100000', 0, '100000', true], ['c', -25, 18, '100110', '010010', '111000', 0, '111000', false],
  ['d', -12, 13, '110011', '001101', '000000', 1, '000001', false], ['e', -11, -21, '110100', '101010', '011110', 1, '011111', true]]) {
  const o = M.signedAdd({ A, B, n: 6, system: 'ones' });
  eq(`1.7(${part}) 1's`, [M.binary(o.a, 6), M.binary(o.b, 6), M.binary(o.first, 6), o.carryOut, M.binary(o.code, 6), o.overflow], [a, b, first, carry, last, over]);
}
eq("1.7(b) 1's: -32 cannot be written", M.signedAdd({ A: -14, B: -32, n: 6, system: 'ones' }).valid, false);
eq('1.8 range', [M.signedRange(8, 'twos'), M.signedRange(8, 'ones')], [{ min: -128, max: 127 }, { min: -127, max: 127 }]);

// Problem 4.2, answers on page 733: long and short forms agree at every flow with a healthy sensor
for (const flow of rng(0, 60)) { const o = M.flowSensor({ flow }); ok(`4.2 at ${flow}`, o.Yshort === o.Ywant && o.Ylong === o.Ywant && o.Zshort === o.Zwant && o.Zlong === o.Zwant); }

// Problem 5.5, answers on page 735
const book55 = { ops: ['OR', 'XOR', 'AND', 'EQU'], C1: 0, C2: 0, X1: 0, X2: 0 };
const o55 = M.functionUnit(book55);
eq('5.5(a) truth table', rng(0, 15).map(m => (o55.minterms.includes(m) ? 1 : 0)), [0, 1, 1, 1, 0, 1, 1, 0, 0, 0, 0, 1, 1, 0, 0, 1]);
const name = t => M.termLiterals(t, ['C1', 'C2', 'X1', 'X2']).map(l => l.name + (l.neg ? "'" : '')).join('');
const always = ["C1'X1'X2", "C1'X1X2'", 'C1X1X2', "C1C2X1'X2'"]; // the book prints the second one as C1'X1X1'
eq('5.5(b) essential terms (with the misprint corrected)', o55.essential.map(name).sort(), [...always].sort());
eq('5.5(b) three choices for the last term', o55.covers.map(c => c.map(name).filter(x => !always.includes(x)).join()).sort(), ["C1'C2'X1", "C1'C2'X2", "C2'X1X2"].sort());
const printed = rng(0, 15).filter(m => { const C1 = M.bit(m, 3), C2 = M.bit(m, 2), X1 = M.bit(m, 1), X2 = M.bit(m, 0), n = x => 1 - x; return (n(C1) & n(X1) & X2) | (n(C1) & X1 & n(X1)) | (C1 & X1 & X2) | (C1 & C2 & n(X1) & n(X2)) | (n(C1) & n(C2) & X2); });
const missing = o55.minterms.filter(m => !printed.includes(m));
console.log(`Known misprint, page 735, 5.5(b): the expression as printed misses minterms ${missing.join(', ')}.`);
eq('5.5(b) as printed really is wrong', missing, [2, 6]);
// Problem 5.6(a), page 735, as a second check of the minimizer
const nm = t => M.termLiterals(t, ['a', 'b', 'c', 'd']).map(l => l.name + (l.neg ? "'" : '')).join('');
const o56 = M.minimumCovers([0, 1, 3, 5, 6, 7, 11, 12, 14], 4);
eq('5.6(a) essential', o56.essential.map(nm).sort(), ["a'd", "a'b'c'", "b'cd", "abd'"].sort());
eq('5.6(a) choices', o56.covers.map(c => c.map(nm).filter(x => ["a'bc", "bcd'"].includes(x)).join()).sort(), ["a'bc", "bcd'"].sort());

// Problem 7.1, page 218 and answers on page 737
for (const form of ['sop', 'pos', 'three']) for (const family of ['andor', 'inverting'])
  eq(`7.1 ${form} ${family} gives f`, rng(0, 15).filter(m => M.levels({ form, family, a: M.bit(m, 3), b: M.bit(m, 2), c: M.bit(m, 1), d: M.bit(m, 0), tp: 5 }).f), M.F71);
const env71 = m => ({ a: M.bit(m, 3), b: M.bit(m, 2), c: M.bit(m, 1), d: M.bit(m, 0) });
for (const [k, sums] of [[1, ["a c d'", "a' c' d'"]], [2, ["a c d'", "b c' d'"]], [3, ["b' c d'", "a' c' d'"]], [4, ["b' c d'", "b c' d'"]]])
  eq(`7.1(a) printed form ${k}`, rng(0, 15).filter(m => ['a b', "a' b'", ...sums].every(s => s.split(' ').some(l => lit(env71(m), l)))), M.F71);
const base71 = { family: 'andor', a: 0, b: 1, c: 0, d: 0, tp: 5 };
eq('7.1(b) twelve gate inputs, three levels', [M.levels({ ...base71, form: 'three' }).inputs, M.levels({ ...base71, form: 'three' }).levels], [12, 3]);
eq('7.1 a minimum two-level sum of products has four terms', M.minimumCovers(M.F71, 4).covers.map(c => M.sopCost(c)), [{ gates: 5, inputs: 16 }]);

// Problem 8.3, answers on page 739
const book83 = { A: 0, B: 1, D: 1, fall: 1, tInv: 1, tGate: 2, fix: 0, inertial: 0 }, o83 = M.hazard(book83);
eq('8.3(a) glitch from 6 to 7 ns', [o83.start, o83.stop, o83.before, o83.after], [6, 7, 1, 1]);
eq('8.3(b) with the extra term', M.hazard({ ...book83, fix: 1 }).waves.G, [[0, 1]]);
// Page 235: inertial gates of 10 ns pass the glitch only if the inverter takes more than 10 ns
ok('8.4 inertial rule', !M.hazard({ ...book83, tGate: 10, tInv: 10, inertial: 1 }).glitch && M.hazard({ ...book83, tGate: 10, tInv: 10.5, inertial: 1 }).glitch);

// Problem 9.24 has no printed answer: checked against equation 9-1 (page 261) and the table of Figure 9-14 (page 267)
for (const m of rng(0, 63)) { const o = M.busMux({ A: M.bit(m, 5), B: M.bit(m, 4), I: [3, 2, 1, 0].map(i => M.bit(m, i)) }); ok(`9.24 row ${m}`, o.bus === o.formula && o.drivers === 1); }
const V = ['X', 0, 1, 'Z'];
eq('Figure 9-14 table', V.map(s1 => V.map(s2 => M.resolveBus([s1, s2]))), [['X', 'X', 'X', 'X'], ['X', 0, 'X', 0], ['X', 'X', 1, 1], ['X', 0, 1, 'Z']]);

// Problem 11.3, answers on page 751
const book113 = { pulseS: 1, pulseR: 1, offset: 0, again: 1, dP: 10, dQ: 10 }, o113 = M.latch(book113);
eq('11.3 P', o113.waves.P, [[0, 1], [60, 0], [110, 1], [120, 0], [130, 1], [140, 0]]);
eq('11.3 Q', o113.waves.Q, [[0, 0], [110, 1], [120, 0], [130, 1], [140, 0], [150, 1]]);
ok('Section 11.2: set, then hold', (o => o.Q === 1 && o.P === 0 && o.settled)(M.latch({ ...book113, pulseR: 0, again: 0 })));
ok('Section 11.2: equal delays keep oscillating', !M.latch({ ...book113, again: 0 }).settled);

// Problem 12.1, answers on page 755: clear once, then add on three rising edges
for (const Y of rng(0, 21)) for (const start of [0, 17, 63]) ok(`12.1 Y=${Y}`, M.accumulator({ Y, start, Ad: [1, 1, 1, 0, 0], clear: 1, edge: 5 }).final === 3 * Y);

// Problems 12.7 and 12.8, page 403 and answers on page 756
for (const type of ['D', 'T', 'JK', 'SR']) {
  eq(`12.7/12.8 ${type} sequence`, M.counter({ type, start: 1, edge: 0, edges: 7 }).states, [1, 3, 2, 6, 7, 5, 4, 1]);
  for (const s of rng(0, 7)) { const i = M.counterStep(type, s).inputs; if (type === 'SR') ok(`SR never both 1, state ${s}`, Object.values(i).every(([a, b]) => !(a && b))); }
}
eq('next state from 000', ['D', 'T', 'JK', 'SR'].map(t => M.binary(M.counterStep(t, 0).next, 3)), ['011', '110', '110', '010']);

// Section 14.1: sequence (14-1) on page 458, Table 14-1, Table 14-3 and Figure 14-7
const s = t => t.replace(/ /g, '').split('').map(Number);
const det = (X, machine, overlap) => M.detector({ machine, overlap, bits: s(X), slot: 0 });
eq('(14-1) Mealy', det('0011011001010100', 'mealy', 1).Z, s('0000010000010100'));
eq('(14-1) Moore, read after each edge', det('0011011001010100', 'moore', 1).after, s('0000010000010100'));
const X147 = '010 101 011 101 010 101';
for (const machine of ['mealy', 'moore']) { const k = machine === 'mealy' ? 'Z' : 'after';
  eq(`Figure 14-7 overlapping ${machine}`, det(X147, machine, 1)[k], s('000 101 010 001 010 101'));
  eq(`Figure 14-7 nonoverlapping ${machine}`, det(X147, machine, 0)[k], s('000 100 010 001 000 100')); }
for (const [st, x] of [[0, 0], [0, 1], [1, 0], [1, 1], [2, 0], [2, 1]]) { // D_A = X'B, D_B = X, Z = XA on page 460
  const m = M.MACHINES.mealy, A = +m.code[st][0], B = +m.code[st][1];
  eq(`page 460 equations S${st} X=${x}`, m.code[m.next[st][x]] + m.out(st, x), `${(1 - x) & B}${x}${x & A}`); }
const T143 = [[0, 1], [2, 1], [0, 3], [2, 1]]; // Table 14-3, page 461
eq('Table 14-3', M.MACHINES.moore.next, T143);
// Table 14-4 on page 462 should be Table 14-3 with AB written in, but one entry differs.
const T144 = { '00': ['00', '01'], '01': ['11', '01'], 11: ['00', '01'], 10: ['11', '01'] }, code = M.MACHINES.moore.code;
const differ = T143.flatMap((row, st) => row.flatMap((n, x) => (T144[code[st]][x] === code[n] ? [] : [`AB=${code[st]} X=${x}: printed ${T144[code[st]][x]}, Table 14-3 needs ${code[n]}`])));
console.log(`Known misprint, page 462, Table 14-4: ${differ.join('; ')}.`);
eq('Table 14-4 differs from Table 14-3 in one entry', differ.length, 1);

const booked = pass;
// ---------- Sweeps: no NaN, infinity or impossible state ----------
let states = 0;
const finite = (v, path = '') => { if (typeof v === 'number') { if (!Number.isFinite(v)) throw new Error('not finite at ' + path); } else if (v === undefined) throw new Error('undefined at ' + path); else if (v && typeof v === 'object') for (const k in v) finite(v[k], path + '.' + k); };
const sweep = (label, fn, axes, extra) => { const keys = Object.keys(axes); const go = (i, s) => {
  if (i === keys.length) { states++; try { const o = fn(s); finite(o); if (extra && !extra(o, s)) throw new Error('impossible state'); } catch (e) { fails.push(`${label} ${JSON.stringify(s)}: ${e.message}`); } return; }
  for (const v of axes[keys[i]]) go(i + 1, { ...s, [keys[i]]: v }); }; go(0, {}); };
const B2 = [0, 1];
sweep('p1', M.signedAdd, { A: rng(-40, 40), B: rng(-40, 40), n: [4, 5, 6, 7, 8], system: ['twos', 'ones'] }, o => !o.valid || (o.overflow === (o.trueSum < o.range.min || o.trueSum > o.range.max) && (o.overflow || o.result === o.trueSum)));
sweep('p2', M.flowSensor, { flow: rng(0, 60), fault: M.FAULTS });
const opn = Object.keys(M.OPS);
sweep('p3', M.functionUnit, { ops: opn.flatMap(a => opn.flatMap(b => opn.flatMap(c => opn.map(d => [a, b, c, d])))), C1: [1], C2: B2, X1: B2, X2: [1], pick: [0, 2] }, (o) => o.minterms.every(m => o.terms.some(t => M.covers(t, m))) && !rng(0, 15).some(m => !o.minterms.includes(m) && o.terms.some(t => M.covers(t, m))) && (o.active.includes(1) ? 1 : 0) === o.Z);
sweep('p4', M.levels, { form: ['sop', 'pos', 'three'], family: ['andor', 'inverting'], a: B2, b: B2, c: B2, d: B2, tp: rng(1, 20) });
sweep('p5', M.hazard, { A: B2, B: B2, D: B2, fall: B2, tInv: rng(0, 6, 0.5), tGate: rng(0.5, 6, 0.5), fix: B2, inertial: B2 }, (o, s) => { const g = c => (s.B & c) | ((1 - c) & (1 - s.A) & s.D) | (s.fix & (1 - s.A) & s.B & s.D); return o.after === g(s.fall ? 0 : 1) && o.before === g(s.fall ? 1 : 0) && !(s.fix && o.glitch) && o.waves.G.at(-1)[0] <= o.end; });
sweep('p6', M.busMux, { A: B2, B: B2, I: rng(0, 15).map(m => M.bitsOf(m, 4)), stuck: [-1, 0, 1, 2, 3], enabled: B2 });
sweep('p7', M.latch, { pulseS: B2, pulseR: B2, offset: rng(-20, 20), again: B2, dP: rng(5, 20), dQ: rng(5, 20) }, o => !o.settled || o.Q === M.latchNext(o.waves.S.at(-1)[1], o.waves.R.at(-1)[1], o.Q));
sweep('p8', M.accumulator, { Y: rng(0, 63), start: [0, 1, 17, 40, 63], Ad: rng(0, 31).map(m => M.bitsOf(m, 5)), clear: rng(0, 5), edge: rng(0, 5) }, o => o.steps.every(x => x.X >= 0 && x.X < 64));
sweep('p9', M.counter, { type: ['D', 'T', 'JK', 'SR'], start: rng(0, 7), edge: rng(0, 10) }, o => o.states.slice(1).every(x => M.COUNT_ORDER.includes(x)));
sweep('p10', M.detector, { machine: ['mealy', 'moore'], overlap: B2, bits: rng(0, 65535, 7).map(m => M.bitsOf(m, 16)), slot: [0, 7, 15] }, (o, s) => { // compare with a direct search for 101
  let last = -9; const want = s.bits.map((x, i) => { const hit = i > 1 && x && !s.bits[i - 1] && s.bits[i - 2] && (s.overlap || i - last > 2); if (hit) last = i; return hit ? 1 : 0; });
  return JSON.stringify(s.machine === 'mealy' ? o.Z : o.after) === JSON.stringify(want); });

console.log(`${booked} comparisons with the book passed. ${states} input states swept.`);
if (fails.length) { console.log(`${fails.length} FAILED`); fails.slice(0, 20).forEach(f => console.log('  ' + f)); process.exit(1); }
