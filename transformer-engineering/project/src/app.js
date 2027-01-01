/* Page engine: controls, live figure, readouts, plot, worked steps, quizzes. */
const ORDER = ["core", "loss", "inrush", "reactance", "strands", "plate", "short", "surge", "insulation", "hot"];
const FN = { core: M.core, loss: M.coreLoss, inrush: M.inrush, reactance: M.reactance, strands: M.strands, plate: M.plate, short: M.shortCircuit, surge: M.surge, insulation: M.insulation, hot: M.hotSpot };
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const calm = matchMedia("(prefers-reduced-motion: reduce)");
const UI = T.ui, books = {}, state = {};
for (const id of ORDER) { books[id] = Object.fromEntries(I[id].map((i) => [i.key, i.book])); state[id] = { ...books[id] }; }

/* One plot per problem. x is a control swept over its range, unless xs is given. */
const kW = (v) => v / 1000;
const PLOTS = {
  core: { x: "over", xl: "Voltage above rated, %", yl: "Flux density, T", y: [1.3, 2.3], lines: [["under stress", (o) => o.Bstress]], marks: [["knee", 1.9], ["saturation", 2.03]] },
  loss: { x: "B", xl: "Design flux density, T", yl: "Loss, kW, and weight, t", lines: [["loss", (o) => kW(o.loss)], ["weight", (o) => kW(o.mass)]] },
  inrush: { cycles: 20, xl: "Cycle after switching on", yl: "Current peak, A", lines: [["one phase", (o, c) => o.peaks[c]], ["line", (o, c) => (o.peaks[c] * 2) / 3]], marks: [["rated peak", 194.9]] },
  reactance: { x: "gap", xl: "Gap between windings, mm", yl: "Leakage reactance, %", lines: [["reactance", (o) => o.X]] },
  strands: { x: "t", xl: "Strip thickness, mm", yl: "Loss, kW", lines: [["total", (o) => o.total], ["resistance", (o) => o.I2R], ["eddy + circulating", (o) => o.Peddy + o.Pcirc]] },
  plate: { x: "d", xl: "Distance between leads, mm", yl: "Current, A", lines: [["mild steel limit", (o) => o.Imax], ["your current", (o, x, i) => i.I]] },
  short: { x: "Z", xl: "Impedance, %", yl: "LV stress, MPa", lines: [["stress in a fault", (o) => o.lv / 1e6], ["buckles at", (o) => o.crit / 1e6]] },
  surge: { pos: true, xl: "Position, line end to neutral, %", yl: "Voltage, % of surge", y: [0, 100], lines: [["first instant", (o, x, i) => 100 * M.profile(o.alpha, !!i.grounded, 1 - x / 100)], ["settled", (o, x, i) => (i.grounded ? 100 - x : 100)]] },
  insulation: { x: "n", xl: "Number of barriers", yl: "kV/mm", lines: [["oil strength", (o) => o.strength], ["oil stress", (o) => o.Eoil]] },
  hot: { x: "peak", xl: "Hot spot in peak hours, °C", yl: "Life used per day, h", y: [0, 120], lines: [["life used", (o) => o.used]], marks: [["one normal day", 24]] },
};
const nice = (span, n) => { const s = span / n, p = 10 ** Math.floor(Math.log10(s)), m = s / p; return (m < 1.5 ? 1 : m < 3.5 ? 2 : m < 7.5 ? 5 : 10) * p; };
function plot(id) {
  const d = PLOTS[id], i = state[id], sp = I[id].find((s) => s.key === d.x), small = innerWidth < 560, W = small ? 390 : 640, H = 250, L = small ? 46 : 52, R = small ? 122 : 128, TOP = 16, B = 42;
  const x0 = d.cycles ? 1 : d.pos ? 0 : sp.min, x1 = d.cycles ? d.cycles : d.pos ? 100 : sp.max;
  const N = d.cycles ? d.cycles - 1 : id === "insulation" ? sp.max : 60, xs = Array.from({ length: N + 1 }, (_, k) => x0 + ((x1 - x0) * k) / N);
  const one = d.cycles ? M.inrush(i, d.cycles) : d.pos ? FN[id](i) : null;
  const val = (f, x, k) => d.cycles ? f(one, k) : d.pos ? f(one, x, i) : f(FN[id]({ ...i, [d.x]: x }), x, i);
  const data = d.lines.map(([, f]) => xs.map((x, k) => val(f, x, k)));
  let [y0, y1] = d.y ?? [0, Math.max(...data.flat(), ...(d.marks ?? []).map((m) => m[1])) * 1.08];
  const step = nice(y1 - y0, 4); if (!d.y) y1 = Math.ceil(y1 / step) * step;
  const X = (x) => L + ((x - x0) / (x1 - x0)) * (W - L - R), flat = (y) => Math.min(y1, Math.max(y0, y)), Y = (y) => H - B - ((y - y0) / (y1 - y0)) * (H - TOP - B);
  let s = "";
  for (let y = (Math.ceil(y0 / step - 1e-9) || 0) * step; y <= y1 + 1e-9; y += step) s += `<path class="grid" d="M${L} ${Y(y)}H${W - R}"/><text class="tick" x="${L - 7}" y="${Y(y) + 4}" text-anchor="end">${num(y, step < 0.1 ? 2 : step < 1 ? 1 : 0)}</text>`;
  const xs2 = nice(x1 - x0, small ? 4 : 6);
  for (let x = (Math.ceil(x0 / xs2 - 1e-9) || 0) * xs2; x <= x1 + 1e-9; x += xs2) s += `<text class="tick" x="${X(x)}" y="${H - B + 17}" text-anchor="middle">${num(x, xs2 < 0.1 ? 2 : xs2 < 1 ? 1 : 0)}</text>`;
  const ends = [];
  for (const [name, y] of d.marks ?? []) { s += `<path class="mark" d="M${L} ${Y(y)}H${W - R}"/>`; ends.push([Y(y), name, "m"]); }
  data.forEach((ys, k) => {
    const path = ys.map((y, j) => (j ? "L" : "M") + X(xs[j]).toFixed(1) + " " + Y(Math.min(y, y1 * 4)).toFixed(1)).join("");
    s += `<path class="line l${k}" clip-path="url(#clip-${id})" d="${path}"/>`; ends.push([Y(flat(ys[ys.length - 1])), d.lines[k][0], "l" + k]);
  });
  ends.sort((a, b) => a[0] - b[0]); let last = -99;
  for (const e of ends) { e[0] = Math.max(e[0], last + 16); last = e[0]; }
  const over = last - (H - B - 4); if (over > 0) for (const e of ends) e[0] -= over;
  for (const [y, name, c] of ends) s += `<text class="end ${c}" x="${W - R + 8}" y="${y + 4}">${name}</text>`;
  if (d.x) { const x = X(i[d.x]); s += `<path class="now" d="M${x} ${TOP}V${H - B}"/>` + d.lines.map(([, f], k) => { const y = val(f, i[d.x], 0); return y <= y1 * 1.0001 ? `<circle class="dot l${k}" cx="${x}" cy="${Y(y)}" r="4.5"/>` : ""; }).join(""); }
  s += `<text class="axis" x="${(L + W - R) / 2}" y="${H - 5}" text-anchor="middle">${d.xl}</text>`;
  return `<p class="yl">${d.yl}</p><svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${d.yl} against ${d.xl}"><clipPath id="clip-${id}"><path d="M${L - 3} ${TOP - 3}H${W - R + 3}V${H - B + 3}H${L - 3}Z"/></clipPath>${s}</svg>`;
}

