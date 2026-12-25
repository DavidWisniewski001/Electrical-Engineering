import { textFor, LANGS } from "./lang/index.mjs";
import { PROBLEMS, bookOf, LIMITS } from "./problems.mjs";
import * as M from "./model.mjs";
import { inverter, table, recorder, bridge, toTable, crossbar } from "./figs.mjs";
let T, U, K, gen = 0; // texts of the chosen language; gen goes up each time the page is drawn again
const KEPT = {}, TRIALS = [[], [], [], []]; // the reader's values survive a change of language
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const calm = matchMedia("(prefers-reduced-motion: reduce)"), dec = (s) => (T.comma ? String(s).replace(".", ",") : String(s));
const fmt = (x, d) => dec((Math.abs(x) < 0.5 * 10 ** -d ? 0 : x).toFixed(d).replace("-", "−"));
const low = (s) => (/^[A-Z][A-Z]/.test(s) ? s : s[0].toLowerCase() + s.slice(1));
const nb = (s) => s.replace(/(\d) (?=(?:VAR|VA|V|A|A²|Hz|kHz|mH|µs|mA|Ω|W|Nm|Wb|ms)(?![a-zA-Z0-9]))/g, "$1\u00a0");
const nice = (lo, hi, n) => { const raw = (hi - lo) / n, m = 10 ** Math.floor(Math.log10(raw)), st = [1, 2, 2.5, 5, 10].map((q) => q * m).find((q) => q >= raw - 1e-12); const out = []; for (let v = Math.ceil(lo / st - 1e-9) * st; v <= hi + 1e-9; v += st) out.push(+v.toPrecision(10)); return out; };

const word = (s) => T.fig[s] || s; // engraved on the machines

/* one curve against one variable; dot = now, grey = pinned case, rings = values printed in the book */
function chart(box, { x, y, y2, now, pin, stated = [], xl, yl, pick }) {
  const w = Math.max(220, box.clientWidth), h = 178, l = 50, r = 12, t = 12, b = 38, x0 = x[0], x1 = x[x.length - 1];
  const all = [...y, ...(y2 || []), now[1], ...stated.map((q) => q[1])].filter(Number.isFinite), min = Math.min(0, ...all), top = Math.max(...all), max = top - min < 1e-9 ? min + 1 : top, pad = (max - min) * 0.06, ys = nice(min < 0 ? min - pad : 0, max + pad, 4);
  const lo = min < 0 ? min - pad : 0, hi = max + pad, X = (v) => l + ((v - x0) / (x1 - x0)) * (w - l - r), Y = (v) => t + (1 - (v - lo) / (hi - lo)) * (h - t - b);
  const path = (a) => a.map((v, i) => (Number.isFinite(v) ? `${i && Number.isFinite(a[i - 1]) ? "L" : "M"}${X(x[i]).toFixed(1)} ${Y(v).toFixed(1)}` : "")).join("");
  box.innerHTML = `<svg viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" role="img" aria-label="${yl}. ${xl}">` + ys.map((v) => `<line class="grid${v === 0 && min < 0 ? " zero" : ""}" x1="${l}" x2="${w - r}" y1="${Y(v)}" y2="${Y(v)}"/><text x="${l - 7}" y="${Y(v) + 4}" text-anchor="end">${dec(v).replace("-", "−")}</text>`).join("") + nice(x0, x1, w < 330 ? 3 : 5).map((v) => `<line class="grid" x1="${X(v)}" x2="${X(v)}" y1="${h - b}" y2="${h - b + 4}"/><text x="${X(v)}" y="${h - b + 18}" text-anchor="middle">${dec(v).replace("-", "−")}</text>`).join("") + `<text x="${(l + w - r) / 2}" y="${h - 3}" text-anchor="middle">${xl}</text>` + (y2 ? `<path class="curve old" d="${path(y2)}"/>` : "") + `<path class="curve" d="${path(y)}"/>` + stated.map((q) => `<circle class="stated" cx="${X(q[0])}" cy="${Y(q[1])}" r="4.5"/>`).join("") + (pin ? `<circle class="oldpt" cx="${X(pin[0])}" cy="${Y(pin[1])}" r="4.5"/>` : "") + `<circle class="now" cx="${X(now[0])}" cy="${Y(now[1])}" r="6"/></svg>`;
  box.onclick = (e) => { const q = box.getBoundingClientRect(); pick(x0 + ((e.clientX - q.left - l) / (w - l - r)) * (x1 - x0)); };
}
function hexagon(box, r) {
  const m = r.q.index, R = 78, c = 100, tip = (j) => { const v = M.vectorOf(j, 1.5); return [c + v[0] * R, c - v[1] * R, v]; };
  let g = `<path class="grid" d="M${[1, 2, 3, 4, 5, 6].map((j) => tip(j).slice(0, 2).join(" ")).join("L")}Z"/>`;
  for (let j = 1; j < 7; j++) { const [x, y, v] = tip(j), on = j === m; g += `<line class="${on ? "vec on" : "vec"}" x1="${c}" y1="${c}" x2="${x}" y2="${y}"/><circle class="${on ? "tip on" : "tip"}" cx="${x}" cy="${y}" r="${on ? 5 : 3}"/><text x="${c + v[0] * (R + 15)}" y="${c - v[1] * (R + 13) + 4}" text-anchor="middle">V${j}</text>`; }
  const z = m === 0 || m === 7; g += `<circle class="${z ? "tip on" : "tip"}" cx="${c}" cy="${c}" r="${z ? 6 : 4}"/><text x="${c + 8}" y="${c + 20}">${z ? `V${m}` : "V0 V7"}</text>`;
  box.innerHTML = `<svg viewBox="-10 0 220 200" role="img" aria-label="${T.problems.p1.hex}">${g}</svg>`;
}
const bars = (g, best) => { const mx = Math.max(...g.map((q) => q.g)); return g.map((q) => `<div class="cost${q.j === (best === 7 ? 0 : best) ? " on" : ""}"><span>${q.j ? `V${q.j}` : "V0, V7"}</span><i style="width:${(q.g / mx) * 100}%"></i><b>${fmt(q.g, 2)}</b></div>`).join(""); };

