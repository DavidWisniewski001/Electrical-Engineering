// All drawing code. figures[id](v) takes plain numbers and returns the SVG as a string.
// x runs along the bench to the right, y toward the reader, z up. Rows are painted from small y to large y.
import * as k from '../kit/iso-kit.mjs';
import { T } from './strings.js';

export const W = 520, H = 340;
const PLATE = { x: -132, y: -82, w: 264, d: 164, r: 8 };
const P = k.fitProjection([...k.boxCorners(PLATE, -15, 0), [-100, -60, 66]], W, H, { pad: 14, azimuth: 62 });
const at = p => k.iso(p, P);
const S = (paths, o) => k.solidSvg(paths, o);
const ln = (d, tone = 'lo', extra = {}) => k.lineSvg(d, { tone, ...extra });
const dots = (pts, size = .7, tone = 'mid') => k.dotsSvg(pts.map(at), { size, tone });
const box = (x, y, w, d, z, h, o = {}) => S(k.slabOf({ x, y, w, d, r: o.r ?? 1 }, z, Math.max(h, .2), P, 3, o.bevel ?? .5), { tone: 'mid', ...o });
const cyl = (x, y, r, z, h, o = {}) => S(k.cylinder(x, y, r, z, Math.max(h, .2), P, o.steps ?? 28, o.bevel ?? .4), { tone: 'mid', ...o });
const topText = (x, y, z, s, size = 6, tone = 'mid', anchor = 'middle') => k.faceTextSvg(k.topMatrix([x, y], z, P, 'x'), s, { size, tone, anchor });
const frontText = (x, y, z, s, size = 7, tone = 'mid', anchor = 'middle') => k.faceTextSvg(k.sideMatrix([x, y], z, P, 'left'), s, { size, tone, anchor });
const wire = (pts, tone = 'lo') => k.wireSvg(at(pts[0]), at(pts[pts.length - 1]), { via: pts.slice(1, -1).map(at), tone, size: 1.5 });
const screw = (x, y, z, r = 2) => ln(k.ring(x, y, r, z, P, 14)) + dots([[x, y, z]], .6);
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const part = (name, svg) => `<g data-part="${name}">${svg}</g>`;
const glow = (p, r, on, id = 'red') => `<circle class="glow glow-${id}" cx="${at(p)[0].toFixed(1)}" cy="${at(p)[1].toFixed(1)}" r="${r}" fill="url(#g-${id})" opacity="${on.toFixed(3)}"/>`;
// A label sits off the part and points at it. dx, dy are in drawing units.
const label = (text, p, dx, dy, anchor = 'middle') => {
  const [x, y] = at(p), tx = x + dx, ty = y + dy, up = dy < 0;
  return `<g class="tag"><path d="M${x.toFixed(1)} ${y.toFixed(1)}L${tx.toFixed(1)} ${(ty + (up ? 3 : -10)).toFixed(1)}"/><circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="1.7"/><text x="${tx.toFixed(1)}" y="${ty.toFixed(1)}" text-anchor="${anchor}">${text}</text></g>`;
};

function bench(ruler = true) {
  const o = [`<path class="iso-halo" d="${k.haloOf(PLATE, -15, 10, P)}"/>`];
  for (const [x, y] of k.corners(PLATE, 20).sort((a, b) => k.depthOf([...a, 0], P) - k.depthOf([...b, 0], P)))
    o.push(cyl(x, y, 7, -15, 1.6, { tone: 'lo' }), cyl(x, y, 5.4, -13.4, 3.6));
  o.push(S(k.slabOf(PLATE, -10, 10, P, 8, 1.6), { tone: 'mid', inner: ln(k.sideSeam(PLATE, -3.4, P, 8), 'faint') }));
  o.push(ln(k.planOutline(k.insetPlan(PLATE, 3.5), 0, P), 'faint'));
  for (const [x, y] of k.corners(PLATE, 8)) o.push(screw(x, y, 0));
  if (ruler) {
    const s = { x: -120, y: 70, w: 240, d: 6, r: .8 };
    o.push(S(k.slabOf(s, 0, .7, P, 3), { tone: 'lo', crease: 'none' }));
    const t = k.topTicks(-116, 116, 4, 5, 70.6, .7, [1.8, 3.6], P);
    o.push(ln(t.minor), ln(t.major, 'mid'));
  }
  return part('bench', o.join(''));
}

