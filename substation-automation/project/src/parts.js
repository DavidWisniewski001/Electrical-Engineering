// Parts library on top of the anatomy kit. P is the camera of the figure being drawn.
let P = null, FIG = '';
const memo = new Map();
const C = (key, fn) => { const k = FIG + '|' + key; if (!memo.has(k)) memo.set(k, fn()); return memo.get(k); };
const S = solidSvg, Ln = lineSvg, at = (p) => iso(p, P);
const box = (x, y, w, d, z, h, o = {}) => S(slabOf({ x, y, w, d, r: o.r ?? 0.8 }, z, h, P, o.steps ?? 3, o.bevel ?? 0), { tone: 'mid', ...o });
const cyl = (x, y, r, z, h, o = {}) => S(cylinder(x, y, r, z, h, P, o.steps ?? (r < 3 ? 16 : 28), o.bevel ?? 0), { tone: 'mid', ...o });
const poly3 = (pts, cls = '', tone = 'mid', style = '') => `<path class="iso-line ${cls}" data-tone="${tone}" d="${pathOf(pts.map(at), true)}" style="${style}"/>`;
const wpx = (w) => (w * P.scale * 1.265).toFixed(2);
const rod = (pts, w = 1.2, cls = '') => { const d = pathOf(pts.map(at)); return `<path class="rod rod-o ${cls}" d="${d}" style="stroke-width:${(+wpx(w) + 1.3).toFixed(2)}"/><path class="rod rod-i ${cls}" d="${d}" style="stroke-width:${wpx(w)}"/>`; };
const pipe = (pts, cls = '', w = 1.1) => rod(pts, w, cls);
const dots = (pts, size = 0.45, tone = 'mid') => dotsSvg(pts.map(at), { size, tone });

// A vertical face to draw on: u runs left to right as seen, z up.
const faceOf = (x, y, w, d, front) => front === 'x' ? { p: (u, z) => [x + w, y + d - u, z], W: d, side: 'right', q: (u) => [x + w, y + d - u] } : { p: (u, z) => [x + u, y + d, z], W: w, side: 'left', q: (u) => [x + u, y + d] };
const fr = (F, u0, u1, z0, z1, cls = 'fp', tone = 'mid') => poly3([F.p(u0, z0), F.p(u1, z0), F.p(u1, z1), F.p(u0, z1)], cls, tone);
const fl = (F, a, b, tone = 'lo', cls = '') => `<path class="iso-line ${cls}" data-tone="${tone}" data-free d="${pathOf([at(F.p(...a)), at(F.p(...b))])}"/>`;
const fpl = (F, pts, tone = 'mid', cls = '') => `<path class="iso-line ${cls}" data-tone="${tone}" data-free d="${pathOf(pts.map((q) => at(F.p(...q))))}"/>`;
const fc = (F, u, z, r, cls = 'fp', tone = 'mid', n = 28) => poly3(Array.from({ length: n }, (_, i) => F.p(u + r * Math.sin(i / n * 2 * Math.PI), z + r * Math.cos(i / n * 2 * Math.PI))), cls, tone);
const ft = (F, u, z, text, size = 4, tone = 'hi', anchor = 'middle') => faceTextSvg(sideMatrix(F.q(u), z, P, F.side), String(text), { size, tone, anchor });
const fdial = (F, u, z, r, frac, o = {}) => {
  const span = o.full ? 360 : 270, a0 = o.full ? 0 : -135, n = o.n ?? 27, every = o.every ?? 3;
  const pt = (a, q) => [u + q * Math.sin(a * Math.PI / 180), z + q * Math.cos(a * Math.PI / 180)];
  let s = C(`dial${u}${z}${r}${n}${F.p(0, 0)}`, () => {
    let t = fc(F, u, z, r, 'fp', 'mid', 40) + fc(F, u, z, r * 0.9, 'fpl', 'lo', 40), mi = '', ma = '';
    for (let i = 0; i <= n; i++) { const a = a0 + span * i / n, big = i % every === 0; const d = pathOf([pt(a, r * 0.9), pt(a, r * (big ? 0.72 : 0.8))].map((q) => at(F.p(...q)))); if (big) ma += d; else mi += d; }
    return t + Ln(mi, { tone: 'lo' }) + Ln(ma, { tone: 'mid' });
  });
  if (o.ref !== undefined) s += `<path class="iso-line ref" data-free d="${pathOf([at(F.p(...pt(a0 + span * o.ref, r * 0.9))), at(F.p(...pt(a0 + span * o.ref, r * 0.55)))])}"/>`;
  const a = a0 + span * (o.full ? frac : Math.max(0, Math.min(1, frac)));
  s += `<path class="iso-line needle ${o.cls || ''}" data-tone="lit" data-free d="${pathOf([at(F.p(...pt(a + 180, r * 0.18))), at(F.p(...pt(a, r * 0.8)))])}"/>` + fc(F, u, z, r * 0.09, 'hub', 'hi', 12);
  return s;
};
const lamp = (F, u, z, r, state) => fc(F, u, z, r * 1.35, 'fp', 'mid', 18) + fc(F, u, z, r, 'lamp ' + (state || 'off'), 'mid', 18);

