// All drawing code, built on the anatomy kit (kit/, MIT licence). The only interface the page uses:
//   FIG[id](input, output, { t, f, dir }) -> SVG string of the bench for that state
//   plot(spec) and smith(input, output, { t, f }) -> SVG strings; plot.at(spec, px) for the pointer readout
// t holds the words, f the number formatters, dir(name) says whether a value is above or below the book's.
// Replace this file to change the drawings. It holds no sentences and no formulas for results.
import * as k from '../kit/iso-kit.mjs';
import * as G from '../kit/lathe.mjs';

const W = 620;
// live.labels: names and values of the last drawing, for the list used on phones. live.arm(turn): path of the sampling arm.
const live = {};
const n1 = (v) => Math.round(v * 10) / 10;
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const each = (n, fn) => Array.from({ length: Math.max(0, Math.round(n)) }, (_, i) => fn(i)).join('');
// a coil's lead ends on a solder dot
const solder = (...ds) => k.dotsSvg(ds.flatMap((d) => { const q = [...d.matchAll(/(-?[\d.]+)[ ,](-?[\d.]+)/g)].map((m) => [+m[1], +m[2]]); return [q[0], q[q.length - 1]]; }), { size: 1.3, tone: 'hi' });
const arrow = (d) => d > 0 ? ' ▲' : d < 0 ? ' ▼' : '';
const cache = new Map();
const memo = (name, args, fn) => { const key = name + JSON.stringify(args); if (!cache.has(key)) { if (cache.size > 3000) cache.clear(); cache.set(key, fn()); } return cache.get(key); };

// A bench holds a projection and a list of parts, each with the point it is sorted by.
function bench(H, top, { x = -196, w = 392, y = -62, d = 124, azimuth = 64, strip = true } = {}) {
  const plate = { x, y, w, d, r: 8 };
  const P = k.fitProjection([...k.boxCorners(plate, -17, 0), [x + 20, y + 20, top], [x + w - 20, y + 20, top]], W, H, { pad: 14, azimuth });
  const items = [], labels = [], at = (p) => k.iso(p, P);
  const S = (paths, style) => k.solidSvg(paths, style), L = (d, tone = 'lo', free) => k.lineSvg(d, { tone, free }), D = (pts, size = .5, tone = 'mid') => k.dotsSvg(pts.map(at), { size, tone });
  const box = (px, py, pw, pd, z, h, { r = 1.5, tone = 'mid', bevel = .5, steps = 3, ...style } = {}) => memo('box', [H, top, px, py, pw, pd, z, h, r, tone, bevel, steps, style], () => S(k.slabOf({ x: px, y: py, w: pw, d: pd, r }, z, h, P, steps, bevel), { tone, ...style }));
  const cyl = (px, py, r, z, h, { tone = 'mid', bevel = 0, steps = 24, ...style } = {}) => memo('cyl', [H, top, px, py, r, z, h, tone, bevel, steps, style], () => S(k.cylinder(px, py, r, z, h, P, steps, bevel), { tone, ...style }));
  const turned = (profile, o, axis, { tone = 'mid', ...style } = {}) => memo('turn', [H, top, profile, o, axis, tone, style], () => S(G.solidOf(profile, G.frameAlong(o, axis), P), { tone, ...style }));
  const path = (pts, cls, closed) => `<path class="${cls}" d="${k.pathOf(pts.map(at), closed)}"/>`;
  const onFront = (pts, fy, cls, closed) => path(pts.map(([px, pz]) => [px, fy, pz]), cls, closed);
  const frontText = (px, fy, z, s, size = 6, cls = '', anchor = 'middle') => `<g class="ft ${cls}">${k.faceTextSvg(k.sideMatrix([px, fy], z, P, 'left'), s, { size, tone: 'hi', anchor })}</g>`;
  const topText = (px, py, z, s, size = 6, cls = '') => `<g class="ft ${cls}">${k.faceTextSvg(k.topMatrix([px, py], z, P, 'x'), String(s), { size, tone: 'hi', anchor: 'middle' })}</g>`;
  const b = {
    P, at, S, L, D, box, cyl, turned, path, onFront, frontText, topText,
    put: (point, ...svg) => items.push([k.depthOf(point, P), svg.join('')]),
    label: (point, name, value = '', dir = 0, dy = 0) => { const [sx, sy] = at(point); labels.push({ x: sx, y: sy + dy, name, value: value ? value + arrow(dir) : '' }); },
    window: (px, fy, z, pw, ph) => onFront([[px - 1.6, z - 1.6], [px + pw + 1.6, z - 1.6], [px + pw + 1.6, z + ph + 1.6], [px - 1.6, z + ph + 1.6]], fy, 'bezel', true) + onFront([[px, z], [px + pw, z], [px + pw, z + ph], [px, z + ph]], fy, 'screen', true),
    // knob on a front face: skirt, knurled grip, pointer
    knob(px, fy, z, r, turn) {
      const F = G.frameOf([px, fy, z], [0, 1, 0], [1, 0, 0], [0, 0, 1]), a = (turn * 270 - 135) * Math.PI / 180;
      return memo('knob', [H, top, px, fy, z, r], () => S(G.disc(0, 1.2, r + 1.4, F, P), { tone: 'lo' }) + S(G.disc(1.2, 5.4, r, F, P), { tone: 'mid', inner: L(G.ribsOf(F, 1.2, 5.4, r, 28, P, { seams: true }), 'lo') })) + path([[px, fy + 5.5, z], [px + Math.sin(a) * r, fy + 5.5, z + Math.cos(a) * r]], 'pointerline');
    },
    socket: (px, py, z, axis) => turned([[0, 4.4], [2, 4.4], [2, 2.8], [6, 2.8], [6, 3.4], [9, 3.4]], [px, py, z], axis),
    lamp: (px, fy, z, on) => { const F = G.frameOf([px, fy, z], [0, 1, 0], [1, 0, 0], [0, 0, 1]); return S(G.disc(0, 1.4, 4, F, P), { tone: 'mid' }) + `<path class="${on ? 'lampon' : 'lampoff'}" d="${G.circleOf(F, 1.4, 2.8, P)}"/>`; },
    // instrument case on four feet, lid seam, vents, screws and a front panel
    instrument(px, py, pw, pd, h) {
      return memo('inst', [H, top, px, py, pw, pd, h], () => {
        const plan = { x: px, y: py, w: pw, d: pd, r: 3 }, zt = 4 + h, slots = Math.max(2, Math.min(9, Math.floor(pw / 9)));
        return k.corners(plan, 6).map(([a, c]) => cyl(a, c, 3, 0, 4, { tone: 'lo', steps: 16 })).join('') +
          S(k.slabOf(plan, 4, h, P, 5, .9), { tone: 'mid', inner: L(k.sideSeam(plan, zt - 5, P, 5), 'faint') }) +
          each(slots, (i) => L(k.planOutline({ x: px + pw / 2 - slots * 3 + i * 6, y: py + pd * .3, w: 2.4, d: pd * .38, r: 1.1 }, zt, P, 3), 'lo')) +
          D(k.corners(plan, 4).map(([a, c]) => [a, c, zt]), .55) + box(px + 3, py + pd, pw - 6, 1.6, 7, h - 11, { r: .6, bevel: 0, tone: 'mid' }) +
          D([[px + 6, py + pd + 1.6, 10], [px + pw - 6, py + pd + 1.6, 10], [px + 6, py + pd + 1.6, zt - 7], [px + pw - 6, py + pd + 1.6, zt - 7]], .5);
      });
    },
    // a cable is one filleted route drawn as jacket and highlight; both ends sit in sockets
    cable(pts, cls = '', r = 9) { const q = G.fillet(pts, r).map(at), d = k.pathOf(q); return `<path class="cable-edge ${cls}" d="${d}"/><path class="cable-body ${cls}" d="${d}"/><path class="cable-shine" d="${d}"/>`; },
    // graduated post with a sliding collar: height stands for a level
    post(px, py, h, step, every) {
      return memo('post', [H, top, px, py, h, step, every], () => cyl(px, py, 8, 0, 3, { bevel: .5 }) + cyl(px, py, 5, 3, 3) + S(k.slabOf({ x: px - 3.4, y: py - 2, w: 6.8, d: 4, r: .6 }, 6, h, P, 2), { tone: 'mid', crease: 'none' }) +
        each(Math.floor(h / step) + 1, (i) => { const z = 6 + i * step, len = i % every ? 2.4 : 4.6; return L(k.segment([px - 3.4, py + 2, z], [px - 3.4 + len, py + 2, z], P), i % every ? 'lo' : 'mid'); }) + S(k.slabOf({ x: px - 4.4, y: py - 3, w: 8.8, d: 6, r: 1 }, 6 + h, 3, P, 2, .4), { tone: 'mid' }) + D([[px - 1.5, py + 6, 3], [px + 5, py + 3, 3]], .45));
    },
    collar: (px, py, z, cls = '') => `<g class="${cls}">${S(k.slabOf({ x: px - 6, y: py - 4, w: 12, d: 8.4, r: 1.4 }, z - 2.6, 5.2, P, 3, .4), { tone: 'hi', lit: true })}${path([[px - 6, py + 4.5, z], [px + 6, py + 4.5, z]], 'mark')}</g>`,
    chip(px, py, pw, pd, z, name) {
      return memo('chip', [H, top, px, py, pw, pd, z, name], () => { const n = Math.max(2, Math.floor(pw / 6)); return each(n, (i) => box(px + 3 + i * (pw - 8) / (n - 1), py + pd - .5, 2, 3, z, 1.2, { r: .2, bevel: 0, tone: 'lo', crease: 'none', steps: 1 })) + box(px, py, pw, pd, z + .8, 5, { r: .8, bevel: .5, tone: 'hi' }) + L(k.ring(px + 4, py + pd - 4, 1.2, z + 5.8, P, 12), 'mid') + topText(px + pw / 2, py + pd / 2 + 2.4, z + 5.8, name, 6.6); });
    },
    can: (px, py, pw, pd, z, h, name) => memo('can', [H, top, px, py, pw, pd, z, h, name], () => box(px - 1, py - 1, pw + 2, pd + 2, z, 1.2, { r: 2, bevel: 0 }) + box(px, py, pw, pd, z + 1.2, h, { r: 3, bevel: .9, tone: 'hi', steps: 4 }) + L(k.planOutline({ x: px + 3, y: py + 3, w: pw - 6, d: pd - 6, r: 2 }, z + 1.2 + h, P, 4), 'faint') + topText(px + pw / 2, py + pd / 2 + 2.4, z + 1.2 + h, name, 6.4)),
    render(alt) {
      const base = memo('base', [H, top, plate, azimuth, strip], () => {
        const out = [`<path class="iso-halo" d="${k.haloOf(plate, -17, 12, P)}"/>`];
        for (const [a, c] of k.corners(plate, 22).sort((p, q) => k.depthOf([...p, 0], P) - k.depthOf([...q, 0], P))) out.push(cyl(a, c, 7, -17, 1.6, { tone: 'lo' }), cyl(a, c, 5.4, -15.4, 3.4));
        out.push(S(k.slabOf(plate, -12, 12, P, 8, 1.6), { tone: 'mid', inner: L(k.sideSeam(plate, -9.5, P, 8), 'faint') }), L(k.planOutline(k.insetPlan(plate, 5), 0, P)));
        const sc = k.corners(plate, 11); out.push(L(sc.map(([a, c]) => k.ring(a, c, 2.4, 0, P, 16)).join('')), D(sc.map(([a, c]) => [a, c, 0]), .55));
        if (strip) { const s = { x: x + 24, y: y + d - 16, w: w - 48, d: 7, r: 1 }; out.push(S(k.slabOf(s, 0, .6, P, 3), { tone: 'lo', crease: 'none' })); const tk = k.topTicks(s.x + 4, s.x + s.w - 4, 4, 5, s.y + .4, .6, [2, 3.8], P); out.push(L(tk.minor), L(tk.major, 'mid')); }
        return out.join('');
      });
      items.sort((a, c) => a[0] - c[0]);
      let pin = 0;
      live.labels = labels.filter((l) => l.name).map(({ name, value }) => ({ name, value }));
      const pins = labels.map((l) => l.name ? `<g class="pin"><circle cx="${n1(clamp(l.x, 16, W - 16))}" cy="${n1(clamp(l.y, 16, H - 16))}" r="14"/><text text-anchor="middle" x="${n1(clamp(l.x, 16, W - 16))}" y="${n1(clamp(l.y, 16, H - 16) + 7)}">${++pin}</text></g>` : '').join('');
      const words = labels.map((l) => { const wide = Math.max(l.name.length * 6.9, l.value.length * 7.2) / 2, lx = clamp(l.x, wide + 2, W - wide - 2); return `<text class="lab${l.name ? ' named' : ''}" text-anchor="middle" x="${n1(lx)}" y="${n1(l.y)}">${l.name ? `<tspan x="${n1(lx)}">${l.name}</tspan>` : ''}${l.value ? `<tspan class="val" x="${n1(lx)}"${l.name ? ' dy="1.15em"' : ''}>${l.value}</tspan>` : ''}</text>`; }).join('');
      return `<svg class="iso-svg" viewBox="0 0 ${W} ${H}" role="img" aria-label="${alt}">${base}${items.map((q) => q[1]).join('')}${words}${pins}</svg>`;
    },
  };
  return b;
}
const noiseSeq = (() => { let s = 7; const u = () => (s = (s * 16807) % 2147483647) / 2147483647, out = []; for (let i = 0; i < 700; i++) out.push(Math.sqrt(-2 * Math.log(u())) * Math.cos(2 * Math.PI * u())); return out; })();
const X3 = [1, 0, 0], Y3 = [0, 1, 0];

