// ---------- Formulas: a small TeX subset to MathML, so equations are real text and need no library. ----------
const TEX = { cdot: "\u22c5", oint: "\u222e", int: "\u222b", nabla: "\u2207", partial: "\u2202", epsilon: "\u03b5", mu: "\u03bc", pi: "\u03c0", phi: "\u03c6", Phi: "\u03a6", rho: "\u03c1", omega: "\u03c9", tau: "\u03c4", lambda: "\u03bb", theta: "\u03b8", times: "\u00d7", Rightarrow: "\u21d2", approx: "\u2248", beta: "\u03b2", gamma: "\u03b3", delta: "\u03b4", eta: "\u03b7", sigma: "\u03c3", alpha: "\u03b1", nu: "\u03bd", Gamma: "\u0393", ell: "\u2113" };
const esc = (t) => t.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
const boldOf = (c) => { const n = c.codePointAt(0); return n >= 97 ? String.fromCodePoint(0x1d41a + n - 97) : String.fromCodePoint(0x1d400 + n - 65); };
function mathml(src, block) {
  let i = 0;
  const group = () => { while (src[i] === " ") i++; if (src[i] === "{") { i++; const r = row("}"); i++; return r; } return atom(); };
  const raw = () => { while (src[i] !== "{") i++; const s = ++i; let depth = 1; while (depth) { if (src[i] === "{") depth++; if (src[i] === "}") depth--; i++; } return src.slice(s, i - 1); };
  function atom() {
    const c = src[i];
    if (c === "{") return group();
    if (c === "\\") {
      const m = /^\\([a-zA-Z]+|.)/.exec(src.slice(i)); i += m[0].length; const n = m[1];
      if (n === "frac") { const a = group(), b = group(); return `<mfrac>${a}${b}</mfrac>`; }
      if (n === "sqrt") return `<msqrt>${group()}</msqrt>`;
      if (n === "text") return `<mtext>${esc(raw()).replace(/^ | $/g, "\u00a0")}</mtext>`;
      if (n === "v") return `<mi mathvariant="normal">${boldOf(raw())}</mi>`;
      if (n === "E" || n === "B" || n === "S") return `<mrow class="m${n}">${group()}</mrow>`;
      if (n === "ln" || n === "cos" || n === "sin") { let f = `<mi>${n}</mi>`; if (src[i] === "^") { i++; f = `<msup>${f}${group()}</msup>`; } return `<mrow><mspace width="0.17em"/>${f}<mspace width="0.17em"/></mrow>`; }
      if (n === ",") return '<mspace width="0.17em"/>';
      if (n === ";") return '<mspace width="0.3em"/>';
      if (n === "quad") return '<mspace width="1.2em"/>';
      if (n === "oint" || n === "int") return `<mo largeop="true" movablelimits="false">${TEX[n]}</mo>`;
      if (/cdot|times|nabla|Rightarrow|approx/.test(n)) return `<mo>${TEX[n]}</mo>`;
      return `<mi${n === "partial" ? ' mathvariant="normal"' : ""}>${TEX[n] || n}</mi>`;
    }
    const num = /^[0-9.]+/.exec(src.slice(i));
    if (num) { i += num[0].length; return `<mn>${num[0]}</mn>`; }
    i++;
    if (/[a-zA-Z]/.test(c)) return `<mi>${c}</mi>`;
    if (c === "(") { const inside = row(")"); i++; return `<mrow><mo stretchy="true">(</mo>${inside}<mo stretchy="true">)</mo></mrow>`; }
    if (c === "|") return '<mo stretchy="false" lspace="0.05em" rspace="0.05em">|</mo>';
    return `<mo>${c === "-" ? "\u2212" : esc(c)}</mo>`;
  }
  function row(end) {
    const out = [];
    while (i < src.length && src[i] !== end) {
      if (src[i] === " ") { i++; continue; }
      if (src[i] === "^" || src[i] === "_") {
        let sub = "", sup = ""; const at = out.pop() || "<mrow/>";
        while (src[i] === "^" || src[i] === "_") { const k = src[i++]; if (k === "^") sup = group(); else sub = group(); }
        out.push(sub && sup ? `<msubsup>${at}${sub}${sup}</msubsup>` : sub ? `<msub>${at}${sub}</msub>` : `<msup>${at}${sup}</msup>`);
      } else out.push(atom());
    }
    return `<mrow>${out.join("")}</mrow>`;
  }
  return `<math${block ? ' displaystyle="true"' : ""}>${row("")}</math>`;
}

// Set variable names in italics inside running text.
const vars = (text) => esc(t(text)).replace(/\*([^*]+)\*/g, "<i>$1</i>");
const symbol = (s) => esc(s).replace(/_(\w+)/, "<sub>$1</sub>");

