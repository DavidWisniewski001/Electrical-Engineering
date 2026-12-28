// ---------- Machines. World units, z up. Each rig returns ordered layers {key, draw}; a layer is redrawn only when its key changes. ----------
const VW = 760, VH = 560;
const S = K.solidSvg, L = K.lineSvg, D = K.dotsSvg;
const camera = (pts, o = {}) => K.fitProjection(pts, VW, VH, { pad: 22, azimuth: 58, elevation: 30, ...o });
const byDepth = (P, pts) => [...pts].sort((a, b) => K.depthOf([a[0], a[1], 0], P) - K.depthOf([b[0], b[1], 0], P));
const tint = (cls, svg) => `<g class="${cls}">${svg}</g>`;
const poly = (pts, P, close) => K.pathOf(pts.map((p) => K.iso(p, P)), close);
const area = (pts, P, cls) => `<path class="${cls}" d="${poly(pts, P, true)}"/>`;
const stroke = (pts, P, cls) => `<path class="${cls}" d="${poly(pts, P)}"/>`;
const n1 = (v) => v.toFixed(1);

function arrow(from, to, P, cls = "fe", w = 2) {
  const a = K.iso(from, P), b = K.iso(to, P), dx = b[0] - a[0], dy = b[1] - a[1], len = Math.hypot(dx, dy);
  if (len < 1.5) return "";
  const h = Math.min(w * 3.6, len * 0.6), ux = dx / len, uy = dy / len, x = b[0] - ux * h, y = b[1] - uy * h, s = h * 0.42;
  return `<g class="${cls}"><path class="ar" style="stroke-width:${w}" d="M${n1(a[0])} ${n1(a[1])}L${n1(x)} ${n1(y)}"/><path class="ah" d="M${n1(b[0])} ${n1(b[1])}L${n1(x - uy * s)} ${n1(y + ux * s)}L${n1(x + uy * s)} ${n1(y - ux * s)}Z"/></g>`;
}
const circlePts = (cx, cy, z, r, n = 64, from = 0, to = TAU) => Array.from({ length: n + 1 }, (_, i) => {
  const t = from + ((to - from) * i) / n;
  return [cx + r * Math.cos(t), cy + r * Math.sin(t), z];
});

function base(P, w, d) {
  const plan = { x: -w / 2, y: -d / 2, w, d, r: 9 }, out = [`<path class="iso-halo" d="${K.haloOf(plan, -18, 12, P)}"/>`];
  for (const [x, y] of byDepth(P, K.corners(plan, 24))) {
    out.push(S(K.cylinder(x, y, 9, -18, 2, P, 28), { tone: "lo" }), S(K.cylinder(x, y, 6.5, -16, 4, P, 28), { tone: "mid" }));
    out.push(L(K.sideArc(x, y, 6.5, -14, P, 16), { tone: "lo" }));
  }
  const seam = K.sideSeam(plan, -7, P, 8);
  out.push(S(K.slabOf(plan, -12, 12, P, 8, 1.6), { tone: "mid", inner: L(seam, { tone: "faint" }) }));
  out.push(L(K.planOutline(K.insetPlan(plan, 5), 0, P), { tone: "lo" }));
  const screws = K.corners(plan, 13);
  out.push(L(screws.map(([x, y]) => K.ring(x, y, 3, 0, P, 18)).join(""), { tone: "mid" }));
  out.push(L(screws.map(([x, y]) => K.lineOnTop([x - 2, y - 2], [x + 2, y + 2], 0, P)).join(""), { tone: "mid", free: true }));
  const tag = { x: -w / 2 + 26, y: -d / 2 + 14, w: 44, d: 18, r: 2 };
  out.push(S(K.slabOf(tag, 0, 1, P, 3), { tone: "lo" }), L(K.planOutline(K.insetPlan(tag, 2), 1, P), { tone: "faint" }));
  out.push(L([30, 22, 26].map((len, i) => K.lineOnTop([tag.x + 6, tag.y + 5 + i * 4], [tag.x + 6 + len, tag.y + 5 + i * 4], 1, P)).join(""), { tone: "lo", free: true }));
  return out.join("");
}
// A knob on the front edge for every slider: turning the slider turns the knob.
// The arc that dial and knob ticks hang from
const sweep = (P, x, y, z, r) => poly(Array.from({ length: 37 }, (_, i) => { const a = -2.36 + (4.72 * i) / 36; return [x + Math.sin(a) * r, y - Math.cos(a) * r, z]; }), P);
function knobSeat(P, x, y, letter) {
  const t = K.radialTicks(x, y, 15.5, 11, 5, 0, [2, 3.4], P, -2.36, 4.72);
  return L(sweep(P, x, y, 0, 15.5) + t.minor, { tone: "lo" }) + L(t.major, { tone: "mid" }) + S(K.cylinder(x, y, 10.5, 0, 1.6, P, 32), { tone: "mid" }) +
    K.faceTextSvg(K.topMatrix([x + 13, y + 14], 0, P, "x"), letter, { size: 9.5, tone: "hi", anchor: "start" });
}
function knob(P, x, y, turn) {
  const a = -2.36 + 4.72 * turn, z = 10, tip = [x + Math.sin(a) * 7, y - Math.cos(a) * 7];
  return S(K.cylinder(x, y, 8, 1.6, z - 1.6, P, 32, 0.6), { tone: "hi", inner: L(K.knurl(x, y, 8, 1.6, z - 2, 40, P) + K.sideArc(x, y, 8, z - 2, P, 24), { tone: "lo" }) }) +
    L(K.lineOnTop([x, y], tip, z, P), { tone: "lit", free: true, className: "ptr" }) + D([K.iso([x, y, z], P)], { size: 0.9, tone: "hi" });
}
const knobs = (P, y, list, gap = 40, x0 = null) => {
  const start = x0 ?? (-gap * (list.length - 1)) / 2;
  return list.map(([letter, id], i) => ({ x: start + i * gap, y, letter, id }));
};
const knobLayers = (P, list) => [
  { key: () => 0, draw: () => list.map((k) => knobSeat(P, k.x, k.y, k.letter)).join("") },
  ...list.map((k) => ({ key: (s, u) => u.turn(k.id).toFixed(3), draw: (s, u) => knob(P, k.x, k.y, u.turn(k.id)) })),
];
// Dial gauge lying face up. Needle runs -135 to +135 degrees.
function dialBody(P, x, y, R, letter) {
  const top = 12, t = K.radialTicks(x, y, R - 4, 41, 5, top, [2, 3.3], P, -2.36, 4.72);
  return S(K.cylinder(x, y, R + 2.5, 0, 3, P, 56), { tone: "mid" }) +
    S(K.cylinder(x, y, R, 3, 9, P, 64, 0.8), { tone: "hi", crease: "lo", inner: L(K.knurl(x, y, R, 8.4, top, 84, P, 0.3) + K.sideArc(x, y, R, 8.4, P, 40), { tone: "lo" }) }) +
    L(K.ring(x, y, R - 2.4, top, P, 64) + sweep(P, x, y, top, R - 4), { tone: "lo" }) + L(t.minor, { tone: "lo" }) + L(t.major, { tone: "mid" }) +
    K.faceTextSvg(K.topMatrix([x, y + R * 0.62], top, P, "x"), letter, { size: 9.5, tone: "hi", anchor: "middle" });
}
function dialNeedle(P, x, y, R, share, cls) {
  const a = 2.36 * Math.max(-1, Math.min(1, share)), dx = Math.sin(a), dy = -Math.cos(a);
  return `<g class="${cls}"><path class="ar" style="stroke-width:1.8" d="${poly([[x - dx * 5, y - dy * 5, 12.2], [x + dx * (R - 7), y + dy * (R - 7), 12.2]], P)}"/></g>` +
    S(K.cylinder(x, y, 2.4, 12, 1.4, P, 16), { tone: "hi" });
}
const niceTop = (v) => { v = Math.abs(v) || 1e-12; const p = 10 ** Math.floor(Math.log10(v)); return [1, 2, 5, 10].find((m) => m * p >= v * 0.999) * p; };
const dialLayers = (P, x, y, R, letter, cls, value, full) => [
  { key: () => 0, draw: () => dialBody(P, x, y, R, letter) },
  { key: (s, u) => (value(s, u) / full(s, u)).toFixed(3), draw: (s, u) => dialNeedle(P, x, y, R, value(s, u) / full(s, u), cls) },
];
const across = (P) => [Math.sin((P.azimuth * Math.PI) / 180), -Math.cos((P.azimuth * Math.PI) / 180)];   // floor direction that runs level across the screen
const squash = (v, half, most) => (most * v) / (Math.abs(v) + half);   // compress an arrow length, keep its sign

// Round shell standing upright with a window facing the reader
function shell(P, cx, cy, az, R, Z0, HT) {
  const side = [Math.sin(az), -Math.cos(az)];
  const t = 4, half = 2.1, mid = az + Math.PI, arc = (r, a, b) => Array.from({ length: 49 }, (_, i) => { const q = a + ((b - a) * i) / 48; return [cx + r * Math.cos(q), cy + r * Math.sin(q)]; });
  const outer = arc(R + t, mid - half, mid + half), inner = arc(R, mid - half, mid + half), at = (p, z) => [p[0], p[1], z], z1 = Z0 + HT;
  const out = [];
  // inside wall, seen through the window, shaded in strips
  for (let i = 0; i < 48; i += 3) {
    const q = mid - half + (2 * half * (i + 1.5)) / 48, nrm = [-Math.cos(q), -Math.sin(q), 0], tone = Math.max(0, Math.min(3, G.toneOf(nrm, P)));
    if (G.dot3(nrm, G.viewOf(P)) <= 0) continue;
    const j = Math.min(48, i + 3);
    out.push(`<path class="iso-shade seamed" data-shade="${tone}" d="${poly([...inner.slice(i, j + 1).map((p) => at(p, Z0)), ...inner.slice(i, j + 1).reverse().map((p) => at(p, z1))], P, true)}"/>`);
  }
  const face = (a, b) => `<path class="iso-top edge" d="${poly([at(a, Z0), at(b, Z0), at(b, z1), at(a, z1)], P, true)}"/>`;
  const skin = [...outer, ...[...inner].reverse()];
  out.push(L(poly(inner.map((p) => at(p, Z0)), P), { tone: "mid" }));
  out.push(L([0.25, 0.5, 0.75].map((k) => poly(inner.map((p) => at(p, Z0 + HT * k)), P)).join(""), { tone: "faint" }));
  // outside of the shell where it still faces us past the cut
  for (let i = 0; i < 48; i++) {
    const q = mid - half + (2 * half * (i + 0.5)) / 48, nrm = [Math.cos(q), Math.sin(q), 0];
    if (G.dot3(nrm, G.viewOf(P)) <= 0) continue;
    out.push(`<path class="iso-shade seamed" data-shade="${Math.max(0, Math.min(3, G.toneOf(nrm, P)))}" d="${poly([at(outer[i], Z0), at(outer[i + 1], Z0), at(outer[i + 1], z1), at(outer[i], z1)], P, true)}"/>`);
  }
  out.push(face(outer[0], inner[0]), face(outer[48], inner[48]));
  out.push(`<path class="iso-top edge" d="${poly(skin.map((p) => at(p, z1)), P, true)}"/>`);
  const limb = [az + Math.PI / 2, az - Math.PI / 2].map((q) => [cx + (R + t) * Math.cos(q), cy + (R + t) * Math.sin(q)]);
  out.push(L(limb.map((p) => K.rise(p, Z0, z1, P)).join(""), { tone: "hi" }));
  const low = outer.filter((_, i) => { const q = mid - half + (2 * half * i) / 48; return Math.cos(q - az) > -0.02; });
  const cutA = low.filter((p) => (p[0] - cx) * side[0] + (p[1] - cy) * side[1] > 0), cutB = low.filter((p) => (p[0] - cx) * side[0] + (p[1] - cy) * side[1] < 0);
  out.push(L([cutA, cutB].map((c) => poly(c.map((p) => at(p, Z0)), P)).join(""), { tone: "hi" }));
  return out.join("");
}

