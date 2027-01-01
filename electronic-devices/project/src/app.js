// The page: controls, readouts, plots and routing. Models come from model.mjs, drawings from figures.js, words from strings.js.
import * as M from './model.mjs';
import { figures } from './figures.js';
import { S, ORDER } from './strings.js';

/* ---------- number formatting ---------- */
const minus = s => String(s).replace('-', '−');
const sig = (x, n = 4) => { if (!Number.isFinite(x)) return '∞'; if (x === 0) return '0'; const d = Math.max(0, n - 1 - Math.floor(Math.log10(Math.abs(x)) + 1e-9)); return minus(String(+x.toFixed(Math.min(d, 9)))); };
const PRE = [[1e9, 'G'], [1e6, 'M'], [1e3, 'k'], [1, ''], [1e-3, 'm'], [1e-6, 'µ'], [1e-9, 'n'], [1e-12, 'p'], [1e-15, 'f']];
const eng = (unit, n = 3, floor = 1e-15) => x => {
  if (!Number.isFinite(x)) return S.none; const a = Math.abs(x); if (a < floor) return `0 ${unit}`;
  let [k, p] = PRE.find(([k]) => a >= k * 0.99995) || PRE[PRE.length - 1]; return `${sig(x / k, n)} ${p}${unit}`;
};
export const F = { v: eng('V', 4, 1e-7), a: eng('A', 4, 1e-15), ohm: eng('Ω', 3), w: eng('W', 3, 1e-9), f: eng('F', 3), s: eng('s', 3), c: eng('C', 4, 1e-12), hz: eng('Hz', 3), sie: eng('S', 3), num: x => sig(x, 4), db: g => `${sig(20 * Math.log10(g), 3)} dB`, pct: x => `${sig(x * 100, 2)}%`, deg: x => `${Math.round(x)}°`, word: x => x };
const V = x => `${sig(x, 3)} V`;

/* ---------- controls ---------- */
const two = (lo, hi) => { const out = []; for (let e = Math.floor(Math.log10(lo)) - 1; e < 9; e++) for (let m = 10; m < 100; m++) { const x = +(m * 10 ** e).toPrecision(2); if (x >= lo * 0.9999 && x <= hi * 1.0001) out.push(x); } return out; };
const lin = (min, max, step, def, fmt) => { const list = []; for (let k = 0; min + k * step <= max + step / 1e3; k++) list.push(+(min + k * step).toPrecision(6)); return { list, def, fmt }; };
const log = (lo, hi, def, fmt) => ({ list: two(lo, hi), def, fmt });
const flag = def => ({ flag: true, def });

