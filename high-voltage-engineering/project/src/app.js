// The page: routing, controls, readouts, plots. Formulas are in model.mjs, drawings in figures.js, words in strings.js.
import { MODELS, defaults } from './model.mjs';
import { STRINGS as T } from './strings.js';
import { drawFigure } from './figures.js';

const IDS = Object.keys(MODELS), U = T.ui, $ = (s, r = document) => r.querySelector(s);
const state = Object.fromEntries(IDS.map(id => [id, defaults(id)])), answers = {};
let id = IDS[0];

/* ---- numbers ---- */
const SUP = '⁰¹²³⁴⁵⁶⁷⁸⁹', NB = '\u202f';
const sci = x => { const e = Math.floor(Math.log10(Math.abs(x))), m = (x / 10 ** e).toFixed(1); return `${m}${NB}×${NB}10${e < 0 ? '⁻' : ''}${String(Math.abs(e)).split('').map(c => SUP[c]).join('')}`; };
const FIXED = { mag: 2, phase: 2, count: 0, n: 0, ratio: 2, nopt: 1 };
function num(x, key, digits = 3) {
  if (x === null || x === undefined) return key === 'crowd' ? '> 1000' : U.none;
  if (typeof x === 'string') return x;
  if (key === 'pf' && x < 0.01) return '< 0.01';
  let s;
  if (key in FIXED) s = (Math.abs(x) < 0.5 * 10 ** -FIXED[key] ? 0 : x).toFixed(FIXED[key]);
  else if (x === 0) s = '0';
  else if (Math.abs(x) < 1e-3 || Math.abs(x) >= 1e7) return sci(x).replace('-', '−');
  else s = Math.abs(x) >= 1000 ? String(Math.round(x)) : String(+x.toPrecision(digits));
  const [a, b] = s.split('.');
  return (a.replace(/\B(?=(\d{3})+$)/g, a.replace('-', '').length > 4 ? NB : '') + (b ? '.' + b : '')).replace('-', '−');
}
const meta = key => T.problems[id].inputs[key] || T.problems[id].outputs[key] || ['', key, ''];
const spec = key => MODELS[id].inputs.find(i => i.key === key);
function shown(key, x) {
  const m = meta(key); if (m[3] && m[3][x]) return m[3][x];
  const s = num(x, key, spec(key)?.digits || 3); return x === null || x === undefined || !m[2] ? s : s + (m[2] === '%' ? NB : '\u00a0') + m[2];
}
function change(key, now, start) {
  const a = now[key], b = start[key];
  if (a === b || (typeof a === 'number' && typeof b === 'number' && (num(a, key, 4) === num(b, key, 4) || Math.abs(a - b) <= Math.abs(b) * 5e-4))) return 'same';
  if (a === null || b === null || a === undefined || b === undefined || typeof a === 'string') return 'other';
  return a > b ? 'up' : 'down';
}

