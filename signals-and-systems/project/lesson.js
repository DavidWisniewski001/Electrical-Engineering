// ---------- helpers ----------
const $ = (id) => document.getElementById(id), num = (id) => +$(id).value, still = matchMedia("(prefers-reduced-motion: reduce)");
const f1 = (v, d = 2) => (Math.abs(v) < 5e-4 ? 0 : v).toFixed(d).replace("-", "−"), clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const redraw = {}, shows = [];
// Controls: id -> [format, name of the drawing to refresh]
function wire(ids, name) { for (const [id, fmt] of ids) { const el = $(id), show = () => { $(id + "-o").textContent = fmt(+el.value); }; el.addEventListener("input", () => { show(); redraw[name](id); }); show(); shows.push(show); } }
const picked = (id) => $(id).querySelector("[aria-pressed=true]").dataset.v;
function pick(id, v) { for (const b of $(id).children) b.setAttribute("aria-pressed", b.dataset.v === v); }
function segs(id, name) { $(id).addEventListener("click", (e) => { const b = e.target.closest("button"); if (b) { pick(id, b.dataset.v); redraw[name](id); } }); }
document.addEventListener("click", (e) => { const b = e.target.closest("[data-set]"); if (!b) return;
  for (const pair of b.dataset.set.split(",")) { const [id, v] = pair.split("="); if ($(id).matches("input")) { $(id).value = v; $(id).dispatchEvent(new Event("input", { bubbles: true })); } else $(id).querySelector(`[data-v="${v}"]`).click(); }
  const lab = (b.dataset.to ? $(b.dataset.to) : b.closest(".st")).querySelector(".lab"), r = lab.getBoundingClientRect(); if (r.top < 0 || r.top > innerHeight * .6) lab.scrollIntoView({ behavior: still.matches ? "auto" : "smooth", block: "start" }); });
const sizes = new ResizeObserver((es) => { for (const e of es) redraw[e.target.dataset.d]?.(); });
function frame(id, x, y, o = {}) { // plot area with axes; returns X, Y scales and the opening markup
  const el = $(id), W = Math.max(260, el.clientWidth), H = el.clientHeight, l = o.l ?? 34, r = 10, t = 20, b = 26;
  el.setAttribute("viewBox", `0 0 ${W} ${H}`);
  const X = (v) => l + (v - x[0]) / (x[1] - x[0]) * (W - l - r), Y = (v) => H - b - (v - y[0]) / (y[1] - y[0]) * (H - t - b);
  let s = ""; for (const v of o.yt ?? []) s += `<path class="ax" d="M${l} ${Y(v)}H${W - r}"/><text x="${l - 6}" y="${Y(v) + 4}" text-anchor="end">${String(v).replace("-", "−")}</text>`;
  for (const v of o.xt ?? []) s += `<text x="${X(v)}" y="${H - 8}" text-anchor="middle">${String(v).replace("-", "−")}</text>`;
  if (y[0] <= 0) s += `<path class="ze" d="M${l} ${Y(0)}H${W - r}"/>`;
  queueMicrotask(() => fit(el)); return { el, X, Y, W, H, s, l };
}
function fit(el) { // two captions on the top line that would collide: the right-hand one drops to a line of its own
  const top = [...el.querySelectorAll("text[y=\"13\"]")], end = top.find((t) => t.getAttribute("text-anchor") === "end"); if (!end) return; const x = end.getBBox().x;
  if (top.some((t) => t !== end && t.getBBox().x + t.getBBox().width > x - 8)) { end.setAttribute("y", 29); end.classList.add("low"); } }
const curve = (g, fn, a, b, cls, n = 500) => { let d = ""; for (let i = 0; i <= n; i++) { const v = a + (b - a) * i / n; d += (i ? "L" : "M") + g.X(v).toFixed(1) + " " + g.Y(fn(v)).toFixed(1); } return `<path class="ln ${cls}" d="${d}"/>`; };
const stem = (g, n, v, c, r = 5.5) => `<path class="c${c}" stroke-width="2.5" d="M${g.X(n)} ${g.Y(0)}V${g.Y(v)}"/><circle class="f${c}" cx="${g.X(n)}" cy="${g.Y(v)}" r="${r}"/>`;
const note = (g, x, y, t, cls = "", a = "start") => `<text class="${cls}" x="${x}" y="${y}" text-anchor="${a}">${t}</text>`;
const seq = (a, b, s = 1) => Array.from({ length: Math.floor((b - a) / s + 1.001) }, (_, i) => a + i * s);
for (const [id, d] of [["p-wave", "wave"], ["p-shape", "shape"], ["p-samp", "samp"], ["p-rule", "rule"], ["p-conv", "conv"], ["p-harm", "harm"], ["p-ftime", "filt"], ["p-ring", "pole"], ["p-gout", "gout"], ["p-perplot", "per"], ["p-barwave", "bars"], ["b-pulse", "b-pulse"], ["b-trap", "b-trap"], ["b-tri", "b-tri"], ["b-bars", "b-bars"], ["p-k1", "rate"], ["p-euler", "ode"], ["p-ci1", "cint"], ["p-co", "coef"], ["p-smap", "splane"]]) $(id).dataset.d = d;

// ---------- theme for the drawings ----------
const dark = matchMedia("(prefers-color-scheme: dark)"), theme = () => { const t = document.documentElement.dataset.theme || (dark.matches ? "dark" : "light"); for (const e of document.querySelectorAll(".iso")) e.dataset.theme = t; };
theme(); dark.addEventListener("change", theme); new MutationObserver(theme).observe(document.documentElement, { attributeFilter: ["data-theme"] });

// ---------- the two machines ----------
const SPEED = 14, KEEP = (YF - YW) / SPEED;
function machine(root, F, lanes, step, pose, pauseId) {
  const P = F.P, svg = root.querySelector("svg"), O = iso([0, 0, 14.4], P), ex = iso([1, 0, 14.4], P).map((v, i) => v - O[i]), ey = iso([0, 1, 14.4], P).map((v, i) => v - O[i]);
  const on = (x, y) => (O[0] + ex[0] * x + ey[0] * y).toFixed(1) + " " + (O[1] + ex[1] * x + ey[1] * y).toFixed(1);
  const inks = lanes.map(([c]) => svg.querySelector(".ink." + c)), cross = svg.querySelector(".cross");
  const m = { t: 0, log: [], svg, P, paused: false }; let raf = 0, last = 0, seen = false;
  m.advance = (dt) => { const n = Math.max(1, Math.ceil(dt / .017)); for (let i = 0; i < n; i++) { m.t += dt / n; m.log.push([m.t, ...step(dt / n, m)]); } while (m.log.length && m.log[0][0] < m.t - KEEP) m.log.shift(); };
  m.draw = () => {
    lanes.forEach(([, x0], j) => { let d = ""; for (let i = m.log.length - 1; i >= 0; i--) { const s = m.log[i]; d += (d ? "L" : "M") + on(x0 + s[j + 1] * AMP, YW + (m.t - s[0]) * SPEED); } inks[j].setAttribute("d", d); });
    let g = ""; for (let y = -13 + (m.t * SPEED) % 7; y < YF; y += 7) g += `M${on(F.PX[0], y)}L${on(F.PX[1], y)}`; cross.setAttribute("d", g);
    pose(m, m.log[m.log.length - 1]);
  };
  const tick = (now) => { raf = 0; if (last) m.advance(Math.min(.05, (now - last) / 1000)); last = now; m.draw(); run(); };
  const run = () => { if (!raf && seen && !m.paused && !still.matches) raf = requestAnimationFrame(tick); else if (!raf) last = 0; };
  m.kick = () => { if (still.matches || m.paused) { m.advance(KEEP); m.draw(); } else run(); };
  $(pauseId).addEventListener("click", (e) => { m.paused = !m.paused; e.target.setAttribute("aria-pressed", m.paused); put(e.currentTarget, () => tx(pauseId === "a-pause" ? (m.paused ? "Start the crank" : "Pause the crank") : (m.paused ? "Start the bench" : "Pause the bench"))); last = 0; run(); });
  if (still.matches) $(pauseId).hidden = true;
  new IntersectionObserver((e) => { seen = e[e.length - 1].isIntersecting; last = 0; run(); }, { rootMargin: "80px" }).observe(root);
  return m;
}
const shift = (svg, name, P, dx) => { const t = translateAlong(P, [dx, 0, 0]); for (const g of svg.querySelectorAll(`[data-m=${name}]`)) g.setAttribute("transform", t); };
let crank, bench;
{ // Fig A: crank
  const root = $("figA"), q = (s) => root.querySelector(s), P = FA.P; let phi = 0, amp = num("a-size");
  const pin = (z, r, h, x, y) => solidSvg(cylinder(x, y, r, z, h, P, 20), { tone: "hi", lit: true });
  const m = crank = machine(root, FA, [["in", FA.lane]], (dt) => { phi += 2 * Math.PI * num("a-speed") * dt; amp += (num("a-size") - amp) * (1 - Math.exp(-dt / .12)); return [amp * Math.cos(phi)]; }, (m, s) => {
    const a = amp * AMP, c = Math.cos(phi), n = Math.sin(phi), x = FA.cx + a * c, y = Y0 + a * n, v = amp * c;
    shift(m.svg, "slide", P, a * c);
    const t = radialTicks(FA.cx, Y0, 24.4, 36, 3, 15, [2, 4], P, phi); q(".wt").setAttribute("d", t.minor + t.major);
    q(".wslot").setAttribute("d", onTop([[4, -2], [24, -2], [24, 2], [4, 2]].map(([u, w]) => [FA.cx + u * c - w * n, Y0 + u * n + w * c]), 15, P, true));
    q(".pinlow").innerHTML = pin(15, 3, 6, x, y); q(".pintop").innerHTML = pin(21, 4, 2, x, y);
    const [dx, dy] = FA.dial, g = v * 1.75; q(".needle").setAttribute("d", lineOnTop([dx - 4 * Math.sin(g), dy + 4 * Math.cos(g)], [dx + 15 * Math.sin(g), dy - 15 * Math.cos(g)], 20.6, P));
    [["k1", "a-size", .2, 1], ["k2", "a-speed", .1, 1]].forEach(([k, id, lo, hi], i) => { const [kx, ky] = FA[k], r = -2.3 + 4.6 * (num(id) - lo) / (hi - lo); q(".kp" + i).setAttribute("d", lineOnTop([kx, ky], [kx + 6.5 * Math.sin(r), ky - 6.5 * Math.cos(r)], 21, P)); });
    $("a-say").textContent = tx`Pen position now: ${f1(v)}, one full turn every ${f1(1 / num("a-speed"), 1)} s`;
  }, "a-pause");
  redraw.crank = () => m.kick(); m.advance(KEEP); m.draw();
  wire([["a-size", (v) => f1(v)], ["a-speed", (v) => tx`${f1(v)} turns/s`]], "crank");
}
{ // Fig B: spring and damper, tau dy/dt + y = x
  const root = $("figB"), q = (s) => root.querySelector(s), P = FB.P; let x = 0, y = 0, phi = 0, hand = 0, level = 0, tapAt = -9, valve = 1;
  const rod = (a, b) => solidSvg(slabOf({ x: a, y: Y0 - 2, w: b - a, d: 4, r: 1.6 }, 25, 4, P, 3), { tone: "hi", crease: "none" });
  const m = bench = machine(root, FB, [["in", FB.a], ["out", FB.b]], (dt, m) => {
    const mode = picked("b-mode"); phi += 2 * Math.PI * num("b-f") * dt;
    const want = mode === "wave" ? .95 * Math.sin(phi) : mode === "square" ? (Math.sin(phi) >= 0 ? .9 : -.9) : mode === "step" ? level : mode === "tap" ? (m.t - tapAt < .3 ? 1 : 0) : hand;
    x = mode === "wave" ? want : x + (want - x) * (1 - Math.exp(-dt / .02));
    y += (x - y) * (1 - Math.exp(-dt / num("b-t"))); return [x, y];
  }, (m) => {
    shift(m.svg, "in", P, x * AMP); shift(m.svg, "out", P, y * AMP);
    const xi = FB.a + x * AMP, xo = FB.b + y * AMP;
    q(".rodin").innerHTML = rod(FB.gland, xi - 6); q(".rodout").innerHTML = rod(xo + 6, FB.damp);
    const c = coil(xi + 6, xo - 6, [Y0, 27], 5.5, 9, "x", P); q(".spb").setAttribute("d", c.back); q(".spf").setAttribute("d", c.front);
    const r = -2.3 + 4.6 * (num("b-t") - .1) / 1.9, [vx, vy] = FB.valve; q(".vp").setAttribute("d", lineOnTop([vx, vy], [vx + 5.6 * Math.sin(r), vy - 5.6 * Math.cos(r)], 48, P));
    $("b-say").innerHTML = `<span class="i">${tx`In ${f1(x)}`}</span> &nbsp; <span class="o">${tx`Out ${f1(y)}`}</span>` + (picked("b-mode") === "wave" ? " &nbsp; " + tx`At this speed the output settles to ${Math.round(100 / Math.hypot(1, 2 * Math.PI * num("b-f") * num("b-t")))}% of the input's size.` : "");
  }, "b-pause");
  redraw.bench = (id) => { if (id === "b-mode") { const v = picked("b-mode"); if (v === "step") level = level ? 0 : 1; if (v === "tap") tapAt = m.t; if (v === "hand") hand = x; if (v === "square" || v === "wave") phi = 0; } m.kick(); };
  segs("b-mode", "bench"); m.advance(KEEP); m.draw();
  wire([["b-f", (v) => f1(v) + " Hz"], ["b-t", (v) => f1(v) + " s"]], "bench");
  const svg = m.svg, ax = axisVector(P, [1, 0, 0]); let grab = null;
  svg.addEventListener("pointerdown", (e) => { pick("b-mode", "hand"); hand = x; grab = [e.clientX, e.clientY, hand]; svg.setPointerCapture(e.pointerId); m.kick(); });
  svg.addEventListener("pointermove", (e) => { if (!grab) return; const s = FB.W / svg.clientWidth, d = ((e.clientX - grab[0]) * ax[0] + (e.clientY - grab[1]) * ax[1]) * s / (ax[0] ** 2 + ax[1] ** 2); hand = clamp(grab[2] + d / AMP, -1, 1); if (still.matches) m.kick(); });
  for (const n of ["pointerup", "pointercancel"]) svg.addEventListener(n, () => { grab = null; });
  svg.setAttribute("tabindex", "0"); svg.addEventListener("keydown", (e) => { const d = { ArrowLeft: -.25, ArrowRight: .25 }[e.key]; if (!d) return; e.preventDefault(); if (picked("b-mode") !== "hand") { pick("b-mode", "hand"); hand = x; } hand = clamp(hand + d, -1, 1); m.kick(); });
}