// ---------- State ----------
const $ = (sel, root = document) => root.querySelector(sel);
const calm = matchMedia("(prefers-reduced-motion: reduce)");
const main = $("#lesson"), nav = $("#nav");
const store = { get() { try { return JSON.parse(localStorage.getItem("em-bench") || "{}"); } catch { return {}; } }, set(v) { try { localStorage.setItem("em-bench", JSON.stringify(v)); } catch { /* private mode: keep going without saving */ } } };
const saved = store.get();
const guesses = saved.guesses || {}, done = saved.done || {}, answers = saved.answers || {}, states = {};
for (const l of LABS) { states[l.id] = Object.fromEntries(l.vars.map((v) => [v.id, v.init])); done[l.id] = done[l.id] || []; }
const keep = () => store.set({ done, answers, guesses, lang: LANG });
let live = null;

const share = (v, x) => (v.log ? Math.log(x / v.min) / Math.log(v.max / v.min) : (x - v.min) / (v.max - v.min));
const valueAt = (v, t) => {
  let x = v.log ? v.min * (v.max / v.min) ** t : v.min + (v.max - v.min) * t;
  if (v.log) { const p = 10 ** (Math.floor(Math.log10(x)) - 2); x = Math.round(x / p) * p; } else x = v.min + Math.round((x - v.min) / v.step) * v.step;
  return Math.min(v.max, Math.max(v.min, Math.abs(x) < v.step * 1e-6 ? 0 : x));
};
const showOut = (o, x, s) => (o.fmt ? o.fmt(x, s) : o.plain ? sig(x) + (o.unit === "%" ? "%" : "\u202f" + o.unit) : si(x, o.unit));

// How an output responds to a slider: recomputed with that slider's value doubled. `local` asks only about a small nudge.
function response(lab, s, v, o, local) {
  const x = s[v.id], y = o.f(s);
  if (!isFinite(y)) return ["none", "\u2013"];
  if (v.lin) {
    const h = Math.max((v.max - v.min) * 0.002, v.step), a = o.f({ ...s, [v.id]: Math.max(v.min, x - h) }), b = o.f({ ...s, [v.id]: Math.min(v.max, x + h) }), scale = Math.max(Math.abs(y), Math.abs(a), Math.abs(b), 1e-300);
    if (!isFinite(a) || !isFinite(b)) return ["none", "\u2013"];
    if (Math.abs(a - y) / scale < 1e-6 && Math.abs(b - y) / scale < 1e-6) return ["none", t("no effect")];
    const d = (b - a) / scale;
    return Math.abs(d) < 1e-6 ? ["some", t("turning point")] : d > 0 ? ["some", t("rises")] : ["some", t("falls")];
  }
  if (!x) return ["none", "\u2013"];
  if (Math.abs(y) < 1e-300) return Math.abs(o.f({ ...s, [v.id]: x * 2 })) > 1e-300 ? ["strong", t("rises from 0")] : ["none", t("stays 0")];
  const at = (k) => o.f({ ...s, [v.id]: x * k }), slope = Math.log(Math.abs(at(1.0005) / at(0.9995))) / Math.log(1.0005 / 0.9995), m = at(2) / y;
  if (local ? Math.abs(slope) < 0.004 : Math.abs(m - 1) < 0.003) return ["none", t("no effect")];
  if (!isFinite(m)) return ["strong", "\u2192 \u221e"];
  if (Math.abs(m) < 1e-4) return ["strong", "\u2192 0"];
  return [Math.abs(m) >= 2.9 || Math.abs(m) <= 0.34 || m < 0 ? "strong" : "some", (m < 0 ? t("flips, ") : "") + "\u00d7" + sig(Math.abs(m), 2)];
}

