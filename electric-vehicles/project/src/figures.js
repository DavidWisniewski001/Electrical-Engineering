// Drawings. Each scene takes plain numbers and returns SVG markup, so the page never touches geometry.
// Uses the anatomy kit (kit/iso-kit.mjs and kit/lathe.mjs, MIT).
import * as k from "../kit/iso-kit.mjs";
import * as G from "../kit/lathe.mjs";

export const W = 640, H = 400;
const rad = Math.PI / 180;
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

/** A small drawing surface bound to one camera. */
function stage(points, { azimuth = 45, elevation = 30, pad = 26 } = {}) {
  const P = k.fitProjection(points, W, H, { pad, azimuth, elevation });
  const at = (p) => k.iso(p, P);
  const V = G.viewOf(P).V ?? G.viewOf(P);
  const S = (paths, tone = "mid", o = {}) => k.solidSvg(paths, { tone, ...o });
  const L = (d, tone = "lo", o = {}) => k.lineSvg(d, { tone, ...o });
  const D = (pts, size = 0.8, tone = "mid") => k.dotsSvg(pts.map(at), { size, tone });
  const box = (x, y, w, d, z, h, tone = "mid", o = {}) => S(k.slabOf({ x, y, w, d, r: o.r ?? 1.5 }, z, h, P, 3, o.bevel ?? 0.6), tone, o);
  const cyl = (x, y, r, z, h, tone = "mid", o = {}) => S(k.cylinder(x, y, r, z, h, P, o.steps ?? 28, o.bevel ?? 0), tone, o);
  const poly = (pts, cls) => `<path class="${cls}" d="${k.pathOf(pts.map(at), true)}"/>`;
  const line = (pts, tone = "lo") => L(k.pathOf(pts.map(at)), tone);
  /** Rectangle on a face that looks along +y. */
  const onY = (x0, x1, y, z0, z1, cls) => poly([[x0, y, z0], [x1, y, z0], [x1, y, z1], [x0, y, z1]], cls);
  const onX = (x, y0, y1, z0, z1, cls) => poly([[x, y0, z0], [x, y1, z0], [x, y1, z1], [x, y0, z1]], cls);
  const ringY = (x, y, z, r, tone = "lo") => L(k.sideRing([x, y, z], r, "y", P, 32), tone);
  /** Turned part lying along y, with its near face at y1. */
  const wheel = (x, z, r, y0, y1, tone = "mid", o = {}) => S(G.disc(0, y1 - y0, r, G.frameOf([x, y0, z], [0, 1, 0], [1, 0, 0], [0, 0, 1]), P), tone, o);
  const cable = (pts, cls = "") => {
    const d = k.pathOf(G.fillet(pts, 9).map(at));
    return `<path class="ev-cable-o ${cls}" d="${d}"/><path class="ev-cable-i ${cls}" d="${d}"/>`;
  };
  /** Dial on a +y face. share 0..1 sweeps 240 degrees. */
  const dial = (x, y, z, r, share, ghost) => {
    const pt = (a, q) => [x + Math.sin(a) * q, y, z + Math.cos(a) * q];
    const ang = (s) => (-120 + 240 * clamp(s, 0, 1)) * rad;
    const circle = Array.from({ length: 40 }, (_, i) => pt((i / 40) * 2 * Math.PI, r));
    let minor = "", major = "";
    for (let i = 0; i <= 20; i++) {
      const d = k.segment(pt(ang(i / 20), r * 0.88), pt(ang(i / 20), r * (i % 5 ? 0.78 : 0.68)), P);
      i % 5 ? (minor += d) : (major += d);
    }
    return poly(circle, "ev-dial") + L(minor, "lo") + L(major, "mid")
      + (ghost === undefined ? "" : `<path class="ev-ghost" d="${k.segment(pt(ang(ghost), r * 0.2), pt(ang(ghost), r * 0.86), P)}"/>`)
      + `<path class="ev-needle" d="${k.segment(pt(ang(share), -r * 0.16), pt(ang(share), r * 0.72), P)}"/>`
      + D([[x, y, z]], 1.6, "hi");
  };
  const base = (x, y, w, d, h = 9) => {
    const plan = { x, y, w, d, r: 7 }, out = [];
    out.push(`<path class="iso-halo" d="${k.haloOf(plan, -h - 5, h, P)}"/>`);
    for (const [cx, cy] of k.corners(plan, 16)) out.push(cyl(cx, cy, 6, -h - 5, 5, "lo"));
    out.push(S(k.slabOf(plan, -h, h, P, 7, 1.4), "mid"));
    out.push(L(k.planOutline(k.insetPlan(plan, 4), 0, P), "faint"));
    const c = k.corners(plan, 9);
    out.push(L(c.map(([a, b]) => k.ring(a, b, 2.4, 0, P, 14)).join(""), "lo"), D(c.map(([a, b]) => [a, b, 0]), 0.6));
    return out.join("");
  };
  /** Ruler strip on the bench. */
  const ruler = (x, y, w, step = 5, every = 5) => {
    const t = k.topTicks(x + 4, x + w - 4, step, every, y + 0.8, 0.8, [2.4, 4.4], P);
    return box(x, y, w, 8, 0, 0.8, "lo", { r: 1, bevel: 0 }) + L(t.minor, "lo") + L(t.major, "mid");
  };
  /** Name of a part, joined to it by a short line that ends in a dot on the part. */
  const name = (p, dx, dy, text, anchor = "middle") => {
    const [x, y] = at(p), tx = x + dx, ty = y + dy, up = dy < 0;
    return `<g class="ev-name"><path d="M${x.toFixed(1)} ${y.toFixed(1)}L${tx.toFixed(1)} ${ty.toFixed(1)}"/><circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="1.8"/><text x="${(tx + (anchor === "start" ? 3 : anchor === "end" ? -3 : 0)).toFixed(1)}" y="${(ty + (anchor !== "middle" ? 4 : up ? -5 : 13)).toFixed(1)}" text-anchor="${anchor}">${text}</text></g>`;
  };
  /** Solid with an x-z outline (points anticlockwise seen from +y's far side) drawn out along y. */
  const extrudeY = (pts, y0, y1, { tone = "hi", cls = "", smooth = true } = {}) => {
    const n = pts.length, faces = [];
    let area = 0;
    pts.forEach(([x, z], i) => { const [a, b] = pts[(i + 1) % n]; area += x * b - a * z; });
    if (area < 0) pts = [...pts].reverse();
    pts.forEach((p, i) => {
      const q = pts[(i + 1) % n], nx = q[1] - p[1], nz = -(q[0] - p[0]), l = Math.hypot(nx, nz) || 1;
      const N = [nx / l, 0, nz / l], see = N[0] * V[0] + N[2] * V[2] > 1e-6;
      faces.push({ p, q, N, see, depth: k.depthOf([(p[0] + q[0]) / 2, y0, (p[1] + q[1]) / 2], P) });
    });
    let body = "", edge = "";
    for (const f of faces.filter((f) => f.see).sort((a, b) => a.depth - b.depth)) {
      const d = k.pathOf([[f.p[0], y0, f.p[1]], [f.q[0], y0, f.q[1]], [f.q[0], y1, f.q[1]], [f.p[0], y1, f.p[1]]].map(at), true);
      const shade = f.N[2] > 0.72 || G.toneOf(f.N, P) > 3 ? `class="iso-top ev-seam"` : `class="iso-shade ev-seam" data-shade="${G.toneOf(f.N, P)}"`;
      body += `<path class="iso-fill" d="${d}"/><path ${shade} d="${d}"/>`;
      edge += k.segment([f.p[0], y0, f.p[1]], [f.q[0], y0, f.q[1]], P);
    }
    faces.forEach((f, i) => {
      const before = faces[(i + n - 1) % n], bend = f.N[0] * before.N[0] + f.N[2] * before.N[2];
      if (f.see !== before.see || (f.see && (!smooth || bend < 0.75))) edge += k.segment([f.p[0], y0, f.p[1]], [f.p[0], y1, f.p[1]], P);
    });
    const face = k.pathOf(pts.map(([x, z]) => at([x, y1, z])), true);
    return `<g class="iso-solid ${cls}">${body}<path class="iso-line" data-tone="${tone === "hi" ? "mid" : "lo"}" d="${edge}"/><path class="iso-fill" d="${face}"/><path class="iso-shade" data-shade="2" d="${face}"/><path class="iso-line iso-edge" data-tone="${tone}" d="${face}"/></g>`;
  };
  return { P, at, S, L, D, box, cyl, poly, line, onY, onX, ringY, wheel, cable, dial, base, ruler, name, extrudeY };
}
const wrap = (label, parts) => k.figureSvg({ width: W, height: H, label, body: parts.flat(9).join("") });
/** A stack of equal blocks, 2 by 2 to a layer. count may be fractional. */
function blocks(c, x, y, count, size, high, accent) {
  const out = [];
  for (let i = 0; i < Math.ceil(count - 1e-6); i++) {
    const part = Math.min(1, count - i), layer = Math.floor(i / 4), j = i % 4;
    const bx = x + (j % 2) * size, by = y + (j >> 1) * size, z = layer * high;
    out.push(c.box(bx + 0.5, by + 0.5, size - 1, size - 1, z, Math.max(0.6, (high - 0.4) * part), accent ? "hi" : "mid", { r: 1.4, bevel: 0.5, className: accent ? "ev-pack" : "" }));
  }
  // side by side within a layer needs back-to-front order: index order already runs back to front
  return out.join("");
}