// ---------- sinusoid ----------
redraw.wave = () => { const A = num("w-a"), f = num("w-f"), p = num("w-p"), th = p * Math.PI / 180, g = frame("p-wave", [0, 2], [-1.1, 1.1], { yt: [-1, 0, 1], xt: [0, .5, 1, 1.5, 2] });
  g.el.innerHTML = g.s + curve(g, (t) => A * Math.cos(2 * Math.PI * f * t), 0, 2, "cg da") + curve(g, (t) => A * Math.cos(2 * Math.PI * f * t + th), 0, 2, "ci") + `<circle class="fi" r="6" cx="${g.X(0)}" cy="${g.Y(A * Math.cos(th))}"/>` + note(g, g.W - 10, 13, tx("Grey: the same wave with θ = 0"), "", "end") + note(g, g.l, 13, tx("Value"));
  const ms = Math.abs(p) / 360 / f;
  $("w-say").innerHTML = `<span class="m">x(t) = ${f1(A)} cos(2π · ${f1(f)} t ${p < 0 ? "−" : "+"} ${Math.abs(p)}°)</span><br>` + (p ? (p > 0 ? tx`Red runs ${f1(ms, 3)} s ahead of grey. Time axis in seconds.` : tx`Red runs ${f1(ms, 3)} s behind grey. Time axis in seconds.`) : tx("Phase is zero, so red sits exactly on grey.")); };
wire([["w-a", (v) => f1(v)], ["w-f", (v) => f1(v) + " Hz"], ["w-p", (v) => f1(v, 0) + "°"]], "wave");

// ---------- simple shapes ----------
const SHAPES = { imp: (n) => +(n === 0), step: (n) => +(n >= 0), ramp: (n) => Math.max(0, n), mix: (n) => ({ "-2": 2, 0: 3, 2: -4, 3: 1 })[n] || 0 };
const NAMES = { imp: "δ", step: "u", ramp: "r", mix: "x" };
redraw.shape = () => { const kind = picked("s-kind"), k = num("s-shift"), flip = picked("s-flip") === "1", x = SHAPES[kind], y = (n) => x(flip ? k - n : n - k);
  const big = kind === "ramp" ? [0, 7.5] : kind === "mix" ? [-4.6, 4] : [0, 1.3], ns = seq(-7, 7), g = frame("p-shape", [-7.5, 7.5], big, { yt: kind === "ramp" ? [0, 2, 4, 6] : kind === "mix" ? [-4, -2, 0, 2, 4] : [0, 1], xt: seq(-6, 6, 2) });
  let s = g.s; const moved = flip || k; if (moved) for (const n of ns) if (x(n) && x(n) <= big[1]) s += `<circle cx="${g.X(n)}" cy="${g.Y(x(n))}" r="8" fill="none" class="cg" stroke-width="1.5"/>`;
  let cut = false; for (const n of ns) if (y(n) <= big[1]) s += stem(g, n, y(n), "i", y(n) ? 5.5 : 3); else cut = true;
  g.el.innerHTML = s + (moved ? note(g, g.W - 10, 13, tx("Grey rings: the original"), "", "end") : "");
  const c = NAMES[kind], sh = (v) => v ? (v > 0 ? " − " : " + ") + Math.abs(v) : "", name = flip ? `${c}(${k ? f1(k, 0) + " " : ""}− n)` : `${c}(n${sh(k)})`;
  $("s-say").innerHTML = tx`This is ${`<span class="m i">${name}</span>`}.` + " " + (kind === "mix" && !flip ? tx`As taps: ${`<span class="m">2δ(n${sh(k - 2)}) + 3δ(n${sh(k)}) − 4δ(n${sh(k + 2)}) + δ(n${sh(k + 3)})</span>`}` : flip ? tx("Flipped, time runs right to left, so what came first now comes last.") : k === 1 ? tx("Taking 1 away from n makes everything happen 1 step later.") : k > 0 ? tx`Taking ${k} away from n makes everything happen ${k} steps later.` : k === -1 ? tx("Adding 1 to n makes everything happen 1 step earlier.") : k < 0 ? tx`Adding ${-k} to n makes everything happen ${-k} steps earlier.` : tx("Slide it, then flip it, and watch how the name changes.")) + (cut ? " " + tx("It keeps climbing off the top.") : ""); };
wire([["s-shift", (v) => Math.abs(v) === 1 ? tx`${f1(v, 0)} step` : tx`${f1(v, 0)} steps`]], "shape"); segs("s-kind", "shape"); segs("s-flip", "shape");

// ---------- sampling ----------
redraw.samp = () => { const f = num("m-f"), fs = num("m-s"), fa = Math.abs(f - Math.round(f / fs) * fs), g = frame("p-samp", [0, 1], [-1.15, 1.15], { yt: [-1, 0, 1], xt: [0, .25, .5, .75, 1] });
  let s = g.s + curve(g, (t) => Math.cos(2 * Math.PI * f * t), 0, 1, "ci") + curve(g, (t) => Math.cos(2 * Math.PI * fa * t), 0, 1, "co da");
  for (let n = 0; n <= fs; n++) s += `<circle cx="${g.X(n / fs)}" cy="${g.Y(Math.cos(2 * Math.PI * f * n / fs))}" r="5" fill="var(--ink)" stroke="var(--card)" stroke-width="1.5"/>`;
  g.el.innerHTML = s + note(g, g.l, 13, tx("Real signal"), "lab-i") + note(g, g.W - 10, 13, tx("What the samples suggest"), "lab-o", "end");
  const ok = fs > 2 * f, edge = fs === 2 * f;
  $("m-say").innerHTML = ok ? tx`<b>Safe.</b> ${fs} is more than 2 × ${f} = ${2 * f}, so the samples pin down one wave: ${f} Hz.` : edge ? tx`<b>On the edge.</b> ${fs} is exactly 2 × ${f}. It works here only because the samples happen to land on the peaks. Landing on the zeros, they would show nothing.` : fa ? tx`<b>Fooled.</b> You need more than ${2 * f} samples a second. With ${fs}, ${f} Hz looks exactly like ${fa} Hz.` : tx`<b>Fooled.</b> You need more than ${2 * f} samples a second. With ${fs}, ${f} Hz looks exactly like a constant that never changes.`; };
wire([["m-f", (v) => v + " Hz"], ["m-s", (v) => tx`${v} per second`]], "samp");

// ---------- two rules ----------
const SYS = { avg: (x) => { let y = 0; return x.map((v) => (y = .5 * v + .5 * y)); }, dbl: (x) => x.map((v) => 2 * v), sq: (x) => x.map((v) => v * v), add: (x) => x.map((v) => v + 3), n: (x) => x.map((v, n) => n * v) };
const DESC = { avg: "y(n) = 0.5 x(n) + 0.5 y(n−1)", dbl: "y(n) = 2 x(n)", sq: "y(n) = x(n)²", add: "y(n) = x(n) + 3", n: "y(n) = n x(n)" };
redraw.rule = () => { const sy = picked("r-sys"), S = SYS[sy], lin = picked("r-test") === "lin", a = [0, 1, 2, 1, 0, 0, 1, 0, 0, 0], b = [0, 0, 1, 1, 1, 0, 0, 0, 1, 0], late = (v) => [0, 0, ...v].slice(0, 10);
  const one = lin ? S(a.map((v, i) => 2 * v + b[i])) : S(late(a)), A = S(a), Bb = S(b), quiet = S(a.map(() => 0));
  const two = lin ? A.map((v, i) => 2 * v + Bb[i]) : [quiet[0], quiet[0], ...A].slice(0, 10), top = Math.max(...one, ...two) * 1.15;
  const st = [1, 2, 5, 10].find((v) => top / v < 6) || 10, g = frame("p-rule", [-.6, 9.6], [0, top], { yt: seq(0, top, st), xt: seq(0, 9) }); let s = g.s, miss = 0;
  for (let n = 0; n < 10; n++) { const bad = Math.abs(one[n] - two[n]) > 1e-9; miss += bad; s += stem(g, n, one[n], "o", 5) + `<circle cx="${g.X(n)}" cy="${g.Y(two[n])}" r="9.5" fill="none" stroke="${bad ? "var(--in)" : "var(--ink)"}" stroke-width="2"/>`; if (bad) s += `<path class="ci" stroke-width="1.5" stroke-dasharray="3 3" d="M${g.X(n)} ${g.Y(one[n])}V${g.Y(two[n])}"/>`; }
  g.el.innerHTML = s + note(g, g.l, 13, lin ? tx("Dots: mix first, then system") : tx("Dots: delay first, then system"), "lab-o") + note(g, g.W - 10, 13, g.W < 420 ? tx("Rings: system first") : lin ? tx("Rings: system first, then mix") : tx("Rings: system first, then delay"), "", "end");
  $("r-say").innerHTML = `<span class="m">${DESC[sy]}</span><br>` + (miss ? (lin ? tx`<b>${miss} of 10 disagree.</b> This system is not linear.` : tx`<b>${miss} of 10 disagree.</b> This system is not time-invariant: its behaviour depends on the clock.`) : (lin ? tx("<b>All 10 agree.</b> It passes the linear test.") : tx("<b>All 10 agree.</b> It passes the time-invariant test.")) + " " + tx("One passing test is evidence, not proof.")); };
