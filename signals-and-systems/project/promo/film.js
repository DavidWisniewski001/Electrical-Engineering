// Draws any moment of the reel or feed video, or any of the pictures. seek(t) and picture(n) are called by make.mjs.
const { mix, ease, ramp, ODD, amp, JOIN, feed, weight, cutoff, gain, lag, reel } = PLAN;
const AMP = 22, Y0 = -38, YW = -4, YF = 72, SPEED = 14, KEEP = (YF - YW) / SPEED, $ = (q, r = document) => r.querySelector(q), TAU = 2 * Math.PI;
const show = (el, o, dy = 0) => { el.style.opacity = o; el.style.visibility = o > .002 ? "visible" : "hidden"; el.style.translate = `0 ${dy}px`; };
const live = (t, [a, b], last) => Math.min(a ? ramp(t, a, a + .35) : 1, last ? 1 : 1 - ramp(t, b - .3, b));
// Records of the two machines, worked out ahead at 240 steps a second and starting 8 s early so the paper is full
function record(len, freq, tau) { const h = 1 / 240, out = []; let phi = 0, y = 0; for (let i = 0; i <= (len + 8) * 240; i++) { const t = i * h - 8, x = .9 * Math.cos(phi); y += (x - y) * (1 - Math.exp(-h / tau)); out.push([x, y, phi]); phi += TAU * freq(t) * h; } return (t) => out[Math.max(0, Math.min(out.length - 1, Math.round((t + 8) * 240)))]; }
const at = (P, x, y, z = 14.4) => { const p = iso([x, y, z], P); return p[0].toFixed(1) + " " + p[1].toFixed(1); };
function trace(P, lane, f) { let d = ""; for (let a = 0; a <= KEEP; a += 1 / 60) d += (d ? "L" : "M") + at(P, lane + f(a) * AMP, YW + a * SPEED); return d; }
const grid = (F, t) => { let d = ""; for (let y = -13 + ((t + 8) * SPEED) % 7; y < YF; y += 7) d += `M${at(F.P, F.PX[0], y)}L${at(F.P, F.PX[1], y)}`; return d; };
const shift = (svg, n, P, dx) => { for (const g of svg.querySelectorAll(`[data-m=${n}]`)) g.setAttribute("transform", translateAlong(P, [dx, 0, 0])); };
const figA = $("#figA"), figB = $("#figB");
function poseA(rec, t, f) { const P = FA.P, [v, , phi] = rec(t), a = .9 * AMP, c = Math.cos(phi), n = Math.sin(phi), x = FA.cx + a * c, y = Y0 + a * n, q = (s) => $(s, figA), pin = (z, r, h) => solidSvg(cylinder(x, y, r, z, h, P, 20), { tone: "hi", lit: true });
  shift(figA, "slide", P, a * c); const k = radialTicks(FA.cx, Y0, 24.4, 36, 3, 15, [2, 4], P, phi); q(".wt").setAttribute("d", k.minor + k.major);
  q(".wslot").setAttribute("d", onTop([[4, -2], [24, -2], [24, 2], [4, 2]].map(([u, w]) => [FA.cx + u * c - w * n, Y0 + u * n + w * c]), 15, P, true)); q(".pinlow").innerHTML = pin(15, 3, 6); q(".pintop").innerHTML = pin(21, 4, 2);
  const [dx, dy] = FA.dial, g = v * 1.75; q(".needle").setAttribute("d", lineOnTop([dx - 4 * Math.sin(g), dy + 4 * Math.cos(g)], [dx + 15 * Math.sin(g), dy - 15 * Math.cos(g)], 20.6, P));
  [["k1", .77], ["k2", (f - .1) / .9]].forEach(([k, u], i) => { const [kx, ky] = FA[k], r = -2.3 + 4.6 * u; q(".kp" + i).setAttribute("d", lineOnTop([kx, ky], [kx + 6.5 * Math.sin(r), ky - 6.5 * Math.cos(r)], 21, P)); });
  q(".ink.in").setAttribute("d", trace(P, FA.lane, (a) => rec(t - a)[0])); q(".cross").setAttribute("d", grid(FA, t)); }
