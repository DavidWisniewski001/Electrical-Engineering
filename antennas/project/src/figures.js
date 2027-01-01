// The drawn benches, built with the anatomy kit (kit/iso-kit.mjs and kit/lathe.mjs).
// Interface: drawFigure(id, inputs, outputs, label) returns an <svg> string. Nothing else is used outside this file,
// so the drawings can be replaced without touching the models, the text or the page.
import * as k from '../kit/iso-kit.mjs';
import * as G from '../kit/lathe.mjs';

const W = 640, H = 420, PI = Math.PI, TAU = 2 * PI;
const cap = (x, a, b) => Math.min(b, Math.max(a, x));
const box = (x, y, w, d, r = 1.5) => ({ x, y, w, d, r });

/** All drawing helpers for one camera. */
function bench(points, { azimuth = 52, pad = 16 } = {}) {
  const P = k.fitProjection(points, W, H, { pad, azimuth });
  const at = p => k.iso(p, P), S = (paths, o) => k.solidSvg(paths, o), L = (d, tone = 'lo', o = {}) => k.lineSvg(d, { tone, ...o }), D = (pts, size = 0.5, tone = 'mid') => k.dotsSvg(pts.map(at), { size, tone });
  const slab = (plan, z, h, tone = 'mid', o = {}) => S(k.slabOf(plan, z, h, P, o.steps ?? 3, o.bevel ?? 0.5), { tone, ...o });
  const cyl = (x, y, r, z, h, tone = 'mid', o = {}) => S(k.cylinder(x, y, r, z, h, P, o.steps ?? 28, o.bevel ?? 0), { tone, ...o });
  const F = (o, a) => G.frameAlong(o, a);
  const disc = (o, a, s0, s1, r, tone = 'mid', opt = {}) => S(G.disc(s0, s1, r, F(o, a), P), { tone, ...opt });
  const turn = (o, a, profile, tone = 'mid', opt = {}) => S(G.solidOf(profile, F(o, a), P), { tone, ...opt });
  const face = (pts, shade, tone = 'mid') => `<path class="iso-shade" data-shade="${shade}" d="${k.pathOf(pts.map(at), true)}"/>${tone ? L(k.pathOf(pts.map(at), true), tone) : ''}`;
  const flat = (pts, cls) => `<path class="${cls}" d="${k.pathOf(pts.map(at), true)}"/>`;
  const line = (pts, tone, o) => L(k.pathOf(pts.map(at)), tone, o);
  const stack = items => items.sort((a, b) => k.depthOf(a[0], P) - k.depthOf(b[0], P)).map(i => i[1]).join('');
  const near = pts => [...pts].sort((a, b) => k.depthOf([...a, 0], P) - k.depthOf([...b, 0], P));

  /** Heavy base: halo, feet, slab, groove, corner screws. */
  const plate = plan => {
    let s = `<path class="iso-halo" d="${k.haloOf(plan, -17, 12, P)}"/>`;
    for (const [x, y] of near(k.corners(plan, 20))) s += cyl(x, y, 7, -17, 1.6, 'lo') + cyl(x, y, 5.4, -15.4, 3.4);
    s += slab(plan, -12, 12, 'mid', { steps: 8, bevel: 1.4, inner: L(k.sideSeam(plan, -4, P, 8), 'faint') });
    s += L(k.planOutline(k.insetPlan(plan, 4), 0, P), 'lo');
    const c = k.corners(plan, 9.5);
    return s + L(c.map(([x, y]) => k.ring(x, y, 2.2, 0, P, 16)).join('')) + D(c.map(([x, y]) => [x, y, 0]));
  };
  /** A ruler along x. Ticks grow from its far edge. */
  const ruler = (x0, x1, y, step, every, z = 0) => {
    const t = k.topTicks(x0, x1, step, every, y + 0.4, z + 0.8, [2.2, 4.4], P);
    return slab(box(x0 - 4, y, x1 - x0 + 8, 7, 1), z, 0.8, 'lo', { crease: 'none', bevel: 0 }) + L(t.minor) + L(t.major, 'mid') + D([[x0 - 2, y + 5.4, z + 0.8], [x1 + 2, y + 5.4, z + 0.8]], 0.4);
  };
  const label = (x, y, w = 24, z = 0) => {
    const p = box(x, y, w, 13, 1.5);
    return slab(p, z, 0.9, 'mid', { bevel: 0 }) + L(k.planOutline(k.insetPlan(p, 1.6), z + 0.9, P), 'faint') + L([[3.8, 0.7], [6.4, 0.5], [9, 0.62]].map(([dy, f]) => k.lineOnTop([x + 4, y + dy], [x + 4 + (w - 8) * f, y + dy], z + 0.9, P)).join(''), 'lo', { free: true }) + D([[x + 2.4, y + 2.4, z + 0.9], [x + w - 2.4, y + 10.6, z + 0.9]], 0.35);
  };
  /** A dial gauge lying face up. share runs from 0 to 1 over 270 degrees. */
  const dial = (x, y, r, share, z = 0, red = null) => {
    const h = 8, top = z + h, from = -0.75 * PI, a = from + cap(share, 0, 1) * 1.5 * PI, dir = q => [Math.sin(q), -Math.cos(q)];
    const t = k.radialTicks(x, y, r - 3, 30, 3, top, [1.3, 2.9], P, from, 1.5 * PI), end = dir(from + 1.5 * PI);
    let s = cyl(x, y, r + 1.4, z, 1.6, 'mid', { steps: 48 }) + S(k.cylinder(x, y, r, z + 1.6, h - 1.6, P, 56, 0.7), { tone: 'hi', crease: 'lo', inner: L(k.sideArc(x, y, r, top - 3, P, 40), 'faint') });
    s += L(k.knurl(x, y, r, top - 3, top, 72, P, 0.3)) + L(k.ring(x, y, r - 2, top, P, 56)) + L(t.minor) + L(t.major, 'mid') + L(k.lineOnTop([x + end[0] * (r - 3), y + end[1] * (r - 3)], [x + end[0] * (r - 5.9), y + end[1] * (r - 5.9)], top, P), 'mid');
    if (red !== null) { const pts = []; for (let q = red; q <= 1.0001; q += (1 - red) / 24) { const u = dir(from + q * 1.5 * PI); pts.push([x + u[0] * (r - 2.5), y + u[1] * (r - 2.5), top]); } s += line(pts, 'red', { className: 'fig-thick', free: true }); }
    const u = dir(a);
    return s + line([[x - u[0] * 3, y - u[1] * 3, top + 0.2], [x + u[0] * (r - 4.4), y + u[1] * (r - 4.4), top + 0.2]], 'lit', { className: 'fig-thick', free: true }) + cyl(x, y, 1.6, top, 1.2, 'hi', { steps: 16 });
  };
  /** Signal source: a case with vents, a dial on the lid and a socket. turnTo is the knob position, 0 to 1. */
  const source = (plan, h, turnTo) => {
    const cx = plan.x + plan.w / 2, cy = plan.y + plan.d / 2, r = Math.min(plan.w, plan.d) * 0.27, a = (cap(turnTo, 0, 1) - 0.5) * 1.5 * PI;
    let s = slab(plan, 0, 3, 'lo') + slab(k.insetPlan(plan, 0.8), 3, h - 3, 'mid', { steps: 5, bevel: 0.8, inner: L(k.sideSeam(k.insetPlan(plan, 0.8), h - 5, P, 5), 'faint') });
    s += L(k.planOutline(k.insetPlan(plan, 3), h, P), 'faint') + D(k.corners(plan, 4.4).map(([x, y]) => [x, y, h]), 0.4);
    for (let i = 0; i < 4; i++) { const z = 8 + i * 3.4, y = plan.y + plan.d - 0.8; s += L(k.pathOf([[plan.x + 6, y, z], [plan.x + plan.w - 6, y, z], [plan.x + plan.w - 6, y, z + 1.3], [plan.x + 6, y, z + 1.3]].map(at), true)); }
    const t = k.radialTicks(cx, cy, r + 3.4, 20, 5, h, [1.4, 2.4], P);
    return s + L(k.ring(cx, cy, r + 3.4, h, P, 40)) + L(t.minor) + L(t.major, 'mid') + cyl(cx, cy, r, h, 4, 'mid', { bevel: 0.4 }) + L(k.knurl(cx, cy, r, h, h + 4, 30, P)) + L(k.lineOnTop([cx, cy], [cx + Math.sin(a) * r, cy - Math.cos(a) * r], h + 4, P), 'hi') + D([[cx, cy, h + 4]], 0.5, 'hi');
  };
  /** Glass gauge with coloured columns stacked from the bottom: parts = [[share, class], ...]. */
  const gauge = (x, y, h, parts, r = 6) => {
    const z0 = 7, back = box(x - r - 9, y - r - 6, 2 * r + 12, 3, 0.8), yb = back.y + back.d;
    let s = slab(back, 0, h + 14, 'mid') + D([[back.x + 3, yb, 3.4], [back.x + 3, yb, h + 10.6]], 0.4);
    for (let i = 0; i <= 20; i++) { const z = z0 + h * i / 20, m = i % 5 === 0; s += line([[back.x, yb, z], [back.x + (m ? 6 : 3.4), yb, z]], m ? 'mid' : 'lo'); }
    s += cyl(x, y, r + 2.4, 0, 3, 'mid') + cyl(x, y, r + 1, 3, 4, 'mid', { bevel: 0.4 }) + L(k.knurl(x, y, r + 1, 3, 7, 26, P));
    let z = z0; const V = k.towardViewer(P), side = [V[1], -V[0]];
    const wall = (za, zb) => { const pts = []; for (let i = 0; i <= 20; i++) { const a = PI * i / 20; const c = Math.cos(a), q = Math.sin(a); pts.push([x + r * (side[0] * c + V[0] * q), y + r * (side[1] * c + V[1] * q), za]); } return [...pts, ...pts.slice().reverse().map(p => [p[0], p[1], zb])]; };
    s += `<path class="fig-glass" d="${k.pathOf(wall(z0, z0 + h).map(at), true)}"/>`;
    for (const [share, cls] of parts) { const zh = h * cap(share, 0, 1); if (zh < 0.05) continue; s += flat(wall(z, z + zh), cls) + `<path class="${cls} fig-top" d="${k.ring(x, y, r, z + zh, P, 32)}"/>`; z += zh; }
    s += L(k.sideArc(x, y, r, z0, P, 24)) + line([[x + side[0] * r, y + side[1] * r, z0], [x + side[0] * r, y + side[1] * r, z0 + h]], 'mid') + line([[x - side[0] * r, y - side[1] * r, z0], [x - side[0] * r, y - side[1] * r, z0 + h]], 'mid');
    return s + cyl(x, y, r + 1, z0 + h, 3, 'mid', { bevel: 0.4 }) + cyl(x, y, 2, z0 + h + 3, 2.4, 'mid', { steps: 14 });
  };
  /** Post with a flanged foot, a seam and a collar. */
  const post = (x, y, z0, z1, r = 3) => cyl(x, y, r + 4, z0, 2, 'mid') + D([0, 1, 2, 3].map(i => [x + Math.cos(i * PI / 2 + 0.5) * (r + 2.4), y + Math.sin(i * PI / 2 + 0.5) * (r + 2.4), z0 + 2]), 0.35) + cyl(x, y, r + 1.4, z0 + 2, 3, 'mid') + cyl(x, y, r, z0 + 5, Math.max(0.5, z1 - z0 - 5), 'mid', { crease: 'none', inner: L(k.sideArc(x, y, r, z0 + 9, P, 14), 'faint') });
  const knob = (x, y, z, r = 4, h = 4) => cyl(x, y, r, z, h, 'mid', { bevel: 0.3 }) + L(k.knurl(x, y, r, z, z + h, 26, P)) + D([[x, y, z + h]], 0.45);
  /** A straight coaxial line along a unit axis, with a band near each end. */
  const coax = (o, a, s0, s1, r, tone = 'mid') => s1 - s0 < 0.4 ? '' : disc(o, a, s0, s1, r, tone, { inner: [s0 + 2, s1 - 2].filter(s => s > s0 && s < s1).map(s => L(G.arcOf(F(o, a), s, r, P), 'faint')).join('') });
  /** A paraboloid seen from the front, with rings, ribs, struts and a feed. */
  let clip = 0;
  const dish = (o, a, R, id) => {
    const f = F(o, a), dep = R * 0.42, focus = R * 0.85, z = r => dep * (r / R) ** 2, cid = `clip-${id}-${clip++}`;
    const profile = []; for (let i = 0; i <= 10; i++) profile.push([dep * (i / 10) ** 2, R * i / 10, i && i < 10 ? 1 : 0]);
    const rim = G.circleOf(f, dep, R, P);
    let s = S(G.lathe(profile.map(p => p[2] ? p : p.slice(0, 2)), f, P, { smooth: false }), { tone: 'mid' });
    s += `<clipPath id="${cid}"><path d="${rim}"/></clipPath><path class="iso-shade" data-shade="1" d="${rim}"/><g clip-path="url(#${cid})">`;
    s += `<path class="iso-shade" data-shade="2" d="${G.circleOf(f, z(R * 0.8), R * 0.8, P)}"/><path class="iso-shade" data-shade="3" d="${G.circleOf(f, z(R * 0.5), R * 0.5, P)}"/>`;
    s += L([0.25, 0.5, 0.75].map(q => G.circleOf(f, z(R * q), R * q, P)).join(''), 'faint');
    for (let i = 0; i < 12; i++) { const pts = []; for (let j = 1; j <= 8; j++) { const r = R * (0.12 + 0.88 * j / 8); pts.push(G.pointOf(f, z(r), r, i * TAU / 12)); } s += line(pts, 'faint', { free: true }); }
    s += `</g>${L(rim, 'hi')}${L(G.circleOf(f, dep, R * 0.965, P), 'lo')}` + k.dotsSvg(G.dotsOf(f, dep, R * 0.982, 24, P, { all: true }), { size: 0.35, tone: 'mid' });
    const tip = G.pointOf(f, focus, 0, 0);
    for (let i = 0; i < 3; i++) s += line([G.pointOf(f, dep, R * 0.97, i * TAU / 3 + 0.5), tip], 'mid');
    return s + S(G.solidOf([[focus - 5, 3.4], [focus - 1, 2.2], [focus + 4, 2.2], [focus + 4, 3], [focus + 7, 3]], f, P), { tone: 'hi' });
  };
  /** Four sloping walls from a throat to an opening that faces +x. y is the wide direction. */
  const flare = (x0, x1, z, w0, h0, w1, h1, id, tone = 'hi') => {
    const q = (x, w, h) => [[x, -w / 2, z - h / 2], [x, w / 2, z - h / 2], [x, w / 2, z + h / 2], [x, -w / 2, z + h / 2]], a = q(x0, w0, h0), b = q(x1, w1, h1), cid = `clip-${id}-${clip++}`;
    const t = 1.5, o = q(x1, w1 + 2 * t, h1 + 2 * t), lip = q(x1 - 3, w1 + 2 * t, h1 + 2 * t);
    let s = face([a[3], a[2], b[2], b[3]], 3, tone) + face([a[1], a[2], b[2], b[1]], 1, tone);
    const mix = (p, r, u) => p.map((c, i) => c + (r[i] - c) * u);
    for (const u of [0.25, 0.5, 0.75]) s += line([mix(a[3], b[3], u), mix(a[2], b[2], u), mix(a[1], b[1], u)], 'faint');
    s += face([lip[3], lip[2], o[2], o[3]], 3, tone) + face([lip[1], lip[2], o[2], o[1]], 1, tone) + face(o, 2, tone);
    s += `<clipPath id="${cid}"><path d="${k.pathOf(b.map(at), true)}"/></clipPath>${face(b, 0, null)}<g clip-path="url(#${cid})">${face([a[0], a[1], b[1], b[0]], 2, 'lo')}${face([a[0], a[3], b[3], b[0]], 1, 'lo')}${flat(a, 'fig-dark')}</g>${line([...b, b[0]], tone)}`;
    const dots = []; for (let i = 1; i < 6; i++) { const y = -w1 / 2 + w1 * i / 6; dots.push([x1 - 1.5, y, z + h1 / 2 + t]); } for (let i = 1; i < 5; i++) dots.push([x1 - 1.5, w1 / 2 + t, z - h1 / 2 + h1 * i / 5]);
    return s + D(dots, 0.35);
  };
  /** An upright disc or half disc facing +y, with an angle scale measured from straight up. */
  const protractor = (x, y, z, R, half, thick = 5) => {
    const f = G.frameOf([x, y, z], [0, 1, 0], [1, 0, 0], [0, 0, 1]), ring = [], n = half ? 48 : 72;
    for (let i = 0; i <= n - (half ? 0 : 1); i++) { const a = (half ? PI : TAU) * i / n; ring.push([R * Math.cos(a), R * Math.sin(a)]); }
    if (half) ring.push([-R, -8], [R, -8]);
    const p = (r, th) => [x + r * Math.sin(th), y + thick, z + r * Math.cos(th)];
    let s = S(G.prismOf(f, ring, 0, thick, P), { tone: 'mid' }), minor = '', major = '';
    const from = half ? -90 : 0, to = half ? 90 : 355;
    for (let d = from; d <= to; d += 5) { const m = d % 30 === 0, a = d * PI / 180, g = k.segment(p(R, a), p(R - (m ? 6 : 3), a), P); m ? major += g : minor += g; }
    return { svg: s + L(minor) + L(major, 'mid'), p };
  };
  return { P, at, S, L, D, slab, cyl, F, disc, turn, face, flat, line, stack, plate, ruler, label, dial, source, gauge, post, knob, coax, dish, flare, protractor };
}

