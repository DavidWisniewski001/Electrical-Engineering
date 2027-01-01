// All drawing. The rest of the lesson uses only figures.mount(svg), which returns update(id, ctx):
//   ctx.p control values, ctx.r model results, ctx.t the figure's words from strings.js,
//   ctx.up(key) ' ▲', ' ▼' or '' when that result has just risen, fallen or stayed.
// Built with the anatomy kit: K is the solids and camera (kit/iso-kit.mjs), G the lathe (kit/lathe.mjs).
// Every circuit stands on the same test board, 320 x 200 units. Parts are not to scale.
import * as K from '../kit/iso-kit.mjs';
import * as G from '../kit/lathe.mjs';

const VW = 640, VH = 430;
const BOARD = { x: 0, y: 0, w: 320, d: 200, r: 9 };
const P = K.fitProjection([...K.boxCorners(BOARD, -14, 0), [10, 10, 58], [310, 10, 58]], VW, VH, { pad: 12, azimuth: 63, elevation: 42 });
const V = K.towardViewer(P), PX = Math.hypot(...K.axisVector(P, [1, 0, 0]));
const S = (paths, o) => K.solidSvg(paths, o), L = (d, o) => K.lineSvg(d, o), D = (pts, o) => K.dotsSvg(pts, o);
const at = p => K.iso(p, P), n1 = x => Math.round(x * 10) / 10, lim = (v, a, b) => Math.min(b, Math.max(a, v));
const poly = pts => 'M' + pts.map(p => at(p).map(n1).join(' ')).join('L');
const g = (cls, s) => `<g class="m ${cls}">${s}</g>`;
const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;');
const memo = new Map(), once = (key, make) => { if (!memo.has(key)) { if (memo.size > 600) memo.clear(); memo.set(key, make()); } return memo.get(key); };

/* ---------- the board every circuit stands on ---------- */
const BASE = (() => {
  let s = `<path class="iso-halo" d="${K.haloOf(BOARD, -14, 9, P)}"/>`;
  for (const [x, y] of K.corners(BOARD, 16).sort((a, b) => K.depthOf([...a, 0], P) - K.depthOf([...b, 0], P)))
    s += g('steel', S(K.cylinder(x, y, 7, -14, 1.6, P, 24), { tone: 'lo' }) + S(K.cylinder(x, y, 5, -12.4, 7, P, 24), { tone: 'mid' }) + L(K.sideArc(x, y, 5, -9, P, 16), { tone: 'lo' }));
  s += g('board', S(K.slabOf(BOARD, -5, 5, P, 6, 0.9), { tone: 'mid', inner: L(K.sideSeam(BOARD, -2.5, P, 6), { tone: 'faint' }) }) + L(K.planOutline(K.insetPlan(BOARD, 3.5), 0, P), { tone: 'faint' }));
  for (const [x, y] of K.corners(BOARD, 9)) s += g('steel', S(K.cylinder(x, y, 3.4, 0, 0.6, P, 20), { tone: 'lo' }) + S(K.cylinder(x, y, 2.5, 0.6, 1.2, P, 18), { tone: 'mid' }) + L(K.lineOnTop([x - 1.8, y - 1.7], [x + 1.8, y + 1.7], 1.8, P), { tone: 'hi' }));
  // ruler strip and maker's plate on the near edge
  const strip = { x: 118, y: 189, w: 110, d: 6, r: 1 }, t = K.topTicks(122, 224, 4, 5, 189.8, 0.7, [1.8, 3.4], P);
  s += g('steel', S(K.slabOf(strip, 0, 0.7, P, 3), { tone: 'lo' }) + L(t.minor, { tone: 'lo' }) + L(t.major, { tone: 'mid' }));
  const tag = { x: 250, y: 186.5, w: 34, d: 9.5, r: 1.2 };
  return s + g('steel', S(K.slabOf(tag, 0, 0.7, P, 3), { tone: 'mid' }) + L([0.8, 0.55, 0.7].map((f, i) => K.lineOnTop([253, 189 + i * 2.3], [253 + 28 * f, 189 + i * 2.3], 0.7, P)).join(''), { tone: 'lo', free: true }));
})();

