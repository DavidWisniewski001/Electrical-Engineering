const F = {
  n: (x, d = 2) => { const t = Math.abs(x).toFixed(d), z = Number(t) === 0; return (x < 0 && !z ? "−" : "") + (d ? t.replace(/\.?0+$/, "") : t); },
  p: (x, d) => x < 0 ? `(${F.n(x, d)})` : F.n(x, d),
  c: (a, b) => `${F.n(a, 4)} ${b < 0 ? "−" : "+"} j${F.n(Math.abs(b), 4)}`,
  fr: (x) => { for (const q of [1, 2, 3, 6]) { const m = Math.round(x * q); if (Math.abs(x * q - m) < 1e-6) return (m < 0 ? "−" : "") + (q === 1 ? Math.abs(m) : `${Math.abs(m)}/${q}`); } return F.n(x, 2); },
  sub: (t) => t.replace(/_(seen|[a-zΔ])(?![a-z])/g, "<sub>$1</sub>").replace(/A₁|A₂/g, (m) => m)
};
const calm = matchMedia("(prefers-reduced-motion: reduce)");
const { cos, PI } = Math;
const BOOKLPF = M.lpfAmp({ win: "rect", M: 24, wc: .4 });
const LABS = [
  { id: "phasor", chapter: "Ch 2", fig: FIG.phasorFig, model: M.phasor, speed: .42,
    book: { A1: 1.7, p1: 70, A2: 1.9, p2: 200, f: 10 },
    ctl: { A1: [0, 2, .1, "", 1], p1: [-180, 360, 1, "°", 0], A2: [0, 2, .1, "", 1], p2: [-180, 360, 1, "°", 0], f: [2, 20, .5, "Hz", 1] },
    out: { A: ["", 4], phi: ["°", 2], tm: ["ms", 1], T: ["ms", 1] }, clock: (c, s) => c * s.f / 10,
    plots: [(s, v, c, B) => { const g = (A, p) => (t) => A * cos(2 * PI * s.f * t / 1000 + p * M.RAD); return { x: [0, 200], y: [-4, 4], xt: [0, 50, 100, 150, 200], yt: [-4, -2, 0, 2, 4], xl: "t (ms)", lines: [{ f: g(s.A1, s.p1), c: "a", l: "x₁" }, { f: g(s.A2, s.p2), c: "b", l: "x₂" }, { f: (t) => B.A * cos(2 * PI * 10 * t / 1000 + B.phi * M.RAD), c: "book" }, { f: g(v.A, v.phi ?? 0), c: "now", l: "sum" }], cur: (c / s.f * 1000) % 200 }; }] },
  { id: "beat", chapter: "Ch 3", fig: FIG.beatFig, model: M.beat, speed: 1 / 80, listen: true,
    book: { fc: 200, fd: 20, A: 1, B: 1 },
    ctl: { fc: [150, 260, 1, "Hz", 0], fd: [0, 40, .5, "Hz", 1], A: [0, 1.5, .1, "", 1], B: [-1.5, 1.5, .1, "", 1] },
    out: { f1: ["Hz", 1], f2: ["Hz", 1], gap: ["ms", 1], rate: ["", 1], hi: ["", 2], lo: ["", 2] },
    plots: [(s, v, t) => ({ x: [0, 100], y: [-3, 3], xt: [0, 25, 50, 75, 100], yt: [-3, 0, 3], xl: "t (ms)", n: 1200, lines: [{ f: (q) => M.beatX(s, q / 1000), c: "now thin" }, { f: (q) => M.beatEnv(s, q / 1000), c: "a" }, { f: (q) => -M.beatEnv(s, q / 1000), c: "a" }], cur: (t * 1000) % 100 }),
      (s, v) => ({ x: [-320, 320], y: [-.9, .9], xt: [-300, -200, -100, 0, 100, 200, 300], yt: [-.5, 0, .5], xl: "f (Hz)", h: 170, stems: [{ c: "bookstem", p: [[-220, .5], [-180, .5], [180, .5], [220, .5]] }, { c: "now", p: s.fd ? [[-v.f2, s.B / 2], [-v.f1, s.A / 2], [v.f1, s.A / 2], [v.f2, s.B / 2]] : [[-v.f1, (s.A + s.B) / 2], [v.f1, (s.A + s.B) / 2]] }] })] },
  { id: "strobe", chapter: "Ch 4", fig: FIG.strobeFig, model: M.strobe, chip: "fs",
    book: { fm: 750, fs: 806 },
    ctl: { fm: [0, 1500, 10, "rev/min", 0], fs: [100, 7000, 1, "/min", 0, "log"] },
    out: { trueStep: ["°", 1], seen: ["°", 1], rpm: ["rev/min", 1], limit: ["/min", 0] }, rate: (s) => 1 / Math.max(1.1, .9 * s.fm / s.fs),
    plots: [(s, v) => { const lx = (q) => Math.log10(q), pts = []; let last = null; for (let i = 0; i <= 2400; i++) { const fs = 10 ** (2 + i / 2400 * lx(70)), r = M.strobe({ fm: s.fm, fs }).rpm; pts.push(last !== null && Math.abs(r - last) > fs * .5 ? null : [lx(fs), r]); last = r; }
      return { x: [2, lx(7000)], y: [-1600, 1600], xt: [100, 200, 500, 1000, 2000, 5000].map(lx), xf: (q) => F.n(10 ** q, 0), yt: [-1500, -750, 0, 750, 1500], xl: "flashes per minute", shade: [2, lx(Math.max(100, Math.min(7000, v.limit)))], pts: [{ c: "now", p: pts }], dots: [{ c: "bookdot", p: [[lx(806), 56]] }, { c: "now", p: [[lx(s.fs), v.rpm]] }], note: ["counterclockwise", "clockwise"] }; }] },
  { id: "fir", chapter: "Ch 5", fig: FIG.firFig, model: (s) => { const v = M.fir(s), peak = Math.max(...v.all); return { ...v, peak, at: v.all.findIndex((y) => Math.abs(y - peak) < 1e-9) }; }, stepper: "n",
    book: { input: "tri", n: 4, b0: 2, b1: 2, b2: 2 },
    ctl: { input: ["tri", "imp", "step"], n: [0, 8, 1, "", 0], b0: [-3, 6, 1, "", "f"], b1: [-3, 6, 1, "", "f"], b2: [-3, 6, 1, "", "f"] },
    out: { y: ["", "f"], peak: ["", "f"], at: ["", 0], sum: ["", "f"] },
    plots: [(s, v) => { const top = s.input === "tri" ? 12 : 2, X = [...Array(9)].map((_, n) => [n, M.xAt(s.input, n)]); return { x: [-.6, 8.6], y: [-top / 2, top], xt: [0, 1, 2, 3, 4, 5, 6, 7, 8], yt: [-top / 2, 0, top / 2, top], xl: "n", stems: [{ c: "a hollow", p: X.map(([n, x]) => [n - .1, x]) }, { c: "now", p: v.all.map((y, n) => [n + .1, y]) }] }; }] },
  { id: "rule", chapter: "Ch 6", fig: FIG.ruleFig, model: M.resp, chip: "f", still: true,
    book: { f: 25, L: 11, fs: 1000 },
    ctl: { f: [0, 1000, 1, "Hz", 0], L: [1, 16, 1, "", 0], fs: [400, 2000, 10, "/s", 0] },
    out: { mag: ["", 4], phase: ["°", 1], step: ["°", 2], delayMs: ["ms", 2], firstNull: ["Hz", 1] },
    plots: [(s, v) => ({ x: [0, 1000], y: [0, 1.08], xt: [0, 250, 500, 750, 1000], yt: [0, .5, 1], xl: "f (Hz)", n: 700, shade: s.fs < 2000 ? [s.fs / 2, 1000] : null, shadeText: "above half the sampling rate", lines: [{ f: (q) => q <= 500 ? M.resp({ f: q, L: 11, fs: 1000 }).mag : NaN, c: "book" }, { f: (q) => q <= s.fs / 2 ? M.resp({ f: q, L: s.L, fs: s.fs }).mag : NaN, c: "now" }], dots: [{ c: "now", p: [[s.f, v.mag]] }] }),
      (s, v) => { const span = Math.min(80, 40 / s.fs * 1000), N = Math.floor(span * s.fs / 1000), w = v.w; return { x: [0, span], y: [-1.15, 1.15], xt: [0, .25, .5, .75, 1].map((q) => q * span), yt: [-1, 0, 1], xl: "t (ms)", h: 170, stems: [{ c: "a hollow bare", p: [...Array(N + 1)].map((_, n) => [n * 1000 / s.fs, cos(w * n)]) }, { c: "now bare", p: [...Array(N + 1)].map((_, n) => [n * 1000 / s.fs, v.mag * cos(w * n + (v.phase ?? 0) * M.RAD)]) }] }; }] },
  { id: "lpf", chapter: "Ch 7", fig: FIG.lpfFig, model: M.lpf, still: true,
    book: { win: "rect", M: 24, wc: .4 },
    ctl: { win: ["rect", "hamming"], M: [4, 96, 2, "", 0], wc: [.1, .9, .01, "π", 2] },
    out: { wp: ["π", 4], ws: ["π", 4], tw: ["π", 4], dp: ["", 4], ds: ["", 4], delay: ["", 0] },
    plots: [(s) => { const A = M.lpfAmp(s); return { x: [0, 1], y: [0, 1.2], xt: [0, .2, .4, .6, .8, 1], yt: [0, .5, 1], xl: "frequency (× π)", n: 800, lines: [{ f: (w) => w <= s.wc ? 1 : 0, c: "book" }, { f: (w) => Math.abs(A(w)), c: "now" }] }; },
      (s) => { const A = M.lpfAmp(s), D = BOOKLPF, e = (g, c) => (w) => { const q = Math.abs(g(w)) - (w <= c ? 1 : 0); return Math.abs(q) > .13 ? NaN : q; }; return { x: [0, 1], y: [-.13, .13], xt: [0, .2, .4, .6, .8, 1], yt: [-.1, 0, .1], xl: "frequency (× π)", n: 800, lines: [{ f: e(D, .4), c: "book" }, { f: e(A, s.wc), c: "now" }] }; }] },
  { id: "dft", chapter: "Ch 8", fig: FIG.dftFig, model: M.dft, still: true, chip: "L",
    book: { win: "hann", L: 301, gap: .027, A2: 1.5 },
    ctl: { win: ["hann", "rect"], gap: [.005, .1, .001, "π", 3], A2: [.5, 2, .1, "", 1], L: [25, 401, 2, "", 0] },
    out: { peaks: ["", 0], lobe: ["π", 4], need: ["", 0], sum: ["", 1] },
    plots: [(s, v, c, B) => { const line = (g) => (w) => g[Math.round(w * 512)]; return { x: [0, 1], y: [0, 1.3], xt: [0, .2, .4, .6, .8, 1], yt: [0, .5, 1], xl: "frequency (× π)", n: 512, lines: [{ f: line(B.g), c: "book" }, { f: line(v.g), c: "now" }], dots: [{ c: "now", p: v.pk.map((q) => [q / 512, v.g[q]]) }] }; }] },
  { id: "zeros", chapter: "Ch 9", fig: FIG.zeroFig, model: M.zeros, still: true, chip: "w",
    book: { th: 45, r: 1, w: 45 },
    ctl: { th: [0, 180, 1, "°", 0], r: [0, 1.2, .05, "", 2], w: [0, 180, 1, "°", 0] },
    out: { gain: ["", 3], b1: ["", 4], b2: ["", 4], d1: ["", 3], d2: ["", 3] },
    plots: [(s, v) => ({ x: [0, 180], y: [0, 5], xt: [0, 45, 90, 135, 180], yt: [0, 1, 2, 3, 4, 5], xl: "frequency (° per sample)", n: 360, lines: [{ f: (w) => M.zeros({ th: 45, r: 1, w }).gain, c: "book" }, { f: (w) => M.zeros({ ...s, w }).gain, c: "now" }], dots: [{ c: "now", p: [[s.w, v.gain]] }] }),
      (s, v) => ({ x: [-.5, 24.5], y: [-5, 5], xt: [0, 6, 12, 18, 24], yt: [-5, 0, 5], xl: "n", stems: [{ c: "a hollow bare", p: [...Array(25)].map((_, n) => [n, cos(s.w * M.RAD * n)]) }, { c: "now bare", p: [...Array(25)].map((_, n) => [n, v.gain * cos(s.w * M.RAD * n + v.phase)]) }] })] },
  { id: "poles", chapter: "Ch 10", fig: FIG.poleFig, model: M.poles, speed: 1.6, chip: "r",
    book: { r: .5, th: 60 },
    ctl: { r: [0, 1.1, .01, "", 2], th: [0, 180, 1, "°", 0] },
    out: { a1: ["", 4], a2: ["", 4], period: ["", 2], fade: ["", 1], peak: ["", 2] },
    plots: [(s, v, c, B) => { const top = Math.max(1.25, Math.ceil(Math.max(...v.h.map(Math.abs)) * 1.05)); return { x: [-.6, 20.6], y: [-top, top], xt: [0, 5, 10, 15, 20], yt: [-top, 0, top], xl: "n", stems: [{ c: "a hollow", p: B.h.map((h, n) => [n - .14, h]) }, { c: "now", p: v.h.map((h, n) => [n + .14, h]) }] }; },
      (s, v, c, B) => { const top = v.stable ? Math.max(2.5, Math.min(60, v.peak * 1.1)) : 2.5; return { x: [0, 180], y: [0, top], xt: [0, 45, 90, 135, 180], yt: [0, 1, 2].map((q) => q * (top > 5 ? Math.ceil(top / 3) : 1)), xl: "frequency (° per sample)", n: 540, lines: [{ f: B.H, c: "book" }, ...(v.stable ? [{ f: (w) => { const h = v.H(w); return h > top ? NaN : h; }, c: "now" }] : [])], shade: v.stable ? null : [0, 180], shadeText: STR.labs.poles.noFreq }; }] }
];