const FIG = {};

/* 1. Slotted line */
{
  const PL = box(-152, -40, 296, 106, 8), b = bench([...k.boxCorners(PL, -17, 0), [-100, -10, 72], [120, 0, 40]], { azimuth: 58 });
  const X1 = 92, SPAN = 200;
  FIG.mismatch = (i, o) => {
    let s = b.plate(PL) + b.label(104, 44, 30);
    s += b.source(box(-146, -30, 30, 34, 3), 30, 0.62);
    s += b.coax([-116, -5, 14], [1, 0, 0], 0, 8, 4) ;
    s += b.slab(box(X1 - SPAN - 4, -18, SPAN + 8, 26, 2), 0, 5, 'lo') + b.slab(box(X1 - SPAN - 3, -16, SPAN + 6, 22, 1.5), 5, 18, 'mid', { bevel: 0.8, inner: b.L(k.sideSeam(box(X1 - SPAN - 3, -16, SPAN + 6, 22, 1.5), 9, b.P, 3), 'faint') });
    s += b.L(k.planOutline(box(X1 - SPAN, -7.6, SPAN, 5.2, 2.4), 23, b.P), 'mid') + b.D([-100, -60, -20, 20, 60].flatMap(x => [[x, -13, 23], [x, 3, 23]]), 0.4);
    const tips = []; let pins = '';
    for (let j = 40; j >= 0; j--) {
      const t = j / 40, a = 2 * (2 * PI * t), re = o.gRe * Math.cos(a) + o.gIm * Math.sin(a), im = o.gIm * Math.cos(a) - o.gRe * Math.sin(a), v = Math.hypot(1 + re, im), x = X1 - SPAN * t, on = Math.abs(t - i.len) < 0.0126;
      pins += b.cyl(x, -5, on ? 1.3 : 0.9, 23, 2 + v * 21, on ? 'hi' : 'mid', { steps: 10, lit: on, crease: 'none' }); tips.push([x, -5, 25 + v * 21]);
    }
    s += pins + b.line(tips, 'lit', { className: 'fig-thick' }) + b.D(tips, 0.7, 'hi');
    s += b.turn([X1 + 3, -5, 14], [1, 0, 0], [[0, 5], [4, 5], [4, 7], [9, 7], [9, 5], [11, 5], [11, 9], [13, 9], [13, 6], [15, 6], [15, 9], [17, 9], [17, 6], [19, 6], [19, 9], [21, 9], [21, 6], [23, 6], [23, 9], [25, 9], [25, 4], [29, 4]], 'hi');
    s += b.slab(box(X1 - SPAN - 4, 13, SPAN + 8, 5, 1), 0, 4, 'mid') + b.ruler(X1 - SPAN, X1, 32, 10, 5);
    const x = X1 - SPAN * i.len;
    for (const e of [X1 - SPAN - 8, X1 + 4]) s += b.slab(box(e, 11, 4, 9, 1), 0, 8, 'mid') + b.D([[e + 2, 15.5, 8]], 0.4);
    s += b.dial(-130, 46, 15, o.mag);
    s += b.slab(box(x - 9, 9, 18, 20, 2), 4, 9, 'hi', { bevel: 0.7 }) + b.slab(box(x - 2.4, 7, 4.8, 7, 1), 13, 13, 'hi') + b.D([[x - 6, 12, 13], [x + 6, 12, 13], [x - 6, 26, 13], [x + 6, 26, 13]], 0.4) + b.knob(x, 22, 13, 4.2, 4);
    return s + b.line([[x, 29, 6], [x, 29, 0], [x, 32.4, 0.8], [x, 38, 0.8]], 'lit', { free: 'end' });
  };
}