/* ---------- a scene: traces first, then solids in proven order, then labels ---------- */
function scene() {
  const floor = [], items = [], tags = [], needles = [];
  const put = (box, svg, name = '') => items.push({ box, svg, name });
  /** Contact shadow under a part. */
  const shade = (x, y, w, d) => floor.push(`<path class="contact" d="${K.planOutline({ x: x - w / 2 - 1.5, y: y - d / 2 - 1.5, w: w + 3, d: d + 3, r: 3 }, 0, P, 4)}"/>`);
  const cyl = (x, y, r, z, h, st = 20) => K.cylinder(x, y, r, z, h, P, st);
  const box = (x, y, w, d, z0, z1) => [x - w / 2, y - d / 2, z0, x + w / 2, y + d / 2, z1];

  const b = {
    floor, items, tags, needles, put,
    tag(p, name, value = '', anchor = 'middle') { tags.push({ p: at(p), name, value, anchor, lift: anchor === 'middle' && p[2] >= 14 }); },
    /** Copper trace. amps above 0 adds moving marks, faster for more current (log scale). */
    trace(pts, amps = 0, w = 4.6) {
      const d = poly(pts.map(p => [p[0], p[1], 0]));
      floor.push(`<path class="trace" style="stroke-width:${n1(w * PX)}" d="${d}"/>`);
      if (amps > 1e-7) floor.push(`<path class="flow" style="animation-duration:${lim(1.3 - 0.75 * Math.log10(amps / 1e-3), 0.4, 4.5).toFixed(2)}s" d="${d}"/>`);
    },
    pad(x, y, r = 4.4) { floor.push(`<path class="pad" d="${K.ring(x, y, r, 0, P, 20)}"/>` + g('copper', L(K.ring(x, y, r * 0.42, 0, P, 12), { tone: 'mid' }))); },
    /** Part lying on two bent leads. solids(F) draws the body along the axis. */
    axial(x, y, r, len, along, key, solids, reach = 9) {
      const z = r + 3.2, h = len / 2, E = h + reach, dir = along === 'x' ? [1, 0, 0] : [0, 1, 0];
      const e = s => [x + dir[0] * s, y + dir[1] * s];
      b.pad(...e(-E)); b.pad(...e(E)); shade(x, y, along === 'x' ? len : 2 * r, along === 'x' ? 2 * r : len);
      put(along === 'x' ? box(x, y, 2 * E + 2, 2 * r + 1, 0, z + r + 0.3) : box(x, y, 2 * r + 1, 2 * E + 2, 0, z + r + 0.3), once(`${key}|${x}|${y}|${along}`, () => {
        const F = G.frameAlong([x, y, z], dir), post = q => g('steel', S(K.cylinder(q[0], q[1], 1.5, 0, 0.8, P, 12), { tone: 'lo' }) + S(K.cylinder(q[0], q[1], 0.95, 0.8, z, P, 10), { tone: 'mid' }));
        const lead = (a, c) => g('steel', S(G.disc(a, c, 0.95, F, P), { tone: 'mid' }));
        return post(e(-E)) + lead(-E, -h) + solids(F, h) + lead(h, E) + post(e(E));
      }), key);
      return z + r;
    },
    /** Resistor with the real colour code of its value, to two digits, and a gold tolerance band. */
    resistor(x, y, ohms, along = 'x') {
      if (!(ohms >= 1)) { b.trace(along === 'x' ? [[x - 24, y], [x + 24, y]] : [[x, y - 24], [x, y + 24]]); return 2; }
      let e = Math.floor(Math.log10(ohms) + 1e-9) - 1, m = Math.round(ohms / 10 ** e); if (m >= 100) { m = Math.round(m / 10); e++; }
      const code = [Math.floor(m / 10), m % 10, e];
      return b.axial(x, y, 5.6, 27, along, 'R' + code, (F, h) => {
        let s = g('ceramic', S(G.solidOf([[-h, 3.6], [-h, 4.8], [-h + 1.2, 5.6], [-h + 6.2, 5.6], [-h + 7.4, 4.7], [h - 7.4, 4.7], [h - 6.2, 5.6], [h - 1.2, 5.6], [h, 4.8], [h, 3.6]], F, P), { tone: 'hi' }));
        const bands = [[-10.2, 5.75, code[0]], [-4.6, 4.9, code[1]], [0.4, 4.9, code[2]], [9, 5.75, 'g']];
        for (const [c, r, k] of bands) s += g('band-' + k, S(G.disc(c - 1.25, c + 1.25, r, F, P), { tone: 'lo' }));
        return s;
      });
    },
    /** Glass diode. dir 1 puts the cathode band at the + end of the axis. */
    diode(x, y, along, dir = 1, { zener = false, off = false, heat = 0 } = {}) {
      const k = Math.round(lim(heat, 0, 1) * 6);
      if (k) { const [cx, cy] = at([x, y, 7]); floor.push(`<ellipse class="heat" cx="${n1(cx)}" cy="${n1(cy)}" rx="${26 + 5 * k}" ry="${17 + 3 * k}" opacity="${n1(0.12 * k + 0.1)}"/>`); }
      const n = items.length;
      const top = b.axial(x, y, 4.8, 20, along, `D${dir}${zener}${k > 3}`, (F, h) =>
        g(zener ? 'glass-z' : 'glass', S(G.solidOf([[-h, 2.4], [-h + 1.4, 4.4, 1], [-h + 3, 4.8, 1], [h - 3, 4.8, 1], [h - 1.4, 4.4, 1], [h, 2.4]], F, P), { tone: 'hi' })) + g('steel', S(G.disc(-1.6, 1.6, 4.95, F, P), { tone: 'mid' })) + g('black', S(G.disc(dir * 6 - 1.5, dir * 6 + 1.5, 4.95, F, P), { tone: 'lo' })));
      if (off) items[n].svg = `<g opacity=".25">${items[n].svg}</g>`;
      return top;
    },
    /** Standing electrolytic can: size follows capacitance on a log scale. */
    can(x, y, C) {
      const k = Math.round(lim(Math.log10(C / 1e-6) / 3.4, 0, 1) * 40) / 40, r = 7 + 9 * k, h = 16 + 34 * k;
      shade(x, y, 2 * r, 2 * r);
      put(box(x, y, 2 * r + 2, 2 * r + 2, 0, h + 2), once(`can${k}|${x}|${y}`, () => {
        const a = Math.atan2(V[1], V[0]) - 0.55, st = [a - 0.2, a + 0.2].map(q => [x + Math.cos(q) * r, y + Math.sin(q) * r]);
        return g('black', S(cyl(x, y, r + 0.9, 0, 1.6, 32), { tone: 'lo' })) + g('sleeve', S(K.cylinder(x, y, r, 1.6, h, P, 48, 0.8), { tone: 'hi', inner: L(K.sideArc(x, y, r, 1.6 + h * 0.08, P, 32) + K.sideArc(x, y, r, 1.6 + h * 0.93, P, 32), { tone: 'lo' }) })) +
          `<path class="stripe" d="${poly([[...st[0], 1.6 + h * 0.08], [...st[0], 1.6 + h * 0.93], [...st[1], 1.6 + h * 0.93], [...st[1], 1.6 + h * 0.08]])}Z"/>` +
          g('steel', S(cyl(x, y, r * 0.8, h + 1.6, 0.4, 32), { tone: 'mid' }) + L(K.lineOnTop([x - r * 0.8, y], [x + r * 0.8, y], h + 2, P) + K.lineOnTop([x, y - r * 0.8], [x, y + r * 0.8], h + 2, P), { tone: 'lo' }));
      }), 'can');
      return h + 2;
    },
    capAxial(x, y, along = 'x') {
      return b.axial(x, y, 5, 18, along, 'cap', (F, h) => g('sleeve', S(G.solidOf([[-h, 4], [-h + 1, 5], [h - 1, 5], [h, 4]], F, P), { tone: 'hi' })) + g('white', S(G.disc(-6.6, -4.6, 5.1, F, P), { tone: 'lo' })) + g('steel', S(G.disc(h - 0.4, h + 0.2, 3.6, F, P), { tone: 'mid' })), 7);
    },
    /** Insulated wire link that carries one trace over another. */
    jumper(x, y, along) { return b.axial(x, y, 1.7, 8, along, 'jumper', (F, h) => g('yellow', S(G.disc(-h, h, 1.7, F, P), { tone: 'mid' })), 4); },
    /** Metal-can transistor. Leads fan out to pads at top (y-24), base side (x-24) and bottom (y+24). */
    transistor(x, y, name, hot) {
      for (const [dx, dy] of [[0, -24], [-24, 0], [0, 24]]) { b.pad(x + dx, y + dy); b.trace([[x + dx, y + dy], [x + dx * 0.3, y + dy * 0.3]], 0, 2.6); }
      shade(x, y, 28, 28);
      put(box(x, y, 30, 30, 0, 22), once(`Q${name}${hot}|${x}|${y}`, () => {
        const legs = [[0, -6], [-6, 0], [0, 6]].map(([dx, dy]) => S(cyl(x + dx, y + dy, 1, 0, 6, 10), { tone: 'mid' })).join('');
        const a = Math.atan2(V[1], V[0]) + 0.75, tab = { x: x + Math.cos(a) * 14.4 - 2.2, y: y + Math.sin(a) * 14.4 - 2.2, w: 4.4, d: 4.4, r: 0.8 };
        return g('steel', legs + S(K.slabOf(tab, 5, 1.6, P, 2), { tone: 'mid' }) + S(cyl(x, y, 14, 5, 1.8, 48), { tone: 'mid' })) + g(hot ? 'hot' : 'steel', S(K.cylinder(x, y, 11.6, 6.8, 13.4, P, 56, 0.9), { tone: 'hi', inner: L(K.sideArc(x, y, 11.6, 9, P, 32), { tone: 'lo' }) }) + L(K.ring(x, y, 9.8, 20.2, P, 40), { tone: 'faint' }) +
          K.faceTextSvg(K.topMatrix([x, y + 2], 20.2, P, 'x'), name, { size: 5.4, tone: 'hi', anchor: 'middle' }));
      }), 'transistor');
      return 21;
    },
    /** Eight-pin op amp, 44 x 40. Pins 1-4 at x-30, 5-8 at x+30, rows at y -18, -6, 6, 18. */
    dip8(x, y) {
      for (const sx of [-30, 30]) for (const dy of [-18, -6, 6, 18]) b.pad(x + sx, y + dy, 3.4);
      shade(x, y, 60, 48);
      put(box(x, y, 66, 50, 0, 17), once(`dip|${x}|${y}`, () => {
        const pins = s => [-18, -6, 6, 18].map(dy => S(K.slabOf({ x: x + s * 29 - 1.6, y: y + dy - 2, w: 3.2, d: 4, r: 0.4 }, 0, 8, P, 1), { tone: 'mid' }) + S(K.slabOf({ x: s < 0 ? x - 30.6 : x + 22, y: y + dy - 2, w: 8.6, d: 4, r: 0.4 }, 8, 1.4, P, 1), { tone: 'mid' })).join('');
        const body = { x: x - 22, y: y - 24, w: 44, d: 48, r: 1.4 };
        return g('steel', pins(-1)) + g('black', S(K.slabOf(body, 4, 12, P, 3, 0.7), { tone: 'hi', inner: L(K.sideSeam(body, 9, P, 3), { tone: 'mid' }) }) + L(K.ring(x - 15, y - 17, 2.6, 16, P, 16), { tone: 'lo' }) + L(K.ring(x, y - 21, 3.4, 16, P, 20), { tone: 'faint' }) + K.faceTextSvg(K.topMatrix([x, y + 5], 16, P, 'x'), '741', { size: 12, tone: 'lo', anchor: 'middle' })) + g('steel', pins(1));
      }), 'op amp');
      return 17;
    },
    /** Binding post: where an instrument or another board connects. */
    post(x, y, color) {
      shade(x, y, 10, 10);
      put(box(x, y, 11, 11, 0, 17), once(`post${color}|${x}|${y}`, () => g('steel', S(cyl(x, y, 5.2, 0, 1.4, 24), { tone: 'mid' })) + g(color, S(cyl(x, y, 4.4, 1.4, 5, 24), { tone: 'mid' }) + S(K.cylinder(x, y, 5, 6.4, 6, P, 28, 0.5), { tone: 'hi' }) + L(K.knurl(x, y, 5, 6.4, 12.4, 20, P), { tone: 'lo' })) + g('steel', S(cyl(x, y, 2, 12.4, 3.6, 14), { tone: 'mid' }))), 'post');
    },
    /** Bench source, 48 x 52: display and knob on top, posts at (x+34, y-15) red and (x+34, y+15) black. */
    source(x, y, reading, sine = false) {
      const plan = { x: x - 24, y: y - 27, w: 48, d: 54, r: 3 }, h = 26; shade(x, y, 48, 54);
      put(box(x, y, 50, 56, 0, h + 7), once(`src${reading}${sine}|${x}|${y}`, () => {
        let s = g('case', S(K.slabOf(plan, 1.5, h - 1.5, P, 5, 0.9), { tone: 'hi', inner: L(K.sideSeam(plan, 6, P, 5) + K.sideSeam(plan, h - 4, P, 5), { tone: 'faint' }) }));
        for (let i = 0; i < 5; i++) s += g('case', L(poly([[x - 12 + i * 6, y + 27, 9], [x - 9 + i * 6, y + 27, 9], [x - 9 + i * 6, y + 27, 18], [x - 12 + i * 6, y + 27, 18]]) + 'Z', { tone: 'mid' }));
        const lcd = { x: x - 20, y: y - 23, w: 40, d: 17, r: 1.2 };
        s += g('black', S(K.slabOf(lcd, h, 0.8, P, 2), { tone: 'lo' })) + g('lcd', K.faceTextSvg(K.topMatrix([x + 17.5, y - 10.5], h + 0.8, P, 'x'), esc(reading), { size: Math.min(10.5, 56 / reading.length), tone: 'hi', anchor: 'end' }));
        s += g('black', S(cyl(x + 9, y + 12, 7, h, 1.2, 32), { tone: 'lo' }) + S(K.cylinder(x + 9, y + 12, 5.6, h + 1.2, 5, P, 32, 0.5), { tone: 'hi' }) + L(K.knurl(x + 9, y + 12, 5.6, h + 1.2, h + 6.2, 24, P), { tone: 'lo' })) + g('white', L(K.lineOnTop([x + 9, y + 12], [x + 9, y + 6.4], h + 6.2, P), { tone: 'hi' }));
        if (sine) { const w = []; for (let i = 0; i <= 24; i++) w.push([x - 20 + i * 0.75, y + 12 - 5 * Math.sin(i / 24 * 2 * Math.PI), h]); s += g('case', L(poly(w), { tone: 'hi', free: true })); }
        else s += g('case', L(K.ring(x - 12, y + 12, 3.4, h, P, 20), { tone: 'mid' })) + g('red', S(cyl(x - 12, y + 12, 2.2, h, 1.4, 16), { tone: 'mid' }));
        return s;
      }), 'source');
      b.post(x + 34, y - 15, sine ? 'yellow' : 'red'); b.post(x + 34, y + 15, 'black');
    },
    /** Panel meter, face up. k from 0 to 1 sets the needle, which eases in mount(). */
    meter(x, y, k, name) {
      const R = 27, h = 13; shade(x, y, 2 * R, 2 * R);
      const F0 = Math.atan2(-V[1], -V[0]), dir = t => { const a = F0 + (-1.05 + 2.1 * t); return [Math.cos(a), Math.sin(a)]; };
      const pt = (t, r, z = h) => [x + dir(t)[0] * r, y + dir(t)[1] * r, z], cx = x + V[0] * 9, cy = y + V[1] * 9;
      const q = (t, r) => [cx + dir(t)[0] * r, cy + dir(t)[1] * r, h];
      const face = once(`meter|${x}|${y}`, () => {
        let s = g('black', S(cyl(x, y, R + 2.4, 0, 3, 56), { tone: 'lo' })) + g('black', S(K.cylinder(x, y, R, 3, h - 3, P, 64, 0.9), { tone: 'hi' }) + L(K.knurl(x, y, R, 3, h, 72, P, 0.3), { tone: 'lo' })) + g('white', S(cyl(x, y, R - 2.6, h - 0.05, 0.05, 60), { tone: 'mid' }));
        let mi = '', ma = '', arc = []; for (let i = 0; i <= 40; i++) { const t = i / 40; arc.push(q(t, 25)); if (i % 10) mi += poly([q(t, 25), q(t, i % 5 ? 28 : 29.5)]); else ma += poly([q(t, 25), q(t, 31)]); }
        return s + g('white', L(mi, { tone: 'mid' }) + L(ma, { tone: 'hi' }) + L(poly(arc), { tone: 'hi' }));
      });
      const line = t => poly([q(t, 2), q(t, 28.5)]);
      needles.push({ line, k: lim(Number.isFinite(k) ? k : 0, -0.03, 1.03) });
      put(box(x, y, 2 * R + 5, 2 * R + 5, 0, h + 2), face + `<path class="needle" data-n="${needles.length - 1}" data-free="end" d="${line(lim(k || 0, 0, 1))}"/>` + g('black', S(cyl(cx, cy, 3.4, h, 1.6, 20), { tone: 'hi' }) + L(K.lineOnTop([cx - 2.4, cy], [cx + 2.4, cy], h + 1.6, P), { tone: 'lo' })), name || 'meter');
      return h;
    },
    /** Oscilloscope, 78 x 34 x 54, screen on its near face. traces: [{ f: 0..1 -> -1..1, cls }] */
    scope(x, y, traces) {
      const w = 78, d = 32, h = 55, yf = y + d / 2, plan = { x: x - w / 2, y: y - d / 2, w, d, r: 3 }; shade(x, y, w, d);
      const X0 = x - 35, XW = 54, Z0 = 9, ZH = 40, sp = (u, v) => [X0 + u * XW, yf, Z0 + (0.5 + v / 2) * ZH];
      const body = once(`scope|${x}|${y}`, () => {
        let s = g('black', S(K.slabOf({ x: x - 34, y: y - 12, w: 68, d: 26, r: 2 }, 0, 2.5, P, 2), { tone: 'lo' })) + g('case', S(K.slabOf(plan, 2.5, h - 2.5, P, 5, 0.9), { tone: 'hi' }));
        for (let i = 0; i < 9; i++) s += g('case', L(K.planOutline({ x: x - 26 + i * 6, y: y - 9, w: 2.6, d: 16, r: 1.2 }, h, P, 3), { tone: 'mid' }));
        s += `<path class="glass" d="${poly([sp(0, -1), sp(1, -1), sp(1, 1), sp(0, 1)])}Z"/>`;
        let gr = ''; for (let i = 1; i < 6; i++) gr += poly([sp(i / 6, -1), sp(i / 6, 1)]); for (let i = 1; i < 4; i++) gr += poly([sp(0, i / 2 - 1), sp(1, i / 2 - 1)]);
        s += `<path class="graticule" d="${gr}"/>` + g('case', L(poly([sp(0, -1), sp(1, -1), sp(1, 1), sp(0, 1)]) + 'Z', { tone: 'hi' }));
        for (const [i, z] of [42, 29, 16].entries()) { const F = G.frameAlong([x + 29.5, yf, z], [0, 1, 0]); s += g('black', S(G.disc(0, 4, i === 2 ? 2.8 : 4.4, F, P), { tone: 'hi' })); }
        return s;
      });
      const lines = traces.map(({ f, cls }) => { const pts = []; for (let i = 0; i <= 90; i++) pts.push(sp(i / 90, lim(f(i / 90), -0.99, 0.99))); return `<path class="${cls}" d="${poly(pts)}"/>`; }).join('');
      put(box(x, y, w + 1, d + 9, 0, h), body + lines, 'scope');
      return h;
    },
    battery(x, y) {
      const plan = { x: x - 30, y: y - 19, w: 60, d: 38, r: 2.5 }; shade(x, y, 60, 38);
      put(box(x, y, 61, 39, 0, 43), once(`bat|${x}|${y}`, () => {
        let s = g('black', S(K.slabOf(plan, 0, 28, P, 4, 0.6), { tone: 'hi', inner: L(K.sideSeam(plan, 5, P, 4), { tone: 'mid' }) })) + g('case', S(K.slabOf(K.insetPlan(plan, -0.4), 28, 6, P, 4, 0.7), { tone: 'hi' }));
        for (let i = 0; i < 6; i++) s += g('black', S(cyl(x - 20 + i * 8, y - 8, 2.8, 34, 1.4, 18), { tone: 'mid' }));
        for (const [dx, c, t] of [[-19, 'red', '+'], [19, 'black', '−']]) s += g('steel', S(cyl(x + dx, y + 8, 4.6, 34, 1.4, 22), { tone: 'mid' }) + S(cyl(x + dx, y + 8, 2.6, 35.4, 6, 16), { tone: 'hi' })) + g(c, S(cyl(x + dx, y + 8, 3.8, 37, 3, 20), { tone: 'hi' })) + g('case', K.faceTextSvg(K.topMatrix([x + dx * 0.45, y + 13], 34, P, 'x'), t, { size: 11, tone: 'hi', anchor: 'middle' }));
        return s;
      }), 'battery');
      return 43;
    },
    transformer(x, y) {
      shade(x, y, 56, 60);
      put(box(x, y, 58, 62, 0, 48), once(`tx|${x}|${y}`, () => {
        const foot = { x: x - 28, y: y - 30, w: 56, d: 60, r: 2 }, core = { x: x - 25, y: y - 11, w: 50, d: 22, r: 0.8 };
        let lam = ''; for (let i = 1; i < 11; i++) lam += K.lineOnTop([x - 25, y - 11 + i * 2], [x + 25, y - 11 + i * 2], 44, P);
        const coil = (yy, cls, n) => { const c = { x: x - 15, y: yy, w: 30, d: 12, r: 3 }; let t = ''; for (let i = 1; i < n; i++) t += K.sideSeam(c, 9 + i * 28 / n, P, 4); return g('white', S(K.slabOf(K.insetPlan(c, -1.6), 7, 2, P, 4), { tone: 'lo' })) + g(cls, S(K.slabOf(c, 9, 28, P, 4), { tone: 'hi', inner: L(t, { tone: 'lo' }) })) + g('white', S(K.slabOf(K.insetPlan(c, -1.6), 37, 2, P, 4), { tone: 'mid' })); };
        let s = g('steel', S(K.slabOf(foot, 0, 3, P, 2, 0.5), { tone: 'lo' })) + coil(y - 25, 'enamel', 14) + g('iron', S(K.slabOf(core, 3, 41, P, 2), { tone: 'hi', inner: L(K.sideSeam(core, 12, P, 2) + K.sideSeam(core, 36, P, 2), { tone: 'mid' }) }) + L(lam, { tone: 'lo' })) + coil(y + 13, 'copper', 9);
        for (const [dx, dy] of [[-21, 26], [21, 26]]) s += g('steel', S(cyl(x + dx, y + dy, 2.4, 3, 1.4, 16), { tone: 'mid' }) + L(K.lineOnTop([x + dx - 1.7, y + dy - 1.7], [x + dx + 1.7, y + dy + 1.7], 4.4, P), { tone: 'hi' }));
        return s;
      }), 'transformer');
      return 48;
    },
    /** Heater block with a thermistor bead in its well. k from 0 to 1 is how hot it is. */
    heater(x, y, k) {
      const plan = { x: x - 27, y: y - 23, w: 54, d: 46, r: 2.5 }; shade(x, y, 54, 46);
      const s = g('alloy', S(K.slabOf(plan, 0, 20, P, 4, 0.8), { tone: 'hi', inner: L([4, 7, 10, 13].map(z => K.sideSeam(plan, z, P, 4)).join(''), { tone: 'lo' }) }) + L(K.planOutline(K.insetPlan(plan, 3), 20, P, 4), { tone: 'faint' }));
      const pins = K.corners(plan, 6).map(([a, c]) => S(cyl(a, c, 2.2, 20, 1.2, 14), { tone: 'mid' })).join('');
      put(box(x, y, 55, 47, 0, 33), `<g style="--c:color-mix(in oklab,#a9b2b4,#ff5a24 ${Math.round(k * 75)}%)">${s}</g>` + g('steel', pins) +
        g('black', S(cyl(x, y, 9.5, 20, 1, 36), { tone: 'lo' })) + g('bead', S(K.cylinder(x, y, 7.6, 21, 6.4, P, 40, 0.9), { tone: 'hi', lit: false }) + L(K.sideArc(x, y, 7.6, 24, P, 28), { tone: 'lo' })) + g('steel', S(cyl(x - 3, y, 0.9, 27.4, 5, 10), { tone: 'mid' }) + S(cyl(x + 3, y, 0.9, 27.4, 5, 10), { tone: 'mid' })), 'thermistor');
      return 33;
    },
    /** One turn is one mains cycle; the bright arc is the part in which current flows. */
    dial(x, y, degrees) {
      const R = 27, h = 9, a0 = Math.atan2(-V[1], -V[0]), half = degrees / 360 * Math.PI, ringAt = (from, to, r) => { const pts = []; for (let i = 0; i <= 40; i++) { const a = a0 + from + (to - from) * i / 40; pts.push([x + Math.cos(a) * r, y + Math.sin(a) * r, h]); } return poly(pts); };
      shade(x, y, 2 * R, 2 * R);
      const t = K.radialTicks(x, y, R - 1.6, 36, 9, h, [2, 4], P);
      put(box(x, y, 2 * R + 4, 2 * R + 4, 0, h + 0.5), g('steel', S(cyl(x, y, R + 1.8, 0, 2.4, 56), { tone: 'lo' })) + g('case', S(K.cylinder(x, y, R, 2.4, h - 2.4, P, 64, 0.8), { tone: 'hi' }) + L(t.minor, { tone: 'lo' }) + L(t.major, { tone: 'hi' })) +
        `<path class="arc-off" d="${ringAt(0, 2 * Math.PI, 17)}"/>` + (degrees > 0 ? `<path class="arc-on" d="${ringAt(-half, half, 17)}"/>` : '') + g('case', K.faceTextSvg(K.topMatrix([x, y + 4], h, P, 'x'), Math.round(degrees) + '°', { size: 11, tone: 'hi', anchor: 'middle' })), 'dial');
      return h;
    },
  };
  return b;
}

