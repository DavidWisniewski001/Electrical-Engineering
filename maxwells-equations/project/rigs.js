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

const RIGS = {};

// 1. Charged ball, cut in half, inside a Gaussian dome with a tape probe.
RIGS.gauss = () => {
  const U = 600, Z = 76, W = 316, H = 250, REEL = [140, 0];
  const P = camera([...K.boxCorners({ x: -W / 2, y: -H / 2, w: W, d: H }, -18, 0), [0, 0, Z + 108]], { azimuth: 56, elevation: 33 });
  const seeds = Array.from({ length: 90 }, (_, i) => { const r = Math.sqrt((i + 0.5) / 90), t = i * 2.39996; return [r * Math.cos(t), r * Math.sin(t), r]; });
  const list = knobs(P, H / 2 - 24, [["Q", "Q"], ["a", "a"], ["r", "r"]], 44, -120);
  return {
    P, drag: { id: "r", axis: [1, 0, 0], unit: U },
    label: "A charged ball cut through its middle stands on a ribbed insulator. A wire dome marks a closed Gaussian surface around it, red arrows show the electric field on that surface, and a tape probe reads the field at the dome's edge.",
    layers: [
      { key: () => 0, draw: () => {
        const strip = { x: 6, y: -5, w: 116, d: 10, r: 1 }, t = K.topTicks(12, 118, 6, 5, strip.y + 0.6, 0.8, [2.6, 4], P);
        return base(P, W, H) + S(K.slabOf(strip, 0, 0.8, P, 3), { tone: "lo", crease: "none" }) + L(t.minor, { tone: "lo" }) + L(t.major, { tone: "mid" });
      } },
      ...knobLayers(P, list),
      ...dialLayers(P, 88, H / 2 - 36, 26, "E", "fe", (s) => gauss.E(s), (s) => niceTop(gauss.E(s))),
      { key: (s) => s.a, draw: (s) => {
        const a = s.a * U, foot = Z - a, out = [S(K.cylinder(0, 0, 20, 0, 4, P, 40, 0.6), { tone: "mid" })];
        out.push(D(circlePts(0, 0, 4, 16, 8).slice(0, 8).map((p) => K.iso(p, P)), { size: 0.8 }));
        const prof = [[4, 10]], n = Math.max(1, Math.floor((foot - 6) / 7));
        for (let i = 0; i < n; i++) { const z = 4 + ((foot - 4) * i) / n, h = (foot - 4) / n; prof.push([z + h * 0.35, 6], [z + h * 0.35, 9.5], [z + h * 0.65, 9.5], [z + h * 0.65, 6]); }
        prof.push([foot + a * 0.12, 6]);
        out.push(S(G.solidOf(prof, G.frameAlong([0, 0, 0], [0, 0, 1]), P), { tone: "mid" }));
        // lower half of a true sphere: clip the ball at its middle, the cut face covers the join
        const [bx, by] = K.iso([0, 0, Z], P), k = K.cameraOf(P).k * a + 3;
        out.push(`<clipPath id="half"><rect x="${n1(bx - k)}" y="${n1(by)}" width="${n1(2 * k)}" height="${n1(k)}"/></clipPath><g clip-path="url(#half)">${S(G.sphereOf([0, 0, Z], a, P), { tone: "hi" })}</g>`);
        return out.join("");
      } },
      { key: (s) => [s.a, s.r, s.Q], draw: (s) => {
        const a = s.a * U, r = s.r * U, inner = Math.min(a, r), out = [area(circlePts(0, 0, Z, a), P, "face-src")];
        out.push(area(circlePts(0, 0, Z, inner), P, "face-src on"));
        const g = Math.min(2.8, 1 + a / 30), [hx, hy] = across(P), show = seeds.slice(0, Math.round(10 + 8 * Math.abs(s.Q) * 1e9)).filter((_, i) => s.Q !== 0);
        const mark = (list) => list.map(([x, y]) => K.lineOnTop([x * a - g * hx, y * a - g * hy], [x * a + g * hx, y * a + g * hy], Z, P) + (s.Q > 0 ? K.lineOnTop([x * a + g * hy * 1.3, y * a - g * hx * 1.3], [x * a - g * hy * 1.3, y * a + g * hx * 1.3], Z, P) : "")).join("");
        out.push(`<path class="sign" d="${mark(show.filter((p) => p[2] * a <= r))}"/><path class="sign off" d="${mark(show.filter((p) => p[2] * a > r))}"/>`);
        out.push(L(poly(circlePts(0, 0, Z, a), P, true), { tone: "hi" }));
        return out.join("");
      } },
      { key: (s) => [s.r, s.Q, s.a], draw: (s) => {
        const r = s.r * U, out = [], hoop = (t) => Array.from({ length: 41 }, (_, i) => { const q = (Math.PI * i) / 40; return [r * Math.cos(q) * Math.cos(t), r * Math.cos(q) * Math.sin(t), Z + r * Math.sin(q)]; });
        const V = G.viewOf(P), F = G.frameAlong([0, 0, Z], [0, 0, 1]);
        const dome = G.hullOf([...circlePts(0, 0, Z, r), ...[0.12, 0.25, 0.4, 0.55, 0.7, 0.85, 1, 1.15, 1.3, 1.45, 1.55].flatMap((q) => circlePts(0, 0, Z + r * Math.sin(q), r * Math.cos(q), 40))].map((p) => K.iso(p, P)));
        out.push(`<path class="glass" d="${K.pathOf(dome, true)}"/>`);
        out.push([0.3, 0.3 + Math.PI / 3, 0.3 + (2 * Math.PI) / 3].map((t) => stroke(hoop(t), P, "gs thin")).join(""));
        out.push(stroke(circlePts(0, 0, Z + r * 0.707, r * 0.707), P, "gs thin"), stroke(circlePts(0, 0, Z, r), P, "gs"));
        const E = gauss.E(s), len = squash(E, 14000, 62), dirs = [];
        for (let i = 0; i < 10; i++) dirs.push([Math.cos((TAU * (i + 0.5)) / 10), Math.sin((TAU * (i + 0.5)) / 10), 0]);
        for (let i = 0; i < 6; i++) dirs.push([0.707 * Math.cos((TAU * i) / 6 + 0.3), 0.707 * Math.sin((TAU * i) / 6 + 0.3), 0.707]);
        dirs.push([0, 0, 1]);
        dirs.sort((p, q) => G.dot3(p, V) - G.dot3(q, V));
        for (const u of dirs) {
          const p = [u[0] * r, u[1] * r, Z + u[2] * r], q = [p[0] + u[0] * len, p[1] + u[1] * len, p[2] + u[2] * len];
          out.push(E >= 0 ? arrow(p, q, P) : arrow([p[0] - u[0] * len, p[1] - u[1] * len, p[2] - u[2] * len], p, P));
        }
        return out.join("");
      } },
      { key: (s) => s.r, draw: (s) => {
        const x = s.r * U, [rx, ry] = REEL, out = [];
        out.push(S(K.slabOf({ x: x + 2, y: -1.2, w: Math.max(4, rx - x - 8), d: 2.4, r: 0.4 }, Z - 1.6, 3.2, P, 2), { tone: "hi", lit: true }));
        out.push(S(G.sphereOf([x + 1, 0, Z], 3.4, P), { tone: "hi", lit: true }));
        out.push(S(K.cylinder(rx, ry, 9, 0, 4, P, 28), { tone: "mid" }), S(K.cylinder(rx, ry, 4, 4, Z - 14, P, 24), { tone: "mid", crease: "none", inner: L([20, 40, 60 - 10].map((z) => K.sideArc(rx, ry, 4, z, P)).join(""), { tone: "faint" }) }));
        out.push(S(K.cylinder(rx, ry, 13, Z - 10, 18, P, 44, 0.8), { tone: "hi", inner: L(K.sideArc(rx, ry, 13, Z - 6, P, 28) + K.sideArc(rx, ry, 13, Z + 4, P, 28), { tone: "lo" }) }));
        out.push(L(K.ring(rx, ry, 9, Z + 8, P) + K.ring(rx, ry, 3, Z + 8, P, 20), { tone: "lo" }));
        out.push(D(circlePts(rx, ry, Z + 8, 6, 6).slice(0, 6).map((p) => K.iso(p, P)), { size: 0.7 }));
        return out.join("");
      } },
    ],
  };
};

