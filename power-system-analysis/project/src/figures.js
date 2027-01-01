// All drawing code, built on the anatomy kit (../kit, MIT licence). The rest of the lesson uses only:
//   drawFigure(id, ctx) -> svg string        the bench for one problem
//   drawPlots(id, ctx)  -> [{ key, svg }]    plain plots that go with it
//   tidyLabels(svg)                          once on the page: keeps labels apart and inside the drawing
// ctx = { v: inputs and outputs now, b: the same for the book's values, t: label strings, f(value, decimals), calc(changes) }
// Nothing here computes a result: every size, needle and glow is read from ctx.v.
import * as isoKit from '../kit/iso-kit.mjs';
import * as lathe from '../kit/lathe.mjs';
import { add, abs, scale } from './model.mjs';

const W = 640, H = 430, TAU = Math.PI * 2;
const clamp = (x, a, b) => Math.min(b, Math.max(a, x)), r1 = n => Math.round(n * 10) / 10;
const many = (n, f) => Array.from({ length: n }, (_, i) => f(i)).join('');
const PH = ['pa', 'pb', 'pc'];
let P, C, items;                                                    // camera, context and draw list of the figure in hand

/** Parts are drawn once and reused while a control moves. Only parts whose own numbers change are drawn again. */
const cache = new Map();
const keep = (name, fn) => (...a) => {
  const key = name + JSON.stringify(a) + P.key; let r = cache.get(key);
  if (!r) { if (cache.size > 4000) cache.clear(); cache.set(key, r = fn(...a)); }
  return r;
};

const kept = (kit, names) => ({ ...kit, ...Object.fromEntries(names.map(n => [n, keep(n, kit[n])])) });
const k = kept(isoKit, ['slabOf', 'cylinder', 'knurl', 'coil', 'ring', 'sideArc', 'radialTicks']);
const G = kept(lathe, ['disc', 'solidOf', 'sphereOf', 'arcOf', 'circleOf', 'ribsOf', 'dotsOf']);

// ---- small kit wrappers ----
const S = (paths, className = '', o = {}) => k.solidSvg(paths, { tone: 'mid', className, ...o });
const Ln = (d, tone = 'lo', o = {}) => k.lineSvg(d, { tone, ...o });
const at = p => k.iso(p, P);
const dots = (pts, size = .5, tone = 'mid') => k.dotsSvg(pts.map(at), { size, tone });
const put = (p, s, bias = 0) => items.push({ d: k.depthOf(p, P) + bias, s });
const box = keep('box', (x, y, w, d, z, h, c = '', o = {}, r = 1.5, b = .5) => S(k.slabOf({ x, y, w, d, r }, z, h, P, 3, b), c, o));
const cyl = keep('cyl', (x, y, r, z, h, c = '', o = {}, b = .4) => S(k.cylinder(x, y, r, z, h, P, r > 9 ? 40 : 20, b), c, o));
const face = (pts, c, st = '') => `<path d="${k.pathOf(pts.map(at), true)}" class="${c}"${st ? ` style="${st}"` : ''}/>`;
const axisX = (x, y, z) => G.frameOf([x, y, z], [1, 0, 0], [0, 1, 0], [0, 0, 1]);
const axisY = (x, y, z) => G.frameOf([x, y, z], [0, 1, 0], [1, 0, 0], [0, 0, 1]);
const turned = (F, prof, c = '', o = {}) => S(G.solidOf(prof, F, P), c, o);
/** A conductor: an outline and a phase-coloured core. pts are world points, w is the width on screen. */
const wire = (pts, c, w) => { const d = k.pathOf(pts.map(at)); return `<path d="${d}" class="wo" style="stroke-width:${r1(w + 1.6)}"/><path d="${d}" class="wi ${c}" style="stroke-width:${r1(w)}"/>`; };
const hang = (a, b, dip, n = 12) => Array.from({ length: n + 1 }, (_, i) => { const t = i / n; return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t - dip * 4 * t * (1 - t)]; });
const wide = (i, max, hi = 6) => 1.6 + clamp(i / max, 0, 1) * hi;

// ---- labels: text beside the part it names, with a mark when the value has left the book's ----
const label = (p, s, dy = 0, a = 'middle', c = '') => { const [x, y] = at(p); return `<text x="${r1(x)}" y="${r1(y + dy)}" class="lb ${c}" text-anchor="${a}">${s}</text>`; };
function tag(p, name, key, dec, unit, dy = 0, a = 'middle', c = '') {
  const v = C.v[key], b = C.b[key], d = v == null || b == null ? 0 : v - b, moved = Math.abs(d) > Math.max(Math.abs(b) * 1e-3, 1e-9);
  return label(p, `${name ? `<tspan class="nm">${name} </tspan>` : ''}${v == null ? C.t.none : `${C.f(v, dec)} ${unit}`}${moved ? `<tspan class="mk">${d > 0 ? ' ▲' : ' ▼'}</tspan>` : ''}`, dy, a, c);
}

// ---- the bench every figure stands on ----
const bench = keep('bench', (w, d) => {
  const B = { x: -w / 2, y: -d / 2, w, d, r: 8 }, near = pts => [...pts].sort((a, b) => k.depthOf([...a, 0], P) - k.depthOf([...b, 0], P));
  let s = `<path class="iso-halo" d="${k.haloOf(B, -16, 11, P)}"/>`;
  for (const [x, y] of near(k.corners(B, 20))) s += cyl(x, y, 7, -16, 1.6, '', { tone: 'lo' }, 0) + cyl(x, y, 5.4, -14.4, 3.4);
  s += S(k.slabOf(B, -11, 11, P, 8, 1.4), 'm-bench', { inner: Ln(k.sideSeam(B, -3, P, 8), 'faint') }) + Ln(k.planOutline(k.insetPlan(B, 5), 0, P), 'lo');
  const sc = k.corners(B, 11);
  s += sc.map(([x, y]) => cyl(x, y, 2.6, 0, .8, '', {}, 0) + Ln(k.lineOnTop([x - 1.8, y - 1], [x + 1.8, y + 1], .8, P), 'mid', { free: true })).join('');
  const st = { x: B.x + 22, y: B.y + d - 13, w: w * .46, d: 6, r: 1 }, tk = k.topTicks(st.x + 3, st.x + st.w - 3, 4, 5, st.y + .7, .6, [1.8, 3.4], P);
  s += S(k.slabOf(st, 0, .6, P, 3), 'm-plate', { crease: 'none' }) + Ln(tk.minor, 'lo') + Ln(tk.major, 'mid');
  const lp = { x: B.x + w - 62, y: B.y + d - 17, w: 36, d: 10, r: 1.5 };
  return s + S(k.slabOf(lp, 0, .8, P, 4), 'm-plate') + Ln(k.planOutline(k.insetPlan(lp, 1.4), .8, P), 'faint') + many(3, i => Ln(k.lineOnTop([lp.x + 4, lp.y + 3 + i * 2], [lp.x + [29, 22, 26][i], lp.y + 3 + i * 2], .8, P), 'lo', { free: true })) + dots([[lp.x + 33, lp.y + 5, .8]]);
});

