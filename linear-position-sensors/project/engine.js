/* ---------- the shared test bench ---------- */
const W = 760, H = 520;
const PLATE = { x: -56, y: -64, w: 230, d: 130, r: 8 };
const P = k.fitProjection([...k.boxCorners(PLATE, -15, 0), [0, -58, 76], [120, -58, 76]], W, H, { pad: 16, azimuth: 58, elevation: 32 });
const S = (paths, style) => k.solidSvg(paths, style), L = (d, style) => k.lineSvg(d, style), D = (pts, style) => k.dotsSvg(pts, style);
const box = (x, y, z, w, d, h, r = 1, style = {}, bevel = 0) => S(k.slabOf({ x, y, w, d, r }, z, h, P, 3, bevel), style);
const axisX = (y, z) => G.frameOf([0, y, z], [1, 0, 0], [0, 1, 0], [0, 0, 1]);
const rod = (x0, x1, r, y, z, style, opt) => S(G.disc(x0, x1, r, axisX(y, z), P, opt), style);
const at = (p) => k.iso(p, P);
const poly = (pts, close = true) => k.pathOf(pts.map(at), close);
const quadY = (x0, x1, z0, z1, y) => poly([[x0, y, z0], [x1, y, z0], [x1, y, z1], [x0, y, z1]]);
const quadZ = (x0, x1, y0, y1, z) => poly([[x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z]]);
const fill = (d, cls, extra = "") => `<path class="${cls}" d="${d}" ${extra}/>`;
const topText = (x, y, z, t, size, tone = "mid", anchor = "middle") => k.faceTextSvg(k.topMatrix([x, y], z, P, "x"), t, { size, tone, anchor });
const sideText = (x, y, z, t, size, tone = "mid", anchor = "middle") => k.faceTextSvg(k.sideMatrix([x, y], z, P, "left"), t, { size, tone, anchor });
const move = (dx, dy = 0, dz = 0) => k.translateAlong(P, [dx, dy, dz]);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const screwsTop = (pts, z) => L(pts.map(([x, y]) => k.ring(x, y, 1.5, z, P, 14)).join(""), { tone: "lo" }) + D(pts.map(([x, y]) => at([x, y, z])), { size: 0.5 });

/* A tube along x with a wedge removed, so the inside shows. Angles in degrees from +y toward +z. */
function cutTube(x0, x1, r0, r1, y, z, { a0 = 126, a1 = 318, tone = "mid", cls = "", wires = 0, turns = 0 } = {}) {
  const V = G.viewOf(P), rad = Math.PI / 180, n = 28;
  const pt = (x, r, a) => at([x, y + r * Math.cos(a), z + r * Math.sin(a)]);
  const tones = { in: ["", "", "", ""], out: ["", "", "", ""], cut: ["", "", "", ""] };
  const put = (g, normal, pts) => { if (G.dot3(normal, V) > 1e-6) tones[g][Math.min(3, G.toneOf(normal, P))] += k.pathOf(pts, true); };
  const A = [];
  for (let i = 0; i <= n; i++) A.push((a0 + ((a1 - a0) * i) / n) * rad);
  for (let i = 0; i < n; i++) {
    const a = A[i], b = A[i + 1], m = (a + b) / 2, c = Math.cos(m), s = Math.sin(m);
    put("out", [0, c, s], [pt(x0, r1, a), pt(x1, r1, a), pt(x1, r1, b), pt(x0, r1, b)]);
    put("in", [0, -c, -s], [pt(x0, r0, a), pt(x1, r0, a), pt(x1, r0, b), pt(x0, r0, b)]);
  }
  const [s0, s1] = [A[0], A[n]];
  put("cut", [0, Math.sin(s0), -Math.cos(s0)], [pt(x0, r0, s0), pt(x1, r0, s0), pt(x1, r1, s0), pt(x0, r1, s0)]);
  put("cut", [0, -Math.sin(s1), Math.cos(s1)], [pt(x0, r0, s1), pt(x1, r0, s1), pt(x1, r1, s1), pt(x0, r1, s1)]);
  const cap = k.pathOf([...A.map((a) => pt(x1, r1, a)), ...[...A].reverse().map((a) => pt(x1, r0, a))], true);
  const shade = (g) => tones[g].map((d, i) => (d ? `<path class="iso-shade" data-shade="${i}" d="${d}"/>` : "")).join("");
  const arc = (x, r, from = s0, to = s1) => { const q = []; for (let i = 0; i <= n; i++) q.push(pt(x, r, from + ((to - from) * i) / n)); return k.pathOf(q); };
  const seen = (r, sign) => A.filter((a) => sign * (Math.cos(a) * V[1] + Math.sin(a) * V[2]) > -0.02);
  const inA = seen(r0, -1);
  const line = (r, a) => k.pathOf([pt(x0, r, a), pt(x1, r, a)]);
  let wind = "";
  for (let i = 1; i < turns; i++) wind += arc(x0 + ((x1 - x0) * i) / turns, r0, inA[0], inA[inA.length - 1]);
  let dots = "";
  if (wires) for (let i = 0; i < wires; i++) for (const f of [0.25, 0.5, 0.75]) for (const a of [s0, s1]) {
    const q = pt(x0 + ((x1 - x0) * (i + 0.5)) / wires, r0 + (r1 - r0) * f, a);
    dots += `<circle cx="${q[0].toFixed(1)}" cy="${q[1].toFixed(1)}" r="1.05"/>`;
  }
  const limb = -54.2 * rad + 2 * Math.PI;
  return `<g class="iso-solid ${cls}" data-seamless>${shade("in")}${L(wind, { tone: "lo" })}${L(arc(x0, r0, inA[0], inA[inA.length - 1]), { tone: "lo" })}${shade("out")}${shade("cut")}<path class="iso-shade" data-shade="3" d="${cap}"/>` +
    `<g class="wires">${dots}</g>` + L([line(r0, s0), line(r1, s0), line(r0, s1), line(r1, s1), limb < s1 ? line(r1, limb) : "", cap, k.pathOf([pt(x0, r0, s0), pt(x0, r1, s0)]), k.pathOf([pt(x0, r0, s1), pt(x0, r1, s1)])].join(""), { tone }) + `</g>`;
}

