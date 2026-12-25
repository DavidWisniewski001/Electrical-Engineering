// The power stage as a real board, drawn with the anatomy kit (k).
// Series parts stand on the back rail, shunt parts between the rails, the return rail runs along the front.
export function boardKit(k, PLANS = {}) {
  const W = 760, H = 430;
  const PCB = { x: -152, y: -78, w: 306, d: 152, r: 5 }, PCB_H = 3.2, FOOT = 7;
  const TOP = -34, GND = 46, S1 = -52, MID = 0, S2 = 50, CO = 96, RL = 131, IN = -104, TERM = -138;
  const P = k.fitProjection([...k.boxCorners(PCB, -PCB_H - FOOT, 0), [S1, -55, 84]], W, H, { pad: 14, azimuth: 52 });
  const at = (p) => k.iso(p, P);
  const S = (p, s) => k.solidSvg(p, s), L = (d, s) => k.lineSvg(d, s), D = (p, s) => k.dotsSvg(p, s);
  const slab = (x, y, w, d, r, z, h, st = 3, bev = 0) => k.slabOf({ x, y, w, d, r }, z, h, P, st, bev);
  const box = (x, y, w, d, r, z, h, style = { tone: "mid" }, st = 3, bev = 0) => S(slab(x, y, w, d, r, z, h, st, bev), style);
  const cu = (x, y, w, d) => `<path class="cu" d="${k.planOutline({ x, y, w, d, r: 1.5 }, 0, P, 3)}"/>`;
  const silk = (x, y, text, size = 9, anchor = "middle", cls = "") => `<g class="silk ${cls}">${k.faceTextSvg(k.topMatrix([x, y], 0, P, "x"), text, { size, tone: "hi", anchor })}</g>`;

  function base() {
    const o = [`<path class="iso-halo" d="${k.haloOf(PCB, -PCB_H - FOOT, PCB_H, P)}"/>`];
    const feet = [...k.corners(PCB, 9)].sort((a, b) => k.depthOf([...a, 0], P) - k.depthOf([...b, 0], P));
    for (const [x, y] of feet) { o.push(S(k.cylinder(x, y, 5, -PCB_H - FOOT, 1.6, P, 24), { tone: "lo" })); o.push(S(k.cylinder(x, y, 3.6, -PCB_H - FOOT + 1.6, FOOT - 1.6, P, 20), { tone: "mid" })); }
    const slabP = k.slabOf(PCB, -PCB_H, PCB_H, P, 6, 0.8);
    o.push(S(slabP, { tone: "mid", className: "pcb", inner: L(k.sideSeam(PCB, -PCB_H / 2, P, 6), { tone: "faint" }) }));
    for (const [x, y] of feet) { o.push(L(k.ring(x, y, 5, 0, P, 24), { tone: "lo" })); o.push(S(k.cylinder(x, y, 3.2, 0, 1.6, P, 20), { tone: "mid" })); o.push(L(k.lineOnTop([x - 3.2, y], [x + 3.2, y], 1.6, P), { tone: "lo" })); }
    return o.join("");
  }
  // Main copper: the two rails, broken where a series part sits, and a leg under every shunt part.
  // Flyback: the primary and secondary copper never touch. A milled slot marks the isolation gap.
  const FQ = -22, FT = 8, SEC = 24;
  function copperFly() {
    const b = 6.5, L0 = TERM - 6;
    return [cu(L0, TOP - b, 4 - L0 - 8, b * 2), cu(-10, TOP + b, 7, 17), cu(FQ - 4.5, -12, 22, 8), cu(FQ - 4.5, 18, 9, GND - b - 18), cu(L0, GND - b, FQ + 8 - L0, b * 2),
      cu(SEC - 5, TOP - b, S2 - 9 - SEC + 5, b * 2), cu(S2 + 9, TOP - b, RL + 7 - S2 - 9, b * 2), cu(SEC - 5, -14, 9, GND + 14 - b), cu(SEC - 5, GND - b, RL + 12 - SEC, b * 2),
      ...[IN, CO, RL].flatMap((x) => [cu(x - 4.5, TOP + b, 9, 23), cu(x - 4.5, 18, 9, GND - b - 18)]),
      `<path class="slot" d="${k.planOutline({ x: 1, y: 2, w: 5, d: 66, r: 2.4 }, 0, P, 5)}"/>`].join("");
  }
  function copper(cfg) {
    if (cfg.fly) return copperFly();
    const o = [], b = 6.5;
    const gaps = [cfg.s1 && S1, cfg.s2 && S2].filter((v) => v !== false && v !== undefined);
    let from = TERM - 6;
    for (const g of [...gaps, null]) { const to = g === null ? RL + 7 : g - 9; o.push(cu(from, TOP - b, to - from, b * 2)); from = g === null ? 0 : g + 9; }
    o.push(cu(TERM - 6, GND - b, RL + 13 - TERM, b * 2));
    for (const x of [IN, cfg.mid && MID, cfg.soft ? null : CO, RL].filter((v) => v !== undefined && v !== false && v !== null)) { o.push(cu(x - 4.5, TOP + b, 9, 23)); o.push(cu(x - 4.5, 18, 9, GND - b - 18)); }
    return o.join("");
  }
  // Transistor or diode bolted to a finned heat sink. h is the sink height.
  function sinkPart(x, y, h, { leads = 3, lit = false, w = 34 } = {}) {
    const o = [], n = 6, y0 = y - 17;
    o.push(L(k.planOutline({ x: x - w / 2 - 1.6, y: y0 - 1.6, w: w + 3.2, d: 20.2, r: 1.5 }, 0, P, 3), { tone: "lo" }));
    for (let i = 0; i < n; i++) o.push(box(x - w / 2 + (i * (w - 2.4)) / (n - 1), y0, 2.4, 14.2, 0.4, 0, h, { tone: "mid", lit }, 2));
    o.push(box(x - w / 2, y0 + 14, w, 3, 0.5, 0, h, { tone: "mid", lit }, 2, 0.4));
    const f = y0 + 17, lx = leads === 3 ? [-3.4, 0, 3.4] : [-3, 3];
    for (const dx of lx) o.push(box(x + dx - 0.6, f + 1, 1.2, 0.9, 0.2, 0, 6.5, { tone: "mid", crease: "none" }, 1));
    o.push(box(x - 5.4, f, 10.8, 1.1, 0.3, 6, 16, { tone: "mid" }, 2));
    o.push(box(x - 5.4, f + 0.6, 10.8, 3.4, 0.5, 6, 9.4, { tone: "hi", crease: "lo", className: "epoxy" }, 2, 0.4));
    o.push(L(k.sideRing([x, f + 1.1, 18.6], 1.7, "y", P), { tone: "hi" }));
    o.push(D([at([x, f + 1.1, 18.6])], { size: 0.6, tone: "hi" }));
    return o.join("");
  }
  // Gapped E-core choke. s scales every edge, so volume goes as s cubed.
  function choke(x, y, s, { lit = false, split = 0, gap = 1.1 } = {}) {
    const o = [], w = 38 * s, d = 19 * s, t = 6.5 * s, leg = 6.5 * s, win = 19 * s, g = gap, r = 9.4 * s;
    const X = x - w / 2, Y = y - d / 2, z0 = 2;
    o.push(L(k.planOutline({ x: X - 2, y: Y - 2, w: w + 4, d: d + 4, r: 2 }, 0, P, 3), { tone: "lo" }));
    for (const dx of [-0.36, 0.36]) for (const dy of [-0.36, 0.36]) o.push(S(k.cylinder(x + w * dx, y + d * dy, 1.2, 0, z0, P, 12), { tone: "mid", crease: "none" }));
    const st = { tone: lit ? "hi" : "mid", lit, className: "ferrite" };
    o.push(box(X, Y, w, d, 1, z0, t, st, 3, 0.5));
    const zl = z0 + t, half = (win - g) / 2;
    const legs = (lx) => { o.push(box(lx, Y, leg, d, 0.6, zl, half, st, 2)); o.push(box(lx + 0.5, Y + 0.5, leg - 1, d - 1, 0.5, zl + half, g, { tone: "faint", crease: "none" }, 2)); o.push(box(lx, Y, leg, d, 0.6, zl + half + g, half, st, 2)); };
    legs(X);
    o.push(S(k.cylinder(x, y, r + 1.4, zl, 1.4, P, 40), { tone: "mid" }));
    const n = 9, zc = zl + 1.4, hc = win - 2.8;
    const wind = (z, h, m, cls) => { let turns = ""; for (let i = 1; i < m; i++) turns += k.sideArc(x, y, r, z + (h * i) / m, P, 28); o.push(S(k.cylinder(x, y, r, z, h, P, 40), { tone: "mid", className: cls, inner: `<path class="turns" d="${turns}"/>` })); };
    if (split) { const h1 = hc * 0.54, m = Math.max(2, Math.min(7, Math.round(12 / split))); wind(zc, h1, 9, "winding"); o.push(S(k.cylinder(x, y, r + 0.7, zc + h1, 1.2, P, 40), { tone: "mid" })); wind(zc + h1 + 1.2, hc - h1 - 1.2, m, "winding second"); }
    else wind(zc, hc, n, "winding");
    o.push(S(k.cylinder(x, y, r + 1.4, zc + hc, 1.4, P, 40), { tone: "mid" }));
    legs(X + w - leg);
    o.push(box(X, Y, w, d, 1, zl + win, t, st, 3, 0.6));
    const cz = zl + win + t;
    o.push(box(x - 2.6 * s, Y - 0.4, 5.2 * s, d + 0.8, 0.4, cz, 0.9, { tone: "mid" }, 2)); // spring clip strap
    return o.join("");
  }
  // Powder-core toroid lying on a base. The number of wires follows the turns, up to what can be drawn.
  function toroid(x, y, N, { lit = false, k: e = 1 } = {}) {
    const o = [], R = 22 * e, ri = 11 * e, z = 2.4, h = 15 * e, wires = Math.max(10, Math.min(64, Math.round(N * 0.6))), top = z + h;
    o.push(box(x - 25 * e, y - 25 * e, 50 * e, 50 * e, 4, 0, z, { tone: "mid" }, 4, 0.4));
    const f = (a, q) => [x + q * Math.cos(a), y + q * Math.sin(a)], az = (P.azimuth * Math.PI) / 180;
    let side = "", over = ""; for (let i = 0; i < wires; i++) { const a = (i / wires) * 2 * Math.PI + 0.02, [x1, y1] = f(a, R), [x0, y0] = f(a, ri); over += k.lineOnTop([x0, y0], [x1, y1], top, P); if (Math.cos(a - az) > 0.02) side += k.segment([x1, y1, z], [x1, y1, top], P); }
    o.push(S(k.cylinder(x, y, R, z, h, P, 60, 0), { tone: lit ? "hi" : "mid", lit, className: "ferrite", inner: `<path class="wires" d="${side}"/>` }));
    o.push(`<path class="wires" d="${over}"/><path class="hole" d="${k.ring(x, y, ri, top, P, 40)}"/>`);
    return o.join("");
  }
  function can(x, y, r, h, { lit = false } = {}) {
    const o = [];
    o.push(L(k.ring(x, y, r + 1.6, 0, P, 40), { tone: "lo" }));
    o.push(S(k.cylinder(x, y, r, 0, 1.2, P, 40), { tone: "mid" }));
    o.push(S(k.cylinder(x, y, r - 0.7, 1.2, 1.4, P, 40), { tone: "mid", crease: "none" }));
    const seam = L(k.sideArc(x, y, r, h - 2.2, P, 32), { tone: "faint" }) + L(k.sideArc(x, y, r, 4.6, P, 32), { tone: "faint" });
    o.push(S(k.cylinder(x, y, r, 2.6, h - 2.6, P, 44, 0.6), { tone: lit ? "hi" : "mid", lit, inner: seam, className: "sleeve" }));
    const q = r * 0.78, e = q * Math.SQRT1_2;
    o.push(`<path class="alu" d="${k.ring(x, y, q, h, P, 32)}"/>`);
    o.push(L(k.ring(x, y, q, h, P, 32) + k.lineOnTop([x - e, y - e], [x + e, y + e], h, P) + k.lineOnTop([x - e, y + e], [x + e, y - e], h, P), { tone: "mid" }));
    return o.join("");
  }
  function load(x, y) {
    const o = [];
    for (const yy of [y - 15, y + 13]) o.push(box(x - 5, yy, 10, 2, 0.4, 0, 5, { tone: "mid" }, 2));
    o.push(box(x - 6.5, y - 19, 13, 38, 0.8, 4.4, 13, { tone: "mid", crease: "lo", className: "cement", inner: L(k.sideSeam({ x: x - 6.5, y: y - 19, w: 13, d: 38, r: 0.8 }, 14.6, P, 2), { tone: "faint" }) }, 2, 0.7));
    o.push(L(k.planOutline({ x: x - 4.2, y: y - 16.5, w: 8.4, d: 33, r: 1 }, 17.4, P, 3), { tone: "lo" }));
    return o.join("");
  }
  function terminal(y, x = TERM) {
    const o = [];
    o.push(box(x - 9, y - 9, 18, 18, 0.8, 0, 11, { tone: "mid" }, 2, 0.4));
    o.push(box(x - 9, y - 6.5, 13, 13, 0.6, 11, 3.6, { tone: "mid" }, 2, 0.4));
    o.push(S(k.cylinder(x - 2.5, y, 4.2, 14.6, 0.8, P, 28), { tone: "hi" }));
    o.push(L(k.lineOnTop([x - 6.7, y], [x + 1.7, y], 15.4, P), { tone: "hi" }));
    return o.join("");
  }
  // Controller: an 8-pin chip with its small parts, a gate trace to Q1 and a sense trace from the output.
  function control(gateX, gateY, fly) {
    const o = [], cx = -57, cy = 10;
    const tr = (pts) => L(k.onTop(pts, 0, P), { tone: "lo" });
    o.push(tr([[cx + 11.4, cy - 2], [cx + 16, cy - 2], [cx + 16, gateY + 3], [gateX - 6, gateY + 3]]));
    if (fly === "sn") o.push(D([[gateX - 6, gateY + 3, 0]].map(at), { size: 1.2, tone: "hi" }));
    else if (fly) { o.push(tr([[cx - 3, cy + 7.5], [cx - 3, 31], [-3, 31]]), tr([[10, 31], [84, 31], [84, 20]])); }
    else o.push(tr([[cx + 11.4, cy + 1.8], [cx + 24, cy + 1.8], [cx + 24, 32], [84, 32], [84, 20]]));
    if (fly !== "sn") o.push(D([[gateX - 6, gateY + 3, 0], [84, 20, 0]].map(at), { size: 1.2, tone: "hi" }));
    if (fly === true) o.push(box(-4, 27, 15, 8, 0.5, 0.6, 4, { tone: "hi", className: "epoxy" }, 2, 0.4));
    for (const s of [-1, 1]) for (let i = 0; i < 4; i++) o.push(box(cx + (s < 0 ? -12 : 7.6), cy - 6.6 + i * 3.8, 4.4, 1.7, 0.2, 0, 0.9, { tone: "mid", crease: "none" }, 1));
    o.push(box(cx - 8, cy - 8, 16, 16, 0.6, 0.6, 4.6, { tone: "hi", className: "epoxy" }, 2, 0.5));
    o.push(L(k.ring(cx - 5, cy - 5, 1.2, 5.2, P, 14), { tone: "lo" }));
    const smd = (x, y, along) => { const [w, d] = along ? [7, 3.6] : [3.6, 7]; const e = along ? [[x, y, 1.6, d], [x + w - 1.6, y, 1.6, d]] : [[x, y, w, 1.6], [x, y + d - 1.6, w, 1.6]]; o.push(box(...e[0], 0.2, 0, 2, { tone: "mid", crease: "none" }, 1)); o.push(along ? box(x + 1.6, y, w - 3.2, d, 0.1, 0, 1.8, { tone: "mid" }, 1) : box(x, y + 1.6, w, d - 3.2, 0.1, 0, 1.8, { tone: "mid" }, 1)); o.push(box(...e[1], 0.2, 0, 2, { tone: "mid", crease: "none" }, 1)); };
    smd(-84, 2, true); smd(-84, 9, true); smd(-84, 16, true); if (!fly) { smd(-62, 24, true); smd(-50, 24, true); smd(-29, 22, false); }
    return o.join("");
  }
  function ruler() {
    const y = 66, t = k.topTicks(-108, -28, 4, 5, y, 0, [2, 4], P);
    return L(k.lineOnTop([-108, y], [-28, y], 0, P), { tone: "mid" }) + L(t.minor, { tone: "lo" }) + L(t.major, { tone: "mid" });
  }

  // Chapter 7 benches that are not power stages.
  function dial(x, y, share, hot) {
    const o = [], R = 21, z = 5, top = z + 9, a = (-0.75 + 1.5 * Math.min(1, share)) * Math.PI, pt = (r, q) => [x + Math.sin(a + q) * r, y - Math.cos(a + q) * r];
    o.push(S(k.cylinder(x, y, 13, 0, z, P, 32), { tone: "mid" })); o.push(S(k.cylinder(x, y, R, z, 9, P, 56, 0.7), { tone: "hi", crease: "lo", inner: L(k.sideArc(x, y, R, top - 3, P, 40), { tone: "faint" }) }));
    o.push(L(k.ring(x, y, R - 2.2, top, P, 56), { tone: "lo" })); const t = k.radialTicks(x, y, R - 3, 31, 5, top, [1.6, 3.4], P, -0.75 * Math.PI, 1.5 * Math.PI * 31 / 30); o.push(L(t.minor, { tone: "lo" }), L(t.major, { tone: "mid" }));
    o.push(`<path class="needle${hot ? " hot" : ""}" d="${k.lineOnTop(pt(4, Math.PI), pt(R - 5, 0), top, P)}"/>`, D([at([x, y, top])], { size: 1.6, tone: "hi" }));
    return o.join("");
  }
  function coreScene(size) {
    const s = size.L, X = -8, Y = -12, r = 9.4 * s, dx = 74, dy = 12;
    const lead = (y) => cu(TERM - 6, y - 6.5, X - 19 * s - TERM + 10, 13), out = (y) => cu(X + 19 * s - 4, y - 6.5, RL + 11 - X - 19 * s, 13);
    return { under: base() + lead(TOP) + lead(GND) + out(TOP) + out(GND) + cu(RL - 4.5, TOP + 6.5, 9, 23) + cu(RL - 4.5, 18, 9, GND - 24.5) + ruler(), over: [silk(TERM + 7, 65, "In", 10), silk(X, 65, "T1", 11), silk(dx, 65, "Rise", 10), silk(RL - 3, 65, "Load", 10), terminal(TOP), L(k.onTop([[X, Y + 6], [X, dy - 2], [dx - 13, dy - 2]], 0, P), { tone: "mid" }) + L(k.onTop([[X + 3, Y + 6], [X + 3, dy + 1], [dx - 13, dy + 1]], 0, P), { tone: "mid" }), `<g class="part" data-p="L">${choke(X, Y, s, { lit: true, split: 3 })}</g>`, dial(dx, dy, size.rise / 250, size.rise > 75), load(RL, 5), terminal(GND)].join("") };
  }
  // A winding cut open: the far half of the core, then each foil layer standing on edge with its cut face toward you.
  const STRIPS = 14;
  function layerScene({ p, h, d }) {
    const o = [], ins = Math.max(4, 0.35 * h), room = 196, sc = Math.min(room / (p * h + (p + 1) * ins), 5), z0 = 11, z1 = 56, y0 = -46, y1 = 26, X0 = -100;
    const quad = (pts, cls, extra = "") => `<path class="${cls}" ${extra} d="M${pts.map((q) => at(q).map((v) => v.toFixed(1)).join(" ")).join("L")}Z"/>`;
    o.push(box(-134, y0 - 6, 268, y1 - y0 + 12, 1.5, 0, z0, { tone: "mid", className: "ferrite" }, 3, 0.6)); o.push(box(-134, y0 - 6, 30, y1 - y0 + 12, 1.5, z0, z1 - z0 + 4, { tone: "mid", className: "ferrite" }, 3, 0.6));
    let x = X0 + ins * sc;
    for (let m = 1; m <= p; m++) {
      const w = h * sc; o.push(box(x, y0, w, y1 - y0, 0.2, z0, z1 - z0, { tone: "mid", className: "foil" }, 1));
      for (let q = 0; q < STRIPS; q++) { const a = x + (w * q) / STRIPS, b = x + (w * (q + 1)) / STRIPS; o.push(quad([[a, y1, z0], [b, y1, z0], [b, y1, z1], [a, y1, z1]], "jq"), quad([[a, y0, z1], [b, y0, z1], [b, y1, z1], [a, y1, z1]], "jq")); }
      o.push(quad([[x + w, y0, z0], [x + w, y1, z0], [x + w, y1, z1], [x + w, y0, z1]], "jf"));
      o.push(`<path class="foiledge" d="M${[[x, y1, z0], [x + w, y1, z0], [x + w, y1, z1], [x, y1, z1], [x, y1, z0]].map((q) => at(q).map((v) => v.toFixed(1)).join(" ")).join("L")}"/>`);
      x += w + ins * sc;
    }
    o.push(box(104, y0 - 6, 30, y1 - y0 + 12, 1.5, z0, z1 - z0 + 4, { tone: "mid", className: "ferrite" }, 3, 0.6));
    const dl = Math.min(d * sc, 190); o.push(`<path class="skinbar" d="${k.lineOnTop([X0, 46], [X0 + dl, 46], 0, P)}${k.lineOnTop([X0, 41], [X0, 51], 0, P)}${k.lineOnTop([X0 + dl, 41], [X0 + dl, 51], 0, P)}"/>`, silk(X0 + 4, 64, size_txt, 10, "start"));
    return { under: base(), over: o.join("") };
  }
  let size_txt = "One skin depth";
  // Chapter 11: the primary side of a forward converter, with room for a snubber beside Q1.
  const SQ = 2, SC = 54, SR = 94, VB = -68, TX = -36;
  function film(x, y, c, lit) {
    const w = 11 * c, d = 27 * c, h = 19 * c, o = [L(k.planOutline({ x: x - w / 2 - 1.6, y: y - d / 2 - 1.6, w: w + 3.2, d: d + 3.2, r: 1.5 }, 0, P, 3), { tone: "lo" })];
    for (const s of [-1, 1]) o.push(box(x - 0.7, y + s * d * 0.33 - 0.7, 1.4, 1.4, 0.2, 0, 1.6, { tone: "mid", crease: "none" }, 1));
    o.push(box(x - w / 2, y - d / 2, w, d, 1.6, 1.6, h, { tone: lit ? "hi" : "mid", lit, inner: L(k.sideSeam({ x: x - w / 2, y: y - d / 2, w, d, r: 1.6 }, 1.6 + h * 0.8, P, 3), { tone: "faint" }) }, 3, 0.8));
    return o.join("");
  }
  function smallDiode(x, y, along) {
    const [w, d] = along ? [13, 7.5] : [7.5, 13], o = [];
    for (const s of [-1, 1]) o.push(along ? box(x + s * 7.6 - 1.4, y - 2, 2.8, 4, 0.3, 0, 1.4, { tone: "mid", crease: "none" }, 1) : box(x - 2, y + s * 7.6 - 1.4, 4, 2.8, 0.3, 0, 1.4, { tone: "mid", crease: "none" }, 1));
    o.push(box(x - w / 2, y - d / 2, w, d, 0.5, 0.5, 5, { tone: "hi", crease: "lo", className: "epoxy" }, 2, 0.4));
    o.push(L(along ? k.lineOnTop([x + 3.6, y - d / 2 + 0.6], [x + 3.6, y + d / 2 - 0.6], 5.5, P) : k.lineOnTop([x - w / 2 + 0.6, y + 3.6], [x + w / 2 - 0.6, y + 3.6], 5.5, P), { tone: "hi" }));
    return o.join("");
  }
  function hotResistor(x, y, s, heat) {
    const w = 11.5 * s, d = 29 * s, o = [];
    for (const q of [-1, 1]) o.push(box(x - w * 0.36, y + q * d * 0.38 - 1, w * 0.72, 2, 0.4, 0, 4.2, { tone: "mid" }, 2));
    o.push(box(x - w / 2, y - d / 2, w, d, 0.8, 4, 11 * s, { tone: "mid", crease: "lo", className: "cement", inner: L(k.sideSeam({ x: x - w / 2, y: y - d / 2, w, d, r: 0.8 }, 4 + 8.5 * s, P, 2), { tone: "faint" }) }, 2, 0.7));
    return `<g class="glow" style="--h:${Math.round(100 * Math.min(1, heat))}%">${o.join("")}</g>`;
  }
  // A fluorescent tube lying on two holders, along x or y. Only the facets that face the reader are drawn.
  function lampTube(x, y, s, { len = 80, along = "y", on = true } = {}) {
    const r = 6.2 * s, zc = 5 + r, ax = along === "x", p3 = (u, th, q = r) => { const c = q * Math.cos(th), z = zc + q * Math.sin(th); return ax ? [x + u, y + c, z] : [x + c, y + u, z]; }, pt = (u, th, q) => at(p3(u, th, q)).map((v) => v.toFixed(1)).join(" "), N = 28, h = len / 2, o = [];
    const turn = (a, b) => { const [A, B, C] = [at(p3(-h, a)), at(p3(h, a)), at(p3(-h, b))]; return (B[0] - A[0]) * (C[1] - A[1]) - (B[1] - A[1]) * (C[0] - A[0]); }, up = Math.sign(turn(1.5, 1.6));
    for (const q of [-1, 1]) { const [cx, cy] = ax ? [x + q * (h - 4), y] : [x, y + q * (h - 4)]; o.push(box(cx - (ax ? 3 : 5), cy - (ax ? 5 : 3), ax ? 6 : 10, ax ? 10 : 6, 0.6, 0, 6, { tone: "mid", crease: "lo" }, 2, 0.4)); }
    const bands = [[-h, -h + 7, "cap"], [-h + 7, h - 7, "glass"], [h - 7, h, "cap"]], face = [];
    for (const [a, b, c] of bands) for (let i = 0; i < N; i++) { const t0 = (2 * Math.PI * i) / N, t1 = (2 * Math.PI * (i + 1)) / N; if (Math.sign(turn(t0, t1)) !== up) continue; const lum = Math.max(0, Math.min(3, Math.round(1.5 + 1.6 * Math.sin((t0 + t1) / 2 + 0.35)))); face.push(`<path class="tube ${c} t${lum}" d="M${pt(a, t0)}L${pt(b, t0)}L${pt(b, t1)}L${pt(a, t1)}Z"/>`); }
    const ring = Array.from({ length: N + 1 }, (_, i) => pt(h, (2 * Math.PI * i) / N)).join("L"), pin = [0.4, 0.4 + Math.PI].map((t) => { const [px, py] = at(p3(h, t, r * 0.42)); return `<circle class="hole" cx="${px.toFixed(1)}" cy="${py.toFixed(1)}" r="1.1"/>`; }).join("");
    const edge = []; for (let i = 0; i < N * 4; i++) { const w = (2 * Math.PI) / (N * 4), t = w * i; if (Math.sign(turn(t - w, t)) !== Math.sign(turn(t, t + w))) edge.push(`M${pt(-h, t)}L${pt(h, t)}`); }
    return `<g class="lamp${on ? " on" : ""}">${o.join("")}${face.join("")}<path class="tube cap t1" d="M${ring}Z"/>${pin}${L(edge.join("") + `M${ring}Z`, { tone: "mid" })}</g>`;
  }
  const drum = (x, y, s) => S(k.cylinder(x, y, 9.5 * s, 0, 2, P, 40), { tone: "mid", className: "ferrite" }) + S(k.cylinder(x, y, 7.4 * s, 2, 9 * s, P, 40), { tone: "mid", className: "winding", inner: `<path class="turns" d="${[1, 2, 3, 4, 5].map((i) => k.sideArc(x, y, 7.4 * s, 2 + (9 * s * i) / 6, P, 28)).join("")}"/>` }) + S(k.cylinder(x, y, 9.5 * s, 2 + 9 * s, 2, P, 40), { tone: "hi", className: "ferrite" });
  const pads = (list) => L(list.map(([x, y, w, d]) => k.planOutline({ x: x - w / 2, y: y - d / 2, w, d, r: 1.5 }, 0, P, 3)).join(""), { tone: "mid" });
  function snubScene(cfg, z) {
    const b = 6.5, L0 = TERM - 6, ll = cfg.snub === "lossless", cl = cfg.snub === "clamp", none = cfg.snub === "none", end = cl ? 118 : SC + 6;
    const cop = [cu(L0, TOP - b, TX - 9 - L0, b * 2), cu(TX + 9, TOP - b, end - TX - 9, b * 2), cu(L0, GND - b, 106 - L0, b * 2), cu(IN - 4.5, TOP + b, 9, 23), cu(IN - 4.5, 18, 9, GND - b - 18), cu(SQ - 4.5, TOP + b, 9, 23), cu(SQ - 4.5, 18, 9, GND - b - 18), cu(TX - 5, -56, 60, 8),
      cu(SC - 4.5, TOP + b, 9, 9), cu(SC - 4.5, 0, (ll ? 124 : SR + 5) - SC + 4.5, 9), ...(ll ? [] : [cu(SC - 4.5, 34, 9, GND - b - 34)]), cu(SR - 4.5, 9, 9, 6), cu(SR - 4.5, 36, 9, GND - b - 36)];
    if (ll || cl) cop.push(cu(-122, VB, 9, TOP - b - VB), cu(-122, VB - 4, 246, 8)); if (ll) cop.push(cu(115, VB + 4, 9, 4 - VB - 4)); if (cl) cop.push(cu(109, VB + 4, 9, 9), cu(109, TOP - b - 5, 9, 5));
    const cc = Math.max(0.6, Math.min(1.5, Math.cbrt((z.C || 1.4e-9) / 1.4e-9))), ch = 1.6 + 19 * cc, over = [silk(TERM + 7, 65, "In", 10), silk(IN, 36, "Cin", 9), silk(-64, 37, "PWM", 8), silk(-64, -17, "T1", 10), silk(SQ, 65, "Q1", 11), silk(50, -55, "Out", 9)];
    if (none) over.push(silk(SC + 20, 65, STR_.none, 10)); else over.push(silk(SC, 65, ll ? "" : "D1", 11), silk(76, -27, "C1", 10), silk(SR, 65, ll ? "L1" : "R1", 11)); if (ll) over.push(silk(108, 24, "D1", 9), silk(SR - 14, 17, "D2", 8)); if (cl) over.push(silk(134, -40, "Tc", 10));
    over.push(terminal(TOP));
    if (cl) over.push(part("Tc", z.on ? choke(113, -51, 0.52, { split: 1, lit: cfg.lit === "Tc" }) : pads([[113, -51, 22, 13]])));
    over.push(box(20, -59, 16, 13, 0.8, 0, 10, { tone: "mid" }, 2, 0.4) + S(k.cylinder(24.5, -52.5, 2.6, 10, 0.8, P, 20), { tone: "hi" }) + S(k.cylinder(31.5, -52.5, 2.6, 10, 0.8, P, 20), { tone: "hi" }));
    over.push(part("L", choke(TX, TOP, 0.92, { split: 3 })), part("Cin", can(IN, 4, 9.5, 28)));
    if (none) over.push(pads([[SC, -14, 13, 29], [SC, 24, 9, 17], [SR, 25, 13, 30]]));
    else over.push(part("C1", film(SC, -13, cc, cfg.lit === "C1")), ll ? part("D1", smallDiode(109, 4.5, true)) : part("D1", smallDiode(SC, 21, false)), ll ? smallDiode(SR, 15, false) + part("L1", drum(SR, 33, z.ls)) : part("R1", hotResistor(SR, 25, z.rs, z.heat)));
    over.push(part("Ctl", control(SQ, 14, "sn")), part("Q1", sinkPart(SQ, 14, z.Q1, { lit: cfg.lit === "Q1" })), terminal(GND));
    return { under: base() + cop.join("") + ruler(), over: over.join("") };
  }
  const STR_ = { none: "Snubber" };
  // Chapter 12: a forward converter along the back, its control circuit along the front, and a phase meter.
  const LX = { Q1: -122, T1: -74, D1: -27, L: 24, Co: 76, Load: 122 }, LY = -42, CY = 30;
  const chip = (x, y, w = 16, d = 16) => { const o = []; for (const q of [-1, 1]) for (let i = 0; i < 4; i++) o.push(box(x + (q < 0 ? -w / 2 - 4 : w / 2 - 0.4), y - 6.6 + i * 3.8, 4.4, 1.7, 0.2, 0, 0.9, { tone: "mid", crease: "none" }, 1)); o.push(box(x - w / 2, y - d / 2, w, d, 0.6, 0.6, 4.6, { tone: "hi", className: "epoxy" }, 2, 0.5), L(k.ring(x - w / 2 + 3, y - d / 2 + 3, 1.2, 5.2, P, 14), { tone: "lo" })); return o.join(""); };
  const chipR = (x, y, lit) => [box(x - 6, y - 3.5, 12, 7, 0.3, 0, 2.6, { tone: lit ? "hi" : "mid", lit, className: "epoxy" }, 1), ...[-1, 1].map((q) => box(x + (q < 0 ? -6 : 3.6), y - 3.5, 2.4, 7, 0.2, 0, 3, { tone: "hi", crease: "none" }, 1))].join("");
  const chipC = (x, y, s) => [box(x - 5.5 * s, y - 4 * s, 11 * s, 8 * s, 0.4, 0, 6 * s, { tone: "mid", className: "winding ceramic" }, 1), ...[-1, 1].map((q) => box(x + (q < 0 ? -5.5 : 3.3) * s, y - 4 * s, 2.2 * s, 8 * s, 0.2, 0, 6.3 * s, { tone: "hi", crease: "none" }, 1))].join("");
  const SX_ = -92, NET = { R2: [-35, 12], C1: [3, 12], C2: [-14, 38], R3: [31, 12], C3: [61, 12], R1: [46, 38] };
  function loopScene(cfg, z) {
    const b = 5.5, sine = cfg.loop === "sine", fly = cfg.loop === "fly", t3 = cfg.loop === "t3", o = [], cop = [cu(-139, LY - b, 274, b * 2), cu(-139, -8 - b, 274, b * 2), ...[sine ? SX_ : LX.Q1, ...(sine ? [] : [LX.D1]), LX.Co, LX.Load].map((x) => cu(x - 4.5, LY + b, 9, 24))];
    const wire = (pts) => L(k.onTop(pts, 0, P), { tone: "mid" });
    const lab = -17, over = [sine ? silk(SX_ + 34, lab, "Test signal", 9) : silk(LX.Q1 + 14, lab, "Q1", 9) + silk(LX.T1, lab, "T1", 9) + silk(LX.D1 + 15, lab, "D1", 9), silk(LX.L, lab, fly ? "" : "Lo", 9), silk(LX.Co - 14, lab, "Co", 9), silk(LX.Load - 20, lab, "Load", 9), sine ? ruler() : ""];
    if (!sine) {
      over.push(wire([[80, -8], [80, 38], [52, 38]]), wire([[40, 38], [18, 38], [18, 12], [9, 12]]), wire([[-29, 12], [-3, 12]]), wire([[-41, 12], [-45, 12], [-45, 38], [-19, 38]]), wire([[-9, 38], [18, 38]]), wire([[-45, 30], [-50, 30]]), wire([[-72, 30], [-95, 30]]), wire([[-117, 30], [-128, 30], [-128, -30]]));
      if (t3) over.push(wire([[18, 12], [25, 12]]), wire([[37, 12], [55, 12]]), wire([[67, 12], [80, 12]]));
      over.push(silk(-108, 58, "PWM", 9), silk(-61, 58, "~", 9).replace("~", `<tspan class="val">Error amp</tspan><tspan class="tiny">EA</tspan>`));
      const v = z.txt || {}; for (const n of ["R2", "C1", "C2", "R1", ...(t3 ? ["R3", "C3"] : [])]) { const [x, y] = NET[n]; over.push(silk(x, y + 13.5, `${n}~`, 6.6).replace("~", `<tspan class="val"> ${v[n] || ""}</tspan>`)); }
    }
    over.push(silk(110, 69, sine ? "Phase lag" : "Phase margin", 9));
    over.push(sine ? "" : part("Q1", sinkPart(LX.Q1, LY + 1, 26)), sine ? part("D1", dial0(SX_, LY)) : part(fly ? "L" : "T1", choke(LX.T1, LY, 0.66, { split: 3 })));
    if (!sine) over.push(part("D1", sinkPart(LX.D1, LY + 1, 24, { leads: 2 })));
    if (!fly) over.push(part("L", choke(LX.L, LY, z.L, {}))); else over.push(L(k.lineOnTop([LX.D1 + 20, LY], [LX.Co - 14, LY], 0, P), { tone: "lo" }));
    over.push(part("Co", can(LX.Co, LY + 2, 9.6 * z.C, 27 * z.C, { lit: true })), part("Load", load(LX.Load, LY + 4)));
    if (!sine) {
      over.push(part("Ctl", chip(-106, CY)), part("EA", chip(-61, CY)));
      const put = (n, f) => over.push(part(n, f)); put("R2", chipR(...NET.R2)); put("C1", chipC(...NET.C1, 1)); if (t3) { put("R3", chipR(...NET.R3)); put("C3", chipC(...NET.C3, 1.05)); } put("C2", chipC(...NET.C2, 0.8)); put("R1", chipR(...NET.R1));
    }
    over.push(dial(114, 38, z.dial, z.bad));
    return { under: base() + cop.join(""), over: over.join("") };
  }
  // Chapter 2: primary side at the left, secondary at the right. Q1 and Q2 stand on either side of the transformer.
  const PX = { In: -138, Q1: -104, T1: -62, Q2: -20, D1: 24, L: 64, Co: 104, Load: 134 }, BY = -40, VB2 = -69, RET = -4, OUT = 46, T2Y = 28;
  const via = (pts) => L(k.onTop(pts, 0, P), { tone: "lo" }) + D([pts[0], pts.at(-1)].map((q) => at([...q, 0])), { size: 1.3, tone: "hi" });
  function pwScene(cfg, z) {
    const kind = cfg.pw, feed = kind === "feed", push = kind === "push" || kind === "slave", slave = kind === "slave", pair = kind === "pair", two = kind === "double", q2 = kind !== "one", b = 5.5, o = [], over = [];
    // Primary copper: supply along the back, return in front of the transistors.
    const cop = [cu(PX.In - 8, VB2 - b, (two ? PX.Q1 : PX.T1) - PX.In + 13, b * 2), cu(PX.In - 8, RET - b, (q2 ? PX.Q2 : PX.Q1) - PX.In + 17, b * 2), cu(PX.In - 4.5, VB2 + b, 9, 60)];
    cop.push(cu(PX.Q1 + 1, BY + 1, PX.T1 - PX.Q1 - 8, 8)); if (!two) cop.push(cu(PX.Q1 - 7, BY + 3, 9, RET - BY - 8)); if (q2 && !pair) cop.push(cu(PX.T1 + 7, BY + 1, PX.Q2 - PX.T1 - 8, 8)); if (q2) cop.push(cu(PX.Q2 - 1, BY + 3, 9, RET - BY - 8));
    // Secondary copper: rail along the back, return along the front.
    const x0 = PX.D1 - 5; cop.push(cu(x0, BY - b, PX.Load + 12 - x0, b * 2), cu(x0, OUT - b, PX.Load + 12 - x0, b * 2), ...[PX.Co, PX.Load].flatMap((x) => [cu(x - 4.5, BY + b, 9, 30), cu(x - 4.5, 16, 9, OUT - b - 16)]));
    if (!slave) cop.push(cu(PX.D1 - 4.5, BY + b, 9, 30)); if (!push && !pair && !feed) cop.push(cu(PX.D1 - 4.5, 16, 9, OUT - b - 16)); if (pair || feed) cop.push(cu(PX.L - 4.5, BY + b, 9, 30), cu(PX.L - 4.5, 16, 9, OUT - b - 16));
    o.push(via([[PX.T1 + 6, -54], [PX.T1 + 6, -64], [PX.D1 - 12, -64], [PX.D1 - 12, -46]]));                                 // secondary, on an inner layer behind Q2
    if (feed) o.push(via([[PX.In + 6, -58], [PX.In + 26, 14], [-34, 22]]), via([[-28, 26], [-44, -6], [PX.T1, -26]]));
    if ((push && !slave) || feed) o.push(via([[PX.T1 + 12, -30], [PX.T1 + 12, 16], [PX.D1 - 12, 16]]));
    if (!slave) o.push(via([[-40, 58], [0, 58], [0, OUT], [x0, OUT]]));
    if (two) o.push(via([[-84, -26], [-84, RET]]), via([[-41, -26], [-41, -62], [PX.T1 - 6, -62]]));
    o.push(via([[-60, 26], [-86, 26], [PX.Q1 + 5, 8], [PX.Q1 + 5, -34]])); if (q2) o.push(via([[-46, 28], [-30, 28], [PX.Q2 - 6, 8], [PX.Q2 - 6, -34]]));
    const sl = (x, y, t, n = 9) => over.push(silk(x, y, t, n));
    sl(PX.In + 12, 13, "In", 9); sl(PX.Q1 + 6, 13, "Q1", 10); sl(PX.T1, -14, pair ? "" : "T1", 10); if (q2) sl(slave || pair ? PX.Q2 + 18 : PX.Q2 + 12, slave || pair ? 9 : 13, "Q2", slave || pair ? 8 : 10); sl(-64, 57, "PWM", 8); if (!feed) sl(PX.L + 28, -58, "Lo", 10); if (feed) sl(PX.L, 64, "D3", 10), sl(-20, 66, "T2", 10); sl(PX.Co - 6, 64, "Co", 10); sl(PX.Load - 2, 64, "Load", 9);
    sl(PX.D1 + 22, -20, slave || pair ? "" : "D1", 9); if (!slave) sl(PX.D1, 64, pair || push ? "D2" : "D2", 10); if (pair) { sl(PX.L, 64, "D3", 10); sl(-20, 66, "T2", 10); } if (slave) sl(PX.D1 + 20, -20, "D1, D2", 8);
    over.push(terminal(VB2 + 1, PX.In));
    over.push(part("Cin", can(PX.In, -36, 9, 26)));
    over.push(part("Q1", sinkPart(PX.Q1, BY, z.Q1, { lit: cfg.lit === "Q1" })), part("T1", choke(PX.T1, BY - 2, z.T * (pair ? 0.8 : 1), { split: 3, lit: cfg.lit === "T1" })));
    if (q2) over.push(part("Q2", sinkPart(PX.Q2, BY, z.Q2 ?? z.Q1, { lit: cfg.lit === "Q1" })));
    over.push(slave ? part("D2", part("D1", sinkPart(PX.D1, BY, z.D1, { leads: 3, w: 32 }))) : part("D1", sinkPart(PX.D1, BY, z.D1, { leads: 2, w: 32 })), feed ? "" : part("L", choke(PX.L, BY, z.L, { lit: cfg.lit === "L" })));
    if (kind === "one") over.push(part("Da", smallDiode(-82, -14, false))), sl(-77, 13, "D3", 8);
    if (two) over.push(part("Da", smallDiode(-84, -15, false)), part("Db", smallDiode(-41, -15, false))), sl(-77, 13, "D3", 8), sl(-39, 13, "D4", 8);
    if (pair) over.push(part("Da", smallDiode(-82, -14, false)), part("Db", smallDiode(-41, -15, false))), sl(-77, 13, "D4", 8), sl(-50, 9, "D5", 8);
    over.push(terminal(RET, PX.In), part("Ctl", chip(-64, 32) + chipR(-88, 40) + chipC(-88, 54, 0.8) + chipR(-108, 40)));
    if (pair || feed) over.push(part("T2", choke(-18, T2Y + 6, 0.8 * z.T, { split: 3 })));
    if (!slave) over.push(part("D2", sinkPart(PX.D1, 12, z.D1, { leads: 2, w: 32 })));
    if (pair || feed) over.push(part("D3", sinkPart(PX.L, 12, z.D1, { leads: 2, w: 32 })));
    if (slave) {
      const Y = 22; cop.push(cu(-12, Y - 4, 92, 8), cu(-12, 52, 92, 8), ...[42, 72].map((x) => cu(x - 4, Y + 4, 8, 28))); o.push(via([[PX.T1 + 12, -30], [PX.T1 + 12, 46], [-14, 46], [-14, Y]]));
      sl(-24, 47, "D3, D4", 7); sl(18, 47, "Ls", 8); sl(28, 71, "Cs", 8); sl(62, 71, "Load 2", 7);
      over.push(part("Ds", smallDiode(-14, Y, true)), part("Ls", drum(14, Y, 1.15)), part("Cs", can(42, Y + 12, 7, 20)), part("Lb", box(67.5, Y + 2, 9, 22, 0.8, 1, 9, { tone: "mid", crease: "lo", className: "cement" }, 2, 0.6)));
    }
    over.push(part("Co", can(PX.Co, 2, 10, 29)), part("Load", load(PX.Load, 4)));
    return { under: base() + cop.join("") + o.join(""), over: over.join("") };
  }
  // Chapter 3: a bridge on the same board. The two input capacitors replace Cin, and the primary hangs between the transistors.
  function hbScene(cfg, z) {
    const cf = cfg.pw === "cfed", full = cf || cfg.pw === "full", b = 5.5, MIDY = -21, o = [], over = [], sl = (x, y, t, n = 9) => over.push(silk(x, y, t, n)), x0 = PX.D1 - 5;
    const cop = [cu(PX.In - 8, VB2 - b, (full ? 7 : PX.Q1 - PX.In) + 13, b * 2), cu(PX.In - 8, RET - b, PX.Q2 - PX.In + 17, b * 2), cu(PX.In - 4.5, VB2 + b, 9, 60), cu(PX.Q1 - 1, BY + 1, PX.Q2 - PX.Q1 + 6, 8), cu(PX.Q2 - 1, BY + 9, 9, RET - BY - 14)];
    if (full) cop[0] = cu(PX.In - 8, VB2 - b, PX.Q1 - PX.In + 13, b * 2); cop.push(full ? cu(-46, MIDY - 4, 9, 9) : cu(PX.In - 4, MIDY - 4, PX.T1 - PX.In + 28, 8));
    cop.push(cu(x0, BY - b, PX.Load + 12 - x0, b * 2), cu(x0, OUT - b, PX.Load + 12 - x0, b * 2), ...[PX.Co, PX.Load].flatMap((x) => [cu(x - 4.5, BY + b, 9, 30), cu(x - 4.5, 16, 9, OUT - b - 16)]), cu(PX.D1 - 4.5, BY + b, 9, 30));
    o.push(via([[PX.T1 + 6, -54], [PX.T1 + 6, -64], [PX.D1 - 12, -64], [PX.D1 - 12, -46]]), via([[PX.T1 + 12, -48], [2, -48], [2, 16], [PX.D1 - 12, 16]]));
    if (full) cop.push(cu(-46, 42, 34, 8), cu(-112, 42, 66, 8)), o.push(via([[-41.5, MIDY + 5], [-41.5, 42]]), via([[PX.In - 6, VB2 + 6], [-149, 52], [-114, 52]]), via([[-14, 42], [-3, 30], [-3, RET + 4]]));
    else o.push(via([[-60, 26], [-86, 26], [PX.Q1 + 5, 8], [PX.Q1 + 5, -44]])), o.push(via([[-46, 28], [-30, 28], [PX.Q2 - 6, 8], [PX.Q2 - 6, -34]]), via([[-40, 58], [0, 58], [0, OUT], [x0, OUT]]));
    sl(PX.In + 12, 13, "In", 9); sl(PX.Q1 + (full ? 22 : 6), full ? 10 : 13, "Q1", 10); if (!full) sl(PX.T1 - 4, 13, "T1", 10); sl(PX.Q2 + (full ? 14 : 12), full ? 22 : 13, "Q2", full ? 8 : 10); if (!cf) sl(PX.L + 28, -58, "Lo", 10); sl(PX.Co - 6, 64, "Co", 10); sl(PX.Load - 2, 64, "Load", 9); sl(PX.D1 + 22, -20, "D1", 9); sl(PX.D1 + 2, 64, "D2", 10);
    if (full) sl(-108, 65, "Q3", 10), sl(-14, 65, "Q4", 10), sl(-64, 62, "PWM", 7); else sl(-64, 57, "PWM", 8);
    if (cf) sl(-112, -22, "Dz", 8); over.push(terminal(VB2 + 1, PX.In), cf ? part("L1", choke(PX.In, -38, 0.52)) : part("C1", can(PX.In, -48, 8.2, 24)), cf ? part("Dz", smallDiode(-112, -38, false)) : "", part("Q1", sinkPart(PX.Q1, BY, z.Q1, { lit: cfg.lit === "Q1" })), part("T1", choke(PX.T1, BY - 2, z.T, { split: 3 })), part("Q2", sinkPart(PX.Q2, BY, z.Q1, { lit: cfg.lit === "Q1" })), part("D1", sinkPart(PX.D1, BY, z.D1, { leads: 2, w: 32 })), cf ? "" : part("L", choke(PX.L, BY, z.L)));
    over.push(cf ? "" : part("C2", can(PX.In, -26, 8.2, 24)), cf ? "" : z.noCb ? pads([[-41, -13, 9, 20]]) : part("Cb", film(-41, -13, z.Cb ?? 0.7, cfg.lit === "Cb")), terminal(RET + 1, PX.In));
    if (full) over.push(part("Q3", sinkPart(-108, 40, z.Q1 * 0.8, { lit: cfg.lit === "Q1" })), part("Ctl", chip(-64, 28)), part("Q4", sinkPart(-18, 40, z.Q1 * 0.8, { lit: cfg.lit === "Q1" })));
    else over.push(part("Ctl", chip(-64, 32) + chipR(-88, 40) + chipC(-88, 54, 0.8) + chipR(-108, 40)));
    over.push(part("D2", sinkPart(PX.D1, 12, z.D1, { leads: 2, w: 32 })), part("Co", can(PX.Co, 2, 10, 29)), part("Load", load(PX.Load, 4)));
    return { under: base() + cop.join("") + o.join(""), over: over.join("") };
  }
  // The rectifier in front of a bridge: four diodes, the link S1 and two capacitors in series.
  const MX = { A: -4, P: -58, N: 50, D12: -82, D34: -40, S1: 8, C: 62, Load: 122 };
  function mainsScene(cfg, z) {
    const b = 5.5, over = [], sl = (x, y, t, n = 10) => over.push(silk(x, y, t, n)), M = MX;
    const cop = [cu(M.D12 - 6, M.P - b, 134 - M.D12, b * 2), cu(M.D12 - 6, M.N - b, 134 - M.D12, b * 2), cu(-145, M.A - b, 145 + M.D12 + 6, b * 2), cu(M.D34 - 6, M.A - b, M.S1 - 9 - M.D34, b * 2), cu(M.S1 + 9, M.A - b, M.C - M.S1 - 3, b * 2), ...[M.D12, M.D34, M.C, M.Load].flatMap((x) => [cu(x - 4.5, M.P + b, 9, M.A - M.P - 2 * b), cu(x - 4.5, M.A + b, 9, M.N - M.A - 2 * b)]), cu(M.Load - 4.5, M.A - b - 1, 9, 2 * b + 2)];
    const wire = via([[-128, 34], [-62, 34], [-62, M.A], [M.D34 - 4, M.A]]);
    sl(-122, -24, "Line", 9); sl(M.D12 + 20, -26, "D1"); sl(M.D34 + 20, -26, "D3"); sl(M.D12 + 18, 26, "D2"); sl(M.D34 + 18, 26, "D4"); sl(M.S1 + 2, 18, "S1"); sl(M.C - 38, -32, "C1"); sl(M.C + 26, 32, "C2"); sl(M.Load - 2, 68, "Bridge", 9);
    const big = (x, y) => box(x - 7, y - 11, 14, 22, 0.6, 1, 11, { tone: "hi", crease: "lo", className: "epoxy" }, 2, 0.5) + L(k.lineOnTop([x - 6, y - 6], [x + 6, y - 6], 12, P), { tone: "hi" });
    const rs = Math.cbrt((z.C || 4.7e-4) / 4.7e-4), can_ = (y) => can(M.C, y, Math.min(17, 12.5 * rs), Math.min(46, 32 * rs));
    over.push(part("D1", big(M.D12, -31)), part("D3", big(M.D34, -31)), part("C1", can_(-31)));
    over.push(part("Line", terminal(M.A - 1, -138) + terminal(34, -138)));
    const posts = [-1, 1].map((q) => S(k.cylinder(M.S1 + q * 9, M.A, 3.2, 0, 7, P, 20), { tone: "hi" })).join("");
    over.push(part("S1", posts + (z.open ? box(M.S1 + 6, M.A - 20, 5, 18, 0.5, 7, 2, { tone: "hi", lit: true }, 2) : box(M.S1 - 12, M.A - 2.5, 24, 5, 0.5, 7, 2, { tone: "hi", lit: true }, 2))));
    over.push(part("D2", big(M.D12, 23)), part("D4", big(M.D34, 23)), part("C2", can_(23)), part("Load", box(M.Load - 11, M.A - 26, 22, 52, 1.5, 0, 24, { tone: "mid", inner: L(k.sideSeam({ x: M.Load - 11, y: M.A - 26, w: 22, d: 52, r: 1.5 }, 19, P, 3), { tone: "faint" }) }, 3, 0.8) + L([-16, -8, 0, 8, 16].map((q) => k.lineOnTop([M.Load - 6, M.A + q], [M.Load + 6, M.A + q], 24, P)).join(""), { tone: "lo" })));
    return { under: base() + cop.join("") + wire, over: over.join("") };
  }
  // A signal source for the filter problem: a small case with a knob and a scale.
  function dial0(x, y) { const o = [box(x - 22, y - 13, 44, 26, 1.5, 0, 17, { tone: "mid", inner: "" }, 3, 0.8)], t = k.radialTicks(x - 7, y, 9, 21, 5, 17, [1.2, 2.4], P, -0.75 * Math.PI, 1.5 * Math.PI * 21 / 20); o.push(L(t.minor, { tone: "lo" }), L(t.major, { tone: "mid" }), S(k.cylinder(x - 7, y, 6, 17, 4.5, P, 32, 0.6), { tone: "hi" }), L(k.lineOnTop([x - 7, y], [x - 3, y - 3.6], 21.5, P), { tone: "lit" })); for (const q of [-7, 7]) o.push(S(k.cylinder(x + 14, y + q, 3, 17, 2.4, P, 20), { tone: "hi" })); return o.join(""); }
  // Current loops. Each is a list of floor points walked in the direction the current flows.
  const T0 = TERM + 4, path = {
    "in-s1-s2-load": [[T0, TOP], [RL, TOP], [RL, GND], [T0, GND]],
    "buck-off": [[MID, GND], [MID, TOP], [RL, TOP], [RL, GND], [MID, GND]],
    "in-mid": [[T0, TOP], [MID, TOP], [MID, GND], [T0, GND]],
    "co-load": [[CO, GND], [CO, TOP], [RL, TOP], [RL, GND], [CO, GND]],
    "co-load-neg": [[CO, TOP], [CO, GND], [RL, GND], [RL, TOP], [CO, TOP]],
    "fly-pri": [[T0, TOP], [-6.5, TOP], [-6.5, -8], [FQ, -8], [FQ, GND], [T0, GND]],
    "fly-sec": [[SEC - 0.5, GND], [SEC - 0.5, TOP], [RL, TOP], [RL, GND], [SEC - 0.5, GND]],
    "sn-src": [[T0, TOP], [SQ, TOP]], "sn-q": [[SQ, TOP], [SQ, GND], [T0, GND]], "sn-cap": [[SQ, TOP], [SC, TOP], [SC, GND], [SQ, GND]],
    "sn-dis": [[SR, GND], [SR, 4.5], [SC, 4.5], [SC, TOP], [SQ, TOP], [SQ, GND], [SR, GND]], "sn-back": [[SQ, TOP], [SC, TOP], [SC, 4.5], [119.5, 4.5], [119.5, VB], [-117.5, VB], [-117.5, TOP]], "sn-clamp": [[SQ, TOP], [113.5, TOP], [113.5, VB], [-117.5, VB], [-117.5, TOP]],
    "lp-sine": [[SX_, LY], [LX.Load, LY], [LX.Load, -8], [SX_, -8], [SX_, LY]], "lp-pow": [[LX.D1, LY], [LX.Load, LY], [LX.Load, -8], [LX.D1, -8], [LX.D1, LY]], "lp-co": [[LX.Co, LY], [LX.Load, LY], [LX.Load, -8], [LX.Co, -8], [LX.Co, LY]],
    "pw-q1": [[PX.In, VB2], [PX.T1 - 5, VB2], [PX.T1 - 5, BY + 5], [PX.Q1, BY + 5], [PX.Q1 - 2.5, RET], [PX.In, RET]],
    "pw-q2": [[PX.In, VB2], [PX.T1 + 5, VB2], [PX.T1 + 5, BY + 5], [PX.Q2, BY + 5], [PX.Q2 + 3.5, RET], [PX.In, RET]],
    "pw-both": [[PX.In, VB2], [PX.Q1, VB2], [PX.Q1, BY + 5], [PX.Q2, BY + 5], [PX.Q2 + 3.5, RET], [PX.In, RET]],
    "pw-pair": [[PX.In, VB2], [PX.T1 + 14, VB2], [PX.T1 + 14, 28], [PX.Q2, 28], [PX.Q2 + 3.5, RET], [PX.In, RET]],
    "pw-d1": [[PX.D1, BY], [PX.Load, BY], [PX.Load, OUT], [PX.D1, OUT]], "pw-d2": [[PX.D1, OUT], [PX.D1, BY], [PX.Load, BY], [PX.Load, OUT], [PX.D1, OUT]], "pw-d3": [[PX.L, OUT], [PX.L, BY], [PX.Load, BY], [PX.Load, OUT], [PX.L, OUT]],
    "h-q1": [[PX.In, -48], [PX.In, VB2], [PX.Q1, VB2], [PX.Q1, BY + 5], [-41, BY + 5], [-41, -21], [PX.In, -21]],
    "h-q2": [[PX.In, -37], [PX.In + 10, -21], [-41, -21], [-41, BY + 5], [PX.Q2, BY + 5], [PX.Q2 + 3.5, RET], [PX.In, RET]],
    "f-q1": [[PX.In, VB2], [PX.Q1, VB2], [PX.Q1, BY + 5], [-41, BY + 5], [-41, 46], [-16, 46], [-3, 30], [-3, RET], [PX.In, RET]],
    "f-q2": [[PX.In, VB2], [-149, VB2 + 8], [-149, 52], [-110, 46], [-41, 46], [-41, BY + 5], [PX.Q2, BY + 5], [PX.Q2 + 3.5, RET], [PX.In, RET]],
    "m-up": [[-138, MX.A], [MX.D12, MX.A], [MX.D12, MX.P], [MX.C, MX.P], [MX.C, MX.A], [-62, MX.A], [-62, 34], [-138, 34]], "m-dn": [[-138, 34], [-62, 34], [-62, MX.A], [MX.C, MX.A], [MX.C, MX.N], [MX.D12, MX.N], [MX.D12, MX.A], [-138, MX.A]],
    "m-fup": [[-138, MX.A], [MX.D12, MX.A], [MX.D12, MX.P], [MX.C, MX.P], [MX.C, MX.N], [MX.D34, MX.N], [MX.D34, MX.A], [-62, MX.A], [-62, 34], [-138, 34]], "m-fdn": [[-138, 34], [-62, 34], [-62, MX.A], [MX.D34, MX.A], [MX.D34, MX.P], [MX.C, MX.P], [MX.C, MX.N], [MX.D12, MX.N], [MX.D12, MX.A], [-138, MX.A]],
    "m-load": [[MX.C, MX.P], [MX.Load, MX.P], [MX.Load, MX.N], [MX.C, MX.N]],
    "pw-co": [[PX.Co, OUT], [PX.Co, BY], [PX.Load, BY], [PX.Load, OUT], [PX.Co, OUT]],
    "inv-off": [[MID, TOP], [MID, GND], [RL, GND], [RL, TOP], [MID, TOP]],
  };
  // Boards described as data (chapter files, PLANS). cu: [width, x, y, x, y, ...]; loops: [part, sign, floor points].
  for (const [name, q] of Object.entries(PLANS)) q.loops.forEach((l, i) => { path[`p-${name}-${i}`] = l[2]; });
  const strip = ([w, ...c]) => { const o = []; for (let i = 0; i + 3 < c.length; i += 2) { const [a, b, x, y] = c.slice(i, i + 4); o.push(cu(Math.min(a, x) - (a === x ? w / 2 : 0), Math.min(b, y) - (b === y ? w / 2 : 0), Math.abs(x - a) + (a === x ? w : 0), Math.abs(y - b) + (b === y ? w : 0))); } return o.join(""); };
  // Each kind of part: how to draw it at its size, and where a probe touches it.
  const KIND = {
    sink: { s: 26, d: (x, y, s, o) => sinkPart(x, y, s, o), tip: (x, y, s) => [x - 8, y - 6, s] }, diode: { s: 22, d: (x, y, s, o) => sinkPart(x, y, s, { leads: 2, w: 32, ...o }), tip: (x, y, s) => [x - 8, y - 6, s] },
    choke: { s: 0.72, d: (x, y, s, o) => choke(x, y, s, o), tip: (x, y, s) => [x, y, 2 + 32 * s] }, xfmr: { s: 0.86, d: (x, y, s, o) => choke(x, y, s, { split: 3, ...o }), tip: (x, y, s) => [x, y, 2 + 32 * s] },
    can: { s: 1, d: (x, y, s, o) => can(x, y, 9.8 * s, 28 * s, o), tip: (x, y, s) => [x, y, 28 * s] }, film: { s: 0.7, d: (x, y, s, o) => film(x, y, s, o.lit), tip: (x, y, s) => [x, y + 4, 1.6 + 19 * s] }, drum: { s: 0.9, d: (x, y, s) => drum(x, y, s), tip: (x, y, s) => [x, y, 4 + 9 * s] },
    small: { s: 1, d: (x, y, s, o) => smallDiode(x, y, !!o.along), tip: (x, y) => [x, y, 5.5] }, hot: { s: 0.8, d: (x, y, s, o) => hotResistor(x, y, s, o.heat || 0), tip: (x, y, s) => [x, y, 4 + 11 * s] }, chip: { s: 1, d: (x, y) => chip(x, y), tip: (x, y) => [x, y, 5] }, chipR: { s: 1, d: (x, y) => chipR(x, y), tip: (x, y) => [x, y, 3] }, chipC: { s: 1, d: (x, y, s) => chipC(x, y, s), tip: (x, y, s) => [x, y, 6 * s] },
    ring: { s: 0.55, d: (x, y, s, o) => toroid(x, y, o.n || 24, { ...o, k: s }), tip: (x, y, s) => [x, y, 2.4 + 15 * s] },
    load: { s: 1, d: (x, y) => load(x, y), tip: (x, y) => [x, y, 17.4] }, term: { s: 1, d: (x, y) => terminal(y, x), tip: (x, y) => [x - 2.5, y, 15.4] }, bar: { s: 1, d: (x, y, s, o) => box(x - o.w / 2, y - o.d / 2, o.w, o.d, 1, o.z, o.h, { tone: "mid", className: "ferrite" }, 3, 0.6), tip: (x, y) => [x, y, 0] },
    lamp: { s: 1, d: (x, y, s, o) => lampTube(x, y, s, o), tip: (x, y, s) => [x, y, 5 + 12.4 * s] },
    block: { s: 1, d: (x, y, s, o) => box(x - o.w / 2, y - o.d / 2, o.w, o.d, 1.2, 0, o.h, { tone: "mid", crease: "lo", className: o.cls || "epoxy", inner: L(k.sideSeam({ x: x - o.w / 2, y: y - o.d / 2, w: o.w, d: o.d, r: 1.2 }, o.h * 0.82, P, 3), { tone: "faint" }) }, 3, 0.7), tip: (x, y, s, o) => [x, y, o.h] },
  };
  function planScene(cfg, z) {
    const q = PLANS[cfg.pw], hide = z.hide || [], list = q.parts.filter((p) => !hide.includes(p.id)).map((p) => ({ ...p, key: k.depthOf([p.x, p.y + (p.o?.dz || 0), 0], P) })).sort((a, b) => a.key - b.key);
    const labels = q.parts.filter((p) => p.lab && !(hide.includes(p.id) && !p.keep)).map((p) => silk(p.lab[1], p.lab[2], p.lab[0], p.lab[3] || 9)).join("") + (q.silk || []).map((l) => silk(l[1], l[2], l[0], l[3] || 9)).join("");
    const pad = q.parts.filter((p) => hide.includes(p.id) && p.pad).map((p) => pads([[p.x, p.y, ...p.pad]])).join("");
    return { under: base() + q.cu.map(strip).join("") + (q.via || []).map(via).join(""), over: labels + pad + list.map((p) => { const m = KIND[p.t], s = z[p.id] ?? p.s ?? m.s, g = m.d(p.x, p.y, s, { ...(p.o || {}), ...(z.part?.[p.id] || {}), lit: cfg.lit === p.id, heat: z.heat?.[p.id] }); return p.id[0] === "_" ? g : part(p.id, g); }).join("") };
  }
  const planProbes = (cfg, z) => Object.fromEntries(PLANS[cfg.pw].parts.filter((p) => p.at && !(z.hide || []).includes(p.id)).map((p) => { const m = KIND[p.t]; return [p.id, { at: p.at[1] ? [p.at[0], 1] : [[14, 162, 310, 458, 606][p.at[0]], 0], tip: at(m.tip(p.x, p.y, z[p.id] ?? p.s ?? m.s, p.o || {})) }]; }));
  const loops = (pw) => PLANS[pw].loops.map((l, i) => [`p-${pw}-${i}`, l[0], l[1]]);
  function flow(names, amps, dim = 0) {
    const o = [];
    names.forEach((name, i) => {
      const pts = path[name], a = amps[i], w = ampWidth(a);
      const d = "M" + pts.map((p) => at([p[0], p[1], 0]).map((v) => v.toFixed(1)).join(" ")).join("L");
      o.push(`<path class="amp" d="${d}" style="stroke-width:${w.toFixed(1)}"/><path class="amp-dash" d="${d}" style="stroke-width:${Math.max(1.2, w * 0.42).toFixed(1)}"/>`);
      let tips = "";
      for (let j = 0; j < pts.length - 1; j++) {
        const [a0, b0] = [pts[j], pts[j + 1]], len = Math.hypot(b0[0] - a0[0], b0[1] - a0[1]), u = [(b0[0] - a0[0]) / len, (b0[1] - a0[1]) / len];
        const spots = /^(pw|h|f|m|p)-/.test(name) ? (len > 22 ? [a0[1] === b0[1] ? (a0[0] + b0[0]) / 2 : (a0[1] + b0[1]) / 2] : []) : a0[1] === b0[1] ? (a0[1] === GND ? [-78, -28, 48, 112] : [-78, -20, 22, 76, 112]) : [36];
        for (const s of spots) {
          const horiz = a0[1] === b0[1], c = horiz ? [s, a0[1]] : [a0[0], s];
          const lo = horiz ? Math.min(a0[0], b0[0]) : Math.min(a0[1], b0[1]), hi = horiz ? Math.max(a0[0], b0[0]) : Math.max(a0[1], b0[1]), v = horiz ? c[0] : c[1];
          if (v < lo + 5 || v > hi - 5) continue;
          const z = 3.2 + w * 0.25, q = [[c[0] + u[0] * z, c[1] + u[1] * z], [c[0] - u[0] * z * 0.7 - u[1] * z, c[1] - u[1] * z * 0.7 + u[0] * z], [c[0] - u[0] * z * 0.7 + u[1] * z, c[1] - u[1] * z * 0.7 - u[0] * z]];
          tips += k.onTop(q, 0, P, true);
        }
      }
      o.push(`<path class="amp-tip" d="${tips}"/>`);
    });
    return o.join("");
  }

  // cfg: { s1, mid, s2 } name what stands in each slot; size: sink heights, choke scale, capacitor scale; lit: slot shown bright
  const part = (name, svg) => (svg ? `<g class="part" data-p="${name}">${svg}</g>` : "");
  const ampWidth = (a) => Math.min(7, 1.6 + 0.62 * a);
  function scene(cfg, size, changed = {}) {
    if (PLANS[cfg.pw]) return planScene(cfg, size);
    if (cfg.bench === "core") return coreScene(size);
    if (cfg.snub) return snubScene(cfg, size);
    if (cfg.loop) return loopScene(cfg, size);
    if (cfg.pw === "half" || cfg.pw === "full" || cfg.pw === "cfed") return hbScene(cfg, size);
    if (cfg.pw === "mains") return mainsScene(cfg, size);
    if (cfg.pw && cfg.pw !== "buck") return pwScene(cfg, size);
    if (cfg.bench === "layers") { size_txt = cfg.txt || size_txt; return layerScene(size); }
    const slot = (name, x, y, where) => {
      const lit = cfg.lit === where;
      if (name === "L" && cfg.toroid) return toroid(x + 2, cfg.fly ? y + 4 : y + 2, size.N, { lit });
      if (name === "L" && cfg.fly) return choke(FT, -24, size.L, { lit, split: size.split });
      if (name === "L" && size.gap) return choke(x, y, size.L, { lit, gap: size.gap });
      if (name === "L") return choke(x, where === "mid" ? y - 4 : y, size.L, { lit });
      if (name === "Q1" || name === "D1") return sinkPart(cfg.fly && name === "Q1" ? FQ : x, cfg.fly && name === "Q1" ? 14 : where === "mid" ? y - 1 : y - 3, size[name], { leads: name === "Q1" ? 3 : 2, lit });
      return "";
    };
    const c3 = Math.cbrt(size.C), tag = (key, x, y, text, size_) => silk(x, y, text, size_, "middle", changed[key] ? "changed" : "");
    const gate = cfg.fly ? [FQ - 2, 14] : cfg.s1 === "Q1" ? [S1, TOP + 3] : [MID, 16];
    return {
      under: base() + copper(cfg) + ruler(),
      over: cfg.fly ? [
        tag("L", -62, TOP - 14, "T1", 11), tag("D1", S2 + 38, TOP - 14, "D1", 11), tag("Q1", FQ, 65, "Q1", 11), tag("C", CO - 6, 65, "Co", 11), silk(RL - 3, 65, "Load", 10), silk(TERM + 7, 65, "In", 10), silk(IN, 36, "Cin", 9), silk(-64, 37, "PWM", 8),
        terminal(TOP), part("L", slot("L", FT, -24, "mid")), part("D1", slot("D1", S2, TOP, "s2")), part("Cin", can(IN, 4, 9.5, 28)), part("Ctl", control(...gate, true)), part("Q1", slot("Q1", FQ, 14, "s1")),
        part("Co", can(CO, 4, Math.min(16, 10.5 * c3), Math.min(44, 30 * c3), { lit: cfg.lit === "co" })), part("Load", load(RL, 5)), terminal(GND),
      ].join("") : ["",
        cfg.s1 ? tag(cfg.s1, S1 + 31, TOP - 14, cfg.s1, 11) : "", cfg.s2 ? tag(cfg.s2, S2 + 38, TOP - 14, cfg.s2, 11) : "",
        cfg.mid ? tag(cfg.mid, MID, 65, cfg.mid, 11) : "", cfg.soft ? "" : tag("C", CO - 6, 65, "Co", 11), silk(RL - 3, 65, "Load", 10), silk(TERM + 7, 65, "In", 10), silk(IN, 36, "Cin", 9), silk(-57, 37, cfg.ctl || "PWM", 8),
        terminal(TOP), part(cfg.s1, slot(cfg.s1, S1, TOP, "s1")), part(cfg.s2, slot(cfg.s2, S2, TOP, "s2")),
        part("Cin", can(IN, 4, 9.5, 28)), cfg.sense ? part("Rs", box(-85, TOP - 5, 13, 10, 0.4, 0, 5, { tone: "hi", crease: "lo", className: "cement" }, 2, 0.5)) + silk(-78, TOP - 14, "Rs", 9) : "", part("Ctl", control(...gate)), part(cfg.mid, slot(cfg.mid, MID, 6, "mid")),
        cfg.soft ? (size.fit ? part("L2", drum(MID, 33, 0.95)) + part("Rc", hotResistor(26, 25, 0.8, size.heat) + smallDiode(40, 25, false)) + silk(MID - 14, 46, "L2", 8) + silk(30, 59, "Rc, Dc", 8) : pads([[MID, 33, 16, 16], [26, 25, 8, 22]])) : "",
        cfg.soft ? "" : part("Co", can(CO, 4, 10.5 * c3, 30 * c3, { lit: cfg.lit === "co" })), part("Load", load(RL, 5)), terminal(GND),
      ].join(""),
    };
  }
  // Where a small scope sits (left, top) and the point on its part that it probes.
  const top3 = (x, y, z) => at([x, y, z]);
  function probes(cfg, size) {
    if (PLANS[cfg.pw]) return planProbes(cfg, size);
    if (cfg.bench) return cfg.bench === "core" ? { L: { at: [310, 0], tip: top3(-8, -12, 2 + 32 * size.L) } } : {};
    if (cfg.loop) {
      const up = [162, 310, 458, 606], o = { D1: { at: [14, 0], tip: cfg.loop === "sine" ? top3(SX_ - 7, LY, 21) : top3(LX.D1 - 10, LY - 6, 24) }, Co: { at: [up[2], 0], tip: top3(LX.Co, LY + 2, 27 * size.C) }, Load: { at: [up[3], 0], tip: top3(LX.Load, LY + 4, 17.4) } };
      if (cfg.loop === "fly") { delete o.D1; o.L = { at: [up[0], 0], tip: top3(LX.T1, LY, 23) }; } else o.L = { at: [up[1], 0], tip: top3(LX.L, LY, 2 + 32 * size.L) };
      if (cfg.loop !== "sine") { o.Ctl = { at: [14, 1], tip: top3(-106, CY, 5) }; o.EA = { at: [172, 1], tip: top3(-61, CY, 5) }; } return o;
    }
    if (cfg.pw === "mains") { const c = Math.min(46, 32 * Math.cbrt((size.C || 4.7e-4) / 4.7e-4)), M = MX; return { Line: { at: [14, 0], tip: top3(-138, M.A - 1, 15.4) }, D1: { at: [162, 0], tip: top3(M.D12, -31, 12) }, D3: { at: [310, 0], tip: top3(M.D34, -31, 12) }, C1: { at: [458, 0], tip: top3(M.C, -31, c) }, Load: { at: [606, 0], tip: top3(M.Load, M.A - 14, 24) }, D2: { at: [14, 1], tip: top3(M.D12, 23, 12) }, D4: { at: [172, 1], tip: top3(M.D34, 23, 12) }, C2: { at: [606, 1], tip: top3(M.C, 23, c) } }; }
    if (cfg.pw === "half" || cfg.pw === "full" || cfg.pw === "cfed") { const s = (x, y, h) => top3(x - 8, y - 6, h), cf = cfg.pw === "cfed", f = cf || cfg.pw === "full"; const u = cf ? [162, 310, 458, 606] : [14, 162, 310, 458]; return { Q1: { at: [u[0], 0], tip: s(PX.Q1, BY, size.Q1) }, T1: { at: [u[1], 0], tip: top3(PX.T1, BY - 2, 2 + 32 * size.T) }, Q2: { at: [u[2], 0], tip: s(PX.Q2, BY, size.Q1) }, D1: { at: [u[3], 0], tip: s(PX.D1, BY, size.D1) }, ...(cf ? { L1: { at: [14, 0], tip: top3(PX.In, -38, 18) } } : { L: { at: [606, 0], tip: top3(PX.L, BY, 2 + 32 * size.L) } }), ...(f ? { Q3: { at: [14, 1], tip: top3(-108, 44, 12) }, Q4: { at: [172, 1], tip: top3(-18, 44, 12) } } : { Ctl: { at: [14, 1], tip: top3(-64, 38, 5) }, Cb: { at: [172, 1], tip: top3(-41, -8, 1.6 + 19 * (size.Cb ?? 0.7)) } }), Co: { at: [606, 1], tip: top3(PX.Co + 4, 4, 29) } }; }
    if (cfg.pw && cfg.pw !== "buck") {
      const up = [14, 162, 310, 458, 606], pair = cfg.pw === "pair", sink = (x, y, h) => top3(x - 8, y - 6, h), o = { Q1: { at: [up[0], 0], tip: sink(PX.Q1, BY, size.Q1) }, T1: { at: [up[1], 0], tip: top3(PX.T1, BY - 2, 2 + 32 * size.T * (pair ? 0.8 : 1)) }, D1: { at: [up[3], 0], tip: sink(PX.D1, BY, size.D1) }, L: { at: [up[4], 0], tip: top3(PX.L, BY, 2 + 32 * size.L) }, Ctl: { at: [14, 1], tip: top3(-64, 38, 5) }, Co: { at: [606, 1], tip: top3(PX.Co + 4, 4, 29) } };
      if (cfg.pw === "one") o.Da = { at: [up[2], 0], tip: top3(-82, -14, 5.5) }; else o.Q2 = { at: [up[2], 0], tip: sink(PX.Q2, BY, size.Q2 ?? size.Q1) };
      if (cfg.pw === "slave") o.Ls = { at: [172, 1], tip: top3(14, 24, 12) }; else o.D2 = { at: [172, 1], tip: top3(PX.D1 - 6, 14, 12) }; if (cfg.pw === "feed") { delete o.L; delete o.D2; o.T2 = { at: [172, 1], tip: top3(-18, 34, 2 + 25 * size.T) }; o.D3 = { at: [606, 0], tip: top3(PX.L - 6, 14, 12) }; } if (pair) o.T2 = { at: [172, 1], tip: top3(-22, 38, 14) }, delete o.D2;
      return o;
    }
    if (cfg.snub) {
      const cc = Math.max(0.6, Math.min(1.5, Math.cbrt((size.C || 1.4e-9) / 1.4e-9))), o = { Cin: { at: [14, 0], tip: top3(IN, 4, 28) }, Ctl: { at: [14, 1], tip: top3(-57, 16, 5) }, L: { at: [162, 0], tip: top3(TX, TOP, 2 + 32 * 0.92) }, Q1: { at: [172, 1], tip: top3(SQ, 20, 10) } };
      if (cfg.snub === "none") return o; const ls = cfg.snub === "lossless"; o.C1 = { at: [ls ? 310 : 458, 0], tip: top3(SC, -16, 1.6 + 19 * cc) }; o.D1 = { at: [ls ? 606 : 310, 0], tip: ls ? top3(109, 4.5, 5.5) : top3(SC, 19, 5.5) };
      if (cfg.snub === "lossless") o.L1 = { at: [458, 0], tip: top3(SR, 33, 4 + 9 * size.ls) }; else o.R1 = { at: cfg.snub === "clamp" ? [606, 1] : [606, 0], tip: top3(SR + 2, 26, 4 + 11 * size.rs) }; if (cfg.snub === "clamp") o.Tc = { at: [606, 0], tip: top3(113, -51, size.on ? 18.6 : 0) }; return o;
    }
    const c3 = Math.cbrt(size.C || 1), coH = cfg.fly ? Math.min(44, 30 * c3) : 30 * c3, o = {}, up = [14, 162, 310, 458, 606], dn = [14, 172];
    const sink = (n, x, y) => top3(x - 14, y, size[n]), chk = (x, y) => (cfg.toroid && !cfg.fly ? top3(x - 14, y, 17.4) : top3(x, y, 2 + 32 * size.L));
    o.Cin = { at: [up[0], 0], tip: top3(IN, 4, 28) }; o.Ctl = { at: [dn[0], 1], tip: top3(-57, 16, 5) };
    if (cfg.fly) { o.Q1 = { at: [dn[1], 1], tip: top3(FQ, 18, 10) }; o.L = { at: [up[1], 0], tip: chk(FT - 8, -30) }; o.D1 = { at: [up[2], 0], tip: sink("D1", S2 + 8, TOP - 8) }; }
    else { const put = (n, key, tip) => { if (n) o[n] = { at: key, tip }; }; put(cfg.s1, [up[1], 0], cfg.s1 === "L" ? chk(S1, TOP) : sink(cfg.s1, S1 + 4, TOP - 8)); put(cfg.s2, [up[2], 0], cfg.s2 === "L" ? chk(S2, TOP - 4) : sink(cfg.s2, S2 + 4, TOP - 8)); put(cfg.mid, [dn[1], 1], cfg.mid === "L" ? top3(MID, 12, 10) : top3(MID, 12, 10)); }
    o.Co = { at: [up[3], 0], tip: top3(CO + 4, 0, coH) }; o.Load = { at: [up[4], 0], tip: top3(RL, 0, 17.4) };
    return o;
  }
  return { W, H, STRIPS, scene, flow, ampWidth, probes, loops };
}