/* everything both kinds of section share: the values, their many controls, quizzes */
function setup(p, onChange) {
  const el = document.getElementById(p.id), t = T.problems[p.id], book = bookOf(p), v = (KEPT[p.id] ??= { ...book });
  const sync = (skip) => {
    for (const c of p.controls) {
      for (const i of $$(`input[data-v="${c.id}"]`, el)) { if (i !== skip) i.value = i.type === "range" ? v[c.id] : +v[c.id].toFixed(4); if (i.type === "range") i.style.setProperty("--p", `${((v[c.id] - c.min) / (c.max - c.min)) * 100}%`); else i.removeAttribute("aria-invalid"); }
      for (const i of $$(`select[data-v="${c.id}"]`, el)) i.value = v[c.id];
      for (const b of $$(`[data-c="${c.id}"] button`, el)) b.setAttribute("aria-pressed", String(+b.value === v[c.id]));
    }
  };
  const set = (o, skip) => { for (const id in o) { const c = p.controls.find((q) => q.id === id); v[id] = c.type ? o[id] : +Math.min(c.max, Math.max(c.min, o[id])).toFixed(4); } sync(skip); onChange(); };
  for (const c of p.controls) {
    for (const i of $$(`input[data-v="${c.id}"]`, el)) {
      i.addEventListener("input", () => { const x = parseFloat(i.value); if (Number.isFinite(x) && x >= c.min && x <= c.max) set({ [c.id]: x }, i); else i.setAttribute("aria-invalid", "true"); });
      if (i.type === "number") i.addEventListener("change", () => { const x = parseFloat(i.value); set({ [c.id]: Number.isFinite(x) ? x : v[c.id] }); });
    }
    for (const i of $$(`select[data-v="${c.id}"]`, el)) i.addEventListener("change", () => set({ [c.id]: +i.value }));
    for (const b of $$(`[data-c="${c.id}"] button`, el)) b.addEventListener("click", () => set({ [c.id]: +b.value }));
  }
  for (const q of $$(".quiz", el)) { const d = t[q.dataset.q]; $$("button", q).forEach((b, i) => b.addEventListener("click", () => { $$("button", q).forEach((x) => { x.setAttribute("aria-pressed", String(x === b)); x.removeAttribute("data-r"); }); b.dataset.r = i === d.a ? "right" : "wrong"; const o = $(".fb", q); o.textContent = `${i === d.a ? U.right : U.wrong} ${d.why}`; o.hidden = false; })); }
  $(".reset", el).addEventListener("click", () => set({ ...book }));
  sync();
  return { el, t, book, v, set, stage: $(".stage", el) };
}
const showVal = (t, k, x) => { const [, , unit, dp] = t.m[k]; return unit === "V#" ? `V${x}` : `${fmt(x, dp)}${unit === "°" ? "°" : unit ? `\u00a0${unit}` : ""}`; };