// ---- equipment ----
/** Porcelain bushing or post insulator: sheds on a core, a metal cap and a stud. Returns the stud height. */
const shed = keep('shed', (x, y, z, n, r = 3, p = 3) => {
  let s = '';
  for (let i = 0; i < n; i++) s += cyl(x, y, r * .62, z + i * p, p, 'm-porc', { crease: 'none' }, 0) + cyl(x, y, r * (1 - i * .04), z + i * p + p * .45, p * .4, 'm-porc', {}, 0);
  return { s: s + cyl(x, y, r * .5, z + n * p, 1.8, 'm-brass', {}, 0) + cyl(x, y, r * .28, z + n * p + 1.8, 1.6, 'm-brass', {}, 0), z: z + n * p + 2.6 };
});
/** Alternator lying along x: bed, feet, ribbed frame, end bells, coupling, exciter and a terminal box with three studs. */
const alternator = keep('alternator', (x, y, len = 54, r = 16, o = {}) => {
  const z = r + 9, F = axisX(x, y, z), h = len / 2;
  let s = box(x - h - 8, y - r * .8, len + 26, r * 1.6, 0, 3.4) + dots([[x - h - 4, y + r * .62, 3.4], [x + h + 12, y + r * .62, 3.4], [x - h - 4, y - r * .62, 3.4], [x + h + 12, y - r * .62, 3.4]]);
  s += box(x - h + 3, y - r * .72, 7, r * 1.44, 3.4, 9) + box(x + h - 10, y - r * .72, 7, r * 1.44, 3.4, 9);
  s += S(G.disc(-h - 15, -h - 3, 2.6, F, P), 'm-steel') + S(G.disc(-h - 15, -h - 12, 5.5, F, P), 'm-steel') + turned(F, [[-h - 5, r * .5], [-h - 3, r * .7, 1], [-h, r * .92]], 'm-dark');
  s += S(G.disc(-h, h, r, F, P, { bevel: .6 }), 'm-paint', { inner: Ln([-h + 5, h - 5].map(q => G.arcOf(F, q, r, P)).join(''), 'faint') }) + k.fadedSvg(G.ribsOf(F, -h + 5, h - 5, r, 44, P, { fade: [.02, .3] }), { tone: 'lo' });
  if (o.heat) s += `<g class="glow" style="opacity:${r1(clamp(o.heat, 0, .75) * 100) / 100}">${`<path d="${G.disc(-h, h, r, F, P).fill}" class="hot"/>`}</g>`;
  s += k.dotsSvg(G.dotsOf(F, h, r * .84, 12, P), { size: .5 }) + turned(F, [[h, r * .92], [h + 3, r * .7, 1], [h + 5, r * .5]], 'm-dark') + S(G.disc(h + 5, h + 13, r * .44, F, P, { bevel: .4 }), 'm-paint') + Ln(G.circleOf(F, h + 13, r * .2, P), 'mid');
  const tz = z + r - 2.5, tb = { x: x - 10, y: y - 9, w: 20, d: 18, r: 1.5 };
  s += S(k.slabOf(tb, tz, 7, P, 3, .5), 'm-dark') + dots(k.corners(tb, 2.4).map(q => [...q, tz + 7]), .4);
  const st = [-6, 0, 6].map(q => [x, y + q, tz + 7]);
  s += st.map(q => cyl(q[0], q[1], 1.7, q[2], 3, 'm-porc', {}, 0) + cyl(q[0], q[1], .9, q[2] + 3, 1.4, 'm-brass', {}, 0)).join('');
  return { s, studs: st.map(q => [q[0], q[1], q[2] + 4]) };
});
/** Diesel driver: crankcase, four cylinder heads, manifold and flywheel. Its shaft end is at x + 40. */
const engine = keep('engine', (x, y) => {
  let s = box(x - 26, y - 13, 56, 26, 0, 3.4) + box(x - 23, y - 10, 46, 20, 3.4, 16, 'm-paint', { inner: Ln(k.sideSeam({ x: x - 23, y: y - 10, w: 46, d: 20, r: 1.5 }, 13, P, 3), 'faint') });
  s += many(4, i => face([[x - 19 + i * 11, y + 10, 6], [x - 12 + i * 11, y + 10, 6], [x - 12 + i * 11, y + 10, 11.5], [x - 19 + i * 11, y + 10, 11.5]], 'pane'));
  s += many(4, i => box(x - 21 + i * 11, y - 7, 9, 14, 19.4, 7, 'm-steel') + cyl(x - 16.5 + i * 11, y, 2.2, 26.4, 2.4, 'm-dark', {}, 0));
  s += S(G.disc(-21, 21, 2, axisX(x, y - 9, 25), P), 'm-porc') + S(G.disc(23, 28, 11, axisX(x, y, 18), P), 'm-dark', { inner: '' }) + k.dotsSvg(G.dotsOf(axisX(x, y, 18), 28, 8, 8, P, { all: true }), { size: .5 }) + S(G.disc(28, 38, 2.6, axisX(x, y, 18), P), 'm-steel');
  return s;
});
/** Transformer: skid, welded tank, radiator bank, conservator, three tall and three short bushings. */
const transformer = keep('transformer', (x, y, q = 1) => {
  const w = 30 * q, d = 34 * q, h = 30 * q, T = { x: x - w / 2, y: y - d / 2, w, d, r: 2 };
  let s = box(T.x - 2, T.y + 3, w + 4, 4, 0, 3) + box(T.x - 2, T.y + d - 7, w + 4, 4, 0, 3);
  s += S(k.slabOf(T, 3, h, P, 4, .6), 'm-tank', { inner: Ln([.18, .82].map(m => k.sideSeam(T, 3 + h * m, P, 4)).join(''), 'faint') });
  s += many(5, i => box(T.x + 2.4 + i * (w - 7) / 4.2, T.y + d, 2, 6.5 * q, 5, h - 6, 'm-tank', {}, .6, .3));
  const L = k.insetPlan(T, -1.4), top = 3 + h + 2;
  s += S(k.slabOf(L, 3 + h, 2, P, 4, .4), 'm-tank') + dots([...k.corners(L, 2), [x, L.y + L.d - 2], [x, L.y + 2]].map(c => [c[0], c[1], top]), .45);
  s += cyl(x - w * .4, y - d * .3, 1.4, top, 9 * q, 'm-steel', {}, 0) + cyl(x - w * .4, y + d * .3, 1.4, top, 9 * q, 'm-steel', {}, 0) + S(G.disc(-d * .44, d * .44, 4.6 * q, axisY(x - w * .4, y, top + 12 * q), P, { bevel: .4 }), 'm-tank') + S(G.disc(d * .44, d * .44 + .8, 2, axisY(x - w * .4, y, top + 12 * q), P), 'm-steel');
  const hv = [], lv = [];
  for (const i of [-1, 0, 1]) { const b = shed(x - w * .06, y + i * d * .3, top, 2, 2.4 * q, 3 * q); s += b.s; lv.push([x - w * .06, y + i * d * .3, b.z]); }
  for (const i of [-1, 0, 1]) { const b = shed(x + w * .32, y + i * d * .3, top, 5, 3.1 * q, 3.4 * q); s += b.s; hv.push([x + w * .32, y + i * d * .3, b.z]); }
  return { s, hv, lv, top };
});
/** Lattice mast with one wide bridge and three insulator strings: a flat arrangement, so all three conductors show. */
const mast = keep('mast', (x, y, h = 88, half = 25, strings = true) => {
  const b = 8.5, t = 2.6, leg = (z, sx, sy) => { const m = b + (t - b) * z / h; return [x + sx * m, y + sy * m, z]; };
  let back = '', front = '', zs = [0, .2, .38, .54, .68, .8, .9, 1].map(q => q * h);
  const side = (a, c, o) => zs.slice(0, -1).forEach((z, i) => { o.d += k.segment(leg(z, ...a), leg(zs[i + 1], ...c), P) + k.segment(leg(z, ...c), leg(zs[i + 1], ...a), P) + k.segment(leg(zs[i + 1], ...a), leg(zs[i + 1], ...c), P); });
  const B = { d: '' }, A = { d: '' };
  side([-1, -1], [1, -1], B); side([-1, -1], [-1, 1], B); side([1, -1], [1, 1], A); side([-1, 1], [1, 1], A);
  back = Ln(B.d, 'lo'); front = Ln(A.d, 'mid');
  let s = k.corners({ x: x - b, y: y - b, w: b * 2, d: b * 2, r: 0 }, 0).sort((p, q) => p[0] + p[1] - q[0] - q[1]).map(c => box(c[0] - 2.4, c[1] - 2.4, 4.8, 4.8, 0, 2, 'm-conc', {}, .8, 0)).join('');
  s += Ln(k.segment(leg(0, -1, -1), leg(h, -1, -1), P), 'hi', { className: 'leg' }) + back + [[1, -1], [-1, 1], [1, 1]].map(c => Ln(k.segment(leg(0, ...c), leg(h, ...c), P), 'hi', { className: 'leg' })).join('') + front;
  // bridge truss
  const zb = h - 4, zt = h + 3, e = half + 4, bays = 8;
  let tr = '';
  for (const sx of [-2.2, 2.2]) { tr += k.segment([x + sx, y - e, zb], [x + sx, y + e, zb], P) + k.segment([x + sx, y - e * .75, zt], [x + sx, y + e * .75, zt], P) + k.segment([x + sx, y - e, zb], [x + sx, y - e * .75, zt], P) + k.segment([x + sx, y + e, zb], [x + sx, y + e * .75, zt], P); }
  for (let i = 0; i < bays; i++) { const a = y - e * .75 + i * e * 1.5 / bays, c = a + e * 1.5 / bays; tr += k.segment([x + 2.2, a, i % 2 ? zt : zb], [x + 2.2, c, i % 2 ? zb : zt], P); }
  s += Ln(tr, 'hi', { className: 'truss' });
  const pts = [];
  for (const i of [-1, 0, 1]) { const yy = y + i * half; if (strings) for (let q = 3; q >= 0; q--) s += cyl(x, yy, 2.5, zb - 3.4 - q * 3, 1.3, 'm-porc', {}, 0); s += Ln(k.segment([x, yy, zb], [x, yy, zb - 13.5], P), 'mid'); pts.push([x, yy, zb - 14]); }
  return { s, pts, z: zb - 14 };
});
/** Dial gauge lying face up, after the kit's own recipe. frac 0 to 1 sweeps the needle over 270 degrees. */
function dial(x, y, z, R, frac, c = '') {
  const top = z + 7, an = -.75 * Math.PI + 1.5 * Math.PI * clamp(frac, 0, 1), t = k.radialTicks(x, y, R - 3, 30, 5, top, [1.3, 2.8], P, -.75 * Math.PI, 1.5 * Math.PI);
  return S(k.cylinder(x, y, R, z, 7, P, 56, .8), 'm-dial ' + c, { crease: 'lo' }) + Ln(k.knurl(x, y, R, top - 3, top, 64, P, .3), 'lo') + Ln(k.sideArc(x, y, R, top - 3, P, 40), 'faint') + Ln(k.ring(x, y, R - 2.2, top, P, 56), 'lo') + Ln(t.minor, 'lo') + Ln(t.major, 'mid')
    + `<path class="needle" d="${k.lineOnTop([x - Math.sin(an) * 3, y + Math.cos(an) * 3], [x + Math.sin(an) * (R - 4), y - Math.cos(an) * (R - 4)], top + .2, P)}"/>` + cyl(x, y, 1.7, top, 1.4, 'm-dark', {}, 0);
}
/** Level column: a slotted post whose slider sits at a height set by a value. A notch marks the book's value. */
function column(x, y, frac, ref, h = 62, c = 'm-lit') {
  const z = 4 + clamp(frac, 0, 1) * (h - 10), zr = 4 + clamp(ref, 0, 1) * (h - 10), y1 = y + 3;
  return cyl(x, y, 7.5, 0, 2.4) + box(x - 5, y - 3, 10, 6, 2.4, h, 'm-plate', {}, 1, .4) + face([[x - 1, y1, 6], [x + 1, y1, 6], [x + 1, y1, h], [x - 1, y1, h]], 'slotv') + Ln(many(11, i => k.segment([x - 5, y1, 6 + i * (h - 8) / 10], [x - (i % 5 ? 3.2 : 1.6), y1, 6 + i * (h - 8) / 10], P)), 'mid', { free: true })
    + `<path class="refm" d="${k.segment([x - 5, y1, zr + 2], [x + 5, y1, zr + 2], P)}"/>` + box(x - 6.4, y - 4.2, 12.8, 9.4, z, 4, c, {}, 1, .4);
}
const building = keep('building', (x, y, w, d, h, lit = 1, c = 'm-brick') => {
  let s = box(x, y, w, d, 0, h, c, {}, .6, .4) + box(x + w * .15, y + d * .2, w * .25, d * .3, h, 4, 'm-dark', {}, .6, .2);
  const nx = Math.max(1, Math.round(w / 8)), ny = Math.max(1, Math.round(d / 8)), nz = Math.max(1, Math.floor(h / 9));
  for (let j = 0; j < nz; j++) { const z0 = 4 + j * 9, z1 = z0 + 4.6;
    for (let i = 0; i < nx; i++) { const a = x + (i + .28) * w / nx, b = a + w / nx * .46; s += face([[a, y + d, z0], [b, y + d, z0], [b, y + d, z1], [a, y + d, z1]], 'pane') + face([[a, y + d, z0], [b, y + d, z0], [b, y + d, z1], [a, y + d, z1]], 'lamp', `opacity:${r1(lit * 10) / 10}`); }
    for (let i = 0; i < ny; i++) { const a = y + (i + .28) * d / ny, b = a + d / ny * .46; s += face([[x + w, a, z0], [x + w, b, z0], [x + w, b, z1], [x + w, a, z1]], 'pane') + face([[x + w, a, z0], [x + w, b, z0], [x + w, b, z1], [x + w, a, z1]], 'lamp', `opacity:${r1(lit * 8) / 10}`); } }
  return s;
});
const motor = keep('motor', (x, y, q = 1) => {
  const r = 13 * q, z = r + 6, F = axisX(x, y, z), h = 20 * q;
  let s = box(x - h * .9, y - r, h * 1.8, r * 2, 0, 2.6) + box(x - h * .7, y - r * .9, 6, r * 1.8, 2.6, 5) + box(x + h * .7 - 6, y - r * .9, 6, r * 1.8, 2.6, 5) + S(G.disc(-h - 5, -h, r * .86, F, P), 'm-dark');
  s += S(G.disc(-h, h, r, F, P, { bevel: .5 }), 'm-motor') + k.fadedSvg(G.ribsOf(F, -h, h, r, 40, P, { fade: [.02, .3], seams: false }), { tone: 'mid' }) + turned(F, [[h, r * .9], [h + 3, r * .6, 1], [h + 4, r * .35]], 'm-dark') + S(G.disc(h + 4, h + 15, 2.4, F, P), 'm-steel') + box(x - 7, y - 6, 14, 12, z + r - 2, 7, 'm-dark');
  return { s, box: [x, y, z + r + 5] };
});
/** Three wound resistor cores on a frame, with studs at both ends. The links show the wye or delta connection. */
function loadFrame(x, y, o) {
  const ys = [-28, 0, 28].map(q => y + q), z = 19, xl = x - 40, xr = x + 40;
  let s = box(x - 50, y - 42, 100, 84, 0, 4, 'm-frame', {}, 4, .8) + Ln(k.planOutline(k.insetPlan({ x: x - 50, y: y - 42, w: 100, d: 84, r: 4 }, 3), 4, P), 'faint') + dots(k.corners({ x: x - 50, y: y - 42, w: 100, d: 84, r: 4 }, 5).map(c => [...c, 4]));
  const stud = (X, Y) => cyl(X, Y, 4.4, 4, 3) + shed(X, Y, 7, 2, 3.6, 3.6).s, link = [];
  ys.forEach((yy, i) => {
    const F = axisX(x, yy, z), hot = r1(clamp(o.heat[i], 0, .85) * 100) / 100;
    s += stud(xl, yy) + box(x - 30, yy - 5, 5, 10, 4, 9) + S(G.disc(-32, -28, 4, F, P), 'm-brass') + S(G.disc(-28, 28, 8, F, P, { bevel: .5 }), 'm-ceram');
    s += `<path d="${G.disc(-28, 28, 8, F, P).fill}" class="hot" style="opacity:${hot}"/>` + `<path class="wind ${PH[i]}" d="${Array.from({ length: 15 }, (_, q) => G.arcOf(F, -24.5 + q * 3.5, 8.3, P)).join('')}"/>`;
    s += S(G.disc(28, 32, 4, F, P), 'm-brass') + wire([[xl, yy, 16], [x - 32, yy, z]], PH[i], o.w[i] * .8) + wire([[x + 32, yy, z], [xr, yy, 16]], PH[i], o.w[i] * .8) + stud(xr, yy);
  });
  if (o.conn === 'Y') s += box(xr - 3, ys[0] - 5, 6, ys[2] - ys[0] + 10, 16.6, 2.4, 'm-copper', {}, 1, .4) + dots(ys.map(q => [xr, q, 19]), .9, 'hi');
  else { const w = Math.max(3, o.w[0] * .8), up = 34; s += [[0, 1, 0], [1, 2, 0], [2, 0, 12]].map(([a, b, dz]) => wire([[xr, ys[a], 17], [xr, ys[a], up + dz], [xl, ys[b], up + dz], [xl, ys[b], 17]], PH[a], w)).join(''); }
  return { s, inn: ys.map(q => [xl, q, 17]), star: [xr, ys[1], 19], xr, ys };
}
const post = (x, y, h, c = 'm-steel') => cyl(x, y, 3.4, 0, 2) + cyl(x, y, 1.8, 2, h - 2, c, { crease: 'none' }, 0) + cyl(x, y, 2.6, h, 2, 'm-porc', {}, 0);

