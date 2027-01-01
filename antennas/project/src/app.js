// The page: builds each problem from the model and the strings, and redraws on every change.
const $ = (s, r = document) => r.querySelector(s), U = TEXT.ui, main = $('main');
const PAGES = ['start', ...PROBLEMS.map(p => p.id), 'recap'], saved = {}, answers = {};
const nameOf = id => id === 'start' ? U.start : id === 'recap' ? U.end : TEXT[id].nav;
const stateOf = p => saved[p.id] ||= bookInputs(p);

const toSlider = (c, v) => c.log ? Math.round(1000 * Math.log(v / c.min) / Math.log(c.max / c.min)) : v;
const fromSlider = (c, s) => { if (!c.log) return +s; if (+s <= 0) return c.min; if (+s >= 1000) return c.max; return +(c.min * (c.max / c.min) ** (s / 1000)).toPrecision(c.digits); };
const show = (v, unit) => { const t = Math.abs(v) >= 10000 ? v.toLocaleString('en-US') : String(v); return t.replace('-', '−') + (unit === '%' || unit === '°' ? unit : unit ? ' ' + unit : ''); };

/** Keeps a number and its unit on one line. */
const keep = s => s.replace(/(\d) (?=\S)/g, '$1\u00a0');

function question(id, kind, q) {
  const key = id + kind, box = document.createElement('div'); box.className = 'question';
  box.innerHTML = `<fieldset><legend>${q.q}</legend>${q.a.map((a, j) => `<label><input type="radio" name="${id}-${kind}" value="${j}"><span>${a}</span></label>`).join('')}</fieldset><p class="answer" role="status"></p>`;
  const mark = () => { const v = answers[key]; if (v === undefined) return; const good = v === q.right; $('.answer', box).innerHTML = `<b>${good ? U.right : U.wrong}</b> ${q.why}`; box.querySelectorAll('label').forEach((l, j) => { l.classList.toggle('good', j === q.right); l.classList.toggle('bad', j === v && !good); }); box.querySelectorAll('input')[v].checked = true; };
  box.addEventListener('change', e => { answers[key] = +e.target.value; mark(); }); mark();
  return box;
}

function controls(p, t, state, changed) {
  const box = document.createElement('div'); box.className = 'controls';
  const sync = [];
  if (t.presets) {
    const row = document.createElement('div'); row.className = 'presets';
    for (const [name, values] of t.presets) { const b = document.createElement('button'); b.type = 'button'; b.textContent = name; b.onclick = () => { Object.assign(state, values); refresh(); }; row.append(b); sync.push(() => b.setAttribute('aria-pressed', Object.entries(values).every(([k, v]) => state[k] === v))); }
    box.append(row);
  }
  for (const [k, c] of Object.entries(p.inputs)) {
    const [symbol, name, unit, names] = t.inputs[k], id = `${p.id}-${k}`, el = document.createElement('div'); el.className = 'control';
    const label = `${name}${symbol ? ` <i>${symbol}</i>` : ''}${c.added ? ` <small>${U.added}</small>` : ''}`;
    if (c.options) {
      el.innerHTML = `<fieldset class="switch"><legend>${label}</legend><div>${c.options.map(o => `<label><input type="radio" name="${id}" value="${o}"><span>${names[o]}</span></label>`).join('')}</div></fieldset>`;
      el.addEventListener('change', e => { state[k] = e.target.value; refresh(); });
      sync.push(() => el.querySelectorAll('input').forEach(r => { r.checked = r.value === state[k]; }));
    } else {
      el.innerHTML = `<label for="${id}">${label}</label><output for="${id}"></output><input type="range" id="${id}" min="${c.log ? 0 : c.min}" max="${c.log ? 1000 : c.max}" step="${c.log ? 1 : c.step}">`;
      const r = $('input', el), out = $('output', el);
      r.addEventListener('input', () => { state[k] = fromSlider(c, r.value); refresh(r); });
      sync.push(from => { if (from !== r) r.value = toSlider(c, state[k]); const s = show(state[k], unit); out.textContent = s; r.setAttribute('aria-valuetext', s); });
    }
    box.append(el);
  }
  const reset = document.createElement('button'); reset.type = 'button'; reset.className = 'reset'; reset.textContent = U.reset; reset.onclick = () => { Object.assign(state, bookInputs(p)); refresh(); };
  box.append(reset);
  function refresh(from) { sync.forEach(f => f(from)); reset.disabled = Object.entries(bookInputs(p)).every(([k, v]) => state[k] === v); changed(); }
  return { box, refresh };
}

