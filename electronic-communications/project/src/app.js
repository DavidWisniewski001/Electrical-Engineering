// The page: builds each problem from the words, runs the model, and keeps drawing, table, steps and plot in step.
import * as M from './model.mjs';
import { S } from './strings.js';
import { FIG, plot, smith, live, SIZE, W } from './figures.js';

const $ = (q, el = document) => el.querySelector(q), esc = (s) => String(s).replace(/&/g, '&amp;').replace(/"/g, '&quot;');
const U = S.ui, IDS = Object.keys(S.p), GROUP_STARTS = [0, 2, 4, 7];
const still = matchMedia('(prefers-reduced-motion: reduce)'), dark = matchMedia('(prefers-color-scheme: dark)');

// ---- number formats ----
const neg = (s) => String(s).replace(/^-/, '−');
const f = {
  minus: neg, d: (v, n) => neg(v.toFixed(n)), i: (v) => neg(Math.round(v).toLocaleString('en-US')),
  n: (v) => neg((+v.toFixed(4)).toLocaleString('en-US', { maximumFractionDigits: 4 })), m: (v) => f.n(v),
  s: (v, p) => { if (!Number.isFinite(v)) return '∞'; if (v === 0) return '0'; const r = +v.toPrecision(p), dec = Math.max(0, p - 1 - Math.floor(Math.log10(Math.abs(r)))); return neg(r.toLocaleString('en-US', { maximumFractionDigits: Math.min(12, dec) })); },
  si: (v, unit, p) => { if (v === 0) return `0 ${unit}`; const e = [[1e4, 1e3, 'k'], [1, 1, ''], [1e-3, 1e-3, 'm'], [1e-6, 1e-6, 'µ'], [1e-9, 1e-9, 'n'], [1e-12, 1e-12, 'p'], [0, 1e-15, 'f']].find((q) => +Math.abs(v).toPrecision(p) >= q[0]); return `${f.s(v / e[1], p)} ${e[2]}${unit}`; },
  W: (v) => f.si(v, 'W', 4), w: (v) => f.si(v, 'W', v >= 1000 && v < 1e4 ? 4 : 3), A: (v) => f.si(v, 'A', 3), a: (v) => f.si(v, 'A', 3), V: (v) => f.si(v, 'V', 3), v: (v) => f.si(v, 'V', 3),
  R: (v) => v >= 1000 ? `${f.s(v / 1000, 4)} Mbps` : `${f.s(v, 4)} kbps`, rate: (v) => f.R(v),
  Z: (a, b) => `${f.s(a, 3)} ${b < 0 ? '−' : '+'} j${f.s(Math.abs(b), 3)}`, z: (a, b) => `${f.Z(a, b)} Ω`,
};
const unit = (u, p = 3) => (v) => `${f.s(v, p)}${u === '%' ? '' : ' '}${u}`;
const OUT = {
  decibels: { total: (v) => `${f.n(v)} dB`, ratio: (v) => v >= 1e6 || v < 1e-3 ? `10<sup>${f.n(Math.log10(v))}</sup>` : f.s(v, 3), pinW: f.W, poutW: f.W, pout: (v) => `${f.n(v)} dBm` },
  tuned: { i: f.A, vl: f.V, vc: f.V, vr: f.V, fr: unit('kHz', 4), q: (v) => f.s(v, 3), bw: unit('kHz') },
  am: { carrier: f.W, one: f.W, sidebands: f.W, pt: f.W, it: f.A, useful: unit('%') },
  fm: { mf: (v) => f.s(v, 3), n: f.i, bw: unit('kHz', 4), carson: unit('kHz', 4), carsonShare: unit('%'), carrierShare: unit('%') },
  synth: { fref: unit('kHz', 4), r: f.i, fo: (v, o) => o.locked ? `${f.n(+v.toFixed(3))} MHz` : S.p.synth.fig.nolock, step: unit('kHz', 4), coarse: unit('MHz') },
  superhet: { lo1: (v) => `${f.n(+v.toFixed(1))} MHz`, lo2: (v) => `${f.n(+v.toFixed(1))} MHz`, image: (v) => `${f.n(+v.toFixed(1))} MHz`, bw: unit('MHz'), rej: unit('dB') },
  noise: { vn: unit('µV'), pn: unit('pW'), ps: unit('pW'), snDb: unit('dB'), outDb: unit('dB'), nr: (v) => f.s(v, 3), tn: unit('K') },
  tdm: { data: f.i, frame: f.i, rate: f.R, tframe: unit('µs'), tbit: unit('µs'), levels: f.i, fmax: unit('kHz'), overhead: unit('%') },
  line: { swr: (v) => f.s(v, 3), refl: unit('%'), waves: (v) => `${f.n(+v.toFixed(2))} λ`, rin: unit('Ω'), xin: unit('Ω') },
  fiber: { loss: (v) => `${f.n(+v.toFixed(1))} dB`, pr: (v) => f.si(v * 1e-6, 'W', 3), margin: unit('dB'), rmax: unit('Mbps'), verdict: (v) => S.p.fiber.verdict[v] },
};
const LOG = { noise: 'b', fiber: 'pt' };
const run = (id, i) => { const o = M.MODELS[id](i); if (id === 'fiber') o.verdict = o.works ? 'ok' : !o.light && !o.speed ? 'both' : o.light ? 'speed' : 'light'; return o; };
const same = (a, b) => typeof a === 'string' || typeof b === 'string' ? a === b : Math.abs(a - b) <= 1e-9 * Math.max(1e-9, Math.abs(a), Math.abs(b));

// ---- plots: what to draw for each problem ----
const up = (v, st) => Math.ceil(v / st - 1e-9) * st;
function plotOf(id, i, o) {
  const w = S.p[id].plot, book = M.defaults(id), at = (e) => M.MODELS[id]({ ...i, ...e });
  if (id === 'decibels') return { x: [0, 40], y: [-120, 60], lines: [[(x) => at({ pad: x }).pout, 'sig']], dot: [i.pad, o.pout] };
  if (id === 'tuned') return { x: [800, 1200], y: [0, Math.max(o.ipeak, .2) * 1.1], lines: [[(x) => at({ f: x }).i, 'sig'], [(x) => M.tuned({ ...book, f: x }).i, 'ref']], bands: [[o.f1, o.f2]], dot: [i.f, o.i] };
  if (id === 'am') return { x: [0, 100], y: [0, Math.max(o.pc * 1.1, 1)], lines: [[(x) => at({ m: x }).sidebands, 'sig'], [(x) => at({ m: x }).carrier, 'ref']], dot: [i.m, o.sidebands] };
  if (id === 'fm') { const J = (n) => (x) => M.bessel(x, 3)[n]; return { x: [0, Math.max(12, Math.ceil(o.mf * 1.1))], y: [-.5, 1], lines: [[J(0), 'ref'], [J(1), 'sig'], [J(2), 'alt']], dot: [o.mf, o.J[0]] }; }
  if (id === 'synth') { const lo = at({ a: 0 }).fo, hi = at({ a: 100 }).fo; return { x: [0, 100], y: [lo - o.coarse * .3, Math.max(hi, lo + o.coarse) + o.coarse * .3], lines: [[(x) => at({ a: Math.round(x) }).fo, 'sig']], rules: [0, 1, 2, 3].map((n) => ({ y: lo + n * o.coarse, name: w.rules(i.n + n) })), dot: [i.a, o.fo] }; }
  if (id === 'superhet') return { x: [5, 100], y: [0, up(at({ q: 100, stages: 3 }).rej, 10)], lines: [1, 2, 3].map((n) => [(x) => at({ q: x, stages: n }).rej, ['sig', 'ref', 'alt'][n - 1]]), dot: [i.q, o.rej] };
  if (id === 'noise') { const hi = at({ b: .01 }).snDb, lo = at({ b: 10 }).outDb; return { x: [.01, 10, true], y: [-up(-lo, 10), up(hi, 10)], lines: [[(x) => at({ b: x }).outDb, 'sig'], [(x) => at({ b: x }).snDb, 'ref']], dot: [i.b, o.outDb] }; }
  if (id === 'tdm') { const tone = (ms) => Math.sin(2 * Math.PI * .8 * ms), st = 2 / o.levels, hold = (ms) => { const v = tone(Math.floor(ms * i.fs + 1e-9) / i.fs); return Math.min(1 - st / 2, (Math.floor((v + 1) / st) + .5) * st - 1); }; return { x: [0, 2.5], y: [-1.2, 1.2], lines: [[hold, 'sig'], [tone, 'ref']] }; }
  if (id === 'fiber') { const db = (x) => at({ len: x }).margin - 30; return { x: [0, 20], y: [Math.min(-60, -up(-db(20), 20)), Math.max(0, up(db(0), 10))], lines: [[db, 'sig']], rules: [{ y: -30, name: w.rules[0] }], dot: [i.len, o.margin - 30] }; }
  return null;
}
function spec(id, i, o) {
  const q = plotOf(id, i, o), w = S.p[id].plot; if (!q) return null;
  return { alt: w.alt, x: { min: q.x[0], max: q.x[1], log: q.x[2], label: w.x }, y: { min: q.y[0], max: q.y[1] }, bands: q.bands, rules: q.rules, dot: q.dot, lines: q.lines.map(([fn, cls], n) => ({ fn, cls, name: w.lines[n] })) };
}

// ---- markup ----
const slug = (id, k) => `${id}-${k}`;
function control(id, k) {
  const w = S.p[id], [name, sym, u, choices] = w.inputs[k], [val, min, max, step] = M.INPUTS[id][k], extra = w.addedInputs?.includes(k) ? ` <small>(${U.added.toLowerCase()})</small>` : '';
  const label = `${name}${sym ? ` <span class="sym">${sym}</span>` : ''}${extra}`;
  if (choices) return `<fieldset class="choice"><legend>${label}</legend><div>${min.map((v) => `<label><input type="radio" name="${slug(id, k)}" data-k="${k}" value="${v}"${v === val ? ' checked' : ''}><span>${choices[v]}</span></label>`).join('')}</div></fieldset>`;
  const log = LOG[id] === k;
  return `<div class="slide"><label for="${slug(id, k)}">${label}</label><output for="${slug(id, k)}" data-v="${k}"></output><input type="range" id="${slug(id, k)}" data-k="${k}" ${log ? 'min="0" max="300" step="1"' : `min="${min}" max="${max}" step="${step}"`}></div>`;
}
const options = (list, kind) => `<div class="opts">${list.map((t, n) => `<button type="button" data-${kind}="${n}" aria-pressed="false">${t}</button>`).join('')}</div><p class="feedback" role="status"></p>`;
function problem(id, n) {
  const w = S.p[id], next = IDS[n + 1], legend = w.plot ? w.plot.lines.map((t, j) => `<li><i class="key ${plotOf(id, M.defaults(id), run(id, M.defaults(id))).lines[j][1]}"></i>${t}</li>`).join('') + (w.plot.band ? `<li><i class="key band"></i>${w.plot.band}</li>` : '') : '';
  return `<section class="prob" id="${id}" aria-labelledby="${id}-h">
<header><h3 id="${id}-h">${w.title}</h3><p class="ref">${w.ref}</p><p>${w.problem}</p></header>
<div class="ask"><h4>${U.predict}</h4><p>${w.predict.q}</p>${options(w.predict.options, 'guess')}<button type="button" class="act" data-act="show" hidden>${U.show}</button></div>
<div class="bench"><figure><div class="figtop"><span>${U.fig} ${n + 1}</span><span>${w.name}</span></div><div class="draw" style="aspect-ratio:${W}/${SIZE[id]}"></div><ol class="parts"></ol><p class="viewing" hidden>${U.comparing}</p><figcaption>${w.caption} ${U.arrows}</figcaption></figure>
<form class="controls" onsubmit="return false"><h4>${U.controls}</h4>${Object.keys(w.inputs).map((k) => control(id, k)).join('')}
<p class="change" role="status">${U.start}</p><p class="limit" role="status" hidden></p>
<div class="acts"><button type="button" class="act" data-act="reset">${U.reset}</button><button type="button" class="act" data-act="compare" aria-pressed="false">${U.compare}</button>${(w.presets || []).map((p, j) => `<button type="button" class="act" data-preset="${j}">${p.name}</button>`).join('')}${id === 'tdm' ? `<button type="button" class="act" data-act="spin">${U.stop}</button>` : ''}</div></form></div>
<div class="two"><div class="results"><table><caption>${U.table}</caption><thead><tr><th scope="col">${U.quantity}</th><th scope="col">${U.now}</th><th scope="col">${U.book}</th></tr></thead><tbody>${Object.entries(w.outs).map(([k, t]) => `<tr data-o="${k}"><th scope="row">${t}</th><td class="now"></td><td class="was"></td></tr>`).join('')}</tbody></table></div>
<div class="plot">${w.plot ? `<p class="ylab">${w.plot.y}</p><div class="chart"></div>${w.plot.lines.length > 1 || w.plot.band ? `<ul class="legend">${legend}</ul>` : ''}<p class="read">${U.hover}</p>` : `<div class="chart"></div><p class="read">${w.smithCaption}</p>`}</div></div>
<div class="two"><div><h4>${U.theory}</h4>${w.theory.map((t) => `<p>${t}</p>`).join('')}</div><div><p class="formula">${w.formula}</p><dl>${w.symbols.map(([a, b]) => `<div><dt>${a}</dt><dd>${b}</dd></div>`).join('')}</dl></div></div>
<div class="two"><div><h4>${U.work}</h4><ol class="steps"></ol></div><div>${w.note ? `<h4>${U.bookNote}</h4>${w.note.map((t) => `<p>${t}</p>`).join('')}` : ''}</div></div>
<div class="ask"><h4>${U.check}</h4><p>${w.check.q}</p>${options(w.check.options, 'check')}</div>
${next && !GROUP_STARTS.includes(n + 1) ? `<p class="next">${w.next} <a href="#${next}">${S.p[next].name}</a></p>` : ''}</section>`;
}

document.documentElement.lang = S.lang; document.title = S.title;
$('#app').innerHTML = `<a class="skip" href="#${IDS[0]}">${S.skip}</a><header class="top"><h1>${S.title}</h1><p>${S.intro}</p><p>${S.source}</p><p class="safety">${S.safety}</p></header>
<nav aria-label="${S.nav}"><ul>${IDS.map((id) => `<li><a href="#${id}">${S.p[id].name}</a></li>`).join('')}</ul></nav>
<main>${S.groups.map((g, n) => { const ids = IDS.slice(GROUP_STARTS[n], GROUP_STARTS[n + 1]), last = ids[ids.length - 1], after = IDS[IDS.indexOf(last) + 1]; return `<div class="group"><h2>${g.title}</h2>${ids.map((id) => problem(id, IDS.indexOf(id))).join('')}<p class="recap">${g.recap}${after ? ` ${S.p[last].next} <a href="#${after}">${S.p[after].name}</a>` : ''}</p></div>`; }).join('')}</main>
<footer><h2>${S.end.title}</h2><ul>${S.end.items.map((t) => `<li>${t}</li>`).join('')}</ul></footer>`;

// ---- behaviour of one problem ----
const all = {};
function start(id) {
  const root = document.getElementById(id), w = S.p[id], book = M.defaults(id), bookOut = run(id, book);
  let now = { ...book }, shown = { ...book }, from = { ...book }, key = null, comparing = false, visible = false, frame = 0, sp = null;
  const def = M.INPUTS[id], numeric = (k) => typeof def[k][1] === 'number';
  const bounds = (k) => def[k].slice(1, 3), toSlider = (k, v) => { if (LOG[id] !== k) return v; const [a, b] = bounds(k); return 300 * Math.log(v / a) / Math.log(b / a); };
  const fromSlider = (k, v) => { if (LOG[id] !== k) return +v; const [a, b] = bounds(k); return Math.min(b, Math.max(a, +(a * (b / a) ** (v / 300)).toPrecision(2))); };
  const shownValue = (k) => `${f.n(now[k])}${w.inputs[k][2] ? (w.inputs[k][2] === '%' ? '' : ' ') + w.inputs[k][2] : ''}`;

  function draw(i) {
    const o = run(id, i), dir = (k) => { const a = k in book && k in i ? i[k] : o[k], b = k in book && k in i ? book[k] : bookOut[k]; return typeof a !== 'number' || same(a, b) ? 0 : Math.sign(a - b); };
    $('.draw', root).innerHTML = FIG[id](i, o, { t: { ...w.fig, alt: esc(w.fig.alt) }, f, dir });
    $('.parts', root).innerHTML = live.labels.map((l) => `<li>${l.name}${l.value ? ` <b>${l.value}</b>` : ''}</li>`).join('');
    if (id === 'tdm') arm = live.arm;
  }
  let arm = null, spinning = !still.matches, turn = 0, last = 0;
  function spin(t) { if (!spinning || !visible) { last = 0; return; } if (last) turn = (turn + (t - last) / 9000) % 1; last = t; $('.arm', root)?.setAttribute('d', arm(turn)); requestAnimationFrame(spin); }
  const spinLabel = () => { const b = $('[data-act="spin"]', root); if (b) b.textContent = spinning ? U.stop : U.run; };

  // Move the drawing to a new state: at once while a control is dragged, eased after a button.
  function go(target, ease) {
    cancelAnimationFrame(frame); if (!visible) { shown = { ...target }; return; }
    const a = { ...shown }, t0 = performance.now();
    if (!ease || still.matches) { shown = { ...target }; frame = requestAnimationFrame(() => draw(shown)); return; }
    const stepTo = (t) => {
      const u = Math.min(1, (t - t0) / 260), e = 1 - (1 - Math.max(0, u)) ** 3, mid = { ...target };
      if (u < 1) for (const k in target) if (numeric(k) && a[k] !== target[k]) { const st = def[k][3]; mid[k] = Math.min(def[k][2], Math.max(def[k][1], +(Math.round((a[k] + (target[k] - a[k]) * e) / st) * st).toFixed(4))); }
      shown = mid; draw(mid); if (u < 1) frame = requestAnimationFrame(stepTo);
    };
    frame = requestAnimationFrame(stepTo);
  }
  function numbers() {
    const o = run(id, now);
    for (const k in def) {
      if (numeric(k)) { const el = document.getElementById(slug(id, k)); if (document.activeElement !== el || Math.abs(fromSlider(k, el.value) - now[k]) > 1e-9) el.value = toSlider(k, now[k]); const s = shownValue(k); $(`[data-v="${k}"]`, root).textContent = s; el.setAttribute('aria-valuetext', s); }
      else root.querySelectorAll(`[data-k="${k}"]`).forEach((r) => { r.checked = r.value === String(now[k]); });
    }
    for (const k in w.outs) { const row = $(`[data-o="${k}"]`, root), v = o[k], b = bookOut[k]; $('.now', row).innerHTML = OUT[id][k](v, o) + (same(v, b) ? '' : typeof v === 'number' ? (v > b ? ' ▲' : ' ▼') : ''); $('.was', row).innerHTML = OUT[id][k](b, bookOut); row.classList.toggle('moved', !same(v, b)); }
    $('.steps', root).innerHTML = w.steps(now, o, f).map(([a, b]) => `<li>${a}<span>${b}</span></li>`).join('');
    const lim = w.limit?.(now, o, f), le = $('.limit', root), text = lim ? `<b>${U.limit}.</b> ${lim}` : ''; if (le.innerHTML !== text) le.innerHTML = text; le.hidden = !lim;
    sp = spec(id, now, o); $('.chart', root).innerHTML = sp ? plot(sp) : smith(now, o, { t: { ...w.smith, alt: esc(w.smith.alt) }, f });
  }
  // One line of cause and effect: which results moved, which way, and which did not.
  function effect(before, cause) {
    const a = run(id, before), b = run(id, now), moved = [], fixed = [], low = (t) => /^(Q|S\/N|Carson)/.test(t) ? t : t[0].toLowerCase() + t.slice(1);
    for (const k in w.outs) { if (same(a[k], b[k])) fixed.push(low(w.outs[k])); else moved.push(typeof b[k] === 'number' ? `${low(w.outs[k])} ${Math.abs(b[k] - a[k]) && b[k] > a[k] ? U.up : U.down}` : `${low(w.outs[k])}: ${OUT[id][k](b[k], b).toLowerCase()}`); }
    const list = (q) => q.length > 1 ? `${q.slice(0, -1).join(', ')} ${U.and} ${q[q.length - 1]}` : q[0];
    return `<b>${cause}${moved.length ? `, ${U.so} ${list(moved)}.` : '.'}</b>${moved.length ? (fixed.length ? ` ${U.same}: ${list(fixed)}.` : '') : ` ${U.nothing}`}`;
  }
  const say = (t) => { $('.change', root).innerHTML = t; };
  const causeOf = (k, before) => numeric(k) ? `${w.inputs[k][0]} ${now[k] > before[k] ? U.up : U.down}` : `${w.inputs[k][0]}: ${w.inputs[k][3][now[k]]}`;
  function setCompare(on) { comparing = on; const b = $('[data-act="compare"]', root); b.setAttribute('aria-pressed', on); b.textContent = on ? U.compareOff : U.compare; $('.viewing', root).hidden = !on; }
  function apply(set, ease = true) {
    const before = { ...now }; setCompare(false); now = { ...now, ...set }; key = null; from = { ...now };
    const ks = Object.keys(set).filter((k) => !same(before[k], now[k])); numbers(); go(now, ease);
    say(ks.length ? effect(before, ks.map((k) => causeOf(k, before)).join(', ')) : U.start);
  }
  root.addEventListener('input', (e) => {
    const k = e.target.dataset.k; if (!k) return;
    if (k !== key) { key = k; from = { ...now }; }
    const v = numeric(k) ? fromSlider(k, e.target.value) : typeof def[k][0] === 'number' ? +e.target.value : e.target.value;
    if (!numeric(k)) from = { ...now };
    now = { ...now, [k]: v }; setCompare(false); numbers(); go(now, !numeric(k));
    say(same(from[k], now[k]) ? U.fresh : effect(from, causeOf(k, from)));
  });
  root.addEventListener('change', () => { key = null; });
  root.addEventListener('click', (e) => {
    const b = e.target.closest('button'); if (!b) return; const d = b.dataset;
    for (const [kind, q] of [['guess', w.predict], ['check', w.check]]) if (d[kind] !== undefined) {
      const ask = b.closest('.ask'), ok = +d[kind] === q.right; ask.querySelectorAll('.opts button').forEach((x) => { x.setAttribute('aria-pressed', x === b); x.classList.toggle('ok', x === b && ok); });
      $('.feedback', ask).innerHTML = `<b>${ok ? U.right : U.wrong}</b> ${q.why}`; const show = $('[data-act="show"]', ask); if (show) show.hidden = false;
    }
    if (d.act === 'show') { apply({ ...book, ...w.predict.set }); const before = { ...book }; say(effect(before, Object.keys(w.predict.set).map((k) => causeOf(k, before)).join(', '))); $('.bench', root).scrollIntoView({ behavior: still.matches ? 'auto' : 'smooth', block: 'start' }); }
    if (d.act === 'reset') { apply(book); say(U.atBook); }
    if (d.act === 'compare') { setCompare(!comparing); go(comparing ? book : now, true); }
    if (d.act === 'spin') { spinning = !spinning; spinLabel(); requestAnimationFrame(spin); }
    if (d.preset !== undefined) { const s = w.presets[d.preset].set; apply(typeof s === 'function' ? s(now) : s); }
  });
  const chart = $('.chart', root), read = $('.read', root);
  chart.addEventListener('pointermove', (e) => {
    const svg = $('svg', chart); if (!sp || !svg) return; const r = svg.getBoundingClientRect(), px = (e.clientX - r.left) / r.width * plot.width, x = plot.at(sp, px);
    $('.p-cross', svg).setAttribute('d', plot.cross(px)); read.textContent = `${sp.x.label}: ${f.s(x, 3)}. ${sp.lines.map((l) => `${l.name}: ${f.s(l.fn(x), 3)}`).join('. ')}.`;
  });
  chart.addEventListener('pointerleave', () => { $('.p-cross', chart)?.setAttribute('d', ''); if (sp) read.textContent = U.hover; });
  numbers(); spinLabel();
  all[id] = { see(v) { const first = v && !visible; visible = v; if (first) { draw(shown); if (id === 'tdm' && spinning) requestAnimationFrame(spin); } } };
}
const theme = () => { document.documentElement.dataset.theme = dark.matches ? 'dark' : 'light'; };
theme(); dark.addEventListener('change', theme);
IDS.forEach(start);
const io = new IntersectionObserver((es) => es.forEach((e) => all[e.target.closest('.prob').id].see(e.isIntersecting)), { rootMargin: '500px 0px' });
document.querySelectorAll('.draw').forEach((d) => io.observe(d));
const links = [...document.querySelectorAll('nav a')], io2 = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) links.forEach((a) => { const on = a.hash === `#${e.target.id}`; if (on) { a.setAttribute('aria-current', 'true'); const ul = a.closest('ul'); ul.scrollLeft = a.offsetLeft - ul.clientWidth / 2 + a.offsetWidth / 2; } else a.removeAttribute('aria-current'); }); }), { rootMargin: '-45% 0px -54% 0px' });
document.querySelectorAll('.prob').forEach((s) => io2.observe(s));
