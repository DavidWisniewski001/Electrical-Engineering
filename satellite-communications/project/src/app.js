// The page: routing, controls, results, plots and questions. All words come from strings.js.
const root = document.getElementById('app'), ids = Object.keys(M.PROBLEMS), U = T.ui, state = {}, calm = matchMedia('(prefers-reduced-motion: reduce)');
for (const id of ids) state[id] = M.bookInputs(id);
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const plain = s => s.replace(/<[^>]+>/g, '');
export const num = (v, d = 1) => { if (v === Infinity) return U.never; const t = Math.abs(v) < 0.5 * 10 ** -d ? 0 : v; const [whole, part] = t.toFixed(d).replace(/^-/, '−').split('.'); return (whole.length > 4 && Math.abs(t) >= 9999.5 ? whole.replace(/\B(?=(\d{3})+$)/g, '\u202f') : whole) + (part ? '.' + part : ''); };
const show = (spec, v, o) => spec.text ? spec.text(v, o, num) : num(v, spec.d) + (spec.unit ? (spec.unit === '°' || spec.unit === '%' ? '' : ' ') + spec.unit : '');

/* Sliders. A log slider runs from 0 to 1000 in equal ratios. */
const toPos = (s, v) => s.log ? 1000 * Math.log(v / s.min) / Math.log(s.max / s.min) : v;
const fromPos = (s, x) => { if (!s.log) return +(+x).toFixed(4); if (+x === Math.round(toPos(s, s.book))) return s.book; const v = s.min * (s.max / s.min) ** (x / 1000), u = 10 ** (Math.floor(Math.log10(v)) - 2); return Math.min(s.max, Math.max(s.min, +(Math.round(v / u) * u).toFixed(4))); };
/** Log sliders reach fractions at the low end, so show them there. */
const shown = (id, key, v) => { const s = M.PROBLEMS[id].inputs[key], w = T.problems[id].inputs[key]; return show(s.log ? { ...w, d: Math.min(v < 10 ? 2 : v < 100 ? 1 : 0, (String(+v.toFixed(2)).split('.')[1] || '').length) } : w, v); };

function control(id, key) {
  const s = M.PROBLEMS[id].inputs[key], w = T.problems[id].inputs[key];
  if (s.options) return `<fieldset class="pick"><legend>${w.name}</legend>${s.options.map(o => `<label><input type="radio" name="${key}" value="${o}"${state[id][key] === o ? ' checked' : ''}><span>${w.options[o]}</span></label>`).join('')}</fieldset>`;
  return `<div class="slide"><label for="in-${key}">${w.name} <i>${w.sym}</i></label><output id="out-${key}" for="in-${key}"></output><input type="range" id="in-${key}" data-key="${key}" min="${s.log ? 0 : s.min}" max="${s.log ? 1000 : s.max}" step="${s.log ? 1 : s.step}"></div>`;
}
const question = (id, kind, q) => `<fieldset class="question" data-kind="${kind}"><legend>${q.q}</legend>${q.options.map((o, j) => `<label><input type="radio" name="${kind}" value="${j}"><span>${o}</span></label>`).join('')}<p class="answer" role="status"></p></fieldset>`;