const list = (a) => a.length < 2 ? a.join("") : a.slice(0, -1).join(", ") + " and " + a[a.length - 1];
const lower = (s) => /^(HV|LV)/.test(s) || /ΣATD/.test(s) ? s : s[0].toLowerCase() + s.slice(1);
function changeLine(id, o, b) {
  const c = T.problems[id], moved = I[id].filter((s) => state[id][s.key] !== books[id][s.key]);
  if (!moved.length) return UI.same;
  const head = moved.map((s) => { const n = lower(c.ins[s.key][0]); return s.opts ? `${n} ${UI.changed}` : `${n} ${state[id][s.key] > books[id][s.key] ? UI.up : UI.down}`; });
  const g = { up: [], down: [], same: [] };
  for (const [k, [name, f]] of Object.entries(c.outs)) g[f(o[k]) === f(b[k]) ? "same" : o[k] === null || o[k] < b[k] ? "down" : "up"].push(lower(name));
  const parts = [g.up.length && `${list(g.up)} <b>${UI.up}</b>`, g.down.length && `${list(g.down)} <b>${UI.down}</b>`].filter(Boolean);
  const h = list(head);
  return `${h[0].toUpperCase() + h.slice(1)}${parts.length ? ", so " + parts.join("; ") : ""}.${g.same.length ? ` <span class="quiet">${UI.unchanged}${list(g.same)}.</span>` : ""}`;
}