function poseB(rec, t) { const P = FB.P, [x, y] = rec(t), q = (s) => $(s, figB), xi = FB.a + x * AMP, xo = FB.b + y * AMP, rod = (a, b) => solidSvg(slabOf({ x: a, y: Y0 - 2, w: b - a, d: 4, r: 1.6 }, 25, 4, P, 3), { tone: "hi", crease: "none" });
  shift(figB, "in", P, x * AMP); shift(figB, "out", P, y * AMP); q(".rodin").innerHTML = rod(FB.gland, xi - 6); q(".rodout").innerHTML = rod(xo + 6, FB.damp);
  const c = coil(xi + 6, xo - 6, [Y0, 27], 5.5, 9, "x", P); q(".spb").setAttribute("d", c.back); q(".spf").setAttribute("d", c.front); const [vx, vy] = FB.valve; q(".vp").setAttribute("d", lineOnTop([vx, vy], [vx - 5.6 * .8, vy - 5.6 * .6], 48, P));
  q(".ink.in").setAttribute("d", trace(P, FB.a, (a) => rec(t - a)[0])); q(".ink.out").setAttribute("d", trace(P, FB.b, (a) => rec(t - a)[1])); q(".cross").setAttribute("d", grid(FB, t)); }

// ---------- flat plots ----------
const PW = 920, line = (f, H, o = {}) => { const n = o.n ?? 700, a = o.a ?? 0, b = o.b ?? 1; let d = ""; for (let i = 0; i <= n; i++) { const u = a + (b - a) * i / n; d += (i ? "L" : "M") + (u * PW).toFixed(1) + " " + (H / 2 - f(u) * H * (o.k ?? .4)).toFixed(1); } return `<path d="${d}" fill="none" stroke="${o.c}" stroke-width="${o.w ?? 7}" stroke-linejoin="round" stroke-linecap="round" opacity="${o.o ?? 1}" ${o.dash ? `stroke-dasharray="${o.dash}"` : ""}/>`; };
const svg = (H, s, cls = "") => `<svg class="${cls}" viewBox="-20 0 ${PW + 40} ${H}" width="${PW + 40}" height="${H}">${s}</svg>`, axis = (H) => `<path d="M0 ${H / 2}H${PW}" stroke="var(--rule)" stroke-width="3"/>`;
const wave9 = (u) => Math.cos(TAU * 9 * u), wave1 = (u) => Math.cos(TAU * u);
// 9 Hz, sampled 10 times a second. red, dots, blue: how much of each is drawn, 0 to 1
const sampled = (H, red, dots, blue, fade = 0) => { let s = axis(H); if (red > 0) s += line(wave9, H, { c: "var(--in)", b: red, w: 6, o: 1 - .72 * fade }); if (blue > 0) s += line(wave1, H, { c: "var(--out)", b: blue, w: 9 }); for (let n = 0; n <= 10; n++) { const p = ease((dots * 11 - n) / 1); if (p > 0) s += `<circle cx="${n / 10 * PW}" cy="${H / 2 - wave9(n / 10) * H * .4}" r="${15 * p}" fill="var(--ink)" stroke="#fff" stroke-width="4"/>`; } return svg(H, s); };
const sumOf = (w, fc) => (u) => { const p = TAU * (u * 2 - .5); return ODD.reduce((s, k, i) => s + w[i] * amp(k) * gain(k, fc) * Math.cos(k * p - lag(k, fc)), 0); };
const goal = (u) => (Math.cos(TAU * (u * 2 - .5)) >= 0 ? 1 : -1);
const bars = (w, fc, H) => { const bw = 74, gap = (PW - 8 * bw) / 7; return svg(H, ODD.map((k, i) => { const h = Math.abs(amp(k)) / 1.28 * (H - 56) * w[i], x = i * (bw + gap), g = gain(k, fc), y = H - 48; return (fc < 1e5 ? `<rect x="${x}" y="${y - h}" width="${bw}" height="${h}" rx="5" fill="#fff" stroke="var(--in)" stroke-width="4"/><rect x="${x}" y="${y - h * g}" width="${bw}" height="${h * g}" rx="5" fill="var(--out)"/>` : `<rect x="${x}" y="${y - h}" width="${bw}" height="${h}" rx="5" fill="var(--in)"/>`) + `<path d="M${x} ${y}h${bw}" stroke="var(--ink)" stroke-width="3"/><text x="${x + bw / 2}" y="${H - 8}" text-anchor="middle" font-size="32" font-weight="600" opacity="${.35 + .65 * w[i]}">${k}×</text>`; }).join("")); };
const put = (id, h) => { const e = $(id); if (e.__h !== h) { e.innerHTML = h; e.__h = h; } };
const title = (html, o = 1, dy = 0) => { put("#title", html); show($("#title"), o, dy); };
const captions = (t, list) => { let i = 0; list.forEach(([a], k) => { if (t >= a) i = k; }); const next = list[i + 1]?.[0] ?? 1e9; const o = Math.min(list[i][0] ? ramp(t, list[i][0], list[i][0] + .25) : 1, 1 - ramp(t, next - .18, next)); title(list[i][1], o, (1 - (list[i][0] ? ramp(t, list[i][0], list[i][0] + .35) : 1)) * 26); };
const stat = (list) => put("#stat", list.map(([l, v, c]) => `<div><small>${l}</small><b style="color:${c || "inherit"}">${v}</b></div>`).join(""));