/* 2. Stub tuner. 7 units to the centimetre */
{
  const U = 7, X1 = 108, Y = -22, Z = 16, PL = box(-150, -46, 304, 142, 8), b = bench([...k.boxCorners(PL, -17, 0), [130, Y, 62]], { azimuth: 50 });
  FIG.stub = (i, o) => {
    const xj = X1 - o.l1cm * U, open = i.end === 'open', X = [1, 0, 0], y1 = Y + 7 + o.l2cm * U;
    let s = b.plate(PL) + b.source(box(-144, -40, 32, 36, 3), 32, (i.f - 900) / 200) + b.label(106, 72, 30) + b.dial(-104, 52, 24, o.mag);
    s += b.slab(box(-108, Y - 3, 224, 6, 1.5), 0, 3, 'lo') + b.ruler(X1 - 15 * U, X1, Y + 5, U, 5);
    for (const x of [-84, -40, 114]) s += b.slab(box(x - 3, Y - 5, 6, 10, 1.2), 3, 8, 'mid');
    s += b.turn([-112, Y, Z], X, [[0, 7], [3, 7], [3, 5.4], [8, 5.4]], 'mid') + b.coax([0, Y, Z], X, -104, xj - 7, 4.6);
    s += b.coax([0, Y, Z], X, xj + 7, X1 + 6, 4.6, 'hi');
    // antenna on its own stand
    s += b.post(130, Y, 0, 26, 2.6) + b.slab(box(124, Y - 5, 12, 10, 2), 26, 7, 'hi') + b.cyl(130, Y, 1.5, 33, 24, 'hi', { steps: 14 }) + b.cyl(130, Y, 2.1, 57, 1.6, 'hi', { steps: 14 }) + b.turn([X1 + 6, Y, Z], X, [[0, 5.6], [3, 5.6], [3, 7], [8, 7], [8, 5], [13, 5]], 'mid') + b.line([[127, Y + 4, 20], [130, Y + 5, 28]], 'mid', { free: true });
    // tee block and stub
    s += b.slab(box(xj - 8, Y - 8, 16, 16, 2.4), Z - 8, 16, 'hi', { steps: 4, bevel: 0.8 }) + b.D(k.corners(box(xj - 8, Y - 8, 16, 16, 2.4), 3).map(([x, y]) => [x, y, Z + 8]), 0.45) + b.knob(xj, Y, Z + 8, 4, 4);
    const blade = box(xj + 8, Y + 9, 7, 15 * U + 3, 1);
    s += b.slab(blade, 1.2, 1, 'lo', { bevel: 0 });
    let mi = '', ma = ''; for (let c = 0; c <= 15; c++) { const y = Y + 10 + c * U; if (y > blade.y + blade.d) break; const g = k.lineOnTop([blade.x, y], [blade.x + (c % 5 ? 2.6 : 5), y], 2.2, b.P); c % 5 ? mi += g : ma += g; }
    s += b.L(mi) + b.L(ma, 'mid');
    s += b.turn([xj, Y + 8, Z], [0, 1, 0], [[0, 6.4], [2.4, 6.4]], 'mid') + b.coax([xj, 0, Z], [0, 1, 0], Y + 9, y1, 4.8, 'hi');
    if (open) { const f = b.F([xj, y1, Z], [0, 1, 0]); s += b.S(G.ringBand(0, 2.4, 3.4, 5.8, f, b.P), { tone: 'hi', lit: true }) + `<path class="fig-dark" d="${G.circleOf(f, 2.4, 3.4, b.P)}"/>` + b.disc([xj, y1, Z], [0, 1, 0], 2.4, 3.4, 1.2, 'hi'); }
    else s += b.turn([xj, y1, Z], [0, 1, 0], [[0, 6.6], [4.5, 6.6], [4.5, 3], [7, 3], [7, 4.4], [9, 4.4]], 'hi', { lit: true });
    return s;
  };
}

