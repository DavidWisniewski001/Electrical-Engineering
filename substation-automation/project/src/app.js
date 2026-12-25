let U = TXT.ui, lang = 'en';
const $ = (s, r = document) => r.querySelector(s), W = 720, H = 470;
const still = matchMedia('(prefers-reduced-motion: reduce)');
const esc = (t) => String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;');
let cur = null, S0 = {}, st = {}, vis = {}, base = null, showOld = false, raf = 0, last = 0, changed = {}, checked = {};
try { checked = JSON.parse(localStorage.getItem('sas-checked') || '{}'); } catch (e) { checked = {}; }
const startOf = (id) => Object.fromEntries(CFG[id].ctl.map(([k, ...r]) => [k, Array.isArray(r[0]) ? r[1] : r[3]]));
const cams = {};
const camOf = (id) => cams[id] || (cams[id] = fitProjection(D[id].pts, W, H, { pad: 26, azimuth: D[id].az ?? 45 }));

const pen = document.createElement('canvas').getContext('2d'), PENF = '"Hanken Grotesk", system-ui, sans-serif';
// ---- figure ----------------------------------------------------------------
function scene(id, s, o, v, svg) {
  P = camOf(id); FIG = id;
  const it = [], lb = [];
  D[id].draw(v, s, o, {
    add: (key, xy, str, q = {}) => it.push({ key, l: q.layer ?? 1, d: (xy ? depthOf([xy[0], xy[1], 0], P) : 0) + (q.bias || 0), str }),
    lab: (key, p, text, dx, dy, cls = '') => lb.push({ key, p, text: T_(text), dx, dy, cls }),
  });
  it.sort((a, b) => a.l - b.l || a.d - b.d);
  const root = svg.querySelector('.items'), have = svg._g || (svg._g = new Map());
  const seen = new Set(); let prev = null;
  for (const x of it) {
    seen.add(x.key); let g = have.get(x.key);
    if (!g) { g = { n: document.createElementNS('http://www.w3.org/2000/svg', 'g'), s: null }; have.set(x.key, g); }
    if (g.s !== x.str) { g.n.innerHTML = x.str; g.s = x.str; }
    const want = prev ? prev.nextSibling : root.firstChild;
    if (want !== g.n) root.insertBefore(g.n, want);
    prev = g.n;
  }
  for (const [k, g] of have) if (!seen.has(k)) { g.n.remove(); have.delete(k); }
  const kk = +svg.dataset.k || 1;
  lb.sort((a, b) => (a.cls === 'q') - (b.cls === 'q'));
  const nar = svg.closest('.fig').classList.contains('narrow'), put = [];
  svg.querySelector('.labels').innerHTML = lb.map((l, i) => {
    const [x, y] = iso(l.p, P), q = l.cls === 'q', end = l.dx < 0;
    const ch = changed[l.key], mk = ch ? (ch > 0 ? ' ▲' : ch < 0 ? ' ▼' : ' •') : '';
    pen.font = (q ? '500 12px ' : '700 13px ') + PENF; const w = (pen.measureText(l.text + mk).width + 2) * kk;
    let tx = x + l.dx, ty = Math.max(17 * kk, Math.min(H - 8, y + l.dy));
    if (end) tx = Math.max(6 + w, Math.min(W - 6, tx)); else tx = Math.min(W - 6 - w, Math.max(6, tx));
    const pr = 10.5 * kk, ly = ty + (l.dy > 0 ? -11 : 4), ex = Math.max(8, Math.min(W - 8, x + l.dx));
    let px = Math.max(pr + 2, Math.min(W - pr - 2, ex)), py = Math.max(pr + 2, Math.min(H - pr - 2, ly));
    const rect = () => (nar && !q ? [px - pr, py - pr, px + pr, py + pr] : [end ? tx - w : tx, ty - 11 * kk, end ? tx : tx + w, ty + 4 * kk]);
    const hit = (d) => { const r = rect(); return put.some((z) => r[0] < z[2] + 3 && r[2] > z[0] - 3 && r[1] + d < z[3] + 1 && r[3] + d > z[1] - 1); };
    let d = 0; const step = 6 * kk; for (let n = 1; hit(d) && n < 16; n++) d = (n % 2 ? 1 : -1) * Math.ceil(n / 2) * step * (l.dy < 0 ? -1 : 1);
    ty += d; py += d; const r = rect(); put.push(r);
    const lx = end ? Math.min(tx, Math.max(ex, tx - w)) : Math.max(tx, Math.min(ex, tx + w)), y2 = ty + (l.dy > 0 ? -11 : 4) * (l.dy > 0 ? kk : 1);
    const [gx, gy] = nar ? [px, py] : [lx, y2];
    return `<g class="lb ${l.cls} ${ch !== undefined ? 'chg' : ''}"><path d="M${x.toFixed(1)} ${y.toFixed(1)}L${gx.toFixed(1)} ${gy.toFixed(1)}"/><circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${2.4 * Math.sqrt(kk)}"/><text class="t" x="${tx.toFixed(1)}" y="${ty.toFixed(1)}" text-anchor="${end ? 'end' : 'start'}">${esc(l.text)}${mk}</text><g class="pin"><circle cx="${px.toFixed(1)}" cy="${py.toFixed(1)}" r="${pr.toFixed(1)}"/><text x="${px.toFixed(1)}" y="${(py + 4.6 * kk).toFixed(1)}">${i + 1}</text></g></g>`;
  }).join('');
  const keys = svg.closest('.fig').nextElementSibling; if (keys && keys.classList.contains('keys')) keys.innerHTML = lb.filter((l) => l.cls !== 'q').map((l, i) => { const ch = changed[l.key]; return `<li class="${ch !== undefined ? 'chg' : ''}"><b>${i + 1}</b><span>${esc(l.text)}${ch ? (ch > 0 ? ' ▲' : ch < 0 ? ' ▼' : ' •') : ''}</span></li>`; }).join('');
}
const svgShell = (label) => `<svg class="iso-svg" viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(label)}"><g class="items"></g><g class="labels"></g></svg>`;
const fit = () => document.querySelectorAll('.fig svg').forEach((g) => { const w = g.clientWidth || W; g.dataset.k = (W / w).toFixed(3); g.style.setProperty('--k', (W / w).toFixed(3)); g.closest('.fig').classList.toggle('narrow', w < 500); });
const shown = () => (showOld ? S0 : st);
function target() { const s = shown(); return D[cur].vis(s, M[cur](s)); }
function paint() { const s = shown(), svg = $('.lab .fig svg'); if (svg) scene(cur, s, M[cur](s), vis, svg); }
function tick(now) {
  const dt = last ? Math.min((now - last) / 1000, 0.05) : 1 / 60; last = now;
  const to = target(); let busy = false;
  for (const k in to) { const a = vis[k] ?? to[k], b = to[k]; if (typeof b !== 'number') { vis[k] = b; continue; } const n = a + (b - a) * (1 - Math.exp(-dt / 0.13)); if (Math.abs(b - n) > 1e-3 * Math.max(1, Math.abs(b))) { vis[k] = n; busy = true; } else vis[k] = b; }
  paint(); raf = busy ? requestAnimationFrame(tick) : 0;
}
const run = () => { if (still.matches) { vis = target(); paint(); return; } if (!raf) { last = 0; raf = requestAnimationFrame(tick); } };