let recA, recB; const fA = (t) => mix(.38, 1, ramp(t, 3, 3.9)), fB = (t) => mix(.2, 1.5, ramp(t, 3.5, 4.1)), TB = .5;
const hide = () => { for (const e of document.querySelectorAll("#stage>*")) show(e, 0); };
function seekReel(t) { hide(); const S = reel;
  if (t < S.crank[1]) { recA ??= record(8, fA, TB); const o = live(t, S.crank); captions(t, [[0, "A turning crank<br>draws a wave."], [3, "Turn it faster.<br>Higher frequency."]]); $("#title").style.opacity *= o; show(figA, o); poseA(recA, t, fA(t)); stat([["Turns per second", fA(t).toFixed(2), "var(--in)"]]); show($("#stat"), o); }
  else if (t < S.bench[1]) { const u = t - S.bench[0], o = live(t, S.bench); recB ??= record(9, fB, TB); captions(u, [[0, "Red goes in.<br>Blue comes out."], [3.5, "Shake it fast<br>and little gets through."]]); $("#title").style.opacity *= o; show(figB, o); poseB(recB, u);
    let hi = [0, 0]; const span = 1 / fB(u); for (let a = 0; a < span; a += .01) { const r = recB(u - a); hi = [Math.max(hi[0], Math.abs(r[0])), Math.max(hi[1], Math.abs(r[1]))]; } stat([["Shakes per second", fB(u).toFixed(2), "var(--in)"], ["Gets through", Math.round(hi[1] / hi[0] * 100) + "%", "var(--out)"]]); show($("#stat"), o); }
  else if (t < S.sample[1]) { const u = t - S.sample[0], o = live(t, S.sample); captions(u, [[0, "Measure a wave<br>too slowly…"], [3, "…and you see one<br>that isn't there."]]); $("#title").style.opacity *= o; put("#card", sampled(560, ramp(u, .3, 1.6), ramp(u, 1.6, 2.8), ramp(u, 3, 4.1), ramp(u, 2.9, 3.5))); show($("#card"), o); stat([["Real wave", "9 Hz", "var(--in)"], ["Measured", "10 times/s"], ["Looks like", u > 3.4 ? "1 Hz" : "?", "var(--out)"]]); show($("#stat"), o); }
  else if (t < S.stack[1]) { const u = t - S.stack[0], o = live(t, S.stack), w = ODD.map((_, i) => i ? ramp(u, .7 + i * .42, 1 + i * .42) : 1), n = w.filter((x) => x > .5).length; title("Stack smooth waves<br>and get a square.", o); put("#card", svg(420, axis(420) + line(goal, 420, { c: "var(--soft)", w: 3, dash: "10 10", k: .36, n: 1400 }) + line(sumOf(w, 1e6), 420, { c: "var(--in)", w: 8, k: .36 })) + bars(w, 1e6, 250)); show($("#card"), o); stat([["Waves added", n, "var(--in)"]]); show($("#stat"), o); }
  else { const o = ramp(t, S.end[0], S.end[0] + .35); show($("#end"), o, (1 - o) * 30); } }