/** One line of cause and effect, comparing the current state with the starting one. */
function effectLine(p, t, i, o, i0, o0) {
  const low = s => /^[A-Z][a-z]/.test(s) ? s[0].toLowerCase() + s.slice(1) : s;
  const causes = Object.keys(p.inputs).filter(k => i[k] !== i0[k]).map(k => low(t.inputs[k][1]) + ' ' + (p.inputs[k].options ? U.switched : i[k] > i0[k] ? U.up : U.down));
  if (!causes.length) return { line: U.atBook, same: '' };
  const moved = [], same = [];
  for (const [k, name, text, size] of t.outs) {
    if (text(o, i) === text(o0, i0)) { same.push(low(name)); continue; }
    const a = size ? Math.abs(o[k]) : o[k], b = size ? Math.abs(o0[k]) : o0[k];
    moved.push(`${low(name)} ${typeof a !== 'number' || a === b ? U.changed : a > b ? U.up : U.down}`);
  }
  const cause = causes.join(', ');
  return { line: `${cause[0].toUpperCase() + cause.slice(1)}. ${moved.length ? `${U.so} ${moved.join(', ')}.` : U.nothing}`, same: same.length ? `${U.same}: ${same.join(', ')}.` : '' };
}

function problemPage(p) {
  const t = TEXT[p.id], state = stateOf(p), i0 = bookInputs(p), o0 = p.solve(i0), at = PAGES.indexOf(p.id);
  main.innerHTML = `<article>
    <header><h1 tabindex="-1">${t.title}</h1><p class="ref">${t.ref}</p></header>
    <section class="story">${t.story.map(s => `<p>${s}</p>`).join('')}</section>
    <section class="predict"><h2>${U.predict}</h2></section>
    <section class="try"><h2>${U.system}</h2>
      <div class="bench"><figure class="iso" data-theme="light"><div class="plate"><p class="plate-title">${t.fig}</p><div class="drawing"></div></div><figcaption>${t.caption}<span class="extra"></span></figcaption></figure><div class="panel"></div></div>
      <p class="effect" aria-live="polite"></p><p class="same"></p>
      <div class="results"><table><thead><tr><th scope="col">${U.quantity}</th><th scope="col">${U.now}</th><th scope="col">${U.bookCol}</th></tr></thead><tbody>${t.outs.map(([, name, text]) => `<tr><th scope="row">${name}</th><td class="v"></td><td>${keep(text(o0, i0))}</td></tr>`).join('')}</tbody></table>
      <figure class="plot"><figcaption><b>${t.plot[0]}</b>${t.series.length ? `<span class="legend">${t.series.map((s, j) => `<span><svg width="24" height="8" aria-hidden="true"><path class="curve c${j}" d="M0 4H24"/></svg>${s}</span>`).join('')}</span>` : ''}</figcaption><div class="chart"></div></figure></div>
    </section>
    <section class="theory prose"><h2>${U.theory}</h2>${t.theory.map(x => Array.isArray(x) ? `<p class="eq">${x[1]}</p>` : `<p>${x}</p>`).join('')}</section>
    <section class="worked"><h2>${U.worked}</h2><dl></dl></section>
    ${t.note ? `<section class="note prose"><h2>${U.book}</h2><p>${t.note}</p></section>` : ''}
    <section class="check"><h2>${U.check}</h2></section>
    <section class="limits prose"><h2>${U.limits}</h2><p>${t.limits}</p></section>
    ${t.recap ? `<section class="recap prose"><h2>${U.recap}</h2><p>${t.recap}</p></section>` : ''}
    ${pager(at)}</article>`;
  $('.predict').append(question(p.id, 'predict', t.predict)); $('.check').append(question(p.id, 'check', t.check));
  const drawing = $('.drawing'), chart = $('.chart'), rows = main.querySelectorAll('.results tbody tr');
  let frame = 0;
  const redraw = () => {
    frame = 0; if (!main.contains(drawing)) return;
    const o = p.solve(state);
    drawing.innerHTML = drawFigure(p.id, state, o, t.fig);
    chart.innerHTML = drawPlot(p, state, o, i0, { title: t.plot[0], x: t.plot[1], y: t.plot[2], ghost: ['stub', 'gain', 'balun', 'patch'].includes(p.id) });
  };
  const c = controls(p, t, state, () => {
    const o = p.solve(state), e = effectLine(p, t, state, o, i0, o0);
    $('.effect').textContent = e.line; $('.same').textContent = e.same;
    t.outs.forEach(([, , text], j) => { const s = text(o, state); $('.v', rows[j]).textContent = keep(s); rows[j].classList.toggle('moved', s !== text(o0, i0)); });
    $('.worked dl').innerHTML = t.steps(state, o).map(([a, b]) => `<div><dt>${a}</dt><dd>${b}</dd></div>`).join('');
    $('.extra').textContent = t.thin && state.feed === 'line' && o.WT < 0.1 ? ' ' + t.thin : '';
    if (!frame) frame = requestAnimationFrame(redraw);
  });
  $('.panel').append(c.box); c.refresh();
}