const bench = (W, H, top, o = {}, more = []) => camera([...K.boxCorners({ x: -W / 2, y: -H / 2, w: W, d: H }, -18, 0), ...top.map((z) => (Array.isArray(z) ? z : [0, 0, z])), ...more], o);
const block = (P, x, y, w, d, z, h, tone = "mid", r = 2, bevel = 0.6, inner = "") => S(K.slabOf({ x, y, w, d, r }, z, h, P, 4, bevel), { tone, inner });
const post = (P, x, y, r, z, h, tone = "mid") => S(K.cylinder(x, y, r + 4, z, 3, P, 26, 0.5), { tone }) + S(K.cylinder(x, y, r, z + 3, h - 3, P, 22), { tone, crease: "none", inner: L([0.25, 0.75].map((k) => K.sideArc(x, y, r, z + h * k, P)).join(""), { tone: "faint" }) });
const screwsAt = (P, pts, size = 0.9) => D(pts.map((p) => K.iso(p, P)), { size });
const ball = (P, c, r, tone = "hi", lit = false) => S(G.sphereOf(c, r, P), { tone, lit });
const tube = (P, pts, r, o = {}) => T_KIT.tubePieces(pts, r, P, { maxLength: 40, ...o }).map((p) => T_KIT.tubeSvg(p)).join("");
const ruler = (P, x0, x1, y, step, every = 5, z = 0) => { const t = K.topTicks(x0, x1 + 0.01, step, every, y + 0.6, z + 0.8, [2.4, 4], P); return S(K.slabOf({ x: x0 - 3, y, w: x1 - x0 + 6, d: 9, r: 1 }, z, 0.8, P, 3), { tone: "lo", crease: "none" }) + L(t.minor, { tone: "lo" }) + L(t.major, { tone: "mid" }); };
const signAt = (P, x, y, z, g, plus) => { const [hx, hy] = across(P); return K.lineOnTop([x - g * hx, y - g * hy], [x + g * hx, y + g * hy], z, P) + (plus ? K.lineOnTop([x + g * hy * 1.3, y - g * hx * 1.3], [x - g * hy * 1.3, y + g * hx * 1.3], z, P) : ""); };
const signs = (d, off) => `<path class="sign${off ? " off" : ""}" d="${d}"/>`;
const fib = (n) => Array.from({ length: n }, (_, i) => { const z = 1 - (2 * (i + 0.5)) / n, r = Math.sqrt(1 - z * z), t = i * 2.39996; return [r * Math.cos(t), r * Math.sin(t), z]; });
// A surface z = f(x, y) as small shaded tiles, far ones first, on a solid block that reaches down to `foot`.
function relief(P, f, { x0, x1, nx, y0, y1, ny, foot, cls = () => "" }) {
  const X = (i) => x0 + ((x1 - x0) * i) / nx, Y = (j) => y0 + ((y1 - y0) * j) / ny, z = Array.from({ length: nx + 1 }, (_, i) => Array.from({ length: ny + 1 }, (_, j) => f(X(i), Y(j)))), out = [];
  for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) {
    const a = [X(i), Y(j), z[i][j]], b = [X(i + 1), Y(j), z[i + 1][j]], c = [X(i + 1), Y(j + 1), z[i + 1][j + 1]], d = [X(i), Y(j + 1), z[i][j + 1]];
    const sx = (b[2] + c[2] - a[2] - d[2]) / 2 / (b[0] - a[0]), sy = (c[2] + d[2] - a[2] - b[2]) / 2 / (d[1] - a[1]), m = Math.hypot(sx, sy, 1);
    const lum = Math.max(0, Math.min(1, (0.62 * sx - 0.35 * sy + 0.72) / m));   // light from upper left
    out.push(`<path class="tile ${cls(X(i + 0.5), Y(j + 0.5), (a[2] + c[2]) / 2)}" style="--l:${Math.round(lum * 100)}%" d="${poly([a, b, c, d], P, true)}"/>`);
  }
  const front = Array.from({ length: nx + 1 }, (_, i) => [X(i), y1, z[i][ny]]), side = Array.from({ length: ny + 1 }, (_, j) => [x1, Y(j), z[nx][j]]);
  out.push(`<path class="iso-shade edge" data-shade="2" d="${poly([...front, [x1, y1, foot], [x0, y1, foot]], P, true)}"/><path class="iso-shade edge" data-shade="0" d="${poly([...side, [x1, y1, foot], [x1, y0, foot]], P, true)}"/>`);
  return out.join("");
}

const RIGS = {};

const zig = (P, pts, cls) => stroke(pts, P, cls);
const flat = (P, pts, cls, style = "") => `<path class="${cls}"${style ? ` style="${style}"` : ""} d="${poly(pts, P, true)}"/>`;
const wallX = (P, x, y0, y1, z0, z1, cls, style) => flat(P, [[x, y0, z0], [x, y1, z0], [x, y1, z1], [x, y0, z1]], cls, style);
const wallY = (P, y, x0, x1, z0, z1, cls, style) => flat(P, [[x0, y, z0], [x1, y, z0], [x1, y, z1], [x0, y, z1]], cls, style);
const rod = (P, a, b, r, tone = "mid") => { const d = b.map((v, i) => v - a[i]), l = Math.hypot(...d); return l < 0.5 ? "" : S(G.solidOf([[0, r], [l, r]], G.frameAlong(a, d.map((v) => v / l)), P), { tone, crease: "none" }); };

// 1. Boat on a river, seen from above, with a walker on deck.
RIGS.boat = () => {
  const W = 356, H = 286, Z = 12, C = [-6, -22], k = 9;
  const P = bench(W, H, [Z + 34], { azimuth: 56, elevation: 42 }), list = knobs(P, H / 2 - 20, [["u", "b"], ["w", "w"], ["h", "h"], ["a", "a"]], 40, -148), pool = { x: -164, y: -130, w: 328, d: 212, r: 10 };
  const place = (s, u) => { const f = u.angle / TAU, [e, so] = boat.hull(s), [we, ws] = boat.walk(s), lead = Math.min(4, 46 / Math.max(4, Math.hypot(e, so))); return { c: [C[0] + e * lead * (f - 0.5), C[1] + so * lead * (f - 0.5)], m: [we * Math.min(3, 9 / Math.max(3, s.w)) * (f - 0.5), ws * Math.min(3, 9 / Math.max(3, s.w)) * (f - 0.5)] }; };
  return {
    P, animated: true, slow: 0.12, drag: null,
    label: "A river table seen from above. A boat drifts along with the water while a figure walks across its deck. A blue arrow shows the boat\u2019s velocity, an ochre arrow the walker\u2019s, and a red arrow their sum.",
    tags: (s, u) => { const q = place(s, u); return [["Boat", [q.c[0] + 27 * Math.cos(s.h), q.c[1] + 27 * Math.sin(s.h), Z + 11]], ["Walker", [q.c[0] + q.m[0], q.c[1] + q.m[1], Z + 34]], ["Compass", [134, -104, Z + 3]]]; },
    layers: [
      { key: () => 0, draw: () => {
        const rose = [134, -104], pts = [0, 1, 2, 3].map((i) => { const a = (i * Math.PI) / 2; return [rose[0] + 17 * Math.cos(a), rose[1] + 17 * Math.sin(a)]; });
        return base(P, W, H) + block(P, -172, -138, 344, 228, 0, Z, "mid", 12, 1) + `<path class="water" d="${K.planOutline(pool, Z, P)}"/>` + L(K.planOutline(pool, Z, P), { tone: "hi" }) + screwsAt(P, K.corners({ x: -172, y: -138, w: 344, d: 228 }, 5).map(([x, y]) => [x, y, Z])) +
          S(K.cylinder(rose[0], rose[1], 21, Z, 2, P, 44, 0.5), { tone: "hi" }) + L(K.ring(rose[0], rose[1], 17, Z + 2, P, 40) + K.lineOnTop(pts[0], pts[2], Z + 2, P) + K.lineOnTop(pts[1], pts[3], Z + 2, P), { tone: "mid" }) + arrow([rose[0], rose[1], Z + 2], [rose[0], rose[1] - 17, Z + 2], P, "fk", 2) + K.faceTextSvg(K.topMatrix([rose[0] - 30, rose[1] - 14], Z, P, "x"), "N", { size: 11, tone: "hi", anchor: "start" });
      } },
      { key: (s, u) => [s.h, s.b, u.angle.toFixed(2)], draw: (s, u) => { const d = [Math.cos(s.h), Math.sin(s.h)], n = [-d[1], d[0]], out = [], len = squash(s.b, 8, 34); for (let i = -4; i <= 4; i++) for (let j = -3; j <= 3; j++) { const f = (u.angle / TAU + ((i * 7 + j * 3) % 5) / 5 + 2) % 1, q = i * 44 + f * 44 - 22, x = d[0] * q + n[0] * j * 40, y = -24 + d[1] * q + n[1] * j * 40; if (x < -154 || x + d[0] * len > 154 || x + d[0] * len < -154 || y < -120 || y > 72 || y + d[1] * len > 74 || y + d[1] * len < -122 || (x > 96 && y < -70)) continue; out.push(stroke([[x, y, Z], [x + d[0] * len, y + d[1] * len, Z]], P, "gs thin")); } return out.join(""); } },
      ...knobLayers(P, list),
      ...dialLayers(P, 142, H / 2 - 26, 22, "km/h", "fe", boat.speed, (s) => niceTop(boat.speed(s))),
      { key: (s, u) => [s.b, s.w, s.h, s.a, u.angle.toFixed(3)], draw: (s, u) => {
        const { c, m } = place(s, u), d = [Math.cos(s.h), Math.sin(s.h)], n = [-d[1], d[0]], at = (f, r, z) => [c[0] + d[0] * f + n[0] * r, c[1] + d[1] * f + n[1] * r, z], out = [];
        const hull = [[-34, -13], [-34, 13], [14, 13], [26, 8], [36, 0], [26, -8], [14, -13]].map(([f, r]) => at(f, r, 0).slice(0, 2));
        const cw = hull.reduce((a, p, i) => { const q = hull[(i + 1) % hull.length]; return a + p[0] * q[1] - q[0] * p[1]; }, 0) > 0 ? hull : [...hull].reverse();
        out.push(`<path class="iso-halo" d="${poly(cw.map(([x, y]) => [x, y, Z]), P, true)}"/>`, S(K.extrude(cw, Z, 11, P), { tone: "hi" }), L(poly([[-30, -10], [-30, 10], [13, 10], [24, 6], [32, 0], [24, -6], [13, -10]].map(([f, r]) => at(f, r, Z + 11)), P, true), { tone: "lo" }));
        const cab = [[-31, -8], [-31, 8], [-21, 8], [-21, -8]].map(([f, r]) => at(f, r, 0).slice(0, 2)); out.push(S(K.extrude(cw === hull ? cab : [...cab].reverse(), Z + 11, 9, P), { tone: "mid" }));
        const p = [c[0] + m[0], c[1] + m[1]], z = Z + 11; out.push(tint("src", S(K.cylinder(p[0], p[1], 3.4, z, 11, P, 20), { tone: "hi" }) + ball(P, [p[0], p[1], z + 15], 4)));
        const [e, so] = boat.hull(s), [we, ws] = boat.walk(s), A = [p[0], p[1], Z + 26], lk = Math.min(k, 95 / Math.max(1, boat.speed(s), Math.hypot(e, so))), B = [A[0] + e * lk, A[1] + so * lk, A[2]], E = [B[0] + we * lk, B[1] + ws * lk, A[2]];
        out.push(arrow(A, B, P, "fb", 3), arrow(B, E, P, "fs", 3), arrow(A, E, P, "fe", 3.6)); return out.join("");
      } },
    ],
  };
};