// ---- one bench per problem ----
const EXT = { wide: [340, 150, 104], mid: [300, 168, 78], tall: [270, 160, 118] };
const cam = ([w, d, h], az = 42) => k.fitProjection([...k.boxCorners({ x: -w / 2, y: -d / 2, w, d }, -16, 0), [0, 0, h], [-w / 2 + 30, 0, h], [w / 2 - 40, 0, h * .8]], W, H, { pad: 12, azimuth: az });
const FIG = {
  threephase: { ext: [320, 150, 62], draw({ v, t }) {
    const w = wide(v.IL, 40), g = alternator(-104, -8, 58, 19, { heat: r1(v.IL / 11) / 10 }), L = loadFrame(92, -8, { conn: v.conn, heat: [0, 1, 2].map(() => .05 + v.P / 11000), w: [w, w, w] });
    put([-104, -8, 0], g.s); put([92, -8, 0], L.s);
    // the line: three copper runs on posts, each with its series coil
    [-28, 0, 28].forEach((q, i) => {
      const y = -8 + q, z = 30, c = k.coil(-34, 6, [y, z], 5, 7, 'x', P), r0 = `<path class="wind ${PH[i]}" d="${c.back}"/>`, r2 = `<path class="wind ${PH[i]}" d="${c.front}"/>`;
      put([-14, y, 0], post(-40, y, z - 3) + post(12, y, z - 3) + wire([g.studs[i], [-72 + i * 5, y, g.studs[i][2] + 4], [-52, y, z], [-34, y, z]], PH[i], w) + r0 + S(G.disc(-36, 8, 2.2, axisX(0, y, z), P), 'm-ceram') + r2 + wire([[8, y, z], [30, y, z], L.inn[i]], PH[i], w));
    });
    return label(g.studs[1], t.generator, -30) + label([-14, -36, 30], t.linePhase, -26) + tag([-24, 34, 0], t.lineLoss, 'Pl', 1, 'W', 40) + tag([-14, 20, 34], t.current, 'IL', 2, 'A', 26, 'end') + label([92, -50, 40], v.conn === 'Y' ? t.loadY : t.loadD, -22) + tag([92, 40, 0], t.eachElement, 'Iph', 2, 'A', 26);
  } },
  triangle: { ext: [310, 164, 70], draw({ v, t, f }) {
    const X = -92, w1 = wide(v.IL1, 170, 7), w2 = wide(v.IL2, 170, 7), wt = wide(v.IL, 300, 10);
    let s = box(X - 28, -52, 56, 96, 0, 40, 'm-cab', { inner: Ln(k.sideSeam({ x: X - 28, y: -52, w: 56, d: 96, r: 1.5 }, 34, P, 3), 'faint') }) + Ln([-20, 12].map(y => k.segment([X + 28, y, 0], [X + 28, y, 34], P)).join(''), 'lo');
    s += [[-36], [-4], [28]].map(([y], i) => face([[X + 28, y - 9, 10], [X + 28, y + 9, 10], [X + 28, y + 9, 28], [X + 28, y - 9, 28]], 'pane') + (i ? box(X + 28, y - 4, 3, 8, 14, 9, 'm-dark', {}, .6, .2) : many(4, j => Ln(k.segment([X + 28, y - 9, 13 + j * 4], [X + 28, y + 9, 13 + j * 4], P), 'lo')))).join('');
    s += dial(X, -26, 40, 21, v.IL / 400) + dial(X, 20, 40, 21, (v.pf - .5) / .5);
    s += box(X - 26, 36, 52, 5, 40, 3, 'm-plate'); put([X, 0, 0], s);
    const m = motor(84, -46, 1.35); put([84, -46, 0], m.s);
    put([10, -46, 0], wire([[X + 31, -4, 18], [-40, -4, 18], [-40, -46, 18], [40, -46, 18], [50, -46, 26], m.box], 'pa', w1) + many(2, i => post(-18 + i * 34, -46, 14)));
    // resistor bank and capacitor rack: load 2
    let q = box(36, 8, 96, 56, 0, 4, 'm-frame', {}, 3, .8);
    q += many(3, i => { const F = axisX(58, 20 + i * 15, 12); return S(G.disc(-16, 16, 5.4, F, P, { bevel: .4 }), 'm-ceram') + `<path d="${G.disc(-16, 16, 5.4, F, P).fill}" class="hot" style="opacity:${r1(clamp(v.P2 / 95000, .04, .8) * 100) / 100}"/><path class="wind cu" d="${Array.from({ length: 9 }, (_, j) => G.arcOf(F, -13 + j * 3.2, 5.6, P)).join('')}"/>`; });
    const n = Math.round(Math.sin(-v.th2 * Math.PI / 180) * 9);
    q += many(9, i => { const x = 88 + Math.floor(i / 3) * 14, y = 14 + (i % 3) * 15; return `<g class="${i < n ? '' : 'idle'}">` + box(x, y, 9, 11, 4, 22, 'm-can') + cyl(x + 3, y + 5.5, 1.1, 26, 3, 'm-porc', {}, 0) + cyl(x + 6.6, y + 5.5, 1.1, 26, 3, 'm-porc', {}, 0) + '</g>'; });
    put([84, 40, 0], q); put([10, 34, 0], wire([[X + 31, 28, 18], [-12, 28, 18], [22, 36, 18], [36, 36, 12]], 'pc', w2) + post(-14, 28, 14));
    put([X, -74, 0], wire([[X - 6, -80, 20], [X - 6, -52, 20]], 'ink', wt));
    return label([X, -26, 47], t.mainMeters, -34) + tag([X + 20, -26, 47], '', 'IL', 0, 'A', 8, 'start') + tag([X, 44, 0], t.pf, 'pf', 3, '', 30) + label([84, -46, 40], t.motorLoad, -28) + tag([0, -46, 20], '', 'IL1', 1, 'A', -16) + label([84, 64, 0], t.capLoad, 24) + tag([4, 34, 18], '', 'IL2', 1, 'A', 28);
  } },
  droop: { ext: [330, 166, 64], draw({ v, t }) {
    const set = (y, fn, p, i) => {
      const e = alternator(26, y, 44, 14, { heat: r1(Math.abs(p)) / 8 }); put([26, y, 0], e.s); put([-52, y, 0], engine(-52, y));
      // governor: the balls ride out and up as the set point rises
      const X = -112, a = .3 + (fn - 60) / 3 * .95, L = 17, z0 = 46, bx = Math.sin(a) * L, bz = Math.cos(a) * L, sl = z0 - bz * 1.7;
      let s = box(X - 13, y - 13, 26, 26, 0, 6, 'm-frame', {}, 3, .7) + dots(k.corners({ x: X - 13, y: y - 13, w: 26, d: 26, r: 3 }, 3.4).map(c => [...c, 6])) + cyl(X, y, 6, 6, 6) + Ln(k.knurl(X, y, 6, 6, 12, 30, P)) + cyl(X, y, 1.3, 12, z0 - 10, 'm-steel', {}, 0);
      s += Ln(k.segment([X, y, z0], [X - bx, y, z0 - bz], P) + k.segment([X - bx, y, z0 - bz], [X, y, sl], P), 'hi', { className: 'truss' }) + S(G.sphereOf([X - bx, y, z0 - bz], 4.6, P), 'm-brass') + cyl(X, y, 3.4, sl - 3, 4, 'm-steel') + cyl(X, y, 2.6, z0 - 1, 3, 'm-steel') + Ln(k.segment([X, y, z0], [X + bx, y, z0 - bz], P) + k.segment([X + bx, y, z0 - bz], [X, y, sl], P), 'hi', { className: 'truss' }) + S(G.sphereOf([X + bx, y, z0 - bz], 4.6, P), 'm-brass');
      put([X, y, 0], s);
      const bw = wide(Math.abs(p), 5, 7);
      put([66, y, 20], wire([e.studs[1], [44, y, 48], [70, y, 48]], p < 0 ? 'bad' : PH[i], bw), 30);
    };
    set(-42, v.f1, v.P1, 0); set(42, v.f2, v.P2, 2);
    put([70, 0, 0], post(70, -62, 46) + box(67, -62, 6, 124, 47, 3, 'm-copper', {}, 1, .4) + post(70, 62, 46), 8);
    put([112, -44, 0], box(96, -64, 38, 38, 0, 12, 'm-frame', {}, 2, .7) + dial(115, -45, 12, 17, (v.f - 57) / 6));
    const lit = clamp(v.PL / 5, .2, 1); put([118, 30, 0], building(98, 10, 20, 22, 30, lit) + building(124, 16, 18, 20, 18, lit, 'm-ceram') + building(102, 40, 34, 18, 14, lit)); put([84, 22, 40], wire([[70, 20, 50], [98, 22, 26]], 'ink', wide(v.PL, 5, 7)), 20);
    const mot = i => v.motoring === i ? label([26, i === 1 ? -42 : 42, 0], t.motoring, i === 1 ? -62 : 46, 'middle', 'warn') : '';
    return label([-52, -42, 40], t.gen1, -14) + tag([26, -42, 44], '', 'P1', 2, 'MW', -22) + tag([-112, -42, 48], '', 'f1', 1, 'Hz', -14) + label([-52, 42, 0], t.gen2, 34) + tag([36, 42, 0], '', 'P2', 2, 'MW', 34) + tag([-112, 42, 0], '', 'f2', 1, 'Hz', 34) + tag([115, -45, 20], '', 'f', 2, 'Hz', -20) + tag([124, 58, 0], t.load, 'PL', 1, 'MW', 18, 'end') + mot(1) + mot(2);
  } },
  geometry: { ext: [250, 190, 112], az: 38, draw({ v, t }) {
    const R = v.rad * 2.6, gap = v.D * 22 / 2 + R, z = 42;
    // spacing beam with its ruler; the clamps slide along y
    let s = box(-14, -86, 28, 172, 0, 5, 'm-frame', {}, 2, .7); const tk = k.topTicks(-72, 72, 5.5, 4, 2, 5, [3, 6], P, 'y'); s += Ln(tk.minor, 'lo') + Ln(tk.major, 'mid') + Ln(k.lineOnTop([2, -72], [2, 72], 5, P), 'mid');
    put([0, -90, 0], s, -400);
    for (const sg of [-1, 1]) {
      const y = sg * gap, F = axisX(0, y, z + R);
      let q = box(-11, y - 7, 22, 14, 5, 7) + dots([[-8, y, 12], [8, y, 12]]) + cyl(0, y, 5, 12, 3) + shed(0, y, 15, 5, 5.4, 4.6).s + box(-6, y - Math.max(4, R * .8), 12, Math.max(8, R * 1.6), z - 3, 4, 'm-brass');
      const rings = [14, 23, 32].map(m => G.circleOf(F, 0, R + m, P));
      q += `<path class="flux ${sg < 0 ? 'pa' : 'pc'}" d="${rings.join('')}"/>`;
      const c = sg < 0 ? 'm-red' : 'm-blue', seams = [-62, -42, -22, 22, 42, 62].map(m => G.arcOf(F, m, R, P)).join('');
      q += S(G.disc(-84, 84, R, F, P), 'm-alu', { inner: Ln(seams, 'faint') }) + S(G.disc(-7, 7, R + 1.2, F, P), c);
      // the cut end shows the strands
      const n = [1, 6, 12]; n.forEach((m, ring) => { for (let i = 0; i < m; i++) { const a = i / m * TAU, rr = ring * R * .4; q += `<path class="strand" d="${G.circleOf(G.frameOf([84, y + Math.cos(a) * rr, z + R + Math.sin(a) * rr], [1, 0, 0], [0, 1, 0], [0, 0, 1]), 0, R * .19, P)}"/>`; } });
      put([0, y, 0], q);
    }
    const np = 2 + Math.round(v.len / 10), span = 24 + v.len / 80 * 130;
    put([-108, 0, 0], many(np, i => { const y = -76 + span * i / (np - 1); return cyl(-108, y, 1.3, 0, 20, 'm-wood', { crease: 'none' }, 0) + box(-114, y - .8, 12, 1.6, 15, 1.6, 'm-wood', {}, .3, 0) + cyl(-112, y, .9, 16.6, 2, 'm-porc', {}, 0) + cyl(-104, y, .9, 16.6, 2, 'm-porc', {}, 0); }) + Ln(k.segment([-112, -76, 18.6], [-112, -76 + span, 18.6], P) + k.segment([-104, -76, 18.6], [-104, -76 + span, 18.6], P), 'hi'), -200);
    return tag([-108, -76 + span, 0], t.length, 'len', 0, 'km', 48, 'middle') + tag([0, 0, z + R], t.spacingShort, 'D', 1, 'm', 4) + tag([84, gap, z], t.radius, 'rad', 1, 'cm', -R * 1.6 - 14) + tag([60, gap, z], t.reactance, 'x', 3, 'Ω/km', R * 1.6 + 42) + label([40, 84, 0], t.enlarged, 26);
  } },
  line: { ext: EXT.wide, draw({ v, t }) {
    const w = wide(v.I, 560), T = transformer(-128, 0), a = mast(-52, 0), b = mast(48, 0);
    put([-128, 0, 0], T.s); put([-52, 0, 0], a.s); put([48, 0, 0], b.s);
    const ends = [-1, 0, 1].map(i => [116, i * 16, 38]);
    put([108, 0, 0], box(110, -24, 12, 48, 0, 3) + ends.map(e => shed(e[0], e[1], 3, 9, 3.4, 3.5).s).join(''));
    put([140, 0, 0], building(130, -46, 26, 22, 34, .9) + building(132, -14, 22, 20, 22, .9, 'm-ceram') + building(128, 16, 28, 26, 16, .9));
    a.pts.forEach((p, i) => { put([0, p[1], 60], wire(hang(T.hv[i], p, 5), PH[i], w) + wire(hang(p, b.pts[i], 8), PH[i], w) + wire(hang(b.pts[i], ends[i], 7), PH[i], w), 60); });
    const cap = x => { let s = ''; [-25, 0, 25].forEach((y, i) => { s += cyl(x, y, 6, 0, 3) + cyl(x, y, 4.6, 3, 11, 'm-can') + shed(x, y, 14, 2, 3, 3).s + Ln(k.segment([x, y, 22], [x, y, a.z - 5], P), 'mid', { className: 'charge ' + PH[i] }); }); return s; };
    if (v.model === 'M') { put([-22, 0, 0], cap(-20)); put([18, 0, 0], cap(16)); }
    put([-92, 58, 0], column(-92, 50, v.VSLL / 330, 210 / 330)); put([112, 58, 0], column(92, 50, 210 / 330, 210 / 330));
    return label([-128, 0, 60], t.sending, -26) + tag([-92, 56, 0], '', 'VSLL', 0, 'kV', 24) + label([92, 56, 0], '210 kV', 24) + label([128, -40, 40], t.receiving, -22) + tag([0, -25, a.z], t.current, 'IS', 0, 'A', -20) + tag([0, 56, 0], '', 'len', 0, 'km', 24) + (v.model === 'M' ? label([0, 25, 14], t.charging, 16) : '');
  } },
  perunit: { ext: EXT.wide, draw({ v, t }) {
    const zone = (x, w, c) => S(k.slabOf({ x, y: -62, w, d: 116, r: 3 }, 0, .9, P, 4), c, { crease: 'none' });
    put([0, -70, 0], zone(-164, 82, 'm-z1') + zone(-80, 158, 'm-z2') + zone(80, 84, 'm-z3'), -500);
    const g = alternator(-134, 0, 34, 12), T1 = transformer(-80, 0, .82), a = mast(-28, 0, 74, 22), b = mast(30, 0, 74, 22), T2 = transformer(82, 0, .82), m = alternator(134, 0, 30, 12);
    put([-134, 0, 0], g.s); put([-80, 0, 0], T1.s); put([-28, 0, 0], a.s); put([30, 0, 0], b.s); put([82, 0, 0], T2.s); put([134, 0, 0], m.s);
    [0, 1, 2].forEach(i => { put([-108, 0, 40], wire(hang(g.studs[i], T1.lv[i], 2), PH[i], 1.8), 30); put([0, a.pts[i][1], 50], wire(hang(T1.hv[i], a.pts[i], 3), PH[i], 1.8) + wire(hang(a.pts[i], b.pts[i], 6), PH[i], 1.8) + wire(hang(b.pts[i], T2.hv[i], 3), PH[i], 1.8), 50); put([108, 0, 40], wire(hang(T2.lv[i], m.studs[i], 2), PH[i], 1.8), 40); });
    return label([-134, 0, 40], `G₁`, -26) + tag([-134, 40, 0], 'G₁', 'XG', 3, 'pu', 30) + tag([-80, 50, 0], 'T₁', 'XT1', 3, 'pu', 32) + tag([0, -22, 60], t.line, 'XL', 3, 'pu', -24) + tag([0, 56, 0], t.base, 'V2', 1, 'kV', 14) + tag([-126, -60, 0], t.base, 'V1', 1, 'kV', -58) + tag([82, 50, 0], 'T₂', 'XT2', 3, 'pu', 26) + tag([146, 40, 0], 'M₂', 'XM', 3, 'pu', 26, 'end') + label([134, 0, 40], `M₂`, -20) + tag([134, -60, 0], t.base, 'V3', 1, 'kV', -44);
  } },
  flow: { ext: [320, 200, 46], az: 40, draw({ v, t }) {
    const B = [[-112, -62], [104, -62], [104, 58], [-112, 58]], z = 30, wl = i => v.flows[i] == null ? 1.6 : 1.6 + clamp(v.flows[i], 0, 1) * 7;
    const L = [[0, 1], [1, 2], [1, 3], [2, 3], [3, 0]], small = (x, y, along) => { let s = ''; const c = [x, y]; s += cyl(x, y, 2.4, 0, 1.6) + cyl(x, y, 1.1, 1.6, 27, 'm-steel', { crease: 'none' }, 0) + (along === 'x' ? box(x - 1, y - 7, 2, 14, 26, 1.6, 'm-steel', {}, .4, 0) : box(x - 7, y - 1, 14, 2, 26, 1.6, 'm-steel', {}, .4, 0)) + cyl(x, y, 1.6, 28, 2.6, 'm-porc', {}, 0); return s; };
    B.forEach(([x, y], i) => {
      const V = [1, v.V2, v.V3, v.V4][i], left = x < 0, gx = left ? x + 26 : x - 26;
      put([x, y, 0], post(x, y - 13, z - 2) + box(x - 3, y - 17, 6, 34, z, 3.4, 'm-copper', {}, 1, .4) + post(x, y + 13, z - 2));
      put([gx, y + 4, 0], column(gx, y + 14, V == null ? 0 : (V - .5) / .6, i ? (([0, C.b.V2, C.b.V3, C.b.V4][i]) - .5) / .6 : .5 / .6, 40, V != null && V < .8 ? 'm-red' : 'm-lit'));
    });
    const g = alternator(-142, -62, 20, 9); put([-142, -62, 0], g.s); put([-126, -62, 26], wire([g.studs[1], [-112, -62, z + 3]], 'ink', v.ok ? 1.6 + clamp(v.Ps, 0, 2) * 4 : 1.6), 20);
    const lit = v.ok ? .95 : 0, bl = (x, y, p) => { const q = .7 + p; return building(x, y - 9 * q, 20 * q, 20 * q, 16 + p * 34, lit); };
    put([134, -62, 0], bl(120, -62, v.P2)); put([134, 58, 0], bl(118, 56, v.P3) + (v.Q3 < 0 ? many(3, i => box(112 + i * 11, 82, 8, 9, 0, 13, 'm-can')) : '')); put([-140, 58, 0], bl(-150, 58, .2));
    L.forEach(([a, b], i) => {
      const p = B[a], q = B[b], out = i === 4 && v.line5 === 'out', m = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2], along = p[0] === q[0] ? 'y' : 'x', n = i === 2 ? [.25, .5, .75] : along === 'x' ? [.25, .5, .75] : [.5];
      n.forEach(u => { const c = [p[0] + (q[0] - p[0]) * u, p[1] + (q[1] - p[1]) * u]; put([...c, 0], small(...c, along)); });
      const P0 = [...p, z + 3], P1 = [...q, z + 3];
      if (!out) put([...m, z], wire([P0, P1], v.ok ? 'ink' : 'bad', wl(i)), 34);
      else { const s = u => [p[0] + (q[0] - p[0]) * u, p[1] + (q[1] - p[1]) * u, z + 3]; put([...m, z], wire([P0, s(.14)], 'ink', 1.6) + wire([s(.3), P1], 'ink', 1.6) + `<path class="opened" d="${k.segment(s(.14), [s(.24)[0], s(.24)[1], z + 16], P)}"/>`, 34); }
    });
    return label([-112, -62, 34], `<tspan class="nm">${t.bus} 1</tspan> 1.000 pu`, -24) + tag([104, -62, 34], `${t.bus} 2`, 'V2', 3, 'pu', -26) + tag([92, 90, 0], `${t.bus} 3`, 'V3', 3, 'pu', 24, 'end') + tag([-104, 92, 0], `${t.bus} 4`, 'V4', 3, 'pu', 20) + (v.line5 === 'out' ? label([-112, 0, 33], t.outService, -4, 'middle', 'warn') : '') + (v.ok ? '' : label([0, 0, 40], t.noSol, -34, 'middle', 'warn'));
  } },
  genfault: { ext: [280, 150, 132], az: 52, draw({ v, t, f }) {
    const X = -62, z = 62, F = axisY(X, -16, z), g = x => r1(clamp(x, 0, .9) * 100) / 100, pt = (s, r, a) => G.pointOf(F, s, r, a), sector = (s, r0, r2, a0, a1, n = 5) => [...Array.from({ length: n + 1 }, (_, i) => pt(s, r0, a0 + (a1 - a0) * i / n)), ...Array.from({ length: n + 1 }, (_, i) => pt(s, r2, a1 + (a0 - a1) * i / n))];
    let s = box(X - 52, -26, 104, 46, 0, 7, 'm-frame', {}, 3, 1) + dots(k.corners({ x: X - 52, y: -26, w: 104, d: 46, r: 3 }, 5).map(c => [...c, 7])) + box(X - 40, -20, 14, 36, 7, 14) + box(X + 26, -20, 14, 36, 7, 14);
    s += S(G.disc(-14, 0, 50, F, P), 'm-paint') + S(G.disc(-2, 26, 54, F, P, { bevel: .8 }), 'm-paint', { inner: Ln([4, 20].map(q => G.arcOf(F, q, 54, P)).join(''), 'faint') }) + k.fadedSvg(G.ribsOf(F, 4, 20, 54, 60, P, { fade: [.02, .3] }), { tone: 'lo' });
    const disk = (r, c, q = 26.2) => face(Array.from({ length: 72 }, (_, i) => pt(q, r, i / 72 * TAU)), c);
    s += disk(49, 'lamin') + Ln([47.5, 45].map(r => G.circleOf(F, 26.2, r, P)).join(''), 'lo') + `<path class="hot" style="opacity:${g(v.I / 62000)}" d="${k.pathOf(Array.from({ length: 72 }, (_, i) => at(pt(26.2, 49, i / 72 * TAU))), true)}"/>` + disk(31.5, 'bore');
    for (let i = 0; i < 24; i++) { const a = i / 24 * TAU, ph = [0, 0, 2, 2, 1, 1][Math.floor(i / 2) % 6]; s += face(sector(26.3, 33, 42.5, a - .085, a + .085, 2), 'slotf') + face(sector(26.3, 34.5, 41.5, a - .06, a + .06, 2), 'coil ' + PH[ph]); }
    // two-pole rotor: field coils beside the pole body, damper bars in the pole faces
    const pole = a0 => { const A = []; for (let i = 0; i <= 12; i++) A.push(pt(26.4, 28.5, a0 - .92 + i * .1533)); A.push(pt(26.4, 17, a0 + .75), pt(26.4, 17, a0 - .75)); return A; }, up = Math.PI / 2;
    const rr = (x0, x1, z0, z1) => [[X + x0, 10.4, z + z0], [X + x1, 10.4, z + z0], [X + x1, 10.4, z + z1], [X + x0, 10.4, z + z1]];
    s += face(pole(up), 'rotorf') + face(pole(-up), 'rotorf') + face(rr(-9, 9, -20, 20), 'rotorf');
    for (const sg of [-1, 1]) for (let i = 0; i < 4; i++) s += face(rr(sg * 9.6, sg * 15.5, -10.5 + i * 5.4, -6 + i * 5.4), 'coil cu');
    s += face(rr(-16.5, 16.5, -11.5, 11.5), 'hot', `opacity:${g(v.tr / 15000)}`);
    for (const c of [up, -up]) for (let i = -2; i <= 2; i++) { const p = G.frameOf(pt(26.5, 25.6, c + i * .3), [0, 1, 0], [1, 0, 0], [0, 0, 1]), d = r => k.pathOf(Array.from({ length: 14 }, (_, j) => at(G.pointOf(p, 0, r, j / 14 * TAU))), true); s += `<path class="hot" style="opacity:${g(v.sub / 19000)}" d="${d(4)}"/><path class="coil cu" d="${d(1.7)}"/>`; }
    s += S(G.disc(26, 40, 6, F, P, { bevel: .5 }), 'm-steel') + Ln(G.circleOf(F, 40, 2, P), 'mid');
    s += box(X - 14, -22, 28, 22, z + 50, 7, 'm-dark'); put([X, 0, 0], s);
    // three terminals bolted to one bar, with a meter and a timer beside them
    const w = wide(v.I, 40000, 8); let q = box(18, -58, 56, 60, 0, 5, 'm-frame', {}, 3, .8);
    const st = [-46, -28, -10].map(y => { const b = shed(30, y, 5, 8, 4, 4.4); q += b.s; return [30, y, b.z]; });
    q += st.map((p, i) => wire([[X + 6, -16 + i * 6, z + 58], [X + 40, p[1], z + 40], p, [58, p[1], p[2]]], PH[i], w)).join('') + box(54, -56, 9, 56, 43, 3.6, 'm-copper', {}, 1, .5) + dots([-46, -28, -10].map(y => [58, y, 46.6]), 1.3, 'hi') + box(54, -56, 9, 6, 5, 38, 'm-steel');
    q += `<path class="hot" style="opacity:${g(v.I / 45000)}" d="${k.slabOf({ x: 54, y: -56, w: 9, d: 56, r: 1 }, 43, 3.6, P, 3).fill}"/>`; put([46, -28, 0], q);
    put([100, 24, 0], box(72, 6, 56, 54, 0, 8, 'm-cab', {}, 3, .8) + dial(100, 33, 8, 24, v.I / 60000)); put([20, 48, 0], box(4, 34, 34, 28, 0, 8, 'm-cab', {}, 3, .8) + dial(21, 48, 8, 12, v.t / 5));
    return label([X - 46, 0, 90], t.generator, -30, 'end') + label([58, -56, 46], t.bolted, -20) + tag([100, 60, 0], '', 'Ik', 1, 'kA', 24) + tag([21, 62, 0], '', 't', 3, 's', 24) + label([X - 40, 20, 0], t.glow, 42, 'middle');
  } },
  sequence: { ext: [330, 160, 56], draw({ v, t, f }) {
    const I = [v.Ia, v.Ib, v.Ic], w = I.map(i => i < 1e-6 ? 1.6 : wide(i, 20)), L = loadFrame(96, -8, { conn: 'Y', heat: I.map(i => (i / 22) ** 2), w });
    put([-110, 0, 0], box(-146, -54, 74, 92, 0, 6, 'm-frame', {}, 4, .8) + dots(k.corners({ x: -146, y: -54, w: 74, d: 92, r: 4 }, 5).map(c => [...c, 6])), -200);
    [-36, -8, 20].forEach((y, i) => {
      const open = i === 2 && I[2] < 1e-6 && v.neutral === 'off', tilt = open ? .5 : 0, F = G.frameAlong([-134, y, 18], [Math.cos(tilt), 0, Math.sin(tilt)]);
      let s = box(-140, y - 5, 8, 10, 6, 12, 'm-dark') + box(-86, y - 5, 8, 10, 6, 12, 'm-dark') + S(G.disc(0, 8, 6.4, F, P), 'm-copper') + S(G.disc(8, 44, 5.6, F, P, { bevel: .4 }), 'm-ceram', { inner: Ln([16, 36].map(q => G.arcOf(F, q, 5.6, P)).join(''), 'faint') }) + S(G.disc(44, 52, 6.4, F, P), 'm-copper');
      put([-110, y, 0], s);
      put([-30, y, 0], dial(-26, y, 0, 12.5, I[i] / 20) + wire([[-82, y, 18], [-58, y, 14], [-39, y, 5]], PH[i] + (I[i] < 1e-6 ? ' dead' : ''), w[i]) + wire([[-13, y, 5], [30, y, 12], L.inn[i]], PH[i] + (I[i] < 1e-6 ? ' dead' : ''), w[i]));
    });
    put([96, -8, 0], L.s);
    if (v.neutral === 'on') put([146, 40, 0], cyl(140, 52, 4, 0, 3) + shed(140, 52, 3, 2, 3.4, 3).s + wire([L.star, [146, -8, 22], [146, 30, 22], [140, 52, 11]], 'ink', wide(v.IN, 60)));
    return label([-110, -54, 30], t.fuses, -26) + label([96, -50, 40], t.windings, -36) + tag([-26, -36, 8], 'A', 'Ia', 1, 'A', -26) + tag([4, -8, 8], 'B', 'Ib', 1, 'A', -10, 'start') + tag([-26, 34, 0], 'C', 'Ic', 1, 'A', 24) + (v.neutral === 'on' ? tag([140, 56, 0], t.neutral, 'IN', 1, 'A', 24, 'end') : label([126, 40, 0], t.noNeutral, 22)) + (I[2] < 1e-6 && v.neutral === 'off' ? label([-112, 40, 0], t.openC, 26, 'middle', 'warn') : '');
  } },
  fault: { ext: EXT.wide, draw({ v, t }) {
    const g1 = alternator(-144, 0, 24, 10), T1 = transformer(-102, 0, .8), a = mast(-44, 0, 84, 24), b = mast(40, 0, 84, 24), T2 = transformer(102, 0, .8), g2 = alternator(144, 0, 22, 9), I = [v.Ia, v.Ib_, v.Ic], w = I.map(i => wide(i, 9));
    put([-144, 0, 0], g1.s); put([-102, 0, 0], T1.s); put([-44, 0, 0], a.s); put([40, 0, 0], b.s); put([102, 0, 0], T2.s); put([144, 0, 0], g2.s);
    [0, 1, 2].forEach(i => { put([-122, 0, 30], wire(hang(g1.studs[i], T1.lv[i], 1), PH[i], 1.6), 30); put([0, a.pts[i][1], 60], wire(hang(T1.hv[i], a.pts[i], 2), PH[i], w[i]) + wire([a.pts[i], b.pts[i]], PH[i], w[i]) + wire(hang(b.pts[i], T2.hv[i], 2), PH[i], w[i]), 50); put([124, 0, 30], wire(hang(T2.lv[i], g2.studs[i], 1), PH[i], 1.6), 30); });
    // the fault stands between the two masts; its place along the line is read from the carriage on the rail
    const X = -30 + v.pos / 100 * 56, ys = a.pts.map(p => p[1]), z = a.z, zig = (p, q, n) => k.pathOf(Array.from({ length: n + 1 }, (_, i) => { const u = i / n, j = i && i < n ? (i % 2 ? 3 : -3) : 0; return at([p[0] + (q[0] - p[0]) * u + j, p[1] + (q[1] - p[1]) * u, p[2] + (q[2] - p[2]) * u + j]); }));
    const gnd = y => zig([X, y, z], [X, y, 3], 9), across = (y0, y1) => zig([X, y0, z], [X, y1, z], 5), d = { SLG: [gnd(ys[0])], LL: [across(ys[1], ys[2])], LLG: [across(ys[1], ys[2]), gnd(ys[2])], '3P': [across(ys[0], ys[1]), across(ys[1], ys[2])] }[v.type], hit = { SLG: [0], LL: [1, 2], LLG: [1, 2], '3P': [0, 1, 2] }[v.type];
    put([-2, 52, 0], box(-34, 46, 66, 7, 0, 2.4, 'm-steel') + box(X - 5, 44, 10, 11, 2.4, 5, 'm-red'));
    put([X, 40, z], d.map(q => `<path class="arcg" d="${q}"/><path class="arc" d="${q}"/>`).join('') + hit.map(i => { const [x, y] = at([X, ys[i], z]); return `<circle cx="${r1(x)}" cy="${r1(y)}" r="4.5" class="arcd"/>`; }).join('') + (v.IgA > 1 ? `<path class="arcg" d="${k.ring(X, v.type === 'SLG' ? ys[0] : ys[2], 7, 0, P)}"/>` : ''), 80);
    if (v.gnd === 'on') put([102, 34, 0], cyl(102, 34, 3.4, 0, 1.6, 'm-copper') + Ln(k.segment([102, 18, 24], [102, 34, 1.6], P), 'hi', { className: 'truss' }), 6);
    return label([-144, 0, 34], 'G₁', -14) + label([-102, -10, 56], 'T₁', -20) + label([102, -10, 56], 'T₂', -18) + label([164, 0, 30], 'G₂', 0, 'start') + label([0, -24, 84], t.kinds[v.type], -22, 'middle', 'warn') + tag([-86, 62, 0], 'A', 'IaA', 0, 'A', 26) + tag([-20, 62, 0], 'B', 'IbA', 0, 'A', 34) + tag([46, 62, 0], 'C', 'IcA', 0, 'A', 26) + tag([126, 62, 0], t.earth, 'IgA', 0, 'A', 14) + (v.gnd === 'on' ? '' : label([102, 40, 0], t.notGrounded, 10, 'middle', 'warn'));
  } },
};