/* The oscilloscope at the back of the bench. The screen is drawn in the plane of its front face. */
const SC = { x: 5, z: 71, w: 92, h: 43, y: -42 };
function scopeSvg() {
  const o = [], y = SC.y;
  for (const [x, yy] of [[6, -54], [112, -54], [6, -46], [112, -46]]) o.push(S(k.cylinder(x, yy, 3, 0, 4, P, 18), { tone: "lo" }));
  o.push(box(0, -60, 4, 120, 18, 71, 2.5, { tone: "mid" }, 0.8));
  const vents = []; for (let i = 0; i < 9; i++) vents.push(k.planOutline({ x: 22 + i * 9, y: -56.5, w: 5, d: 10, r: 1 }, 75, P, 3));
  o.push(L(vents.join(""), { tone: "lo" }));
  o.push(`<path class="crt" d="${quadY(SC.x, SC.x + SC.w, SC.z - SC.h, SC.z, y)}"/>`);
  let grid = ""; for (let i = 1; i < 8; i++) grid += `M${(SC.w * i) / 8} 0V${SC.h}`; for (let i = 1; i < 4; i++) grid += `M0 ${(SC.h * i) / 4}H${SC.w}`;
  o.push(`<g transform="${k.sideMatrix([SC.x, y], SC.z, P, "left")}"><path class="iso-line" data-tone="faint" d="${grid}"/><g class="scr"></g></g>`);
  o.push(L(quadY(SC.x, SC.x + SC.w, SC.z - SC.h, SC.z, y) + quadY(SC.x - 1.6, SC.x + SC.w + 1.6, SC.z - SC.h - 1.6, SC.z + 1.6, y), { tone: "mid" }));
  for (const [i, z] of [64, 50, 38].entries()) {
    const F = G.frameOf([108.5, y, z], [0, 1, 0], [1, 0, 0], [0, 0, 1]), r = i ? 3.6 : 5;
    o.push(S(G.disc(0, 1, r + 1.2, F, P), { tone: "lo" }), S(G.disc(1, 4.5, r, F, P), { tone: "mid", inner: L(G.ribsOf(F, 1, 4.5, r, 26, P), { tone: "lo" }) }));
    o.push(L(k.segment([108.5, y + 4.5, z], [108.5 + r * 0.6, y + 4.5, z + r * 0.75], P), { tone: "hi", free: true }));
  }
  o.push(D([[3, 6], [117, 6], [3, 73], [117, 73]].map(([x, z]) => at([x, y, z])), { size: 0.55 }));
  const jacks = [12, 26, 40]; for (const x of jacks) { const F = G.frameOf([x, y, 16], [0, 1, 0], [1, 0, 0], [0, 0, 1]); o.push(S(G.disc(0, 3, 2.6, F, P), { tone: "mid" }), L(G.circleOf(F, 3, 1.3, P), { tone: "lo" })); }
  return o.join("");
}

