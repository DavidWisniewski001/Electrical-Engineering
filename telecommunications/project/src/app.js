// Builds the page from CONTROLS, the model M, the drawings FIG and the words in S.
const PLOTS = {
  levels: [{ x: "lx", y: (o) => o.mw }], loop: [{ x: "kft", y: (o) => o.loss, limit: () => 8 }, { x: "kft", y: (o) => o.mA, limit: () => 20 }],
  trunks: [{ x: "calls", y: (o) => o.b * 100, limit: (i) => i.target * 100 }], frame: [{ x: "slots", y: (o) => o.bps / 1e6 }], slips: [{ x: "days", y: (o) => o.slipped, n: 200 }],
  echo: [{ x: "miles", y: (o) => o.need, limit: (i) => i.loss, n: 120 }], microwave: [{ x: "miles", y: (o) => o.margin, limit: () => 40 }, { x: "miles", y: (o) => o.tower, limit: () => 300 }],
  fiber: [{ x: "km", y: (o) => o.rx, limit: (i, o) => o.sens }, { x: "width", y: (o) => o.reach }], voip: [{ x: "frames", y: (o) => o.rate, limit: (i) => (i.line <= 256 ? +i.line : null) }, { x: "frames", y: (o) => o.sum, limit: () => 150 }],
  cells: [{ x: "n", y: (o) => o.ci, limit: () => 18 }, { x: "n", y: (o) => o.erlPerSqMi }],
};
const el = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html !== undefined) e.innerHTML = html; return e; };
const digits = (c) => (String(c.step).split(".")[1] || "").length;
const showValue = (c, w, value) => (c.options ? w.opts[value] : `${f(value, digits(c))}${w.unit ? " " + w.unit : ""}`);
const showOut = ([key, , unit, d, by = 1], o) => (o[key] === null ? S.ui.none : `${f(o[key] * by, d)}${unit ? (unit === "%" ? "%" : " " + unit) : ""}`);

function plotSvg(id, k, input, out) {
  const spec = PLOTS[id][k], words = S.p[id].plots[k], c = CONTROLS[id].find((x) => x.key === spec.x), book = defaults(id), narrow = innerWidth < 600;
  const W = narrow ? 340 : 480, H = 250, L = 52, R = 14, T = 16, B = 46;
  const xs = c.options ? c.options.map((x) => x[0]) : Array.from({ length: Math.min(spec.n ?? 80, Math.round((c.max - c.min) / c.step)) + 1 }, (_, i, n = Math.min(spec.n ?? 80, Math.round((c.max - c.min) / c.step))) => c.min + ((c.max - c.min) * i) / n);
  const value = (from, x) => spec.y(M[id]({ ...from, [spec.x]: x })), pts = xs.map((x) => [+x, value(input, x)]), bookY = value(book, book[spec.x]), y0 = spec.y(out), limit = spec.limit?.(input, out) ?? null;
  const all = [...pts.map((p) => p[1]), y0, bookY, ...(limit === null ? [] : [limit])].filter((y) => y !== null); let lo = Math.min(...all), hi = Math.max(...all); if (lo > 0) lo = 0; if (hi < 0) hi = 0; if (hi - lo < 1e-9) hi = lo + 1;
  const step = (() => { const raw = (hi - lo) / 4, p = 10 ** Math.floor(Math.log10(raw)); return [1, 2, 5, 10].map((m) => m * p).find((s) => s >= raw); })(); lo = Math.floor(lo / step + 1e-9) * step; hi = Math.ceil(hi / step - 1e-9) * step;
  const x0 = +xs[0], x1 = +xs.at(-1), X = (x) => L + ((x - x0) / (x1 - x0)) * (W - L - R), Y = (y) => H - B - ((y - lo) / (hi - lo)) * (H - T - B), dy = Math.max(0, -Math.floor(Math.log10(step) + 1e-9));
  const xt = (() => { if (c.options) return xs.map(Number); const raw = (x1 - x0) / 5, p = 10 ** Math.floor(Math.log10(raw)), s = [1, 2, 5, 10].map((m) => m * p).find((q) => q >= raw), r = []; for (let x = Math.ceil(x0 / s - 1e-9) * s; x <= x1 + 1e-9; x += s) r.push(+x.toFixed(6)); return r; })();
  let s = ""; for (let y = lo; y <= hi + step / 2; y += step) s += `<line class="grid" x1="${L}" x2="${W - R}" y1="${Y(y)}" y2="${Y(y)}"/><text x="${L - 7}" y="${Y(y) + 4}" text-anchor="end">${f(y, dy)}</text>`;
  xt.forEach((x) => (s += `<text x="${X(x)}" y="${H - B + 18}" text-anchor="middle">${f(x, x1 - x0 < 5 ? 1 : 0)}</text>`));
  if (limit !== null) s += `<line class="limit" x1="${L}" x2="${W - R}" y1="${Y(limit)}" y2="${Y(limit)}"/><text class="limit-text" x="${W - R}" y="${Y(limit) - 5}" text-anchor="end">${S.ui.limit}</text>`;
  if (c.options) s += pts.map(([x, y]) => `<circle class="opt" cx="${X(x)}" cy="${Y(y)}" r="4"/>`).join("");
  else { let d = "", pen = false; for (const [x, y] of pts) { if (y === null) { pen = false; continue; } d += `${pen ? "L" : "M"}${X(x).toFixed(1)} ${Y(y).toFixed(1)}`; pen = true; } s += `<path class="curve" d="${d}"/>`; }
  if (bookY !== null) s += `<circle class="book" cx="${X(book[spec.x])}" cy="${Y(bookY)}" r="7"/>`;
  if (y0 !== null) s += `<circle class="you" cx="${X(+input[spec.x])}" cy="${Y(y0)}" r="4.5"/>`;
  return `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${words.title}">${s}<text class="axis" x="${(L + W - R) / 2}" y="${H - 6}" text-anchor="middle">${words.x}</text></svg>`;
}

