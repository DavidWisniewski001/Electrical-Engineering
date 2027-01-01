import { T } from './strings.js';
import { PROBLEMS } from './problems.js';
import { figure, needlePath } from './figures.js';

const $ = (s, r = document) => r.querySelector(s), U = T.ui, calm = matchMedia('(prefers-reduced-motion: reduce)');
const state = PROBLEMS.map(p => ({ ...p.start })), answers = {};
let cur = 0, shown = null, raf = 0, prev = null, running = !calm.matches;

// ---- page ----
$('#title').textContent = T.title; $('#intro').textContent = T.intro; $('#book').innerHTML = T.book; $('#safety').textContent = T.safety; $('#skip').textContent = U.skip;
document.title = T.title;
$('#menu summary').textContent = U.menu;
$('#nav').setAttribute('aria-label', U.problems);
$('#nav').innerHTML = `<ol>${T.problems.map(t => `<li><a href="#${t.id}">${t.nav}</a></li>`).join('')}</ol>`;
$('#menu').addEventListener('click', e => { if (e.target.closest('a') && !wide.matches) $('#menu').open = false; });
const wide = matchMedia('(min-width: 1000px)'); const fold = () => { $('#menu').open = wide.matches; }; wide.addEventListener('change', fold); fold();

const quiz = (key, q, i) => `<fieldset class="quiz" data-quiz="${key}"><legend>${q.q}</legend>${q.a.map(([t], a) => `<label><input type="radio" name="${key}${i}" value="${a}"${answers[key + i] === a ? ' checked' : ''}><span>${t}</span></label>`).join('')}<p class="feedback" role="status"></p></fieldset>`;
const control = (k, c, t, v) => {
  const [name, sym] = t.controls[k], lab = name + (sym ? ` <var>${sym}</var>` : '');
  if (c.type === 'range') return `<div class="control"><label for="c-${k}">${lab}</label><span class="num"><input type="number" id="n-${k}" aria-label="${name}" min="${c.min}" max="${c.max}" step="${c.step}" value="${v}">${c.unit ? `<span>${c.unit}</span>` : ''}</span><input type="range" id="c-${k}" min="${c.min}" max="${c.max}" step="${c.step}" value="${v}"></div>`;
  const names = t.options?.[k] ?? c.values.map(x => x.toLocaleString('en-US'));
  if (names.length > 4 || names.join('').length > 34) return `<div class="control"><label for="c-${k}">${lab}</label><select id="c-${k}">${c.values.map((x, i) => `<option value="${x}"${x === v ? ' selected' : ''}>${names[i]}</option>`).join('')}</select></div>`;
  return `<fieldset class="control seg"><legend>${lab}</legend><div>${c.values.map((x, i) => `<label><input type="radio" name="c-${k}" value="${x}"${x === v ? ' checked' : ''}><span>${names[i]}</span></label>`).join('')}</div></fieldset>`;
};

