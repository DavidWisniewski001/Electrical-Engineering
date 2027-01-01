// The drawn benches, made with the anatomy kit (kit/iso-kit.mjs and kit/lathe.mjs).
// Interface: drawFigure(id, inputs, outputs, label) returns an <svg> string. Nothing else is used outside this file.
import * as k from '../kit/iso-kit.mjs';
import * as G from '../kit/lathe.mjs';

const W = 640, H = 430, PI = Math.PI, TAU = 2 * PI, RAD = PI / 180;
const cap = (x, a, b) => Math.min(b, Math.max(a, x)), box = (x, y, w, d, r = 1.5) => ({ x, y, w, d, r });
const X = [1, 0, 0], Y = [0, 1, 0], Z = [0, 0, 1], add = (a, b, s = 1) => a.map((c, i) => c + b[i] * s), dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const unit = v => { const l = Math.hypot(...v) || 1; return v.map(c => c / l); };
let serial = 0;

/** Every drawing helper for one camera. */
function bench(points, { azimuth = 52, pad = 16 } = {}) {
  const P = k.fitProjection(points, W, H, { pad, azimuth }), at = p => k.iso(p, P);
  const V = [Math.cos(azimuth * RAD) * Math.cos(PI / 6), Math.sin(azimuth * RAD) * Math.cos(PI / 6), 0.5]; // toward the viewer
  const S = (paths, o) => k.solidSvg(paths, o), L = (d, tone = 'lo', o = {}) => k.lineSvg(d, { tone, ...o }), D = (pts, size = 0.5, tone = 'mid') => k.dotsSvg(pts.map(at), { size, tone });
  const slab = (plan, z, h, tone = 'mid', o = {}) => S(k.slabOf(plan, z, h, P, o.steps ?? 3, o.bevel ?? 0.5), { tone, ...o });
  const cyl = (x, y, r, z, h, tone = 'mid', o = {}) => S(k.cylinder(x, y, r, z, h, P, o.steps ?? 28, o.bevel ?? 0), { tone, ...o });
  const turn = (o, a, profile, tone = 'mid', opt = {}) => S(G.solidOf(profile, G.frameAlong(o, a), P), { tone, ...opt });
  const rod = (p, q, r, tone = 'mid', opt = {}) => { const v = add(q, p, -1), l = Math.hypot(...v); return l < 0.3 ? '' : S(G.disc(0, l, r, G.frameAlong(p, v), P), { tone, ...opt }); };
  const flat = (pts, cls) => `<path class="${cls}" d="${k.pathOf(pts.map(at), true)}"/>`, line = (pts, tone, o) => L(k.pathOf(pts.map(at)), tone, o), thick = { className: 'fig-thick', free: true };
  const near = pts => [...pts].sort((a, b) => k.depthOf([...a, 0], P) - k.depthOf([...b, 0], P));
  const stack = items => items.sort((a, b) => k.depthOf(a[0], P) - k.depthOf(b[0], P)).map(i => i[1]).join('');

  const plate = plan => {
    let s = `<path class="iso-halo" d="${k.haloOf(plan, -17, 12, P)}"/>`;
    for (const [x, y] of near(k.corners(plan, 18))) s += cyl(x, y, 7, -17, 1.6, 'lo') + cyl(x, y, 5.4, -15.4, 3.4);
    s += slab(plan, -12, 12, 'mid', { steps: 8, bevel: 1.4, inner: L(k.sideSeam(plan, -4, P, 8), 'faint') }) + L(k.planOutline(k.insetPlan(plan, 4), 0, P), 'lo');
    const c = k.corners(plan, 9.5);
    return s + L(c.map(([x, y]) => k.ring(x, y, 2.2, 0, P, 16)).join('')) + D(c.map(([x, y]) => [x, y, 0]));
  };
  const screws = (plan, z, inset = 3) => D(k.corners(plan, inset).map(([x, y]) => [x, y, z]), 0.42);
  /** A name plate: rule lines stand for engraved text. */
  const name = (x, y, w = 26) => { const p = box(x, y, w, 12, 1.4); return slab(p, 0, 0.9, 'mid', { bevel: 0 }) + L(k.planOutline(k.insetPlan(p, 1.5), 0.9, P), 'faint') + L([[3.6, 0.7], [6, 0.5], [8.4, 0.62]].map(([dy, f]) => k.lineOnTop([x + 4, y + dy], [x + 4 + (w - 8) * f, y + dy], 0.9, P)).join(''), 'lo', { free: true }); };
  const post = (x, y, z0, z1, r = 3) => cyl(x, y, r + 4, z0, 2) + D([0, 1, 2, 3].map(i => [x + Math.cos(i * PI / 2 + 0.5) * (r + 2.4), y + Math.sin(i * PI / 2 + 0.5) * (r + 2.4), z0 + 2]), 0.35) + cyl(x, y, r + 1.4, z0 + 2, 3) + cyl(x, y, r, z0 + 5, Math.max(0.5, z1 - z0 - 5), 'mid', { crease: 'none', inner: L(k.sideArc(x, y, r, z0 + 9, P, 14), 'faint') });
  const knob = (x, y, z, r = 4, h = 4, share = 0.5) => { const a = (cap(share, 0, 1) - 0.5) * 1.5 * PI; return cyl(x, y, r, z, h, 'mid', { bevel: 0.3 }) + L(k.knurl(x, y, r, z, z + h, 26, P)) + L(k.lineOnTop([x, y], [x + Math.sin(a) * r, y - Math.cos(a) * r], z + h, P), 'hi') + D([[x, y, z + h]], 0.45); };
  /** Round meter lying face up, 270 degrees of travel. */
  const dial = (x, y, r, share, z = 0) => {
    const top = z + 8, from = -0.75 * PI, a = from + cap(share, 0, 1) * 1.5 * PI, u = [Math.sin(a), -Math.cos(a)], e = [Math.sin(0.75 * PI), -Math.cos(0.75 * PI)], t = k.radialTicks(x, y, r - 3, 30, 3, top, [1.3, 2.9], P, from, 1.5 * PI);
    return cyl(x, y, r + 1.4, z, 1.6, 'mid', { steps: 48 }) + S(k.cylinder(x, y, r, z + 1.6, 6.4, P, 56, 0.7), { tone: 'hi', crease: 'lo', inner: L(k.sideArc(x, y, r, top - 3, P, 40), 'faint') }) + L(k.knurl(x, y, r, top - 3, top, 72, P, 0.3)) + L(k.ring(x, y, r - 2, top, P, 56)) + L(t.minor) + L(t.major, 'mid') + L(k.lineOnTop([x + e[0] * (r - 3), y + e[1] * (r - 3)], [x + e[0] * (r - 5.9), y + e[1] * (r - 5.9)], top, P), 'mid')
      + line([[x - u[0] * 3, y - u[1] * 3, top + 0.2], [x + u[0] * (r - 4.4), y + u[1] * (r - 4.4), top + 0.2]], 'lit', thick) + cyl(x, y, 1.6, top, 1.2, 'hi', { steps: 16 });
  };
  /** An instrument case with vents and a knob on its lid. */
  const rack = (plan, h, share) => {
    const q = k.insetPlan(plan, 0.8), cx = plan.x + plan.w / 2, cy = plan.y + plan.d / 2, r = Math.min(plan.w, plan.d) * 0.26, t = k.radialTicks(cx, cy, r + 3.4, 20, 5, h, [1.4, 2.4], P);
    let s = slab(plan, 0, 3, 'lo') + slab(q, 3, h - 3, 'mid', { steps: 5, bevel: 0.8, inner: L(k.sideSeam(q, h - 5, P, 5), 'faint') }) + L(k.planOutline(k.insetPlan(plan, 3), h, P), 'faint') + screws(plan, h, 4.4);
    for (let i = 0; i < Math.floor((h - 12) / 3.6); i++) { const z = 7 + i * 3.6, y = plan.y + plan.d - 0.8; s += L(k.pathOf([[plan.x + 6, y, z], [plan.x + plan.w - 6, y, z], [plan.x + plan.w - 6, y, z + 1.3], [plan.x + 6, y, z + 1.3]].map(at), true)); }
    return s + L(k.ring(cx, cy, r + 3.4, h, P, 40)) + L(t.minor) + L(t.major, 'mid') + knob(cx, cy, h, r, 4, share);
  };
  /** Glass column with coloured layers from the bottom: parts = [[share, class], ...]. mark is an optional pointer height. */
  const gauge = (x, y, h, parts, { r = 6, mark = null } = {}) => {
    const z0 = 7, back = box(x - r - 9, y - r - 6, 2 * r + 12, 3, 0.8), yb = back.y + back.d, side = unit([V[1], -V[0], 0]), fw = unit([V[0], V[1], 0]);
    const wall = (za, zb) => { const pts = []; for (let i = 0; i <= 20; i++) { const a = PI * i / 20; pts.push([x + r * (side[0] * Math.cos(a) + fw[0] * Math.sin(a)), y + r * (side[1] * Math.cos(a) + fw[1] * Math.sin(a)), za]); } return [...pts, ...pts.slice().reverse().map(p => [p[0], p[1], zb])]; };
    let s = slab(back, 0, h + 14) + D([[back.x + 3, yb, 3.4], [back.x + 3, yb, h + 10.6]], 0.4);
    for (let i = 0; i <= 20; i++) { const z = z0 + h * i / 20, m = i % 5 === 0; s += line([[back.x, yb, z], [back.x + (m ? 6 : 3.4), yb, z]], m ? 'mid' : 'lo', { free: true }); }
    if (mark !== null) { const z = z0 + h * cap(mark, 0, 1); s += line([[back.x, yb, z], [back.x + 8, yb, z]], 'lit', thick); }
    s += cyl(x, y, r + 2.4, 0, 3) + cyl(x, y, r + 1, 3, 4, 'mid', { bevel: 0.4 }) + L(k.knurl(x, y, r + 1, 3, 7, 26, P)) + `<path class="fig-glass" d="${k.pathOf(wall(z0, z0 + h).map(at), true)}"/>`;
    let z = z0; for (const [share, cls] of parts) { const zh = Math.min(h - z + z0, h * cap(share, 0, 1)); if (zh < 0.05) continue; s += flat(wall(z, z + zh), cls) + `<path class="${cls} fig-top" d="${k.ring(x, y, r, z + zh, P, 32)}"/>`; z += zh; }
    for (const q of [1, -1]) s += line([[x + q * side[0] * r, y + q * side[1] * r, z0], [x + q * side[0] * r, y + q * side[1] * r, z0 + h]], 'mid');
    return s + cyl(x, y, r + 1, z0 + h, 3, 'mid', { bevel: 0.4 }) + cyl(x, y, 2, z0 + h + 3, 2.4, 'mid', { steps: 14 });
  };
  /** Points of a circle on a sphere. dir is the centre of the circle, ang its angular radius. */
  const spot = (c, r, dir, ang, n = 72) => { const f = G.frameAlong([0, 0, 0], dir), a = ang * RAD; return Array.from({ length: n + 1 }, (_, i) => { const t = TAU * i / n; return [0, 1, 2].map(j => f.a[j] * Math.cos(a) + (f.u[j] * Math.cos(t) + f.v[j] * Math.sin(t)) * Math.sin(a)); }); };
  /** The part of a list of unit vectors that faces the viewer, as one path. */
  const front = (c, r, list) => { let d = '', run = []; const flush = () => { if (run.length > 1) d += k.pathOf(run.map(at)); run = []; }; for (const n of list) dot(n, V) > 0.01 ? run.push(add(c, n, r)) : flush(); flush(); return d; };
  const globe = (c, r) => {
    let s = S(G.sphereOf(c, r, P), { tone: 'hi' }), g = '';
    for (const l of [-60, -30, 30, 60]) g += front(c, r, spot(c, r, Z, 90 - l));
    for (let m = 0; m < 180; m += 30) g += front(c, r, spot(c, r, [Math.cos(m * RAD), Math.sin(m * RAD), 0], 90));
    return s + L(g, 'lo', { free: true }) + L(front(c, r, spot(c, r, Z, 90)), 'mid', { free: true });
  };
  /** A patch of the globe, with the hidden part folded onto the limb. */
  const patch = (c, r, dir, ang, cls) => { const ring = spot(c, r, dir, ang), fold = n => dot(n, V) >= 0 ? n : unit(add(n, V, -dot(n, V))); return ring.some(n => dot(n, V) > 0) || dot(dir, V) > 0 ? flat(ring.map(n => add(c, fold(n), r)), cls) + L(front(c, r, ring), 'signal', thick) : ''; };
  /** Paraboloid on any axis: its inside is drawn only when it faces the viewer. */
  const dish = (o, a, R, feed = true) => {
    const f = G.frameAlong(o, a), dep = R * 0.4, z = r => dep * (r / R) ** 2, facing = dot(f.a, V) > 0, tip = G.pointOf(f, R * 0.85, 0, 0), prof = Array.from({ length: 11 }, (_, i) => [dep * (i / 10) ** 2, R * i / 10]);
    const legs = feed ? [0, 1, 2].map(i => line([G.pointOf(f, dep, R * 0.97, i * TAU / 3 + 0.5), tip], 'mid')).join('') + S(G.solidOf([[R * 0.85 - R * 0.1, R * 0.08], [R * 0.85, R * 0.06], [R * 0.95, R * 0.06], [R * 0.95, R * 0.09], [R, R * 0.09]], f, P), { tone: 'hi' }) : '';
    let s = S(G.lathe(prof, f, P, { smooth: false }), { tone: 'mid', inner: facing ? '' : L([0.35, 0.65].map(q => G.arcOf(f, z(R * q), R * q, P, { slope: R / (2 * dep * q) })).join(''), 'faint') });
    if (!facing) return legs + s;
    const rim = G.circleOf(f, dep, R, P), id = `dish-${serial++}`;
    s += `<clipPath id="${id}"><path d="${rim}"/></clipPath><path class="iso-shade" data-shade="1" d="${rim}"/><g clip-path="url(#${id})"><path class="iso-shade" data-shade="2" d="${G.circleOf(f, z(R * 0.8), R * 0.8, P)}"/><path class="iso-shade" data-shade="3" d="${G.circleOf(f, z(R * 0.5), R * 0.5, P)}"/>` + L([0.25, 0.5, 0.75].map(q => G.circleOf(f, z(R * q), R * q, P)).join(''), 'faint');
    for (let i = 0; i < 12; i++) s += line(Array.from({ length: 8 }, (_, j) => { const r = R * (0.12 + 0.88 * (j + 1) / 8); return G.pointOf(f, z(r), r, i * TAU / 12); }), 'faint', { free: true });
    return s + '</g>' + L(rim, 'hi') + L(G.circleOf(f, dep, R * 0.965, P), 'lo') + legs;
  };
  /** A small satellite: body, two panels along y, mast. m is its size. */
  const satellite = (x, y, z, m = 1, lit = true) => {
    const wing = y0 => { const p = box(x - 6 * m, y0, 12 * m, 22 * m, 0.5); let w = slab(p, z, 1.2 * m, 'mid', { bevel: 0 }); for (let j = 1; j < 5; j++) w += L(k.lineOnTop([p.x, y0 + j * 4.4 * m], [p.x + p.w, y0 + j * 4.4 * m], z + 1.2 * m, P)); return w + L(k.lineOnTop([x, y0], [x, y0 + p.d], z + 1.2 * m, P)); };
    const b = box(x - 6 * m, y - 6.5 * m, 12 * m, 13 * m, 1.2 * m);
    return wing(y - 33 * m) + rod([x, y - 11 * m, z + 0.6 * m], [x, y - 6.5 * m, z + 0.6 * m], 0.8 * m) + slab(b, z - 7 * m, 15 * m, 'hi', { bevel: 0.5 * m, lit }) + screws(b, z + 8 * m, 2.4 * m) + cyl(x, y, 0.8 * m, z + 8 * m, 5 * m, 'mid', { steps: 10 }) + cyl(x, y, 2 * m, z + 13 * m, m, 'mid', { steps: 16 }) + rod([x, y + 6.5 * m, z + 0.6 * m], [x, y + 11 * m, z + 0.6 * m], 0.8 * m) + wing(y + 11 * m);
  };
  /** Numbered pins. Each says which part of the key below the drawing it belongs to. */
  const pins = list => list.map(([p, dx = 0, dy = -26], i) => { const [x, y] = at(p), q = [cap(x + dx, 16, W - 16), cap(y + dy, 16, H - 16)]; return `<g class="fig-pin"><path d="M${x.toFixed(1)} ${y.toFixed(1)}L${q[0].toFixed(1)} ${q[1].toFixed(1)}"/><circle class="fig-spot" cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="1.8"/><circle class="fig-disc" cx="${q[0].toFixed(1)}" cy="${q[1].toFixed(1)}"/><text x="${q[0].toFixed(1)}" y="${q[1].toFixed(1)}">${i + 1}</text></g>`; }).join('');
  return { P, V, at, S, L, D, slab, cyl, turn, rod, flat, line, thick, near, stack, plate, screws, name, post, knob, dial, rack, gauge, spot, front, globe, patch, dish, satellite, pins };
}
const FIG = {};