const pager = at => `<nav class="pager" aria-label="${U.problems}">${at > 0 ? `<a href="#${PAGES[at - 1]}">${U.prev}: ${nameOf(PAGES[at - 1])}</a>` : '<span></span>'}${at < PAGES.length - 1 ? `<a href="#${PAGES[at + 1]}">${U.next}: ${nameOf(PAGES[at + 1])}</a>` : ''}</nav>`;
const startPage = () => { const t = TEXT.intro; main.innerHTML = `<article class="prose"><h1 tabindex="-1">${U.title}</h1><p class="lead">${t.lead}</p><p>${t.how}</p><p><a class="go" href="#${PAGES[1]}">${U.opens}: ${nameOf(PAGES[1])}</a></p><h2>${U.problems}</h2><ol class="toc">${PROBLEMS.map(p => `<li><a href="#${p.id}">${TEXT[p.id].title}</a></li>`).join('')}</ol><h2>${t.dbTitle}</h2><p>${t.db}</p><p>${t.source}</p><p class="safety">${t.safety}</p></article>`; };
const recapPage = () => { const t = TEXT.outro; main.innerHTML = `<article class="prose"><h1 tabindex="-1">${U.end}</h1><p class="lead">${t.lead}</p><ul class="points">${t.points.map(s => `<li>${s}</li>`).join('')}</ul><p>${t.left}</p><p class="safety">${TEXT.intro.safety}</p>${pager(PAGES.length - 1)}</article>`; };

function route(focus) {
  const h = location.hash.slice(1), id = PAGES.includes(h) ? h : 'start', p = PROBLEMS.find(q => q.id === id);
  p ? problemPage(p) : id === 'recap' ? recapPage() : startPage();
  document.title = id === 'start' ? U.title : `${nameOf(id)} | ${U.title}`;
  document.querySelectorAll('.side a').forEach(a => a.hash === '#' + id ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'));
  $('#jump').value = id; scrollTo(0, 0); if (focus) $('h1', main).focus({ preventScroll: true });
}
$('.skip').textContent = U.skip; $('.side').setAttribute('aria-label', U.problems);
$('.side').innerHTML = `<p>${U.title}</p><ol>${PAGES.map(id => `<li><a href="#${id}">${nameOf(id)}</a></li>`).join('')}</ol>`;
$('.jump').innerHTML = `<label for="jump">${U.go}</label><select id="jump">${PAGES.map((id, j) => `<option value="${id}">${j && j < PAGES.length - 1 ? j + '. ' : ''}${nameOf(id)}</option>`).join('')}</select>`;
$('#jump').onchange = e => { location.hash = e.target.value; };
$('.skip').onclick = e => { e.preventDefault(); $('h1', main).focus(); };
addEventListener('hashchange', () => route(true)); route(false);