// The microcontroller board, shared by most problems.
function board(x, y, { lamp = 0 } = {}) {
  const o = [], z = 5;
  for (const [cx, cy] of [[6, 6], [90, 6], [6, 50], [90, 50]]) o.push(cyl(x + cx, y + cy, 2.4, 0, z - 2, { tone: 'lo', steps: 14 }));
  o.push(box(x, y, 96, 56, 3, 2.4, { r: 3, tone: 'hi', className: 'pcb' }));
  const t = 5.4;
  o.push(ln(k.planOutline({ x: x + 2, y: y + 2, w: 92, d: 52, r: 2 }, t, P, 4), 'faint'));
  const header = hy => { o.push(box(x + 16, y + hy, 70, 5, t, 6, { r: .5, bevel: 0 })); const p = []; for (let i = 0; i < 17; i++) p.push([x + 19 + i * 4, y + hy + 2.5, t + 6]); o.push(dots(p, .75, 'hi')); };
  header(3);
  o.push(box(x - 3, y + 22, 13, 12, t, 6, { r: .8 }), ln(k.planOutline({ x: x - 1, y: y + 24, w: 9, d: 8, r: .5 }, t + 6, P, 2), 'lo'));
  o.push(box(x + 16, y + 16, 11, 11, t, 1.8, { r: .5 }), dots([[x + 18, y + 18, t + 1.8]], .6, 'hi'));
  o.push(box(x + 16, y + 34, 10, 5, t, 3, { r: 2.2 }));
  for (const [cx, cy] of [[30, 14], [30, 19], [30, 38], [35, 40]]) o.push(box(x + cx, y + cy, 3, 1.8, t, 1.2, { r: .2, bevel: 0, tone: 'lo' }));
  // main chip with its pins
  const cx = x + 44, cy = y + 16, q = 22, pins = [];
  for (let i = 0; i < 9; i++) { const a = 2 + i * 2.25; pins.push([[cx + a, cy + q], [cx + a, cy + q + 2.4]], [[cx + q, cy + a], [cx + q + 2.4, cy + a]], [[cx + a, cy], [cx + a, cy - 2.4]], [[cx, cy + a], [cx - 2.4, cy + a]]); }
  o.push(ln(pins.map(([a, b]) => k.lineOnTop(a, b, t + .3, P)).join(''), 'mid', { free: true }));
  o.push(box(cx, cy, q, q, t, 3, { r: .8, tone: 'hi', className: 'chip' }), dots([[cx + 3, cy + 3, t + 3]], .9, 'hi'), topText(cx + 11, cy + 13, t + 3, 'STM32', 5, 'hi'));
  o.push(cyl(x + 79, y + 22, 4, t, 3, { steps: 20 }), cyl(x + 79, y + 22, 2.4, t + 3, 1.6, { tone: 'hi', steps: 16 }));
  o.push(box(x + 76, y + 34, 5, 3, t, 1.8, { r: .4, tone: 'hi', className: lamp > .5 ? 'led-on' : '' }));
  header(47);
  return part('board', o.join('') + glow([x + 78.5, y + 35.5, t + 2], 13, lamp, 'green'));
}
function breadboard(x, y, w, d) {
  const o = [box(x, y, w, d, 0, 6, { r: 1.5, tone: 'mid' })], n = Math.floor((w - 8) / 5);
  o.push(ln(k.planOutline({ x: x + 3, y: y + d / 2 - 1.2, w: w - 6, d: 2.4, r: .6 }, 6, P, 2), 'lo'));
  const p = []; for (let i = 0; i <= n; i++) for (const dy of [5, 9, d - 9, d - 5]) p.push([x + 4 + i * 5, y + dy, 6]);
  o.push(dots(p, .55, 'mid'));
  return o.join('');
}
function led(x, y, z, on, r = 5) {
  return ln(k.rise([x - 1.6, y], z - 5, z, P) + k.rise([x + 1.6, y], z - 5, z, P), 'mid') + cyl(x, y, r + 1, z, 1.6, { tone: 'hi' }) +
    cyl(x, y, r, z + 1.6, 6, { tone: 'hi', className: on > .02 ? 'led-red' : '' }) + cyl(x, y, r * .66, z + 7.6, 2.4, { tone: 'hi', className: on > .02 ? 'led-red' : '' }) +
    glow([x, y, z + 6], 15 + 22 * on, on, 'red');
}
function resistorX(x, y, z, w, o = {}) { // body along x with colour-band seams
  const seams = [.22, .4, .58, .8].map(f => k.segment([x + w * f, y + 6, z], [x + w * f, y + 6, z + 6], P) + k.lineOnTop([x + w * f, y], [x + w * f, y + 6], z + 6, P)).join('');
  return ln(k.segment([x - 6, y + 3, z + 3], [x, y + 3, z + 3], P) + k.segment([x + w, y + 3, z + 3], [x + w + 6, y + 3, z + 3], P), 'mid') + box(x, y, w, 6, z, 6, { r: .4, bevel: 0, tone: 'hi', ...o, inner: ln(seams, 'mid') });
}

// ---------- 1 ----------
function f1(v) {
  const o = [bench(), board(-122, -74)];
  o.push(part('breadboard', breadboard(14, -66, 104, 42)));
  o.push(part('resistor', resistorX(40, -54, 7, 14 + v.rlen, { className: v.over > .5 ? 'hot' : '' })));
  o.push(part('led', led(98, -46, 11, v.glow)));
  o.push(wire([[-20, -24.5, 11], [-4, -16, 1], [8, -40, 1], [18, -38, 6]], v.glow > .02 ? 'lit' : 'lo'));
  o.push(box(-124, 8, 248, 50, 0, 6, { r: 2, tone: 'mid', bevel: 1 }), ln(k.planOutline({ x: -121, y: 11, w: 242, d: 44, r: 1 }, 6, P, 3), 'faint'));
  o.push([-122, 122].map(x => screw(x > 0 ? 119 : -119, 55, 6, 1.2)).join(''));
  let lv = '';
  for (let b = 31; b >= 0; b--) {
    const i = 31 - b, pin = b >> 1, x = -118 + i * 7.35 + pin % 1 + (i % 2 ? -.7 : .7), on = v.bits[b], sel = pin === v.pin;
    lv += box(x, 16, 5, 15, 6, 3, { r: .6, tone: 'lo', bevel: 0 }) + box(x + .6, 18, 3.8, 9, 9, 1.5 + on * 13, { r: .5, bevel: 0, tone: 'hi', lit: sel }) ;
    if (i % 2) lv += topText(x - .9, 45, 6, String(pin), 7, sel ? 'hi' : 'mid');
  }
  o.push(part('levers', lv));
  const L = T.fig;
  o.push(label(L.led, [98, -46, 22], 0, -26), label(L.resistor, [52, -51, 13], -14, -44), label(L.board, [-70, -50, 9], -20, -52), label(L.moder, [-60, 58, 3], -40, 40));
  return o.join('');
}

