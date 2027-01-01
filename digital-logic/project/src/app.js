(() => {
  const T = STRINGS.ui, $ = (s, r = document) => r.querySelector(s), esc = v => String(v).replace(/&/g, '&amp;').replace(/</g, '&lt;');
  const yn = v => (v ? T.yes : T.no), ORDER = ['adder', 'flow', 'kmap', 'levels', 'hazard', 'bus', 'latch', 'accum', 'counter', 'detector'];
  const range = (k, min, max, step = 1) => ({ k, type: 'range', min, max, step }), choice = (k, values) => ({ k, type: 'choice', values }), bitC = k => ({ k, type: 'bit' });
  const OPN = Object.keys(OPS), opC = i => ({ k: `op${i}`, type: 'choice', values: OPN, get: s => s.ops[i], set: (s, v) => { s.ops[i] = v; } });
  // For each problem: starting values, model, controls and the list of parts to compare.
  const P = {
    adder: { init: { A: 21, B: 11, n: 6, system: 'twos' }, run: signedAdd, controls: [range('A', -40, 40), range('B', -40, 40), range('n', 4, 8), choice('system', ['twos', 'ones'])],
      cases: [['(a) 21 + 11', { A: 21, B: 11 }], ['(b) (−14) + (−32)', { A: -14, B: -32 }], ['(c) (−25) + 18', { A: -25, B: 18 }], ['(d) (−12) + 13', { A: -12, B: 13 }], ['(e) (−11) + (−21)', { A: -11, B: -21 }]],
      outs: (s, o) => { const b = c => (c === null || c === undefined ? '–' : binary(c, s.n)), v = o.valid; return { a: b(o.a), b: b(o.b), first: b(o.first), carry: v ? o.carryOut : '–', end: v ? yn(o.endAround) : '–', code: b(o.code), result: v ? pm(o.result) : '–', truth: pm(o.trueSum), over: v ? yn(o.overflow) : '–' }; } },
    flow: { init: { flow: 25, fault: 'none' }, run: flowSensor, controls: [range('flow', 0, 60), choice('fault', FAULTS)], outs: (s, o) => ({ bits: o.bits.join('\u00a0'), legal: yn(o.legal), Y: o.Yshort, Yl: o.Ylong, Z: o.Zshort, Zl: o.Zlong }) },
    kmap: { init: { ops: ['OR', 'XOR', 'AND', 'EQU'], C1: 0, C2: 0, X1: 0, X2: 1, pick: 0 }, run: functionUnit, controls: [bitC('C1'), bitC('C2'), bitC('X1'), bitC('X2'), opC(0), opC(1), opC(2), opC(3), { k: 'pick', type: 'choice', get: (s, o) => o.index, values: (s, o) => o.covers.map((_, i) => i), name: v => +v + 1 }],
      outs: (s, o) => ({ now: s.ops[s.C1 * 2 + s.C2], Z: o.Z, ones: o.minterms.length, terms: o.terms.length, gates: o.gates, inputs: o.inputs, choices: o.covers.length, eq: sop(o.terms, KN) }) },
    levels: { init: { form: 'pos', family: 'andor', a: 0, b: 1, c: 0, d: 0, tp: 5 }, run: levels, controls: [choice('form', ['pos', 'sop', 'three']), choice('family', ['andor', 'inverting']), bitC('a'), bitC('b'), bitC('c'), bitC('d'), range('tp', 1, 20)],
      outs: (s, o) => ({ f: o.f, gates: o.gates, inputs: o.inputs, levels: o.levels, delay: `${o.delay} ns`, trans: o.transistors }) },
    hazard: { init: { t: 6.5, tInv: 1, tGate: 2, A: 0, B: 1, D: 1, fall: 1, fix: 0, inertial: 0 }, run: hazard, controls: [range('t', 0, 20, 0.5), range('tInv', 0, 6, 0.5), range('tGate', 0.5, 6, 0.5), choice('fix', [0, 1]), bitC('A'), bitC('B'), bitC('D'), choice('fall', [1, 0]), choice('inertial', [0, 1])],
      outs: (s, o) => ({ before: o.before, after: o.after, glitch: o.glitch ? `${o.start} to ${o.stop} ns` : T.no, width: `${o.width} ns`, E: valueAt(o.waves.E, s.t), F: valueAt(o.waves.F, s.t), G: valueAt(o.waves.G, s.t) }) },
    bus: { init: { A: 1, B: 0, I: [0, 1, 1, 0], stuck: -1, enabled: 1 }, run: busMux, controls: [bitC('A'), bitC('B'), { k: 'I', type: 'bits', names: i => `I${'₀₁₂₃'[i]}` }, choice('stuck', [-1, 0, 1, 2, 3]), choice('enabled', [1, 0])],
      outs: (s, o) => ({ y: o.y.join('\u00a0'), drive: o.drive.join('\u00a0'), drivers: o.drivers, bus: o.bus, formula: o.formula, match: yn(o.drivers === 1 && o.bus === o.formula) }) },
    latch: { init: { t: 115, pulseS: 1, pulseR: 1, offset: 0, again: 1, dP: 10, dQ: 10 }, run: latch, controls: [range('t', 0, 220), choice('pulseS', [1, 0]), choice('pulseR', [1, 0]), range('offset', -20, 20), range('dP', 5, 20), range('dQ', 5, 20), choice('again', [1, 0])],
      outs: (s, o) => { const v = n => valueAt(o.waves[n], s.t); return { S: v('S'), R: v('R'), P: v('P'), Q: v('Q'), comp: yn(v('P') !== v('Q')), end: o.Q, settled: yn(o.settled) }; } },
    accum: { init: { edge: 2, Y: 5, start: 17, Ad: [1, 1, 1, 0, 0], clear: 1 }, run: accumulator, controls: [range('edge', 0, 5), range('Y', 0, 63), range('start', 0, 63), { k: 'Ad', type: 'bits', names: i => i + 1 }, choice('clear', [0, 1, 2, 3, 4, 5])],
      outs: (s, o) => ({ X: o.X, Xb: binary(o.X, 6), sum: o.sum, adds: o.adds, final: o.final, target: o.target, right: yn(o.right), lost: o.lost }) },
    counter: { init: { type: 'D', start: 1, edge: 0 }, run: counter, controls: [range('edge', 0, 10), choice('type', ['D', 'T', 'JK', 'SR']), { k: 'start', type: 'choice', values: [0, 1, 2, 3, 4, 5, 6, 7], name: v => binary(+v, 3) }],
      outs: (s, o) => { const i = n => o.inputs[n].map((v, k) => `${s.type.length > 1 ? s.type[k] : s.type} = ${v}`).join(', '); return { state: binary(o.state, 3), inC: i('C'), inB: i('B'), inA: i('A'), next: binary(o.next, 3), flips: o.flips, zero: binary(o.fromZero, 3) }; } },
    detector: { init: { slot: 5, bits: [0, 0, 1, 1, 0, 1, 1, 0, 0, 1, 0, 1, 0, 1, 0, 0], machine: 'mealy', overlap: 1 }, run: detector, controls: [range('slot', 0, 15), { k: 'bits', type: 'bits', names: i => i }, choice('machine', ['mealy', 'moore']), choice('overlap', [1, 0])],
      outs: (s, o) => ({ x: o.x, state: `S${'₀₁₂₃'[o.state]}`, code: o.code[o.state].split('').join('\u00a0'), z: o.z, next: `S${'₀₁₂₃'[o.next]}`, hits: o.hits, count: o.count }) },
  };
  const copy = v => JSON.parse(JSON.stringify(v)), saved = {};
  let id = null, s, o, pose, frame = 0, L, C;
  const still = matchMedia('(prefers-reduced-motion: reduce)');
  const nameOf = (c, v) => (c.type === 'bits' ? v.join('') : c.name ? c.name(v) : L.choices?.[c.k]?.[v] ?? (typeof v === 'number' ? pm(v) : v));
  const read = c => (c.get ? c.get(s, o) : s[c.k]);

  function control(c) {
    const el = document.createElement(c.type === 'range' ? 'div' : 'fieldset'), label = L.label[c.k], note = L.added?.[c.k] ? T.added : '', key = `${id}-${c.k}`;
    el.className = `ctl ctl-${c.type}`; el.dataset.k = c.k;
    if (c.type === 'range') el.innerHTML = `<label for="${key}">${label}</label><output id="${key}-v" for="${key}"></output><input type="range" id="${key}" min="${c.min}" max="${c.max}" step="${c.step}">`;
    else if (c.type === 'bit') el.innerHTML = `<legend>${label}</legend><button type="button" class="bitb" aria-pressed="false" aria-label="${label}"></button>`;
    else if (c.type === 'bits') el.innerHTML = `<legend>${label}</legend><div class="bitrow">${s[c.k].map((_, i) => `<button type="button" class="bitb" data-i="${i}" aria-pressed="false" aria-label="${label}: ${c.names(i)}"></button>`).join('')}</div>`;
    else el.innerHTML = `<legend>${note}${label}</legend><div class="opts"></div>`;
    el.addEventListener('input', e => { if (c.type === 'range') change(c, +e.target.value); else if (c.type === 'choice') change(c, typeof read(c) === 'number' ? +e.target.value : e.target.value); });
    el.addEventListener('click', e => { const b = e.target.closest('.bitb'); if (b) flip(c.k, b.dataset.i); });
    return el;
  }
  function flip(k, i) {
    const c = P[id].controls.find(x => x.k === k);
    if (i === undefined) return change(c, 1 - s[k]);
    if (Array.isArray(s[k])) { const v = s[k].slice(); v[i] = 1 - v[i]; return change(c, v); }
    if (id === 'adder') { if (!o.valid) return; const code = o[k.toLowerCase()], v = decodeSigned(code + (bit(code, i) ? -1 : 1) * 2 ** i, s.n, s.system); return change(c, Math.max(c.min, Math.min(c.max, v))); }
    change(c, s[k] + (bit(s[k], i) ? -1 : 1) * 2 ** i); // Y of the accumulator
  }
  function change(c, v) {
    const before = P[id].outs(s, o), old = read(c), was = nameOf(c, old);
    if (c.set) c.set(s, v); else s[c.k] = v;
    if (c.k.startsWith('op')) s.pick = 0;
    o = P[id].run(s);
    const now = nameOf(c, read(c)); if (was === now) return refresh();
    const after = P[id].outs(s, o), moved = [], same = [];
    for (const k in after) (String(before[k]) === String(after[k]) ? same : moved).push(k);
    const text = T.from(L.label[c.k], was, now) + (moved.length ? T.changed + moved.map(k => `${L.out[k]} ${before[k]} → ${after[k]}`).join('; ') + '.' + (same.length ? T.same + same.map(k => L.out[k]).join(', ') + '.' : '') : T.nothing);
    refresh(text, moved);
  }
  function refresh(text, moved = []) {
    saved[id] = s;
    const start = P[id].run(P[id].init), a = P[id].outs(P[id].init, start), b = P[id].outs(s, o), changed = JSON.stringify(s) !== JSON.stringify(P[id].init);
    for (const c of P[id].controls) {
      const el = $(`.ctl[data-k="${c.k}"]`), v = read(c);
      if (c.type === 'range') { const i = $('input', el); i.value = v; $('output', el).textContent = pm(v); i.setAttribute('aria-valuetext', pm(v)); }
      else if (c.type === 'choice') {
        const vals = typeof c.values === 'function' ? c.values(s, o) : c.values, box = $('.opts', el), sig = vals.join();
        if (box.dataset.sig !== sig) { box.dataset.sig = sig; box.innerHTML = vals.map(x => `<label><input type="radio" name="${id}-${c.k}" value="${x}"><span>${nameOf(c, x)}</span></label>`).join(''); }
        box.querySelectorAll('input').forEach(i => { i.checked = i.value === String(v); });
      } else el.querySelectorAll('.bitb').forEach((x, i) => { const on = c.type === 'bit' ? v : v[i]; x.textContent = on ? T.on : T.off; x.setAttribute('aria-pressed', String(!!on)); });
    }
    $('#rows').innerHTML = Object.keys(b).map(k => `<tr${moved.includes(k) ? ' class="moved"' : ''}><th scope="row">${L.out[k]}</th><td>${esc(b[k])}</td><td${String(a[k]) !== String(b[k]) ? ' class="diff"' : ''}>${esc(a[k])}</td></tr>`).join('');
    $('#delta').textContent = text || (changed ? T.first : T.isStart);
    $('#why').textContent = L.why(s, o); $('#reset').disabled = !changed;
    $('#steps').innerHTML = L.steps(s, o).map(x => `<li>${x}</li>`).join('');
    $('#formula').innerHTML = (typeof L.formula === 'function' ? L.formula(s) : L.formula).map(f => `<p>${f}</p>`).join('');
    $('#plot').innerHTML = id === 'levels' ? levelTable() : Figures.plot(id, s, o, L.fig);
    glide();
  }
  const levelTable = () => `<table class="cmp"><caption>${L.table.caption}</caption><thead><tr>${L.table.head.map(h => `<th scope="col">${h}</th>`).join('')}</tr></thead><tbody>${['pos', 'sop', 'three'].map(f => { const r = levels({ ...s, form: f }); return `<tr${f === s.form ? ' class="cur"' : ''}><th scope="row">${L.choices.form[f]}</th><td>${r.gates}</td><td>${r.inputs}</td><td>${r.levels}</td><td>${r.delay} ns</td></tr>`; }).join('')}</tbody></table>`;
  // Glide from the old pose to the new one in a fifth of a second, or jump if the reader prefers no motion.
  const blend = (a, b, t) => (Array.isArray(b) ? b.map((v, i) => blend(a?.[i] ?? v, v, t)) : (a ?? b) + (b - (a ?? b)) * t);
  function glide() {
    const to = Figures.pose(id, s, o), from = pose, t0 = performance.now(), stage = $('#stage');
    cancelAnimationFrame(frame);
    const paint = t => { pose = Object.fromEntries(Object.keys(to).map(k => [k, blend(from?.[k], to[k], t)])); stage.innerHTML = Figures.draw(id, s, o, pose, L.fig); };
    if (!from || still.matches || document.hidden) return paint(1);
    const tick = now => { const t = Math.min(1, Math.max(0, (now - t0) / 200)); paint(1 - (1 - t) ** 3); if (t < 1) frame = requestAnimationFrame(tick); };
    frame = requestAnimationFrame(tick);
  }
  function quiz(name, q) {
    const f = document.createElement('fieldset'); f.className = 'quiz';
    f.innerHTML = `<legend>${q.added ? T.added : ''}${q.q}</legend>${q.options.map((x, i) => `<label><input type="radio" name="${name}" value="${i}"><span>${x}</span></label>`).join('')}<p class="fb" role="status"></p>`;
    f.addEventListener('change', e => { const ok = +e.target.value === q.answer, fb = $('.fb', f); fb.dataset.ok = ok; fb.innerHTML = `<strong>${ok ? T.right : T.wrong}</strong>${q.why}`; });
    return f;
  }
  function open(next, focus) {
    if (!P[next]) next = ORDER[0];
    if (id === next) return;
    id = next; L = STRINGS[id]; C = P[id]; pose = null; s = saved[id] || copy(C.init); o = C.run(s);
    const i = ORDER.indexOf(id), after = ORDER[i + 1];
    document.title = `${L.nav} | ${T.title}`;
    document.querySelectorAll('#nav a').forEach(a => { if (a.hash === `#${id}`) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); });
    $('#jump').value = id;
    $('#main').innerHTML = `<h2 tabindex="-1">${L.title}</h2><p class="src">${L.source}</p>${L.problem.map(p => `<p>${p}</p>`).join('')}
      <section><h3>${T.predict}</h3><div id="predict"></div></section>
      <section><h3>${T.bench}</h3>${C.cases ? `<div class="cases" role="group" aria-label="${T.cases}">${C.cases.map((c, k) => `<button type="button" data-case="${k}">${c[0]}</button>`).join('')}</div>` : ''}
        <div class="bench"><div class="fig"><div class="iso-plate"><div id="stage"></div></div><p id="why" class="why"></p><ul class="keys">${L.keys.map(k => `<li>${k}</li>`).join('')}</ul></div>
        <div class="controls"><div id="controls"></div><button type="button" id="reset">${T.reset}</button></div></div>
        <p id="delta" class="delta" role="status"></p>
        <div class="read"><div id="plot" class="scroll"></div><div class="scroll"><table class="outs"><thead><tr><th scope="col">${T.part}</th><th scope="col">${T.now}</th><th scope="col">${T.start}</th></tr></thead><tbody id="rows"></tbody></table></div></div></section>
      <section><h3>${T.theory}</h3>${L.theory.map(p => `<p>${p}</p>`).join('')}<div id="formula" class="formula"></div><h4>${T.symbols}</h4><dl>${L.symbols.map(([a, b]) => `<div><dt>${a}</dt><dd>${b}</dd></div>`).join('')}</dl></section>
      <section><h3>${T.work}</h3><ol id="steps"></ol>${L.note ? `<p class="note">${L.note}</p>` : ''}<h4>${T.limits}</h4><p>${L.limits}</p></section>
      <section><h3>${T.check}</h3><div id="check"></div></section>
      <section><h3>${T.recap}</h3><p>${L.recap}</p>${after ? `<p><a class="next" href="#${after}">${T.next}${STRINGS[after].nav}</a></p>` : `<p>${T.end}</p>`}</section>`;
    for (const c of C.controls) $('#controls').append(control(c));
    $('#predict').append(quiz('p', L.predict)); $('#check').append(quiz('c', L.check));
    $('#reset').addEventListener('click', () => { s = copy(C.init); o = C.run(s); refresh(); $('#controls input, #controls button').focus(); });
    $('.cases')?.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; Object.assign(s, C.cases[b.dataset.case][1]); o = C.run(s); refresh(b.textContent); });
    // The drawing is replaced while it glides, so a click event can lose its target. Compare press and release by name.
    const toggleAt = e => document.elementFromPoint(e.clientX, e.clientY)?.closest('#stage [data-toggle]')?.dataset.toggle;
    let pressed;
    $('#stage').addEventListener('pointerdown', e => { pressed = e.button === 0 ? toggleAt(e) : undefined; });
    $('#stage').addEventListener('pointerup', e => { const name = toggleAt(e); if (name && name === pressed) { const [k, n] = name.split('#'); flip(k, n === undefined ? undefined : +n); } pressed = undefined; });
    refresh();
    if (focus) { scrollTo(0, 0); $('#main h2').focus({ preventScroll: true }); }
  }
  const dark = matchMedia('(prefers-color-scheme: dark)'), theme = () => { document.body.dataset.theme = dark.matches ? 'dark' : 'light'; };
  dark.addEventListener('change', theme); theme();
  $('#title').textContent = T.title; $('#intro').textContent = T.intro; $('#code').textContent = T.code; $('#foot').textContent = T.foot; $('#book').textContent = T.book; $('#jumplabel').firstChild.textContent = T.choose;
  $('#nav').innerHTML = `<ol>${ORDER.map(k => `<li><a href="#${k}">${STRINGS[k].nav}</a></li>`).join('')}</ol>`;
  $('#jump').innerHTML = ORDER.map((k, i) => `<option value="${k}">${i + 1}. ${STRINGS[k].nav}</option>`).join('');
  $('#jump').addEventListener('change', e => { location.hash = e.target.value; });
  addEventListener('hashchange', () => open(location.hash.slice(1), true));
  open(location.hash.slice(1));
})();