segs("r-sys", "rule"); segs("r-test", "rule");

// ---------- convolution ----------
const X0 = [4, 1, 3, 2], H0 = [5, 0, 3, 2]; let cx = [...X0], ch = [...H0], playing = 0; const TINT = [100, 74, 50, 28];
redraw.conv = () => { const n = num("c-n"), ms = seq(-3, 6), cell = (c, t, d = "") => `<div class="${c}" ${d}>${t}</div>`;
  const idx = ms.map((m) => cell("idx", String(m).replace("-", "−"))).join("");
  const keep = document.activeElement?.dataset?.cell;
  $("c-x").innerHTML = idx + ms.map((m) => m in cx ? `<button type="button" class="xc" data-cell="x${m}" aria-label="${tx`${`x(${m})`} is ${cx[m]}, tap to change`}">${cx[m]}</button>` : cell("", "")).join("");
  $("c-h").innerHTML = ms.map((m) => (n - m) in ch ? `<button type="button" class="hc" data-cell="h${n - m}" aria-label="${tx`${`h(${n - m})`} is ${ch[n - m]}, tap to change`}">${ch[n - m]}</button>` : cell("", "")).join("");
  $("c-p").innerHTML = ms.map((m) => m in cx && (n - m) in ch ? cell("pc", cx[m] * ch[n - m]) : cell("", "")).join("");
  if (keep) document.querySelector(`[data-cell="${keep}"]`)?.focus();
  const y = seq(0, 6).map((k) => cx.map((v, m) => (k - m) in ch ? v * ch[k - m] : 0)), sum = (a) => a.reduce((p, q) => p + q, 0);
  const terms = cx.map((v, m) => (n - m) in ch ? `${v}×${ch[n - m]}` : "").filter(Boolean);
  $("c-say").innerHTML = `<span class="m">y(${n})</span> = ${terms.join(" + ")} = <span class="o">${sum(y[n])}</span>`;
  const top = Math.max(5, ...y.map(sum)) * 1.18, g = frame("p-conv", [-.6, 6.6], [0, top], { xt: seq(0, 6), l: 12 }); let s = g.s; const w = Math.min(46, (g.X(1) - g.X(0)) * .7);
  y.forEach((parts, k) => { let at = 0; parts.forEach((v, m) => { if (!v) return; const h = g.Y(at) - g.Y(at + v); s += `<rect x="${g.X(k) - w / 2}" y="${g.Y(at + v)}" width="${w}" height="${Math.max(1, h - 1.5)}" fill="color-mix(in srgb,var(--out) ${TINT[m]}%,var(--card))" opacity="${k <= n ? 1 : .15}"/>`; at += v; }); if (k <= n) s += note(g, g.X(k), g.Y(at) - 6, sum(parts), k === n ? "lab-o" : "", "middle"); });
  g.el.innerHTML = s + note(g, g.W - 10, 13, g.W < 420 ? tx("Darkest: caused by x(0)") : tx("Output y(n). Darkest part caused by x(0), palest by x(3)"), "", "end"); };
wire([["c-n", (v) => "n = " + v]], "conv");
for (const [box, list] of [["c-x", () => cx], ["c-h", () => ch]]) $(box).addEventListener("click", (e) => { const c = e.target.dataset.cell; if (c) { const i = +c.slice(1); list()[i] = (list()[i] + 1) % 6; redraw.conv(); } });
$("c-reset").addEventListener("click", () => { cx = [...X0]; ch = [...H0]; redraw.conv(); });
const setN = (v) => { $("c-n").value = v; $("c-n").dispatchEvent(new Event("input")); }, stop = () => { clearInterval(playing); playing = 0; put($("c-play"), () => tx("Play")); };
$("c-play").addEventListener("click", () => { if (playing) return stop(); setN(0); put($("c-play"), () => tx("Stop")); playing = setInterval(() => { const n = num("c-n"); if (n >= 6) stop(); else setN(n + 1); }, 1300); });
$("c-n").addEventListener("pointerdown", stop);

// ---------- sound: a steady tone built from [cos, sin] amounts per harmonic ----------
const tone = { ctx: null, node: null, btn: null, make: null, timer: 0,
  stop() { if (!this.node) return; const { osc, gain } = this.node, t = this.ctx.currentTime; gain.gain.setTargetAtTime(0, t, .02); osc.stop(t + .2); this.node = null; this.btn.setAttribute("aria-pressed", "false"); { const k = this.btn.dataset.t; put(this.btn, () => tx(k)); } clearTimeout(this.timer); },
  fresh() { if (!this.node) return; const { hz, cs } = this.make(); this.node.osc.setPeriodicWave(this.ctx.createPeriodicWave(Float32Array.from([0, ...cs.map((c) => c[0])]), Float32Array.from([0, ...cs.map((c) => c[1])]), { disableNormalization: true })); this.node.osc.frequency.value = hz; },
  play(btn, make) { const same = this.node && this.btn === btn; this.stop(); if (same) return; try { this.ctx ??= new (window.AudioContext || window.webkitAudioContext)(); this.ctx.resume(); } catch { put(btn, () => tx("Sound isn't available here")); return; }
    const osc = this.ctx.createOscillator(), gain = this.ctx.createGain(); gain.gain.value = 0; gain.gain.setTargetAtTime(.12, this.ctx.currentTime, .03); osc.connect(gain).connect(this.ctx.destination); Object.assign(this, { node: { osc, gain }, btn, make }); this.fresh(); osc.start(); btn.dataset.t = { "h-play": "Listen", "f-in": "Hear the input", "f-out": "Hear the output" }[btn.id]; put(btn, () => tx("Stop the sound")); btn.setAttribute("aria-pressed", "true"); this.timer = setTimeout(() => this.stop(), 12000); } };

// ---------- harmonics ----------
let off = new Set(), mine = Array.from({ length: 64 }, (_, i) => { const u = i / 64; return u < .2 ? .2 + 3.5 * u : u < .45 ? .9 - 2 * (u - .2) : u < .6 ? .4 + 2.5 * (u - .45) : .775 - 1.44 * (u - .6); }), pen = null;
const wrap = (t) => t - Math.floor(t);
const SHAPE = { sq: (t) => +(Math.abs(t - Math.round(t)) < .25), tri: (t) => 1 - 2 * Math.abs(t - Math.round(t)), half: (t) => Math.max(0, Math.sin(2 * Math.PI * t)), saw: (t) => wrap(t), draw: (t) => { const u = wrap(t) * 64, i = Math.floor(u) % 64, f = u - Math.floor(u); return mine[i] * (1 - f) + mine[(i + 1) % 64] * f; } };
const recipes = {}; // shape -> [[cos, sin] for k = 0..15], total power of the wiggle
function recipe(sh) { if (recipes[sh]) return recipes[sh]; const N = 2048, v = Array.from({ length: N }, (_, i) => SHAPE[sh]((i + .5) / N)), avg = v.reduce((a, b) => a + b, 0) / N;
  const c = seq(0, 15).map((k) => { if (!k) return [avg, 0]; let a = 0, b = 0; v.forEach((x, i) => { const w = 2 * Math.PI * k * (i + .5) / N; a += x * Math.cos(w); b += x * Math.sin(w); }); return [2 * a / N, 2 * b / N].map((x) => Math.abs(x) < 1e-4 ? 0 : x); });
  return (recipes[sh] = { c, power: v.reduce((a, x) => a + (x - avg) ** 2, 0) / N }); }
redraw.harm = (id) => { if (id === "h-shape" || id === "h-k") off.clear(); const sh = picked("h-shape"), K = num("h-k"), { c, power } = recipe(sh), size = (k) => Math.hypot(...c[k]), ks = seq(0, 15).filter((k) => size(k) > 1e-3 && k <= K && !off.has(k)), draw = sh === "draw";
  const sum = (t) => ks.reduce((s, k) => s + c[k][0] * Math.cos(2 * Math.PI * k * t) + c[k][1] * Math.sin(2 * Math.PI * k * t), 0);
  const g = frame("p-harm", [-.5, 1.5], [-.3, 1.3], { yt: [0, .5, 1], xt: [-.5, 0, .5, 1, 1.5] }); g.el.style.touchAction = draw ? "none" : ""; g.el.style.cursor = draw ? "crosshair" : "";
  g.el.innerHTML = g.s + curve(g, SHAPE[sh], -.5, 1.5, "cg" + (draw ? "" : " da"), 1200) + curve(g, sum, -.5, 1.5, "ci", 900) + note(g, g.W - 10, 13, draw ? tx("Grey: draw here") : tx("Grey: the target"), "", "end") + note(g, g.l, 13, tx("Sum of the waves"), "lab-i");
  if (!$("h-bars").children.length) $("h-bars").innerHTML = seq(0, 15).map((k) => `<button type="button" data-k="${k}"><i></i><span>${k}</span></button>`).join("");
  for (const b of $("h-bars").children) { const k = +b.dataset.k, use = size(k) > 1e-3 && k <= K; b.disabled = !use; b.setAttribute("aria-pressed", !!use && !off.has(k)); b.setAttribute("aria-label", k ? tx`Harmonic ${k}, amount ${size(k).toFixed(3)}` : tx`Average, amount ${size(k).toFixed(3)}`); b.firstChild.style.height = use ? Math.min(100, size(k) / .64 * 100) + "%" : "2px"; }
  let peak = -9; for (let i = 0; i < 4000; i++) peak = Math.max(peak, sum(i / 4000)); const w = ks.filter((k) => k).length, got = power > 1e-6 ? ks.reduce((s, k) => s + (k ? size(k) ** 2 / 2 : 0), 0) / power * 100 : 100;
  const pc = got.toFixed(1), noAvg = off.has(0);
  $("h-say").innerHTML = (noAvg ? (w === 1 ? tx`With the average removed, 1 wave captures <b>${pc}%</b> of the wiggle's power.` : tx`With the average removed, ${w} waves capture <b>${pc}%</b> of the wiggle's power.`) : w === 1 ? tx`The average plus 1 wave captures <b>${pc}%</b> of the wiggle's power.` : tx`The average plus ${w} waves captures <b>${pc}%</b> of the wiggle's power.`) + " " + { sq: tx`The highest point is ${peak.toFixed(3)}; the target's is 1. The even bars are all zero.`, tri: tx("With no sudden jumps to copy, the high harmonics shrink much faster."), half: tx("This is what one diode leaves of a mains wave."), saw: tx("One jump each cycle, so every harmonic turns up."), draw: tx("Draw something smooth, then something jagged, and compare the bars.") }[sh]; tone.fresh(); };