/** Painter's order for separate boxes: any plane between two boxes decides which is nearer. */
export function orderItems(items) {
  const n = items.length, after = Array.from({ length: n }, () => []), need = new Array(n).fill(0), clashes = [];
  const flat = items.map(({ box: [x0, y0, z0, x1, y1, z1] }) => { const c = []; for (const x of [x0, x1]) for (const y of [y0, y1]) for (const z of [z0, z1]) c.push(at([x, y, z])); return [Math.min(...c.map(q => q[0])), Math.min(...c.map(q => q[1])), Math.max(...c.map(q => q[0])), Math.max(...c.map(q => q[1]))]; });
  for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) {
    const a = items[i].box, c = items[j].box, axis = [0, 1, 2].find(k => a[k + 3] <= c[k] + 1e-6 || c[k + 3] <= a[k] + 1e-6);
    if (axis === undefined) { clashes.push([items[i].name, items[j].name]); continue; }
    const A = flat[i], C = flat[j]; if (A[2] <= C[0] || C[2] <= A[0] || A[3] <= C[1] || C[3] <= A[1]) continue;
    const toward = axis === 2 ? 1 : V[axis], iNear = (a[axis] >= c[axis + 3] - 1e-6) === toward > 0;
    const [back, front] = iNear ? [j, i] : [i, j]; after[back].push(front); need[front]++;
  }
  const out = [], ready = []; for (let i = 0; i < n; i++) if (!need[i]) ready.push(i);
  while (ready.length) { const i = ready.pop(); out.push(items[i]); for (const j of after[i]) if (!--need[j]) ready.push(j); }
  return { order: out, clashes, cyclic: out.length < n };
}

