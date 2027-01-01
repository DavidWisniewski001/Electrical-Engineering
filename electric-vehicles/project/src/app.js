import { S, ORDER, fmt } from "./strings.js";
import { P, bookState } from "./problems.js";

const el = (tag, attrs = {}, html) => {
  const e = document.createElement(tag);
  for (const [key, val] of Object.entries(attrs)) if (val !== undefined && val !== null && val !== false) e.setAttribute(key, val === true ? "" : val);
  if (html !== undefined) e.innerHTML = html;
  return e;
};
const still = matchMedia("(prefers-reduced-motion: reduce)");
const plain = (h) => h.replace(/<[^>]+>/g, "");
const main = document.querySelector("main");
document.title = S.title;

// ------------------------------------------------------------------ page frame
document.querySelector("header").append(el("h1", {}, S.title), ...S.intro.map((t) => el("p", {}, t)), el("p", { class: "source" }, S.source));
const list = document.querySelector("#contents");
list.setAttribute("aria-label", S.contents);
list.append(el("ol", {}, ORDER.map((id) => `<li><a href="#${id}">${S[id].title}</a></li>`).join("")));

// ------------------------------------------------------------------------ plots
function ticksFor(a, b, want = 5) {
  const raw = (b - a) / want, mag = 10 ** Math.floor(Math.log10(raw)), step = [1, 2, 5, 10].map((k) => k * mag).find((k) => k >= raw);
  const first = Math.ceil(a / step - 1e-9), count = Math.min(20, Math.floor(b / step + 1e-6) - first + 1);
  const out = Array.from({ length: Math.max(0, count) || 0 }, (_, i) => +((first + i) * step).toFixed(10));
  return { out, digits: Math.max(0, -Math.floor(Math.log10(step) + 1e-9)) };
}
function plotSvg(d, labels, label) {
  const W = 640, H = 300, L = 62, R = d.series.some((q) => q.label && q.at === undefined) ? 150 : 16, T = 16, B = 56;
  const all = [...d.series.flatMap((s) => s.pts.map((p) => p[1])), ...(d.high === undefined ? [] : [d.high])];
  let [y0, y1] = d.y ?? [d.zero ? 0 : Math.min(...all), Math.max(...all)];
  if (!d.y) { const pad = d.near ? Math.max(0.5, (y1 - y0) * 0.6) : 0; y0 -= pad; y1 += d.near ? pad : (y1 - y0) * 0.08 || 1; }
  const [x0, x1] = d.x, X = (v) => L + ((v - x0) / (x1 - x0)) * (W - L - R), Y = (v) => H - B - ((Math.min(y1, Math.max(y0, v)) - y0) / (y1 - y0)) * (H - B - T);
  const tx = ticksFor(x0, x1, d.whole ? Math.min(8, x1) : 5), ty = ticksFor(y0, y1, 4);
  if (d.whole) { tx.out = tx.out.filter(Number.isInteger); tx.digits = 0; }
  let s = ty.out.map((t) => `<path class="grid" d="M${L} ${Y(t).toFixed(1)}H${W - R}"/><text x="${L - 8}" y="${(Y(t) + 5).toFixed(1)}" text-anchor="end">${fmt(t, ty.digits)}</text>`).join("");
  s += `<path class="axis" d="M${L} ${H - B}H${W - R}"/>` + tx.out.map((t) => `<text x="${X(t).toFixed(1)}" y="${H - B + 22}" text-anchor="middle">${fmt(t, tx.digits)}</text>`).join("");
  const ends = [];
  for (const q of d.series) {
    if (!q.pts.length) continue;
    s += `<path class="curve${q.quiet ? " quiet" : ""}" d="${q.pts.map(([a, b], i) => `${i ? "L" : "M"}${X(a).toFixed(1)} ${Y(b).toFixed(1)}`).join("")}"/>`;
    if (q.label && q.at !== undefined) { const p = q.pts[Math.round(q.at * (q.pts.length - 1))]; s += `<text class="tag${q.quiet ? " quiet" : ""}" x="${(X(p[0]) + (q.quiet ? 14 : 4)).toFixed(1)}" y="${(Y(p[1]) - 9).toFixed(1)}">${plain(q.label)}</text>`; }
    else if (q.label) { const p = q.pts[q.pts.length - 1]; ends.push({ q, x: X(p[0]) + 7, y: Y(p[1]) + 5 }); }
  }
  ends.sort((a, b) => a.y - b.y).forEach((e, i) => { if (i && e.y - ends[i - 1].y < 26) e.y = ends[i - 1].y + 26; });
  const over = ends.length ? Math.max(0, ends[ends.length - 1].y - (H - B + 2)) : 0;
  for (const e of ends) s += `<text class="tag${e.q.quiet ? " quiet" : ""}" x="${e.x.toFixed(1)}" y="${(e.y - over).toFixed(1)}">${plain(e.q.label)}</text>`;
  if (d.book) s += `<circle class="was" cx="${X(d.book[0]).toFixed(1)}" cy="${Y(d.book[1]).toFixed(1)}" r="5.5"/>`;
  if (d.now) s += `<circle class="is" cx="${X(d.now[0]).toFixed(1)}" cy="${Y(d.now[1]).toFixed(1)}" r="5.5"/>`;
  s += `<text class="axis-name" x="${(L + W - R) / 2}" y="${H - 8}" text-anchor="middle">${labels.x}</text>`;
  return `<p class="plot-y">${labels.y}</p><svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${label}">${s}</svg>`;
}

