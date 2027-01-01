// The page: routing, controls, readouts and plots. No formulas and no wording live here.
import * as m from './model.mjs';
import { FIGURES } from './figures.js';
import { STRINGS as T } from './strings.js';

const U = T.ui, BOOK_ERRORS = [1, 1, ...Array(12).fill(0)], flips = (...at) => Array.from({ length: 14 }, (_, i) => (at.includes(i) ? 1 : 0));

/* ---------- Formatting ---------- */
export const fmt = {
  n: (v, d = 2) => { const t = Number(v).toFixed(d); return (Number(t) === 0 ? t.replace('-', '') : t).replace('-', '−'); },
  ber: (v) => {
    if (v === 0) return '0';
    if (v < 1e-30) return U.tooSmall;
    if (v >= 0.001) return v.toPrecision(3);
    let e = Math.floor(Math.log10(v)), a = (v / 10 ** e).toFixed(2); if (a === '10.00') { a = '1.00'; e++; }
    return `${a}\u00a0×\u00a010<sup>−${-e}</sup>`;
  },
  big: (v) => { if (v < 1e6) return v < 10 ? fmt.n(v, 1) : Number(Math.round(v).toPrecision(3)).toLocaleString('en-US'); const e = Math.floor(Math.log10(v)); return `${(v / 10 ** e).toFixed(1)} × 10<sup>${e}</sup>`; },
  oneIn: (v) => (v < 1e-30 ? U.noErrors : v > 0.55 ? U.overHalf : U.oneIn(1 / v < 9.95 ? fmt.n(1 / v, 1).replace('.0', '') : fmt.big(1 / v))),
};
const num = (d, unit = '') => (v) => fmt.n(v, d) + (unit && ('%°×'.includes(unit) ? unit : ` ${unit}`));
const db = num(1, 'dB'), ber = fmt.ber;

/* ---------- Problems: controls with ranges, outputs with formats, plots ---------- */
const slider = (key, min, max, step, format) => ({ kind: 'slider', key, min, max, step, format });
const choice = (key) => ({ kind: 'choice', key });
const line = (fn, from, to, count = 90) => Array.from({ length: count + 1 }, (_, i) => { const x = from + (to - from) * i / count; return [x, fn(x)]; });
const berAxis = { log: true, min: 1e-6, max: 1 };