// ------------------------------------------------------------------ battery and load
const BAT = stage([[-150, -62, 0], [150, -62, 0], [-150, 70, -14], [150, 70, -14], [-150, -62, 74], [150, -62, 60]], { azimuth: 52 });
/** level and lost are shares of the glass filled; a, b dial shares; heat 0..1 */
export function batteryBench({ level, lost = 0, a, b, a0, b0, heat = 0, labels, label }) {
  const c = BAT, o = [c.base(-150, -62, 300, 132), c.ruler(-132, 54, 264, 6)];
  // load bank behind, right
  o.push(c.box(46, -52, 92, 50, 0, 7, "mid"));
  for (let i = 0; i < 4; i++) {
    const y = -45 + i * 12;
    const coil = k.coil(56, 128, [y, 17], 5, 13, "x", c.P);
    o.push(`<g class="ev-hot" style="--heat:${clamp(heat, 0, 1).toFixed(2)}">` + c.L(coil.back, "lo") + c.box(54, y - 1, 76, 2, 16, 2, "lo", { r: 0.5, bevel: 0 }) + c.L(coil.front, "mid", { className: "ev-coil" }) + "</g>");
  }
  o.push(c.box(46, -52, 7, 50, 7, 24, "mid"), c.box(131, -52, 7, 50, 7, 24, "mid"));
  o.push(c.D([[49.5, -46, 31], [49.5, -8, 31], [134.5, -46, 31], [134.5, -8, 31]], 0.7));
  // battery
  o.push(c.box(-136, -40, 132, 70, 0, 5, "lo"));
  o.push(c.box(-132, -36, 124, 62, 5, 55, "hi", { r: 3 }));
  for (let i = 0; i < 6; i++) {
    const x0 = -129 + i * 20, x1 = x0 + 17, y = 26, z0 = 10, z1 = 52, top = z0 + (z1 - z0) * clamp(level, 0, 1);
    const dead = Math.min(z1, top + (z1 - z0) * clamp(lost, 0, 1));
    o.push(c.onY(x0, x1, y, z0, z1, "ev-glass"));
    if (dead > top + 0.05) o.push(c.onY(x0, x1, y, top, dead, "ev-lost"));
    if (top > z0 + 0.05) o.push(c.onY(x0, x1, y, z0, top, "ev-charge"));
    for (let q = 0; q < 4; q++) o.push(c.line([[x0 + 3.4 + q * 3.4, y, z0], [x0 + 3.4 + q * 3.4, y, z1]], "faint"));
    o.push(c.onY(x0, x1, y, z0, z1, "ev-frame"));
  }
  o.push(c.box(-134, -38, 128, 66, 60, 6, "hi", { r: 3.5, bevel: 1 }));
  for (let i = 0; i < 6; i++) o.push(c.cyl(-119 + i * 20, -2, 5.4, 66, 3, "mid"), c.L(k.lineOnTop([-122 + i * 20, -2], [-116 + i * 20, -2], 69, c.P), "mid"));
  o.push(c.D([[-128, -32, 66], [-12, -32, 66], [-128, 22, 66], [-12, 22, 66]], 0.7));
  o.push(c.cyl(-118, -24, 6, 66, 2, "lo"), c.cyl(-22, -24, 6, 66, 2, "lo"));
  o.push(c.cable([[-22, -24, 72], [10, -24, 72], [30, -36, 10], [52, -36, 10]]), c.cyl(-22, -24, 3.6, 68, 8, "hi"));
  o.push(c.cable([[-118, -24, 72], [-118, -48, 72], [22, -48, 72], [44, -48, 24], [49, -48, 24]]), c.cyl(-118, -24, 3.6, 68, 8, "hi"));
  // instrument stand in front, right
  o.push(c.box(24, 18, 108, 26, 0, 4, "lo"), c.box(28, 24, 100, 14, 4, 44, "hi", { r: 2 }));
  o.push(c.dial(53, 38, 26, 18, a, a0), c.dial(103, 38, 26, 18, b, b0));
  o.push(c.D([[31, 38, 7], [125, 38, 7], [31, 38, 45], [125, 38, 45]], 0.6));
  o.push(c.cyl(40, 31, 2.6, 48, 4, "mid"), c.cyl(116, 31, 2.6, 48, 4, "mid"));
  o.push(c.name([-82, 10, 67], -90, -24, labels[0], "end"), c.name([92, -28, 23], 26, -62, labels[1]),
    c.name([53, 38, 8], -4, 48, labels[2]), c.name([103, 38, 8], 22, 40, labels[3]));
  return wrap(label, o);
}