const FIG = {
  // Signal chain with level posts behind it: each collar rides at the level in dBm at that point.
  decibels(i, o, { t, f, dir }) {
    const b = bench(372, 136), Z = (d) => 6 + (d + 120) / 180 * 126, xs = [-164, -52, 44, 164], py = -42;
    xs.forEach((x) => b.put([x, py, 0], b.post(x, py, 126, 7, 3)));
    b.put([0, py, 1], b.path([[-176, py + 2.2, Z(0)], [176, py + 2.2, Z(0)]], 'refwire'));
    b.put([0, py + 1, 2], b.path(xs.map((x, j) => [x, py + 4.5, Z(o.levels[j])]), 'sigwire'));
    xs.forEach((x, j) => { b.put([x, py + 4, 3], b.collar(x, py, Z(o.levels[j]), 'sigc')); b.label([x, py, Z(o.levels[j])], '', `${f.minus(o.levels[j])} dBm`, 0, -14); });
    // microphone on a desk stand
    b.put([-158, 14, 0], b.cyl(-158, 14, 15, 0, 3, { bevel: .7, steps: 36 }), b.cyl(-158, 14, 11, 3, 1.4), b.L(k.ring(-158, 14, 8, 4.4, b.P, 28), 'faint'), b.cyl(-158, 14, 2, 4.4, 24, { crease: 'none' }), b.cyl(-158, 14, 4, 28, 3), b.turned([[0, 5], [8, 6], [10, 6]], [-158, 14, 31], [0, 0, 1], { tone: 'hi' }), b.S(G.sphereOf([-158, 14, 47], 9, b.P), { tone: 'hi' }), b.L(k.sideArc(-158, 14, 9, 47, b.P, 24), 'mid') + b.L(k.sideArc(-158, 14, 7.6, 51.8, b.P, 24) + k.sideArc(-158, 14, 7.6, 42.2, b.P, 24), 'lo'));
    b.put([-125, 14, 0], b.cable([[-154, 18, 6], [-138, 18, 3], [-128, 14, 14], [-117, 14, 14]]));
    // preamplifier
    b.put([-84, 14, 0], b.socket(-108, 14, 14, [-1, 0, 0]), b.instrument(-108, -4, 48, 34, 32), b.knob(-96, 31.6, 22, 6, i.a1 / 30), b.lamp(-72, 31.6, 25, true), b.socket(-60, 14, 14, X3));
    b.put([-40, 14, 0], b.cable([[-51, 14, 14], [-20 - i.pad * .35, 14, 14]]));
    // attenuator: a turned, finned barrel on two V-blocks, longer for more loss
    const len = 18 + i.pad * .95, c = 0, F = [c - len / 2, 14, 18];
    b.put([c, 14, 0], ...[c - len / 2 + 4, c + len / 2 - 8].map((x) => b.box(x, 5, 5, 18, 0, 12)), b.turned([[-10, 3.4], [-3, 3.4], [-3, 5], [0, 5]], F, X3), b.S(G.solidOf([[0, 9], [1, 10], [len - 1, 10], [len, 9]], G.frameAlong(F, X3), b.P), { tone: 'hi', inner: b.L(each(Math.floor((len - 6) / 5) + 1, (j) => G.arcOf(G.frameAlong(F, X3), 3 + j * 5, 10, b.P)), 'lo') }), b.turned([[0, 5], [3, 5], [3, 3.4], [10, 3.4]], [c + len / 2, 14, 18], X3));
    b.put([60, 14, 0], b.cable([[c + len / 2 + 9, 14, 18], [70, 14, 14]]));
    // power amplifier with heatsink fins
    const fins = 4 + Math.round(i.a3 / 5);
    b.put([110, 14, 0], b.socket(80, 14, 14, [-1, 0, 0]), b.box(80, -8, 62, 42, 0, 26, { r: 2, bevel: .8 }), b.L(k.sideSeam({ x: 80, y: -8, w: 62, d: 42, r: 2 }, 21, b.P, 3), 'faint'), each(fins, (j) => b.box(84 + j * (52 / (fins - 1)), -5, 2.2, 36, 26, 15, { r: .3, bevel: 0, steps: 1 })), b.frontText(111, 34.2, 8, '+ −', 7), b.lamp(94, 34, 13, true), b.socket(142, 14, 14, X3), b.cable([[150, 14, 14], [166, 14, 14], [184, 30, 4]]), b.turned([[0, 4], [5, 4]], [181, 27, 4], [1, 1, 0]));
    b.label([-158, 34, 0], t.mic, '', 0, 26); b.label([-84, 34, 0], t.pre, `+${f.d(i.a1, 0)} dB`, dir('a1'), 26); b.label([0, 34, 0], t.pad, `−${f.d(i.pad, 0)} dB`, dir('pad'), 26); b.label([111, 34, 0], t.power, `+${f.d(i.a3, 0)} dB`, dir('a3'), 26);
    return b.render(t.alt);
  },

  // Coil, variable capacitor and resistor in series; the posts behind read the voltage across each part.
  tuned(i, o, { t, f, dir }) {
    const b = bench(372, 136), Z = (v) => 6 + clamp((Math.log10(Math.max(v, .01)) + 1) / 4, 0, 1) * 120, py = -42;
    const g = clamp(o.i / o.ipeak, 0, 1), wire = (pts) => b.path(pts, 'buswire') + `<g style="opacity:${n1(g * 10) / 10}">${b.path(pts, 'sigwire')}</g>`;
    [[-44, o.vl], [42, o.vc], [112, o.vr]].forEach(([x, v]) => { b.put([x, py, 0], b.post(x, py, 120, 5, 6)); b.put([x, py + 4, 3], b.collar(x, py, Z(v), 'sigc')); b.label([x, py, Z(v)], '', f.v(v), 0, -14); });
    b.put([-140, 8, 0], b.instrument(-182, -14, 76, 40, 56), b.window(-174, 27.7, 34, 60, 17), b.frontText(-144, 27.8, 39, `${f.d(i.f, 0)} kHz`, 10, 'scr'), b.knob(-160, 27.6, 20, 7, (i.f - 800) / 400), b.knob(-128, 27.6, 20, 7, i.vs / 10), b.socket(-106, 6, 24, X3));
    b.put([-80, 6, 0], wire([[-98, 6, 24], [-76, 6, 24], [-76, 6, 28], [-70, 6, 28]]));
    // coil on a grooved former held by two cheeks
    const c1 = k.coil(-66, -20, [6, 28], 15, 13, 'x', b.P);
    b.put([-43, 6, 0], b.box(-74, -14, 5, 40, 0, 46, { r: 1 }), k.lineSvg(c1.back, { tone: 'mid' }), b.turned([[0, 13], [52, 13]], [-69, 6, 28], X3, { tone: 'lo' }), `<g class="copper">${k.lineSvg(c1.front, { tone: 'mid' })}</g>`, solder(c1.back), b.box(-17, -14, 5, 40, 0, 46, { r: 1 }), b.D([[-71.5, 20, 46], [-14.5, 20, 46]], .6), b.turned([[0, 3], [3, 3], [3, 1.6], [6, 1.6]], [-12, 6, 28], X3));
    b.put([-1, 6, 0], wire([[-6, 6, 28], [10, 6, 28], [10, 6, 32], [16, 6, 32]]));
    // variable capacitor: rotor plates swing out of the stator as the capacitance falls
    const half = (r, a) => Array.from({ length: 17 }, (_, j) => { const q = a + Math.PI * j / 16; return [Math.cos(q) * r, Math.sin(q) * r]; }), out = clamp((400 - i.c) / 150, 0, 1) * Math.PI * .85;
    const plates = each(7, (j) => { const x = 24 + j * 6; const st = memo('st', [x], () => b.S(G.prismOf(G.frameOf([x, 6, 32], X3, Y3, [0, 0, 1]), half(21, Math.PI), 0, 1.1, b.P), { tone: 'mid' })); return st + `<g class="rotor">${b.S(G.prismOf(G.frameOf([x + 3, 6, 32], X3, Y3, [0, 0, 1]), half(19, Math.PI + out), 0, 1.1, b.P), { tone: 'hi' })}</g>`; });
    b.put([42, 6, 0], b.box(14, -18, 4, 48, 0, 56, { r: 1 }), b.turned([[0, 2.2], [52, 2.2]], [16, 6, 32], X3), plates, b.box(68, -18, 4, 48, 0, 56, { r: 1 }), b.D([[16, 24, 56], [70, 24, 56]], .6), b.turned([[0, 3], [5, 3], [5, 7], [12, 7]], [72, 6, 32], X3, { tone: 'hi' }));
    b.put([88, 6, 0], wire([[84, 6, 32], [90, 6, 32], [90, 6, 20], [96, 6, 20]]));
    // resistor on two standoffs
    b.put([112, 6, 0], ...[96, 128].map((x) => b.cyl(x, 6, 4, 0, 16) + b.cyl(x, 6, 2.6, 16, 6)), b.turned([[0, 1], [6, 1]], [97, 6, 20], X3), b.turned([[0, 5.4], [1.5, 7, 1], [5, 7.4, 1], [8, 6.2, 1], [14, 6.2, 1], [17, 7.4, 1], [20, 7, 1], [21.5, 5.4]], [101, 6, 20], X3, { tone: 'hi' }), b.L([110, 112, 114].map((x) => G.arcOf(G.frameAlong([0, 6, 20], X3), x, 6.2, b.P)).join(''), 'hi'));
    b.put([140, 6, 0], wire([[128, 6, 22], [142, 6, 22], [142, 6, 26], [148, 6, 26]]));
    // current meter
    const a = Math.PI * (.85 - .7 * g), mx = 168, mz = 26, my = 27.7;
    b.put([168, 8, 0], b.instrument(148, -14, 40, 40, 56), b.window(152.5, my, 23, 31, 27), b.onFront(Array.from({ length: 15 }, (_, j) => { const q = Math.PI * (.85 - .7 * j / 14); return [mx + Math.cos(q) * 20, mz + Math.sin(q) * 20]; }), my, 'scrline'), b.onFront([[mx, mz], [mx + Math.cos(a) * 19, mz + Math.sin(a) * 19]], my, 'scrsig'), b.D([[168, my, 15]], 1.4));
    b.label([-144, 40, 0], t.gen, `${f.d(i.vs, 1)} V`, dir('vs'), 24); b.label([-43, 40, 0], t.coil, `${f.s(o.xl, 3)} Ω`, 0, 24); b.label([42, 40, 0], t.cap, `${f.d(i.c, 0)} pF`, dir('c'), 24); b.label([112, 40, 0], t.res, `${f.d(i.r, 0)} Ω`, dir('r'), 24); b.label([172, 40, 0], t.amps, f.a(o.i), dir('i'), 24);
    return b.render(t.alt);
  },

  // Transmitter, mast, scope, and three columns whose heights are the powers.
  am(i, o, { t, f, dir }) {
    const b = bench(384, 156);
    const a = Math.PI * (.85 - .7 * clamp(o.it / 12.5, 0, 1)), mx = -154, mz = 76, my = 29.7;
    b.put([-154, 6, 0], b.instrument(-184, -22, 60, 50, 104), b.window(-178, my, 72, 48, 27), b.onFront(Array.from({ length: 15 }, (_, j) => { const q = Math.PI * (.85 - .7 * j / 14); return [mx + Math.cos(q) * 20, mz + Math.sin(q) * 20]; }), my, 'scrline'), each(8, (j) => { const q = Math.PI * (.85 - .1 * j); return b.onFront([[mx + Math.cos(q) * 20, mz + Math.sin(q) * 20], [mx + Math.cos(q) * 16.5, mz + Math.sin(q) * 16.5]], my, 'scrline'); }), b.onFront([[mx, mz], [mx + Math.cos(a) * 18, mz + Math.sin(a) * 18]], my, 'scrsig'),
      b.knob(-168, 29.6, 54, 7, i.ic / 10), b.knob(-140, 29.6, 54, 7, i.m / 100), each(5, (j) => b.onFront([[-176, 18 + j * 5], [-132, 18 + j * 5], [-132, 20.4 + j * 5], [-176, 20.4 + j * 5]], my, 'slot', true)), b.socket(-124, 6, 30, X3));
    b.put([-100, 6, 0], b.cable([[-115, 6, 30], [-104, 6, 30], [-92, 6, 12], [-82, 6, 12]]));
    // lattice mast on a base insulator
    const mz0 = 22, mz1 = 150, q = (z) => 7.5 - 4.5 * (z - mz0) / (mz1 - mz0), legs = [[-1, -1], [1, -1], [1, 1], [-1, 1]], mxs = -76, mys = -4, pt = (l, z) => [mxs + legs[l][0] * q(z), mys + legs[l][1] * q(z), z];
    b.put([-76, -4, 0], b.box(-94, -22, 36, 36, 0, 5, { r: 2, bevel: .8 }), b.D(k.corners({ x: -94, y: -22, w: 36, d: 36 }, 5).map(([x, y]) => [x, y, 5]), .6), b.turned([[0, 8], [3, 8], [5, 5, 1], [8, 7, 1], [10, 5, 1], [13, 7, 1], [15, 8], [17, 8]], [-76, -4, 5], [0, 0, 1], { tone: 'hi' }), b.box(-82, 4, 10, 8, 5, 12, {}),
      `<g class="mast">${each(4, (l) => b.path([pt(l, mz0), pt(l, mz1)], 'mastline')) + each(12, (s) => { const z1 = mz0 + s * (mz1 - mz0) / 12, z2 = mz0 + (s + 1) * (mz1 - mz0) / 12; return [[3, 2], [2, 1]].map(([l, m]) => b.path([pt(s % 2 ? l : m, z1), pt(s % 2 ? m : l, z2)], 'mastbrace') + b.path([pt(l, z2), pt(m, z2)], 'mastbrace')).join(''); })}</g>`, b.S(G.sphereOf([-76, -4, 153], 3.4, b.P), { tone: 'hi' }));
    const pw = clamp(Math.sqrt(o.pt / 1295), 0, 1.4), [wx, wy] = b.at([-76, -4, 140]);
    b.put([-76, -4, 1], each(3, (j) => [-1, 1].map((s) => `<path class="wave" style="opacity:${n1(clamp(pw * (1.05 - j * .25), 0, 1) * 10) / 10}" d="M${n1(wx + s * (16 + j * 10))} ${n1(wy - 12 - j * 5)}Q${n1(wx + s * (24 + j * 13))} ${n1(wy)} ${n1(wx + s * (16 + j * 10))} ${n1(wy + 12 + j * 5)}"/>`).join('')));
    // oscilloscope
    const sx = -34, sw = 92, sz = 24, sh = 58, sy = 23.7, mid = sz + sh / 2, A = 13.5, m = i.m / 100, tr = [], up = [], dn = [];
    for (let j = 0; j <= 420; j++) { const u = j / 420, e = -Math.cos(4 * Math.PI * u), c = 2 * Math.PI * 22 * u, y = i.mode === 'am' ? (1 + m * e) * Math.sin(c) : i.mode === 'dsb' ? m * e * Math.sin(c) : m / 2 * Math.sin(c * 1.09), env = i.mode === 'am' ? 1 + m * e : i.mode === 'dsb' ? Math.abs(m * e) : m / 2, x = sx + u * sw; tr.push([x, mid + A * y]); if (!(j % 6)) { up.push([x, mid + A * env]); dn.push([x, mid - A * env]); } }
    b.put([20, 0, 0], b.instrument(-42, -26, 132, 48, 86), b.window(sx, sy, sz, sw, sh), each(3, (j) => b.onFront([[sx + 23 * (j + 1), sz], [sx + 23 * (j + 1), sz + sh]], sy, 'scrgrid')), b.onFront([[sx, mid], [sx + sw, mid]], sy, 'scrgrid'), b.onFront(tr, sy, 'scrsig thin'), b.onFront(up, sy, 'scrref') + b.onFront(dn, sy, 'scrref'), b.knob(74, 23.6, 72, 6, .5), b.knob(74, 23.6, 50, 6, .3), b.lamp(74, 23.6, 28, true));
    // power columns
    const h = (p) => 100 * clamp(p / Math.max(o.pc, 1), 0, 1), col = (x, p, cls) => { b.put([x, 0, 0], b.cyl(x, 0, 11, 0, 4, { bevel: .6, steps: 32 }), b.L(k.ring(x, 0, 8.4, 4, b.P, 28), 'lo'), p > 0 ? `<g class="${cls}">${b.S(k.cylinder(x, 0, 7, 4, Math.max(.6, h(p)), b.P, 28, .6), { tone: 'hi', lit: true })}</g>` : ''); b.label([x, 0, 4 + h(p)], '', f.w(p), 0, -10); };
    col(112, i.mode === 'ssb' ? 0 : o.one, 'sigc'); col(142, o.carrier, 'refc'); col(172, o.one, 'sigc');
    b.label([-154, 38, 0], t.tx, f.a(o.it), dir('it'), 24); b.label([-76, 38, 0], t.mast, f.w(o.pt), dir('pt'), 24); b.label([22, 38, 0], t.scope, '', 0, 24); b.label([112, 20, 0], t.lsb, '', 0, 24); b.label([142, 20, 0], t.car, '', 0, 44); b.label([172, 20, 0], t.usb, '', 0, 19);
    return b.render(t.alt);
  },

  // Modulated generator and spectrum analyser. The caliper on the ledge is set to Carson's bandwidth at the screen's scale.
  fm(i, o, { t, f, dir }) {
    const b = bench(352, 142), sx = -62, sw = 218, sz = 34, sh = 92, fy = 19.7, X = (kHz) => sx + sw / 2 + kHz * sw / 210, Zv = (v) => sz + 12 + v * 74;
    b.put([-142, 0, 0], b.instrument(-184, -26, 80, 44, 92), b.knob(-144, 19.6, 74, 11, (i.fd - 1) / 49), b.knob(-144, 19.6, 38, 11, (i.fm - 2) / 13), b.lamp(-174, 19.6, 84, true), b.D([[-174, 19.8, 74], [-174, 19.8, 38]], 1), b.socket(-104, 0, 22, X3));
    b.put([-86, 0, 0], b.cable([[-95, 0, 22], [-79, 0, 22]]), b.socket(-72, 0, 22, [-1, 0, 0]));
    let lines = ''; o.J.forEach((v, n) => { if (n * i.fm > 100 || Math.abs(v) < .002) return; for (const s of n ? [n, -n] : [0]) lines += b.onFront([[X(s * i.fm), Zv(0)], [X(s * i.fm), Zv(Math.abs(v))]], fy, n > o.n ? 'scrgrid' : 'scrsig'); });
    const half = o.carson / 2, br = (w, z, cls) => b.onFront([[X(-w / 2), z - 2.5], [X(-w / 2), z + 2.5]], fy, cls) + b.onFront([[X(w / 2), z - 2.5], [X(w / 2), z + 2.5]], fy, cls) + b.onFront([[X(-w / 2), z], [X(w / 2), z]], fy, cls);
    b.put([48, 0, 0], b.instrument(-72, -30, 262, 48, 128), b.window(sx, fy, sz, sw, sh), each(9, (j) => b.onFront([[X(-100 + j * 25), Zv(0)], [X(-100 + j * 25), sz + sh]], fy, 'scrgrid')), b.onFront([[X(-half), Zv(0)], [X(half), Zv(0)], [X(half), sz + sh - 4], [X(-half), sz + sh - 4]], fy, 'scrband', true), lines, b.onFront([[sx, Zv(0)], [sx + sw, Zv(0)]], fy, 'scrline'), br(o.bw, sz + sh - 9, 'scralt'), b.frontText(X(0), fy + .1, sz + 3, t.fc, 7, 'scr'), b.frontText(X(-103), fy + .1, sz + 3, '−100', 7, 'scr', 'start'), b.frontText(X(103), fy + .1, sz + 3, '+100 kHz', 7, 'scr', 'end'), b.knob(174, 19.6, 108, 7, .5), b.knob(174, 19.6, 82, 7, .4), b.lamp(174, 19.6, 58, true), b.D(Array.from({ length: 6 }, (_, j) => [166 + j % 3 * 7, 19.8, 40 - Math.floor(j / 3) * 7]), 1.1));
    // caliper: a scale bar with two jaws
    const jaw = (kHz) => b.box(X(kHz) - 2, 22, 4, 13, 3, 17, { r: .6, tone: 'hi', bevel: .3 }) + b.box(X(kHz) - 5, 24, 10, 10, 3, 7, { r: 1, tone: 'hi' }) + b.D([[X(kHz), 30, 10]], .7);
    const tk = k.sideTicks(sx + 4, sx + sw - 4, 5.2, 5, 33, 7, [1.6, 3.2], b.P);
    b.put([48, 30, 0], b.box(sx, 26, sw, 7, 2, 5, { r: .6 }), b.box(sx + 6, 26, 8, 7, 0, 2, {}), b.box(sx + sw - 14, 26, 8, 7, 0, 2, {}), b.L(tk.minor) + b.L(tk.major, 'mid'), `<g class="refc">${jaw(-half)}${jaw(half)}</g>`);
    b.label([-144, 26, 90], t.dev, `${f.d(i.fd, 0)} kHz`, dir('fd'), -26); b.label([-144, 40, 0], t.mod, `${f.d(i.fm, 1)} kHz`, dir('fm'), 24); b.label([48, 44, 0], t.cal, `${f.s(o.carson, 3)} kHz`, dir('carson'), 24); b.label([48, -30, 134], t.span, `${f.s(o.bw, 3)} kHz`, dir('bw'), -28);
    return b.render(t.alt);
  },

  // The loop on one board, with a counter behind and one count cycle laid out to scale on the ledge.
  synth(i, o, { t, f, dir }) {
    const b = bench(340, 100, { y: -72, d: 138, strip: false }), z = 7;
    const board = { x: -184, y: -28, w: 368, d: 66, r: 3 };
    b.put([-300, -260, 0], b.instrument(-60, -68, 120, 30, 60), b.window(-52, -36.3, 24, 82, 26), b.frontText(-11, -36.2, 32, o.locked ? f.d(o.fo, 1) : t.dash, 15, 'scr'), b.lamp(44, -36.4, 46, o.locked), b.knob(44, -36.4, 25, 6, .5));
    b.put([-300, -200, 0], ...k.corners(board, 8).map(([x, y]) => b.cyl(x, y, 3.4, 0, 5, { steps: 6 })), `<g class="board">${b.box(board.x, board.y, board.w, board.d, 5, 2, { r: 3, bevel: 0, tone: 'hi' })}</g>`, b.L(k.corners(board, 8).map(([x, y]) => k.ring(x, y, 2.6, z, b.P, 14)).join(''), 'mid'), b.D(k.corners(board, 8).map(([x, y]) => [x, y, z]), .7));
    const tr = (pts) => b.path(pts.map(([x, y]) => [x, y, z]), 'track');
    b.put([-300, -190, 0], tr([[-140, -12], [-70, -12], [70, -12], [150, -12]]), tr([[150, -8], [150, 24], [-26, 24], [-26, -6]]), tr([[108, 24], [108, 32], [60, 32]]), tr([[8, 20], [96, 20]]));
    b.put([-152, -12, 0], b.can(-172, -22, 34, 18, z, 9, '10M'));
    b.put([-98, -12, 0], b.chip(-122, -22, 46, 18, z, `÷${i.div}`)); b.put([-26, -12, 0], b.chip(-52, -22, 46, 18, z, t.pd));
    // loop filter: a resistor and two capacitors
    b.put([32, -12, 0], b.turned([[0, 1], [3, 1], [3, 3.2], [13, 3.2], [13, 1], [16, 1]], [8, -12, z + 4], X3, { tone: 'hi' }), ...[[36, 6, 15], [54, 4.6, 11]].map(([x, r, h]) => b.cyl(x, -12, r + .8, z, 1, { tone: 'lo' }) + b.cyl(x, -12, r, z + 1, h, { tone: 'hi', bevel: .8, steps: 28 }) + b.L(k.ring(x, -12, r - 2, z + 1 + h, b.P, 20) + k.lineOnTop([x - r + 2, -12], [x + r - 2, -12], z + 1 + h, b.P), 'lo')));
    b.put([140, -12, 0], b.can(96, -23, 72, 20, z, 13, 'VCO'));
    b.put([140, 22, 0], b.chip(96, 13, 76, 20, z, `÷${i.m}/${i.m + 1}`)); b.put([-8, 22, 0], b.chip(-66, 13, 58, 20, z, `N ${f.d(i.n, 0)}`)); b.put([40, 22, 0], b.chip(12, 13, 50, 20, z, `A ${f.d(i.a, 0)}`));
    b.put([-120, 22, 0], each(4, (j) => b.box(-168 + j * 20, 17, 9, 5, z, 3, { r: .4, bevel: .2, tone: 'mid' }) + b.box(-166.5 + j * 20, 17, 6, 5, z, 3.2, { r: .2, bevel: 0, tone: 'hi' })));
    // one divider cycle: long blocks for ÷(M+1), the rest for ÷M
    const x0 = -176, L0 = 352, wA = L0 * o.countsHigh / o.r;
    b.put([0, 52, 0], b.box(x0 - 3, 46, L0 + 6, 13, 0, 2, { r: 1.5, tone: 'mid' }), wA > .5 ? `<g class="sigc">${b.box(x0, 48, wA, 9, 2, 6, { r: .6, tone: 'hi', lit: true })}</g>` : '', `<g class="refc">${b.box(x0 + wA + 1, 48, L0 - wA - 1, 9, 2, 6, { r: .6, tone: 'hi', lit: true })}</g>`, b.L(each(Math.floor(i.n / 10), (j) => { const p = (j + 1) * 10, c = p <= i.a ? p * (i.m + 1) : i.a * (i.m + 1) + (p - i.a) * i.m, x = x0 + L0 * c / o.r; return x > x0 + L0 - 1 ? '' : k.lineOnTop([x, 48], [x, 57], 8, b.P); }), 'mid'));
    b.label([0, -52, 64], t.counter, o.locked ? `${f.d(o.fo, 1)} MHz` : t.nolock, dir('fo'), -28);
    b.label([-155, -22, 24], t.xtal, '', 0, -12); b.label([-90, -22, 20], t.ref, `${f.s(o.fref, 4)} kHz`, dir('fref'), -26); b.label([134, -23, 26], t.vco, '', 0, -12);
    b.label([x0 + 50, 66, 0], t.high, `${f.d(i.a, 0)} × ${i.m + 1}`, dir('a'), 26); b.label([90, 66, 0], t.low, `${f.d(i.n - i.a, 0)} × ${i.m}`, 0, 26);
    return b.render(t.alt);
  },

  // Receiver modules in signal order, with a dial behind that shows what is on the air and what the front end passes.
  superhet(i, o, { t, f, dir }) {
    const b = bench(404, 138), y0 = 16, wz = 40, wh = 84, fy = -24.3, sx = -168, sw = 336, X = (m) => sx + 8 + (m - 212) / 106 * (sw - 16), Zv = (v) => wz + 16 + v * 50;
    const resp = Array.from({ length: 107 }, (_, j) => { const m = 212 + j; return [X(m), Zv((1 + (i.q * (m / i.fs - i.fs / m)) ** 2) ** (-i.stages / 2))]; });
    b.put([0, -50, 0], b.instrument(-180, -58, 360, 32, 128), b.window(sx, fy, wz, sw, wh), b.onFront([[X(212), Zv(0)], ...resp, [X(318), Zv(0)]], fy, 'scrband', true), b.onFront(resp, fy, 'scrref'), b.onFront([[sx, Zv(0)], [sx + sw, Zv(0)]], fy, 'scrline'), each(21, (j) => b.onFront([[X(215 + j * 5), Zv(0)], [X(215 + j * 5), Zv(0) - (j % 4 === 1 ? 5 : 2.6)]], fy, 'scrline')), each(5, (j) => b.frontText(X(220 + j * 20), fy + .1, wz + 2.5, String(220 + j * 20), 7.5, 'scr')),
      b.onFront([[X(i.fs), Zv(0)], [X(i.fs), Zv(1)]], fy, 'scrsig fat'), b.onFront([[X(o.lo1), Zv(0)], [X(o.lo1), Zv(.7)]], fy, 'scralt fat'), b.onFront([[X(o.image), Zv(0)], [X(o.image), Zv(1)]], fy, 'scrghost'), b.onFront([[X(o.image), Zv(0)], [X(o.image), Zv(o.pass)]], fy, 'scrimg fat'), b.D([[-170, fy, 14], [170, fy, 14]], 1));
    // aerial, coil cans, mixers, filters, oscillators
    b.put([-176, y0, 0], b.cyl(-176, y0, 7, 0, 4, { bevel: .5 }), b.cyl(-176, y0, 1.4, 4, 46, { crease: 'none' }), b.S(G.sphereOf([-176, y0, 51], 2.6, b.P), { tone: 'hi' }));
    const bus = (x1, x2) => b.put([(x1 + x2) / 2, y0, 0], b.path([[x1, y0, 7], [x2, y0, 7]], 'buswire') + b.path([[x1, y0, 7], [x2, y0, 7]], 'sigwire'));
    bus(-170, -158);
    for (let j = 0; j < 3; j++) { const x = -158 + j * 20, on = j < i.stages; b.put([x + 8, y0, 0], b.box(x, y0 - 9, 16, 18, 0, 3), on ? b.box(x + 1, y0 - 8, 14, 16, 3, 30, { r: 2, tone: 'hi', bevel: .8 }) + b.cyl(x + 8, y0, 4, 33, 3, { tone: 'mid' }) + b.L(k.lineOnTop([x + 4, y0], [x + 12, y0], 36, b.P), 'hi') : b.D([[x + 5, y0 - 4, 3], [x + 11, y0 + 4, 3]], .8)); }
    bus(-98, -90);
    const mixer = (x) => b.put([x + 11, y0, 0], b.box(x, y0 - 12, 22, 24, 0, 16, { r: 2, bevel: .8, tone: 'hi' }), b.L(k.ring(x + 11, y0, 8, 16, b.P, 32) + k.lineOnTop([x + 5.4, y0 - 5.6], [x + 16.6, y0 + 5.6], 16, b.P) + k.lineOnTop([x + 16.6, y0 - 5.6], [x + 5.4, y0 + 5.6], 16, b.P), 'hi'), b.D(k.corners({ x, y: y0 - 12, w: 22, d: 24 }, 3).map(([p, q]) => [p, q, 16]), .5));
    mixer(-90); bus(-68, -58); b.put([-32, y0, 0], b.can(-58, y0 - 12, 52, 24, 0, 20, f.d(i.if1, 1))); bus(-6, 6); mixer(6); bus(28, 38); b.put([64, y0, 0], b.can(38, y0 - 12, 50, 24, 0, 20, f.d(i.if2, 1))); bus(88, 98);
    b.put([130, y0, 0], b.instrument(98, y0 - 16, 80, 34, 34), b.onFront(Array.from({ length: 33 }, (_, j) => [122 + Math.cos(j * Math.PI / 16) * 13, 21 + Math.sin(j * Math.PI / 16) * 13]), y0 + 19.7, 'speaker', true), each(3, (r) => b.D(Array.from({ length: 6 + r * 6 }, (_, j) => [122 + Math.cos(j * Math.PI * 2 / (6 + r * 6)) * (3.4 + r * 3.6), y0 + 19.7, 21 + Math.sin(j * Math.PI * 2 / (6 + r * 6)) * (3.4 + r * 3.6)]), .9)), b.knob(158, y0 + 19.6, 21, 8, (i.fs - 220) / 4));
    // the two oscillators in front, feeding up into the mixers
    const lo = (x, s) => { b.put([x + 11, y0 + 22, 0], b.path([[x + 11, y0 + 24, 4], [x + 11, y0 + 11, 4]], 'altwire')); b.put([x + 11, y0 + 34, 0], `<g class="altc">${b.box(x - 6, y0 + 23, 34, 16, 0, 12, { r: 2, bevel: .8, tone: 'hi', lit: true })}</g>`, b.topText(x + 11, y0 + 33.4, 12, s, 6.6)); };
    lo(-90, f.d(o.lo1, 1)); lo(6, f.d(o.lo2, 1));
    b.label([X(i.fs), fy, 130], t.want, `${f.d(i.fs, 1)} MHz`, dir('fs'), -34); b.label([Math.max(X(o.image), X(i.fs) + 92), fy, 130], t.image, `${f.d(o.image, 1)} MHz`, dir('image'), -34);
    b.label([-130, 62, 0], t.rf, `Q ${f.d(i.q, 0)}`, dir('q'), 24); b.label([-79, 62, 0], t.lo1, '', 0, 24); b.label([-32, 40, 0], t.if1, '', 0, 24); b.label([17, 62, 0], t.lo2, '', 0, 24); b.label([66, 40, 0], t.if2, '', 0, 24); b.label([140, 44, 0], t.det, '', 0, 24);
    return b.render(t.alt);
  },

  // Low-noise amplifier with its lid off, a thermometer, and a two-trace scope scaled so the signal keeps its size.
  noise(i, o, { t, f, dir }) {
    const b = bench(362, 146), sx = -4, sw = 160, fy = 19.7, z = 8;
    // thermometer on a stand
    const h = 10 + i.tc * 1.3;
    b.put([-172, -6, 0], b.cyl(-172, -6, 11, 0, 4, { bevel: .7, steps: 32 }), b.box(-179, -11, 14, 3, 4, 104, { r: 1 }), b.L(each(26, (j) => k.segment([-179, -8, 28 + j * 2.6], [-179 + (j % 5 ? 2.6 : 5), -8, 28 + j * 2.6], b.P)), 'mid'), `<g class="glass">${b.cyl(-170, -5, 3, 14, 92, { crease: 'none', tone: 'hi' })}</g>`, `<g class="refc">${b.S(G.sphereOf([-170, -5, 14], 5.4, b.P), { tone: 'hi', lit: true })}${b.S(k.cylinder(-170, -5, 1.7, 18, h, b.P, 14), { tone: 'hi', lit: true, crease: 'none' })}</g>`);
    // amplifier: open tray, board, transistor, coils, sockets
    b.put([-140, -40, 0], b.socket(-146, 4, 14, [-1, 0, 0]), b.box(-146, -28, 94, 62, 0, 5, { r: 3, bevel: 0 }), b.box(-146, -28, 94, 4, 5, 17, { r: 1 }), b.box(-146, -24, 4, 54, 5, 17, { r: 1 }), `<g class="board">${b.box(-140, -22, 82, 50, 6, 2, { r: 1.5, bevel: 0, tone: 'hi' })}</g>`, b.path([[-138, 4, z], [-60, 4, z]], 'track'), b.path([[-100, 4, z], [-100, -16, z], [-70, -16, z]], 'track'), b.path([[-100, 4, z], [-100, 22, z], [-76, 22, z]], 'track'));
    const cl = k.coil(-134, -118, [4, 13], 5, 5, 'x', b.P);
    b.put([-120, 5, 0], `<g class="copper">${k.lineSvg(cl.back, { tone: 'mid' })}${k.lineSvg(cl.front, { tone: 'mid' })}</g>`, solder(cl.back), b.box(-107, -3, 14, 14, z, 6, { r: 1, tone: 'hi', lit: true }), b.L(k.ring(-103.5, 7.5, 1.2, 14, b.P, 12), 'hi'), b.box(-110, 2.5, 3, 3, z, 1.4, { r: .3, bevel: 0 }), b.box(-93, 2.5, 3, 3, z, 1.4, { r: .3, bevel: 0 }));
    b.put([-80, -14, 0], b.cyl(-76, -14, 4.6, z, 11, { tone: 'hi', bevel: .7 }), b.box(-90, -18, 9, 5, z, 3, { r: .4 })); b.put([-78, 20, 0], b.cyl(-72, 20, 4, z, 9, { tone: 'hi', bevel: .6 }), b.box(-92, 19, 9, 5, z, 3, { r: .4 }), b.box(-124, 19, 9, 5, z, 3, { r: .4 }));
    b.put([-52, 32, 0], b.box(-146, 30, 94, 4, 5, 17, { r: 1 }), b.D([[-140, 32, 22], [-99, 32, 22], [-58, 32, 22]], .6), b.box(-56, -24, 4, 54, 5, 17, { r: 1 }), b.socket(-52, 4, 14, X3));
    b.put([-30, 4, 0], b.cable([[-43, 4, 14], [-22, 4, 14]]), b.socket(-14, 4, 14, [-1, 0, 0]));
    // scope
    const trace = (z0, sn, off) => { const rms = 1 / Math.sqrt(Math.max(sn, 1e-3)), pts = [], cl2 = []; for (let j = 0; j <= 300; j++) { const s = Math.sin(j / 300 * Math.PI * 10) * Math.SQRT2; pts.push([sx + j / 300 * sw, z0 + clamp((s + noiseSeq[j + off] * rms) * 8.4, -22, 22)]); cl2.push([sx + j / 300 * sw, z0 + s * 8.4]); } return b.onFront(pts, fy, 'scrsig thin') + b.onFront(cl2, fy, 'scrref'); };
    b.put([84, 0, 0], b.instrument(-14, -30, 204, 48, 132), b.window(sx, fy, 78, sw, 48), b.window(sx, fy, 22, sw, 48), each(7, (j) => b.onFront([[sx + 20 * (j + 1), 78], [sx + 20 * (j + 1), 126]], fy, 'scrgrid') + b.onFront([[sx + 20 * (j + 1), 22], [sx + 20 * (j + 1), 70]], fy, 'scrgrid')), trace(102, o.sn, 0), trace(46, o.out, 330), b.knob(174, 19.6, 112, 8, .6), b.knob(174, 19.6, 86, 8, .6), b.knob(174, 19.6, 58, 8, .4), b.lamp(174, 19.6, 34, true));
    b.label([-168, 40, 0], '', `${f.d(i.tc, 0)} °C`, dir('tc'), 24); b.label([-100, 46, 0], t.lna, `NF ${f.d(i.nf, 1)} dB`, dir('nf'), 22); b.label([84, -30, 138], t.in, `S/N ${f.d(o.snDb, 1)} dB`, dir('snDb'), -28); b.label([84, 40, 0], t.out, `S/N ${f.d(o.outDb, 1)} dB`, dir('outDb'), 24);
    return b.render(t.alt);
  },

  // Channel cards in a rack, a rotary sampling switch, and one frame laid out as blocks on the ledge.
  tdm(i, o, { t, f, dir, spin = 0 }) {
    const b = bench(346, 96, { y: -66, d: 128, strip: false }), ch = Math.round(i.ch), bits = Math.round(i.bits), pitch = 150 / ch, w = Math.max(2.6, pitch - 1.6), sync = (j) => i.sync === 'word' && j === ch - 1;
    b.put([-104, -30, 0], b.box(-186, -52, 164, 44, 0, 6, { r: 2, bevel: .8 }), b.box(-186, -52, 164, 4, 6, 72, { r: 1 }), b.box(-186, -48, 5, 40, 6, 72, { r: 1 }), each(ch, (j) => { const x = -179 + j * pitch; return (sync(j) ? '<g class="refc">' : '<g>') + b.box(x, -44, w, 34, 6, 64, { r: .4, bevel: 0, steps: 1, tone: 'hi', lit: sync(j) }) + '</g>' + b.D([[x + w / 2, -9.8, 62], [x + w / 2, -9.8, 14]], .9, 'hi') + (w > 5 ? b.onFront([[x + w * .28, 26], [x + w * .72, 26], [x + w * .72, 50], [x + w * .28, 50]], -9.8, 'slot', true) : ''); }), b.box(-27, -48, 5, 40, 6, 72, { r: 1 }), b.box(-186, -52, 164, 44, 78, 4, { r: 2, bevel: .8 }), b.D([[-180, -14, 82], [-28, -14, 82], [-180, -46, 82], [-28, -46, 82]], .7));
    // rotary switch
    const cx = 52, cy = -22, R = 40;
    live.arm = (turn) => { const a = turn * 2 * Math.PI; return k.pathOf([[cx - Math.sin(a) * 9, cy + Math.cos(a) * 9, 15.4], [cx + Math.sin(a) * (R - 5), cy - Math.cos(a) * (R - 5), 15.4]].map(b.at)); };
    b.put([10, -22, 0], each(5, (j) => b.path([[-22, -36 + j * 5, 12 + j * 1.5], [2, -36 + j * 5, 12 + j * 1.5], [18, -32 + j * 4, 8]], 'ribbon')));
    b.put([cx, cy, 0], b.cyl(cx, cy, R + 3, 0, 5, { bevel: .8, steps: 64 }), b.cyl(cx, cy, R, 5, 6, { bevel: .8, steps: 64, tone: 'hi' }), b.L(k.ring(cx, cy, R - 12, 11, b.P, 48), 'faint'), each(ch, (j) => { const q = j / ch * 2 * Math.PI, x = cx + Math.sin(q) * (R - 6), y = cy - Math.cos(q) * (R - 6); return (sync(j) ? '<g class="refc">' : '<g>') + b.cyl(x, y, ch > 20 ? 1.9 : 2.8, 11, 3, { tone: 'hi', steps: 12, lit: sync(j) }) + '</g>'; }), `<path class="arm" d="${live.arm(spin)}"/>`, b.cyl(cx, cy, 6, 11, 7, { tone: 'hi', bevel: .6 }), b.cyl(cx, cy, 2.4, 18, 5));
    b.put([112, -20, 0], b.cable([[95, -14, 6], [118, -14, 6], [118, -14, 14], [124, -14, 14]]), b.socket(133, -14, 14, [-1, 0, 0]), b.instrument(133, -36, 52, 40, 48), b.window(139, 5.7, 28, 40, 16), b.frontText(159, 5.8, 33, f.d(o.rate, 0), 10, 'scr'), b.lamp(146, 5.6, 17, true), b.D([[158, 5.8, 17], [164, 5.8, 17], [170, 5.8, 17]], 1));
    // the frame
    const x0 = -176, FW = 352, u = FW / o.frame;
    b.put([0, 40, 0], b.box(x0 - 4, 22, FW + 8, 26, 0, 3, { r: 1.5, tone: 'mid' }), each(ch, (j) => { const x = x0 + j * bits * u; return `<g class="${sync(j) ? 'refc' : 'sigc'}">${b.box(x + .5, 26, Math.max(1, bits * u - 1), 18, 3, 9, { r: .5, bevel: 0, steps: 1, tone: 'hi', lit: true })}</g>` + (u > 1.9 ? b.L(each(bits - 1, (q) => k.lineOnTop([x + (q + 1) * u, 26], [x + (q + 1) * u, 44], 12, b.P)), 'lo') : '') + (bits * u > 15 ? b.topText(x + bits * u / 2, 38, 12, sync(j) ? t.id : j + 1, 7, 'onb') : ''); }), i.sync === 'bit' ? `<g class="refc">${b.box(x0 + (o.frame - 1) * u, 24, Math.max(1.4, u - .3), 22, 3, 13, { r: .3, bevel: 0, steps: 1, tone: 'hi', lit: true })}</g>` : '');
    b.label([-104, -30, 88], t.cards, `${ch}`, dir('ch'), -26); b.label([cx, cy, 26], t.sw, `${f.s(i.fs * 1000, 4)} ${t.turns}`, dir('fs'), -44); b.label([160, -30, 54], t.line, f.rate(o.rate), dir('rate'), -28); b.label([0, 62, 0], t.frame, `${o.frame} ${t.bits}, ${f.s(o.tframe, 3)} µs`, dir('frame'), 24);
    return b.render(t.alt);
  },

  // Transmitter, coax with its layers cut back, dipole. Rods stand on the last wavelength of line; their height is the voltage.
  line(i, o, { t, f, dir }) {
    const b = bench(376, 134), y0 = 14, z = 22, x1 = -96, x2 = 92;
    b.put([-140, 4, 0], b.instrument(-184, -18, 70, 44, 72), b.window(-177, 27.7, 48, 56, 18), b.frontText(-149, 27.8, 53, `${f.d(i.f, 0)} MHz`, 10, 'scr'), b.knob(-166, 27.6, 32, 7, (i.f - 50) / 150), b.knob(-138, 27.6, 32, 7, .6), b.lamp(-152, 27.6, 17, true), b.socket(-114, y0, z, X3));
    // voltage rods on a guide bar, 0 to 1 wavelength from the load
    const rods = each(34, (j) => { const d = 1 - j / 33, th = Math.atan2(o.gi, o.gr) - 4 * Math.PI * d, v = Math.hypot(1 + o.g * Math.cos(th), o.g * Math.sin(th)), x = x1 + 6 + j * (x2 - x1 - 12) / 33; return `<g class="sigc">${b.S(k.slabOf({ x: x - 1.3, y: -30, w: 2.6, d: 2.6, r: .3 }, 40, v * 42, b.P, 1), { tone: 'hi', lit: true, crease: 'none' })}</g>`; });
    b.put([-2, -28, 0], ...[x1 + 4, x2 - 4].map((x) => b.cyl(x, -28.6, 6, 0, 3) + b.cyl(x, -28.6, 3, 3, 30, { crease: 'none' })), b.box(x1, -35, x2 - x1, 12, 33, 7, { r: 1.5, bevel: .6 }), b.D([[x1 + 5, -25, 40], [x2 - 5, -25, 40]], .7), rods, b.path([[x1, -26.8, 82], [x2, -26.8, 82]], 'refwire'), b.box(x1 - 4, -33, 4, 8, 33, 88, { r: 1 }), b.box(x2, -33, 4, 8, 33, 88, { r: 1 }));
    // coax: jacket, braid, dielectric, centre conductor
    const Fx = G.frameAlong([0, y0, z], X3);
    b.put([-20, y0, 0], b.cable([[-105, y0, z], [x1 + 2, y0, z]]), ...[-70, -10, 30].map((x) => b.box(x, y0 - 7, 7, 14, 0, z - 8)), b.turned([[0, 8], [118, 8]], [x1, y0, z], X3, { tone: 'hi' }), b.L(G.arcOf(Fx, -40, 8, b.P) + G.arcOf(Fx, -36, 8, b.P), 'lo'), b.S(G.solidOf([[0, 7], [22, 7]], G.frameAlong([22, y0, z], X3), b.P), { tone: 'mid', inner: b.L(G.ribsOf(Fx, 22, 44, 7, 26, b.P, { twist: .9, seams: true }) + G.ribsOf(Fx, 22, 44, 7, 26, b.P, { twist: -.9 }), 'lo') }), b.turned([[0, 5], [20, 5]], [44, y0, z], X3, { tone: 'hi' }), b.turned([[0, 1.6], [28, 1.6]], [64, y0, z], X3, { tone: 'hi' }), b.S(G.sphereOf([92, y0, z], 3, b.P), { tone: 'hi' }));
    // vertical dipole held by a mast behind it
    const rod = (z0, h) => `<g class="sigc">${b.S(k.cylinder(136, 2, 2.6, z0, h, b.P, 16, .4), { tone: 'hi', lit: true })}</g>`;
    b.put([136, -6, 0], b.cyl(150, -12, 16, 0, 4, { bevel: .8, steps: 36 }), b.cyl(150, -12, 3, 4, 76, { crease: 'none' }), b.cyl(150, -12, 4.4, 80, 3), b.L(k.ring(150, -12, 9, 4, b.P, 24), 'faint'));
    b.put([136, 2, 0], rod(16, 48), b.box(130, -10, 24, 8, 64, 14, { r: 2, bevel: .6 }), b.box(129, -4, 14, 12, 64, 14, { r: 2.5, tone: 'hi', bevel: .8 }), b.D([[132, 8.2, 74], [140, 8.2, 74], [132, 8.2, 67], [140, 8.2, 67]], .8), rod(78, 50), b.path([[92, y0, z], [112, y0, z], [126, 9, 60], [134, 8.2, 70]], 'thinwire'), b.D([[134, 8.2, 70]], 1.4, 'hi'));
    b.label([-149, 42, 0], t.tx, `${t.sees} ${f.z(o.rin, o.xin)}`, 0, 24); b.label([-6, 42, 0], t.coax, `${f.d(i.len, 1)} ft = ${f.d(o.waves, 2)} λ`, dir('len'), 24); b.label([140, 42, 0], t.ant, f.z(i.rl, i.xl), dir('rl') || dir('xl'), 24); b.label([-2, -28, 128], t.rods, `SWR ${f.s(o.swr, 3)}`, dir('swr'), -22);
    return b.render(t.alt);
  },

  // Light source, connectors, fibre reel, detector. The posts behind carry the power level, the wire is the receiver's limit.
  fiber(i, o, { t, f, dir }) {
    const b = bench(408, 140), Z = (d) => 6 + clamp((d + 70) / 80, 0, 1) * 128, py = -44, p0 = 10 * Math.log10(i.pt / 1000), lv = [p0, p0 - o.ends, p0 - o.ends - o.connLoss, p0 - o.ends - o.connLoss - o.cable, p0 - o.loss], xs = [-168, -84, -4, 80, 166];
    xs.forEach((x) => b.put([x, py, 0], b.post(x, py, 128, 8, 4)));
    b.put([0, py, 1], b.path([[-180, py + 2.2, Z(-30)], [180, py + 2.2, Z(-30)]], 'refwire')); b.put([0, py + 1, 2], b.path(xs.map((x, j) => [x, py + 4.5, Z(lv[j])]), 'sigwire'));
    xs.forEach((x, j) => { b.put([x, py + 4, 3], b.collar(x, py, Z(lv[j]), 'sigc')); b.label([x, py, Z(lv[j])], '', `${f.minus(f.d(lv[j], 1))}`, 0, -14); });
    const y0 = 12, z = 18, glow = (db) => `style="opacity:${clamp(1.05 + db / 38, .06, 1).toFixed(2)}"`, fib = (pts, db) => { const d = k.pathOf(G.fillet(pts, 8).map(b.at)); return `<path class="cable-edge" d="${d}"/><path class="cable-body" d="${d}"/><path class="fiberlight" ${glow(db)} d="${d}"/>`; };
    b.put([-150, y0, 0], b.instrument(-184, -10, 58, 40, 36), b.knob(-166, 31.6, 20, 7, Math.log10(i.pt / 10) / 2.3), b.lamp(-142, 31.6, 24, true), b.turned([[0, 7], [3, 7], [3, 5], [9, 5], [9, 3.6], [14, 3.6]], [-126, y0, z], X3, { tone: 'hi' }));
    b.put([-86, y0, 0], fib([[-112, y0, z], [-54, y0, z]], -2)); b.put([90, y0, 0], fib([[52, y0, z], [112, y0, z]], -(o.loss - o.spare)));
    const conn = (x) => b.put([x, y0 + .5, 0], b.box(x - 3, y0 - 6, 6, 12, 0, z - 4, { r: .6 }), b.turned([[-5, 3.4], [-2, 3.4], [-2, 5], [2, 5], [2, 3.4], [5, 3.4]], [x, y0, z], X3, { tone: 'hi' })), nc = Math.round(i.conn);
    for (let j = 0; j < nc; j++) conn(j % 2 ? 56 + (j >> 1) * 11.5 : -102 + (j >> 1) * 11.5);
    // reel: two cheeks on a stand, more layers for more length
    const R = 10 + 24 * Math.sqrt(i.len / 20), Fy = (y) => G.frameOf([-2, y, 40], Y3, X3, [0, 0, 1]);
    b.put([-2, y0, 0], b.box(-26, -8, 48, 40, 0, 4, { r: 2, bevel: .8 }), b.box(-6, -7, 8, 4, 4, 38, { r: 1 }), b.S(G.disc(-3, 0, 37, Fy(0), b.P), { tone: 'mid' }), b.S(G.disc(0, 16, R, Fy(0), b.P), { tone: 'hi', inner: b.L(each(7, (j) => G.arcOf(Fy(0), 2 + j * 2, R, b.P)), 'lo') }), `<g ${glow(-(2 + o.connLoss / 2 + o.cable / 2))}>${each(Math.max(2, Math.round(R / 5)), (j) => `<path class="fiberlight" d="${G.circleOf(Fy(0), 16.1, R - 1 - j * 4.2, b.P)}"/>`)}</g>`, fib([[-56, y0, z], [-40, y0, z], [-24, 14, 40 - R], [-2, 14, 40 - R]], -2 - o.connLoss / 2), fib([[-2, 14, 40 + R], [22, 14, 40 + R], [42, y0, z], [54, y0, z]], -(o.loss - o.spare)), b.S(G.disc(16, 18, 8, Fy(0), b.P), { tone: 'hi' }), b.D([[-2, 18.2, 40]], 1.8), each(3, (j) => b.path([[-2 + Math.sin(j * 2.1) * 8, 17, 40 + Math.cos(j * 2.1) * 8], [-2 + Math.sin(j * 2.1) * 36, 17, 40 + Math.cos(j * 2.1) * 36]], 'spoke')), `<path class="rimline" d="${G.circleOf(Fy(0), 17, 36.5, b.P)}"/>`, b.box(-6, 19, 8, 4, 4, 38, { r: 1 }));
    b.put([150, y0, 0], b.turned([[0, 3.6], [5, 3.6], [5, 5], [11, 5], [11, 7], [14, 7]], [112, y0, z], X3, { tone: 'hi' }), b.instrument(126, -10, 58, 40, 36), b.lamp(142, 31.6, 27, o.light), b.lamp(142, 31.6, 15, o.speed), b.D([[156, 31.8, 27], [163, 31.8, 27], [170, 31.8, 27], [156, 31.8, 15], [163, 31.8, 15], [170, 31.8, 15]], 1));
    b.label([-156, 44, 0], t.tx, `${f.s(i.pt, 4)} µW`, dir('pt'), 24); b.label([-78, 44, 0], t.conn, `${nc} × 0.8 dB`, dir('conn'), 24); b.label([-2, 44, 0], t.reel, `${f.d(i.len, 1)} km`, dir('len'), 24); b.label([152, 44, 0], t.rx, `${f.s(o.pr, 3)} µW`, dir('pr'), 24);
    b.label([76, 44, 0], o.light ? t.lightok : t.lightbad, o.speed ? t.speedok : t.speedbad, 0, 24);
    return b.render(t.alt);
  },
};