// 2. Two coils on a rail with a flux drum between them.
RIGS.coils = () => {
  const U = 480, Z = 92, W = 380, H = 190;
  const P = camera([...K.boxCorners({ x: -W / 2, y: -H / 2, w: W, d: H }, -18, 0), [-40, 0, Z + 140], [40, 0, Z + 140]], { azimuth: 62, elevation: 24 });
  const list = knobs(P, H / 2 - 22, [["I", "I"], ["a", "a"], ["d", "d"], ["x", "x"]], 42, -146);
  let cache = "", lines = [];
  function trace(s) {
    const key = s.a + "," + s.d;
    if (key === cache) return lines;
    cache = key; lines = [];
    const u = { I: 1, a: s.a, d: s.d };
    for (const f of [0.35, 0.55, 0.72, 0.86]) {
      let x = 0, p = f * s.a; const pts = [], h = s.a * 0.045, p0 = p;
      const dir = (x, p) => { const b = coils.field(u, x, p), m = Math.hypot(b[0], b[1]) || 1; return [b[0] / m, b[1] / m]; };
      let closed = false;
      for (let i = 0; i < 420; i++) {
        pts.push([x, p]);
        const k1 = dir(x, p), k2 = dir(x + (h * k1[0]) / 2, p + (h * k1[1]) / 2);
        const nx = x + h * k2[0], np = p + h * k2[1];
        if (np < 0 || [nx, -nx].some((q) => { const [sx, sy] = K.iso([q * U, 0, Z + np * U], P); return sx < 6 || sx > VW - 6 || sy < 6; })) break;
        // the picture is symmetric, so stop at the crossing above the coils and mirror
        if (x > 0 && nx <= 0 && i > 5) { pts.push([0, np]); closed = true; break; }
        x = nx; p = np;
      }
      const back = pts.slice(1).reverse().map(([x, p]) => [-x, p]);
      lines.push({ pts: [...back, ...pts], closed });
    }
    return lines;
  }
  const coil = (s, side) => {
    const x = (side * s.d * U) / 2, a = s.a * U, F = G.frameOf([x, 0, Z], [1, 0, 0], [0, 1, 0], [0, 0, 1]);
    const half = (from, to) => T_KIT.tubePieces(G.arcPoints(F, 0, a, from, to, 40), 5, P, { maxLength: 18, caps: false, rings: { pitch: 2.6, tone: "mid" } }).map((p) => T_KIT.tubeSvg(p)).join("");
    return { x, a, far: tint("coil", half(Math.PI / 2, (3 * Math.PI) / 2)), near: tint("coil", half(-Math.PI / 2, Math.PI / 2)) };
  };
  const stand = (s, side) => {
    const x = (side * s.d * U) / 2, a = s.a * U, foot = Z - a - 5, w = 13;
    const plan = { x: x - w / 2, y: -26, w, d: 52, r: 2 };
    return S(K.slabOf(plan, 4, 6, P, 4, 0.6), { tone: "mid" }) + D([[x, -21], [x, 21]].map(([a, b]) => K.iso([a, b, 10], P)), { size: 0.9 }) +
      S(K.slabOf({ x: x - 4, y: -11, w: 8, d: 22, r: 1.5 }, 10, Math.max(1, foot - 10), P, 3, 0.4), { tone: "mid" }) +
      S(K.slabOf({ x: x - 6, y: -14, w: 12, d: 28, r: 2 }, Math.max(10, foot - 5), 6, P, 3, 0.5), { tone: "mid" });
  };
  const mast = (x) => S(K.cylinder(x, 0, 8, 0, 3, P, 28, 0.5), { tone: "mid" }) + S(K.cylinder(x, 0, 3, 3, Z - 9, P, 20), { tone: "mid", crease: "none", inner: L([24, 60].map((z) => K.sideArc(x, 0, 3, z, P)).join(""), { tone: "faint" }) }) +
    S(K.slabOf({ x: x - 5, y: -6, w: 10, d: 12, r: 1.6 }, Z - 6, 12, P, 3, 0.5), { tone: "mid" }) + D([K.iso([x, 0, Z + 6], P)], { size: 1 });
  const flow = (s) => Math.sign(s.I);
  const curr = (s, side) => {   // current direction marks on the near half of each coil
    if (!s.I) return "";
    const x = (side * s.d * U) / 2, a = s.a * U + 5.5, at = (q) => [x, a * Math.cos(q), Z + a * Math.sin(q)];
    return [-0.5, 0.55].map((q) => { const e = 0.17 * flow(s); return arrow(at(q - e), at(q + e), P, "fs", 2.2); }).join("");
  };
  return {
    P, drag: { id: "x", axis: [1, 0, 0], unit: U },
    label: "Two identical coils stand on a rail, facing each other. Blue magnetic field lines thread both coils and curve back outside them. A drum on the axis measures the flux through its two ends and its curved wall.",
    layers: [
      { key: () => 0, draw: () => {
        const out = [base(P, W, H)];
        for (const y of [-20, 14]) out.push(S(K.slabOf({ x: -170, y, w: 340, d: 6, r: 1 }, 0, 4, P, 3, 0.4), { tone: "mid" }), D([-160, -80, 80, 160].map((x) => K.iso([x, y + 3, 4], P)), { size: 0.7 }));
        const strip = { x: -120, y: 30, w: 240, d: 9, r: 1 }, t = K.topTicks(-120 + 0.0, 120, 4.8, 5, 30.6, 0.8, [2.4, 4], P);
        out.push(S(K.slabOf(strip, 0, 0.8, P, 3), { tone: "lo", crease: "none" }), L(t.minor, { tone: "lo" }), L(t.major, { tone: "mid" }));
        out.push(mast(-181));
        return out.join("");
      } },
      ...knobLayers(P, list),
      ...dialLayers(P, 142, H / 2 - 32, 25, "B", "fb", (s) => coils.B(s), (s) => niceTop(coils.mid({ ...s, d: 0 }))),
      { key: (s) => [s.a, s.d], draw: (s) => stand(s, -1) + coil(s, -1).far + stand(s, 1) + coil(s, 1).far },
      { key: (s) => [s.a, s.d, Math.sign(s.I)], draw: (s) => {
        if (!s.I) return "";
        const out = [];
        for (const { pts, closed } of trace(s)) {
          const w3 = pts.map(([x, p]) => [x * U, 0, Z + p * U]);
          if (closed) out.push(stroke(w3, P, "fl"));
          else out.push(K.fadeLineSvg(w3.map((p) => K.iso(p, P)), { fade: [46, 46], tone: "blue", className: "flw" }));
          const m = pts.length >> 1, e = 5 * flow(s);
          out.push(arrow([-e, 0, Z + pts[m][1] * U], [e, 0, Z + pts[m][1] * U], P, "fb", 1.9));
          if (closed) { const q = pts[0]; out.push(arrow([e, 0, Z + q[1] * U], [-e, 0, Z + q[1] * U], P, "fb", 1.9)); }
        }
        return out.join("");
      } },
      { key: () => 0, draw: () => S(K.slabOf({ x: -177, y: -1.3, w: 354, d: 2.6, r: 0.6 }, Z - 1.3, 2.6, P, 2), { tone: "mid", crease: "none" }) },
      { key: (s) => [s.x, s.I, s.a, s.d], draw: (s) => {
        const x = s.x * U, h = DRUM.half * U, r = DRUM.p * U, F = G.frameOf([x, 0, Z], [1, 0, 0], [0, 1, 0], [0, 0, 1]);
        const ringAt = (q) => Array.from({ length: 49 }, (_, i) => G.pointOf(F, q, r, (TAU * i) / 48));
        const hull = G.hullOf([...ringAt(-h), ...ringAt(h)].map((p) => K.iso(p, P)));
        const bl = coils.field(s, s.x - DRUM.half, 0)[0], br = coils.field(s, s.x + DRUM.half, 0)[0], len = (b) => squash(b, 1.6e-4, 46);
        const out = [];
        const inArrow = arrow([x - h - (bl > 0 ? Math.abs(len(bl)) : 0), 0, Z], [x - h - (bl > 0 ? 0 : Math.abs(len(bl))), 0, Z], P, "fb", 3.2);
        const outArrow = arrow([x + h + (br > 0 ? 0 : Math.abs(len(br))), 0, Z], [x + h + (br > 0 ? Math.abs(len(br)) : 0), 0, Z], P, "fb", 3.2);
        out.push(inArrow, `<path class="glass strong" d="${K.pathOf(hull, true)}"/>`, stroke(ringAt(-h), P, "gs thin"), stroke(ringAt(h), P, "gs"));
        const sd = coils.field(s, s.x, DRUM.p)[1], sl = squash(sd, 4e-5, 20);
        for (const q of [Math.PI / 2, 0.6, -Math.PI / 2]) {
          const u = G.radialOf(F, q), p = G.pointOf(F, 0, r, q), e = G.add3(p, G.mul3(u, Math.abs(sl)));
          out.push(sl > 0 ? arrow(p, e, P, "fb", 1.8) : arrow(e, p, P, "fb", 1.8));
        }
        out.push(outArrow);
        return out.join("");
      } },
      { key: (s) => [s.a, s.d, Math.sign(s.I)], draw: (s) => coil(s, -1).near + curr(s, -1) + coil(s, 1).near + curr(s, 1) },
      { key: () => 0, draw: () => mast(181) },
    ],
  };
};

