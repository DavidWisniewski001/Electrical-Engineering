// One figure per problem. vis() gives eased numbers; draw() places items; sc sorts them by depth.
const D = {};
const B = (x, y, w, d, z0, z1) => boxCorners({ x, y, w, d }, z0, z1);
const seg = (a, b, n) => Array.from({ length: n + 1 }, (_, i) => a.map((v, j) => v + (b[j] - v) * i / n));
const lc = (on, cls = 'live') => (on ? cls : 'cold');

D.p1 = {
  pts: [...B(-112, -62, 226, 124, -11, 0), ...B(66, -50, 40, 98, 0, 44), [-100, 0, 24]],
  vis: (s, o) => ({ n: o.cables }),
  draw(v, s, o, sc) {
    const fibre = s.tech === 'fibre';
    sc.add('pl', null, plate({ x: -112, y: -62, w: 226, d: 124 }), { layer: -1 });
    for (let i = 0; i < 12; i++) {
      const x = i % 2 ? -88 : -105, y = -50 + Math.floor(i / 2) * 17, on = i < s.bays;
      if (on) sc.add('k' + i, [x + 6, y + 6], cubicle(x, y, 11, 11, 22, { front: 'x', extra: (F) => lcd(F, 2.5, 8.5, 14, 18) + lamp(F, 5.5, 11, 0.7, 'live') }));
      else sc.add('k' + i, [x + 6, y + 6], C('kp' + i, () => pad(x + 5.5, y + 5.5, 12, 12)));
    }
    let t = C('tr', () => box(-68, -40, 130, 80, 0, 2, { tone: 'lo' }) + box(-68, -40, 130, 3.4, 2, 30, { bevel: 0.4 }));
    const n = Math.round(v.n), per = fibre ? 12 : 19, gap = fibre ? 5.8 : 3.75;
    for (let i = 0; i < n; i++) { const y = -33 + (i % per) * gap, z = 3.6 + Math.floor(i / per) * 3; t += rod([[-67, y, z], [61, y, z]], fibre ? 1.4 : 2.5, fibre ? 'data' : 'cu'); }
    t += C('trf', () => { let q = ''; for (const x of [-60, -30, 0, 30, 56]) q += box(x, 37, 3, 3, 2, 10, { r: 0.2 }); return q + box(-68, 37, 130, 3.4, 2, 5, { bevel: 0.3 }); });
    sc.add('trench', [0, 0], t);
    sc.add('house', [88, 0], house(66, -46, 38, 90, 32));
    sc.lab('kiosk', [-99, -44, 23], 'Bay kiosks', -70, -2);
    sc.lab('cables', [-10, 10, 8], fibre ? 'Fibre cables' : '24-core copper cables', -86, 78);
    sc.lab('fill', [-20, -38, 32], 'Cable trench', 30, -56);
    sc.lab('house', [88, -20, 40], 'Main control house', -20, -62);
  },
};

D.p2 = {
  pts: [...B(-34, -110, 74, 222, -11, 0), [0, 84, 54], [0, -92, 78], [40, -110, 0]],
  vis: (s, o) => ({ c: o.ok ? 0 : 1 }),
  draw(v, s, o, sc) {
    sc.add('pl', null, plate({ x: -34, y: -110, w: 74, d: 222 }), { layer: -1 });
    const y = { yard: 86, bay: 30, station: -30, ncc: -84 }, X = 26;
    const order = ['ncc', 'station', 'bay', 'yard'];
    const from = s.from === 'relay' ? 'bay' : s.from;
    const reach = o.ok ? 'yard' : o.stop;
    for (let i = 0; i < 3; i++) {
      const a = order[i], b = order[i + 1], used = order.indexOf(from) <= i && order.indexOf(reach) > i;
      sc.add('ln' + i, null, pipe([[X, y[a], 0.8], [X, y[b], 0.8]], used ? 'data' : '', 1.6), { layer: 0 });
    }
    if (!o.ok) sc.add('stop', null, Ln(ring(X, y[reach], 5, 0.4, P), { tone: 'red', className: 'bold' }) + Ln(lineOnTop([X - 3, y[reach] - 3], [X + 3, y[reach] + 3], 0.4, P) + lineOnTop([X + 3, y[reach] - 3], [X - 3, y[reach] + 3], 0.4, P), { tone: 'red', className: 'bold', free: true }), { layer: 0.5 });
    sc.add('cb', [-10, y.yard], breaker(-12, y.yard, v.c, { k: 1.05, live: true, top: true, bot: v.c > 0.9 }));
    const sel = (F, u, z, val) => fc(F, u, z, 4, 'fp', 'mid') + `<path class="iso-line needle" data-tone="lit" data-free d="${pathOf([at(F.p(u, z)), at(F.p(u + (val === 'L' ? -3 : 3), z + 2.6))])}"/>` + ft(F, u - 5.6, z + 4, 'L', 3.4, val === 'L' ? 'hi' : 'lo') + ft(F, u + 5.6, z + 4, 'R', 3.4, val === 'R' ? 'hi' : 'lo');
    sc.add('box', [14, y.yard - 6], cubicle(6, y.yard - 14, 12, 18, 26, { bare: 1, extra: (F) => sel(F, 9, 16, s.yard) }));
    sc.add('bay', [6, y.bay], cubicle(-8, y.bay - 13, 20, 24, 48, { bare: 1, extra: (F) => lcd(F, 3, 14, 32, 43) + fl(F, [5, 40], [12, 40], 'hi') + fc(F, 8.5, 36, 1.5, o.ok ? 'fp' : 'fp full', 'hi') + [0, 1, 2, 3, 4].map((i) => lamp(F, 18.5, 42 - i * 2.6, 0.7, i === 0 && s.from === 'relay' ? 'red' : 'off')).join('') + sel(F, 12, 20, s.bay) }));
    sc.add('hmi', [0, y.station], desk(-14, y.station - 19, { draw: (F) => fl(F, [3, 24.5], [14, 24.5], 'hi') + fr(F, 7, 10, 23, 26, o.ok ? 'fp' : 'fp full', 'hi') + fl(F, [3, 21], [9, 21]) }));
    sc.add('ncc', [0, y.ncc], mast(-16, y.ncc - 6, 62) + desk(-6, y.ncc - 14, { one: 1, front: 'x' }));
    sc.lab('yard', [-12, y.yard, 50], 'Switchyard: breaker', -52, -44);
    sc.lab('yardsel', [18, y.yard - 6, 22], 'L/R selector on the breaker box', 34, 60);
    sc.lab('bay', [2, y.bay, 48], 'Bay controller', -66, -52);
    sc.lab('station', [0, y.station - 4, 33], 'Station HMI', -74, -62);
    sc.lab('ncc', [6, y.ncc, 34], 'Network control centre', 40, 84);
  },
};

D.p3 = {
  pts: [...B(-60, -108, 112, 214, -11, 0), [0, 80, 48], [-40, -100, 34], [52, -108, 0]],
  vis: (s, o) => ({ f: o.frames }),
  draw(v, s, o, sc) {
    sc.add('pl', null, plate({ x: -60, y: -108, w: 112, d: 214 }), { layer: -1 });
    const smp = s.msg === 'sample';
    const pubsub = o.pubsub;
    sc.add('trunk', null, pipe([[0, 66, 0.9], [0, 22, 0.9]], 'data', 1.8), { layer: 0 });
    if (smp) sc.add('pub', [0, 80], ctr(-22, 84, 18) + cubicle(-9, 66, 18, 22, 30, { bare: 1, extra: (F) => unitFace(F, 22) }));
    else sc.add('pub', [0, 80], cubicle(-9, 66, 20, 24, 46, { bare: 1, extra: (F) => lcd(F, 4, 15, 30, 41) + fl(F, [6, 38], [13, 38], 'hi') + fl(F, [6, 35], [11, 35]) + [0, 1, 2].map((i) => lamp(F, 20, 40 - i * 3, 0.8, i ? 'off' : 'data')).join('') }));
    sc.add('sw', [0, 8], C('swb', () => box(-16, -4, 32, 24, 0, 4, { tone: 'lo' })) + unit(-14, -3, 28, 22, 4, 10, 6));
    const pos = (i) => [-46 + (i % 4) * 25, i < 4 ? -48 : -90];
    for (let i = 0; i < 8; i++) {
      const [x, y] = pos(i), on = i < s.n;
      if (!on) { sc.add('r' + i, [x + 7, y + 6], C('rp' + i, () => pad(x + 7, y + 6, 16, 14))); continue; }
      const cx = x + 7, my = -28 - (i % 4) * 1.6;
      sc.add('w' + i, null, pipe([[0, -4, 0.7], [0, my, 0.7], [cx + (i < 4 ? 0 : 11), my, 0.7], [cx + (i < 4 ? 0 : 11), y + 12, 0.7]], pubsub ? 'data' : 'data', 0.9), { layer: 0 });
      sc.add('r' + i, [x + 7, y + 6], cubicle(x, y, 14, 13, 28, { bare: 1, extra: (F) => lcd(F, 3, 10, 17, 24) + lamp(F, 6.5, 12, 0.9, 'data') }));
    }
    let st = ''; const n = Math.round(v.f); for (let i = 0; i < n; i++) st += card(24, 34, i * 2.6, i % 2 && !pubsub ? '' : 'blue', { w: 12, d: 9, h: 1.7 });
    sc.add('stack', [30, 38], C('stk', () => box(22, 32, 16, 13, -0.01, 0.8, { tone: 'lo' })) + st);
    sc.lab('pub', [0, 78, smp ? 32 : 48], smp ? 'Merging unit at the CT' : 'Sending IED', -60, -40);
    sc.lab('sw', [0, 8, 14], 'Ethernet switch', -40, -86);
    sc.lab('frames', [32, 38, Math.max(2, n * 2.6)], 'Frames sent for one update', 40, 66);
    sc.lab('recv', [-39, -42, 28], 'Receiving IEDs', 10, -46);
  },
};
const unitFace = (F, W) => lcd(F, 4, W - 4, 18, 26) + [0, 1, 2, 3].map((i) => lamp(F, 5 + i * 4, 13, 0.8, 'data')).join('');