/* 1. Orbit table, to scale: 140 units are 48 378 km */
{
  const PL = box(-152, -152, 304, 304, 10), U = 140 / 48378, RG = 6378.1 * U, C = [0, 0, 44], b = bench([...k.boxCorners(PL, -17, 0), [0, 0, 84]], { azimuth: 45, pad: 12 });
  const half = (r, z, side) => Array.from({ length: 49 }, (_, i) => { const t = 45 * RAD + PI / 2 + (side ? PI : 0) + PI * i / 48; return [r * Math.cos(t), r * Math.sin(t), z]; });
  FIG.orbit = (i, o) => {
    const r = o.a * U, geo = 42164.2 * U;
    let s = b.plate(PL) + b.L([10000, 20000, 30000, 40000].map(h => k.ring(0, 0, (6378 + h) * U, 0, b.P, 90)).join(''), 'faint') + b.L(k.ring(0, 0, geo, 0, b.P, 110), 'blue', { dashed: true });
    const t = k.radialTicks(0, 0, 144, 72, 6, 0, [2.4, 5], b.P); s += b.L(t.minor) + b.L(t.major, 'mid') + b.L(k.ring(0, 0, 144, 0, b.P, 110), 'faint');
    s += b.name(-140, 126, 30) + b.dial(-112, -112, 24, o.period / 25);
    s += b.L(k.pathOf(half(r, C[2], false).map(b.at)), 'signal', b.thick);
    s += b.cyl(0, 0, 13, 0, 3) + b.L(k.knurl(0, 0, 13, 0, 3, 40, b.P)) + b.post(0, 0, 3, C[2] - RG + 1, 2.6) + b.globe(C, RG) + b.patch(C, RG, X, o.reach, 'fig-signal-tint');
    // station at the chosen latitude, on the satellite's meridian
    const n = [Math.cos(i.lat * RAD), 0, Math.sin(i.lat * RAD)], pin = b.S(G.sphereOf(b.P ? n.map((c, j) => C[j] + c * (RG + 1)) : C, 1.7, b.P), { tone: o.seen ? 'hi' : 'red', lit: o.seen });
    s += pin + b.slab(box(20, -7, 124, 3.4, 1), 0, 4) + b.slab(box(20, 3.6, 124, 3.4, 1), 0, 4) + b.slab(box(20, 12, 124, 7, 1), 0, 0.8, 'lo', { bevel: 0, crease: 'none' });
    let mi = '', ma = ''; for (let h = 2000; h <= 42000; h += 1000) { const x = (6378.1 + h) * U; if (x < 21) continue; const m = h % 10000 === 0, g = k.lineOnTop([x, 12.2], [x, m ? 18 : 15], 0.8, b.P); m ? ma += g : mi += g; } s += b.L(mi) + b.L(ma, 'mid');
    const cone = o.reach * RAD, top = [C[0] + RG * Math.cos(cone), 0, C[2] + RG * Math.sin(cone)], low = [top[0], 0, C[2] - RG * Math.sin(cone)], q = [r, 0, C[2]];
    s += b.flat([q, top, low], 'fig-signal-tint') + b.line([q, top], 'signal') + b.line([q, low], 'signal');
    if (r > 27) s += b.slab(box(r - 7, -10, 14, 20, 2), 4, 4, 'hi', { bevel: 0.5 }) + b.screws(box(r - 7, -10, 14, 20, 2), 8, 2.6) + b.post(r, 0, 8, C[2] - 5, 1.8) + b.line([[r, 10, 6], [r, 13, 0.8]], 'lit');
    s += b.satellite(r, 0, C[2], 0.72) + b.L(k.pathOf(half(r, C[2], true).map(b.at)), 'signal', b.thick);
    return s + b.pins([[[0, 0, C[2] + RG], -56, 6], [[r, 0, C[2] + 8], 10, -34], [[0, r, C[2]], -30, 22], [[-112, -112, 8], 44, -14], [[0, geo, 0], -30, 20]]);
  };
}