// 2. A turntable crane that reaches any point: angle, reach and height.
RIGS.point = () => {
  const U = 12, W = 344, H = 288, Z = 14, R = 116, cy = -22;
  const P = bench(W, H, [[0, cy, 128]], { azimuth: 57, elevation: 34 }), list = knobs(P, H / 2 - 20, [["x", "x"], ["y", "y"], ["z", "z"]], 44, -142), at = (x, y, z) => [x * U, cy - y * U, Z + z * U];
  return {
    P, drag: { id: "x", axis: [1, 0, 0], unit: U },
    label: "A crane on a turntable holds a bead over a grid. The table turns through the angle, the arm reaches out, and the column sets the height. A red line runs from the center straight to the bead.",
    tags: (s) => { const q = at(s.x, s.y, s.z); return [["Bead, point P", [q[0], q[1], q[2] + 3]], ["Turntable, \u03c6", [0, cy + R - 8, Z]], ["Column, z", [0, cy, Z + Math.max(8, s.z * U * 0.5)]]]; },
    layers: [
      { key: () => 0, draw: () => { const t = K.radialTicks(0, cy, R - 3, 72, 6, Z, [2.4, 4], P); const grid = []; for (let i = -8; i <= 8; i += 2) { const c = i * U, h = Math.sqrt(Math.max(0, 104 ** 2 - c * c)); grid.push(K.lineOnTop([-h, cy + c], [h, cy + c], Z, P), K.lineOnTop([c, cy - h], [c, cy + h], Z, P)); }
        return base(P, W, H) + S(K.cylinder(0, cy, 46, 0, 6, P, 56), { tone: "mid" }) + S(K.cylinder(0, cy, R, 6, Z - 6, P, 100, 1), { tone: "hi" }) + L(K.ring(0, cy, 104, Z, P, 90) + K.ring(0, cy, R - 3, Z, P, 90) + t.minor + grid.join(""), { tone: "lo" }) + L(t.major, { tone: "mid" }) + arrow(at(0, 0, 0), at(9, 0, 0), P, "fk", 1.8) + arrow(at(0, 0, 0), at(0, 9, 0), P, "fk", 1.8) + K.faceTextSvg(K.topMatrix([92, cy + 16], Z, P, "x"), "x", { size: 13, tone: "hi", anchor: "start" }) + K.faceTextSvg(K.topMatrix([9, cy - 86], Z, P, "x"), "y", { size: 13, tone: "hi", anchor: "start" }); } },
      ...knobLayers(P, list),
      ...dialLayers(P, 134, H / 2 - 28, 22, "r", "fe", point.r, () => 14),
      { key: (s) => [s.x, s.y, s.z], draw: (s) => {
        const q = at(s.x, s.y, s.z), f = point.phi(s), rho = point.rho(s) * U, z = s.z * U + Z, out = [], back = Math.sin(-f) * V0[1] + Math.cos(f) * V0[0] < 0;
        out.push(flat(P, [[0, cy, Z], ...circlePts(0, cy, Z, 34, 40, 0, -f)], "face-src on"), stroke(circlePts(0, cy, Z, 34, 40, 0, -f), P, "gs thin"), stroke([[0, cy, Z], [q[0], q[1], Z]], P, "gs"), stroke([[q[0], q[1], Z], q], P, "gs thin"));
        const col = S(K.cylinder(0, cy, 9, Z, 5, P, 30, 0.6), { tone: "mid" }) + S(K.cylinder(0, cy, 4.6, Z + 5, Math.max(6, z - Z + 6), P, 24), { tone: "mid", inner: L(Array.from({ length: Math.max(0, Math.floor(s.z)) }, (_, i) => K.sideArc(0, cy, 4.6, Z + (i + 1) * U, P)).join(""), { tone: "lo" }) });
        const arm = rho > 10 ? rod(P, [0, cy, z], [q[0], q[1], z], 2.6, "hi") : "", bead = tint("src", ball(P, q, 6)), line = arrow([0, cy, Z], [q[0] * 0.94, cy + (q[1] - cy) * 0.94, Z + (q[2] - Z) * 0.94], P, "fe", 2.6);
        out.push(back ? bead + arm + line + col : col + line + arm + bead);
        const [ax, ay] = point.A(s), m = Math.hypot(ax, ay); if (m > 1e-9) { const l = squash(m, 6, 62); out.push(arrow(q, [q[0] + (ax / m) * l, q[1] - (ay / m) * l, q[2]], P, "fb", 3.2)); }
        return out.join("");
      } },
    ],
  };
  };
const V0 = [Math.sin((57 * Math.PI) / 180) * 0 + 0.54, 0.84];   // floor direction toward the reader, for front or back

// 3. Closed glass drum in a flow that spreads and fades with height.
RIGS.tank = () => {
  const U = 58, W = 336, H = 284, Z = 26, cy = -22;
  const P = bench(W, H, [[0, cy, Z + 2 * U + 34]], { azimuth: 57, elevation: 28 }), list = knobs(P, H / 2 - 20, [["a", "R"], ["h", "h"], ["k", "k"]], 44, -138), zed = (s) => Z + 14 + s.h * U;
  const sides = (s, front) => { const out = [], r = s.R * U; for (let i = 0; i < 16; i++) { const a = (TAU * (i + 0.5)) / 16, d = [Math.cos(a), Math.sin(a)], f = d[0] * V0[0] + d[1] * V0[1] > 0; if (f !== front) continue; for (const q of [0.12, 0.5, 0.88]) { const l = squash(10 * s.R * Math.exp(-s.k * s.h * q), 9, 46), z = Z + 14 + s.h * U * q; out.push(arrow([d[0] * r, cy + d[1] * r, z], [d[0] * (r + l), cy + d[1] * (r + l), z], P, "fe", 1.8)); } } return out.join(""); };
  const caps = (s, top) => { const out = [], l = squash(10 * (top ? Math.exp(-s.k * s.h) : 1), 9, 46), z = top ? zed(s) : Z + 14; for (const [r, n] of [[0, 1], [0.62, 7]]) for (let i = 0; i < n; i++) { const a = (TAU * i) / n + 0.4, x = Math.cos(a) * r * s.R * U, y = cy + Math.sin(a) * r * s.R * U; out.push(top ? arrow([x, y, z], [x, y, z + l], P, "fb", 1.8) : arrow([x, y, z], [x, y, z + Math.min(l, s.h * U * 0.45)], P, "fb", 1.8)); } return out.join(""); };
  return {
    P, drag: { id: "R", axis: [1, 0, 0], unit: U },
    label: "A closed glass drum stands in a flow that spreads outward and fades with height. Blue arrows go in through the bottom and out through the top. Red arrows go out through the curved side.",
    tags: (s) => [["Top", [0, cy, zed(s)]], ["Curved side", [s.R * U * 0.62, cy + s.R * U * 0.78, Z + 14 + s.h * U * 0.5]], ["Bottom", [-s.R * U * 0.7, cy + s.R * U * 0.2, Z + 14]]],
    layers: [
      { key: () => 0, draw: () => base(P, W, H) + S(K.cylinder(0, cy, 104, 0, 5, P, 90, 0.8), { tone: "mid" }) + L(K.ring(0, cy, 58, 5, P, 70) + K.ring(0, cy, 87, 5, P, 80), { tone: "lo" }) + byDepth(P, [0.6, 2.7, 4.8].map((a) => [Math.cos(a) * 24, cy + Math.sin(a) * 24])).map(([x, y]) => S(K.cylinder(x, y, 4, 5, Z + 5, P, 20), { tone: "mid" })).join("") + S(K.cylinder(0, cy, 34, Z + 10, 4, P, 60, 0.6), { tone: "mid" }) },
      { key: (s) => [s.R, s.h, s.k], draw: (s) => { const r = s.R * U, z = zed(s), z0 = Z + 14; return sides(s, false) + flat(P, circlePts(0, cy, z0, r), "glass strong") + caps(s, false) + `<g class="see">${S(K.cylinder(0, cy, r, z0, s.h * U, P, 80), { tone: "hi", crease: "none" })}</g>` + L(K.ring(0, cy, r, z, P, 80) + K.sideArc(0, cy, r, z0, P, 60), { tone: "hi" }) + caps(s, true) + sides(s, true); } },
      ...knobLayers(P, list),
      ...dialLayers(P, 132, H / 2 - 28, 22, "net", "fk", tank.net, (s) => Math.max(1, niceTop(tank.net(s)))),
    ],
  };
};