// ---------- Plots ----------
const stepFor = (lo, hi, n) => { const raw = (hi - lo) / n, p = 10 ** Math.floor(Math.log10(raw)); return ([1, 2, 2.5, 5].find((m) => m * p >= raw * 0.9999) || 10) * p; };
const ticksFor = (lo, hi, n = 4) => { const st = stepFor(lo, hi, n), out = []; for (let t = Math.ceil(lo / st - 1e-9) * st; t <= hi + st * 1e-6; t += st) out.push(Math.abs(t) < st * 1e-9 ? 0 : t); return out; };
const decades = (lo, hi, most) => { const a = Math.ceil(Math.log10(lo) - 1e-9), b = Math.floor(Math.log10(hi) + 1e-9), st = Math.ceil((b - a + 1) / most), out = []; for (let e = b; e >= a; e -= st) out.unshift(10 ** e); return out; };
function drawPlot(svg, plot, s, u) {
  const w = svg.clientWidth || 420, h = 216; svg.setAttribute("viewBox", `0 0 ${w} ${h}`);
  if (plot.smith) return drawSmith(svg, s, w, h);
  if (plot.polar) return drawPolar(svg, plot, s, w, h);
  const L0 = 62, R0 = w - 14, T0 = plot.key ? 26 : 28, B0 = h - 42, X = plot.x, n = plot.fine ? 800 : 160;
  const xs = Array.from({ length: n + 1 }, (_, i) => (X.log ? X.min * (X.max / X.min) ** (i / n) : X.min + ((X.max - X.min) * i) / n));
  if (plot.band) { const a = plot.band(s)[1]; if (a > X.min && a < X.max) { xs.push(a); xs.sort((p, q) => p - q); } }
  const rows = plot.curves.map((c) => xs.map((x) => c.f(s, x, u)));
  let lo, hi;
  if (plot.logY) [lo, hi] = plot.logY; else {
    const f = plot.fixed && plot.fixed(s); const flat = rows.flat().filter(isFinite);
    hi = f ?? Math.max(...flat, 0); lo = f !== undefined ? (Math.min(...flat) < -1e-9 * f ? -f : 0) : Math.min(...flat, 0);
    if (hi === lo) { hi = 1; lo = 0; }
    if (f === undefined) { const g = stepFor(lo, hi, 3); hi = Math.ceil(hi / g - 1e-6) * g; lo = Math.floor(lo / g + 1e-6) * g; }
  }
  const px = (x) => L0 + (R0 - L0) * (X.log ? Math.log(x / X.min) / Math.log(X.max / X.min) : (x - X.min) / (X.max - X.min));
  const py = (y) => { const t = plot.logY ? Math.log(Math.max(y, lo) / lo) / Math.log(hi / lo) : (y - lo) / (hi - lo); return B0 - (B0 - T0) * Math.min(1, Math.max(0, t)); };
  const out = [];
  if (plot.band) { const [a, b, text] = plot.band(s), wide = px(b) - px(a); out.push(`<rect class="band" x="${px(a)}" y="${T0}" width="${wide}" height="${B0 - T0}"/>`); if (wide > 92) out.push(`<text class="lab" x="${px(b) - 6}" y="${B0 - 8}" text-anchor="end">${t(text)}</text>`); }
  const yt = plot.logY ? decades(lo, hi, 5) : ticksFor(lo, hi, 3), big = Math.max(Math.abs(lo), Math.abs(hi));
  const unit = PRE.find(([k]) => big >= k * 0.99999) || PRE[PRE.length - 1], scaled = plot.unit && !plot.bare && !["%", "\u00d7", "\u00b0"].includes(plot.unit);
  for (const y of yt) out.push(`<path class="${y === 0 ? "axis" : "grid"}" d="M${L0} ${py(y)}H${R0}"/><text x="${L0 - 7}" y="${py(y) + 4}" text-anchor="end">${plot.logY ? plot.unit === "%" ? (y >= 0.01 ? y : "0.0001") + "%" : si(y).replace(/\s/g, "") : sig(scaled ? y / unit[0] : y) + (["\u00d7", "\u00b0", "%"].includes(plot.unit) ? plot.unit : "")}</text>`);
  const xt = X.log ? decades(X.min, X.max, w < 360 ? 4 : 6) : ticksFor(X.min * X.k, X.max * X.k, w < 360 ? 3 : X.max === 360 ? 4 : 5).map((t) => t / X.k);
  if (X.max === 360) xt.splice(0, 9, 0, 90, 180, 270, 360);
  for (const x of xt) out.push(`<path class="axis" d="M${px(x)} ${B0}v4"/><text x="${px(x)}" y="${B0 + 20}" text-anchor="${R0 - px(x) < 4 && sig(x * X.k).length > 4 ? "end" : "middle"}">${sig(x * X.k)}</text>`);
  out.push(`<text x="${(L0 + R0) / 2}" y="${h - 5}" text-anchor="middle">${t(X.label)}</text>`);
  if (scaled || plot.bare) out.push(`<text x="4" y="11">${plot.bare || plot.logY ? t(plot.unit) : unit[1] + plot.unit}</text>`);
  if (plot.rule) out.push(`<path class="rule" d="M${L0} ${py(plot.rule[0])}H${R0}"/><text class="lab" x="${plot.rule[2] ? L0 + 4 : R0 - 2}" y="${py(plot.rule[0]) - 5}" text-anchor="${plot.rule[2] ? "start" : "end"}">${t(plot.rule[1])}</text>`);
  if (plot.marks) for (const [x, text] of plot.marks(s)) out.push(`<path class="rule" d="M${px(x)} ${T0}V${B0}"/><text class="lab" x="${px(x) + 4}" y="${T0 + 10}">${t(text)}</text>`);
  rows.forEach((row, i) => out.push(`<path class="curve t${plot.curves[i].tone}${plot.curves[i].thin ? " thin" : ""}" d="${row.map((y, j) => (isFinite(y) ? (j && isFinite(row[j - 1]) ? "L" : "M") + px(xs[j]).toFixed(1) + " " + py(y).toFixed(1) : "")).join("")}"/>`));
  if (plot.key) { let x = R0; for (const [tone, text] of [...plot.key].reverse()) { const name = t(text), wide = name.length * 6.9 + 24; x -= wide; out.push(`<path class="curve t${tone}" d="M${x} 10h16"/><text x="${x + 20}" y="14">${name}</text>`); x -= 12; } }
  const cx = plot.cursor ? plot.cursor(s, u) : X.id !== undefined ? s[X.id] : null;
  if (cx !== null && cx >= X.min && cx <= X.max) {
    const c = plot.curves[plot.curves.length > 2 ? 2 : 0]; out.push(`<path class="cursor" d="M${px(cx)} ${T0}V${B0}"/>`);
    for (const c2 of plot.cursor ? plot.curves : [c]) out.push(`<circle class="dot t${c2.tone}" cx="${px(cx)}" cy="${py(c2.f(s, cx, u))}" r="5"/>`);
  }
  svg.innerHTML = out.join("");
  svg._at = (x) => { const t = Math.min(1, Math.max(0, (x - L0) / (R0 - L0))); return X.log ? X.min * (X.max / X.min) ** t : X.min + (X.max - X.min) * t; };
}
// Strength in every direction round a line: the lobes of an antenna or the squashed field of a fast charge.
function drawPolar(svg, plot, s, w, h) {
  const cx = w / 2, cy = h / 2, R = h / 2 - 22, n = 360, v = Array.from({ length: n + 1 }, (_, i) => Math.abs(plot.f(s, (TAU * i) / n))), top = Math.max(...v, plot.ghost ? 1 : 0) || 1;
  const p = (o, r) => { const a = plot.up ? Math.PI / 2 - o : o; return `${(cx + R * r * Math.cos(a)).toFixed(1)} ${(cy - R * r * Math.sin(a)).toFixed(1)}`; }, o = plot.at(s), now = Math.abs(plot.f(s, o)) / top;
  svg.innerHTML = `<path class="axis" d="M${p(0, 1.12)}L${p(Math.PI, 1.12)}"/><circle class="grid" cx="${cx}" cy="${cy}" r="${R}"/>${plot.ghost ? `<circle class="rule" cx="${cx}" cy="${cy}" r="${(R / top).toFixed(1)}"/>` : ""}` +
    `<path class="curve t${plot.tone}" d="M${v.map((r, i) => p((TAU * i) / n, r / top)).join("L")}Z"/><path class="cursor" d="M${cx} ${cy}L${p(o, 1)}"/><circle class="dot t${plot.tone}" cx="${p(o, now).split(" ")[0]}" cy="${p(o, now).split(" ")[1]}" r="5"/>` +
    `<text x="0" y="14">${t(plot.axis)}</text>${plot.also ? `<text x="0" y="${h - 6}">${t(plot.also)}</text>` : ""}`;
}