// ---- plots ----
// spec: { x:{min,max,log,label}, y:{...}, lines:[{fn, cls, name}], bands, rules, dot:[x,y], alt }
const PW = 560, PH = 240, PL = 54, PR = 546, PT = 14, PB = 192;
const T = (x, y, s, c = '', a = 'middle') => `<text x="${n1(x)}" y="${n1(y)}" text-anchor="${a}" class="${c}">${s}</text>`;
const Ln = (x1, y1, x2, y2, c) => `<path class="${c}" d="M${n1(x1)} ${n1(y1)}L${n1(x2)} ${n1(y2)}"/>`;
const sc = (a, lo, hi) => a.log ? (v) => lo + (Math.log10(v) - Math.log10(a.min)) / (Math.log10(a.max) - Math.log10(a.min)) * (hi - lo) : (v) => lo + (v - a.min) / (a.max - a.min) * (hi - lo);
const ticks = (a) => { if (a.log) { const o = []; for (let e = Math.ceil(Math.log10(a.min) - 1e-9); e <= Math.log10(a.max) + 1e-9; e++) o.push(+(10 ** e).toPrecision(3)); return o; } const raw = (a.max - a.min) / 5, p = 10 ** Math.floor(Math.log10(raw)), st = [1, 2, 5, 10].map((q) => q * p).find((q) => q >= raw - 1e-12), out = []; for (let v = Math.ceil(a.min / st - 1e-9) * st; v <= a.max + st * 1e-6; v += st) out.push(+v.toPrecision(8)); return out; };
function plot(sp) {
  const X = sc(sp.x, PL, PR), Y = sc(sp.y, PB, PT), cy = (v) => clamp(Y(v), PT, PB), ft = (v) => v.toLocaleString('en-US').replace('-', '−');
  let s = ticks(sp.y).map((v) => Ln(PL, Y(v), PR, Y(v), 'p-grid') + T(PL - 7, Y(v) + 4.5, ft(v), '', 'end')).join('') + ticks(sp.x).map((v) => Ln(X(v), PB, X(v), PB + 5, 'p-axis') + T(X(v), PB + 20, ft(v))).join('');
  (sp.bands || []).forEach(([a, c]) => { const x1 = clamp(X(Math.max(a, sp.x.min)), PL, PR), x2 = clamp(X(Math.min(c, sp.x.max)), PL, PR); s += `<rect class="p-band" x="${n1(x1)}" y="${PT}" width="${n1(Math.max(0, x2 - x1))}" height="${PB - PT}"/>`; });
  s += Ln(PL, PB, PR, PB, 'p-axis');
  (sp.rules || []).forEach((q) => { if (q.y >= sp.y.min && q.y <= sp.y.max) s += Ln(PL, Y(q.y), PR, Y(q.y), 'p-rule') + T(PR - 4, Y(q.y) - 6, q.name, '', 'end'); });
  sp.lines.forEach((l) => { const n = 280, pts = []; for (let j = 0; j <= n; j++) { const u = j / n, x = sp.x.log ? sp.x.min * (sp.x.max / sp.x.min) ** u : sp.x.min + u * (sp.x.max - sp.x.min), y = l.fn(x); if (Number.isFinite(y)) pts.push([X(x), cy(y)]); } s += `<path class="p-line ${l.cls}" d="${k.pathOf(pts)}"/>`; });
  if (sp.dot) s += Ln(X(sp.dot[0]), PT, X(sp.dot[0]), PB, 'p-drop') + `<circle class="p-dot" cx="${n1(X(sp.dot[0]))}" cy="${n1(cy(sp.dot[1]))}" r="6"/>`;
  return `<svg viewBox="0 0 ${PW} ${PH}" role="img" aria-label="${sp.alt}">${s}<path class="p-cross" d=""/>${T((PL + PR) / 2, PH - 5, sp.x.label)}</svg>`;
}
plot.at = (sp, px) => { const u = clamp((px - PL) / (PR - PL), 0, 1); return sp.x.log ? sp.x.min * (sp.x.max / sp.x.min) ** u : sp.x.min + u * (sp.x.max - sp.x.min); };
plot.cross = (px) => `M${n1(clamp(px, PL, PR))} ${PT}V${PB}`;
plot.width = PW;

