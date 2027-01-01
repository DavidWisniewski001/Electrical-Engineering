// The page: builds each problem from STR, PROBLEMS, M (model) and FIG (drawings).
(() => {
  const $ = (s, el = document) => el.querySelector(s), U = STR.ui, app = $("#app");
  const calm = matchMedia("(prefers-reduced-motion: reduce)"), dark = matchMedia("(prefers-color-scheme: dark)");
  const minus = (s) => s.replace(/^-(?=[0.]*$)/, "").replace("-", "−");
  const f = {
    n: (v, d = 2) => minus(v.toFixed(d).replace(/(\.\d*?)0+$/, "$1").replace(/\.$/, "")),
    sig: (v) => (v === 0 ? "0" : Math.abs(v) < 0.001 ? minus(v.toFixed(6)) : minus(String(+v.toPrecision(3)))),
    bin: (v, n) => v.toString(2).padStart(n, "0"),
  };
  const theme = () => document.body.setAttribute("data-theme", dark.matches ? "dark" : "light");
  theme(); dark.addEventListener("change", theme);
  const plain = (s) => s.replace(/<[^>]+>/g, "");

  let index = 0, cfg, text, input, result, bookResult, shown, frame = 0, timer = 0;

  const read = (spec, o) => (spec.get ? spec.get(o) : o[spec.k]);
  const show = (spec, o) => {
    const v = read(spec, o);
    if (v === null) return spec.none;
    if (spec.show) return spec.show(o, f);
    if (spec.text) return v;
    if (spec.say) return spec.say[v];
    return (spec.d === undefined ? v.toLocaleString("en").replace("-", "−") : f.n(v, spec.d)) + (spec.unit ? ` ${spec.unit}` : "");
  };

  /* Navigation */
  document.title = STR.title;
  const items = PROBLEMS.map((p) => STR.problems[p.id]);
  $("#title").textContent = STR.title; $("#intro").textContent = STR.intro; $("#book").innerHTML = STR.book;
  $("#nav").innerHTML = STR.groups.map((g, n) => `<h2>${g}</h2><ul>${PROBLEMS.map((p, k) => (items[k].group === n ? `<li><a href="#${p.id}">${items[k].title}</a></li>` : "")).join("")}</ul>`).join("");
  $("#pick").innerHTML = `<label for="jump">${U.choose}</label><select id="jump">${STR.groups.map((g, n) => `<optgroup label="${g}">${PROBLEMS.map((p, k) => (items[k].group === n ? `<option value="${p.id}">${items[k].title}</option>` : "")).join("")}</optgroup>`).join("")}</select>`;
  $("#jump").addEventListener("change", (e) => { location.hash = e.target.value; });

  /* Controls */
  const nameOf = (v) => (text.names && text.names[v]) || (v === 0 && cfg && input ? "0" : String(v));
  function control(c) {
    const [sym, name, unit = "", added] = text.controls[c.key], id = `c-${c.key}`;
    const label = `${sym ? `<i class="sym">${sym}</i> ` : ""}${name}${added ? ` <small>${U.added}</small>` : ""}`;
    if (c.type === "range") return `<div class="control"><label for="${id}">${label}</label><output for="${id}" id="${id}-v"></output><input type="range" id="${id}" data-key="${c.key}" min="${c.min}" max="${c.max}" step="${c.step}">${c.play ? `<button type="button" class="plain" data-play="${c.key}">${U.play}</button>` : ""}</div>`;
    if (c.type === "select") return `<div class="control"><label for="${id}">${label}</label><select id="${id}" data-key="${c.key}">${c.options.map((o) => `<option>${o}</option>`).join("")}</select></div>`;
    if (c.type === "set") return `<fieldset class="control choice"><legend>${label}</legend><div class="segments wrap">${Array.from({ length: 8 }, (_, k) => `<label><input type="checkbox" data-key="set" data-bit="${k}"><span>${f.bin(k, 3)}</span></label>`).join("")}</div></fieldset>`;
    const onOff = c.key === "pull" || c.key === "limit";
    return `<fieldset class="control choice"><legend>${label}${unit ? `, ${unit}` : ""}</legend><div class="segments">${c.options.map((o) => `<label><input type="radio" name="${id}" data-key="${c.key}" value="${o}"><span>${onOff ? [U.off, U.on][o] : nameOf(o)}</span></label>`).join("")}</div></fieldset>`;
  }
  const quiz = (q, id) => `<fieldset class="quiz" data-quiz="${id}"><legend>${q.q}</legend>${q.options.map(([t], k) => `<label><input type="radio" name="${id}" value="${k}"><span>${t}</span></label>`).join("")}<p class="answer" role="status"></p></fieldset>`;

  function open(k, focus) {
    stop(); index = k; cfg = PROBLEMS[k]; text = items[k];
    input = { ...cfg.start }; bookResult = M[cfg.id](cfg.start); shown = null;
    const last = PROBLEMS[k + 1], ends = !last || items[k + 1].group !== text.group;
    document.querySelectorAll("#nav a").forEach((a, n) => (n === k ? a.setAttribute("aria-current", "page") : a.removeAttribute("aria-current")));
    $("#jump").value = cfg.id;
    app.innerHTML = `
      <header><h1 tabindex="-1">${text.title}</h1><p class="source">${text.source}</p></header>
      <div class="prose">${text.problem.map((p) => `<p>${p}</p>`).join("")}</div>
      ${text.warn ? `<p class="warn" role="note"><strong>${U.danger}</strong> ${text.warn}</p>` : ""}
      <section><h2>${U.predict}</h2>${quiz(text.predict, "predict")}</section>
      <section class="lab" aria-label="${U.controls}">
        <figure><div id="figure"></div><figcaption>${text.figure}</figcaption></figure>
        <div class="panel"><div class="controls">${cfg.controls.map(control).join("")}</div><button type="button" id="reset">${text.added ? U.startValues : U.reset}</button></div>
        <p id="cause" role="status"></p>
        <div class="data"><div class="results"><table><caption>${U.results}</caption><thead><tr><th scope="col">${U.quantity}</th><th scope="col">${U.now}</th><th scope="col">${text.added ? U.startValues : U.bookCol}</th></tr></thead><tbody id="rows"></tbody></table></div><div id="plot"></div></div>
      </section>
      <section class="prose"><h2>${U.why}</h2>${text.theory.map((p) => `<p>${p}</p>`).join("")}<p class="eq">${text.eq}</p><dl>${text.symbols.map(([a, b]) => `<div><dt><i>${a}</i></dt><dd>${b}</dd></div>`).join("")}</dl></section>
      <section class="prose"><h2>${U.work}</h2><ol id="steps"></ol></section>
      <section><h2>${U.check}</h2>${quiz(text.check, "check")}</section>
      <section class="prose"><h2>${U.limits}</h2><p>${text.limits}</p></section>
      ${ends ? `<section class="prose"><h2>${U.recap}</h2><p>${STR.recaps[text.group]}</p></section>` : ""}
      <nav class="turn" aria-label="${U.choose}">${k ? `<a href="#${PROBLEMS[k - 1].id}">${U.prev}: ${items[k - 1].title}</a>` : ""}${last ? `<a href="#${last.id}">${U.next}: ${items[k + 1].title}</a>` : ""}</nav>`;
    sync(); update(null);
    if (focus) { scrollTo(0, 0); $("h1", app).focus({ preventScroll: true }); }
  }

  function sync() {
    for (const c of cfg.controls) {
      const v = input[c.key];
      if (c.type === "range") { const el = $(`#c-${c.key}`); if (cfg.id === "adc" && c.key === "step") el.max = input.bits; el.value = v; const u = text.controls[c.key][2]; const words = c.key === "byte" ? `${f.bin(v, 8)} (${v})` : c.key === "vector" ? f.bin(v, 3) : c.key === "code" ? `${f.bin(v, 3)} (${v})` : `${v >= 10000 ? v.toLocaleString("en") : f.n(v, 4)}${u ? ` ${u}` : ""}`; $(`#c-${c.key}-v`).textContent = words; el.setAttribute("aria-valuetext", words); }
      else if (c.type === "select") $(`#c-${c.key}`).value = v;
      else if (c.type === "set") app.querySelectorAll("[data-bit]").forEach((b) => { b.checked = !!((v >> +b.dataset.bit) & 1); });
      else app.querySelectorAll(`[name="c-${c.key}"]`).forEach((r) => { r.checked = r.value === String(v); });
    }
  }

  function set(key, value) {
    const before = result; input = { ...input, [key]: value };
    if (cfg.id === "adc") { if (key === "bits") input.step = value; input.step = Math.min(input.step, input.bits); }
    sync(); update(before, key);
  }

  function update(before, key) {
    result = M[cfg.id](input);
    draw();
    $("#rows").innerHTML = text.out.map((s) => { const now = show(s, result), was = show(s, bookResult); return `<tr${now !== was ? ' class="differs"' : ""}><th scope="row">${s.name}</th><td>${now}</td><td>${was}</td></tr>`; }).join("");
    $("#steps").innerHTML = text.steps(input, result, f).map((s) => `<li>${s}</li>`).join("");
    $("#plot").innerHTML = PLOT[cfg.id](); wirePlot();
    const line = $("#cause");
    if (!before) { line.textContent = U.start; return; }
    const up = [], down = [], other = [], same = [];
    for (const s of text.out) {
      const a = read(s, before), b = read(s, result), name = s.name.charAt(0).toLowerCase() + s.name.slice(1), n = /^(INL|DNL|AND|A \d|Out\d)/.test(s.name) ? s.name : name;
      if (show(s, before) === show(s, result)) same.push(n);
      else if (typeof a === "number" && typeof b === "number" && !s.say && !s.show) (b > a ? up : down).push(n);
      else other.push(`${n} (${show(s, result)})`);
    }
    const part = (t, l) => (l.length ? ` <b>${t}:</b> ${l.join(", ")}.` : "");
    line.innerHTML = `${U.you} ${key ? `${plain(text.controls[key][1]).replace(/^[A-Z](?=[a-z])/, (c) => c.toLowerCase())}` : U.none}.${part(U.up, up)}${part(U.down, down)}${part(U.changed, other)}${part(U.same, same)}`;
  }

  /* Drawing, eased from the last view to the new one */
  function draw() {
    const to = FIG[cfg.id].view(input, result), box = $("#figure"), i = input, o = result, id = cfg.id, name = `${text.title}. ${text.figure}`;
    const paint = (v) => { shown = v; box.innerHTML = FIG[id].draw(v, i, o, name); };
    cancelAnimationFrame(frame);
    if (!shown || calm.matches) return paint(to);
    const from = { ...shown }, t0 = performance.now(), long = 240;
    const tick = (t) => { const p = Math.min(1, Math.max(0, (t - t0) / long)), e = 1 - (1 - p) ** 3, v = {}; for (const k in to) v[k] = p === 1 || !(k in from) ? to[k] : from[k] + (to[k] - from[k]) * e; paint(v); if (p < 1) frame = requestAnimationFrame(tick); };
    tick(t0);
  }

  function stop() { clearInterval(timer); timer = 0; app.querySelectorAll("[data-play]").forEach((b) => { b.textContent = U.play; }); }
  function play(key) {
    if (timer) return stop();
    const c = cfg.controls.find((q) => q.key === key), max = cfg.id === "adc" ? input.bits : c.max;
    $(`[data-play="${key}"]`).textContent = U.stop;
    if (input[key] >= max) set(key, c.min);
    timer = setInterval(() => { const v = +(input[key] + c.step).toFixed(6); if (v >= max) { set(key, max); stop(); } else set(key, v); }, c.play);
  }

  app.addEventListener("input", (e) => {
    const el = e.target, key = el.dataset.key;
    if (key) {
      stop();
      if (key === "set") return set("set", input.set ^ (1 << +el.dataset.bit));
      const c = cfg.controls.find((q) => q.key === key);
      return set(key, typeof cfg.start[key] === "number" ? +el.value : el.value);
    }
    const box = el.closest("[data-quiz]");
    if (box) { const q = text[box.dataset.quiz], k = +el.value, good = k === q.answer, p = $(".answer", box); p.className = `answer ${good ? "good" : "bad"}`; p.innerHTML = `<strong>${good ? U.right : U.wrong}</strong> ${q.options[k][1]}`; }
  });
  app.addEventListener("click", (e) => {
    const b = e.target.closest("button"); if (!b) return;
    if (b.id === "reset") { stop(); input = { ...cfg.start }; sync(); update(null); }
    if (b.dataset.play) play(b.dataset.play);
  });

  /* Plots */
  let chart = null;
  const W = 520, H = 250, L = 52, R = 14, T = 14, B = 40;
  const nice = (span) => { const p = 10 ** Math.floor(Math.log10(span / 4)), q = span / 4 / p; return (q < 1.5 ? 1 : q < 3.5 ? 2 : q < 7.5 ? 5 : 10) * p; };
  function lines(words, xs, series, { mark, dots, steps, zero, min, max, xf = (v) => f.n(v, 2) } = {}) {
    const all = series.flatMap((s) => s.ys).filter((v) => v !== null);
    let lo = min ?? Math.min(...all), hi = max ?? Math.max(...all); if (zero) { lo = Math.min(lo, 0); hi = Math.max(hi, 0); } if (hi - lo < 1e-9) { hi += 1; lo -= zero && lo === 0 ? 0 : 1; }
    const st = nice(hi - lo); lo = Math.floor(lo / st + 1e-9) * st; hi = Math.ceil(hi / st - 1e-9) * st;
    const x0 = xs[0], x1 = xs[xs.length - 1], X = (v) => L + ((v - x0) / (x1 - x0)) * (W - L - R), Y = (v) => T + ((hi - Math.min(hi, Math.max(lo, v))) / (hi - lo)) * (H - T - B);
    const grid = []; for (let v = lo; v <= hi + st / 2; v += st) grid.push(+v.toFixed(9));
    const xt = nice(x1 - x0), ticks = []; for (let v = Math.ceil(x0 / xt - 1e-9) * xt; v <= x1 + 1e-9; v += xt) ticks.push(+v.toFixed(9));
    const path = (ys) => ys.map((y, k) => (y === null ? "" : `${k && ys[k - 1] !== null ? (steps ? `H${X(xs[k]).toFixed(1)}V` : "L") : "M"}${k && ys[k - 1] !== null && steps ? "" : `${X(xs[k]).toFixed(1)} `}${Y(y).toFixed(1)}`)).join("");
    chart = { xs, series, X, Y, xf, words };
    const at = mark === undefined ? "" : `<line class="mark" x1="${X(mark)}" x2="${X(mark)}" y1="${T}" y2="${H - B}"/>`;
    return `<div class="chart"><div class="legend">${series.map((s, k) => `<span class="key s${k}">${s.name}</span>`).join("")}<output id="tip"></output></div><p class="ylab">${words.y}</p>
      <svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${words.y}; ${words.x}">${grid.map((v) => `<line class="${Math.abs(v) < 1e-9 ? "zero" : "grid"}" x1="${L}" x2="${W - R}" y1="${Y(v)}" y2="${Y(v)}"/><text x="${L - 6}" y="${Y(v) + 4}" text-anchor="end">${f.n(v, 3)}</text>`).join("")}${ticks.map((v) => `<text x="${X(v)}" y="${H - B + 17}" text-anchor="middle">${f.n(v, 2)}</text>`).join("")}<text x="${(L + W - R) / 2}" y="${H - 4}" text-anchor="middle">${words.x}</text>${at}${series.map((s, k) => `<path class="line s${k}" d="${path(s.ys)}"/>${dots ? s.ys.map((y, n) => (y === null ? "" : `<circle class="dot s${k}" r="4" cx="${X(xs[n])}" cy="${Y(y)}"/>`)).join("") : ""}`).reverse().join("")}${mark === undefined || dots ? "" : series.map((s, k) => { const n = xs.reduce((b, v, j) => (Math.abs(v - mark) < Math.abs(xs[b] - mark) ? j : b), 0); return s.ys[n] === null ? "" : `<circle class="dot s${k}" r="4.5" cx="${X(xs[n])}" cy="${Y(s.ys[n])}"/>`; }).join("")}<line id="hair" class="hair" y1="${T}" y2="${H - B}" x1="-9" x2="-9"/></svg>
      <details><summary>${U.tableView}</summary><div class="scroll"><table><thead><tr><th scope="col">${words.x}</th>${series.map((s) => `<th scope="col">${s.name}</th>`).join("")}</tr></thead><tbody>${xs.map((x, n) => (xs.length <= 60 || n % Math.ceil(xs.length / 50) === 0 ? `<tr><th scope="row">${xf(x)}</th>${series.map((s) => `<td>${s.ys[n] === null ? "–" : f.n(s.ys[n], 3)}</td>`).join("")}</tr>` : "")).join("")}</tbody></table></div></details></div>`;
  }
  function wirePlot() {
    const svg = $(".chart svg"); if (!svg) return; const c = chart;
    const move = (e) => { const b = svg.getBoundingClientRect(), px = ((e.clientX - b.left) / b.width) * W; let n = 0; c.xs.forEach((x, k) => { if (Math.abs(c.X(x) - px) < Math.abs(c.X(c.xs[n]) - px)) n = k; }); const h = $("#hair"); h.setAttribute("x1", c.X(c.xs[n])); h.setAttribute("x2", c.X(c.xs[n])); $("#tip").textContent = `${c.words.x} ${c.xf(c.xs[n])}: ${c.series.map((s) => (s.ys[n] === null ? "–" : f.n(s.ys[n], 3))).join(" / ")}`; };
    svg.addEventListener("pointermove", move); svg.addEventListener("pointerdown", move);
    svg.addEventListener("pointerleave", () => { $("#tip").textContent = ""; $("#hair").setAttribute("x1", -9); $("#hair").setAttribute("x2", -9); });
  }
  const span = (a, b, s) => Array.from({ length: Math.round((b - a) / s) + 1 }, (_, k) => +(a + k * s).toFixed(6));
  const table = (caption, head, rows) => `<div class="scroll"><table class="grid"><caption>${caption}</caption><thead><tr>${head.map((h) => `<th scope="col">${h}</th>`).join("")}</tr></thead><tbody>${rows.map(({ cells, now }) => `<tr${now ? ' class="here"' : ""}>${cells.map((c, k) => (k ? `<td${c.on ? ' class="on"' : ""}>${c.t ?? c}</td>` : `<th scope="row">${c.t ?? c}</th>`)).join("")}</tr>`).join("")}</tbody></table></div>`;
  const PLOT = {
    lut() { const w = STR.plots.lut; return table(w.caption, [w.cell, "A", "B", "C", w.out1, w.out2], result.bits.map((b, k) => ({ now: k === result.address, cells: [String(k), k >> 2, (k >> 1) & 1, k & 1, { t: b, on: b }, 1 - b] }))); },
    divider() { const w = STR.plots.divider, xs = span(8, 20, 1); return lines(w, xs, [{ name: w.a, ys: xs.map((b) => M.FIXED_NS + b * input.stage) }, { name: w.b, ys: xs.map(() => result.period) }], { mark: result.bits, zero: true }); },
    uart() { const w = STR.plots.uart, xs = span(-10, 10, 0.5); return lines(w, xs, [{ name: w.a, ys: xs.map((e) => M.uart({ ...input, error: e }).margin) }], { mark: input.error, zero: true }); },
    levels() { const w = STR.plots.levels; return table(w.caption, [w.family, w.high, w.low], Object.keys(M.FAMILIES).map((r) => { const v = M.levels({ ...input, receiver: r }); return { now: r === input.receiver, cells: [r, f.n(v.nmh, 2), f.n(v.nml, 2)] }; })); },
    track() { const w = STR.plots.track, xs = span(0.1, 5, 0.05); return lines(w, xs, [{ name: w.a, ys: xs.map((v) => M.track({ ...input, width: v }).drop) }], { mark: input.width, zero: true }); },
    dac() { const w = STR.plots.dac; return lines(w, span(0, 7, 1), [{ name: w.a, ys: result.inl }, { name: w.b, ys: result.dnl.map((v, k) => (k ? v : null)) }], { mark: input.code, dots: true, zero: true, min: -1.5, max: 1.5 }); },
    adc() { const w = STR.plots.adc, xs = span(0, input.bits, 1); return lines(w, xs, [{ name: w.a, ys: xs.map((k) => (k > result.done ? null : k ? result.trials[k - 1].code * result.lsb : 0)) }, { name: w.b, ys: xs.map(() => input.vin) }], { mark: result.done, steps: true, zero: true, min: 0, max: 5 }); },
    pi() { const w = STR.plots.pi, p = result.pts; return lines(result.stable ? w : { ...w, y: w.cut }, p.map((q) => q.t), [{ name: w.a, ys: p.map((q) => q.y) }, { name: w.b, ys: p.map((q) => q.r) }], { mark: result.now.t, min: result.stable ? undefined : -4, max: result.stable ? undefined : 4 }); },
    cic() { const w = STR.plots.cic; return lines(w, span(1, 24, 1), [{ name: w.a, ys: result.outs }, { name: w.b, ys: result.exact }], { mark: input.sample, zero: true, min: -1.2, max: 1.2 }); },
    testing() { const w = STR.plots.testing; return table(w.caption, [w.fault, ...span(0, 7, 1).map((v) => f.bin(v, 3)), w.found], M.FAULTS.map((q, r) => ({ now: q.node === input.node && q.level === input.level, cells: [`${q.node} / ${q.level}`, ...M.DETECT[r].map((d, v) => ({ t: d ? w.hit : w.miss, on: d && (input.set >> v) & 1 })), { t: result.caught[r] ? w.hit : w.miss, on: result.caught[r] }] }))); },
  };

  const go = (focus) => open(Math.max(0, PROBLEMS.findIndex((p) => p.id === location.hash.slice(1))), focus);
  addEventListener("hashchange", () => go(true)); go(false);
})();