function lesson(p) {
  const { el, t, book, v, set, stage } = setup(p, () => update());
  let r = p.solve(v), pinV = { ...book }, base = p.solve(pinV), born = gen, wave = null, thr = p.id === "p1" ? [v.Sa, v.Sb, v.Sc] : null, anim = 0, clock = 0.012, paused = calm.matches, seen = false, raf = 0, last = 0, queued = 0, job = 0, varId = p.controls.find((c) => !c.type).id;
  const centre = () => (p.table ? [0, 0] : [Math.round(v.ia), Math.round(v.ib)]), noisy = /^(p4|p5|p6|p7|ref|npc|afe|ptc|hyst|dtc|horizon|matrix|pmsm|pspeed|encoder|tune)$/.test(p.id);
  const span = () => ({ w: wave, t0: r.trace.t0, t1: r.trace.t1 });
  const time = () => (r.trace ? r.trace.t0 + (clock % 1) * (r.trace.t1 - r.trace.t0) : 0);
  function draw() {
    if (p.id === "p1") stage.innerHTML = inverter({ throwOf: thr, phase: r.q.phase, Vdc: v.Vdc }, t.label);
    else if (p.id === "p2") stage.innerHTML = table({ id: "p2", c: centre(), i: r.i, ref: null, pts: r.all, pick: v.state, cols: false }, t.label);
    else if (p.id === "p3") stage.innerHTML = table({ id: "p3", c: centre(), i: r.i, ref: r.ref, pts: r.all, pick: r.best, cols: true, diamond: r.all[r.best].g }, t.label);
    else if (p.table) stage.innerHTML = table({ id: p.id, c: [0, 0], k: 50, i: r.i, ref: r.ref, pts: r.all, pick: -1, cols: true }, t.label);
    else if (p.cross) stage.innerHTML = crossbar(r.cross, t.label);
    else {
      const q = r.trace, a = q.t.findIndex((x) => x > q.t0), e = q.t.findIndex((x) => x >= q.t1), end = e < 0 ? q.t.length : e + 1, k = Math.max(1, Math.floor((end - a) / 1500)), pick = (s) => { const o = []; if (!s) return null; for (let i = a; i < end; i += k) o.push(s[i]); return o; };
      wave = { t: pick(q.t), ia: pick(q.ia), ref: pick(q.ref), b: pick(q.b), refb: pick(q.refb), on: pick(q.on), st: pick(q.st), p1: pick(q.p1), p2: pick(q.p2) };
      const F = p.fig, val = (o, i) => Math.abs(o.out[F.gauges[i][0]]) / F.top[i], dig = (i) => showVal(t, F.gauges[i][0], r.out[F.gauges[i][0]]).replace("\u00a0", " ");
      let m = { ...r.o, ...(r.hands || {}) };
      if (F.mod === "caps") m = capState();
      if (F.mod === "nine") m = { pick: nineAt() };
      if (r.pegs) m.pegs = r.pegs;
      stage.innerHTML = recorder({ ...span(), gauges: [{ share: val(r, 1), mark: val(base, 1), name: word(F.gauges[1][2]) }, { share: val(r, 0), mark: val(base, 0), name: word(F.gauges[0][2]) }], digits: [dig(0), dig(1)], cells: r.trace.cells, mod: F.mod, m }, t.label, time());
    }
  }
  const at = () => Math.max(0, Math.min(wave.t.length - 1, Math.round((clock % 1) * (wave.t.length - 1)))), nineAt = () => { const q = wave.st[at()]; return [Math.floor(q / 9), Math.floor(q / 3) % 3, q % 3]; };
  const capState = () => { if (r.tanks) { const j = at(); return { ...r.tanks, v1: wave.p1[j], v2: wave.p2[j] }; } const i = Math.max(0, Math.min(r.w.t.length - 1, Math.round((time() / r.w.t[r.w.t.length - 1]) * r.w.t.length))); return { v1: r.w.vc1[i], v2: r.w.vc2[i], half: v.Vdc / 2 }; };
  function read() {
    const ups = [], same = [], changed = p.controls.filter((c) => v[c.id] !== pinV[c.id]);
    for (const k in t.m) {
      const [, name, unit, dp] = t.m[k], row = $(`[data-m="${k}"]`, el), a = r.out[k], b = base.out[k], sim = noisy, tol = Math.max(0.5 * 10 ** -dp, Math.abs(b) * (sim ? 0.03 : 1e-4)), d = a - b;
      const dir = unit === "V#" ? (a === b ? U.same : low(U.change)) : Math.abs(d) <= tol ? U.same : d > 0 ? U.up : U.down;
      $(".now", row).textContent = showVal(t, k, a); $(".ref", row).textContent = showVal(t, k, b);
      const m = $(".dir", row); m.textContent = !changed.length ? "–" : dir === U.same || unit === "V#" ? dir : `${dir} ${fmt(Math.abs(d), dp)}`; m.dataset.d = dir === U.same || !changed.length ? "" : "1";
      if (dir === U.same) same.push(low(name)); else ups.push(unit === "V#" ? `${low(name)} V${b} → V${a}` : U.so(low(name), dir));
    }
    const what = changed.map((c) => { const q = t.c[c.id]; return c.type === "switch" ? `${q[1]} ${v[c.id] ? q[2] : q[3]}` : c.type === "seg" ? `${q[1] ? `${q[1]} ` : ""}${q[2][v[c.id]]}` : U.so(low(q[1]), v[c.id] > pinV[c.id] ? U.up : U.down); }).map((s, i) => (i ? low(s) : s[0].toUpperCase() + s.slice(1)));
    $(".effect", el).textContent = changed.length ? U.moved(U.join(what), U.join(ups), U.join(same)) : U.base;
    let msg = r.dcm ? T.notes.dcm : r.over ? (p.table ? T.notes.svm : T.notes.vent) : r.blow ? T.notes.blow : r.limit7 ? T.notes.mc(...r.limit7) : r.slow && !r.limit ? T.notes.slow : r.limit ? U.limit(...r.limit) : r.sat && r.miss ? U.sat : r.miss ? U.miss : "";
    if (r.all && !p.table) { const c = centre(); if ([...r.all.map((q) => q.next), ...(r.ref ? [r.ref] : [])].some((q) => Math.abs(q[0] - c[0]) > 7.56 || Math.abs(q[1] - c[1]) > 7.56)) msg = U.off_table; }
    const lim = $(".limit", el); lim.textContent = msg; lim.hidden = !msg;
    $(".steps", el).innerHTML = t.work(r, v).map((s) => `<li>${nb(s)}</li>`).join("");
    const g = $(".goal", el), ok = p.goal(r, v); g.dataset.ok = ok ? "1" : ""; $(".state", g).textContent = ok ? K.met : K.notMet;
    if (p.id === "p1") hexagon($(".side-plot", el), r);
    if (p.id === "p3") $(".side-plot", el).innerHTML = bars(r.all.slice(0, 7), r.best);
  }
  /* the curves: worked out a few points at a time so that sliders stay quick */
  function explore() {
    if (!seen || el.dataset.open !== "1") return;
    const c = p.controls.find((q) => q.id === varId), n = 25, xs = [...new Set([...Array.from({ length: n }, (_, i) => +(Math.round((c.min + ((c.max - c.min) * i) / (n - 1)) / c.step) * c.step).toFixed(4)), v[c.id]])].sort((a, b) => a - b);
    const pinned = p.controls.some((q) => q.id !== varId && v[q.id] !== pinV[q.id]), A = [], B = [], me = ++job, vv = { ...v }, vp = { ...pinV };
    const paint = () => p.show.forEach((k, i) => { const [, name, unit] = t.m[k], full = (a) => xs.map((_, q) => (a[q] ? a[q][k] : NaN));
      chart($$(".plot", el)[i], { x: xs, y: full(A), y2: pinned ? full(B) : null, now: [v[varId], r.out[k]], pin: v[varId] !== pinV[varId] || pinned ? [pinV[varId], base.out[k]] : null, stated: Object.keys(book).every((q) => q === varId || v[q] === book[q]) ? p.stated?.[varId]?.[k] || [] : [], xl: `${t.c[varId][1]}${c.unit ? `, ${c.unit}` : ""}`, yl: name + (unit ? `, ${unit}` : ""), pick: (x) => set({ [varId]: Math.round(x / c.step) * c.step }) }); });
    let i = 0; const step = () => { if (me !== job || born !== gen) return; const t0 = performance.now(); while (i < xs.length && performance.now() - t0 < 14) { A.push(p.solve({ ...vv, [varId]: xs[i] }, 1).out); if (pinned) B.push(p.solve({ ...vp, [varId]: xs[i] }, 1).out); i++; } if (i >= xs.length) paint(); else setTimeout(step); };
    step();
    $(".statednote", el)?.toggleAttribute("hidden", !(p.stated?.[varId] && Object.keys(book).every((q) => q === varId || v[q] === book[q])));
  }
  for (const b of $$(".vars button", el)) b.addEventListener("click", () => { varId = b.value; $$(".vars button", el).forEach((q) => q.setAttribute("aria-pressed", String(q === b))); explore(); });
  function glide() {
    cancelAnimationFrame(anim); const goal = [v.Sa, v.Sb, v.Sc], from = [...thr], t0 = performance.now();
    if (calm.matches || goal.every((g, i) => g === from[i])) { thr = goal; draw(); return; }
    const f = (q) => { const u = Math.min(1, Math.max(0, (q - t0) / 340)), e = 1 - (1 - u) ** 3; thr = from.map((a, i) => a + (goal[i] - a) * e); draw(); if (u < 1) anim = requestAnimationFrame(f); }; anim = requestAnimationFrame(f);
  }
  function search() { // chapter 11: keep a list of tried weights and halve the interval between "too light" and "too heavy"
    const box = $(".log", el), L = t.log, rows = TRIALS, show = () => { const k = v.kase, [a, b] = LIMITS[k], q = [...rows[k]].sort((x, y) => x.ll - y.ll); $(".lim", box).textContent = L.lim(a, b); $("tbody", box).innerHTML = q.length ? q.map((x) => `<tr${x.side ? "" : ' class="hitrow"'}><th scope="row">${x.lam < 0.1 ? dec(x.lam.toPrecision(2)) : fmt(x.lam, x.lam < 10 ? 2 : 0)}</th><td>${fmt(x.m1, 2)}%</td><td>${fmt(x.m2, 1)}%</td><td>${L.v[x.side === 0 ? 0 : x.side < 0 ? 1 : 2]}</td></tr>`).join("") : `<tr><td colspan="4">${L.empty}</td></tr>`; };
    const add = (ll) => { const x = p.solve({ kase: v.kase, ll }, 1), q = rows[v.kase]; if (!q.some((y) => Math.abs(y.ll - ll) < 0.004)) q.push({ ll, lam: x.lam, ...x.out, side: x.ok ? 0 : x.side }); show(); return x; };
    $(".trial", box).addEventListener("click", () => add(v.ll)); $(".clear", box).addEventListener("click", () => { rows[v.kase].length = 0; show(); });
    $(".halve", box).addEventListener("click", () => { const q = rows[v.kase]; if (q.some((x) => !x.side)) { set({ ll: q.find((x) => !x.side).ll }); return; } const lo = q.filter((x) => x.side < 0).map((x) => x.ll), hi = q.filter((x) => x.side > 0).map((x) => x.ll), a = lo.length ? Math.max(...lo) : null, b = hi.length ? Math.min(...hi) : null, ll = a === null && b === null ? 0 : a === null ? Math.max(-3, b - 1) : b === null ? Math.min(2, a + 1) : (a + b) / 2; add(+ll.toFixed(3)); set({ ll: +ll.toFixed(3) }); });
    logShow = show; show();
  }
  let later = 0, logShow = null, kaseWas = v.kase;
  function update() { if (queued) return; queued = requestAnimationFrame(() => { queued = 0; r = p.solve(v); if (logShow && v.kase !== kaseWas) { kaseWas = v.kase; logShow(); } if (thr) glide(); else draw(); read(); clearTimeout(later); later = setTimeout(explore, 90); }); }
  const pinBtn = $(".pin", el), head = $(".pinhead", el), headText = head.textContent;
  let isPin = false;
  pinBtn.addEventListener("click", () => { isPin = !isPin; pinV = isPin ? { ...v } : { ...book }; base = p.solve(pinV); head.textContent = isPin ? K.pinned : headText; pinBtn.textContent = isPin ? K.unpin : K.pin; draw(); read(); explore(); });
  // touching the machine
  if (thr) stage.addEventListener("click", (e) => { const g = e.target.closest("[data-leg]"); if (g) { const id = ["Sa", "Sb", "Sc"][g.dataset.leg]; set({ [id]: 1 - v[id] }); } });
  if (p.id === "p2") stage.addEventListener("click", (e) => { const g = e.target.closest("[data-pin]"); if (g) set({ state: +g.dataset.pin }); });
  if (p.cross && r.v.a !== undefined) stage.addEventListener("click", (e) => { const g = e.target.closest("[data-x]"); if (g) { const [i, j] = g.dataset.x.split(",").map(Number); set({ ["abc"[j]]: i }); } });
  if (p.id === "p3" || p.drag) {
    const move = (e) => { const s = $("svg", stage), m = s.getScreenCTM(), q = toTable((e.clientX - m.e) / m.a, (e.clientY - m.f) / m.d, centre()); set(p.drag ? p.drag(q[0], q[1]) : { ra: Math.round(q[0] * 10) / 10, rb: Math.round(q[1] * 10) / 10 }); };
    let held = false; stage.style.touchAction = "none"; stage.addEventListener("pointerdown", (e) => { held = true; stage.setPointerCapture(e.pointerId); move(e); }); stage.addEventListener("pointermove", (e) => held && move(e)); for (const n of ["pointerup", "pointercancel"]) stage.addEventListener(n, () => { held = false; });
  }
  if (p.fig) {
    const btn = $(".pen", el);
    let capAt = 0;
    const tick = (now) => { clock += (last ? Math.min(0.05, (now - last) / 1000) : 0) / 9; last = now; if (((p.fig.mod === "caps" && (v.mid === 1 || r.tanks)) || p.fig.mod === "nine") && now - capAt > 250) { capAt = now; draw(); } else { const g = $("[data-live]", stage); if (g && wave) g.innerHTML = bridge(span(), time()); } raf = near && !paused && born === gen ? requestAnimationFrame(tick) : 0; };
    let near = false; const run = () => { if (!raf && near && !paused) { last = 0; raf = requestAnimationFrame(tick); } }, lab = () => { btn.textContent = paused ? U.play : U.pause; };
    btn.addEventListener("click", () => { paused = !paused; lab(); run(); }); lab();
    const w1 = new IntersectionObserver((x) => { near = x[x.length - 1].isIntersecting; run(); }); w1.observe(stage);
  }
  const w2 = new IntersectionObserver((x) => { if (x[x.length - 1].isIntersecting) { seen = true; el.dataset.open = "1"; explore(); w2.disconnect(); } }, { rootMargin: "500px" }); w2.observe($(".explore", el));
  if (p.tune) search();
  draw(); read();
  let wide = 0; const ro = new ResizeObserver(() => { const w = el.clientWidth; if (w !== wide) { wide = w; explore(); } }); ro.observe(el);
}