/* 3. Test range: distance on a logarithmic rail */
{
  const PL = box(-150, -56, 300, 114, 8), b = bench([...k.boxCorners(PL, -17, 0), [-120, 0, 116]], { azimuth: 50 });
  const X0 = -62, SPAN = 196, xOf = l => X0 + SPAN * Math.log(cap(l, 1, 300)) / Math.log(300), M = 64;
  FIG.farfield = (i, o) => {
    let s = b.plate(PL);
    const pyr = [];
    for (let j = 0; j < 13; j++) { const x = -60 + j * 15.4, y = -48, h = 24, t = [x + 7.4, y + 6, 4 + h]; pyr.push(b.face([[x, y + 12, 4], [x + 14.8, y + 12, 4], t], 1, 'mid') + b.face([[x + 14.8, y, 4], [x + 14.8, y + 12, 4], t], 0, 'mid')); }
    s += b.slab(box(-62, -50, 204, 16, 1), 0, 4, 'lo') + pyr.join('');
    // dish on a turntable
    const R = i.D * M / 2, zc = 60;
    s += b.cyl(-128, 0, 20, 0, 4, 'mid', { steps: 56, bevel: 0.6 }); const t = k.radialTicks(-128, 0, 19, 72, 6, 4, [1.4, 3], b.P); s += b.L(t.minor) + b.L(t.major, 'mid') + b.post(-128, 0, 4, zc - 6, 3.6) + b.slab(box(-134, -5, 12, 10, 1.6), zc - 7, 14, 'mid') + b.dish([-122, 0, zc], [1, 0, 0], R, 'ff');
    // pin comb: each pin sits on the wavefront, one wavelength is 24 units
    const xc = -88, zb = 22;
    for (const y of [-46, 46]) if (y < 0) s += b.post(xc, y, 0, 16, 2.4);
    s += b.slab(box(xc - 5, -50, 10, 100, 1.6), 16, 12, 'mid', { bevel: 0.6 });
    for (let j = 0; j <= 20; j++) { const y = -46 + 4.6 * j, inD = Math.abs(y) <= R + 0.1, m = Math.abs(y) / M, lag = inD ? Math.min(1, (Math.hypot(i.l, m) - i.l) / o.lam) : 0; s += b.disc([xc + 5, y, zb], [1, 0, 0], 0, 6 + lag * 24, 0.9, inD ? 'hi' : 'lo', { lit: inD, crease: 'none' }); if (inD) s += b.disc([xc + 5, y, zb], [1, 0, 0], 6 + lag * 24, 8 + lag * 24, 1.7, 'hi', { lit: true }); }
    s += b.D([-40, -20, 0, 20, 40].map(y => [xc, y, 28]), 0.4) + b.cyl(xc, 46, 4, 0, 16, 'mid');
    // rail with decade marks
    s += b.slab(box(X0 - 6, -9, SPAN + 18, 4, 1), 0, 4, 'mid') + b.slab(box(X0 - 6, 7, SPAN + 18, 4, 1), 0, 4, 'mid') + b.slab(box(X0 - 9, 28, SPAN + 18, 9, 1), 0, 0.8, 'lo', { bevel: 0, crease: 'none' });
    let mi = '', ma = ''; for (const d of [1, 10, 100]) for (let q = 1; q < 10; q++) { const l = d * q; if (l > 300) break; const x = xOf(l), g = k.lineOnTop([x, 28.2], [x, q === 1 ? 35 : 31.4], 0.8, b.P); q === 1 ? ma += g : mi += g; }
    s += b.L(mi) + b.L(ma, 'mid');
    const x = xOf(i.l), xf = xOf(o.far);
    const mark = b.slab(box(xf - 1.6, 20, 3.2, 6, 0.8), 0, 24, 'hi', { lit: true }) + b.cyl(xf, 23, 3.4, 24, 3, 'hi', { lit: true, steps: 20 });
    // source horn, facing the dish
    let c = b.slab(box(x - 9, -13, 20, 27, 2), 4, 5, 'hi', { bevel: 0.6 }) + b.D(k.corners(box(x - 9, -13, 20, 27, 2), 3).map(([p, q]) => [p, q, 9]), 0.4) + b.post(x + 2, 0, 9, zc - 5, 2.6);
    c += b.slab(box(x - 3, -4, 12, 8, 1), zc - 4, 8, 'hi');
    const z = zc, th = [[x - 3, -4, z - 3], [x - 3, 4, z - 3], [x - 3, 4, z + 3], [x - 3, -4, z + 3]], mo = [[x - 18, -11, z - 8], [x - 18, 11, z - 8], [x - 18, 11, z + 8], [x - 18, -11, z + 8]];
    c += b.face([th[3], th[2], mo[2], mo[3]], 3, 'hi') + b.face([th[1], th[2], mo[2], mo[1]], 1, 'hi') + b.disc([x + 9, 0, z], [1, 0, 0], 0, 5, 2.4, 'mid') + b.disc([x + 9, 0, z], [1, 0, 0], 5, 8, 3.2, 'mid');
    c += b.line([[x, 14, 6], [x, 14, 0], [x, 28.4, 0.8]], 'lit');
    s += c + mark + b.label(112, 41, 28);
    return s;
  };
}

