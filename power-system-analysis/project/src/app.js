// The page: contents, ten problems, controls and readouts. Numbers come from model.mjs, words from strings.js, drawings from figures.js.
import { LESSON, ORDER, bookInputs, view } from './model.mjs';
import { STR } from './strings.js';
import { drawFigure, drawPlots, tidyLabels } from './figures.js';

const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const fmt = (x, d = 0) => {
  if (x == null) return STR.none;
  if (typeof x !== 'number') return String(x);
  const t = Math.abs(x).toFixed(d), [i, f] = t.split('.'), g = i.length > 4 ? i.replace(/\B(?=(\d{3})+$)/g, ',') : i;
  return (x < 0 && Number(t) !== 0 ? '−' : '') + g + (f ? '.' + f : '');
};
const fill = (s, v) => s.replace(/\{(\w+)\|(\d)\}/g, (_, k, d) => fmt(v[k], +d));
const plain = s => s.replace(/<[^>]+>/g, '');
const moved = (a, b) => a == null || b == null ? (a == null) !== (b == null) : Math.abs(a - b) > Math.max(Math.abs(b) * 1e-3, 1e-6);
const unitGap = u => u === '°' || u === '%' || u === '' ? u : ' ' + u;

// What the learner has done in each problem, kept while the page is open.
const states = Object.fromEntries(ORDER.map(id => [id, { base: 0, inputs: bookInputs(id, 0), guess: null, check: null, book: false }]));
let current = null;

const num = id => ORDER.indexOf(id) + 1;
const link = id => `<a href="#${id}"><span class="n">${num(id)}</span><span>${STR.p[id].nav}</span></a>`;
const quiz = (kind, q, opts) => `<div class="quiz" data-quiz="${kind}"><p class="q" id="q-${kind}">${q}</p><div class="opts" role="group" aria-labelledby="q-${kind}">${opts.map((o, i) => `<button type="button" data-opt="${i}">${o}</button>`).join('')}</div><div class="fb" role="status"></div></div>`;

function control(id, key) {
  const c = LESSON[id].inputs[key], [sym, name, unit, extra] = STR.p[id].inp[key];
  if (c.opts) return `<fieldset class="sw" data-key="${key}"><legend>${name}</legend><div class="seg">${c.opts.map(o => `<button type="button" data-val="${o}">${extra[o]}</button>`).join('')}</div></fieldset>`;
  return `<div class="ctl" data-key="${key}"><label for="i-${key}"><span class="nm">${name}</span> <span class="sy">${sym}</span></label><output for="i-${key}"></output><input id="i-${key}" type="range" min="${c.min}" max="${c.max}" step="${c.step}"></div>`;
}

function home() {
  const ch = [...new Set(ORDER.map(i => STR.p[i].ch))];
  return `<h1 tabindex="-1">${STR.title}</h1><p class="lead">${STR.intro}</p><p><a class="go" href="#${ORDER[0]}">${STR.start}</a></p>
  <div class="toc">${ch.map(c => `<section><h2>${STR.chapters[c]}</h2><ul>${ORDER.filter(i => STR.p[i].ch === c).map(i => `<li>${link(i)}</li>`).join('')}</ul></section>`).join('')}</div>
  <p class="src">${STR.book}</p><p class="warnbox">${STR.safety}</p>`;
}

function problem(id) {
  const p = STR.p[id], i = ORDER.indexOf(id), L = LESSON[id], pn = (j, w) => ORDER[j] ? `<a class="${w}" href="#${ORDER[j]}"><small>${STR[w]}</small> ${STR.p[ORDER[j]].nav}</a>` : '<span></span>';
  return `<p class="where">${STR.problem} ${i + 1} ${STR.of} ${ORDER.length}. ${p.ref}</p><h1 tabindex="-1">${p.nav}</h1><p class="lead">${p.situ}</p>${p.warn ? `<p class="warnbox">${p.warn}</p>` : ''}
  <section class="guess"><h2>${STR.predict}</h2>${quiz('guess', p.ask, p.opts)}<button type="button" class="text" data-act="skip">${STR.skipGuess}</button></section>
  <div class="after" hidden>
  <section class="benchwrap"><h2>${STR.bench}</h2>
    <div class="cases" role="group" aria-label="${STR.cases}">${L.cases.length > 1 ? p.cases.map((c, j) => `<button type="button" data-case="${j}">${c}</button>`).join('') : ''}</div>
    <div class="work"><div class="fig"><div id="figure"></div></div>
      <div class="controls">${Object.keys(L.inputs).map(k => control(id, k)).join('')}<p class="locked" hidden>${p.locked || ''}</p>
        <div class="acts"><button type="button" data-act="reset">${STR.reset}</button><button type="button" data-act="book" aria-pressed="false">${STR.showBook}</button></div></div>
      <div class="effect" role="status"></div></div>
    <div class="results"><table><thead><tr><th scope="col">${STR.quantity}</th><th scope="col">${STR.now}</th><th scope="col">${STR.bookCol}</th></tr></thead><tbody></tbody></table><div class="plots"></div></div>
    <p class="fine">${STR.benchNote}</p>
  </section>
  <section class="read"><h2>${STR.theory}</h2>${p.theory.map(t => `<p>${t}</p>`).join('')}<div class="eq">${p.eq.map(e => `<p>${e}</p>`).join('')}</div><dl aria-label="${STR.symbols}">${p.sym.map(([a, b]) => `<div><dt>${a}</dt><dd>${b}</dd></div>`).join('')}</dl></section>
  <section class="read"><h2>${STR.worked}</h2><ol class="steps"></ol></section>
  <section class="read"><h2>${STR.check}</h2><p class="fine">${STR.added}</p>${quiz('check', p.check.q, p.check.opts)}</section>
  <section class="read"><h2>${STR.recap}</h2><p>${p.recap}</p>${p.note.length ? `<details><summary>${STR.differs}</summary>${p.note.map(n => `<p>${n}</p>`).join('')}</details>` : ''}</section>
  </div>
  <nav class="pn" aria-label="${STR.problem}">${pn(i - 1, 'prev')}${pn(i + 1, 'next')}</nav>`;
}