const cxDiv = cx.div;
// Smith chart: every point inside the circle is one reflection, and the grid reads it as an impedance.
function drawSmith(svg, s, w, h) {
  const cx = w / 2, cy = h / 2 + 4, R = h / 2 - 14, pt = ([a, b]) => `${(cx + R * a).toFixed(1)} ${(cy - R * b).toFixed(1)}`, g = (r, x) => cxDiv([r - 1, x], [r + 1, x]), out = [];
  for (const r of [0.2, 0.5, 1, 2, 5]) out.push(`<circle class="grid" cx="${(cx + (R * r) / (1 + r)).toFixed(1)}" cy="${cy}" r="${(R / (1 + r)).toFixed(1)}"/>`);
  for (const x of [0.2, 0.5, 1, 2, 5]) for (const k of [1, -1]) out.push(`<path class="grid" d="M${Array.from({ length: 41 }, (_, i) => pt(g((i / 40) ** 3 * 60, k * x))).join("L")}"/>`);
  out.push(`<path class="axis" d="M${cx - R} ${cy}H${cx + R}"/><circle class="axis" cx="${cx}" cy="${cy}" r="${R}"/>`, `<circle class="curve tS thin" cx="${cx}" cy="${cy}" r="${(R * slot.size(s)).toFixed(1)}"/>`);
  const a = slot.at(s, 0), n = 60, arc = Array.from({ length: n + 1 }, (_, i) => slot.at(s, (s.x * i) / n)), b = arc[n];
  out.push(`<path class="curve tS" d="M${arc.map(pt).join("L")}"/>`, ...[[a, "K", "load"], [b, "S", "probe"]].map(([q, tone, name]) => { const [x, y] = pt(q).split(" ").map(Number), left = q[0] > 0.45; return `<circle class="dot t${tone}" cx="${x}" cy="${y}" r="5"/><text class="lab" x="${left ? x - 9 : x + 9}" text-anchor="${left ? "end" : "start"}" y="${y + (name === "load" ? -7 : 16)}">${t(name)}</text>`; }));
  out.push(`<text x="${cx - R - 6}" y="${cy + 4}" text-anchor="end">${t("short")}</text><text x="${cx + R + 16}" y="${cy + 4}">${t("open")}</text>`);
  svg.innerHTML = out.join("");
}