D.p4 = {
  az: 40,
  pts: [...B(-112, -78, 224, 156, -11, 0), [-60, -72, 62], [40, -72, 62]],
  vis: (s, o) => Object.fromEntries(['Q1', 'Q2', 'Q3', 'Q4', 'Q5', 'Q6'].map((q) => [q, o.open[q] ? 0 : 1])),
  draw(v, s, o, sc) {
    const half = s.scheme === 'half';
    sc.add('pl', null, plate({ x: -112, y: -78, w: 224, d: 156 }), { layer: -1 });
    const [zl, zh] = cbZ(0.86), zb = 30;
    const on = (n) => o.live[n] && !o.lost.includes(n);
    const K = (n) => (on(n) ? 'live' : o.zone.includes(n) ? 'fault' : 'cold');
    const pos = half ? { Q1: [-58, -30], Q2: [0, -30], Q3: [58, -30], Q4: [-58, 34], Q5: [0, 34], Q6: [58, 34] } : { Q1: [-62, -40], Q3: [22, -40], Q2: [-34, 40], Q4: [50, 40], Q5: [90, 0] };
    for (const [q, [x, y]] of Object.entries(pos)) {
      const [a, b] = YARD[s.scheme].cb[q];
      const hi = half ? a : (q === 'Q5' ? 'A' : a), lo = half ? b : (q === 'Q5' ? 'B' : b);
      sc.add(q, [x, y], breaker(x, y, v[q], { k: 0.86, top: on(hi), bot: on(lo), stuck: q === o.stuck })); sc.lab('n' + q, [x, y, 6], q, 14, 10, 'q');
    }
    const wire = (id, pts, n, d) => { sc.add(id, d || pts[Math.floor(pts.length / 2)], rod(pts, 1.3, K(n)), { bias: 14 }); };
    const ps = (x, y, z) => C(`ps${x},${y}${z}`, () => pad(x, y, 9, 9) + post(x, y, 2, z - 20, 3.6) + insul(x, y, z - 16.8, 16, 2.4, 5));
    if (half) {
      for (const [n, x] of [['A', -92], ['B', 92]]) { for (const y of [-58, 2, 62]) sc.add('ps' + n + y, [x, y], ps(x, y, zb)); wire('bus' + n, [[x, -66, zb], [x, 70, zb]], n, [x, 40]); }
      const row = (y, qa, qb, qc, ca, cb, out) => {
        wire('w' + qa, [[-92, y, zb], [-58, y, zh]], 'A'); wire('x' + qa, [[-58, y, zl], [-29, y, zl], [0, y, zh]], ca); wire('x' + qb, [[0, y, zl], [29, y, zl], [58, y, zh]], cb); wire('x' + qc, [[58, y, zl], [92, y, zb]], 'B');
        for (const [c, x] of [[ca, -29], [cb, 29]]) { const gy = out * 70; sc.add('g' + c, [x, gy], gantry(x, gy, 18, 52)); wire('l' + c, [[x, y, zl], [x, gy, 53]], c, [x, (y + gy) / 2]); sc.add('ar' + c, [x, gy + 0.2], rod([[x, gy, 53], [x, gy, 63]], 1, K(c)), { bias: 6 }); }
      };
      row(-30, 'Q1', 'Q2', 'Q3', 'c1', 'c2', -1); row(34, 'Q4', 'Q5', 'Q6', 'c3', 'c4', 1);
    } else {
      for (const [n, y] of [['A', -8], ['B', 8]]) { for (const x of [-94, -10, 70]) sc.add('ps' + n + x, [x, y], ps(x, y, zb)); wire('bus' + n, [[-102, y, zb], [90, y, zb]], n, [0, y]); }
      wire('cA', [[90, -8, zb], [90, 0, zh]], 'A', [92, 0]); wire('cB', [[90, 8, zb], [90, 0, zl]], 'B', [92, 6]);
      const f = (q, n, c, x, y, by, out) => { wire('w' + q, [[x, by, zb], [x, y, zh]], n, [x, (y + by) / 2]); const gy = out * 70; sc.add('g' + c, [x, gy], gantry(x, gy, 18, 52)); wire('l' + c, [[x, y, zl], [x, gy, 53]], c, [x, (y + gy) / 2]); sc.add('ar' + c, [x, gy + 0.2], rod([[x, gy, 53], [x, gy, 63]], 1, K(c)), { bias: 6 }); };
      f('Q1', 'A', 'c1', -62, -40, -8, -1); f('Q3', 'A', 'c3', 22, -40, -8, -1); f('Q2', 'B', 'c2', -34, 40, 8, 1); f('Q4', 'B', 'c4', 50, 40, 8, 1);
    }
    if (s.fault !== 'none') { const p = s.fault === 'A' ? (half ? [-92, -12] : [-40, -8]) : half ? [-29, -50] : [-62, -56]; sc.add('fl', p, boltAt(p[0], p[1], s.fault === 'A' ? zb : 34), { layer: 3 }); }
    sc.lab('busA', half ? [-92, 56, zb] : [-100, -8, zb], 'Busbar A', half ? -30 : -14, half ? 52 : -44);
    sc.lab('busB', half ? [92, -60, zb] : [80, 8, zb], 'Busbar B', half ? 10 : 30, half ? -58 : 74);
    const cl = half ? [['c1', -29, -1], ['c2', 29, -1], ['c3', -29, 1], ['c4', 29, 1]] : [['c1', -62, -1], ['c3', 22, -1], ['c2', -34, 1], ['c4', 50, 1]];
    for (const [c, x, k] of cl) sc.lab(c, k < 0 ? [x, -70, 63] : [x + 9, 70, 53], T_('Circuit') + ' ' + c[1] + (o.lost.includes(c) ? ` (${T_('lost')})` : ''), k < 0 ? 14 : 16, k < 0 ? -20 : 96, o.lost.includes(c) ? 'bad' : '');
  },
};
const boltAt = (x, y, z) => { const p = at([x, y, z]), k = P.scale * 1.26; const d = [[0, 0], [5, -9], [1.5, -8.4], [6, -18], [-3, -7], [0.8, -7.6]].map(([a, b]) => [p[0] + a * k, p[1] + b * k]); return `<path class="bolt" d="${pathOf(d, true)}"/>` + Ln(ring(x, y, 7, 0.3, P), { tone: 'red', className: 'bold' }); };

D.p5 = {
  az: 38,
  pts: [...B(-50, -68, 162, 128, -11, 0), [-34, -40, 60], [40, -60, 60]],
  vis: (s, o) => ({ d: s.d, v: Math.min(1, Math.log10(Math.max(1, o.v)) / 4), i: s.i / 2000 }),
  draw(v, s, o, sc) {
    const fibre = s.wire === 'fibre', X = 66, bx = X - 6 - v.d * 3.0 * 0.9;
    sc.add('pl', null, plate({ x: -50, y: -68, w: 162, d: 128 }), { layer: -1 });
    sc.add('rl', null, C('rl', () => box(-26, 48, 78, 6, 0, 0.6, { tone: 'lo', crease: 'none' }) + (() => { const t = topTicks(-21, 50, 2.7, 5, 48, 0.6, [2, 4], P); return Ln(t.minor, { tone: 'lo' }) + Ln(t.major, { tone: 'mid' }); })()), { layer: 0 });
    for (const y of [-46, 34]) sc.add('p' + y, [bx, y], pad(bx, y, 10, 10) + post(bx, y, 2, 16) + insul(bx, y, 19.2, 20, 3, 7) + cyl(bx, y, 2, 39.2, 2));
    let rings = ''; for (const [r, a] of [[8, 0.9], [14, 0.6], [20, 0.35]]) for (const y of [-28, -6, 16]) rings += `<path class="iso-line field" d="${sideRing([bx, y, 42.6], r, 'y', P, 40)}" style="opacity:${(a * (0.25 + 0.75 * v.i)).toFixed(2)}"/>`;
    sc.add('bus', [bx, 40], rings + rod([[bx, -58, 42.6], [bx, 48, 42.6]], 2.4, 'live'), { bias: 3 });
    const two = s.wire === 'two', g = two ? 9 : 1.3;
    const cls = fibre ? 'data' : o.v > 4000 ? 'fault' : 'cu';
    const duct = C('duct', () => box(X - 13, -44, 26, 72, 0, 2, { tone: 'lo' }) + box(X - 13, -44, 2.4, 72, 2, 6)) + (() => {
      let q = ''; const sc1 = (x) => (s.screen !== 'none' && !fibre ? rod([[x, -40, 4.4], [x, 26, 4.4]], 3.2, 'screen') : '');
      if (fibre) q += rod([[X, -44, 4.4], [X, 28, 4.4]], 1.8, 'data');
      else q += sc1(X - g) + rod([[X - g, -44, 4.4], [X - g, 28, 4.4]], 1.7, cls) + sc1(X + g) + rod([[X + g, -44, 4.4], [X + g, 28, 4.4]], 1.7, cls);
      if (!fibre && s.screen !== 'none') { q += rod([[X + g, 24, 4], [X + 20, 24, 0.5]], 0.8, 'earth'); if (s.screen === 'both') q += rod([[X + g, -38, 4], [X + 20, -38, 0.5]], 0.8, 'earth'); }
      return q;
    })() + C('duct2', () => box(X + 11, -44, 2, 72, 2, 3));
    sc.add('duct', [X, 0], duct);
    sc.add('jb', [X, -52], box(X - 12, -60, 24, 15, 0, 20, { bevel: 0.5, tone: 'hi' }) + fr(faceOf(X - 12, -60, 24, 15, 'x'), 2, 13, 3, 18, 'fp', 'lo'));
    sc.add('cub', [X, 40], cubicle(X - 14, 28, 28, 20, 50, { front: 'y', bare: 1, extra: (F) => fdial(F, 9.5, 36, 8, v.v, { n: 24, every: 6, ref: Math.log10(4000) / 4, cls: o.v > 4000 ? 'red' : '' }) + lcd(F, 19, 26, 30, 42) + lamp(F, 22, 24, 1.2, o.v > 4000 ? 'red' : 'data') }));
    sc.lab('bus', [bx, -40, 43], 'HV conductor carrying the transient', 10, -36);
    sc.lab('m', [bx, 16, 58], 'Magnetic field around it', -70, -44);
    sc.lab('loop', [X, 0, 6], fibre ? 'Fibre cable in the duct' : two ? 'Go and return in separate cables' : 'Go and return in one cable', 34, -50);
    sc.lab('v', [X - 4, 48, 30], 'Bay cubicle: voltage at the input', -60, 66);
  },
};