// ---------- 2 ----------
function f2(v) {
  const o = [bench(false)], bar = (y, name, on) => box(-120, y, 176, 9, 0, 5, { r: 1.5, tone: 'hi', lit: on }) + screw(-114, y + 4.5, 5, 1.6) + screw(50, y + 4.5, 5, 1.6) + topText(-92, y + 7, 5, name, 6, 'hi');
  o.push(part('rail33', bar(-70, '3.3 V', v.vn > 3)));
  if (v.pull === 1) o.push(part('pullup', upright(16, -58, 1)));
  o.push(part('node', bar(-12, 'pin node', v.vn > 1.65)));
  if (v.pull === 2) o.push(part('pulldown', upright(16, 0, 0)));
  // chip that reads the node
  o.push(wire([[56, -8, 4], [68, -8, .5], [96, -20, .5], [96, -32, 3]], 'mid'));
  o.push(part('chip', box(76, -72, 40, 40, 0, 5, { r: 1.5 }) + box(82, -66, 28, 28, 5, 4, { r: 1, tone: 'hi' }) + dots([[86, -62, 9]], .9, 'hi') + topText(96, -47, 9, v.read, 13, 'hi') +
    ln(Array.from({ length: 7 }, (_, i) => k.lineOnTop([84 + i * 4, -38], [84 + i * 4, -35], 5.1, P)).join(''), 'mid', { free: true })));
  // voltage column
  const zv = 52 * v.vn / 3.3;
  // button: posts, spring, plunger
  const x = -66, y = 18, gap = 9 * (1 - v.press);
  o.push(box(x - 26, y - 6, 52, 22, 0, 5, { r: 2 }), ln(k.planOutline({ x: x - 23, y: y - 3, w: 46, d: 16, r: 1 }, 5, P, 3), 'faint'));
  for (const px of [x - 14, x + 14]) o.push(cyl(px, y + 5, 3.6, 5, 9), cyl(px, y + 5, 4.2, 14, 1.6, { tone: 'hi' }));
  o.push(box(x - 26, y + 1, 5, 9, 5, 34, { r: .8 }));
  o.push(part('plunger', box(x - 18, y + 2, 36, 6, 15.6 + gap, 2.4, { r: .8, tone: 'hi', lit: true }) + cyl(x, y + 5, 2, 18 + gap, 34, { tone: 'hi', bevel: 0, steps: 16 })));
  o.push(box(x + 21, y + 1, 5, 9, 5, 34, { r: .8 }), box(x - 27, y - 2, 54, 14, 39, 4, { r: 1.6 }), screw(x - 21, y + 5, 43, 1.5), screw(x + 21, y + 5, 43, 1.5));
  let sp = ''; for (let i = 0; i < 6; i++) sp += k.ring(x, y + 5, 4.6, 43.5 + (i + .5) * (9 + gap) / 6, P, 22);
  o.push(cyl(x, y + 5, 2, 43, 9 + gap, { tone: 'hi', bevel: 0, steps: 16 }), ln(sp, 'mid'), part('cap', cyl(x, y + 5, 9, 52 + gap, 6, { tone: 'hi', className: 'cap', bevel: .8 }) + ln(k.knurl(x, y + 5, 9, 52.6 + gap, 57 + gap, 40, P, .3))));
  o.push(wire([[x - 14, 4, 0], [x - 14, 14, 5]], 'mid'));
  o.push(part('gnd', bar(52, 'ground', false)));
  o.push(wire([[x + 14, 34, 5], [x + 14, 52, 3]], 'mid'));
  // meter
  o.push(part('meter', box(74, 26, 44, 22, 0, 4, { r: 1.5 }) + box(92, 32, 22, 4, 4, 56, { r: .6, tone: 'mid' }) +
    ln(k.sideTicks(95, 111, 4, 4, 36, 56, [0, 0], P).minor, 'faint') + [0, 1, 2, 3].map(n => ln(k.segment([92, 36, 5 + 52 * n / 3.3], [97, 36, 5 + 52 * n / 3.3], P), 'mid') + frontText(103, 36, 4 + 52 * n / 3.3, String(n), 6, 'mid')).join('') +
    box(80, 33, 8, 8, 4, 1 + zv, { r: .8, tone: 'hi', lit: true }) + (v.floating ? box(80, 33, 8, 8, 4 + zv, 8, { r: .8, tone: 'faint' }) : '')));
  o.push(cyl(66, 50, 5, 0, 3), led(66, 50, 6, v.lamp, 4.4));
  const L = T.fig;
  o.push(label(L.button, [x, y + 5, 60], -26, -16), v.pull ? label(v.pull === 1 ? L.pullup : L.pulldown, [19, v.pull === 1 ? -36 : 27, 14], 24, v.pull === 1 ? -46 : -112) : '', label(L.reads, [106, -62, 9], 0, -34), label(L.volts, [84, 41, 6], 20, 54), label(L.lamp, [66, 50, 10], -60, 30));
  return o.join('');
}
function upright(x, y) { // pull resistor bridging two rails, along y
  const L = 44, seams = [.25, .42, .59, .8].map(f => k.segment([x + 7, y + 8 + (L - 16) * f, 6], [x + 7, y + 8 + (L - 16) * f, 13], P) + k.lineOnTop([x, y + 8 + (L - 16) * f], [x + 7, y + 8 + (L - 16) * f], 13, P)).join('');
  return ln(k.segment([x + 3.5, y - 3, 6], [x + 3.5, y + 8, 9], P), 'hi') + box(x, y + 8, 7, L - 16, 6, 7, { r: .4, bevel: 0, tone: 'hi', lit: true, inner: ln(seams, 'mid') }) + ln(k.segment([x + 3.5, y + L - 8, 9], [x + 3.5, y + L + 4, 5], P), 'hi');
}