// 4. Electrostatic separator: hopper, two plates, two streams, bins.
RIGS.sorter = () => {
  const U = 104, W = 372, H = 196, Z0 = 22;
  const P = bench(W, H, [[-168, -40, Z0 + 1.25 * U + 34], [0, -10, Z0 + 1.2 * U + 58]], { azimuth: 64, elevation: 20 }), list = knobs(P, H / 2 - 20, [["E", "E"], ["Q", "q"], ["h", "h"]], 44, -158), top = (s) => Z0 + s.h * U, lim = (x) => Math.max(-162, Math.min(162, x * U));
  return {
    P, animated: true, slow: 0.22, drag: null,
    label: "Grains fall from a hopper between two tall charged plates. Positive grains drift one way and negative grains the other, and land in separate trays. A ruler shows how far apart they land.",
    tags: (s) => [["Hopper", [0, -10, top(s) + 28]], ["Positive plate", [-168, -10, Z0 + 96]], ["Phosphate, positive", [lim(sorter.shift(s)), -10, Z0 + 4]], ["Quartz, negative", [lim(-sorter.shift(s)), -10, Z0 + 4]]],
    layers: [
      { key: () => 0, draw: () => base(P, W, H) + ruler(P, -160, 160, 36, U / 10, 5) + block(P, -8, -78, 16, 12, 0, 6, "mid") + S(K.slabOf({ x: -3, y: -75, w: 6, d: 6, r: 1 }, 6, Z0 + 1.2 * U + 30, P, 3), { tone: "mid" }) },
      { key: () => 1, draw: () => { const p = { x: -172, y: -52, w: 6, d: 84, r: 1.5 }; return block(P, -178, -56, 18, 92, 0, 8, "mid", 3) + S(K.slabOf(p, 8, Z0 + 1.2 * U - 8, P, 3, 0.6), { tone: "hi" }) + signs([0.2, 0.4, 0.6, 0.8].map((f) => { const [x, y] = K.iso([-166, -10, Z0 + f * 125], P); return `M${n1(x - 5)} ${n1(y)}h10M${n1(x)} ${n1(y - 5)}v10`; }).join("")); } },
      { key: (s) => s.E, draw: (s) => { const l = squash(s.E, 4e5, 46), out = []; for (const x of [-120, -40, 40, 110]) for (const q of [0.25, 0.6, 0.95]) out.push(arrow([x - l / 2, -40, Z0 + q * 120], [x + l / 2, -40, Z0 + q * 120], P, "fe", 1.8)); return `<g class="soft">${out.join("")}</g>`; } },
      { key: (s) => [s.E, s.q, s.h], draw: (s) => { const x = lim(sorter.shift(s)), tray = (c) => { const pl = { x: c - 14, y: -28, w: 28, d: 36, r: 2 }; return S(K.slabOf(pl, 1, 12, P, 3, 0.6), { tone: "hi" }) + `<path class="bowl" d="${K.planOutline(K.insetPlan(pl, 3), 13, P)}"/>`; }; return tray(-x) + (x > 26 ? "" : "") + tray(x) + stroke([[0, -10, top(s)], [-x, -10, 14]], P, "gs thin") + stroke([[0, -10, top(s)], [x, -10, 14]], P, "gs thin"); } },
      { key: (s, u) => [s.E, s.q, s.h, u.angle.toFixed(3)], draw: (s, u) => { const out = [], n = 7, x = sorter.shift(s), sg = []; for (let i = 0; i < n; i++) { const f = (u.angle / TAU + i / n) % 1, z = top(s) - f * f * (top(s) - 14); for (const k of [-1, 1]) { const c = [lim(k * x * f * f), -10, z]; out.push(k > 0 ? tint("src", ball(P, c, 3.8)) : ball(P, c, 3.8, "mid")); const [a, b] = K.iso(c, P); sg.push(`M${n1(a - 2)} ${n1(b)}h4` + (k > 0 ? `M${n1(a)} ${n1(b - 2)}v4` : "")); } } return out.join("") + signs(sg.join("")); } },
      { key: (s) => s.h, draw: (s) => { const z = top(s) + 2, sq = (r, zz) => [[-r, -10 - r, zz], [r, -10 - r, zz], [r, -10 + r, zz], [-r, -10 + r, zz]], a = sq(6, z), b = sq(20, z + 26); return rod(P, [0, -72, z + 20], [0, -30, z + 20], 2.6) + flat(P, [a[1], a[2], b[2], b[1]], "iso-shade edge").replace("<path", '<path data-shade="1"') + flat(P, [a[3], a[2], b[2], b[3]], "iso-shade edge").replace("<path", '<path data-shade="3"') + flat(P, b, "iso-top edge") + flat(P, sq(15, z + 26), "bowl"); } },
      { key: () => 2, draw: () => { const p = { x: 166, y: -52, w: 6, d: 84, r: 1.5 }; return block(P, 160, -56, 18, 92, 0, 8, "mid", 3) + `<g class="see">${S(K.slabOf(p, 8, Z0 + 1.2 * U - 8, P, 3, 0.6), { tone: "hi" })}</g>` + signs([0.2, 0.4, 0.6, 0.8].map((f) => { const [x, y] = K.iso([172, -10, Z0 + f * 125], P); return `M${n1(x - 5)} ${n1(y)}h10`; }).join("")); } },
      ...knobLayers(P, list),
      ...dialLayers(P, 152, H / 2 - 28, 22, "m", "fk", sorter.gap, (s) => niceTop(sorter.gap(s))),
    ],
  };
};

// 5. Van de Graaff generator.
RIGS.graaff = () => {
  const W = 350, H = 230, X = -46, cy = -20, zt = 190, R = 50;
  const P = bench(W, H, [[X, cy, zt + 62], [X + 40, cy, zt + 40]], { azimuth: 58, elevation: 20 }), list = knobs(P, H / 2 - 20, [["\u03c1", "p"], ["u", "u"], ["w", "w"], ["t", "t"], ["R", "R"]], 38, -148), half = (s) => 5 + s.w * 90;
  const strip = (s, x) => flat(P, [[x, cy - half(s), 26], [x, cy + half(s), 26], [x, cy + half(s), zt], [x, cy - half(s), zt]], "belt edge");
  return {
    P, animated: true, rate: (s) => 0.05 * s.u, drag: null,
    label: "A moving belt runs from a motor in the base up into a hollow metal dome. The belt carries positive charge up. The dome collects it, and some leaks back to ground through the supports.",
    tags: (s) => [["Dome", [X, cy, zt + 44]], ["Belt", [X + 15, cy, 100]], ["Charging comb", [X + 40, cy, 44]], ["Leak to ground", [X - 40, cy - 22, 96]]],
    layers: [
      { key: () => 0, draw: () => base(P, W, H) + block(P, X - 52, cy - 46, 104, 92, 0, 14, "mid", 6, 1) + screwsAt(P, K.corners({ x: X - 52, y: cy - 46, w: 104, d: 92 }, 6).map(([x, y]) => [x, y, 14])) + S(K.cylinder(X - 40, cy - 22, 5, 14, zt - 20, P, 26), { tone: "mid", inner: L(Array.from({ length: 9 }, (_, i) => K.sideArc(X - 40, cy - 22, 5, 28 + i * 17, P)).join(""), { tone: "lo" }) }) },
      { key: (s) => s.w, draw: (s) => rod(P, [X, cy - 34, 26], [X, cy + 34, 26], 11, "hi") + strip(s, X - 11) },
      { key: (s) => s.w, draw: (s) => rod(P, [X, cy - half(s) - 3, 26], [X, cy + half(s) + 3, 26], 11.5, "hi") + strip(s, X + 11.5) },
      { key: (s, u) => [s.w, s.p, u.angle.toFixed(3)], draw: (s, u) => { const h = half(s), rows = Math.round(3 + squash(s.p, 2e-7, 9)), cols = Math.max(1, Math.round(h / 5)); let d = ""; for (let i = 0; i < rows; i++) for (let j = 0; j < cols; j++) { const z = 34 + (((i + (j % 2) * 0.5) / rows + u.angle / TAU) % 1) * (zt - 62), [x, y] = K.iso([X + 11.5, cy - h + (2 * h * (j + 0.5)) / cols, z], P); d += `M${n1(x - 3)} ${n1(y)}h6M${n1(x)} ${n1(y - 3)}v6`; } return signs(d); } },
      { key: () => 1, draw: () => S(K.cylinder(X + 44, cy, 4, 14, 32, P, 20), { tone: "mid" }) + rod(P, [X + 44, cy, 44], [X + 20, cy, 44], 1.8, "hi") + S(K.cylinder(X + 40, cy + 26, 5, 14, zt - 20, P, 26), { tone: "mid", inner: L(Array.from({ length: 9 }, (_, i) => K.sideArc(X + 40, cy + 26, 5, 28 + i * 17, P)).join(""), { tone: "lo" }) }) },
      { key: (s) => [s.p, s.u, s.w, s.t, s.R], draw: (s) => { const V = G.viewOf(P), v = graaff.now(s), n = Math.round(squash(v, 2e5, 60)); let d = ""; for (const p of fib(120).filter((q) => G.dot3(q, V) > 0.15 && q[2] > -0.6).slice(0, n)) { const [x, y] = K.iso([X + p[0] * R, cy + p[1] * R, zt + 10 + p[2] * R], P); d += `M${n1(x - 3)} ${n1(y)}h6M${n1(x)} ${n1(y - 3)}v6`; } return S(K.cylinder(X, cy, 24, zt - 44, 5, P, 40), { tone: "mid" }) + ball(P, [X, cy, zt + 10], R) + signs(d); } },
      { key: (s, u) => [graaff.now(s) > graaff.limit, Math.floor(u.angle * 4)], draw: (s, u) => { const x = 108, out = [S(K.cylinder(x, cy, 16, 0, 6, P, 36, 0.6), { tone: "mid" }), S(K.cylinder(x, cy, 4, 6, zt - 24, P, 20), { tone: "mid" }), ball(P, [x, cy, zt - 6], 18)]; if (graaff.now(s) > graaff.limit) out.push(stroke(Array.from({ length: 9 }, (_, i) => [X + R + ((x - 18 - X - R) * i) / 8, cy, zt + 4 - i + (i % 8 ? 9 * Math.sin(i * 2.4 + Math.floor(u.angle * 4) * 1.7) : 0)]), P, "spark")); return out.join(""); } },
      ...knobLayers(P, list),
      ...dialLayers(P, 142, H / 2 - 28, 22, "V", "fe", graaff.now, (s) => niceTop(graaff.now(s))),
    ],
  };
};