D.p6 = {
  pts: [...B(-36, -112, 76, 226, -11, 0), [-14, -40, 76], [0, 90, 50], [40, -112, 0]],
  vis: (s, o) => ({ e: Math.min(o.err, 1e3) }),
  draw(v, s, o, sc) {
    sc.add('pl', null, plate({ x: -36, y: -112, w: 76, d: 226 }), { layer: -1 });
    const on = s.gps === 'on';
    sc.add('w1', null, pipe([[26, -36, 0.8], [26, 88, 0.8]], on ? 'data' : 'cut', 1.4), { layer: 0 });
    sc.add('w2', null, pipe([[26, 34, 0.8], [26, -84, 0.8]], '', 1.1), { layer: -0.5 });
    const clock = (y, ms) => cubicle(-10, y - 14, 22, 28, 50, { bare: 1, extra: (F) => fdial(F, 14, 34, 11, (((ms % 60) + 60) % 60) / 60, { full: 1, n: 60, every: 5 }) + lcd(F, 5, 23, 14, 20) + ft(F, 14, 15.6, (ms >= 0 ? '+' : '') + n1(ms) + ' ms', 4, 'hi') });
    sc.add('bc1', [0, 88], clock(88, 0)); sc.add('bc2', [0, 36], clock(36, -v.e));
    sc.add('srv', [0, -24], mast(-18, -42, 60, { gps: 1 }) + C('srvc', () => cubicle(-10, -38, 20, 26, 36, { bare: 1, extra: (F) => [0, 1, 2].map((i) => fr(F, 3, 23, 8 + i * 8, 14 + i * 8, 'fp2', 'mid') + [0, 1, 2, 3].map((j) => lamp(F, 6 + j * 3, 11 + i * 8, 0.6, 'off')).join('')).join('') })) + lamp(faceOf(-10, -38, 20, 26, 'x'), 20, 27, 1.1, on ? 'data' : 'red'));
    const first = o.order === 'wrong' ? 'BC2' : 'BC1', second = first === 'BC1' ? 'BC2' : 'BC1';
    const Fp = faceOf(-12, -104, 26, 34, 'x');
    sc.add('prn', [0, -84], C('prn', () => box(-14, -104, 30, 36, 0, 14, { bevel: 0.6 }) + fr(faceOf(-14, -104, 30, 36, 'x'), 4, 32, 3, 10, 'fp', 'lo') + box(-8, -98, 14, 24, 14, 8, { bevel: 0.6, tone: 'hi' })) + poly3([[6, -72, 20], [6, -100, 20], [2, -100, 48], [2, -72, 48]], 'paper', 'hi') + [[first, 41], [second, 33]].map(([t, z]) => ft({ q: (u) => [4, -72 - u], p: Fp.p, side: 'right' }, 14, z, T_(t === 'BC1' ? '1 relay trip' : '2 breaker open'), 3.1, 'hi')).join(''));
    sc.lab('bc1', [0, 88, 50], 'Bay controller 1 clock', -50, -40);
    sc.lab('bc2', [0, 36, 50], 'Bay controller 2 clock', -76, -54);
    sc.lab('gps', [-18, -42, 72], 'GPS antenna and time server', -40, -16);
    sc.lab('list', [4, -88, 46], 'Event list', 20, -40);
  },
};

D.p7a = {
  pts: [...B(-38, -112, 86, 226, -11, 0), [-6, -92, 58], [-6, 96, 58]],
  vis: (s) => ({ cb: s.cb === 'closed' ? 1 : 0, di: { open: 1, transit: 0.5, closed: 0 }[s.di], es: s.es === 'closed' ? 1 : 0 }),
  draw(v, s, o, sc) {
    const X = -8, [zl, zh] = cbZ(1), zt = 30.6;
    sc.add('pl', null, plate({ x: -38, y: -112, w: 86, d: 226 }), { layer: -1 });
    const mid = v.cb > 0.9, line = s.volt === 'yes' || (mid && v.di < 0.05);
    const midLive = mid || (s.volt === 'yes' && v.di < 0.05);
    const earthed = v.es > 0.9;
    sc.add('ga', [X, -98], gantry(X, -98, 34, 50));
    sc.add('bus', [X, -96], rod([[X - 22, -98, 53], [X + 22, -98, 53]], 1.8, 'live') + rod([[X, -98, 53], [X, -60, zh]], 1.2, 'live'), { bias: 10 });
    sc.add('cb', [X, -60], breaker(X, -60, v.cb, { top: true, bot: midLive }));
    sc.add('w1', [X, -30], rod([[X, -60, zl], [X, -8, zt]], 1.2, lc(midLive)), { bias: 10 });
    sc.add('di', [X, 8], disco(X, -8, 32, v.di, { live: midLive && line ? true : midLive }));
    sc.add('es', [X, 48], earthSw(X, 52, v.es, line && earthed));
    sc.add('w2', [X, 60], rod([[X, 24, zt], [X, 46, 30], [X, 96, 53]], 1.2, lc(line && !earthed || s.volt === 'yes')), { bias: 12 });
    sc.add('gb', [X, 96], gantry(X, 96, 34, 50));
    sc.add('w3', null, pipe([[28, -60, 0.7], [28, 50, 0.7]], 'data', 1.2) + pipe([[X, -52, 0.7], [28, -52, 0.7]], 'data', 0.8) + pipe([[X + 5, 12, 0.7], [28, 12, 0.7]], 'data', 0.8) + pipe([[X, 58, 0.7], [28, 58, 0.7], [28, 50, 0.7]], 'data', 0.8), { layer: 0 });
    sc.add('bc', [32, 4], cubicle(20, -10, 20, 28, 40, { bare: 1, extra: (F) => lcd(F, 4, 18, 24, 35) + fr(F, 6, 9, 28, 31, v.cb > 0.5 ? 'fp full' : 'fp', 'hi') + fl(F, [9, 29.5], [12, 29.5], 'hi') + fl(F, [12, 29.5], [15, s.di === 'closed' ? 29.5 : 32], 'hi') + lamp(F, 23, 31, 2, o.ok ? 'ok' : 'red') + fr(F, 5, 23, 8, 18, 'fp2', 'mid') }));
    sc.lab('bus', [X - 20, -98, 54], 'Busbar, 230 kV', -30, -28);
    sc.lab('cb', [X, -60, 50], 'Circuit breaker', -76, -40);
    sc.lab('di', [X, -8, 33], 'Line disconnector', -96, -42);
    sc.lab('es', [X, 52, 26], 'Earthing switch', -70, 40);
    sc.lab('line', [X, 92, 52], 'Line', -26, -34);
    sc.lab('bc', [40, 2, 34], 'Bay controller', 36, 34);
  },
};

D.p7b = {
  pts: [...B(-60, -92, 112, 182, -11, 0), [-10, -80, 72], [0, 60, 62]],
  vis: (s, o) => ({ ph: s.line === 'live' ? s.ph : 0, v: s.line === 'live' ? s.v : 0, c: o.ok ? 1 : 0 }),
  draw(v, s, o, sc) {
    sc.add('pl', null, plate({ x: -60, y: -92, w: 112, d: 182 }), { layer: -1 });
    const live = s.line === 'live', [zl, zh] = cbZ(1.15);
    sc.add('pn', [0, -30], C('pnl', () => box(-20, -82, 30, 96, 0, 6, { bevel: 0.6, tone: 'lo' })) + cubicle(-14, -78, 18, 88, 62, { bare: 1, extra: (F) =>
      fdial(F, 15, 44, 11, (115 - 90) / 50, { n: 25, every: 5 }) + ft(F, 15, 28.5, T_('BUS'), 4, 'mid') + fdial(F, 73, 44, 11, (v.v - 90) / 50, { n: 25, every: 5 }) + ft(F, 73, 28.5, T_('LINE'), 4, 'mid')
      + fdial(F, 44, 42, 15.5, v.ph / 360, { full: 1, n: 36, every: 3, ref: 0 }) + fpl(F, [-10, -5, 0, 5, 10].map((a) => [44 + 13.9 * Math.sin(a * Math.PI / 180), 42 + 13.9 * Math.cos(a * Math.PI / 180)]), 'hi', 'okarc')
      + [['V', o.okV], ['f', o.okF], ['φ', o.okP]].map(([t, ok], i) => lamp(F, 30 + i * 14, 16, 2, !live ? 'off' : ok ? 'ok' : 'red') + ft(F, 30 + i * 14, 8.5, t, 4, 'mid')).join('') }));
    sc.add('cb', [6, 56], breaker(2, 54, v.c, { k: 1.15, top: true, bot: live || o.ok }));
    const pS = (x, y) => C(`pq${x}${y}`, () => pad(x, y, 9, 9) + post(x, y, 2, 14, 3.6) + insul(x, y, 17.2, 20, 2.6, 6));
    sc.add('pa', [-46, 54], pS(-46, 54)); sc.add('pb', [42, 54], pS(42, 54));
    sc.add('wa', [-20, 54], rod([[-56, 54, 38], [-46, 54, 38], [2, 54, zh]], 1.5, 'live'), { bias: 4 });
    sc.add('wb', [40, 56], rod([[2, 54, zl], [42, 54, 38], [50, 54, 38]], 1.5, lc(live || o.ok)), { bias: 8 });
    sc.lab('bus', [-46, 54, 10], 'Bus side', -20, 50);
    sc.lab('cb', [2, 54, 58], 'Breaker to be closed', -60, -62);
    sc.lab('line', [44, 54, 38], 'Line side', 20, 72);
    sc.lab('ph', [4, -34, 60], 'Synchroscope: phase angle', 20, -50);
    sc.lab('dv', [4, -64, 40], 'Voltmeters', 60, 34);
  },
};

D.p7c = {
  pts: [...B(-60, -76, 118, 156, -11, 0), [-57, -74, 82], [30, 60, 50]],
  vis: (s, o) => ({ tap: o.tap, v: o.v, vp: s.vp }),
  draw(v, s, o, sc) {
    sc.add('pl', null, plate({ x: -60, y: -76, w: 118, d: 156 }), { layer: -1 });
    sc.add('tr', [-20, -20], trafo(-40, -46));
    const F = faceOf(-6, -40, 12, 30, 'x');
    let t = C('oltc', () => box(-4, -40, 11, 30, 5, 48, { bevel: 0.6, tone: 'hi' }));
    const G = faceOf(-4, -40, 11, 30, 'x');
    let tk = '', tm = ''; for (let i = -8; i <= 8; i++) { const z = 29 + i * 2.5; const d = pathOf([at(G.p(8, z)), at(G.p(i % 4 ? 12 : 15, z))]); if (i % 4) tk += d; else tm += d; }
    t += fr(G, 4, 26, 7, 51, 'fp', 'lo') + `<path class="iso-line" data-tone="hi" data-free d="${pathOf([at(G.p(8, 8.5)), at(G.p(8, 49.5))])}"/>` + Ln(tk, { tone: 'lo', free: true }) + Ln(tm, { tone: 'mid', free: true }) + ft(G, 18, 48, '+8', 3.6) + ft(G, 18, 28, '0', 3.6) + ft(G, 18, 8.4, '−8', 3.6);
    const z = 29 + v.tap * 2.5; t += fr(G, 5, 11, z - 1.3, z + 1.3, 'ptr', 'lit');
    sc.add('ol', [2, -24], t);
    sc.add('vrr', [40, 40], cubicle(18, 26, 22, 36, 46, { bare: 1, extra: (H) => fdial(H, 18, 30, 12, (v.v - 95) / 40, { n: 40, every: 10, cls: o.ok ? '' : 'red' }) + fpl(H, [109.25, 112, 115, 118, 120.75].map((q) => { const a = (-135 + 270 * (q - 95) / 40) * Math.PI / 180; return [18 + 10.8 * Math.sin(a), 30 + 10.8 * Math.cos(a)]; }), 'hi', 'okarc') + lcd(H, 8, 28, 6, 13) + ft(H, 18, 7.6, n1(v.v) + ' kV', 4.4) }));
    sc.add('w', null, pipe([[26, 26, 0.7], [26, -24, 0.7], [6, -24, 0.7]], 'data', 1.2), { layer: 0 });
    sc.add('hv', [-30, -56], rod([[-31, -37, 68], [-31, -74, 74]], 1.2, 'live') + rod([[-31, -22, 68], [-44, -74, 74]], 1.2, 'live') + rod([[-31, -7, 68], [-57, -74, 74]], 1.2, 'live'), { layer: 1, bias: -40 });
    sc.lab('vp', [-31, -60, 72], 'Incoming 230 kV side', 60, -10);
    sc.lab('tap', [7, -30, 29 + v.tap * 2.5], 'Tap position', 70, -20);
    sc.lab('tr', [-28, 4, 30], 'Power transformer', -96, 34);
    sc.lab('v', [40, 44, 40], 'Voltage regulator relay', 26, 60);
  },
};