/* 2. Pointing stand, with the same geometry to scale beside it */
{
  const PL = box(-150, -70, 330, 140, 8), b = bench([...k.boxCorners(PL, -17, 0), [-80, 0, 128], [150, 0, 80]], { azimuth: 55 }), O = [-78, 0, 58];
  const no = unit([-Math.cos(-18 * RAD), -Math.sin(-18 * RAD), 0]), ea = [-no[1], no[0], 0]; // south points to the right, so the dish of a northern station is seen from the side
  FIG.look = (i, o) => {
    const A = o.A * RAD, E = cap(o.E, -30, 90) * RAD, flat = [0, 1, 2].map(j => no[j] * Math.cos(A) + ea[j] * Math.sin(A)), d = [0, 1, 2].map(j => flat[j] * Math.cos(E) + Z[j] * Math.sin(E)), sd = [-flat[1], flat[0], 0], ok = o.visible;
    let s = b.plate(PL) + b.name(-140, 52, 28);
    // azimuth circle
    s += b.cyl(O[0], O[1], 56, 0, 3, 'mid', { steps: 80, bevel: 0.6 });
    let mi = '', ma = ''; for (let a = 0; a < 360; a += 5) { const u = [0, 1].map(j => no[j] * Math.cos(a * RAD) + ea[j] * Math.sin(a * RAD)), m = a % 30 === 0, g = k.lineOnTop([O[0] + u[0] * 54, O[1] + u[1] * 54], [O[0] + u[0] * (m ? 47 : 50.5), O[1] + u[1] * (m ? 47 : 50.5)], 3, b.P); m ? ma += g : mi += g; }
    s += b.L(k.ring(O[0], O[1], 46, 3, b.P, 72) + k.ring(O[0], O[1], 54, 3, b.P, 72), 'faint') + b.L(mi) + b.L(ma, 'mid');
    s += b.flat([54, 42].flatMap((q, j) => (j ? [1] : [-1, 1]).map(w => j ? [O[0] + no[0] * 44, O[1] + no[1] * 44, 3] : [O[0] + no[0] * 54 + ea[0] * w * 4, O[1] + no[1] * 54 + ea[1] * w * 4, 3])), 'fig-red');
    s += b.line([[O[0], O[1], 3.1], [O[0] + flat[0] * 53, O[1] + flat[1] * 53, 3.1]], 'signal', b.thick);
    s += b.cyl(O[0], O[1], 30, 3, 5, 'mid', { steps: 60, bevel: 0.6 }) + b.L(k.knurl(O[0], O[1], 30, 3, 8, 80, b.P)) + b.cyl(O[0], O[1], 13, 8, 6, 'mid', { bevel: 0.5 }) + b.cyl(O[0], O[1], 6.5, 14, O[2] - 24, 'mid', { inner: b.L(k.sideArc(O[0], O[1], 6.5, 30, b.P, 20), 'faint') });
    // elevation quadrant
    const side = dot(sd, b.V) > 0 ? 1 : -1, from = add(O, sd, side > 0 ? 8 : -11), outer = add(O, sd, side * 11), poly = [[0, -7]]; for (let a = -10; a <= 90; a += 5) poly.push([31 * Math.cos(a * RAD), 31 * Math.sin(a * RAD)]); poly.push([-6, 31], [-6, -7]);
    const quad = b.S(G.prismOf(G.frameOf(from, sd, flat, Z), poly, 0, 3, b.P), { tone: 'mid' });
    let qi = '', qa = ''; for (let a = 0; a <= 90; a += 5) { const p = r => add(add(outer, flat, r * Math.cos(a * RAD)), Z, r * Math.sin(a * RAD)), m = a % 30 === 0, g = k.segment(p(31), p(m ? 24 : 27.5), b.P); m ? qa += g : qi += g; }
    const needle = b.line([add(add(outer, flat, 4 * Math.cos(E)), Z, 4 * Math.sin(E)), add(add(outer, flat, 30 * Math.cos(E)), Z, 30 * Math.sin(E))], ok ? 'signal' : 'red', b.thick), scale = quad + b.L(qi) + b.L(qa, 'mid') + needle;
    const tube = b.turn(O, d, [[-24, 7], [-14, 7], [-14, 3], [32, 3], [32, 5], [36, 5]], 'hi', { lit: ok }), cup = b.dish(add(O, d, 36), d, 22), head = b.S(G.disc(-7, 7, 7, G.frameAlong(O, sd), b.P), { tone: 'mid' }), away = dot(d, b.V) < 0;
    s += away ? cup + tube + head + scale : tube + head + scale + cup;
    // to-scale model
    const c = [66, 22, 44], r = 13.6, g = r * 42164.2 / 6378.1, sat = [c[0] + g, c[1], c[2]], st = [Math.cos(i.lat * RAD) * Math.cos(i.lon * RAD), Math.cos(i.lat * RAD) * Math.sin(i.lon * RAD), Math.sin(i.lat * RAD)], pin = add(c, st, r), shows = dot(st, b.V) > 0;
    const ray = b.line([pin, sat], ok ? 'signal' : 'red', { ...b.thick, dashed: !ok }), dotp = b.S(G.sphereOf(add(c, st, r + 1), 1.9, b.P), { tone: ok ? 'hi' : 'red', lit: ok });
    s += b.slab(box(c[0] - 12, c[1] - 9, g + 24, 18, 3), 0, 5, 'mid', { bevel: 0.8 }) + b.post(c[0], c[1], 5, c[2] - r + 1, 2.2) + b.post(sat[0], c[1], 5, c[2] - 4, 1.8) + (shows ? '' : dotp + ray) + b.globe(c, r) + (shows ? ray + dotp : '') + b.satellite(sat[0], sat[1], sat[2], 0.6);
    return s + b.pins([[add(O, d, 44), 10, -44], [add(add(outer, flat, 12), Z, 24), -46, -26], [[O[0] + flat[0] * 53, O[1] + flat[1] * 53, 3], -26, 26], [pin, -30, -30], [add(sat, Z, 6), 4, -34]]);
  };
}