/* ---- plot ---- */
function ticks(lo, hi, log, given) {
  if (given) return given;
  if (log) { const t = []; for (let e = Math.ceil(Math.log10(lo) - 1e-9); 10 ** e <= hi * 1.0001; e++) t.push(10 ** e); return t.length > 6 ? t.filter((_, i) => i % 2 === 0) : t; }
  const raw = (hi - lo) / 4, p = 10 ** Math.floor(Math.log10(raw)), step = [1, 2, 2.5, 5, 10].find(m => m * p >= raw * 0.999) * p, t = [];
  for (let x = Math.ceil(lo / step - 1e-9) * step; x <= hi * 1.0001; x += step) t.push(+x.toPrecision(10)); return t;
}
function plotSvg(s, d) {
  const M = MODELS[id], p = M.plot(s, d), w = T.problems[id].plot, W = 440, H = 270, L = 52, R = 14, Tp = 26, B = 44;
  const [x0, x1] = p.x, all = p.series.flatMap(q => q.pts.map(a => a[1])), y0 = p.y[0], y1 = p.y[1] ?? Math.max(...all, p.h?.y || 0, p.at ? p.at(s)[1] : 0) * 1.08;
  const map = (v, a, b, log) => log ? Math.log(v / a) / Math.log(b / a) : (v - a) / (b - a);
  const X = v => L + (W - L - R) * Math.min(1, Math.max(0, map(v, x0, x1, p.xlog))), free = v => H - B - (H - B - Tp) * map(p.ylog ? Math.max(v, y0 / 1e3) : v, y0, y1, p.ylog), Y = v => Math.min(H - B, Math.max(Tp, free(v)));
  const f = v => v.toFixed(1), tick = v => Math.abs(v) >= 1e4 ? num(v) : String(+v.toPrecision(4));
  let g = '';
  for (const t of ticks(x0, x1, p.xlog, p.xticks)) g += `<path class="grid" d="M${f(X(t))} ${Tp}V${H - B}"/><text x="${f(X(t))}" y="${H - B + 16}" text-anchor="middle">${tick(t)}</text>`;
  for (const t of ticks(y0, y1, p.ylog, p.yticks)) g += `<path class="grid" d="M${L} ${f(Y(t))}H${W - R}"/><text x="${L - 7}" y="${f(Y(t) + 4)}" text-anchor="end">${tick(t)}</text>`;
  g += `<path class="axis" d="M${L} ${Tp}V${H - B}H${W - R}"/><text x="${(L + W - R) / 2}" y="${H - 6}" text-anchor="middle">${w.x}</text><text x="0" y="11">${w.y}</text>`;
  const key = []; let other = 0;
  const line = (cls, pts) => `<path class="${cls}" d="${pts.map((a, i) => `${i ? 'L' : 'M'}${f(X(a[0]))} ${f(free(a[1]))}`).join('')}"/>`;
  g += `<clipPath id="area"><path d="M${L} ${Tp - 1}H${W - R}V${H - B + 1}H${L}Z"/></clipPath><g clip-path="url(#area)">`;
  for (const q of p.series) { const cls = q.main ? 'main' : `other o${++other}`; if (q.pts.length) g += line(cls, q.pts); key.push([cls, w.series[q.key]]); }
  g += '</g>';
  for (const [h, cls] of [[p.h, 'lim'], [p.h2, 'lim2']]) if (h) { g += line(cls, [[x0, h.y], [x1, h.y]]); key.push([cls, w.lines[h.key]]); }
  if (p.v) { g += `<path class="lim2" d="M${f(X(p.v.x))} ${Tp}V${H - B}"/>`; key.push(['lim2', w.lines[p.v.key]]); }
  if (p.at) { const a = p.at(d), b = p.at(s), ok = q => q[1] !== null && Number.isFinite(q[1]); if (ok(a)) g += `<circle class="was" cx="${f(X(a[0]))}" cy="${f(Y(a[1]))}" r="5"/>`; if (ok(b)) g += `<circle class="is" cx="${f(X(b[0]))}" cy="${f(Y(b[1]))}" r="5"/>`; key.push(['is', U.nowCol.toLowerCase(), 1], ['was', U.startCol.toLowerCase(), 1]); }
  const keys = key.map(([c, t, dot]) => `<span><svg viewBox="0 0 26 10" width="26" height="10" aria-hidden="true">${dot ? `<circle class="${c}" cx="13" cy="5" r="4"/>` : `<path class="${c}" d="M1 5H25"/>`}</svg>${t}</span>`).join('');
  return `<h3>${w.title}</h3><svg class="plot" viewBox="0 0 ${W} ${H}" role="img" aria-label="${w.title}">${g}</svg><p class="keys">${keys}</p>`;
}