D.p8 = {
  az: 40,
  pts: [...B(-106, -56, 214, 114, -11, 0), [-60, 0, 74], [80, -30, 56]],
  vis: (s, o) => ({ x: o.x }),
  draw(v, s, o, sc) {
    sc.add('pl', null, plate({ x: -106, y: -56, w: 214, d: 114 }), { layer: -1 });
    const X = -74, a = 1 - v.x / 100;
    sc.add('di', [X, -6], disco(X, -30, 44, a, { live: a < 0.05 }));
    sc.add('sh', null, pipe([[X + 6, -4, 1], [-34, -4, 1]], '', 1.4), { layer: 0 });
    const on = [o.c1, o.c2, o.c3, o.c4], used = s.pair === 'two' ? [1, 0, 1, 0] : [0, 0, 0, 1];
    let t = C('bench', () => box(-38, -44, 58, 88, 0, 4, { bevel: 0.5 }) + box(-36, -42, 6, 84, 4, 3));
    for (let i = 0; i < 4; i++) {
      const y = -36 + i * 21;
      t += C('ub' + i, () => box(-26, y - 6, 22, 14, 4, 7, { bevel: 0.4, tone: 'hi' }) + box(6, y - 6, 8, 14, 4, 7, { bevel: 0.3 }));
      t += cyl(-33, y + 1, 3.6, 7, 3) + Ln(lineOnTop([-33, y + 1], [-33 + 3.4 * Math.cos(v.x / 100 * 2.4 + i), y + 1 + 3.4 * Math.sin(v.x / 100 * 2.4 + i)], 10, P), { tone: 'hi', free: true });
      const h = on[i] ? 12.2 : 17;
      t += rod([[-24, y + 1, 12], [6 - 1, y + 1, h]], 1.4, on[i] ? 'data' : 'hi') + cyl(9, y + 1, 1.6, 11, 1.2, { tone: 'hi' });
      t += faceTextSvg(topMatrix([-15, y - 2.6], 11, P, 'y'), String(i + 1), { size: 6, tone: used[i] ? 'hi' : 'lo', anchor: 'middle' });
    }
    sc.add('bn', [-8, 0], t);
    const wires = [0, 1, 2, 3].filter((i) => used[i]);
    let w = ''; wires.forEach((i, k) => { const y = -35 + i * 21, brk = s.fault === 'wire' && i === 2; w += brk ? rod([[14, y, 5], [26, y, 0.8], [34, y, 0.8]], 1.1, 'fault') + rod([[42, y, 0.8], [50, y, 0.8], [50, k * 5, 0.8], [60, k * 5, 0.8]], 1.1, '') : rod([[14, y, 5], [26, y, 0.8], [50, y, 0.8], [50, k * 5, 0.8], [60, k * 5, 0.8]], 1.1, on[i] ? 'data' : ''); });
    sc.add('wr', [24, 10], w, { bias: 6 });
    const sym = (F) => { const c = 12, z = 34; const lit = o.shown === 'Invalid' || o.alarm ? 'red' : 'hi'; let q = fl(F, [3, z], [7, z], 'hi') + fl(F, [17, z], [21, z], 'hi'); if (o.shown === 'Closed') q += fl(F, [7, z], [17, z], 'hi'); else if (o.shown === 'Open') q += fl(F, [7, z], [14, z + 7], 'hi'); else if (o.shown === 'In transit') q += fl(F, [7, z], [16, z + 3.6], 'hi') + fc(F, 17, z, 1, 'hub', 'hi', 8); else q += fl(F, [8, z - 4], [16, z + 4], 'red') + fl(F, [8, z + 4], [16, z - 4], 'red'); return q + ft(F, c, 24, T_(o.shown), 3.6, 'hi'); };
    sc.add('bc', [78, 0], cubicle(60, -14, 24, 30, 52, { bare: 1, extra: (F) => lcd(F, 3, 21, 21, 44) + sym(F) + lamp(F, 25.5, 40, 1.5, o.alarm || o.shown === 'Invalid' ? 'red' : 'off') + fr(F, 4, 25, 6, 16, 'fp2', 'mid') + ft(F, 14.5, 9, o.bits, 6, 'hi') }));
    sc.lab('blade', [X, -30, 33], 'Disconnector blade', -30, -46);
    sc.lab('cont', [-10, 30, 11], 'Auxiliary contacts 1 to 4', -84, 70);
    sc.lab('shown', [84, -8, 46], 'What the bay controller shows', 40, -70);
    if (s.fault === 'wire' && s.pair === 'two') sc.lab('brk', [38, 7, 1], 'Broken wire', 20, 60, 'bad');
  },
};

D.p9 = {
  az: 48,
  pts: [...B(-60, -80, 118, 160, -11, 0), [-30, -60, 62], [-30, 60, 62]],
  vis: (s, o) => ({ i: o.inCards, q: o.outCards }),
  draw(v, s, o, sc) {
    sc.add('pl', null, plate({ x: -60, y: -80, w: 118, d: 160 }), { layer: -1 });
    let t = C('fr', () => box(-44, -62, 40, 6, 0, 46, { bevel: 0.4 }) + box(-44, -56, 4, 118, 0, 46) + box(-40, -56, 36, 118, 0, 4, { tone: 'lo' }) + box(-40, -56, 36, 118, 6, 4) + dots(seg([-5, -50, 10], [-5, 56, 10], 16), 0.4));
    const ni = Math.round(v.i), nq = Math.round(v.q), n = ni + nq;
    for (let i = 0; i < 8; i++) {
      const y = 48 - i * 14.2;
      if (i < n) { const isIn = i < ni; const F = faceOf(-38, y - 5.6, 34, 11.4, 'x'); t = t; sc.add('cd' + i, [-21, y], C(`cd${i}${isIn}`, () => box(-38, y - 5.6, 34, 11.4, 10, 34, { r: 0.3, bevel: 0.3, tone: 'hi' }) + fr(F, 1.4, 10, 12, 42, 'fp', 'lo') + Array.from({ length: isIn ? 8 : 4 }, (_, k) => lamp(F, 3.4, 39 - k * (isIn ? 3 : 6), 0.7, isIn ? 'data' : 'live') + fr(F, 5.4, 8.8, 38.2 - k * (isIn ? 3 : 6), 39.8 - k * (isIn ? 3 : 6), 'slot', 'lo')).join('') + ft(F, 5.7, 13, T_(isIn ? 'IN' : 'OUT'), 3, 'mid') + cyl(-6, y - 4, 0.1, 44, 0.1))); }
      else sc.add('cd' + i, [-21, y], C('sl' + i, () => box(-40, y - 6, 36, 0.6, 10, 1, { r: 0 }) + box(-40, y + 5.4, 36, 0.6, 10, 1, { r: 0 })));
    }
    sc.add('fr', [-60, -80], t, { bias: -30 });
    sc.add('tp', [-20, 70], C('tp', () => box(-44, -62, 40, 130, 46, 5, { bevel: 0.6, tone: 'hi' }) + dots(seg([-24, -54, 51], [-24, 60, 51], 12), 0.5)), { bias: 40 });
    sc.add('ty', [-20, 66], C('ty', () => box(-44, 62, 40, 6, 0, 46, { bevel: 0.4 }) + fr(faceOf(-44, 62, 40, 6, 'y'), 6, 34, 8, 40, 'fp', 'lo')), { bias: 30 });
    let bx = ''; for (let i = 8; i < n && i < 16; i++) { const k = i - 8; bx += box(30 + (k % 2) * 12, 40 - Math.floor(k / 2) * 26, 10, 22, 0, 2.4, { bevel: 0.3, lit: true }) + Ln(ring(35 + (k % 2) * 12, 51 - Math.floor(k / 2) * 26, 3, 2.4, P, 12), { tone: 'red' }); }
    sc.add('ov', [36, 0], bx);
    sc.add('tb', [16, 0], C('tb', () => { let q = box(8, -56, 8, 112, 0, 3, { tone: 'lo' }); for (let i = 0; i < 26; i++) q += box(9, -54 + i * 4.2, 6, 3.4, 3, 5, { r: 0.2 }); return q + dots(seg([12, -52.4, 8], [12, 52.6, 8], 25), 0.6, 'hi'); }));
    sc.lab('in', [-20, 48, 51], 'Card rack, 8 slots', -80, -24);
    const nf = Math.max(0, 8 - n);
    sc.lab('cards', [-4, 46, 30], 'Input and output cards', -40, 96);
    if (nf > 0 && n < 8) sc.lab('free', [-14, 48 - 7.2 * 14.2 + 0, 11], 'Free slots', 110, -70);
    if (n > 8) sc.lab('free', [38, 44, 3], 'Cards that do not fit', 30, 50, 'bad');
    sc.lab('tb', [12, 10, 8], 'Terminal strip', 60, 58);
  },
};