// ---------- plots
function plot(el, d) {
  const W = Math.max(260, el.clientWidth), H = d.h || 210, m = { l: 52, r: 16, t: 12, b: 38 }, X = (x) => m.l + (x - d.x[0]) / (d.x[1] - d.x[0]) * (W - m.l - m.r), Y = (y) => H - m.b - (y - d.y[0]) / (d.y[1] - d.y[0]) * (H - m.t - m.b), r = (q) => q.toFixed(1);
  const path = (pts) => { let up = true, o = ""; for (const p of pts) { if (!p || !Number.isFinite(p[1])) { up = true; continue; } o += (up ? "M" : "L") + r(X(p[0])) + " " + r(Y(p[1])); up = false; } return o; };
  let o = "";
  if (d.shade && d.shade[1] > d.shade[0]) { o += `<rect class="shade" x="${r(X(d.shade[0]))}" y="${m.t}" width="${r(X(d.shade[1]) - X(d.shade[0]))}" height="${H - m.t - m.b}"/>`; if (d.shadeText && X(d.shade[1]) - X(d.shade[0]) > 140) o += `<text x="${r(X(d.shade[1]) - 8)}" y="${m.t + 32}" text-anchor="end">${d.shadeText}</text>`; }
  for (const y of d.yt) o += `<line class="${y === 0 ? "axis" : "grid"}" x1="${m.l}" x2="${W - m.r}" y1="${r(Y(y))}" y2="${r(Y(y))}"/><text x="${m.l - 7}" y="${r(Y(y) + 4)}" text-anchor="end">${F.n(y, 2)}</text>`;
  const every = d.xt.length > 6 && W < 420 && !d.xf && d.xt[1] !== 1 ? 2 : 1;
  d.xt.forEach((x, i) => { if (i % every === (every === 2 ? 1 : 0)) o += `<text x="${r(X(x))}" y="${H - m.b + 16}" text-anchor="${X(x) > W - 30 ? "end" : "middle"}">${d.xf ? d.xf(x) : F.n(x, 1)}</text>`; });
  o += `<text x="${W - m.r}" y="${H - 5}" text-anchor="end">${d.xl}</text>`;
  if (d.note) o += `<text x="${W - m.r - 6}" y="${m.t + 14}" text-anchor="end">${d.note[0]}</text><text x="${W - m.r - 6}" y="${H - m.b - 7}" text-anchor="end">${d.note[1]}</text>`;
  if (d.cur !== undefined) o += `<line class="cur" x1="${r(X(d.x[0] + d.cur))}" x2="${r(X(d.x[0] + d.cur))}" y1="${m.t}" y2="${H - m.b}"/>`;
  for (const q of d.lines || []) { const n = d.n || 260; o += `<path class="${q.c}" d="${path([...Array(n + 1)].map((_, i) => { const x = d.x[0] + i / n * (d.x[1] - d.x[0]); return [x, q.f(x)]; }))}"/>`; }
  for (const q of d.pts || []) o += `<path class="${q.c}" d="${path(q.p)}"/>`;
  for (const q of d.stems || []) for (const [x, y] of q.p) o += (q.c.includes("bare") ? "" : `<line class="stem ${q.c}" x1="${r(X(x))}" x2="${r(X(x))}" y1="${r(Y(0))}" y2="${r(Y(y))}"/>`) + `<circle class="${q.c}" cx="${r(X(x))}" cy="${r(Y(y))}" r="${q.c.includes("bare") ? 3 : 4}"/>`;
  for (const q of d.dots || []) for (const [x, y] of q.p) o += `<circle class="${q.c}" cx="${r(X(x))}" cy="${r(Y(y))}" r="6"/>`;
  el.setAttribute("viewBox", `0 0 ${W} ${H}`); el.setAttribute("height", H); el.innerHTML = o;
}