function showQuiz(kind, chosen, ok, why) {
  const q = $(`[data-quiz="${kind}"]`); if (!q) return;
  $$('button', q).forEach((b, i) => { b.setAttribute('aria-pressed', String(i === chosen)); b.classList.toggle('good', chosen != null && i === ok); });
  $('.fb', q).innerHTML = chosen == null ? '' : `<p><b>${chosen === ok ? STR.right : STR.wrong}</b> ${why}</p>`;
}

/** One line that says what was changed and what followed. */
function effect(id, v, b, inputs, book) {
  const p = STR.p[id], ins = Object.keys(inputs).filter(k => inputs[k] !== book[k] && !(LESSON[id].inputs[k].when && inputs.neutral !== 'on'));
  const lim = (p.limits || []).filter(([k]) => typeof v[k] === 'number' ? v[k] > 0 : v[k]).map(([, t]) => `<p class="limit"><b>${STR.limit}.</b> ${t}</p>`).join('');
  if (!ins.length) return `<p>${STR.same}</p>${lim}`;
  const say = k => (typeof inputs[k] !== 'number' || LESSON[id].inputs[k].opts ? STR.other : inputs[k] > book[k] ? STR.higher : STR.lower).replace('{x}', plain(p.inp[k][1]).replace(/ \(.*\)/, ''));
  const g = { up: [], down: [], same: [] };
  if (v.ok !== 0) for (const [k, n] of p.out) if (v[k] != null && b[k] != null) g[!moved(v[k], b[k]) ? 'same' : v[k] > b[k] ? 'up' : 'down'].push(plain(n));
  return `<p>${[STR.changed.replace('{in}', ins.map(say).join(', ')), ...[['up', 'up'], ['down', 'down'], ['same', 'unchanged']].filter(([a]) => g[a].length).map(([a, s]) => STR[s].replace('{x}', g[a].join(', ')))].join(' ')}</p>${lim}`;
}

let queued = 0;
const refresh = () => { if (!queued) queued = requestAnimationFrame(() => { queued = 0; update(); }); };
function update() {
  const id = current; if (!id) return;
  const s = states[id], p = STR.p[id], L = LESSON[id], book = bookInputs(id, s.base), v = view(id, s.inputs), b = view(id, book);
  const shown = s.book ? b : v, src = s.book ? book : s.inputs;
  for (const k of Object.keys(L.inputs)) {
    const el = $(`[data-key="${k}"]`), c = L.inputs[k];
    if (c.opts) { $$('button', el).forEach(x => x.setAttribute('aria-pressed', String(x.dataset.val === String(src[k])))); continue; }
    const off = c.when && src.neutral !== 'on', val = off ? shown[k] : src[k], [, , unit, d] = p.inp[k], text = fmt(val, d) + unitGap(unit), r = $('input', el);
    r.disabled = !!off; r.value = val; r.setAttribute('aria-valuetext', text); $('output', el).textContent = text;
    r.style.setProperty('--at', `${(r.value - c.min) / (c.max - c.min) * 100}%`); el.classList.toggle('moved', !off && val !== book[k]);
  }
  const lock = $('.locked'); lock.hidden = !(p.locked && src.neutral === 'off');
  $$('[data-case]').forEach(x => x.setAttribute('aria-pressed', String(+x.dataset.case === s.base)));
  const bk = $('[data-act="book"]'); bk.setAttribute('aria-pressed', String(s.book)); bk.textContent = s.book ? STR.showMine : STR.showBook;
  const ctx = { v: shown, b, t: STR.fig, f: fmt, calc: ch => view(id, { ...src, ...ch }) };
  $('#figure').innerHTML = drawFigure(id, ctx);
  $('.plots').innerHTML = drawPlots(id, ctx).map(q => `<figure>${q.svg}</figure>`).join('');
  $$('#figure svg, .plots svg').forEach(tidyLabels);
  $('.effect').innerHTML = effect(id, shown, b, src, book);
  $('tbody').innerHTML = p.out.map(([k, n, u, d]) => { const m = moved(shown[k], b[k]) && shown[k] != null && b[k] != null ? (shown[k] > b[k] ? '▲' : '▼') : ''; return `<tr><th scope="row">${n}</th><td>${m ? `<span class="mk" aria-hidden="true">${m}</span>` : ''}${fmt(shown[k], d)}${shown[k] == null ? '' : unitGap(u)}</td><td>${fmt(b[k], d)}${unitGap(u)}</td></tr>`; }).join('');
  $('.steps').innerHTML = (shown.ok === 0 && p.stepsNone || p.steps).map(t => `<li>${fill(typeof t === 'string' ? t : t[src.type], shown)}</li>`).join('');
}