// --------------------------------------------------------------------- choices
function quiz(box, item, id, kind) {
  const f = el("fieldset"), say = el("p", { class: "answer", role: "status" });
  f.append(el("legend", {}, item.q));
  item.a.forEach((text, i) => {
    const key = `${id}-${kind}-${i}`, row = el("label", { for: key });
    const r = el("input", { type: "radio", name: `${id}-${kind}`, id: key, value: i });
    r.addEventListener("change", () => {
      say.innerHTML = `<strong>${i === item.ok ? S.ui.right : S.ui.wrong}</strong> ${item.why}`;
      f.querySelectorAll("label").forEach((l, j) => { l.dataset.mark = j === item.ok ? "right" : j === i ? "wrong" : ""; });
    });
    row.append(r, el("span", {}, text)); f.append(row);
  });
  box.append(f, say);
}

// -------------------------------------------------------------------- problems
ORDER.forEach((id, index) => {
  const T = S[id], D = P[id], book = bookState(id), state = { ...book };
  const bookOut = D.solve(book), bookView = D.view(book, bookOut), bookPlot = D.plot(book, bookOut, T);
  const outName = (key) => T.outputs[D.alias?.[key] ?? key];
  const sec = el("section", { id, "aria-labelledby": `${id}-h` });
  sec.append(el("h2", { id: `${id}-h` }, T.title), ...T.story.map((t) => el("p", {}, t)), el("p", { class: "ref" }, `${S.ui.where}: ${T.ref}`));
  const ask = el("div", { class: "ask" }); ask.append(el("h3", {}, S.ui.predict)); quiz(ask, T.ask, id, "ask"); sec.append(ask);

  const lab = el("div", { class: "lab" }), fig = el("figure", { class: "iso", "data-theme": "light" }), art = el("div", { class: "art" });
  fig.append(art, el("figcaption", {}, T.legend));
  const side = el("div", { class: "side" }); side.append(el("h3", {}, S.ui.controls));
  const fields = {};
  for (const [key, d] of Object.entries(D.inputs)) {
    const [name, sym] = T.inputs[key], fid = `${id}-${key}`, row = el("div", { class: "field" });
    if (Array.isArray(d[1])) {
      const pick = el("select", { id: fid }, d[1].map((o) => `<option value="${o}">${T.options[o]}</option>`).join(""));
      pick.value = d[0];
      pick.addEventListener("change", () => { state[key] = pick.value; update(); });
      row.append(el("label", { for: fid }, name), pick); fields[key] = { set: (val) => { pick.value = val; } };
    } else {
      const [min, max, step, val, digits, unit] = d;
      const r = el("input", { id: fid, type: "range", min, max, step, value: val }), out = el("output", { for: fid });
      const show = () => { const t = `${fmt(state[key], digits)}${unit === "%" || unit === "°" ? unit : unit ? " " + unit : ""}`; out.textContent = t; r.setAttribute("aria-valuetext", t); };
      r.addEventListener("input", () => { state[key] = Number(r.value); show(); update(); });
      row.append(el("label", { for: fid }, sym ? `${name}, ${sym}` : name), out, r); fields[key] = { set: (v2) => { r.value = v2; state[key] = v2; show(); } }; show();
    }
    side.append(row);
  }
  const reset = el("button", { type: "button" }, S.ui.reset);
  reset.addEventListener("click", () => { for (const [key, val] of Object.entries(book)) { state[key] = val; fields[key].set(val); } update(); });
  side.append(reset);
  const alert = el("p", { class: "limit", role: "status" });
  const table = el("table"), tbody = el("tbody");
  table.append(el("thead", {}, `<tr><th scope="col">${S.ui.quantity}</th><th scope="col">${S.ui.now}</th><th scope="col">${S.ui.book}</th></tr>`), tbody);
  const cell = (o, key) => {
    const [dg, unit] = D.outputs[key], val = o[key];
    if (key === "failed") return val ? fmt(val) : T.never;
    if (val === null || val === undefined || !Number.isFinite(val) || o.ok === false) return S.ui.none;
    return `${fmt(val, dg)}${unit === "%" || unit === "°" ? unit : unit ? " " + unit : ""}`;
  };
  const cells = {};
  for (const key of Object.keys(D.outputs)) {
    const tr = el("tr"); cells[key] = el("td"); tr.append(el("th", { scope: "row" }, outName(key)), cells[key], el("td", {}, cell(bookOut, key))); tbody.append(tr);
  }
  const story = el("p", { class: "change", "aria-live": "polite" });
  lab.append(fig, side); sec.append(lab, alert, story);
  const data = el("div", { class: "data" }), plot = el("div", { class: "plot" }); data.append(table, plot); sec.append(data);

  sec.append(el("h3", {}, S.ui.theory), ...T.theory.map((t) => (t.startsWith("<p") ? el("div", {}, t).firstElementChild : el("p", {}, t))));
  const steps = el("ol", { class: "steps" }); sec.append(el("h3", {}, S.ui.steps), steps, el("p", { class: "note" }, T.note));
  const check = el("div", { class: "ask" }); check.append(el("h3", {}, S.ui.check)); quiz(check, T.check, id, "check"); sec.append(check);
  const next = ORDER[index + 1];
  sec.append(el("p", { class: "next" }, next ? `${S.ui.next}: <a href="#${next}">${S[next].title}</a>` : `<a href="#contents">${S.ui.top}</a>`));
  main.append(sec);

  let shown = { ...bookView }, from = shown, target = shown, t0 = 0, frame = 0, seen = false, phase = 0, last = 0;
  const words = { labels: T.parts, label: T.figure };
  const paint = () => { art.innerHTML = D.draw({ ...shown, ...(D.ghost ? D.ghost(state) : {}) }, bookView, words, phase); };
  const spins = () => D.spokes && seen && !still.matches && shown.spin > 0.5;
  const tick = (now) => {
    const dt = last ? Math.min(0.05, (now - last) / 1000) : 0; last = now;
    const q = still.matches ? 1 : Math.min(1, (now - t0) / 320), e = 1 - (1 - q) ** 3;
    if (shown !== target) {
      shown = q >= 1 ? target : Object.fromEntries(Object.entries(target).map(([key, val]) => [key, typeof val === "number" && !D.snap?.includes(key) ? from[key] + (val - from[key]) * e : val]));
      paint();
    }
    if (spins()) { phase -= (shown.spin / 20) * dt; art.querySelector(".ev-spin")?.setAttribute("d", D.spokes(phase)); }
    frame = shown !== target || spins() ? requestAnimationFrame(tick) : 0;
    if (!frame) last = 0;
  };
  const wake = () => { if (!frame) frame = requestAnimationFrame(tick); };
  new IntersectionObserver((es) => { seen = es[es.length - 1].isIntersecting; if (seen) wake(); }).observe(art);

  function changes(o) {
    const moved = Object.keys(book).filter((key) => state[key] !== book[key]);
    if (!moved.length) return S.ui.unchangedAll;
    const low = (t) => (/^[A-Z][a-z]/.test(t) ? t[0].toLowerCase() + t.slice(1) : t);
    const parts = moved.map((key) => Array.isArray(D.inputs[key][1]) ? S.change.other(low(T.inputs[key][0])) : `${low(T.inputs[key][0])} is ${state[key] > book[key] ? S.change.up : S.change.down}`);
    if (o.ok === false) return S.change.with(parts);
    const up = [], down = [], same = [];
    for (const key of Object.keys(D.outputs)) {
      const a = o[key], b = bookOut[key], nm = low(outName(key));
      if (key === "failed" || !Number.isFinite(a) || !Number.isFinite(b)) continue;
      cell(o, key) === cell(bookOut, key) ? same.push(nm) : a > b ? up.push(nm) : down.push(nm);
    }
    return `${S.change.with(parts)} ${S.change.res(up, down, same)}`;
  }
  function update() {
    const o = D.solve(state);
    for (const key of Object.keys(D.outputs)) {
      const same = cell(o, key) === cell(bookOut, key);
      cells[key].textContent = cell(o, key); cells[key].dataset.changed = same ? "" : "yes";
    }
    alert.textContent = D.alert ? D.alert(state, o, T) : ""; alert.hidden = !alert.textContent;
    story.textContent = changes(o);
    steps.innerHTML = T.steps(state, o).map((t) => `<li>${t}</li>`).join("");
    const d = D.plot(state, o, T), moved = Object.keys(book).some((key) => state[key] !== book[key]);
    const [ox, oy] = bookPlot.now ?? [0, 0];
    if (moved && ox >= d.x[0] && ox <= d.x[1]) { d.book = [ox, oy]; if (!d.y) d.high = oy; }
    plot.innerHTML = plotSvg(d, T.plot, `${plain(T.plot.y)}, ${plain(T.plot.x)}`) + (d.book ? `<p class="was-note">${S.ui.was}</p>` : "");
    from = shown; target = D.view(state, o); t0 = performance.now(); wake();
  }
  paint(); update();
});

const end = el("section", { id: "recap" });
end.append(el("h2", {}, S.recapTitle), ...S.recap.map((t) => el("p", {}, t)), el("p", { class: "ref" }, S.notCovered));
main.append(end);