function open(i, focus) {
  cur = i; prev = null; shown = null;
  const p = PROBLEMS[i], t = T.problems[i], s = state[i];
  document.querySelectorAll('#nav a').forEach((a, j) => j === i ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'));
  $('#main').innerHTML = `
  <header class="head"><h2 id="h" tabindex="-1">${t.title}</h2><p class="lead">${t.problem}</p><p class="ref">${U.where}: ${t.ref}. ${t.kind}</p></header>
  <section class="predict"><h3>${U.predict}</h3>${quiz('p', t.predict, i)}</section>
  <section class="bench" aria-label="${U.setup}">
    <div class="view"><div class="iso figure" id="fig"></div><p id="cause" role="status">${U.idle}</p><p id="limit" role="alert"></p>
      <figure class="plot"><div id="plot"></div><figcaption>${t.plot}${t.series ? ` <span class="keys">${t.series.map((x, k) => `<span><svg width="22" height="8" aria-hidden="true"><path class="s${k}" d="M1 4H21"/></svg>${x}</span>`).join('')}</span>` : ''}</figcaption></figure></div>
    <div class="panel"><h3>${U.setup}</h3><form id="controls">${Object.entries(p.controls).map(([k, c]) => control(k, c, t, s[k])).join('')}</form>
      ${p.presets ? `<div class="presets"><span>${U.presets}</span>${t.presets.map((x, k) => `<button type="button" data-preset="${k}">${x}</button>`).join('')}</div>` : ''}
      <div class="actions"><button type="button" id="reset">${U.reset}</button>${p.live ? `<button type="button" id="play"></button>` : ''}</div>
      <table><thead><tr><th scope="col">${U.quantity}</th><th scope="col">${U.now}</th><th scope="col">${U.start}</th></tr></thead><tbody>${Object.keys(p.out).map(k => `<tr data-out="${k}"><th scope="row">${t.outputs[k]}</th><td class="now"></td><td class="was"></td></tr>`).join('')}</tbody></table></div>
  </section>
  <section class="explain"><div class="theory"><h3>${U.theory}</h3><p>${t.theory}</p><p class="eq">${t.eq}</p><dl>${t.symbols.map(([a, b]) => `<div><dt>${a}</dt><dd>${b}</dd></div>`).join('')}</dl></div>
    <div class="worked"><h3>${U.worked}</h3><ol id="steps"></ol>${t.note ? `<p class="small">${t.note}</p>` : ''}${t.caution ? `<p class="caution">${t.caution}</p>` : ''}</div></section>
  ${t.differs ? `<section class="differs"><h3>${U.differs}</h3>${t.differs.map(x => `<p>${x}</p>`).join('')}</section>` : ''}
  <section class="check"><h3>${U.check}</h3>${quiz('c', t.check, i)}</section>
  <footer class="foot"><p>${t.recap} ${t.bridge}</p><nav>${i ? `<a href="#${T.problems[i - 1].id}">${U.prev}: ${T.problems[i - 1].nav}</a>` : '<span></span>'}${i < PROBLEMS.length - 1 ? `<a class="next" href="#${T.problems[i + 1].id}">${U.next}: ${T.problems[i + 1].nav}</a>` : ''}</nav></footer>`;
  for (const [key, q] of [['p', t.predict], ['c', t.check]]) if (answers[key + i] !== undefined) feedback(key, q, answers[key + i]);
  update(true); playLabel();
  if (focus) { scrollTo(0, wide.matches ? 0 : $('#main').offsetTop - 8); $('#h').focus({ preventScroll: true }); }
}
function feedback(key, q, a) { const el = $(`[data-quiz="${key}"] .feedback`), [, ok, why] = q.a[a]; el.textContent = `${ok ? U.right : U.wrong} ${why}`; el.dataset.ok = ok; }

// ---- state to screen ----
function update(first) {
  const p = PROBLEMS[cur], t = T.problems[cur], raw = state[cur], s = p.fix ? p.fix(raw) : raw, o = p.model(s), base = p.model(p.start);
  for (const k of Object.keys(p.controls)) { const r = $('#c-' + k), nn = $('#n-' + k); if (nn) { if (k === 'step') { r.max = nn.max = s.bits; } r.value = s[k]; if (document.activeElement !== nn) nn.value = s[k]; } else if (r) r.value = s[k]; else document.getElementsByName('c-' + k).forEach(x => { x.checked = +x.value === s[k]; }); }
  const val = (q, k) => { const f = p.num?.[k]; const v = f ? f(q) : q[k]; return typeof v === 'number' ? v : null; };
  const up = [], down = [], same = [], other = [];
  for (const [k, f] of Object.entries(p.out)) {
    const row = $(`[data-out="${k}"]`), now = f(o, s), was = f(base, p.start);
    row.children[1].innerHTML = now; row.children[2].innerHTML = was; row.classList.toggle('moved', now !== was);
    if (prev) { const name = t.outputs[k], a = val(prev.o, k), b = val(o, k); if (f(prev.o, prev.s) === now) same.push(name); else if (a === null || b === null || k === 'word' || k === 'got' || k === 'code' && p.id === 'adc') other.push(`${name}: ${now}`); else (b > a ? up : down).push(name); }
  }
  if (first) $('#cause').textContent = U.idle;
  else if (prev) { const bits = []; if (up.length) bits.push(`<b class="up">${U.up}</b> ${up.join(', ')}`); if (down.length) bits.push(`<b class="down">${U.down}</b> ${down.join(', ')}`); bits.push(...other); if (same.length) bits.push(`${U.same}: ${same.join(', ')}`); $('#cause').innerHTML = bits.map(b => `<span>${b}</span>`).join(' '); }
  const lim = t.limit(s, o).trim(); if ($('#limit').textContent !== lim) $('#limit').textContent = lim; $('#limit').hidden = !lim;
  $('#steps').innerHTML = t.worked(s, o).map(x => `<li>${x}</li>`).join('');
  $('#plot').innerHTML = plot(p.plot(s, o), t);
  const v = p.view(s, o); rate = o.rate ?? 0;
  tween(v, first);
}
let rate = 0;
const mix = (a, b, f) => Array.isArray(b) ? Array.isArray(a) && a.length === b.length ? b.map((x, i) => a[i] + (x - a[i]) * f) : b : a + (b - a) * f;
function paint(v) { shown = v; $('#fig').innerHTML = figure(cur, v, T.problems[cur].alt); if (PROBLEMS[cur].live) liveDraw(); }
function tween(to, jump) {
  cancelAnimationFrame(raf);
  if (jump || !shown || calm.matches) { paint(to); return; }
  const from = shown, t0 = performance.now(), keys = PROBLEMS[cur].tween, id = cur;
  const step = t => { if (id !== cur) return; const f = Math.min(1, (t - t0) / 260), e = 1 - (1 - f) ** 3, v = { ...to }; for (const k of keys) v[k] = mix(from[k], to[k], e); paint(f < 1 ? v : to); if (f < 1) raf = requestAnimationFrame(step); };
  raf = requestAnimationFrame(step);
}

// ---- the running timer ----
let phase = .3, lamp = true, last = 0;
function liveDraw() { const n = $('#fig .needle'), b = $('#fig .blink'); if (n) n.setAttribute('d', needlePath(phase)); if (b) b.classList.toggle('dark', !lamp); }
function playLabel() { const b = $('#play'); if (b) b.textContent = running ? U.pause : U.play; }
requestAnimationFrame(function loop(t) {
  const dt = Math.min(.05, (t - last) / 1000); last = t;
  if (PROBLEMS[cur].live && running && rate > 0 && !document.hidden) { phase += dt * Math.min(rate, 1.5); if (phase >= 1) { phase %= 1; lamp = !lamp; } liveDraw(); }
  requestAnimationFrame(loop);
});

// ---- plots ----
function ticks(a, b) { const raw = (b - a) / 4, m = 10 ** Math.floor(Math.log10(raw)), st = [1, 2, 2.5, 5, 10].map(x => x * m).find(x => x >= raw); const r = []; for (let v = Math.ceil(a / st - 1e-9) * st; v <= b + st * 1e-6; v += st) r.push(+v.toPrecision(10)); return r; }
function plot(p, t) {
  const W = 520, H = 210, L = 58, Rr = 24, Tt = 12, B = 42, X = x => L + (x - p.x[0]) / (p.x[1] - p.x[0]) * (W - L - Rr), Y = y => H - B - (y - p.y[0]) / (p.y[1] - p.y[0]) * (H - B - Tt), q = v => v.toFixed(1);
  const lab = v => Math.abs(v) >= 1e6 ? v / 1e6 + 'M' : Math.abs(v) >= 1e4 ? v / 1e3 + 'k' : String(v).replace('-', '−');
  const xt = p.xTicks ?? ticks(...p.x), yt = p.yTicks ?? ticks(...p.y);
  return `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${t.plot} ${t.px}; ${t.py}."><defs><clipPath id="pc"><rect x="${L}" y="${Tt - 4}" width="${W - L - Rr + 4}" height="${H - B - Tt + 6}"/></clipPath></defs>` +
    yt.map(v => `<path class="grid" d="M${L} ${q(Y(v))}H${W - Rr}"/><text x="${L - 7}" y="${q(Y(v) + 4)}" text-anchor="end">${lab(v)}</text>`).join('') +
    xt.map(v => `<path class="axis" d="M${q(X(v))} ${H - B}v4"/><text x="${q(X(v))}" y="${H - B + 17}" text-anchor="middle">${lab(v)}</text>`).join('') +
    `<path class="axis" d="M${L} ${H - B}H${W - Rr}"/><text x="${(L + W - Rr) / 2}" y="${H - 6}" text-anchor="middle">${t.px}${p.xUnit ? ', ' + p.xUnit : ''}</text><text transform="translate(13 ${(H - B + Tt) / 2})rotate(-90)" text-anchor="middle">${t.py}</text><g clip-path="url(#pc)">` +
    (p.marks ?? []).map(v => `<path class="mark" d="M${L} ${q(Y(v))}H${W - Rr}"/>`).join('') +
    p.lines.map((l, i) => [l, i]).reverse().map(([l, i]) => `<path class="s${i}" d="M${l.map(([x, y]) => q(X(x)) + ' ' + q(Y(y))).join('L')}"/>`).join('') + '</g>' +
    (p.dots ?? []).map(([x, y, bad]) => `<circle class="dot${bad ? ' wrong' : ''}" cx="${q(X(x))}" cy="${q(Y(y))}" r="4.5"/>`).join('') + '</svg>';
}

// ---- input ----
function set(k, v) { const p = PROBLEMS[cur], s = p.fix ? p.fix(state[cur]) : state[cur]; prev = { s, o: p.model(s) }; let nx = { ...state[cur], [k]: v }; if (p.changed) nx = p.changed(k, nx); state[cur] = nx; update(); }
function load(v) { const p = PROBLEMS[cur], s = p.fix ? p.fix(state[cur]) : state[cur]; prev = { s, o: p.model(s) }; state[cur] = { ...v }; update(); }
$('#main').addEventListener('input', e => {
  const el = e.target, m = (el.id || el.name || '').match(/^[cn]-(\w+)$/);
  if (m) { const c = PROBLEMS[cur].controls[m[1]]; if (el.value === '' || !Number.isFinite(+el.value)) return; let v = +el.value; if (c.type === 'range') { v = Math.min(c.max, Math.max(c.min, v)); v = +(c.min + Math.round((v - c.min) / c.step) * c.step).toFixed(c.dp ?? 0); } set(m[1], v); return; }
  const quizEl = el.closest('[data-quiz]'); if (quizEl) { const key = quizEl.dataset.quiz, t = T.problems[cur]; answers[key + cur] = +el.value; feedback(key, key === 'p' ? t.predict : t.check, +el.value); }
});
$('#main').addEventListener('change', e => { if (e.target.type === 'number') { const k = e.target.id.slice(2), p = PROBLEMS[cur]; e.target.value = (p.fix ? p.fix(state[cur]) : state[cur])[k]; } });
$('#main').addEventListener('submit', e => e.preventDefault());
$('#main').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; if (b.id === 'reset') load(PROBLEMS[cur].start); else if (b.id === 'play') { running = !running; playLabel(); } else if (b.dataset.preset) load(PROBLEMS[cur].presets[+b.dataset.preset]); });
const route = focus => { const i = T.problems.findIndex(t => t.id === location.hash.slice(1)); open(i < 0 ? 0 : i, focus); };
addEventListener('hashchange', () => { if (location.hash !== '#main') route(true); });
route(false);