// 3. Hand generator: loop on a vertical shaft between two pole shoes.
RIGS.generator = () => {
  const W = 350, H = 210, Z = 98, HH = 40;
  const P = camera([...K.boxCorners({ x: -W / 2, y: -H / 2, w: W, d: H }, -18, 0), [0, 0, 214]], { azimuth: 64, elevation: 26 });
  const list = knobs(P, H / 2 - 24, [["B", "B"], ["A", "A"], ["n", "n"], ["R", "R"]], 42, -146);
  const pole = (side) => {
    const out = [], x = side < 0 ? -150 : 92;
    out.push(S(K.slabOf({ x: x + 2, y: -34, w: 54, d: 68, r: 3 }, 0, 14, P, 4, 0.8), { tone: "mid" }));
    out.push(D([[x + 8, 28], [x + 50, 28], [x + 8, -28]].map(([a, b]) => K.iso([a, b, 14], P)), { size: 1 }));
    out.push(S(K.slabOf({ x: x + 6, y: -28, w: 46, d: 56, r: 3 }, 14, 130, P, 4, 1), { tone: "mid", inner: L(K.sideSeam({ x: x + 6, y: -28, w: 46, d: 56, r: 3 }, 30, P, 4) + K.sideSeam({ x: x + 6, y: -28, w: 46, d: 56, r: 3 }, 128, P, 4), { tone: "faint" }) }));
    const shoe = side < 0 ? { x: x + 52, y: -36, w: 14, d: 72, r: 2 } : { x: x - 8, y: -36, w: 14, d: 72, r: 2 };
    const sh = S(K.slabOf(shoe, 46, 98, P, 3, 0.8), { tone: "hi" });
    const letter = K.faceTextSvg(K.sideMatrix([x + 29, 28], 82, P, "left"), side < 0 ? "N" : "S", { size: 26, tone: "hi", anchor: "middle" });
    return side < 0 ? out.join("") + sh + letter : out[0] + out[1] + sh + out[2] + letter;
  };
  const size = (s) => { const w = 54 * Math.sqrt(s.A / 0.02); return [w, HH * Math.sqrt(s.A / 0.02)]; };   // half-width, half-height
  const loop = (s, u) => {
    const [w, h] = size(s), t = u.angle, c = Math.cos(t), n = Math.sin(t);
    // loop normal makes angle t with +x (the field), so the loop plane runs along (-sin t, cos t)
    const at = (p, z) => [-n * p, c * p, Z + z];
    return { at, w, h, normal: [c, n, 0] };
  };
  const V = G.viewOf(P);
  const halfWire = (s, u, side) => {
    const { at, w, h } = loop(s, u), pts = [at(0, h), at(side * w, h), at(side * w, -h), at(0, -h)];
    const path = G.fillet(pts, 5, 5);
    return tint("coil", T_KIT.tubePieces(path, 2.6, P, { maxLength: 60, caps: false }).map((p) => T_KIT.tubeSvg(p)).join(""));
  };
  const flowMark = (s, u, side) => {
    const i = Math.sin(u.angle), { at, w, h } = loop(s, u), m = Math.abs(i) * Math.min(1, generator.iPk(s) / (generator.iPk(s) + 0.4)) * 26;
    if (m < 4) return "";
    const dir = Math.sign(i) * side;   // current about +normal: up at +p (right-hand sense: x-hat normal, y to z)
    return arrow(at(side * w, -dir * m), at(side * w, dir * m), P, "fs", 3);
  };
  const near = (u) => (Math.cos(u.angle) * V[1] - Math.sin(u.angle) * V[0] >= 0 ? 1 : -1);
  return {
    P, animated: true, rate: (s) => (s.n / 25) * 0.28, slow: 0.16, drag: null,
    label: "A rectangular wire loop turns on a vertical shaft between a north and a south pole shoe. Blue arrows cross the gap from north to south. Slip rings carry the induced current to a lamp on the base.",
    layers: [
      { key: () => 0, draw: () => base(P, W, H) },
      ...knobLayers(P, list),
      { key: () => 0, draw: () => {
        const out = [pole(-1)];
        out.push(S(K.slabOf({ x: -26, y: -20, w: 52, d: 40, r: 4 }, 0, 10, P, 5, 0.8), { tone: "mid" }), D(K.corners({ x: -26, y: -20, w: 52, d: 40 }, 6).map(([x, y]) => K.iso([x, y, 10], P)), { size: 0.9 }));
        out.push(S(K.cylinder(0, 0, 11, 10, 7, P, 32, 0.5), { tone: "mid" }));
        return out.join("");
      } },
      { key: (s) => s.B, draw: (s) => {   // field across the gap; far rows first
        const out = [], half = 6 + 22 * (s.B / 1.5), w = 1.1 + 2.2 * (s.B / 1.5);
        for (const y of [-26, 0, 26]) for (const z of [64, 98, 132]) out.push(arrow([-78, y, z], [-78 + half * 2.2, y, z], P, "fb", w));
        return out.join("");
      } },
      { key: (s, u) => [s.A, s.n, s.B, s.R, u.angle.toFixed(3)], draw: (s, u) => {
        const f = -near(u), { h, normal } = loop(s, u), out = [halfWire(s, u, f), flowMark(s, u, f)];
        out.push(S(K.cylinder(0, 0, 3, 17, 173, P, 20), { tone: "mid", crease: "none" }));
        for (const z of [24, 34]) out.push(S(K.cylinder(0, 0, 7, z, 6, P, 28), { tone: "hi", lit: true, inner: L(K.sideArc(0, 0, 7, z + 3, P), { tone: "lo" }) }));
        out.push(S(K.cylinder(0, 0, 5, Z - h - 5, 9, P, 20), { tone: "mid" }), S(K.cylinder(0, 0, 5, Z + h - 4, 9, P, 20), { tone: "mid" }));
        out.push(halfWire(s, u, -f), flowMark(s, u, -f));
        const nrm = arrow([0, 0, Z], [normal[0] * 42, normal[1] * 42, Z], P, "fk", 2);
        out.push(nrm);
        // crank wheel on top
        const q = u.angle, cx = -Math.sin(q) * 25, cy = Math.cos(q) * 25;
        out.push(S(K.cylinder(0, 0, 32, 190, 5, P, 64, 0.8), { tone: "hi", inner: L(K.knurl(0, 0, 32, 190, 195, 90, P), { tone: "lo" }) }));
        out.push(L(K.ring(0, 0, 27, 195, P, 56) + K.ring(0, 0, 9, 195, P, 28), { tone: "lo" }));
        out.push(L([0, 1, 2, 3, 4, 5].map((i) => { const a = q + (TAU * i) / 6; return K.lineOnTop([Math.cos(a) * 9, Math.sin(a) * 9], [Math.cos(a) * 27, Math.sin(a) * 27], 195, P); }).join(""), { tone: "lo" }));
        out.push(S(K.cylinder(0, 0, 6, 195, 4, P, 24), { tone: "mid" }), S(K.cylinder(cx, cy, 4.2, 195, 15, P, 20, 0.5), { tone: "hi", lit: true }));
        return out.join("");
      } },
      { key: (s) => s.B, draw: (s) => {
        const out = [], half = 6 + 22 * (s.B / 1.5), w = 1.1 + 2.2 * (s.B / 1.5);
        for (const y of [0, 26]) for (const z of [64, 132]) out.push(arrow([78 - half * 2.2, y, z], [78, y, z], P, "fb", w));
        return out.join("");
      } },
      { key: () => 0, draw: () => pole(1) },
      ...dialLayers(P, 128, H / 2 - 34, 26, "V", "fe", (s, u) => generator.emfPk(s) * Math.sin(u.angle), (s) => niceTop(generator.emfPk(s))),
      { key: () => 0, draw: () => {
        const out = [];
        for (const [y, z] of [[16, 27], [24, 37]]) out.push(S(K.slabOf({ x: 10, y: y - 3, w: 7, d: 6, r: 1 }, 10, z - 4, P, 2, 0.3), { tone: "mid" }));
        for (const [x0, y0, x1] of [[26, 8, 46], [26, 15, 54]]) out.push(tint("coil", T_KIT.tubePieces(G.fillet([[x0, y0, 2], [x1, y0, 2], [x1, 62, 2]], 5, 5), 1.3, P, { maxLength: 80 }).map((p) => T_KIT.tubeSvg(p)).join("")));
        out.push(S(K.cylinder(50, 72, 13, 0, 5, P, 36, 0.6), { tone: "mid" }), S(K.cylinder(50, 72, 8, 5, 9, P, 28), { tone: "mid", inner: L([8, 11].map((z) => K.sideArc(50, 72, 8, z, P)).join(""), { tone: "lo" }) }));
        return out.join("");
      } },
      { key: (s, u) => [s.B, s.A, s.n, s.R, u.angle.toFixed(2)], draw: (s, u) => {
        const p = generator.iPk(s) ** 2 * s.R * Math.sin(u.angle) ** 2, glow = p / (p + 0.6), [x, y] = K.iso([50, 72, 26], P), r = 13 * K.cameraOf(P).k;
        return `<circle class="glow" cx="${n1(x)}" cy="${n1(y)}" r="${n1(r * 2.1)}" style="opacity:${(glow * 0.45).toFixed(2)}"/>` + S(G.sphereOf([50, 72, 25], 12, P), { tone: "hi" }) +
          `<circle class="bulb" cx="${n1(x)}" cy="${n1(y)}" r="${n1(r * 0.9)}" style="opacity:${glow.toFixed(2)}"/>`;
      } },
    ],
  };
};