D.p10 = {
  pts: [...B(-96, -80, 178, 160, -11, 0), [-70, -50, 74], [70, -70, 20]],
  vis: (s, o) => ({ c: Math.min(60, o.age), y: o.cycle }),
  draw(v, s, o, sc) {
    sc.add('pl', null, plate({ x: -96, y: -80, w: 178, d: 160 }), { layer: -1 });
    sc.add('ma', [-80, -30], mast(-82, -34, 62));
    sc.add('dk', [-68, 0], desk(-72, -22, { draw: (F) => fdial(F, 8.5, 24.5, 4.8, Math.log10(1 + v.c) / Math.log10(61), { n: 12, every: 3 }) }));
    sc.add('bus', null, pipe([[-52, 4, 0.7], [-40, 4, 0.7], [-40, -66, 0.7]], 'data', 1.3) + pipe([[-40, 4, 0.7], [-40, 66, 0.7]], 'data', 1.3), { layer: 0 });
    for (let r = 0; r < 5; r++) sc.add('br' + r, null, r * 8 < s.n ? pipe([[-40, -62 + r * 31, 0.7], [-28 + Math.min(7, s.n - r * 8 - 1) * 14, -62 + r * 31, 0.7]], 'data', 0.9) : '', { layer: 0 });
    for (let i = 0; i < 40; i++) {
      const r = Math.floor(i / 8), x = -28 + (i % 8) * 14, y = -62 + r * 31 - 13; if (i >= s.n) { continue; }
      const hot = i === s.n - 1;
      sc.add('o' + i, [x, y], C(`o${i}${hot}`, () => box(x - 4.4, y - 4.4, 9.6, 9.6, 0, 1.4, { tone: 'lo' }) + box(x - 3.6, y - 3.6, 8, 8, 1.4, 14, { bevel: 0.3, tone: 'hi', lit: hot }) + (() => { const F = faceOf(x - 3.6, y - 3.6, 8, 8, 'x'); return fr(F, 1.2, 6.8, 3, 13.6, 'fp', 'lo') + lamp(F, 4, 11, 0.9, hot ? 'live' : 'data') + fl(F, [2.4, 7], [5.6, 7]) + fl(F, [2.4, 5.4], [5.6, 5.4]); })() + cyl(x - 1, y - 1, 0.5, 15.4, 5, { crease: 'none', steps: 8 }) + `<path class="iso-line" data-tone="lo" data-free d="${pathOf([at([x, y + 3, 0.7]), at([x, y + 13, 0.7])])}"/>`));
    }
    const h = Math.floor((s.n - 1) / 8), lx = -28 + ((s.n - 1) % 8) * 14;
    sc.lab('master', [-62, 0, 34], 'Master station', -80, -52);
    sc.lab('link', [-40, 60, 1], T_('Shared line') + ', ' + n0(s.baud) + ' bit/s', -30, 48);
    sc.lab('n', [-28, -75, 20], 'Outstations', 40, -44);
    sc.lab('hot', [lx, -75 + h * 31, 16], 'Change happens here, just after its turn', 44, 50);
  },
};

D.p11a = {
  pts: [...B(-60, -98, 118, 196, -11, 0), [-30, 60, 60], [-30, -70, 72]],
  vis: (s, o) => { const t = 1 / o.sys, share = (x) => Math.min(1.2, (1 / x) / t); return { bc: share(s.bc * 1e3), cp: share(1e6), sc: share(s.sc * 1e3), hmi: share(s.hmi * 1e3), pc: share(3e5), two: s.red === 'single' ? 0 : 1 }; },
  draw(v, s, o, sc) {
    sc.add('pl', null, plate({ x: -60, y: -98, w: 118, d: 196 }), { layer: -1 });
    const gauge = (x, y, q, lit) => C(`gg${x},${y}`, () => box(x - 0.8, y - 0.8, 5.6, 5.6, 0, 1.4, { tone: 'lo' })) + box(x, y, 4, 4, 1.4, 1 + 30 * Math.max(0, q), { r: 0.3, tone: 'hi', lit });
    const max = Math.max(v.bc, v.cp, v.sc, v.hmi, v.pc);
    const W = (id, pts, cls = 'data') => sc.add(id, null, pipe(pts, cls, 1.1), { layer: 0 });
    W('a', [[24, 60, 0.8], [6, 60, 0.8], [6, 12, 0.8]]); W('b', [[44, 0, 0.8], [6, 0, 0.8]]); W('c', [[24, -60, 0.8], [6, -60, 0.8], [6, -8, 0.8]]);
    W('d', [[-6, 8, 0.8], [-26, 8, 0.8], [-26, 56, 0.8]]); if (v.two > 0.5) W('e', [[-6, 0, 0.8], [-32, 0, 0.8], [-32, -12, 0.8]]); W('f', [[-6, -8, 0.8], [-20, -8, 0.8], [-20, -78, 0.8]]);
    [[60, 0], [0, 1], [-60, 2]].forEach(([y, i]) => { sc.add('bc' + i, [34, y], cubicle(22, y - 10, 16, 20, 32, { bare: 1, extra: (F) => lcd(F, 4, 13, 19, 28) + [0, 1, 2].map((k) => lamp(F, 16.5, 27 - k * 3, 0.7, 'data')).join('') + fr(F, 4, 16, 6, 14, 'fp2', 'mid') })); sc.add('gb' + i, [44, y + 6], gauge(44, y + 4, v.bc, v.bc === max)); });
    sc.add('cp', [0, 0], C('cpb', () => box(-12, -16, 22, 32, 0, 3, { tone: 'lo' })) + unit(-10, -14, 18, 28, 3, 9, 6)); sc.add('gc', [-2, 22], gauge(-4, 20, v.cp, v.cp === max));
    const arm = (y, id) => { sc.add('sc' + id, [-34, y], desk(-46, y - 19, { one: 1, draw: (F) => fl(F, [3, 24.5], [14, 24.5], 'hi') + fr(F, 7, 10, 23, 26, 'fp full', 'hi') })); sc.add('gs' + id, [-22, y + 14], gauge(-22, y + 12, v.sc, v.sc === max)); sc.add('gh' + id, [-22, y + 4], gauge(-22, y + 3, v.hmi, v.hmi === max)); };
    arm(66, 0); if (v.two > 0.5) arm(-12 - 6, 1); else sc.add('sc1', [-34, -18], C('noarm', () => pad(-36, -18, 22, 38)));
    sc.add('pc', [-24, -84], cubicle(-32, -92, 16, 16, 34, { bare: 1, extra: (F) => lcd(F, 3, 13, 22, 29) + lamp(F, 8, 16, 1, 'data') })); sc.add('ms', [-44, -84], mast(-46, -84, 58)); sc.add('gp', [-10, -84], gauge(-12, -90, v.pc, v.pc === max));
    sc.lab('bc', [38, 60, 28], 'Bay controllers (segment 1)', 50, 84);
    sc.lab('cp', [0, 0, 12], 'Star coupler (segment 2)', 150, 96);
    sc.lab('st', [-36, 60, 33], 'Station controller and HMI (segment 3)', -20, -92);
    sc.lab('pc', [-24, -84, 34], 'Protocol converter (segment 4)', 50, -30);
    sc.lab('g', [-20, 71, 3 + 30 * v.hmi], 'Column height: share of failures', -60, 104);
  },
};

D.p11b = {
  pts: [...B(-76, -90, 142, 180, -11, 0), [-60, 0, 38], [-40, -70, 34]],
  vis: () => ({}),
  draw(v, s, o, sc) {
    sc.add('pl', null, plate({ x: -76, y: -90, w: 142, d: 180 }), { layer: -1 });
    const T = s.top;
    const N = { HMI: [-52, 0], ...(T === 'single' ? { S1: [-4, 0] } : T === 'double' ? { S1: [-10, 34], S2: [-10, -34] } : T === 'cross' ? { T1: [-24, 34], T2: [-24, -34], S1: [8, 44], S2: [8, -44] } : { S0: [-24, 0], S1: [6, 56], S2: [26, 0], S3: [6, -56] }) };
    const ey = [70, 42, 14, -14, -42, -70]; for (let i = 0; i < 6; i++) N['E' + (i + 1)] = [52, ey[i]];
    o.net.links.forEach(([a, b], i) => {
      const cut = o.cut && a === o.cut[0] && b === o.cut[1], dead = a === o.dead || b === o.dead;
      const [ax, ay] = N[a], [bx, by] = N[b]; const z = 0.8 + (i % 3) * 0.9; const m = (ax + bx) / 2;
      const pts = [[ax, ay, z], [bx, by, z]];
      if (cut) { const p = (t) => [ax + (bx - ax) * t, ay + (by - ay) * t, z]; sc.add('l' + i, null, rod([p(0), p(0.42)], 1.2, 'fault') + rod([p(0.58), p(1)], 1.2, 'fault'), { layer: 0.2 }); }
      else sc.add('l' + i, null, pipe(pts, dead ? 'cut' : 'data', 1.2), { layer: 0 });
    });
    sc.add('HMI', [-56, 0], desk(-68, -19, { one: 1 }));
    for (const [n, [x, y]] of Object.entries(N)) { if (n === 'HMI' || n[0] === 'E') continue; const dead = n === o.dead; sc.add(n, [x, y], C('cb' + T + n, () => box(x - 9, y - 12, 18, 24, 0, 2.6, { tone: 'lo' })) + unit(x - 8, y - 11, 16, 22, 2.6, 8, 5, 'x', dead ? '' : 'data') + (dead ? Ln(ring(x, y, 16, 0.3, P), { tone: 'red', className: 'bold' }) : '')); }
    for (let i = 0; i < 6; i++) { const e = 'E' + (i + 1), ok = o.ok.includes(e); sc.add(e, [54, ey[i]], cubicle(46, ey[i] - 8, 13, 16, 30, { bare: 1, extra: (F) => lcd(F, 3, 13, 18, 26, ok) + lamp(F, 8, 12, 1.2, ok ? 'data' : 'red') })); }
    sc.lab('hmi', [-56, 0, 33], 'HMI', -50, -34);
    const f = N.S1; sc.lab('s1', [f[0], f[1], 11], T === 'ring' ? 'Ethernet switch 1' : 'Star coupler 1', T === 'single' ? -110 : -50, T === 'single' ? 70 : 60, s.fail === 'node' ? 'bad' : '');
    sc.lab('e', [52, -70, 30], 'IEDs in the bays', 26, -44);
    if (o.cut) { const [a, b] = o.cut, m = [(N[a][0] + N[b][0]) / 2, (N[a][1] + N[b][1]) / 2, 1]; sc.lab('cut', m, 'Cut fibre', s.fail === 'leaf' ? -20 : -40, s.fail === 'leaf' ? 70 : -60, 'bad'); }
  },
};