// ------------------------------------------------------------------------ pack masses
const MASS = stage([[-170, -50, 0], [170, -50, 0], [-170, 60, -14], [170, 60, -14], [-150, -31, 120], [90, -31, 120]], { azimuth: 52 });
/** masses in kg for four chemistries, pick is the index in use. One block is 100 kg. */
export function massScale({ masses, pick, labels, label }) {
  const c = MASS, o = [c.base(-172, -48, 344, 106), c.ruler(-150, 44, 300, 6)];
  masses.forEach((m, i) => {
    const x = -122 + i * 80;
    o.push(c.box(x - 32, -34, 64, 64, 0, 4, "lo"));
    for (const [a, b] of [[-24, -26], [24, -26], [-24, 22], [24, 22]]) o.push(c.cyl(x + a, b, 3, 4, 4, "mid"));
    o.push(c.box(x - 30, -32, 60, 60, 8, 4, i === pick ? "hi" : "mid", { bevel: 1 }));
    // scale post with 1000 kg marks: 2.5 layers of four blocks
    const post = c.box(x - 29, -31, 5, 5, 12, 106, "lo", { r: 0.8, bevel: 0 });
    const marks = Array.from({ length: 8 }, (_, q) => c.line([[x - 29, -26, 12 + (q + 1) * 12.5], [x - 24, -26, 12 + (q + 1) * 12.5]], "mid")).join("");
    o.push(post, marks);
    o.push(c.box(x - 14, 31, 28, 3, 4, 10, i === pick ? "hi" : "mid", { r: 0.8 }));
    const g = blocks({ ...c, box: (bx, by, w, d, z, h, t, s) => c.box(bx, by, w, d, z + 12, h, t, s) }, x - 21, -21, m / 100, 21, 5, i === pick);
    o.push(g);
    const top = 12 + Math.ceil(Math.ceil(m / 100 - 1e-6) / 4) * 5;
    o.push(c.name([x + 10, 10, top], 24, -34, labels[i]));
  });
  return wrap(label, o);
}

// ---------------------------------------------------------------------------- two cells
const EQ = stage([[-130, -55, 0], [140, -55, 0], [-130, 66, -14], [140, 66, -14], [-130, -55, 80], [140, -55, 78]], { azimuth: 52 });
export function cellPair({ a, b, a0, b0, charging, failed, full, labels, label }) {
  const c = EQ, o = [c.base(-132, -56, 272, 122), c.ruler(-116, 50, 236, 6)];
  // charger behind, right
  o.push(c.box(62, -44, 62, 52, 0, 5, "lo"), c.box(66, -40, 54, 44, 5, 62, "hi", { r: 3 }));
  o.push(c.onY(72, 114, 4, 42, 60, "ev-dial"));
  for (let i = 0; i < 5; i++) o.push(c.onY(75 + i * 8, 80.5 + i * 8, 4, 46, 56, charging ? "ev-charge" : "ev-glass"));
  for (let i = 0; i < 6; i++) o.push(c.line([[74, 4, 12 + i * 4], [112, 4, 12 + i * 4]], "lo"));
  o.push(c.line([[74, 4, 12], [74, 4, 32]], "lo"), c.line([[112, 4, 12], [112, 4, 32]], "lo"));
  o.push(c.D([[69, 4, 9], [117, 4, 9], [69, 4, 63], [117, 4, 63]], 0.6));
  o.push(c.cyl(82, -18, 5, 67, 5, full ? "hi" : "mid"), c.L(k.knurl(82, -18, 5, 67, 72, 20, c.P), "lo"));
  o.push(c.box(98, -24, 12, 12, 67, 3, "mid"));
  // rack and two glass cells
  o.push(c.box(-118, -40, 158, 72, 0, 6, "mid", { r: 3 }));
  [[-112, a, a0], [-34, b, b0]].forEach(([x, s, s0], i) => {
    const w = 66, y = 26, z0 = 12, z1 = 72, z = z0 + (z1 - z0) * clamp(s / 100, 0, 1), g = z0 + (z1 - z0) * (s0 / 100);
    o.push(c.box(x, -34, w, 60, 6, 72, i && failed ? "hi" : "hi", { r: 3 }));
    o.push(c.onY(x + 5, x + w - 12, y, z0, z1, i && failed ? "ev-glass ev-bad" : "ev-glass"));
    if (z > z0 + 0.05) o.push(c.onY(x + 5, x + w - 12, y, z0, z, "ev-charge"));
    for (let q = 0; q < 7; q++) o.push(c.line([[x + 11 + q * 6, y, z0], [x + 11 + q * 6, y, z1]], "faint"));
    o.push(c.onY(x + 5, x + w - 12, y, z0, z1, "ev-frame"));
    for (let q = 0; q <= 10; q++) o.push(c.line([[x + w - 12, y, z0 + q * 6], [x + w - (q % 5 ? 8.5 : 5.5), y, z0 + q * 6]], q % 5 ? "lo" : "mid"));
    o.push(`<path class="ev-ghost" d="${k.segment([x + 5, y, g], [x + w - 12, y, g], c.P)}"/>`);
    o.push(c.box(x - 1.5, -35.5, w + 3, 63, 78, 5, "hi", { r: 3.5, bevel: 1 }));
    o.push(c.cyl(x + w / 2, 4, 6, 83, 3, "mid"), c.D([[x + 4, -30, 83], [x + w - 4, -30, 83], [x + 4, 22, 83], [x + w - 4, 22, 83]], 0.6));
  });
  o.push(c.box(-56, -24, 36, 9, 83, 3, "mid", { r: 1 }));
  o.push(c.cyl(-94, -20, 4, 83, 7, "hi"), c.cyl(-51, -20, 4, 86, 5, "hi"), c.cyl(-25, -20, 4, 86, 5, "hi"), c.cyl(16, -20, 4, 83, 7, "hi"));
  o.push(c.cable([[16, -20, 91], [44, -20, 91], [74, -30, 72], [74, -30, 67]], charging ? "ev-live" : ""));
  o.push(c.cable([[-94, -20, 91], [-94, -46, 91], [92, -46, 91], [92, -34, 67]], charging ? "ev-live" : ""));
  o.push(c.name([-92, 26, 13], -20, 54, labels[0]), c.name([-14, 26, 13], -8, 60, labels[1]), c.name([116, 4, 24], 26, 46, labels[2]));
  return wrap(label, o);
}