/* 3. Beam from orbit. The footprint is true to angle on the globe; the distance is squeezed */
{
  const PL = box(-132, -62, 276, 124, 8), C = [-66, -8, 66], RG = 46, b = bench([...k.boxCorners(PL, -17, 0), [-66, -8, 116], [110, 0, 120]], { azimuth: 48 });
  FIG.beam = (i, o) => {
    const phi = cap(o.across / 2 / 6378.1 / RAD, 0, 81.3), R = cap(3 + 8 * Math.sqrt(o.D), 4, 29), sx = 104, out = [sx - 14, C[1], C[2]];
    let s = b.plate(PL) + b.name(-120, 42, 30) + b.dial(-20, 34, 15, Math.log10(i.P) / 2) + b.cyl(C[0], C[1], 30, 0, 4, 'mid', { steps: 56, bevel: 0.6 }) + b.L(k.knurl(C[0], C[1], 30, 0, 4, 80, b.P)) + b.post(C[0], C[1], 4, C[2] - RG + 2, 4) + b.globe(C, RG) + b.patch(C, RG, X, phi, 'fig-signal-tint');
    const on = q => { const a = phi * q * RAD; return [C[0] + RG * Math.cos(a), C[1], C[2] + RG * Math.sin(a)]; };
    s += b.S(G.sphereOf(on(i.off), 2.6, b.P), { tone: 'hi', lit: true });
    s += b.flat([[out[0] - 3, C[1], C[2] + R * 0.8], on(1), on(-1), [out[0] - 3, C[1], C[2] - R * 0.8]], 'fig-signal-tint') + b.line([[out[0] - 3, C[1], C[2] + R * 0.8], on(1)], 'signal') + b.line([[out[0] - 3, C[1], C[2] - R * 0.8], on(-1)], 'signal');
    s += b.slab(box(sx - 14, -24, 28, 32, 3), 0, 6, 'mid', { bevel: 0.7 }) + b.screws(box(sx - 14, -24, 28, 32, 3), 6, 4) + b.post(sx, C[1], 6, C[2] - 8, 3);
    s += b.dish(out, [-1, 0, 0], R) + b.rod(out, [sx - 7, C[1], C[2]], 2.4) + b.satellite(sx, C[1], C[2], 1.05);
    s += b.gauge(66, 40, 84, [[(o.pr + 140) / 60, 'fig-signal']]);
    return s + b.pins([[[out[0] + R * 0.2, C[1], C[2] + R * 0.8], -14, -32], [on(1), -20, -34], [on(i.off), 34, 30], [[66, 40, 94], 32, -10], [[-20, 34, 8], -30, 14]]);
  };
}