// 4. Conductor cut flush with a round table; the blue loop is the path of integration.
RIGS.wire = () => {
  const U = 2000, Z = 58, TR = 128, W = 336, H = 292;
  const P = camera([...K.boxCorners({ x: -W / 2, y: -H / 2, w: W, d: H }, -18, 0), [0, 0, Z + 60]], { azimuth: 56, elevation: 38 });
  const list = knobs(P, H / 2 - 20, [["I", "I"], ["a", "a"], ["r", "r"]], 44, -128);
  const seeds = Array.from({ length: 60 }, (_, i) => { const r = Math.sqrt((i + 0.5) / 60), t = i * 2.39996; return [r * Math.cos(t), r * Math.sin(t), r]; });
  const comp = [0.15, 1.72, 3.29, 4.86];
  return {
    P, drag: { id: "r", axis: [1, 0, 0], unit: U },
    label: "A round conductor passes up through a table and is cut flush with its surface, showing the current across its section. A loop drawn on the table is the path of integration. Blue arrows along it show the magnetic field and four compasses sit at the rim.",
    layers: [
      { key: () => 0, draw: () => {
        const out = [base(P, W, H)];
        for (const [x, y] of byDepth(P, [0.6, 2.2, 3.8, 5.3].map((t) => [Math.cos(t) * 100, Math.sin(t) * 100]))) out.push(S(K.cylinder(x, y, 10, 0, 3, P, 28), { tone: "mid" }), S(K.cylinder(x, y, 5, 3, Z - 12, P, 24), { tone: "mid", crease: "none", inner: L([14, 32].map((z) => K.sideArc(x, y, 5, z, P)).join(""), { tone: "faint" }) }));
        const box = { x: 112, y: -126, w: 44, d: 70, r: 4 };
        out.push(S(K.slabOf(box, 0, 46, P, 4, 1), { tone: "mid", inner: L(K.sideSeam(box, 8, P, 4) + K.sideSeam(box, 38, P, 4), { tone: "faint" }) }));
        for (let i = 0; i < 6; i++) out.push(L(K.planOutline({ x: 118 + i * 5.6, y: -118, w: 2.6, d: 24, r: 1.2 }, 46, P, 4), { tone: "lo" }));
        out.push(S(K.cylinder(134, -74, 7, 46, 4, P, 28, 0.5), { tone: "hi" }), S(K.cylinder(134, -74, 3, 50, 5, P, 18), { tone: "mid" }));
        out.push(D(K.corners(box, 5).map(([x, y]) => K.iso([x, y, 46], P)), { size: 0.9 }));
        out.push(tint("copper", ""), tint("coil", T_KIT.tubePieces(G.fillet([[134, -56, 6], [134, -20, 6], [90, 0, 6], [40, 0, 6]], 14, 6), 4.2, P, { maxLength: 40, rings: { pitch: 4 } }).map((q) => T_KIT.tubeSvg(q)).join("")));
        return out.join("");
      } },
      ...knobLayers(P, list),
      ...dialLayers(P, 134, H / 2 - 30, 24, "B", "fb", (s) => wire.B(s), (s) => niceTop(wire.B(s))),
      { key: (s) => s.a, draw: (s) => {
        const a = s.a * U, out = [S(K.cylinder(0, 0, a + 9, 0, 5, P, 48, 0.6), { tone: "mid" })];
        out.push(tint("copper", S(K.cylinder(0, 0, a, 5, Z - 14, P, 56), { tone: "hi", crease: "none" })));
        out.push(S(K.cylinder(0, 0, TR, Z - 9, 9, P, 96, 1), { tone: "mid", inner: L(K.sideArc(0, 0, TR, Z - 4.5, P, 60), { tone: "faint" }) }));
        out.push(L([20, 40, 60, 80, 100].map((r) => K.ring(0, 0, r, Z, P, 72)).join(""), { tone: "faint" }), L(K.ring(0, 0, TR - 4, Z, P, 80), { tone: "lo" }));
        const t = K.radialTicks(0, 0, TR - 4, 120, 10, Z, [2, 3.2], P);
        out.push(L(t.minor, { tone: "lo" }), L(t.major, { tone: "mid" }));
        out.push([10, 20, 30, 40, 50].map((mm) => K.faceTextSvg(K.topMatrix([mm * 2 * 0.707 - 2, -mm * 2 * 0.707 - 2], Z, P, "x"), String(mm), { size: 7.5, tone: "mid", anchor: "start" })).join(""));
        return out.join("");
      } },
      { key: (s) => [s.a, s.r, s.I], draw: (s) => {
        const a = s.a * U, r = s.r * U, out = [area(circlePts(0, 0, Z, a), P, "face-src solid"), area(circlePts(0, 0, Z, Math.min(a, r)), P, "face-src on")];
        const n = Math.round(4 + Math.min(56, a * 1.2)), g = Math.max(0.9, Math.min(2.1, a / 9)), pick = seeds.map((p, i) => [p, i]).filter(([, i]) => i * n < 60 * n && i % Math.max(1, Math.round(60 / n)) === 0).map(([p]) => p);
        const mark = (list) => list.map(([x, y]) => s.I > 0 ? K.ring(x * a, y * a, g, Z, P, 10) : K.lineOnTop([x * a - g, y * a - g], [x * a + g, y * a + g], Z, P) + K.lineOnTop([x * a - g, y * a + g], [x * a + g, y * a - g], Z, P)).join("");
        if (s.I) out.push(`<path class="sign" d="${mark(pick.filter((p) => p[2] * a <= r))}"/><path class="sign off" d="${mark(pick.filter((p) => p[2] * a > r))}"/>`);
        out.push(L(K.ring(0, 0, a, Z, P, 64), { tone: "hi" }));
        return out.join("");
      } },
      { key: (s) => Math.sign(s.I), draw: (s) => comp.map((t) => {
        const x = Math.cos(t) * 112, y = Math.sin(t) * 112, d = Math.sign(s.I), ux = d ? -Math.sin(t) * d : 0.7, uy = d ? Math.cos(t) * d : -0.7;
        return S(K.cylinder(x, y, 9, Z, 4, P, 32, 0.5), { tone: "hi" }) + L(K.ring(x, y, 7, Z + 4, P, 28), { tone: "lo" }) +
          `<path class="needle-n" d="${poly([[x - uy * 1.8, y + ux * 1.8, Z + 4.2], [x + ux * 6.5, y + uy * 6.5, Z + 4.2], [x + uy * 1.8, y - ux * 1.8, Z + 4.2]], P, true)}"/><path class="needle-s" d="${poly([[x - uy * 1.8, y + ux * 1.8, Z + 4.2], [x - ux * 6.5, y - uy * 6.5, Z + 4.2], [x + uy * 1.8, y - ux * 1.8, Z + 4.2]], P, true)}"/>`;
      }).join("") },
      { key: (s) => [s.a, s.r, s.I], draw: (s) => {
        const r = s.r * U, B = wire.B(s), len = squash(B, 1.6e-3, 58), out = [stroke(circlePts(0, 0, Z + 0.4, r), P, "gs path")], n = r < 14 ? 4 : r < 40 ? 6 : 12;
        for (let i = 0; i < n; i++) {
          const t = (TAU * (i + 0.5)) / n, p = [r * Math.cos(t), r * Math.sin(t), Z + 0.6], u = [-Math.sin(t), Math.cos(t), 0];
          out.push(arrow(p, [p[0] + u[0] * len, p[1] + u[1] * len, p[2]], P, "fb", 2.4));
        }
        if (s.I) { const h = 14 + 34 * (Math.abs(s.I) / 400), d = s.I > 0; out.push(arrow([0, 0, d ? Z : Z + h], [0, 0, d ? Z + h : Z], P, "fs", 4)); }
        out.push(S(G.sphereOf([r, 0, Z + 3], 3.6, P), { tone: "hi", lit: true }));
        return out.join("");
      } },
    ],
  };
};

