// All drawing code. One test bench is reused by the ten problems; each figure bolts different parts onto it.
// Interface: FIG.draw(id, inputs, outputs) returns the still drawing as SVG markup with empty <g data-live="name"> slots,
// FIG.frame(id, inputs, outputs, seconds) returns { name: markup } for the parts that move, and FIG.WORDS holds label text.
// Geometry comes from kit/iso-kit.mjs (K) and kit/lathe.mjs (G). World units: about 1 mm, x along the shaft, z up.
const FIG = (() => {
  const W = 640, H = 430, AXIS = 44, TAU = Math.PI * 2;
  const PLATE = { x: -166, y: -92, w: 332, d: 152, r: 9 }, PANEL = { x: -150, y: -84, w: 214, d: 16, r: 3 }, PANEL_H = 122;
  const P = K.fitProjection([...K.boxCorners(PLATE, -17, 0), [-150, -84, PANEL_H + 4], [64, -84, PANEL_H + 4]], W, H, { pad: 16, azimuth: 57 });
  const at = (x, y, z) => K.iso([x, y, z], P), S = K.solidSvg, L = K.lineSvg, D = K.dotsSvg;
  const shaft = (y = 0, z = AXIS) => G.frameOf([0, y, z], [1, 0, 0], [0, 1, 0], [0, 0, 1]);
  const lerp = (a, b, t) => a + (b - a) * t, clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  let WORDS = {};

  /* ---- paint ---- */
  const INKS = { base: [226, 229, 224], panel: [238, 231, 214], motor: [92, 116, 118], steel: [206, 211, 214], dark: [92, 96, 100], brass: [222, 184, 104], copper: [205, 126, 74], red: [204, 62, 38], black: [58, 60, 63], glass: [214, 230, 232], north: [201, 84, 64], south: [96, 128, 158], board: [70, 112, 88] };
  const rgb = (c, k, add = 0) => `rgb(${c.map((v) => Math.round(clamp(v * k + add, 0, 255))).join(",")})`;
  function tint(name, body) {
    const c = Array.isArray(name) ? name : INKS[name];
    return `<g style="--anatomy-paper:${rgb(c, 0.86)};--anatomy-face:${rgb(c, 0.98)};--anatomy-shade-0:${rgb(c, 0.72)};--anatomy-shade-1:${rgb(c, 0.8)};--anatomy-shade-2:${rgb(c, 0.88)};--anatomy-shade-3:${rgb(c, 0.96)};--anatomy-top:${rgb(c, 1, 12)};--anatomy-hi:${rgb(c, 0.34)};--anatomy-mid:${rgb(c, 0.46)};--anatomy-lo:${rgb(c, 0.58)};--anatomy-faint:${rgb(c, 0.68)}">${body}</g>`;
  }
  /** Copper that glows with temperature. Exaggerated: real windings do not glow at these temperatures. */
  const heat = (share) => { const t = clamp(share, 0, 1); return t < 0.5 ? [lerp(168, 214, t * 2), lerp(118, 122, t * 2), lerp(86, 62, t * 2)] : [lerp(214, 226, t * 2 - 1), lerp(122, 48, t * 2 - 1), lerp(62, 28, t * 2 - 1)]; };
  const slot = (name) => `<g data-live="${name}"></g>`;
  function label(x, y, z, text, { dx = 0, dy = 0, anchor = "middle", warn = false, key = true } = {}) {
    const [a, b] = at(x, y, z);
    return `<text class="lab${warn ? " warn" : ""}${key ? "" : " extra"}" x="${(a + dx).toFixed(1)}" y="${(b + dy).toFixed(1)}" text-anchor="${anchor}">${text}</text>`;
  }
  const closed = (pts) => K.pathOf(pts.map((p) => K.iso(p, P)), true);
  const fillPath = (d, css) => `<path d="${d}" style="fill:${css};stroke:none"/>`;

  /* ---- bench ---- */
  function bench() {
    const out = [`<path class="iso-halo" d="${K.haloOf(PLATE, -17, 12, P)}"/>`];
    const feet = K.corners(PLATE, 20).sort((a, b) => K.depthOf([...a, 0], P) - K.depthOf([...b, 0], P));
    out.push(tint("dark", feet.map(([x, y]) => S(K.cylinder(x, y, 8, -17, 2, P, 28), { tone: "mid" }) + S(K.cylinder(x, y, 6, -15, 3, P, 28), { tone: "mid" })).join("")));
    const screws = K.corners(PLATE, 10), strip = { x: -110, y: 44, w: 220, d: 8, r: 1 };
    const t = K.topTicks(strip.x + 4, strip.x + strip.w - 4, 4, 5, strip.y + 0.6, 0.6, [2.2, 4], P);
    out.push(tint("base", S(K.slabOf(PLATE, -12, 12, P, 8, 1.6), { tone: "mid" }) + L(K.planOutline(K.insetPlan(PLATE, 5), 0, P), { tone: "faint" })
      + L(screws.map(([x, y]) => K.ring(x, y, 2.4, 0, P, 18)).join(""), { tone: "lo" }) + L(screws.map(([x, y]) => K.lineOnTop([x - 1.6, y - 1.6], [x + 1.6, y + 1.6], 0, P)).join(""), { tone: "mid", free: true })
      + S(K.slabOf(strip, 0, 0.6, P, 3), { tone: "lo", crease: "none" }) + L(t.minor, { tone: "faint" }) + L(t.major, { tone: "lo" })));
    const box = { x: -152, y: 10, w: 40, d: 26, r: 3 }, sw = [-122, 23];
    out.push(tint("panel", S(K.slabOf(box, 0, 13, P, 4, 0.8), { tone: "mid", inner: L(K.sideSeam(box, 3, P, 4), { tone: "faint" }) }) + D(K.corners(box, 4).map(([x, y]) => at(x, y, 13)), { size: 1, tone: "mid" })),
      tint("black", S(K.cylinder(-140, 23, 6.5, 13, 5, P, 32), { tone: "mid" }) + L(K.knurl(-140, 23, 6.5, 13, 18, 28, P), { tone: "faint" }) + L(K.lineOnTop([-140, 23], [-135.5, 20], 18, P), { tone: "faint", free: true })),
      tint("steel", S(K.cylinder(sw[0], sw[1], 3.4, 13, 1.6, P, 20), { tone: "mid" }) + S(K.cylinder(sw[0], sw[1], 1.5, 14.6, 6, P, 14), { tone: "mid" })));
    return out.join("");
  }

  /* ---- instrument panel ---- */
  const face = PANEL.y + PANEL.d;
  function panel(plan = PANEL) {
    const vents = [0, 1, 2, 3, 4].map((i) => K.planOutline({ x: plan.x + 14 + i * 9, y: plan.y + 4, w: 3, d: 8, r: 1.5 }, PANEL_H, P, 3)).join("");
    const y = plan.y + plan.d, x0 = plan.x + 6, x1 = plan.x + plan.w - 6;
    const frame = closed([[x0, y, 6], [x1, y, 6], [x1, y, PANEL_H - 6], [x0, y, PANEL_H - 6]]);
    const bolts = [[x0 + 5, 11], [x1 - 5, 11], [x0 + 5, PANEL_H - 11], [x1 - 5, PANEL_H - 11]].map(([x, z]) => at(x, y, z));
    return tint("panel", S(K.slabOf(plan, 0, PANEL_H, P, 4, 1), { tone: "mid" }) + L(vents, { tone: "lo" }) + L(frame, { tone: "faint" }) + D(bolts, { size: 1.3, tone: "mid" }));
  }
  const meterFrame = (x, z, y) => G.frameOf([x, y, z], [0, 1, 0], [1, 0, 0], [0, 0, 1]);
  /** One round panel meter. The needle shares its angle rule with needle(). */
  function meter(x, name, max, unit, { z = 88, r = 25, y = face, red = null } = {}) {
    const F = meterFrame(x, z, y), a0 = (215 * Math.PI) / 180, a1 = (-35 * Math.PI) / 180, ang = (s) => lerp(a0, a1, s);
    const tick = (s, r0, r1) => K.segment(G.pointOf(F, 3, r0, ang(s)), G.pointOf(F, 3, r1, ang(s)), P);
    const num = (s, text) => { const p = G.pointOf(F, 3, r - 10, ang(s)); return K.faceTextSvg(K.sideMatrix([p[0], y + 3], p[2] - 2, P, "left"), text, { size: 5.4, tone: "hi", anchor: "middle" }); };
    let minor = "", major = ""; for (let i = 0; i <= 20; i++) (i % 5 ? (minor += tick(i / 20, r - 5, r - 3)) : (major += tick(i / 20, r - 6.5, r - 3)));
    const zone = red === null ? "" : `<path d="${K.pathOf(Array.from({ length: 13 }, (_, i) => K.iso(G.pointOf(F, 3, r - 4, ang(lerp(red / max, 1, i / 12))), P)))}" style="fill:none;stroke:#cc3e26;stroke-width:2.6"/>`;
    const words = (dz, text, size, tone) => K.faceTextSvg(K.sideMatrix([x, y + 3], z + dz, P, "left"), text, { size, tone, anchor: "middle" });
    return tint("black", S(G.disc(0, 3, r, F, P), { tone: "hi" })) + tint([250, 247, 236], S(G.disc(2.9, 3, r - 2.4, F, P), { tone: "mid", crease: "none" }))
      + tint("panel", zone + L(minor, { tone: "lo" }) + L(major, { tone: "hi" }) + num(0, "0") + num(0.5, String(max / 2)) + num(1, String(max)) + words(-13.5, unit, 5.6, "hi"))
      + K.faceTextSvg(K.sideMatrix([x, y], z - r - 8.5, P, "left"), name, { size: 6.6, tone: "hi", anchor: "middle" });
  }
  function needle(x, share, { z = 88, r = 25, y = face } = {}) {
    const F = meterFrame(x, z, y), s = clamp(Number.isFinite(share) ? share : 1, -0.03, 1.04), a = lerp(215, -35, s) * (Math.PI / 180);
    return `<path d="${K.segment(G.pointOf(F, 3.2, 5, a + Math.PI), G.pointOf(F, 3.2, r - 5, a), P)}" class="needle"/><circle cx="${G.pointOf ? K.iso(G.pointOf(F, 3.2, 0, 0), P)[0].toFixed(1) : 0}" cy="${K.iso(G.pointOf(F, 3.2, 0, 0), P)[1].toFixed(1)}" r="2.2" class="hub"/>`;
  }
  const METERS = [-114, -44, 26];

  /* ---- motor and shaft parts ---- */
  function cradle(x, y = 0, z = AXIS, half = 15) {
    const base = { x: x - 6, y: y - half - 6, w: 12, d: 2 * half + 12, r: 2 };
    return tint("steel", S(K.slabOf(base, 0, 4, P, 3, 0.4), { tone: "mid" }) + S(K.slabOf({ x: x - 4, y: y - half, w: 8, d: 2 * half, r: 1.5 }, 4, z - 22, P, 3, 0.4), { tone: "mid" }) + D([at(x, y + half + 3, 4), at(x, y - half - 3, 4)], { size: 1, tone: "mid" }));
  }
  function lead(points, css) {
    const d = K.pathOf(G.fillet(points, 7).map((p) => K.iso(p, P)));
    return `<path d="${d}" class="lead0"/><path d="${d}" class="lead" style="stroke:${css}"/>`;
  }
  /** A brush motor from x0 to x1. glow (0 to 1) opens a window in the barrel that shows the winding. */
  function motor(x0, x1, r, { glow = null, y = 0, z = AXIS, lx = [-77, -69] } = {}) {
    const F = shaft(y, z), out = [];
    lx.forEach((x, i) => { out.push(tint("black", D([at(x, face, z + r + 4)], { size: 2.6, tone: "hi" })), lead([[x, y - 6, z + r * 0.8], [x, y - 6, z + r + 4], [x, face, z + r + 4]], i ? "#4a4d52" : "#b8391f")); });
    out.push(cradle(x0 + 14, y, z, r * 0.62), cradle(x1 - 14, y, z, r * 0.62));
    const seam = (s, k = 1) => G.arcOf(F, s, r * k, P);
    out.push(tint("dark", S(G.disc(x0, x0 + 14, r * 0.96, F, P), { tone: "mid", inner: L(G.arcOf(F, x0 + 4, r * 0.96, P), { tone: "faint" }) })));
    const body = L(seam(x0 + 18) + seam(x1 - 16), { tone: "faint" });
    out.push(tint("motor", S(G.disc(x0 + 14, x1 - 12, r, F, P), { tone: "mid", inner: body })));
    if (glow !== null) {
      const s0 = x0 + 24, s1 = x1 - 22, a0 = 0.0, a1 = 1.0, n = 10, edge = (rr) => closed([...Array.from({ length: n + 1 }, (_, i) => G.pointOf(F, s0, rr, lerp(a0, a1, i / n))), ...Array.from({ length: n + 1 }, (_, i) => G.pointOf(F, s1, rr, lerp(a1, a0, i / n)))]);
      let turns = ""; for (let i = 1; i < 12; i++) turns += K.segment(G.pointOf(F, s0, r * 0.99, lerp(a0, a1, i / 12)), G.pointOf(F, s1, r * 0.99, lerp(a0, a1, i / 12)), P);
      out.push(tint(heat(glow), fillPath(edge(r), "var(--anatomy-shade-3)") + L(turns, { tone: "lo" }) + `<path d="${edge(r)}" style="fill:none;stroke:#2c3a3c;stroke-width:1.6;stroke-linejoin:round"/>`));
    } else {
      const s0 = lerp(x0, x1, 0.36), s1 = lerp(x0, x1, 0.7), arc = (s, a, b) => Array.from({ length: 7 }, (_, i) => G.pointOf(F, s, r, lerp(a, b, i / 6)));
      const plate = closed([...arc(s0, 0.12, 0.62), ...arc(s1, 0.62, 0.12)]);
      const rules = [0.5, 0.37, 0.24].map((a, i) => K.segment(G.pointOf(F, s0 + 4, r, a), G.pointOf(F, s1 - 4 - i * 5, r, a), P)).join("");
      out.push(tint("steel", fillPath(plate, "var(--anatomy-shade-3)") + `<path d="${plate}" class="iso-line" data-tone="mid"/>` + L(rules, { tone: "lo", free: true })));
    }
    const B = G.frameAlong([x0 + 7, y + r * 0.86, z + 2], [0, 1, 0]);
    out.push(tint("black", S(G.disc(0, 4, 4.2, B, P), { tone: "mid" }) + L(K.segment(G.pointOf(B, 4, 2.8, 0.5), G.pointOf(B, 4, 2.8, 0.5 + Math.PI), P), { tone: "faint", free: true })));
    out.push(tint("dark", S(G.solidOf([[x1 - 12, r * 0.97], [x1 - 3, r * 0.97], [x1, r * 0.86]], F, P), { tone: "mid" }) + L(G.circleOf(F, x1, r * 0.5, P), { tone: "faint" }) + D(G.dotsOf(F, x1, r * 0.68, 4, P, { all: true, phase: 0.78 }), { size: 1.7, tone: "hi" })));
    out.push(tint("steel", S(G.disc(x1, x1 + 4, r * 0.34, F, P), { tone: "mid" })));
    return out.join("");
  }
  const rod = (s0, s1, r = 4, y = 0, z = AXIS) => tint("steel", S(G.disc(s0, s1, r, shaft(y, z), P), { tone: "mid" }));
  function coupling(x, y = 0, z = AXIS) {
    const F = shaft(y, z);
    return tint("steel", S(G.disc(x, x + 7, 9, F, P), { tone: "mid" })) + tint("red", S(G.disc(x + 7, x + 10, 8, F, P), { tone: "mid" })) + tint("steel", S(G.disc(x + 10, x + 17, 9, F, P), { tone: "mid", inner: L(G.arcOf(F, x + 13, 9, P), { tone: "faint" }) }) + D([K.iso(G.pointOf(F, x + 13.5, 9, 0.9), P)], { size: 1.3, tone: "hi" }));
  }
  function tach(x0, y = 0, z = AXIS) {
    const F = shaft(y, z);
    return lead([[x0 + 8, y - 3, z + 11], [x0 + 8, y - 3, z + 32], [x0 + 8, face, z + 32]], "#8a6d1f") + tint("brass", S(G.disc(x0, x0 + 16, 14, F, P), { tone: "mid", inner: L(G.arcOf(F, x0 + 4, 14, P) + G.arcOf(F, x0 + 12, 14, P), { tone: "faint" }) }) + D(G.dotsOf(F, x0 + 8, 14, 10, P), { size: 0.9, tone: "mid" })) + rod(x0 + 16, x0 + 22, 6);
  }
  /** A turned disc whose face marks turn with the shaft. The marks are redrawn each frame by discMarks(). */
  function disc(x0, x1, r, ink, y = 0, z = AXIS) {
    const F = shaft(y, z), seams = r > 20 ? G.arcOf(F, x0 + 2.5, r, P) : "";
    return tint(ink, S(G.disc(x0, x1, r, F, P, { bevel: 1 }), { tone: "hi", inner: L(seams, { tone: "faint" }) }) + L(G.circleOf(F, x1, r * 0.82, P), { tone: "lo" }));
  }
  function discMarks(x1, r, angle, ink, y = 0, z = AXIS, count = 5) {
    const F = shaft(y, z), holes = Array.from({ length: count }, (_, i) => { const a = angle + (i / count) * TAU, H0 = G.pointOf(F, x1, r * 0.56, a); return G.circleOf(G.frameOf(H0, F.a, F.u, F.v), 0, r * 0.15, P, 20); });
    const mark = closed([G.pointOf(F, x1, r * 0.84, angle - 0.09), G.pointOf(F, x1, r * 0.97, angle - 0.08), G.pointOf(F, x1, r * 0.97, angle + 0.08), G.pointOf(F, x1, r * 0.84, angle + 0.09)]);
    return tint(ink, holes.map((d) => fillPath(d, "var(--anatomy-lo)") + L(d, { tone: "mid" })).join("") + fillPath(mark, "var(--anatomy-hi)") + S(G.disc(x1, x1 + 4, Math.max(6, r * 0.2), F, P), { tone: "mid" }) + D(G.dotsOf(F, x1 + 4, Math.max(3.6, r * 0.11), 3, P, { all: true, phase: angle }), { size: 1.1, tone: "hi" }));
  }
  function bearing(x, y = 0, z = AXIS) {
    const F = shaft(y, z);
    return tint("steel", S(K.slabOf({ x: x - 7, y: y - 17, w: 14, d: 34, r: 2 }, 0, 4, P, 3, 0.4), { tone: "mid" }) + D([at(x, y + 13, 4), at(x, y - 13, 4)], { size: 1.2, tone: "hi" }) + S(K.slabOf({ x: x - 4, y: y - 9, w: 8, d: 18, r: 1.5 }, 4, z - 12, P, 3, 0.4), { tone: "mid" }) + S(G.disc(x - 5, x + 5, 11, F, P), { tone: "mid" }) + L(G.circleOf(F, x + 5, 7.5, P), { tone: "faint" }));
  }
  /** Brake shoe pressed down on the disc by a spring. squeeze from 0 to 1. */
  function brake(x, r, squeeze, warn) {
    const top = AXIS + r, shoe = top + 7, plate = lerp(shoe + 32, shoe + 15, clamp(squeeze, 0, 1)), out = [];
    const post = { x: x - 5, y: -r - 20, w: 10, d: 10, r: 2 };
    out.back = tint("steel", S(K.slabOf(K.insetPlan(post, -4), 0, 4, P, 3, 0.4), { tone: "mid" }) + S(K.slabOf(post, 4, plate + 1, P, 3, 0.5), { tone: "mid" }));
    const turns = 5, pts = Array.from({ length: turns * 16 + 1 }, (_, i) => at(x + 5.4 * Math.cos((i / 16) * TAU), 5.4 * Math.sin((i / 16) * TAU), lerp(shoe, plate, i / (turns * 16))));
    out.front = tint("red", S(K.slabOf({ x: x - 7, y: -11, w: 14, d: 22, r: 2 }, top - 1, 4, P, 3), { tone: "mid" })) + tint("steel", S(K.slabOf({ x: x - 8, y: -12, w: 16, d: 24, r: 2 }, top + 3, 4, P, 3, 0.4), { tone: "mid" }) + S(K.cylinder(x, 0, 1.6, shoe, plate - shoe, P, 14), { tone: "mid", crease: "none" }))
      + `<path d="${K.pathOf(pts)}" class="spring${warn ? " warn" : ""}"/>` + tint("steel", S(K.slabOf({ x: x - 6, y: -r - 21, w: 12, d: r + 29, r: 2 }, plate, 5, P, 3, 0.5), { tone: "mid" }))
      + tint("black", S(K.cylinder(x, 0, 7, plate + 5, 6, P, 30), { tone: "mid" }) + L(K.knurl(x, 0, 7, plate + 5, plate + 11, 30, P), { tone: "faint" }) + L(K.lineOnTop([x, 0], [x + 5.5, 0], plate + 11, P), { tone: "faint", free: true }));
    return out;
  }
  const turnRate = (krpm) => krpm * 1.5; // drawn turning rate, rad/s: slowed about 70 times

  /* ---- the ten figures ---- */
  const FIGS = {};
  FIGS.line = {
    draw: (q, o) => { const b = brake(106, 34, q.T / 600, o.stalled); return bench() + panel() + meter(METERS[0], "VOLTS", 40, "V") + meter(METERS[1], "CURRENT", 60, "A") + meter(METERS[2], "SPEED", 4, "krpm") + slot("needles") + motor(-122, -26, 24, { glow: clamp(o.heat / 900, 0, 1) }) + coupling(-20) + rod(-3, 50) + bearing(50) + rod(55, 101) + b.back + disc(101, 111, 34, "brass") + slot("disc") + b.front
      + label(-90, 24, AXIS, WORDS.motor, { dy: 48 }) + label(106, 0, AXIS + 74, o.stalled ? WORDS.stalled : WORDS.brake, { dx: 58, dy: -16, anchor: "start", warn: o.stalled }) + label(106, 34, 14, WORDS.disc, { dx: -20, dy: 16, anchor: "end" }); },
    frame: (q, o, t) => ({ needles: needle(METERS[0], q.V / 40) + needle(METERS[1], o.I / 60) + needle(METERS[2], o.n / 4), disc: discMarks(111, 34, t * turnRate(o.n), "brass") }),
  };
  const loadR = (JL) => 15 + 27 * (JL / 5e-3) ** 0.25 * 0.95;
  FIGS.time = {
    draw: (q) => { const r = q.motor === "A" ? 18 : 26, R = loadR(q.JL); return bench() + panel() + meter(METERS[0], "BREAK FREQ", 300, "Hz") + meter(METERS[1], "SIGNAL", 500, "Hz") + meter(METERS[2], "FOLLOWS", 100, "%") + slot("needles") + motor(-122, q.motor === "A" ? -40 : -24, r, {}) + rod(q.motor === "A" ? -36 : -20, 48, 4) + coupling(-10) + disc(48, 58, R, "brass") + slot("disc") 
      + label(-86, r, AXIS, `${WORDS.motorWord} ${q.motor}`, { dy: r * 1.6 + 12 }) + label(56, R * 0.6, AXIS - R * 0.8, WORDS.loadDisc, { dx: 30, dy: 14, anchor: "start" }) + label(53, 0, AXIS + R + 10, WORDS.commandMark, { dx: 24, dy: 10, anchor: "start" }); },
    frame: (q, o, t) => { const F = shaft(), R = loadR(q.JL), w = t * 2.4, cmd = 0.75 * Math.sin(w), got = 0.75 * o.ratio * Math.sin(w + (o.phase * Math.PI) / 180), p = K.iso(G.pointOf(F, 58, R + 7, Math.PI / 2 - cmd), P), q2 = K.iso(G.pointOf(F, 58, R + 1, Math.PI / 2 - cmd), P);
      const ring = K.pathOf(Array.from({ length: 21 }, (_, i) => K.iso(G.pointOf(F, 58, R + 4, Math.PI / 2 - 0.75 + i * 0.075), P)));
      return { needles: needle(METERS[0], o.fb / 300) + needle(METERS[1], q.f / 500) + needle(METERS[2], o.ratio), disc: discMarks(58, R, Math.PI / 2 - got, "brass") + `<path d="${ring}" class="ghost"/><path d="M${p.map((v) => v.toFixed(1))}L${q2.map((v) => v.toFixed(1))}" class="mark"/><circle cx="${p[0].toFixed(1)}" cy="${p[1].toFixed(1)}" r="4" class="dotmark"/>` }; },
  };
  const DEG = 0.42; // column height per °C
  FIGS.heat = {
    draw: (q, o) => { const x = 92, y = -6, tray = { x: x - 22, y: y - 22, w: 44, d: 44, r: 4 }, lim = 155 * DEG + 6;
      const z = [6, 6 + 25 * DEG, 6 + (25 + o.rise2) * DEG], top = Math.min(z[2] + o.rise1 * DEG, 130);
      const seg = (z0, z1, ink) => (z1 - z0 > 0.3 ? tint(ink, S(K.cylinder(x, y, 13, z0, z1 - z0, P, 36), { tone: "hi" })) : "");
      const post = tint("steel", S(K.slabOf({ x: x - 3, y: y - 25, w: 6, d: 6, r: 1 }, 6, 132, P, 2), { tone: "mid" }));
      const arc = (a, b) => `<path d="${K.pathOf(Array.from({ length: 31 }, (_, i) => { const t = a + (i / 30) * (b - a); return at(x + 17 * Math.cos(t), y + 17 * Math.sin(t), lim); }))}" class="limit"/>`, turn = (57 * Math.PI) / 180, back = arc(turn + Math.PI / 2, turn + Math.PI * 1.5), front = arc(turn - Math.PI / 2, turn + Math.PI / 2);
      return bench() + panel() + meter(METERS[0], "HEAT INPUT", 300, "W") + meter(METERS[1], "AVERAGE", 300, "W") + meter(METERS[2], "ARMATURE", 300, "°C", { red: 155 }) + slot("needles") + slot("motor") + rod(-22, 14) + coupling(-14) + disc(14, 24, 26, "brass") + slot("disc")
        + tint("steel", S(K.slabOf(tray, 0, 6, P, 4, 0.6), { tone: "mid" })) + post + back + seg(z[0], Math.min(z[1], 130), "glass") + seg(z[1], Math.min(z[2], 130), "brass") + seg(z[2], top, o.over ? "red" : "copper") + front
        + label(-90, 24, AXIS, WORDS.winding, { dy: 48 }) + label(x, y, lim, WORDS.limit, { dx: 32, dy: 2, anchor: "start", warn: o.over }) + label(x + 14, y + 14, 0, o.peak * DEG + 6 > 130 ? WORDS.offscale : WORDS.column, { dx: 4, dy: 30, warn: o.peak * DEG + 6 > 130 }); },
    frame: (q, o, t) => { const local = ((t * 5) % q.period), now = M.heatAt(q, local), on = local < o.t1; return { needles: needle(METERS[0], on ? q.P / 300 : 0) + needle(METERS[1], o.Pav / 300) + needle(METERS[2], now / 300), motor: motor(-122, -26, 24, { glow: clamp((now - 25) / 190, 0, 1) }), disc: discMarks(24, 26, on ? t * 3 : Math.floor(t * 5 / q.period) * 1.3, "brass") }; },
  };
  FIGS.move = {
    draw: (q, o) => { const R = 12 + 22 * (q.J / 0.04) ** 0.5, tray = { x: 52, y: 4, w: 106, d: 26, r: 4 }, inks = ["red", "copper", "brass", "steel", "motor"], cols = [o.P1, o.P2, o.P3, o.P4, o.P5];
      return bench() + panel() + meter(METERS[0], "SPEED", 4, "krpm") + meter(METERS[1], "CURRENT", 40, "A") + meter(METERS[2], "MEAN HEAT", 120, "W") + slot("needles") + motor(-122, -30, 24, { glow: clamp(o.total / 110, 0, 1) }) + rod(-26, 20) + coupling(-20) + disc(8, 20, R, "brass") + slot("disc")
        + tint("base", S(K.slabOf(tray, 0, 5, P, 4, 0.6), { tone: "mid" }) + L(K.planOutline(K.insetPlan(tray, 3), 5, P, 3), { tone: "faint" }))
        + cols.map((v, i) => tint(inks[i], S(K.slabOf({ x: 58 + i * 20, y: 10, w: 13, d: 14, r: 2 }, 5, Math.max(0.6, Math.min(v * 1.8, 90)), P, 3, 0.6), { tone: "hi" }))).join("")
        + cols.map((v, i) => { const [a, b] = at(64.5 + i * 20, 32, 0); return `<text class="lab small" x="${a.toFixed(1)}" y="${(b + 13).toFixed(1)}" text-anchor="middle">P${"₁₂₃₄₅"[i]}</text>`; }).join("")
        + (Math.max(...cols) > 50 ? label(66, 10, 95, WORDS.offscale, { dx: 30, dy: -10, warn: true }) : "") + label(-90, 24, AXIS, WORDS.motor, { dy: 48 }) + label(12, R * 0.7, AXIS - R * 0.72, WORDS.loadDisc, { dx: -6, dy: 26 }); },
    frame: (q, o, t) => { const R = 12 + 22 * (q.J / 0.04) ** 0.5, tm = (t * 0.12) % 0.5, m = M.moveAt(q, tm), turns = Math.floor((t * 0.12) / 0.5); let a = 0; for (let i = 0; i < 24; i++) a += M.moveAt(q, (tm * (i + 0.5)) / 24).w * (tm / 24);
      return { needles: needle(METERS[0], m.w / M.KRPM / 4) + needle(METERS[1], Math.abs(m.I) / 40) + needle(METERS[2], o.total / 120), disc: discMarks(20, R, (a / 12) % TAU, "brass") }; },
  };
  
  /** Toothed wheel facing +x. */
  function gear(x0, x1, r, teeth, angle, ink, y, z) {
    const F = shaft(y, z), n = Math.max(8, Math.min(teeth, 72)), h = Math.min(2.4, r * 0.3), prof = [];
    for (let i = 0; i < n; i++) for (const [d, rr] of [[-0.25, r - h], [-0.13, r], [0.13, r], [0.25, r - h]]) prof.push([angle + ((i + d) / n) * TAU, rr]);
    const ringAt = (s) => prof.map(([a, rr]) => K.iso(G.pointOf(F, s, rr, a), P));
    const web = r > 14 ? L(G.circleOf(F, x1, r - h - 3, P) + G.circleOf(F, x1, r * 0.3, P), { tone: "lo" }) + Array.from({ length: 5 }, (_, i) => { const c = G.pointOf(F, x1, r * 0.57, angle + (i / 5) * TAU), d = G.circleOf(G.frameOf(c, F.a, F.u, F.v), 0, r * 0.15, P, 20); return fillPath(d, "var(--anatomy-lo)") + L(d, { tone: "mid" }); }).join("") : "";
    return tint(ink, S(G.disc(x0, x1, r - h * 0.4, F, P), { tone: "mid", inner: L(G.ribsOf(F, x0, x1, r - h * 0.4, n, P, { phase: angle }), { tone: "mid" }) }) + `<path d="${K.pathOf(ringAt(x1), true)}" style="fill:var(--anatomy-shade-3);stroke:var(--anatomy-hi);stroke-width:.7;stroke-linejoin:round"/>` + web);
  }
  const GEARY = -48;
  const gearSize = (N) => ({ rp: 48 / (1 + N), rg: (48 * N) / (1 + N) });
  FIGS.gear = {
    draw: (q, o) => { const small = { x: -150, y: -84, w: 132, d: 16, r: 3 }, R = 12 + 22 * (q.JL / 0.2) ** 0.35;
      return bench() + panel(small) + meter(-117, "HEAT", 80, "mJ") + meter(-52, "PEAK SPEED", 3, "krpm") + slot("needles")
        + cradle(108, GEARY, AXIS + 4, 9) + slot("train") + label(-90, 24, AXIS, WORDS.motor, { dy: 48 }) + label(30, GEARY, AXIS + 50, WORDS.gear, { dx: 4, dy: -8 }) + label(70, GEARY, AXIS + R + 6, WORDS.drum, { dx: 40, dy: -10 }) + label(34, 0, AXIS - 10, WORDS.pinion, { dx: 20, dy: 22 }); },
    frame: (q, o, t) => { const { rp, rg } = gearSize(q.N), R = 12 + 22 * (q.JL / 0.2) ** 0.35, u = (t * 0.4) % 1, s = u < 1 / 3 ? 4.5 * u * u * 0.5 : u < 2 / 3 ? 0.25 + 1.5 * (u - 1 / 3) : 1 - 2.25 * (1 - u) ** 2, turn = 0.2 * (Math.floor(t * 0.4) + s), w = u < 1 / 3 ? 3 * u : u < 2 / 3 ? 1 : 3 * (1 - u), z = AXIS;
      const teeth = Math.max(9, Math.round(rg * 1.5)), F = shaft(GEARY, z);
      return { needles: needle(-117, (o.W * 1000) / 80) + needle(-52, (o.peakRpm * w) / 3000),
        train: gear(24, 32, rg, teeth, turn, "brass", GEARY, z) + rod(32, 58, 4, GEARY, z) + tint("base", S(G.disc(58, 98, R, F, P, { bevel: 1 }), { tone: "hi", inner: L(G.arcOf(F, 63, R, P) + G.arcOf(F, 93, R, P), { tone: "faint" }) })) + discMarks(98, R, turn, "base", GEARY, z)
          + motor(-122, -26, 24, { glow: clamp((o.W * 1000) / 80, 0, 1), lx: [-88, -81] }) + rod(-22, 24, 3.2) + gear(24, 32, Math.max(rp, 2.4), Math.max(8, Math.round(teeth / q.N)), -turn * q.N + 0.2, "steel", 0, z) + rod(32, 38, Math.min(3, rp * 0.7)) }; },
  };
  FIGS.amp = {
    draw: (q, o) => { const box = { x: 58, y: -34, w: 84, d: 62, r: 3 }, hot = heat(clamp(o.amp / 40, 0, 1)), cold = [206, 211, 214], sink = hot.map((v, i) => lerp(cold[i], v, clamp(o.amp / 20, 0, 1)));
      const fins = Array.from({ length: 9 }, (_, i) => S(K.slabOf({ x: 62 + i * 9, y: -30, w: 4, d: 54, r: 1 }, 40, 26, P, 2), { tone: "mid" })).join("");
      const can = (x) => { const F = G.frameAlong([x, 28, 21], [0, 1, 0]); return tint("steel", S(G.disc(0, 2, 12, F, P), { tone: "mid" }) + S(G.solidOf([[2, 8.6], [8, 8.6], [9.5, 7]], F, P), { tone: "hi" }) + D([K.iso([x - 9.6, 30, 21], P), K.iso([x + 9.6, 30, 21], P)], { size: 1.3, tone: "hi" })); };
      return bench() + panel() + meter(METERS[0], "MOTOR HEAT", 40, "W") + meter(METERS[1], "AMP HEAT", 40, "W") + meter(METERS[2], "FORM FACTOR", 4, "k") + slot("needles") + motor(-122, -30, 24, { glow: clamp(o.motor / 40, 0, 1) }) + rod(-26, 12) + coupling(-20) + disc(6, 16, 24, "brass") + slot("disc")
        + tint("panel", S(K.slabOf(box, 0, 36, P, 4, 0.8), { tone: "mid" })) + tint(sink, S(K.slabOf({ x: 60, y: -32, w: 80, d: 58, r: 2 }, 36, 4, P, 3), { tone: "mid" }) + fins) + can(80) + can(120)
        + label(-90, 24, AXIS, WORDS.winding, { dy: 48 }) + label(100, 10, 70, WORDS.sink, { dx: 10, dy: -34 }) + label(100, 40, 0, WORDS.transistors, { dx: -6, dy: 22 }); },
    frame: (q, o, t) => ({ needles: needle(METERS[0], o.motor / 40) + needle(METERS[1], o.amp / 40) + needle(METERS[2], o.k / 4), disc: discMarks(16, 24, t * turnRate(q.rpm / 1000), "brass") }),
  };
  FIGS.loop = {
    draw: (q, o) => { const b = brake(106, 34, q.T / 20, false); return bench() + panel() + meter(METERS[0], "ERROR", 100, "mV") + meter(METERS[1], "AMP OUT", 30, "V") + meter(METERS[2], "SPEED", 3, "krpm") + slot("needles") + tach(-150) + motor(-126, -34, 24, {}) + coupling(-26) + rod(-9, 50) + bearing(50) + rod(55, 101) + b.back + disc(101, 111, 34, "brass") + slot("disc") + b.front
      + label(-142, 0, AXIS + 14, WORDS.tach, { dx: -46, dy: -8 }) + label(-80, 24, AXIS, WORDS.motor, { dy: 48 }) + label(106, 0, AXIS + 74, WORDS.brake, { dx: 58, dy: -16, anchor: "start" }) + label(10, -84, PANEL_H, WORDS.ampPanel, { dy: -18 }); },
    frame: (q, o, t) => ({ needles: needle(METERS[0], (o.e * 1000) / 100) + needle(METERS[1], o.V / 30) + needle(METERS[2], o.n / 3), disc: discMarks(111, 34, t * turnRate(o.n), "brass") }),
  };
  FIGS.servo = {
    draw: (q, o) => { const F = shaft(), R = 42, ticks = (n, r0, r1) => Array.from({ length: n }, (_, i) => K.segment(G.pointOf(F, 66, r0, (i / n) * TAU), G.pointOf(F, 66, r1, (i / n) * TAU), P)).join("");
      const post = { x: 56, y: -16, w: 8, d: 32, r: 2 };
      return bench() + panel() + meter(METERS[0], "GAIN K", 60, "") + meter(METERS[1], "LIMIT", 60, "") + meter(METERS[2], "ERROR", 90, "deg") + slot("needles") + tach(-150) + motor(-126, -34, 24, {}) + coupling(-26) + rod(-9, 58) + tint("steel", S(K.slabOf(K.insetPlan(post, -5), 0, 4, P, 3, 0.4), { tone: "mid" }) + S(K.slabOf(post, 4, 20, P, 3), { tone: "mid" }))
        + tint("panel", S(G.disc(58, 66, R, F, P, { bevel: 1 }), { tone: "hi" }) + L(G.circleOf(F, 66, R - 3, P), { tone: "faint" }) + L(ticks(36, R - 7, R - 3), { tone: "lo" }) + L(ticks(12, R - 10, R - 3), { tone: "hi" })) + slot("dial")
        + label(-142, 0, AXIS + 14, WORDS.tach, { dx: -46, dy: -8 }) + label(-80, 24, AXIS, WORDS.motor, { dy: 48 }) + label(66, 0, AXIS + R, WORDS.dial, { dx: 40, dy: 26, anchor: "start" }) + (o.stable ? "" : label(66, 20, 0, WORDS.unstable, { dx: 20, dy: 16, warn: true })); },
    frame: (q, o, t) => { const F = shaft(), i = Math.min(o.sim.values.length - 1, Math.floor(t / o.sim.dt)), v = o.sim.values[i], ang = (x) => Math.PI * 0.75 - (x * Math.PI) / 2, hand = (x, r, w, s) => { const a = ang(x); return closed([G.pointOf(F, s, w, a + Math.PI / 2), G.pointOf(F, s, r, a), G.pointOf(F, s, w, a - Math.PI / 2), G.pointOf(F, s, 9, a + Math.PI)]); }, c = G.pointOf(F, 66, 37, ang(1)), [cx, cy] = K.iso(c, P);
      return { needles: needle(METERS[0], q.K / 60) + needle(METERS[1], o.limit.K / 60) + needle(METERS[2], Math.min(1.04, Math.abs(1 - v))), dial: `<circle cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" r="5" class="dotmark"/><path d="${hand(v, 34, 3, 67)}" class="hand"/>` + tint("dark", S(G.disc(66, 70, 5, F, P), { tone: "hi" })) }; },
  };
  FIGS.lock = {
    draw: (q, o) => { const F = shaft(), R = 38, y = face, x0 = -64, x1 = 56, win = closed([[x0, y, 34], [x1, y, 34], [x1, y, 112], [x0, y, 112]]), rule = [47, 73, 99].map((z) => K.segment([x0, y, z], [x1, y, z], P)).join("");
      const head = { x: 48, y: -10, w: 20, d: 20, r: 2 };
      const words = (z, text) => K.faceTextSvg(K.sideMatrix([x0 + 3, y + 1], z, P, "left"), text, { size: 6, tone: "hi" });
      return bench() + panel() + meter(METERS[0], "PHASE ERR", 100, "%") + `<path d="${win}" class="screen"/>` + L(rule, { tone: "faint" }) + slot("needles") + motor(-122, -26, 24, {}) + coupling(-20) + rod(-3, 55) + tint("glass", S(G.disc(55, 59, R, F, P), { tone: "hi" }) + L(G.circleOf(F, 59, R - 2, P) + G.circleOf(F, 59, R - 10, P), { tone: "mid" })) + slot("disc")
        + tint("black", S(K.slabOf({ x: 60, y: -9, w: 9, d: 18, r: 2 }, 0, 26, P, 3, 0.5), { tone: "mid" }) + D([at(69, 0, 18)], { size: 2, tone: "faint" })) + `<g class="traceText">${words(104, WORDS.reference)}${words(65, WORDS.encoder)}</g>`
        + label(-90, 24, AXIS, WORDS.motor, { dy: 48 }) + label(59, 0, AXIS + R, WORDS.encoderDisc, { dx: 48, dy: 40, anchor: "start" }) + label(66, 9, 0, WORDS.head, { dx: 26, dy: 20 }) + (o.stable ? "" : label(-4, -84, PANEL_H, WORDS.lostLock, { dy: -18, warn: true })); },
    frame: (q, o, t) => { const F = shaft(), R = 38, y = face + 0.4, x0 = -64, x1 = 56, i = Math.min(o.sim.values.length - 1, Math.floor(((t % 5) / 4) * o.sim.values.length)), e = o.sim.values[i], roll = t * 0.6, n = Math.round(clamp(q.n / 12, 12, 120));
      const pulses = (z, h, shift) => { const step = 20, pts = []; let started = false; for (let x = x0; x <= x1 + 0.01; x += 0.5) { const f = (((x + shift) / step) % 1 + 1) % 1, zz = z + (f < 0.5 ? h : 0); if (started && pts.at(-1)[2] !== zz) pts.push([x, y, pts.at(-1)[2]]); pts.push([x, y, zz]); started = true; } return K.pathOf(pts.map((p) => K.iso(p, P))); };
      return { needles: needle(METERS[0], Math.abs(e)) + `<path d="${pulses(77, 18, 0)}" class="trace ref"/><path d="${pulses(38, 18, -e * 9)}" class="trace"/>`, disc: L(G.spokesOf(F, 59, R - 10, R - 2, n, P, { phase: roll }), { tone: "hi" }) + discMarks(59, 22, roll, "steel") }; },
  };
  FIGS.brushless = {
    draw: (q, o) => { const cx = -36, cy = -6, board = { x: 74, y: -40, w: 84, d: 72, r: 3 };
      return bench() + slot("motor") + tint("board", S(K.slabOf(board, 0, 4, P, 3, 0.6), { tone: "mid" }) + D(K.corners(board, 5).map(([x, y]) => at(x, y, 4)), { size: 1.4, tone: "hi" })) + slot("board")
        + label(cx - 76, cy, 40, WORDS.stator, { dx: -6, dy: -34 }) + (() => { const [a, b] = at(cx + 14, cy - 10, 38), [c, d] = at(58, -78, 40); return `<path d="M${a.toFixed(1)} ${b.toFixed(1)}L${c.toFixed(1)} ${d.toFixed(1)}" class="leader"/><circle cx="${a.toFixed(1)}" cy="${b.toFixed(1)}" r="2.6" class="leaderdot"/>`; })() + label(58, -78, 40, WORDS.rotor, { dx: 4, dy: 4, anchor: "start" }) + label(116, 32, 0, q.scheme === "trap" ? WORDS.sixTransistors : WORDS.linearStages, { dx: -8, dy: 24 }); },
    frame: (q, o, t, spin) => {
      const cx = -36, cy = -6, theta = spin ?? q.theta, now = M.brushless({ ...q, theta }), Ro = 74, Ri = 54, top = 40, floor = 14, rad = (d) => (d * Math.PI) / 180, pt = (r, a, z) => [cx + r * Math.cos(a), cy + r * Math.sin(a), z];
      const phases = q.scheme === "trap" ? [["A", 0], ["B", 120], ["C", 240]] : [["1", 0], ["2", 90]];
      const teeth = phases.flatMap(([name, a]) => [{ name, a, side: 1 }, { name, a: a + 180, side: -1 }]), amps = (n) => (q.scheme === "trap" ? now.currents[n] : n === "1" ? now.currents.one : now.currents.two);
      const ringPts = (r, z) => Array.from({ length: 72 }, (_, i) => pt(r, (i / 72) * TAU, z)), opening = closed(ringPts(Ri, top));
      const polar = (r0, r1, a0, a1, n = 6) => [...Array.from({ length: n + 1 }, (_, i) => { const a = lerp(a0, a1, i / n); return [cx + r1 * Math.cos(a), cy + r1 * Math.sin(a)]; }), ...Array.from({ length: n + 1 }, (_, i) => { const a = lerp(a1, a0, i / n); return [cx + r0 * Math.cos(a), cy + r0 * Math.sin(a)]; })];
      const items = [];
      for (const k of teeth) {
        const a = rad(k.a), i = amps(k.name) * k.side, on = Math.abs(i) > 0.02 * Math.max(q.I, 0.1), w = q.scheme === "trap" ? 0.2 : 0.28, mid = pt(42, a, 0);
        const ink = !on ? [176, 160, 148] : i > 0 ? INKS.north : INKS.south, soft = q.scheme === "sine" ? clamp(Math.abs(i) / Math.max(q.I, 0.1), 0.15, 1) : 1, c = on ? ink.map((v, j) => lerp([176, 160, 148][j], v, soft)) : ink;
        let turns = ""; for (let z = 19; z < 36; z += 3.4) turns += K.ringSeam(polar(35, 47, a - w - 0.06, a + w + 0.06), z, P);
        items.push({ d: K.depthOf(mid, P), svg: tint("steel", S(K.extrude(polar(29, Ri + 1, a - w * 0.55, a + w * 0.55), floor, 22, P), { tone: "mid" })) + tint(c, S(K.extrude(polar(35, 47, a - w - 0.06, a + w + 0.06), 16, 21, P), { tone: "hi", inner: L(turns, { tone: "lo" }) })) + tint("steel", S(K.extrude(polar(28, 33, a - w - 0.12, a + w + 0.12), floor, 22, P), { tone: "mid" })) });
      }
      const rot = rad(theta), half = (from, ink) => { const pts = [[cx, cy], ...Array.from({ length: 19 }, (_, i) => { const a = from + (i / 18) * Math.PI; return [cx + 24 * Math.cos(a), cy + 24 * Math.sin(a)]; })]; return tint(ink, `<path d="${K.onTop(pts, 38, P, true)}" style="fill:var(--anatomy-top);stroke:var(--anatomy-hi);stroke-width:.7"/>`); };
      const mag = (a, text) => { const [x, y] = at(...pt(16.5, a, 38)); return `<text class="pole" x="${x.toFixed(1)}" y="${(y + 4).toFixed(1)}" text-anchor="middle">${text}</text>`; };
      items.push({ d: K.depthOf([cx, cy, 0], P), svg: tint("dark", S(K.cylinder(cx, cy, 24, floor, 24, P, 48), { tone: "mid" })) + half(rot - Math.PI / 2, "north") + half(rot + Math.PI / 2, "south") + mag(rot, "N") + mag(rot + Math.PI, "S") });
      items.sort((a, b) => a.d - b.d);
      const names = teeth.filter((k) => k.side > 0).map((k) => { const [x, y] = at(...pt(64, rad(k.a), top)); return `<text class="pole dark" x="${x.toFixed(1)}" y="${(y + 5).toFixed(1)}" text-anchor="middle">${k.name}</text>`; }).join("");
      const body = tint("motor", S(K.cylinder(cx, cy, Ro + 4, 0, 6, P, 72), { tone: "mid" }) + S(K.cylinder(cx, cy, Ro, 6, top - 6, P, 72, 1), { tone: "mid", inner: L(K.sideArc(cx, cy, Ro, 14, P, 40) + K.sideArc(cx, cy, Ro, 32, P, 40), { tone: "faint" }) }) + D(Array.from({ length: 8 }, (_, i) => at(...pt(69, (i / 8) * TAU + 0.39, top))), { size: 1.7, tone: "hi" }))
        + `<clipPath id="bore"><path d="${opening}"/></clipPath><g clip-path="url(#bore)">` + tint("dark", fillPath(opening, "var(--anatomy-shade-0)") + fillPath(closed(ringPts(Ri, floor)), "var(--anatomy-lo)")) + items.map((i) => i.svg).join("") + "</g>" + tint("steel", S(K.cylinder(cx, cy, 6, 38, 5, P, 24), { tone: "hi" }) + L(K.lineOnTop([cx, cy], [cx + 5 * Math.cos(rot), cy + 5 * Math.sin(rot)], 43, P), { tone: "hi", free: true })) + `<path d="${opening}" class="bore"/>` + names;
      const sector = now.sector === null ? null : M.SECTORS[now.sector].on, can = (n, i) => { const x = 90 + (i % 3) * 25, y = i < 3 ? -22 : 12, lit = sector ? sector.includes(n) : false; const [a, b] = at(x, y, 24); return tint(lit ? "red" : "steel", S(K.cylinder(x, y, 9.5, 4, 3, P, 32), { tone: "mid" }) + S(K.cylinder(x, y, 7, 7, 11, P, 32, 0.8), { tone: "hi" })) + `<text class="pole ${lit ? "" : "dark"}" x="${a.toFixed(1)}" y="${(b + 13.5).toFixed(1)}" text-anchor="middle">${n}</text>`; };
      const boardArt = q.scheme === "trap" ? [1, 2, 3, 4, 5, 6].map(can).join("") : [now.currents.one, now.currents.two].map((i, k) => { const x = 98 + k * 38, h = Math.abs(i) * 3.2, plan = { x: x - 9, y: -12, w: 18, d: 18, r: 3 }, [a, b] = at(x, 14, 4); return tint("steel", S(K.slabOf(K.insetPlan(plan, -4), 4, 3, P, 3), { tone: "mid" })) + tint(i >= 0 ? "north" : "south", S(K.slabOf(plan, 7, Math.max(0.5, h), P, 3, 0.6), { tone: "hi" })) + `<text class="pole dark" x="${a.toFixed(1)}" y="${(b + 14).toFixed(1)}" text-anchor="middle">I${"₁₂"[k]}</text>`; }).join("");
      return { motor: body, board: boardArt };
    },
  };
  return {
    WIDTH: W, HEIGHT: H, setWords: (w) => { WORDS = w; },
    draw: (id, q, o, text) => `<svg class="iso-svg" viewBox="0 ${id === "brushless" ? 70 : 0} ${W} ${id === "brushless" ? H - 70 : H}" role="img" aria-label="${text}">${FIGS[id].draw(q, o)}</svg>`,
    frame: (id, q, o, t, extra) => FIGS[id].frame(q, o, t, extra),
  };
})();