function benchBack(cfg) {
  const o = [`<path class="iso-halo" d="${k.haloOf(PLATE, -15, 12, P)}"/>`];
  for (const [x, y] of [...k.corners(PLATE, 20)].sort((a, b) => k.depthOf([...a, 0], P) - k.depthOf([...b, 0], P)))
    o.push(S(k.cylinder(x, y, 7, -15, 2, P, 28), { tone: "lo" }), S(k.cylinder(x, y, 5.2, -13, 5, P, 28), { tone: "mid" }));
  o.push(S(k.slabOf(PLATE, -9, 9, P, 8, 1.6), { tone: "mid", inner: L(k.sideSeam(PLATE, -5.5, P, 8), { tone: "faint" }) }));
  o.push(L(k.planOutline(k.insetPlan(PLATE, 4), 0, P), { tone: "faint" }), screwsTop(k.corners(PLATE, 9), 0));
  const [r0, r1] = [cfg.x0 + cfg.min, cfg.x0 + cfg.max];
  o.push(box(r0 - 7, 52, 0, r1 - r0 + 14, 9, 1, 1, { tone: "mid", crease: "none" }));
  const t = k.topTicks(r0, r1, 1, 5, 52, 1, [1.6, 2.8], P);
  o.push(L(t.minor, { tone: "lo" }), L(t.major, { tone: "mid" }));
  for (let v = cfg.min; v <= cfg.max + 0.01; v += cfg.max - cfg.min > 60 ? 20 : 10) o.push(topText(cfg.x0 + v, 59.8, 1, String(v).replace("-", "−"), 4, "hi"));
  o.push(scopeSvg());
  return o.join("");
}
const SCREW_Y = 31, SCREW_Z = 13;
function benchMid() {
  const o = [];
  for (const y of [21, 37]) o.push(box(-48, y, 0, 200, 4, 5, 0.8, { tone: "mid" }, 0.4));
  o.push(box(-54, 17, 0, 9, 28, 20, 1.5, { tone: "mid" }, 0.6), screwsTop([[-49.5, 21], [-49.5, 41]], 20));
  const F = axisX(SCREW_Y, SCREW_Z);
  let th = ""; for (let x = -43; x < 150; x += 2) th += G.arcOf(F, x, 2.4, P);
  o.push(S(G.disc(-45, 152, 2.4, F, P), { tone: "mid", inner: L(th, { tone: "lo" }) }));
  return o.join("");
}
function carriageSvg(armX = -4) {
  const o = [];
  o.push(box(-17, 18, 5, 34, 27, 5, 2.5, { tone: "hi" }, 0.6));
  for (const [x, y] of [[-15, 19.5], [8, 19.5], [-15, 37.5], [8, 37.5]]) o.push(box(x, y, 10, 7, 6, 2.4, 1, { tone: "mid" }), D([at([x + 3.5, y + 3, 12.4])], { size: 0.6 }));
  return o.join("");
}
const carriageFront = () => {
  const o = [box(-7, 25.5, 10, 14, 11, 9, 1.5, { tone: "hi" }, 0.5)];
  o.push(S(k.cylinder(0, 31, 3.6, 19, 1, P, 22), { tone: "mid" }), S(k.cylinder(0, 31, 3, 20, 4, P, 22), { tone: "mid" }), L(k.knurl(0, 31, 3, 20, 24, 18, P, 0.2), { tone: "lo" }));
  o.push(box(-2.5, 45, 6, 5, 6.5, 1.6, 0.6, { tone: "hi", lit: true }), L(k.segment([0, 45, 7.6], [0, 51.5, 7.6], P), { tone: "hi" }), fill(poly([[-1.6, 51.5, 7.6], [1.6, 51.5, 7.6], [0, 53.5, 1.1]]), "sigfill"));
  return o.join("");
};
function benchFront() {
  const o = [box(152, 17, 0, 9, 28, 24, 1.5, { tone: "mid" }, 0.6), screwsTop([[156.5, 21], [156.5, 41]], 24)];
  const F = axisX(SCREW_Y, SCREW_Z);
  o.push(S(G.disc(161, 163, 4, F, P), { tone: "mid" }), S(G.solidOf([[163, 11], [167, 11], [167, 8.4], [166.2, 8.4], [166.2, 3.4], [169, 3.4]], F, P), { tone: "hi", inner: L(G.ribsOf(F, 163, 167, 11, 44, P), { tone: "lo" }) }));
  o.push(`<g class="crank"></g>`);
  return o.join("");
}
const crankAt = (turn) => { const F = axisX(SCREW_Y, SCREW_Z), q = G.pointOf(F, 167, 6.2, turn); const f = G.frameOf([0, q[1], q[2]], [1, 0, 0], [0, 1, 0], [0, 0, 1]); return S(G.disc(166.2, 171, 1.7, f, P), { tone: "hi", lit: true }); };

