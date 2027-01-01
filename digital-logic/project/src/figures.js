// All drawing code. The page calls Figures.draw(id, state, out, pose, text) and Figures.plot(id, state, out, text)
// and gets SVG strings back. Figures.pose(id, state, out) lists the numbers that glide when the state changes.
// The bench figures are built with the anatomy kit (project/kit, MIT licence).
const Figures = (() => {
  const W = 600, H = 390, TAU = Math.PI * 2, cache = new Map(), cams = {};
  const camera = (id, plate, top, extra = {}) => (cams[id] ??= fitProjection([...boxCorners(plate, -14, 0), ...top], W, H, { pad: 16, azimuth: 56, elevation: 32, ...extra }));
  const memo = (key, fn) => { if (!cache.has(key)) { if (cache.size > 400) cache.clear(); cache.set(key, fn()); } return cache.get(key); };
  const mix = (a, b, t) => a + (b - a) * t;

  // ---- Parts shared by every bench ----
  const kit = P => {
    const at = p => iso(p, P), S = (paths, o) => solidSvg(paths, o), L = (d, o) => lineSvg(d, o), D = (pts, o) => dotsSvg(pts.map(at), o);
    const slab = (x, y, w, d, z, h, o = {}) => S(slabOf({ x, y, w, d, r: o.r ?? 1.5 }, z, h, P, o.steps ?? 3, o.bevel ?? 0.5), { tone: 'mid', ...o });
    const round = (x, y, r, z, h, o = {}) => S(cylinder(x, y, r, z, h, P, o.steps ?? 28, o.bevel ?? 0.4), { tone: 'mid', ...o });
    const top = (x, y, z, text, size = 8, tone = 'hi', anchor = 'middle') => faceTextSvg(topMatrix([x, y], z, P, 'x'), String(text), { size, tone, anchor });
    const side = (x, y, z, text, size = 7, tone = 'hi', anchor = 'middle') => faceTextSvg(sideMatrix([x, y], z, P, 'left'), String(text), { size, tone, anchor });
    const screw = (x, y, z = 0) => L(ring(x, y, 1.7, z, P, 14), { tone: 'lo' }) + D([[x, y, z]], { size: 0.5 });
    const poly = (pts, cls = 'bn-face') => `<path class="${cls}" d="${pathOf(pts.map(at), true)}"/>`;
    const base = plate => memo(P.id + 'base', () => {
      const near = (a, b) => depthOf([...a, 0], P) - depthOf([...b, 0], P), out = [`<path class="iso-halo" d="${haloOf(plate, -14, 10, P)}"/>`];
      for (const [x, y] of corners(plate, 18).sort(near)) out.push(round(x, y, 7, -14, 1.6, { tone: 'lo' }), round(x, y, 5.4, -12.4, 3, {}));
      out.push(S(slabOf(plate, -10, 10, P, 6, 1.4), { tone: 'mid', inner: L(sideSeam(plate, -7, P, 6), { tone: 'faint' }) }));
      out.push(L(planOutline(insetPlan(plate, 4), 0, P), { tone: 'lo' }));
      for (const [x, y] of corners(plate, 9)) out.push(screw(x, y));
      return out.join('');
    });
    /** Socket and dome. v: 0, 1, 'X' (conflict) or 'Z' (floating). */
    const lamp = (x, y, z, v, r = 6, name) => `<g class="bn-lamp" data-v="${v}">` + round(x, y, r + 2, z, 2.4, { tone: 'mid' }) + L(knurl(x, y, r + 2, z + 0.4, z + 2, 26, P), { tone: 'faint' }) + round(x, y, r, z + 2.4, r * 0.75, { tone: 'hi', bevel: 0.8, className: 'bn-dome' }) + (name === undefined ? '' : top(x, y + r * 0.42, z + 2.4 + r * 0.75, name, r * 1.25, 'hi')) + '</g>';
    /** A key that stands up when its bit is 1. h runs 0 to 1. */
    const key = (x, y, z, h, text, w = 9, o = {}) => {
      const up = 2 + 7 * h;
      return `<g class="bn-key" data-v="${h > 0.5 ? 1 : 0}">` + slab(x - w / 2 - 1.2, y - w / 2 - 1.2, w + 2.4, w + 2.4, z, 1.4, { tone: 'lo', bevel: 0 }) + slab(x - w / 2, y - w / 2, w, w, z + 1.4, up, { tone: 'hi', className: 'bn-cap', lit: o.lit }) + top(x, y + w * 0.28, z + 1.4 + up, text ?? (h > 0.5 ? 1 : 0), o.size ?? w) + '</g>';
    };
    const wire = (pts, v) => `<g class="bn-wire" data-v="${v}">` + wireSvg(at(pts[0]), at(pts.at(-1)), { via: pts.slice(1, -1).map(at), tone: v === 1 ? 'hi' : 'lo', size: 1.5 }) + '</g>';
    /** A box between two points that share x (axis 'y') or share y (axis 'x'); w is its width, t its thickness. */
    const beam = (a, b, w, t, axis, cls = '') => {
      const o = axis === 'x' ? [0, w / 2, 0] : [w / 2, 0, 0], add = (p, s, z) => [p[0] + s * o[0], p[1] + s * o[1], p[2] + z];
      const topF = [add(a, -1, t), add(b, -1, t), add(b, 1, t), add(a, 1, t)], near = [add(a, 1, 0), add(b, 1, 0), add(b, 1, t), add(a, 1, t)];
      const e = b, end = [add(e, -1, 0), add(e, 1, 0), add(e, 1, t), add(e, -1, t)];
      return `<g class="bn-beam ${cls}">` + poly(end, 'bn-face s1') + poly(near, 'bn-face s2') + poly(topF, 'bn-face s3') + '</g>';
    };
    const arrow = (a, b, z, tone = 'lo', bend = 0) => { // groove with a head, on a top face
      const mx = (a[0] + b[0]) / 2 + (b[1] - a[1]) * bend, my = (a[1] + b[1]) / 2 - (b[0] - a[0]) * bend, pts = [];
      for (let i = 0; i <= 12; i++) { const t = i / 12, u = 1 - t; pts.push([u * u * a[0] + 2 * u * t * mx + t * t * b[0], u * u * a[1] + 2 * u * t * my + t * t * b[1]]); }
      const [px, py] = pts[10], dx = b[0] - px, dy = b[1] - py, l = Math.hypot(dx, dy) || 1, ux = dx / l, uy = dy / l;
      return L(onTop(pts, z, P), { tone }) + `<path class="bn-head" data-tone="${tone}" d="${onTop([[b[0], b[1]], [b[0] - 6 * ux + 2.6 * uy, b[1] - 6 * uy - 2.6 * ux], [b[0] - 6 * ux - 2.6 * uy, b[1] - 6 * uy + 2.6 * ux]], z, P, true)}"/>`;
    };
    const ruler = (x, y, w, z, step, every, d = 9) => { const t = topTicks(x + 4, x + w - 4, step, every, y + 0.8, z + 0.8, [2, 4], P); return slab(x, y, w, d, z, 0.8, { tone: 'lo', crease: 'none', bevel: 0, r: 1 }) + L(t.minor, { tone: 'lo' }) + L(t.major, { tone: 'mid' }); };
    const plateTag = (x, y, w, text, size = 7) => slab(x, y, w, size + 4, 0, 0.8, { tone: 'lo', crease: 'none', bevel: 0 }) + D([[x + 2.4, y + size / 2 + 2, 0.8], [x + w - 2.4, y + size / 2 + 2, 0.8]], { size: 0.45 }) + top(x + w / 2, y + size * 0.36 + size / 2 + 2, 0.8, text, size);
    return { P, at, S, L, D, slab, round, top, side, screw, poly, base, lamp, key, wire, beam, arrow, ruler, plateTag };
  };
  const bench = (id, plate, tops, extra) => { const P = camera(id, plate, tops, extra); P.id = id; return kit(P); };
  const sorted = (P, items) => items.map(([p, svg]) => [depthOf(p, P), svg]).sort((a, b) => a[0] - b[0]).map(x => x[1]).join('');
  const hit = (name, svg) => `<g class="bn-hit" data-toggle="${name}">${svg}</g>`;
  const frame = (label, body) => figureSvg({ width: W, height: H, label, body });

  const poses = {}, draws = {}, plots = {};

  // ---- 1. Code wheel: every bit pattern is a stop on the dial, adding turns the arm ----
  const wheel = o => { // angle of code c; 0 at the back, the overflow gate at the front
    const N = 2 ** o.n, step = TAU / N; return { N, step, of: c => c * step };
  };
  poses.adder = (s, o) => {
    if (!o.valid) return { a: 0, r: 0, up: 0 };
    const w = wheel(s), a = w.of(o.a), turn = s.B >= 0 ? (o.code - o.a + w.N) % w.N : -((o.a - o.code + w.N) % w.N);
    return { a, r: a + turn * w.step, up: 1 };
  };
  draws.adder = (s, o, p, t) => {
    const plate = { x: -128, y: -78, w: 256, d: 156, r: 8 }, K = bench('adder', plate, [[-50, -78, 24]]), { P } = K, cx = -56, cy = 0, R = 62, z = 7;
    const w = wheel(s), xy = (th, r) => [cx + r * Math.sin(th), cy - r * Math.cos(th)], out = [K.base(plate)];
    out.push(memo(`adder${s.n}${s.system}`, () => {
      const r = [K.round(cx, cy, R + 4, 0, 2, { tone: 'lo', steps: 64 }), K.round(cx, cy, R, 2, z - 2, { steps: 72, bevel: 0.8 }), K.L(knurl(cx, cy, R, 2, z - 0.4, 90, P), { tone: 'faint' })];
      const count = Math.min(w.N, 64), k = radialTicks(cx, cy, R - 1.5, count, count / 8, z, [2.4, 3.4], P);
      r.push(K.L(k.minor, { tone: 'lo' }), K.L(k.major, { tone: 'mid' }), K.L(ring(cx, cy, R - 1.5, z, P, 72), { tone: 'faint' }), K.L(ring(cx, cy, R - 30, z, P, 56), { tone: 'faint' }));
      for (let i = 0; i < 8; i++) { const c = i * w.N / 8, v = decodeSigned(c, s.n, s.system), [x, y] = xy(w.of(c), R - 13); r.push(K.top(x, y + 3, z, v, 11, i === 4 || i === 0 ? 'hi' : 'mid')); }
      return r.join('');
    }));
    const arm = (th, len, wd, zz, h, o2) => { const u = [Math.sin(th), -Math.cos(th)], v = [-u[1], u[0]], q = (a, b) => [cx + a * u[0] + b * v[0], cy + a * u[1] + b * v[1]]; return K.S(extrude([q(-9, -wd), q(len - 5, -wd), q(len, 0), q(len - 5, wd), q(-9, wd)], zz, h, P), o2); };
    if (o.valid) {
      const pts = []; for (let i = 0; i <= 40; i++) pts.push(xy(mix(p.a, p.r, i / 40), R - 30));
      out.push(`<path class="bn-travel" data-bad="${o.overflow ? 1 : 0}" d="${onTop(pts, z + 0.3, P)}"/>`);
    }
    // the gate stands between the largest and the smallest number
    const g = Math.PI - w.step / 2, [gx, gy] = xy(g, R + 6);
    if (o.valid) out.push(arm(p.a, R - 31, 1.6, z, 1.6, { tone: 'mid' }), arm(p.r, R - 21, 2.6, z + 1.6, 2, { tone: 'hi', lit: true }), K.round(cx, cy, 6, z, 5, {}), K.L(knurl(cx, cy, 6, z + 0.5, z + 4.5, 26, P), { tone: 'lo' }), K.L(lineOnTop([cx - 3.4, cy], [cx + 3.4, cy], z + 5, P), { tone: 'mid', free: true }));
    out.push(`<g class="bn-gate" data-bad="${o.valid && o.overflow ? 1 : 0}">` + K.slab(gx - 5, gy - 1, 10, 7, 0, 7, { tone: 'hi', className: 'bn-cap' }) + K.D([[gx - 3, gy + 2.5, 7], [gx + 3, gy + 2.5, 7]], { size: 0.45 }) + '</g>');
    const items = [], rows = [['A', o.a, -52], ['B', o.b, -20], ['S', o.code, 12]], pitch = 11.4;
    out.push(memo('adderbank', () => K.slab(14, -68, 108, 100, 0, 2, { tone: 'lo', r: 3 }) + K.L(planOutline({ x: 16, y: -66, w: 104, d: 96, r: 2 }, 2, P), { tone: 'faint' })));
    for (const [name, code, y] of rows) {
      items.push([[22, y, 0], K.top(21, y + 4, 2, name, 13)]);
      for (let i = 0; i < s.n; i++) { const v = o.valid ? bit(code, s.n - 1 - i) : 0, x = 34 + i * pitch, k = K.key(x, y, 2, v * p.up, o.valid ? v : '', 9); items.push([[x, y, 0], name === 'S' || !o.valid ? k : hit(`${name}#${s.n - 1 - i}`, k)]); }
    }
    out.push(sorted(P, items), K.lamp(34, 54, 0, o.valid && o.overflow ? 'X' : 0, 7), K.plateTag(46, 48, 66, t.overflow, 10));
    return frame(t.label, out.join(''));
  };

  // ---- 2. Rotameter: a float in a glass tube passes five sensor collars ----
  const Z0 = 16, PER = 1.85;
  poses.flow = s => ({ q: s.flow });
  draws.flow = (s, o, p, t) => {
    const plate = { x: -118, y: -62, w: 236, d: 124, r: 8 }, K = bench('flow', plate, [[-60, 0, 152]], { azimuth: 52, elevation: 26 }), { P } = K, x = -62, y = 0, out = [K.base(plate)];
    const names = 'ABCDE', zc = i => Z0 + (i + 1) * 10 * PER;
    out.push(memo('flowback', () => {
      const r = [K.slab(-78, -34, 32, 12, 0, 4, {}), K.slab(-68, -31, 12, 6, 4, 138, { tone: 'mid', inner: '' })];
      for (let i = 0; i <= 12; i++) r.push(K.L(segment([-68, -25, Z0 + i * 5 * PER], [i % 2 ? -65.5 : -63.8, -25, Z0 + i * 5 * PER], P), { tone: i % 2 ? 'lo' : 'mid' }));
      r.push(K.round(x, y, 17, 0, 3, { steps: 40 }), K.round(x, y, 12, 3, Z0 - 7, {}), K.round(x, y, 15, Z0 - 4, 4, { steps: 36 }));
      for (let i = 0; i < 8; i++) { const a = i * TAU / 8 + 0.2; r.push(K.D([[x + 14.4 * Math.cos(a), y + 14.4 * Math.sin(a), 3]], { size: 0.55 })); }
      return r.join('');
    }));
    const fz = Z0 + p.q * PER;
    out.push(`<path class="bn-water" d="${cylinder(x, y, 9.4, Z0, 126, P, 30).fill}"/>`);
    out.push('<g class="bn-float">' + K.round(x, y, 3, Math.max(Z0, fz - 9), Math.min(9, fz - Z0) + 0.1, { tone: 'hi' }) + K.round(x, y, 8, fz, 6, { tone: 'hi', lit: true }) + K.L(sideArc(x, y, 8, fz + 3, P), { tone: 'mid' }) + '</g>');
    out.push(`<path class="bn-glass" d="${cylinder(x, y, 10.6, Z0, 126, P, 30).outline}"/>`);
    out.push(K.round(x, y, 15, Z0 + 126, 4, { steps: 36 }), K.round(x, y, 12, Z0 + 130, 7, {}), K.L(sideArc(x, y, 12, Z0 + 133, P), { tone: 'faint' }));
    for (let i = 0; i < 5; i++) {
      const v = o.bits[i], bad = { B0: 1, C0: 2, E1: 4 }[s.fault] === i;
      out.push(`<g class="bn-collar"${bad ? ' data-bad="1"' : ''}>` + `<path class="bn-band" d="${sideArc(x, y, 12, zc(i), P, 30)}"/><path class="bn-band" d="${sideArc(x, y, 12, zc(i) - 5, P, 30)}"/>` + K.slab(x + 10, y - 6, 26, 12, zc(i) - 11, 11, { tone: 'hi', className: 'bn-cap' }) + K.lamp(x + 28, y, zc(i), v, 4) + K.side(x + 23, y + 6, zc(i) - 9, names[i], 10) + '</g>');
    }
    const bx = 16, items = [];
    out.push(memo('flowbox', () => K.slab(bx, -46, 92, 92, 0, 12, { r: 4, steps: 5, bevel: 1 }) + K.L(planOutline({ x: bx + 4, y: -42, w: 84, d: 84, r: 2 }, 12, P), { tone: 'faint' }) + corners({ x: bx, y: -46, w: 92, d: 92 }, 7).map(c => K.screw(...c, 12)).join('')));
    for (let i = 0; i < 5; i++) { const yy = -30 + i * 15; out.push(K.wire([[x + 36, y, zc(i) - 3], [bx - 14 + 2 * i, y, zc(i) - 3], [bx - 14 + 2 * i, yy, 12 + 6], [bx + 12, yy, 16]], o.bits[i])); }
    for (let i = 0; i < 5; i++) { const yy = -30 + i * 15; items.push([[bx + 14, yy, 12], K.lamp(bx + 14, yy, 12, o.bits[i], 4) + K.top(bx + 27, yy + 3, 12, names[i], 11)]); }
    items.push([[bx + 64, -20, 12], K.lamp(bx + 64, -18, 12, o.Yshort, 11, 'Y')], [[bx + 64, 20, 12], K.lamp(bx + 64, 20, 12, o.Zshort, 11, 'Z')]);
    out.push(sorted(P, items));
    return frame(t.label, out.join(''));
  };

  // ---- 3. Key tray in Karnaugh-map order ----
  const GRAY = [0, 1, 3, 2];
  const pieces = term => { // each loop as rectangles of map columns and rows; loops that wrap give two or four
    const cols = [0, 1, 2, 3].filter(c => [0, 1, 2, 3].some(r => covers(term, GRAY[c] * 4 + GRAY[r]))), rows = [0, 1, 2, 3].filter(r => cols.some(c => covers(term, GRAY[c] * 4 + GRAY[r])));
    const runs = a => { const out = []; for (const i of a) { const l = out.at(-1); if (l && l[1] === i - 1) l[1] = i; else out.push([i, i]); } return out; };
    const C = runs(cols), R = runs(rows);
    return C.flatMap(c => R.map(r => ({ c, r, wrapC: C.length > 1, wrapR: R.length > 1 })));
  };
  poses.kmap = (s, o) => ({ h: Array.from({ length: 16 }, (_, m) => (o.minterms.includes(m) ? 1 : 0)) });
  draws.kmap = (s, o, p, t) => {
    const plate = { x: -110, y: -96, w: 220, d: 194, r: 8 }, K = bench('kmap', plate, [[-60, -60, 20]], { azimuth: 52, elevation: 40 }), { P } = K, q = 30, x0 = -68, y0 = -44, out = [K.base(plate)];
    out.push(memo('kmaptray', () => {
      const r = [K.slab(x0 - 19, y0 - 19, 4 * q + 8, 4 * q + 8, 0, 3, { tone: 'lo', r: 3 })];
      ['00', '01', '11', '10'].forEach((c, i) => { r.push(K.top(x0 + i * q, y0 - 27, 0, c, 12, 'mid'), K.top(x0 - 28, y0 + i * q + 3, 0, c, 12, 'mid')); });
      r.push(K.top(x0 + 1.5 * q, y0 - 40, 0, 'C₁C₂', 12), K.top(x0 - 28, y0 - 20, 0, 'X₁X₂', 12));
      return r.join('');
    }));
    const items = [];
    for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) { const m = GRAY[c] * 4 + GRAY[r], x = x0 + c * q, y = y0 + r * q; items.push([[x, y, 0], `<g class="bn-cell"${m === o.now ? ' data-now="1"' : ''}>` + K.key(x, y, 3, p.h[m], undefined, 20, { size: 13, lit: m === o.now }) + '</g>']); }
    out.push(sorted(P, items));
    // the loops of terms that are 1 for the present inputs, as bright frames lying on the raised keys
    o.terms.forEach((term, i) => { if (!o.active[i]) return; for (const { c, r } of pieces(term)) { const f = 1.5 + i * 0.9; out.push(`<path class="bn-loop" d="${planOutline({ x: x0 + c[0] * q - 14 + f, y: y0 + r[0] * q - 14 + f, w: (c[1] - c[0]) * q + 28 - 2 * f, d: (r[1] - r[0]) * q + 28 - 2 * f, r: 6 }, 13.4, P)}"/>`); } });
    // term blocks feed the OR block
    const n = o.terms.length, tx = 66, tail = [];
    for (let i = 0; i < n; i++) { const y = -70 + i * 15, v = o.active[i]; tail.push([[tx, y, 0], K.slab(tx - 7, y - 5.5, 14, 11, 0, 4, { tone: 'mid' }) + K.lamp(tx, y, 4, v, 3)]); }
    out.push(sorted(P, tail));
    out.push(K.slab(86, -76, 14, 128, 0, 6, { tone: 'mid', r: 3 }), K.top(93, -10, 6, t.or, 11));
    for (let i = 0; i < n; i++) out.push(K.wire([[tx + 7, -70 + i * 15, 2], [86, -70 + i * 15, 2]], o.active[i]));
    out.push(K.lamp(93, 40, 6, o.Z, 8, 'Z'));
    const sw = [['C1', s.C1, -52], ['C2', s.C2, -28], ['X1', s.X1, 4], ['X2', s.X2, 28]];
    // four input keys along the front edge
    for (const [name, v, x] of sw) out.push(hit(name, K.key(x, 74, 0, v, undefined, 11)), K.top(x, 92, 0, name.replace('1', '₁').replace('2', '₂'), 12));
    return frame(t.label, out.join(''));
  };

  // ---- 4. Gate modules plugged into a board, one column per level ----
  const LAY = { sop: { 2: -34, 1: 66 }, pos: { 2: -34, 1: 66 }, three: { 3: -84, 2: 0, 1: 80 } }, JP = 11;
  poses.levels = () => ({ on: 1 });
  draws.levels = (s, o, p, t) => {
    const plate = { x: -134, y: -94, w: 268, d: 188, r: 8 }, K = bench('levels', plate, [[-134, -94, 14]], { azimuth: 54, elevation: 38 }), { P } = K, lay = LAY[s.form], out = [K.base(plate)];
    const pos = o.net.map(g => ({ x: lay[g.level], d: g.inputs.length * JP + 4 }));
    for (const level of Object.keys(lay)) { const col = pos.filter((q, i) => o.net[i].level === +level), gap = s.form === 'three' ? 34 : 6; let y = -(col.reduce((a, q) => a + q.d, 0) + gap * (col.length - 1)) / 2; for (const q of col) { q.y = y + q.d / 2; y += q.d + gap; } }
    const jack = (i, k) => { const g = o.net[i]; return [pos[i].x - 20, pos[i].y - ((g.inputs.length - 1) / 2 - k) * JP]; };
    out.push(memo('levelsgrid', () => { let r = ''; for (const x of [-118, 116]) r += K.L(lineOnTop([x, -90], [x, 90], 0, P), { tone: 'faint' }); return r; }));
    const items = [], wires = [];
    o.net.forEach((g, i) => {
      const { x, y, d } = pos[i];
      let m = K.slab(x - 16, y - d / 2, 34, d, 0, 9, { r: 2.5, steps: 4, bevel: 0.8, inner: K.L(sideSeam({ x: x - 16, y: y - d / 2, w: 34, d, r: 2.5 }, 3, P, 4), { tone: 'faint' }) }) + K.top(x - 2, y + 3, 9, g.kind, 10.5) + K.lamp(x + 13, y - d / 2 + 5.5, 9, o.out[i], 2.6);
      g.inputs.forEach((inp, k) => { const [jx, jy] = jack(i, k), v = o.ins[i][k]; m += `<g class="bn-jack" data-v="${v}">` + K.round(jx, jy, 2.8, 0, 3, { tone: 'hi', className: 'bn-cap', steps: 16 }) + '</g>'; if (typeof inp === 'string') m += K.top(jx - 7, jy + 3, 0, inp.replace("'", '′'), 13, v ? 'hi' : 'mid', 'end'); else wires.push(K.wire([[pos[inp].x + 18, pos[inp].y, 4], [(pos[inp].x + 18 + jx) / 2, pos[inp].y, 1], [(pos[inp].x + 18 + jx) / 2, jy, 1], [jx - 2.8, jy, 1.4]], v)); });
      items.push([[x, y, 0], m]);
    });
    out.push(wires.join(''), sorted(P, items));
    const last = pos.at(-1);
    out.push(K.wire([[last.x + 18, last.y, 4], [last.x + 25, last.y, 2], [last.x + 25, last.y + 34, 1], [last.x + 20, last.y + 40, 2]], o.f), K.lamp(last.x + 12, last.y + 46, 0, o.f, 9, 'f'));
    return frame(t.label, out.join(''));
  };

  // ---- 5. Two signal tracks: the length of each block is its delay ----
  const NS = 9;
  poses.hazard = (s, o) => ({ E: valueAt(o.waves.E, s.t), F: valueAt(o.waves.F, s.t), H: s.fix ? valueAt(o.waves.H, s.t) : 0, G: valueAt(o.waves.G, s.t), t: s.t });
  draws.hazard = (s, o, p, t) => {
    const plate = { x: -136, y: -74, w: 272, d: 148, r: 8 }, K = bench('hazard', plate, [[90, -20, 46]], { azimuth: 60, elevation: 34 }), { P } = K, x0 = -108, out = [K.base(plate)];
    const vC = valueAt(o.waves.C, s.t), vCn = valueAt(o.waves.Cn, s.t), lens = [s.tGate * NS, s.tInv * NS + s.tGate * NS];
    const run = Math.max(0, p.t - 2) * NS, dead = (path) => (path === 0 ? !s.B : s.A || !s.D);
    const track = (y, blocks, len, path) => {
      let r = K.slab(x0 - 4, y - 7, 126, 14, 0, 2.2, { tone: 'lo' }) + K.L(lineOnTop([x0 - 4, y - 3], [x0 + 122, y - 3], 2.2, P), { tone: 'lo' }) + K.L(lineOnTop([x0 - 4, y + 3], [x0 + 122, y + 3], 2.2, P), { tone: 'lo' });
      let x = x0; for (const [name, l] of blocks) { if (l > 0.5) r += K.slab(x, y - 10, l - 0.8, 20, 2.2, 6, { r: 1, tone: 'mid', bevel: 0.6 }) + (l > 14 ? K.top(x + l / 2, y + 3, 8.2, name, Math.min(11, l * 0.42)) : ''); x += l; }
      const cx = x0 + Math.min(run, 122 - 4), arrived = run >= len;
      if (run > 0) r += `<g class="bn-runner">` + K.round(cx, y, 4, arrived ? 2.2 : 8.2, 5, { tone: 'hi', lit: true }) + K.L(ring(cx, y, 2.2, arrived ? 7.2 : 13.2, P, 14), { tone: 'lo' }) + '</g>';
      return `<g${dead(path) ? ' class="bn-off"' : ''}>${r}</g>`;
    };
    out.push(track(-42, [[t.and, lens[0]]], lens[0], 0), K.wire([[x0 + 122, -42, 1.4], [30, -42, 1.4]], valueAt(o.waves.E, s.t)));
    out.push(track(-6, [[t.not, s.tInv * NS], [t.and, lens[0]]], lens[1], 1), K.wire([[x0 + 122, -6, 1.4], [30, -6, 1.4]], valueAt(o.waves.F, s.t)));
    if (s.fix) out.push(K.slab(-60, 20, lens[0], 18, 0, 8, { bevel: 0.6 }), lens[0] > 14 ? K.top(-60 + lens[0] / 2, 32, 8, t.and, Math.min(11, lens[0] * 0.42)) : '', K.wire([[-60 + lens[0], 29, 1.4], [30, 29, 1.4]], valueAt(o.waves.H, s.t)));
    out.push(K.slab(28, -58, 34, 104, 0, 5, { r: 3, steps: 4, bevel: 0.8 }), K.L(planOutline({ x: 31, y: -55, w: 28, d: 98, r: 2 }, 5, P), { tone: 'faint' }));
    for (const [name, y, v] of [['E', -42, p.E], ['F', -6, p.F], ...(s.fix ? [['H', 29, p.H]] : [])]) out.push(K.key(40, y, 5, v, name, 11), '');
    out.push(K.top(46, 14, 5, t.or, 11));
    out.push(K.wire([[62, -6, 2], [82, -6, 1.4]], valueAt(o.waves.G, s.t)), K.round(98, -6, 13, 0, 4, { steps: 40 }), K.round(98, -6, 3, 4, 8 + 20 * p.G, {}), K.lamp(98, -6, 12 + 20 * p.G, valueAt(o.waves.G, s.t), 9, 'G'));
    out.push(K.ruler(x0 - 4, 50, 188, 0, NS, 5));
    for (const n of [0, 5, 10, 15, 20]) out.push(K.top(x0 + n * NS, 69, 0, n, 10.5, 'mid'));
    out.push(K.top(x0 + 20 * NS + 14, 69, 0, 'ns', 10.5, 'mid', 'start'), `<path class="bn-travel" d="${onTop([[x0 + p.t * NS, 50], [x0 + p.t * NS, 59]], 0.9, P)}"/>`);
    for (const [name, v, x] of [['A', s.A, 84], ['B', s.B, 100], ['D', s.D, 116]]) out.push(hit(name, K.key(x, 36, 0, v, undefined, 10)), K.top(x, 56, 0, name, 11));
    return frame(t.label, out.join(''));
  };

  // ---- 6. Four knife switches on one copper bar ----
  poses.bus = (s, o) => ({ y: o.y.slice() });
  draws.bus = (s, o, p, t) => {
    const plate = { x: -128, y: -80, w: 256, d: 160, r: 8 }, K = bench('bus', plate, [[-60, -40, 54]], { azimuth: 56, elevation: 32 }), { P } = K, xs = [-78, -36, 6, 48], out = [K.base(plate)];
    for (const x of [-100, 86]) out.push(K.round(x, 14, 6, 0, 2, {}), K.round(x, 14, 4, 2, 11, {}), K.L([4, 7, 10].map(z => sideArc(x, 14, 4, z, P)).join(''), { tone: 'lo' }));
    xs.forEach((x, i) => {
      const v = s.I[i], th = (1 - p.y[i]) * 0.95, len = 52, hy = -34, hz = 14, tip = [x, hy + len * Math.cos(th), hz + len * Math.sin(th)];
      out.push(hit(`I#${i}`, K.key(x, -62, 0, v, `I${'₀₁₂₃'[i]}`, 15, { size: 11 })));
      out.push(K.wire([[x, -54, 2], [x, -44, 2]], v), K.slab(x - 8, -44, 16, 16, 0, 5, {}), K.slab(x - 6, -39, 3, 8, 5, 12, { tone: 'mid', bevel: 0.2 }));
      out.push(`<g data-v="${o.y[i] ? v : 'off'}" class="bn-blade-g">` + K.beam([x, hy, hz], tip, 5, 2.6, 'y', 'bn-blade') + '</g>', K.slab(x + 3, -39, 3, 8, 5, 12, { tone: 'hi', bevel: 0.2 }), K.D([[x + 4.5, -35, 17]], { size: 0.5 }));
    });
    out.push(`<g class="bn-bus" data-v="${o.bus}">` + K.slab(-108, 10, 204, 8, 11, 3, { tone: 'hi', className: 'bn-cap' }) + '</g>');
    xs.forEach((x, i) => { if (p.y[i] > 0.6) out.push(K.slab(x - 3.4, 10.6, 6.8, 6.8, 14, 3.4, { tone: 'hi', bevel: 0.3 })); });
    out.push(K.lamp(110, -20, 0, o.bus, 10, o.bus), K.wire([[96, 14, 12], [110, 14, 1.4], [110, -8, 2]], o.bus === 1 ? 1 : 0));
    // decoder along the front
    out.push(K.slab(-60, 36, 126, 24, 0, 9, { r: 3, steps: 4, bevel: 0.8 }), K.top(4, 53, 9, t.decoder, 12));
    xs.forEach((x, i) => { out.push(K.wire([[x + 14 > 62 ? 60 : x + 14 < -56 ? -54 : x + 14, 36, 5], [x + 14, 24, 1.4]], o.y[i]), K.lamp(x + 14, 24, 0, o.y[i], 3.4)); });
    for (const [name, v, x] of [['A', s.A, -108], ['B', s.B, -86]]) out.push(hit(name, K.key(x, 48, 0, v, undefined, 12)), K.top(x, 70, 0, name, 13));
    out.push(K.wire([[-78, 48, 2], [-60, 48, 3]], s.B), K.wire([[-108, 40, 1.4], [-108, 38, 1.4], [-60, 38, 3]], s.A));
    return frame(t.label, out.join(''));
  };

  // ---- 7. Rocker: the two outputs of a latch on one beam ----
  poses.latch = (s, o) => ({ P: valueAt(o.waves.P, s.t), Q: valueAt(o.waves.Q, s.t), S: valueAt(o.waves.S, s.t), R: valueAt(o.waves.R, s.t) });
  draws.latch = (s, o, p, t) => {
    const plate = { x: -124, y: -66, w: 248, d: 132, r: 8 }, K = bench('latch', plate, [[-84, 0, 74], [84, 0, 74]], { azimuth: 58, elevation: 28 }), { P } = K, out = [K.base(plate)];
    const mid = 34 + 8 * (p.P + p.Q - 1), tilt = (p.Q - p.P) * 11, zAt = x => mid + tilt * x / 74, V = n => valueAt(o.waves[n], s.t);
    out.push(K.slab(-34, -22, 68, 44, 0, 5, { r: 4, steps: 5, bevel: 0.8 }), corners({ x: -34, y: -22, w: 68, d: 44 }, 6).map(c => K.screw(...c, 5)).join(''), K.slab(-7, -14, 14, 6, 5, 36, { tone: 'mid' }), K.round(0, 0, 4, 5, Math.max(2, mid - 5), {}));
    for (const x of [-74, 74]) out.push(K.round(x, 0, 11, 0, 3, { steps: 36 }), K.round(x, 0, 2.6, 3, Math.max(1, zAt(x) - 3), { tone: 'mid' }));
    out.push(K.beam([-80, 0, zAt(-80)], [80, 0, zAt(80)], 12, 4, 'x', 'bn-rocker'));
    out.push(K.lamp(-66, 0, zAt(-66) + 4, V('P'), 9, 'P'), K.lamp(66, 0, zAt(66) + 4, V('Q'), 9, 'Q'));
    out.push(K.slab(-7, 8, 14, 6, 5, 36, { tone: 'mid' }), K.D([[0, 14, 36]], { size: 0.9, tone: 'hi' }), K.L(sideRing([0, 14, 36], 3, 'y', P), { tone: 'hi' }));
    const btn = (x, n, v) => { const h = 9 - 6 * v; return `<g class="bn-key" data-v="${V(n)}">` + K.round(x, 42, 13, 0, 4, { steps: 40 }) + K.L(knurl(x, 42, 13, 0.6, 3.4, 40, P), { tone: 'faint' }) + K.round(x, 42, 9.4, 4, h, { tone: 'hi', className: 'bn-cap', steps: 36, bevel: 0.8 }) + K.top(x, 46.4, 4 + h, n, 12) + '</g>'; };
    out.push(K.wire([[-66, 30, 1.4], [-66, 11, 1.4]], V('S')), K.wire([[66, 30, 1.4], [66, 11, 1.4]], V('R')), btn(-66, 'S', p.S), btn(66, 'R', p.R));
    out.push(K.plateTag(-30, 40, 60, `${s.t} ns`, 11));
    return frame(t.label, out.join(''));
  };

  // ---- 8. Accumulator: the stored number is a carriage on a rail ----
  poses.accum = (s, o) => ({ X: o.X, x: bitsOf(o.X, 6), y: bitsOf(s.Y, 6) });
  draws.accum = (s, o, p, t) => {
    const plate = { x: -134, y: -78, w: 268, d: 156, r: 8 }, K = bench('accum', plate, [[-134, -78, 16]], { azimuth: 58, elevation: 36 }), { P } = K, out = [K.base(plate)], u = 3.7, rx = -116, items = [];
    out.push(memo('accbank', () => K.slab(-124, -70, 124, 78, 0, 2, { tone: 'lo', r: 3 }) + K.L(planOutline({ x: -122, y: -68, w: 120, d: 74, r: 2 }, 2, P), { tone: 'faint' })));
    const sum = bitsOf(o.sum, 6);
    for (const [name, vals, y, tap] of [['Y', p.y, -54, 1], ['S', sum, -30, 0], ['X', p.x, -6, 0]]) {
      items.push([[-112, y, 0], K.top(-112, y + 4, 2, name, 13)]);
      vals.forEach((v, i) => { const x = -92 + i * 16, k = K.key(x, y, 2, v, undefined, 11); items.push([[x, y, 0], tap ? hit(`Y#${5 - i}`, k) : k]); });
    }
    out.push(sorted(P, items));
    // five clock edges, each with its Ad key
    s.Ad.forEach((v, i) => { const x = 22 + i * 22; out.push(hit(`Ad#${i}`, K.key(x, -46, 0, v, undefined, 12)), K.round(x, -20, 5, 0, i === s.edge - 1 ? 7 : 3, { tone: 'hi', lit: i === s.edge - 1 }), K.top(x, 1, 0, i + 1, 12, i === s.edge - 1 ? 'hi' : 'mid')); if (s.clear === i + 1) out.push(`<g class="bn-gate" data-bad="1">` + K.slab(x - 13, -52, 3, 38, 0, 6, { tone: 'hi', className: 'bn-cap', bevel: 0.2 }) + '</g>'); });
    out.push(K.top(124, -42, 0, 'Ad', 12));
    // rail 0 to 63
    out.push(memo('accrail', () => { let r = K.slab(rx - 6, 28, 64 * u + 10, 14, 0, 4, { tone: 'mid', r: 2 }) + K.ruler(rx - 4, 46, 63 * u + 8, 0, u, 8, 8); for (let n = 0; n <= 56; n += 8) r += K.top(rx + n * u, 64, 0, n, 10.5, 'mid'); return r + K.top(rx + 63 * u, 64, 0, 63, 10.5, 'mid'); }));
    for (let k = 1; k <= 3; k++) { const v = k * s.Y; if (v > 0 && v < 64) out.push(K.round(rx + v * u, 35, 2, 4, 3, { tone: 'mid', steps: 14 })); }
    const cx = rx + p.X * u;
    out.push('<g class="bn-runner">' + K.slab(cx - 5, 25, 10, 20, 4, 8, { tone: 'hi', lit: true, bevel: 0.7 }) + K.D([[cx - 3, 28, 12], [cx + 3, 28, 12]], { size: 0.45 }) + K.L(segment([cx, 45, 12], [cx, 45, 4], P), { tone: 'hi' }) + '</g>', K.lamp(116, 18, 0, o.lost ? 'X' : 0, 6));
    return frame(t.label, out.join(''));
  };

  // ---- 9. Index plate with seven stations ----
  const station = (st, cx, cy, R) => { const i = COUNT_ORDER.indexOf(st), a = i * TAU / 7; return [cx + R * Math.sin(a), cy - R * Math.cos(a)]; };
  poses.counter = (s, o) => { const [x, y] = o.state === 0 ? [54, 52] : station(o.state, -46, 0, 50); return { x, y, C: o.q.C, B: o.q.B, A: o.q.A }; };
  draws.counter = (s, o, p, t) => {
    const plate = { x: -126, y: -78, w: 252, d: 156, r: 8 }, K = bench('counter', plate, [[-46, -70, 14]], { azimuth: 54, elevation: 38 }), { P } = K, cx = -46, cy = 0, R = 50, out = [K.base(plate)];
    out.push(memo('cntplate' + s.type, () => {
      const r = [K.round(cx, cy, 72, 0, 4, { steps: 72, bevel: 1 }), K.L(knurl(cx, cy, 72, 0.8, 3.2, 110, P), { tone: 'faint' }), K.L(ring(cx, cy, 24, 4, P, 48), { tone: 'faint' }), K.round(cx, cy, 6, 4, 4, {}), K.L(knurl(cx, cy, 6, 4.5, 7.5, 24, P), { tone: 'lo' })];
      COUNT_ORDER.forEach((st, i) => { const [x, y] = station(st, cx, cy, R), [x2, y2] = station(COUNT_ORDER[(i + 1) % 7], cx, cy, R), l = Math.hypot(x2 - x, y2 - y), ux = (x2 - x) / l, uy = (y2 - y) / l; r.push(K.arrow([x + ux * 12, y + uy * 12], [x2 - ux * 12, y2 - uy * 12], 4, 'mid', 0.12)); });
      COUNT_ORDER.forEach(st => { const [x, y] = station(st, cx, cy, R); r.push(K.L(ring(x, y, 12, 4, P, 36), { tone: 'mid' }), K.top(x, y + 3.4, 4, binary(st, 3), 11.5)); });
      const [ex, ey] = station(counterStep(s.type, 0).next, cx, cy, R), l = Math.hypot(ex - 54, ey - 52), ux = (ex - 54) / l, uy = (ey - 52) / l;
      r.push(K.round(54, 52, 14, 0, 4, { steps: 40 }), K.L(ring(54, 52, 12, 4, P, 36), { tone: 'mid' }), K.top(54, 55.4, 4, '000', 11.5), K.arrow([54 + ux * 12, 52 + uy * 12], [ex - ux * 12, ey - uy * 12], 4, 'hi'));
      return r.join('');
    }));
    out.push('<g class="bn-runner">' + K.S(cylinder(p.x, p.y, 12.5, 4, 1.6, P, 36), { tone: 'hi', lit: true }) + K.top(p.x, p.y + 3.4, 5.6, binary(o.state, 3), 11.5) + '</g>');
    const row = [['C', p.C, 46], ['B', p.B, 74], ['A', p.A, 102]];
    out.push(K.slab(32, -70, 86, 54, 0, 3, { tone: 'lo', r: 3 }));
    for (const [n, v, x] of row) out.push(K.lamp(x, -58, 3, o.q[n], 5), K.key(x, -34, 3, v, undefined, 17, { size: 12 }), K.top(x, -8, 0, n, 13));
    row.forEach(([n, , x]) => out.push(K.top(x, 10, 0, `${s.type === 'JK' ? 'JK' : s.type === 'SR' ? 'SR' : s.type} ${o.inputs[n].join('')}`, 10.5, 'mid')));
    out.push(K.round(104, 40, 9, 0, 3, {}), K.round(104, 40, 6, 3, 4, { tone: 'hi' }), K.L(knurl(104, 40, 6, 3.4, 6.6, 28, P), { tone: 'lo' }), K.top(104, 62, 0, `${t.edge} ${s.edge}`, 11));
    return frame(t.label, out.join(''));
  };

  // ---- 10. Tape reader and a board of states ----
  const PADS = { mealy: [[-86, 12], [0, 12], [-44, 58]], moore: [[-86, 6], [6, 6], [6, 58], [-86, 58]] };
  poses.detector = (s, o) => { const [x, y] = PADS[s.machine][o.state]; return { x, y, slot: s.slot }; };
  draws.detector = (s, o, p, t) => {
    const plate = { x: -132, y: -82, w: 264, d: 168, r: 8 }, K = bench('detector', plate, [[-132, -82, 26]], { azimuth: 56, elevation: 38 }), { P } = K, out = [K.base(plate)], pitch = 14.6, tx = i => -110 + i * pitch, pads = PADS[s.machine];
    out.push(K.slab(-124, -66, 248, 26, 0, 3, { tone: 'lo', r: 2 }), K.slab(-120, -61, 240, 16, 3, 0.6, { tone: 'hi', bevel: 0, crease: 'none', r: 0.5 }));
    s.bits.forEach((v, i) => { out.push(hit(`bits#${i}`, `<path class="bn-hole" data-v="${v}" d="${ring(tx(i), -54, 4.2, 3.6, P, 20)}"/>`), K.D([[tx(i) + pitch / 2, -48, 3.6]], { size: 0.6 }), K.top(tx(i), -29, 0, v, 12, i === s.slot ? 'hi' : 'mid')); });
    const rx = tx(p.slot);
    out.push('<g class="bn-runner">' + K.slab(rx - 6.6, -70, 3, 34, 3, 14, { tone: 'hi', bevel: 0.2 }) + K.slab(rx - 6.6, -70, 13.2, 6, 14, 5, { tone: 'hi', lit: true, bevel: 0.3 }) + K.slab(rx + 3.6, -70, 3, 34, 3, 14, { tone: 'hi', bevel: 0.2 }) + '</g>');
    out.push(K.slab(-108, -16, 142, 94, 0, 4, { r: 5, steps: 5, bevel: 0.8 }));
    pads.forEach(([x, y], st) => [0, 1].forEach(v => {
      const to = o.edges[st][v], live = st === o.state && v === o.x, tone = live ? 'lit' : 'lo';
      if (to === st) { out.push(K.L(ring(x, y - 13, 7, 4, P, 24), { tone }), K.top(x + 11, y - 13, 4, v, 10.5, live ? 'hi' : 'mid')); return; }
      const [x2, y2] = pads[to], l = Math.hypot(x2 - x, y2 - y), ux = (x2 - x) / l, uy = (y2 - y) / l, back = o.edges[to].includes(st) && to !== st, b = back ? 0.22 : 0, off = b * 12;
      out.push(K.arrow([x + ux * 11.7 + uy * off, y + uy * 11.7 - ux * off], [x2 - ux * 12 + uy * off, y2 - uy * 12 - ux * off], 4, tone, b), K.top((x + x2) / 2 + uy * (l * b * 0.5 + 7), (y + y2) / 2 - ux * (l * b * 0.5 + 7) + 3, 4, v, 10.5, live ? 'hi' : 'mid'));
    }));
    pads.forEach(([x, y], st) => out.push(K.round(x, y, 12, 4, 1.4, { tone: 'mid', steps: 36 }), K.top(x, y + 3.6, 5.4, `S${'₀₁₂₃'[st]}`, 13)));
    out.push('<g class="bn-runner">' + K.S(cylinder(p.x, p.y, 11, 5.4, 2.4, P, 36, 0.6), { tone: 'hi', lit: true }) + K.top(p.x, p.y + 3.6, 7.8, `S${'₀₁₂₃'[o.state]}`, 13) + '</g>');
    const [a, b] = o.code[o.state];
    out.push(K.lamp(62, 8, 0, +a, 7, 'A'), K.lamp(62, 40, 0, +b, 7, 'B'), K.round(100, 24, 17, 0, 4, { steps: 44 }), K.L(knurl(100, 24, 17, 0.8, 3.4, 50, P), { tone: 'faint' }), K.lamp(100, 24, 4, o.z, 12, 'Z'));
    return frame(t.label, out.join(''));
  };

  // ---- Flat plots ----
  const PW = 600, txt = (x, y, s, o = {}) => `<text x="${x}" y="${y}" class="pl-t${o.cls ? ' ' + o.cls : ''}" text-anchor="${o.a || 'start'}">${s}</text>`;
  const plot = (h, label, body) => `<svg class="plot" viewBox="0 0 ${PW} ${h}" role="img" aria-label="${label}">${body}</svg>`;
  /** Timing chart. rows: [{name, wave, strong}], waves as in the model. */
  function timing(label, rows, { end, ticks, cursor, unit, marks = [], x0 = 62 }) {
    const rh = 36, X = t => x0 + (PW - x0 - 14) * t / end, h = rows.length * rh + 40; let b = '';
    for (const t of ticks) b += `<path class="pl-grid" d="M${X(t).toFixed(1)} 6V${rows.length * rh + 6}"/>` + txt(X(t), h - 14, t, { a: 'middle' });
    b += txt(8, h - 14, unit);
    for (const m of marks) b += `<rect class="pl-mark" x="${X(m[0]).toFixed(1)}" y="6" width="${Math.max(2, X(m[1]) - X(m[0])).toFixed(1)}" height="${rows.length * rh}"/>`;
    rows.forEach((r, i) => {
      const lo = i * rh + 32, hi = i * rh + 12, y = v => (v ? hi : lo); let d = '', fill = '';
      r.wave.forEach(([t, v], k) => { const n = r.wave[k + 1]?.[0] ?? end, a = X(Math.min(t, end)).toFixed(1), z = X(Math.min(n, end)).toFixed(1); d += (k ? 'V' : `M${a} `) + y(v) + `H${z}`; if (v) fill += `M${a} ${lo}V${hi}H${z}V${lo}Z`; });
      b += txt(8, lo - 4, r.name, { cls: 'pl-name' }) + `<path class="pl-one" d="${fill}"/><path class="pl-wave" d="${d}"/>`;
    });
    if (cursor !== undefined) b += `<path class="pl-cursor" d="M${X(cursor).toFixed(1)} 2V${rows.length * rh + 10}"/>`;
    return plot(h, label, b);
  }
  plots.flow = (s, o, t) => {
    const rows = ['A', 'B', 'C', 'D', 'E', 'Y', 'Z'].map((name, i) => { const w = []; for (let q = 0; q <= 60; q++) { const f = flowSensor({ flow: q, fault: s.fault }), v = i < 5 ? f.bits[i] : i === 5 ? f.Yshort : f.Zshort; if (!w.length || w.at(-1)[1] !== v) w.push([q, v]); } return { name, wave: w }; });
    return timing(t.plot, rows, { end: 60, ticks: [0, 10, 20, 30, 40, 50, 60], cursor: s.flow, unit: 'gal/min', x0: 86 });
  };
  plots.hazard = (s, o, t) => timing(t.plot, [['C', o.waves.C], ['C′', o.waves.Cn], ['E', o.waves.E], ['F', o.waves.F], ...(s.fix ? [['H', o.waves.H]] : []), ['G', o.waves.G]].map(([name, wave]) => ({ name, wave })), { end: 20, ticks: [0, 2, 4, 6, 8, 10, 12, 14, 16, 18, 20], cursor: s.t, unit: 'ns', marks: o.glitch ? [[o.start, o.stop]] : [] });
  plots.latch = (s, o, t) => timing(t.plot, ['S', 'R', 'P', 'Q'].map(name => ({ name, wave: o.waves[name] })), { end: 220, ticks: [0, 50, 100, 140, 180, 220], cursor: s.t, unit: 'ns' });
  plots.accum = (s, o, t) => {
    const n = s.Ad.length, clk = [[0, 1]], ad = [[0, 0]], cl = [[0, 1]];
    for (let k = 0; k <= n; k++) { clk.push([k + 0.5, 0]); if (k < n) clk.push([k + 1, 1]); }
    s.Ad.forEach((v, i) => { if (ad.at(-1)[1] !== v) ad.push([i + 0.8, v]); }); if (ad.at(-1)[1]) ad.push([n + 0.25, 0]);
    if (s.clear) cl.push([s.clear - 0.8, 0], [s.clear - 0.55, 1]);
    const h = 3 * 36 + 40, svg = timing(t.plot, [{ name: 'CLK', wave: clk }, { name: 'Ad', wave: ad }, { name: 'ClrN', wave: cl }], { end: n + 1, ticks: [1, 2, 3, 4, 5], cursor: Math.min(n + 0.9, s.edge + 0.2), unit: t.edgeAxis });
    const vals = o.steps.map((q, i) => txt(62 + (PW - 76) * (i + 0.45) / (n + 1), 26, `X=${q.X}`, { a: 'middle', cls: i === s.edge ? 'pl-now' : '' })).join('');
    return svg + plot(38, t.values, vals);
  };
  plots.counter = (s, o, t) => {
    const n = o.states.length - 1, w = b => { const r = []; o.states.forEach((q, i) => { const v = bit(q, b); if (!r.length || r.at(-1)[1] !== v) r.push([i, v]); }); return r; };
    return timing(t.plot, [['C', 2], ['B', 1], ['A', 0]].map(([name, b]) => ({ name, wave: w(b) })), { end: n + 1, ticks: Array.from({ length: n }, (_, i) => i + 1), cursor: s.edge + 0.5, unit: t.edgeAxis });
  };
  plots.detector = (s, o, t) => {
    const w = a => { const r = []; a.forEach((v, i) => { if (!r.length || r.at(-1)[1] !== v) r.push([i, v]); }); return r; }, st = o.states.slice(0, 16);
    return timing(t.plot, [{ name: 'X', wave: w(s.bits) }, { name: 'A', wave: w(st.map(x => +o.code[x][0])) }, { name: 'B', wave: w(st.map(x => +o.code[x][1])) }, { name: 'Z', wave: w(o.Z) }], { end: 16, ticks: [0, 2, 4, 6, 8, 10, 12, 14], cursor: s.slot + 0.5, unit: t.time });
  };
  plots.kmap = (s, o, t) => { // the flat map with every loop of the chosen cover
    const q = 62, x0 = 92, y0 = 56; let b = txt(x0 + 2 * q, 18, 'C₁C₂', { a: 'middle', cls: 'pl-name' }) + txt(4, y0 - 12, 'X₁X₂', { cls: 'pl-name' });
    ['00', '01', '11', '10'].forEach((c, i) => { b += txt(x0 + (i + 0.5) * q, y0 - 12, c, { a: 'middle' }) + txt(x0 - 14, y0 + (i + 0.5) * q + 6, c, { a: 'end' }); });
    for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) { const m = GRAY[c] * 4 + GRAY[r], on = o.minterms.includes(m); b += `<rect class="km-cell${m === o.now ? ' now' : ''}" x="${x0 + c * q}" y="${y0 + r * q}" width="${q}" height="${q}"/>` + txt(x0 + (c + 0.5) * q, y0 + (r + 0.5) * q + 7, on ? 1 : 0, { a: 'middle', cls: on ? 'km-1' : 'km-0' }); }
    o.terms.forEach((term, i) => { for (const { c, r, wrapC, wrapR } of pieces(term)) {
      const f = 5 + (i % 4) * 4.5, e = 7; let x1 = x0 + c[0] * q + f, x2 = x0 + (c[1] + 1) * q - f, y1 = y0 + r[0] * q + f, y2 = y0 + (r[1] + 1) * q - f;
      if (wrapC) { if (c[0] === 0) x1 = x0 - e; else x2 = x0 + 4 * q + e; } if (wrapR) { if (r[0] === 0) y1 = y0 - e; else y2 = y0 + 4 * q + e; }
      b += `<rect class="km-loop${o.active[i] ? ' on' : ''}" data-i="${i % 4}" x="${x1}" y="${y1}" width="${x2 - x1}" height="${y2 - y1}" rx="14"/>`; } });
    o.terms.forEach((term, i) => { const y = y0 + 14 + i * 28; b += `<path class="km-loop${o.active[i] ? ' on' : ''}" data-i="${i % 4}" d="M${x0 + 4 * q + 28} ${y - 5}h26"/>` + txt(x0 + 4 * q + 64, y, termLiterals(term, ['C₁', 'C₂', 'X₁', 'X₂']).map(l => l.name + (l.neg ? '′' : '')).join(' ') + (o.essential.includes(term) ? ` ${t.essential}` : ''), { cls: o.active[i] ? 'pl-now' : '' }); });
    return plot(y0 + 4 * q + 14, t.plot, b);
  };

  return {
    pose: (id, s, o) => poses[id](s, o),
    draw: (id, s, o, p, t) => draws[id](s, o, p, t),
    plot: (id, s, o, t) => (plots[id] ? plots[id](s, o, t) : ''),
  };
})();