export function drawFigure(id, ctx) {
  C = ctx; items = [];
  const F = FIG[id]; P = cam(F.ext, F.az); P.key = id;
  const labels = F.draw(ctx), body = items.sort((a, b) => a.d - b.d).map(i => i.s).join('');
  return `<svg class="iso-svg bench" viewBox="0 0 ${W} ${H}" role="img" aria-label="${ctx.t.alt[id]}">${bench(F.ext[0], F.ext[1])}${body}<g class="labels">${labels}</g></svg>`;
}

// ---- plots ----
const PW = 380, PT = 230;
const ln = (x1, y1, x2, y2, c) => `<line x1="${r1(x1)}" y1="${r1(y1)}" x2="${r1(x2)}" y2="${r1(y2)}" class="${c}"/>`;
const txt = (x, y, s, c = '', a = 'start') => `<text x="${r1(x)}" y="${r1(y)}" class="${c}" text-anchor="${a}">${s}</text>`;
const dot = (x, y, c) => `<circle cx="${r1(x)}" cy="${r1(y)}" r="5" class="pt ${c}"/>`;
const arrow = (x1, y1, x2, y2, c, w = 2.4) => {
  const L = Math.hypot(x2 - x1, y2 - y1); if (L < 3) return '';
  const a = Math.atan2(y2 - y1, x2 - x1), h = Math.min(4 + w * 1.8, L), hx = x2 - Math.cos(a) * h, hy = y2 - Math.sin(a) * h, q = s => `${r1(hx + Math.cos(a + s) * h * .5)} ${r1(hy + Math.sin(a + s) * h * .5)}`;
  return `<line x1="${r1(x1)}" y1="${r1(y1)}" x2="${r1(hx)}" y2="${r1(hy)}" class="ar ${c}" style="stroke-width:${r1(w)}"/><path d="M${r1(x2)} ${r1(y2)} L${q(Math.PI / 2)} L${q(-Math.PI / 2)}Z" class="ah ${c}"/>`;
};
function axes(x, y, xt, yt, xl, yl, fx = String, fy = String) {
  const m = { l: 44, r: 14, t: 26, b: 40 }, X = q => m.l + (q - x[0]) / (x[1] - x[0]) * (PW - m.l - m.r), Y = q => PT - m.b - (q - y[0]) / (y[1] - y[0]) * (PT - m.t - m.b), y0 = clamp(0, y[0], y[1]);
  return { X, Y, s: yt.map(q => ln(m.l, Y(q), PW - m.r, Y(q), 'grid') + txt(m.l - 6, Y(q) + 4, fy(q), 'axt', 'end')).join('') + xt.map(q => txt(X(q), PT - m.b + 16, fx(q), 'axt', 'middle')).join('') + ln(m.l, Y(y0), PW - m.r, Y(y0), 'axis') + txt(PW - m.r, PT - 7, xl, 'axt', 'end') + txt(4, 13, yl, 'axt') };
}
const curve = (pts, a, c) => `<path d="${pts.map((p, i) => (i ? 'L' : 'M') + r1(a.X(p[0])) + ' ' + r1(a.Y(p[1]))).join('')}" class="curve ${c}"/>`;
const sample = (a, b, n, fn) => Array.from({ length: n + 1 }, (_, i) => { const x = a + (b - a) * i / n; return [x, fn(x)]; });
const top = v => { const p = 10 ** Math.floor(Math.log10(Math.max(v, 1e-9))), q = v / p; return (q <= 1 ? 1 : q <= 2 ? 2 : q <= 4 ? 4 : q <= 5 ? 5 : 10) * p; };
const plot = (s, h = PT) => `<svg class="plot" viewBox="0 0 ${PW} ${h}" role="img" aria-label="${C.t.plotAlt}">${s}</svg>`;
/** Phasors on one scale. list: [{ z, c, l, from, dx, dy }] */
const phasors = (list, cx, cy, q) => list.map(p => {
  const a = p.from || [0, 0], e = add(a, p.z), m = abs(p.z); if (m * q < 3) return '';
  const x2 = cx + e[0] * q, y2 = cy - e[1] * q, u = scale(p.z, 1 / m);
  return arrow(cx + a[0] * q, cy - a[1] * q, x2, y2, p.c) + (p.l ? txt(x2 + (p.dx ?? u[0] * 11), y2 + (p.dy ?? -u[1] * 11) + 4, p.l, 'pl ' + p.c, 'middle') : '');
}).join('');
const sub = (a, b) => `${a}<tspan class="sb" dy="3">${b}</tspan>`;
const PLOT = {
  threephase({ v, b, t }) {
    const m = top(Math.max(v.IL, b.IL) * Math.SQRT2), a = axes([0, 360], [-m, m], [0, 120, 240, 360], [-m, 0, m], t.angle, t.amps), i = s => q => v.IL * Math.SQRT2 * Math.cos((q + v.Iang - s) * Math.PI / 180);
    return [{ key: 'waves', svg: plot(a.s + [0, 120, 240].map((s, n) => curve(sample(0, 360, 72, i(s)), a, PH[n])).join('') + [0, 1, 2].map(n => txt(a.X(n * 120 - v.Iang), a.Y(v.IL * Math.SQRT2) - 5, 'ABC'[n], 'pl ' + PH[n], 'middle')).join('') + `<line x1="${a.X(0)}" x2="${a.X(360)}" y1="${a.Y(0)}" y2="${a.Y(0)}" class="curve ink"/>` + txt(a.X(4), a.Y(0) - 6, t.sum, 'axt halo')) }];
  },
  triangle({ v, t, f }) {
    const q = Math.min(320 / (v.P1 + v.P2), 82 / Math.max(v.Q1, 1), 76 / Math.max(-v.Q, 1)), x = p => 24 + p * q, y = p => 118 - p * q, a = [v.P1, v.Q1], b = [v.P, v.Q];
    return [{ key: 'tri', svg: plot(ln(20, y(0), 366, y(0), 'axis') + arrow(x(0), y(0), x(a[0]), y(a[1]), 'pa') + arrow(x(a[0]), y(a[1]), x(b[0]), y(b[1]), 'pc') + arrow(x(0), y(0), x(b[0]), y(b[1]), 'ink', 3.4) + txt(x(a[0] / 2) - 10, y(a[1] / 2) - 9, t.load1, 'pl pa', 'middle') + txt(x((a[0] + b[0]) / 2) + 14, y((a[1] + b[1]) / 2) - 9, t.load2, 'pl pc', 'middle') + txt(190, 218, `${t.total} ${f(v.S / 1000, 1)} kVA, ${f(v.P / 1000, 1)} kW, ${f(v.Q / 1000, 1)} kvar`, 'pl ink', 'middle') + txt(4, 13, t.varsUp, 'axt')) }];
  },
  droop({ v, b, t }) {
    const pm = 6, a = axes([-pm, pm], [57, 63.4], [-6, -4, -2, 0, 2, 4, 6], [57, 58, 59, 60, 61, 62, 63], t.mwBoth, 'Hz', q => String(Math.abs(q)));
    const seg = (sg, f0, s, c) => { const e = Math.min(pm, (f0 - 57) * s), st = v.motoring && c !== 'ghost' ? Math.max(-1.2, (f0 - 63.4) * s) : 0; return curve([[sg * st, f0 - st / s], [sg * e, f0 - e / s]], a, c); };
    const fv = clamp(v.f, 57, 63.4), p1 = clamp(-v.P1, -pm, pm), p2 = clamp(v.P2, -pm, pm);
    return [{ key: 'house', svg: plot(a.s + ln(a.X(0), a.Y(57), a.X(0), a.Y(63.4), 'axis') + seg(-1, b.f1, b.s1, 'ghost') + seg(1, b.f2, b.s2, 'ghost') + seg(-1, v.f1, v.s1, 'pa') + seg(1, v.f2, v.s2, 'pc') + ln(a.X(p1), a.Y(fv), a.X(p2), a.Y(fv), 'dim') + [[p1, 'pa'], [p2, 'pc']].map(([p, c]) => ln(a.X(p), a.Y(fv), a.X(p), a.Y(57), 'dim') + dot(a.X(p), a.Y(fv), c)).join('') + txt(a.X(-5.9), a.Y(63.05), t.g1, 'pl pa') + txt(a.X(5.9), a.Y(63.05), t.g2, 'pl pc', 'end')) }];
  },
  geometry({ v, t, calc }) {
    const mk = (key, m, yt, yl, c) => { const a = axes([0, 5], [0, m], [0, 1, 2, 3, 4, 5], yt, t.spacing, yl); return plot(a.s + curve(sample(.3, 5, 60, D => calc({ D })[key]), a, c) + dot(a.X(v.D), a.Y(v[key]), c)); };
    return [{ key: 'xD', svg: mk('x', 1, [0, .25, .5, .75, 1], 'Ω/km', 'pa') }, { key: 'yD', svg: mk('yu', 8, [0, 2, 4, 6, 8], 'μS/km', 'pc') }];
  },
  line({ v, t }) {
    const V = [v.VR * 1000, 0], A = add(scale(v.A, V[0])), rI = scale(v.IRv, v.R), xI = [-v.IRv[1] * v.X, v.IRv[0] * v.X], q = 260 / 200000, cx = 24, cy = 172, R = v.VR * 1000 * q;
    return [{ key: 'phasor', svg: plot(`<path d="M${r1(cx + R)} ${cy} A${r1(R)} ${r1(R)} 0 0 0 ${r1(cx + R * Math.cos(.95))} ${r1(cy - R * Math.sin(.95))}" class="dim"/>` + phasors([{ z: scale(v.IRv, 100), c: 'pb', l: 'I', dx: 6, dy: v.th >= 0 ? 14 : -10 }, { z: A, c: 'ink', l: v.model === 'M' ? sub('AV', 'R') : sub('V', 'R'), dx: -46, dy: 15 }, { z: rI, from: A, c: 'pc' }, { z: xI, from: add(A, rI), c: 'pc' }, { z: add(A, rI, xI), c: 'pa', l: sub('V', 'S'), dx: -6, dy: -12 }], cx, cy, q) + txt((cx + add(A, scale(xI, .5))[0] * q) + 22, cy - add(A, scale(xI, .5))[1] * q + 4, 'ZI', 'pl pc') + txt(4, 13, t.arcNote, 'axt')) }];
  },
  perunit({ v, b, t, f }) {
    const it = [['G₁', 'XG'], ['T₁', 'XT1'], [t.line, 'XL'], ['T₂', 'XT2'], ['M₂', 'XM']], q = 250 / Math.max(...it.map(i => Math.max(v[i[1]], b[i[1]])));
    return [{ key: 'bars', svg: plot(txt(4, 13, t.puX, 'axt') + it.map(([n, s], i) => txt(46, 46 + i * 36, n, 'lbp', 'end') + `<rect x="54" y="${31 + i * 36}" width="${r1(v[s] * q)}" height="22" class="bar"/>` + ln(54 + b[s] * q, 27 + i * 36, 54 + b[s] * q, 57 + i * 36, 'bookm') + txt(Math.max(v[s], b[s]) * q + 62, 47 + i * 36, f(v[s], 3), 'pl ink')).join('') + txt(372, 225, t.bookMark, 'axt', 'end')) }];
  },
  flow({ v, t }) {
    const n = Math.min(v.history.length - 1, 60), xm = Math.max(30, n), a = axes([0, xm], [.5, 1.05], [0, 1, 2, 3].map(i => Math.round(xm * i / 3)), [.5, .6, .7, .8, .9, 1], t.iter, 'pu', String, q => q.toFixed(1)), h = v.history.slice(0, n + 1);
    const run = i => { const o = []; for (let j = 0; j < h.length; j++) { const q = h[j][i]; if (!(q >= .5 && q <= 1.05)) break; o.push([j, q]); } return o; };
    const ends = [1, 2, 3].map((i, j) => { const r = run(i); return { r, i, j, y: a.Y(r[r.length - 1][1]), x: a.X(r[r.length - 1][0]) }; }), ys = [...ends].sort((p, q) => p.y - q.y); ys.forEach((e, i) => { if (i && e.y < ys[i - 1].y + 14) e.y = ys[i - 1].y + 14; });
    return [{ key: 'iter', svg: plot(a.s + ends.map(e => curve(e.r, a, PH[e.j]) + txt(Math.min(e.x + 6, 330), e.y + 4, `${t.bus} ${e.i + 1}`, 'pl ' + PH[e.j])).join('')) }];
  },
  genfault({ v, b, t }) {
    const lg = c => Math.log10(Math.max(c, .1)), ym = Math.max(v.Ipp, b.Ipp) > 40000 ? 60 : 40, e = lg(300), a = axes([-1, e], [0, ym], [-1, 0, 1, 2, e], [0, 1, 2, 3, 4].map(i => ym * i / 4), t.cycles, 'kA', q => String(+(10 ** q).toFixed(1))), c = q => 10 ** q / 60, L = (y, s, k2) => txt(a.X(-.96), a.Y(y / 1000) - 6, s, 'pl ' + k2);
    return [{ key: 'decay', svg: plot(a.s + curve(sample(-1, e, 90, q => b.at(c(q)).I / 1000), a, 'ghost') + curve(sample(-1, e, 90, q => (v.at(c(q)).b + v.Iss) / 1000), a, 'pc') + curve([[-1, v.Iss / 1000], [e, v.Iss / 1000]], a, 'ink') + curve(sample(-1, e, 90, q => v.at(c(q)).I / 1000), a, 'pa') + dot(a.X(lg(v.cyc)), a.Y(v.I / 1000), 'pa') + L(v.Ipp, 'I″', 'pa') + L(v.Ip, 'I′', 'pc') + L(v.Iss, sub('I', 'ss'), 'ink')) }];
  },
  sequence({ v, t }) {
    const q = 40 / Math.max(v.Ia, v.Ib, v.Ic, 1), o = (z, c, l) => ({ z, c, l }), one = (list, x, y, n) => `<circle cx="${x}" cy="${y}" r="44" class="ring"/>` + phasors(list, x, y, q) + txt(x, y + 66, n, 'lbp', 'middle');
    return [{ key: 'comp', svg: plot(one([o(v.a, 'pa', 'A'), o(v.b, 'pb', 'B'), o(v.c, 'pc', 'C')], 95, 60, t.lineCurrents) + one([o(v.p, 'pa', 'A'), o(v.b1, 'pb', 'B'), o(v.c1, 'pc', 'C')], 285, 60, t.positive) + one([o(v.n, 'pa', 'A'), o(v.b2, 'pb', 'B'), o(v.c2, 'pc', 'C')], 95, 200, t.negative) + one([o(v.z, 'ink', 'ABC')], 285, 200, t.zero), 276) }];
  },
  fault({ v, t, f }) {
    const o = ['SLG', '3P', 'LLG', 'LL'], m = Math.max(...Object.values(v.all)), bars = o.map((s, i) => txt(126, 47 + i * 42, t.kinds[s], s === v.type ? 'pl ink' : 'lbp', 'end') + `<rect x="134" y="${31 + i * 42}" width="${r1(v.all[s] / m * 180)}" height="24" class="bar${s === v.type ? '' : ' dimb'}"/>` + txt(140 + v.all[s] / m * 180, 48 + i * 42, f(v.all[s], 0), 'pl ink')).join('');
    const bx = (x, y, n, z, src) => `<rect x="${x}" y="${y}" width="92" height="46" class="net"/>` + txt(x + 46, y + 18, n, 'lbp', 'middle') + txt(x + 46, y + 37, 'j' + f(z, 3), 'pl ink', 'middle') + (src ? `<circle cx="${x}" cy="${y + 23}" r="9" class="net"/>` + txt(x, y + 27, '~', 'pl ink', 'middle') : ''), w = d => `<path d="${d}" class="netw"/>`;
    const N = [[t.pos, v.Z1], [t.neg, v.Z2], [t.zer, v.Z0]]; let q;
    if (v.type === 'SLG') q = w('M24 60 H352 V150 H12 V60 H24') + bx(24, 37, ...N[0], 1) + bx(140, 37, ...N[1]) + bx(254, 37, ...N[2]) + txt(182, 180, t.inSeries, 'lbp', 'middle');
    else { const n = N.slice(0, { '3P': 1, LL: 2, LLG: 3 }[v.type]), e = n.length === 1 ? 96 : 37 + (n.length - 1) * 60; q = w(n.map((_, i) => `M20 ${37 + i * 60} H220`).join('') + `M20 37 V${e} M220 37 V${e}` + (n.length === 1 ? 'M20 96 H220' : '')) + n.map((z, i) => bx(74, 14 + i * 60, ...z, !i)).join('') + txt(304, 74, n.length === 1 ? t.onlyPos : t.inParallel, 'lbp', 'middle') + (v.type === 'LL' ? txt(304, 94, t.noZero, 'lbp', 'middle') : ''); }
    return [{ key: 'types', svg: plot(txt(4, 13, t.ampsLargest, 'axt') + bars) }, { key: 'net', svg: plot(q) }];
  },
};
export function drawPlots(id, ctx) { C = ctx; return PLOT[id](ctx); }