$("h-bars").addEventListener("click", (e) => { const b = e.target.closest("button"); if (!b || b.disabled) return; const k = +b.dataset.k; off.has(k) ? off.delete(k) : off.add(k); redraw.harm(); });
{ const el = $("p-harm"), at = (e) => { const r = el.getBoundingClientRect(); return [-.5 + 2 * (e.clientX - r.left - 34) / (r.width - 44), clamp(-.3 + 1.6 * (r.height - 26 - (e.clientY - r.top)) / (r.height - 46), 0, 1)]; };
  const ink = (e) => { const p = at(e), q = pen || p, n = Math.max(1, Math.ceil(Math.abs(p[0] - q[0]) * 128)); for (let i = 0; i <= n; i++) mine[Math.round(wrap(q[0] + (p[0] - q[0]) * i / n) * 64) % 64] = q[1] + (p[1] - q[1]) * i / n; pen = p; delete recipes.draw; redraw.harm(); };
  el.addEventListener("pointerdown", (e) => { if (picked("h-shape") !== "draw") return; el.setPointerCapture(e.pointerId); pen = null; ink(e); }); el.addEventListener("pointermove", (e) => pen && ink(e)); for (const n of ["pointerup", "pointercancel"]) el.addEventListener(n, () => { pen = null; }); }
$("h-play").addEventListener("click", (e) => tone.play(e.currentTarget, () => ({ hz: 220, cs: recipe(picked("h-shape")).c.map((c, k) => k && k <= num("h-k") && !off.has(k) ? c : [0, 0]).slice(1) })));
segs("h-shape", "harm"); wire([["h-k", (v) => v + "×"]], "harm");

// ---------- filter ----------
redraw.filt = () => { const sq = picked("f-kind") === "square", f0 = num("f-0"), fc = num("f-c"), gain = (f) => 1 / Math.hypot(1, f / fc), lag = (f) => Math.atan(f / fc);
  const parts = sq ? seq(1, 401, 2).map((k) => [k * f0, 4 / (k * Math.PI)]) : [[f0, 1]], out = (t) => parts.reduce((s, [f, a]) => s + a * gain(f) * Math.sin(2 * Math.PI * f * t - lag(f)), 0), inp = (t) => sq ? ((t * f0) % 1 < .5 ? 1 : -1) : Math.sin(2 * Math.PI * f0 * t), T = 2 / f0;
  const g = frame("p-ftime", [0, T], [-1.15, 1.15], { yt: [-1, 0, 1], xt: [0, T / 4, T / 2, 3 * T / 4, T].map((v) => +v.toFixed(3)) });
  g.el.innerHTML = g.s + curve(g, inp, 0, T * .9999, "ci thin", 600) + curve(g, out, 0, T, "co thick", 300) + `<text x="${g.l}" y="13"><tspan class="lab-i">${tx("Thin: in")}</tspan><tspan class="lab-o" dx="12">${tx("Thick: out")}</tspan></text>` + note(g, g.W - 10, 13, tx("Seconds"), "", "end");
  const h = frame("p-ffreq", [0, 20], [0, 1.35], { yt: [0, .5, 1], xt: [0, 5, 10, 15, 20] }), w = clamp((h.X(f0) - h.X(0)) * .5, 5, 22); let s = h.s;
  for (const [f, a] of parts) if (f <= 20) { const x = h.X(f) - w / 2; s += `<rect x="${x}" y="${h.Y(a)}" width="${w}" height="${h.Y(0) - h.Y(a)}" fill="color-mix(in srgb,var(--in) 14%,var(--card))" class="ci" stroke-width="1.5"/><rect class="fo" x="${x}" y="${h.Y(a * gain(f))}" width="${w}" height="${h.Y(0) - h.Y(a * gain(f))}"/>`; }
  s += curve(h, gain, 0, 20, "", 200).replace("<path ", '<path stroke="var(--ink)" ') + `<path stroke="var(--ink)" stroke-dasharray="3 4" d="M${h.X(fc)} ${h.Y(0)}V${h.Y(gain(fc))}"/><circle cx="${h.X(fc)}" cy="${h.Y(gain(fc))}" r="5" fill="var(--ink)"/>` + note(h, h.X(fc) + 9, h.Y(.707) - 8, tx("cutoff"));
  $("p-ffreq").innerHTML = s + note(h, h.W - 10, 13, h.W < 420 ? tx("Hz. Red in, blue out") : tx("Frequency in Hz. Red outline goes in, blue comes out"), "", "end");
  $("f-say").innerHTML = tx`At ${f1(f0, 1)} Hz the filter passes <b>${gain(f0).toFixed(3)}</b> of the size and delays the wave by <b>${(lag(f0) * 180 / Math.PI).toFixed(0)}°</b>.` + (sq ? " " + tx`The third harmonic, ${f1(3 * f0, 1)} Hz, keeps only ${gain(3 * f0).toFixed(3)}.` : "") + " " + tx("The sound is the same signal, 220 times faster."); tone.fresh(); };
const filtTone = (through) => () => { const sq = picked("f-kind") === "square", f0 = num("f-0"), fc = num("f-c"); return { hz: 220 * f0, cs: seq(1, sq ? 25 : 1).map((k) => { if (k % 2 === 0) return [0, 0]; const a = sq ? 4 / (k * Math.PI) : 1, q = through ? 1 / Math.hypot(1, k * f0 / fc) : 1, l = through ? Math.atan(k * f0 / fc) : 0; return [-a * q * Math.sin(l), a * q * Math.cos(l)]; }) }; };
for (const [id, thr] of [["f-in", false], ["f-out", true]]) $(id).addEventListener("click", (e) => tone.play(e.currentTarget, filtTone(thr)));
segs("f-kind", "filt"); wire([["f-0", (v) => f1(v, 1) + " Hz"], ["f-c", (v) => f1(v, 1) + " Hz"]], "filt");

// ---------- poles ----------
const MAP = () => `<circle r="1.42" fill="color-mix(in srgb,var(--in) 9%,var(--card))"/><circle r="1" fill="var(--card)" stroke="var(--ink)" stroke-width=".02"/><path d="M-1.42 0H1.42M0 -1.42V1.42" stroke="var(--rule)" stroke-width=".012"/><text x="0" y="-1.14" text-anchor="middle" font-size=".15" fill="var(--in)">${tx("grows")}</text><text x="0" y="-.62" text-anchor="middle" font-size=".15" fill="var(--soft)">${tx("settles")}</text>`;
redraw.pole = () => { const r = num("z-r"), a = num("z-a"), w = a * Math.PI / 180, x = r * Math.cos(w), y = r * Math.sin(w), pair = a > 0 && a < 180 && r > 0, c = r > 1 ? "var(--in)" : "var(--out)";
  const dot = (yy, o) => `<circle cx="${x}" cy="${-yy}" r=".09" fill="${c}" opacity="${o}"/>`;
  $("p-pole").innerHTML = MAP(c) + `<path d="M0 0L${x} ${-y}" stroke="${c}" stroke-width=".025"/>` + (pair ? dot(-y, .45) : "") + dot(y, 1);
  const g = frame("p-ring", [-.6, 23.6], [-3, 3], { yt: [-2, -1, 0, 1, 2], xt: seq(0, 20, 5) }); let s = g.s, gone = false;
  for (let n = 0; n < 24; n++) { const v = r ** n * Math.cos(w * n); if (Math.abs(v) > 3) { gone = true; s += `<path class="ci" stroke-width="2.5" d="M${g.X(n)} ${g.Y(0)}V${g.Y(3 * Math.sign(v))}"/>`; } else s += stem(g, n, v, r > 1 ? "i" : "o", 4); }
  g.el.innerHTML = s + (gone ? note(g, g.l, 13, tx("Off the chart"), "lab-i") : "");
  const half = r > 0 && r < 1 ? Math.log(.5) / Math.log(r) : 0;
  const hs = f1(half, 1);
  $("z-say").innerHTML = (r > 1 ? tx`<b>Unstable.</b> Each step is ${f1(r)} times the size of the last.` : r === 1 ? tx("<b>On the edge.</b> It never dies away and never grows.") : r === 0 ? tx("<b>Stable, no memory.</b> The tap is gone at the next step.") : half < 1 ? tx("<b>Stable.</b> The size halves every step or faster.") : tx`<b>Stable.</b> The size halves about every ${hs} steps.`) + (r === 0 ? "" : " " + (a === 0 ? tx("No wobble at all.") : a === 180 ? tx("It flips sign every step, the fastest wobble a list can hold.") : tx`One full wobble takes ${+(360 / a).toFixed(1)} steps. Wobbling poles come in mirrored pairs.`)); };
wire([["z-r", (v) => f1(v)], ["z-a", (v) => v + "°"]], "pole");
{ let hold = false; const el = $("p-pole"), go = (e) => { const b = el.getBoundingClientRect(), x = ((e.clientX - b.left) / b.width - .5) * 2.9, y = -((e.clientY - b.top) / b.height - .5) * 2.9; for (const [id, v] of [["z-r", Math.hypot(x, y)], ["z-a", Math.abs(Math.atan2(y, x)) * 180 / Math.PI]]) { $(id).value = v; $(id).dispatchEvent(new Event("input")); } };
  el.addEventListener("pointerdown", (e) => { hold = true; el.setPointerCapture(e.pointerId); go(e); }); el.addEventListener("pointermove", (e) => hold && go(e)); for (const n of ["pointerup", "pointercancel"]) el.addEventListener(n, () => { hold = false; }); }