// ---- readouts --------------------------------------------------------------
const lab = (id, k) => { const [n, u] = TXT[id].o[k]; return [n, u || '']; };
const show = (id, o, k, f) => { const [, u] = lab(id, k); const x = f(val(o, k)); return u && x !== '∞' ? (u === '%' || u[0] === '°' ? x + u : x + ' ' + u) : x; };
const num = (o, k) => typeof val(o, k) === 'number';
function table() {
  const a = wrap(cur, shown()), b = wrap(cur, S0), c = CFG[cur].out;
  $('.vals').innerHTML = `<thead><tr><th></th><th>${showOld ? U.before : U.now}</th><th>${U.before}</th></tr></thead><tbody>` + c.map(([k, f]) => { const x = show(cur, a, k, f), y = show(cur, b, k, f), d = x !== y; const ar = d && num(a, k) ? (val(a, k) > val(b, k) ? ' ▲' : ' ▼') : ''; return `<tr class="${d ? 'ch' : ''}"><td>${lab(cur, k)[0]}</td><td class="v">${esc(x)}${ar}</td><td class="v old">${esc(y)}</td></tr>`; }).join('') + '</tbody>';
  $('.steps').innerHTML = TXT[cur].steps(shown(), a).map((x) => `<li>${x}</li>`).join('');
}
const ctlText = (k, v) => { const t = TXT[cur], c = CFG[cur].ctl.find((q) => q[0] === k); if (CFG[cur].toggles) return v === 'on' ? U.on : U.off; if (Array.isArray(c[1])) return t.opt[k][v]; if (cur === 'p16' && k !== 'share') return v + '. ' + t.stages[v - 1]; const u = t.c[k][2]; if (u && u[0] === '×') return (v * 1000).toLocaleString(U.loc) + ' h'; return (+v).toLocaleString(U.loc) + (u ? (u === '%' || u === '°' ? u : ' ' + u) : ''); };
function moved(key) {
  const t = TXT[cur], a = wrap(cur, st), b = wrap(cur, base), up = [], flat = []; changed = {};
  for (const [k, f, part] of CFG[cur].out) {
    const x = show(cur, a, k, f), y = show(cur, b, k, f), n = lab(cur, k)[0].replace(/\S+/g, (w) => (/[A-Z]{2}/.test(w) ? w : w.toLowerCase()));
    if (x === y) { flat.push(n); continue; }
    const s = num(a, k) ? Math.sign(val(a, k) - val(b, k)) : 0; if (part) changed[part] = s;
    up.push(num(a, k) ? `${n} ${s > 0 ? U.up : U.down} <b>${esc(x)}</b>` : `${n}: <b>${esc(x)}</b>`);
  }
  const from = base[key] === st[key] ? '' : ` ${U.from} ${ctlText(key, base[key])}`;
  const name = t.c[key][0].replace(/^\d\s+/, '');
  $('.moved').innerHTML = base[key] === st[key] ? '' : `${esc(name)} ${U.becomes} <b>${esc(ctlText(key, st[key]))}</b>${esc(from)}: ${up.length ? up.join('; ') : U.noChange}.${flat.length && up.length ? ` ${U.stays} ${flat.slice(0, 3).join(', ')}.` : ''}`;
}
function plot() {
  const c = CFG[cur].plot, el = $('.plot'); if (!c || !el) return;
  const s = shown(), o = M[cur](s), t = TXT[cur], so = M[cur](S0);
  const w = el.clientWidth || 420, h = 240, L = 54, R = 14, T = 28, Bm = 38;
  const ls = c.lines(s), lim = (typeof c.limit === 'function' ? c.limit(s) : c.limit) || [];
  const now = c.at(s, o), old = c.at(S0, so), xs = ls[0][1].map((p) => p[0]), ys = ls.flatMap(([, p]) => p.map((q) => q[1])).filter(isFinite);
  let y1 = Math.max(...ys, now[1]), y0 = Math.min(...ys, now[1]); if (y0 > 0 && y0 < y1 * 0.6) y0 = 0;
  for (const [, v] of lim) { if (v <= y1 * 3 || y0 > 0 || v < 20) y1 = Math.max(y1, v); if (v < y0 && y0 !== 0) y0 = v; }
  if (y1 === y0) y1 = y0 + 1; const stp = (() => { const r = (y1 - y0) / 4, m = 10 ** Math.floor(Math.log10(r)); return [1, 2, 2.5, 5, 10].map((q) => q * m).find((q) => q >= r); })();
  y0 = Math.floor(y0 / stp + 1e-9) * stp; y1 = Math.ceil(y1 / stp - 1e-9) * stp;
  const x0 = xs[0], x1 = xs[xs.length - 1], X = (v) => L + (v - x0) / (x1 - x0) * (w - L - R), Y = (v) => T + (y1 - v) / (y1 - y0) * (h - T - Bm);
  let g = `<text x="0" y="13">${esc(t.plotY)}</text>`;
  for (let v = y0; v <= y1 + stp / 2; v += stp) g += `<line class="ax" x1="${L}" x2="${w - R}" y1="${Y(v)}" y2="${Y(v)}"/><text x="${L - 8}" y="${Y(v) + 4}" text-anchor="end">${(+v.toPrecision(6)).toLocaleString(U.loc)}</text>`;
  const xr = (x1 - x0) / 5, xm = 10 ** Math.floor(Math.log10(xr)), xs1 = Math.max(xs.length < 10 ? 1 : 0, [1, 2, 2.5, 5, 10].map((q) => q * xm).find((q) => q >= xr));
  for (let v = Math.ceil(x0 / xs1 - 1e-9) * xs1; v <= x1 + 1e-9; v += xs1) g += `<text x="${X(v)}" y="${h - Bm + 18}" text-anchor="middle">${(+v.toFixed(2)).toLocaleString(U.loc)}</text>`;
  const xc = t.c[c.x]; g += `<text x="${(L + w - R) / 2}" y="${h - 2}" text-anchor="middle">${esc(xc[0])}${xc[2] ? ` (${xc[2]})` : ''}</text>`;
  for (const [n, v] of lim) if (v <= y1 && v >= y0) g += `<line class="lim" x1="${L}" x2="${w - R}" y1="${Y(v)}" y2="${Y(v)}"/><text class="limt" x="${L + 6}" y="${Y(v) - 6 < T + 6 ? Y(v) + 16 : Y(v) - 6}">${esc(t.lim[n])}</text>`;
  const near = ls.map(([, p]) => { let b = 1e9, e = 0; for (const q of p) { const dd = Math.abs(q[0] - now[0]); if (dd < b) { b = dd; e = Math.abs(q[1] - now[1]); } } return e; }); const act = near.indexOf(Math.min(...near));
  ls.forEach(([n, p], i) => { g += `<path class="ln ${ls.length === 1 || i === act ? 'a' : ''}" d="${p.map((q, j) => (j ? 'L' : 'M') + X(q[0]).toFixed(1) + ' ' + Y(q[1]).toFixed(1)).join('')}"/>`; });
  if (ls.length > 1) { const pos = ls.map(([n, p]) => ({ n, y: Y(p[p.length - 1][1]) })); const gap = Math.abs(pos[0].y - pos[1].y); pos.forEach((q, i) => { let yy = q.y - 7; const low = q.y > pos[1 - i].y || (q.y === pos[1 - i].y && i); if (gap < 18) yy = low ? q.y + 17 : q.y - 7; if (gap < 18 && Math.max(pos[0].y, pos[1].y) > h - Bm - 20) yy = Math.max(pos[0].y, pos[1].y) - (low ? 7 : 24); if (yy > h - Bm - 3) yy = h - Bm - 5; if (yy < T - 2) yy = T + 14; g += `<text class="st" x="${w - R - 2}" y="${yy}" text-anchor="end">${esc(t.series[q.n])}</text>`; }); }
  if (old[1] >= y0 && old[1] <= y1) g += `<circle class="odot" cx="${X(old[0])}" cy="${Y(old[1])}" r="6"/>`;
  g += `<circle class="dot" cx="${X(now[0])}" cy="${Y(now[1])}" r="6"/>`;
  el.innerHTML = `<svg viewBox="0 0 ${w} ${h}" role="img" aria-label="${esc(t.plotY)}: ${n2(now[1])}">${g}</svg>`;
}
function refresh() { table(); plot(); run(); }