function draw(id) {
  const el = $("#" + id), i = state[id], c = T.problems[id], o = FN[id](i), b = FN[id](books[id]);
  $(".stage", el).innerHTML = drawFigure(FIG[id](i, o), c.alt);
  $(".change", el).innerHTML = changeLine(id, o, b);
  $(".say", el).textContent = c.say(i, o);
  for (const [k, [, f]] of Object.entries(c.outs)) {
    const cell = $(`[data-out="${k}"]`, el), now = f(o[k]), was = f(b[k]);
    $("strong", cell).textContent = now;
    $("small", cell).textContent = now === was ? "\u00a0" : `${UI.start.toLowerCase()} ${was}`;
  }
  $(".plot", el).innerHTML = plot(id);
  $(".steps", el).innerHTML = c.steps(i, o).map((s) => `<li>${s}</li>`).join("");
  for (const s of I[id]) {
    const text = c.ins[s.key][2](i[s.key]);
    if (s.opts) $$(`[name="${id}-${s.key}"]`, el).forEach((r) => (r.checked = r.value === String(i[s.key])));
    else { const r = $(`#${id}-${s.key}`); if (+r.value !== i[s.key]) r.value = i[s.key]; r.setAttribute("aria-valuetext", text); r.style.setProperty("--at", (100 * (i[s.key] - s.min)) / (s.max - s.min) + "%"); $(`output[for="${id}-${s.key}"]`).textContent = text; }
  }
}
let tween = 0;
function goTo(id, target) { // ease to a set of values, or jump under reduced motion
  cancelAnimationFrame(tween);
  const from = { ...state[id] }, t0 = performance.now(), nums = I[id].filter((s) => !s.opts);
  for (const s of I[id]) if (s.opts) state[id][s.key] = target[s.key];
  const tick = (t) => {
    const p = calm.matches ? 1 : Math.min(1, Math.max(0, (t - t0) / 420)), e = 1 - (1 - p) ** 3;
    for (const s of nums) state[id][s.key] = p === 1 ? target[s.key] : +(Math.round((from[s.key] + (target[s.key] - from[s.key]) * e) / s.step) * s.step).toPrecision(8);
    draw(id); if (p < 1) tween = requestAnimationFrame(tick);
  };
  tick(calm.matches ? t0 + 1000 : t0);
}