/* 4 and 6. Ground station and satellite on masts */
const link = { PL: box(-154, -62, 330, 132, 8), hub: [-104, -14, 50], sat: [118, -14, 116] };
{
  const { PL, hub, sat } = link, b = bench([...k.boxCorners(PL, -17, 0), [118, -30, 138], [-110, -10, 108]], { azimuth: 55 });
  const scene = (R, tilt, middle, beamCls = 'signal') => {
    const v = unit(add(sat, hub, -1)), a = tilt * RAD, aim = [v[0] * Math.cos(a) - v[2] * Math.sin(a), 0, v[2] * Math.cos(a) + v[0] * Math.sin(a)], far = Math.hypot(...add(sat, hub, -1)) - 22, lip = add(hub, aim, 4 + R * 0.42);
    let s = b.cyl(hub[0], hub[1], 20, 0, 4, 'mid', { steps: 48, bevel: 0.6 }); const t = k.radialTicks(hub[0], hub[1], 19, 60, 5, 4, [1.4, 3], b.P); s += b.L(t.minor) + b.L(t.major, 'mid') + b.post(hub[0], hub[1], 4, hub[2] - 7, 3.6) + b.slab(box(hub[0] - 6, hub[1] - 6, 12, 12, 1.6), hub[2] - 8, 14);
    s += b.slab(box(sat[0] - 13, sat[1] - 13, 26, 26, 3), 0, 6, 'mid', { bevel: 0.7 }) + b.screws(box(sat[0] - 13, sat[1] - 13, 26, 26, 3), 6, 4) + b.post(sat[0], sat[1], 6, sat[2] - 9, 2.6);
    const up = [-aim[2], 0, aim[0]], w = q => add(add(lip, aim, far), up, q * 15), e = q => add(lip, up, q * R * 0.85);
    s += b.dish(add(hub, aim, 4), aim, R) + b.flat([e(1), w(1), w(-1), e(-1)], beamCls === 'signal' ? 'fig-signal-tint' : 'fig-shadow-tint') + b.line([e(1), w(1)], beamCls, { free: true }) + b.line([e(-1), w(-1)], beamCls, { free: true }) + middle(aim, lip);
    const back = unit(add(hub, sat, -1)); s += b.dish(add(sat, back, 9), back, 11) + b.satellite(...sat, 0.95);
    return { s, lip, aim };
  };
  FIG.uplink = (i, o) => {
    const R = 9 + 5.2 * i.D, q = scene(R, i.point * 60, () => '');
    let s = b.plate(PL) + b.name(-140, 48, 28) + q.s;
    // six posts: power along the path, from 80 dBW down to -140 dBW
    s += b.rack(box(-62, 6, 34, 34, 3), 30, Math.log10(i.P) / 3) + b.slab(box(-18, 26, 128, 22, 3), 0, 5, 'mid', { bevel: 0.7 }) + b.D([[-13, 37, 5], [105, 37, 5]], 0.45);
    let last = null; const caps = []; o.steps.forEach((p, j) => { const x = -2 + j * 19, h = cap((p + 150) / 240, 0.02, 1) * 78; s += b.cyl(x, 37, 5.4, 5, 2) + b.cyl(x, 37, 3.6, 7, h, j === 5 ? 'hi' : 'mid', { lit: j === 5, inner: b.L([1, 2, 3].filter(n => n * 20 < h).map(n => k.sideArc(x, 37, 3.6, 7 + n * 20, b.P, 14)).join(''), 'faint') }) + b.cyl(x, 37, 4.6, 7 + h, 2, 'hi'); const p1 = [x, 37, 9 + h]; if (last) caps.push(last, p1); last = p1; });
    s += b.line(o.steps.map((p, j) => [-2 + j * 19, 37, 9 + cap((p + 150) / 240, 0.02, 1) * 78]), 'signal', b.thick) + b.gauge(142, 44, 84, [[(o.cn0 - 60) / 60, 'fig-signal']]);
    return s + b.pins([[[-45, 23, 34], -40, 6], [add(hub, q.aim, R * 0.5), -44, -18], [add(sat, Z, 12), 26, -14], [[17, 37, 9 + cap((o.steps[1] + 150) / 240, 0, 1) * 78], -30, -12], [[142, 44, 94], 26, -14]]);
  };
  FIG.rain = (i, o) => {
    const R = 9 + 5.2 * i.D, tray = box(-34, -40, 74, 52, 4), zt = 122, n = Math.round(i.A * 7);
    const q = scene(R, 0, () => { // rain falls through the beam
      let d = ''; for (let j = 0; j < n; j++) { const h = q => { const v = Math.sin((j + 1) * q) * 43758.5453; return v - Math.floor(v); }, x = tray.x + 5 + h(12.9898) * 64, y = tray.y + 5 + h(78.233) * 42, z = 6 + h(37.719) * 104; d += k.segment([x, y, z], [x, y, z + 7], b.P); } return b.L(d, 'blue', { free: true }); });
    let s = b.plate(PL) + b.name(-140, 48, 28);
    s += b.slab(tray, 0, 4, 'mid', { bevel: 0.6 }) + b.L(k.planOutline(k.insetPlan(tray, 4), 4, b.P), 'faint') + b.post(tray.x + 4, tray.y + 4, 4, zt, 1.8) + b.post(tray.x + tray.w - 4, tray.y + 4, 4, zt, 1.8) + q.s + b.post(tray.x + 4, tray.y + tray.d - 4, 4, zt, 1.8) + b.post(tray.x + tray.w - 4, tray.y + tray.d - 4, 4, zt, 1.8);
    s += b.slab(tray, zt, 9, 'mid', { steps: 5, bevel: 0.8, inner: b.L(k.sideSeam(tray, zt + 4, b.P, 5), 'faint') }) + b.D(Array.from({ length: 24 }, (_, j) => [tray.x + 9 + (j % 6) * 11, tray.y + 9 + Math.floor(j / 6) * 11, zt + 9]), 0.7) + b.knob(tray.x + 37, tray.y + 26, zt + 9, 6, 5, i.A / 20);
    s += b.gauge(-6, 46, 84, [[o.sky / 400, 'fig-shadow'], [o.rain / 400, 'fig-blue'], [45 / 400, 'fig-grey'], [(o.T - o.TA) / 400, 'fig-red']], { mark: o.dryT / 400 }) + b.gauge(80, 46, 84, [[(o.cn0 - 60) / 40, 'fig-signal']], { mark: (o.dry - 60) / 40 });
    return s + b.pins([[[tray.x + 60, tray.y + 26, zt + 9], 34, -14], [add(hub, q.aim, R * 0.5), -44, -18], [add(sat, Z, 12), 26, -10], [[-6, 46, 94], -34, -6], [[80, 46, 94], 30, 2]]);
  };
}