// 6. Electrohydrodynamic pump with a standpipe.
RIGS.pump = () => {
  const W = 372, H = 196, Z = 62, r = 30, cy = -18, D = (s) => 40 + s.d * 11000;
  const P = bench(W, H, [[128, cy, 214]], { azimuth: 62, elevation: 24 }), list = knobs(P, H / 2 - 20, [["\u03c1", "p"], ["V", "V"], ["d", "d"]], 44, -156), F = G.frameAlong([0, cy, Z], [1, 0, 0]), x0 = -104, top = (s) => 88 + Math.min(112, squash(pump.head(s), 0.12, 150));
  const grid = (x) => tint("copper", S(G.solidOf([[x - 2, r + 5], [x + 2, r + 5]], F, P), { tone: "hi" })) + L([-0.6, -0.2, 0.2, 0.6].map((f) => { const h = r * Math.sqrt(1 - f * f); return poly([[x + 2, cy + f * r, Z - h], [x + 2, cy + f * r, Z + h]], P) + poly([[x + 2, cy - h, Z + f * r], [x + 2, cy + h, Z + f * r]], P); }).join(""), { tone: "mid", free: true });
  return {
    P, animated: true, slow: 0.16, drag: { id: "d", axis: [1, 0, 0], unit: 11000 },
    label: "A glass pipe filled with oil has two wire-mesh electrodes in it. Charges leave the left mesh and are pulled to the right one, dragging the oil along. The oil rises in a standpipe to show the pressure.",
    tags: (s) => [["Injecting electrode", [x0, cy, Z + r + 4]], ["Collecting electrode", [x0 + D(s), cy, Z + r + 4]], ["Standpipe", [128, cy, top(s)]]],
    layers: [
      { key: () => 0, draw: () => base(P, W, H) + [-138, 74].map((x) => block(P, x - 10, cy - 24, 20, 48, 0, Z - r + 2, "mid", 3)).join("") + S(G.solidOf([[-156, r + 7], [-148, r + 7]], F, P), { tone: "mid" }) },
      { key: () => 1, draw: () => `<g class="plastic oil">${S(G.solidOf([[-148, r], [106, r]], F, P), { tone: "hi", crease: "none" })}</g>` },
      { key: (s) => [s.d, 0], draw: () => grid(x0) },
      { key: (s, u) => [s.p, s.V, s.d, u.angle.toFixed(3)], draw: (s, u) => {
        const out = [], n = Math.round(6 + squash(s.p, 0.03, 26)), w = D(s) - 6; let d = "";
        for (let i = 0; i < n; i++) { const f = (((i * 0.618) % 1) + u.angle / TAU) % 1, a = ((i * 0.37) % 1) * 2 - 1, b = ((i * 0.71) % 1) * 2 - 1, q = 0.72 * r, [x, y] = K.iso([x0 + 4 + w * f, cy + a * q * 0.8, Z + b * q * 0.8], P); d += `M${n1(x - 3)} ${n1(y)}h6M${n1(x)} ${n1(y - 3)}v6`; }
        for (const f of [0.12, 0.38, 0.64, 0.9]) { const E = pump.E(s, s.d * f), l = squash(E, 6e6, 34), x = x0 + D(s) * f; out.push(arrow([x - l / 2, cy + r * 0.7, Z + r * 0.72], [x + l / 2, cy + r * 0.7, Z + r * 0.72], P, "fe", 2.4)); }
        return signs(d) + out.join("");
      } },
      { key: (s) => s.d, draw: (s) => grid(x0 + D(s)) },
      { key: (s) => [s.p, s.V], draw: (s) => { const z = top(s); return S(G.solidOf([[106, r + 6], [150, r + 6]], F, P), { tone: "mid" }) + `<g class="plastic oil">${S(K.cylinder(128, cy, 9, Z + r - 6, z - Z - r + 6, P, 30), { tone: "hi" })}</g><g class="see">${S(K.cylinder(128, cy, 11, Z + r - 6, 210 - Z - r + 6, P, 34), { tone: "hi", crease: "none" })}</g>` + L(Array.from({ length: 8 }, (_, i) => K.sideArc(128, cy, 11, 100 + i * 14, P)).join(""), { tone: "lo" }) + arrow([154, cy, Z], [154 + squash(pump.P(s), 500, 26), cy, Z], P, "fk", 4); } },
      ...knobLayers(P, list),
      ...dialLayers(P, 150, H / 2 - 28, 22, "Pa", "fk", pump.P, (s) => niceTop(pump.P(s))),
    ],
  };
};

// 7. Solenoid on a cradle, with a probe that slides along its axis.
RIGS.coil = () => {
  const U = 224, W = 384, H = 200, Z = 66, cy = -20, X0 = -110;
  const P = bench(W, H, [[-60, cy, Z + 56]], { azimuth: 62, elevation: 27 }), list = knobs(P, H / 2 - 20, [["N", "N"], ["I", "I"], ["l", "l"], ["a", "a"], ["z", "z"]], 38, -162), F = G.frameAlong([X0, cy, Z], [1, 0, 0]);
  return {
    P, drag: { id: "z", axis: [1, 0, 0], unit: U },
    label: "A long coil of wire lies on a cradle. A probe on a thin rail slides through its middle. Blue arrows along the axis show how strong the field is at each place, and how it weakens past the ends.",
    tags: (s) => [["Winding", [X0 + s.l * U * 0.3, cy, Z + s.a * U]], ["Field probe", [X0 + s.z * U, cy, Z]], ["Left end, z = 0", [X0, cy + s.a * U * 0.7, Z - s.a * U * 0.7]]],
    layers: [
      { key: () => 0, draw: () => base(P, W, H) + ruler(P, X0 - 0.2 * U, X0 + 1.2 * U, 32, U / 20, 4) + [X0 - 0.2 * U - 8, X0 + 1.2 * U + 8].map((x) => post(P, x, cy, 4, 0, Z - 3)).join("") },
      { key: (s) => [s.l, s.a], draw: (s) => [0.12, 0.88].map((f) => block(P, X0 + s.l * U * f - 6, cy - 22, 12, 44, 0, Math.max(5, Z - s.a * U - 1), "mid", 3)).join("") + rod(P, [X0 - 0.2 * U - 8, cy, Z], [X0, cy, Z], 1.6) },
      { key: (s) => [s.l, s.a, s.N], draw: (s) => { const r = s.a * U, n = Math.round(10 + squash(s.N, 1500, 44) * s.l), len = s.l * U, out = [], back = Array.from({ length: n }, (_, i) => (len * (i + 0.5)) / n); out.push(`<g class="see">${S(G.solidOf([[0, r], [len, r]], F, P), { tone: "hi", crease: "none" })}</g>`, `<path class="turns" style="stroke-width:${Math.min(3, (len / n) * 0.62).toFixed(1)}" d="${back.map((x) => G.arcOf(F, x, r + 0.8, P, { least: -0.02 })).join("")}"/>`, tint("copper", S(G.solidOf([[-3, r + 3], [0, r + 3]], F, P), { tone: "hi" }) + S(G.solidOf([[len, r + 3], [len + 3, r + 3]], F, P), { tone: "hi" }))); return out.join(""); } },
      { key: (s) => [s.N, s.I, s.l, s.a], draw: (s) => { const out = []; for (let i = 0; i <= 13; i++) { const z = -0.18 + (1.36 * i) / 13, H1 = coil.H(s, z), l = squash(H1, 60, 24); if (l < 1.5) continue; out.push(arrow([X0 + z * U - l / 2, cy, Z], [X0 + z * U + l / 2, cy, Z], P, "fb", 1.4 + squash(H1, 120, 2.4))); } return out.join(""); } },
      { key: (s) => [s.z, s.l], draw: (s) => rod(P, [X0 + s.l * U + 4, cy, Z], [X0 + 1.2 * U + 8, cy, Z], 1.6) + ball(P, [X0 + s.z * U, cy, Z], 5.4, "hi", true) + stroke([[X0 + s.z * U, 32, 0.8], [X0 + s.z * U, 41, 0.8]], P, "gs path") },
      ...knobLayers(P, list),
      ...dialLayers(P, 158, H / 2 - 28, 22, "H", "fb", (s) => coil.H(s), (s) => niceTop(coil.ideal(s))),
    ],
  };
};

// 8. Three-legged iron core with a gap in the middle leg.
RIGS.core = () => {
  const W = 356, H = 210, U = 1000, z0 = 10, y0 = -44;
  const P = bench(W, H, [[-110, 0, 172]], { azimuth: 62, elevation: 25 }), list = knobs(P, H / 2 - 20, [["I", "I"], ["\u03bc", "m"], ["g", "g"], ["A", "A"]], 42, -150);
  const g = (s) => { const w = Math.sqrt(s.A) * U * 0.9, D = 44, zb = z0 + w / 2, zt = zb + 100, gz = zb + 56; return { w, D, zb, zt, gz, top: gz + s.g * U, f: y0 + D + 0.4 }; };
  return {
    P, drag: { id: "g", axis: [0, 0, 1], unit: U },
    label: "A three-legged iron core stands upright. A coil on the middle leg drives magnetic flux up through a gap. The flux splits at the top, comes down both outer legs and joins again at the bottom.",
    tags: (s) => { const c = g(s); return [["Air gap", [0, c.f, (c.gz + c.top) / 2 + 1]], ["Coil", [0, c.f + 9, c.zb + 34]], ["Outer leg", [100, c.f, c.zb + 60]], ["Outer leg", [-100, c.f, c.zb + 60]]]; },
    layers: [
      { key: () => 0, draw: () => base(P, W, H) + [-80, 80].map((x) => block(P, x - 14, y0 - 8, 28, 60, 0, z0, "mid", 3)).join("") },
      { key: (s) => [s.A, s.g], draw: (s) => {
        const { w, D, zb, zt, gz, top } = g(s), leg = (x, a, b) => S(K.slabOf({ x: x - w / 2, y: y0, w, d: D, r: 1 }, a, b - a, P, 3, 0.6), { tone: "hi" }), out = [S(K.slabOf({ x: -100 - w / 2, y: y0, w: 200 + w, d: D, r: 1 }, z0, w, P, 3, 0.6), { tone: "hi" })], c = { x: -w / 2 - 8, y: y0 - 8, w: w + 16, d: D + 16, r: 8 }, cz = zb + w / 2 + 3, ch = Math.max(14, gz - cz - 6);
        out.push(leg(-100, z0 + w, zt - w / 2), leg(0, z0 + w, cz + 1), tint("copper", S(K.slabOf(c, cz, ch, P, 6, 1.6), { tone: "hi", inner: L(Array.from({ length: 9 }, (_, i) => K.sideSeam(c, cz + (ch * (i + 1)) / 10, P, 6)).join(""), { tone: "mid" }) })), leg(0, cz + ch, gz)); return out.join("");
      } },
      { key: (s) => [s.A, s.g, s.I, s.m], draw: (s) => { const { w, D, gz, top } = g(s), out = []; if (top - gz > 1.5) for (const x of [-0.3, 0, 0.3]) for (const y of [0.25, 0.75]) out.push(arrow([x * w, y0 + D * y, gz], [x * w, y0 + D * y, top], P, "fb", 1 + squash(core.B(s), 1, 2))); return out.join(""); } },
      { key: (s) => [s.A, s.g], draw: (s) => { const { w, D, zt, top } = g(s), leg = (x, a, b) => S(K.slabOf({ x: x - w / 2, y: y0, w, d: D, r: 1 }, a, b - a, P, 3, 0.6), { tone: "hi" }); return leg(0, top, zt - w / 2) + leg(100, z0 + w, zt - w / 2) + S(K.slabOf({ x: -100 - w / 2, y: y0, w: 200 + w, d: D, r: 1 }, zt - w / 2, w, P, 3, 0.6), { tone: "hi" }) + screwsAt(P, [-100, 0, 100].map((x) => [x, y0 + D / 2, zt + w / 2])); } },
      { key: (s) => [s.A, s.g, s.I, s.m], draw: (s) => { const { f, zb, zt } = g(s), b = squash(core.B(s), 1, 1), a = (p, q, k) => { const l = 0.2 + 0.8 * b, m = p.map((v, i) => (v + q[i]) / 2); return arrow(m.map((v, i) => v + ((p[i] - q[i]) * l) / 2), m.map((v, i) => v + ((q[i] - p[i]) * l) / 2), P, "fb", 1.6 + k * b); }; if (core.B(s) < 1e-6) return ""; return [-1, 1].map((k) => a([k * 14, f, zt], [k * 86, f, zt], 2.4) + a([k * 100, f, zt - 22], [k * 100, f, zb + 22], 2.4) + a([k * 86, f, zb], [k * 14, f, zb], 2.4)).join(""); } },
      ...knobLayers(P, list),
      ...dialLayers(P, 142, H / 2 - 28, 22, "B", "fb", core.B, (s) => niceTop(core.B(s))),
    ],
  };
};