/* ---------- what each problem computes and plots ---------- */
const span = (a, b, n, f) => Array.from({ length: n + 1 }, (_, i) => { const x = a + (b - a) * i / n; return [x, f(x)]; });
const lspan = (a, b, n, f) => span(Math.log10(a), Math.log10(b), n, u => f(10 ** u)).map(([u, y]) => [10 ** u, y]);
const dB = g => 20 * Math.log10(g);
const spread = p => { const g = bf => M.ceAmp({ RF: p.RF, RL: p.RL, RC: 5e3, bf, f: p.f, on: p.on }).gain; return g(200) / g(100) - 1; };
export const DEF = {
  thermistor: {
    controls: { T: lin(250, 400, 1, 300, x => `${x} K`), B: lin(1500, 6000, 100, 4000, x => `${x} K`), RS: log(1e3, 1e5, 25e3, F.ohm), VS: lin(1, 15, .5, 10, V) },
    outs: { RT: F.ohm, V: F.v, I: F.a, slope: F.v },
    run: p => { const r = M.thermistor(p); return { ...r, slope: -r.slope }; },
    plots: (p, r) => [{ x: [250, 400], series: [span(250, 400, 60, T => M.thermistor({ ...p, T }).V)], dots: [[300, 4.734], [310, 3.689], [320, 2.809], [330, 2.110], [340, 1.577], [350, 1.180], [360, .888], [370, .673], [380, .515], [390, .398], [400, .311]], mark: [p.T, r.V], zero: true }],
  },
  diode: {
    controls: { TC: lin(0, 100, 1, 20, x => `${x} °C`), VS: lin(1, 15, .5, 5, V), R3: log(1e3, 2e5, 5e4, F.ohm) },
    outs: { V: F.v, I: F.a, Is: F.a, rd: F.ohm }, run: M.diodeTemp,
    plots: (p, r) => [{ x: [0, 100], series: [span(0, 100, 50, TC => M.diodeTemp({ ...p, TC }).V)], dots: [.5476, .5250, .5023, .4796, .4568, .4339, .4110, .3881, .3651, .3421, .3190].map((y, i) => [i * 10, y]), mark: [p.TC, r.V] }],
  },
  charger: {
    controls: { Vm: lin(5, 30, .5, 16, V), VB: lin(6, 24, .5, 12, V), R: log(10, 500, 50, F.ohm) },
    outs: { peak: F.a, avg: F.a, charge50: F.c, angle: F.deg, piv: F.v }, floors: { peak: 1e-6, avg: 1e-6, charge50: 1e-7 },
    run: p => { const r = M.charger(p); if (r.peak < 1e-6) { r.peak = r.avg = r.charge50 = 0; } return r; },
    plots: (p, r) => { const pts = []; for (let k = 0; k <= 288; k++) pts.push([k * 5 / 720 * 1000 / 60, r.i[(k * 5) % 720] * 1e3]); return [{ x: [0, 34], series: [pts], dots: [[0, 0], [3, 33.85], [4, 61.48], [5, 47.23], [6, 2.06], [8, 0], [10, 0], [12, 0], [14, 0], [16, 0]], zero: true }]; },
  },
  rectifier: {
    controls: { RL: log(100, 9e4, 1e4, F.ohm), C: log(1e-5, 2.2e-3, 1e-4, F.f), full: flag(true) },
    outs: { avg: F.v, pp: F.v, rms: F.v, Iload: F.a, Ipeak: F.a }, run: M.rectifier,
    plots: (p, r) => { const a = [], b = []; for (let k = 0; k <= 2 * r.per; k += 7) { const t = k * r.dt, s = M.V_SEC * Math.sin(2 * Math.PI * 60 * t); a.push([t * 1e3, r.v[k]]); b.push([t * 1e3, p.full ? Math.abs(s) : Math.max(s, 0)]); } return [{ x: [0, 34], series: [a, b], zero: true }]; },
  },
  zener: {
    controls: { RL: log(100, 51e3, 1e3, F.ohm), VS: lin(8, 30, .5, 18, V), RS: log(100, 1000, 400, F.ohm) },
    outs: { V: F.v, IS: F.a, IL: F.a, IZ: F.a, PZ: F.w },
    run: p => { const r = M.zener(p); if (r.IZ < 1e-9) { r.IZ = 0; r.PZ = 0; } return r; },
    plots: (p, r) => [{ x: [100, 51e3], logx: true, fx: F.ohm, series: [lspan(100, 51e3, 90, RL => M.zener({ ...p, RL }).V)], dots: [[1e3, 12.181], [6e3, 12.311], [11e3, 12.321], [16e3, 12.325], [21e3, 12.327], [26e3, 12.328], [31e3, 12.329], [36e3, 12.329], [41e3, 12.330], [46e3, 12.330], [51e3, 12.331]], mark: [p.RL, r.V], zero: true }],
  },
  inverting: {
    controls: { Vin: lin(0, 6, .1, 3, V), R1: log(1e3, 1e4, 1e3, F.ohm), R2: log(1e3, 1e5, 5e3, F.ohm), VCC: lin(5, 18, .5, 15, V) },
    outs: { gain: F.num, peak: F.v, vinMax: F.v, lost: F.v },
    run: p => { const r = M.inverting(p); return { ...r, size: Math.abs(r.gain), peak: Math.abs(r.Vo), lost: Math.max(0, Math.abs(r.want) - r.limit) }; },
    show: { gain: r => r.size },
    plots: (p, r) => [{ x: [-15, 15], series: [span(-15, 15, 300, Vin => M.inverting({ ...p, Vin }).Vo)], dots: [[-14, 14.61], [-5, 14.61], [-3, 14.60], [-1, 5], [0, .0005], [1, -4.999], [3, -14.60], [5, -14.61], [14, -14.61]], mark: [p.Vin, r.Vo] }],
  },
  noninverting: {
    controls: { R2: log(1e3, 99e3, 9e3, F.ohm), f: log(10, 1e7, 1e5, F.hz) },
    outs: { mid: F.num, gain: F.num, f3: F.hz, funity: F.hz, open: F.num },
    run: p => M.noninverting({ ...p, R1: 1e3 }),
    plots: (p, r) => [{ x: [10, 1e8], logx: true, fx: F.hz, y: [-80, 100], series: [lspan(10, 1e8, 140, f => dB(M.closedGain(f, r.G))), lspan(10, 1e8, 140, f => dB(M.openLoop(f)))], dots: [[1e4, 19.96], [3.981e4, 19.42], [3.981e5, 7.931], [1e6, -.962], [3.981e6, -19.97], [1e7, -35.41], [3.981e7, -59.34], [1e8, -75.55]], mark: [p.f, dB(r.gain)] }],
  },
  mosfet: {
    controls: { RS: log(1e3, 2e4, 5e3, F.ohm), RD: log(1e3, 3e4, 8e3, F.ohm), VT: lin(1, 4, .01, 2.24, x => `${x.toFixed(2)} V`), VDD: lin(5, 15, .5, 10, V) },
    outs: { ID: F.a, VGS: F.v, VDS: F.v, gm: F.sie, region: F.word }, run: M.mosBias,
    plots: (p, r) => [{ x: [0, 8], y: [0, Math.max(1, Math.ceil(r.VG / p.RS * 1e3 * 2.2) / 2)], series: [span(0, 8, 160, v => M.drainCurrent(v, r.VDS, p.VT) * 1e3), [[0, r.VG / p.RS * 1e3], [r.VG, 0]]], dots: [[2.5, .02555], [3, .2183], [3.5, .6001], [4, 1.171], [4.5, 1.931], [5, 2.879]], mark: [r.VGS, r.ID * 1e3] }],
  },
  bjt: {
    controls: { bf: lin(50, 300, 5, 100, String), RE: lin(0, 3000, 100, 1000, F.ohm), RB1: log(2e4, 2e5, 4e4, F.ohm), RC: lin(500, 12000, 500, 6000, F.ohm) },
    outs: { IC: F.a, IB: F.a, VBE: F.v, VCE: F.v, region: F.word },
    run: p => { const q = { ...p, VCC: 10, RB2: 1e4 }, r = M.bjtBias(q); return { ...r, hand: M.icHand(q, r.VBE) }; },
    plots: (p, r) => { const top = (10 - r.IB * p.RE) / (p.RC + p.RE) * 1e3; return [{ x: [0, 10], y: [0, top * 1.15], series: [[0, .02, .05, .08, .1, .12, .15, .2, .25, .3, .4, .6, 1, 2, 4, 6, 8, 10].map(v => [v, M.outputCurve(r.IB, v, p.bf) * 1e3]), [[0, top], [10 - r.IB * p.RE, 0]]], mark: [r.VCE, r.IC * 1e3] }]; },
  },
  feedback: {
    controls: { RF: log(1e3, 1e5, 5e3, F.ohm), on: flag(true), bf: lin(50, 300, 5, 100, String), RL: log(1e3, 1e5, 1e4, F.ohm), f: log(10, 1e5, 1e3, F.hz) },
    outs: { gain: F.num, Rin: F.ohm, Iin: F.a, fL: F.hz, spread: F.pct },
    run: p => { const q = M.ceBias(5e3, p.bf), a = { ...p, RC: 5e3 }, r = M.ceAmp(a, q); return { ...r, Iin: r.Iin * 1e-3, open: M.ceAmp({ ...a, on: false }, q), fL: M.ceLow(a, q).fL, spread: spread(p) }; },
    plots: (p, r) => { const g = o => M.ceAmp({ ...p, RC: 5e3, ...o }, r.q).gain; return [
      { x: [10, 1e5], logx: true, fx: F.hz, series: [p.on ? lspan(10, 1e5, 60, f => g({ f })) : [], lspan(10, 1e5, 60, f => g({ f, on: false }))], mark: [p.f, r.gain], zero: true },
      { x: [1e3, 1e5], logx: true, fx: F.ohm, series: [lspan(1e3, 1e5, 50, RF => g({ RF, on: true }))], dots: [5.169, 10.01, 14.45, 18.52, 22.28, 25.76, 28.98, 31.97, 34.77, 37.38].map((y, i) => [(i + 1) * 1e3, y]), ...(p.on ? { mark: [p.RF, r.gain] } : {}), zero: true }]; },
  },
};