// ---------- build your own system ----------
const NOISE = seq(0, 40).map((n) => +(Math.sin(n * 12.9898 + 4.1) * 43758.5453 % 1).toFixed(2));
const INPUTS = { imp: (n) => +(n === 0), step: () => 1, wave: (n) => Math.cos(2 * Math.PI * n / 12), fade: (n) => .9 ** n, rand: (n) => NOISE[n] };
const rootsOf = (a1, a2) => { const d = a1 * a1 + 4 * a2; return d >= 0 ? [[(a1 + Math.sqrt(d)) / 2, 0], [(a1 - Math.sqrt(d)) / 2, 0]] : [[a1 / 2, Math.sqrt(-d) / 2], [a1 / 2, -Math.sqrt(-d) / 2]]; };
redraw.gout = () => { const [a1, a2, b0, b1, b2] = ["g-a1", "g-a2", "g-b0", "g-b1", "g-b2"].map(num), xs = seq(0, 40).map(INPUTS[picked("g-in")]), y = [];
  xs.forEach((_, n) => { const p = (l, k) => n - k >= 0 ? l[n - k] : 0; y.push(a1 * p(y, 1) + a2 * p(y, 2) + b0 * xs[n] + b1 * p(xs, 1) + b2 * p(xs, 2)); });
  const top = clamp(Math.max(1, ...y.map(Math.abs)) * 1.12, 1.12, 12), low = Math.min(0, ...y, ...xs) < -1e-9 ? -top : 0, st = [.5, 1, 2, 5].find((v) => top / v <= 3.5) || 5, g = frame("p-gout", [-.8, 40.8], [low, top], { yt: seq(low ? -Math.floor(top / st) * st : 0, top, st), xt: seq(0, 40, 10) });
  let s = g.s, d = "", gone = false; xs.forEach((v, n) => { d += (n ? "L" : "M") + g.X(n).toFixed(1) + " " + g.Y(v).toFixed(1); }); s += `<path class="ln ci" style="stroke-width:1.4" d="${d}"/>`;
  y.forEach((v, n) => { if (Math.abs(v) > top) { gone = true; s += `<path class="co" stroke-width="2.5" d="M${g.X(n)} ${g.Y(0)}V${g.Y(Math.sign(v) * top)}"/>`; } else s += stem(g, n, v, "o", 3.6); });
  g.el.innerHTML = s + `<text x="${g.l}" y="13"><tspan class="lab-i">${tx("Input")}</tspan><tspan class="lab-o" dx="10">${tx("Output")}</tspan></text>` + (gone ? note(g, g.W - 10, 13, tx("Off the chart"), "", "end") : "");
  const fb = a1 || a2, ps = rootsOf(a1, a2).filter(([p, q]) => Math.hypot(p, q) > 1e-9), big = Math.max(0, ...ps.map(([p, q]) => Math.hypot(p, q))), edge = Math.abs(big - 1) < 1e-6;
  $("g-pole").innerHTML = MAP() + ps.map(([p, q]) => `<circle cx="${clamp(p, -1.65, 1.65)}" cy="${-q}" r=".09" fill="${big > 1 && !edge ? "var(--in)" : "var(--out)"}"/>`).join("");
  $("g-say").innerHTML = !fb ? tx("<b>Always safe.</b> With no feedback there are no poles away from the centre, and a tap is forgotten after two steps.") : edge ? tx("<b>On the edge.</b> A pole sits exactly on the circle. A tap never fades, and a steady input can pile up.") : big > 1 ? tx`<b>Unstable.</b> The farthest pole is ${f1(big)} from the centre, so the output grows about ${f1((big - 1) * 100, 0)}% a step in the end.` : tx`<b>Stable.</b> The farthest pole is ${f1(big)} from the centre.` + (ps.some(([, q]) => q) ? " " + tx("The poles are off the middle line, so it rings.") : ""); };
segs("g-in", "gout"); wire(["g-a1", "g-a2", "g-b0", "g-b1", "g-b2"].map((id) => [id, (v) => f1(v)]), "gout");

// ---------- calculus: slope and area, the bench equation, the integrals, the s-plane ----------
const fill = (g, fn, a, b, css, n = 300) => { let d = `M${g.X(a)} ${g.Y(0)}`; for (let i = 0; i <= n; i++) { const v = a + (b - a) * i / n; d += `L${g.X(v).toFixed(1)} ${g.Y(fn(v)).toFixed(1)}`; } return `<path d="${d}L${g.X(b)} ${g.Y(0)}Z" style="${css}"/>`; };
const PALE = "fill:color-mix(in srgb,var(--out) 24%,var(--card))", spot = (g, x, y, c = "var(--ink)", r = 6) => `<circle cx="${g.X(x)}" cy="${g.Y(y)}" r="${r}" fill="${c}" stroke="var(--card)" stroke-width="1.5"/>`;
const W4 = Math.PI / 2, CALC = { // signal, exact derivative, exact integral from 0
  sin: [(t) => Math.sin(W4 * t), (t) => W4 * Math.cos(W4 * t), (t) => (1 - Math.cos(W4 * t)) / W4],
  ramp: [(t) => Math.min(t, 2) / 2, (t) => t < 2 ? .5 : 0, (t) => t < 2 ? t * t / 4 : t - 1],
  exp: [(t) => Math.exp(-t), (t) => -Math.exp(-t), (t) => 1 - Math.exp(-t)] };
redraw.rate = () => { const kind = picked("k-x"), slope = picked("k-mode") === "d", t = num("k-t"), dt = num("k-dt"), [x, d, I] = CALC[kind], ts = seq(0, 4), g = frame("p-k1", [0, 4.6], [-1.25, $("p-k1").clientWidth < 420 ? 2 : 1.35], { yt: [-1, 0, 1], xt: ts }); let s = g.s;
  const m = (x(t + dt) - x(t)) / dt, corner = kind === "ramp" && Math.abs(t - 2) < 1e-6; let sum = 0;
  if (slope) { const line = (k, cls) => { const w = .9 / Math.hypot(1, k); return `<path class="ln ${cls}" d="M${g.X(t - Math.min(t, w))} ${g.Y(x(t) - k * Math.min(t, w))}L${g.X(t + w + (cls === "cg" ? dt : 0))} ${g.Y(x(t) + k * (w + (cls === "cg" ? dt : 0)))}"/>`; }; s += curve(g, x, 0, 4.6, "ci") + line(m, "cg") + (corner ? "" : line(d(t), "co")) + spot(g, t + dt, x(t + dt), "var(--soft)") + spot(g, t, x(t)); }
  else { for (let a = 0; a < t - 1e-9; a += dt) { const w = Math.min(dt, t - a), h = x(a); sum += h * w; s += `<rect x="${g.X(a)}" y="${g.Y(Math.max(h, 0))}" width="${g.X(a + w) - g.X(a)}" height="${Math.abs(g.Y(0) - g.Y(h))}" style="${PALE}" stroke="var(--out)"/>`; } s += curve(g, x, 0, 4.6, "ci") + spot(g, t, x(t)); }
  g.el.innerHTML = s + note(g, g.l, 13, tx("Signal"), "lab-i") + note(g, g.W - 10, 13, slope ? tx("Grey: slope over Δt. Blue: slope at t") : tx("Strips of width Δt"), "", "end");
  const F = slope ? d : I, h = frame("p-k2", [0, 4.6], slope ? [-1.8, 1.8] : [0, 3.8], { yt: slope ? [-1, 0, 1] : [0, 1, 2, 3], xt: ts });
  h.el.innerHTML = h.s + (slope && kind === "ramp" ? curve(h, () => .5, 0, 2, "co") + curve(h, () => 0, 2, 4.6, "co") : curve(h, F, 0, 4.6, "co")) + (slope && corner ? "" : spot(h, t, F(t), "var(--out)")) + note(h, h.l, 13, slope ? tx("Derivative") : tx("Integral from 0 to t"), "lab-o") + note(h, h.W - 10, 13, tx("Seconds"), "", "end");
  $("k-say").innerHTML = slope ? (corner ? tx("This is a corner. The slope before it is 0.5 and after it is 0, so there is no single derivative here.") : tx`Slope over the step: ${f1(m, 3)}. Slope at this instant: ${`<span class="o">${f1(d(t), 3)}</span>`}.`) : tx`The strips add up to ${f1(sum, 3)}. The exact area is ${`<span class="o">${f1(I(t), 3)}</span>`}.`; };
segs("k-mode", "rate"); segs("k-x", "rate"); wire([["k-t", (v) => f1(v) + " s"], ["k-dt", (v) => f1(v) + " s"]], "rate");

redraw.ode = () => { const T = num("o-tau"), dt = num("o-dt"), a = dt / T, y = (t) => 1 - Math.exp(-t / T), top = a > 1 ? 2.6 : 1.3, low = a > 1 ? -1 : 0, g = frame("p-euler", [0, 6], [low, top], { yt: a > 1 ? [-1, 0, 1, 2] : [0, .5, 1], xt: seq(0, 6) }); let s = g.s + curve(g, () => 1, 0, 6, "ci thin") + `<path class="ln cg da" d="M${g.X(0)} ${g.Y(0)}L${g.X(T)} ${g.Y(1)}V${g.Y(0)}"/>` + curve(g, y, 0, 6, "co"), v = 0, d = "", gap = 0, gone = false;
  for (let n = 0; n * dt <= 6 + 1e-9; n++) { if (n) v = a + (1 - a) * v; gap = Math.max(gap, Math.abs(v - y(n * dt))); if (v > top || v < low) { gone = true; break; } d += (n ? "L" : "M") + g.X(n * dt) + " " + g.Y(v); s += spot(g, n * dt, v, "var(--ink)", dt < .15 ? 3 : 5); }
  g.el.innerHTML = s + `<path class="ln thin" stroke="var(--ink)" d="${d}"/>` + note(g, g.l, 13, tx("Exact"), "lab-o") + note(g, g.W - 10, 13, gone ? tx("Off the chart") : tx("Dots: computer steps"), "", "end") + note(g, g.X(T) + 5, g.Y(0) - 6, "τ", "low");
  $("o-say").innerHTML = `<span class="m">a = ${f1(dt)} / ${f1(T)} = ${f1(a)}</span><br>` + (a > 2 + 1e-9 ? tx("<b>Runs away.</b> The step is more than twice τ, so every correction is bigger than the last.") : Math.abs(a - 2) < 1e-9 ? tx("<b>On the edge.</b> The dots jump between 0 and 2 for ever.") : a > 1 + 1e-9 ? tx("<b>Overshoots.</b> Each step corrects too far, then swings back.") : tx`The dots miss the exact curve by at most ${f1(gap, 3)}. Halve the step and see how that changes.`); };
wire([["o-tau", (v) => f1(v) + " s"], ["o-dt", (v) => f1(v) + " s"]], "ode");

redraw.cint = () => { const t = num("i-t"), T = num("i-tau"), end = picked("i-x") === "block" ? 1 : 1e9, h = (u) => u < 0 ? 0 : Math.exp(-u / T) / T, x = (l) => +(l >= 0 && l <= end), st = (u) => u < 0 ? 0 : 1 - Math.exp(-u / T), y = (u) => st(u) - st(u - end), hi = clamp(Math.min(t, end), 0, 4.5), ts = seq(-2, 4);
  const g = frame("p-ci1", [-2.2, 4.4], [0, 2.3], { yt: [0, 1, 2], xt: ts }); let s = g.s; if (hi > 0) s += fill(g, (l) => h(t - l), 0, hi, PALE);
  const e = Math.min(end, 4.4); s += `<path class="ln ci" d="M${g.X(-2.2)} ${g.Y(0)}H${g.X(0)}V${g.Y(1)}H${g.X(e)}${end < 4 ? `V${g.Y(0)}H${g.X(4.4)}` : ""}"/>` + curve(g, (l) => h(t - l), -2.2, t, "", 200).replace("<path ", '<path stroke="var(--ink)" ') + `<path class="ln" stroke="var(--ink)" d="M${g.X(t)} ${g.Y(1 / T)}V${g.Y(0)}"/>`;
  g.el.innerHTML = s + `<text x="${g.l}" y="13"><tspan class="lab-i">x(λ)</tspan><tspan dx="12" style="fill:var(--ink);font-weight:600">h(t − λ)</tspan></text>` + note(g, g.W - 10, 13, tx("Shaded: the product"), "", "end");
  const k = frame("p-ci2", [-2.2, 4.4], [0, 1.2], { yt: [0, .5, 1], xt: ts }); k.el.innerHTML = k.s + curve(k, y, -2.2, 4.4, "co thin") + curve(k, y, -2.2, t, "co thick") + spot(k, t, y(t), "var(--out)") + note(k, k.l, 13, tx("Output y(t)"), "lab-o") + note(k, k.W - 10, 13, tx("Seconds"), "", "end");
  $("i-say").innerHTML = (t <= 0 ? tx("No overlap yet, so the output is zero.") : t <= end ? tx`They overlap from 0 to ${f1(t)}.` : tx("The whole block is covered: they overlap from 0 to 1.")) + "<br>" + tx`Shaded area: ${`<span class="o">y(${f1(t)}) = ${f1(y(t), 3)}</span>`}`; };