D.p12 = {
  az: 42,
  pts: [...B(-104, -56, 206, 112, -11, 0), [-70, 0, 54], [70, 0, 58]],
  vis: (s, o) => ({ c: s.c, e: o.vEnd, v: s.v, off: s.t > 0 ? 1 : 0, p: s.p }),
  draw(v, s, o, sc) {
    sc.add('pl', null, plate({ x: -104, y: -56, w: 206, d: 112 }), { layer: -1 });
    sc.add('w', null, pipe([[-56, 0, 0.8], [-30, 0, 0.8]], 'live', 1.4) + pipe([[-8, 0, 0.8], [18, 0, 0.8]], v.off > 0.5 ? 'cut' : 'live', 1.4), { layer: 0 });
    sc.add('src', [-76, 0], cubicle(-94, -22, 34, 40, 46, { bare: 1, extra: (F) => fdial(F, 14, 32, 10, (v.v - 60) / 100, { n: 20, every: 5 }) + [0, 1, 2].map((i) => fc(F, 30, 38 - i * 9, 2.6, 'fp2', 'mid') + fl(F, [30, 38 - i * 9], [31.6, 39.6 - i * 9], 'hi')).join('') + fr(F, 5, 34, 6, 15, 'fp2', 'mid') + ft(F, 19.5, 8.8, v.v.toFixed(0) + ' V DC', 4.4) }));
    sc.add('sw', [-18, 0], C('swb', () => box(-30, -14, 22, 28, 0, 5, { bevel: 0.5 }) + cyl(-25, 0, 2.4, 5, 5) + cyl(-13, 0, 2.4, 5, 5)) + rod([[-25, 0, 10.6], [-13 + v.off * -2, 0, 10.6 + v.off * 9]], 1.6, v.off > 0.5 ? 'hi' : 'live'));
    // device under test, side open so the storage capacitor shows
    const h = 12 + v.c / 2200 * 22, r = 7.5, x = 46, y = 0;
    let t = C('dut', () => box(14, -40, 80, 78, 0, 3, { tone: 'lo', bevel: 0.4 }) + box(16, -38, 76, 3, 3, 48) + box(16, -35, 3, 70, 3, 9) + box(19, -35, 73, 70, 3, 1.4, { tone: 'lo' }) + box(24, -26, 12, 34, 4.4, 5, { bevel: 0.3 }) + dots(seg([30, -22, 9.4], [30, 4, 9.4], 7), 0.6) + box(26, 16, 32, 14, 4.4, 4, { bevel: 0.3 }) + Ln(ring(36, 23, 3.4, 8.4, P, 18) + ring(48, 23, 3.4, 8.4, P, 18), { tone: 'mid' }));
    t += C('pcb', () => box(26, -34, 60, 3, 4.4, 36, { bevel: 0.2 }) + (() => { const G = faceOf(26, -34, 60, 3, 'y'); return fr(G, 6, 24, 14, 32, 'fp2', 'hi') + [0, 1, 2, 3, 4, 5].map((i) => fr(G, 30 + i * 4.4, 32.4 + i * 4.4, 10, 18, 'fp2', 'mid')).join('') + [0, 1, 2, 3].map((i) => fc(G, 33 + i * 6.4, 28, 2, 'fp2', 'mid', 14)).join(''); })());
    t += cyl(x, y, r, 4.4, h, { tone: 'hi' }) + cyl(x, y, r - 1.2, 4.4 + h, 0.8);
    const q = v.v > 0 ? Math.min(1, v.e / v.v) : 0, hh = h * q; const Fc = [];
    for (let i = 0; i <= 14; i++) { const an = (-40 + 80 * i / 14 + 48) * Math.PI / 180; Fc.push([x + r * Math.cos(an), y + r * Math.sin(an)]); }
    t += `<path class="lvl ${o.ok ? '' : 'red'}" d="${pathOf([...Fc.map(([a, b]) => at([a, b, 4.8])), ...Fc.slice().reverse().map(([a, b]) => at([a, b, 4.8 + hh]))], true)}"/>`;
    t += cyl(x - 3, y, 1, 5.2 + h, 2) + cyl(x + 3, y, 1, 5.2 + h, 2);
    t += C('fp', () => box(88, -35, 4, 70, 3, 16, { bevel: 0.3, tone: 'hi' }));
    const F = faceOf(88, -35, 4, 70, 'x'); t += lcd(F, 8, 34, 7, 16, o.ok) + ft(F, 21, 9.6, T_(o.ok ? 'RUNNING' : 'RESTART'), 4.4, 'hi') + lamp(F, 44, 11.5, 2, o.ok ? 'ok' : 'red');
    sc.add('dut', [54, 0], t);
    sc.lab('src', [-70, 0, 46], 'DC supply with ripple', -40, -46);
    sc.lab('sw', [-20, 0, 18], 'Interruption switch', -90, 84);
    sc.lab('cap', [x, y, 6 + h], 'Storage capacitor', 20, -110);
    sc.lab('dut', [92, 10, 14], 'Bay controller under test', -20, 60);
  },
};

D.p13 = {
  pts: [...B(-48, -106, 98, 214, -11, 0), [-10, 10, 84], [-10, -90, 34]],
  vis: (s, o) => ({ f: o.fill / 100, l: Math.min(36, Math.ceil(o.lost / Math.max(200, s.B / 20))), r: s.r, c: s.c }),
  draw(v, s, o, sc) {
    sc.add('pl', null, plate({ x: -48, y: -106, w: 98, d: 214 }), { layer: -1 });
    sc.add('w1', null, pipe([[0, 66, 0.8], [0, 26, 0.8]], 'data', 0.8 + v.r / 400), { layer: 0 });
    sc.add('w2', null, pipe([[0, -12, 0.8], [0, -60, 0.8]], 'data', 0.8 + v.c / 400), { layer: 0 });
    sc.add('sim', [0, 84], C('sim', () => box(-20, 64, 36, 38, 0, 26, { bevel: 0.7, tone: 'hi' }) + (() => { const F = faceOf(-20, 64, 36, 38, 'x'); let q = fr(F, 2, 36, 2, 24, 'fp', 'lo'); for (let r = 0; r < 3; r++) for (let c = 0; c < 8; c++) q += fc(F, 5 + c * 4, 20 - r * 4.4, 1.1, 'fp2', 'mid', 12); return q + fr(F, 5, 33, 4, 7.6, 'slot', 'mid'); })() + dotKeys(-12, 72, 12, 16, 26)) + fdial(faceOf(-14, 92, 24, 8, 'y'), 12, 14, 7, v.r / 1000, { n: 10, every: 5 }));
    let t = C('bcb', () => box(-22, -12, 44, 38, 0, 10, { bevel: 0.6, tone: 'hi' }) + (() => { const F = faceOf(-22, -12, 44, 38, 'x'); return fr(F, 4, 20, 2.4, 8, 'scr on', 'mid') + [0, 1, 2, 3].map((i) => lamp(F, 25 + i * 3, 5, 0.8, 'data')).join(''); })());
    const H = 62, n = Math.round(v.f * 24); t += cyl(-14, -2, 0.7, 10, H, { crease: 'none', steps: 8 }) + cyl(14, -2, 0.7, 10, H, { crease: 'none', steps: 8 }) + cyl(-14, 20, 0.7, 10, H, { crease: 'none', steps: 8 });
    for (let i = 0; i < n; i++) t += card(-12, 0, 10.6 + i * 2.5, n === 24 && i > 21 ? 'redc' : 'blue', { w: 24, d: 18, h: 1.7 });
    t += cyl(14, 20, 0.7, 10, H, { crease: 'none', steps: 8 }) + box(-17, -5, 34, 28, 10 + H, 2.4, { bevel: 0.4 });
    sc.add('buf', [0, 7], t);
    let sp = ''; const L = Math.round(v.l); for (let i = 0; i < L; i++) sp += card(27 + (i % 2) * 9 + (i * 7 % 3), 30 - (Math.floor(i / 2) % 6) * 9 - (i * 5 % 3), Math.floor(i / 12) * 1.4, 'redc', { w: 8, d: 6, h: 1.1 });
    sc.add('sp', [36, 10], sp);
    sc.add('hmi', [-4, -80], desk(-16, -98, {}));
    sc.lab('sim', [0, 90, 26], 'Test simulator', -60, -44);
    sc.lab('buf', [-14, 10, 74], 'Event buffer in the bay controller', -40, -8);
    sc.lab('hmi', [0, -80, 33], 'Station level event list', 20, -44);
    if (o.lost > 0) sc.lab('lost', [36, 12, 2], 'Lost events', 56, 50, 'bad');
  },
};

D.p14 = {
  az: 42,
  pts: [...B(-108, -54, 218, 112, -11, 0), [-84, -26, 66], [86, 0, 56]],
  vis: (s, o) => ({ r: s.test === 'cont' ? (o.r === Infinity ? 1 : Math.min(1, o.r / 60)) : 1, c: o.trips ? 0 : 1 }),
  draw(v, s, o, sc) {
    sc.add('pl', null, plate({ x: -108, y: -54, w: 218, d: 112 }), { layer: -1 });
    sc.add('cb', [-92, -20], breaker(-88, -26, v.c, { k: 1.1, top: true, bot: v.c > 0.9 }));
    const strip = (x, y, side) => { let q = C(`st${x}`, () => box(x - 9, y - 18, 18, 36, 0, 4, { bevel: 0.4 }) + box(x - 2, y - 16, 4, 32, 4, 1.4)); for (let i = 0; i < 4; i++) { const yy = y - 14 + i * 8; q += box(x - 6, yy, 12, 6, 5.4, 7, { r: 0.4, bevel: 0.3, tone: 'hi' }); const loose = s.fault === 'loose' && side && i === 1; q += loose ? cyl(x + 2, yy + 3, 1.6, 15, 1.4, { lit: true }) + cyl(x + 2, yy + 3, 0.6, 12.4, 2.6, { crease: 'none' }) : cyl(x + 2, yy + 3, 1.6, 12.4, 1); } return q; };
    sc.add('t1', [-52, 14], strip(-52, 14, 0)); sc.add('t2', [58, 14], strip(58, 14, 1));
    const lane = (i) => 3 + i * 8, z = 8;
    let w = ''; for (let i = 0; i < 4; i++) { const y = lane(i), y2 = s.fault === 'cross' && (i === 1 || i === 2) ? lane(3 - i) : y; const cl = i === 1 || i === 2 ? (s.fault === 'cross' ? 'fault' : 'cu') : ''; const mid = [[-46, y, z], [-36, y, 2], [-6, y, 2]], end = [[12, y2, 2], [42, y2, 2], [52, y2, z]]; if (s.fault === 'open' && i === 1) w += rod(mid, 1.4, 'fault') + rod([[6, y, 2], ...end.slice(1)], 1.4, 'fault'); else w += rod([...mid, ...end], 1.4, cl); }
    sc.add('w', [0, 14], w);
    sc.add('cub', [88, -14], cubicle(74, -34, 26, 30, 50, { bare: 1, extra: (F) => lcd(F, 4, 20, 30, 43) + fl(F, [6, 40], [16, 40], 'hi') + fl(F, [6, 37], [13, 37]) + [0, 1, 2, 3].map((i) => lamp(F, 25, 42 - i * 3.4, 0.9, i === 0 && !o.trips ? 'red' : 'off')).join('') + fr(F, 4, 26, 8, 22, 'fp2', 'mid') }));
    sc.add('mt', [8, -30], C('mtb', () => box(-12, -44, 30, 22, 0, 4, { tone: 'lo' })) + cubicle(-10, -42, 26, 18, 34, { front: 'y', bare: 1, extra: (F) => fdial(F, 13, 20, 11, v.r, { n: 12, every: 2, cls: s.fault === 'ok' ? '' : 'red' }) + lcd(F, 5, 21, 3.6, 8) }));
    sc.add('pr', [2, 0], rod([[0, -24, 8], [-20, -20, 1], [-46, -2, 1], [-54, 3, 13.4]], 0.7, 'hi') + rod([[8, -24, 8], [30, -20, 1], [48, 0, 1], [56, 3, 13.4]], 0.7, 'live'), { bias: 20 });
    sc.lab('cb', [-88, -26, 54], 'Breaker with trip coil', -20, -34);
    sc.lab('t1', [-52, 20, 13], 'Terminal box in the yard', -100, 56);
    sc.lab('t2', [58, 20, 13], 'Terminals in the bay cubicle', -20, 84);
    sc.lab('r', [4, -26, 32], 'Test meter', 10, -84);
    sc.lab('cub', [88, -20, 50], 'Bay cubicle', 0, -44);
  },
};