// ---------------------------------------------------------------------------- fuel cell
const FC = stage([[-160, -60, 0], [150, -60, 0], [-160, 66, -14], [150, 66, -14], [-150, -20, 122], [140, -50, 70]], { azimuth: 52 });
export function fuelBench({ plates, heat, tank, water, a, b, a0, b0, labels, label }) {
  const c = FC, o = [c.base(-160, -62, 312, 128), c.ruler(-140, 52, 272, 6)];
  // cooler behind, right
  o.push(c.box(86, -54, 54, 40, 0, 5, "lo"));
  for (let i = 0; i < 10; i++) o.push(`<g class="ev-hot" style="--heat:${clamp(heat, 0, 1).toFixed(2)}">` + c.box(90 + i * 4.8, -50, 2, 32, 5, 52, "mid", { r: 0.4, bevel: 0, className: "ev-fin" }) + "</g>");
  o.push(c.box(87, -52, 52, 36, 57, 4, "mid"));
  // hydrogen cylinder
  const F = G.frameOf([-122, -14, 0], [0, 0, 1], [1, 0, 0], [0, 1, 0]);
  o.push(c.cyl(-122, -14, 27, 0, 5, "lo"));
  o.push(c.S(G.solidOf([[5, 22], [84, 22, 1], [92, 19, 1], [98, 12, 1], [100, 6]], F, c.P), "hi"));
  o.push(c.L(k.sideArc(-122, -14, 22, 26, c.P), "lo"), c.L(k.sideArc(-122, -14, 22, 74, c.P), "lo"));
  { // contents gauge strip on the cylinder's near side
    const x = -122 + 22 * Math.cos(52 * rad + 0.0), y = -14 + 22 * Math.sin(52 * rad), z = 30 + 40 * clamp(tank, 0, 1);
    const q = (z0, z1, cls) => c.poly([[x - 3, y + 2.2, z0], [x + 3, y - 2.2, z0], [x + 3, y - 2.2, z1], [x - 3, y + 2.2, z1]], cls);
    o.push(q(30, 70, "ev-glass"), tank > 0.01 ? q(30, z, "ev-charge") : "", q(30, 70, "ev-frame"));
  }
  o.push(c.cyl(-122, -14, 5, 100, 9, "mid"), c.cyl(-122, -14, 9, 109, 4, "mid"), c.L(k.knurl(-122, -14, 9, 109, 113, 30, c.P), "lo"));
  o.push(c.cable([[-116, -14, 104], [-84, -14, 104], [-84, -14, 58], [-70, -14, 58]]));
  // stack
  o.push(c.box(-74, -42, 148, 60, 0, 6, "mid", { r: 2 }));
  o.push(c.box(-70, -40, 7, 56, 6, 62, "hi", { r: 1.5 }));
  const n = Math.max(3, Math.round(plates)), pitch = 116 / n;
  for (let i = 0; i < n; i++) o.push(c.box(-62 + i * pitch, -36, Math.max(1.2, pitch - 0.8), 48, 9, 54, i % 2 ? "lo" : "mid", { r: 0.3, bevel: 0 }));
  o.push(c.box(-58, -28, 112, 3, 63, 2, "mid", { r: 1, bevel: 0 }), c.box(-58, 2, 112, 3, 63, 2, "mid", { r: 1, bevel: 0 }));
  o.push(c.box(55, -40, 7, 56, 6, 62, "hi", { r: 1.5 }));
  for (const [y, z] of [[-32, 60], [8, 60], [-32, 14], [8, 14]]) o.push(c.S(G.disc(0, 4, 3.4, G.frameAlong([62, y, z], [1, 0, 0]), c.P), "mid"));
  o.push(c.cable([[62, -12, 50], [78, -12, 50], [84, -24, 50], [92, -24, 50]], heat > 0.5 ? "ev-warm" : ""));
  o.push(c.cable([[62, -4, 18], [80, -4, 18], [80, 20, 18], [96, 34, 26]]));
  // water beaker
  o.push(c.cyl(108, 34, 18, 0, 3, "lo"), c.S(k.cylinder(108, 34, 14, 3, 34, c.P, 32), "mid", { className: "ev-beaker" }));
  if (water > 0.01) o.push(`<g class="ev-water">${c.S(k.cylinder(108, 34, 13, 3, 30 * clamp(water, 0, 1), c.P, 32), "mid")}</g>`);
  o.push(c.L(k.sideArc(108, 34, 14, 37, c.P), "mid"), c.L([10, 17, 24, 31].map((z) => k.sideArc(108, 34, 14, z, c.P, 6)).join(""), "faint"));
  // instruments
  o.push(c.box(-62, 24, 106, 22, 0, 4, "lo"), c.box(-58, 28, 98, 12, 4, 40, "hi", { r: 2 }));
  o.push(c.dial(-34, 40, 24, 16.5, a, a0), c.dial(16, 40, 24, 16.5, b, b0), c.D([[-55, 40, 7], [37, 40, 7], [-55, 40, 41], [37, 40, 41]], 0.6));
  o.push(c.name([-122, 6, 14], -30, 46, labels[0]), c.name([0, -12, 65], 10, -56, labels[1]), c.name([116, -34, 61], 18, -36, labels[2]),
    c.name([112, 46, 10], 12, 46, labels[3]), c.name([-34, 40, 6], -44, 46, labels[4]), c.name([16, 40, 6], 0, 60, labels[5]));
  return wrap(label, o);
}