/* 5. Receiving chain */
{
  const PL = box(-150, -56, 312, 116, 8), b = bench([...k.boxCorners(PL, -17, 0), [-120, 0, 120], [120, 30, 128]], { azimuth: 55 }), O = [-108, -16, 62];
  FIG.noise = (i, o) => {
    const a = unit([0.5, 0.45, 0.62]), n = Math.round(i.L * 9), z = 26, x0 = -92, x1 = 36;
    let s = b.plate(PL) + b.name(-138, 36, 28) + b.cyl(O[0], O[1], 18, 0, 4, 'mid', { steps: 48, bevel: 0.6 }) + b.post(O[0], O[1], 4, O[2] - 6, 3.4) + b.slab(box(O[0] - 6, O[1] - 6, 12, 12, 1.6), O[2] - 7, 13);
    s += b.rod([O[0] + 6, O[1], z], [x0, O[1], z], 3) + b.dish(add(O, a, 6), a, 29);
    for (const x of [-74, -20, 28]) s += b.slab(box(x - 4, O[1] - 7, 8, 14, 1.4), 0, z - 4) + b.D([[x, O[1] + 5, z - 4]], 0.4);
    s += b.turn([x0, O[1], z], X, [[0, 7], [4, 7], [4, 4.6], [124, 4.6], [124, 7], [128, 7]], 'mid');
    for (let j = 0; j < n; j++) { const x = x0 + 8 + 112 * (j + 0.5) / 27; s += b.S(G.disc(0, 2.6, 7.4, G.frameAlong([x, O[1], z], X), b.P), { tone: 'red', className: 'fig-hot' }); }
    s += b.rack(box(x1, O[1] - 20, 44, 40, 3), 46, Math.log10(i.Te / 10) / 1.48) + b.rod([x1 + 44, O[1], z], [x1 + 56, O[1], z], 2.6) + b.turn([x1 + 54, O[1], z], X, [[0, 4], [6, 4]]);
    s += b.gauge(142, 34, 100, [[o.sky / 600, 'fig-shadow'], [o.feeder / 600, 'fig-red'], [o.rx / 600, 'fig-grey']], { r: 8 }) + b.dial(30, 34, 17, (o.gt - 18) / 20);
    return s + b.pins([[add(O, a, 30), -32, -28], [[-30, O[1], z + 7], -4, -40], [[x1 + 10, O[1], 46], 10, -36], [[142, 34, 112], 26, -20], [[30, 34, 8], -34, 14]]);
  };
}

/* 7. Travelling wave tube */
{
  const PL = box(-156, -66, 318, 138, 8), b = bench([...k.boxCorners(PL, -17, 0), [-120, -30, 78], [130, 40, 100]], { azimuth: 56 }), y = -30, z = 34;
  FIG.backoff = (i, o) => {
    const two = i.carriers === 'two', beam = 0.8 + 3.4 * Math.sqrt(o.watts / 10);
    let s = b.plate(PL) + b.name(-144, 52, 28);
    for (const x of [-104, -20, 72]) s += b.slab(box(x - 6, y - 12, 12, 24, 2), 0, 14) + b.slab(box(x - 4, y - 9, 8, 18, 2), 14, z - 26) + b.D([[x, y + 10, 14]], 0.45);
    s += b.turn([-126, y, z], X, [[0, 9], [3, 11], [22, 11], [24, 8], [30, 8]], 'mid');
    const c = k.coil(-96, 80, [y, z], 7.6, 22, 'x', b.P), wall = (r) => [[-96, y, z + r], [80, y, z + r]];
    s += b.L(c.back, 'mid') + b.rod([-96, y, z], [80, y, z], beam, 'hi', { className: 'fig-beam' }) + b.L(c.front, 'hi') + b.S(G.disc(0, 176, 11.5, G.frameAlong([-96, y, z], X), b.P), { tone: 'mid', className: 'fig-tube' });
    for (const x of [-92, -48, 0, 48, 76]) s += b.S(G.ringBand(0, 5, 11.5, 14, G.frameAlong([x, y, z], X), b.P), { tone: 'mid' });
    s += b.turn([81, y, z], X, [[0, 14], [3, 14], [3, 11], [30, 11], [30, 7], [34, 7]], 'mid'); for (let j = 0; j < 6; j++) s += b.S(G.disc(0, 1.6, 16, G.frameAlong([87 + j * 4, y, z], X), b.P), { tone: 'mid' });
    for (const x of [-84, 62]) s += b.cyl(x, y, 3.4, z + 11, 9) + b.cyl(x, y, 4.6, z + 20, 5, 'hi') + b.L(k.knurl(x, y, 4.6, z + 20, z + 25, 20, b.P));
    // spectrum board: carriers and what the tube adds
    const bd = box(-140, 4, 100, 26, 3); s += b.slab(bd, 0, 5, 'mid', { bevel: 0.7 }) + b.screws(bd, 5, 3.4) + b.line([[-134, 17, 5], [-46, 17, 5]], 'mid', { free: true });
    const lvl = (x, h, cls) => h < 0.6 ? '' : b.cyl(x, 17, 2.6, 5, h, cls === 'red' ? 'red' : 'hi', { lit: cls !== 'red', className: cls === 'red' ? 'fig-hot' : 'fig-lamp' });
    const main = 58 * (30 + (o.obo - (two ? 3 : 0))) / 30, im = two ? main - (11 - 2 * o.obo) * 58 / 30 : 0;
    s += two ? lvl(-122, im - 14, 'red') + lvl(-110, im, 'red') + lvl(-98, main) + lvl(-86, main) + lvl(-74, im, 'red') + lvl(-62, im - 14, 'red') : lvl(-92, main);
    s += b.dial(-14, 40, 17, (i.ibo + 25) / 25) + b.dial(28, 40, 17, o.watts / 10);
    s += [[62, o.U], [86, o.D], [110, two ? o.IM : null], [134, o.T]].map(([x, v], j) => b.gauge(x, 44, 70, v === null ? [] : [[(v - 60) / 40, j === 3 ? 'fig-signal' : j === 2 ? 'fig-red' : 'fig-grey']], { r: 5, mark: j === 3 ? 0.5 : null })).join('');
    return s + b.pins([[[-20, y, z + 14], 20, -38], [[-86, 17, 5 + main], 4, -34], [[-14, 40, 8], -10, 40], [[28, 40, 8], -4, 40], [[134, 44, 82], 28, -20]]);
  };
}