// 5. Coaxial line with a window cut in the shell.
RIGS.coax = () => {
  const U = 17000, W = 330, H = 240, Z0 = 14, HT = 150;
  const P = camera([...K.boxCorners({ x: -W / 2, y: -H / 2, w: W, d: H }, -18, 0), [-14 - 75, -14 - 75, Z0 + HT], [0, 0, Z0 + HT + 34]], { azimuth: 56, elevation: 28 });
  const az = (56 * Math.PI) / 180, side = [Math.sin(az), -Math.cos(az)];   // screen-right direction on the floor
  const list = knobs(P, H / 2 - 20, [["f", "f"], ["R", "R"], ["I", "I0"], ["r", "q"]], 42, -136);
  const cx = -14, cy = -14;
  return {
    P, animated: true, slow: 0.28, drag: { id: "q", axis: [side[0], side[1], 0], unit: (s) => U * s.R },
    label: "A coaxial line stands upright with a window cut in its outer shell. Current runs up the center wire and back down the shell. Red arrows show the induced electric field, which points along the wire and shrinks to zero at the shell. Ochre arrows show the displacement current.",
    layers: [
      { key: () => 0, draw: () => base(P, W, H) },
      ...dialLayers(P, 126, H / 2 - 34, 25, "%", "fs", (s) => coax.ratio(s) * 100, (s) => niceTop(coax.ratio(s) * 100)),
      { key: () => 0, draw: () => {
        const out = [S(K.cylinder(cx, cy, 96, 0, 5, P, 80, 0.8), { tone: "mid" }), S(K.cylinder(cx, cy, 90, 5, 9, P, 80, 0.8), { tone: "mid", inner: L(K.sideArc(cx, cy, 90, 9, P, 50), { tone: "faint" }) })];
        out.push(D(circlePts(cx, cy, 5, 93, 16).slice(0, 16).map((p) => K.iso(p, P)), { size: 0.7 }));
        const box = { x: 108, y: -86, w: 44, d: 60, r: 3 };
        out.push(S(K.slabOf(box, 0, 40, P, 4, 0.8), { tone: "mid", inner: L(K.sideSeam(box, 8, P, 4) + K.sideSeam(box, 33, P, 4), { tone: "faint" }) }));
        for (let i = 0; i < 5; i++) out.push(L(K.planOutline({ x: 114 + i * 7, y: -78, w: 3, d: 26, r: 1.4 }, 40, P, 4), { tone: "lo" }));
        out.push(S(K.cylinder(141, -40, 5, 40, 5, P, 20), { tone: "hi" }));
        out.push(T_KIT.tubePieces(G.fillet([[108, -60, 8], [92, -60, 8], [76, -50, 8]], 6, 5), 3, P, { maxLength: 60, rings: { pitch: 3 } }).map((p) => T_KIT.tubeSvg(p)).join(""));
        return out.join("");
      } },
      { key: (s) => s.R, draw: (s) => shell(P, cx, cy, az, s.R * U, Z0, HT) },
      ...knobLayers(P, list),
      { key: () => 0, draw: () => tint("copper", S(K.cylinder(cx, cy, 5.5, Z0, 3, P, 24), { tone: "mid" }) + S(K.cylinder(cx, cy, 2.4, Z0 + 3, HT + 8, P, 18), { tone: "hi", crease: "none" })) },
      { key: (s, u) => [s.f, s.R, s.I0, s.q, u.angle.toFixed(3)], draw: (s, u) => {
        const R = s.R * U, c = Math.cos(u.angle), n = Math.sin(u.angle), out = [];
        const at = (q, z) => [cx + side[0] * q * R, cy + side[1] * q * R, z], full = Math.log(1 / 0.12);
        const eMax = squash(coax.ePk({ ...s, q: 0.12 }), 6000, 46), jMax = squash(coax.ratio(s), 0.02, 40);
        const zE = Z0 + 112, zJ = Z0 + 44, zB = Z0 + 78;
        const ringB = circlePts(cx, cy, zB, s.q * R), k = 26;
        out.push(stroke(ringB, P, "fl ringb"));
        const dir = Math.sign(c) || 1, q0 = az - 0.5, tip = (q) => [cx + s.q * R * Math.cos(q), cy + s.q * R * Math.sin(q), zB];
        if (Math.abs(c) > 0.12 && s.q * R > 9) out.push(arrow(tip(q0 - 0.12 * dir), tip(q0 + 0.12 * dir), P, "fb", 1.4 + 1.6 * Math.abs(c)));
        out.push(stroke([at(-1, zE), at(1, zE)], P, "gs hair"), stroke([at(-1, zJ), at(1, zJ)], P, "gs hair"));
        for (const m of [-0.82, -0.6, -0.4, -0.22, 0.22, 0.4, 0.6, 0.82]) {
          const g = Math.log(1 / Math.abs(m)) / full, e = eMax * g * n, j = jMax * g * c;
          out.push(arrow(at(m, zE), [at(m, 0)[0], at(m, 0)[1], zE + e], P, "fe", 2.2), arrow(at(m, zJ), [at(m, 0)[0], at(m, 0)[1], zJ + j], P, "fs", 2.2));
        }
        const h = 30 * c; out.push(arrow([cx, cy, Z0 + HT + 14 - h / 2], [cx, cy, Z0 + HT + 14 + h / 2], P, "fs", 4));
        const p = at(s.q, zE); out.push(S(G.sphereOf(p, 3.2, P), { tone: "hi", lit: true }));
        return out.join("");
      } },
    ],
  };
};

