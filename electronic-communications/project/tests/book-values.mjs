// Compares the model with the book's printed answers, then sweeps every input. Run: node tests/book-values.mjs
import * as M from '../src/model.mjs';
let pass = 0, fail = 0; const notes = [];
const near = (name, got, want, tol) => { const ok = Math.abs(got - want) <= tol; ok ? pass++ : fail++; console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}: model ${+(+got).toPrecision(6)}, book ${want} (within ${tol})`); };
const differs = (name, got, printed, why) => { const d = Math.abs(got - printed) / Math.abs(printed); notes.push(`DIFFERS ${name}: model ${+(+got).toPrecision(5)}, book ${printed} (${(100 * d).toFixed(1)}% apart). ${why}`); };
const B = (id, extra = {}) => M.MODELS[id]({ ...M.defaults(id), ...extra });
let o;

console.log('1 Decibels'); o = B('decibels');
near('Fig. 2-7 total gain, dB', o.total, 30, 1e-9); near('p. 39 -50 dBm, nW', o.pinW * 1e9, 10, 1e-9);
o = M.powerGainFromVolts(0.09, 1e4, 7.8, 8); near('Ex 2-10 Pin, W', o.pin, 8.1e-7, 1e-12); near('Ex 2-10 Pout, W', o.pout, 7.605, 1e-9); near('Ex 2-10 gain, dB', o.dB, 69.7, 0.05);

console.log('2 Tuned circuit'); o = B('tuned');
near('Q', o.q, 50, 0.05); near('I, A', o.i, 0.2, 0.0005); near('VL, V', o.vl, 100, 0.2); near('VC, V', o.vc, 100, 0.2); near('VR, V', o.vr, 2, 0.005);
near('Ex 2-18 BW, kHz', 16000 / 200, 80, 1e-9);

console.log('3 AM'); o = B('am');
near('Ex 3-4 Pc, W', o.pc, 921.6, 1e-6); near('Ex 3-4 IT, A', o.it, 5.7, 0.05); near('Ex 3-4 PT, W', o.pt, 1295, 0.5); near('Ex 3-4 PSB, W', o.sidebands, 373.4, 0.3); near('Ex 3-6 one sideband, W', o.one, 186.6, 0.05);
near('Ex 3-5 m', M.modulationFromCurrent(5.1, 4.8), 0.51, 0.005);
near('p. 107 500 W at 70%, W each', M.am({ ic: Math.sqrt(500), r: 1, m: 70, mode: 'am' }).one, 61.25, 1e-9);

console.log('4 FM'); o = B('fm');
near('Ex 5-5 mf', o.mf, 6, 1e-9); near('Ex 5-5 sideband pairs', o.n, 9, 0); near('Ex 5-5 BW, kHz', o.bw, 90, 1e-9); near('Ex 5-5 Carson, kHz', o.carson, 70, 1e-9);
o = M.fm({ fd: 6, fm: 3 }); near('p. 162 pairs', o.n, 4, 0); near('p. 162 BW', o.bw, 24, 1e-9); near('p. 162 Carson', o.carson, 18, 1e-9);
const T = { // Fig. 5-8, p. 159, as printed
  0.25: [.98, .12], 0.5: [.94, .24, .03], 1: [.77, .44, .11, .02], 1.5: [.51, .56, .23, .06, .01], 2: [.22, .58, .35, .13, .03], 2.5: [-.05, .50, .45, .22, .07, .02],
  3: [-.26, .34, .49, .31, .13, .04, .01], 4: [-.40, -.07, .36, .43, .28, .13, .05, .02], 5: [-.18, -.33, .05, .36, .39, .26, .13, .05, .02],
  6: [.15, -.28, -.24, .11, .36, .36, .25, .13, .06, .02], 7: [.30, .00, -.30, -.17, .16, .35, .34, .23, .13, .06, .02], 8: [.17, .23, -.11, -.29, -.10, .19, .34, .32, .22, .13, .06, .03],
  9: [-.09, .24, .14, -.18, -.27, -.06, .20, .33, .30, .21, .12, .06, .03, .01], 10: [-.25, .04, .25, .06, -.22, -.23, -.01, .22, .31, .29, .20, .12, .06, .03, .01] };
let good = 0, all = 0;
for (const [x, row] of Object.entries(T)) { const J = M.bessel(+x, 30); row.forEach((v, i) => { all++; if (Math.abs(J[i] - v) <= 0.0101) good++; if (Math.abs(J[i] - v) > 0.0055) differs(`Fig. 5-8 mf=${x} J${i}`, J[i], v, 'Last printed digit.'); });
  let n = 0; J.forEach((v, i) => { if (i && Math.abs(v) >= .01) n = i; }); if (n !== row.length - 1) differs(`Fig. 5-8 mf=${x} pairs`, n, row.length - 1, 'Count of sidebands of 1% or more.'); }
near(`Fig. 5-8 entries within 0.01, of ${all}`, good, all, 0);

o = B('fm'); differs('p. 162 smallest pair Carson leaves out at mf = 6 (J8), % of carrier', 100 * Math.abs(o.J[8]), 2, 'The book says Carson keeps every sideband above 2%. At mf = 6 it leaves out pair 8, at 5.7%.');
o = M.fm({ fd: 1, fm: 4 }); differs('p. 162 Carson over 2 fm N at mf = 0.25', o.carson / o.bw, 1, 'The book says Carson is always the lower of the two. For narrowband FM it is higher.');
console.log('5 Synthesizer'); o = B('synth');
near('Ex 8-3 fref, kHz', o.fref, 100, 1e-9); near('Ex 8-3 R', o.r, 9183, 0); near('Ex 8-3 fo, MHz', o.fo, 918.3, 1e-9);
near('Ex 8-4 fo with A = 64, MHz', B('synth', { a: 64 }).fo, 918.4, 1e-9);
near('p. 250 R', 64 * 203 + 8, 13000, 0); near('counting pulses one by one gives R', o.countsHigh + o.countsLow, o.r, 0);
near('p. 249 coarse step, MHz', M.synth({ div: 10e3 / 30, m: 64, n: 203, a: 0 }).coarse, 1.92, 1e-9);
differs('Ex 8-3 fo if the prescaler really is 31/32, MHz', B('synth', { m: 31 }).fo, 918.3, 'R = MN + A needs the lower modulus, 31. The book multiplies by 32, which fits a 32/33 prescaler.');

console.log('6 Superhet'); o = B('superhet'); const hi = B('superhet', { fs: 224 });
near('Ex 9-1 LO low, MHz', o.lo1, 230.7, 1e-9); near('Ex 9-1 LO high', hi.lo1, 234.7, 1e-9); near('Ex 9-1 second LO', o.lo2, 12.2, 1e-9); near('Ex 9-1 image low', o.image, 241.4, 1e-9); near('Ex 9-1 image high', hi.image, 245.4, 1e-9);
o = M.superhet({ fs: 25, if1: .5, if2: .1, q: 10, stages: 1 }); near('p. 308 image', o.image, 26, 1e-9); near('p. 308 BW', o.bw, 2.5, 1e-9);
near('p. 308 Q = 10 leaves the image inside the 3-dB band (1 = yes)', +(o.rej < 3.01), 1, 0); near('p. 308 Q = 20 puts it outside (1 = yes)', +(M.rejection(20, 25, 26) > 3.01), 1, 0);

console.log('7 Noise'); o = B('noise');
near('Ex 9-6 vn, uV', o.vn, 2.75, 0.005); near('Ex 9-6 Pn, pW', o.pn, 0.1, 0.005); near('Ex 9-6 Ps, pW', o.ps, 0.918, 0.001); near('Ex 9-6 S/N', o.sn, 9.18, 0.1); near('Ex 9-6 S/N, dB', o.snDb, 9.63, 0.05); near('Ex 9-6 NR', o.nr, 1.9, 0.01); near('Ex 9-6 S/N out', o.out, 4.83, 0.05); near('Ex 9-6 TN, K', o.tn, 261, 2);
near('Ex 9-4 kTB, W', M.K_BOLTZMANN * 305.2 * 3e4, 1.26e-16, 1e-18); near('Ex 9-5 NF, dB', 10 * Math.log10(8 / 6), 1.25, 0.005);
differs('Ex 9-6 input noise power by the p. 318 formula kTB, pW', o.ktb, 0.1, 'The example uses 4kTB, the open-circuit noise voltage squared over R. The section gives kTB, one quarter of that.');

console.log('8 TDM'); o = B('tdm');
near('Ex 10-2 data channels', o.data, 15, 0); near('Ex 10-2 bits per frame', o.frame, 96, 0); near('Ex 10-2 rate, kHz', o.rate, 336, 1e-9);
o = M.tdm({ ch: 24, bits: 8, fs: 8, sync: 'bit' }); near('T-1 bits', o.frame, 193, 0); near('T-1 rate, kHz', o.rate, 1544, 1e-9); near('T-1 frame, us', o.tframe, 125, 1e-9);
differs('p. 370 half a T-1 line, kbps', 1544 / 2, 722, 'Swapped digit in the book.');

console.log('9 Line'); o = B('line'); const e1 = B('line', { rl: 93, xl: 0 });
near('wavelength in cable, ft', o.lambda, 4.64, 0.005); near('cable length, wavelengths', o.waves, 5.17, 0.005); near('load r', o.rn, 0.75, 0.005); near('load x', o.xn, 0.56, 0.005); near('Example 2 SWR', o.swr, 2, 0.05); near('Example 1 SWR', e1.swr, 1.74, 0.005);
const chart = 'The book reads this off the printed chart with a ruler. Computed exactly here.';
differs('Example 2 Rin, ohm', o.rin, 93.6, chart); differs('Example 2 Xin, ohm', o.xin, -29.4, chart); differs('Example 1 Rin, ohm', e1.rin, 36.4, chart); differs('Example 1 Xin, ohm', e1.xin, -18.725, chart);
const mis = (r1, x1, r2, x2) => Math.hypot(r1 - r2, x1 - x2) / Math.hypot(r2, x2);
near('Example 2 chart reading within 5% of the exact impedance (1 = yes)', +(mis(93.6, -29.4, o.rin, o.xin) < 0.05), 1, 0); near('Example 1 chart reading within 5% (1 = yes)', +(mis(36.4, -18.725, e1.rin, e1.xin) < 0.05), 1, 0);
near('Ex 13-5 load, ohm', M.swrResistive(3.05, 75)[0], 228.75, 1e-9); near('Ex 13-5 other load, ohm', M.swrResistive(3.05, 75)[1], 24.59, 0.005);

console.log('10 Fiber'); o = B('fiber');
near('loss, dB', o.loss, 29.2, 1e-9); near('power ratio', 10 ** 2.92, 831.8, 0.1); near('Pr, uW', o.pr, 0.036, 0.0005); near('Pr at 1 mW, uW', B('fiber', { pt: 1000 }).pr, 1.2, 0.005); near('Rmax, Mbps', o.rmax, 4.1666, 0.0001);
near('fails at 30 uW (0 = fails)', +o.works, 0, 0); near('works at 1 mW (1 = works)', +B('fiber', { pt: 1000 }).works, 1, 0);
differs('p. 745 loss of 5 km at 3.75 dB/km, dB', 5 * 3.75, 56.25, 'The book multiplies by 15 instead of 5.');
differs('Fig. 19-23 power left after 8 dB, %', 10 ** -.8 * 100, 14, 'Misprint in the table.');
differs('p. 745 feet in a kilometre', 1000 / .3048, 3274, 'The book rounds 1 km to 0.62 mi.');

console.log('Sweeps');
let states = 0, bad = 0;
const allFinite = (v) => typeof v === 'number' ? Number.isFinite(v) : Array.isArray(v) ? v.every(allFinite) : true;
const rules = {
  decibels: (i, r) => r.poutW > 0 && Math.abs(r.levels[3] - i.pin - r.total) < 1e-9,
  tuned: (i, r) => r.i <= r.ipeak * (1 + 1e-9) && r.f1 < r.fr && r.f2 > r.fr && Math.abs(r.f2 - r.f1 - r.bw) < 1e-6 && Math.abs(Math.hypot(r.vr, r.vl - r.vc) - i.vs) < 1e-6,
  am: (i, r) => r.pt >= 0 && r.useful >= 0 && r.useful <= 100 && (i.mode !== 'am' || r.useful <= 33.34),
  fm: (i, r) => Math.abs(r.J.reduce((s, v, k) => s + (k ? 2 : 1) * v * v, 0) - 1) < 1e-9 && r.n >= 1 && r.carsonShare > 90 && r.carsonShare <= 100 + 1e-9,
  synth: (i, r) => i.a <= i.n && r.r === r.countsHigh + r.countsLow,
  superhet: (i, r) => r.rej >= 0 && i.if2 < i.if1 && Math.abs(r.image - r.lo1 - (r.lo1 - i.fs)) < 1e-9,
  noise: (i, r) => r.outDb <= r.snDb + 1e-9 && r.tn >= 0,
  tdm: (i, r) => r.data >= 1 && r.frame > 0,
  line: (i, r) => r.g < 1 && r.swr >= 1 && r.rin > 0 && Math.abs(Math.hypot(r.ir, r.ii) - r.g) < 1e-9,
  fiber: (i, r) => r.pr > 0 && r.pr < i.pt && r.rmax > 0,
};
for (const [id, spec] of Object.entries(M.INPUTS)) {
  const vals = Object.fromEntries(Object.entries(spec).map(([k, s]) => [k, Array.isArray(s[1]) ? s[1] : Array.from({ length: 9 }, (_, j) => s[1] + (s[2] - s[1]) * j / 8)]));
  let combos = [{}]; for (const k in vals) combos = combos.flatMap((c) => vals[k].map((v) => ({ ...c, [k]: v })));
  for (const k in spec) if (!Array.isArray(spec[k][1])) for (let v = spec[k][1]; v <= spec[k][2] + 1e-9; v += spec[k][3]) combos.push({ ...M.defaults(id), [k]: v });
  let b = 0; for (const c of combos) { states++; const r = M.MODELS[id](c); if (!Object.values(r).every(allFinite) || !rules[id](c, r)) { if (!b) console.log('first bad state', id, c, r); b++; } }
  bad += b; console.log(`${b ? 'FAIL' : 'ok  '} ${id}: ${combos.length} states, ${b} bad`);
}
console.log('\n' + notes.join('\n'));
console.log(`\n${pass} book checks passed, ${fail} failed. ${states} swept states, ${bad} bad. ${notes.length} places where the book differs.`);
process.exit(fail || bad ? 1 : 0);