// 9. Bar on two rails.
RIGS.rails = () => {
  const U = 1200, W = 372, H = 262, Z = 26, X0 = -118, cy = -26;
  const P = bench(W, H, [Z + 60], { azimuth: 58, elevation: 36 }), list = knobs(P, H / 2 - 20, [["B", "B"], ["\u2113", "l"], ["y", "y"], ["u", "u"], ["\u03c9", "w"]], 38, -158);
  return {
    P, animated: true, slow: 0.22, drag: { id: "y", axis: [1, 0, 0], unit: U },
    label: "A copper bar lies across two copper rails that join at a voltmeter. Blue arrows show a magnetic field through the loop, growing, shrinking and turning over. A dark arrow shows how the bar slides.",
    tags: (s) => [["Sliding bar", [X0 + s.y * U, cy, Z + 9]], ["Rail", [X0 + 0.2 * U, cy + (s.l * U) / 2, Z + 4]], ["Voltmeter", [X0 - 28, cy, Z + 34]]],
    layers: [
      { key: () => 0, draw: () => base(P, W, H) },
      { key: (s) => s.l, draw: (s) => { const h = (s.l * U) / 2; return byDepth(P, [-1, 1].flatMap((k) => [0.02, 0.1, 0.2].map((x) => [X0 + x * U, cy + k * h]))).map(([x, y]) => post(P, x, y, 3.4, 0, Z)).join("") + block(P, X0 - 44, cy - 24, 32, 48, 0, Z + 8, "mid", 4, 1) + tint("copper", [-1, 1].map((k) => S(K.slabOf({ x: X0 - 6, y: cy + k * h - 3, w: 0.21 * U + 8, d: 6, r: 1.5 }, Z, 5, P, 3, 0.5), { tone: "hi" })).join("") + S(K.slabOf({ x: X0 - 6, y: cy - h, w: 5, d: 2 * h, r: 1 }, Z, 5, P, 3, 0.5), { tone: "hi" })); } },
      { key: (s) => [s.y, s.l], draw: (s) => { const h = (s.l * U) / 2; return flat(P, [[X0, cy - h + 3, Z + 5], [X0 + s.y * U, cy - h + 3, Z + 5], [X0 + s.y * U, cy + h - 3, Z + 5], [X0, cy + h - 3, Z + 5]], "loopb"); } },
      { key: (s, u) => [s.B, s.l, u.angle.toFixed(3)], draw: (s, u) => { const out = [], h = (s.l * U) / 2, v = squash(s.B, 4e-3, 58) * Math.cos(u.angle), rows = Math.max(1, Math.round((2 * h) / 34)); for (let i = 0; i < 7; i++) for (let j = 0; j < rows; j++) { const x = X0 + 14 + i * 35, y = cy - h + (2 * h * (j + 0.5)) / rows, z = Z + 8; if (Math.abs(v) > 2) out.push(v > 0 ? arrow([x, y, z], [x, y, z + v], P, "fb", 1.7) : arrow([x, y, z - v], [x, y, z], P, "fb", 1.7)); } return out.join(""); } },
      { key: (s) => [s.y, s.l, s.u], draw: (s) => { const h = (s.l * U) / 2, x = X0 + s.y * U, l = squash(s.u, 15, 60); return tint("copper", rod(P, [x, cy - h - 12, Z + 9], [x, cy + h + 12, Z + 9], 4.4, "hi")) + (l > 2 ? arrow([x + 6, cy, Z + 9], [x + 6 + l, cy, Z + 9], P, "fk", 3.6) : ""); } },
      { key: (s, u) => [rails.at(s, u.angle).toPrecision(3), s.B], draw: (s, u) => { const x = X0 - 28, z = Z + 8, a = (rails.at(s, u.angle) / (rails.peak(s) || 1)) * 1.1; return S(K.cylinder(x, cy, 17, z, 5, P, 44, 0.6), { tone: "hi" }) + L(K.ring(x, cy, 13.5, z + 5, P, 40), { tone: "lo" }) + tint("fe", stroke([[x, cy, z + 5.4], [x + 12 * Math.sin(a), cy - 12 * Math.cos(a), z + 5.4]], P, "ar")); } },
      ...knobLayers(P, list),
      ...dialLayers(P, 148, H / 2 - 28, 22, "V", "fe", (s, u) => rails.at(s, u.angle), (s) => niceTop(rails.peak(s))),
    ],
  };
};

// 10. Coaxial cable cut across, with the current drawn where it flows.
RIGS.coax = () => {
  const U = 7600, W = 360, H = 226, Z = 112, X = 34, cy = -14;
  const P = bench(W, H, [[-60, cy, Z + 100], [X, cy, Z + 100]], { azimuth: 38, elevation: 22 }), list = knobs(P, H / 2 - 20, [["f", "f"], ["a", "a"], ["b", "b"], ["t", "t"], ["L", "L"]], 38, -152), F = G.frameAlong([0, cy, Z], [1, 0, 0]);
  const disc = (r) => Array.from({ length: 73 }, (_, i) => [X, cy + r * Math.cos((TAU * i) / 72), Z + r * Math.sin((TAU * i) / 72)]), ringOf = (r0, r1, cls, st) => `<path class="${cls}" style="${st || ""}" fill-rule="evenodd" d="${poly(disc(r1), P, true)}${r0 > 0.2 ? poly(disc(r0), P, true) : ""}"/>`;
  return {
    P, drag: null,
    label: "The cut end of a thick coaxial cable, enlarged. The orange shading shows where the current flows in the center conductor and in the shield. At high frequency only two thin skins that face each other are left.",
    tags: (s) => [["Center conductor", [X, cy, Z]], ["Insulation", [X, cy + ((s.a + s.b) / 2) * U * 0.71, Z + ((s.a + s.b) / 2) * U * 0.71]], ["Shield", [X, cy - (s.b + s.t / 2) * U * 0.71, Z + (s.b + s.t / 2) * U * 0.71]]],
    layers: [
      { key: () => 0, draw: () => base(P, W, H) },
      { key: (s) => [s.b, s.t], draw: (s) => { const r = (s.b + s.t) * U; return [-72, 6].map((x) => block(P, x - 9, cy - 34, 18, 68, 0, Math.max(4, Z - r + 3), "mid", 3)).join("") + tint("jacket", S(G.solidOf([[-104, r + 4], [6, r + 4]], F, P), { tone: "hi" })) + tint("copper", S(G.solidOf([[6, r], [X, r]], F, P), { tone: "hi" })); } },
      { key: (s) => [s.f, s.a, s.b, s.t], draw: (s) => {
        const a = s.a * U, b = s.b * U, c = (s.b + s.t) * U, d = coax.d(s), out = [ringOf(0, c, "cu edge"), ringOf(a, b, "insul edge"), ringOf(0, a, "cu edge")], n = 14;
        for (let i = 0; i < n; i++) { const q0 = i / n, q1 = (i + 1) / n, eI = Math.exp((-q0 * s.a) / d), eO = Math.exp((-q0 * s.t) / d); if (eI > 0.02) out.push(ringOf(a * (1 - q1), a * (1 - q0), "heat", `opacity:${(0.85 * eI).toFixed(2)}`)); if (eO > 0.02) out.push(ringOf(b + (c - b) * q0, b + (c - b) * q1, "heat", `opacity:${(0.85 * eO).toFixed(2)}`)); }
        out.push([[a - 0.8, a], [b, b + 0.8]].map(([p, q]) => `<path class="skinline" d="${poly(disc((p + q) / 2), P, true)}"/>`).join("")); out.push(L(poly(disc(a), P, true) + poly(disc(b), P, true) + poly(disc(c), P, true), { tone: "hi" })); return out.join("");
      } },
      ...knobLayers(P, list),
      ...dialLayers(P, 146, H / 2 - 28, 22, "\u00d7", "fk", coax.ratio, (s) => niceTop(coax.ratio(s))),
    ],
  };
};

// 11. Slotted line with a travelling probe.
RIGS.slot = () => {
  const U = 860, W = 396, H = 196, Z = 40, XL = 150, cy = -22, len = 0.32;
  const P = bench(W, H, [[-126, cy, 128]], { azimuth: 63, elevation: 26 }), list = knobs(P, H / 2 - 20, [["R", "R"], ["X", "X"], ["Z", "Z"], ["f", "f"], ["x", "x"]], 38, -168), zz = 58;
  return {
    P, drag: { id: "x", axis: [-1, 0, 0], unit: U },
    label: "A long metal line with a slot along its top. A carriage with a probe slides over the slot and reads the voltage. A curve above the line shows the standing wave between the source on the left and the load on the right.",
    tags: (s) => [["Probe carriage", [XL - s.x * U, cy + 14, Z + 10]], ["Load", [XL + 16, cy, Z + 14]], ["Source", [XL - len * U - 16, cy, Z + 12]]],
    layers: [
      { key: () => 0, draw: () => base(P, W, H) + [-100, 20, 128].map((x) => post(P, x, cy, 5, 0, Z - 14)).join("") + block(P, XL - len * U - 28, cy - 18, 26, 36, 0, Z + 12, "mid", 4, 1) + block(P, XL - len * U - 4, cy - 14, len * U + 8, 28, Z - 14, 18, "hi", 2, 0.8) + `<path class="bowl" d="${K.planOutline({ x: XL - len * U + 2, y: cy - 2.4, w: len * U - 4, d: 4.8, r: 2.2 }, Z + 4, P)}"/>` + ruler(P, XL - len * U, XL, cy + 22, U / 100, 5) },
      { key: (s) => [s.R, s.X, s.Z], draw: (s) => block(P, XL + 4, cy - 14, 24, 28, 0, Z + 6, "mid", 4, 1) + tint("copper", S(K.cylinder(XL + 16, cy, 6 + squash(s.R, 60, 5), Z + 6, 8, P, 28, 0.6), { tone: "hi" })) },
      { key: (s) => [s.R, s.X, s.Z, s.f], draw: (s) => { const pts = Array.from({ length: 129 }, (_, i) => { const x = (len * i) / 128; return [XL - x * U, cy, zz + 34 * slot.V(s, x)]; }); return flat(P, [...pts, [XL - len * U, cy, zz], [XL, cy, zz]], "hump") + stroke(pts, P, "crest") + stroke([[XL, cy, zz], [XL - len * U, cy, zz]], P, "gs thin"); } },
      { key: (s) => [s.x, s.R, s.X, s.Z, s.f], draw: (s) => { const x = XL - s.x * U, pl = { x: x - 11, y: cy - 18, w: 22, d: 36, r: 3 }, z = zz + 34 * slot.V(s); return S(K.slabOf(pl, Z + 4, 8, P, 4, 0.8), { tone: "hi", lit: true }) + screwsAt(P, K.corners(pl, 4).map(([a, b]) => [a, b, Z + 12])) + S(K.cylinder(x, cy, 1.4, Z + 12, z - Z - 12, P, 12), { tone: "hi", lit: true }) + tint("src", ball(P, [x, cy, z], 4.4)); } },
      ...knobLayers(P, list),
      ...dialLayers(P, 164, H / 2 - 28, 22, "|V|", "fs", (s) => slot.V(s), () => 2),
    ],
  };
};