/* 4. Pattern board and power gauges */
{
  const PL = box(-122, -40, 262, 84, 8), b = bench([...k.boxCorners(PL, -17, 0), [-45, -20, 142], [-105, -20, 90], [120, 0, 120]], { azimuth: 62 });
  const C = [-46, -22, 80], R = 58, ISO = 32;
  FIG.gain = (i, o) => {
    let s = b.plate(PL) + b.slab(box(-86, -30, 80, 18, 3), 0, 6, 'mid', { bevel: 0.8 }) + b.slab(box(-52, -27, 12, 10, 1.5), 6, 18, 'mid');
    const pr = b.protractor(...C, R, false), th = i.theta * PI / 180;
    s += pr.svg;
    const pts = [], iso = []; for (let d = 0; d < 360; d += 4) { const a = d * PI / 180; pts.push(pr.p(ISO * 1.5 * Math.sin(a) ** 2, a)); iso.push(pr.p(ISO, a)); }
    s += b.L(k.pathOf(iso.map(b.at), true), 'mid', { dashed: true }) + b.flat(pts, 'fig-tint') + b.L(k.pathOf(pts.map(b.at), true), 'lit', { className: 'fig-thick' });
    // the arm, then the antenna at the hub
    const y = C[1] + 5, f = G.frameOf([C[0], y, C[2]], [0, 1, 0], [Math.sin(th), 0, Math.cos(th)], [Math.cos(th), 0, -Math.sin(th)]);
    s += b.S(G.prismOf(f, [[4, -1.6], [R - 9, -1.6], [R - 9, 1.6], [4, 1.6]], 1, 2.6, b.P), { tone: 'hi' }) + b.S(G.prismOf(f, [[R - 12, -4], [R + 3, -4], [R + 3, 4], [R - 12, 4]], 1, 7, b.P), { tone: 'hi', lit: true });
    const e = pr.p(R - 4.5, th); s += b.disc([e[0], y + 7, e[2]], [0, 1, 0], 0, 2.5, 2.4, 'hi');
    s += b.disc([C[0], y, C[2]], [0, 1, 0], 0, 4, 4.6, 'mid') + b.disc([C[0], y + 4, C[2]], [0, 0, 1], -15, 15, 1.5, 'hi') + b.S(G.sphereOf([C[0], y + 4, C[2]], 2.8, b.P), { tone: 'hi' });
    s += b.source(box(6, -30, 28, 28, 3), 26, Math.log10(i.ps * 10) / 2);
    s += [[60, o.reflected / i.ps, 'fig-red'], [88, Math.max(0, o.heat) / i.ps, 'fig-grey'], [116, o.radiated / i.ps, 'fig-ink']].map(([x, q, c]) => b.gauge(x, 4, 96, [[q, c]])).join('');
    return s + b.dial(-96, 22, 14, (i.vswr - 1) / 9) + b.dial(-52, 22, 14, i.eff / 100) + b.label(-24, 24, 30);
  };
}

/* 5. Link model */
{
  const PL = box(-150, -46, 334, 100, 8), b = bench([...k.boxCorners(PL, -17, 0), [130, 0, 140], [-110, 0, 110]], { azimuth: 55 });
  FIG.dish = (i, o) => {
    const R = 46 * Math.sqrt(i.dia / 3) , xs = 0 + 112 * Math.log(i.r / 500) / Math.log(80), sat = [xs, 0, 118], hub = [-108, 0, 48];
    const v = sat.map((c, j) => c - hub[j]), D = Math.hypot(...v), a = v.map(c => c / D);
    let s = b.plate(PL) + b.cyl(-108, 0, 18, 0, 4, 'mid', { steps: 48, bevel: 0.6 }); const t = k.radialTicks(-108, 0, 17, 60, 5, 4, [1.4, 3], b.P); s += b.L(t.minor) + b.L(t.major, 'mid');
    s += b.post(-108, 0, 4, 42, 3.6) + b.slab(box(-113, -5, 10, 10, 1.6), 41, 12, 'mid') + b.dish(hub.map((c, j) => c + a[j] * 6), a, R, 'lk');
    s += b.slab(box(-6, -8, 134, 4, 1), 0, 4, 'mid') + b.slab(box(-6, 6, 134, 4, 1), 0, 4, 'mid') + b.slab(box(-6, 18, 134, 9, 1), 0, 0.8, 'lo', { bevel: 0, crease: 'none' });
    let mi = '', ma = ''; for (const d of [100, 1000, 10000]) for (let q = 1; q < 10; q++) { const r = d * q; if (r < 500 || r > 40000) continue; const x = 112 * Math.log(r / 500) / Math.log(80), g = k.lineOnTop([x, 18.2], [x, q === 1 ? 25 : 21.4], 0.8, b.P); q === 1 ? ma += g : mi += g; }
    s += b.L(mi) + b.L(ma, 'mid');
    // carriage, mast, satellite
    s += b.slab(box(xs - 10, -12, 20, 25, 2), 4, 5, 'hi', { bevel: 0.6 }) + b.D(k.corners(box(xs - 10, -12, 20, 25, 2), 3).map(([p, q]) => [p, q, 9]), 0.4) + b.post(xs, 0, 9, 109, 2.4);
    s += b.line([[xs, 13, 6], [xs, 13, 0], [xs, 18.4, 0.8]], 'lit');
    const wing = y0 => { const p = box(xs - 7, y0, 14, 26, 0.6); let w = b.slab(p, 117, 1.4, 'mid', { bevel: 0 }); for (let j = 1; j < 5; j++) w += b.L(k.lineOnTop([p.x, y0 + j * 5.2], [p.x + 14, y0 + j * 5.2], 118.4, b.P)); return w + b.L(k.lineOnTop([xs, y0], [xs, y0 + 26], 118.4, b.P)); };
    s += wing(-38) + b.disc([xs, -12, 118], [0, 1, 0], 0, 5, 1, 'mid') + b.slab(box(xs - 7, -8, 14, 16, 1.4), 109, 17, 'hi', { bevel: 0.6 }) + b.D(k.corners(box(xs - 7, -8, 14, 16, 1.4), 2.6).map(([p, q]) => [p, q, 126]), 0.35) + b.cyl(xs, 0, 1, 126, 7, 'mid', { steps: 10 }) + b.cyl(xs, 0, 2.4, 133, 1.2, 'mid', { steps: 16 }) + b.disc([xs, 8, 118], [0, 1, 0], 0, 5, 1, 'mid') + wing(12);
    // the beam at its true angle, ending on a ring round the satellite
    const half = o.hpbw / 2 * PI / 180, up = [-a[2], 0, a[0]], from = hub.map((c, j) => c + a[j] * (6 + R * 0.85 + 7)), end = q => sat.map((c, j) => c - a[j] * 12 + up[j] * q * (D - 12) * Math.tan(half));
    s += b.line([from, end(1)], 'lit') + b.line([from, end(-1)], 'lit') + b.L(G.circleOf(G.frameAlong(sat.map((c, j) => c - a[j] * 12), a), 0, (D - 12) * Math.tan(half), b.P), 'lit');
    return s + b.gauge(164, 12, 84, [[(o.prDbm + 130) / 110, 'fig-ink']]) + b.dial(-104, 34, 13, i.eta / 100) + b.label(88, 34, 30);
  };
}