// ---------- A lesson page ----------
function openLab(lab) {
  const s = states[lab.id], rig = RIGS[lab.rig](), byId = Object.fromEntries(lab.vars.map((v) => [v.id, v])), index = LABS.indexOf(lab);
  const u = { angle: rig.animated ? 0.9 : 0, turn: (id) => share(byId[id], s[id]), last: null, moved: false };
  const next = LABS[index + 1], presets = lab.presets || [{ name: "The book\u2019s values", set: Object.fromEntries(lab.vars.map((v) => [v.id, v.init])) }];
  u.base = presets[0];
  main.innerHTML = `
  <article class="lab" data-lab="${lab.id}">
    <header class="head">
      <h1>${t(lab.title)}</h1>
      <div class="law">${mathml(lab.eq, true)}</div>
      <p class="plain">${vars(lab.plain)}</p>
    </header>
    <section class="stage-wrap" aria-label="${t("Machine")}">
      <div class="stage iso${rig.drag ? " draggable" : ""}"><svg class="iso-svg" viewBox="0 0 ${VW} ${VH}" role="img" aria-label="${esc(t(rig.label))}">${rig.layers.map(() => "<g></g>").join("")}<g class="pins"></g></svg></div>
      <ol class="parts">${rig.tags(s, u).map(([name]) => `<li>${t(name)}</li>`).join("")}</ol>
      <p class="cause" aria-live="polite"></p>
      <p class="note"></p>
    </section>
    <section class="panel">
      <div class="problem"><h2>${t("The problem")}</h2><p>${vars(lab.ask)}</p><p class="src">${t(lab.src)}, ${/and/.test(lab.page) ? t("pages") : t("page")} ${String(lab.page).replace("and", t("and"))}, ${t("reworded")}</p></div>
      <div class="predict"><h2>${t("Predict first")}</h2>${choice(lab.predict, "p-" + lab.id)}</div>
      <form class="knobs" aria-label="${t("Settings")}">${lab.vars.map((v) => `
        <div class="knob"><label for="${lab.id}-${v.id}"><i>${symbol(v.sym)}</i> ${t(v.name)}</label><output for="${lab.id}-${v.id}"></output>
        <input type="range" id="${lab.id}-${v.id}" data-var="${v.id}" min="0" max="1000" step="1"></div>`).join("")}
        <div class="tools">${presets.map((p, i) => `<button type="button" data-preset="${i}">${t(p.name)}</button>`).join("")}${rig.animated ? `<button type="button" data-act="pause"></button>` : ""}</div>
      </form>
      <div class="reads"><h2>${t("Readings")}</h2><dl>${lab.outs.map((o, i) => `<div data-read="${i}"${o.strong ? ' class="strong"' : ""}><dt data-same=" (${t("unchanged")})">${t(o.name)}</dt><dd class="t${o.tone}"></dd></div>`).join("")}</dl><p class="versus"></p></div>
    </section>
    <section class="effects">
      <h2>${t("What each slider does to each reading")}</h2>
      <p>${t("Each cell shows what happens to the reading if that setting is doubled from where it is now.")}${lab.vars.some((v) => v.lin) ? " " + t("Where doubling would make no sense, as with a position or an angle, it shows which way the reading moves as the slider goes up.") : ""}</p>
      <div class="scroll"><table><thead><tr><th scope="col">${t("Reading")}</th><th scope="col">${t("Now")}</th>${lab.vars.map((v) => `<th scope="col" data-col="${v.id}"><i>${symbol(v.sym)}</i></th>`).join("")}</tr></thead>
      <tbody>${lab.outs.map((o, i) => `<tr${o.strong ? ' class="strong"' : ""}><th scope="row" class="name">${t(o.name)}</th><td class="now t${o.tone}" data-out="${i}"></td>${lab.vars.map((v) => `<td data-col="${v.id}" data-cell="${i}"></td>`).join("")}</tr>`).join("")}</tbody></table></div>
    </section>
    <section class="plots">${lab.plots.map((p, i) => `<figure><figcaption>${t(p.title)}</figcaption><svg data-plot="${i}" class="plot${p.drag ? " drag" : ""}" role="img" aria-label="${esc(t(p.title))}"></svg></figure>`).join("")}</section>
    <section class="work">
      <h2>${t("Working the problem")}</h2>
      <ol>${lab.steps.map((st, i) => `<li><div><h3>${t(st.h)}</h3><p>${vars(st.p)}</p></div><div class="eq" data-step="${i}"></div></li>`).join("")}</ol>
      <p class="answer"><b>${t("The book\u2019s answer")}</b> ${vars(lab.answer)}</p>
    </section>
    <section class="tasks">
      <h2>${t("Try it on the machine")}</h2>
      <ul>${lab.tasks.map((k, i) => `<li data-task="${i}"><span class="tick" aria-hidden="true"></span><div><p>${vars(k.t)}</p><p class="why" hidden>${vars(k.why)}</p></div></li>`).join("")}</ul>
    </section>
    <section class="last"><div><h2>${t("Check")}</h2>${choice(lab.check, "q-" + lab.id)}</div><div><h2>${t("In short")}</h2><p>${vars(lab.recap)}</p></div></section>
    <p class="next"><a href="#${next ? next.id : "check"}">${next ? T("Next: {0}", t(next.title)) : t("Next: all the checks on one page")}</a></p>
  </article>`;
  const pins = $(".pins", main), layers = [...$(".stage svg", main).children].slice(0, -1), keys = layers.map(() => null), note = $(".note", main);
  const inputs = [...main.querySelectorAll("[data-var]")], outs = [...main.querySelectorAll("[data-out]")], plots = [...main.querySelectorAll("[data-plot]")], reads = [...main.querySelectorAll("[data-read]")];
  const me = { lab, stop: false, paused: calm.matches };
  live = me;
  const drawRig = () => rig.layers.forEach((layer, i) => { const k = String(layer.key(s, u)); if (k !== keys[i]) { keys[i] = k; layers[i].innerHTML = layer.draw(s, u); } }) || drawPins();
  const drawPins = () => { const html = rig.tags(s, u).map(([, at], i) => { const [x, y] = K.iso(at, rig.P); return `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="11"/><text x="${x.toFixed(1)}" y="${(y + 0.5).toFixed(1)}">${i + 1}</text>`; }).join(""); if (pins._h !== html) pins.innerHTML = pins._h = html; };
  const drawPlots = (moving) => plots.forEach((svg, i) => { const p = lab.plots[i]; if (!moving || p.cursor) drawPlot(svg, p, s, u); });
  const markTasks = () => lab.tasks.forEach((t, i) => {
    if (u.moved && !done[lab.id][i] && t.ok(s, u)) { done[lab.id][i] = true; keep(); drawNav(); }
    const li = $(`[data-task="${i}"]`, main); li.toggleAttribute("data-done", !!done[lab.id][i]); $(".why", li).hidden = !done[lab.id][i];
  });
  let settled = 0;
  function update(final) {
    for (const el of inputs) { const v = byId[el.dataset.var]; el.value = Math.round(share(v, s[v.id]) * 1000); el.style.setProperty("--p", share(v, s[v.id]) * 100 + "%"); const text = v.show(s[v.id], s); el.previousElementSibling.textContent = text; el.setAttribute("aria-valuetext", text); }
    lab.outs.forEach((o, i) => {
      const value = showOut(o, o.f(s), s), read = reads[i], then = { ...s, ...u.base.set }, was = showOut(o, o.f(then), then);
      outs[i].textContent = value; read.lastElementChild.innerHTML = `${esc(value)}${was === value ? "" : `<small>${esc(was)}</small>`}`;
      read.toggleAttribute("data-still", !!u.last && still(o));
      for (const v of lab.vars) { const cell = $(`[data-cell="${i}"][data-col="${v.id}"]`, main), [kind, text] = response(lab, s, v, o); cell.textContent = text; cell.dataset.kind = kind; }
    });
    const off = lab.vars.some((v) => Math.abs(s[v.id] - (u.base.set[v.id] ?? v.init)) > v.step * 0.01);
    $(".versus", main).textContent = off ? (presets.length > 1 ? T("Small numbers: the setup \u201c{0}\u201d.", t(u.base.name)) : t("Small numbers: with the book\u2019s values.")) : "";
    main.querySelectorAll("[data-preset]").forEach((b) => b.setAttribute("aria-pressed", String(!off && presets[b.dataset.preset] === u.base)));
    $(".cause", main).innerHTML = causeLine();
    main.querySelectorAll("[data-col]").forEach((c) => c.toggleAttribute("data-on", c.dataset.col === u.last));
    lab.steps.forEach((st, i) => { const box = $(`[data-step="${i}"]`, main), html = mathml(st.eq(s), true); if (box._h !== html) box.innerHTML = box._h = html; });
    const text = vars(lab.note(s)); if (note._h !== text) note.innerHTML = note._h = text;
    drawRig(); drawPlots(false);
    clearTimeout(settled); if (final) markTasks(); else settled = setTimeout(() => live === me && markTasks(), 350);
  }
  // One line that says what the last move did: which readings went up, which went down, which held still.
  let from = null, idle = 0;
  const still = (o) => { const a = o.f(from || s), b = o.f(s), k = Math.max(Math.abs(a), Math.abs(b), 1e-300); return from && Math.abs(s[u.last] - from[u.last]) > 0 && (Math.abs(b - a) / k < 2e-3 || k < 1e-14); };
  function causeLine() {
    if (!from || !u.last) return vars("Move a slider to see what it changes.");
    const v = byId[u.last], up = [], down = [], same = [];
    if (Math.abs(s[v.id] - from[v.id]) < v.step * 0.01) return "&nbsp;";
    lab.outs.forEach((o) => { const a = o.f(from), b = o.f(s), k = Math.max(Math.abs(a), Math.abs(b), 1e-300); if (!isFinite(a) || !isFinite(b)) return; (still(o) ? same : b > a ? up : down).push(t(o.name)); });
    const part = (word, list) => (list.length ? `<span><b>${t(word)}</b> ${esc(list.join("; "))}</span>` : "");
    return `<span><b>${esc(t(v.name))} ${s[v.id] > from[v.id] ? "\u2191" : "\u2193"}</b></span>${part("Up:", up)}${part("Down:", down)}${part("Unchanged:", same)}`;
  }
  const set = (id, x) => { const v = byId[id]; if (!from || u.last !== id || !idle) from = { ...s }; clearTimeout(idle); idle = setTimeout(() => (idle = 0), 900); s[id] = Math.min(v.max, Math.max(v.min, x)); u.last = id; u.moved = true; ask(); };
  let queued = false;
  const ask = () => { if (!queued) { queued = true; requestAnimationFrame(() => { queued = false; if (live === me) update(); }); } };
  inputs.forEach((el) => {
    el.addEventListener("input", () => set(el.dataset.var, valueAt(byId[el.dataset.var], el.value / 1000)));
    el.addEventListener("keydown", (e) => {   // one arrow press moves by one real step, not by a thousandth of the track
      const dir = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 }[e.key], v = byId[el.dataset.var]; if (!dir) return;
      e.preventDefault(); set(v.id, v.log ? valueAt(v, share(v, s[v.id]) + dir * 0.01) : valueAt(v, share(v, s[v.id] + dir * v.step)));
    });
  });
  $(".knobs", main).addEventListener("submit", (e) => e.preventDefault());
  main.querySelectorAll("[data-preset]").forEach((b) => b.addEventListener("click", () => { u.base = presets[b.dataset.preset]; lab.vars.forEach((v) => (s[v.id] = u.base.set[v.id] ?? v.init)); u.last = null; from = null; u.moved = false; update(); }));
  wireChoice(main, () => {});
  const pause = $('[data-act="pause"]', main);
  const sayPause = () => { if (pause) pause.textContent = me.paused ? t("Play") : t("Pause"); };
  pause?.addEventListener("click", () => { me.paused = !me.paused; sayPause(); if (!me.paused) run(); });
  sayPause();
  // Drag the probe on the machine itself
  const stage = $(".stage", main);
  if (rig.drag) {
    let grab = null; const d = rig.drag, unit = () => (typeof d.unit === "function" ? d.unit(s) : d.unit);
    stage.addEventListener("pointerdown", (e) => { grab = { x: e.clientX, y: e.clientY, v: s[d.id] }; stage.setPointerCapture(e.pointerId); });
    stage.addEventListener("pointermove", (e) => {
      if (!grab) return;
      const ax = K.axisVector(rig.P, d.axis), k = VW / stage.clientWidth, dx = (e.clientX - grab.x) * k, dy = (e.clientY - grab.y) * k, v = byId[d.id];
      const x = grab.v + (dx * ax[0] + dy * ax[1]) / (ax[0] ** 2 + ax[1] ** 2) / unit(); set(d.id, valueAt(v, share(v, Math.min(v.max, Math.max(v.min, x)))));
    });
    for (const end of ["pointerup", "pointercancel"]) stage.addEventListener(end, () => (grab = null));
  }
  plots.forEach((svg, i) => {
    const p = lab.plots[i]; if (!p.drag) return; let on = false; const v = byId[p.drag];
    const go = (e) => { const x = svg._at(e.clientX - svg.getBoundingClientRect().left); set(v.id, valueAt(v, share(v, Math.min(v.max, Math.max(v.min, x))))); };
    svg.addEventListener("pointerdown", (e) => { on = true; svg.setPointerCapture(e.pointerId); go(e); });
    svg.addEventListener("pointermove", (e) => on && go(e));
    for (const end of ["pointerup", "pointercancel"]) svg.addEventListener(end, () => (on = false));
  });
  me.sizes = new ResizeObserver(() => live === me && drawPlots(false)); plots.forEach((p) => me.sizes.observe(p));
  // Animation: a slowed clock. The generator's loop follows its speed slider; the rest turn at one steady rate.
  let frame = 0, last = 0, seen = true;
  function tick(now) {
    frame = 0; if (live !== me || me.paused || !seen) { last = 0; return; }
    const dt = last ? Math.min(0.05, (now - last) / 1000) : 0; last = now;
    const rate = rig.rate ? rig.rate(s) : rig.slow;
    if (rate && dt) { u.angle = (((u.angle + TAU * rate * dt) % TAU) + TAU) % TAU; drawRig(); drawPlots(true); }
    frame = requestAnimationFrame(tick);
  }
  const run = () => { if (rig.animated && !frame && !me.paused && seen) frame = requestAnimationFrame(tick); };
  me.eye = new IntersectionObserver((es) => { seen = es[es.length - 1].isIntersecting; run(); }); me.eye.observe(main.firstElementChild);
  update(); markTasks(); run();
}