// ---- pages -----------------------------------------------------------------
const prob = (id) => { const same = ORDER.filter((q) => TXT[q].ch === TXT[id].ch); return same.length > 1 ? ` (${same.indexOf(id) + 1} ${U.of} ${same.length})` : ''; };
const ctlHtml = (id) => {
  const t = TXT[id];
  return CFG[id].ctl.map(([k, ...r]) => {
    const [n, sy, u] = t.c[k], sym = sy ? ` <em>${sy}</em>` : '';
    if (CFG[id].toggles) return `<label class="tog"><input type="checkbox" id="c-${k}" data-k="${k}"> ${n}</label>`;
    if (Array.isArray(r[0])) {
      const op = r[0], long = op.length > 3 || op.reduce((a, q) => a + String(t.opt[k][q]).length, 0) > 34;
      if (long) return `<div class="f"><label for="c-${k}"><span>${n}${sym}${u ? ` (${u})` : ''}</span></label><select id="c-${k}" data-k="${k}">${op.map((q, i) => `<option value="${i}">${t.opt[k][q]}</option>`).join('')}</select></div>`;
      return `<div class="f"><div class="l" id="l-${k}"><span>${n}${sym}${u ? ` (${u})` : ''}</span></div><div class="seg" role="group" aria-labelledby="l-${k}">${op.map((q, i) => `<button type="button" data-k="${k}" data-i="${i}">${t.opt[k][q]}</button>`).join('')}</div></div>`;
    }
    return `<div class="f"><label for="c-${k}"><span>${n}${sym}</span><output id="v-${k}"></output></label><input type="range" id="c-${k}" data-k="${k}" min="${r[0]}" max="${r[1]}" step="${r[2]}"></div>`;
  }).join('');
};
function sync() {
  const s = shown();
  for (const [k, ...r] of CFG[cur].ctl) {
    if (CFG[cur].toggles) { $(`#c-${k}`).checked = s[k] === 'on'; continue; }
    if (Array.isArray(r[0])) { const i = r[0].indexOf(s[k]); const e = $(`#c-${k}`); if (e) e.value = i; else document.querySelectorAll(`.seg [data-k="${k}"]`).forEach((b) => b.setAttribute('aria-pressed', +b.dataset.i === i)); } else { const e = $(`#c-${k}`); e.value = s[k]; $(`#v-${k}`).textContent = ctlText(k, s[k]); e.setAttribute('aria-valuetext', ctlText(k, s[k])); }
  }
  $('fieldset').disabled = showOld; $('.lab .fig').classList.toggle('old', showOld);
  document.querySelectorAll('.cmp button').forEach((b) => b.setAttribute('aria-pressed', (b.dataset.o === '1') === showOld));
}
function set(k, v, fresh) { if (fresh || !base) base = { ...st }; st = { ...st, [k]: v }; sync(); moved(k); refresh(); }
// rotate the options so the right one is not always in the same place
const turn = (name) => (ORDER.indexOf(cur) * 2 + (name === 'check' ? 1 : 0) + Math.floor(ORDER.indexOf(cur) / 3)) % 3;
const quiz = (q, name) => `<p>${q.q}</p><div class="opts" data-q="${name}">${q.a.map((a, i) => [a, i]).map((x, i, all) => all[(i + turn(name)) % all.length]).map(([a, i]) => `<button type="button" data-i="${i}">${a}</button>`).join('')}</div><div class="why" aria-live="polite"></div>`;
function openProblem(id) {
  cur = id; const t = TXT[id], i = ORDER.indexOf(id); st = startOf(id); S0 = { ...st }; base = null; showOld = false; changed = {}; vis = {};
  const pg = /[–,]/.test(t.page) ? U.pages : U.page;
  $('main').innerHTML = `<div class="head"><p class="ch">${U.chapter} ${t.ch}: ${TXT.ch[t.ch]}${prob(id)}</p><h1>${t.title}</h1><p class="src">${t.book ? U.worked : U.added} ${pg} ${t.page}.</p></div>
  <section><h2>${U.s1}</h2><div class="two"><p>${t.story}</p><div class="facts"><div><h3>${U.given}</h3><ul>${t.given.map((x) => `<li>${x}</li>`).join('')}</ul></div><div><h3>${U.chosen}</h3><ul>${t.chosen.map((x) => `<li>${x}</li>`).join('')}</ul></div></div></div></section>
  <section><h2>${U.s2}</h2>${quiz(t.pred, 'pred')}</section>
  <section><h2>${U.s3}</h2><div class="lab"><div><div class="fig">${svgShell(t.title)}</div><ol class="keys"></ol><p class="moved" aria-live="polite">${U.moveMe}</p></div>
  <div class="ctl"><fieldset><legend hidden>${U.s3}</legend>${ctlHtml(id)}</fieldset><div class="bar"><div class="seg cmp" role="group" aria-label="${U.compare}"><button type="button" data-o="0">${U.showNow}</button><button type="button" data-o="1">${U.showStart}</button></div><button type="button" class="btn" id="reset">${t.book ? U.resetBook : U.reset}</button></div></div></div>
  <div class="read ${CFG[id].plot ? '' : 'solo'}"><table class="vals"></table>${CFG[id].plot ? '<div class="plot"></div>' : ''}</div></section>
  <section><h2>${t.theory.name}</h2><div class="eq">${t.theory.eq}</div><dl>${t.theory.sym.map(([a, b]) => `<dt>${a}</dt><dd>${b}</dd>`).join('')}</dl>${t.theory.text.split('<br><br>').map((p) => `<p>${p}</p>`).join('')}</section>
  <section><h2>${U.s5}</h2><ol class="steps"></ol>${t.note ? `<p class="note">${t.note}</p>` : ''}<p class="lims"><b>${U.limits}.</b> ${t.limits}</p></section>
  <section><h2>${U.s6}</h2>${quiz(t.check, 'check')}</section>
  <section><h2>${U.s7}</h2><p>${t.recap}${t.nextIdea ? ' ' + t.nextIdea : ''}</p><div class="foot">${i ? `<a class="btn" style="text-decoration:none;color:inherit;display:inline-flex;align-items:center" href="#${ORDER[i - 1]}">${U.prev}</a>` : `<span></span>`}${ORDER[i + 1] ? `<a class="btn main" href="#${ORDER[i + 1]}">${U.next}: ${TXT[ORDER[i + 1]].title}</a>` : `<a class="btn main" href="#home">${U.home}</a>`}</div><p class="lims" style="margin-top:32px">${U.safety}</p></section>`;
  const m = $('main');
  m.querySelectorAll('input[type=range]').forEach((e) => { let hold = false; e.addEventListener('pointerdown', () => { hold = true; base = { ...st }; }); e.addEventListener('change', () => { hold = false; }); e.addEventListener('input', () => set(e.dataset.k, +e.value, !hold)); });
  m.querySelectorAll('select').forEach((e) => e.addEventListener('change', () => set(e.dataset.k, CFG[id].ctl.find((q) => q[0] === e.dataset.k)[1][+e.value], true)));
  m.querySelectorAll('.tog input').forEach((e) => e.addEventListener('change', () => set(e.dataset.k, e.checked ? 'on' : 'off', true)));
  m.querySelectorAll('.seg:not(.cmp) button').forEach((e) => e.addEventListener('click', () => set(e.dataset.k, CFG[id].ctl.find((q) => q[0] === e.dataset.k)[1][+e.dataset.i], true)));
  m.querySelectorAll('.cmp button').forEach((e) => e.addEventListener('click', () => { showOld = e.dataset.o === '1'; changed = {}; sync(); $('.moved').textContent = showOld ? U.viewing : ''; refresh(); }));
  $('#reset').addEventListener('click', () => { st = { ...S0 }; base = null; showOld = false; changed = {}; sync(); $('.moved').textContent = U.moveMe; refresh(); });
  m.querySelectorAll('.opts').forEach((q) => q.addEventListener('click', (ev) => { const b = ev.target.closest('button'); if (!b || b.disabled) return; const z = t[q.dataset.q], ok = +b.dataset.i === z.i; q.querySelectorAll('button').forEach((x) => { x.disabled = true; if (+x.dataset.i === z.i) x.classList.add('y'); }); if (!ok) b.classList.add('n'); q.nextElementSibling.innerHTML = `<b>${ok ? U.right : U.wrong}</b> ${z.why}`; if (q.dataset.q === 'check' && ok) { checked[id] = 1; try { localStorage.setItem('sas-checked', JSON.stringify(checked)); } catch (e) { /* private mode */ } navHtml(); } }));
  fit(); sync(); vis = target(); table(); plot(); paint();
}
function openHome() {
  cur = null;
  $('main').innerHTML = `<div class="hero"><div><h1>${U.title}</h1><p class="lead">${U.lead}</p><a class="btn main" href="#p1">${U.start}</a></div><div><div class="fig">${svgShell(U.title)}</div><ol class="keys"></ol></div></div>
  <section><h2>${U.chapters}</h2><div class="toc">${U.groups.map(([g, c]) => `<div><h3>${g}</h3>${c.map((n) => ORDER.filter((q) => TXT[q].ch === n).map((q, i) => `<a href="#${q}">${n}. ${TXT[q].nav || TXT.ch[n]}<small>${TXT[q].title}</small></a>`).join('')).join('')}</div>`).join('')}</div></section>
  <section><p class="lims">${U.book}</p><p class="lims">${U.safety}</p></section>`;
  fit(); const s = { from: 'station', yard: 'R', bay: 'R' }, o = M.p2(s); changed = {}; scene('p2', s, o, { c: 1 }, $('.hero svg'));
}
const langMenu = () => `<select class="lang" aria-label="${U.lang}">${Object.entries(LANGS).map(([k, n]) => `<option value="${k}" lang="${k}"${k === lang ? ' selected' : ''}>${n}</option>`).join('')}</select>`;
function navHtml() {
  $('#lang').innerHTML = langMenu(); $('#pick').setAttribute('aria-label', U.menu);
  const at = cur || 'home';
  $('nav').setAttribute('aria-label', U.chapters); $('nav').innerHTML = langMenu() + `<a href="#home" ${at === 'home' ? 'aria-current="page"' : ''}>${U.home}</a>` + U.groups.map(([g, c]) => `<h2>${g}</h2>` + c.map((n) => { const ids = ORDER.filter((q) => TXT[q].ch === n); return ids.map((q, i) => `<a href="#${q}" ${at === q ? 'aria-current="page"' : ''}><b>${i ? '' : n}</b><span>${TXT[q].nav || TXT.ch[n]}</span>${checked[q] ? `<i role="img" aria-label="${U.done}">✓</i>` : ''}</a>`).join(''); }).join('')).join('');
  $('#pick').innerHTML = `<option value="home">${U.home}</option>` + ORDER.map((q) => `<option value="${q}">${TXT[q].ch}. ${TXT.ch[TXT[q].ch]}${prob(q)}</option>`).join(''); $('#pick').value = at;
}
function route() { const h = location.hash.slice(1); if (raf) { cancelAnimationFrame(raf); raf = 0; } if (ORDER.includes(h)) openProblem(h); else openHome(); navHtml(); scrollTo(0, 0); const a = $('nav [aria-current]'); if (a) { const n = $('nav'); if (a.offsetTop > n.scrollTop + n.clientHeight - 60 || a.offsetTop < n.scrollTop) n.scrollTop = a.offsetTop - 120; } document.title = (cur ? TXT[cur].title + ' | ' : '') + U.doc; }
const theme = () => { const a = document.documentElement.dataset.theme, d = a ? a === 'dark' : matchMedia('(prefers-color-scheme: dark)').matches; document.documentElement.dataset.t = d ? 'dark' : 'light'; document.body.classList.add('iso'); document.body.dataset.theme = d ? 'dark' : 'light'; };
new MutationObserver(theme).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
matchMedia('(prefers-color-scheme: dark)').addEventListener('change', theme);
theme();
$('#pick').addEventListener('change', (e) => { location.hash = e.target.value; });
addEventListener('hashchange', route);
function setLang(l, redraw) {
  lang = LANGS[l] ? l : 'en'; TXT = textFor(lang); U = TXT.ui; memo.clear(); document.documentElement.lang = U.html;
  if (!redraw) return;
  try { localStorage.setItem('sas-lang', lang); } catch (e) { /* private mode */ }
  const keep = cur && { ...st }, y = scrollY; route(); if (keep) { st = keep; sync(); vis = target(); table(); plot(); paint(); } scrollTo(0, y);
}
document.addEventListener('change', (e) => { if (e.target.matches('.lang')) { const inNav = e.target.closest('nav'); setLang(e.target.value, true); $(inNav ? 'nav .lang' : '#lang .lang').focus({ preventScroll: true }); } });
let rz = 0; addEventListener('resize', () => { clearTimeout(rz); rz = setTimeout(() => { fit(); if (cur) { plot(); paint(); } else openHome(); }, 120); });
const boot = (d) => { let l = d && d.lang; try { l = l || localStorage.getItem('sas-lang'); } catch (e) { /* private mode */ } setLang(l); if (d && d.id && ORDER.includes(d.id) && !location.hash) location.hash = d.id; route(); if (d && d.st && d.id === cur) { st = { ...st, ...d.st }; sync(); refresh(); } };
const hot = window.claude && window.claude.hot;
if (hot && hot.snapshot) hot.snapshot(() => ({ id: cur, st, lang }));
if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { if (cur) { paint(); } });
if (hot && hot.ready) hot.ready(boot); else boot(null);