segs("i-x", "cint"); wire([["i-t", (v) => f1(v) + " s"], ["i-tau", (v) => f1(v) + " s"]], "cint");

redraw.coef = () => { const kind = picked("q-x"), k = num("q-k"), x = { sq: (t) => +(Math.abs(t) <= .25), tri: (t) => 1 - 2 * Math.abs(t), c3: (t) => Math.cos(6 * Math.PI * t) }[kind], p = (t) => x(t) * Math.cos(2 * Math.PI * k * t), g = frame("p-co", [-.5, .5], [-1.2, 1.3], { yt: [-1, 0, 1], xt: [-.5, -.25, 0, .25, .5] }), N = 8000; let up = 0, dn = 0;
  for (let i = 0; i < N; i++) { const q = p(-.5 + (i + .5) / N) / N; q > 0 ? (up += q) : (dn -= q); }
  g.el.innerHTML = g.s + fill(g, (t) => Math.max(0, p(t)), -.5, .5, PALE, 900) + fill(g, (t) => Math.min(0, p(t)), -.5, .5, "fill:color-mix(in srgb,var(--ink) 22%,var(--card))", 900) + curve(g, x, -.5, .5, "ci thin", 1200) + curve(g, (t) => Math.cos(2 * Math.PI * k * t), -.5, .5, "cg da") + curve(g, p, -.5, .5, "co", 1200) + `<text x="${g.l}" y="13"><tspan class="lab-i">${tx("Signal")}</tspan><tspan dx="10">${tx("Cosine")}</tspan></text>` + note(g, g.W - 10, 13, tx("Their product"), "lab-o", "end");
  $("q-say").innerHTML = tx`Area above the line: ${f1(up, 3)}. Below it: ${f1(dn, 3)}.` + "<br>" + tx`Twice the difference: ${`<span class="o">a<sub>${k}</sub> = ${f1(2 * (up - dn), 3)}</span>`}`; };
segs("q-x", "coef"); wire([["q-k", (v) => "k = " + v]], "coef");

redraw.splane = () => { const a = num("e-s"), w = num("e-w"), bad = a > 0, c = bad ? "var(--in)" : "var(--out)", g = frame("p-smap", [-3.3, 1], [-11.5, 11.5], { yt: [-10, 0, 10], xt: [-3, -2, -1, 0] });
  const R = g.X(0); g.el.innerHTML = `<rect x="${R}" y="20" width="${g.W - 10 - R}" height="${g.H - 46}" fill="color-mix(in srgb,var(--in) 11%,var(--card))"/>` + g.s + `<path stroke="var(--ink)" stroke-width="2" d="M${R} 20V${g.H - 26}"/>` + (w ? `<g opacity=".45">${spot(g, a, -w, c, 7)}</g>` : "") + spot(g, a, w, c, 8) + note(g, g.l, 13, tx("settles")) + note(g, g.W - 10, 13, tx("grows"), "lab-i", "end") + note(g, g.l + 2, g.Y(0) - 6, "σ") + note(g, R - 6, 34, "ω", "", "end");
  const h = frame("p-sring", [0, 4], [-3, 3], { yt: [-2, -1, 0, 1, 2], xt: seq(0, 4) }), y = (t) => Math.exp(a * t) * Math.cos(w * t), env = (t) => clamp(Math.exp(a * t), 0, 3); h.el.innerHTML = h.s + (w ? curve(h, env, 0, 4, "cg da") + curve(h, (t) => -env(t), 0, 4, "cg da") : "") + curve(h, (t) => clamp(y(t), -3, 3), 0, 4, bad ? "ci" : "co", 700) + note(h, h.W - 10, 13, tx("Seconds"), "", "end");
  $("e-say").innerHTML = (bad ? tx`<b>Unstable.</b> It grows 2.72 times larger every ${f1(1 / a, 1)} s.` : a > -1e-9 ? tx("<b>On the edge.</b> It never dies away and never grows.") : tx`<b>Stable.</b> It fades to 37% every ${f1(-1 / a)} s.`) + "<br>" + tx`Sampled 10 times a second, this pole lands ${f1(Math.exp(a / 10), 3)} from the centre, at ${f1(w * 18 / Math.PI, 0)}°.`; };
wire([["e-s", (v) => f1(v, 1)], ["e-w", (v) => tx`${f1(v, 1)} rad/s`]], "splane");

// ---------- practice problems ----------
let drafts = {}; try { drafts = JSON.parse(localStorage.getItem("signals-lesson-work") || "{}") || {}; } catch {}
const keepDraft = (id, v) => { drafts[id] = v; drop($(id).querySelector(".fb")); try { localStorage.setItem("signals-lesson-work", JSON.stringify(drafts)); } catch {} };
const listOf = (id, n, fill) => Array.isArray(drafts[id]) && drafts[id].length === n ? drafts[id] : Array(n).fill(fill);
const typed = (s) => { const t = String(s).trim().replace(/[−–]/g, "-").replace(",", "."); return t === "" ? NaN : Number(t); };
// Dots or bars the learner drags to a value
function builder(pid, svg, { ns, y, step, yt, target, bars, live }) { const val = listOf(pid, ns.length, 0).map((v) => clamp(+v || 0, y[0], y[1])), el = $(svg); let at = 0, bad = new Set(), hold = false, g;
  const draw = redraw[svg] = () => { g = frame(svg, [ns[0] - .6, ns[ns.length - 1] + .6], [y[0] - (y[0] < 0 ? .3 : 0), y[1] + step * .4], { yt, xt: ns }); let s = g.s;
    ns.forEach((n, i) => { const c = bad.has(i) ? "i" : "o", w = Math.min(44, (g.X(1) - g.X(0)) * .6); if (i === at && document.activeElement === el) s += `<rect x="${g.X(n) - (g.X(1) - g.X(0)) / 2}" y="18" width="${g.X(1) - g.X(0)}" height="${g.H - 44}" fill="color-mix(in srgb,var(--ink) 9%,transparent)"/>`; s += bars ? `<rect class="f${c}" x="${g.X(n) - w / 2}" y="${g.Y(val[i])}" width="${w}" height="${Math.max(3, g.Y(0) - g.Y(val[i]))}"/>` : stem(g, n, val[i], c, 8); });
    el.innerHTML = s + (bars ? note(g, g.l, 13, tx("Your bars"), "lab-o") : ""); live?.(val); };
  const put = (i, v) => { at = clamp(i, 0, ns.length - 1); v = clamp(Math.round(v / step) * step, y[0], y[1]); if (val[at] !== v) { val[at] = v; bad.clear(); keepDraft(pid, val); } draw(); };
  const aim = (e, first) => { const r = el.getBoundingClientRect(), px = e.clientX - r.left, w = g.X(1) - g.X(0), py = e.clientY - r.top; const i = first ? Math.round((px - g.X(ns[0])) / w) : at; put(i, (g.Y(0) - py) / (g.Y(0) - g.Y(1))); };
  el.addEventListener("pointerdown", (e) => { hold = true; el.setPointerCapture(e.pointerId); aim(e, true); }); el.addEventListener("pointermove", (e) => hold && aim(e, false)); for (const n of ["pointerup", "pointercancel"]) el.addEventListener(n, () => { hold = false; });
  el.addEventListener("keydown", (e) => { const k = e.key; if (k === "ArrowLeft" || k === "ArrowRight") put(at + (k === "ArrowRight" ? 1 : -1), val[clamp(at + (k === "ArrowRight" ? 1 : -1), 0, ns.length - 1)]); else if (k === "ArrowUp" || k === "ArrowDown") put(at, val[at] + (k === "ArrowUp" ? step : -step)); else return; e.preventDefault(); }); el.addEventListener("focus", draw); el.addEventListener("blur", draw);
  return { check() { bad = new Set(ns.map((_, i) => i).filter((i) => Math.abs(val[i] - target[i]) > 1e-9)); draw(); const at = `${bars ? "k" : "n"} = ${[...bad].map((i) => f1(ns[i], 0)).join(", ")}`, n = bad.size; return n ? () => bars ? (n === 1 ? tx`1 bar is off, shown in red: ${at}.` : tx`${n} bars are off, shown in red: ${at}.`) : n === 1 ? tx`1 dot is off, shown in red: ${at}.` : tx`${n} dots are off, shown in red: ${at}.` : ""; }, reset() { val.fill(0); bad.clear(); keepDraft(pid, val); draw(); } }; }
function numbers(pid, target, tol, miss) { const ins = [...$(pid).querySelectorAll("input")], saved = listOf(pid, ins.length, ""); ins.forEach((el, i) => { el.value = saved[i]; el.addEventListener("input", () => { el.removeAttribute("data-r"); keepDraft(pid, ins.map((x) => x.value)); }); el.addEventListener("keydown", (e) => { if (e.key === "Enter") $(pid).querySelector("[data-do=check]").click(); }); });
  return { check() { const v = ins.map((el) => typed(el.value)); let wrong = 0, blank = 0; v.forEach((x, i) => { const ok = Math.abs(x - target[i]) <= tol[i]; if (Number.isNaN(x)) { blank++; ins[i].dataset.r = "empty"; } else { wrong += !ok; ins[i].dataset.r = ok ? "yes" : "no"; } }); return blank ? () => tx("Fill in every box with a number first.") : wrong ? () => miss?.(v) || tx`${wrong} of ${v.length} not right yet.` : ""; }, reset() { ins.forEach((el) => { el.value = ""; el.removeAttribute("data-r"); }); keepDraft(pid, []); } }; }
function board(pid, cols, rows) { const el = $(pid + "-b"), n = rows.length * cols.length, val = listOf(pid, n, "");
  el.innerHTML = (cols.length > 1 ? `<div class="hd"><span></span>${cols.map(() => "<span></span>").join("")}</div>` : "") + rows.map((r, i) => `<div><span class="m eqn">${r.eq}</span>${cols.map((c, j) => `<span class="seg" role="group" data-c="${i * cols.length + j}">${c.opts.map((o, k) => `<button type="button" data-k="${k}"></button>`).join("")}</span>`).join("")}${r.run ? `<button type="button" class="go" data-to="build" data-set="${r.run}"></button>` : ""}<p class="why" hidden></p></div>`).join("");
  const segsOf = [...el.querySelectorAll("[data-c]")], show = () => segsOf.forEach((s, i) => { for (const b of s.children) b.setAttribute("aria-pressed", String(val[i]) === b.dataset.k); }); show();
  el.addEventListener("click", (e) => { const b = e.target.closest("[data-k]"); if (!b) return; const s = b.parentNode; val[+s.dataset.c] = b.dataset.k; s.removeAttribute("data-r"); keepDraft(pid, val); show(); });
  const why = [...el.querySelectorAll(".why")];
  const label = () => { el.querySelectorAll(".hd span").forEach((s, i) => { s.textContent = i ? tx(cols[i - 1].name) : tx("System"); }); segsOf.forEach((s, i) => { const c = cols[i % cols.length]; s.dataset.short = tx(c.name); s.setAttribute("aria-label", tx(c.name)); [...s.children].forEach((b, k) => { b.textContent = tx(c.opts[k]); }); }); el.querySelectorAll(".go").forEach((b) => { b.textContent = tx("Run it"); }); why.forEach((w, i) => { w.textContent = tx(rows[i].why); }); }; label(); I18N.on(label);
  return { check() { let bad = 0, blank = 0; rows.forEach((r, i) => { let ok = true; r.ans.forEach((a, j) => { const k = i * cols.length + j; if (val[k] === "") { blank++; ok = false; } else if (+val[k] !== a) { bad++; ok = false; segsOf[k].dataset.r = "no"; } }); why[i].hidden = !ok; }); return bad ? () => tx`${bad} not right yet, marked ✗.` + (blank ? " " + tx`${blank} still to choose.` : "") : blank ? () => tx`So far so good. ${blank} still to choose.` : ""; }, reset() { val.fill(""); segsOf.forEach((s) => s.removeAttribute("data-r")); why.forEach((w) => { w.hidden = true; }); keepDraft(pid, val); show(); } }; }