/* 6. Wire on a stand. 16 units to the centimetre */
{
  const U = 16, PL = box(-112, -44, 224, 90, 8), b = bench([...k.boxCorners(PL, -17, 0), [0, 0, 148], [-60, -20, 146]], { azimuth: 60 });
  FIG.wire = (i, o) => {
    const r = i.d / 10 * U / 2, len = i.L * U, zc = 82, X = [1, 0, 0], ZA = [0, 0, 1];
    let s = b.plate(PL) + b.source(box(-104, -36, 32, 34, 3), 28, Math.log(i.f / 50) / Math.log(20));
    // upright ruler
    const rb = box(-46, -26, 18, 4, 1), yb = -22; s += b.slab(box(-52, -32, 30, 16, 2), 0, 6, 'mid') + b.slab(rb, 6, 138, 'mid');
    let mi = '', ma = ''; for (let j = 0; j <= 35; j++) { const z = 24 + j * U / 5, g = k.segment([rb.x + 18, yb, z], [rb.x + 18 - (j % 5 ? 4 : 8), yb, z], b.P); j % 5 ? mi += g : ma += g; }
    s += b.line([[rb.x + 18, yb, 6.6], [rb.x + 18, yb, 143.4]], 'mid') + b.L(mi) + b.L(ma, 'mid') + b.D([[rb.x + 4, yb, 10], [rb.x + 4, yb, 140]], 0.45);
    const base = b.slab(box(-20, -14, 40, 30, 3), 0, 6, 'mid', { bevel: 0.8 }) + b.D(k.corners(box(-20, -14, 40, 30, 3), 4).map(([x, y]) => [x, y, 6]), 0.45);
    const wireUp = (z0, z1) => b.S(G.disc(z0, z1, r, G.frameAlong([0, 0, 0], ZA), b.P), { tone: 'hi', lit: true, crease: 'lo' });
    const pins = (z0, z1, f) => { let q = ''; const n = Math.max(3, Math.round((z1 - z0) / 5)); for (let j = 0; j < n; j++) { const z = z0 + (z1 - z0) * (j + 0.5) / n, l = 34 * f(z); if (l > 0.8) q += b.disc([r, 0, z], X, 0, l, 0.7, 'mid', { crease: 'none' }) + b.disc([r + l, 0, z], X, 0, 1.6, 1.4, 'hi'); } return q; };
    if (i.type === 'loop') {
      const R = len / TAU, z = 78, pts = [], gap = 0.16;
      s += base + b.post(0, 0, 6, z - R - 6, 3) + b.slab(box(-6, -5, 12, 10, 1.6), z - R - 7, 6, 'hi');
      for (let j = 0; j <= 60; j++) { const a = PI + gap + (TAU - 2 * gap) * j / 60; pts.push([R * Math.sin(a), 0, z + R * Math.cos(a)]); }
      for (let j = 0; j < 14; j++) { const a = PI + 0.4 + (TAU - 0.8) * j / 13, d = [Math.sin(a), 0, Math.cos(a)]; const o0 = [d[0] * (R + r), 0, z + d[2] * (R + r)]; s += b.disc(o0, d, 0, 22, 0.7, 'mid', { crease: 'none' }) + b.disc(o0, d, 22, 23.6, 1.4, 'hi'); }
      const w = 2 * r * b.P.scale, dd = k.pathOf(pts.map(b.at)); s += `<path class="fig-tube-edge" style="stroke-width:${(w + 1.4).toFixed(2)}" d="${dd}"/><path class="fig-tube" style="stroke-width:${Math.max(0.6, w - 0.2).toFixed(2)}" d="${dd}"/>`;
    } else if (i.type === 'monopole') {
      const z0 = 40, h = len / 2;
      s += base + b.post(0, 0, 6, z0 - 6, 3.4) + b.cyl(0, 0, 9, z0 - 6, 6, 'mid') + b.cyl(0, 0, 42, z0, 3, 'mid', { steps: 72, bevel: 0.5 }) + b.L([14, 24, 34].map(q => k.ring(0, 0, q, z0 + 3, b.P, 56)).join(''), 'faint') + b.D(Array.from({ length: 16 }, (_, j) => [38 * Math.cos(j * PI / 8), 38 * Math.sin(j * PI / 8), z0 + 3]), 0.45);
      s += b.cyl(0, 0, r + 3, z0 + 3, 1.6, 'mid') + wireUp(z0 + 4.6, z0 + 4.6 + h) + pins(z0 + 6, z0 + 4.6 + h, z => 1 - (z - z0 - 4.6) / h);
    } else {
      s += b.slab(box(-3, -30, 6, 12, 1.4), 0, 6, 'mid') + b.post(0, -24, 0, zc - 4, 3) + b.slab(box(-3, -28, 6, 25, 1.4), zc - 3, 6, 'mid') + b.D([[0, -24, zc + 3]], 0.45);
      s += wireUp(zc - len / 2, zc - 2.4) + pins(zc - len / 2, zc - 5, z => 1 - (zc - z) / (len / 2)) + b.slab(box(-5, -5, 10, 10, 2), zc - 2.4, 4.8, 'hi') + wireUp(zc + 2.4, zc + len / 2) + pins(zc + 5, zc + len / 2, z => 1 - (z - zc) / (len / 2));
    }
    s += b.gauge(78, 8, 104, [[o.eff, 'fig-ink'], [1 - o.eff, 'fig-red']]);
    return s + b.dial(-84, 24, 13, i.f / 1000) + b.label(-56, 26, 30);
  };
}