// 12. Pulse line: battery, switch, long line, load.
RIGS.bounce = () => {
  const W = 396, H = 190, Z = 22, x0 = -122, x1 = 124, cy = -24;
  const P = bench(W, H, [[-100, cy, 134]], { azimuth: 63, elevation: 25 }), list = knobs(P, H / 2 - 20, [["V", "V"], ["Rg", "Rg"], ["Z", "Z"], ["RL", "RL"], ["L", "L"]], 40, -168), k = (s) => 78 / Math.max(1e-9, bounce.peak(s), bounce.first(s)), T = (u) => (u.angle / TAU) * 8;
  return {
    P, animated: true, slow: 0.075, drag: null,
    label: "A battery and a switch feed one end of a long pair of wires, and a resistor sits at the other end. A raised profile over the wires shows the voltage at every point as the step runs to the load and bounces back.",
    tags: () => [["Battery and source resistor", [-152, cy, 40]], ["Line", [0, cy + 9, Z + 3]], ["Load resistor", [154, cy, 34]]],
    layers: [
      { key: () => 0, draw: () => base(P, W, H) + block(P, -176, cy - 24, 46, 48, 0, 30, "mid", 4, 1) + tint("copper", S(K.cylinder(-164, cy - 10, 4, 30, 5, P, 20), { tone: "hi" }) + S(K.cylinder(-164, cy + 10, 4, 30, 5, P, 20), { tone: "hi" })) + [-90, -30, 30, 90].map((x) => block(P, x - 4, cy - 15, 8, 30, 0, Z - 2, "mid", 2)).join("") + tint("copper", [-9, 9].map((y) => rod(P, [-130, cy + y, Z], [132, cy + y, Z], 2.2, "hi")).join("")) },
      { key: (s) => s.Rg, draw: (s) => S(G.solidOf([[0, 4 + squash(s.Rg, 100, 4)], [26, 4 + squash(s.Rg, 100, 4)]], G.frameAlong([-154, cy, 38], [1, 0, 0]), P), { tone: "hi", lit: true }) },
      { key: (s) => s.RL, draw: (s) => block(P, 132, cy - 20, 44, 40, 0, 24, "mid", 4, 1) + S(G.solidOf([[0, 4 + squash(s.RL, 100, 6)], [28, 4 + squash(s.RL, 100, 6)]], G.frameAlong([154, cy - 14, 34], [0, 1, 0]), P), { tone: "hi", lit: true }) },
      { key: (s, u) => [s.V, s.Rg, s.Z, s.RL, u.angle.toFixed(3)], draw: (s, u) => {
        const n = 120, t = T(u), y = cy, z0 = Z + 10, c = k(s), pts = Array.from({ length: n + 1 }, (_, i) => [x0 + ((x1 - x0) * i) / n, y, z0 + c * bounce.at(s, i / n, t)]), out = [];
        const f = bounce.final(s), z = z0 + c * f; out.push(flat(P, [...pts, [x1, y, z0], [x0, y, z0]], "hump"), stroke(pts, P, "crest"), stroke([[x0, y, z0], [x1, y, z0]], P, "gs thin"), stroke([[x0, y, z], [x1, y, z]], P, "rule3"));
        const m = Math.floor(t), q = t - m, fx = x0 + (x1 - x0) * (m % 2 ? 1 - q : q), dir = m % 2 ? -1 : 1; out.push(arrow([fx, y, z0 + c * Math.max(bounce.first(s), f) + 14], [fx + dir * 22, y, z0 + c * Math.max(bounce.first(s), f) + 14], P, "fk", 2.6)); return out.join("");
      } },
      ...knobLayers(P, list),
      ...dialLayers(P, 164, H / 2 - 26, 21, "V", "fs", (s, u) => bounce.load(s, T(u)), (s) => niceTop(bounce.peak(s))),
    ],
  };
};

// 13. Copper box resonator with its lid off.
RIGS.cavity = () => {
  const U = 1050, W = 366, H = 260, Z = 20, cy = -26;
  const P = bench(W, H, [[-60, cy, Z + 92]], { azimuth: 58, elevation: 36 }), list = knobs(P, H / 2 - 20, [["a", "a"], ["b", "b"], ["c", "c"], ["\u03b5", "e"]], 42, -156);
  const g = (s) => ({ c: s.c * U, a: s.a * U, b: s.b * U, x: (-s.c * U) / 2, y: cy - (s.a * U) / 2 });
  return {
    P, animated: true, slow: 0.3, drag: { id: "c", axis: [1, 0, 0], unit: U / 2 },
    label: "A copper box with its lid off. Red arrows stand between floor and lid and show the electric field of the lowest mode, strongest in the middle and zero at the walls. Blue loops show the magnetic field, a quarter cycle later.",
    tags: (s) => { const q = g(s); return [["Copper wall", [q.x + q.c, cy, Z + q.b / 2]], ["Strongest E", [0, cy, Z + q.b + 4]], ["Coupling pin", [q.x + q.c * 0.12, cy, Z + 6]]]; },
    layers: [
      { key: () => 0, draw: () => base(P, W, H) },
      { key: (s) => [s.a, s.c], draw: (s) => [-1, 1].map((k) => block(P, k * s.c * U * 0.32 - 6, cy - s.a * U * 0.4, 12, s.a * U * 0.8, 0, Z - 4, "mid", 3)).join("") },
      { key: (s) => [s.a, s.b, s.c], draw: (s) => { const { a, b, c, x, y } = g(s), w = (p, z, h) => S(K.slabOf(p, z, h, P, 2, 0.4), { tone: "hi" }); return tint("copper", w({ x: x - 5, y: y - 5, w: c + 10, d: a + 10, r: 1 }, Z - 4, 4) + w({ x: x - 5, y: y - 5, w: c + 10, d: 5, r: 0.5 }, Z, b) + w({ x: x - 5, y, w: 5, d: a, r: 0.5 }, Z, b)) + S(K.cylinder(x + c * 0.12, cy, 2.4, Z, Math.max(5, b * 0.35), P, 16), { tone: "hi", lit: true }); } },
      { key: (s, u) => [s.a, s.b, s.c, u.angle.toFixed(3)], draw: (s, u) => {
        const { a, b, c, x, y } = g(s), out = [], C = Math.cos(u.angle), Sn = Math.sin(u.angle), z = Z + b * 0.5;
        for (const q of [0.25, 0.55]) { const pts = []; for (let i = 0; i <= 60; i++) { const t = (TAU * i) / 60; let r = 0.5; for (let j = 0; j < 14; j++) { const f = Math.cos(Math.PI * r * Math.cos(t)) * Math.cos(Math.PI * r * Math.sin(t)); r += f > q ? 0.5 ** (j + 2) : -(0.5 ** (j + 2)); } pts.push([x + c / 2 + c * r * Math.cos(t), y + a / 2 + a * r * Math.sin(t), z]); } const w = 0.6 + 2.2 * Math.abs(Sn); out.push(`<g class="fb" style="opacity:${(0.15 + 0.85 * Math.abs(Sn)).toFixed(2)}"><path class="ar" style="stroke-width:${w.toFixed(1)}" d="${poly(pts, P, true)}"/></g>`); if (Math.abs(Sn) > 0.25) out.push(Sn > 0 ? arrow(pts[14], pts[17], P, "fb", w + 0.6) : arrow(pts[17], pts[14], P, "fb", w + 0.6)); }
        const nx = Math.max(5, Math.round(c / 17)), ny = Math.max(3, Math.round(a / 14));
        for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const p = (i + 0.5) / nx, q = (j + 0.5) / ny, l = b * 0.92 * Math.sin(Math.PI * p) * Math.sin(Math.PI * q) * C; if (Math.abs(l) < 2) continue; const X = x + c * p, Y = y + a * q; out.push(l > 0 ? arrow([X, Y, Z], [X, Y, Z + l], P, "fe", 1.6) : arrow([X, Y, Z - l], [X, Y, Z], P, "fe", 1.6)); }
        return out.join("");
      } },
      { key: (s) => [s.a, s.b, s.c], draw: (s) => { const { a, b, c, x, y } = g(s); return `<g class="see copper">${S(K.slabOf({ x: x - 5, y: y + a, w: c + 10, d: 5, r: 0.5 }, Z, b, P, 2, 0.4), { tone: "hi" })}${S(K.slabOf({ x: x + c, y, w: 5, d: a, r: 0.5 }, Z, b, P, 2, 0.4), { tone: "hi" })}</g>`; } },
      ...knobLayers(P, list),
      ...dialLayers(P, 146, H / 2 - 28, 22, "GHz", "fk", (s) => cavity.nth(s, 0) / 1e9, (s) => niceTop(cavity.nth(s, 0) / 1e9)),
    ],
  };
};

// 14. Row of dipoles on a turntable, with the pattern drawn round it.
RIGS.array = () => {
  const W = 350, H = 300, Z = 16, cy = -22, R = 118;
  const P = bench(W, H, [[0, cy, Z + 46]], { azimuth: 57, elevation: 42 }), list = knobs(P, H / 2 - 20, [["N", "N"], ["d", "d"], ["\u03b1", "p"], ["\u03b8", "o"]], 42, -146), gap = (s) => Math.min(58 * s.d, 150 / Math.max(1, Math.round(s.N) - 1));
  return {
    P, animated: true, slow: 0.35, drag: null,
    label: "A row of short antennas on a round table marked in degrees. A red shape around them shows how strong the field is in each direction. A dark arrow points in the direction being measured.",
    tags: (s) => [["Antenna element", [((Math.round(s.N) - 1) / 2) * gap(s), cy, Z + 14]], ["Field pattern", [R * 0.86 * array.all(s, array.best(s)) * Math.cos(array.best(s)), cy + R * 0.86 * array.all(s, array.best(s)) * Math.sin(array.best(s)), Z]], ["Direction \u03b8", [R * Math.cos(s.o), cy + R * Math.sin(s.o), Z + 2]]],
    layers: [
      { key: () => 0, draw: () => { const t = K.radialTicks(0, cy, R + 6, 72, 6, Z, [2.4, 4], P); return base(P, W, H) + S(K.cylinder(0, cy, 44, 0, 6, P, 50), { tone: "mid" }) + S(K.cylinder(0, cy, R + 9, 6, Z - 6, P, 100, 1), { tone: "hi" }) + L(K.ring(0, cy, R + 6, Z, P, 90) + t.minor + [0.25, 0.5, 0.75, 1].map((q) => K.ring(0, cy, R * q, Z, P, 80)).join(""), { tone: "lo" }) + L(t.major, { tone: "mid" }) + L(K.lineOnTop([-R, cy], [R, cy], Z, P), { tone: "mid" }); } },
      { key: (s) => [s.N, s.d, s.p], draw: (s) => { const pts = Array.from({ length: 361 }, (_, i) => { const o = (TAU * i) / 360, r = R * array.all(s, o); return [r * Math.cos(o), cy + r * Math.sin(o), Z + 0.5]; }); return flat(P, pts, "lobe2") + `<g class="fe"><path class="ar" style="stroke-width:2.6" d="${poly(pts, P, true)}"/></g>`; } },
      { key: (s) => s.o, draw: (s) => stroke([[0, cy, Z + 1], [R * Math.cos(s.o), cy + R * Math.sin(s.o), Z + 1]], P, "gs thin") },
      { key: (s, u) => [s.N, s.d, s.p, u.angle.toFixed(2)], draw: (s, u) => { const n = Math.round(s.N), g = gap(s), out = []; for (let i = 0; i < n; i++) { const x = (i - (n - 1) / 2) * g, q = Math.cos(u.angle + i * s.p); out.push(S(K.cylinder(x, cy, 3, Z, 12, P, 18), { tone: "mid" }), tint("copper", rod(P, [x, cy - 13, Z + 14], [x, cy + 13, Z + 14], 1.8, "hi")), Math.abs(q) > 0.1 ? arrow([x, cy - 9 * q, Z + 22], [x, cy + 9 * q, Z + 22], P, "fs", 2) : ""); } return out.join(""); } },
      { key: (s) => [s.N, s.d, s.p, s.o], draw: (s) => { const r = Math.max(8, R * array.all(s, s.o)); return arrow([0, cy, Z + 2], [r * Math.cos(s.o), cy + r * Math.sin(s.o), Z + 2], P, "fk", 3.4); } },
      ...knobLayers(P, list),
      ...dialLayers(P, 138, H / 2 - 28, 22, "%", "fe", (s) => 100 * array.all(s, s.o), () => 100),
    ],
  };
};