// -------------------------------------------------------------------------------- motor
const MO = stage([[-150, -56, 0], [150, -56, 0], [-150, 66, -14], [150, 66, -14], [-130, -40, 90], [120, -30, 92]], { azimuth: 52 });
const MF = G.frameOf([-62, -10, 46], [1, 0, 0], [0, 1, 0], [0, 0, 1]);
const spokes = (phase) => G.spokesOf(MF, 142, 8, 30, 8, MO.P, { phase }) ;
export const motorSpokes = (phase) => spokes(phase);
export function motorBench({ a, b, a0, b0, brake, hot, phase = 0, limited, labels, label }) {
  const c = MO, P = c.P, F = MF, o = [c.base(-150, -58, 300, 124), c.ruler(-132, 52, 264, 6)];
  // supply behind, left
  o.push(c.box(-142, -46, 58, 40, 0, 4, "lo"), c.box(-140, -44, 52, 34, 4, 50, "mid", { r: 2 }));
  for (let i = 0; i < 6; i++) o.push(c.line([[-134, -10, 12 + i * 5], [-96, -10, 12 + i * 5]], "lo"));
  o.push(c.line([[-134, -10, 12], [-134, -10, 37]], "lo"), c.line([[-96, -10, 12], [-96, -10, 37]], "lo"), c.D([[-137, -10, 8], [-91, -10, 8], [-137, -10, 50], [-91, -10, 50]], 0.6));
  o.push(c.cyl(-126, -28, 3, 54, 5, "hi"), c.cyl(-104, -28, 3, 54, 5, "hi"));
  // cradle and motor
  o.push(c.box(-62, -36, 76, 52, 0, 8, "mid"), c.box(-56, -30, 8, 40, 8, 14, "mid"), c.box(0, -30, 8, 40, 8, 14, "mid"));
  o.push(c.cable([[-104, -28, 60], [-84, -28, 74], [-40, -14, 82], [-40, -10, 76]], limited ? "ev-warm" : ""), c.cable([[-126, -28, 60], [-126, -44, 76], [-20, -44, 82], [-20, -14, 80]], limited ? "ev-warm" : ""));
  o.push(c.S(G.disc(-4, 2, 22, F, P), "mid"));
  o.push(`<g class="ev-hot" style="--heat:${clamp(hot, 0, 1).toFixed(2)}">` + c.S(G.disc(2, 68, 30, F, P), "hi", { className: "ev-fin", inner: c.L(G.arcOf(F, 12, 30, P) + G.arcOf(F, 58, 30, P), "lo") + k.fadedSvg(G.ribsOf(F, 12, 58, 30, 44, P, { fade: [0.05, 0.4] }), { tone: "lo" }) }) + "</g>");
  o.push(c.S(G.disc(68, 74, 26, F, P), "mid"), c.D([], 0.5), k.dotsSvg(G.dotsOf(F, 74, 21, 8, P, { all: true }), { size: 0.8 }), c.L(G.circleOf(F, 74, 13, P), "lo"));
  o.push(c.box(-34, -18, 26, 16, 74, 5, "mid", { r: 1.5 }));
  o.push(c.S(G.disc(74, 96, 5, F, P), "mid"), c.S(G.disc(94, 108, 9, F, P), "mid"), c.L(G.arcOf(F, 101, 9, P), "lo"), c.S(G.disc(108, 134, 5, F, P), "mid"));
  // brake disc, caliper
  o.push(c.box(62, -36, 44, 52, 0, 6, "mid"));
  o.push(c.S(G.disc(134, 142, 34, F, P), "hi"), c.L(G.circleOf(F, 142, 30, P), "lo"), `<path class="ev-spin" d="${spokes(phase)}"/>`, c.S(G.disc(142, 146, 8, F, P), "mid"));
  const by = 10 - 8 * clamp(brake, 0, 1);
  o.push(c.box(66, by + 6, 28, 12, 6, 48, "hi", { r: 2, className: "ev-pack" }), c.D([[70, by + 18, 14], [90, by + 18, 14], [70, by + 18, 46], [90, by + 18, 46]], 0.7));
  // instruments
  o.push(c.box(-78, 24, 106, 22, 0, 4, "lo"), c.box(-74, 28, 98, 12, 4, 40, "hi", { r: 2 }));
  o.push(c.dial(-50, 40, 24, 16.5, a, a0), c.dial(0, 40, 24, 16.5, b, b0), c.D([[-71, 40, 7], [21, 40, 7], [-71, 40, 41], [21, 40, 41]], 0.6));
  o.push(c.name([-116, -28, 54], -24, -50, labels[0]), c.name([-10, -10, 76], 14, -44, labels[1]), c.name([80, -22, 74], 20, -40, labels[2]),
    c.name([84, by + 18, 12], 34, 44, labels[3]), c.name([-50, 40, 6], -16, 50, labels[4]), c.name([0, 40, 6], 8, 48, labels[5]));
  return wrap(label, o);
}

