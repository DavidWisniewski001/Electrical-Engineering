/* Live isometric figures for the magnetics parts. A figure is { t, h, x: [half width, half depth, height], b(o, s), r(s, t) }.
   b() draws it for the present slider values s. Whatever moves goes through o.live(x, y, fn, z): fn(t) is redrawn each frame in its own place in the back-to-front order. */
const FW = 560, FH = 430;
const HX = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)), blend = (a, b, t) => { const p = HX(a), q = HX(b); return "#" + p.map((v, i) => Math.round(v + (q[i] - v) * clamp(t, 0, 1)).toString(16).padStart(2, "0")).join(""); };
const dyes = {}, dyeCss = (c) => dyes[c] ??= [["paper", c], ["face", c], ["top", blend(c, "#fff4dc", .16)], ...[.42, .32, .2, .07].map((t, i) => ["shade-" + i, blend(c, "#0d1b22", t)]), ...[["hi", .72], ["mid", .62], ["lo", .5], ["faint", .36], ["dot", .75]].map(([n, t]) => [n, blend(c, "#0d1b22", t)])].map(([n, v]) => `--anatomy-${n}:${v}`).join(";");
const ramp3 = (v, a = "#55626a", b = "#d9503f", c = "#ffe27a") => { v = Math.round(clamp(v, 0, 1) * 40) / 40; return v < .6 ? blend(a, b, v / .6) : blend(b, c, (v - .6) / .4); };      // cold, hot, hottest
const FIGW = {};
function figWorld([X, Y, top]) {
  const key = [X, Y, top].join(); if (FIGW[key]) return FIGW[key];
  const w = ISO.world([...ISO.k.boxCorners({ x: -X, y: -Y, w: 2 * X, d: 2 * Y, r: 0 }, -13, 2), [-10, -26, top]], FW, FH, 14), o = { ...w, X, Y, top }; ISO.parts(o, w);
  const { box, cyl, lat, ball, line, poly, dots, face, path, seam } = o, circ = (x, y, z, r, n = 32, a0 = 0, a1 = TAU) => Array.from({ length: n + 1 }, (_, i) => { const a = a0 + (a1 - a0) * i / n; return [x + r * cos(a), y + r * sin(a), z]; });
  o.circ = circ; o.circY = (x, y, z, r, n = 32, a0 = 0, a1 = TAU) => Array.from({ length: n + 1 }, (_, i) => { const a = a0 + (a1 - a0) * i / n; return [x + r * cos(a), y, z + r * sin(a)]; }); o.circX = (x, y, z, r, n = 32) => Array.from({ length: n + 1 }, (_, i) => [x, y + r * cos(i * TAU / n), z + r * sin(i * TAU / n)]);
  o.dye = (c, s) => `<g style="${dyeCss(c)}">${s}</g>`;                         // s must use the material "dyn"
  o.on = (p, pl, art) => `<g transform="${face(p, pl)}">${art}</g>`;
  o.say = (p, pl, s, size = 5, c = "eng") => o.on(p, pl, `<text class="${c}" font-size="${size}"${pl === "z" ? "" : ` transform="scale(${pl === "x" ? -1 : 1} -1)"`}>${s}</text>`);
  o.lcd = (u, v, a, h, s, size = h * .62) => `<rect x="${u}" y="${v}" width="${a}" height="${h}" rx="1" class="scrn"/><text class="lcd" transform="translate(${u + a / 2} ${v + h / 2 - size * .35}) scale(1 -1)" font-size="${size}">${s}</text>`;
  o.tag = (u, v, s, size = 4) => `<text class="tag" transform="translate(${u} ${v}) scale(1 -1)" font-size="${size}">${s}</text>`;
  o.jacks = (u, v) => `<circle cx="${u}" cy="${v}" r="1.7" class="jk1"/><circle cx="${u}" cy="${v}" r=".7" class="jkh"/><circle cx="${u + 6}" cy="${v}" r="1.7" class="jk2"/><circle cx="${u + 6}" cy="${v}" r=".7" class="jkh"/>`;
  o.bolt = (x, y, z = 0, r = 1.7) => cyl("steel", x, y, z, r, .8, 12) + line("slotl", [[x - r * .55, y - r * .55, z + .85], [x + r * .55, y + r * .55, z + .85]]);
  o.cable = (pts, c = "cu", k = "ld") => w.wire(c, pts, k);
  o.plug = (x, y, z, m = "magr") => cyl(m, x, y, z, 1.6, 4, 12) + cyl("steel", x, y, z + 4, .7, 1.2, 8);
  o.base = (m = "bench") => {
    let r = o.halo(-X, -Y, 2 * X, 2 * Y, 5, -13, 13); for (const [x, y] of [[-X + 10, -Y + 9], [X - 10, -Y + 9], [-X + 10, Y - 9], [X - 10, Y - 9]]) r += cyl("rubber", x, y, -13, 6, 4, 20);
    r += box(m, -X, -Y, -9, 2 * X, 2 * Y, 9, { r: 5, b: .7, inner: seam(-X, -Y, 2 * X, 2 * Y, -4.5, 5) }); const a = X - 4, b = Y - 4;
    r += line("grv", [[-a, -b, .02], [a, -b, .02], [a, b, .02], [-a, b, .02], [-a, -b, .02]]); for (const [x, y] of [[-a + 5, -b + 5], [a - 5, -b + 5], [-a + 5, b - 5], [a - 5, b - 5]]) r += o.bolt(x, y);
    const x0 = -X + 18, x1 = X - 46, y = Y - 13; r += box("ivory", x0, y, 0, x1 - x0, 6, .7, { r: .5 }); let d = ""; for (let i = 0, q = x0 + 2; q <= x1 - 2; q += 2.5, i++) d += path([[q, y + 6, .75], [q, y + (i % 5 ? 4 : 2), .75]]); r += `<path class="rule" d="${d}"/>`;
    return r + box("inst", X - 42, y, 0, 26, 6, .7, { r: .8 }) + line("rule", [[X - 40, y + 1.6, .75], [X - 18, y + 1.6, .75]]) + line("rule", [[X - 40, y + 3, .75], [X - 18, y + 3, .75]]) + line("rule", [[X - 40, y + 4.4, .75], [X - 25, y + 4.4, .75]]);
  };
  // standing knob with knurled rim and a pointer
  o.knobz = (x, y, z, r, h, m = "blk", a = 0) => cyl(m, x, y, z, r, h, 26) + ISO.k.lineSvg(ISO.k.knurl(x, y, r, z + .6, z + h - .6, 30, o.P), { tone: "lo" }) + line("knl2", [[x + r * .2 * cos(a), y + r * .2 * sin(a), z + h + .05], [x + r * .85 * cos(a), y + r * .85 * sin(a), z + h + .05]]);
  // round dial on a stand, facing the front. f from 0 to 1 (or -1 to 1 with mid) is where the needle points
  o.gauge = (x, y, z, R, unit, o2 = {}) => { let s = o2.bare ? "" : box("blk", x - 9, y - 6, 0, 18, 13, 3, { r: 2 }) + o.bolt(x - 6, y + 3, 3, 1.1) + o.bolt(x + 6, y + 3, 3, 1.1) + cyl("steel", x, y, 3, 2, z - R - 2, 14) + cyl("brass", x, y, 3, 3, 2, 14); s += lat(o2.m || "inst", [[0, R - 1], [1, R], [6, R], [7, R - .8]], [x, y - 3, z], [0, 1, 0]); let k = ""; for (let i = 0; i <= 20; i++) { const a = (-125 + 12.5 * i) * PI / 180, q = i % 5 ? .84 : .74; k += `M${(R * .9 * sin(a)).toFixed(2)} ${(R * .9 * cos(a)).toFixed(2)}L${(R * q * sin(a)).toFixed(2)} ${(R * q * cos(a)).toFixed(2)}`; } return s + o.on([x, y + 4.05, z], "y", `<circle r="${R * .93}" class="dlf"/><path class="dla" d="${k}"/>${o2.red ? `<path class="dred" d="${(() => { let d = ""; for (let i = 0; i <= 12; i++) { const a = (-125 + 250 * (o2.red + (1 - o2.red) * i / 12)) * PI / 180; d += (i ? "L" : "M") + `${(R * .8 * sin(a)).toFixed(2)} ${(R * .8 * cos(a)).toFixed(2)}`; } return d; })()}"/>` : ""}<text class="dlt" transform="translate(0 ${(-R * .55).toFixed(2)}) scale(1 -1)" font-size="${(R * .34).toFixed(2)}">${unit}</text>`); };
  o.hand = (x, y, z, R, f, mid) => o.on([x, y + 4.1, z], "y", `<g transform="rotate(${(-(mid ? 125 * clamp(f, -1, 1) : -125 + 250 * clamp(f, 0, 1))).toFixed(2)})"><path class="ndl2" d="M0 ${-R * .2}V${R * .8}"/></g><circle r="${R * .11}" class="knb"/>`);
  o.meter = (x, y, z, R, unit, fn, q = {}) => { o.put(x, y, o.gauge(x, y, z, R, unit, q), q.z || 0); o.live(x + .3, y + .3, (t) => o.hand(x, y, z, R, typeof fn === "function" ? fn(t) : fn, q.mid), q.z || 0); };
  // glass tube with a filled column
  o.tube = (x, y, z, r, h, f, c = "#d9503f") => { f = clamp(f, 0, 1); return cyl("blk", x, y, z, r + 1.6, 2, 20) + (f > .004 ? o.dye(c, cyl("dyn", x, y, z + 2, r * .82, Math.max(.3, f * h), 20)) : "") + `<g class="gls">${cyl("glassy", x, y, z + 2, r, h, 20)}</g>` + Array.from({ length: 5 }, (_, i) => line("gtk", circ(x, y, z + 2 + h * i / 4, r, 8, .2, .2 + (i % 2 ? .5 : 1)))).join("") + cyl("brass", x, y, z + 2 + h, r + .8, 1.6, 20); };
  o.lampz = (x, y, z, r, f) => cyl("blk", x, y, z, r * .95, 2.5, 18) + cyl("brass", x, y, z + 2.5, r * .55, 3, 16) + (f > .02 ? o.glow([x, y, z + 5 + r * .9], r * 2.3, "#ffe98f", .13 * f) + o.glow([x, y, z + 5 + r * .9], r * 1.65, "#ffe98f", .24 * f) : "") + o.dye(blend("#8a9296", "#ffe98f", f), ball("dyn", [x, y, z + 5 + r * .9], r));
  o.led = (x, y, z, on, c = "#6fe39b") => cyl("blk", x, y, z, 2, 1, 14) + o.dye(on ? c : blend(c, "#24363d", .75), cyl("dyn", x, y, z + 1, 1.5, 2, 12)) + (on ? o.glow([x, y, z + 3], 5, c, .28) : "");
  // slider block on two rods along x
  o.rail = (x0, x1, y, z, g = 8) => box("blk", x0 - 4, y - g - 3, 0, 4, 2 * g + 6, z + 4, { r: .8 }) + [-g, g].map((q) => lat("steel", [[0, 1.3], [x1 - x0, 1.3]], [x0, y + q, z], [1, 0, 0])).join("");
  o.stop = (x, y, z, g = 8) => box("blk", x, y - g - 3, 0, 4, 2 * g + 6, z + 4, { r: .8 }) + dots([[x + 4.05, y - g, z], [x + 4.05, y + g, z]], .9);
  o.spring = (a, b, c, r, n, ax = "x") => { const q = ISO.k.coil(a, b, c, r, n, ax, o.P); return `<path class="spr" d="${q.back}"/><path class="spr hi" d="${q.front}"/>`; };
  o.glow = (p, r, c, op) => { const [x, y] = o.s2(p), q = o.s2([p[0], p[1], p[2] + 1]); return `<circle cx="${x}" cy="${y}" r="${(r * Math.abs(q[1] - y) * 1.15).toFixed(1)}" fill="${c}" opacity="${op.toFixed(2)}"/>`; };
  o.box2 = (c, ...a) => o.dye(c, box("dyn", ...a)); o.cyl2 = (c, ...a) => o.dye(c, cyl("dyn", ...a));
  o.scope = (x, y, a, h, title, q = {}) => { const d = q.d || 24, W = a - (q.side ?? 18), Hh = h - (title ? 13 : 8), art = `<rect x="3" y="4" width="${W - 4}" height="${Hh}" rx="1.4" class="scrn"/><path class="grat" d="${[1, 2, 3, 4, 5, 6, 7].map((i) => `M${3 + (W - 4) * i / 8} 4V${4 + Hh}`).join("")}${[1, 2, 3, 4, 5].map((i) => `M3 ${4 + Hh * i / 6}H${W - 1}`).join("")}"/>` + (q.side === 0 ? "" : o.knob(W + 8, h - 9, 3.4) + o.knob(W + 4, h - 18, 2) + o.knob(W + 12, h - 18, 2) + o.jacks(W + 5, 7) + `<circle cx="${W + 8}" cy="14" r="1.1" class="pwr"/>`) + (title ? o.tag(4, h - 6.6, title, 4.4).replace('"tag"', '"tag dk"') : ""); o.put(x + a / 2, y + d, o.inst(q.m || "inst", x, y, 0, a, d, h, art, { handle: 1 }), q.z || 0); return { x: x, y: y + d + .1, u: 3, v: 4, w: W - 4, h: Hh, at: [x + a / 2, y + d + .4] }; };
  // trace on a scope screen. fn(u) in -1..1 for u in 0..1, dot at u0
  o.trace = (c, fn, cls = "scg", u0 = null, n = 90) => { const X = (u) => c.u + 1.5 + u * (c.w - 3), Yv = (v) => c.v + c.h / 2 + clamp(v, -1, 1) * (c.h / 2 - 2); let d = ""; for (let i = 0; i <= n; i++) d += (i ? "L" : "M") + X(i / n).toFixed(2) + " " + Yv(fn(i / n)).toFixed(2); return o.on([c.x, c.y, 1.6], "y", `<path class="${cls}" d="${d}"/>` + (u0 === null ? "" : `<circle class="spot" r="1" cx="${X(u0).toFixed(2)}" cy="${Yv(fn(u0)).toFixed(2)}"/>`)); };
  o.lcdBox = (x, y, a, d, h, rows, q = {}) => { const n = rows.length, rh = (h - 6) / n; o.put(x + a / 2, y + d / 2, o.inst(q.m || "instd", x, y, 0, a, d, h, rows.map(([l, v], i) => o.lcd(3, h - 1.5 - (i + 1) * rh, a - 6 - (q.jack ? 12 : 0), rh - 1.5, v, Math.min(rh * .58, (a - 7 - (q.jack ? 12 : 0)) / (String(v).length * .6))) ).join("") + (q.jack ? o.jacks(a - 11, 6) : ""), q), q.z || 0); };
  o.rheo = (x, y, l, f) => box("blk", x, y - 6, 0, 4, 12, 13, { r: .6 }) + lat("cera", [[0, 4.6], [l - 8, 4.6]], [x + 4, y, 6.5], [1, 0, 0]) + `<path class="rwd" d="${Array.from({ length: Math.floor((l - 10) / 1.6) }, (_, i) => path(o.circX(x + 5.5 + i * 1.6, y, 6.5, 4.7, 20).slice(18, 21).concat(o.circX(x + 5.5 + i * 1.6, y, 6.5, 4.7, 20).slice(1, 9)))).join("")}"/>` + box("blk", x + l - 4, y - 6, 0, 4, 12, 13, { r: .6 }) + lat("steel", [[0, .9], [l - 8, .9]], [x + 4, y, 14.5], [1, 0, 0]) + box("brass", x + 5 + f * (l - 18), y - 3.4, 10.8, 7, 7, 5.6, { r: .7 }) + cyl("magr", x + 8.5 + f * (l - 18), y, 16.4, 2.6, 3, 16);
  o.heatsink = o.fins; o.fluxY = (c, pts) => line("fl cf " + (c || ""), pts);
  return FIGW[key] = o;
}
// one pass: draws the still parts into a string and collects the moving ones
function figBuild(f, s) {
  const base = figWorld(f.x), o = Object.create(base), items = [], live = [];
  o.put = (x, y, str, z = 0) => items.push([o.D(x, y, z), str]);
  o.live = (x, y, fn, z = 0) => { items.push([o.D(x, y, z), `<g data-live="${live.length}"></g>`]); live.push(fn); };
  // tools made in figWorld call put and live on the object they were made for, so point those at this pass
  base.put = o.put; base.live = o.live; o.under = ""; f.b(o, s);
  return { svg: base.base(f.m) + o.under + base.sorted(items), live };
}
/* the framed card on the page */
function figCard(el, p, n, redo) {
  const f = FIGS[p.id], svg = el.querySelector("svg"), L = []; let q, fans, fresh;
  el.querySelector(".fg-n").textContent = `Figure ${n}`; el.querySelector(".fg-t").textContent = f.t; svg.setAttribute("aria-label", f.a || f.t); el.querySelector(".fg-h").textContent = f.h;
  const c = p.ctl[0]; svg.style.cursor = c.o ? "pointer" : "ew-resize"; let d = null;
  svg.onpointerdown = (e) => { d = { x: e.clientX, u: c.o ? 0 : toBar(c, p.s[c.k]) }; svg.setPointerCapture(e.pointerId); };
  svg.onpointermove = (e) => { if (!d || c.o) return; const a = c.log ? 0 : c.min, b = c.log ? 1000 : c.max, st = c.log ? 1 : c.step || (b - a) / 500, v = clamp(d.u + (e.clientX - d.x) / svg.clientWidth * (b - a) * 1.2, a, b); p.s[c.k] = fromBar(c, clamp(Math.round((v - a) / st) * st + a, a, b)); redo(); };
  svg.onpointerup = (e) => { if (d && c.o && Math.abs(e.clientX - d.x) < 8) { const i = c.o.findIndex((v) => String(v[0]) === String(p.s[c.k])); p.s[c.k] = c.o[(i + 1) % c.o.length][0]; redo(); } d = null; }; svg.onpointercancel = () => d = null;
  return { build() { fresh = true; q = figBuild(f, p.s); svg.innerHTML = q.svg; L.length = 0; svg.querySelectorAll("[data-live]").forEach((g) => L[+g.dataset.live] = g); fans = svg.querySelectorAll(".fan"); }, frame(t, playing) { svg.classList.toggle("still", !playing); const r = svg.getBoundingClientRect(); if (!fresh && (r.bottom < -40 || r.top > innerHeight + 40)) return; fresh = false; q.live.forEach((fn, i) => L[i].innerHTML = fn(t)); fans.forEach((e) => e.setAttribute("transform", `rotate(${(t * (f.fan ? f.fan(p.s) : 200)) % 360})`)); el.querySelector(".fg-r").textContent = f.r(p.s, t); } };
}
const FIGS = {};
