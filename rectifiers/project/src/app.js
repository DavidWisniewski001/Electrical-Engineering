// Page logic: controls, live numbers, plots and questions. Physics is in model.mjs, drawing in figures.js, words in strings.js.
import * as M from './model.mjs';
import { scene, SIZE } from './figures.js';
import { S } from './strings.js';

const range = (min, max, step, def, unit, sym, extra = {}) => ({ min, max, step, def, unit, sym, ...extra });
const pick = (values, def, sym = '') => ({ values, def, sym });
const wave = (list, seconds, k = 1e3) => list.map((y, i) => [(i / (list.length - 1)) * seconds * k, y]);
const thin = (points, n = 360) => (points.length <= n ? points : points.filter((_, i) => i % Math.ceil(points.length / n) === 0 || i === points.length - 1));
const peakOf = a => a.reduce((x, y) => Math.max(x, y), 0);
const BREAK = 1.1; // assumed breakdown, times the rating

/** One entry per problem. compute -> r; vals -> numbers for the text; outs -> table rows [key, unit, pin]; fig -> numbers for the drawing. */
export const PROBLEMS = {
  plate: {
    part: 'A', try: { thickness: 0.125 },
    params: { mount: pick(['short', 'long', 'flat'], 'short'), thickness: pick([0.03125, 0.0625, 0.125, 0.25], 0.03125, 't'), ts: range(80, 150, 5, 120, '°C', 'T<sub>S</sub>'), ta: range(20, 70, 5, 60, '°C', 'T<sub>A</sub>'), emissivity: range(0.05, 0.95, 0.05, 0.9, '', 'ε'), ri: range(0.22, 1.5, 0.02, 0.22, 'in', 'r<sub>i</sub>') },
    compute: s => M.plate(s),
    vals: (s, r) => { const e = M.finProfile(s.ri, r.ro, r.R, r.ro); return { ...r, hcm: r.hc * 1e3, hrm: r.hr * 1e3, edge: s.ta + r.rise * e, edgeShare: e * 100, ta: s.ta }; },
    outs: [['watts', 'W', 4], ['rSA', '°C/W', 2], ['eta', '%', 3], ['rConv', '°C/W'], ['rRad', '°C/W'], ['ta', '°C', 5]],
    fig: (s, r) => ({ ...s, watts: r.watts, ...Object.fromEntries([75, 50, 25].map(q => ['r' + q, M.radiusAt(q / 100, s.ri, r.ro, r.R)])) }),
    pins: { 1: 'ts', 3: 'eta' },
    plots: (s, r, t) => [{ ...t.plot, xu: 'in', yu: '°C', series: [{ pts: Array.from({ length: 60 }, (_, i) => { const x = s.ri + ((r.ro - s.ri) * i) / 59; return [x, s.ta + r.rise * M.finProfile(s.ri, r.ro, r.R, x)]; }) }], y0: false, xr: [0, 2.8] }],
    say: () => ['ok'],
  },
  pulses: {
    part: 'A', try: {},
    params: { p1: range(0, 120, 5, 80, 'W', 'P<sub>1</sub>'), p2: range(0, 120, 5, 40, 'W', 'P<sub>2</sub>'), p3: range(0, 120, 5, 60, 'W', 'P<sub>3</sub>'), gap: range(0.05, 2, 0.05, 0.2, 'ms', ''), w2: range(0.2, 3, 0.1, 1, 'ms', ''), rth: range(10, 60, 1, 31, '°C/W', 'R<sub>θJL</sub>'), reading: pick(['used', 'axis'], 'used') },
    compute: s => M.pulses(s),
    vals: (s, r, t) => { const [a, b, c] = r.ends; return { peak: r.peak, a1: a.rise, a2: b.rise, a3: c.rise, e2: r.energy[1], which: t.which[r.hottest], t1: r.t[1], t3: r.t[3], t5: r.t[5], own2: b.parts[1], left2: b.parts[0], own3: c.parts[2], left3: c.parts[0] + c.parts[1], tj75: 75 + r.peak }; },
    outs: [['peak', '°C', 8], ['a1', '°C', 5], ['a2', '°C', 6], ['a3', '°C', 7], ['e2', 'mJ', 3]],
    fig: (s, r) => ({ ...s, t1: r.t[1], t2: r.t[2], t3: r.t[3], t4: r.t[4], t5: r.t[5], t6: r.t[5], a1: r.ends[0].rise, a2: r.ends[1].rise, a3: r.ends[2].rise, hot: r.hottest, peak: r.peak }),
    plots: (s, r, t) => [{ ...t.plot, xu: 'ms', yu: '°C', series: [{ pts: [...new Set([...Array.from({ length: 260 }, (_, i) => (i / 259) * (r.t[5] + 1.5)), ...r.t])].sort((a, b) => a - b).map(x => [x, Math.max(0, r.rise(x))]) }] }],
    say: (s, r) => (r.peak > 90 ? ['hot', 'warn'] : ['ok']),
  },
  runaway: {
    part: 'A', try: { rth: 40 },
    params: { ta: range(10, 80, 1, 30, '°C', 'T<sub>A</sub>'), rth: range(5, 60, 1, 25, '°C/W', 'R<sub>θJA</sub>'), scale: range(0.25, 3, 0.05, 1, '×', '') },
    compute: s => M.runaway(s),
    vals: (s, r, t) => { const v = { tj: r.tj, watts: r.watts, taMax: r.taMax, margin: r.stable ? r.margin : null, over: -r.margin, tEdge: r.tEdge, ta: s.ta, inv: 1 / s.rth, pEdge: M.heatMade(r.tEdge, s.scale) }; return { ...v, settle: fill(t.settle[r.stable ? 'ok' : 'bad'], { ...s, ...v }) }; },
    outs: [['tj', '°C', 4], ['watts', 'W', 6], ['taMax', '°C', 3], ['margin', '°C'], ['tEdge', '°C']],
    fig: (s, r) => ({ ...s, tj: r.stable ? r.tj : 150, taMax: r.taMax, tEdge: r.tEdge, watts: r.stable ? r.watts : 3, runs: r.stable ? 0 : 1 }),
    pins: { 2: 'rth' },
    plots: (s, r, t) => { const xs = Array.from({ length: 100 }, (_, i) => 10 + i * 1.2); return [{ ...t.plot, xu: '°C', yu: 'W', yr: [0, 3], xr: [10, 130], series: [{ name: t.plot.made, pts: xs.map(x => [x, M.heatMade(x, s.scale)]) }, { name: t.plot.gone, pts: xs.filter(x => x >= s.ta).map(x => [x, (x - s.ta) / s.rth]) }], marks: r.stable ? [[r.tj, r.watts]] : [] }]; },
    say: (s, r) => (!r.stable ? ['bad', 'bad'] : r.margin < 5 ? ['thin', 'warn'] : ['ok']),
  },
  phases: {
    part: 'B', base: 'start', try: { circuit: 'bridge' },
    params: { circuit: pick(['single', 'star', 'bridge', 'twelve'], 'star'), volts: range(24, 300, 1, 100, 'V', 'V<sub>DC</sub>'), amps: range(5, 100, 1, 30, 'A', 'I<sub>DC</sub>') },
    compute: s => M.polyphase(s),
    vals: (s, r) => ({ ...r, ripple: r.ripple * 100, ripV: r.ripple * s.volts, h1: 100 * M.singleHarmonic(1, r.m), pivRatio: r.inverse / s.volts, wave: 0, on: 0 }),
    outs: [['ripple', '%', 5], ['rippleHz', 'Hz'], ['inverse', 'V', 3], ['average', 'A'], ['rms', 'A', 2], ['legs', '']],
    fig: (s, r) => ({ legs: r.legs, ripple: r.ripple, inverse: r.inverse }),
    pins: { 1: 'circuit', 4: 'volts' },
    plots: (s, r, t) => [{ ...t.plot, xu: 'ms', yu: 'V', series: [{ pts: thin(wave(r.wave, 1 / 60)) }] }],
    say: () => ['ok'],
  },
  filter: {
    part: 'B', try: { c: 1000 },
    params: { c: range(100, 12000, 100, 500, 'µF', 'C', { log: true }), rs: range(0.2, 5, 0.1, 1, 'Ω', 'R<sub>S</sub>'), rl: range(10, 500, 1, 28, 'Ω', 'R<sub>L</sub>', { log: true }), ifsm: range(20, 200, 5, 60, 'A', 'I<sub>FSM</sub>') },
    compute: s => ({ ...M.capacitorBridge({ vm: 50, rs: s.rs, c: s.c * 1e-6, rl: s.rl }), ...(({ amps, tau }) => ({ surge: amps, tau: tau * 1e3 }))(M.inrush({ vm: 50, rs: s.rs, c: s.c * 1e-6 })) }),
    vals: (s, r) => ({ surge: r.surge, tau: r.tau, dc: r.dc, ratio: r.dcRatio, ripple: r.ripple * 100, peak: r.peak, secondary: r.lineRms, ifsm: s.ifsm, amps: r.loadAmps, dAvg: r.diodeAverage, peakRatio: r.peakRatio, va: (r.lineRms * 50) / Math.SQRT2, load: r.dc * r.loadAmps }),
    outs: [['surge', 'A', 6], ['tau', 'ms'], ['dc', 'V', 4], ['ripple', '%'], ['peak', 'A', 3], ['secondary', 'A', 1]],
    fig: (s, r) => ({ rs: s.rs, c: s.c, dcShare: r.dcRatio, amps: r.loadAmps, surge: r.surge, ifsm: s.ifsm }),
    pins: { 2: 'rs', 5: 'rl' },
    plots: (s, r, t) => [
      { ...t.plot, xu: 'ms', yu: 'V', yr: [0, 60], series: [{ name: t.plot.cap, pts: thin(wave(r.v, 1 / 60)) }, { name: t.plot.wave, pts: thin(wave(r.v.map((_, k) => 50 * Math.abs(Math.sin((2 * Math.PI * k) / 1440))), 1 / 60)) }] },
      { ...t.plot2, xu: 'ms', yu: 'A', series: [{ pts: thin(wave(r.i.map(Math.abs), 1 / 60)) }] }],
    say: (s, r) => (r.surge > s.ifsm ? ['high', 'bad'] : r.tau > 8.33 ? ['long', 'warn'] : ['ok']),
  },
  line: {
    part: 'B', base: 'start', try: { zr: 10 },
    params: { zr: range(0.5, 20, 0.5, 1, '%', 'Z<sub>R</sub>'), watts: range(100, 1500, 50, 500, 'W', 'P') },
    compute: s => M.lineCurrent({ vrms: 120, watts: s.watts, zr: s.zr / 100 }),
    vals: (s, r) => ({ pf: r.powerFactor, lineRms: r.lineRms, peak: r.peak, h3: r.harmonics[0] * 100, h5: r.harmonics[1] * 100, average: r.diodeAverage, allowed: M.RMS_LIMIT / r.form, form: r.form, z: r.z, ls: r.ls * 1e3, angle: r.angle / 2, sine: r.sineAmps }),
    outs: [['pf', '', 6], ['lineRms', 'A', 1], ['peak', 'A'], ['h3', '%', 5], ['h5', '%'], ['average', 'A', 3], ['allowed', 'A']],
    fig: (s, r) => ({ zr: s.zr / 100, dcShare: Math.min(1, r.dcRatio), h3: r.harmonics[0], h5: r.harmonics[1], h7: r.harmonics[2], h9: r.harmonics[3], h11: r.harmonics[4], pf: r.powerFactor }),
    pins: { 2: 'zr', 7: 'watts' },
    plots: (s, r, t) => [{ ...t.plot, xu: 'ms', yu: 'A', series: [{ name: t.plot.now, pts: thin(wave(r.i, 1 / 60)) }, { name: t.plot.sine, pts: thin(wave(r.i.map((_, k) => Math.SQRT2 * r.sineAmps * Math.sin((2 * Math.PI * k) / 1440)), 1 / 60)) }] }],
    say: () => ['ok'],
  },
  doubler: {
    part: 'B', try: { kind: 'cascade' },
    params: { kind: pick(['full', 'cascade'], 'full'), vrms: range(90, 130, 1, 117, 'V', 'V<sub>line</sub>'), rs: range(5, 100, 1, 20, 'Ω', 'R<sub>S</sub>'), c: range(5, 100, 1, 20, 'µF', 'C'), rl: range(300, 5000, 50, 1000, 'Ω', 'R<sub>L</sub>', { log: true }) },
    compute: s => M.doubler({ kind: s.kind, vrms: s.vrms, rs: s.rs, c: s.c * 1e-6, rl: s.rl }),
    vals: (s, r) => ({ dc: r.dc, ripple: r.ripple * 100, rippleHz: r.rippleHz, surge: r.vm / s.rs, c1: peakOf(r.va), c2: peakOf(r.vb), inverse: r.inverse, amps: r.loadAmps, ratio: r.ratio, vm: r.vm, wcr: r.wcr }),
    outs: [['dc', 'V', 8], ['ripple', '%'], ['rippleHz', 'Hz'], ['surge', 'A', 2], ['c1', 'V', 5], ['c2', 'V', 6], ['inverse', 'V', 3], ['amps', 'A', 7]],
    fig: (s, r) => ({ rs: s.rs, full: s.kind === 'full' ? 1 : 0, c: s.c, v1: peakOf(r.va) / r.vm, v2: peakOf(r.vb) / (s.kind === 'full' ? r.vm : 2 * r.vm), amps: r.loadAmps, dc: r.dc }),
    pins: { 1: 'vrms' },
    plots: (s, r, t) => [{ ...t.plot, xu: 'ms', yu: 'V', yr: [0, 400], series: [{ name: t.plot.out, pts: thin(wave(r.out, 1 / 60)) }, { name: t.plot.c1, pts: thin(wave(r.va, 1 / 60)) }] }],
    say: (s, r) => (r.vm / s.rs > 10 ? ['surge', 'bad'] : ['ok']),
  },
  fuse: {
    part: 'C', try: { fault: 30000 },
    params: { rating: pick(M.FUSE_LIST, 150), fault: range(1000, 100000, 100, 3000, 'A', 'I<sub>fault</sub>', { log: true }), diode: range(2, 200, 1, 27, 'kA²s', 'I²t', { log: true }) },
    compute: s => M.fuse({ rating: s.rating, fault: s.fault, diodeI2t: s.diode * 1e3 }),
    vals: (s, r) => { const c = r.covered; return { share: c ? r.share * 100 : null, i2t: c ? r.i2t : null, let: c ? r.letThrough : null, tc: c ? r.tc * 1e3 : null, bare: r.bare, diode: s.diode, diodeA: s.diode * 1e3, from: Math.ceil(r.from / 100) * 100 }; },
    outs: [['share', '%', 5], ['i2t', 'A²s', 2], ['let', 'A'], ['tc', 'ms'], ['bare', 'A', 1]],
    fig: (s, r) => ({ rating: s.rating, shorted: 1, share: r.covered ? r.share : 0 }),
    pins: { 3: 'diode' },
    stepsFrom: r => (r.covered ? 'steps' : 'stepsNone'),
    plots: (s, r, t) => {
      const xs = Array.from({ length: 60 }, (_, i) => r.from * Math.pow(1e5 / r.from, i / 59)), out = [{ ...t.plot, xu: 'A', yu: 'A²s', lx: true, ly: true, xr: [1e3, 1e5], yr: [1e3, 1e6], series: [{ name: t.plot.fuse, pts: xs.map(x => [x, M.fuse({ rating: s.rating, fault: x, diodeI2t: 1 }).i2t]) }], limit: [s.diode * 1e3, t.plot.diode], marks: r.covered ? [[s.fault, r.i2t]] : [] }];
      const end = Math.max(8.33, r.covered ? r.tc * 1050 : 0), tri = r.covered ? [[0, 0], [r.tc * 500, r.letThrough], [Math.min(end, r.tc * 1000), 0], [end, 0]] : [];
      out.push({ ...t.plot2, xu: 'ms', yu: 'A', xr: [0, end], series: [{ name: t.plot2.cut, pts: tri }, { name: t.plot2.bare, pts: Array.from({ length: 80 }, (_, i) => [(i / 79) * end, r.bare * Math.abs(Math.sin((Math.PI * (i / 79) * end) / 8.3333))]) }] });
      return out;
    },
    say: (s, r) => (!r.covered ? ['outside', 'warn'] : r.verdict === 'outside' ? (r.tc > 0.0092 ? ['slow', 'warn'] : r.share >= 1 ? ['fail', 'bad'] : ['short', 'warn']) : r.verdict === 'ok' ? ['ok'] : ['fail', 'bad']),
  },
  recovery: {
    part: 'C', base: 'start', try: { life: 200, rise: 50 },
    params: { life: range(5, 400, 5, 40, 'ns', 'τ'), rise: range(20, 500, 5, 100, 'ns', 't<sub>ri</sub>'), volts: range(50, 600, 10, 400, 'V', 'V<sub>I</sub>'), amps: range(2, 40, 1, 20, 'A', 'I<sub>O</sub>'), khz: range(20, 200, 5, 100, 'kHz', 'f') },
    compute: s => M.recovery(s),
    vals: (s, r) => ({ watts: r.watts, ideal: r.ideal, ratio: r.ratio, irm: r.irm, charge: r.charge, peakI: r.peak, x: r.x }),
    outs: [['watts', 'W', 7], ['ideal', 'W'], ['ratio', '×'], ['irm', 'A', 3], ['charge', 'nC', 4], ['peakI', 'A', 1]],
    fig: (s, r) => ({ watts: r.watts, charge: r.charge }),
    pins: { 5: 'amps', 6: 'volts' },
    plots: (s, r, t) => { const a = s.rise * 0.3, b = a + s.rise, c = b + r.ta, e = c + Math.max(20, 0.12 * r.ta), z = e + s.rise * 0.6; return [{ ...t.plot, xu: 'ns', yu: 'A', series: [{ name: t.plot.q, pts: [[0, 0], [a, 0], [b, s.amps], [c, r.peak], [e, s.amps], [z, s.amps]] }, { name: t.plot.d, pts: [[0, s.amps], [a, s.amps], [b, 0], [c, -r.irm], [e, 0], [z, 0]] }] }]; },
    say: (s, r) => (r.watts > 600 ? ['big', 'bad'] : ['ok']),
  },
  snubber: {
    part: 'C', base: 'start', try: { r: 0 },
    params: { mode: pick(['none', 'snubber', 'zener'], 'snubber'), rating: pick([500, 600, 800, 1000], 600), volts: range(100, 440, 10, 400, 'V', 'V'), amps: range(2, 40, 1, 20, 'A', 'I'), l: range(0.05, 1, 0.05, 0.2, 'µH', 'L'), c: range(100, 4000, 50, 500, 'pF', 'C<sub>S</sub>', { when: s => s.mode === 'snubber' }), r: range(0, 100, 1, 20, 'Ω', 'R<sub>S</sub>', { when: s => s.mode === 'snubber' }), clamp: range(460, 900, 10, 500, 'V', 'V<sub>Z</sub>', { when: s => s.mode === 'zener' }), khz: range(20, 200, 5, 100, 'kHz', 'f') },
    compute: s => M.snubber(s),
    vals: (s, r) => ({ peak: r.peak, rating: s.rating, watts: r.watts, joules: r.joules, cb: r.cb, rb: r.rb, stored: r.stored, tau: r.tau, rel: r.peak / s.volts, margin: s.rating - r.peak, bv: s.rating * BREAK, cRel: s.c / r.cb, rRel: s.r / r.rb }),
    outs: [['peak', 'V', 7], ['rating', 'V', 3], ['watts', 'W', 4], ['joules', 'µJ'], ['cb', 'pF'], ['rb', 'Ω'], ['stored', 'µJ', 2]],
    fig: (s, r) => ({ mode: s.mode, l: s.l, r: s.r, c: s.c, watts: r.watts, peak: r.peak, rating: s.rating, avalanche: r.avalanche ? 1 : 0 }),
    pins: { 1: 'volts', 5: 'c', 6: 'clamp' },
    plots: (s, r, t) => [{ ...t.plot, xu: 'ns', yu: 'V', limit: [s.rating, t.plot.limit], series: [{ pts: thin([[0, 0], ...wave(r.wave, r.span, 1)]) }] }],
    say: (s, r) => (s.mode === 'none' ? ['none', 'bad'] : s.mode === 'zener' ? (r.avalanche ? ['zhigh', 'bad'] : r.peak > s.rating ? ['over', 'warn'] : ['zlow']) : r.avalanche ? ['ring', 'bad'] : r.peak > s.rating ? ['over', 'warn'] : ['ok']),
  },
};