export const defaults = id => Object.fromEntries(Object.entries(DEF[id].controls).map(([k, c]) => [k, c.def]));
const shown = (id, k, r) => DEF[id].show?.[k] ? DEF[id].show[k](r) : r[k];
const text = (id, k, r) => k === 'region' ? S.problems[id].regions[r[k]] : DEF[id].outs[k](shown(id, k, r));
/** 1 up, -1 down, 0 when the displayed value is the same, null for a word that changed. */
export const moved = (id, k, was, is) => { if (text(id, k, was) === text(id, k, is)) return 0; if (k === 'region') return null; return shown(id, k, is) > shown(id, k, was) ? 1 : -1; };

/* ---------- plots ---------- */
const nice = (lo, hi, n = 5) => { const raw = (hi - lo) / n, e = 10 ** Math.floor(Math.log10(raw)), step = [1, 2, 2.5, 5, 10].find(m => m * e >= raw * 0.999) * e; const out = []; for (let v = Math.ceil(lo / step - 1e-9) * step; v <= hi + step * 1e-6; v += step) out.push(+v.toPrecision(10)); return { step, out }; };
let clipId = 0;
function plot(host, words, spec, ghost) {
  const W = Math.max(280, Math.min(host.clientWidth || 640, 760)), H = W < 480 ? 250 : 290, L = 54, R = 14, T = 30, B = 46, clip = `clip${clipId++}`;
  const all = [...spec.series, ...(ghost ? ghost.series : [])].flat().concat(spec.dots || []).map(q => q[1]);
  let [y0, y1] = spec.y ? [spec.y[0], Math.max(spec.y[1], ghost?.y ? ghost.y[1] : -Infinity)] : [Math.min(...all), Math.max(...all)];
  if (!spec.y) { if (spec.zero) y0 = 0; if (y1 - y0 < 1e-9) y1 = y0 + 1; const st = nice(y0, y1).step; y0 = Math.floor(y0 / st + 1e-9) * st; y1 = Math.ceil(y1 / st - 1e-9) * st; }
  const lg = spec.logx, u = x => lg ? Math.log10(x) : x, [a, b] = spec.x.map(u), X = x => L + (u(x) - a) / (b - a) * (W - L - R), Y = y => H - B - (y - y0) / (y1 - y0) * (H - T - B);
  const yt = nice(y0, y1, 5).out, xt = lg ? Array.from({ length: Math.floor(b + 1e-9) - Math.ceil(a - 1e-9) + 1 }, (_, i) => 10 ** (Math.ceil(a - 1e-9) + i)) : nice(spec.x[0], spec.x[1], W < 480 ? 5 : 7).out;
  const fx = spec.fx || (x => sig(x, 3)), p1 = x => Math.round(x * 10) / 10, path = pts => pts.length ? 'M' + pts.map(([x, y]) => `${p1(X(x))} ${p1(Math.max(-900, Math.min(1500, Y(y))))}`).join('L') : '';
  let s = `<clipPath id="${clip}"><rect x="${L - 7}" y="${T - 6}" width="${W - L - R + 14}" height="${H - T - B + 12}"/></clipPath>`;
  for (const y of yt) s += `<line class="${Math.abs(y) < 1e-12 ? 'axis' : 'grid'}" x1="${L}" x2="${W - R}" y1="${p1(Y(y))}" y2="${p1(Y(y))}"/><text x="${L - 8}" y="${p1(Y(y)) + 4}" text-anchor="end">${sig(y, 3)}</text>`;
  xt.forEach((x, i) => { if (lg && xt.length > 6 && W < 480 && i % 2) return; s += `<line class="tick" x1="${p1(X(x))}" x2="${p1(X(x))}" y1="${H - B}" y2="${H - B + 5}"/><text x="${p1(X(x))}" y="${H - B + 19}" text-anchor="${i === xt.length - 1 && X(x) > W - 30 ? 'end' : 'middle'}">${fx(x)}</text>`; });
  s += `<text class="name" x="${W - R}" y="${H - 6}" text-anchor="end">${words.x}</text><text class="name" x="${L}" y="16">${words.y}</text><g clip-path="url(#${clip})">`;
  if (ghost) s += ghost.series.map(q => `<path class="ghost" d="${path(q)}"/>`).join('');
  s += [...spec.series].map((q, i) => [q, i]).reverse().map(([q, i]) => `<path class="s${i + 1}" d="${path(q)}"/>`).join('');
  s += (spec.dots || []).map(([x, y]) => `<circle class="dot" cx="${p1(X(x))}" cy="${p1(Y(y))}" r="4"/>`).join('');
  if (spec.mark) s += `<circle class="mark" cx="${p1(X(spec.mark[0]))}" cy="${p1(Y(spec.mark[1]))}" r="6"/>`;
  s += `</g><line class="cross" y1="${T}" y2="${H - B}" visibility="hidden"/>`;
  host.querySelector('svg').outerHTML = `<svg viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" aria-hidden="true">${s}</svg>`;
  host._plot = { X, L, R, W, a, b, lg, fx, spec, words };
  const key = (cls, name) => `<span><svg width="22" height="12" aria-hidden="true">${cls === 'dot' || cls === 'mark' ? `<circle class="${cls}" cx="11" cy="6" r="4"/>` : `<path class="${cls}" d="M1 6H21"/>`}</svg>${name}</span>`;
  host.nextElementSibling.innerHTML = words.series.map((n, i) => spec.series[i]?.length ? key(`s${i + 1}`, n) : '').join('') + (spec.dots ? key('dot', words.dots) : '') + (ghost ? key('ghost', S.ghost) : '');
}
const interp = (pts, x, lg) => { if (!pts.length || x < pts[0][0] || x > pts[pts.length - 1][0]) return null; const u = lg ? Math.log10 : q => q; let i = pts.findIndex(q => q[0] >= x); if (i < 1) i = 1; const [a, b] = [pts[i - 1], pts[i]], t = (u(x) - u(a[0])) / (u(b[0]) - u(a[0]) || 1); return a[1] + (b[1] - a[1]) * t; };
function probe(host, k) {
  const c = host._plot; host._k = k = Math.max(0, Math.min(1, k)); const uu = c.a + (c.b - c.a) * k, x = c.lg ? 10 ** uu : uu;
  const px = c.L + k * (c.W - c.L - c.R), line = host.querySelector('.cross'); line.setAttribute('x1', px); line.setAttribute('x2', px); line.setAttribute('visibility', 'visible');
  host.parentElement.querySelector('.readout').textContent = `${c.words.x.replace(' (log scale)', '')}: ${c.fx(x)}. ` + c.words.series.map((n, i) => { const y = interp(c.spec.series[i] || [], x, c.lg); return y === null ? '' : `${n}: ${sig(y, 4)} (${c.words.y})`; }).filter(Boolean).join('. ');
}
function table(words, spec) {
  const n = 12, rows = [], [a, b] = spec.logx ? spec.x.map(Math.log10) : spec.x, fx = spec.fx || (x => sig(x, 3));
  for (let i = 0; i <= n; i++) { const u = a + (b - a) * i / n, x = spec.logx ? 10 ** u : u; rows.push(`<tr><th scope="row">${fx(x)}</th>${words.series.map((_, j) => { const y = interp(spec.series[j] || [], x, spec.logx); return `<td>${y === null ? '–' : sig(y, 4)}</td>`; }).join('')}</tr>`); }
  let s = `<table><thead><tr><th scope="col">${words.x}</th>${words.series.map(n => `<th scope="col">${n}, ${words.y}</th>`).join('')}</tr></thead><tbody>${rows.join('')}</tbody></table>`;
  if (spec.dots) s += `<table><thead><tr><th scope="col">${words.x}</th><th scope="col">${words.dots}, ${words.y}</th></tr></thead><tbody>${spec.dots.map(([x, y]) => `<tr><th scope="row">${fx(x)}</th><td>${sig(y, 5)}</td></tr>`).join('')}</tbody></table>`;
  return s;
}