function nav(now) {
  const groups = T.groups.map(g => `<li><b>${g.name}</b><ul>${g.ids.map(id => `<li><a href="#${id}"${id === now ? ' aria-current="page"' : ''}>${T.problems[id].short}</a></li>`).join('')}</ul></li>`).join('');
  return `<nav aria-label="${U.nav}"><a class="home" href="#start"${now === 'start' ? ' aria-current="page"' : ''}>${U.home}</a><ul class="tree">${groups}</ul><label class="jump"><span>${U.jump}</span><select><option value="start">${U.home}</option>${T.groups.map(g => `<optgroup label="${g.name}">${g.ids.map(id => `<option value="${id}"${id === now ? ' selected' : ''}>${T.problems[id].short}</option>`).join('')}</optgroup>`).join('')}</select></label></nav>`;
}
function start() {
  return `<main id="main" tabindex="-1" class="start"><h1>${T.start.title}</h1>${T.start.intro.map(p => `<p>${p}</p>`).join('')}<div class="plate iso" data-theme="dark">${drawFigure('orbit', M.bookInputs('orbit'), M.orbit(M.bookInputs('orbit')), T.start.figure)}</div>
  ${T.groups.map(g => `<section><h2>${g.name}</h2><p>${g.about}</p><ol class="contents">${g.ids.map(id => `<li><a href="#${id}">${T.problems[id].title}</a><span>${T.problems[id].ref}</span></li>`).join('')}</ol></section>`).join('')}<section><h2>${T.start.db.title}</h2>${T.start.db.text.map(p => `<p>${p}</p>`).join('')}</section><footer>${T.start.credit.map(p => `<p>${p}</p>`).join('')}</footer></main>`;
}
function lesson(id) {
  const w = T.problems[id], p = M.PROBLEMS[id], at = ids.indexOf(id), next = ids[at + 1], group = T.groups.find(g => g.ids.includes(id)), closes = group.ids.at(-1) === id;
  return `<main id="main" tabindex="-1"><header><h1>${w.title}</h1><p class="ref">${w.ref}</p></header>
  <div class="story">${w.story.map(x => `<p>${x}</p>`).join('')}</div>${question(id, 'predict', w.predict)}
  <section class="bench" aria-label="${U.bench}"><div class="plate iso" data-theme="dark"><div class="drawing"></div></div>
  <div class="controls"><p class="warn" role="status" hidden></p>${Object.keys(p.inputs).map(key => control(id, key)).join('')}<div class="presets">${(w.presets || []).map((s, j) => `<button type="button" data-preset="${j}">${s.name}</button>`).join('')}<button type="button" class="reset">${U.reset}</button></div></div>
  <p class="effect" role="status"></p>
  <ol class="parts">${w.parts.map(x => `<li>${x}</li>`).join('')}</ol>
  <table class="results"><thead><tr><th scope="col">${U.result}</th><th scope="col">${U.now}</th><th scope="col">${U.book}</th></tr></thead><tbody>${p.shown.map(key => `<tr data-out="${key}"><th scope="row">${w.outputs[key].name}</th><td class="v"></td><td class="b"></td></tr>`).join('')}</tbody></table></section>
  <section><h2>${U.theory}</h2><div class="eqs">${w.eq.map(e => `<div class="eq">${e}</div>`).join('')}</div><dl class="symbols">${w.symbols.map(([a, t]) => `<dt>${a}</dt><dd>${t}</dd>`).join('')}</dl>${w.theory.map(x => `<p>${x}</p>`).join('')}</section>
  <section><h2>${U.work}</h2><ol class="work"></ol></section>
  <section><h2>${w.plot.title}</h2><div class="chart"></div></section>
  <section><h2>${U.check}</h2>${question(id, 'check', w.check)}</section>
  ${w.notes?.length ? `<section><h2>${U.notes}</h2><ul class="notes">${w.notes.map(x => `<li>${x}</li>`).join('')}</ul></section>` : ''}
  <section class="end"><h2>${U.recap}</h2><p>${w.recap}</p>${closes ? `<p>${group.recap}</p>` : ''}${next ? `<p class="next"><a href="#${next}">${U.next} ${T.problems[next].title}</a></p>` : `<p class="next"><a href="#start">${U.home}</a></p>`}</section></main>`;
}