// ---------- 3 ----------
const DIAL = { x: 34, y: 12, r: 42, z: 14 };
const gear = (cx, cy, r, n, a = 0) => Array.from({ length: n * 4 }, (_, i) => { const t = a + i / (n * 4) * 2 * Math.PI, q = i % 4 < 2 ? r + 1.6 : r - 1.6; return [cx + q * Math.cos(t), cy + q * Math.sin(t)]; });
export const needlePath = frac => { const a = frac * 2 * Math.PI - Math.PI / 2, c = Math.cos(a), s = Math.sin(a); return k.lineOnTop([DIAL.x - 9 * c, DIAL.y - 9 * s], [DIAL.x + 34 * c, DIAL.y + 34 * s], DIAL.z + .4, P); };
function f3(v) {
  const o = [bench()], D = DIAL, R = v.gear, gx = D.x - D.r - R - 2, px = gx - R - 10;
  o.push(part('regs', [[-60, 'PSC ' + v.psc], [8, 'ARR ' + v.arr]].map(([x, s]) => box(x, -74, 62, 5, 0, 24, { r: .8 }) + box(x + 3, -69, 56, 1, 4, 16, { r: .3, bevel: 0, tone: 'hi' }) + frontText(x + 31, -68, 9, s, 8.4, 'hi') + dots([[x + 1.6, -69, 22], [x + 60.4, -69, 22]], .5)).join('')));
  o.push(box(-122, -66, 26, 18, 0, 5, { r: 2 }), part('crystal', box(-118, -62, 18, 10, 5, 13, { r: 4.6, tone: 'hi', bevel: .8 }) + topText(-109, -54.6, 18, v.mhz, 5.6, 'hi')));
  o.push(wire([[-109, -48, 3], [-109, D.y - 26, .4], [px, D.y - 20, .4], [px, D.y - 8, 3]], 'mid'));
  o.push(cyl(px, D.y, 12, 0, 3, { tone: 'lo' }), part('pinion', S(k.extrude(gear(px, D.y, 8, 10), 3, 9, P, { convex: false }), { tone: 'hi' }) + ln(k.ring(px, D.y, 3, 12, P, 16), 'mid')));
  const teeth = Math.round(R * 1.35);
  o.push(cyl(gx, D.y, R * .6, 0, 4, { tone: 'lo' }), part('prescaler', S(k.extrude(gear(gx, D.y, R, teeth, .06), 4, 7, P, { convex: false }), { tone: 'hi', lit: true }) + ln(k.ring(gx, D.y, R * .72, 11, P, 40), 'lo') + cyl(gx, D.y, 4.4, 11, 4, { tone: 'hi' }) + screw(gx, D.y, 15, 2)));
  const t = k.radialTicks(D.x, D.y, D.r - 3, 40, 10, D.z, [2.6, 5.6], P);
  o.push(cyl(D.x, D.y, D.r + 2, 0, 4, { tone: 'lo', steps: 56 }), part('counter', cyl(D.x, D.y, D.r, 4, 10, { tone: 'hi', steps: 64, bevel: .8 }) + ln(k.knurl(D.x, D.y, D.r, 5, 11, 96, P, .3)) + ln(k.sideArc(D.x, D.y, D.r, 11, P, 44), 'faint') + ln(t.minor) + ln(t.major, 'mid') +
    topText(D.x, D.y - 22, D.z, '0', 8, 'hi') + [[1, D.x + 27, D.y + 3], [2, D.x, D.y + 32], [3, D.x - 27, D.y + 3]].map(([q, a, b]) => topText(a, b, D.z, String(Math.round((v.arr + 1) * q / 4)), 6)).join('') +
    `<path class="iso-line needle" data-tone="lit" d="${needlePath(v.frac)}"/>` + ln(k.ring(D.x, D.y, 3, D.z + .4, P, 18), 'hi')));
  o.push(part('reload', box(D.x - 2.4, D.y - D.r - 7, 4.8, 8, 0, 21, { r: .8, tone: 'hi' })));
  o.push(wire([[D.x + D.r + 2, D.y, 4], [92, D.y, .4], [98, D.y, 3]], 'mid'), cyl(106, D.y, 9, 0, 4), `<g class="blink">${led(106, D.y, 8, v.on, 6)}</g>`);
  const L = T.fig;
  o.push(label(L.clock, [-116, -57, 18], -20, -22), label(L.prescaler, [gx, D.y + R, 7], -34, 42), label(L.counter, [D.x + 18, D.y + 38, 8], 20, 40), label(L.lamp, [106, D.y, 16], 12, -42));
  return o.join('');
}