const beat = (t) => Math.cos(2 * Math.PI * t) + Math.sin(3 * Math.PI * t);
redraw.per = () => { const T = num("d-T"), g = frame("p-perplot", [0, 6], [-2.2, 2.2], { yt: [-2, 0, 2], xt: seq(0, 6) }); g.el.innerHTML = g.s + curve(g, beat, 0, 6, "ci") + curve(g, (t) => beat(t - T), T, 6, "co da") + note(g, g.l, 13, tx("Signal"), "lab-i") + note(g, g.W - 10, 13, tx("Copy, T later"), "lab-o", "end");
  let gap = 0; for (let t = 0; t < 2; t += .01) gap = Math.max(gap, Math.abs(beat(t) - beat(t - T))); $("d-say").textContent = gap < .01 ? tx("The copy lands on the signal everywhere.") : tx`The widest gap between them is ${f1(gap)}.`; };
wire([["d-T", (v) => f1(v) + " s"]], "per");
redraw.bars = (val = drafts["p-bars"] || []) => { const g = frame("p-barwave", [0, 2 * Math.PI], [-3.3, 3.3], { yt: [-3, 0, 3], xt: [] }), v = Array.isArray(val) ? val : []; g.el.innerHTML = g.s + curve(g, (t) => 2 * Math.cos(t) + Math.cos(4 * t), 0, 2 * Math.PI, "cg da") + curve(g, (t) => v.reduce((s, a, k) => s + a * Math.cos(k * t), 0), 0, 2 * Math.PI, "ci") + note(g, g.W - 10, 13, tx("Grey: the target"), "", "end"); };
const YN = ["Yes", "No"];
const PROBS = {
  "p-period": { tool: { check() { const T = num("d-T"); return T === 2 ? "" : () => T === 4 ? tx("It does match at 4 seconds, but that is two repeats. Look for a smaller slide.") : T === 1 ? tx("At 1 second the first wave lines up, but the second is upside down.") : tx("Not yet. Look at the widest gap: it should drop to zero."); }, reset() { $("d-T").value = .5; $("d-T").dispatchEvent(new Event("input")); } }, right: "Yes, 2 seconds. In that time the first wave fits exactly 2 turns and the second exactly 3.", hints: ["cos(2πt) finishes a turn every 1 second.", "sin(3πt) finishes a turn every 2/3 of a second.", "Find the first moment when both have finished whole turns: 1, <b>2</b>, 3 … and 2/3, 4/3, <b>2</b> … They meet at 2 seconds."] },
  "p-pulse": { tool: builder("p-pulse", "b-pulse", { ns: seq(-3, 7), y: [-1, 2], step: 1, yt: [-1, 0, 1, 2], target: seq(-3, 7).map((n) => +(n >= -1) - +(n >= 2) + +(n >= 4)) }), right: "Yes. On from −1 to 1, off at 2 and 3, then on for good from 4.", hints: ["u(n + 1) switches on where n + 1 = 0, so at n = −1.", "−u(n − 2) takes 1 away from n = 2 onwards. That cancels the first switch.", "u(n − 4) adds 1 from n = 4 onwards. So the values from −3 to 7 are 0, 0, 1, 1, 1, 0, 0, 1, 1, 1, 1."] },
  "p-trap": { tool: builder("p-trap", "b-trap", { ns: seq(-1, 9), y: [0, 4], step: 1, yt: seq(0, 4), target: [0, 0, 1, 2, 2, 2, 2, 1, 0, 0, 0] }), right: "Yes. Up for two steps, level, then down for two steps.", hints: ["r(n) climbs by 1 a step from n = 0. Until n = 2 nothing else is switched on.", "−r(n − 2) climbs downwards at the same rate, so from n = 2 the two cancel and the total stays level.", "−r(n − 5) makes it fall from n = 5, and r(n − 7) stops the fall at n = 7. From −1 to 9 the values are 0, 0, 1, 2, 2, 2, 2, 1, 0, 0, 0."] },
  "p-slope": { tool: numbers("p-slope", [6, 3], [.02, .02], (v) => v[0] === 3 ? tx("For the slope, the 2 inside the brackets multiplies too.") : ""), right: "Yes: 6 amperes per second, and 3 coulombs.", hints: ["The derivative of sin(2t) is 2 cos(2t). The 2 comes from inside the brackets.", "At t = 0 the slope is 3 × 2 × cos(0) = 6.", "The integral of 3 sin(2t) is −1.5 cos(2t). Between 0 and π/2 that goes from −1.5 to 1.5, so the charge is 3."] },
  "p-ode": { tool: numbers("p-ode", [.2, 3.16, 25], [.001, .02, .2], (v) => Math.abs(v[1] - .632) < .01 ? tx("0.632 is the fraction. The supply is 5 V, not 1.") : ""), right: "Yes: 0.2 s, 3.16 V and 25 V/s.", hints: ["τ = RC = 10000 × 0.00002 = 0.2 s.", "The step is 5 V, so y(t) = 5(1 − e<sup>−t/0.2</sup>). At 0.2 s that is 5 × 0.632 = 3.16 V.", "At the start y = 0, so τ dy/dt = 5. That makes dy/dt = 5 / 0.2 = 25 V/s."] },
  "p-cint": { tool: numbers("p-cint", [.4323, .0585], [.003, .0016], (v) => Math.abs(v[0] - .865) < .005 ? tx("Close. Integrating e<sup>−2t</sup> also divides by 2.") : ""), right: "Yes: 0.432, then 0.059 once the block has passed.", hints: ["At t = 1 the overlap runs from 0 to 1, so y(1) is the integral of e<sup>−2(1 − λ)</sup> from 0 to 1.", "That is (1 − e<sup>−2</sup>) / 2 = (1 − 0.135) / 2 = 0.432.", "After t = 1 there is no input, so the output only fades: y(2) = 0.432 × e<sup>−2</sup> = 0.059."] },
  "p-coef": { tool: numbers("p-coef", [.25, .4502, .3183], [.002, .004, .004], (v) => Math.abs(v[1] - .225) < .004 ? tx("Check the front of the formula: the integral is multiplied by 2/T.") : ""), right: "Yes: 0.25, 0.450 and 0.318. A shorter pulse spreads into more harmonics.", hints: ["The average is the area over one period: height 1 times width 1/4 = 0.25.", "With T = 1 and limits −1/8 and 1/8, a<sub>k</sub> = 2 sin(πk/4) / (πk).", "a<sub>1</sub> = 2 × 0.707 / 3.142 = 0.450 and a<sub>2</sub> = 2 × 1 / 6.283 = 0.318."] },
  "p-laplace": { tool: numbers("p-laplace", [-1, -2, 1], [.001, .001, .01], (v) => v[0] === 1 && v[1] === 2 ? tx("Check the signs. s + 1 is zero when s = −1.") : v[0] === -2 && v[1] === -1 ? tx("Right poles, wrong boxes. Which one is nearer zero?") : ""), right: "Yes: poles at −1 and −2, both in the safe half. The slower part fades to 37% in 1 second.", hints: ["Two derivatives give s² and one gives s, so s² + 3s + 2 = 0.", "That factors into (s + 1)(s + 2) = 0.", "The poles are −1 and −2. The slower part is e<sup>−t</sup>, which is down to 37% after 1 second."] },
  "p-rate": { tool: numbers("p-rate", [12 / Math.PI], [.03], ([v]) => Math.abs(v - 24) < .5 ? tx("24 is twice 12, but the 12 is in radians per second. Turn it into hertz first.") : Math.abs(v - 1.91) < .03 ? tx("That is the highest frequency in hertz. How does the sampling rate compare with it?") : Math.abs(v - 1 / Math.PI) < .03 ? tx("That comes from the slower wave. The fastest one sets the limit.") : ""), right: "Yes, about 3.82 samples a second. In practice you would go well above it.", hints: ["Only the fastest wave matters. Here that is the one with 12t.", "One turn is 2π radians, so divide by 2π: 12 / 6.283 = 1.91 Hz.", "Double it: 2 × 1.91 = 3.82 samples a second. The sizes 6 and 8 and the phases make no difference."] },
  "p-steps": { tool: numbers("p-steps", [1, .8, .14, .112], [.0051, .0051, .0051, .0021], (v) => Math.abs(v[2] - .64) < .01 ? tx("Check y(2). The tap from two steps ago comes back through the −0.5 x(n−2) part.") : ""), right: "Yes: 1, 0.8, 0.14, 0.112. From here on it just shrinks by 0.8 a step.", hints: ["At step 0 the input is 1 and there is no past: y(0) = 0.8 × 0 + 1 − 0.5 × 0 = 1.", "At step 1 the input is 0: y(1) = 0.8 × 1 = 0.8.", "At step 2, x(n−2) is x(0) = 1: y(2) = 0.8 × 0.8 − 0.5 = 0.14. Then y(3) = 0.8 × 0.14 = 0.112."] },
  "p-sort": { tool: board("p-sort", [{ name: "Linear", opts: YN }, { name: "Time-inv.", opts: YN }], [
    { eq: "y(n) = 5 x(n)", ans: [0, 0], why: "A plain scaling passes both." }, { eq: "y(t) = x(t) + x(t − 1)", ans: [0, 0], why: "Scaling, delaying and adding are all allowed." }, { eq: "y(n) = n² x(n)", ans: [0, 1], why: "x is only multiplied, so it is linear. The n² means the same input gets a different answer later." }, { eq: "y(n) = x(n)²", ans: [1, 0], why: "Doubling the input gives four times the output. The clock plays no part." }, { eq: "y(n) = x(5n)", ans: [0, 1], why: "It keeps every fifth value. Delay the input by one step and it picks out different values." }, { eq: "y(t) = 3 x(t) + 2 cos(πt/3)", ans: [1, 1], why: "With no input it still puts out a wave, so doubling fails. That wave is tied to the clock, so delaying fails too." }]), right: "All twelve right.", hints: ["Quick test for linear: put in nothing. A linear system must then give nothing. One of these does not.", "Quick test for time-invariant: does the formula use the clock anywhere except inside x( ), and does the clock inside run at normal speed?", "Linear: all but x(n)² and the one with the cosine. Time-invariant: 5x(n), x(t) + x(t − 1) and x(n)²."] },
  "p-tri": { tool: builder("p-tri", "b-tri", { ns: seq(-1, 6), y: [0, 8], step: 1, yt: [0, 2, 4, 6, 8], target: [0, 2, 4, 6, 4, 2, 0, 0] }), right: "Yes. Two blocks sliding past each other always make a peak like this.", hints: ["Each input tap of size 2 sets off its own copy: 2, 2, 2.", "The copies start at steps 0, 1 and 2. Write them on three rows, each shifted one to the right.", "Add down the columns: 2, 4, 6, 4, 2 for n = 0 to 4. The most overlap is at n = 2."] },
  "p-chain": { tool: numbers("p-chain", [1, 7, 10, -1, -5], Array(5).fill(1e-6), (v) => v[0] === 1 && v[1] === 6 && v[2] === 5 ? tx("1, 6, 5 is right for the first two systems. Now pass it through the third.") : ""), right: "Yes: 1, 7, 10, −1, −5. One system can stand in for all three.", hints: ["Side by side means add: 2 − 1, 3 + 3, 4 + 1 gives 1, 6, 5.", "One after the other means convolve: 1, 6, 5 with 1, 1, −1. You can set these up in rows as in the last problem.", "The rows are 1, 1, −1 then 6, 6, −6 one step later, then 5, 5, −5 two steps later. The columns add to 1, 7, 10, −1, −5."] },
  "p-bars": { tool: builder("p-bars", "b-bars", { ns: seq(0, 6), y: [0, 3], step: .5, yt: [0, 1, 2, 3], target: [0, 2, 0, 0, 1, 0, 0], bars: true, live: (v) => redraw.bars(v) }), right: "Yes: 2 at bar 1 and 1 at bar 4. Those are the two numbers in the formula.", hints: ["The big slow swing goes round once in the window. That is bar 1.", "The small ripples on top come four to a window.", "The formula gives the sizes: 2 on bar 1, 1 on bar 4, nothing elsewhere."] },
  "p-gain": { tool: numbers("p-gain", [3 / Math.SQRT2, 45], [.015, .6], ([a]) => Math.abs(a - 1.06) < .01 ? tx("1.06 is how much the system scales the wave. The input wave has size 2.") : ""), right: "Yes. The output is about 2.12 cos(2t − 15°): the same speed, a new size, and 45° later.", hints: ["The wave turns at the number in front of t, so Ω = 2.", "The factor is 3 / √(4 + 4) = 3 / 2.828 = 1.061.", "Output size: 2 × 1.061 = 2.12. The delay is the angle whose tangent is 2 / 2 = 1, which is 45°."] },
  "p-verdict": { tool: board("p-verdict", [{ name: "After one tap", opts: ["Settles", "On the edge", "Runs away"] }], [
    { eq: "y(n) = 0.8 y(n−2) + x(n) − 0.5 x(n−1)", ans: [0], why: "Poles at 0.89 and −0.89, both inside the circle.", run: "g-a1=0,g-a2=0.8,g-b0=1,g-b1=-0.5,g-b2=0,g-in=imp" }, { eq: "y(n) = −y(n−1) + 2 x(n) + x(n−1)", ans: [1], why: "One pole at −1, right on the circle. It flips between two values for ever.", run: "g-a1=-1,g-a2=0,g-b0=2,g-b1=1,g-b2=0,g-in=imp" }, { eq: "y(n) = −y(n−1) + 0.3 y(n−2) + 2 x(n)", ans: [2], why: "One pole is at −1.24, outside the circle.", run: "g-a1=-1,g-a2=0.3,g-b0=2,g-b1=0,g-b2=0,g-in=imp" }, { eq: "y(n) = 0.2 y(n−1) − 0.1 y(n−2) − x(n−1)", ans: [0], why: "Two poles only 0.32 from the centre. It dies almost at once.", run: "g-a1=0.2,g-a2=-0.1,g-b0=0,g-b1=-1,g-b2=0,g-in=imp" }]), right: "All four right.", hints: ["Only the y terms on the right matter. The x terms can't make a system unstable.", "Press Run it and look at the pole map as well as the plot.", "In order: settles, on the edge, runs away, settles."] },
};
for (const [id, p] of Object.entries(PROBS)) { const el = $(id); let shown = 0; const fb = el.querySelector(".fb"), hb = el.querySelector("[data-do=hint]"), hints = el.querySelector(".hints");
  el.addEventListener("input", () => drop(fb));
  el.addEventListener("click", (e) => { const act = e.target.closest("[data-do]")?.dataset.do; if (act === "check") { const m = p.tool.check(); put(fb, m || (() => `<b>${tx(p.right)}</b>`)); if (!m) finish(id); }
    if (act === "hint") { const li = document.createElement("li"), h = p.hints[shown++]; hints.append(li); put(li, () => tx(h)); hb.hidden = shown === p.hints.length; put(hb, () => tx(shown === p.hints.length - 1 ? "Show the working" : "Another hint")); }
    if (act === "reset") { p.tool.reset(); drop(fb); } }); }