// -------------------------------------------------------------------------- car on a hill
const CARP = stage([[-160, -40, -14], [160, -40, 0], [-160, 60, -14], [160, 60, -14], [150, 0, 118], [-140, 0, 80]], { azimuth: 78, elevation: 20, pad: 18 });
/** Side outline of a two-seat car. t = 0 slippery, 1 boxy. */
function carOutline(t) {
  const mix = (a, b) => a + (b - a) * t;
  const low = [[-62, 9], [-66, 16], [mix(-68, -66), 24], [mix(-60, -64), mix(31, 36)], [mix(-34, -60), mix(41, 50)]];
  const roof = [[mix(-14, -40), mix(47, 54)], [mix(4, 0), mix(48, 54)], [mix(18, 16), mix(45, 53)]];
  const nose = [[mix(42, 26), mix(32, 38)], [mix(60, 58), mix(24, 36)], [mix(68, 66), mix(17, 28)], [mix(67, 66), 11], [62, 9]];
  return [...low, ...roof, ...nose];
}
function car(c, { t = 0, turn = 0, at = [0, 0], y0 = -24, y1 = 24, phase = 0 }) {
  const cs = Math.cos(turn), sn = Math.sin(turn);
  const R = ([x, z]) => [at[0] + x * cs - z * sn, at[1] + x * sn + z * cs];
  const o = [], pt = (x, y, z) => { const [a, b] = R([x, z]); return [a, y, b]; };
  const wheels = [-40, 42];
  for (const x of wheels) { const [wx, wz] = R([x, 11]); o.push(c.wheel(wx, wz, 11, y0 + 1, y0 + 9, "lo")); }
  o.push(c.extrudeY(carOutline(t).map(R), y0, y1));
  const mix = (a, b) => a + (b - a) * t;
  const glass = [[mix(-32, -52), mix(36, 42)], [mix(-13, -40), mix(43, 50)], [mix(3, 0), mix(44, 50)], [mix(15, 13), mix(41, 49)], [mix(28, 22), mix(34, 39)]];
  o.push(c.poly(glass.map(([x, z]) => pt(x, y1, z)), "ev-window"), c.line([pt(mix(-6, -16), y1, mix(35, 40)), pt(mix(-6, -16), y1, mix(44.5, 50))], "mid"));
  o.push(c.line([pt(mix(-6, -16), y1, mix(35, 40)), pt(mix(-9, -18), y1, 13), pt(25, y1, 13), pt(mix(28, 22), y1, mix(34, 39))], "lo"), c.line([pt(-1, y1, 28), pt(6, y1, 28)], "mid"));
  o.push(c.line([pt(-26, y1, 12), pt(28, y1, 12)], "lo"));
  for (const x of wheels) {
    const [wx, wz] = R([x, 11]);
    o.push(c.poly(Array.from({ length: 24 }, (_, i) => { const a = (i / 24) * 2 * Math.PI; return [wx + 13 * Math.cos(a), y1 + 0.05, wz + 13 * Math.sin(a)]; }), "ev-arch"));
    o.push(c.wheel(wx, wz, 11, y1 - 5, y1 + 3, "hi"), c.ringY(wx, y1 + 3, wz, 7.4, "lo"), c.ringY(wx, y1 + 3, wz, 2, "mid"));
    let d = ""; for (let i = 0; i < 5; i++) { const a = phase + (i / 5) * 2 * Math.PI; d += k.segment([wx + 2 * Math.cos(a), y1 + 3, wz + 2 * Math.sin(a)], [wx + 7.4 * Math.cos(a), y1 + 3, wz + 7.4 * Math.sin(a)], c.P); }
    o.push(c.L(d, "lo"));
  }
  return { svg: o.join(""), pt };
}
/** Flat arrow lying in the car's side plane. len may be 0. */
function arrow(c, pt, x, y, z, len, cls) {
  const s = Math.sign(len) || 1, l = Math.abs(len);
  if (l < 0.4) return "";
  const head = Math.min(9, l), h = 2.6, hh = l < 9 ? 6 * (l / 9) + 1 : 6;
  return c.poly([[0, h], [l - head, h], [l - head, hh], [l, 0], [l - head, -hh], [l - head, -h], [0, -h]].map(([a, b]) => pt(x + a * s, y, z + b)), cls);
}
export function hillCar({ slope, Frr, Fad, Fhc, F, load, labels, label }) {
  const c = CARP, turn = slope * rad, o = [c.base(-160, -42, 320, 100)];
  const px = -124, pz = 8, len = 262, end = [px + len * Math.cos(turn), pz + len * Math.sin(turn)];
  // jack under the high end
  o.push(c.box(92, -30, 40, 60, 0, 4, "lo"), c.cyl(112, 0, 9, 4, 4, "mid"));
  const jackX = 112, jackZ = pz + (jackX - px) * Math.tan(turn);
  o.push(c.cyl(jackX, 0, 5, 8, Math.max(0.5, jackZ - 8), "mid"), c.L(k.knurl(jackX, 0, 5, 8, Math.max(8.5, jackZ), 12, c.P), "lo"));
  o.push(c.box(px - 8, -32, 16, 64, 0, 6, "mid"));
  const ramp = [[0, 0], [len, 0], [len, 5], [0, 5]].map(([x, z]) => [px + x * Math.cos(turn) - z * Math.sin(turn), pz + x * Math.sin(turn) + z * Math.cos(turn)]);
  o.push(c.extrudeY(ramp, -34, 34, { smooth: false }));
  const on = (x, y, z) => [px + x * Math.cos(turn) - z * Math.sin(turn), y, pz + x * Math.sin(turn) + z * Math.cos(turn)];
  let t = ""; for (let i = 1; i < 32; i++) t += k.segment(on(i * 8, 34, 5), on(i * 8, 34, i % 4 ? 3 : 1.4), c.P);
  o.push(c.L(t, "lo"), c.line([on(4, -16, 5), on(258, -16, 5)], "faint"), c.line([on(4, 29, 5), on(258, 29, 5)], "faint"));
  const mid = 118, centre = [px + mid * Math.cos(turn) - 5 * Math.sin(turn), pz + mid * Math.sin(turn) + 5 * Math.cos(turn)];
  const v = car(c, { t: 0.1, turn, at: centre });
  o.push(v.svg);
  const K = 0.034, y = 31;
  // passengers or luggage: roof rack grows with mass
  const n = Math.round(clamp((load - 800) / 200, 0, 7));
  for (let i = 0; i < n; i++) { const [x, , z] = v.pt(-24 + i * 6.4, 0, 47.5); o.push(c.extrudeY([[-2.8, 0], [2.8, 0], [2.8, 8], [-2.8, 8]].map(([a, b]) => { const q = v.pt(-24 + i * 6.4 + a, 0, 47.5 + b); return [q[0], q[2]]; }), -14, 14, { smooth: false })); }
  o.push(arrow(c, v.pt, 40, y, 5, F * K, "ev-arrow ev-push"));
  o.push(arrow(c, v.pt, -52, y, 40, -Fad * K, "ev-arrow"), arrow(c, v.pt, -52, y, 24, -Fhc * K, "ev-arrow"), arrow(c, v.pt, -52, y, 8, -Frr * K, "ev-arrow"));
  o.push(c.name(v.pt(40 + F * K * 0.5, y, 5), 6, 46, labels[0]), c.name(v.pt(-52 - Fad * K * 0.5, y, 40), -22, -34, labels[1]),
    Fhc < 1 ? "" : c.name(v.pt(-52 - Fhc * K * 0.5, y, 24), -40, -8 - 8, labels[2], "end"), c.name(v.pt(-52 - Frr * K * 0.5, y, 8), -10, 40, labels[3]));
  return wrap(label, o);
}