// ---------- 4 ----------
function f4(v) {
  const o = [bench(), board(-122, -74, { lamp: v.irq })];
  // eight stacked words, on a tray
  o.push(part('stack', box(38, -66, 66, 40, 0, 4, { r: 2 }) + [[42, -62], [98, -62]].map(([x, y]) => cyl(x, y, 1.8, 4, 40, { steps: 14 })).join('') +
    (v.stack > .05 ? Array.from({ length: 8 }, (_, i) => box(47, -58, 46, 24, 4 + i * 4.4 * v.stack, 3.4, { r: 1, tone: 'hi', lit: true, bevel: 0 })).join('') : '')));
  o.push(box(-124, 22, 248, 30, 0, 4, { r: 2 }), box(-122, 25, 244, 3, 4, 2, { r: .6, tone: 'lo', bevel: 0 }), box(-122, 46, 244, 3, 4, 2, { r: .6, tone: 'lo', bevel: 0 }));
  const ex = -92;
  o.push(part('event', cyl(ex, 15, 4, 0, 3) + cyl(ex, 15, 1.3, 3, 44, { steps: 12 }) + S(k.extrude([[ex, 14.4], [ex + 18, 14.4], [ex + 18, 15.6], [ex, 15.6]], 34, 12, P), { tone: 'hi', className: 'flag' })));
  const kinds = { main: { tone: 'mid', h: 8 }, wait: { tone: 'hi', h: 14, className: 'wait' }, push: { tone: 'hi', h: 20, lit: true }, isr: { tone: 'hi', h: 26 }, pop: { tone: 'hi', h: 20, lit: true } };
  let x = -121; const mid = {};
  const seg = (kind, w) => { if (w < .3) return; const s = kinds[kind]; o.push(part(kind, box(x, 29, w, 16, 4, s.h, { ...s, r: Math.min(.8, w / 3), bevel: 0 }) + (w > 30 ? frontText(x + w / 2, 45, 7, T.fig.seg[kind], 7, 'hi') : ''))); mid[kind] ??= [x + w / 2, 37, 4 + s.h]; x += w; };
  seg('main', ex + 121); seg('wait', v.wWait); seg('push', v.wPush); seg('isr', v.wIsr); seg('pop', v.wPop); seg('main', 121 - x);
  const L = T.fig;
  o.push(label(L.event, [ex + 9, 15, 46], 22, -10, 'start'), v.stack > .5 ? label(L.stack, [70, -46, 40], 8, -18) : '');
  if (mid.push) o.push(label(L.push, mid.push, -8, -30)); if (mid.pop) o.push(label(L.pop, mid.pop, 14, -34)); if (mid.wait) o.push(label(L.wait, mid.wait, 10, -38)); if (mid.isr && !mid.wait && v.wIsr <= 30) o.push(label(L.isr, [mid.isr[0], 45, 14], 0, 62)); if (mid.isr && mid.wait) o.push(label(L.isr, mid.isr, 14, -30));
  return o.join('');
}

// ---------- 5 ----------
const PITCH = 18.6;
function f5(v) {
  const o = [bench(), board(-122, -74)];
  o.push(part('screen', box(40, -58, 40, 18, 0, 3, { r: 2 }) + box(55, -54, 10, 6, 3, 8, { r: 1 }) + box(24, -56, 74, 7, 9, 46, { r: 1.5, tone: 'hi', bevel: 1 }) +
    `<path class="glass" d="${k.pathOf([[28, -49, 14], [94, -49, 14], [94, -49, 51], [28, -49, 51]].map(at), true)}"/>` + frontText(61, -49, 34, v.hex, 14, 'hi') + frontText(61, -49, 20, v.status, 8, v.ok ? 'mid' : 'hi')));
  o.push(wire([[-26, -24, 8], [-10, -14, .5], [10, -34, .5], [45, -40, 1.5]], 'mid'));
  const x0 = -121;
  o.push(box(-125, 4, 250, 24, 0, 4, { r: 2 }));
  let b = '';
  v.bits.forEach((h, i) => { const s = i === 0 || i >= v.dataEnd; b += box(x0 + i * PITCH, 8, PITCH - .8, 15, 4, 6.5 + 24 * h, { r: .7, bevel: 0, tone: 'hi', className: s ? 'frame-bit' : '' }) + frontText(x0 + (i + .5) * PITCH - .4, 23, 3.8 + .4, v.names[i], 5.6, 'mid'); });
  o.push(part('bits', b));
  o.push(box(-125, 38, 250, 18, 0, 3, { r: 2 }), ln(v.bits.map((_, i) => k.lineOnTop([x0 + i * PITCH, 38], [x0 + i * PITCH, 56], 3, P)).join(''), 'lo'));
  let s = '';
  v.samples.forEach((t, i) => { const x = Math.min(x0 + t * PITCH, 122); s += box(x - 3, 43, 6, 8, 3, 3, { r: 1, tone: 'hi', className: v.wrong[i] ? 'bad' : '', lit: !v.wrong[i] }) + cyl(x, 47, 1.6, 6, 7, { tone: 'hi', steps: 12, bevel: 0, className: v.wrong[i] ? 'bad' : '', lit: !v.wrong[i] }); });
  o.push(part('samplers', s));
  const L = T.fig;
  o.push(label(L.sender, [-68, -47, 9], -20, -46), label(L.receiver, [61, -53, 55], 10, -14), label(L.start, [x0 + 9, 14, 8], -4, -40), label(L.sampler, [x0 + v.samples[4] * PITCH, 51, 4], -10, 44));
  return o.join('');
}