/* Options are rotated by a different step on each problem, so the right answer has no fixed place. */
const quiz = (name, q, opts, by) => `<fieldset class="quiz" data-quiz="${name}"><legend>${q}</legend>${opts.map((_, j) => (j + by) % opts.length).map((k) => `<button type="button" data-k="${k}">${opts[k]}</button>`).join("")}<p class="reply" aria-live="polite"></p></fieldset>`;
function control(id, s) {
  const [name, sym] = T.problems[id].ins[s.key], label = name + (sym ? ` <i>${sym.replace(/^([A-Z])([a-z0-9]+)$/, "$1<sub>$2</sub>").replace(/^t(p)$/, "t<sub>$1</sub>")}</i>` : "");
  if (s.opts) return `<fieldset class="ctl switch"><legend>${label}</legend><div>${s.opts.map((v) => `<label><input type="radio" name="${id}-${s.key}" data-key="${s.key}" value="${v}"><span>${T.problems[id].ins[s.key][2](v)}</span></label>`).join("")}</div></fieldset>`;
  return `<div class="ctl"><label for="${id}-${s.key}">${label}</label><output for="${id}-${s.key}"></output><input type="range" id="${id}-${s.key}" data-key="${s.key}" min="${s.min}" max="${s.max}" step="${s.step}" value="${s.book}"></div>`;
}
function build(id, n) {
  const c = T.problems[id], nx = ORDER[n + 1], pv = ORDER[n - 1];
  return `<article id="${id}" hidden><header><h2 tabindex="-1"><span>${n + 1}</span> ${c.title}</h2><p class="ref"><b>${UI[c.kind]}.</b> ${c.ref}.</p></header>
<p class="problem">${c.problem}</p>
<section class="ask"><h3>${UI.predict}</h3>${quiz("predict", c.q, c.opts, [0, 1, 0, 2, 0, 1, 2, 0, 1, 0][n])}</section>
<section><h3>${UI.interact}</h3>
<div class="bench"><div class="stage iso" data-theme="light"></div>
<div class="controls">${c.presets ? `<div class="presets"><span>${UI.presets}</span>${c.presets.map(([l], k) => `<button type="button" data-preset="${k}">${l}</button>`).join("")}</div>` : ""}${I[id].map((s) => control(id, s)).join("")}<button type="button" class="reset">${UI.reset}</button></div>
<div class="told"><p class="key">${c.dial}</p><p class="say"></p><p class="change"></p></div>
<div class="outs">${Object.entries(c.outs).map(([k, [name]]) => `<div data-out="${k}"><span>${name}</span><strong></strong><small></small></div>`).join("")}</div></div>
<div class="plot"></div></section>
<div class="two"><section class="theory"><h3>${UI.theory}</h3>${c.theory}</section>
<section><h3>${UI.work}</h3><ol class="steps"></ol><h4>${UI.limits}</h4><p class="limit">${c.limit}</p></section></div>
<section class="ask"><h3>${UI.check}</h3>${quiz("check", c.cq, c.copts, [1, 2, 0, 2, 1, 0, 2, 1, 0, 2][n])}</section>
<section><h3>${UI.recap}</h3><p class="problem recap">${c.recap}</p></section>
<nav class="turn" aria-label="Next problem">${pv ? `<a href="#${pv}">${UI.prev}: ${T.problems[pv].nav}</a>` : "<span></span>"}${nx ? `<a href="#${nx}">${UI.next}: ${T.problems[nx].nav}</a>` : `<a href="#core">${UI.first}</a>`}</nav></article>`;
}
$("#intro").textContent = T.intro; $("#source").innerHTML = T.source; $("#safety").textContent = T.safety;
$("#tabs").innerHTML = ORDER.map((id, n) => `<a href="#${id}"><span>${n + 1}</span> ${T.problems[id].nav}</a>`).join("");
$("main").innerHTML = ORDER.map(build).join("");

for (const id of ORDER) {
  const el = $("#" + id), c = T.problems[id];
  el.addEventListener("input", (e) => {
    const k = e.target.dataset.key; if (!k) return;
    cancelAnimationFrame(tween);
    const s = I[id].find((x) => x.key === k);
    state[id][k] = s.opts ? s.opts.find((v) => String(v) === e.target.value) : +e.target.value;
    draw(id);
  });
  el.addEventListener("click", (e) => {
    const b = e.target.closest("button"); if (!b) return;
    if (b.classList.contains("reset")) return goTo(id, books[id]);
    if (b.dataset.preset) return goTo(id, c.presets[b.dataset.preset][1]);
    const q = b.closest(".quiz"), k = +b.dataset.k, ask = q.dataset.quiz === "predict", ok = k === (ask ? c.a : c.ca);
    $$("button", q).forEach((x) => { x.classList.toggle("picked", x === b); x.setAttribute("aria-pressed", x === b); });
    q.dataset.ok = ok;
    $(".reply", q).textContent = (ok ? UI.right : UI.wrong) + (ask ? c.why : c.cwhy[k]);
  });
}
function show(focus) {
  const id = ORDER.includes(location.hash.slice(1)) ? location.hash.slice(1) : ORDER[0];
  cancelAnimationFrame(tween);
  for (const x of ORDER) $("#" + x).hidden = x !== id;
  $$("#tabs a").forEach((a) => (a.hash === "#" + id ? a.setAttribute("aria-current", "page") : a.removeAttribute("aria-current")));
  draw(id);
  const tab = $("#tabs [aria-current]"); $("#tabs").scrollLeft = tab.offsetLeft - 20;
  if (focus) { $("#" + id).scrollIntoView(); $("#" + id + " h2").focus({ preventScroll: true }); }
}
addEventListener("hashchange", () => show(true));
let width = innerWidth;
addEventListener("resize", () => { if (innerWidth !== width) { width = innerWidth; draw($("article:not([hidden])").id); } });
show(false);