/* 7. Dipole, coaxial mast and sleeve. 0.36 units to the millimetre */
{
  const U = 0.36, TOP = 158, PL = box(-92, -46, 190, 92, 8), b = bench([...k.boxCorners(PL, -17, 0), [0, 0, 182], [84, 0, 172], [-84, 0, 172]], { azimuth: 58 });
  FIG.balun = (i, o) => {
    const ZA = [0, 0, 1], X = [1, 0, 0], has = i.fit === 'sleeve', z0 = has ? TOP - i.mm * U : TOP, zq = TOP - o.quarter * U;
    let s = b.plate(PL) + b.source(box(-84, -38, 32, 34, 3), 28, (i.f - 250) / 400);
    const rb = box(30, -26, 16, 4, 1), yb = -22; s += b.slab(box(24, -32, 28, 16, 2), 0, 6, 'mid') + b.slab(rb, 6, TOP - 2, 'mid');
    let mi = '', ma = ''; for (let mm = 0; mm <= 400; mm += 10) { const z = TOP - mm * U; if (z < 8) break; const m = mm % 50 === 0, g = k.segment([rb.x, yb, z], [rb.x + (m ? 8 : 4), yb, z], b.P); m ? ma += g : mi += g; }
    s += b.line([[rb.x, yb, 6.6], [rb.x, yb, TOP - 2.6]], 'mid') + b.L(mi) + b.L(ma, 'mid') + b.D([[rb.x + 12, yb, 12], [rb.x + 12, yb, 156]], 0.45);
    s += b.slab(box(-18, -16, 36, 32, 3), 0, 6, 'mid', { bevel: 0.8 }) + b.D(k.corners(box(-18, -16, 36, 32, 3), 4).map(([x, y]) => [x, y, 6]), 0.45) + b.cyl(0, 0, 9, 6, 5, 'mid', { bevel: 0.5 }) + b.L(k.knurl(0, 0, 9, 6, 11, 34, b.P));
    // arms behind the mast head, cable, rings of unwanted current
    const arm = (a, tone) => b.turn([0, 0, TOP + 10], a, [[4, 3], [8, 3], [8, 2.2], [78, 2.2], [78, 3], [81, 3]], tone);
    s += b.cyl(0, 0, 3.6, 11, z0 - 11, 'mid', { crease: 'none' });
    for (let z = 20; z < z0 - 4; z += 15) { const q = 3.6 + 17 * o.leak; if (q > 3.75) s += b.S(k.cylinder(0, 0, q, z, 1.6, b.P, 32), { tone: "red", crease: 'none', className: 'fig-hot' }); }
    if (has) {
      s += b.cyl(0, 0, 10.4, z0 - 2, 5, 'hi', { bevel: 0.6, lit: true }) + b.L(k.knurl(0, 0, 10.4, z0 - 2, z0 + 3, 32, b.P)) + b.cyl(0, 0, 9, z0 + 3, TOP - z0 - 3, 'hi', { steps: 40, inner: b.L([0.33, 0.66].map(q => k.sideArc(0, 0, 9, z0 + (TOP - z0) * q, b.P, 30)).join(''), 'faint') });
      s += `<path class="fig-dark" d="${k.ring(0, 0, 7.6, TOP, b.P, 36)}"/>` + b.L(k.ring(0, 0, 7.6, TOP, b.P, 36), 'hi');
    }
    s += b.cyl(0, 0, 3.6, TOP, 5, 'mid') + arm([-1, 0, 0], 'hi') + b.slab(box(-6, -6, 12, 12, 2), TOP + 5, 10, 'hi', { bevel: 0.6 }) + b.D(k.corners(box(-6, -6, 12, 12, 2), 2.6).map(([x, y]) => [x, y, TOP + 15]), 0.4) + arm(X, 'hi');
    // pointer at a quarter wavelength
    s += b.slab(box(rb.x - 14, yb, 18, 3, 1), zq - 1, 2, 'hi', { lit: true, bevel: 0 }) + b.cyl(rb.x + 9, yb + 4, 3.2, zq - 3, 6, 'mid', { steps: 20 }) + b.L(k.knurl(rb.x + 9, yb + 4, 3.2, zq - 3, zq + 3, 20, b.P));
    return s + b.dial(66, 18, 18, o.leak / 0.3) + b.label(-70, 24, 30);
  };
}

/* 8. Pyramidal horn. 0.42 units to the millimetre */
{
  const U = 0.42, X1 = 98, Z = 66, PL = box(-146, -62, 272, 126, 8), b = bench([...k.boxCorners(PL, -17, 0), [98, 0, 112], [-100, 0, 80]], { azimuth: 48 });
  FIG.horn = (i, o) => {
    const x0 = X1 - o.RH * U, A = o.A * U, B = o.B * U, wa = 11.7, wb = 6.4, X = [1, 0, 0], xw = x0 - 34;
    let s = b.plate(PL) + b.label(-134, 40, 30) + b.dial(-122, -36, 14, (i.gain - 13) / 10);
    s += b.slab(box(-100, -9, 206, 4, 1), 0, 4, 'mid') + b.slab(box(-100, 5, 206, 4, 1), 0, 4, 'mid');
    const stand = (x, top, w) => b.slab(box(x - 6, -13, 12, 26, 2), 4, 5, 'mid', { bevel: 0.5 }) + b.D([[x, -10, 9], [x, 10, 9]], 0.45) + b.slab(box(x - 3, -7, 6, 14, 1.4), 9, top - 12, 'mid') + b.slab(box(x - 4, -w / 2, 8, w, 1.4), top - 3, 3, 'mid');
    s += stand(xw + 14, Z - wb / 2, 16);
    s += b.slab(box(xw - 12, -5, 12, 10, 1), Z - 5, 10, 'mid') + b.slab(box(xw - 2, -wa / 2 - 3, 3, wa + 6, 1), Z - wb / 2 - 3, wb + 6, 'mid') + b.cyl(xw - 6, 0, 2.6, Z + 5, 5, 'mid', { steps: 20 }) + b.cyl(xw - 6, 0, 3.4, Z + 10, 3.4, 'mid', { steps: 20 }) + b.L(k.knurl(xw - 6, 0, 3.4, Z + 10, Z + 13.4, 18, b.P));
    s += b.slab(box(xw + 1, -wa / 2, x0 - xw - 1, wa, 0.6), Z - wb / 2, wb, 'hi', { bevel: 0 });
    s += stand(X1 - Math.min(20, o.RH * U * 0.3), Z - B / 2 * (1 - Math.min(20, o.RH * U * 0.3) / (o.RH * U)) - 0.6, Math.min(A, 40));
    s += b.slab(box(x0 - 3, -wa / 2 - 3.4, 3, wa + 6.8, 1), Z - wb / 2 - 3.4, wb + 6.8, 'mid') + b.D([[x0 - 1.5, -wa / 2 - 1.4, Z + wb / 2 + 3.4], [x0 - 1.5, wa / 2 + 1.4, Z + wb / 2 + 3.4]], 0.4);
    if (Math.abs(o.gap) > 0.05) { const g = Math.max(2.2, Math.abs(o.gap) * U); s += b.S(k.slabOf(box(x0 - g / 2, -wa / 2 - 5, g, wa + 10, 1), Z - wb / 2 - 5, wb + 10, b.P, 3), { tone: 'red', className: 'fig-hot' }); }
    s += b.flare(x0, X1, Z, wa, wb, A, B, 'horn');
    return s + b.ruler(-95, 100, 40, 5 * U, 5);
  };
}