// ---- numbers and text ---------------------------------------------------------------------------
/** Three significant figures by default, thousands separated, never exponent form. */
export function num(v, sig = 3) {
  if (typeof v === 'string') return v;
  if (v === null || v === undefined || !Number.isFinite(v)) return S.ui.none;
  if (Math.abs(v) < 1e-9) return '0';
  const d = Math.max(0, sig - 1 - Math.floor(Math.log10(Math.abs(v)) + 1e-12)), r = Number(v.toPrecision(sig));
  const text = Math.abs(r) >= 1e4 ? r.toLocaleString('en-US', { maximumFractionDigits: 0 }) : String(Number(r.toFixed(Math.min(d, 6))));
  return text.replace('-', '−');
}
const nb = t => t.replace(/(\d|\}) (?=(?:[%×]|°C|[kµmp]?[ΩVAWFHJCs]\b|[kµmp]?Ω|kHz|Hz|in\b|ms|ns|A²s))/g, '$1\u00a0');
export const fill = (text, v) => nb(text).replace(/\{(\w+)(?::(\d))?(%)?\}/g, (_, k, sig, pct) => num(pct ? v[k] * 100 : v[k], sig ? +sig : 3));
export const defaults = id => Object.fromEntries(Object.entries(PROBLEMS[id].params).map(([k, p]) => [k, p.def]));
export function solve(id, s) {
  const d = PROBLEMS[id], t = S.p[id], r = d.compute(s), v = { ...s, ...d.vals(s, r, t) };
  const [key, tone = 'ok'] = d.say(s, r);
  const which = d.stepsFrom && id === 'fuse' ? d.stepsFrom(r) : 'steps', raw = id === 'snubber' ? t.steps[s.mode === 'snubber' ? 'snubber' : 'zener'] : t[which];
  return { s, r, v, tone, say: fill(t.says[key], v), steps: (Array.isArray(raw) ? raw : [raw]).map(x => fill(x, v)) };
}