/* the game: the reader chooses each state, a controller plays the same rules from its own position */
function seat(p) {
  const { el, t, v, stage } = setup(p, () => over()), D = Math.PI / 180;
  let me, it, h;
  const par = () => ({ R: 10, L: v.L / 1e3, Ts: v.Ts * 1e-6, Vdc: v.Vdc }), aim = (k, A) => { const a = 50 * D + 2 * Math.PI * 50 * k * v.Ts * 1e-6; return [A * Math.cos(a), A * Math.sin(a)]; };
  const look = (q) => M.decide(aim(h.length + 1, v.Iamp), q.i, aim(h.length, 100), par());
  const move = (q, j, d) => { const n = M.STATES[j].reduce((s, b, c) => s + Math.abs(b - M.STATES[q.x][c]), 0); return { i: d.all[j].next, x: j, sw: q.sw + n, sum: q.sum + d.all[j].g }; };
  function over() { const s = aim(0, v.Iamp * 0.8); me = { i: s, x: 0, sw: 0, sum: 0 }; it = { ...me }; h = []; show(); }
  function play(j) { const d = look(me), e = look(it), ref = aim(h.length + 1, v.Iamp), before = [me, it]; if (j === -1) j = d.best; me = move(me, j, d); it = move(it, e.best, e); h.push({ before, j, i: me.i, ref, g: d.all[j].g, b: d.best, gb: d.all[d.best].g, c: e.all[e.best].g }); }
  function show() {
    const d = look(me), n = h.length, ref = aim(n + 1, v.Iamp), lastMove = h[n - 1];
    stage.innerHTML = table({ id: "seat", c: [Math.round(me.i[0]), Math.round(me.i[1])], i: me.i, ref, pts: d.all, pick: -1, cols: false }, t.label);
    const out = { samples: n, you: n ? me.sum / n : 0, ctl: n ? it.sum / n : 0, youSw: me.sw, ctlSw: it.sw };
    for (const k in t.m) $(`[data-m="${k}"] .now`, el).textContent = showVal(t, k, out[k]);
    $(".steps", el).innerHTML = t.work({ h, last: lastMove }).map((s) => `<li>${nb(s)}</li>`).join("");
    const g = $(".goal", el), ok = n >= 20 && out.you <= out.ctl * 1.2; g.dataset.ok = ok ? "1" : ""; $(".state", g).textContent = ok ? K.met : n < 20 ? `${K.notMet} ${n}/20` : K.notMet;
    $(".undo", el).disabled = !n;
    const box = $(".plot", el), W = Math.max(240, box.clientWidth), H = 178, s = h.slice(-40), mx = Math.max(1, ...s.map((q) => Math.max(q.g, q.c))) * 1.08, ys = nice(0, mx, 4), X = (i) => 46 + (i + 0.5) * ((W - 56) / 40), Y = (q) => 12 + (1 - q / mx) * (H - 40), bw = Math.max(3, (W - 56) / 40 - 3);
    box.innerHTML = `<svg viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-label="${t.chart}">${ys.map((q) => `<line class="grid" x1="46" x2="${W - 10}" y1="${Y(q)}" y2="${Y(q)}"/><text x="39" y="${Y(q) + 4}" text-anchor="end">${dec(q)}</text>`).join("")}${s.map((q, i) => `<rect class="mine" x="${X(i) - bw / 2}" y="${Y(q.g)}" width="${bw}" height="${Y(0) - Y(q.g)}"/><line class="theirs" x1="${X(i) - bw / 2 - 1}" x2="${X(i) + bw / 2 + 1}" y1="${Y(q.c)}" y2="${Y(q.c)}"/>`).join("")}${n ? "" : `<text x="${W / 2}" y="${H / 2}" text-anchor="middle">${t.empty}</text>`}</svg>`;
  }
  stage.addEventListener("click", (e) => { const g = e.target.closest("[data-pin]"); if (g) { play(+g.dataset.pin); show(); } });
  $$(".states button", el).forEach((b) => b.addEventListener("click", () => { play(+b.value); show(); }));
  $(".auto", el).addEventListener("click", () => { play(-1); show(); });
  $(".ten", el).addEventListener("click", () => { for (let i = 0; i < 10; i++) play(-1); show(); });
  $(".undo", el).addEventListener("click", () => { const q = h.pop(); if (q) { [me, it] = q.before; show(); } });
  $(".over", el).addEventListener("click", over);
  over(); let w = 0; const ro = new ResizeObserver(() => { if (el.clientWidth !== w) { w = el.clientWidth; show(); } }); ro.observe(el);
}
const HERO = [100, 25].map((Ts) => M.run({ Vdc: 520, R: 10, L: 0.01, E: 100, f: 50, Iamp: 10, Ts: Ts * 1e-6, T: 0.04, warm: 0.02 }));
function hero() { // opening picture: the same current with coarse and fine decisions
  const box = $(".hero-plot");
  const paint = () => { const W = Math.max(300, box.clientWidth), H = Math.max(300, box.clientHeight), h = H / 2;
    box.innerHTML = `<svg viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-label="${T.hero.cap}">` + HERO.map((r, n) => { const a = r.t.findIndex((q) => q > 0.02), b = r.t.findIndex((q) => q > 0.03), y0 = h * n + 34, k = (h - 44) / 11.6, line = (arr) => { let d = ""; for (let i = a; i < b; i += 2) d += `${d ? "L" : "M"}${(((i - a) / (b - a)) * W).toFixed(1)} ${(y0 + (11.6 - arr[i]) * k).toFixed(1)}`; return d; };
      return `<path class="h-ref" d="${line(r.ref)}"/><path class="h-cur" d="${line(r.ia)}"/><text x="14" y="${h * n + 26}">${n ? T.hero.fine : T.hero.coarse}</text>`; }).join("") + "</svg>"; };
  let w = 0; const ro = new ResizeObserver(() => { if (box.clientWidth !== w) { w = box.clientWidth; paint(); } }); ro.observe(box);
}
// one chapter at a time; a chapter's problems are set up the first time it is opened
let chapters, home, started, tabs, strip;
function open() {
  const id = location.hash.slice(1), el = (id && document.getElementById(id)) || null, ch = el?.closest(".chapter") || null;
  home.hidden = !!ch; chapters.forEach((c) => { c.hidden = c !== ch; });
  tabs.forEach((a) => { const on = a.hash === (ch ? `#${ch.id}` : "#contents"); if (on) { a.setAttribute("aria-current", "page"); strip.scrollLeft = a.offsetLeft - strip.offsetLeft - strip.clientWidth / 2 + a.offsetWidth / 2; } else a.removeAttribute("aria-current"); });
  if (ch && !started.has(ch)) { started.add(ch); delete document.documentElement.dataset.ready; const left = PROBLEMS.filter((p) => `ch${p.chapter}` === ch.id), mine = gen, next = () => { if (mine !== gen) return; const p = left.shift(); if (!p) { document.documentElement.dataset.ready = "1"; return; } (p.seat ? seat : lesson)(p); setTimeout(next); }; next(); } else document.documentElement.dataset.ready = "1";
  if (el && el !== ch) el.scrollIntoView(); else scrollTo(0, 0);
}
addEventListener("hashchange", open);
// languages: the page holds the finished HTML of each one; ?lang=es wins, then the saved choice, then the browser's language
const app = $("#app"), PAGES = { en: app.innerHTML }, SAVED = "predictive-control-lang";
for (const t of $$("template[data-lang]")) PAGES[t.dataset.lang] = t.innerHTML;
function start(l) {
  const at = $$(".prob, .recap, .contents, .about").find((e) => e.offsetParent && e.getBoundingClientRect().bottom > 60), all = at && $$(`.${at.classList[0]}`).indexOf(at), top = at?.getBoundingClientRect().top, moved = gen > 0;
  gen++; T = textFor(l); U = T.ui; K = T.tools;
  if (moved || l !== "en") app.innerHTML = PAGES[l];
  document.documentElement.lang = T.lang; document.title = T.title;
  chapters = $$(".chapter"); home = $(".home"); started = new Set(); tabs = $$(".toc a"); strip = $(".toc .wrap");
  const menu = $(".lang select"); menu.value = l; menu.addEventListener("change", () => { const to = menu.value; try { localStorage.setItem(SAVED, to); } catch { /* private mode */ } start(to); $(".lang select").focus({ preventScroll: true }); });
  hero(); open();
  if (moved && at) { const mine = gen, settle = () => { if (mine !== gen) return; if (!document.documentElement.dataset.ready) { setTimeout(settle); return; } const e = $$(`.${at.classList[0]}`)[all]; if (e) scrollBy(0, e.getBoundingClientRect().top - top); }; settle(); }
}
const wanted = () => { let l = new URLSearchParams(location.search).get("lang"); try { if (!LANGS[l]) l = localStorage.getItem(SAVED); } catch { /* private mode */ } if (LANGS[l]) return l; const n = (navigator.language || "en").toLowerCase(); return n.startsWith("es") ? "es" : n.startsWith("pt") ? "pt" : /^(fil|tl)\b/.test(n) ? "tl" : "en"; };
start(wanted());