for (const el of document.querySelectorAll(".plot[data-d]")) { redraw[el.dataset.d](); sizes.observe(el); }

// ---------- quick checks ----------
const QUIZ = {
  signal: ["Two waves have the same height, and one repeats twice as often. Which number is different?", [["Amplitude", "Amplitude is the height, and the heights match."], ["Frequency", "Yes. Repeating more often is a higher frequency."], ["Phase", "Phase only sets the starting point. It doesn't change how often the wave repeats."]], 1],
  shapes: ["What does u(n − 3) look like?", [["A step that switches on at n = 3", "Yes. Subtracting 3 makes the same thing happen three steps later."], ["A step that switches on at n = −3", "It's tempting, but the minus sign means later. At n = 3, n − 3 reaches 0 and the step turns on."], ["A step that is 3 units smaller", "The 3 is inside the brackets, so it moves the signal in time, not in height."]], 0],
  sampling: ["A vibration contains nothing above 40 Hz. How fast must you sample it?", [["Exactly 40 samples a second", "One look per cycle always catches the same point, so the wave looks like a constant."], ["At least 60 samples a second", "Not enough. At 60, the 40 Hz part would look like 20 Hz."], ["More than 80 samples a second", "Yes. More than twice the highest frequency."]], 2],
  calc: ["A signal reaches a smooth peak. What is its derivative at the top?", [["Zero", "Yes. At the top it is neither rising nor falling."], ["The height of the peak", "The height is the value of the signal. The derivative is its slope."], ["Its largest value", "The slope is largest where the line climbs fastest, before the peak."]], 0],
  system: ["You raise the time constant τ. What happens to the blue line?", [["It gets smoother and later", "Yes. More memory gives more smoothing, and you pay for it with delay."], ["It gets smoother with no other change", "Smoother, yes, but a longer memory also means it reacts later."], ["It follows red more closely", "That is what a smaller τ does."]], 0],
  rules: ["A system gives 10 for an input of 2, and 25 for an input of 4. Is it linear?", [["Yes, more in gives more out", "Growing isn't enough. Doubling the input must exactly double the output."], ["No", "Right. Doubling 2 to 4 should have given 20."], ["You can't tell from two readings", "One counterexample is enough to prove it isn't. Proving that a system is linear is the harder job."]], 1],
  convolution: ["A system's impulse response is 3, 1. The input is 2, 0, 0. What comes out?", [["3, 1, 0", "That is the response to a tap of size 1. This tap has size 2."], ["2, 6, 2", "There is only one tap, so there is only one copy of the response, starting at step 0."], ["6, 2, 0", "Yes. One tap of size 2 gives twice the impulse response."]], 2],
  harmonics: ["A signal repeats 60 times a second. Which of these can be in its spectrum?", [["90 Hz", "90 isn't a whole multiple of 60. A wave at 90 Hz wouldn't fit the repeat."], ["300 Hz", "Yes. That is 5 × 60, the 5th harmonic."], ["30 Hz", "A 30 Hz wave would make the signal repeat only 30 times a second."]], 1],
  filter: ["A 50 Hz sinusoid goes into an LTI system and settles. What can come out?", [["A 50 Hz sinusoid with a new size and phase", "Yes. An LTI system never creates a new frequency."], ["A 100 Hz sinusoid", "New frequencies are a sign of a nonlinear system, such as the squarer."], ["A 50 Hz square wave", "A square wave contains 150 Hz, 250 Hz and more. An LTI system can't add those."]], 0],
  stability: ["A system has poles at distances 0.5 and 1.02 from the centre. Is it stable?", [["Yes, the average is under 1", "Averages don't help. The growing part never stops growing."], ["Yes, 1.02 is close enough", "It grows only 2% a step, but after 100 steps that is more than 7 times larger."], ["No", "Right. One pole outside the circle is enough to make it run away."]], 2],
};
const finish = (id) => { done.add(id); try { localStorage.setItem("signals-lesson-done", JSON.stringify([...done])); } catch {} score(); };
let done = new Set(); try { done = new Set(JSON.parse(localStorage.getItem("signals-lesson-done") || "[]").filter((k) => k in QUIZ || k in PROBS)); } catch {}
const score = () => { const items = [...document.querySelectorAll("[data-item]")]; $("score").textContent = tx`${items.filter((e) => done.has(e.dataset.item)).length} of ${items.length} done`; for (const e of document.querySelectorAll(".prob")) e.toggleAttribute("data-ok", done.has(e.id)); for (const a of document.querySelectorAll("nav a")) { const id = a.hash.slice(1), own = [...$(id === "signal" ? "wave" : id).querySelectorAll("[data-item]")]; a.toggleAttribute("data-done", own.length > 0 && own.every((e) => done.has(e.dataset.item))); } };
for (const [id, [q, opts, ok]] of Object.entries(QUIZ)) { const el = $("q-" + id);
  el.innerHTML = `<h3></h3><div class="opts">${opts.map((_, i) => `<button type="button" data-i="${i}"></button>`).join("")}<p class="fb" role="status"></p></div>`; put(el.firstChild, () => tx`Quick check: ${tx(q)}`); el.querySelectorAll("button").forEach((b, i) => put(b, () => tx(opts[i][0])));
  el.addEventListener("click", (e) => { const b = e.target.closest("button"); if (!b) return; const i = +b.dataset.i, yes = i === ok; for (const o of el.querySelectorAll("button")) if (yes) o.removeAttribute("data-r"); b.dataset.r = yes ? "yes" : "no"; put(el.querySelector(".fb"), () => tx(opts[i][1])); if (yes) finish(id); }); }
score();
const links = [...document.querySelectorAll("nav a")], spots = links.map((a) => $(a.hash.slice(1)));
const mark = () => { let k = 0; spots.forEach((s, i) => { if (s.getBoundingClientRect().top < innerHeight * .4) k = i; }); links.forEach((a, i) => i === k ? a.setAttribute("aria-current", "true") : a.removeAttribute("aria-current")); if (k !== mark.at) { mark.at = k; const bar = links[k].parentNode; bar.scrollTo({ left: links[k].offsetLeft - bar.clientWidth / 2 + links[k].offsetWidth / 2, behavior: still.matches ? "auto" : "smooth" }); } };
addEventListener("scroll", mark, { passive: true }); mark();

// ---------- start in the reader's language, and redraw every label when it changes ----------
I18N.on(() => { shows.forEach((f) => f()); crank.draw(); bench.draw(); for (const el of document.querySelectorAll(".plot[data-d]")) redraw[el.dataset.d](); score(); mark(); });
for (const p of [QUIZ, PROBS]) (function walk(o) { for (const [k, v] of Object.entries(o)) if (typeof v === "string" && !["eq", "run"].includes(k) && /\p{L}{2,}|\d/u.test(v)) I18N.seen.add(v); else if (v && typeof v === "object" && k !== "tool") walk(v); })(p);
{ const l = I18N.wanted(); if (l !== "en") I18N.apply(l); }