// ---- plots --------------------------------------------------------------------------------------
const esc = t => String(t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
export function niceTicks(lo, hi, n = 5) {
  const raw = (hi - lo) / n, p = 10 ** Math.floor(Math.log10(raw)), step = [1, 2, 2.5, 5, 10].map(m => m * p).find(x => x >= raw * 0.999), out = [];
  for (let k = Math.ceil(lo / step - 1e-9); k * step <= hi + step * 1e-6; k++) out.push(+(k * step).toPrecision(10));
  return out;
}
const tick = v => (Math.abs(v) >= 1e6 ? num(v / 1e6) + 'M' : Math.abs(v) >= 1e4 ? num(v / 1e3) + 'k' : num(v));
/** Builds a line plot. ghost: the same plot at the base settings, drawn in grey. */
export function plotSvg(p, ghost, width, label) {
  const W = Math.max(280, width), H = 236, m = { l: 52, r: 14, t: 14, b: 40 }, all = [...p.series, ...(ghost ? ghost.series : [])].flatMap(q => q.pts);
  const span = (i, given, log) => { if (given) return given; const v = all.map(q => q[i]); if (p.limit && i === 1) v.push(p.limit[0]); let lo = Math.min(...v), hi = Math.max(...v); if (i === 1 && !log) { if (p.y0 !== false && lo > 0) lo = 0; const t = niceTicks(lo, hi || 1); const st = t[1] - t[0]; lo = Math.floor(lo / st + 1e-9) * st; hi = Math.ceil(hi / st - 1e-9) * st; } return hi > lo ? [lo, hi] : [lo, lo + 1]; };
  const xr = span(0, p.xr, p.lx), yr = span(1, p.yr, p.ly), L = (v, r, log) => (log ? Math.log(v / r[0]) / Math.log(r[1] / r[0]) : (v - r[0]) / (r[1] - r[0]));
  const X = v => m.l + L(v, xr, p.lx) * (W - m.l - m.r), Y = v => H - m.b - L(v, yr, p.ly) * (H - m.t - m.b), f = v => v.toFixed(1);
  const ticks = (r, log, n) => (log ? Array.from({ length: Math.round(Math.log10(r[1] / r[0])) + 1 }, (_, i) => r[0] * 10 ** i) : niceTicks(r[0], r[1], n));
  const path = pts => pts.map(([x, y], i) => `${i ? 'L' : 'M'}${f(X(x))} ${f(Y(y))}`).join('');
  let g = '';
  for (const v of ticks(yr, p.ly, 4)) g += `<path class="grid" d="M${m.l} ${f(Y(v))}H${W - m.r}"/><text class="tick" x="${m.l - 7}" y="${f(Y(v) + 4)}" text-anchor="end">${tick(v)}</text>`;
  for (const v of ticks(xr, p.lx, W < 420 ? 4 : 6)) g += `<path class="tickmark" d="M${f(X(v))} ${H - m.b}v4"/><text class="tick" x="${f(X(v))}" y="${H - m.b + 17}" text-anchor="${X(v) > W - 26 ? 'end' : 'middle'}" ${X(v) > W - 26 ? 'dx="10"' : ''}>${tick(v)}</text>`;
  if (yr[0] < 0) g += `<path class="axis" d="M${m.l} ${f(Y(0))}H${W - m.r}"/>`;
  g += `<path class="axis" d="M${m.l} ${H - m.b}H${W - m.r}"/><text class="name" x="${W - m.r}" y="${H - 5}" text-anchor="end">${esc(p.x)}, ${esc(p.xu)}</text>`;
  const id = 'c' + Math.random().toString(36).slice(2, 8), clip = `<clipPath id="${id}"><rect x="${m.l}" y="${m.t - 4}" width="${W - m.l - m.r + 2}" height="${H - m.t - m.b + 8}"/></clipPath>`;
  let lines = ghost ? ghost.series.map(q => (q.pts.length ? `<path class="ghost" d="${path(q.pts)}"/>` : '')).join('') : '';
  p.series.forEach((q, i) => { if (q.pts.length) lines += `<path class="line s${i + 1}" d="${path(q.pts)}"/>`; });
  if (p.limit) { const y = Y(p.limit[0]), up = y > 34; lines += `<path class="limit-line" d="M${m.l} ${f(y)}H${W - m.r}"/><text class="name" x="${W - m.r}" text-anchor="end" y="${f(up ? y - 6 : y + 15)}">${esc(p.limit[1])} ${num(p.limit[0])} ${esc(p.yu)}</text>`; }
  for (const [x, y] of p.marks || []) lines += `<circle class="dot" cx="${f(X(x))}" cy="${f(Y(y))}" r="5"/>`;
  return { svg: `<svg viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-label="${esc(label)}" tabindex="0">${clip}${g}<g clip-path="url(#${id})">${lines}</g><g class="cross" hidden><path/></g></svg>`, X, xr, m, W, H, lx: p.lx };
}
export const valueAt = (pts, x) => {
  if (!pts.length || x < pts[0][0] - 1e-9 || x > pts[pts.length - 1][0] + 1e-9) return null;
  let i = 0; while (i < pts.length - 2 && pts[i + 1][0] < x) i++;
  const [a, b] = [pts[i], pts[i + 1]]; return a[1] + ((b[1] - a[1]) * (x - a[0])) / (b[0] - a[0] || 1);
};

// ---- page ---------------------------------------------------------------------------------------
const h = (tag, attrs = {}, html = '') => { const e = document.createElement(tag); for (const k in attrs) attrs[k] === true ? e.setAttribute(k, '') : attrs[k] !== false && attrs[k] !== null && e.setAttribute(k, attrs[k]); if (html) e.innerHTML = html; return e; };
const plain = t => t.replace(/<[^>]+>/g, '');
const same = (a, b) => (a === b ? true : typeof a === 'number' && typeof b === 'number' ? Math.abs(a - b) <= 0.0005 * Math.max(Math.abs(a), Math.abs(b), 1e-9) : false);

function toSlider(p, v) { return p.log ? Math.round((1000 * Math.log(v / p.min)) / Math.log(p.max / p.min)) : v; }
function fromSlider(p, x) { if (!p.log) return Number(x); const v = p.min * Math.pow(p.max / p.min, x / 1000), q = Math.max(p.step, 10 ** (Math.floor(Math.log10(v)) - 1)); return Math.min(p.max, Math.max(p.min, Number((Math.round(v / q) * q).toPrecision(6)))); }

function question(box, name, q, onAnswer) {
  const set = h('fieldset', {}, `<legend>${q.q}</legend>`), reply = h('p', { class: 'reply', role: 'status' });
  q.options.forEach((text, i) => {
    const b = h('button', { type: 'button', class: 'choice', 'aria-pressed': 'false' }, text);
    b.onclick = () => {
      for (const c of set.querySelectorAll('.choice')) { c.setAttribute('aria-pressed', c === b); c.classList.remove('good', 'bad'); }
      b.classList.add(i === q.answer ? 'good' : 'bad'); reply.innerHTML = `<b>${i === q.answer ? S.ui.right : S.ui.wrong}</b> ${q.why}`; if (onAnswer) onAnswer();
    };
    set.append(b);
  });
  box.append(set, reply);
}

function problem(id, index) {
  const d = PROBLEMS[id], t = S.p[id], base = S.base[d.base || 'book'], book = defaults(id), books = solve(id, book), withBase = x => x.replace('{base}', base);
  const state = { ...book }; let showBase = false, frame = 0;
  const root = h('section', { class: 'problem', id, 'aria-labelledby': id + '-h' });
  root.append(h('header', {}, `<h3 id="${id}-h">${index + 1}. ${t.title}</h3><p class="lead">${t.problem}</p><p class="ref">${t.ref}.${t.added ? ' ' + t.added : ''}</p>${t.warn ? `<p class="warn">${t.warn}</p>` : ''}`));

  const guess = h('div', { class: 'guess' }, `<h4>${S.ui.predict}</h4>`), apply = h('button', { type: 'button', class: 'act', hidden: true }, S.ui.apply);
  question(guess, id + '-g', { q: t.ask, options: t.options, answer: t.answer, why: t.because }, () => { apply.hidden = !Object.keys(d.try).length; });
  apply.onclick = () => { showBase = false; Object.assign(state, book, d.try); sync(); draw(); lab.scrollIntoView({ block: 'start', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }); };
  guess.append(apply); root.append(guess);

  const lab = h('div', { class: 'lab' }); lab.append(h('h4', {}, S.ui.interact));
  const figure = h('figure', { class: 'bench iso', 'data-theme': 'light' }, `<svg class="iso-svg" viewBox="0 0 ${SIZE.width} ${SIZE.height}" role="img" aria-label="${esc(t.figure)}"></svg><figcaption>${t.caption}</figcaption>`), svg = figure.querySelector('svg');
  const form = h('form', { class: 'controls', 'aria-label': `${S.ui.controls}: ${t.nav}` }), rows = {}; form.onsubmit = e => e.preventDefault();
  for (const [k, p] of Object.entries(d.params)) {
    const name = `${t.controls[k]}${p.sym ? ` <i>${p.sym}</i>` : ''}`; let row;
    if (p.values) {
      row = h('fieldset', { class: 'switch', 'data-key': k }, `<legend>${name}</legend>`); const wrap = h('div');
      for (const v of p.values) { const b = h('button', { type: 'button', 'data-v': v }, t.options_[k][v]); b.onclick = () => change(k, v); wrap.append(b); } row.append(wrap);
    } else {
      const uid = `${id}-${k}`; row = h('div', { class: 'slide', 'data-key': k }, `<label for="${uid}">${name}</label><output for="${uid}"></output><input id="${uid}" type="range" min="${p.log ? 0 : p.min}" max="${p.log ? 1000 : p.max}" step="${p.log ? 1 : p.step}">`);
      row.querySelector('input').oninput = e => change(k, fromSlider(p, e.target.value));
    }
    rows[k] = row; form.append(row);
  }
  const acts = h('div', { class: 'acts' }), reset = h('button', { type: 'button', class: 'act' }, withBase(S.ui.reset)), swap = h('button', { type: 'button', class: 'act', 'aria-pressed': 'false' }, withBase(S.ui.swap));
  reset.onclick = () => { showBase = false; Object.assign(state, book); sync(); draw(); }; swap.onclick = () => { showBase = !showBase; sync(); draw(); };
  acts.append(reset, swap); form.append(acts);
  const verdict = h('p', { class: 'verdict', role: 'status' }), changes = h('p', { class: 'changes' });
  const table = h('table', { class: 'outs' }), plots = h('div', { class: 'plots' });
  const side = h('div', { class: 'side' }); side.append(form);
  const tell = h('div', { class: 'tell' }); tell.append(verdict, changes, table);
  lab.append(h('div', { class: 'left' }), side, plots); lab.querySelector('.left').append(figure, tell); root.append(lab);

  const text = h('div', { class: 'text' }), why = h('div', { class: 'why' }, `<h4>${S.ui.why}</h4>${t.theory}`), work = h('div', { class: 'work' }, `<h4>${S.ui.steps}</h4><ol></ol>`), list = work.querySelector('ol');
  text.append(why, work); root.append(text);
  root.append(h('div', { class: 'note' }, `<h4>${S.ui.bookNote}</h4><p>${t.note}</p>`));
  const last = h('div', { class: 'guess' }, `<h4>${S.ui.check}</h4>`); question(last, id + '-c', t.check); root.append(last);

  const change = (k, v) => { showBase = false; state[k] = v; sync(); cancelAnimationFrame(frame); frame = requestAnimationFrame(draw); };
  const word = (k, v) => { const p = d.params[k]; return p.values ? t.options_[k][v] : `${num(v, 4)}${p.unit ? ' ' + p.unit : ''}`; };
  function sync() {
    const s = showBase ? book : state;
    for (const [k, p] of Object.entries(d.params)) {
      const row = rows[k]; row.hidden = !!p.when && !p.when(s); row.classList.toggle('moved', s[k] !== book[k]);
      if (p.values) for (const b of row.querySelectorAll('button')) b.setAttribute('aria-pressed', String(s[k]) === b.dataset.v);
      else { const i = row.querySelector('input'); i.value = toSlider(p, s[k]); i.setAttribute('aria-valuetext', word(k, s[k])); row.querySelector('output').textContent = word(k, s[k]); }
    }
    swap.setAttribute('aria-pressed', showBase); swap.textContent = showBase ? S.ui.unswap : withBase(S.ui.swap);
  }
  function draw() {
    const now = showBase ? books : solve(id, state), v = now.v, b = books.v, moved = Object.keys(d.params).filter(k => now.s[k] !== book[k] && !(d.params[k].when && !d.params[k].when(now.s)));
    svg.innerHTML = scene(id, d.fig(now.s, now.r));
    const dir = (x, y) => (same(x, y) || typeof x !== 'number' || typeof y !== 'number' ? 0 : x > y ? 1 : -1), pinned = {};
    let body = `<thead><tr><th scope="col">${S.ui.part}</th><th scope="col">${S.ui.now}</th><th scope="col">${base[0].toUpperCase() + base.slice(1)}</th></tr></thead><tbody>`; const ups = [], downs = [], still = [], lost = [];
    for (const [k, unit, pin] of d.outs) {
      const g = k === 'eta' ? 100 : 1, x = v[k] === null ? null : v[k] * g, y = b[k] === null ? null : b[k] * g, q = dir(x, y), label = t.out[k], u = unit ? ' ' + unit : '';
      (q > 0 ? ups : q < 0 ? downs : same(x, y) ? still : lost).push(label); if (pin) pinned[pin] = q || (same(x, y) ? 0 : 2);
      body += `<tr class="${q > 0 ? 'up' : q < 0 ? 'down' : same(x, y) ? '' : 'gone'}"><th scope="row">${pin ? `<span class="n">${pin}</span>` : ''}<span>${label}</span></th><td>${q ? `<span class="arrow" aria-hidden="true">${q > 0 ? '▲' : '▼'}</span>` : ''}${num(x)}${x === null ? '' : u}</td><td>${num(y)}${y === null ? '' : u}</td></tr>`;
    }
    for (const [pin, k] of Object.entries(d.pins || {})) if (!(pin in pinned) || !d.outs.some(o => o[2] == pin)) { pinned[pin] = moved.includes(k) ? 2 : 0; }
    const extra = Object.entries(d.pins || {}).filter(([pin, k]) => !d.outs.some(o => o[2] == pin) && !(d.params[k].when && !d.params[k].when(now.s)));
    for (const [pin, k] of extra) body += `<tr class="${moved.includes(k) ? 'set' : ''}"><th scope="row"><span class="n">${pin}</span><span>${t.controls[k]}</span></th><td>${word(k, now.s[k])}</td><td>${word(k, book[k])}</td></tr>`;
    table.innerHTML = body + '</tbody>';
    for (const g of svg.querySelectorAll('.pin')) g.classList.toggle('on', !!pinned[g.dataset.pin]);
    const low = l => l.map(x => x.replace(/, [ηC].*$|, R<sub.*$/, '')).join('; ');
    changes.innerHTML = showBase ? withBase(S.ui.viewing) : !moved.length ? withBase(S.ui.same)
      : `<b>${S.ui.changed}</b> ${moved.map(k => `${t.controls[k].charAt(0).toLowerCase() + t.controls[k].slice(1)} (${word(k, book[k])} ${S.ui.to} ${word(k, now.s[k])})`).join(', ')}. ${ups.length ? `<b>${S.ui.up}:</b> ${low(ups)}. ` : ''}${downs.length ? `<b>${S.ui.down}:</b> ${low(downs)}. ` : ''}${lost.length ? `<b>${S.ui.lost}:</b> ${low(lost)}. ` : ''}${still.length ? `<b>${S.ui.still}:</b> ${low(still)}.` : ''}`;
    verdict.innerHTML = now.say; verdict.dataset.tone = now.tone; list.innerHTML = now.steps.map(x => `<li>${x}</li>`).join('');
    drawPlots(now, moved.length > 0);
  }
  let latest = null;
  function drawPlots(now, ghosted) {
    latest = [now, ghosted]; const defs = d.plots(now.s, now.r, t), old = ghosted ? d.plots(book, books.r, t) : [];
    if (plots.childElementCount !== defs.length) plots.replaceChildren(...defs.map(() => h('div', { class: 'plot' }, '<p class="ptitle"></p><div class="canvas"></div><p class="read"></p><details><summary></summary><div class="tablewrap"></div></details>')));
    defs.forEach((p, i) => {
      const box = plots.children[i], c = box.querySelector('.canvas'), out = plotSvg(p, old[i], c.clientWidth || 340, `${p.title}. ${p.y} (${p.yu}), ${p.x} (${p.xu}). ${S.ui.plotHint}`);
      box.querySelector('.ptitle').innerHTML = `<b>${p.title}</b> <span>${p.y}, ${p.yu}</span><span class="keys">${p.series.map((q, j) => (q.name || ghosted ? `<span><i class="k s${j + 1}"></i>${q.name || S.ui.now}</span>` : '')).join('')}${ghosted ? `<span><i class="k ghost"></i>${base[0].toUpperCase() + base.slice(1)}</span>` : ''}</span>`;
      c.innerHTML = out.svg; const s = c.firstChild, cross = s.querySelector('.cross'), read = box.querySelector('.read'); read.textContent = '';
      let at = 0.5;
      const show = u => { at = Math.min(1, Math.max(0, u)); const x = out.lx ? out.xr[0] * (out.xr[1] / out.xr[0]) ** at : out.xr[0] + at * (out.xr[1] - out.xr[0]), px = out.X(x); cross.removeAttribute('hidden'); cross.firstChild.setAttribute('d', `M${px} ${out.m.t}V${out.H - out.m.b}`); read.textContent = `${num(x)} ${p.xu}: ` + p.series.map(q => `${q.name ? q.name + ' ' : ''}${num(valueAt(q.pts, x))} ${p.yu}`).join(', '); };
      const hide = () => { cross.setAttribute('hidden', ''); read.textContent = ''; };
      s.onpointermove = s.onpointerdown = e => { const r = s.getBoundingClientRect(); show((e.clientX - r.left - out.m.l) / (out.W - out.m.l - out.m.r)); };
      s.onpointerleave = hide; s.onblur = hide; s.onfocus = () => show(at); s.onkeydown = e => { const q = { ArrowLeft: -0.02, ArrowRight: 0.02 }[e.key]; if (q) { e.preventDefault(); show(at + q); } };
      const det = box.querySelector('details'); det.firstChild.textContent = S.ui.table;
      const xs = Array.from({ length: 9 }, (_, j) => (out.lx ? out.xr[0] * (out.xr[1] / out.xr[0]) ** (j / 8) : out.xr[0] + (j / 8) * (out.xr[1] - out.xr[0])));
      det.lastChild.innerHTML = `<table><thead><tr><th scope="col">${p.x}, ${p.xu}</th>${p.series.map(q => `<th scope="col">${q.name || p.y}, ${p.yu}</th>`).join('')}</tr></thead><tbody>${xs.map(x => `<tr><th scope="row">${num(x)}</th>${p.series.map(q => `<td>${num(valueAt(q.pts, x))}</td>`).join('')}</tr>`).join('')}</tbody></table>`;
    });
  }
  let width = 0; new ResizeObserver(() => { const w = plots.clientWidth; if (w !== width && latest) { width = w; requestAnimationFrame(() => drawPlots(...latest)); } }).observe(plots);
  sync(); requestAnimationFrame(draw); setTimeout(draw, 0);
  return root;
}

const tidy = o => { for (const k in o) typeof o[k] === 'string' ? (o[k] = nb(o[k])) : tidy(o[k]); };
function start() {
  tidy(S);
  document.documentElement.lang = S.lang;
  const main = document.querySelector('main'), nav = document.querySelector('nav'), ids = Object.keys(PROBLEMS);
  main.append(h('header', { class: 'top' }, `<h1>${S.title}</h1><p class="lead">${S.intro}</p><p>${S.need}</p><div class="danger"><b>${S.safetyTitle}.</b> ${S.safety}</div><p class="ref">${S.source}</p>`));
  const jump = h('select', { id: 'jump' }); let links = '';
  for (const [part, p] of Object.entries(S.parts)) {
    const mine = ids.filter(i => PROBLEMS[i].part === part), section = h('section', { class: 'part', 'aria-labelledby': 'part-' + part }); section.append(h('h2', { id: 'part-' + part }, p.title));
    links += `<p>${p.title}</p><ol start="${ids.indexOf(mine[0]) + 1}">${mine.map(i => `<li><a href="#${i}">${S.p[i].nav}</a></li>`).join('')}</ol>`;
    const group = h('optgroup', { label: p.title });
    for (const i of mine) { section.append(problem(i, ids.indexOf(i))); group.append(h('option', { value: i }, `${ids.indexOf(i) + 1}. ${S.p[i].nav}`)); }
    jump.append(group);
    const nextId = ids[ids.indexOf(mine[mine.length - 1]) + 1];
    section.append(h('div', { class: 'recap' }, `<h3>${S.ui.recap}</h3><p>${p.recap}</p>${nextId ? `<p><a href="#${nextId}">${p.next}</a></p>` : ''}`)); main.append(section);
  }
  main.append(h('section', { class: 'end' }, `<h2>${S.end.title}</h2><ol>${S.end.items.map(x => `<li>${x}</li>`).join('')}</ol><p class="danger"><b>${S.safetyTitle}.</b> ${S.safety}</p>`));
  nav.innerHTML = `<label for="jump">${S.ui.goto}</label><div class="links">${links}</div>`; nav.querySelector('label').after(jump);
  jump.onchange = () => { location.hash = jump.value; };
  const seen = new IntersectionObserver(list => { for (const e of list) if (e.isIntersecting) { jump.value = e.target.id; for (const a of nav.querySelectorAll('a')) a.toggleAttribute('aria-current', a.hash === '#' + e.target.id); } }, { rootMargin: '-20% 0px -75% 0px' });
  for (const s of document.querySelectorAll('.problem')) seen.observe(s);
}
if (typeof document !== 'undefined') start();