// ---------- 6 ----------
const LX = -84, DEC = 27;
export const logLen = us => clamp((Math.log10(us) + 1) * DEC, 1, 7.4 * DEC);
function f6(v) {
  const o = [bench(false), board(-122, -78)];
  o.push(part('devices', [[14, 'UART'], [54, 'I2C'], [94, 'SPI']].map(([x, s], i) => box(x, -70, 30, 26, 0, 5, { r: 1.5 }) + (i === 1 ? box(x + 3, -66, 24, 5, 5, 20, { r: 1, tone: 'hi' }) : i ? box(x + 6, -64, 18, 14, 5, 5, { r: 1, tone: 'hi' }) : cyl(x + 15, -57, 8, 5, 7, { tone: 'hi' })) + topText(x + 15, -46, 5, s, 6, 'hi')).join('')));
  const names = ['UART', 'I2C', 'SPI'], ys = [-12, 16, 44];
  ys.forEach((y, i) => {
    o.push(box(-124, y, 248, 20, 0, 3, { r: 2 }), topText(-105, y + 13, 3, names[i], 8, 'hi'), box(LX - 3, y + 2, 3, 16, 3, 12, { r: .6 }));
    if (i === 1) o.push(part('pullups', [-116, -96].map(x => cyl(x, y + 4, 2, 3, 4 + v.rk * 1.6, { steps: 14, tone: 'hi' })).join('')));
    o.push(part('bar' + i, box(LX, y + 4, v.len[i], 12, 3, 9, { r: Math.min(1.5, v.len[i] / 3), tone: 'hi', lit: i === v.focus, className: i === 1 && v.bad ? 'bad' : '' })));
    o.push(box(121, y + 2, 3, 16, 3, 12, { r: .6 }));
  });
  o.push(box(LX - 2, 68, 206, 10, 0, 1, { r: .8, tone: 'lo' }));
  const maj = [], min = []; for (let d = 0; d <= 7; d++) { maj.push(k.lineOnTop([LX + d * DEC, 68.4], [LX + d * DEC, 73], 1, P)); if (d < 7) for (let q = 2; q < 10; q++) min.push(k.lineOnTop([LX + (d + Math.log10(q)) * DEC, 68.4], [LX + (d + Math.log10(q)) * DEC, 70.4], 1, P)); }
  o.push(ln(min.join('')), ln(maj.join(''), 'mid'));
  const names2 = ['0.1 µs', '1 µs', '10 µs', '100 µs', '1 ms', '10 ms', '100 ms', '1 s'];
  o.push(names2.map((s, d) => topText(LX + d * DEC, 79.4, 0, s, 6.4, 'hi')).join(''));
  const L = T.fig;
  o.push(label(L.master, [-68, -51, 9], -20, -46), label(L.devices, [66, -61, 25], 10, -22), label(L.time, [LX + v.len[0] * .55, -2, 12], 26, -34));
  return o.join('');
}