/* 8. One frame as a drum, and a peg board of stations */
{
  const PL = box(-150, -74, 312, 148, 8), O = [-76, 0], b = bench([...k.boxCorners(PL, -17, 0), [-76, 0, 34], [90, 0, 60]], { azimuth: 50 });
  FIG.share = (i, o) => {
    const n = i.N + 2, idle = Math.min(1, o.waste / 100), RO = 60, RI = 27, items = [], u = a => [Math.sin(a), -Math.cos(a)];
    let s = b.plate(PL) + b.cyl(...O, 66, 0, 5, 'mid', { steps: 90, bevel: 0.7 }) + b.L(k.knurl(...O, 66, 0, 5, 120, b.P)); const t = k.radialTicks(...O, 65, 100, 10, 5, [1.6, 3.4], b.P); s += b.L(t.minor) + b.L(t.major, 'mid') + b.L(k.ring(...O, RO, 5, b.P, 80), 'faint');
    for (let j = 0; j < n; j++) {
      const a0 = TAU * j / n, w = TAU / n, gap = w * idle, h = 16, traffic = j >= 2, cut = traffic ? Math.min(w, w * idle) : w;
      const sector = (from, to, z, hh, tone, o2) => { const m = Math.max(1, Math.ceil((to - from) / 0.09)), ring = []; for (let q = 0; q <= m; q++) { const v = u(from + (to - from) * q / m); ring.push([O[0] + v[0] * RO, O[1] + v[1] * RO]); } for (let q = m; q >= 0; q--) { const v = u(from + (to - from) * q / m); ring.push([O[0] + v[0] * RI, O[1] + v[1] * RI]); } const v = u((from + to) / 2); items.push([[O[0] + v[0] * 44, O[1] + v[1] * 44, 0], b.S(k.extrude(ring, z, hh, b.P, { convex: false }), { tone, ...o2 })]); };
      const head = Math.min(w, TAU * idle / n);
      if (!traffic) { sector(a0, a0 + head, 5, 9, 'mid', {}); continue; }
      sector(a0, a0 + head * 0.81, 5, 9, 'mid', { className: 'fig-hot', crease: 'none' }); if (w - head > 1e-4) sector(a0 + head, a0 + w, 5, h, 'mid', { className: 'fig-lamp', crease: 'none' });
    }
    s += b.stack(items) + b.cyl(...O, 22, 5, 22, 'mid', { steps: 48, bevel: 0.7 }) + b.L(k.knurl(...O, 22, 21, 27, 60, b.P)) + b.knob(...O, 27, 9, 5);
    const h0 = [O[0] + 66, O[1] + 2]; s += b.slab(box(h0[0] - 1, -4, 16, 8, 1.4), 0, 30, 'mid') + b.slab(box(h0[0] - 18, -2.4, 22, 4.8, 1.2), 30, 5, 'hi', { lit: true }) + b.D([[h0[0] + 10, 0, 30]], 0.45);
    // 100 pegs, one for each station; red ones are past the code limit
    const tr = box(20, -56, 112, 104, 4); s += b.slab(tr, 0, 6, 'mid', { steps: 5, bevel: 0.8 }) + b.L(k.planOutline(k.insetPlan(tr, 4), 6, b.P), 'faint') + b.screws(tr, 6, 3); const pegs = [];
    for (let j = 0; j < 100; j++) { const x = 31 + (j % 10) * 10, y = -45 + Math.floor(j / 10) * 9.2, on = j < i.N, over = on && j >= o.users; pegs.push([[x, y, 0], on ? b.cyl(x, y, 2.7, 6, over ? 20 : 12, over ? 'red' : 'hi', { steps: 14, className: over ? 'fig-hot' : '', lit: !over }) : b.L(k.ring(x, y, 2.7, 6, b.P, 14))]); }
    s += b.stack(pegs) + b.name(-138, 56, 28);
    const a = TAU * 2.5 / n, v = u(TAU * 0.62), end = 31 + ((i.N - 1) % 10) * 10;
    return s + b.pins([[[O[0] + v[0] * 45, O[1] + v[1] * 45, 21], -30, 26], [[O[0] + u(0.02)[0] * 44, O[1] + u(0.02)[1] * 44, 14], -22, -44], [[h0[0] - 8, 0, 35], 6, -46], [[51, -45, 18], 0, -40], [[end, -45 + Math.floor((i.N - 1) / 10) * 9.2, i.N > o.users ? 26 : 18], 40, 18]]);
  };
}