/* ---- live parts ---- */
const fill = t => t.replace(/\{(\w+)(:n)?\}/g, (_, key, bare) => { const all = { ...now, ...state[id] }, x = all[key]; return `<b>${bare ? num(x, key, spec(key)?.digits || 3) : shown(key, x)}</b>`; });
let now = {};
function extraOf(o) { return id === 'cavity' ? MODELS.cavity.cycle(state[id].Va, o.share / 100, o.Vcb) : null; }
const short = key => { const w = meta(key)[1].split(',')[0]; return w[0].toLowerCase() + w.slice(1); };
function names(list) { return list.map(([key, c]) => { return `${short(key)} ${c === 'up' ? U.up : c === 'down' ? U.down : `${U.nowCol.toLowerCase()} ${shown(key, { ...now, ...state[id] }[key]).toLowerCase()}`}`; }).join(', '); }
function update() {
  const M = MODELS[id], P = T.problems[id], s = state[id], d = defaults(id), o = now = M.run(s), od = M.run(d);
  const fig = drawFigure(id, s, o, P.title, extraOf(o)), holder = $('#figure'); holder.innerHTML = fig.svg;
  const both = { ...o, ...s }, base = { ...od, ...d };
  $('#parts').innerHTML = fig.tags.map(t => {
    const c = t.value ? change(t.value, both, base) : 'same'; if (c !== 'same') holder.querySelector(`[data-tag="${t.n}"]`).dataset.change = c;
    return `<li${c !== 'same' ? ' class="moved"' : ''}><span class="n">${t.n}</span><span>${P.parts[t.part]}</span>${t.value ? `<b>${shown(t.value, both[t.value])}${mark(c)}</b>` : ''}</li>`;
  }).join('');
  for (const i of M.inputs) { const out = $(`#o-${i.key}`), el = $(`#i-${i.key}`); if (out) out.innerHTML = shown(i.key, s[i.key]); if (el) el.setAttribute('aria-valuetext', shown(i.key, s[i.key])); }
  const moved = M.inputs.map(i => [i.key, change(i.key, s, d)]).filter(a => a[1] !== 'same'), outs = M.outputs.map(k => [k, change(k, o, od)]);
  const eff = outs.filter(a => a[1] !== 'same'), same = outs.filter(a => a[1] === 'same').map(a => short(a[0]));
  $('#cause').innerHTML = !moved.length ? U.start : `${U.compared} ${names(moved)}, ${U.so} ${eff.length ? names(eff) : U.noEffect}.${same.length && eff.length ? ` ${U.unchanged} ${same.join(', ')}.` : ''}`;
  const st = M.status(o); $('#status').textContent = P.status[st]; $('#status').dataset.ok = st === 'ok';
  $('#table').innerHTML = `<thead><tr><th scope="col">${U.quantity}</th><th scope="col">${U.nowCol}</th><th scope="col">${U.startCol}</th></tr></thead><tbody>${outs.map(([k, c]) => `<tr><th scope="row">${meta(k)[1]}${meta(k)[0] ? ` <i>${meta(k)[0]}</i>` : ''}</th><td>${shown(k, o[k])}${mark(c)}</td><td>${shown(k, od[k])}</td></tr>`).join('')}</tbody>`;
  $('#plot').innerHTML = plotSvg(s, d);
  $('#steps').innerHTML = P.steps.map(([a, b]) => `<li>${fill(a)}<span class="calc">${fill(b)}</span></li>`).join('');
}
const mark = c => c === 'up' ? `<span class="mk" aria-label="${U.up}">▲</span>` : c === 'down' ? `<span class="mk" aria-label="${U.down}">▼</span>` : '';
let queued = false; const later = () => { if (!queued) { queued = true; requestAnimationFrame(() => { queued = false; update(); }); } };

/* ---- controls ---- */
const N = 1000, pos = (i, x) => i.log ? Math.round(N * Math.log(x / i.min) / Math.log(i.max / i.min)) : x;
const val = (i, p) => i.log ? +(i.min * (i.max / i.min) ** (p / N)).toPrecision(i.digits || 3) : +(+p).toFixed(4);
function control(i) {
  const m = T.problems[id].inputs[i.key], sym = m[0] ? ` <i>${m[0]}</i>` : '';
  if (i.options) return `<fieldset class="ctl"><legend>${m[1]}${sym}</legend><div class="opts">${i.options.map(o => `<label><input type="radio" name="i-${i.key}" value="${o}"${state[id][i.key] === o ? ' checked' : ''}><span>${shown(i.key, o)}</span></label>`).join('')}</div></fieldset>`;
  return `<div class="ctl"><label for="i-${i.key}">${m[1]}${sym}</label><output id="o-${i.key}" for="i-${i.key}"></output><input id="i-${i.key}" type="range" min="${i.log ? 0 : i.min}" max="${i.log ? N : i.max}" step="${i.log ? 1 : i.step}" value="${pos(i, state[id][i.key])}"></div>`;
}
function wire() {
  for (const i of MODELS[id].inputs) {
    if (i.options) document.querySelectorAll(`[name="i-${i.key}"]`).forEach(r => r.onchange = () => { state[id][i.key] = i.options.find(o => String(o) === r.value); later(); });
    else $(`#i-${i.key}`).oninput = e => { state[id][i.key] = val(i, e.target.value); later(); };
  }
  const setAll = q => { Object.assign(state[id], q); for (const i of MODELS[id].inputs) i.options ? document.querySelectorAll(`[name="i-${i.key}"]`).forEach(r => r.checked = r.value === String(state[id][i.key])) : $(`#i-${i.key}`).value = pos(i, state[id][i.key]); update(); };
  $('#reset').onclick = () => setAll(defaults(id));
  if ($('#balance')) $('#balance').onclick = () => { const n = MODELS.bridge.need(state.bridge), lim = (k, x) => { const i = spec(k); return Math.min(i.max, Math.max(i.min, +x.toPrecision(4))); }; setAll({ R3: lim('R3', n.R3), C4: lim('C4', n.C4) }); };
  for (const kind of ['predict', 'check']) document.querySelectorAll(`[name="${kind}"]`).forEach(r => r.onchange = () => { answers[`${id}-${kind}`] = +r.value; feedback(kind); });
}
function feedback(kind) {
  const a = answers[`${id}-${kind}`], q = T.problems[id][kind], box = $(`#${kind}-say`); if (a === undefined) return;
  const ok = a === q.right; box.dataset.ok = ok; box.innerHTML = `<b>${ok ? U.right : U.wrong}</b> ${Array.isArray(q.why) ? q.why[a] : q.why}`;
}
const quiz = (kind, q) => `<fieldset class="quiz"><legend>${q.q}</legend>${q.options.map((o, i) => `<label><input type="radio" name="${kind}" value="${i}"${answers[`${id}-${kind}`] === i ? ' checked' : ''}><span>${o}</span></label>`).join('')}</fieldset><p class="say" id="${kind}-say" role="status"></p>`;