/* ---------- page ---------- */
const $ = (q, el = document) => el.querySelector(q), $$ = (q, el = document) => [...el.querySelectorAll(q)];
const plain = s => s.replace(/<[^>]+>/g, '');
const state = {};
let id, cfg, words, st, book, fig, snap = null, active = null;

function shell() {
  document.title = S.title;
  document.body.innerHTML = `<a class="skip" href="#main">${S.skip}</a>
  <header><h1>${S.title}</h1><p>${S.intro}</p><p class="safety">${S.safety}</p></header>
  <div class="layout"><nav aria-label="${S.nav}"><h2>${S.nav}</h2><ol>${ORDER.map(k => `<li><a href="#${k}">${S.problems[k].nav}</a></li>`).join('')}</ol>
  <label class="jump"><span>${S.nav}</span><select>${ORDER.map((k, i) => `<option value="${k}">${i + 1}. ${S.problems[k].nav}</option>`).join('')}</select></label></nav>
  <main id="main" tabindex="-1"></main></div><footer><p>${S.footer}</p></footer>`;
  $('.jump select').addEventListener('change', e => { location.hash = e.target.value; });
  $('.skip').addEventListener('click', e => { e.preventDefault(); $('#main').focus(); });
}
const quiz = (kind, q) => `<fieldset class="quiz" data-quiz="${kind}"><legend>${q.q}</legend>${q.options.map((o, i) => `<button type="button" data-i="${i}" aria-pressed="false">${o}</button>`).join('')}<p class="verdict" role="status"></p></fieldset>`;
function answer(kind, i) {
  const q = words[kind], box = $(`[data-quiz="${kind}"]`), ok = i === q.answer; st[kind] = i;
  $$('button', box).forEach((b, j) => { b.setAttribute('aria-pressed', j === i); b.classList.toggle('correct', j === q.answer && (ok || kind === 'predict')); b.classList.toggle('missed', j === i && !ok); });
  $('.verdict', box).innerHTML = `<b>${ok ? S.right : S.wrong}</b> ${kind === 'predict' ? q.why : q.whys[i]}`;
}
function show(next) {
  id = next; cfg = DEF[id]; words = S.problems[id]; const n = ORDER.indexOf(id);
  st = state[id] ||= { p: defaults(id) }; book = { p: defaults(id) }; book.r = cfg.run(book.p); snap = null; active = null;
  $$('nav a').forEach(a => a.hash === `#${id}` ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current')); $('.jump select').value = id;
  document.title = `${words.title} · ${S.title}`;
  const ctl = Object.entries(cfg.controls).map(([k, c]) => c.flag
    ? `<label class="switch"><input type="checkbox" role="switch" data-k="${k}"><span>${words.controls[k]}</span></label>`
    : `<div class="ctl"><label for="c-${k}">${words.controls[k]}</label><output for="c-${k}"></output><input type="range" id="c-${k}" data-k="${k}" min="0" max="${c.list.length - 1}" step="1"></div>`).join('');
  $('main').innerHTML = `<article><h2>${n + 1}. ${words.title}</h2><p class="ref">${S.ref} ${words.ref}</p>${words.setup}${words.note ? `<p class="safety">${words.note}</p>` : ''}
  <section><h3>${S.predictH}</h3>${quiz('predict', words.predict)}</section>
  <section class="bench"><figure class="iso"><svg class="iso-svg" viewBox="${figures.viewBox}" role="img"></svg><figcaption>${S.figNote}</figcaption></figure>
    <div class="side"><div class="controls">${ctl}<button type="button" class="reset">${S.reset}</button></div></div>
    <p class="change" role="status"></p>
    <table class="outs"><thead><tr><th scope="col">${S.quantity}</th><th scope="col">${S.now}</th><th scope="col">${S.atBook}</th></tr></thead><tbody>${Object.keys(cfg.outs).map(k => `<tr data-o="${k}"><th scope="row">${words.outputs[k]}</th><td class="now"></td><td>${text(id, k, book.r)}</td></tr>`).join('')}</tbody></table></section>
  <section class="plots">${words.plot.map(w => `<div class="plot"><h3>${w.title}</h3><div class="canvas" tabindex="0" role="group" aria-label="${w.title}. ${S.plotHelp}"><svg></svg></div><div class="legend"></div><p class="readout" aria-live="polite">${S.plotHelp}</p><details><summary>${S.numbers}</summary><div class="scroll"></div></details></div>`).join('')}</section>
  <section class="prose"><h3>${S.theoryH}</h3>${words.theory}</section>
  <section class="prose"><h3>${S.workH}</h3><p>${S.workNote}</p><ol class="work"></ol></section>
  <section class="prose"><h3>${S.bookH}</h3>${words.book}</section>
  <section><h3>${S.checkH}</h3>${quiz('check', words.check)}</section>
  <div class="onward">${n ? `<a href="#${ORDER[n - 1]}">${S.prev}: ${S.problems[ORDER[n - 1]].nav}</a>` : ''}${n < ORDER.length - 1 ? `<a class="go" href="#${ORDER[n + 1]}">${S.next}: ${words.link}</a>` : `<p>${S.end}</p>`}</div></article>`;
  fig = figures.mount($('.iso-svg'));
  for (const el of $$('[data-k]')) {
    const k = el.dataset.k, c = cfg.controls[k];
    el.addEventListener('input', () => { if (active !== k) { snap = { p: { ...st.p }, r: cfg.run(st.p) }; active = k; } st.p[k] = c.flag ? el.checked : c.list[+el.value]; render(k); });
    el.addEventListener('change', () => { active = null; });
  }
  $('.reset').addEventListener('click', () => { st.p = defaults(id); snap = null; active = null; render(); $('.change').innerHTML = S.resetLine; });
  $$('.quiz button').forEach(b => b.addEventListener('click', () => answer(b.closest('.quiz').dataset.quiz, +b.dataset.i)));
  for (const c of $$('.canvas')) {
    const at = e => { const b = c.getBoundingClientRect(), q = c._plot; probe(c, ((e.clientX - b.left) - q.L) / (q.W - q.L - q.R)); };
    c.addEventListener('pointermove', at); c.addEventListener('pointerdown', at);
    c.addEventListener('keydown', e => { const d = { ArrowLeft: -.02, ArrowRight: .02, Home: -2, End: 2 }[e.key]; if (d) { e.preventDefault(); probe(c, (c._k ?? .5) + d); } });
  }
  for (const kind of ['predict', 'check']) if (st[kind] !== undefined) answer(kind, st[kind]);
  render();
}
function render(key) {
  const p = st.p, r = cfg.run(p), same = Object.keys(p).every(k => p[k] === book.p[k]);
  for (const el of $$('[data-k]')) { const k = el.dataset.k, c = cfg.controls[k]; if (c.flag) el.checked = p[k]; else { el.value = c.list.indexOf(p[k]); const t = c.fmt(p[k]); el.setAttribute('aria-valuetext', t); $(`output[for="c-${k}"]`).textContent = t; el.style.setProperty('--fill', el.value / (c.list.length - 1) * 100 + '%'); } }
  const dir = k => snap && k in cfg.outs ? moved(id, k, snap.r, r) : 0;
  const up = k => ({ 1: ' ▲', '-1': ' ▼' })[dir(k)] || '';
  const f = { ...words.fig, ohm: F.ohm, v: F.v, a: F.a, w: F.w, f: F.f, hz: F.hz, volts: V, short: x => sig(x, 3), kelvin: x => `${x} K`, celsius: x => `${x} °C` };
  fig.update(id, { p, r, t: f, up });
  let line = S.startLine;
  if (key && snap) {
    const c = cfg.controls[key], ups = [], downs = [], flat = []; let extra = '';
    for (const k of Object.keys(cfg.outs)) { const d = dir(k), n = words.outputs[k]; if (d === null) extra = S.became(n, words.regions[r[k]]); else if (d > 0) ups.push(n); else if (d < 0) downs.push(n); else if (k !== 'region') flat.push(n); }
    line = S.changed(words.controls[key], c.flag ? (p[key] ? S.on : S.off) : p[key] === snap.p[key] ? S.back : p[key] > snap.p[key] ? S.up : S.down, ups, downs, flat) + extra;
  } else if (!same) line = S.moved;
  $('.change').innerHTML = line; $('.iso-svg').setAttribute('aria-label', S.figureAlt(words.title, plain(line)));
  for (const k of Object.keys(cfg.outs)) { const td = $(`[data-o="${k}"] .now`), a = up(k); td.textContent = text(id, k, r); td.dataset.dir = a ? (a.includes('▲') ? 'up' : 'down') : ''; }
  $('.work').innerHTML = words.work(p, r, F).map(x => `<li>${x}</li>`).join('');
  charts(p, r, same);
}
function charts(p, r, same) {
  const specs = cfg.plots(p, r), ghosts = same ? [] : cfg.plots(book.p, book.r);
  $$('.plot').forEach((el, i) => { const c = $('.canvas', el), had = c._k; plot(c, words.plot[i], specs[i], ghosts[i]); if (had !== undefined) probe(c, had); $('.scroll', el).innerHTML = table(words.plot[i], specs[i]); });
}
function route(focus) { const k = location.hash.slice(1), to = ORDER.includes(k) ? k : ORDER[0]; if (to === id) return; show(to); if (focus) { scrollTo(0, 0); $('#main').focus({ preventScroll: true }); } }
export function start() {
  shell(); route(false); addEventListener('hashchange', () => route(true));
  let w = innerWidth, t; addEventListener('resize', () => { if (innerWidth === w) return; w = innerWidth; clearTimeout(t); t = setTimeout(() => charts(st.p, cfg.run(st.p), Object.keys(st.p).every(k => st.p[k] === book.p[k])), 80); });
}