function question(words, name, after) {
  const box = el("fieldset", "quiz"), fb = el("p", "feedback"); fb.setAttribute("role", "status"); box.append(el("legend", "", words.q));
  words.opts.forEach((o, k) => { const l = el("label", "", `<input type="radio" name="${name}"><span>${o}</span>`); l.firstChild.addEventListener("change", () => { const ok = k === words.right; fb.className = `feedback ${ok ? "yes" : "no"}`; fb.innerHTML = `<b>${ok ? S.ui.right : S.ui.wrong}</b> ${Array.isArray(words.why) ? words.why[k] : words.why}${after ? " " + after : ""}`; }); box.append(l); });
  box.append(fb); return box;
}

function problem(id) {
  const w = S.p[id], root = document.getElementById(id), book = defaults(id), bookOut = M[id](book), state = { ...book }, ids = Object.keys(CONTROLS); let last = null;
  root.append(el("h2", "", w.title), el("p", "lead", w.problem), el("p", "ref", `<b>${S.ui.source}.</b> ${w.ref}`));
  root.append(el("h3", "", S.ui.predict), question(w.predict, `${id}-p`, S.ui.guess));
  const lab = el("div", "lab"), fig = el("div", "fig iso"), panel = el("div", "panel"); fig.dataset.theme = "light"; lab.append(fig, panel);
  const art = el("div", "art"), status = el("p", "status"), change = el("div", "change"); change.setAttribute("aria-live", "polite"); fig.append(art); if (w.legend) fig.append(el("p", "legend", w.legend.map(([c, t]) => `<span><i class="${c}"></i>${t}</span>`).join(""))); fig.append(el("p", "note drawn", w.drawn), status, change);
  panel.append(el("h3", "", S.ui.controls)); const sync = [];
  for (const c of CONTROLS[id]) {
    const cw = w.controls[c.key], row = el("div", "control"), uid = `${id}-${c.key}`, set = (value) => { const was = state[c.key], before = M[id](state); state[c.key] = value; if (was !== value) last = { c, cw, was, before, value }; draw(); };
    const label = el("label", "", `<span>${cw.name}${cw.sym ? ` <i>${cw.sym}</i>` : ""}</span>`); label.htmlFor = uid;
    if (c.options) { const s = el("select"); s.id = uid; c.options.forEach(([o], k) => s.add(new Option(cw.opts[o], k))); s.addEventListener("change", () => set(c.options[s.value][0])); row.append(label, s); sync.push(() => (s.value = c.options.findIndex(([o]) => o === state[c.key]))); }
    else { const s = el("input"), out = el("output"); Object.assign(s, { type: "range", id: uid, min: c.min, max: c.max, step: c.step }); s.addEventListener("input", () => set(+s.value)); label.append(out); row.append(label, s); sync.push(() => { s.value = state[c.key]; out.textContent = showValue(c, cw, state[c.key]); s.setAttribute("aria-valuetext", out.textContent); }); }
    panel.append(row);
  }
  const buttons = el("div", "buttons"), button = (text, fn, cls) => { const b = el("button", cls, text); b.type = "button"; b.addEventListener("click", fn); buttons.append(b); };
  for (const [name, values] of w.presets ?? []) button(name, () => { Object.assign(state, values); last = null; draw(); });
  button(S.ui.reset, () => { Object.assign(state, book); last = null; draw(); }, "reset"); panel.append(buttons); root.append(lab);
  const table = el("table", "results"); root.append(table);
  const plots = el("div", "plots"), figs = w.plots.map((p) => { const box = el("figure"), holder = el("div"); box.append(el("figcaption", "", `<b>${p.title}</b><span>${p.y}</span>`), holder); if (p.note) box.append(el("p", "note", p.note)); plots.append(box); return holder; });
  const theory = el("div", "theory"), text = el("div"), eqs = el("div", "eqs", w.eqs.map((e) => `<p>${e}</p>`).join("")), dl = el("dl", "", w.symbols.map(([a, b]) => `<div><dt>${a}</dt><dd>${b}</dd></div>`).join(""));
  text.append(el("h3", "", S.ui.theory), ...w.theory.map((p) => el("p", "", p))); const side = el("div"); side.append(eqs, el("h4", "", S.ui.symbols), dl); theory.append(text, side); root.append(theory);
  const steps = el("ol", "steps"); root.append(el("h3", "", S.ui.work), steps, el("h3", "", S.ui.graph), el("p", "note", S.ui.marks), plots, el("h3", "", S.ui.check), question(w.check, `${id}-c`));
  if (w.differs) root.append(el("h3", "", S.ui.differs), el("p", "", w.differs));
  const nx = ids[ids.indexOf(id) + 1]; root.append(el("h3", "", S.ui.recap), el("p", "recap", `${w.recap} ${w.next}`));

  if (nx) root.append(el("p", "", `<a href="#${nx}">${S.ui.next}: ${S.p[nx].title}</a>`));

  function draw() {
    const o = M[id](state); sync.forEach((s) => s());
    art.innerHTML = FIG[id](state, o, bookOut, w.tags(state, o)); status.textContent = w.status(state, o);
    const isBook = CONTROLS[id].every((c) => state[c.key] === book[c.key]);
    if (last && !isBook) {
      const rows = { up: [], down: [], same: [] }; for (const r of w.outputs) { const a = last.before[r[0]], b = o[r[0]]; rows[showOut(r, last.before) === showOut(r, o) ? "same" : (b ?? Infinity) > (a ?? Infinity) ? "up" : "down"].push(r[1][0].toLowerCase() + r[1].slice(1)); }
      change.innerHTML = `<p><b>${S.ui.moved(last.cw.name, showValue(last.c, last.cw, last.was), showValue(last.c, last.cw, last.value))}</b></p>` + Object.entries(rows).filter(([, l]) => l.length).map(([k, l]) => `<p>${S.ui[k]}: ${l.join(", ")}.</p>`).join("");
    } else change.innerHTML = isBook ? `<p>${S.ui.start}</p>` : "";
    table.innerHTML = `<thead><tr><th>${S.ui.output}</th><th>${S.ui.now}</th><th>${S.ui.book}</th></tr></thead><tbody>${w.outputs.map((r) => `<tr><th scope="row">${r[1]}</th><td>${showOut(r, o)}</td><td>${showOut(r, bookOut)}</td></tr>`).join("")}</tbody>`;
    steps.innerHTML = w.work(state, o).map(([a, b]) => `<li><span>${a}</span><span>${b}</span></li>`).join("");
    figs.forEach((h, k) => (h.innerHTML = plotSvg(id, k, state, o)));
  }
  draw(); return draw;
}
const redraw = Object.keys(CONTROLS).map(problem);
let narrow = innerWidth < 600; addEventListener("resize", () => { if (narrow !== innerWidth < 600) { narrow = !narrow; redraw.forEach((d) => d()); } });
const links = [...document.querySelectorAll(".tabs a")], bar = document.querySelector(".tabs");
const spy = new IntersectionObserver((entries) => entries.forEach((e) => { const a = links.find((x) => x.hash === `#${e.target.id}`); if (!e.isIntersecting) return a.removeAttribute("aria-current"); a.setAttribute("aria-current", "true"); bar.scrollLeft = a.offsetLeft - bar.clientWidth / 2 + a.offsetWidth / 2; }), { rootMargin: "-20% 0px -75% 0px" }); Object.keys(CONTROLS).forEach((id) => spy.observe(document.getElementById(id)));
