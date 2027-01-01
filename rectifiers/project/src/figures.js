// All drawing code. The page calls scene(name, numbers) and gets SVG back; nothing here computes physics.
import * as k from '../kit/iso-kit.mjs';
import * as G from '../kit/lathe.mjs';

export const SIZE = { width: 640, height: 356 };
const BENCH = { x: -150, y: -78, w: 300, d: 156, r: 8 };
const P = k.fitProjection([...k.boxCorners(BENCH, -17, 0), [-60, -60, 92], [90, -60, 92]], SIZE.width, SIZE.height, { pad: 8, azimuth: 50, elevation: 32 });
const at = p => k.iso(p, P);
const S = (paths, style = {}) => k.solidSvg(paths, { tone: 'mid', ...style });
const L = (d, tone = 'lo', free) => k.lineSvg(d, { tone, free });
const D = (points, size = 0.5, tone = 'mid') => k.dotsSvg(points.map(at), { size, tone });
const box = (x, y, w, d, z, h, o = {}) => S(k.slabOf({ x, y, w, d, r: o.r ?? 1 }, z, h, P, 4, o.bevel ?? 0.5), o);
const post = (x, y, r, z, h, o = {}) => S(k.cylinder(x, y, r, z, h, P, r > 9 ? 56 : 28, o.bevel ?? 0), o);
const clamp = (v, a, b) => Math.min(b, Math.max(a, Number.isFinite(v) ? v : a));
const mix = (n, f) => Array.from({ length: n }, (_, i) => f(i)).join('');
const tint = (d, name, o) => (d && o > 0.01 ? `<path class="tint" data-t="${name}" d="${d}" style="opacity:${clamp(o, 0, 1).toFixed(2)}"/>` : '');

/** Collects parts with their boxes, sorts them back to front, then lays the numbered pins on top. */
class Bench {
  constructor() { this.floor = []; this.parts = []; this.pins = []; }
  put(b, svg) { this.parts.push({ b, svg, d: k.depthOf([(b[0] + b[3]) / 2, (b[1] + b[4]) / 2, (b[2] + b[5]) / 2], P) }); return this; }
  pin(n, p, up = 16) { this.pins.push({ n, p: at(p), up }); return this; }
  /** Copper strip on the bench top, along x or y, corner to corner. */
  bus(points, w = 3) {
    for (let i = 1; i < points.length; i++) {
      const [a, b] = [points[i - 1], points[i]], x = Math.min(a[0], b[0]) - w / 2, y = Math.min(a[1], b[1]) - w / 2;
      this.floor.push({ d: x + y, svg: box(x, y, Math.abs(a[0] - b[0]) + w, Math.abs(a[1] - b[1]) + w, 0, 0.9, { r: 0.8, tone: 'lo', crease: 'none', bevel: 0 }) });
    }
    for (const p of points) this.floor.push({ d: 1e4, svg: D([[p[0], p[1], 0.9]], 0.55) });
    return this;
  }
  svg() {
    const n = this.parts.length, q = this.parts, before = q.map(() => []);
    const behind = (a, b) => a[3] <= b[0] + 0.01 || a[4] <= b[1] + 0.01 || a[5] <= b[2] + 0.01;
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) if (i !== j && behind(q[i].b, q[j].b) && !behind(q[j].b, q[i].b)) before[j].push(i);
    const seen = new Uint8Array(n), order = [], visit = i => { if (seen[i]) return; seen[i] = 1; before[i].sort((a, b) => q[a].d - q[b].d).forEach(visit); order.push(q[i].svg); };
    q.map((_, i) => i).sort((a, b) => q[a].d - q[b].d).forEach(visit);
    const pins = this.pins.map(({ n, p, up }) => `<g class="pin" data-pin="${n}" transform="translate(${p[0].toFixed(1)} ${p[1].toFixed(1)})"><g><path d="M0 0V${-up + 8 * Math.sign(up)}"/><circle class="pin-dot" r="1.8"/><circle class="pin-disc" cy="${-up}" r="8.5"/><text y="${-up + 3.8}">${n}</text></g></g>`).join('');
    return BASE + this.floor.sort((a, b) => a.d - b.d).map(f => f.svg).join('') + order.join('') + pins;
  }
}

const BASE = (() => {
  const near = pts => [...pts].sort((a, b) => k.depthOf([...a, 0], P) - k.depthOf([...b, 0], P));
  const strip = { x: -100, y: 63, w: 238, d: 7, r: 1 }, t = k.topTicks(-96, 134, 5, 5, 63.8, 0.6, [2, 3.8], P), name = { x: 104, y: 42, w: 36, d: 15, r: 1.5 };
  return `<path class="iso-halo" d="${k.haloOf(BENCH, -17, 12, P)}"/>`
    + near(k.corners(BENCH, 20)).map(([x, y]) => post(x, y, 7, -17, 1.6, { tone: 'lo' }) + post(x, y, 5.4, -15.4, 3.4)).join('')
    + S(k.slabOf(BENCH, -12, 12, P, 8, 1.6)) + L(k.planOutline(k.insetPlan(BENCH, 4), 0, P))
    + L(k.corners(BENCH, 9).map(([x, y]) => k.ring(x, y, 2.2, 0, P, 16)).join('')) + D(k.corners(BENCH, 9).map(c => [...c, 0]))
    + S(k.slabOf(strip, 0, 0.6, P, 3), { tone: 'lo', crease: 'none' }) + L(t.minor) + L(t.major, 'mid') + D([[-98, 66.5, 0.6], [136, 66.5, 0.6]], 0.45)
    + S(k.slabOf(name, 0, 0.8, P, 4), { tone: 'lo' }) + L(k.planOutline(k.insetPlan(name, 1.6), 0.8, P), 'faint')
    + L([[24, 46.5], [17, 49.5], [21, 52.5]].map(([w, y]) => k.lineOnTop([110, y], [110 + w, y], 0.8, P)).join(''), 'lo', true);
})();