// ---------- Questions: the prediction at the start, the check at the end, and all the checks together ----------
const bank = (key) => (key.startsWith("p-") ? guesses : answers), idOf = (key) => key.slice(2), itemOf = (key) => { const l = LABS.find((x) => x.id === idOf(key)); return key.startsWith("p-") ? l.predict : l.check; };
const choice = (q, key) => `<fieldset data-choice="${key}"><legend>${vars(q.q)}</legend>${q.a.map((text, j) => `<label><input type="radio" name="${key}" id="${key}-${j}" value="${j}"><span>${vars(text)}</span></label>`).join("")}<p class="why" aria-live="polite" hidden></p></fieldset>`;
function paintChoice(box, link) {
  const key = box.dataset.choice, q = itemOf(key), a = bank(key)[idOf(key)], why = $(".why", box), l = LABS.find((x) => x.id === idOf(key));
  box.querySelectorAll("input").forEach((el, j) => { el.checked = a === j; el.parentElement.dataset.mark = a === undefined ? "" : j === q.c ? "right" : j === a ? "wrong" : ""; });
  why.hidden = a === undefined; if (a === undefined) return;
  const tryIt = key.startsWith("p-") ? ` ${T("Now move {0} and watch.", `<i>${symbol(l.vars.find((v) => v.id === q.id).sym)}</i>`)}` : link ? ` <a href="#${l.id}">${t("Open the lesson")}</a>` : "";
  why.innerHTML = `<b>${a === q.c ? t("Right.") : t("Not quite.")}</b> ${vars(q.why)}${tryIt}`;
}
function wireChoice(root, after, link) {
  root.querySelectorAll("[data-choice]").forEach((box) => { paintChoice(box, link); box.addEventListener("change", (e) => { const key = box.dataset.choice; bank(key)[idOf(key)] = +e.target.value; keep(); paintChoice(box, link); drawNav(); after(); }); });
}
function openCheck() {
  live = null;
  main.innerHTML = `<article class="check"><section class="quiz"><h1>${t("Every check on one page")}</h1><p class="score" aria-live="polite"></p>
      <ol>${LABS.map((l) => `<li>${choice(l.check, "q-" + l.id)}</li>`).join("")}</ol>
      <button type="button" data-act="again">${t("Clear my answers")}</button></section></article>`;
  const score = () => { const list = LABS.filter((l) => answers[l.id] !== undefined), right = list.filter((l) => answers[l.id] === l.check.c).length; $(".score", main).textContent = list.length === LABS.length ? T("{0} of {1} right", right, list.length) : list.length ? T("{0} right out of {1} answered, {2} to go", right, list.length, LABS.length - list.length) : T("{0} questions, one from each lesson", LABS.length); };
  wireChoice(main, score, true); score();
  $('[data-act="again"]', main).addEventListener("click", () => { for (const k in answers) delete answers[k]; keep(); main.querySelectorAll("[data-choice]").forEach((b) => paintChoice(b, true)); score(); drawNav(); });
}