export const PROBLEMS = [
  { id: 'sampling', run: m.sampling, start: { fs: 8, duty: 0.1, tone: 3 },
    controls: [slider('fs', 2, 16, 0.1, num(1, 'kHz')), slider('duty', 0.01, 0.5, 0.01, num(2)), slider('tone', 0.5, 3.9, 0.1, num(1, 'kHz'))],
    presets: { b8: { fs: 8 }, b64: { fs: 6.4 }, b5: { fs: 5 }, b4: { fs: 4 }, b10: { fs: 10 } },
    outputs: { overlap: num(1, 'kHz'), aliasPercent: num(1, '%'), highestSafe: num(1, 'kHz'), gain: num(2, '×') },
    plots: (s, r, w) => [{ x: w.time, y: w.value, xr: [0, 2], yr: [-2.5, 2.5], lines: [{ name: w.input, tone: 'soft', points: line(r.input, 0, 2, 240) }, { name: w.output, tone: 'main', points: line((t) => r.output(t) / s.duty, 0, 2, 240) }] }] },
  { id: 'detection', run: m.detection, start: { a1: 1, a2: -1, variance: 1.5, p1: 0.5, rule: 'middle' },
    controls: [slider('a1', 0.5, 10, 0.1, num(1)), slider('a2', -8, 0, 0.1, num(1)), slider('variance', 0.25, 6, 0.05, num(2)), slider('p1', 0.05, 0.95, 0.05, num(2)), choice('rule')],
    presets: { c0: { a1: 1, a2: -1, variance: 1.5, p1: 0.5 }, c1: { a1: 8, a2: -8, variance: 4, p1: 0.5 }, c2: { a1: 2, a2: -2, variance: 0.25, p1: 0.5 }, c3: { a1: 1, a2: -1, variance: 0.5, p1: 0.5 }, c4: { a1: 4, a2: 0, variance: 0.25, p1: 0.5 }, c5: { a1: 10, a2: -6, variance: 4, p1: 0.5 }, d: { a1: 1, a2: -1, variance: 1.5, p1: 0.1, rule: 'best' } },
    outputs: { ber, threshold: num(2), missed: ber, falseOne: ber },
    plots: (s, r, w) => { const lo = s.a2 - 1, hi = s.a1 + 1, inside = (v) => v >= lo && v <= hi; return [{ x: w.x, y: w.y, xr: [lo, hi], log: true, max: 1, min: 10 ** Math.max(-6, Math.min(-2, Math.floor(Math.log10(Math.max(r.berBest, 1e-30))) - 1)), lines: [{ name: w.curve, tone: 'main', points: line(r.errorAt, lo, hi) }], marks: [...(inside(r.best) ? [{ x: r.best, y: r.berBest, name: w.best, tone: 'soft' }] : []), ...(inside(r.threshold) ? [{ x: r.threshold, y: r.ber, name: w.here }] : [])] }]; } },
  { id: 'pulse', run: m.pulseShaping, start: { rolloff: 0.25, offset: 0, levels: 2 },
    controls: [slider('rolloff', 0, 1, 0.05, num(2)), slider('offset', -0.5, 0.5, 0.01, num(2, 'T')), choice('levels')],
    presets: { r0: { rolloff: 0 }, r25: { rolloff: 0.25 }, r50: { rolloff: 0.5 }, r75: { rolloff: 0.75 }, r100: { rolloff: 1 } },
    outputs: { eyePercent: num(1, '%'), isi: num(3), bandwidth: num(3, '/ T'), twentyDb: num(3, '/ T'), sixDb: num(3, '/ T') },
    plots: (s, r, w) => { const top = s.levels === 2 ? 3 : 7; return [
      { x: w.x, y: w.y, xr: [-1, 1], yr: [-top, top], lines: m.eyeTraces(s).map((points) => ({ tone: 'thread', points })), rules: [{ x: s.offset, name: w.here }] },
      { x: w.fx, y: w.fy, xr: [0, 1.1], yr: [-60, 5], lines: [{ tone: 'main', points: line((f) => Math.max(-60, 2 * m.toDb(Math.max(1e-9, m.raisedCosineSpectrum(f, s.rolloff)))), 0, 1.1, 220) }], marks: s.rolloff > 0 ? [{ x: 0.5, y: 2 * m.toDb(r.atHalfRate), name: w.six }] : [] }]; } },
  { id: 'filter', run: m.matchedFilter, start: { ebn0: 4, rolloff: 0.5, offset: 0, filter: 'matched' },
    controls: [slider('offset', 0, 8, 1, num(0)), slider('rolloff', 0.25, 1, 0.05, num(2)), slider('ebn0', 0, 12, 0.5, db), choice('filter')],
    presets: { t0: { offset: 0 }, t2: { offset: 2 }, t4: { offset: 4 }, t8: { offset: 8 } },
    outputs: { ber, own: num(3), isi: num(3), sigma: num(3) },
    plots: (s, r, w) => [{ x: w.x, y: w.y, xr: [0, 8], log: true, min: s.ebn0 > 8 ? 1e-9 : 1e-4, max: 1, lines: [{ tone: 'main', points: line((o) => m.matchedFilter({ ...s, offset: o }).ber, 0, 8, 8) }], marks: [{ x: s.offset, y: r.ber, name: w.here }] }],
    table: (s, w) => ({ caption: w.caption, head: [w.row, ...[0, 2, 4, 8].map(w.column)], rows: [0.25, 0.5, 0.75].map((r) => [String(r), ...[0, 2, 4, 8].map((o) => fmt.ber(m.matchedFilter({ ebn0: 4, rolloff: r, offset: o, filter: 'matched' }).ber))]) }) },
  { id: 'psk', run: m.psk, start: { ebn0: 13, phase: 0, scheme: 'qpsk' },
    controls: [slider('phase', 0, 90, 1, num(0, '°')), slider('ebn0', 0, 30, 0.5, db), choice('scheme')],
    presets: { p0: { phase: 0 }, p15: { phase: 15 }, p30: { phase: 30 }, p45: { phase: 45 }, p60: { phase: 60 } },
    outputs: { ber, margin: (v) => `${fmt.n(100 * v, 0)}%`, lossDb: (v) => (v === null ? '–' : db(v)), berAligned: ber },
    plots: (s, r, w) => { const f = s.scheme === 'qpsk' ? m.qpskBer : m.bpskBer, a = s.phase * Math.PI / 180; return [{ x: w.x, y: w.y, xr: [0, 20], log: true, min: 1e-12, max: 1, lines: [{ name: w.aligned, tone: 'soft', points: line((d) => m.bpskBer(m.fromDb(d)), 0, 20) }, { name: w.now, tone: 'main', points: line((d) => f(m.fromDb(d), a), 0, 20) }], marks: s.ebn0 <= 20 ? [{ x: s.ebn0, y: r.ber }] : [] }]; } },
  { id: 'qam', run: m.qam, start: { ebn0: 10, gain: 1, order: 16 },
    controls: [slider('gain', 0.5, 10, 0.1, num(1, '×')), slider('ebn0', 0, 30, 0.5, db), choice('order')],
    presets: { g1: { gain: 1 }, g10: { gain: 10, ebn0: 30 }, q4: { order: 4, gain: 1 }, q64: { order: 64, gain: 1 } },
    outputs: { ber, symbolError: ber, bitsPerSymbol: num(0), Eb: num(2) },
    plots: (s, r, w) => [{ x: w.x, y: w.y, xr: [0, 20], ...berAxis, lines: [4, 16, 64].map((order) => ({ name: w.q(order), tone: order === s.order ? 'main' : { 4: 'soft', 16: 'dots', 64: 'dash' }[order], points: line((d) => m.qam({ ebn0: d, gain: s.gain, order }).ber, 0, 20, 60) })), marks: s.ebn0 <= 20 ? [{ x: s.ebn0, y: r.ber, name: w.now }] : [] }] },
  { id: 'coding', run: (s) => { const r = m.coding(s); return { ...r, metric: r.result.metric, decodedText: r.result.decoded.slice(0, 5).join('') }; }, start: { message: [1, 0, 1, 1, 0], errors: BOOK_ERRORS },
    controls: [{ kind: 'bits', key: 'message' }, { kind: 'bits', key: 'errors' }],
    presets: { e2: { errors: BOOK_ERRORS }, e0: { errors: flips() }, far: { errors: flips(2, 11) }, three: { errors: flips(0, 1, 2) } },
    outputs: { flipped: num(0), metric: num(0), wrongBits: num(0), decodedText: (v) => v },
    table: (s, w, r) => ({ caption: w.caption, head: [w.state, ...Array.from({ length: 8 }, (_, t) => w.time(t))], rows: m.STATES.map((st, i) => [st.join(''), ...r.result.history.map((h, t) => (h[i] === Infinity ? '–' : r.result.states[t] === i ? `<b>${h[i]}</b>` : String(h[i])))]) }) },
  { id: 'fading', run: m.fading, start: { ebn0: 10, strength: 0.2 },
    controls: [slider('ebn0', 0, 20, 0.5, db), slider('strength', 0, 2, 0.02, num(2))],
    presets: { d0: { ebn0: 0 }, d10: { ebn0: 10 }, d20: { ebn0: 20 } },
    outputs: { average: ber, steady: ber, now: ber, shareBelow: (v) => `${fmt.n(100 * v, 1)}%`, chanceBelow: (v) => `${fmt.n(100 * v, 1)}%`, gapDb: db },
    plots: (s, r, w) => [{ x: w.x, y: w.y, xr: [0, 20], ...berAxis, lines: [{ name: w.fading, tone: 'main', points: line((d) => m.fadingBer(m.fromDb(d)), 0, 20) }, { name: w.steady, tone: 'soft', points: line((d) => m.bpskBer(m.fromDb(d)), 0, 20) }], marks: [{ x: s.ebn0, y: r.average }] }] },
  { id: 'diversity', run: (s) => m.diversity({ ...s, same: String(s.same) === 'true' }), start: { ebn0: 9, branches: 3, method: 'mrc', same: 'false', draw: 0 },
    controls: [slider('branches', 1, 5, 1, num(0)), slider('ebn0', 0, 20, 0.5, db), choice('method'), choice('same'), { kind: 'next', key: 'draw' }],
    presets: { l1: { branches: 1 }, l3: { branches: 3, same: 'false' }, l5: { branches: 5, same: 'false' }, one: { branches: 5, same: 'true' } },
    outputs: { ber, single: ber, factor: num(2, '×'), now: ber },
    plots: (s, r, w) => { const L = s.branches, same = s.same === 'true', curve = (method) => line((d) => m.combinedBer(method, m.fromDb(d), L, same), 0, 20, 30); return [{ x: w.x, y: w.y, xr: [0, 20], ...berAxis, lines: [{ name: w.single, tone: 'dash', points: line((d) => m.fadingBer(m.fromDb(d)), 0, 20) }, ...(L > 1 ? m.COMBINERS.map((c) => ({ name: w[c], tone: c === s.method ? 'main' : { sdc: 'soft', egc: 'dots', mrc: 'long' }[c], points: curve(c) })) : [])], marks: [{ x: s.ebn0, y: r.ber }] }]; } },
  { id: 'ofdm', run: m.ofdm, start: { guard: 25, delay: 12.5, carriers: 16, ebn0: 18 },
    controls: [slider('guard', 0, 50, 0.125, (v) => `${fmt.n(v, 3).replace(/\.?0+$/, '')}%`), slider('delay', 0, 25, 0.5, num(1, 'µs')), slider('ebn0', 0, 30, 0.5, db), choice('carriers')],
    presets: { g25: { guard: 25, carriers: 16 }, g125: { guard: 12.5, carriers: 16 }, g3: { guard: 3.125, carriers: 16 }, g0: { guard: 0, carriers: 16 }, n4: { guard: 6.25, carriers: 4 }, n64: { guard: 6.25, carriers: 64 } },
    outputs: { ber, floor: ber, leakPercent: num(2, '%'), T: num(0, 'µs'), spacing: num(1, 'kHz'), overhead: num(1, '%') },
    plots: (s, r, w) => [
      { x: w.x, y: w.y, xr: [0, 30], log: true, min: 1e-4, max: 1, lines: [{ name: w.rayleigh, tone: 'soft', points: line((d) => m.fadingBer(m.fromDb(d)), 0, 30) }, { name: w.now, tone: 'main', points: line((d) => m.ofdmAverage(m.fromDb(d), s.guard / 100, s.delay / r.T, s.carriers).ber, 0, 30, 20) }], marks: [{ x: s.ebn0, y: r.ber }] },
      { x: w.carrier, y: w.size, title: w.bars, bars: r.perCarrier.map((c) => c.gain), yr: [0, 2.5] }] },
];
const NUMERIC = new Set(['levels', 'order', 'carriers']); // choices that are numbers
const STEPPED = new Set(['levels', 'order', 'carriers', 'branches', 'draw']); // never shown half way