/* 9. The orbit in the earth's shadow, to scale, with the battery beside it */
{
  const PL = box(-162, -122, 340, 244, 10), C = [-44, 0, 52], K = 100 / 42164.2, RG = 6378.1 * K, b = bench([...k.boxCorners(PL, -17, 0), [-150, 0, 100]], { azimuth: 48, pad: 12 });
  FIG.eclipse = (i, o) => {
    const e = i.sun * RAD, d = [Math.cos(e), 0, -Math.sin(e)], on = t => [C[0] + 100 * Math.cos(t), C[1] + 100 * Math.sin(t), C[2]], arc = (a, c) => Array.from({ length: 41 }, (_, j) => on(a + (c - a) * j / 40)), hw = o.half * RAD, split = 48 * RAD + PI / 2;
    let s = b.plate(PL) + b.L(k.ring(C[0], C[1], 100, 0, b.P, 100), 'faint') + b.name(-150, 100, 28);
    // lamp for the sun on a tilting arm
    const lamp = add(C, d, -92), fr = G.frameAlong(lamp, d);
    s += b.slab(box(lamp[0] - 12, -13, 24, 26, 3), 0, 6, 'mid', { bevel: 0.7 }) + b.post(lamp[0], 0, 6, lamp[2] - 12, 2.8);
    s += b.L(k.pathOf(arc(split, split + PI).map(b.at)), 'mid', { free: true });
    s += b.S(G.solidOf([[-14, 9], [-10, 13], [6, 13], [6, 15], [10, 15]], fr, b.P), { tone: 'hi', lit: true }) + `<path class="fig-signal" d="${G.circleOf(fr, 10, 12.6, b.P)}"/>`;
    for (const q of [-1, 0, 1]) { const u = [d[2] * -1, 0, d[0]]; const p0 = add(add(lamp, d, 14), u, q * 9), p1 = add(add(C, d, -RG - 3), u, q * 9); s += b.line([p0, p1], 'signal', b.thick); }
    s += b.cyl(C[0], C[1], 14, 0, 3) + b.post(C[0], C[1], 3, C[2] - RG + 1, 2.4);
    // shadow cylinder behind the earth
    const f2 = G.frameAlong(C, d), sideV = unit([d[1] * b.V[2] - d[2] * b.V[1], d[2] * b.V[0] - d[0] * b.V[2], d[0] * b.V[1] - d[1] * b.V[0]]), end = add(C, d, 124), ring = []; for (let j = 0; j <= 24; j++) { const t = PI * j / 24, w = unit([sideV[1] * d[2] - sideV[2] * d[1], sideV[2] * d[0] - sideV[0] * d[2], sideV[0] * d[1] - sideV[1] * d[0]]), sg = dot(w, b.V) * dot(d, b.V) > 0 ? -1 : 1; ring.push(add(add(end, sideV, RG * Math.cos(t)), w, sg * RG * Math.sin(t))); }
    s += b.flat([add(C, sideV, RG), ...ring, add(C, sideV, -RG)], 'fig-shadow-tint') + `<path class="fig-shadow-tint" d="${G.circleOf(f2, 124, RG, b.P)}"/>` + b.L(G.circleOf(f2, 124, RG, b.P), 'blue') + b.line([add(C, sideV, RG), add(end, sideV, RG)], 'blue') + b.line([add(C, sideV, -RG), add(end, sideV, -RG)], 'blue');
    s += b.globe(C, RG) + b.patch(C, RG, d, 90, 'fig-shadow-tint');
    s += b.L(k.pathOf(arc(split - PI, split).map(b.at)), 'mid', { free: true }) + (o.dark ? b.L(k.pathOf(arc(-hw, hw).map(b.at)), 'blue', { className: 'fig-wide', free: true }) : '');
    s += b.satellite(...on(0), 0.3, !o.dark);
    // battery: one can for every cell
    const tr = box(92, 18, 78, 96, 4); s += b.slab(tr, 0, 5, 'mid', { steps: 5, bevel: 0.8 }) + b.screws(tr, 5, 3); const cans = []; for (let j = 0; j < i.n; j++) { const x = 99 + (j % 10) * 7.1, y = 25 + Math.floor(j / 10) * 6.2; cans.push([[x, y, 0], b.cyl(x, y, 2.7, 5, 11, 'hi', { steps: 14 }) + b.cyl(x, y, 1, 16, 1.2, 'mid', { steps: 8 })]); }
    s += b.stack(cans) + b.gauge(70, 92, 84, [[1 - o.dod / 100, o.over ? 'fig-red' : 'fig-signal']], { r: 7, mark: 0.2 });
    return s + b.pins([[add(lamp, Z, 14), 4, -30], [add(C, Z, RG), 6, -40], [add(C, d, 108), 40, -30], [[134, 46, 18], 40, -20], [[70, 92, 96], -36, -8]]);
  };
}

/* 10. Two channels, three tubes */
{
  const PL = box(-156, -78, 322, 156, 8), b = bench([...k.boxCorners(PL, -17, 0), [-120, -40, 60], [120, 30, 100]], { azimuth: 52 });
  FIG.spare = (i, o) => {
    let s = b.plate(PL) + b.name(-144, 60, 28); const ys = [-56, -30, -4], keep = i.fit === 'spare';
    const sw = (x, lbl) => { const p = box(x, -68, 24, 76, 3); let q = b.slab(p, 0, 34, 'hi', { steps: 5, bevel: 0.8, inner: b.L(k.sideSeam(p, 28, b.P, 5), 'faint') }) + b.L(k.planOutline(k.insetPlan(p, 3), 34, b.P), 'faint') + b.screws(p, 34, 4); return q + b.knob(x + 12, -30, 34, 8, 6, keep ? 0.5 : 0.25); };
    s += [-44, -16].map(y => b.rod([-150, y, 18], [-124, y, 18], 2.4) + b.turn([-152, y, 18], X, [[0, 4], [5, 4]])).join('') + sw(-124);
    ys.forEach((y, j) => {
      const spare = j === 2, tone = spare ? 'mid' : 'hi'; for (const x of [-78, 32]) s += b.slab(box(x - 5, y - 8, 10, 16, 1.6), 0, 12) + b.D([[x, y + 6.4, 12]], 0.4);
      if (spare && !keep) return;
      s += b.rod([-100, y, 18], [-88, y, 18], 1.8) + b.turn([-88, y, 18], X, [[0, 6], [3, 7.6], [16, 7.6], [18, 5.4], [92, 5.4], [92, 8], [96, 8], [96, 6.6], [124, 6.6], [126, 5]], tone, { lit: !spare });
      s += b.L([20, 34, 48, 62, 76].map(q => G.arcOf(G.frameAlong([-88, y, 18], X), q, 5.4, b.P)).join(''), 'lo'); for (let q = 0; q < 6; q++) s += b.S(G.disc(0, 1.4, 9, G.frameAlong([10 + q * 4, y, 18], X), b.P), { tone });
      s += b.rod([38, y, 18], [52, y, 18], 1.8);
    });
    s += sw(52) + [-44, -16].map(y => b.rod([76, y, 18], [96, y, 18], 2.4) + b.turn([94, y, 18], X, [[0, 4], [6, 4]])).join('');
    // 100 lamps: satellites whose two channels both still work
    const tr = box(-100, 20, 94, 50, 3), lit = Math.round(o.R * 100); s += b.slab(tr, 0, 5, 'mid', { steps: 5, bevel: 0.8 }) + b.screws(tr, 5, 2.6);
    for (let j = 0; j < 100; j++) { const x = -92 + (j % 20) * 4.1, y = 26 + Math.floor(j / 20) * 9.4, on = j < lit; s += on ? b.cyl(x, y, 1.5, 5, 3, 'hi', { steps: 10, crease: 'none', className: 'fig-lamp' }) : b.L(k.ring(x, y, 1.5, 5, b.P, 12)); }
    s += b.dial(118, -46, 20, i.years / 20) + [[34, o.one, 'fig-grey'], [72, o.bare, 'fig-red'], [110, o.withSpare, 'fig-signal']].map(([x, v, c]) => b.gauge(x, 62, 58, [[v, c]])).join('');
    return s + b.pins([[[-60, -56, 25], -10, -40], [keep ? [-40, -4, 24] : [-78, -4, 12], keep ? -6 : -30, keep ? 44 : 26], [[-112, -30, 40], -26, -36], [[-50, 45, 8], -24, 40], [[110, 62, 68], 32, -14]]);
  };
}

export function drawFigure(id, inputs, outputs, label) {
  serial = 0;
  return k.figureSvg({ width: W, height: H, label, body: FIG[id](inputs, outputs) });
}