/* Plots */
function chart(id, i, o) {
  const c = T.problems[id].plot, spec = c.make(i, o, M), W = 640, H = 300, l = 52, r = 24, t = 14, b = 56, [x0, x1] = spec.x, [y0, y1] = spec.y, lx = c.logx;
  const X = v => l + (W - l - r) * (lx ? Math.log(v / x0) / Math.log(x1 / x0) : (v - x0) / (x1 - x0)), Y = v => H - b - (H - t - b) * (v - y0) / (y1 - y0), inside = v => v >= y0 && v <= y1;
  let s = '';
  for (const v of spec.yt) s += `<path class="grid" d="M${l} ${Y(v).toFixed(1)}H${W - r}"/><text class="tick" x="${l - 8}" y="${(Y(v) + 4).toFixed(1)}" text-anchor="end">${num(v, spec.yd ?? 0)}</text>`;
  for (const v of spec.xt) s += `<text class="tick" x="${X(v).toFixed(1)}" y="${H - b + 23}" text-anchor="middle">${num(v, spec.xd ?? 0)}</text>`;
  s += `<path class="axis" d="M${l} ${H - b}H${W - r}"/><text class="name" x="${(l + W - r) / 2}" y="${H - 6}" text-anchor="middle">${c.xname}</text>`;
  if (spec.limit) s += `<path class="limit" d="M${l} ${Y(spec.limit.at).toFixed(1)}H${W - r}"/><text class="name" x="${W - r}" y="${(Y(spec.limit.at) - 6).toFixed(1)}" text-anchor="end">${spec.limit.name}</text>`;
  spec.lines.forEach((q, j) => {
    let d = '', pen = false; for (let n = 0; n <= 160; n++) { const v = lx ? x0 * (x1 / x0) ** (n / 160) : x0 + (x1 - x0) * n / 160, y = q.f(v); if (y === null || !Number.isFinite(y) || !inside(y)) { pen = false; continue; } d += `${pen ? 'L' : 'M'}${X(v).toFixed(1)} ${Y(y).toFixed(1)}`; pen = true; }
    s += `<path class="curve ${q.cls}" d="${d}"/>`;
  });
  for (const [x, y] of spec.points || []) s += `<rect class="read" x="${(X(x) - 4).toFixed(1)}" y="${(Y(y) - 4).toFixed(1)}" width="8" height="8"/>`;
  if (spec.here && inside(spec.here[1]) && spec.here[0] >= x0 && spec.here[0] <= x1) s += `<circle class="here" cx="${X(spec.here[0]).toFixed(1)}" cy="${Y(spec.here[1]).toFixed(1)}" r="6"/>`;
  const key = spec.lines.map(q => `<li><svg viewBox="0 0 26 8" aria-hidden="true"><path class="curve ${q.cls}" d="M1 4H25"/></svg>${q.name}</li>`).concat(spec.points ? [`<li><svg viewBox="0 0 26 8" aria-hidden="true"><rect class="read" x="9" y="0" width="8" height="8"/></svg>${c.pointName}</li>`] : [], spec.here ? [`<li><svg viewBox="0 0 26 12" aria-hidden="true"><circle class="here" cx="13" cy="6" r="5"/></svg>${U.here}</li>`] : []).join('');
  return `<p class="yname">${c.yname}</p><svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(plain(c.title + '. ' + c.xname + ', ' + c.yname))}">${s}</svg><ul class="key">${key}</ul>`;
}