/* ---------- Plots ---------- */
function ticks(lo, hi) { const raw = (hi - lo) / 5, p = 10 ** Math.floor(Math.log10(raw)), step = [1, 2, 5, 10].map((k) => k * p).find((k) => k >= raw), out = []; for (let v = Math.ceil(lo / step - 1e-9) * step; v <= hi + step * 1e-6; v += step) out.push(Number(v.toFixed(8))); return out; }
export function plotSvg(p, width) {
  const W = Math.max(260, Math.round(width)), H = Math.round(Math.min(300, Math.max(220, W * 0.5))), box = { l: 46, r: 14, t: 12, b: 42 };
  const n = p.bars?.length ?? 0, [x0, x1] = p.bars ? [0.5, n + 0.5] : p.xr, [y0, y1] = p.log ? [Math.log10(p.min), Math.log10(p.max)] : p.yr;
  const X = (v) => box.l + (W - box.l - box.r) * (v - x0) / (x1 - x0), Yv = (v) => (p.log ? Math.log10(Math.max(v, p.min / 1e3)) : v);
  const Y = (v) => box.t + (H - box.t - box.b) * (1 - (Yv(v) - y0) / (y1 - y0)), id = `clip-${p.key}`;
  const out = [`<defs><clipPath id="${id}"><rect x="${box.l}" y="${box.t - 1}" width="${W - box.l - box.r}" height="${H - box.t - box.b + 2}"/></clipPath></defs>`];
  const yTicks = p.log ? Array.from({ length: Math.round(y1 - y0) + 1 }, (_, i) => y0 + i).filter((e) => y1 - y0 < 7 || e % 2 === 0) : ticks(y0, y1);
  for (const t of yTicks) {
    const y = Y(p.log ? 10 ** t : t).toFixed(1), text = p.log ? (t === 0 ? '1' : `10<tspan dy="-5" font-size="9">−${-t}</tspan>`) : String(t).replace('-', '−');
    out.push(`<line class="grid" x1="${box.l}" x2="${W - box.r}" y1="${y}" y2="${y}"/><text x="${box.l - 7}" y="${+y + 4}" text-anchor="end">${text}</text>`);
  }
  const xTicks = p.bars ? [1, n / 4, n / 2, 3 * n / 4, n].filter((v, i, a) => a.indexOf(v) === i) : ticks(x0, x1);
  for (const t of xTicks) out.push(`<text x="${X(t).toFixed(1)}" y="${H - box.b + 18}" text-anchor="middle">${String(t).replace('-', '−')}</text>`);
  out.push(`<text x="${(box.l + W - box.r) / 2}" y="${H - 6}" text-anchor="middle">${p.x}</text>`, `<g clip-path="url(#${id})">`);
  if (p.bars) p.bars.forEach((v, i) => { const a = X(i + 0.62), b = X(i + 1.38); out.push(`<rect class="bar" x="${a.toFixed(1)}" width="${(b - a).toFixed(1)}" y="${Y(Math.min(v, y1)).toFixed(1)}" height="${Math.max(0, H - box.b - Y(Math.min(v, y1))).toFixed(1)}"/>`); });
  for (const r of p.rules ?? []) out.push(`<line class="rule" x1="${X(r.x).toFixed(1)}" x2="${X(r.x).toFixed(1)}" y1="${box.t}" y2="${H - box.b}"/>`);
  for (const l of p.lines ?? []) out.push(`<path class="curve ${l.tone}" d="M${l.points.map(([x, y]) => `${X(x).toFixed(1)} ${Y(y).toFixed(1)}`).join('L')}"/>`);
  out.push('</g>');
  for (const k of p.marks ?? []) if (Yv(k.y) >= y0 - 1e-9 && Yv(k.y) <= y1 + 1e-9) {
    const right = X(k.x) > W * 0.75; out.push(`<circle class="mark ${k.tone ?? ''}" cx="${X(k.x).toFixed(1)}" cy="${Y(k.y).toFixed(1)}" r="5"/>`);
    if (k.name) out.push(`<text class="tag" x="${(X(k.x) + (right ? -9 : 9)).toFixed(1)}" y="${(Y(k.y) + (k.tone === 'soft' ? 18 : -9)).toFixed(1)}" text-anchor="${right ? 'end' : 'start'}">${k.name}</text>`);
  }
  for (const r of p.rules ?? []) out.push(`<text class="tag" x="${(X(r.x) + 6).toFixed(1)}" y="${box.t + 11}">${r.name}</text>`);
  return `<svg viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-label="${p.title ?? p.y}">${out.join('')}</svg>`;
}
const plotHtml = (p, width) => {
  const named = (p.lines ?? []).filter((l) => l.name);
  return `<figcaption>${p.title ?? p.y}</figcaption>${named.length > 1 ? `<ul class="keys">${named.map((l) => `<li><svg width="26" height="8" aria-hidden="true"><path class="curve ${l.tone}" d="M1 4H25"/></svg>${l.name}</li>`).join('')}</ul>` : ''}${plotSvg(p, width)}`;
};