// ---------- one lab
function mount(def, index) {
  const T = STR.labs[def.id], root = document.createElement("section"); root.id = def.id; root.className = "lab";
  const id = (x) => `${def.id}-${x}`, keys = Object.keys(def.ctl), sub = F.sub;
  let state = { ...def.book }, before = { ...def.book }, playing = !calm.matches && !def.still, clock = def.id === "strobe" ? 5 : 0, nn = state.n ?? 0, timer = 0;
  const B = def.model(def.book), fig = def.fig(T.figLabel);
  const show = (key, val) => { const [, , , u, d] = def.ctl[key]; return (d === "f" ? F.fr(val / 6) : F.n(val, key === "fs" && def.id === "strobe" && val % 1 ? 2 : d)) + (u === "°" || u === "π" ? u : u[0] === "/" ? u : u ? " " + u : ""); };
  const outText = (key, v) => { const [u, d] = def.out[key]; return v[key] === null ? STR.undef : (d === "f" ? F.fr(v[key]) : F.n(v[key], d)) + (u === "°" || u === "π" ? u : u[0] === "/" ? u : u ? " " + u : ""); };
  const toPos = (key, v) => { const [a, b, , , , log] = def.ctl[key]; return log ? 1000 * Math.log(v / a) / Math.log(b / a) : v; };
  const fromPos = (key, p) => { const [a, b, st, , , log] = def.ctl[key]; return log ? Math.min(b, Math.max(a, Math.round(a * (b / a) ** (p / 1000) / st) * st)) : Number(p); };
  const pick = (q) => typeof def.ctl[q][0] === "string";
  const control = (key) => {
    const c = def.ctl[key], [sym, name] = T.ctl[key];
    if (pick(key)) return `<label class="ctl pick" for="${id(key)}"><span>${name} <i>${sub(sym)}</i></span><select id="${id(key)}">${c.map((v) => `<option value="${v}">${T.choices[v]}</option>`).join("")}</select></label>`;
    return `<div class="ctl"><label for="${id(key)}"><span>${name} <i>${sub(sym)}</i></span><output id="${id(key)}-v" for="${id(key)}"></output></label><input type="range" id="${id(key)}" min="${c[5] ? 0 : c[0]}" max="${c[5] ? 1000 : c[1]}" step="${c[5] ? 1 : c[2]}"></div>`;
  };
  const quiz = (q, opts, kind) => `<p class="q">${q}</p><div class="opts">${opts.map(([t], i) => `<button type="button" id="${id("quiz-" + kind + i)}" data-kind="${kind}" data-i="${i}" aria-pressed="false">${t}</button>`).join("")}</div><p class="fb" data-fb="${kind}" aria-live="polite"></p>`;
  root.innerHTML = `<header><p class="ref">${T.ref}</p><h2>${T.title}</h2></header>
  <div class="intro"><div class="ask"><p class="lead">${T.problem}</p><p>${T.machine}</p></div><div class="predict"><h3>${STR.predict}</h3>${quiz(T.q, T.opts, "p")}</div></div>
  <div class="bench"><figure class="iso"><div class="cap"><b>${T.fig}</b><span data-readout></span></div>${fig.svg}<figcaption>${sub(T.caption)}</figcaption></figure>
    <div class="panel"><div class="ctls">${keys.map(control).join("")}</div>${T.chips ? `<div class="chips" role="group" aria-label="${T.chipsLabel}"><span>${T.chipsLabel}</span>${T.chips.map(([t], i) => `<button type="button" id="${id("chip" + i)}" data-chip="${i}">${t}</button>`).join("")}</div>` : ""}
      <div class="btns">${def.still ? "" : `<button type="button" id="${id("play")}" data-play></button>`}<button type="button" id="${id("reset")}" data-reset>${STR.reset}</button>${def.listen ? `<button type="button" id="${id("listen")}" data-listen>${T.listen}</button>` : ""}</div>${def.listen ? `<p class="small">${sub(T.listenNote)}</p>` : ""}
      <table><thead><tr><th scope="col">${STR.qty}</th><th scope="col">${STR.now}</th><th scope="col">${STR.book}</th></tr></thead><tbody>${Object.keys(def.out).map((o) => `<tr data-out="${o}"><th scope="row">${sub(T.out[o])}</th><td></td><td>${outText(o, B)}</td></tr>`).join("")}</tbody></table></div>
    <p class="effect" aria-live="polite">${STR.start}</p></div>
  <div class="plots n${def.plots.length}">${T.plots.map((t, i) => `<figure><figcaption>${sub(t)}</figcaption><svg data-plot="${i}" role="img" aria-label="${t}"></svg></figure>`).join("")}</div>
  <div class="learn"><div class="theory"><h3>${STR.why}</h3>${T.theory.map((p) => `<p>${p}</p>`).join("")}<p class="eq">${T.eq}</p><div class="scroll"><table class="parts"><thead><tr>${STR.partsHead.map((h) => `<th scope="col">${h}</th>`).join("")}</tr></thead><tbody>${T.parts.map((r) => `<tr>${r.map((c, i) => i ? `<td>${sub(c)}</td>` : `<th scope="row">${sub(c)}</th>`).join("")}</tr>`).join("")}</tbody></table></div></div>
    <div class="work"><h3>${STR.work}</h3><ol data-steps></ol>${T.note ? `<p class="small">${T.note}</p>` : ""}</div></div>
  <div class="check"><h3>${STR.check}</h3><p class="ref">${T.cref}</p>${quiz(T.cq, T.copts, "c")}</div><p class="recap">${T.recap}</p>`;
  document.getElementById("labs").append(root);
  const $ = (q) => root.querySelector(q), set = FIG.setter($("figure.iso")), effect = $(".effect"), readout = $("[data-readout]");
  let v = B;
  const frac = () => keys.filter((q) => !pick(q)).map((q) => { const [a, b, , , , log] = def.ctl[q]; return log ? toPos(q, state[q]) / 1000 : (state[q] - a) / (b - a); });
  const drawFig = () => { fig.draw(set, state, def.stepper ? nn : clock, frac()); readout.textContent = T.readout(v, state, clock); };
  const drawPlots = (first) => def.plots.forEach((p, i) => { if (!first || i === 0) plot($(`[data-plot="${i}"]`), p(state, v, clock, B)); });
  function sync() {
    v = def.model(state);
    for (const q of keys) { const el = $("#" + id(q)); if (pick(q)) { el.value = state[q]; continue; } el.value = toPos(q, state[q]); el.setAttribute("aria-valuetext", show(q, state[q])); el.style.setProperty("--at", (el.value - el.min) / (el.max - el.min) * 100 + "%"); $("#" + id(q) + "-v").textContent = show(q, state[q]); }
    for (const o of Object.keys(def.out)) { const tr = $(`[data-out="${o}"]`), a = outText(o, v), b = outText(o, B), dir = a === b ? 0 : v[o] === null || B[o] === null ? 2 : v[o] > B[o] ? 1 : -1; tr.children[1].textContent = a + (dir === 1 ? " ▲" : dir === -1 ? " ▼" : ""); tr.classList.toggle("diff", dir !== 0); }
    $("[data-steps]").innerHTML = T.steps(state, v).map(([t, ...eq]) => `<li>${t}${eq.map((e) => `<span class="m">${sub(e)}</span>`).join("")}</li>`).join("");
    drawFig(); drawPlots();
  }
  function say(key) {                                            // one line of cause and effect for the control that moved
    const was = def.model(before), up = [], same = [], cap = (t) => t[0].toUpperCase() + t.slice(1), list = (a) => a.length < 2 ? a.join("") : a.slice(0, -1).join(", ") + ` ${STR.and} ` + a[a.length - 1];
    for (const o of Object.keys(def.out)) { if (outText(o, was) === outText(o, v)) same.push(T.short[o]); else up.push(`${T.short[o]} ${v[o] === null || was[o] === null ? `${STR.changed}` : v[o] > was[o] ? STR.up : STR.down}`); }
    if (before[key] === state[key]) return;
    const head = pick(key) ? `${T.ctl[key][1]} ${STR.changed}` : `${T.ctl[key][1]} ${state[key] > before[key] ? STR.up : STR.down}`;
    effect.innerHTML = `<b>${sub(head)}</b>, ${STR.so} ${up.length ? list(up) : STR.noEffect}.${same.length && up.length ? ` ${cap(list(same))} ${same.length > 1 ? STR.sames : STR.same}.` : ""}`;
  }
  const setPlay = (on) => { playing = on; const b = $("[data-play]"); if (b) { b.textContent = on ? STR.pause : STR.play; b.setAttribute("aria-pressed", on); } wake(); };
  const move = (key, val) => { if (!timer) before = { ...state }; clearTimeout(timer); timer = setTimeout(() => { timer = 0; }, 1200); state = { ...state, [key]: val }; if (key === def.stepper) { if (playing) setPlay(false); } sync(); say(key); wake(); };
  root.addEventListener("input", (e) => { const key = keys.find((q) => id(q) === e.target.id); if (key) move(key, pick(key) ? e.target.value : fromPos(key, e.target.value)); });
  root.addEventListener("click", (e) => {
    const b = e.target.closest("button"); if (!b) return;
    if (b.dataset.kind) { const kind = b.dataset.kind, [, ok, why] = (kind === "p" ? T.opts : T.copts)[b.dataset.i]; root.querySelectorAll(`[data-kind="${kind}"]`).forEach((q) => { q.setAttribute("aria-pressed", q === b); q.classList.toggle("ok", q === b && !!ok); q.classList.toggle("no", q === b && !ok); }); $(`[data-fb="${kind}"]`).innerHTML = `<b>${ok ? STR.right : STR.wrong}</b> ${why}`; }
    if (b.dataset.chip) { clearTimeout(timer); timer = 0; move(def.chip, T.chips[b.dataset.chip][1]); }
    if ("reset" in b.dataset) { clearTimeout(timer); timer = 0; state = { ...def.book }; before = { ...state }; sync(); effect.textContent = STR.resetDone; wake(); }
    if ("play" in b.dataset) setPlay(!playing);
    if ("listen" in b.dataset) listen(state);
  });
  // animation, only while on screen
  let frame = 0, last = 0, seen = false, hold = 0;
  function tick(now) {
    frame = 0; const dt = last ? Math.min((now - last) / 1000, .05) : 0; last = now;
    if (def.stepper) {
      if (playing && !calm.matches) { hold += dt; if (hold > 1.3) { hold = 0; before = { ...state }; state = { ...state, n: (state.n + 1) % 9 }; sync(); } }
      const to = state.n; nn = calm.matches || Math.abs(to - nn) < .004 || Math.abs(to - nn) > 6 ? to : nn + (to - nn) * (1 - Math.exp(-dt / .12)); drawFig();
      if (seen && (playing || nn !== to)) frame = requestAnimationFrame(tick); return;
    }
    if (playing) { clock += dt * (def.rate ? def.rate(state) : def.speed * (def.clock ? def.clock(1, state) : 1)); drawFig(); if (def.id !== "strobe") cursor(); if (seen) frame = requestAnimationFrame(tick); }
  }
  const cursor = () => { const p = def.plots[0](state, v, clock, B), el = $('[data-plot="0"]'), line = el.querySelector(".cur"); if (!line) return; const W = Math.max(260, el.clientWidth), x = 52 + p.cur / (p.x[1] - p.x[0]) * (W - 68); line.setAttribute("x1", x.toFixed(1)); line.setAttribute("x2", x.toFixed(1)); };
  function wake() { if (!frame && seen && !def.still) { last = 0; frame = requestAnimationFrame(tick); } }
  new IntersectionObserver((es) => { seen = es[es.length - 1].isIntersecting; if (seen) wake(); }, { rootMargin: "80px" }).observe($("figure.iso"));
  new ResizeObserver(() => drawPlots()).observe($(".plots"));
  setPlay(playing); sync();
}
let ac;
function listen(s) {
  try {
    ac = ac || new (window.AudioContext || window.webkitAudioContext)(); ac.resume(); const t = ac.currentTime + .03, v = M.beat(s), out = ac.createGain(); out.connect(ac.destination);
    out.gain.setValueAtTime(0, t); out.gain.linearRampToValueAtTime(.12, t + .05); out.gain.setValueAtTime(.12, t + 2.35); out.gain.linearRampToValueAtTime(0, t + 2.5);
    for (const [f, a] of [[v.f1, s.A], [v.f2, s.B]]) { const o = ac.createOscillator(), g = ac.createGain(); g.gain.value = a; o.frequency.value = f; o.connect(g).connect(out); o.start(t); o.stop(t + 2.55); }
  } catch (e) { /* no audio here; the figure still shows the beat */ }
}
// ---------- cover: the Chapter 6 signal going through sampling and averaging
function cover() {
  const el = document.getElementById("cover"), W = Math.max(320, el.clientWidth), narrow = W < 760, H = narrow ? 210 : 300, mid = H / 2 + 6, amp = H * .19;
  const x = (t) => cos(2 * PI * 25 * t) + Math.sin(2 * PI * 250 * t), y = (t) => .8811 * cos(2 * PI * 25 * t - PI / 4) + .0909 * Math.sin(2 * PI * 250 * t - PI / 2);
  const span = narrow ? .07 : .13, a = W * .4, b = W * .66, T = (px) => px / W * span; let one = "", two = "", dots = "";
  for (let px = 0; px <= a; px += 1) one += (px ? "L" : "M") + px + " " + (mid - amp * x(T(px))).toFixed(1);
  for (let n = Math.ceil(T(a) * 1000); n <= T(b) * 1000; n++) { const px = n / 1000 / span * W, q = mid - amp * x(n / 1000); dots += `<line x1="${px.toFixed(1)}" x2="${px.toFixed(1)}" y1="${mid}" y2="${q.toFixed(1)}"/><circle cx="${px.toFixed(1)}" cy="${q.toFixed(1)}" r="${narrow ? 2 : 3}"/>`; }
  for (let px = Math.ceil(b); px <= W; px += 1) two += (two ? "L" : "M") + px + " " + (mid - amp * y(T(px))).toFixed(1);
  el.setAttribute("viewBox", `0 0 ${W} ${H}`); el.innerHTML = `<path class="in" d="${one}"/><g>${dots}</g><path class="outp" d="${two}"/>` + [[16, "The signal"], [a + 6, "Its samples"], [b + 10, narrow ? "Filtered" : "After an 11-point average"]].map(([px, t]) => `<text x="${px}" y="${H - 12}">${t}</text>`).join("");
}
const theme = () => { const t = document.documentElement.dataset.theme || (matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light"); document.querySelectorAll(".iso").forEach((e) => { e.dataset.theme = t; }); };
LABS.forEach(mount); theme(); cover();
new MutationObserver(theme).observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
matchMedia("(prefers-color-scheme: dark)").addEventListener("change", theme);
new ResizeObserver(cover).observe(document.getElementById("cover").parentNode);