function seekFeed(t) { hide(); const F = feed;
  if (t < F.end) { const o = 1 - ramp(t, F.end - .3, F.end), w = ODD.map((_, i) => weight(i, t)), fc = cutoff(t), n = w.filter((x) => x > .5).length, on = t >= F.filt;
    captions(t, [[0, "One smooth wave.<br>Listen."], [3, "Add one three<br>times as fast."], [4.6, "Then five times.<br>Hear it sharpen."], [6, "Keep adding.<br>It turns square."], [F.filt, "Now filter out<br>the fast ones."]]); $("#title").style.opacity *= o;
    put("#card", svg(430, axis(430) + (on ? line(sumOf(w, 1e6), 430, { c: "var(--in)", w: 3.5, k: .36 }) : line(goal, 430, { c: "var(--soft)", w: 3, dash: "10 10", k: .36, n: 1400 })) + line(sumOf(w, fc), 430, { c: on ? "var(--out)" : "var(--in)", w: 9, k: .36 })) + bars(w, on ? fc : 1e6, 270)); show($("#card"), o);
    put("#sound", on ? `<span class="i">Red: in</span><span class="o">Blue: out</span>` : "<span>Sound on</span>"); show($("#sound"), o); }
  else { const o = ramp(t, F.end, F.end + .35); show($("#end"), o, (1 - o) * 30); } }
window.seek = (t) => (MODE === "reel" ? seekReel(t) : seekFeed(t));
window.picture = (n) => { hide(); document.body.className = "pic p" + n;
  if (n === 1) { title("A turning crank<br>draws a wave."); show(figA, 1); poseA(record(3, () => .4, TB), .3, .4); put("#foot", "A free lesson on signals and systems. No calculus."); show($("#foot"), 1); }
  if (n === 2) { title("Red goes in.<br>Blue comes out."); show(figB, 1); poseB(record(3, () => .42, TB), .62); put("#foot", "Drag the machine and watch it smooth your signal."); show($("#foot"), 1); }
  if (n === 3) { title("Measure too slowly and you see a wave that isn't there."); put("#card", sampled(520, 1, 1, 1, .45) + `<div class="key"><span class="i">Real wave: 9 Hz</span><span class="o">What 10 measurements a second show: 1 Hz</span></div>`); show($("#card"), 1); }
  if (n === 4) { title("A square wave is made of smooth ones."); put("#card", [1, 2, 4, 8].map((m) => { const w = ODD.map((_, i) => +(i < m)); return `<div class="row"><b>${m}</b><small>${m === 1 ? "wave" : "waves"}</small>${svg(200, axis(200) + line(sumOf(w, 1e6), 200, { c: "var(--in)", w: 9, k: .36 }))}</div>`; }).join("")); show($("#card"), 1); }
  if (n === 5) { title("Learn it in<br>your language."); show($("#langs4"), 1); } };