/* ---- page ---- */
function show(next, focus) {
  id = next; const P = T.problems[id], n = IDS.indexOf(id), follow = IDS[n + 1];
  document.title = `${P.nav}. ${T.title}`;
  document.querySelectorAll('nav a').forEach(a => a.hash === `#${id}` ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current')); $('#jump').value = id;
  $('main').innerHTML = `
  <header><p class="where">${U.problem} ${n + 1} ${U.of} ${IDS.length}</p><h1 tabindex="-1">${P.title}</h1></header>
  <section class="text">${P.situation.map(p => `<p>${p}</p>`).join('')}<p class="ref">${U.book}: ${P.ref}.${P.added ? ` ${U.added}` : ''}</p></section>
  <section class="text"><h2>${U.predict}</h2>${quiz('predict', P.predict)}</section>
  <section class="lab iso stage" aria-labelledby="try"><h2 id="try">${U.try}</h2>
    <div class="bench"><div class="view"><div id="figure"></div></div>
      <div class="ctls">${MODELS[id].inputs.map(control).join('')}<div class="btns"><button id="reset">${U.reset}</button>${id === 'bridge' ? `<button id="balance">${U.balance}</button>` : ''}</div></div></div>
    <div class="told" role="status"><p id="status"></p><p id="cause"></p></div>
    <div class="data"><div><h3>${U.parts}</h3><ol id="parts"></ol><p class="note">${P.note} ${n === 0 ? U.colours : ''}</p></div>
      <div><table id="table"></table><div id="plot"></div></div></div>
  </section>
  <section class="text"><h2>${U.theory}</h2>${P.theory.map(p => `<p>${p}</p>`).join('')}
    <div class="eqs">${P.eqs.map(([e, r]) => `<p><span class="eq">${e}</span><span class="eqn">${/^\d/.test(r) ? `eqn ${r}` : r}</span></p>`).join('')}</div>
    <dl aria-label="${U.symbols}">${P.symbols.map(([a, b]) => `<dt><i>${a}</i></dt><dd>${b}</dd>`).join('')}</dl></section>
  <section class="text"><h2>${U.work}</h2><p class="ref">${U.workNote}</p><ol id="steps"></ol></section>
  ${P.differs ? `<section class="text"><h2>${U.differs}</h2><p>${P.differs}</p></section>` : ''}
  <section class="text"><h2>${U.limits}</h2><p>${P.limits}</p></section>
  <section class="text"><h2>${U.check}</h2>${quiz('check', P.check)}</section>
  <section class="text"><h2>${U.recap}</h2><p>${P.recap}</p><p>${follow ? P.next : U.end}</p><p><a class="go" href="#${follow || IDS[0]}">${follow ? `${U.next}: ${T.problems[follow].nav.toLowerCase()}` : U.first}</a></p></section>`;
  wire(); feedback('predict'); feedback('check'); update();
  if (focus) { scrollTo(0, 0); $('h1').focus({ preventScroll: true }); }
}
document.documentElement.lang = T.lang;
$('#top').innerHTML = `<p class="name">${T.title}</p><p>${T.intro}</p><div class="safe"><p><b>${T.safetyTitle}</b> ${T.safety}</p><details><summary>${T.safetyMore}</summary><ul>${T.safetyList.map(x => `<li>${x}</li>`).join('')}</ul></details></div><label class="jump" for="jump">${U.jump}<select id="jump">${IDS.map((x, i) => `<option value="${x}">${i + 1}. ${T.problems[x].nav}</option>`).join('')}</select></label>`;
$('nav').setAttribute('aria-label', U.problems);
$('nav').innerHTML = `<ol>${IDS.map(x => `<li><a href="#${x}">${T.problems[x].nav}</a></li>`).join('')}</ol>`;
$('#jump').onchange = e => { location.hash = e.target.value; };
const route = first => { const h = location.hash.slice(1); show(IDS.includes(h) ? h : IDS[0], first !== true); };
addEventListener('hashchange', route); route(true);
