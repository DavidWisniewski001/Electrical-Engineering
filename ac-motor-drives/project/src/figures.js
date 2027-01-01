// The drive bench: every drawing in the lesson. It knows nothing about the models or the wording.
// createBench(host, spec, label) draws the machine; bench.set(state) moves it. See README for the state fields.
import * as k from '../kit/iso-kit.mjs';
import * as G from '../kit/lathe.mjs';

const S = k.solidSvg, L = k.lineSvg, D = k.dotsSvg;
const W = 760, DECK = 14, FACE = 33, AXIS = 42;
const WIDTH = { mains: 34, source: 60, thyristor: 60, diode: 60, transistor: 60, cap: 60, reactor: 56, resistor: 58, transformer: 60, cyclo: 66 };
const GAP = 7;

export function createBench(host, spec, label) {
  // ---- layout -------------------------------------------------------------------------------
  let x = 0;
  const mods = spec.modules.map(m => { const w = WIDTH[m.kind], o = { ...m, x, w, mid: x + w / 2 }; x += w + GAP; return o; });
  const mx = x + 6, tail = spec.motor === 'cage' ? 0 : 24, body = mx + tail, bodyLen = 66;
  const wheel = body + bodyLen + 44, big = spec.load === 'mill';
  const wheelR = big ? 38 : 30, wheelW = big ? 34 : spec.load === 'pump' ? 18 : 11;
  const end = wheel + wheelW + 10;
  const plate = { x: -12, y: -46, w: end + 24, d: 106, r: 8 };
  const TALL = { mains: 42, source: 68, cap: 58, reactor: 66, transformer: 60, resistor: 50, cyclo: 52 };
  const extent = [...k.boxCorners(plate, -20, 0), [body, 0, AXIS + 26], [wheel, -wheelR, AXIS + wheelR * 0.7], ...mods.map(m => [m.mid, -24, TALL[m.kind] ?? 44])];
  // Fit the width, then trim the height to the drawing. Short benches stop at 400 so their parts stay in scale.
  const wide = k.fitProjection(extent, W, 5000, { pad: 14, azimuth: 60 }), ys = extent.map(p => k.iso(p, wide)[1]);
  const H = Math.round(Math.min(400, Math.max(...ys) - Math.min(...ys) + 34));
  const P = k.fitProjection(extent, W, H, { pad: 14, azimuth: 60 });
  const at = p => k.iso(p, P);
  const poly = pts => k.pathOf(pts.map(at), true);
  const box = (px, y, w, d, z, h, o = {}) => S(k.slabOf({ x: px, y, w, d, r: o.r ?? 1.2 }, z, h, P, o.steps ?? 3, o.bevel ?? 0.4), { tone: o.tone ?? 'mid', inner: o.inner ?? '' });
  const post = (cx, cy, r, z, h, o = {}) => S(k.cylinder(cx, cy, r, z, h, P, o.steps ?? 24, o.bevel ?? 0), { tone: o.tone ?? 'mid', inner: o.inner ?? '' });
  const screws = (pts, z) => D(pts.map(([a, b]) => at([a, b, z])), { size: 0.55 });
  const lamp = (id, i, d) => `<path class="lamp" data-lamp="${id}:${i}" d="${d}"/>`;
  const out = [];
  const part = (id, svg) => out.push(`<g class="part" data-part="${id}">${svg}</g>`);

  // ---- base ---------------------------------------------------------------------------------
  {
    const o = [`<path class="iso-halo" d="${k.haloOf(plate, -20, 12, P)}"/>`];
    const feet = [[plate.x + 20, -34], [plate.x + plate.w - 20, -34], [plate.x + plate.w / 2, 46], [plate.x + 20, 46], [plate.x + plate.w - 20, 46]]
      .sort((a, b) => k.depthOf([...a, 0], P) - k.depthOf([...b, 0], P));
    for (const [a, b] of feet) o.push(post(a, b, 7, -20, 2, { tone: 'lo' }), post(a, b, 5, -18, 6));
    o.push(S(k.slabOf(plate, -12, 12, P, 8, 1.4), { tone: 'mid', inner: L(k.sideSeam(plate, -8, P, 8), { tone: 'faint' }) }));
    o.push(L(k.planOutline(k.insetPlan(plate, 4), 0, P), { tone: 'lo' }));
    const cs = k.corners(plate, 9);
    o.push(L(cs.map(([a, b]) => k.ring(a, b, 2.2, 0, P, 16)).join(''), { tone: 'lo' }), screws(cs, 0));
    out.push(o.join(''));
  }

  // ---- shared pieces --------------------------------------------------------------------------
  const quad = (x0, x1, y, z0, z1) => poly([[x0, y, z0], [x1, y, z0], [x1, y, z1], [x0, y, z1]]);
  const meters = {};
  /** A bar meter let into a front face, with the engraved letter beside it. */
  function meter(id, letter, x0, w, y, z = 3.6, scale = true, from = x0 + 17, at = x0 + 3.6) {
    const a = from, b = x0 + w - 5, h = 6;
    meters[id] = { a, b, y, z, h };
    const text = k.faceTextSvg(k.sideMatrix([at, y], z - 0.7, P, 'left'), letter, { size: 11, tone: 'hi' });
    if (!scale) return text;
    let ticks = '';
    for (let i = 1; i < 10; i++) { const q = a + (b - a) * i / 10; ticks += k.segment([q, y, z], [q, y, z + (i % 5 ? 1.8 : 3)], P); }
    return `<path class="slot" d="${quad(a, b, y, z, z + h)}"/>${text}<path class="fill" data-meter="${id}" d=""/><path class="ref" data-ref="${id}" d=""/>${L(ticks, { tone: 'lo' })}`;
  }
  const deck = m => box(m.x, -FACE, m.w, FACE * 2, 0, DECK, { r: 2.5, steps: 5, bevel: 0.7, inner: L(k.sideSeam({ x: m.x, y: -FACE, w: m.w, d: FACE * 2, r: 2.5 }, DECK - 2, P, 5), { tone: 'faint' }) })
    + screws(k.corners({ x: m.x, y: -FACE, w: m.w, d: FACE * 2 }, 3.4), DECK)
    + meter(m.id, m.letter, m.x, m.w, FACE, 3.4, m.kind !== 'mains');

  /** The gate-driver card standing behind each set of controlled switches. */
  function card(m, x0, w) {
    const y = -FACE + 3, z0 = DECK, o = [box(x0, y, w, 2, z0, 27, { r: 0.4, steps: 2, bevel: 0 })];
    for (let i = 0; i < 3; i++) o.push(`<path class="chip" d="${quad(x0 + 5 + i * (w - 10) / 3, x0 + 13 + i * (w - 10) / 3, y + 2, z0 + 17, z0 + 22)}"/>`);
    o.push(L(k.segment([x0, y + 2, z0 + 25], [x0 + w, y + 2, z0 + 25], P), { tone: 'faint' }));
    return o.join('');
  }
  const SPOT = [[0, 0], [2, 1], [1, 0], [0, 1], [2, 0], [1, 1]]; // column and row of switches 1 to 6, as a bridge is numbered

  const draw = {
    mains(m) {
      const o = [deck(m)];
      for (const y of [-20, 0, 20]) {
        o.push(post(m.mid, y, 8, DECK, 3, { tone: 'mid' }));
        for (let i = 0; i < 4; i++) o.push(post(m.mid, y, 5.4, DECK + 3 + i * 4.4, 2.6), post(m.mid, y, 3.6, DECK + 5.6 + i * 4.4, 1.8, { tone: 'lo' }));
        o.push(post(m.mid, y, 2.4, DECK + 20.6, 6, { tone: 'hi' }), L(k.ring(m.mid, y, 1.1, DECK + 26.6, P, 12), { tone: 'lo' }));
      }
      return o.join('');
    },
    source(m) {
      const y0 = -26, d = 50, h = 50, z = DECK, f = y0 + d;
      const plan = { x: m.x + 5, y: y0, w: m.w - 10, d, r: 3 };
      const o = [deck(m), S(k.slabOf(plan, z, h, P, 6, 1), { tone: 'hi', inner: L(k.sideSeam(plan, z + h - 5, P, 6) + k.sideSeam(plan, z + 6, P, 6), { tone: 'faint' }) })];
      const cx = m.mid - 7, cz = z + 27;
      o.push(`<path class="dial" d="${k.sideRing([cx, f, cz], 13.5, 'y', P, 48)}"/>`, L(k.sideRing([cx, f, cz], 15, 'y', P, 48), { tone: 'mid' }));
      let t = '';
      for (let i = 0; i <= 10; i++) { const a = Math.PI * (1.25 - 1.5 * i / 10); t += k.segment([cx + 13.5 * Math.cos(a), f, cz + 13.5 * Math.sin(a)], [cx + (i % 5 ? 11.4 : 9.8) * Math.cos(a), f, cz + (i % 5 ? 11.4 : 9.8) * Math.sin(a)], P); }
      o.push(L(t, { tone: 'mid' }), `<path class="needle" data-needle="${m.id}" d=""/>`);
      dials[m.id] = { cx, f, cz };
      const F = G.frameOf([m.x + m.w - 13, f, z + 33], [0, 1, 0], [1, 0, 0], [0, 0, 1]);
      o.push(S(G.disc(0, 3.4, 5, F, P), { tone: 'mid' }), L(G.spokesOf(F, 3.4, 0, 5, 1, P, { phase: 1 }), { tone: 'hi' }));
      for (let i = 0; i < 4; i++) o.push(`<path class="vent" d="${quad(m.x + m.w - 18, m.x + m.w - 9, f, z + 12 + i * 3, z + 13.2 + i * 3)}"/>`);
      const lid = [[m.x + 11, y0 + 5], [m.x + m.w - 11, y0 + 5], [m.x + 11, f - 5], [m.x + m.w - 11, f - 5]];
      o.push(screws(lid, z + h), ...[0, 1, 2, 3, 4].map(i => L(k.planOutline({ x: m.x + 16, y: y0 + 12 + i * 6, w: m.w - 32, d: 2, r: 1 }, z + h, P, 3), { tone: 'lo' })));
      return o.join('');
    },
    bridge(m, kind) {
      const o = [deck(m)], z = DECK;
      if (kind !== 'diode') o.push(card(m, m.x + 4, m.w - 8));
      const sink = { x: m.x + 4, y: -24, w: m.w - 8, d: 52, r: 1 };
      let fins = '';
      for (let q = sink.x + 3; q < sink.x + sink.w - 1; q += 3) fins += k.segment([q, sink.y + sink.d, z + 2], [q, sink.y + sink.d, z + 8], P);
      const lip = k.segment([sink.x, sink.y + sink.d, z + 2], [sink.x + sink.w, sink.y + sink.d, z + 2], P);
      o.push(box(sink.x, sink.y, sink.w, sink.d, z, 8, { r: 1, steps: 2, bevel: 0, inner: L(fins + lip, { tone: 'lo' }) }));
      const top = z + 8, step = 17, left = m.mid - step;
      const order = SPOT.map((c, i) => [i, left + c[0] * step, c[1] ? 14 : -11]).sort((a, b) => a[2] - b[2] || a[1] - b[1]);
      for (const row of [-11, 14]) {
        o.push(box(left - 9, row - 2, step * 2 + 18, 4, top, 1.6, { tone: 'lo', r: 0.5, steps: 2, bevel: 0 }));
        for (const [i, cx, cy] of order.filter(q => q[2] === row)) {
          if (kind === 'transistor') {
            o.push(box(cx - 7, cy - 8, 14, 16, top, 6, { r: 1, steps: 2 }), screws([[cx - 4, cy - 5.5], [cx, cy - 5.5], [cx + 4, cy - 5.5]], top + 6));
            o.push(lamp(m.id, i, k.planOutline({ x: cx - 5, y: cy - 2.5, w: 10, d: 8, r: 1 }, top + 6, P, 3)));
          } else {
            o.push(post(cx, cy, 7.4, top, 2, { steps: 32 }), post(cx, cy, 6, top + 2, 4.6, { steps: 32, tone: 'mid', inner: L(k.sideArc(cx, cy, 6, top + 4.2, P, 18), { tone: 'lo' }) }), post(cx, cy, 7, top + 6.6, 1.8, { steps: 32 }));
            o.push(lamp(m.id, i, k.ring(cx, cy, 4.6, top + 8.4, P, 28)));
            if (kind === 'thyristor') o.push(L(k.ring(cx, cy, 1.4, top + 8.4, P, 12), { tone: 'mid' }));
            else o.push(L(k.lineOnTop([cx - 4.6, cy], [cx + 4.6, cy], top + 8.4, P), { tone: 'mid' }));
          }
        }
      }
      return o.join('');
    },
    thyristor: m => draw.bridge(m, 'thyristor'), diode: m => draw.bridge(m, 'diode'), transistor: m => draw.bridge(m, 'transistor'),
    cap(m) {
      const o = [deck(m)], z = DECK, h = 34;
      for (const [cx, cy] of [[m.mid - 13, -16], [m.mid + 13, -16], [m.mid - 13, 10], [m.mid + 13, 10]]) {
        o.push(post(cx, cy, 12, z, 3, { tone: 'lo', steps: 40 }), post(cx, cy, 11, z + 3, h, { steps: 48, bevel: 0.7, tone: 'hi', inner: L(k.sideArc(cx, cy, 11, z + 7, P, 28) + k.sideArc(cx, cy, 11, z + h - 1, P, 28), { tone: 'faint' }) }));
        o.push(L(k.ring(cx, cy, 8.6, z + h + 3, P, 32), { tone: 'lo' }), post(cx - 4, cy, 2, z + h + 3, 3, { steps: 14 }), post(cx + 4, cy, 2, z + h + 3, 3, { steps: 14 }));
      }
      for (const cy of [-16, 10]) o.push(box(m.mid - 19, cy - 1.6, 38, 3.2, z + h + 6, 1.4, { tone: 'hi', r: 0.6, steps: 2, bevel: 0 }));
      // The bleed resistor that discharges the link: a banded cylinder in clips at the front.
      const F = G.frameAlong([m.mid - 15, 27, z + 4.6], [1, 0, 0]);
      o.push(box(m.mid - 18, 25, 3, 4, z, 6, { r: 0.4, steps: 2, bevel: 0 }), S(G.solidOf([[0, 3], [30, 3]], F, P), { tone: 'mid', inner: L([5, 9, 13, 24].map(s => G.arcOf(F, s, 3, P)).join(''), { tone: 'mid' }) }), box(m.mid + 15, 25, 3, 4, z, 6, { r: 0.4, steps: 2, bevel: 0 }));
      return o.join('');
    },
    reactor(m) {
      const o = [deck(m)], z = DECK;
      o.push(box(m.x + 5, -18, m.w - 10, 30, z, 6, { tone: 'lo' }));
      for (const cx of [m.mid - 12, m.mid + 12]) {
        const turns = Array.from({ length: 10 }, (_, i) => k.sideArc(cx, -3, 11, z + 9 + i * 2.8, P, 28)).join('');
        o.push(post(cx, -3, 12, z + 6, 1.6, { steps: 40, tone: 'mid' }), post(cx, -3, 11, z + 7.6, 28, { steps: 48, tone: 'hi', inner: L(turns, { tone: 'lo' }) }), post(cx, -3, 12, z + 35.6, 1.6, { steps: 40 }));
      }
      o.push(box(m.x + 5, -14, m.w - 10, 22, z + 37.2, 8, { inner: L(k.sideSeam({ x: m.x + 5, y: -14, w: m.w - 10, d: 22, r: 1.2 }, z + 40, P, 3) + k.sideSeam({ x: m.x + 5, y: -14, w: m.w - 10, d: 22, r: 1.2 }, z + 42.6, P, 3), { tone: 'faint' }) }));
      for (const a of [m.x + 10, m.x + m.w - 10]) o.push(post(a, -3, 2.6, z + 45.2, 2.4, { steps: 6 }), post(a, -3, 1.2, z + 47.6, 2, { steps: 12 }));
      o.push(post(m.x + 13, 22, 3, z, 7, { steps: 18 }), post(m.x + m.w - 13, 22, 3, z, 7, { steps: 18 }));
      return o.join('');
    },
    resistor(m) {
      const o = [deck(m)], z = DECK, a = m.x + 6, b = m.x + m.w - 6;
      const holes = px => L([-16, 0, 16].map(y => k.sideRing([px, y, z + 12], 3, 'x', P)).join(''), { tone: 'lo' });
      o.push(box(a, -26, 3, 52, z, 34, { r: 0.6, steps: 2 }));
      for (const [y, zz] of [[-16, 10], [-16, 24], [0, 10], [0, 24], [16, 10], [16, 24]]) {
        const c = k.coil(a + 3, b - 3, [y, z + zz], 5, 11, 'x', P);
        o.push(L(c.back, { tone: 'lo', className: 'hotwire' }), box(a + 3, y - 1.6, b - a - 6, 3.2, z + zz - 1.6, 3.2, { r: 1.2, steps: 2, bevel: 0, tone: 'lo' }), L(c.front, { tone: 'mid', className: 'hotwire' }));
      }
      o.push(box(b - 3, -26, 3, 52, z, 34, { r: 0.6, steps: 2 }), holes(b));
      return `<g data-heat="${m.id}">${o.join('')}</g>`;
    },
    transformer(m) {
      const o = [deck(m)], z = DECK;
      o.push(box(m.x + 4, -20, m.w - 8, 26, z, 6, { tone: 'lo' }));
      for (const cx of [m.mid - 17, m.mid, m.mid + 17]) {
        const turns = Array.from({ length: 8 }, (_, i) => k.sideArc(cx, -7, 7.8, z + 9 + i * 3, P, 24)).join('');
        o.push(post(cx, -7, 7.8, z + 6, 27, { steps: 40, tone: 'hi', inner: L(turns, { tone: 'lo' }) }));
      }
      o.push(box(m.x + 4, -16, m.w - 8, 18, z + 33, 8, { inner: L(k.sideSeam({ x: m.x + 4, y: -16, w: m.w - 8, d: 18, r: 1.2 }, z + 37, P, 3), { tone: 'faint' }) }));
      for (const cx of [m.mid - 17, m.mid, m.mid + 17]) o.push(post(cx, -7, 2, z + 41, 2.4, { steps: 6 }), post(cx, 20, 2.6, z, 6, { steps: 16 }), L(k.ring(cx, 20, 1.1, z + 6, P, 12), { tone: 'lo' }));
      return o.join('');
    },
    cyclo(m) {
      const o = [deck(m)], z = DECK;
      o.push(box(m.x + 6, -28, m.w - 12, 17, z, 5, { tone: 'lo' }));
      for (const cx of [m.mid - 17, m.mid, m.mid + 17]) o.push(post(cx, -19.5, 7, z + 5, 23, { steps: 36, tone: 'hi', inner: L(Array.from({ length: 6 }, (_, i) => k.sideArc(cx, -19.5, 7, z + 8 + i * 3.4, P, 22)).join(''), { tone: 'lo' }) }));
      o.push(box(m.x + 6, -26, m.w - 12, 13, z + 28, 7));
      [-1, 14].forEach((y0, g) => {
        const sink = { x: m.x + 4, y: y0 - 6, w: m.w - 8, d: 12 };
        let fins = '';
        for (let q = sink.x + 3; q < sink.x + sink.w - 1; q += 3) fins += k.segment([q, sink.y + sink.d, z], [q, sink.y + sink.d, z + 5], P);
        o.push(box(sink.x, sink.y, sink.w, sink.d, z, 5, { r: 0.6, steps: 2, bevel: 0, inner: L(fins, { tone: 'lo' }) }));
        for (let i = 0; i < 6; i++) { const cx = m.x + 9 + i * (m.w - 18) / 5; o.push(post(cx, y0, 4.2, z + 5, 4, { steps: 24 }), lamp(m.id, g * 6 + i, k.ring(cx, y0, 2.9, z + 9, P, 20))); }
      });
      return o.join('');
    },
  };
  const dials = {};
  for (const m of mods) part(m.id, draw[m.kind](m));

  // ---- motor and load ---------------------------------------------------------------------------
  const F = G.frameOf([0, 0, AXIS], [1, 0, 0], [0, 1, 0], [0, 0, 1]);
  {
    const bed = { x: mx - 4, y: -FACE, w: body + bodyLen + 8 - mx, d: FACE * 2, r: 2.5 }, o = [];
    o.push(S(k.slabOf(bed, 0, DECK, P, 5, 0.7), { tone: 'mid' }), screws(k.corners(bed, 3.4), DECK), meter('motor', spec.letters[0], bed.x, bed.w, FACE, 3.4, true, body + (tail ? 21 : 24), tail && !spec.tapped ? mx - 0.4 : body + (tail ? 10 : 12.5)));
    if (spec.motor === 'sync') {
      o.push(box(mx - 1, -10, 16, 20, DECK, 16, { tone: 'lo' }), S(G.solidOf([[mx - 3, 9], [mx - 1, 14], [mx + 15, 14], [mx + 17, 10]], F, P), { tone: 'hi', inner: L(G.arcOf(F, mx + 3, 14, P) + G.arcOf(F, mx + 11, 14, P), { tone: 'faint' }) }), S(G.disc(mx + 17, body + 1, 5, F, P), { tone: 'mid' }));
    }
    if (spec.motor === 'wound') {
      o.push(box(mx - 1, -9, 20, 18, DECK, 14, { tone: 'lo' }), S(G.disc(mx - 2, body + 1, 5, F, P), { tone: 'mid' }));
      for (let i = 0; i < 3; i++) o.push(S(G.disc(mx + i * 7, mx + 4 + i * 7, 12, F, P), { tone: 'hi' }), box(mx + i * 7, 11, 4, 6, AXIS - 4, 9, { tone: 'mid', r: 0.5, steps: 2 }));
    }
    for (const a of [body + 8, body + bodyLen - 18]) o.push(box(a, -24, 10, 48, DECK, 9, { r: 1 }));
    const r = 25, len = bodyLen;
    o.push(S(G.solidOf([[body, 9], [body + 1, 17], [body + 6, 21], [body + 7, r], [body + 12, r]], F, P), { tone: 'hi' }));
    const ribs = G.ribsOf(F, body + 12, body + len - 12, r, 60, P, { fade: [0.05, 0.4], seams: true });
    o.push(S(G.solidOf([[body + 12, r], [body + len - 12, r]], F, P), { tone: 'hi', inner: k.fadedSvg(ribs, { tone: 'lo' }) }));
    o.push(S(G.solidOf([[body + len - 12, r], [body + len - 7, r], [body + len - 6, 21], [body + len - 1, 17], [body + len, 9]], F, P), { tone: 'hi' }));
    o.push(D(G.dotsOf(F, body + len - 6, 23, 8, P, { all: true, phase: 0.2 }), { size: 0.6 }));
    const tb = { x: body + 8, y: 21, w: 26, d: 13, r: 1.4 };
    o.push(S(k.slabOf(tb, AXIS - 6, 17, P, 3, 0.6), { tone: 'mid', inner: L(k.sideSeam(tb, AXIS + 8, P, 3), { tone: 'faint' }) }), screws(k.corners(tb, 2.6), AXIS + 11));
    o.push(L(k.sideRing([body + 26, 34, AXIS + 1], 3, 'y', P), { tone: 'mid' }));
    part('motor', o.join(''));
  }
  {
    const o = [], a = body + bodyLen;
    o.push(S(G.disc(a, a + 10, 4.4, F, P), { tone: 'mid' }), S(G.disc(a + 10, a + 17, 10, F, P), { tone: 'hi' }));
    o.push(S(G.disc(a + 17, a + 19, 7, F, P), { tone: 'lo' }), S(G.disc(a + 19, a + 26, 10, F, P), { tone: 'hi' }), D(G.dotsOf(F, a + 26, 7, 6, P, { all: true }), { size: 0.6 }));
    const ped = { x: a + 13, y: -20, w: wheel + wheelW - a - 11, d: 53, r: 2 };
    if (!big) { if (spec.loadMeter) ped.x = a + 6.5; ped.w = wheel - 1 - ped.x; }
    const low = box(ped.x, ped.y, ped.w, ped.d, 0, DECK, { r: 2, steps: 4 }) + meter('load', spec.letters[1], ped.x, spec.loadMeter ? ped.w : 44, FACE, 3.4, !!spec.loadMeter, ped.x + (big ? 17 : 13));
    out.push(`<g class="part" data-part="load">${low}${o.join('')}`);
    const o2 = [box(wheel - 16, -9, 9, 18, DECK, AXIS - DECK - 6, { tone: 'mid' }), S(G.disc(wheel - 17, wheel - 6, 9, F, P), { tone: 'mid' }), S(G.disc(wheel - 6, wheel, 4.4, F, P), { tone: 'mid' })];
    if (spec.load === 'pump') {
      o2.push(S(G.solidOf([[wheel, 22], [wheel + 3, wheelR], [wheel + wheelW - 3, wheelR], [wheel + wheelW, 24]], F, P), { tone: 'hi', inner: L(G.arcOf(F, wheel + wheelW / 2, wheelR, P), { tone: 'lo' }) }));
      const U = G.frameAlong([wheel + wheelW / 2, 14, AXIS + 20], [0, 0, 1]);
      o2.push(S(G.solidOf([[0, 7], [16, 7], [16, 11], [19, 11]], U, P), { tone: 'mid' }), D(G.dotsOf(U, 19, 9, 8, P, { all: true }), { size: 0.5 }));
    } else if (big) {
      const ribs = G.ribsOf(F, wheel, wheel + wheelW, wheelR, 44, P, { fade: [0.05, 0.4], seams: true });
      o2.push(S(G.disc(wheel, wheel + wheelW, wheelR, F, P), { tone: 'hi', inner: k.fadedSvg(ribs, { tone: 'lo' }) }));
    } else {
      o2.push(S(G.disc(wheel, wheel + wheelW, wheelR, F, P, { bevel: 0.6 }), { tone: 'hi', inner: L(G.arcOf(F, wheel + 3, wheelR, P) + G.arcOf(F, wheel + wheelW - 3, wheelR, P), { tone: 'faint' }) }));
    }
    const s = wheel + wheelW;
    const faceR = spec.load === 'pump' ? 22 : wheelR - 3;
    o2.push(L(G.circleOf(F, s, faceR, P), { tone: 'mid' }), `<g data-live="wheel"></g>`, S(G.disc(s, s + 3, 5.4, F, P), { tone: 'mid' }), L(G.circleOf(F, s + 3, 2.4, P), { tone: 'lo' }));
    out.push(o2.join('') + '</g>');
    spec.face = { s, r: faceR };
  }

  // ---- power strap ------------------------------------------------------------------------------
  const nodes = [...mods.map(m => ({ id: m.id, x: m.mid })), { id: 'motor', x: body + 13 }];
  const strapY = 40, strapD = 8;
  {
    const o = [];
    const a = nodes[spec.tapped ? 1 : 0].x - 8, b = spec.tapped ? mx + 17 : nodes.at(-1).x + 8;
    for (const n of nodes) if (n.x >= a - 1 && n.x <= b) o.push(box(n.x - 4, FACE, 8, strapY - FACE + 1, 0, 2.2, { tone: 'lo', r: 0.5, steps: 2, bevel: 0 }));
    o.push(box(a, strapY, b - a, strapD, 0, 2.4, { tone: 'hi', r: 1.4, steps: 3 }));
    if (!spec.tapped) o.push(box(b - 11, strapY + 0.5, 6, 7, 2.4, AXIS - 5, { tone: 'mid', r: 0.6, steps: 2 }), box(b - 11, 34, 6, 13.5, AXIS - 2.6, 2, { tone: 'mid', r: 0.6, steps: 2 }));
    else {
      // Slip recovery: the stator has its own strap straight from the mains.
      const c = nodes[0].x - 8, e = body + 19;
      o.push(box(c, strapY + 11, e - c, 6, 0, 2.4, { tone: 'mid', r: 1.2, steps: 3 }), box(c, FACE, 8, 20, 0, 2.2, { tone: 'lo', r: 0.5, steps: 2, bevel: 0 }));
      o.push(box(e - 9, strapY + 11.4, 6, 5, 2.4, AXIS - 5, { tone: 'mid', r: 0.6, steps: 2 }), box(e - 9, 34, 6, 22, AXIS - 2.6, 2, { tone: 'mid', r: 0.6, steps: 2 }));
      o.push(box(mx + 10, 12, 5, 34, DECK + 5, 2, { tone: 'mid', r: 0.6, steps: 2 }), box(mx + 10, strapY + 1, 5, 6, 2.4, DECK + 4.6, { tone: 'mid', r: 0.6, steps: 2 }));
    }
    const segs = [];
    for (let i = spec.tapped ? 1 : 0; i < nodes.length - 1; i++) segs.push([`${nodes[i].id}-${nodes[i + 1].id}`, nodes[i].x + 5, spec.tapped && i === nodes.length - 2 ? mx + 5 : nodes[i + 1].x - (i === nodes.length - 2 ? 9 : 5), strapY + strapD / 2]);
    if (spec.tapped) segs.push(['stator', nodes[0].x, body + 8, strapY + 14]);
    out.push(`<g class="part" data-part="strap">${o.join('')}${segs.map(s => `<path class="flow" data-flow-seg="${s[0]}" d=""/>`).join('')}</g>`);
    spec.segs = segs;
  }

  host.innerHTML = k.figureSvg({ width: W, height: H, label, body: out });
  const svg = host.firstElementChild;
  const $ = q => svg.querySelector(q), $$ = q => [...svg.querySelectorAll(q)];
  const lamps = {};
  for (const el of $$('[data-lamp]')) { const [id, i] = el.dataset.lamp.split(':'); (lamps[id] ??= [])[+i] = el; }
  const flows = spec.segs.map(s => ({ el: $(`[data-flow-seg="${s[0]}"]`), id: s[0], a: s[1], b: s[2], y: s[3], at: 0 }));
  const wheelEl = $('[data-live="wheel"]');

  // ---- live parts -------------------------------------------------------------------------------
  let state = { meters: {}, spin: 0, lag: 0, seq: {}, flow: {}, over: [], heat: 0 };
  const now = {}; // eased meter values
  let rotor = 0, field = 0, phase = 0, playing = false, raf = 0, last = 0, seen = true;

  function setMeter(id, v, ref) {
    const m = meters[id], el = $(`[data-meter="${id}"]`);
    if (el) {
      const q = Math.min(1, Math.max(0, v));
      el.setAttribute('d', q > 0.004 ? quad(m.a, m.a + (m.b - m.a) * q, m.y, m.z, m.z + m.h) : '');
      if (ref !== undefined) { const r = m.a + (m.b - m.a) * Math.min(1, Math.max(0, ref)); $(`[data-ref="${id}"]`).setAttribute('d', k.segment([r, m.y, m.z - 1.4], [r, m.y, m.z + m.h + 1.4], P)); }
    }
    const d = dials[id];
    if (d) { const a = Math.PI * (1.25 - 1.5 * Math.min(1, Math.max(0, v))); $(`[data-needle="${id}"]`).setAttribute('d', k.segment([d.cx - 3 * Math.cos(a), d.f, d.cz - 3 * Math.sin(a)], [d.cx + 11.5 * Math.cos(a), d.f, d.cz + 11.5 * Math.sin(a)], P)); }
  }
  const SIX = (step, len) => Array.from({ length: 6 }, (_, i) => ((step - i) % 6 + 6) % 6 < len);
  function pattern(q, ph) {
    const step = Math.floor(ph * 6 % 6);
    if (q.kind === 'six180') return SIX(step, 3);
    if (q.kind === 'six120') return SIX(step, 2);
    if (q.kind === 'pwm') {
      const legs = [0, 1 / 3, 2 / 3].map(s => q.depth * Math.sin(2 * Math.PI * (ph - s)) > 1 - 4 * Math.abs(((ph * q.n) % 1 + 1) % 1 - 0.5));
      return [legs[0], !legs[2], legs[1], !legs[0], legs[2], !legs[1]];
    }
    if (q.kind === 'cyclo') { const s = Math.sin(2 * Math.PI * (ph - q.shift)), lagged = Math.sin(2 * Math.PI * (ph - q.shift - q.lag / 360)); const on = SIX(Math.floor(ph * 60 % 6), 2); return lagged >= 0 ? [...on, ...Array(6).fill(false)] : [...Array(6).fill(false), ...on]; }
    return Array(12).fill(false);
  }
  function paint() {
    for (const [id, q] of Object.entries(state.seq)) {
      const on = pattern(q, phase * (q.rate ?? 1));
      (lamps[id] || []).forEach((el, i) => el.classList.toggle('on', !!on[i]));
    }
    const { s, r } = spec.face, A = a => [s, r, a];
    const pt = (rr, a) => at(G.pointOf(F, s, rr, a));
    const wobble = (state.cog ?? 0) * Math.sin(12 * Math.PI * field);
    const a0 = -2 * Math.PI * rotor + wobble, f0 = -2 * Math.PI * field;
    let spokes = '';
    const n = spec.load === 'fan' ? 7 : spec.load === 'pump' ? 6 : 5, bent = spec.load === 'fan' || spec.load === 'pump' ? 0.5 : 0;
    for (let i = 0; i < n; i++) {
      const a = a0 + i * 2 * Math.PI / n;
      if (bent) spokes += k.pathOf(Array.from({ length: 7 }, (_, j) => pt(5 + (r - 5) * j / 6, a + bent * j / 6)));
      else spokes += k.pathOf([pt(5, a - 0.32), pt(r - 5, a - 0.09), pt(r - 5, a + 0.09), pt(5, a + 0.32)]);
    }
    const mark = k.pathOf([pt(5, a0 - 0.12), pt(r - 11, a0 - 0.13), pt(r - 11, a0 + 0.13), pt(5, a0 + 0.12)], true);
    let html = `<path class="iso-line" data-tone="mid" d="${spokes}"/><path class="rotor-mark" d="${mark}"/>`;
    if (state.showField) html += `<path class="field-mark" d="${k.pathOf([pt(r + 1.5, f0), pt(r - 10, f0 - 0.26), pt(r - 10, f0 + 0.26)], true)}"/>`;
    wheelEl.innerHTML = html;
    for (const f of flows) {
      const v = state.flow[f.id] ?? 0;
      let d = '';
      if (Math.abs(v) > 0.01) {
        const dir = Math.sign(v), gap = 13, z = 2.5;
        for (let q = f.a + ((f.at % gap) + gap) % gap; q < f.b - 2; q += gap) d += k.pathOf([[q - 2 * dir, f.y - 2.6, z], [q + 2 * dir, f.y, z], [q - 2 * dir, f.y + 2.6, z]].map(at));
      }
      f.el.setAttribute('d', d);
    }
  }
  function frame(t) {
    raf = 0;
    const dt = last ? Math.min(0.05, (t - last) / 1000) : 1 / 60;
    last = t;
    let busy = false;
    for (const [id, m] of Object.entries(state.meters)) {
      const to = m.v; now[id] ??= to;
      const v = still.matches ? to : now[id] + (to - now[id]) * (1 - Math.exp(-dt / 0.13));
      now[id] = Math.abs(to - v) < 0.002 ? to : v;
      if (now[id] !== to) busy = true;
      setMeter(id, now[id], m.ref);
    }
    if (playing) {
      field += state.spin * dt; rotor += (state.spin - state.lag) * dt; phase += state.spin * dt;
      for (const f of flows) f.at += (state.flow[f.id] ?? 0) * 26 * dt;
    }
    paint();
    if ((playing && seen) || busy) raf = requestAnimationFrame(frame);
  }
  const still = matchMedia('(prefers-reduced-motion: reduce)');
  const kick = () => { if (!raf) { last = 0; raf = requestAnimationFrame(frame); } };
  const watch = new IntersectionObserver(e => { seen = e.at(-1).isIntersecting; if (seen) kick(); });
  watch.observe(host);
  return {
    set(next) {
      state = { ...state, ...next };
      for (const el of $$('.part')) el.classList.toggle('over', (state.over || []).includes(el.dataset.part));
      for (const el of $$('[data-heat]')) el.style.setProperty('--heat', state.heat ?? 0);
      kick();
    },
    highlight(id) { for (const el of $$('.part')) el.classList.toggle('picked', el.dataset.part === id); },
    play(on) { playing = on; kick(); },
    /** Moves the picture on by a fraction of a turn while it is paused. */
    step(by) { field += by; rotor += by * (state.spin ? 1 - state.lag / state.spin : 1); phase += by; kick(); },
    destroy() { watch.disconnect(); cancelAnimationFrame(raf); raf = 1; },
  };
}