/* 9. Patch on a board. 1.25 units to the millimetre */
{
  const U = 1.25, PL = box(-126, -78, 246, 156, 8), BD = box(-98, -62, 194, 124, 2), b = bench([...k.boxCorners(PL, -17, 0), [0, 0, 30]], { azimuth: 45, pad: 14 });
  FIG.patch = (i, o) => {
    const z0 = 8, zt = z0 + 0.8 + i.d * 3 * U, L2 = o.L * U / 2, W2 = o.W * U / 2, cx = 36, cu = 0.9, inset = i.feed === 'inset', wm = o.Wm * U, wt = Math.max(0.35, o.WT * U);
    let s = b.plate(PL);
    for (const [x, y] of k.corners(BD, 12)) s += b.cyl(x, y, 5, 0, z0, 'mid');
    s += b.slab(BD, z0, 0.8, 'mid', { bevel: 0 }) + b.slab(BD, z0 + 0.8, zt - z0 - 0.8, 'mid', { steps: 3, bevel: 0.5 });
    const xe = cx - L2, notch = wm * 0.5, xi = xe + o.x0 * U, on = zt + cu;
    let holes = ''; for (const [x, y] of k.corners(BD, 5)) holes += k.ring(x, y, 2.2, zt, b.P, 16); s += b.L(holes, 'mid') + b.D(k.corners(BD, 5).map(([x, y]) => [x, y, zt]), 0.6);
    if (inset) {
      const ring = [[xe, -W2], [cx + L2, -W2], [cx + L2, W2], [xe, W2], [xe, wm / 2 + notch], [xi, wm / 2 + notch], [xi, -wm / 2 - notch], [xe, -wm / 2 - notch]];
      s += b.S(k.extrude(ring, zt, cu, b.P, { convex: false }), { tone: 'hi', lit: true }) + b.slab(box(BD.x, -wm / 2, xi - BD.x + 0.4, wm, 0), zt, cu, 'hi', { bevel: 0, lit: true });
    } else {
      const xt = xe - o.LT * U;
      s += b.slab(box(BD.x, -wm / 2, xt - BD.x, wm, 0), zt, cu, 'hi', { bevel: 0 }) + b.slab(box(xt, -wt / 2, xe - xt, wt, 0), zt, cu, 'hi', { bevel: 0, crease: 'none' }) + b.slab(box(xe, -W2, 2 * L2, 2 * W2, 0.3), zt, cu, 'hi', { bevel: 0, lit: true });
    }
    s += b.L([-0.5, 0, 0.5].map(q => k.lineOnTop([inset && q === 0 ? xi : xe, q * W2 * 1.3], [cx + L2, q * W2 * 1.3], on, b.P)).join(''), 'faint');
    // spilled field at the two radiating edges
    const w = 3 + o.dL * U * 3, n = Math.max(5, Math.round(W2 / 5)), arch = (x, dir, y) => { const p = []; for (let j = 0; j <= 10; j++) { const a = PI * j / 10; p.push([x + dir * w * (1 - Math.cos(a)) / 2, y, on + (zt - on) * j / 10 + Math.sin(a) * w * 0.75]); } return b.line(p, 'lit'); };
    for (let j = 0; j < n; j++) { const y = -W2 + 2 * W2 * (j + 0.5) / n; if (Math.abs(y) > (inset ? wm / 2 + notch : Math.max(wt, 1)) + 0.6) s += arch(xe, -1, y); s += arch(cx + L2, 1, y); }
    // edge connector, clamps, ruler
    s += b.slab(box(BD.x - 4, -9, 4, 18, 1), z0 - 1, zt - z0 + 9, 'mid') + b.D([[BD.x - 2, -6, zt + 8], [BD.x - 2, 6, zt + 8]], 0.4) + b.turn([BD.x - 4, 0, zt + 2], [-1, 0, 0], [[0, 5.4], [4, 5.4], [4, 4.4], [6, 4.4], [6, 5], [15, 5]], 'mid') + b.slab(box(BD.x, -1, 8, 2, 0.5), on, 1.4, 'hi', { bevel: 0 });
    for (const [x, y] of [[-70, 62], [70, 62]]) s += b.slab(box(x - 7, y - 5, 14, 14, 2), 0, zt, 'mid', { bevel: 0.5 }) + b.slab(box(x - 6, y - 9, 12, 17, 2), zt, 3, 'mid', { bevel: 0.5 }) + b.knob(x, y + 3, zt + 3, 3.6, 4);
    return s + b.ruler(-46, 54, 66, 2 * U, 5) + b.label(88, 63, 24);
  };
}

/* 10. Phased array */
{
  const PL = box(-132, -42, 264, 96, 8), b = bench([...k.boxCorners(PL, -17, 0), [0, -30, 126], [-100, -30, 60], [100, -30, 60]], { azimuth: 62 }), C = [0, -34, 16], R = 104;
  FIG.array = (i, o) => {
    const full = (i.N - 1) * i.d, u = Math.min(45, 224 / full), gap = i.d * u, rd = cap(gap * 0.42, 1.2, 9), rp = cap(gap * 0.2, 0.7, 2.6), x0 = -full * u / 2;
    let s = b.plate(PL) + b.slab(box(-112, -39, 224, 14, 2), 0, 6, 'mid', { bevel: 0.7 });
    const pr = b.protractor(...C, R, true); s += pr.svg;
    const pts = [], AF = t => { const h = PI * i.d * Math.sin(t) + i.phi * PI / 360, q = Math.sin(h); return Math.abs(q) < 1e-9 ? 1 : Math.min(1, Math.abs(Math.sin(i.N * h) / (i.N * q))); };
    for (let d = -90; d <= 90; d += 0.75) pts.push(pr.p(90 * AF(d * PI / 180), d * PI / 180));
    s += b.L([30, 60, 90].map(r => k.pathOf(Array.from({ length: 41 }, (_, j) => b.at(pr.p(r, (j / 40 - 0.5) * PI))))).join(''), 'faint');
    s += b.flat([pr.p(0, 0), ...pts], 'fig-tint') + b.line([pr.p(0, 0), ...pts, pr.p(0, 0)], 'lit', { className: 'fig-thick' });
    if (o.visible) { const th = o.beam * PI / 180, f = G.frameOf([C[0], C[1] + 5, C[2]], [0, 1, 0], [Math.sin(th), 0, Math.cos(th)], [Math.cos(th), 0, -Math.sin(th)]); s += b.S(G.prismOf(f, [[0, -1.4], [R - 8, -1.4], [R + 5, 0], [R - 8, 1.4]], 1, 3, b.P), { tone: 'hi' }); }
    s += b.disc([C[0], C[1] + 5, C[2]], [0, 1, 0], 0, 5, 5, 'mid') + b.disc([C[0], C[1] + 5, C[2]], [0, 1, 0], 5, 6.4, 2, 'hi');
    // the row: beam, elements, cables, phase dials
    const w = Math.max(20, full * u + 16);
    s += b.slab(box(-w / 2, -8, w, 14, 2), 0, 8, 'mid', { bevel: 0.6 }) + b.slab(box(-w / 2, 14, w, 22, 2), 0, 3, 'mid', { bevel: 0.5 });
    for (let j = 0; j < i.N; j++) { const x = x0 + j * gap; s += b.cyl(x, -1, rp * 1.8, 8, 1.6, 'mid', { steps: 18 }) + b.cyl(x, -1, rp, 9.6, 12, 'hi', { steps: 16 }) + b.S(G.sphereOf([x, -1, 23], rp * 1.5, b.P), { tone: 'hi' }); }
    for (let j = 0; j < i.N; j++) {
      const x = x0 + j * gap, a = j * i.phi * PI / 180, y = 25;
      s += b.line([[x, 6, 4], [x, 10, 0.4], [x, 14, 3], [x, y - rd, 3]], 'mid') + b.D([[x, 6, 4]], 0.9, 'hi') + b.cyl(x, y, rd, 3, 3, 'hi', { steps: 32, crease: 'lo' });
      if (rd > 3) { const t = k.radialTicks(x, y, rd - 0.4, 12, 3, 6, [0.8, 1.6], b.P); s += b.L(t.minor) + b.L(t.major, 'mid'); }
      s += b.line([[x, y, 6.1], [x + Math.sin(a) * rd * 0.8, y - Math.cos(a) * rd * 0.8, 6.1]], 'lit', { className: 'fig-thick', free: true });
    }
    return s + b.label(-16, 38, 32);
  };
}

export const drawFigure = (id, i, o, label) => k.figureSvg({ width: W, height: H, label, body: FIG[id](i, o) });