// ---------- 7 ----------
function f7(v) {
  const o = [bench(false)], z = V => 4 + V * 17;
  o.push(part('chipblock', box(-122, -72, 60, 46, 0, 5, { r: 2 }) + box(-114, -66, 44, 34, 5, 6, { r: 1, tone: 'hi' }) + dots([[-110, -62, 11]], .9, 'hi') + topText(-92, -46, 11, v.codeText, v.codeText.length > 8 ? 5.4 : 8, 'hi') +
    ln(Array.from({ length: 11 }, (_, i) => k.lineOnTop([-112 + i * 4, -32], [-112 + i * 4, -28], 5.1, P)).join(''), 'mid', { free: true })));
  o.push(part('scale', box(-44, -74, 98, 18, 0, 4, { r: 1.5 }) + box(-42, -72, 94, 4, 4, 63, { r: .8, tone: 'mid' }) +
    [0, 1, 2, 3].map(n => ln(k.segment([-42, -68, z(n)], [52, -68, z(n)], P), 'lo') + frontText(-37, -68, z(n) + 1.4, String(n), 6, 'hi')).join('') + ln(k.segment([-42, -68, z(v.vref)], [52, -68, z(v.vref)], P), 'hi')));
  o.push(part('vin', box(-22, -66, 20, 8, 4, z(v.vin) - 4, { r: .8, tone: 'hi' })));
  o.push(part('vdac', box(16, -66, 20, 8, 4, z(v.vdac) - 4, { r: .8, tone: 'hi', lit: true })));
  o.push(part('comparator', box(74, -66, 44, 34, 0, 8, { r: 2 }) + topText(96, -37, 8, v.keep > .5 ? 'keep' : 'reject', 8, 'hi') + cyl(96, -54, 7, 8, 3) + cyl(96, -54, 5, 11, 4, { tone: 'hi', className: v.keep > .5 ? 'led-on' : '' }) + glow([96, -54, 13], 18, v.keep, 'green')));
  // three trays: rejected, still to try, kept
  const rows = [[-20, 'rejected'], [12, 'waiting'], [44, 'kept']];
  const n = v.n, p = Math.min(30, 204 / n), x0 = -84 + (204 - p * n) / 3;
  rows.forEach(([y, name], r) => {
    o.push(box(-124, y, 248, 26, 0, 3, { r: 2 }), topText(-121, y + 22, 3, T.fig.trays[r], 6, 'hi', 'start'));
    for (let i = 0; i < n; i++) { const st = v.state[i]; if (st !== r && !(st === 3 && r === 1)) continue; const h = 5 + 22 * 2 ** (-i * .55);
      o.push(part('w' + i, box(x0 + i * p + p * .12, y + 5, p * .76, 14, 3, h, { r: .8, tone: 'hi', lit: r === 2, bevel: 0, className: st === 3 ? 'wait' : '' }) + (p > 17 ? topText(x0 + (i + .5) * p, y + 15, 3 + h, String(2 ** (n - 1 - i)), Math.min(7, p * .32), 'hi') : ''))); }
  });
  const L = T.fig;
  o.push(label(L.vin, [-12, -62, z(v.vin)], -26, -30 - (v.vin < 1 ? 28 : 0) + (v.vin > 2.6 ? 12 : 0)), label(L.vdac, [26, -62, z(v.vdac)], 30, v.vdac > 2.6 ? -14 : -40), label(L.comparator, [104, -54, 14], 12, -34), label(L.register, [-92, -58, 11], -14, -40));
  return o.join('');
}

// ---------- 8 ----------
function f8(v) {
  const o = [bench(), board(-122, -74)];
  const sx = 70, sy = -46, D = Array.from({ length: 23 }, (_, i) => { const a = (-20 + i * 220 / 22) * Math.PI / 180; return [sx + 11 * Math.cos(a), sy - 11 * Math.sin(a)]; });
  o.push(part('breadboard', breadboard(22, -66, 96, 42)));
  o.push(ln([-5, 0, 5].map(d => k.rise([sx + d, sy + 1], 6, 18, P)).join(''), 'hi'));
  o.push(part('sensor', S(k.extrude(D, 18, 22, P), { tone: 'hi', lit: true }) + frontText(sx, sy + 4, 28, 'TMP36', 5.4, 'hi')));
  o.push(wire([[-26, -24, 11], [-12, -14, .5], [10, -44, .5], [22, -44, 4]], 'mid'));
  const row = (y, vals, lit, name) => { let s = box(-124, y, 248, 20, 0, 3, { r: 2 }); vals.forEach((h, i) => { s += box(-119 + i * 15.9, y + 4, 12, 11, 3, h, { r: .8, bevel: 0, tone: 'hi', lit }); }); return part(name, s); };
  o.push(row(-2, v.raw, false, 'raw'), row(40, v.avg, true, 'avg'));
  const L = T.fig;
  o.push(label(L.sensor, [sx, sy - 3, 40], 10, -18), label(L.board, [-70, -50, 9], -20, -46), label(L.raw, [-119 + 15.9 * 8.4, 4, 3 + v.raw[8]], 30, -28), label(L.avg, [-119 + 15.9 * 5.4, 55, 8], -20, 58));
  return o.join('');
}