// 15. Radar dish, pulse and target.
RIGS.radar = () => {
  const W = 396, H = 190, X0 = -146, cy = -22, Z = 66, k = 0.5, tx = (s) => X0 + 58 + s.r * k;
  const P = bench(W, H, [[X0, cy, Z + 66]], { azimuth: 63, elevation: 23 }), list = knobs(P, H / 2 - 20, [["P", "P"], ["f", "f"], ["A", "A"], ["\u03c3", "o"], ["r", "r"]], 38, -168);
  return {
    P, animated: true, slow: 0.28, drag: { id: "r", axis: [1, 0, 0], unit: k },
    label: "A radar dish on a pedestal faces an aircraft over a scale marked in distance. A pulse travels out and spreads, strikes the aircraft, and a much weaker echo comes back. The model is not to scale.",
    tags: (s) => [["Dish", [X0 + 6, cy, Z + 24]], ["Pulse", [(X0 + tx(s)) / 2, cy, Z]], ["Target", [tx(s), cy, Z + 7]]],
    layers: [
      { key: () => 0, draw: () => base(P, W, H) + ruler(P, X0 + 58, X0 + 58 + 200, 32, 25 * k, 4) + S(K.cylinder(X0, cy, 20, 0, 6, P, 40, 0.6), { tone: "mid" }) + S(K.cylinder(X0, cy, 7, 6, Z - 14, P, 28), { tone: "mid", inner: L(K.sideArc(X0, cy, 7, 24, P) + K.sideArc(X0, cy, 7, 40, P), { tone: "lo" }) }) + block(P, X0 - 12, cy - 9, 18, 18, Z - 9, 18, "mid", 3) },
      { key: (s) => s.A, draw: (s) => { const r = 11 + Math.sqrt(s.A) * 6.2, F = G.frameAlong([X0 + 6, cy, Z], [1, 0, 0]), rim = Array.from({ length: 61 }, (_, i) => [X0 + 6 + r * 0.42, cy + r * Math.cos((TAU * i) / 60), Z + r * Math.sin((TAU * i) / 60)]); return S(G.solidOf([[0, 4], [r * 0.06, r * 0.4], [r * 0.2, r * 0.7], [r * 0.42, r]], F, P), { tone: "hi" }) + flat(P, rim, "bowl") + [0.35, 0.7].map((q) => stroke(rim.map(([x, y, z]) => [x - r * 0.42 * (1 - q * q), cy + (y - cy) * q, Z + (z - Z) * q]), P, "gs hair")).join("") + rod(P, [X0 + 6 + r * 0.1, cy, Z], [X0 + 6 + r * 0.95, cy, Z], 1.3, "hi") + ball(P, [X0 + 6 + r * 0.95, cy, Z], 3, "hi", true); } },
      { key: (s, u) => [s.r, s.A, s.f, s.o, u.angle.toFixed(3)], draw: (s, u) => {
        const f = u.angle / TAU, out = [], xs = X0 + 30, xe = tx(s) - 10, half = Math.max(0.05, Math.min(0.42, 1.1 / Math.sqrt(radar.G(s)) * 22)), L0 = xe - xs;
        out.push(stroke([[xs, cy, Z], [xe + 18, cy, Z + (L0 + 18) * half]], P, "gs hair"), stroke([[xs, cy, Z], [xe + 18, cy, Z - (L0 + 18) * half]], P, "gs hair"));
        const arc = (c, r, dir, a, w, op) => `<g class="fe" style="opacity:${op}"><path class="ar" style="stroke-width:${w}" d="${poly(Array.from({ length: 17 }, (_, i) => { const q = a * (i / 8 - 1); return [c + dir * r * Math.cos(q), cy, Z + r * Math.sin(q)]; }), P)}"/></g>`;
        if (f < 0.5) for (const e of [0, 5, 10]) { const r = L0 * f * 2 - e; if (r > 3) out.push(arc(xs, r, 1, Math.atan(half), 2.6, (1 - 0.55 * f * 2).toFixed(2))); }
        else for (const e of [0, 5, 10]) { const r = L0 * (f - 0.5) * 2 - e; if (r > 3) out.push(arc(xe, r, -1, 0.5, 1.3, (0.7 - 0.45 * (f - 0.5) * 2).toFixed(2))); }
        return out.join("");
      } },
      { key: (s) => [s.r, s.o], draw: (s) => { const x = tx(s), q = 0.6 + squash(s.o, 30, 0.9), F = G.frameAlong([x - 6, cy, Z], [1, 0, 0]); return S(K.slabOf({ x: x + 4 * q, y: cy - 26 * q, w: 10 * q, d: 26 * q, r: 1.5 }, Z - 1, 2, P, 3, 0.3), { tone: "hi" }) + S(G.solidOf([[-6 * q, 0.6], [2 * q, 3.4 * q], [24 * q, 3.4 * q], [34 * q, 1.4 * q]], F, P), { tone: "hi", lit: true }) + S(K.slabOf({ x: x + 4 * q, y: cy + 2, w: 10 * q, d: 24 * q, r: 1.5 }, Z - 1, 2, P, 3, 0.3), { tone: "hi" }) + wallY(P, cy, x + 18 * q, x + 27 * q, Z + 2, Z + 13 * q, "iso-top edge") + stroke([[x, cy, Z - 5], [x, cy, 1]], P, "gs hair") + stroke([[x, 32, 0.8], [x, 41, 0.8]], P, "gs path"); } },
      ...knobLayers(P, list),
      ...dialLayers(P, 164, H / 2 - 27, 21, "Pr", "fe", (s) => 13 + Math.log10(Math.max(1e-30, radar.Pr(s))) + 3, () => 8),
    ],
  };
};

// 16. Pegboard: each peg stands as tall as the voltage at its node.
RIGS.mesh = () => {
  const U = 44, W = 330, H = 320, Z = 14, k = 1.85, at = (x, y) => [(x - 2) * U, (y - 2.5) * U - 32];
  const P = bench(W, H, [[88, -142, Z + 96], [-88, -142, Z + 96]], { azimuth: 55, elevation: 38 }), list = knobs(P, H / 2 - 20, [["V", "T"], ["V\u2032", "R"], ["V\u2033", "O"], ["n", "n"]], 42, -136);
  const wall = (a, b, v, cls) => { const [x0, y0] = at(...a), [x1, y1] = at(...b); return flat(P, [[x0, y0, Z], [x1, y1, Z], [x1, y1, Z + 1.5 + v * k], [x0, y0, Z + 1.5 + v * k]], "vwall edge", `--k:${Math.round(12 + v * 1.7)}%`); };
  const links = [[0, 1], [0, 2], [1, 3], [2, 3], [2, 4], [3, 5], [4, 5], [5, 6], [6, 7]];
  return {
    P, drag: null,
    label: "An L-shaped board with eight numbered pegs inside metal edges held at fixed voltages. Each peg rises to the voltage worked out at its place. With every pass the pegs settle toward their final heights, marked by rings.",
    tags: () => [["Top edge", [...at(1.5, 0), Z + 2]], ["Right edge", [...at(4, 2.5), Z + 2]], ["Grounded edges", [...at(0, 1.5), Z + 2]]],
    layers: [
      { key: () => 0, draw: () => { const pl = [[0, 0], [4, 0], [4, 5], [2, 5], [2, 3], [0, 3]].map((p) => at(...p)), big = [[-0.28, -0.28], [4.28, -0.28], [4.28, 5.28], [1.72, 5.28], [1.72, 3.28], [-0.28, 3.28]].map((p) => at(...p)), g = []; for (let i = 1; i < 4; i++) g.push(K.lineOnTop(at(i, 0), at(i, i < 3 ? 3 : 5), Z, P)); for (let j = 1; j < 5; j++) g.push(K.lineOnTop(at(j < 3 ? 0 : 2, j), at(4, j), Z, P)); return base(P, W, H) + S(K.extrude([[-0.28, -0.28], [4.28, -0.28], [4.28, 3.28], [-0.28, 3.28]].map((p) => at(...p)), 0, Z, P), { tone: "mid" }) + S(K.extrude([[1.72, 3.28], [4.28, 3.28], [4.28, 5.28], [1.72, 5.28]].map((p) => at(...p)), 0, Z, P), { tone: "mid" }) + flat(P, big.map(([x, y]) => [x, y, Z]), "iso-top edge") + L(poly(pl.map(([x, y]) => [x, y, Z]), P, true), { tone: "hi" }) + L(g.join(""), { tone: "lo" }); } },
      { key: (s) => [s.T, s.O], draw: (s) => wall([0, 0], [4, 0], s.T) + wall([0, 0], [0, 3], s.O) },
      { key: (s) => [s.T, s.R, s.O, s.n], draw: (s) => {
        const v = mesh.run(s, Math.round(s.n)), e = mesh.run(s, 200), p = mesh.at.map(([x, y], i) => [...at(x, y), Z + v[i] * k]), order = p.map((q, i) => [q[0], q[1], i]), out = [`<path class="vwall edge" style="--k:${Math.round(12 + s.O * 1.7)}%;opacity:.55" d="${poly([[...at(2, 3), Z], [...at(2, 5), Z], [...at(2, 5), Z + 1.5 + s.O * k], [...at(2, 3), Z + 1.5 + s.O * k]], P, true)}"/>`];
        out.push(`<g class="soft">${links.map(([a, b]) => stroke([p[a], p[b]], P, "gs")).join("")}</g>`);
        for (const [x, y, i] of byDepth(P, order)) { const h = Math.max(1, v[i] * k); out.push(S(K.cylinder(x, y, 6, Z, h, P, 26, 0.5), { tone: "hi" }), `<path class="gs thin" d="${K.ring(x, y, 9, Z + e[i] * k, P, 30)}"/>`, K.faceTextSvg(K.topMatrix([x - 3, y + 4], Z + h, P, "x"), String(i + 1), { size: 9, tone: "hi", anchor: "start" })); }
        return out.join("");
      } },
      { key: (s) => [s.R, s.O], draw: (s) => `<g class="see">${wall([4, 0], [4, 5], s.R)}${wall([0, 3], [2, 3], s.O)}${wall([2, 5], [4, 5], s.O)}</g>` },
      ...knobLayers(P, list),
      ...dialLayers(P, 128, H / 2 - 28, 22, "err", "fk", (s) => mesh.err(s), (s) => niceTop(mesh.err(s, 0) || 1)),
    ],
  };
};