/* ---------- the ten circuits ---------- */
const board = {
  thermistor(b, { p, r, t, up }) {
    b.trace([[72, 57], [72, 30], [112, 30]], r.I); b.trace([[160, 30], [205, 30], [205, 62]], r.I); b.trace([[205, 118], [205, 165], [72, 165], [72, 87]], r.I);
    b.trace([[205, 30], [258, 30], [258, 66]]); b.trace([[205, 165], [270, 165], [270, 122]]);
    b.source(38, 72, t.volts(p.VS)); b.resistor(136, 30, p.RS); b.heater(205, 90, (p.T - 250) / 150); b.meter(278, 95, r.V / 15);
    b.pad(205, 30); b.pad(205, 165); b.post(258, 30, 'red'); b.post(270, 165, 'black');
    b.tag([136, 30, 28], t.rs, t.ohm(p.RS)); b.tag([198, 126, 0], t.rt, t.ohm(r.RT) + up('RT'), 'end'); b.tag([205, 78, 42], t.block, t.kelvin(p.T)); b.tag([284, 48, 24], t.out, t.v(r.V) + up('V'));
  },
  diode(b, { p, r, t, up }) {
    const i1 = (p.VS - (r.V + r.I * p.R3)) / 50e3;
    b.trace([[72, 57], [72, 30], [86, 30]], i1); b.trace([[132, 30], [168, 30]], r.I); b.trace([[146, 30], [146, 74]], i1 - r.I); b.trace([[146, 122], [146, 165], [72, 165], [72, 87]], i1);
    b.trace([[214, 30], [230, 30], [230, 76]], r.I); b.trace([[230, 116], [230, 165], [146, 165]], r.I); b.trace([[230, 30], [280, 30], [280, 66]]); b.trace([[230, 165], [283, 165], [283, 122]]);
    b.source(38, 72, t.volts(p.VS)); b.resistor(109, 30, 50e3); b.resistor(146, 98, 20e3, 'y'); b.resistor(191, 30, p.R3); b.diode(230, 96, 'y', 1, { heat: p.TC / 100 }); b.meter(285, 95, r.V / 1);
    b.pad(146, 30); b.pad(146, 165); b.pad(230, 30); b.post(230, 165, 'black'); b.post(280, 30, 'red');
    b.tag([109, 30, 26], 'R1', t.ohm(50e3)); b.tag([134, 104, 6], 'R2', t.ohm(20e3), 'end'); b.tag([191, 30, 26], 'R3', t.ohm(p.R3)); b.tag([216, 112, 6], t.d, t.celsius(p.TC), 'end'); b.tag([292, 48, 26], t.out, t.v(r.V) + up('V'));
  },
  charger(b, { p, r, t, up }) {
    b.trace([[72, 57], [72, 30], [96, 30]], r.avg); b.trace([[144, 30], [180, 30]], r.avg); b.trace([[220, 30], [262, 30], [262, 72]], r.avg); b.trace([[299, 72], [299, 165], [72, 165], [72, 87]], r.avg);
    b.source(38, 72, t.volts(p.Vm), true); b.resistor(120, 30, p.R); b.diode(200, 30, 'x', 1, { heat: Math.min(1, r.avg * 4) }); b.battery(280, 92); b.dial(160, 110, r.angle);
    b.pad(262, 30); b.pad(299, 165); b.post(72, 165, 'black'); b.post(180, 165, 'black');
    b.tag([38, 72, 52], t.src, t.peak); b.tag([120, 30, 26], 'R', t.ohm(p.R)); b.tag([200, 30, 26], t.d); b.tag([160, 150, 0], t.dial); b.tag([284, 92, 66], t.batt, t.v(p.VB)); b.tag([258, 150, 0], t.avg, t.a(r.avg) + up('avg'));
  },
  rectifier(b, { p, r, t, up }) {
    const I = r.Iload, off = !p.full;
    b.trace([[52, 68], [96, 68], [96, 40], [118, 40]], I); b.trace([[52, 124], [96, 124], [96, 160], [118, 160]], I);
    // Bridge drawn as a ladder: two diodes feed the + rail (right), two return from the - rail
    b.trace([[158, 40], [186, 40]], I); b.trace([[186, 40], [186, 82], [158, 82]], p.full ? I : 0); b.trace([[118, 40], [106, 40], [106, 118], [118, 118]], p.full ? I : 0); b.trace([[118, 82], [114, 82]], p.full ? I : 0); b.trace([[158, 118], [172, 118], [172, 160]], p.full ? I : 0); b.trace([[172, 160], [158, 160]], I); b.trace([[96, 124], [96, 82], [98, 82]], p.full ? I : 0); b.jumper(106, 82, 'x');
    b.trace([[186, 40], [292, 40], [292, 76]], I); b.trace([[172, 160], [292, 160], [292, 124]], I); b.trace([[236, 40], [236, 160]]);
    b.transformer(36, 96); b.diode(138, 40, 'x', 1); b.diode(138, 82, 'x', 1, { off }); b.diode(138, 118, 'x', -1, { off }); b.diode(138, 160, 'x', -1);
    b.can(236, 100, p.C); b.resistor(292, 100, p.RL, 'y'); b.pad(236, 40); b.pad(236, 160); b.post(292, 40, 'red'); b.post(292, 160, 'black');
    b.tag([36, 90, 66], t.tx, t.secv); b.tag([138, 40, 26], off ? t.one : t.four); b.tag([236, 100, 14 + 56 * lim(Math.log10(p.C / 1e-6) / 3.4, 0, 1) + 18], 'C', t.f(p.C)); b.tag([282, 104, 6], 'RL', t.ohm(p.RL), 'end'); b.tag([292, 30, 30], t.out, t.v(r.avg) + up('avg')); b.tag([232, 172, 0], t.ripple, t.v(r.pp) + up('pp'));
  },
  zener(b, { p, r, t, up }) {
    b.trace([[72, 57], [72, 30], [96, 30]], r.IS); b.trace([[144, 30], [170, 30]], r.IS); b.trace([[170, 30], [170, 78]], r.IZ); b.trace([[170, 118], [170, 165]], r.IZ); b.trace([[170, 30], [226, 30], [226, 74]], r.IL); b.trace([[226, 122], [226, 165], [170, 165]], r.IL); b.trace([[170, 165], [72, 165], [72, 87]], r.IS);
    b.trace([[226, 30], [280, 30], [280, 66]]); b.trace([[226, 165], [283, 165], [283, 122]]);
    b.source(38, 72, t.volts(p.VS)); b.resistor(120, 30, p.RS); b.diode(170, 98, 'y', -1, { zener: true, heat: r.PZ }); b.resistor(226, 98, p.RL, 'y'); b.meter(285, 95, r.V / 15);
    b.pad(170, 30); b.pad(170, 165); b.pad(226, 30); b.pad(226, 165); b.post(280, 30, 'red'); b.post(283, 165, 'black');
    b.tag([120, 30, 26], 'RS', t.a(r.IS) + up('IS')); b.tag([156, 96, 8], t.z, t.a(r.IZ) + up('IZ'), 'end'); b.tag([150, 146, 0], r.PZ > 1 ? t.over : t.heat, t.w(r.PZ) + up('PZ'), 'end'); b.tag([228, 142, 0], 'RL', t.a(r.IL) + up('IL')); b.tag([292, 48, 26], t.out, t.v(r.V) + up('V'));
  },
  inverting(b, { p, r, t, up }) {
    const s = 18, vin = q => p.Vin * Math.sin(4 * Math.PI * q);
    opAmp(b, { t, r1: p.R1, r2: p.R2, inv: true, gen: t.volts(p.Vin), supplies: '±' + t.volts(p.VCC), out: t.v(Math.abs(r.Vo)) + up('peak'), amps: r.I1,
      traces: [{ f: q => vin(q) / s, cls: 'tr-in' }, { f: q => lim(r.gain * vin(q), -r.limit, r.limit) / s, cls: 'tr-out' }] });
  },
  noninverting(b, { p, r, t, up }) {
    const G0 = Math.max(r.G, 1);
    opAmp(b, { t, r1: 1e3, r2: p.R2, inv: false, gen: t.hz(p.f), supplies: '±15 V', out: '×' + t.short(r.gain) + up('gain'), amps: 0,
      traces: [{ f: q => 0.85 * Math.sin(4 * Math.PI * q) / G0, cls: 'tr-in' }, { f: q => 0.85 * r.gain / G0 * Math.sin(4 * Math.PI * q), cls: 'tr-out' }] });
  },
  mosfet(b, { p, r, t, up }) {
    stage(b, { t, supply: p.VDD, name: 'MOS', top: p.RD, bottom: p.RS, r1: 9e6, r2: 9e6, names: ['RG1', 'RG2', 'RD', 'RS'], I: r.ID, Ib: p.VDD / 18e6, k: r.VDS / 15, meter: ['VDS', t.v(r.VDS) + up('VDS')], control: [t.gate, t.v(r.VG)], current: ['ID', t.a(r.ID) + up('ID')], hot: r.region !== 'saturation' });
  },
  bjt(b, { p, r, t, up }) {
    stage(b, { t, supply: 10, name: '2222', top: p.RC, bottom: p.RE, r1: p.RB1, r2: 10e3, names: ['RB1', 'RB2', 'RC', 'RE'], I: r.IC, Ib: 10 / (p.RB1 + 1e4), k: r.VCE / 15, meter: ['VCE', t.v(r.VCE) + up('VCE')], control: [t.base, t.a(r.IB) + up('IB')], current: ['IC', t.a(r.IC) + up('IC')], hot: r.region === 'saturation' });
  },
  feedback(b, { p, r, t, up }) {
    const I = r.q.IC, Ib = r.q.IB * 11, amp = lim(r.gain / 130, 0, 1), s = 1e-5;
    b.trace([[16, 12], [214, 12]], I); b.trace([[72, 87], [72, 182], [262, 182]], I); b.trace([[16, 12], [16, 26]], I);
    b.trace([[72, 57], [72, 40]], s); b.trace([[72, 40], [72, 34]], s);
    b.trace([[120, 34], [120, 100]], s); b.trace([[152, 100], [186, 100]], s); b.trace([[164, 12], [164, 26]], Ib); b.trace([[164, 74], [164, 126]], Ib); b.trace([[164, 174], [164, 182]], Ib);
    b.trace([[210, 12], [210, 16]], I); b.trace([[210, 64], [210, 76]], I); b.trace([[210, 124], [210, 128]], I); b.trace([[210, 176], [210, 182]], I); b.trace([[210, 126], [240, 126], [240, 134]], s); b.trace([[240, 166], [240, 182]], s);
    b.trace([[210, 70], [226, 70]], s); b.trace([[258, 70], [292, 70], [292, 76]], s);
    if (p.on) { b.trace([[120, 58], [92, 58], [92, 84]], r.Iin * 0.01); b.trace([[92, 116], [92, 144], [94, 144]], r.Iin * 0.01); b.trace([[142, 144], [176, 144], [176, 108]], r.Iin * 0.01); b.trace([[176, 92], [176, 70], [210, 70]], r.Iin * 0.01); }
    b.source(38, 72, '1 mV', true); b.resistor(96, 34, 150); b.capAxial(136, 100); b.resistor(164, 50, 90e3, 'y'); b.resistor(164, 150, 20e3, 'y'); b.transistor(210, 100, '2222', false); b.resistor(210, 40, 5e3, 'y'); b.resistor(210, 152, 2e3, 'y'); b.capAxial(240, 150, 'y'); b.capAxial(242, 70);
    if (p.on) { b.resistor(118, 144, p.RF); b.capAxial(92, 100, 'y'); b.jumper(176, 100, 'y'); b.tag([84, 108, 8], 'CF', '', 'end'); } b.resistor(292, 100, p.RL, 'y'); b.trace([[292, 124], [292, 182], [262, 182]], s);
    b.pad(164, 100); b.pad(210, 70); b.pad(120, 58); b.post(16, 14, 'red');
    b.tag([96, 34, 24], 'RS'); b.tag([136, 100, 20], 'C1'); b.tag([164, 26, 24], 'RB1'); b.tag([172, 168, 0], 'RB2', '', 'start'); b.tag([218, 30, 24], 'RC', '', 'start'); b.tag([222, 172, 0], 'RE', '', 'middle'); b.tag([254, 160, 8], 'CE', '', 'start'); b.tag([242, 70, 20], 'C2'); b.tag([304, 104, 14], 'RL', '', 'middle');
    b.tag([108, 164, 0], p.on ? t.rf : t.none, p.on ? t.ohm(p.RF) : ''); b.tag([292, 30, 20], t.out, '×' + t.short(r.gain) + up('gain')); b.tag([16, 10, 26], '+15 V');
  },
};
/** Op-amp board shared by two problems. The chip sits at (168, 112): pins 2 (y 106) and 3 (y 118) left, 7 (y 106) and 6 (y 118) right. */
function opAmp(b, { t, r1, r2, inv, gen, supplies, traces, out, amps }) {
  if (inv) { b.trace([[72, 57], [72, 44]], amps); b.trace([[138, 118], [110, 118], [110, 180]], 0); b.pad(110, 180); }
  else { b.trace([[72, 57], [58, 57], [58, 57]]); b.trace([[72, 57], [84, 57], [84, 118], [138, 118]]); b.trace([[72, 44], [60, 34], [30, 34], [14, 50], [14, 180], [72, 180]]); }
  b.trace([[120, 44], [128, 44], [128, 106], [138, 106]], amps); b.trace([[128, 44], [128, 22], [146, 22]], amps); b.trace([[194, 22], [214, 22], [214, 118], [198, 118]], amps); b.trace([[72, 87], [72, 180], [290, 180], [290, 122]]);
  b.trace([[214, 118], [230, 118], [230, 142], [250, 142], [250, 122]]); b.trace([[198, 106], [206, 106], [206, 74]], 0, 3); b.trace([[138, 130], [126, 130], [126, 158]], 0, 3);
  b.source(38, 72, gen, true); b.resistor(96, 44, r1); b.resistor(170, 22, r2); b.dip8(168, 112); b.scope(268, 92, traces); b.post(204, 68, 'red'); b.post(126, 162, 'blue'); b.pad(128, 44); b.pad(214, 118); b.pad(230, 142); b.pad(290, 180);
  b.tag([94, 44, 24], 'R1', t.ohm(r1)); b.tag([170, 22, 24], 'R2', t.ohm(r2)); b.tag([168, 152, 0], '741', supplies); b.tag([268, 76, 86], t.out, out);
}
/** Four-resistor bias board shared by two problems. */
function stage(b, { t, supply, name, top, bottom, r1, r2, names, I, Ib, k, meter, control, current, hot }) {
  b.trace([[72, 57], [72, 12], [206, 12], [206, 16]], I); b.trace([[122, 12], [122, 22]], Ib); b.trace([[122, 70], [122, 130]], Ib); b.trace([[122, 100], [182, 100]], 0, 3.4); b.trace([[122, 178], [122, 182]], Ib); b.trace([[206, 64], [206, 76]], I); b.trace([[206, 124], [206, 130]], I); b.trace([[206, 178], [206, 182], [72, 182], [72, 87]], I);
  b.trace([[206, 70], [262, 70], [262, 72]]); b.trace([[206, 127], [270, 127], [270, 124]]);
  b.source(38, 72, t.volts(supply)); b.resistor(122, 46, r1, 'y'); b.resistor(122, 154, r2, 'y'); b.resistor(206, 40, top, 'y'); b.resistor(206, 154, bottom, 'y'); b.transistor(206, 100, name, hot); b.meter(280, 98, k);
  b.pad(122, 100); b.pad(122, 12); b.pad(206, 70); b.pad(206, 127); b.pad(122, 182);
  b.tag([112, 46, 14], names[0], t.ohm(r1), 'end'); b.tag([112, 156, 10], names[1], t.ohm(r2), 'end'); b.tag([218, 34, 16], names[2], t.ohm(top), 'start'); b.tag([218, 160, 6], names[3], bottom >= 1 ? t.ohm(bottom) : t.link, 'start');
  b.tag([160, 122, 0], control[0], control[1]); b.tag([190, 44, 22], current[0], current[1], 'end'); b.tag([286, 145, 0], meter[0], meter[1]);
}