const KEYS = ['station', 'bay', 'relay', 'aux', 'process', 'general', 'iec', 'tools'];
D.p15 = {
  az: 45,
  pts: [...B(-84, -84, 162, 168, -11, 0), [-66, -68, 70], [40, -70, 40]],
  vis: (s, o) => ({ ...Object.fromEntries(KEYS.map((k) => [k, s[k] === 'on' ? 1 : 0])), ...Object.fromEntries(o.open.map((q, i) => ['t' + i, q ? 1 : 0])) }),
  draw(v, s, o, sc) {
    sc.add('pl', null, plate({ x: -84, y: -84, w: 162, d: 168 }), { layer: -1 });
    sc.add('bd', [-62, 0], C('bd', () => box(-70, -72, 16, 144, 0, 5, { bevel: 0.6 }) + box(-66, -68, 6, 136, 5, 58, { bevel: 0.6, tone: 'hi' }) + fr(faceOf(-66, -68, 6, 136, 'x'), 3, 133, 8, 60, 'fp', 'lo')) + (() => {
      const F = faceOf(-66, -68, 6, 136, 'x'); let q = '';
      KEYS.forEach((k, i) => { const u = 17 + (i % 4) * 34, z = i < 4 ? 51 : 27, on = v[k] > 0.5; q += fc(F, u, z + 2, 1.2, 'hub', 'hi', 10); q += on ? fc(F, u, z - 3, 4, 'key', 'lit', 24) + fc(F, u, z - 3, 1.8, 'fp', 'lit', 14) + fr(F, u - 1, u + 1, z - 15, z - 6.8, 'key', 'lit') + fr(F, u + 1, u + 3, z - 14, z - 12.4, 'key', 'lit') + fr(F, u + 1, u + 3.4, z - 11, z - 9.4, 'key', 'lit') : fc(F, u, z - 3, 4, 'ghost', 'faint', 24) + fr(F, u - 1, u + 1, z - 15, z - 6.8, 'ghost', 'faint'); q += ft(F, u - 9, z - 5, String(i + 1), 6, on ? 'hi' : 'lo'); });
      return q;
    })());
    for (let i = 0; i < 8; i++) {
      const x = i < 4 ? -30 : 26, y = 40 - (i % 4) * 34, a = v['t' + i];
      const L = (th) => { const c = Math.cos(th), e = Math.sin(th); return [[x, y, 18], [x, y + 26, 18], [x + 34 * c, y + 26, 18 + 34 * e], [x + 34 * c, y, 18 + 34 * e]]; };
      const T = a * 1.75; const lid = poly3(L(T), 'lid', a > 0.5 ? 'hi' : 'mid');
      const F = faceOf(x, y, 34, 26, 'x');
      const base = C('bx' + i, () => box(x - 1, y - 1, 36, 28, 0, 2, { tone: 'lo' }) + box(x, y, 34, 26, 2, 16, { bevel: 0.4, tone: 'mid' }) + fr(F, 3, 23, 4, 9, 'fp2', 'lo'));
      const inside = a > 0.4 ? poly3([[x + 2, y + 2, 17], [x + 2, y + 24, 17], [x + 32, y + 24, 17], [x + 32, y + 2, 17]], 'inside', 'lo') + card(x + 9, y + 6, 17, 'blue', { w: 16, d: 13, h: 1.4 }) : '';
      sc.add('bx' + i, [x + 17, y + 13], (a > 0.9 ? lid + base + inside : base + inside + lid) + fr(F, 10.5, 15.5, 9, 14.5, 'fp2', 'hi') + fc(F, 13, 12, 1, 'hub', 'hi', 8) + ft(F, 5.4, 10.5, 'ABCDEFGH'[i], 5, a > 0.5 ? 'hi' : 'lo'));
    }
    sc.lab('mods', [-60, 60, 62], 'Training modules 1 to 8', -30, -36);
    sc.lab('tasks', [60, 60, 10], 'Jobs A to H, unlocked or locked', -50, 60);
  },
};

D.p16 = {
  az: 45,
  pts: [...B(-30, -112, 64, 226, -11, 0), [-6, 0, 58], [0, -100, 40]],
  vis: (s, o) => ({ at: s.at, k: s.share / 100, add: o.add }),
  draw(v, s, o, sc) {
    sc.add('pl', null, plate({ x: -30, y: -112, w: 64, d: 226 }), { layer: -1 });
    sc.add('rl', null, C('rl', () => box(14, -106, 3, 214, 0, 2.4) + box(25, -106, 3, 214, 0, 2.4) + (() => { let q = ''; for (let i = 0; i < 20; i++) q += box(11.5, -104 + i * 11, 19, 2.6, -0.02, 0.8, { tone: 'lo', r: 0.2 }); return q; })() + box(14, -106, 3, 214, 0.8, 2.4) + box(25, -106, 3, 214, 0.8, 2.4)), { layer: 0 });
    for (let i = 0; i < 8; i++) {
      const y = 92 - i * 27, h = 4 + WEEKS[i] * 2.2, redo = i >= s.in - 1 && i < s.at - 1, done = i < s.at - 1;
      const F = faceOf(-20, y - 9, 24, 20, 'x');
      let t = C('sb' + i, () => box(-22, y - 11, 28, 24, 0, 2, { tone: 'lo' }) + box(-20, y - 9, 24, 20, 2, h, { bevel: 0.5, tone: 'hi' }) + fr(F, 2.4, 17.6, 3.6, Math.min(h, 14) , 'fp', 'lo')) + ft(F, 10, 5.4, String(i + 1), 6.4, done ? 'hi' : 'mid');
      if (redo) t += `<g class="redo">` + box(-20, y - 9, 24, 20, 2 + h + 0.6, Math.max(0.4, WEEKS[i] * 2.2 * v.k), { bevel: 0.4, lit: true }) + '</g>';
      sc.add('sg' + i, [-8, y], t);
    }
    const ty = 92 - (v.at - 1) * 27;
    sc.add('tr', [21, ty], box(13, ty - 9, 16, 20, 5, 2.4, { bevel: 0.4 }) + [[14.6, ty - 6], [27, ty - 6], [14.6, ty + 7], [27, ty + 7]].map(([a, b]) => cyl(a, b, 1.6, 3.2, 1.8, { steps: 10 })).join('') + box(15, ty - 6, 12, 14, 7.4, 10, { bevel: 0.5, tone: 'hi', lit: true }) + Ln(ring(21, ty + 1, 3, 17.4, P, 18), { tone: 'red', className: 'bold' }));
    sc.lab('spec', [-8, 92, 18], '1 Specification', -50, -40);
    sc.lab('eng', [-8, 11, 42], '4 Design and engineering', -96, -32);
    sc.lab('fat', [-8, -70, 13], '6 Factory tests', -70, -74);
    sc.lab('com', [-8, -97, 20], '8 Commissioning', 14, -48);
    sc.lab('tr', [27, ty, 16], 'Missing requirement found here', 44, 50, 'bad');
    if (o.add > 0) sc.lab('redo', [4, 92 - (s.in - 1) * 27, 2 + 4 + WEEKS[s.in - 1] * 2.2 * (1 + v.k)], 'Work done again', s.in === 1 ? 50 : -20, s.in === 1 ? -70 : -60, 'bad');
  },
};