/* ---------- Page ---------- */
export function start() {
  const $ = (s, el = document) => el.querySelector(s), main = $('main'), nav = $('nav'), still = matchMedia('(prefers-reduced-motion: reduce)');
  const memory = {}; let redraw = null;
  for (const p of PROBLEMS) memory[p.id] = { state: structuredClone(p.start), guess: null, check: null, open: false };

  const labelHtml = (l) => `<span class="${l.tone ?? ''}${l.align === 'end' ? ' end' : ''}" style="left:${l.x.toFixed(2)}%;top:${l.y.toFixed(2)}%">${l.text}</span>`;
  const drawFigure = (el, id, state, words) => { const f = FIGURES[id](state, words); el.innerHTML = f.svg + `<div class="labels" aria-hidden="true">${f.labels.map(labelHtml).join('')}</div>`; };
  const table = (t) => `<table><caption>${t.caption}</caption><thead><tr>${t.head.map((h) => `<th scope="col">${h}</th>`).join('')}</tr></thead><tbody>${t.rows.map((r) => `<tr><th scope="row">${r[0]}</th>${r.slice(1).map((c) => `<td>${c}</td>`).join('')}</tr>`).join('')}</tbody></table>`;

  nav.innerHTML = `<a class="home" href="#">${U.home}</a><ol>${PROBLEMS.map((p) => `<li><a href="#${p.id}">${T.problems[p.id].short}</a></li>`).join('')}</ol>
    <label><span>${U.choose}</span><select><option value="">${U.home}</option>${PROBLEMS.map((p, i) => `<option value="${p.id}">${i + 1}. ${T.problems[p.id].short}</option>`).join('')}</select></label>`;
  $('select', nav).addEventListener('change', (e) => { location.hash = e.target.value; });

  function home() {
    document.title = T.title; redraw = null;
    main.innerHTML = `<div class="opening"><div><h1 tabindex="-1">${T.title}</h1><p class="lead">${T.intro}</p><p>${T.needs}</p><p><a class="button" href="#${PROBLEMS[0].id}">${U.start}</a></p></div><div class="figure iso" data-theme="light"></div></div>
      <h2>${U.contents}</h2><ol class="contents">${PROBLEMS.map((p) => `<li><a href="#${p.id}">${T.problems[p.id].title}</a> <span>${T.problems[p.id].short}</span></li>`).join('')}</ol>
      <section class="about"><p>${T.credit}</p><p>${T.missing}</p><p>${T.learning}</p></section>`;
    drawFigure($('.figure', main), 'qam', { ebn0: 11, gain: 1, order: 16 }, T.problems.qam.words);
  }

  function options(name, item, chosen) {
    return `<div class="options">${item.options.map((o, i) => `<button type="button" data-${name}="${i}" aria-pressed="${chosen === i}">${o}</button>`).join('')}</div><p class="feedback" data-feedback="${name}" role="status">${chosen === null ? '' : feedback(item, chosen)}</p>`;
  }
  const feedback = (item, i) => `<b>${i === item.answer ? U.right : U.wrong}</b> ${item.why}`;

  function controlHtml(c, t, id) {
    if (c.kind === 'slider') return `<div class="control"><label for="${id}-${c.key}">${t.controls[c.key]}</label><output for="${id}-${c.key}" data-out="${c.key}"></output><input type="range" id="${id}-${c.key}" data-key="${c.key}" min="${c.min}" max="${c.max}" step="${c.step}"></div>`;
    if (c.kind === 'choice') return `<fieldset class="control choice"><legend>${t.controls[c.key]}</legend>${Object.entries(t.choices[c.key]).map(([v, name]) => `<label><input type="radio" name="${id}-${c.key}" data-key="${c.key}" value="${v}"><span>${name}</span></label>`).join('')}</fieldset>`;
    if (c.kind === 'next') return `<button type="button" class="plain" data-next="${c.key}">${t.controls[c.key]}</button>`;
    return `<fieldset class="control bits"><legend>${t.controls[c.key]}</legend>${(c.key === 'message' ? [0, 1, 2, 3, 4] : [...Array(14).keys()]).map((i) => `<button type="button" data-bit="${c.key}" data-index="${i}" aria-label="${U.bit(i + 1)}"></button>`).join('')}</fieldset>`;
  }

  function problem(p, index) {
    const t = T.problems[p.id], own = memory[p.id], next = PROBLEMS[index + 1], previous = PROBLEMS[index - 1];
    document.title = `${t.title} · ${T.title}`;
    main.innerHTML = `<article><header><p class="place">${U.of(index + 1, PROBLEMS.length)}</p><h1 tabindex="-1">${t.title}</h1><p class="lead">${t.situation}</p><p class="source">${t.source}</p></header>
      <section class="guess"><h2>${U.predict}</h2><p>${t.question}</p>${options('guess', { ...t, options: t.options }, own.guess)}<button type="button" class="plain" data-open ${own.open ? 'hidden' : ''}>${U.showBench}</button></section>
      <div class="rest" ${own.open ? '' : 'hidden'}>
      <section class="bench"><h2 tabindex="-1">${U.bench}</h2>
        <div class="rig"><figure class="drawn"><div class="figure iso" data-theme="light"></div><figcaption>${t.caption}</figcaption></figure>
        <div class="side"><div class="controls">${p.controls.map((c) => controlHtml(c, t, p.id)).join('')}</div>
        <p class="presets-name" id="presets">${U.presets}</p><div class="presets" role="group" aria-labelledby="presets">${Object.entries(t.presets).map(([k, n]) => `<button type="button" data-preset="${k}">${n}</button>`).join('')}</div>
        <button type="button" class="plain" data-reset>${U.reset}</button></div></div>
        <p class="cause" role="status">${U.atReset}</p>
        <div class="results"><table class="readouts"><thead><tr><th scope="col">${U.result}</th><th scope="col">${U.now}</th><th scope="col">${U.atBook}</th></tr></thead><tbody>${Object.keys(p.outputs).map((k) => `<tr data-row="${k}"><th scope="row">${t.readouts[k]}</th><td data-now></td><td data-book></td></tr>`).join('')}</tbody></table>
        <div class="plots"></div>${p.id === 'coding' ? '<div class="live-table"></div>' : ''}</div>
      </section>
      <section class="theory"><h2>${U.theory}</h2><p>${t.theory}</p><p class="equation">${t.equation}</p><dl>${t.symbols.map(([a, b]) => `<div><dt>${a}</dt><dd>${b}</dd></div>`).join('')}</dl></section>
      <section class="steps"><h2>${U.steps}</h2><p>${U.stepsNote}</p><ol></ol></section>
      <section class="check"><h2>${U.check}</h2><p>${t.check.question}</p>${options('check', t.check, own.check)}</section>
      <section class="book"><h2>${U.book}</h2>${t.book.map((b) => `<p>${b}</p>`).join('')}${p.id === 'filter' ? `<div class="wide">${table(p.table(null, t.table))}</div>` : ''}</section>
      <section class="recap"><h2>${U.recap}</h2><p>${t.recap}</p></section></div>
      <nav class="turn" aria-label="${U.contents}">${previous ? `<a href="#${previous.id}">${U.previous(T.problems[previous.id].short)}</a>` : ''}${next ? `<a class="button" href="#${next.id}">${U.next(T.problems[next.id].short)}</a>` : `<a class="button" href="#">${U.end}</a>`}</nav></article>`;
    const figure = $('.figure', main), bookOut = p.run(p.start); let shown = structuredClone(own.state), frame = 0, base = null, baseKey = null;

    const drawAt = (s) => { drawFigure(figure, p.id, p.id === 'diversity' ? { ...s, same: s.same === 'true' } : s, t.words); shown = structuredClone(s); };
    function moveFigure(ease) {
      cancelAnimationFrame(frame); const from = shown, to = own.state;
      if (!ease || still.matches || p.id === 'coding') { drawAt(to); return; }
      const t0 = performance.now(), step = (now) => {
        const u = Math.max(0, Math.min(1, (now - t0) / 260)), e = 1 - (1 - u) ** 3, mid = structuredClone(to);
        for (const k of Object.keys(to)) if (typeof to[k] === 'number' && !STEPPED.has(k)) mid[k] = from[k] + (to[k] - from[k]) * e;
        drawAt(u < 1 ? mid : to); if (u < 1) frame = requestAnimationFrame(step);
      }; frame = requestAnimationFrame(step);
    }
    function update({ what = null, dir = '', ease = false } = {}) {
      const s = own.state, r = p.run(s);
      for (const c of p.controls) {
        if (c.kind === 'slider') { const i = $(`#${p.id}-${c.key}`), text = c.format(s[c.key]); i.value = s[c.key]; i.setAttribute('aria-valuetext', text); $(`[data-out="${c.key}"]`, main).textContent = text; }
        if (c.kind === 'choice') for (const i of main.querySelectorAll(`input[data-key="${c.key}"]`)) i.checked = i.value === String(s[c.key]);
        if (c.kind === 'bits') for (const b of main.querySelectorAll(`[data-bit="${c.key}"]`)) { const v = s[c.key][b.dataset.index]; b.setAttribute('aria-pressed', String(v === 1)); b.textContent = c.key === 'message' ? v : Number(b.dataset.index) + 1; }
      }
      const ups = [], downs = [], same = [];
      for (const [k, format] of Object.entries(p.outputs)) {
        const row = $(`[data-row="${k}"]`, main), text = format(r[k]); $('[data-now]', row).innerHTML = text; $('[data-book]', row).innerHTML = format(bookOut[k]); row.classList.toggle('differs', text !== format(bookOut[k]));
        if (base) { const name = t.readouts[k].replace(/^[A-Z](?=[a-z])/, (l) => l.toLowerCase()); (text === format(base[k]) || typeof r[k] !== 'number' || typeof base[k] !== 'number' ? (text === format(base[k]) ? same : []) : r[k] > base[k] ? ups : downs).push(name); }
      }
      if (what) $('.cause', main).innerHTML = (ups.length || downs.length ? U.changed(what, dir, ups, downs) : U.nothing(what)) + (ups.length + downs.length && same.length ? U.sameList(same) : '');
      $('.steps ol', main).innerHTML = t.steps(s, r, fmt).map((x) => `<li>${x}</li>`).join('');
      if (p.plots) { const holder = $('.plots', main), list = p.plots(s, r, t.plot), width = holder.clientWidth; const cols = width > 760 && list.length > 1 ? 2 : 1; holder.dataset.cols = cols; holder.innerHTML = list.map((q, i) => `<figure>${plotHtml({ ...q, key: i }, (width - (cols - 1) * 32) / cols)}</figure>`).join(''); }
      if ($('.live-table', main)) $('.live-table', main).innerHTML = table(p.table(s, t.table, r));
      moveFigure(ease);
    }
    redraw = () => { if (own.open) update(); };
    const begin = (key) => { if (baseKey !== key) { base = p.run(own.state); baseKey = key; base.from = structuredClone(own.state); } };
    const set = (key, value, ease) => {
      begin(key); const before = base.from[key]; own.state[key] = value;
      const dir = typeof value === 'number' && !NUMERIC.has(key) && key !== 'draw' ? (value > before ? U.up : value < before ? U.down : U.same) : U.changedWord;
      update({ what: U.names[key], dir, ease });
    };
    let pending = 0;
    main.oninput = (e) => { const k = e.target.dataset?.key; if (!k || e.target.type !== 'range') return; const v = Number(e.target.value); cancelAnimationFrame(pending); pending = requestAnimationFrame(() => set(k, v, false)); };
    main.onchange = (e) => {
      const k = e.target.dataset?.key; if (!k) return;
      if (e.target.type === 'range') { cancelAnimationFrame(pending); set(k, Number(e.target.value), false); } else set(k, NUMERIC.has(k) ? Number(e.target.value) : e.target.value, true);
      baseKey = null;
    };
    const open = () => { if (own.open) return; own.open = true; $('.rest', main).hidden = false; $('[data-open]', main).hidden = true; update(); };
    main.onclick = (e) => {
      const b = e.target.closest('button'); if (!b) return; const d = b.dataset;
      for (const [name, item] of [['guess', t], ['check', t.check]]) if (d[name] !== undefined) {
        own[name] = Number(d[name]); for (const o of main.querySelectorAll(`[data-${name}]`)) o.setAttribute('aria-pressed', String(o === b));
        $(`[data-feedback="${name}"]`, main).innerHTML = feedback(item, own[name]); if (name === 'guess') open();
      }
      if (d.open !== undefined) { open(); $('.bench h2', main).focus(); }
      if (d.bit) { const list = [...own.state[d.bit]]; list[d.index] ^= 1; baseKey = null; set(d.bit, list, false); baseKey = null; }
      if (d.next) { baseKey = null; set(d.next, own.state[d.next] + 1, false); baseKey = null; }
      if (d.preset || d.reset !== undefined) {
        base = p.run(own.state); own.state = d.preset ? { ...structuredClone(own.state), ...structuredClone(p.presets[d.preset]) } : structuredClone(p.start); baseKey = null;
        update({ what: d.preset ? U.preset(b.textContent) : null, ease: true }); if (!d.preset) $('.cause', main).textContent = U.atReset; base = null;
      }
    };
    if (own.open) update();
  }

  function route(first) {
    const id = location.hash.slice(1), index = PROBLEMS.findIndex((p) => p.id === id);
    main.onclick = main.oninput = main.onchange = null;
    if (index < 0) home(); else problem(PROBLEMS[index], index);
    for (const a of nav.querySelectorAll('a')) a.toggleAttribute('aria-current', a.getAttribute('href') === `#${index < 0 ? '' : id}`);
    for (const a of nav.querySelectorAll('[aria-current]')) a.setAttribute('aria-current', 'page');
    $('select', nav).value = index < 0 ? '' : id;
    if (first !== true) { scrollTo(0, 0); $('h1', main).focus({ preventScroll: true }); }
  }
  addEventListener('hashchange', route); let wide = innerWidth;
  addEventListener('resize', () => { if (innerWidth !== wide) { wide = innerWidth; redraw?.(); } });
  document.documentElement.lang = T.lang; $('.skip').textContent = U.skip; $('.skip').onclick = (e) => { e.preventDefault(); $('h1', main).focus(); }; route(true);
}
if (typeof document !== 'undefined') start();