/** Everything a drawing needs, as data. Used by mount() and by the geometry test. */
export function compose(id, ctx) {
  const b = scene(); board[id](b, ctx);
  const { order, clashes, cyclic } = orderItems(b.items);
  const label = ({ p: [x, y], name, value, anchor, lift }) => `<text class="tag" x="${n1(x)}" y="${n1(y)}"${lift && value ? ' dy="-1.15em"' : ''} text-anchor="${anchor}">${esc(name)}${value ? `<tspan class="tagval" x="${n1(x)}" dy="1.15em">${esc(value)}</tspan>` : ''}</text>`;
  return { svg: BASE + b.floor.join('') + order.map(i => i.svg).join('') + b.tags.map(label).join(''), needles: b.needles, clashes, cyclic, solids: b.items.length };
}

export const figures = {
  viewBox: `0 34 ${VW} ${VH - 48}`,
  mount(svg) {
    const still = matchMedia('(prefers-reduced-motion: reduce)');
    let needles = [], shown = [], raf = 0, last = 0;
    const paint = () => needles.forEach((n, i) => svg.querySelector(`[data-n="${i}"]`)?.setAttribute('d', n.line(shown[i])));
    const tick = now => {
      const f = 1 - Math.exp(-Math.min((now - last) / 1000, 0.05) / 0.12); last = now; let busy = false;
      needles.forEach((n, i) => { shown[i] += (n.k - shown[i]) * f; if (Math.abs(n.k - shown[i]) < 0.001) shown[i] = n.k; else busy = true; });
      paint(); raf = busy ? requestAnimationFrame(tick) : 0;
    };
    new IntersectionObserver(e => svg.classList.toggle('offscreen', !e[e.length - 1].isIntersecting)).observe(svg);
    return {
      update(id, ctx) {
        const c = compose(id, ctx); svg.innerHTML = c.svg; needles = c.needles;
        shown = needles.map((n, i) => still.matches || shown[i] === undefined ? n.k : shown[i]); paint();
        if (!raf && needles.some((n, i) => n.k !== shown[i])) { last = performance.now(); raf = requestAnimationFrame(tick); }
      },
      clear() { shown = []; },
    };
  },
};