// ---------- 9 ----------
function f9(v) {
  const o = [bench(), part('supply', box(-16, -78, 34, 26, 0, 20, { r: 2, tone: 'mid', bevel: 1 }) + frontText(1, -52, 7, '5 V', 8, 'hi') + cyl(-8, -64, 2.4, 20, 4, { steps: 14 }) + cyl(10, -64, 2.4, 20, 4, { steps: 14 })), board(-122, -74)];
  const cx = 74, cy = -34, zt = 40;
  o.push(wire([[18, -64, 6], [30, -64, .5], [42, -50, 3]], 'mid'), wire([[-26, -24, 11], [-14, -10, .5], [22, -10, .5], [42, -24, 3]], 'lit'));
  o.push(part('servo', box(36, -40, 76, 12, 24, 4, { r: 1.5 }) + box(42, -50, 64, 32, 0, zt - 2, { r: 2.5, tone: 'hi', bevel: 1, inner: ln(k.sideSeam({ x: 42, y: -50, w: 64, d: 32, r: 2.5 }, 10, P, 3) + k.sideSeam({ x: 42, y: -50, w: 64, d: 32, r: 2.5 }, 30, P, 3), 'faint') }) + frontText(74, -18, 16, 'SERVO', 8, 'hi')));
  const t = k.radialTicks(cx, cy, 33, 24, 4, zt + 1, [3, 5.5], P);
  o.push(part('protractor', cyl(cx, cy, 35, zt - 2, 3, { tone: 'mid', steps: 56 }) + ln(t.minor) + ln(t.major, 'mid')));
  // zero points away from the reader; positive is clockwise from above
  const a = v.angle * Math.PI / 180 - Math.PI / 2, c = Math.cos(a), s = Math.sin(a), rot = pts => pts.map(([x, y]) => [cx + x * c - y * s, cy + x * s + y * c]);
  const arm = (L, w) => rot([[-7, -w], [L * .5, -w * .8], [L, -2], [L + 2, 0], [L, 2], [L * .5, w * .8], [-7, w]]);
  o.push(cyl(cx, cy, 8, zt + 1, 4), part('horn', S(k.extrude(rot([[-3, -17], [3, -17], [4, 0], [3, 17], [-3, 17], [-4, 0]]), zt + 5, 3, P, { convex: false }), { tone: 'mid' }) + S(k.extrude(arm(29, 5), zt + 5, 3.2, P), { tone: 'hi', lit: true }) + cyl(cx, cy, 4.4, zt + 8.2, 2, { tone: 'hi' }) + screw(cx, cy, zt + 10.2, 2)));
  o.push(box(-124, 32, 248, 26, 0, 3, { r: 2 }));
  const w = 240 * v.duty / 100, x1 = v.mode === 1 ? -120 : 120 - w;
  const hi = box(x1, 37, Math.max(w, .4), 15, 3, 24, { r: .5, bevel: 0, tone: 'hi', lit: true }), lo = (x, wd) => wd > .4 ? box(x, 37, wd, 15, 3, 3, { r: .5, bevel: 0, tone: 'hi' }) : '';
  o.push(part('pulse', v.mode === 1 ? hi + lo(-120 + w, 240 - w) : lo(-120, 240 - w) + hi));
  const L = T.fig;
  o.push(label(L.servo, [cx + 10, cy - 22, zt + 1], 26, -34), label(L.supply, [1, -66, 20], 0, -40), label(L.board, [-70, -50, 9], -20, -46), label(L.pulse, [clamp(x1 + w / 2, -112, 112), 52, 14], v.mode === 1 ? 28 : -20, 56));
  return o.join('');
}

// ---------- 10 ----------
function f10(v) {
  const o = [bench()], tone = v.dma > .5;
  const rail = (x1, x2, y, on) => box(x1, y, x2 - x1, 7, 0, 5, { r: 1, tone: on ? 'hi' : 'lo', lit: on }) + (on ? Array.from({ length: 5 }, (_, i) => box(x1 + 6 + i * (x2 - x1 - 18) / 4, y + 1, 6, 5, 5, 5, { r: .6, tone: 'hi', bevel: 0 })).join('') : '');
  o.push(part('bypass', rail(-72, 72, -74, tone)));
  const chip = (x, y, w, d, h, s) => box(x, y, w, d, 0, 5, { r: 2 }) + box(x + 5, y + 5, w - 10, d - 10, 5, h, { r: 1.2, tone: 'hi' }) + topText(x + w / 2, y + d / 2 + 3, 5 + h, s, 8, 'hi');
  o.push(part('memory', chip(-124, -78, 52, 56, 7, 'SRAM') + ln([0, 1, 2, 3].map(i => k.segment([-119, -27, 6.4 + i * 1.4], [-77, -27, 6.4 + i * 1.4], P)).join(''), 'faint')));
  o.push(part('viacpu1', rail(-72, -28, -45, !tone)));
  o.push(part('cpu', chip(-28, -56, 56, 38, 7, 'CPU')));
  o.push(part('viacpu2', rail(28, 72, -45, !tone)));
  o.push(part('dac', chip(72, -78, 52, 56, 7, 'DAC')));
  // load gauge standing beside the CPU
  o.push(part('load', box(32, -14, 26, 12, 0, 3, { r: 1.5 }) + box(36, -11, 8, 6, 3, 34, { r: .6, tone: 'lo', bevel: 0 }) + box(46, -11, 8, 6, 3, .5 + 34 * v.load / 100, { r: .6, tone: 'hi', bevel: 0, className: v.late ? 'bad' : '', lit: !v.late })));
  o.push(box(-124, 26, 248, 28, 0, 5, { r: 2 }), ln(k.sideSeam({ x: -124, y: 26, w: 248, d: 28, r: 2 }, 2.5, P, 3), 'faint'));
  const m = v.h.length, w = 238 / m; let s = '';
  for (let i = 0; i < m; i++) s += box(-119 + i * w, 34, w * (m > 40 ? .8 : .86), 12, 5, 1 + v.h[i] * 46, { r: Math.min(.6, w / 5), bevel: 0, tone: 'hi' });
  o.push(part('wave', s));
  const L = T.fig;
  o.push(label(L.bypass, [20, -70, tone ? 10 : 5], 0, -36), label(L.memory, [-98, -60, 12], -16, -36), label(L.dac, [98, -60, 12], 10, -40), label(L.load, [50, -8, 4 + 34 * v.load / 100], 62, 26, 'start'), label(L.wave, [-119 + 238 * .3, 46, 10], -20, 66));
  return o.join('');
}

const list = [f1, f2, f3, f4, f5, f6, f7, f8, f9, f10];
const DEFS = '<defs><radialGradient id="g-red"><stop offset="0" class="gr0"/><stop offset="1" class="gr1"/></radialGradient><radialGradient id="g-green"><stop offset="0" class="gg0"/><stop offset="1" class="gg1"/></radialGradient></defs>';
export const figure = (i, v, desc) => k.figureSvg({ width: W, height: H, label: desc, body: DEFS + list[i](v) });