// 6. Wave bench: pins along a spine show E and B at one instant, the end frame records the tip of E.
RIGS.wave = () => {
  const W = 400, H = 190, Z = 84, X0 = -160, X1 = 150, U = 310 / 0.6;   // 60 cm of space along the bench
  const P = camera([...K.boxCorners({ x: -W / 2, y: -H / 2, w: W, d: H }, -18, 0), [0, 0, Z + 62]], { azimuth: 60, elevation: 27 });
  const list = knobs(P, H / 2 - 20, [["E", "E"], ["f", "f"], ["\u03c6", "phi"], ["\u03b5", "k"]], 42, -166);
  const V = G.viewOf(P);
  return {
    P, animated: true, slow: 0.3, drag: null,
    label: "A row of pins along a horizontal spine shows an electromagnetic wave frozen at one instant and then moving. Red marks the electric field, blue the magnetic field at right angles to it. A frame at the far end records the curve traced by the tip of the electric field.",
    layers: [
      { key: () => 0, draw: () => {
        const strip = { x: X0, y: -8, w: X1 - X0, d: 9, r: 1 }, t = K.topTicks(X0, X1 + 0.1, U * 0.02, 5, -7.4, 0.8, [2.6, 4], P);
        return base(P, W, H) + S(K.slabOf(strip, 0, 0.8, P, 3), { tone: "lo", crease: "none" }) + L(t.minor, { tone: "lo" }) + L(t.major, { tone: "mid" });
      } },
      ...knobLayers(P, list),
      ...dialLayers(P, 150, H / 2 - 32, 25, "S", "fk", (s) => wave.S(s), (s) => niceTop(wave.S(s))),
      { key: (s) => s.k, draw: (s) => {
        const out = [];
        for (const x of [X0 - 8, X1 + 8]) {
          out.push(S(K.slabOf({ x: x - 7, y: -15, w: 14, d: 30, r: 2 }, 0, 6, P, 3, 0.6), { tone: "mid" }), S(K.cylinder(x, 0, 4, 6, Z - 12, P, 22), { tone: "mid", crease: "none", inner: L([20, 60].map((z) => K.sideArc(x, 0, 4, z, P)).join(""), { tone: "faint" }) }), S(K.slabOf({ x: x - 5, y: -6, w: 10, d: 12, r: 1.5 }, Z - 6, 12, P, 3, 0.5), { tone: "mid" }));
        }
        return out.join("");
      } },
      { key: (s, u) => [s.E, s.f, s.phi, s.k, u.angle.toFixed(3)], draw: (s, u) => {
        const kk = (TAU / wave.lambda(s)) / U, A = 58 / 100, back = [], front = [], tipE = [], tipB = [];
        for (let x = X0 + 4; x <= X1 - 2; x += 4.5) {
          const [ey, ez] = wave.at(s, kk * (x - X0) - u.angle), e = [x, ey * A, Z + ez * A], b = [x, -ez * A * 0.72, Z + ey * A * 0.72];
          for (const [tip, cls] of [[e, "fe"], [b, "fb"]]) {
            const isFront = tip[1] * V[1] + (tip[2] - Z) * V[2] > 0, [px, py] = K.iso(tip, P);
            (isFront ? front : back).push(`<g class="${cls}"><path class="ar pin" d="${K.segment([x, 0, Z], tip, P)}"/><circle class="ah" cx="${n1(px)}" cy="${n1(py)}" r="1.9"/></g>`);
          }
        }
        for (let x = X0 + 4; x <= X1 - 2; x += 1.2) { const [ey, ez] = wave.at(s, kk * (x - X0) - u.angle); tipE.push([x, ey * A, Z + ez * A]); tipB.push([x, -ez * A * 0.72, Z + ey * A * 0.72]); }
        return back.join("") + S(K.slabOf({ x: X0 - 2, y: -1.4, w: X1 - X0 + 4, d: 2.8, r: 1 }, Z - 1.4, 2.8, P, 2), { tone: "hi" }) + front.join("") +
          `<g class="fb"><path class="ar rib" d="${poly(tipB, P)}"/></g><g class="fe"><path class="ar rib" d="${poly(tipE, P)}"/></g>`;
      } },
      { key: (s) => [s.E, s.phi], draw: (s) => {
        const x = X1 + 14, F = G.frameOf([x, 0, Z], [1, 0, 0], [0, 1, 0], [0, 0, 1]), out = [];
        out.push(S(G.ringBand(0, 5, 60, 66, F, P), { tone: "hi" }));
        out.push(`<path class="glass" d="${G.circleOf(F, 5, 60, P)}"/>`);
        out.push(L(G.circleOf(F, 5, 30, P), { tone: "faint" }), L(K.segment([x + 5, -60, Z], [x + 5, 60, Z], P) + K.segment([x + 5, 0, Z - 60], [x + 5, 0, Z + 60], P), { tone: "faint" }));
        out.push(D(G.dotsOf(F, 5, 63, 12, P, { all: true }), { size: 0.9 }));
        const pts = Array.from({ length: 73 }, (_, i) => { const [ey, ez] = wave.at(s, (TAU * i) / 72); return [x + 5, ey * 0.58, Z + ez * 0.58]; });
        out.push(`<g class="fe"><path class="ar" style="stroke-width:2.2" d="${poly(pts, P)}"/></g>`);
        return out.join("");
      } },
      { key: (s, u) => [s.E, s.phi, s.f, s.k, u.angle.toFixed(3)], draw: (s, u) => {
        const [ey, ez] = wave.at(s, (TAU / wave.lambda(s) / U) * (X1 - X0) - u.angle), x = X1 + 19;
        return arrow([x, 0, Z], [x, ey * 0.58, Z + ez * 0.58], P, "fe", 3);
      } },
    ],
  };
};