function plate(p, z = 0) {
  return C('plate' + JSON.stringify(p) + z, () => {
    const H = 7, F = 4, PLN = { r: 7, ...p }, o = [];
    o.push(`<path class="iso-halo" d="${haloOf(PLN, z - H - F, H, P)}"/>`);
    const near = (a, b) => depthOf([a[0], a[1], 0], P) - depthOf([b[0], b[1], 0], P);
    for (const [x, y] of corners(PLN, 16).sort(near)) o.push(cyl(x, y, 6, z - H - F, 1.4, { tone: 'lo' }), cyl(x, y, 4.6, z - H - F + 1.4, F - 1.4));
    o.push(S(slabOf(PLN, z - H, H, P, 8, 1.2), { tone: 'mid', inner: Ln(sideSeam(PLN, z - H + 2.4, P, 8), { tone: 'faint' }) }));
    o.push(Ln(planOutline(insetPlan(PLN, 4), z, P), { tone: 'faint' }));
    const sc = corners(PLN, 8);
    o.push(Ln(sc.map(([x, y]) => ring(x, y, 1.8, z, P, 14)).join(''), { tone: 'lo' }), dots(sc.map(([x, y]) => [x, y, z]), 0.5));
    return o.join('');
  });
}
const pad = (x, y, w, d, h = 2) => box(x - w / 2, y - d / 2, w, d, 0, h, { tone: 'lo', r: 1, bevel: 0.4 }) + dots(corners({ x: x - w / 2, y: y - d / 2, w, d }, 1.6).map(([a, b]) => [a, b, h]), 0.4);
const post = (x, y, z, h, w = 4.4) => {
  const n = Math.max(2, Math.round(h / 7)), a = [], b = [], q = w / 2;
  for (let i = 0; i <= n; i++) { const t = z + h * i / n, s = i % 2 ? q : -q; a.push([x + s, y + q, t]); b.push([x + q, y - s, t]); }
  return box(x - q, y - q, w, w, z, h, { r: 0.3, inner: Ln(pathOf(a.map(at)) + pathOf(b.map(at)), { tone: 'lo' }) }) + box(x - q - 1.2, y - q - 1.2, w + 2.4, w + 2.4, z + h, 1.2, { r: 0.6 });
};
const insul = (x, y, z, h, r = 3.2, n = 6) => {
  let s = ''; const st = h / n;
  for (let i = 0; i < n; i++) s += cyl(x, y, r * 0.55, z + i * st, st * 0.62, { tone: 'lo', crease: 'none' }) + cyl(x, y, r, z + i * st + st * 0.62, st * 0.38, { tone: 'mid' });
  return s;
};
// Puffer breaker pole; the upper chamber is drawn cut open so the contacts show. c = 1 closed, 0 open.
function breaker(x, y, c, o = {}) {
  const k = o.k ?? 1, z1 = 12 * k, hI = 13 * k, zc = z1 + 1.2 + hI, H = 17 * k;
  let s = C(`cb${x},${y},${k}`, () => pad(x, y, 13 * k, 13 * k) + post(x, y, 2, z1 - 2, 4.4 * k) + insul(x, y, z1 + 1.2, hI, 3.4 * k, 5)
    + box(x - 3.6 * k, y + 2.6 * k, 7.2 * k, 5 * k, 3, 8 * k, { r: 0.6, bevel: 0.3 }));
  const F = faceOf(x - 3.6 * k, y + 2.6 * k, 7.2 * k, 5 * k, 'y');
  s += fr(F, 1 * k, 6.2 * k, 3 + 4 * k, 3 + 7 * k, c > 0.5 ? 'flag on' : 'flag', 'mid') + fl(F, [1 * k, 3 + 2 * k], [6.2 * k, 3 + 2 * k], 'lo');
  const cls = o.live ? 'live' : '';
  s += cyl(x, y, 5 * k, zc, 1.6 * k, { tone: 'hi' });
  s += cyl(x - 3.4 * k, y - 3.4 * k, 0.5 * k, zc + 1.6 * k, H, { crease: 'none', steps: 8 }) + cyl(x + 3.4 * k, y - 3.4 * k, 0.5 * k, zc + 1.6 * k, H, { crease: 'none', steps: 8 }) + cyl(x - 3.4 * k, y + 3.4 * k, 0.5 * k, zc + 1.6 * k, H, { crease: 'none', steps: 8 });
  const mv = H * (0.30 + 0.32 * c);
  s += `<g class="ct ${o.bot ? 'live' : ''}">` + cyl(x, y, 1.5 * k, zc + 1.6 * k, mv, { tone: 'hi', lit: true, crease: 'lo' }) + '</g>';
  s += `<g class="ct ${o.top ? 'live' : ''}">` + cyl(x, y, 2.5 * k, zc + 1.6 * k + H * 0.6, H * 0.4, { tone: 'hi', crease: 'lo' }) + '</g>';
  s += cyl(x, y, 5 * k, zc + 1.6 * k + H, 1.6 * k, { tone: 'hi' }) + dots([[x - 3, y, 0], [x + 3, y, 0], [x, y + 3, 0]].map(([a, b]) => [a, b, zc + 3.2 * k + H]), 0.4) + cyl(x, y, 1.4 * k, zc + 3.2 * k + H, 1.6 * k);
  if (o.stuck) s += Ln(ring(x, y, 9 * k, 0.2, P), { tone: 'red', className: 'bold' });
  return s;
}
const cbZ = (k = 1) => [12 * k + 1.2 + 13 * k + 0.8 * k, 12 * k + 1.2 + 13 * k + 17 * k + 4.4 * k];
// Disconnector along y: hinge at y, jaw at y + L. a = 0 closed .. 1 open.
function disco(x, y, L, a, o = {}) {
  const z0 = 12, zi = 14, zt = z0 + 1.2 + zi;
  let s = C(`di${x},${y},${L}`, () => pad(x, y, 11, 11) + pad(x, y + L, 11, 11) + post(x, y, 2, z0 - 2) + post(x, y + L, 2, z0 - 2) + box(x - 2, y - 4, 4, L + 8, z0, 1.6, { r: 0.6, bevel: 0.3 })
    + insul(x, y, z0 + 1.6, zi, 2.9, 5) + insul(x, y + L, z0 + 1.6, zi, 2.9, 5) + box(x - 4.5, y + L * 0.5 - 4, 9, 7, 2, 8, { bevel: 0.3 }) + box(x - 0.8, y + L * 0.5, 1.6, 1.6, 10, 2));
  const th = a * 78 * Math.PI / 180, top = zt + 1.6;
  s += cyl(x, y + L, 2, top - 0.6, 1.2) + box(x - 1.8, y + L - 1, 0.9, 3, top + 0.6, 3.2, { r: 0 }) + box(x + 0.9, y + L - 1, 0.9, 3, top + 0.6, 3.2, { r: 0 });
  s += cyl(x, y, 2, top - 0.6, 2.6);
  s += rod([[x, y, top + 1.8], [x, y + L * Math.cos(th), top + 1.8 + L * Math.sin(th)]], 1.6, o.live ? 'live' : 'hi');
  return s;
}
function earthSw(x, y, c, live) { // c = 1 closed: blade reaches up to z 30
  const th = (8 + 82 * c) * Math.PI / 180, L = 24;
  return C(`es${x},${y}`, () => pad(x, y, 9, 9) + box(x - 2, y - 2, 4, 4, 2, 3) + insul(x, y - 6, 2, 25, 2.6, 7) + cyl(x, y - 6, 2, 27, 2)) + rod([[x, y, 5], [x, y - 6 * c + (1 - c) * 0 + L * Math.cos(th), 5 + L * Math.sin(th)]], 1.3, c > 0.5 && live ? 'live' : 'hi') + rod([[x, y, 2], [x + 7, y, 0.4]], 0.7, 'earth');
}
const vt = (x, y, h = 24) => C(`vt${x},${y}${h}`, () => pad(x, y, 11, 11) + post(x, y, 2, 9) + box(x - 4, y - 4, 8, 8, 12, 6, { bevel: 0.4 }) + insul(x, y, 18, h, 3, 8) + cyl(x, y, 3, 18 + h, 2.4) + cyl(x, y, 1, 20.4 + h, 1.6));
const ctr = (x, y, h = 16) => C(`ct${x},${y}${h}`, () => pad(x, y, 11, 11) + post(x, y, 2, 9) + box(x - 4, y - 4, 8, 8, 12, 5, { bevel: 0.4 }) + insul(x, y, 17, h, 2.8, 6) + cyl(x, y, 4.6, 17 + h, 6, { bevel: 0.6 }) + cyl(x, y, 3, 23 + h, 2));
function gantry(x, y, w, h, along = 'x') {
  return C(`ga${x},${y},${w},${h},${along}`, () => { const a = along === 'x' ? [[x - w / 2, y], [x + w / 2, y]] : [[x, y - w / 2], [x, y + w / 2]]; let s = ''; for (const [u, v] of a) s += pad(u, v, 9, 9) + post(u, v, 2, h - 2, 3.6); return s + (along === 'x' ? box(x - w / 2 - 3, y - 2, w + 6, 4, h + 1.2, 3.4, { bevel: 0.3 }) : box(x - 2, y - w / 2 - 3, 4, w + 6, h + 1.2, 3.4, { bevel: 0.3 })); });
}
// Control cubicle. opt: front 'x'|'y', extra(F) drawn on the door.
function cubicle(x, y, w, d, h, o = {}) {
  const fnt = o.front || 'x', F = faceOf(x, y, w, d, fnt), W = F.W;
  const s = C(`cu${x},${y},${w},${d},${h}${fnt}${o.bare || ''}`, () => {
    let t = box(x + 0.8, y + 0.8, w - 1.6, d - 1.6, 0, 2, { tone: 'lo' }) + box(x, y, w, d, 2, h - 2, { r: 0.8, bevel: 0.6, tone: 'hi' });
    t += fr(F, 1.4, W - 1.4, 4, h - 2, 'fp', 'lo');
    const G = faceOf(x, y, w, d, fnt === 'x' ? 'y' : 'x');
    for (let i = 0; i < 4; i++) t += fr(G, G.W * 0.25, G.W * 0.75, h - 8 - i * 2.2, h - 7 - i * 2.2, 'slot', 'lo') + fr(G, G.W * 0.25, G.W * 0.75, 7 + i * 2.2, 8 + i * 2.2, 'slot', 'lo');
    t += dots(corners({ x, y, w, d }, 1.6).map(([a, b]) => [a, b, h]), 0.5);
    if (!o.bare) t += fr(F, W - 3.6, W - 2.6, h * 0.4, h * 0.5, 'fp2', 'mid') + fr(F, 3, W * 0.5, 6, 8.4, 'fpl', 'lo');
    return t;
  });
  return s + (o.extra ? o.extra(F, W, h) : '');
}
const lcd = (F, u0, u1, z0, z1, on = true) => fr(F, u0, u1, z0, z1, 'scr' + (on ? ' on' : ''), 'mid');
// Operator desk with one or two monitors; draw(F) paints each screen.
function desk(x, y, o = {}) {
  const front = o.front || 'x', w = front === 'x' ? 20 : 38, d = front === 'x' ? 38 : 20;
  let s = C(`dk${x},${y}${front}${o.one || ''}`, () => {
    let t = ''; for (const [a, b] of corners({ x, y, w, d }, 2)) t += box(a - 1, b - 1, 2, 2, 0, 13, { tone: 'lo', r: 0.2 });
    t += front === 'x' ? box(x + 2, y + 3, 14, 8, 2, 11, { bevel: 0.3 }) : box(x + 3, y + 2, 8, 14, 2, 11, { bevel: 0.3 });
    t += box(x, y, w, d, 13, 1.6, { bevel: 0.5, tone: 'hi' });
    t += front === 'x' ? box(x + 13, y + 12, 5, 13, 14.6, 0.8, { r: 0.4 }) + dotKeys(x + 13.6, y + 12.8, 3, 10, 15.4) : box(x + 12, y + 13, 13, 5, 14.6, 0.8, { r: 0.4 });
    return t;
  });
  const mon = (mx, my) => { const mw = front === 'x' ? 2 : 17, md = front === 'x' ? 17 : 2; const F = faceOf(mx, my, mw, md, front); return box(mx - 0.5 + mw / 2 - 1, my + md / 2 - 1.5, 3, 3, 14.6, 4) + box(mx, my, mw, md, 18, 13, { bevel: 0.3, tone: 'hi' }) + fr(F, 1, 16, 19.2, 29.8, 'scr on', 'mid') + (o.draw ? o.draw(F) : fl(F, [3, 27], [12, 27]) + fl(F, [3, 24.5], [14, 24.5]) + fl(F, [3, 22], [9, 22])); };
  if (o.one) s += front === 'x' ? mon(x + 6, y + 10.5) : mon(x + 10.5, y + 6); else s += front === 'x' ? mon(x + 6, y + 1) + mon(x + 6, y + 20) : mon(x + 1, y + 6) + mon(x + 20, y + 6);
  return s;
}
const dotKeys = (x, y, a, b, z) => { const p = []; for (let i = 0; i < a; i++) for (let j = 0; j < b; j++) p.push([x + i * 1.6, y + j * 1.2, z]); return dots(p, 0.45); };
function house(x, y, w, d, h, o = {}) {
  return C(`ho${x},${y},${w},${d},${h}`, () => {
    let s = box(x - 1.5, y - 1.5, w + 3, d + 3, 0, 1.6, { tone: 'lo' }) + box(x, y, w, d, 1.6, h, { r: 0.4, tone: 'hi' });
    const Fx = faceOf(x, y, w, d, 'x'), Fy = faceOf(x, y, w, d, 'y');
    for (let u = 4; u + 8 <= d; u += 11) s += fr(Fx, u, u + 7, h * 0.45, h * 0.8, 'scr', 'mid') + fl(Fx, [u + 3.5, h * 0.45], [u + 3.5, h * 0.8]);
    s += fr(Fy, w - 10, w - 4, 1.6, h * 0.72, 'fp2', 'mid') + fc(Fy, w - 5.2, h * 0.36, 0.5, 'hub', 'mid', 8);
    s += box(x - 2.4, y - 2.4, w + 4.8, d + 4.8, h + 1.6, 2, { bevel: 0.5, tone: 'hi' }) + box(x + 4, y + 4, 9, 9, h + 3.6, 5, { bevel: 0.3 }) + Ln(ring(x + 8.5, y + 8.5, 3.2, h + 8.6, P, 20) + ring(x + 8.5, y + 8.5, 1, h + 8.6, P, 10), { tone: 'lo' });
    return s;
  });
}
function mast(x, y, h, o = {}) {
  return C(`ma${x},${y},${h}${o.gps || ''}`, () => { let s = pad(x, y, 13, 13) + post(x, y, 2, h * 0.5, 5) + post(x, y, 3.2 + h * 0.5, h * 0.45, 3.2); const z = 4.4 + h * 0.95; if (o.gps) s += cyl(x, y, 0.9, z, 5) + cyl(x, y, 4, z + 5, 2) + cyl(x, y, 3, z + 7, 1.6) + cyl(x, y, 1.4, z + 8.6, 1); else { const F = faceOf(x - 3, y - 3, 6, 6, 'x'); s += box(x - 1, y - 1, 4, 2, z - 9, 2); s += poly3(Array.from({ length: 28 }, (_, i) => [x + 3.4, y + 6 * Math.sin(i / 28 * 6.283), z - 8 + 6 * Math.cos(i / 28 * 6.283)]), 'fp', 'hi') + poly3(Array.from({ length: 28 }, (_, i) => [x + 3.4, y + 4.4 * Math.sin(i / 28 * 6.283), z - 8 + 4.4 * Math.cos(i / 28 * 6.283)]), 'fpl', 'lo') + rod([[x + 3.4, y, z - 8], [x + 7, y, z - 8]], 0.7, 'hi') + cyl(x, y, 0.6, z, 7); } return s; });
}
// 19 inch network unit
const unit = (x, y, w, d, z, h, n = 8, front = 'x', on = 'data') => { const F = faceOf(x, y, w, d, front); let s = box(x, y, w, d, z, h, { bevel: 0.4, tone: 'hi' }); const st = (F.W - 4) / n; for (let i = 0; i < n; i++) s += fr(F, 2 + i * st, 2 + i * st + st * 0.7, z + h * 0.22, z + h * 0.55, 'slot', 'mid') + (on ? fc(F, 2 + i * st + st * 0.35, z + h * 0.78, h * 0.08, 'lamp ' + on, 'faint', 8) : ''); return s; };
function trafo(x, y, o = {}) {
  return C(`tr${x},${y}`, () => {
    const w = 34, d = 50, h = 34; let s = box(x - 3, y - 3, w + 6, d + 6, 0, 3, { tone: 'lo', bevel: 0.6 }) + box(x + 3, y + 2, 3, d - 4, 3, 2.4) + box(x + w - 6, y + 2, 3, d - 4, 3, 2.4);
    const T = { x, y, w, d, r: 2 };
    s += S(slabOf(T, 5.4, h, P, 4, 0.8), { tone: 'hi', inner: Ln(sideSeam(T, 5.4 + h - 4, P, 4) + sideSeam(T, 12, P, 4), { tone: 'lo' }) });
    s += box(x - 1.4, y - 1.4, w + 2.8, d + 2.8, 5.4 + h, 1.6, { bevel: 0.4, tone: 'hi' });
    for (let i = 0; i < 9; i++) s += box(x + 3 + i * 3.2, y + d + 1, 1.6, 9, 9, 26, { r: 0.3 });
    s += box(x + 2, y + d + 0.4, 30, 1, 33, 1.6) ;
    const z = 7 + h;
    for (let i = 0; i < 3; i++) { s += cyl(x + 9, y + 9 + i * 15, 3.6, z, 2.4) + insul(x + 9, y + 9 + i * 15, z + 2.4, 20, 2.8, 7) + cyl(x + 9, y + 9 + i * 15, 1.2, z + 22.4, 3); }
    for (let i = 0; i < 3; i++) { s += cyl(x + 24, y + 9 + i * 15, 2.8, z, 1.8) + insul(x + 24, y + 9 + i * 15, z + 1.8, 11, 2.2, 4) + cyl(x + 24, y + 9 + i * 15, 1, z + 12.8, 2.4); }
    return s;
  });
}
const card = (x, y, z, cls = '', o = {}) => `<g class="tok ${cls}">` + box(x, y, o.w ?? 6, o.d ?? 8, z, o.h ?? 1, { r: 0.4, tone: 'hi' }) + '</g>';
if (typeof module !== 'undefined') module.exports = {};