D.p17 = {
  az: 45,
  pts: [...B(-62, -62, 124, 124, -11, 0), [-40, -40, 122], [40, 40, 100]],
  vis: (s, o) => ({ a: o.c1, b: o.c2, c: o.c3, d: o.c4, l: o.left }),
  draw(v, s, o, sc) {
    sc.add('pl', null, plate({ x: -62, y: -62, w: 124, d: 124 }), { layer: -1 });
    const posts = [[-36, -36], [36, -36], [-36, 36], [36, 36]], H = 112;
    posts.slice(0, 3).forEach(([x, y], i) => sc.add('po' + i, [x, y], C('po' + i, () => pad(x, y, 11, 11) + post(x, y, 2, H, 4)), { layer: i ? 1 : 0, bias: -200 }));
    const balls = (n, z, red) => { let q = ''; const N = Math.min(80, Math.round(n)); const pts = []; for (let i = 0; i < N; i++) { const l = Math.floor(i / 49), k = (i * 17) % 49; pts.push([-24 + (k % 7) * 8 + l * 2, -24 + Math.floor(k / 7) * 8 + l * 2, z + 2.2 + l * 3.6]); } pts.sort((a, b) => depthOf(a, P) - depthOf(b, P)); const r = 2.2 * P.scale * 1.265; for (const p of pts) { const [a, b] = at(p); q += `<circle class="ball ${red ? 'red' : ''}" cx="${a.toFixed(1)}" cy="${b.toFixed(1)}" r="${r.toFixed(1)}"/><circle class="shine" cx="${(a - r * 0.3).toFixed(1)}" cy="${(b - r * 0.35).toFixed(1)}" r="${(r * 0.28).toFixed(1)}"/>`; } return q; };
    const tray = (i, z, n, eff) => {
      const T = { x: -34, y: -34, w: 68, d: 68 };
      let t = C('ty' + i, () => box(T.x, T.y, T.w, T.d, z, 1.4, { bevel: 0.3, r: 2 }) + box(T.x, T.y, T.w, 2, z + 1.4, 6) + box(T.x, T.y, 2, T.d, z + 1.4, 6));
      const g = 11 - Math.round(eff / 90 * 7), pt = []; for (let a = 0; a < g; a++) for (let b = 0; b < g; b++) pt.push([-28 + a * 56 / (g - 1 || 1), -28 + b * 56 / (g - 1 || 1), z + 1.4]);
      t += dots(pt, 1.2, 'mid') + balls(n, z + 1.4, false) + C('tf' + i, () => box(T.x + T.w - 2, T.y, 2, T.d, z + 1.4, 3) + box(T.x, T.y + T.d - 2, T.w, 2, z + 1.4, 3));
      sc.add('ty' + i, [0, 0], t, { layer: 2 + i });
    };
    let pan = C('pan', () => box(-30, -30, 60, 60, 0, 3, { bevel: 0.5, tone: 'lo' }) + box(-30, -30, 60, 2, 3, 7) + box(-30, -30, 2, 60, 3, 7)) + balls(Math.ceil(v.l - 0.05), 3, true) + C('panf', () => box(28, -30, 2, 60, 3, 4) + box(-30, 28, 60, 2, 3, 4));
    sc.add('pan', [0, 0], pan, { layer: 1.5 });
    tray(0, 22, v.d, s.e4); tray(1, 46, v.c, s.e3); tray(2, 70, v.b, s.e2); tray(3, 94, v.a, s.e1);
    sc.add('po3', [36, 36], C('po3', () => pad(36, 36, 11, 11) + post(36, 36, 2, H, 4)), { layer: 9 });
    sc.lab('e1', [-34, 30, 98], 'Design review', -90, 0); sc.lab('e2', [-34, 30, 74], 'Cubicle inspection', -90, 0); sc.lab('e3', [-34, 30, 50], 'Factory acceptance test', -90, 0); sc.lab('e4', [-34, 30, 26], 'Commissioning', -90, 0);
    sc.lab('left', [30, -10, 7], 'Defects that reach service', 90, 30, 'bad');
  },
};

D.p18 = {
  pts: [...B(-60, -112, 116, 226, -11, 0), [-30, 90, 52], [-40, -90, 34]],
  vis: (s, o) => ({ m: o.match }),
  draw(v, s, o, sc) {
    sc.add('pl', null, plate({ x: -60, y: -112, w: 116, d: 226 }), { layer: -1 });
    const press = (x, y, name, on) => C(`pr${x},${y}`, () => box(x - 13, y - 13, 26, 26, 0, 8, { bevel: 0.6 }) + box(x - 12, y - 12, 4, 4, 8, 26) + box(x - 12, y + 8, 4, 4, 8, 26) + box(x - 13, y - 13, 26, 26, 32, 9, { bevel: 0.7, tone: 'hi' }) + cyl(x, y, 3, 41, 6) + cyl(x, y, 6, 47, 2)) + box(x - 8, y - 8, 16, 16, on ? 14 : 22, on ? 18 : 10, { bevel: 0.3 }) + ft(faceOf(x - 13, y - 13, 26, 26, 'x'), 13, 34.4, name, 6, 'hi') + lamp(faceOf(x - 13, y - 13, 26, 26, 'x'), 22, 4, 1.2, on ? 'ok' : 'red');
    sc.add('b1', null, pipe([[0, 80, 0.8], [0, 30, 0.8]], o.ssd ? 'data' : 'cut', 1.6) + pipe([[-40, 26, 0.8], [0, 26, 0.8]], o.icd === s.n ? 'data' : 'cut', 1.6) + pipe([[0, 26, 0.8], [0, -34, 0.8]], o.scd ? 'data' : 'cut', 1.6) + pipe([[-46, -34, 0.8], [56, -34, 0.8]], o.scd ? 'data' : 'cut', 1.6), { layer: 0 });
    sc.add('sld', [24, 96], o.ssd ? card(18, 86, 0, 'blue', { w: 20, d: 20, h: 1.2 }) : C('nosld', () => Ln(planOutline({ x: 18, y: 86, w: 20, d: 20, r: 0.5 }, 0.1, P), { tone: 'red', className: 'bold' })));
    sc.add('sst', [0, 92], press(0, 92, 'SST', !!o.ssd));
    if (o.ssd) sc.add('ssd', [0, 60], card(-5, 54, 2, 'blue', { w: 10, d: 13, h: 1.4 }));
    let q = C('icdb', () => box(-54, 12, 18, 26, 0, 3, { tone: 'lo' })); for (let i = 0; i < s.n; i++) q += (i < o.icd ? card(-51, 16, 3 + i * 3, 'blue', { w: 12, d: 18, h: 1.8 }) : `<g class="tok redc">` + Ln(planOutline({ x: -51, y: 16, w: 12, d: 18, r: 0.4 }, 3 + i * 3, P), { tone: 'red', className: 'bold' }) + '</g>');
    sc.add('icd', [-45, 25], q);
    sc.add('sct', [0, 22], press(0, 20, 'SCT', !!o.scd));
    if (o.scd) sc.add('scd', [0, -14], card(-6, -20, 2, 'blue', { w: 12, d: 14, h: 2.2 }));
    for (let i = 0; i < s.n; i++) {
      const x = -46 + (i % 4) * 30, y = i < 4 ? -56 : -94, last = i === 0, bad = o.scd && s.chg === 'lone' && last, on = !!o.scd;
      sc.add('wi' + i, null, pipe([[x + (i < 4 ? 0 : 12), -34, 0.6], [x + (i < 4 ? 0 : 12), y + 8, 0.6]], on ? 'data' : 'cut', 0.9), { layer: 0 });
      sc.add('ied' + i, [x, y], cubicle(x - 8, y - 8, 16, 14, 28, { bare: 1, extra: (F) => lcd(F, 3, 11, 17, 24, on) + lamp(F, 7, 12, 1.3, !on ? 'off' : bad ? 'red' : 'ok') }) + (on ? card(x - 4, y - 5, 28, bad ? 'redc' : 'blue', { w: 8, d: 8, h: 1.4 }) : ''));
    }
    if (o.scd && s.chg === 'back') sc.add('iid', [30, -8], pipe([[44, -50, 0.8], [44, 20, 0.8], [13, 20, 0.8]], 'live', 1.4) + card(38, -14, 1.6, 'blue', { w: 12, d: 12, h: 1.4 }));
    sc.lab('sld', [30, 96, 1], 'Single-line diagram', -30, 44, o.ssd ? '' : 'bad');
    sc.lab('sst', [0, 92, 49], 'System specification tool', -40, -26);
    sc.lab('icd', [-45, 25, 4 + s.n * 3], 'Device files (ICD), one per IED', -90, -50, o.icd < s.n ? 'bad' : '');
    sc.lab('sct', [0, 20, 49], 'System configuration tool', -30, -86);
    sc.lab('ied', [-46 + 8, -56, 30], 'IEDs with their CID files', 40, -76);
    if (o.scd && s.chg === 'back') sc.lab('iid', [44, -8, 3], 'IID file sent back', 50, 40);
    if (o.scd && s.chg === 'lone') sc.lab('bad', [-46, -56, 30], 'No longer matches the SCD', -60, 90, 'bad');
  },
};

D.p19 = {
  az: 45,
  pts: [...B(-50, -110, 98, 220, -11, 0), [-20, 88, 66], [-20, -88, 66]],
  vis: (s, o) => ({ d: s.d, m: o.meas, p: o.p }),
  draw(v, s, o, sc) {
    sc.add('pl', null, plate({ x: -50, y: -110, w: 98, d: 220 }), { layer: -1 });
    for (const [id, y] of [['a', 88], ['b', -88]]) { sc.add('g' + id, [-30, y], gantry(-30, y, 26, 58, 'x')); }
    const pts = (x) => Array.from({ length: 13 }, (_, i) => { const t = i / 12; return [x, 88 - 176 * t, 60 - 60 * t * (1 - t) * 0.9]; });
    [-40, -30, -20].forEach((x, i) => sc.add('ln' + i, [-30, 0], rod(pts(x), 0.8, 'live'), { layer: 0.5 }));
    const pmu = (id, y, ang, clk) => { sc.add('v' + id, [-6, y], vt(-6, y - 14, 20)); sc.add('p' + id, [14, y], cubicle(6, y - 14, 18, 30, 48, { bare: 1, extra: (F) => fdial(F, 15, 32, 12, ang / 360, { full: 1, n: 36, every: 3 }) + (clk !== null ? `<path class="iso-line ref" data-free d="${pathOf([at(F.p(15, 32)), at(F.p(15 + 9 * Math.sin(clk * Math.PI / 180), 32 + 9 * Math.cos(clk * Math.PI / 180)))])}"/>` : '') + lcd(F, 5, 25, 8, 15) + ft(F, 15, 9.8, n1(ang) + '°', 4.4) })); };
    pmu('a', 82, 0, null); pmu('b', -78, -v.m, -v.d);
    sc.add('w', null, pipe([[34, 82, 0.8], [34, -78, 0.8]], 'data', 1.3) + pipe([[24, 82, 0.8], [34, 82, 0.8]], 'data', 1.3) + pipe([[24, -78, 0.8], [34, -78, 0.8]], 'data', 1.3), { layer: 0 });
    sc.add('gps', [-2, 30], mast(-14, 34, 38, { gps: 1 }));
    sc.add('pdc', [14, 0], C('pdcb', () => box(4, -20, 24, 40, 0, 4, { tone: 'lo' })) + unit(6, -18, 20, 36, 4, 9, 8) + unit(6, -18, 20, 36, 13.6, 9, 8) + (() => { const F = faceOf(6, -18, 20, 36, 'x'); return box(6, -18, 20, 36, 23.2, 14, { bevel: 0.4, tone: 'hi' }) + fr(F, 3, 33, 25, 35.4, 'scr on', 'mid') + ft(F, 18, 28, n0(v.p) + ' MW', 5.4); })());
    sc.lab('a', [14, 88, 48], 'PMU at station A', -70, -34);
    sc.lab('line', [-30, 6, 47], 'Transmission line', -50, -56);
    sc.lab('b', [16, -78, 46], 'PMU at station B', 60, 20);
    sc.lab('pdc', [26, 0, 30], 'Phasor data concentrator', 70, 66);
    sc.lab('gps', [-14, 34, 50], 'GPS time', -80, -70);
  },
};