// 7. Rogowski coil around a busbar post.
RIGS.rogowski = () => {
  const U = 760, Z = 62, W = 340, H = 290;
  const P = camera([...K.boxCorners({ x: -W / 2, y: -H / 2, w: W, d: H }, -18, 0), [0, 0, Z + 74]], { azimuth: 56, elevation: 36 });
  const list = knobs(P, H / 2 - 20, [["I", "I"], ["f", "f"], ["N", "N"], ["A", "A"], ["a", "a"], ["e", "e"]], 36, -140);
  const V = G.viewOf(P);
  const ring = (s) => {
    const a = s.a * U, r = Math.sqrt(s.A / Math.PI) * U, F = G.frameOf([0, 0, Z], [0, 0, 1], [1, 0, 0], [0, 1, 0]);
    const turns = Math.round(24 + s.N / 22), items = [];
    for (const p of T_KIT.tubePieces(G.arcPoints(F, 0, a, 0, TAU, 120), r, P, { maxLength: 16, closed: true, caps: false })) items.push([p.mid, T_KIT.tubeSvg(p)]);
    const wind = [];
    for (let i = 0; i < turns; i++) {
      const t = (TAU * (i + 0.5)) / turns, o = [a * Math.cos(t), a * Math.sin(t), Z], FF = G.frameAlong(o, [-Math.sin(t), Math.cos(t), 0]);
      const share = (rogowski.local(s, t) - rogowski.worst(s)) / Math.max(0.05, rogowski.best(s) - rogowski.worst(s)), heat = s.e < 0.02 ? 0.35 : share;
      wind.push([o, `<path class="turn" style="--h:${Math.round(18 + 82 * heat)}%" d="${G.arcOf(FF, 0, r + 0.5, P, { least: -0.05 })}"/>`]);
    }
    const isBack = (m) => m[0] * V[0] + m[1] * V[1] < s.e * s.a * U * V[0];
    const sort = (l) => l.sort((p, q) => G.dot3(p[0], V) - G.dot3(q[0], V)).map((p) => p[1]).join("");
    return { back: sort(items.filter((p) => isBack(p[0]))) + sort(wind.filter((p) => isBack(p[0]))), front: sort(items.filter((p) => !isBack(p[0]))) + sort(wind.filter((p) => !isBack(p[0]))), a, r };
  };
  return {
    P, animated: true, slow: 0.3, drag: { id: "e", axis: [1, 0, 0], unit: (s) => s.a * U },
    label: "A flexible ring wound with many turns of wire surrounds a copper post that carries alternating current. The post can slide off center. Turns close to the post are drawn in stronger red because they pick up more voltage.",
    layers: [
      { key: () => 0, draw: () => {
        const out = [base(P, W, H)], strip = { x: 0, y: -8, w: 104, d: 16, r: 7 };
        out.push(S(K.slabOf({ x: -16, y: -17, w: 136, d: 34, r: 4 }, 0, 5, P, 5, 0.8), { tone: "mid" }), L(K.planOutline({ x: -9, y: -9, w: 122, d: 18, r: 9 }, 5, P, 8), { tone: "lo" }));
        const box = { x: 106, y: -140, w: 40, d: 22, r: 3 };
        out.push(S(K.slabOf(box, 0, 20, P, 4, 0.8), { tone: "mid", inner: L(K.sideSeam(box, 15, P, 4), { tone: "faint" }) }), S(K.cylinder(117, -129, 4, 20, 3, P, 20), { tone: "hi" }), S(K.cylinder(134, -129, 4, 20, 3, P, 20), { tone: "hi" }));
        out.push(D([[-12, -13], [-12, 13], [116, -13], [116, 13]].map(([x, y]) => K.iso([x, y, 5], P)), { size: 0.9 }));
        return out.join("");
      } },
      ...knobLayers(P, list),
      ...dialLayers(P, 134, H / 2 - 32, 25, "V", "fe", (s, u) => -rogowski.vPk(s) * Math.sin(u.angle), (s) => niceTop(rogowski.vPk(s))),
      { key: (s) => s.a, draw: (s) => {
        const a = s.a * U;
        return byDepth(P, [0.8, 2.35, 3.95, 5.4].map((t) => [Math.cos(t) * a, Math.sin(t) * a])).map(([x, y]) => S(K.cylinder(x, y, 7, 0, 3, P, 24), { tone: "mid" }) + S(K.cylinder(x, y, 3, 3, Z - 6, P, 18), { tone: "mid", crease: "none", inner: L(K.sideArc(x, y, 3, 20, P), { tone: "faint" }) })).join("");
      } },
      { key: (s) => [s.e, s.a, s.A, s.N], draw: (s) => {
        const x = s.e * s.a * U, k = ring(s);
        const post = S(K.slabOf({ x: x - 13, y: -13, w: 26, d: 26, r: 3 }, 5, 6, P, 4, 0.6), { tone: "mid" }) + tint("copper", S(K.cylinder(x, 0, 8, 11, 104, P, 36, 0.6), { tone: "hi", inner: L([24, 100].map((z) => K.sideArc(x, 0, 8, z, P)).join(""), { tone: "lo" }) }));
        const y0 = -k.a - k.r - 7, lead = T_KIT.tubePieces(G.fillet([[0, -k.a - k.r + 1, Z], [0, y0, Z], [0, y0, 3], [0, -130, 3], [106, -130, 3]].filter((p, i) => i !== 3 || y0 > -122), 5, 5), 1.6, P, { maxLength: 14, rings: { pitch: 2.4, twist: 1.5 } });
        return lead.map((p) => T_KIT.tubeSvg(p)).join("") + k.back + post + k.front;
      } },
      { key: (s, u) => [s.e, s.a, u.angle.toFixed(3)], draw: (s, u) => {
        const x = s.e * s.a * U, h = 44 * Math.cos(u.angle), a = s.a * U, out = [arrow([x, 0, 122 - 0 + (h < 0 ? -h : 0)], [x, 0, 122 + (h > 0 ? h : 0)], P, "fs", 4.5)];
        return out.join("");
      } },
    ],
  };
};