function reveal(id) { const s = states[id]; $('.after').hidden = s.guess == null; $('[data-act="skip"]').hidden = s.guess != null; if (s.guess != null) update(); }

function route(first) {
  const id = location.hash.slice(1); current = ORDER.includes(id) ? id : null;
  const main = $('main'); main.innerHTML = current ? problem(current) : home(); main.className = current ? 'prob' : 'home';
  document.title = current ? `${STR.p[current].nav} | ${STR.title}` : STR.title;
  $$('#nav a').forEach(a => a.getAttribute('href') === '#' + (current || '') ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current')); $('#jump').value = current || '';
  if (current) { const s = states[current], p = STR.p[current]; if (typeof s.guess === 'number') showQuiz('guess', s.guess, p.ok, p.why); showQuiz('check', s.check, p.check.ok, p.check.why); reveal(current); }
  if (first !== true) { scrollTo(0, 0); $('h1', main).focus({ preventScroll: true }); }
}

function boot() {
  document.body.innerHTML = `<a class="skip" href="#main">${STR.skip}</a><header><nav id="nav" aria-label="${STR.problems}"><a href="#" class="hm">${STR.home}</a><ol>${ORDER.map(i => `<li>${link(i)}</li>`).join('')}</ol></nav><label class="jump">${STR.menu}<select id="jump"><option value="">${STR.home}</option>${ORDER.map(i => `<option value="${i}">${num(i)}. ${STR.p[i].nav}</option>`).join('')}</select></label></header><main id="main"></main>`;
  const dark = matchMedia('(prefers-color-scheme: dark)'), theme = () => { document.body.dataset.theme = dark.matches ? 'dark' : 'light'; };
  document.body.classList.add('iso'); theme(); dark.addEventListener('change', theme);
  addEventListener('hashchange', () => { if (location.hash !== '#main') route(); });
  $('.skip').addEventListener('click', e => { e.preventDefault(); $('main h1').focus(); });
  $('#jump').addEventListener('change', e => { location.hash = e.target.value; });
  const main = $('main');
  main.addEventListener('input', e => {
    if (e.target.type !== 'range') return;
    const s = states[current], k = e.target.closest('[data-key]').dataset.key; if (s.book) s.book = false;
    s.inputs = { ...s.inputs, [k]: +e.target.value }; refresh();
  });
  // Sliders with very fine steps still move a useful amount per arrow key.
  main.addEventListener('keydown', e => {
    const r = e.target; if (r.type !== 'range' || (r.max - r.min) / r.step < 1000) return;
    const d = { ArrowUp: 1, ArrowRight: 1, ArrowDown: -1, ArrowLeft: -1 }[e.key]; if (!d) return;
    e.preventDefault(); r.value = +r.value + d * (e.shiftKey ? 10 : 1) * .5; r.dispatchEvent(new Event('input', { bubbles: true }));
  });
  main.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    const s = states[current], p = STR.p[current], d = b.dataset;
    if (d.opt != null) {
      const kind = b.closest('[data-quiz]').dataset.quiz, i = +d.opt, q = kind === 'guess' ? p : p.check;
      s[kind] = i; showQuiz(kind, i, q.ok, q.why); if (kind === 'guess') reveal(current); return;
    }
    if (d.act === 'skip') { s.guess = 'skipped'; reveal(current); $('.benchwrap h2').scrollIntoView(); return; }
    if (d.case != null) { s.base = +d.case; s.inputs = bookInputs(current, s.base); s.book = false; }
    if (d.act === 'reset') { s.inputs = bookInputs(current, s.base); s.book = false; }
    if (d.act === 'book') s.book = !s.book;
    if (d.val != null) { const k = b.closest('[data-key]').dataset.key, o = LESSON[current].inputs[k].opts.find(x => String(x) === d.val); if (k === 'neutral' && o === 'on' && !s.book) { const v = view(current, s.inputs); s.inputs = { ...s.inputs, Ic: Math.min(20, Math.round(v.Ic * 2) / 2), angC: Math.round(v.angC / 5) * 5 }; } s.book = false; s.inputs = { ...s.inputs, [k]: o }; }
    refresh();
  });
  addEventListener('resize', refresh);
  route(true);
}
boot();