function smith(i, o, { t, f }) {
  const cx = 190, cy = 186, r = 168, pt = (a, c) => [cx + a * r, cy - c * r], C = (x, y, q, c) => `<circle class="${c}" cx="${n1(x)}" cy="${n1(y)}" r="${n1(q)}"/>`, g = [.2, .5, 1, 2, 5];
  const a0 = Math.atan2(o.gi, o.gr), arc = Array.from({ length: 61 }, (_, j) => { const a = a0 - 4 * Math.PI * o.frac * j / 60; return pt(Math.cos(a) * o.g, Math.sin(a) * o.g); }), [lx, ly] = pt(o.gr, o.gi), [ix, iy] = pt(o.ir, o.ii);
  let s = `<clipPath id="smithclip"><circle cx="${cx}" cy="${cy}" r="${r}"/></clipPath><g clip-path="url(#smithclip)">${g.map((q) => C(cx + r * q / (1 + q), cy, r / (1 + q), 'p-grid')).join('')}${g.map((q) => C(cx + r, cy - r / q, r / q, 'p-grid') + C(cx + r, cy + r / q, r / q, 'p-grid')).join('')}${Ln(cx - r, cy, cx + r, cy, 'p-grid')}</g>` + C(cx, cy, r, 'p-ring') + g.map((q) => T(cx + r * (q - 1) / (q + 1) + 4, cy + 14, q, '', 'start')).join('');
  s += C(cx, cy, r * o.g, 'p-swr') + `<path class="p-line sig" d="${k.pathOf(arc)}"/>` + Ln(cx, cy, lx, ly, 'p-drop') + Ln(cx, cy, ix, iy, 'p-drop') + C(lx, ly, 7, 'p-dot') + `<rect class="p-sq" x="${n1(ix - 6.5)}" y="${n1(iy - 6.5)}" width="13" height="13"/>`;
  const x = 392, row = (y, mark, a, c) => mark + T(x + 22, y + 5, a, '', 'start') + T(x + 22, y + 25, c, 'val', 'start');
  s += row(56, C(x + 7, 56, 7, 'p-dot'), t.load, f.z(i.rl, i.xl)) + row(116, `<rect class="p-sq" x="${x}" y="109" width="13" height="13"/>`, t.seen, f.z(o.rin, o.xin)) + row(176, C(x + 7, 176, 7, 'p-swr'), t.swr, f.s(o.swr, 3)) + row(236, Ln(x, 236, x + 14, 236, 'p-line sig'), t.turns, `${Math.floor(o.waves * 2)} + ${f.d(o.frac, 3)} λ`);
  return `<svg viewBox="0 0 ${PW} 372" role="img" aria-label="${t.alt}">${s}</svg>`;
}
// height of each drawing, so the page can reserve room before it is drawn
const SIZE = { decibels: 372, tuned: 372, am: 384, fm: 352, synth: 340, superhet: 404, noise: 362, tdm: 346, line: 376, fiber: 408 };
export { FIG, plot, smith, live, SIZE, W };