// ---- parts -------------------------------------------------------------------------------------
/** Face-up dial. share 0..1 of full scale; limit draws a red mark at its share. */
function gauge(b, share, { x = -118, y = 36, limit = null, over = false, unit = '' } = {}) {
  const R = 25, z = 11, top = z + 9, sweep = Math.PI * 1.5, a0 = -sweep / 2, dir = s => { const a = a0 + clamp(s, 0, 1) * sweep; return [Math.sin(a), -Math.cos(a)]; };
  // The dial is turned so that its scale runs left to right for the viewer.
  const turn = (P.azimuth - 90) * Math.PI / 180, rot = ([u, v]) => [u * Math.cos(turn) - v * Math.sin(turn), u * Math.sin(turn) + v * Math.cos(turn)];
  const ray = (s, r0, r1) => { const [u, v] = rot(dir(s)); return k.lineOnTop([x + u * r0, y + v * r0], [x + u * r1, y + v * r1], top, P); };
  let s = box(x - 17, y - 17, 34, 34, 0, 5, { r: 4 }) + D([[x - 14, y + 14, 5], [x + 14, y + 14, 5], [x + 14, y - 14, 5]]) + post(x, y, 10, 5, 6)
    + S(k.cylinder(x, y, R, z, 9, P, 72, 0.8), { tone: 'hi', crease: 'lo' }) + L(k.knurl(x, y, R, top - 3.4, top, 84, P, 0.3)) + L(k.sideArc(x, y, R, top - 3.4, P, 40), 'faint') + L(k.ring(x, y, R - 2, top, P, 72));
  s += L(mix(31, i => (i % 5 ? ray(i / 30, R - 4.4, R - 2.6) : ''))) + L(mix(7, i => ray(i / 6, R - 6.4, R - 2.6)), 'mid');
  if (limit !== null && limit <= 1.001) s += `<path class="limit" d="${ray(limit, R - 9.5, R - 2.6)}"/>`;
  s += `<path class="needle${over ? ' over' : ''}" data-free="" d="${(() => { const [u, v] = rot(dir(share)); return k.lineOnTop([x - u * 4, y - v * 4], [x + u * (R - 5), y + v * (R - 5)], top + 0.2, P); })()}"/>` + S(k.cylinder(x, y, 2, top, 1.4, P, 20), { tone: 'hi' });
  if (unit) s += k.faceTextSvg(k.topMatrix([x + 3, y + 13], top, P, 'x'), unit, { size: 5, tone: 'mid', anchor: 'middle' });
  b.put([x - R, y - R, 0, x + R, y + R, top + 2], s);
  return [x + 17, y + 17, 5];
}
const hexa = (x, y, r) => Array.from({ length: 6 }, (_, i) => [x + r * Math.cos((i * Math.PI) / 3 + 0.3), y + r * Math.sin((i * Math.PI) / 3 + 0.3)]);
/** Stud-mounted diode, standing. */
function stud(b, x, y, g = 1, { z = 0, lit = false, heat = 0 } = {}) {
  const cup = k.cylinder(x, y, 6.6 * g, z + 7 * g, 9 * g, P, 40, 0.6);
  b.put([x - 10 * g, y - 10 * g, z, x + 10 * g, y + 10 * g, z + 32 * g], post(x, y, 9.6 * g, z, 1.6 * g) + S(k.extrude(hexa(x, y, 9 * g), z + 1.6 * g, 5.4 * g, P), { tone: 'hi' }) + S(cup, { tone: 'hi', lit }) + tint(cup.fill, 'hot', heat)
    + L(k.sideArc(x, y, 6.6 * g, z + 13.4 * g, P, 24)) + post(x, y, 4.4 * g, z + 16 * g, 4 * g) + post(x, y, 2 * g, z + 20 * g, 7 * g, { tone: 'hi' }) + S(k.slabOf({ x: x - 2.6 * g, y: y - 1 * g, w: 5.2 * g, d: 2 * g, r: 0.8 * g }, z + 27 * g, 5 * g, P, 4), { tone: 'hi' }) + L(k.ring(x, y, 4.4 * g, z + 20 * g, P, 20), 'faint'));
  return [x, y, z + 32 * g];
}
const along = (x, y, z, axis) => G.frameAlong([x, y, z], axis === 'x' ? [1, 0, 0] : [0, 1, 0]);
/** Two-lead part lying between two terminal posts: body from s0 to s1. kind: diode, resistor, fuse. */
function lying(b, x, y, len, r, { axis = 'x', z = 12, body = 0.5, kind = 'diode', lit = false, heat = 0, link = null } = {}) {
  const F = along(x, y, z, axis), h = len / 2, w = h * body, disc = (a, c, q, o = {}) => S(G.disc(a, c, q, F, P), o), v = (s) => (axis === 'x' ? [x + s, y] : [x, y + s]);
  const holder = s => { const [px, py] = v(s); b.put([px - 5, py - 5, 0, px + 5, py + 5, z + 5], box(px - 5, py - 5, 10, 10, 0, 3) + post(px, py, 3, 3, z - 1) + post(px, py, 4, z + 2, 3, { tone: 'hi' }) + L(k.knurl(px, py, 4, z + 2, z + 5, 20, P))); };
  holder(-h); holder(h);
  let s = disc(-h + 3, -w, 1.3, { crease: 'none' });
  if (kind === 'fuse') {
    s += disc(-w, -w + 8, r, { tone: 'hi' }) + S(G.disc(-w + 8, w - 8, r - 1.4, F, P), { lit });
    const q = (a) => { const [px, py] = v(a); return [px, py, z]; };
    s += link ? `<path class="link" d="${k.segment(q(-w + 8), q(w - 8), P)}"/>` : `<path class="link gone" d="${k.segment(q(-w + 8), q(-w * 0.35), P)}${k.segment(q(w * 0.35), q(w - 8), P)}"/>`;
    s += disc(w - 8, w, r, { tone: 'hi' });
  } else {
    const shell = G.disc(-w, w, r, F, P); s += S(shell, { tone: 'hi', lit }) + tint(shell.fill, 'hot', heat);
    if (kind === 'diode') s += disc(w * 0.5, w * 0.72, r + 0.15, { tone: 'hi', crease: 'none' }) + tint(G.disc(w * 0.5, w * 0.72, r + 0.15, F, P).fill, 'ink', 0.55);
    else s += [-0.6, -0.3, 0, 0.5].map(q => L(G.arcOf ? (() => { const a = G.arcOf(F, w * q, r, P); return typeof a === 'string' ? a : a.d || ''; })() : '', 'mid')).join('');
  }
  s += disc(w, h - 3, 1.3, { crease: 'none' });
  const e = r + 0.5;
  b.put(axis === 'x' ? [x - h + 5, y - e, z - e, x + h - 5, y + e, z + e] : [x - e, y - h + 5, z - e, x + e, y + h - 5, z + e], s);
  return [x, y, z + r];
}
/** Electrolytic can; level 0..1 shows the charge as a band up the side. */
function can(b, x, y, r, h, { level = null } = {}) {
  let s = post(x, y, r + 1.6, 0, 2.4) + S(k.cylinder(x, y, r, 2.4, h, P, 56, 1), { tone: 'hi' });
  if (level !== null) s += tint(k.cylinder(x, y, r, 2.4, h * clamp(level, 0.01, 0.96), P, 56).fill, 'charge', 0.28) + L(k.sideArc(x, y, r, 2.4 + h * clamp(level, 0.01, 0.96), P, 40), 'hi');
  s += L(k.sideArc(x, y, r, 5.4, P, 40), 'faint') + L(k.sideArc(x, y, r, h - 1.2, P, 40)) + L(k.ring(x, y, r - 2.2, h + 2.4, P, 48))
    + S(k.cylinder(x + r * 0.35, y - r * 0.35, 2, h + 2.4, 2, P, 16), { tone: 'hi' }) + S(k.cylinder(x - r * 0.35, y + r * 0.35, 2, h + 2.4, 2, P, 16), { tone: 'hi' });
  b.put([x - r - 2, y - r - 2, 0, x + r + 2, y + r + 2, h + 5], s);
  return [x, y, h + 3];
}
/** Finned box: load resistor or heat sink. */
function finned(b, x, y, w, d, h, n, { heat = 0, tone = 'mid' } = {}) {
  let s = box(x, y, w, d, 0, 5, { tone }) + D([[x + 2.4, y + d - 2.4, 5], [x + w - 2.4, y + d - 2.4, 5]]);
  const t = Math.min(2, w / n / 2);
  for (let i = 0; i < n; i++) { const f = k.slabOf({ x: x + 1 + ((w - 2 - t) * i) / Math.max(1, n - 1), y: y + 1, w: t, d: d - 2, r: 0.4 }, 5, h - 5, P, 2); s += S(f, { tone }) + tint(f.fill, 'hot', heat); }
  b.put([x, y, 0, x + w, y + d, h], s);
  return [x + w / 2, y + d / 2, h];
}
/** Transformer with coils on limbs, along x. */
function transformer(b, x, y, limbs, { gap = 22, r = 8.6, h = 30 } = {}) {
  const w = gap * (Math.max(limbs, 2) - 1) + 12, x0 = x - w / 2;
  let s = box(x0, y - 6, w, 12, 0, 7, { bevel: 0.8 });
  s += mix(limbs === 1 ? 2 : limbs, i => { const cx = x0 + 6 + gap * i, wound = limbs > 1 || i === 0 || limbs === 1; return box(cx - 4.5, y - 4.5, 9, 9, 7, h) + (wound ? post(cx, y, r, 9, 3) + S(k.cylinder(cx, y, r - 0.8, 12, h - 10, P, 40), { tone: 'hi' }) + L(mix(5, j => k.sideArc(cx, y, r - 0.8, 14.5 + j * ((h - 14) / 5), P, 28)), 'lo') + post(cx, y, r, h + 2, 3) : ''); });
  s += box(x0, y - 6, w, 12, 7 + h, 7, { bevel: 0.8 }) + D([[x0 + 4, y + 3, 14 + h], [x0 + w - 4, y + 3, 14 + h], [x0 + 4, y - 3, 14 + h], [x0 + w - 4, y - 3, 14 + h]]);
  b.put([x0 - 4, y - r, 0, x0 + w + 4, y + r, h + 14], s);
  return [x, y, h + 14];
}
/** Upright scale with a filled column. share 0..1; mark puts a red collar at its share. */
function column(b, x, y, share, { h = 62, mark = null, name = 'hot' } = {}) {
  const z = 8, f = clamp(share, 0.01, 1), fill = k.cylinder(x, y, 2.6, z, (h - 4) * f, P, 20), t = k.sideTicks ? '' : '';
  let s = box(x - 9, y - 7, 18, 14, 0, 4) + box(x - 8, y - 5.5, 16, 2, 4, h + 8, { tone: 'lo', bevel: 0 });
  s += L(mix(11, i => k.segment([x + 8, y - 3.5, z + ((h - 4) * i) / 10], [x + (i % 5 ? 5.4 : 3.6), y - 3.5, z + ((h - 4) * i) / 10], P)), 'mid') + t;
  s += post(x, y, 4.6, 4, 4, { tone: 'hi' }) + S(k.cylinder(x, y, 3.2, z, h, P, 20), { tone: 'mid', crease: 'none' }) + tint(fill.fill, name, 0.85) + post(x, y, 3.8, z + h, 2.4, { tone: 'hi' });
  if (mark !== null) s += `<path class="limit" d="${k.sideArc(x, y, 4.4, z + (h - 4) * clamp(mark, 0, 1), P, 24)}"/>`;
  b.put([x - 9, y - 7, 0, x + 9, y + 7, z + h + 3], s);
  return [x, y, z + h + 3];
}
/** Tab-mounted part (TO-220 shape), standing. */
function tab(b, x, y, { z = 0, g = 1, heat = 0, lit = false } = {}) {
  const body = k.slabOf({ x: x - 8 * g, y: y, w: 16 * g, d: 6 * g, r: 0.6 }, z + 9 * g, 14 * g, P, 3, 0.6);
  let s = mix(3, i => box(x - 6 * g + i * 5.2 * g, y + 2 * g, 1.7 * g, 1.2 * g, z, 9 * g, { r: 0.2, bevel: 0, tone: 'hi' })) + box(x - 8 * g, y - 1.8 * g, 16 * g, 1.8 * g, z + 9 * g, 22 * g, { r: 0.6, bevel: 0 }) + S(body, { tone: 'hi', lit }) + tint(body.fill, 'hot', heat);
  const F = along(x, y, z + 27 * g, 'y'); s += L(G.circleOf(F, 0, 2 * g, P, 24), 'mid');
  b.put([x - 8 * g, y - 2 * g, z, x + 8 * g, y + 6 * g, z + 31 * g], s);
  return [x, y + 3 * g, z + 23 * g];
}
/** Wire wound on a rod between two blocks. */
function choke(b, x, y, len, r, turns, { axis = 'x' } = {}) {
  const z = r + 5, h = len / 2, F = along(x, y, z, axis), v = s => (axis === 'x' ? [x + s, y] : [x, y + s]);
  const c = axis === 'x' ? k.coil(x - h + 4, x + h - 4, [y, z], r, turns, 'x', P) : k.coil(y - h + 4, y + h - 4, [x, z], r, turns, 'y', P);
  for (const s of [-h + 2, h - 2]) { const [px, py] = v(s), wx = axis === 'x' ? 4 : r * 2, wy = axis === 'x' ? r * 2 : 4; b.put([px - wx / 2, py - wy / 2, 0, px + wx / 2, py + wy / 2, z + r], box(px - wx / 2, py - wy / 2, wx, wy, 0, z + r * 0.7) + D([[px, py, z + r * 0.7]])); }
  b.put(axis === 'x' ? [x - h + 4, y - r, 1, x + h - 4, y + r, z + r] : [x - r, y - h + 4, 1, x + r, y + h - 4, z + r], `<g class="copper">${L(c.back, 'mid')}</g>` + S(G.disc(-h + 4, h - 4, r * 0.55, F, P), { tone: 'mid' }) + `<g class="copper">${L(c.front, 'hi')}</g>` + D([axis === 'x' ? [x - h + 4, y + r, z] : [x + r, y - h + 4, z]], 1.1, 'hi'));
  return [x, y, z + r];
}
function bridgeBlock(b, x, y) {
  const w = 26; let s = '';
  s += box(x - w / 2, y - w / 2, w, w, 0, 4) + S(k.slabOf({ x: x - w / 2 + 1.5, y: y - w / 2 + 1.5, w: w - 3, d: w - 3, r: 2 }, 4, 9, P, 5, 0.9), { tone: 'hi' }) + L(k.ring(x, y, 3.2, 13, P, 24)) + D([[x, y, 13]]);
  for (const [dx, dy] of [[-8, -8], [8, -8], [-8, 8], [8, 8]]) s += box(x + dx - 1.2, y + dy - 0.5, 2.4, 1, 13, 7, { r: 0.2, bevel: 0, tone: 'hi' });
  b.put([x - w / 2, y - w / 2, 0, x + w / 2, y + w / 2, 20], s); return [x, y, 20];
}
function inlet(b, x, y) {
  let s = box(x - 11, y - 13, 22, 26, 0, 22, { r: 2, bevel: 1 }) + L(k.planOutline({ x: x - 8, y: y - 10, w: 16, d: 20, r: 2 }, 22, P)) + D([[x, y - 5, 22], [x, y + 5, 22]], 1.3, 'hi') + D([[x - 5, y, 22]], 1.1, 'hi') + L(k.sideSeam({ x: x - 11, y: y - 13, w: 22, d: 26, r: 2 }, 6, P, 4), 'faint');
  b.put([x - 11, y - 13, 0, x + 11, y + 13, 23], s); return [x, y, 22];
}
function lamp(b, x, y, on) {
  const F = G.frameAlong([x, y, 12], [0, 0, 1]), dome = G.sphereOf([x, y, 13], 6, P);
  b.put([x - 8, y - 8, 0, x + 8, y + 8, 20], box(x - 8, y - 8, 16, 16, 0, 4) + post(x, y, 6.6, 4, 6) + L(k.knurl(x, y, 6.6, 5, 10, 26, P)) + S(dome, { tone: 'hi', lit: on }) + tint(dome.fill, 'hot', on ? 0.9 : 0));
  return [x, y, 19];
}
function filmCap(b, x, y, g) {
  const w = 16 * g, d = 9 * g, h = 14 * g;
  b.put([x - w / 2, y - d / 2, 0, x + w / 2, y + d / 2, h + 4], mix(2, i => box(x - w / 2 + 2 + i * (w - 5), y - 0.6, 1.2, 1.2, 0, 4, { r: 0.1, bevel: 0 })) + box(x - w / 2, y - d / 2, w, d, 4, h, { tone: 'hi', r: 1.4, bevel: 1 }) + L(k.sideSeam({ x: x - w / 2, y: y - d / 2, w, d, r: 1.4 }, 6.4, P, 4), 'faint'));
  return [x, y, h + 4];
}
const socket = (b, x, y) => b.put([x - 6, y - 4, 0, x + 6, y + 4, 4], box(x - 6, y - 4, 12, 8, 0, 3.4, { tone: 'lo' }) + D([[x - 3, y, 3.4], [x + 3, y, 3.4]], 0.9));