// ------------------------------------------------------------------------------- scooter
const SC = stage([[-150, -46, 0], [150, -46, 0], [-150, 66, -14], [150, 66, -14], [0, 0, 124], [-120, -30, 80]], { azimuth: 64, elevation: 24, pad: 18 });
function scooter(c, { G: ratio = 2, load = 70, ox = 0, phase = 0 }) {
  const o = [], y0 = -10, y1 = 10, X = (x) => ox + x;
  const tyre = (x) => [c.wheel(X(x), 21, 21, -5, 5, "hi"), c.ringY(X(x), 5, 21, 14, "lo"), c.ringY(X(x), 5, 21, 4, "mid"),
    c.L(Array.from({ length: 6 }, (_, i) => { const a = phase + (i / 6) * 2 * Math.PI; return k.segment([X(x) + 4 * Math.cos(a), 5, 21 + 4 * Math.sin(a)], [X(x) + 14 * Math.cos(a), 5, 21 + 14 * Math.sin(a)], c.P); }).join(""), "lo")];
  o.push(tyre(52));
  o.push(c.extrudeY([[46, 21], [52, 18], [40, 62], [35, 60]].map(([x, z]) => [X(x), z]), -8, 8, { tone: "mid", smooth: false }));
  o.push(c.wheel(X(35), 74, 2.6, -24, 24, "mid"), c.wheel(X(35), 74, 3.4, -30, -18, "hi"));
  o.push(tyre(-44));
  // body: floor, leg shield, seat tub
  o.push(c.extrudeY([[-58, 40], [-52, 34], [-30, 28], [-18, 16], [22, 16], [34, 40], [38, 72], [33, 76], [26, 44], [16, 24], [-10, 24], [-14, 44], [-24, 52], [-62, 50]].map(([x, z]) => [X(x), z]), y0, y1));
  o.push(c.extrudeY([[-60, 50], [-14, 50], [-12, 54], [-18, 58], [-56, 57]].map(([x, z]) => [X(x), z]), -9, 9, { tone: "mid" }));
  o.push(c.wheel(X(38), 64, 5, 2, 11, "hi"));
  for (let i = 0; i < 3; i++) o.push(c.onY(X(-52 + i * 11), X(-43 + i * 11), y1 + 0.05, 41, 48, "ev-charge"));
  // rider weight as sandbags on the seat
  const bags = clamp(Math.round((load - 40) / 15), 0, 9);
  for (let i = 0; i < bags; i++) { const row = i % 3, z = 58 + Math.floor(i / 3) * 9; o.push(c.box(X(-54 + row * 12), -8, 11.4, 16, z, 8.4, "mid", { r: 3, bevel: 0.8 })); }
  // belt drive on the near side
  const rm = 5, rw = rm * ratio, mx = X(-8), mz = 20, wx = X(-44), wz = 21, d = Math.hypot(mx - wx, mz - wz), th = Math.asin((rw - rm) / d), base = Math.atan2(mz - wz, mx - wx);
  o.push(c.wheel(mx, mz, 9, 10, 15, "mid"));
  const pts = [];
  for (let i = 0; i <= 14; i++) { const a = base - (90 - 0) * rad + th + (i / 14) * (Math.PI - 2 * th); pts.push([mx + (rm + 1) * Math.cos(a), mz + (rm + 1) * Math.sin(a)]); }
  for (let i = 0; i <= 22; i++) { const a = base + 90 * rad - th + (i / 22) * (Math.PI + 2 * th); pts.push([wx + (rw + 1) * Math.cos(a), wz + (rw + 1) * Math.sin(a)]); }
  o.push(c.extrudeY(pts, 15, 18, { tone: "hi", cls: "ev-belt" }));
  o.push(c.wheel(wx, wz, rw, 17, 19, "hi", { lit: true }), c.wheel(mx, mz, rm, 17, 19, "hi", { lit: true }), c.D([[wx, 19, wz], [mx, 19, mz]], 1, "hi"));
  return { svg: o.flat(9).join(""), motor: [mx, 19, mz], pulley: [wx, 19, wz + rw * 0.6], seat: [X(-36), 0, 58 + Math.ceil(bags / 3) * 9] };
}
/** x and x0 are metres covered now and with the book's settings, on a 200 m rail. */
export function scooterTrack({ ratio, load, x, x0, phase, labels, label }) {
  const c = SC, o = [c.base(-150, -46, 300, 112)];
  o.push(c.box(-70, -26, 130, 44, 0, 6, "mid", { r: 3 }), c.box(-54, -14, 20, 28, 6, 2, "lo"), c.box(42, -14, 20, 28, 6, 2, "lo"));
  const s = scooter({ ...c }, { G: ratio, load, ox: -4, phase });
  o.push(`<g transform="${k.translateAlong(c.P, [0, 0, 7])}">${s.svg}</g>`);
  // distance rail
  o.push(c.box(-138, 42, 276, 14, 0, 5, "mid", { r: 1.5 }));
  const t = k.topTicks(-130, 130, 13, 5, 43, 5, [4, 9], c.P);
  o.push(c.L(t.minor, "lo"), c.L(t.major, "mid"), c.box(-142, 40, 5, 18, 0, 11, "mid"), c.box(137, 40, 5, 18, 0, 11, "mid"));
  const rx = (m) => -130 + 1.3 * clamp(m, 0, 200);
  const mark = (m, cls, h) => c.box(rx(m) - 3.5, 40, 7, 18, 5, h, cls ? "hi" : "lo", { r: 1.2, className: cls }) + (cls ? c.cyl(rx(m), 49, 1.6, 5 + h, 16, "hi") + c.poly([[rx(m), 49, 26 + h - 5], [rx(m) + 14, 49, 21 + h - 5], [rx(m), 49, 16 + h - 5]], "ev-charge") : "");
  o.push(mark(x0, "", 4), mark(x, "ev-pack", 5));
  o.push(c.name([s.seat[0], s.seat[1], s.seat[2] + 7], -34, -24, labels[0]), c.name([s.pulley[0], 19, s.pulley[2] + 7], -84, -26, labels[1], "end"), c.name([s.motor[0], 19, s.motor[2] + 7], 104, -34, labels[2], "start"),
    c.name([rx(x), 58, 6], x > 160 ? -10 : 16, 36, labels[3]));
  return wrap(label, o);
}
/** Energies are watt-hours in one cycle. */
export function scooterRegen({ load, brakeWh, backWh, kept, spent, labels, label, phase }) {
  const c = SC, o = [c.base(-150, -46, 300, 112), c.ruler(-132, 54, 264, 6)];
  o.push(c.box(-126, -26, 128, 44, 0, 6, "mid", { r: 3 }), c.box(-110, -14, 20, 28, 6, 2, "lo"), c.box(-14, -14, 20, 28, 6, 2, "lo"));
  const s = scooter(c, { G: 2, load, ox: -60, phase });
  o.push(`<g transform="${k.translateAlong(c.P, [0, 0, 7])}">${s.svg}</g>`);
  const tube = (x, wh, cls, r = 14) => {
    const h = 16 * wh, z = 8, top = 84, g = [c.cyl(x, 10, r + 4, 0, 5, "lo"), c.cyl(x, 10, r + 1.5, 5, 3, "mid")];
    g.push(`<path class="ev-glass" d="${k.cylinder(x, 10, r, z, top, c.P, 36).fill}"/>`);
    if (h > 0.2) g.push(`<g class="${cls}">${c.S(k.cylinder(x, 10, r - 1, z, Math.min(top, h), c.P, 36), "mid")}</g>`);
    g.push(c.L([...Array(5)].map((_, i) => k.sideArc(x, 10, r, z + 16 * (i + 1), c.P, 10)).join(""), "lo"));
    g.push(c.L(k.cylinder(x, 10, r, z, top, c.P, 36).outline, "mid"), c.L(k.ring(x, 10, r, z + top, c.P, 36), "mid"));
    return g.join("");
  };
  o.push(c.cable([[-62, 16, 30], [-62, 40, 4], [84, 40, 4], [96, 24, 5]], backWh > 0.01 ? "ev-live" : ""));
  o.push(tube(52, brakeWh, "ev-heatfill"), tube(108, backWh, "ev-water"));
  o.push(c.name([s.seat[0], 0, s.seat[2] + 7], -34, -24, labels[0]), c.name([-86, 10, 52], -60, -20, labels[1], "end"), c.name([52, 24, 10], -46, 66, labels[2]), c.name([108, 24, 10], -4, 52, labels[3]));
  return wrap(label, o);
}