let uid = 0;
const motion = { off: false, figs: [] };
/* Mount one bench with one sensor on it. */
function mountBench(stage, station, opts = {}) {
  const id = "b" + ++uid, cfg = station.cfg, o = { ...station.options, ...opts.options };
  const parts = station.build(id, o);
  stage.innerHTML = k.figureSvg({ width: W, height: H, label: station.label, body: [benchBack(cfg), `<g class="s-static">${parts.back || ""}</g>`, `<g class="s-tool">${parts.tool || ""}</g>`, `<g class="s-front">${parts.front || ""}</g>`, benchMid(), `<g class="s-car">${carriageSvg()}${parts.arm || ""}${carriageFront()}</g>`, benchFront()] });
  const q = (s) => stage.querySelector(s), svg = q("svg");
  const fig = { station, o, p: opts.start ?? (cfg.min + cfg.max) / 2, to: 0, t: 0, tour: !opts.quiet, el: q, svg, id, listeners: [], state: {} };
  fig.to = fig.p;
  const tool = q(".s-tool"), car = q(".s-car"), crank = q(".crank"), scr = q(".scr");
  let shown = null, vis = false, raf = 0, last = 0, t0 = 0;
  const still = matchMedia("(prefers-reduced-motion: reduce)");
  fig.draw = () => {
    const X = cfg.x0 + fig.p;
    if (shown !== fig.p) { const m = move(X); tool.setAttribute("transform", m); car.setAttribute("transform", m); crank.innerHTML = crankAt((-fig.p / 10) * 2 * Math.PI + 1); shown = fig.p; }
    station.update && station.update(fig, X);
    scr.innerHTML = station.screen(fig);
    fig.listeners.forEach((f) => f(fig));
  };
  fig.rebuild = () => { const n = station.build(id, fig.o); q(".s-static").innerHTML = n.back || ""; tool.innerHTML = n.tool || ""; q(".s-front").innerHTML = n.front || ""; car.innerHTML = carriageSvg() + (n.arm || "") + carriageFront(); shown = null; fig.draw(); };
  const tick = (now) => {
    const dt = last ? Math.min((now - last) / 1000, 0.05) : 0.016; last = now;
    const calm = still.matches;
    if (!calm && !motion.off) fig.t += dt;
    if (fig.tour && !calm && !motion.off) { t0 += dt; const m = (cfg.min + cfg.max) / 2, a = (cfg.max - cfg.min) * 0.36; fig.to = m + a * Math.sin(t0 * 0.42); }
    const d = fig.to - fig.p; fig.p = calm || Math.abs(d) < 0.004 ? fig.to : fig.p + d * (1 - Math.exp(-dt / 0.09));
    fig.draw();
    raf = vis && (!(calm || motion.off) || fig.p !== fig.to) ? requestAnimationFrame(tick) : 0;
  };
  fig.kick = () => { if (!raf && vis) { last = 0; raf = requestAnimationFrame(tick); } };
  fig.set = (v, user = true) => { if (user) fig.tour = false; fig.to = clamp(v, cfg.min, cfg.max); if (still.matches) { fig.p = fig.to; fig.draw(); } fig.kick(); };
  const io = new IntersectionObserver((e) => { vis = e[e.length - 1].isIntersecting; if (vis) fig.kick(); }, { rootMargin: "80px" }); io.observe(stage);
  const ax = k.axisVector(P, [1, 0, 0]); let grab = null;
  svg.addEventListener("pointerdown", (e) => { grab = { x: e.clientX, y: e.clientY, p: fig.to, id: e.pointerId, on: e.pointerType === "mouse" }; if (grab.on) svg.setPointerCapture(e.pointerId); });
  svg.addEventListener("pointermove", (e) => { if (!grab || e.pointerId !== grab.id) return; const s = W / svg.getBoundingClientRect().width, dx = (e.clientX - grab.x) * s, dy = (e.clientY - grab.y) * s;
    if (!grab.on) { if (Math.abs(dx) < 8) return; grab.on = true; svg.setPointerCapture(e.pointerId); }
    fig.set(grab.p + (dx * ax[0] + dy * ax[1]) / (ax[0] ** 2 + ax[1] ** 2)); });
  for (const n of ["pointerup", "pointercancel"]) svg.addEventListener(n, () => (grab = null));
  motion.figs.push(fig);
  fig.draw();
  return fig;
}