// ---- scenes ------------------------------------------------------------------------------------
const SCENES = {
  plate(b, p) {
    const u = p.mount === 'long' ? 15 : 17, t = clamp(p.thickness * 56 + 1.6, 2, 16), flat = p.mount === 'flat', W = (p.mount === 'long' ? 4 : 6) * u, H = (p.mount === 'long' ? 6 : 4) * u, x0 = 34 - W / 2, dark = clamp(p.emissivity, 0, 1) * 0.62;
    let poly, F, centre;
    if (flat) {
      const y0 = -8 - H / 2, z0 = 24;
      for (const [x, y] of [[x0 + 6, y0 + 6], [x0 + W - 6, y0 + 6], [x0 + 6, y0 + H - 6], [x0 + W - 6, y0 + H - 6]]) b.put([x - 3, y - 3, 0, x + 3, y + 3, z0], post(x, y, 5, 0, 2) + post(x, y, 2.6, 2, z0 - 2));
      centre = [34, -8, z0 + t]; F = G.frameAlong(centre, [0, 0, 1]);
      poly = k.onTop([[x0, y0], [x0 + W, y0], [x0 + W, y0 + H], [x0, y0 + H]], z0 + t, P, true);
      this.slab = [box(x0, y0, W, H, z0, t, { r: 0.6, tone: 'hi' }), [x0, y0, z0, x0 + W, y0 + H, z0 + t]];
    } else {
      const y1 = -6; for (const x of [x0 + 8, x0 + W - 20]) b.put([x, y1 + 0.1, 0, x + 12, y1 + 10, 9], box(x, y1, 12, 10, 0, 9) + D([[x + 6, y1 + 5, 9]]) + L(k.ring(x + 6, y1 + 5, 2, 9, P, 16)));
      for (const x of [x0 + 8, x0 + W - 20]) b.put([x, y1 - t - 10, 0, x + 12, y1 - t, 9], box(x, y1 - t - 10, 12, 10, 0, 9));
      const z0 = 2; centre = [34, y1, z0 + H / 2]; F = G.frameAlong(centre, [0, 1, 0]);
      poly = k.pathOf([[x0, z0], [x0 + W, z0], [x0 + W, z0 + H], [x0, z0 + H]].map(([x, z]) => at([x, y1, z])), true);
      this.slab = [box(x0, y1 - t, W, t, z0, H, { r: 0.6, tone: 'hi' }), [x0, y1 - t, 0, x0 + W, y1, z0 + H]];
    }
    const [svg, bb] = this.slab;
    const zones = [p.r75, p.r50, p.r25].map((r, i) => (r > 0.23 ? `<path class="iso-line isotherm" data-i="${i}" d="${G.circleOf(F, 0, r * u, P, 72)}"/>` : '')).join('');
    const heat = [p.r75, p.r50, p.r25].map((r, i) => (r > 0.23 ? tint(G.circleOf(F, 0, r * u, P, 72), 'hot', 0.2 + 0.05 * (2 - i)) : '')).join('');
    b.put(bb, `${svg}<clipPath id="face"><path d="${poly}"/></clipPath><g clip-path="url(#face)">${tint(poly, 'ink', dark)}${heat}${zones}</g>`);
    const c = s => (flat ? [centre[0], centre[1], centre[2] + s] : [centre[0], centre[1] + s, centre[2]]), hx = Array.from({ length: 6 }, (_, i) => [7 * Math.cos((i * Math.PI) / 3), 7 * Math.sin((i * Math.PI) / 3)]);
    const nose = (p.ri > 0.24 ? `<g class="copper">${S(G.disc(0, 1.6, p.ri * u, F, P), { tone: 'hi' })}</g>` : '') + S(G.prismOf(F, hx, 0, 5, P), { tone: 'hi' }) + S(G.disc(5, 12, 5.2, F, P), { tone: 'hi', lit: true }) + S(G.disc(12, 15, 3.4, F, P)) + S(G.disc(15, 23, 1.7, F, P), { tone: 'hi' });
    b.put(flat ? [27, -15, centre[2], 41, -1, centre[2] + 24] : [27, centre[1], centre[2] - 7, 41, centre[1] + 23, centre[2] + 7], nose);
    const air = column(b, 122, -40, p.ta / 150, { name: 'cool' }), g = gauge(b, p.watts / 60, { unit: 'W' });
    b.pin(1, c(23)).pin(2, flat ? [x0 + 4, -8 - H / 2 + 4, 24 + t] : [x0 + 4, -6, 2 + H - 2]).pin(3, flat ? [34 + 1.1 * u, -8, 24 + t] : [34 + 1.1 * u, -6, centre[2] + 6]).pin(4, g, -15).pin(5, air);
  },
  pulses(b, p) {
    const d = lying(b, 46, -56, 74, 7.5, { kind: 'diode', lit: true, heat: clamp(p.peak / 160, 0, 0.8), z: 15 });
    b.bus([[9, -56], [-90, -56]], 5).bus([[83, -56], [104, -56]], 5);
    b.put([-104, -66, 0, -88, -46, 16], box(-104, -66, 16, 20, 0, 16, { bevel: 1 }) + D([[-96, -60, 16], [-96, -52, 16]]));
    b.put([104, -66, 0, 120, -46, 16], box(104, -66, 16, 20, 0, 16, { bevel: 1 }) + D([[112, -60, 16], [112, -52, 16]]));
    const x0 = -76, sc = 180 / Math.max(6, p.t6); // time rail
    b.put([x0 - 6, 24, 0, x0 + 190, 48, 4], box(x0 - 6, 24, 196, 24, 0, 4, { bevel: 0.6 }) + L(mix(Math.floor(Math.max(6, p.t6)) + 1, i => k.lineOnTop([x0 + i * sc, 48], [x0 + i * sc, 44], 4, P)), 'mid') + D([[x0 - 3, 27, 4], [x0 + 187, 27, 4]]));
    [[p.p1, 0, p.t1], [p.p2, p.t2, p.t3], [p.p3, p.t4, p.t5]].forEach(([w, a, z], i) => {
      const h = Math.max(1, w * 0.36), xx = x0 + a * sc, ww = Math.max(2.4, (z - a) * sc);
      b.put([xx, 27, 4, xx + ww, 41, 4 + h], box(xx, 27, ww, 14, 4, h, { r: 0.3, tone: 'hi', lit: i === p.hot, bevel: 0 }));
      b.pin(i + 2, [xx + ww / 2, 34, 4 + h]);
    });
    const c = [p.a1, p.a2, p.a3].map((v, i) => column(b, -60 + i * 40, -16, v / 160, { h: 56 }));
    const g = gauge(b, p.peak / 180, { unit: '°C' });
    b.pin(1, d).pin(5, c[0], 13).pin(6, c[1], 13).pin(7, c[2], 13).pin(8, g, -15);
  },
  runaway(b, p) {
    const n = Math.round(clamp(260 / p.rth, 3, 15)), w = 28 + n * 3.4;
    const s = finned(b, 6 - w / 2, -58, w, 34, 30, n, { heat: p.runs ? 0.7 : clamp((p.tj - 25) / 160, 0, 0.6) });
    b.put([-12, -23.9, 0, 24, -8, 3], box(-12, -23, 36, 15, 0, 3));
    const q = tab(b, 6, -20, { z: 3, g: 1.45, lit: true, heat: p.runs ? 0.9 : clamp((p.tj - 25) / 140, 0, 0.7) });
    b.bus([[-2, -8], [-2, 20], [-58, 20]]).bus([[14, -8], [14, 26], [62, 26]]);
    b.put([-72, 10, 0, -56, 30, 14], box(-72, 10, 16, 20, 0, 14, { bevel: 1 }) + D([[-64, 16, 14], [-64, 24, 14]]));
    can(b, 72, 26, 8, 20);
    const a = column(b, 82, -36, p.ta / 150, { name: 'cool', mark: p.taMax / 150 }), j = column(b, 118, -36, (p.runs ? 150 : p.tj) / 150, { mark: p.tEdge / 150 });
    const l = lamp(b, 122, 14, p.runs > 0.5), g = gauge(b, p.watts / 3, { unit: 'W', over: p.runs > 0.5 });
    b.pin(1, q).pin(2, s).pin(3, a).pin(4, j).pin(5, l).pin(6, g, -15);
  },
  phases(b, p) {
    const N = p.legs, two = p.legs === 12, star = p.legs === 3;
    let t;
    if (two) { t = transformer(b, -62, -54, 3, { gap: 21 }); transformer(b, 22, -54, 3, { gap: 21 }); } else t = transformer(b, -30, -54, p.legs === 4 ? 1 : 3, { gap: p.legs === 4 ? 30 : 24, r: 9.4 });
    const per = star ? 3 : N / 2, gap = Math.min(26, 132 / per), x0 = -10 - (gap * (per - 1)) / 2, rows = star ? [-4] : [-12, 18], size = per > 4 ? 0.76 : 1; let last;
    rows.forEach((y, r) => {
      b.put([x0 - 12, y - 11, 0, x0 + gap * (per - 1) + 12, y + 11, 3], box(x0 - 12, y - 11, gap * (per - 1) + 24, 22, 0, 3, { r: 1.5 }) + D([[x0 - 9.5, y + 8, 3], [x0 + gap * (per - 1) + 9.5, y + 8, 3]]));
      for (let i = 0; i < per; i++) { const q = stud(b, x0 + gap * i, y, size, { z: 3, lit: r === 0 && i === 0 }); if (r === 0 && i === 0) last = q; }
    });
    const xe = x0 + gap * (per - 1) + 12;
    b.bus([[xe, rows[0]], [104, rows[0]]], 4); if (!star) b.bus([[xe, rows[1]], [104, rows[1]], [104, 2]], 4); else b.bus([[t[0] + 34, -54], [104, -54], [104, -24]], 4);
    const f = finned(b, 92, -26, 30, 30, 30, 7, { heat: 0.05 }), g = gauge(b, p.ripple / 0.6, { unit: '%' }), c = column(b, 118, -56, p.inverse / 640, { name: 'charge', h: 56 });
    b.pin(1, t).pin(2, last).pin(3, c).pin(4, f).pin(5, g, -15);
  },
  filter(b, p) {
    const t = transformer(b, -62, -52, 1, { gap: 30, r: 11, h: 32 });
    b.bus([[-40, -50], [-14, -50]], 4).bus([[30, -50], [56, -50], [56, -44]], 4);
    const r = lying(b, 8, -50, 44, clamp(3 + p.rs * 0.9, 3, 9), { kind: 'resistor', body: 0.55, heat: 0.08, z: 13 });
    const q = bridgeBlock(b, 58, -30);
    b.bus([[50, -17], [50, 14], [6, 14]], 4).bus([[66, -17], [66, 30], [110, 30]], 4);
    const s = Math.cbrt(p.c / 500), c = can(b, -4, 12, clamp(13 * s, 6, 26), clamp(36 * s, 16, 70), { level: p.dcShare });
    const f = finned(b, 100, -10, 30, 34, clamp(16 + p.amps * 9, 14, 44), 7, { heat: clamp(p.amps * 0.12, 0, 0.5) });
    const g = gauge(b, p.surge / 120, { unit: 'A', limit: p.ifsm / 120, over: p.surge > p.ifsm });
    b.pin(1, t).pin(2, r).pin(3, q).pin(4, c).pin(5, f).pin(6, g, -15);
  },
  line(b, p) {
    const a = inlet(b, -70, -48); b.bus([[-58, -48], [-48, -48]], 4).bus([[22, -48], [40, -48]], 4);
    const l = choke(b, -13, -48, clamp(34 + 60 * p.zr, 30, 54), clamp(7 + 34 * p.zr, 7, 15), Math.round(clamp(4 + p.zr * 60, 4, 16)));
    const q = bridgeBlock(b, 54, -46); b.bus([[67, -46], [84, -46]], 4);
    const c = can(b, 104, -46, 17, 44, { level: p.dcShare });
    b.put([-78, -6, 0, 74, 32, 5], box(-78, -6, 152, 38, 0, 5, { bevel: 1 }) + D([[-74, 28, 5], [70, 28, 5], [70, -2, 5]]) + L(k.lineOnTop([-78, 20], [74, 20], 5, P), 'faint'));
    [1, p.h3, p.h5, p.h7, p.h9, p.h11].forEach((h, i) => { const x = -62 + i * 24, z = Math.max(0.8, h * 52); b.put([x - 6, 2, 5, x + 6, 14, 5 + z], box(x - 7, 1, 14, 14, 5, 0.8, { tone: 'lo', bevel: 0 }) + box(x - 5.5, 2.5, 11, 11, 5.8, z, { tone: 'hi', lit: i === 0 }) + k.faceTextSvg(k.topMatrix([x, 27.5], 5, P, 'x'), String(i * 2 + 1), { size: 9, tone: 'hi', anchor: 'middle' })); });
    const f = finned(b, 96, -2, 30, 30, 24, 7, { heat: 0.15 }), g = gauge(b, p.pf, { unit: 'PF' });
    b.pin(1, a).pin(2, l).pin(3, q).pin(4, c).pin(5, [-38, 8, 5.8 + p.h3 * 52]).pin(6, g, -15).pin(7, f);
  },
  doubler(b, p) {
    const a = inlet(b, -72, -46); b.bus([[-60, -46], [-46, -46]], 4);
    const r = lying(b, -24, -46, 40, clamp(3 + p.rs * 0.07, 3, 8), { kind: 'resistor', body: 0.55, z: 13 });
    const full = p.full > 0.5, s = Math.cbrt(p.c / 20), R = clamp(12 * s, 7, 17), H = clamp(36 * s, 20, 56);
    b.bus([[-2, -46], [8, -46], [8, -28]], 4);
    const d1 = lying(b, 38, -50, 44, 5, { kind: 'diode', lit: true, z: 13 }), d2 = lying(b, 38, -26, 44, 5, { kind: 'diode', z: 13 });
    b.bus([[62, -50], [86, -50]], 4).bus([[62, -26], [70, -26], [70, 16]], 4).bus([[-10, 16], [104, 16]], 4);
    const c1 = can(b, full ? 92 : -14, full ? -40 : 14, R, H, { level: p.v1 }), c2 = can(b, full ? -14 : 92, full ? 14 : -40, R, H, { level: p.v2 });
    const f = finned(b, 98, 0, 30, 32, clamp(14 + p.amps * 90, 14, 40), 7, { heat: clamp(p.amps, 0, 0.4) }), g = gauge(b, p.dc / 400, { unit: 'V' });
    const [m, n] = full ? [c1, c2] : [c1, c2];
    b.pin(1, a).pin(2, r).pin(3, d1).pin(4, d2).pin(5, m).pin(6, n).pin(7, f).pin(8, g, -15);
  },
  fuse(b, p) {
    const z = Math.sqrt(p.rating / 150), r = clamp(9 * z, 6, 15);
    const a = inlet(b, -72, -44); b.bus([[-60, -44], [-52, -44]], 8);
    const f = lying(b, -8, -44, 84, r, { kind: 'fuse', body: 0.72, z: 19, lit: true, link: p.shorted < 0.5 });
    b.bus([[36, -44], [66, -44]], 8);
    const d = stud(b, 84, -42, 1.7, { lit: false, heat: clamp(p.share * 0.55, 0, 0.9) });
    b.bus([[84, -24], [84, 16], [34, 16]], 8);
    b.put([-34, 4, 0, 32, 30, 14], box(-34, 6, 16, 22, 0, 10) + box(16, 6, 16, 22, 0, 10) + (p.shorted > 0.5 ? box(-32, 12, 62, 9, 10, 3.6, { tone: 'hi', lit: true }) : box(-32, 12, 30, 9, 10, 3.6, { tone: 'hi' })) + D([[-26, 16.5, 13.8]], 1) + (p.shorted > 0.5 ? D([[24, 16.5, 13.8]], 1) : D([[24, 16.5, 10]], 1)));
    const g = gauge(b, p.share / 2, { unit: '%', limit: 0.5, over: p.share >= 1 });
    b.pin(1, a).pin(2, f).pin(3, d).pin(4, [0, 16, 14]).pin(5, g, -15);
  },
  recovery(b, p) {
    const s1 = finned(b, -66, -60, 46, 26, 34, 9, { heat: clamp(p.watts / 700, 0, 0.8) });
    b.put([-62, -33.9, 0, -24, -18, 3], box(-62, -33, 38, 15, 0, 3)); const m = tab(b, -43, -29.5, { z: 3, g: 1.35, heat: clamp(p.watts / 500, 0, 0.9), lit: true });
    finned(b, 14, -60, 46, 26, 34, 9, { heat: 0.08 });
    b.put([18, -33.9, 0, 56, -18, 3], box(18, -33, 38, 15, 0, 3)); const d = tab(b, 37, -29.5, { z: 3, g: 1.35 });
    b.bus([[-36, -18], [-36, 0], [30, 0], [30, -18]], 5).bus([[44, -18], [44, 10], [92, 10]], 5).bus([[-3, 0], [-3, 14]], 5);
    const l = choke(b, -2, 30, 62, 11, 11); b.bus([[-50, -18], [-50, 12], [-62, 12]], 3);
    b.put([-82, 0, 0, -58, 0, 0], ''); const q = column(b, 88, -44, p.charge / 12000, { name: 'charge', h: 56 }), c = can(b, 104, 8, 12, 34, { level: 0.8 });
    const g = gauge(b, p.watts / 900, { unit: 'W' });
    b.pin(1, m).pin(2, s1, 13).pin(3, d).pin(4, q).pin(5, l).pin(6, c).pin(7, g, -15);
  },
  snubber(b, p) {
    const a = can(b, -66, -46, 13, 38, { level: 0.8 }); b.bus([[-52, -46], [-42, -46]], 4);
    const l = choke(b, -14, -46, 52, clamp(6 + p.l * 10, 6, 14), Math.round(clamp(4 + p.l * 14, 4, 14)));
    b.bus([[14, -46], [40, -46]], 4).bus([[40, -46], [40, 14], [-46, 14]], 4).bus([[96, -46], [96, 14], [36, 14]], 4);
    const d = lying(b, 68, -46, 52, 8, { kind: 'diode', lit: true, z: 15, heat: p.avalanche > 0.5 ? 0.85 : 0.05 });
    const snub = p.mode === 'snubber', zen = p.mode === 'zener'; let r = [-20, 14, 3], c = [24, 14, 3], z = [68, 14, 3];
    if (snub) { r = lying(b, -20, 14, 40, clamp(2.8 + p.r * 0.07, 2.8, 7), { kind: 'resistor', body: 0.55, z: 13, heat: clamp(p.watts / 60, 0, 0.7) }); c = filmCap(b, 22, 14, clamp(Math.cbrt(p.c / 500) * 1.2, 0.6, 2)); } else { socket(b, -30, 14); socket(b, -8, 14); socket(b, 22, 14); }
    if (zen) z = lying(b, 68, 14, 42, 6, { kind: 'diode', z: 13, heat: clamp(p.watts / 60, 0, 0.7) }); else { socket(b, 56, 14); socket(b, 80, 14); z = [80, 14, 3]; }
    const g = gauge(b, p.peak / 1600, { unit: 'V', limit: p.rating / 1600, over: p.peak > p.rating });
    b.pin(1, a).pin(2, l).pin(3, d).pin(4, r).pin(5, c).pin(6, z).pin(7, g, -15);
  },
};
/** Returns the inside of the SVG for one bench. */
export function scene(name, numbers) { const b = new Bench(); SCENES[name].call({}, b, numbers); return b.svg(); }
export const frame = (id, label) => k.figureSvg({ ...SIZE, label, body: '' }).replace('<svg', `<svg id="${id}"`);