// ------------------------------------------------------------------------- wind and weight
const WT = stage([[-160, -46, 0], [160, -46, 0], [-160, 66, -14], [160, 66, -14], [-150, -30, 100], [150, -20, 96]], { azimuth: 64, elevation: 24, pad: 18 });
export function windTunnel({ Cd, F, mass, wind, labels, label }) {
  const c = WT, o = [c.base(-160, -46, 320, 112)], t = clamp((Cd - 0.15) / 0.4, 0, 1);
  // outlet grille behind the tail
  o.push(c.box(-154, -36, 10, 76, 0, 78, "mid", { r: 1.5 }));
  for (let i = 0; i < 9; i++) o.push(c.line([[-144, -32, 8 + i * 8], [-144, 36, 8 + i * 8]], "lo"));
  o.push(c.line([[-144, -32, 8], [-144, -32, 72]], "lo"), c.line([[-144, 36, 8], [-144, 36, 72]], "lo"));
  // drag sled on rails
  o.push(c.box(-104, -30, 190, 5, 0, 5, "lo", { r: 1 }), c.box(-104, 25, 190, 5, 0, 5, "lo", { r: 1 }));
  const slide = -clamp(F * 0.02, 0, 18), x = -8 + slide;
  o.push(c.box(x - 62, -34, 124, 68, 5, 4, "mid", { r: 2 }));
  // streamlines behind the car first
  const flow = (y, z, seed) => {
    const p = [];
    for (let i = 0; i <= 60; i++) {
      const q = 128 - (272 * i) / 60, rel = (q - x) / 66, bump = Math.abs(rel) < 1.5 ? Math.cos((rel / 1.5) * Math.PI / 2) ** 2 : 0;
      const wake = q < x - 58 ? Math.min(1, (x - 58 - q) / 40) * Math.sin((q + seed * 9) * 0.32) * 9 * t : 0;
      p.push([q, y, z + bump * (62 + t * 8 - z * 0.55) * (z < 60 ? 1 : 0.6) + wake]);
    }
    return `<path class="ev-flow" style="--speed:${wind.toFixed(2)}" d="${k.pathOf(p.map(c.at))}"/>`;
  };
  for (const [y, z, s] of [[-28, 34, 1], [-14, 50, 2], [-28, 66, 3]]) o.push(flow(y, z, s));
  const v = car(c, { t, at: [x, 9], y0: -23, y1: 21 });
  o.push(v.svg);
  for (const [y, z, s] of [[-2, 34, 4], [10, 50, 5], [2, 72, 6]]) o.push(flow(y, z, s));
  // fan at the nose end
  const FF = G.frameOf([128, 0, 44], [-1, 0, 0], [0, 1, 0], [0, 0, 1]);
  o.push(c.box(124, -24, 26, 48, 0, 8, "mid"), c.S(G.disc(-14, 0, 36, FF, c.P), "hi"), c.L(G.circleOf(FF, -14, 31, c.P) + G.circleOf(FF, -14, 20, c.P) + G.spokesOf(FF, -14, 6, 31, 10, c.P), "lo"), c.L(G.circleOf(FF, -14, 6, c.P), "mid"));
  // force arrow
  o.push(arrow(c, v.pt, -56, 26, 30, -F * 0.05, "ev-arrow"));
  // battery blocks in front: 25 kg each
  o.push(c.box(-12, 38, 116, 24, 0, 3, "lo"));
  const n = mass / 25, per = 18;
  for (let i = 0; i < Math.ceil(n - 1e-6); i++) {
    const col = i % per, row = Math.floor(i / per), part = Math.min(1, n - i);
    o.push(c.box(-8 + (col % 9) * 12, 40 + Math.floor(col / 9) * 10, 11, 9, 3 + row * 6, Math.max(0.6, 5.6 * part), "hi", { r: 1, bevel: 0.4, className: "ev-pack" }));
  }
  o.push(c.name(v.pt(-4, 0, 50), -20, -56, labels[0]), c.name(v.pt(-56 - F * 0.025, 26, 30), -16, 74, labels[1]), c.name([60, 60, 4], 22, 34, labels[2]), c.name([134, 0, 80], 0, -22, labels[3]));
  return wrap(label, o);
}