/** Text size depends on the screen, so this runs on the page: move labels that touch apart, and any that leave the drawing back in. */
export function tidyLabels(svg) {
  const { width, height } = svg.viewBox.baseVal, all = [...svg.querySelectorAll('text')].map(el => { const b = el.getBBox(); return { el, x: b.x, y: b.y, w: b.width, h: b.height, dx: 0, dy: 0 }; });
  const inside = q => { q.dx += clamp(q.x + q.dx, 2, Math.max(2, width - q.w - 2)) - q.x - q.dx; q.dy += clamp(q.y + q.dy, 0, height - q.h) - q.y - q.dy; };
  all.forEach(inside);
  if (svg.classList.contains('bench')) for (let pass = 0; pass < 12; pass++) {
    let hit = false;
    all.forEach((a, i) => all.slice(i + 1).forEach(b => {
      const x = Math.min(a.x + a.dx + a.w, b.x + b.dx + b.w) - Math.max(a.x + a.dx, b.x + b.dx), y = Math.min(a.y + a.dy + a.h, b.y + b.dy + b.h) - Math.max(a.y + a.dy, b.y + b.dy);
      if (x < 1 || y < 1) return;
      hit = true; const up = a.y + a.dy + a.h / 2 <= b.y + b.dy + b.h / 2 ? 1 : -1; a.dy -= up * (y / 2 + .5); b.dy += up * (y / 2 + .5); inside(a); inside(b);
    }));
    if (!hit) break;
  }
  for (const q of all) if (q.dx || q.dy) q.el.setAttribute('transform', `translate(${r1(q.dx)} ${r1(q.dy)})`);
}