// ---------- Navigation: a row of chapters, then the lessons of the open chapter ----------
const chapterRow = $("#chapters");
function drawNav() {
  const id = location.hash.slice(1), here = id === "check" ? null : LABS.find((l) => l.id === id) || LABS[0], count = (n, of) => `<small>${n}<span class="sr"> ${t("done")}</span>/${of}</small>`;
  const got = (l) => done[l.id].filter(Boolean).length;
  chapterRow.innerHTML = CHAPTERS.map(([n, name]) => { const list = LABS.filter((l) => l.ch === n); return `<li><a href="#${list[0].id}"${here?.ch === n ? ' aria-current="true"' : ""}><b>${n}</b> ${t(name)}${list.every((l) => got(l) === l.tasks.length) ? `<small>\u2713<span class="sr"> ${t("done")}</span></small>` : ""}</a></li>`; }).join("") +
    `<li><a href="#check"${here ? "" : ' aria-current="page"'}>${t("Check")}${count(LABS.filter((l) => answers[l.id] !== undefined).length, LABS.length)}</a></li>`;
  nav.hidden = !here;
  nav.innerHTML = here ? LABS.filter((l) => l.ch === here.ch).map((l) => `<li><a href="#${l.id}"${l === here ? ' aria-current="page"' : ""}>${t(l.nav)}${count(got(l), l.tasks.length)}</a></li>`).join("") : "";
}
function route(first) {
  const id = location.hash.slice(1) || LABS[0].id;
  if (live) { live.sizes.disconnect(); live.eye.disconnect(); }
  const lab = LABS.find((l) => l.id === id);
  if (id === "check") openCheck(); else openLab(lab || LABS[0]);
  drawNav();
  for (const row of [chapterRow, nav]) { const cur = $("[aria-current]", row); if (cur) row.scrollLeft = Math.max(0, cur.parentElement.offsetLeft - 24); }
  if (first !== true) { scrollTo(0, 0); $("h1", main).tabIndex = -1; $("h1", main).focus({ preventScroll: true }); }
}
addEventListener("hashchange", route);
const hot = window.claude?.hot;
hot?.snapshot?.(() => ({ states, done, answers, guesses, lang: LANG }));
// ---------- Language ----------
const picker = $("#lang"), foot = $("#foot"), footText = foot.textContent;
picker.innerHTML = Object.entries(LANGS).map(([k, n]) => `<option value="${k}">${n}</option>`).join("");
function setLang(l, redraw) {
  LANG = LANGS[l] ? l : "en"; picker.value = LANG;
  document.documentElement.lang = LANG === "tl" ? "fil" : LANG;
  document.title = t("Electromagnetics at the bench"); picker.setAttribute("aria-label", t("Language")); $(".top").setAttribute("aria-label", t("Lessons"));
  foot.innerHTML = esc(t(footText)).replace(/\*([^*]+)\*/g, "<cite>$1</cite>");
  if (redraw) { const y = scrollY; route(true); scrollTo(0, y); keep(); }
}
picker.addEventListener("change", () => setLang(picker.value, true));
const start = (d) => { setLang(d?.lang || saved.lang); if (d?.states) for (const id in d.states) if (states[id]) for (const k in d.states[id]) if (k in states[id]) states[id][k] = d.states[id][k]; for (const [a, b] of [[done, d?.done], [answers, d?.answers], [guesses, d?.guesses]]) if (b) Object.assign(a, b); route(true); };
hot?.ready ? hot.ready(start) : start(hot?.data ?? {});