let id = 'start', before = null, frame = 0, tween = 0;
const $ = q => root.querySelector(q), $$ = q => [...root.querySelectorAll(q)];
const same = (a, b) => Object.keys(b).every(key => a[key] === b[key]);
function effect(from, to) {
  const p = M.PROBLEMS[id], w = T.problems[id], a = p.run(from), b = p.run(to), moved = Object.keys(to).filter(key => from[key] !== to[key]);
  if (!moved.length) return U.start;
  const name = t => /^[A-Z]{2}|^C\//.test(t) || t[1] === '/' ? t : t[0].toLowerCase() + t.slice(1);
  const causes = moved.map((key, j) => { const s = p.inputs[key], n = w.inputs[key].name.replace(/:.*/, ''); return s.options ? `${n}: ${w.inputs[key].options[to[key]].toLowerCase()}` : `${j ? name(n) : n} ${to[key] > from[key] ? U.up : U.down}`; }).join(', ');
  const rose = [], fell = [], text = [], still = [];
  for (const key of p.shown) { const s = w.outputs[key], n = name(plain(s.name)), x = a[key], y = b[key]; if (show(s, x, a) === show(s, y, b)) still.push(n); else if (Number.isFinite(x) && Number.isFinite(y) && !(s.words?.(b))) (y > x ? rose : fell).push(n); else text.push(`${n} ${U.now2} ${show(s, y, b)}`); }
  const say = (label, list) => list.length ? ` ${label} ${list.join('; ')}.` : '';
  return `${causes}.` + (still.length === p.shown.length ? ` ${U.nothing}` : say(U.rose, rose) + say(U.fell, fell) + (text.length ? ` ${text.map(t => t[0].toUpperCase() + t.slice(1)).join('. ')}.` : '') + say(U.same, still));
}
function paint() {
  frame = 0; if (id === 'start') return;
  const p = M.PROBLEMS[id], w = T.problems[id], i = state[id], o = p.run(i), book = M.bookInputs(id), ob = p.run(book), warn = w.warn?.(i, o) || '';
  $('.drawing').innerHTML = drawFigure(id, i, o, w.figure);
  for (const [key, s] of Object.entries(p.inputs)) { if (s.options) { const e = $(`input[name=${key}][value=${i[key]}]`); if (!e.checked) e.checked = true; } else { const e = $(`#in-${key}`), text = shown(id, key, i[key]); if (document.activeElement !== e || Math.abs(toPos(s, i[key]) - e.value) > (s.log ? 6 : s.step)) e.value = toPos(s, i[key]); e.setAttribute('aria-valuetext', plain(text)); $(`#out-${key}`).innerHTML = text; } }
  for (const key of p.shown) { const row = $(`[data-out=${key}]`), a = show(w.outputs[key], o[key], o), b = show(w.outputs[key], ob[key], ob); row.querySelector('.v').innerHTML = a; row.querySelector('.b').innerHTML = w.outputs[key].text ? b : num(ob[key], w.outputs[key].d); row.toggleAttribute('data-moved', a !== b); }
  const e = $('.warn'); e.hidden = !warn; if (e.innerHTML !== warn) e.innerHTML = warn;
  $('.effect').textContent = effect(before, i);
  $('.work').innerHTML = w.work(i, o, num).map(([n, x]) => `<li><span>${n}</span><span class="sum">${x}</span></li>`).join('');
  $('.chart').innerHTML = chart(id, i, o);
  $('.reset').disabled = same(i, book); $$('[data-preset]').forEach((b2, j) => b2.setAttribute('aria-pressed', same(i, { ...book, ...w.presets[j].set })));
}
const later = () => { frame ||= requestAnimationFrame(paint); };
/** Presets and reset glide to the new values, unless the reader asked for less motion. */
function goTo(target) {
  cancelAnimationFrame(tween); const from = { ...state[id] }, page = id, t0 = performance.now(), inputs = M.PROBLEMS[id].inputs; before = from;
  if (calm.matches) { state[id] = target; return later(); }
  const step = now => { if (page !== id) { state[page] = target; return; } const q = Math.min(1, Math.max(0, (now - t0) / 320)), e = 1 - (1 - q) ** 3; state[id] = q === 1 ? target : Object.fromEntries(Object.entries(target).map(([key, v]) => [key, inputs[key].options ? v : inputs[key].step >= 1 ? Math.round(from[key] + (v - from[key]) * e) : from[key] + (v - from[key]) * e])); before = from; paint(); if (q < 1) tween = requestAnimationFrame(step); };
  tween = requestAnimationFrame(step);
}
function route() {
  const want = location.hash.slice(1); if (want === 'main') return; id = ids.includes(want) ? want : 'start'; cancelAnimationFrame(tween);
  root.innerHTML = `<a class="skip" href="#main">${U.skip}</a>${nav(id)}${id === 'start' ? start() : lesson(id)}`;
  document.title = id === 'start' ? T.start.title : `${T.problems[id].title} | ${T.start.title}`; scrollTo(0, 0);
  if (id !== 'start') { before = { ...state[id] }; paint(); }
}
root.addEventListener('input', e => {
  const t = e.target; if (t.dataset.key) { cancelAnimationFrame(tween); const key = t.dataset.key; state[id] = { ...state[id], [key]: fromPos(M.PROBLEMS[id].inputs[key], +t.value) }; later(); }
});
root.addEventListener('change', e => {
  const t = e.target;
  if (t.matches('.jump select')) { location.hash = t.value; return; }
  if (t.closest('.pick')) { before = { ...state[id] }; state[id] = { ...state[id], [t.name]: t.value }; return later(); }
  const q = t.closest('.question'); if (!q) return;
  const spec = T.problems[id][q.dataset.kind], right = +t.value === spec.answer; q.querySelectorAll('label').forEach((l, j) => l.classList.toggle('good', j === spec.answer));
  q.querySelector('.answer').innerHTML = `<b>${right ? U.right : U.wrong}</b> ${spec.why}`;
});
// A drag or a burst of key presses counts as one change: remember where it began.
for (const kind of ['pointerdown', 'keydown']) root.addEventListener(kind, e => { if (e.target.dataset?.key && !e.repeat) before = { ...state[id] }; });
root.addEventListener('click', e => {
  const b = e.target.closest('button, .skip'); if (!b) return;
  if (b.matches('.skip')) { e.preventDefault(); $('#main').focus(); return; }
  if (b.matches('.reset')) goTo(M.bookInputs(id)); else if (b.dataset.preset) goTo({ ...M.bookInputs(id), ...T.problems[id].presets[+b.dataset.preset].set });
});
addEventListener('hashchange', route);
route();
