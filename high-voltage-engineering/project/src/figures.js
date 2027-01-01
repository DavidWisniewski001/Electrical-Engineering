// Every drawing of the lesson. Built on the anatomy kit in ../kit (MIT licence, see kit/LICENSE).
// Interface: drawFigure(id, inputs, outputs, words) returns { svg, tags: [{ n, part, value }] }.
// The page hands in model results and gets back markup. No formula of the lesson and no sentence lives here.
import * as k from '../kit/iso-kit.mjs';
import * as G from '../kit/lathe.mjs';

const W = 600, H = 384, UP = [0, 0, 1], TAU = Math.PI * 2;
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const part = (v, lo, hi) => clamp((v - lo) / (hi - lo));
const logPart = (v, lo, hi) => part(Math.log(v), Math.log(lo), Math.log(hi));
const SURFACE = { fill: 'surface' }; // outline follows the ribs and lips of a turned part
const n1 = v => Math.round(v * 10) / 10;

/* Parts that do not depend on a slider are drawn once and kept. */
const store = new Map();
function keep(key, make) {
  if (!store.has(key)) { if (store.size > 900) store.clear(); store.set(key, make()); }
  return store.get(key);
}
/* Repeatable scatter, so that a drawing never jitters while a slider moves. */
const scatter = (i, salt = 1) => { const v = Math.sin(i * 127.1 + salt * 311.7) * 43758.5453; return v - Math.floor(v); };

class Scene {
  constructor(id, points, azimuth = 65) {
    this.id = id; this.P = k.fitProjection(points, W, H, { pad: 16, azimuth });
    this.items = []; this.over = []; this.tags = [];
    const a = azimuth * Math.PI / 180; this.ground = (x, y) => x * Math.cos(a) + y * Math.sin(a);
  }
  /** Draw at the depth of floor point (x, y); lift settles parts that stand on the same point. */
  put(x, y, lift, key, make) { this.items.push({ d: this.ground(x, y) + lift * 1e-3, svg: key === null ? make() : keep(`${this.id}|${key}`, make) }); return this; }
  last(svg) { this.over.push(svg); return this; }
  tag(point, name, value, dx = 0, dy = 0) { const [x, y] = this.at(point); this.tags.push({ n: this.tags.length + 1, part: name, value, x: x + dx, y: y + dy }); return this; }
  at(p) { return k.iso(p, this.P); }
  line(points, tone = 'mid', o = {}) { return k.lineSvg(k.pathOf(points.map(p => this.at(p)), o.closed), { tone, ...o }); }
  wire(points, tone = 'hi', o = {}) { return k.wireSvg(this.at(points[0]), this.at(points.at(-1)), { via: points.slice(1, -1).map(p => this.at(p)), tone, size: 1.6, ...o }); }
  shape(points, cls, extra = '') { return `<path class="${cls}" ${extra} d="${k.pathOf(points.map(p => this.at(p)), true)}"/>`; }
  svg(label) {
    const body = this.items.sort((a, b) => a.d - b.d).map(i => i.svg).join('') + this.over.join('');
    const tags = this.tags.map(t => `<g class="tag" data-tag="${t.n}" transform="translate(${n1(clamp(t.x, 12, W - 12))} ${n1(clamp(t.y, 12, H - 12))})"><circle r="9.5"/><text y="3.8">${t.n}</text></g>`).join('');
    return k.figureSvg({ width: W, height: H, label, body: body + tags });
  }

  /* ---- shared parts ---- */
  bench(plan) {
    return this.put(-1e4, -1e4, 0, 'bench', () => {
      const P = this.P, near = pts => [...pts].sort((a, b) => k.depthOf([...a, 0], P) - k.depthOf([...b, 0], P)), out = [];
      out.push(`<path class="iso-halo" d="${k.haloOf(plan, -17, 12, P)}"/>`);
      for (const [x, y] of near(k.corners(plan, 20))) out.push(k.solidSvg(k.cylinder(x, y, 7, -17, 1.6, P, 28), { tone: 'lo' }), k.solidSvg(k.cylinder(x, y, 5.4, -15.4, 3.4, P, 28), { tone: 'mid' }));
      out.push(k.solidSvg(k.slabOf(plan, -12, 12, P, 8, 1.6), { tone: 'mid', inner: k.lineSvg(k.sideSeam(plan, -6, P, 8), { tone: 'faint' }) }));
      out.push(k.lineSvg(k.planOutline(k.insetPlan(plan, 5), 0, P), { tone: 'faint' }));
      for (const [x, y] of k.corners(plan, 11)) out.push(k.lineSvg(k.ring(x, y, 2.2, 0, P, 16)), k.dotsSvg([this.at([x, y, 0])], { size: .6 }));
      const strip = { x: plan.x + 26, y: plan.y + plan.d - 15, w: plan.w - 96, d: 6, r: 1 };
      out.push(k.solidSvg(k.slabOf(strip, 0, .6, P, 3), { tone: 'lo', crease: 'none' }));
      const t = k.topTicks(strip.x + 4, strip.x + strip.w - 4, 5, 5, strip.y + .4, .6, [2, 3.6], P);
      out.push(k.lineSvg(t.minor, { tone: 'lo' }), k.lineSvg(t.major, { tone: 'mid' }));
      const card = { x: plan.x + plan.w - 60, y: plan.y + plan.d - 18, w: 34, d: 11, r: 1.4 };
      out.push(k.solidSvg(k.slabOf(card, 0, .8, P, 4), { tone: 'mid', crease: 'none' }));
      [26, 19, 23].forEach((w, i) => out.push(k.lineSvg(k.lineOnTop([card.x + 4, card.y + 3 + i * 2.6], [card.x + 4 + w, card.y + 3 + i * 2.6], .8, P), { tone: 'lo', free: true })));
      return out.join('');
    });
  }
  frame(p, axis = UP) { return G.frameAlong(p, axis); }
  turned(profile, p, { axis, form, ...o } = {}) { return k.solidSvg(G.solidOf(profile, this.frame(p, axis), this.P, form), { tone: 'mid', crease: 'lo', ...o }); }
  rod(p, axis, len, r, o = {}) { return k.solidSvg(G.disc(0, len, r, this.frame(p, axis), this.P), { tone: 'mid', crease: 'lo', ...o }); }
  ball(p, r, o = {}) { return k.solidSvg(G.sphereOf(p, r, this.P), { tone: 'hi', ...o }); }
  /** Ribbed porcelain between two metal flanges. */
  porcelain(p, h, r, sheds, o = {}) {
    const a = 3, step = (h - 2 * a) / sheds, core = r * .64, prof = [[0, r * .92], [a, r * .92], [a + .2, core]];
    for (let i = 0; i < sheds; i++) { const s = a + i * step; prof.push([s + step * .22, core], [s + step * .34, r], [s + step * .5, r], [s + step * .86, core]); }
    prof.push([h - a - .2, core], [h - a, r * .92], [h, r * .92]);
    return this.turned(prof, p, { ...o, form: SURFACE });
  }
  /** Capacitor can or coil tank: flanged cylinder with seams. */
  can(p, h, r, o = {}) {
    const F = this.frame(p), lip = Math.min(3, h * .16), seams = o.seams ?? 2; let inner = '';
    for (let i = 1; i <= seams; i++) inner += k.lineSvg(G.arcOf(F, lip + (h - 2 * lip) * i / (seams + 1), r + 1.6, this.P), { tone: 'faint' });
    const { seams: _, ...rest } = o;
    return k.solidSvg(G.solidOf([[0, r + 1.6], [lip, r + 1.6], [lip + .2, r], [h - lip - .2, r], [h - lip, r + 1.6], [h, r + 1.6]], F, this.P, SURFACE), { tone: 'mid', crease: 'lo', inner, ...rest });
  }
  /** Rounded high-voltage electrode that keeps the field at the terminal low. */
  toroid(p, R, r, o = {}) {
    const prof = Array.from({ length: 11 }, (_, i) => { const a = (i / 5 - 1) * Math.PI / 3; return [r + r * Math.sin(a), R - r + r * Math.cos(a), 1]; });
    return this.turned(prof, p, { tone: 'hi', ...o }) + k.lineSvg(k.ring(p[0], p[1], (R - r) * .55, p[2] + 1.87 * r, this.P), { tone: 'lo' });
  }
  /** Resistor: a rod whose wound turns stand for its value. */
  resistor(p, axis, len, r, turns, o = {}) {
    const F = this.frame(p, axis), a = 5; let inner = '';
    for (let i = 0; i < turns; i++) inner += k.lineSvg(G.arcOf(F, a + 2 + (len - 2 * a - 4) * (turns === 1 ? .5 : i / (turns - 1)), axis === UP ? r : r + 1.5, this.P), { tone: 'mid' });
    return k.solidSvg(G.solidOf([[0, r + 1.5], [a, r + 1.5], [a + .2, r], [len - a - .2, r], [len - a, r + 1.5], [len, r + 1.5]], F, this.P, SURFACE), { tone: 'mid', crease: 'lo', inner, ...o });
  }
  box(plan, z, h, o = {}) { return k.solidSvg(k.slabOf(plan, z, h, this.P, 5, 1.2), { tone: 'mid', ...o }); }
  /** Points of a rectangle on the wall that faces +y. */
  wall(y, x0, x1, z0, z1) { return [[x0, y, z0], [x1, y, z0], [x1, y, z1], [x0, y, z1]]; }
  slots(y, x0, x1, z0, count, pitch = 4) { return Array.from({ length: count }, (_, i) => this.line(this.wall(y, x0, x1, z0 + i * pitch, z0 + i * pitch + 1.4), 'lo', { closed: true })).join(''); }
  screws(y, x0, x1, z0, z1) { return k.dotsSvg(this.wall(y, x0, x1, z0, z1).map(p => this.at(p)), { size: .7 }); }
  /** Steel cabinet with vents, screws, a door seam and a handle. */
  cabinet(plan, h) {
    const y = plan.y + plan.d, x0 = plan.x, x1 = plan.x + plan.w;
    return this.box({ ...plan, x: x0 + 3, y: plan.y + 3, w: plan.w - 6, d: plan.d - 6 }, 0, 3, { tone: 'lo' }) + this.box(plan, 3, h - 3) + this.line(this.wall(y, x0 + 4, x1 - 4, 7, h - 4), 'lo', { closed: true })
      + this.slots(y, x0 + 9, x1 - 9, 11, 4) + this.screws(y, x0 + 6, x1 - 6, 9, h - 6);
  }
  /** Round meter on a wall that faces +y. turn is 0 to 1 over 270 degrees. */
  dial([x, y, z], R, turn, o = {}) {
    const F = G.frameOf([x, y, z], [0, 1, 0], [1, 0, 0], [0, 0, -1]), top = y + 3, pt = (a, r) => [x + r * Math.cos(a), top, z + r * Math.sin(a)];
    const ang = f => (225 - 270 * f) * Math.PI / 180;
    let s = k.solidSvg(G.disc(0, 3, R, F, this.P), { tone: 'hi', crease: 'lo' }) + k.lineSvg(G.circleOf(F, 3, R - 2, this.P), { tone: 'lo' });
    for (let i = 0; i <= 10; i++) s += this.line([pt(ang(i / 10), R - 2), pt(ang(i / 10), R - (i % 5 ? 4 : 6))], i % 5 ? 'lo' : 'mid');
    if (o.mark !== undefined) s += `<g class="limit">${this.line([pt(ang(clamp(o.mark)), R - 2), pt(ang(clamp(o.mark)), R - 7)], 'mid')}</g>`;
    return s + `<g class="needle">${this.line([pt(ang(clamp(turn)) + Math.PI, R * .2), pt(ang(clamp(turn)), R - 5)], 'lit', { free: true })}</g>` + this.shape(Array.from({ length: 16 }, (_, i) => pt(i / 16 * TAU, 1.6)), 'hub');
  }
  /** Screen on a wall that faces +y; pts are 0 to 1 in both directions. */
  screen(y, x0, x1, z0, z1, pts, extra = '') {
    const at = ([u, v]) => [x0 + 2 + (x1 - x0 - 4) * u, y, z0 + 2 + (z1 - z0 - 4) * clamp(v)];
    let s = this.shape(this.wall(y, x0, x1, z0, z1), 'glass');
    for (let i = 1; i < 6; i++) s += this.line([[x0 + (x1 - x0) * i / 6, y, z0], [x0 + (x1 - x0) * i / 6, y, z1]], 'faint');
    for (let i = 1; i < 4; i++) s += this.line([[x0, y, z0 + (z1 - z0) * i / 4], [x1, y, z0 + (z1 - z0) * i / 4]], 'faint');
    for (const t of pts) s += `<path class="trace ${t.cls || ''}" d="${k.pathOf(t.pts.map(p => this.at(at(p))))}"/>`;
    return s + extra;
  }
  /** Voltage scale on a post. now: the collar. limit: red plate. ghost: pale mark. band: ripple below the collar. */
  mast(x, y, h, { now, limit = null, ghost = null, band = 0 }) { // all positions are 0 to 1
    this.put(x, y, 0, `mast${x}`, () => {
      const s = this.rod([x, y, 0], UP, 4, 11, { tone: 'mid' }) + this.box({ x: x - 5, y: y - 2.5, w: 10, d: 5, r: .8 }, 4, h + 6, { tone: 'mid' });
      const t = []; for (let i = 0; i <= 20; i++) t.push(this.line([[x + 5, y + 2.5, 7 + h * i / 20], [x + 5 - (i % 5 ? 2.4 : 4.4), y + 2.5, 7 + h * i / 20]], i % 5 ? 'lo' : 'mid'));
      return s + this.line([[x + 5, y + 2.5, 4], [x + 5, y + 2.5, h + 10]], 'faint') + t.join('') + this.ball([x, y, h + 12], 3, { tone: 'mid' });
    });
    const z = f => 7 + h * clamp(f), plate = (f, cls, w) => `<g class="${cls}">${this.box({ x: x - 5 - w, y: y - 4, w: 10 + w, d: 8, r: 1 }, z(f) - .8, 1.6, { tone: 'mid' })}</g>`;
    const list = [];
    if (ghost !== null) list.push([ghost, plate(ghost, 'ghost', 10)]);
    if (limit !== null) list.push([limit, plate(limit, 'limit', 10)]);
    list.push([now, `<g class="now">${this.box({ x: x - 9, y: y - 6, w: 18, d: 12, r: 3 }, z(now) - 2.5 - h * band, 5 + h * band, { lit: true, crease: 'lo' })}</g>`]);
    this.put(x, y, 1, null, () => list.sort((a, b) => a[0] - b[0]).map(l => l[1]).join(''));
    return this;
  }
  /** Jagged discharge between two points. */
  arc(a, b, { cls = '', salt = 1, amp = .09, steps = 9 } = {}) {
    const A = this.at(a), B = this.at(b), dx = B[0] - A[0], dy = B[1] - A[1];
    const pts = Array.from({ length: steps + 1 }, (_, i) => { const t = i / steps, e = i && i < steps ? (scatter(i, salt) - .5) * 2 * amp : 0; return [A[0] + dx * t - dy * e, A[1] + dy * t + dx * e]; });
    const d = k.pathOf(pts); return `<g class="arc ${cls}"><path class="arc-glow" d="${d}"/><path class="arc-core" d="${d}"/></g>`;
  }
  glow(p, r, cls = '') { const [x, y] = this.at(p); return `<circle class="glow ${cls}" cx="${n1(x)}" cy="${n1(y)}" r="${n1(r)}"/>`; }
  earth(x, y) { return this.put(x, y, 5, `earth${x},${y}`, () => this.rod([x, y, 0], UP, 2, 4) + this.rod([x, y, 2], UP, 4, 1.8)); }
}

const PLATE = { x: -165, y: -52, w: 330, d: 108, r: 8 };
const boundsOf = (top, plate = PLATE) => [...k.corners(plate, 0).map(c => [...c, -17]), ...k.corners({ ...plate, x: plate.x + 30, w: plate.w - 60, y: -10, d: 20 }, 0).map(c => [...c, top])];
const scene = (id, top, plate = PLATE, az) => new Scene(id, boundsOf(top, plate), az).bench(plate);

const SCENES = {
  /* Two columns of capacitors joined by rectifiers. The mast is marked in parts of the no-load voltage. */
  cascade(s, o) {
    const S = scene('cascade', 200), n = Math.round(s.n), high = Math.min(150, 34 * n), h = high / n, r = 17, xa = -52, xb = 22, z0 = 8, top = z0 + high;
    S.put(-125, 0, 0, 'tank', () => S.box({ x: -150, y: -24, w: 50, d: 48, r: 5 }, 0, 44, { inner: k.lineSvg(k.sideSeam({ x: -150, y: -24, w: 50, d: 48, r: 5 }, 38, S.P, 5), { tone: 'lo' }) })
      + S.slots(24, -143, -107, 8, 6) + S.screws(24, -146, -104, 5, 41) + S.porcelain([-125, 0, 44], 36, 9, 5) + S.ball([-125, 0, 83], 4.5, { tone: 'mid' }));
    S.put(-90, 0, 0, `feed${n}`, () => S.wire([[-125, 0, 87], [-92, 0, 87], [-92, 0, z0 + 1], [xa - r, 0, z0 + 1]]));
    for (const x of [xa, xb]) S.put(x, 0, 0, `col${x},${n}`, () => {
      let g = S.turned([[0, 24], [3, 24], [3, 20], [z0, 20]], [x, 0, 0], { tone: 'lo' });
      for (let i = 0; i < n; i++) g += S.can([x, 0, z0 + i * h], h, r, { seams: n > 12 ? 0 : n > 6 ? 1 : 3, tone: x === xb ? 'hi' : 'mid' });
      return g;
    });
    S.put(xa + 32, 0, 0, `diodes${n}`, () => {
      let g = '';
      for (let i = 0; i < n; i++) {
        const a = [xa + r + 1, 4, z0 + i * h + h * .12], b = [xb - r - 1, 4, z0 + (i + .88) * h], c = [xb - r - 1, 4, z0 + i * h + h * .02];
        g += S.wire([a, c], 'lo') + S.wire([a, b], 'mid');
        if (n <= 14) { const m = G.lerp3(a, b, .38), ax = G.sub3(b, a), len = Math.min(11, G.len3(ax) * .26); g += S.rod(m, ax, len, Math.min(3.2, h * .16), { tone: 'hi' }); }
      }
      return g;
    });
    S.put(xb, 0, 3, `cap${n}`, () => S.rod([xb, 0, top], UP, 4, 7) + S.toroid([xb, 0, top + 4], 31, 7));
    S.put(84, 0, 0, `load${n}`, () => S.can([84, 0, 0], 9, 12, { seams: 0 }) + S.resistor([84, 0, 9], UP, top + 2, 6, Math.min(26, 6 + n)) + S.ball([84, 0, top + 14], 5));
    S.put(60, 0, 0, `lead${n}`, () => S.wire([[xb + 30, 0, top + 11], [80, 0, top + 14]]));
    if (!o.collapsed && s.I > 0) S.put(84, 0, 4, null, () => `<g class="flow">${S.line([[84, 7, top], [84, 7, 14]], 'mid', { flow: true })}</g>`);
    S.earth(84, 32).earth(xb, 34); S.put(xb, 28, 0, 'gnd', () => S.wire([[xb, 20, 3], [xb, 34, 6]], 'lo') + S.wire([[84, 13, 3], [84, 32, 6]], 'lo'));
    S.mast(138, 0, 150, { now: o.share / 100, ghost: 1, band: o.collapsed ? 0 : clamp(2 * o.ripple / o.V00, 0, .5) });
    S.tag([xa, 0, top], 'pump', 'C', -8, -20).tag([xb, 0, top + 18], 'smooth', 'n', 0, -16).tag([84, 0, top * .5], 'load', 'I', 22, 0).tag([138, 0, 7 + 150 * o.share / 100], 'mast', 'V0', 28, 0).tag([-125, 0, 86], 'supply', 'Vmax', 0, -18);
    return S;
  },

  /* Converter, exciter, reactor and cable on its drum. */
  resonant(s, o) {
    const S = scene('resonant', 178), u = logPart(s.Ct, 5, 500), wide = 12 + 30 * u, R = 20 + 16 * u, top = 128;
    S.put(-130, 0, 0, 'conv', () => S.cabinet({ x: -152, y: -20, w: 42, d: 40, r: 3 }, 74));
    S.put(-130, 0, 1, null, () => S.dial([-131, 20, 55], 14, logPart(o.f, 25, 320), { mark: logPart(100, 25, 320) }));
    S.put(-84, 0, 0, 'exc', () => S.box({ x: -100, y: -17, w: 32, d: 34, r: 4 }, 0, 34) + S.slots(17, -96, -72, 6, 5) + S.porcelain([-84, 0, 34], 26, 8, 4) + S.ball([-84, 0, 63], 4));
    S.put(-55, 0, 0, 'lead1', () => S.wire([[-110, 12, 12], [-100, 12, 12]], 'mid') + S.wire([[-84, 0, 66], [-58, 0, 66], [-58, 0, 42], [-36, 0, 42]]));
    S.put(-8, 0, 0, 'reactor', () => {
      let g = S.turned([[0, 30], [4, 30], [4, 24], [7, 24]], [-8, 0, 0], { tone: 'lo' }) + S.porcelain([-8, 0, 7], 30, 17, 4);
      g += S.can([-8, 0, 37], 42, 28, { seams: 5, tone: 'hi' }) + S.can([-8, 0, 79], 42, 28, { seams: 5, tone: 'hi' });
      return g + S.rod([-8, 0, 121], UP, 3, 12) + S.toroid([-8, 0, 124], 38, 8);
    });
    if (o.over) S.put(-8, 0, 2, null, () => S.glow([-8, 26, 60], 34, 'hot') + S.glow([-8, 26, 100], 34, 'hot'));
    S.put(50, 0, 0, 'term', () => S.can([50, 0, 0], 14, 13, { seams: 1 }) + S.porcelain([50, 0, 14], 104, 12, 13) + S.toroid([50, 0, 118], 17, 5));
    S.put(35, 0, 0, 'lead2', () => S.wire([[29, 0, 132], [34, 0, 123]]));
    S.put(95, 14, 0, `drum${n1(wide)}`, () => {
      const z = 40, y0 = -wide / 2, F = y => G.frameOf([95, y, z], [0, 1, 0], [1, 0, 0], [0, 0, -1]); let inner = '';
      for (let i = 1; i < 9; i++) inner += k.lineSvg(G.arcOf(F(y0), wide * i / 9, R, S.P), { tone: 'lo' });
      const cradle = S.box({ x: 65, y: y0 - 6, w: 60, d: 5, r: 1 }, 0, 5, { tone: 'lo' });
      let g = cradle + k.solidSvg(G.disc(-4, 0, 38, F(y0), S.P), { tone: 'mid', crease: 'lo' }) + k.solidSvg(G.disc(0, wide, R, F(y0), S.P), { tone: 'hi', crease: 'none', inner }) + k.solidSvg(G.disc(wide, wide + 4, 38, F(y0), S.P), { tone: 'mid', crease: 'lo' });
      const f = F(y0); g += k.lineSvg(G.circleOf(f, wide + 4, 33, S.P), { tone: 'faint' }) + k.lineSvg(G.circleOf(f, wide + 4, 8, S.P), { tone: 'lo' }) + k.lineSvg(G.spokesOf(f, wide + 4, 8, 33, 8, S.P), { tone: 'faint' }) + k.dotsSvg([0, 1, 2, 3, 4, 5, 6, 7].map(i => { const a = (i + .5) * TAU / 8; return S.at([95 + 27 * Math.cos(a), y0 + wide + 4, z + 27 * Math.sin(a)]); }), { size: .8 });
      return g + S.box({ x: 67, y: y0 + wide + 6, w: 56, d: 5, r: 1 }, 0, 5, { tone: 'lo' });
    });
    S.put(80, 0, 0, 'cable', () => S.wire([[63, 0, 6], [72, 0, 6]], 'hi'));
    S.mast(149, -24, 110, { now: s.V / 200, limit: o.Vt / 200 });
    S.tag([-131, 20, 70], 'converter', 'f', 0, -20).tag([-84, 0, 66], 'exciter', 'feed', 0, -16).tag([-8, 0, 140], 'reactor', 'I', 0, -16).tag([95, 14, 78], 'cable', 'Ct', 8, -20).tag([149, -24, 7 + 110 * s.V / 200], 'mast', 'V', 26, 0);
    return S;
  },

  /* Generator capacitor, sphere gap, two resistors, test object and recorder. */
  impulse(s, o) {
    const S = scene('impulse', 150), z = 96, gap = 3 + 11 * s.V0 / 250, turns = (v, a, b) => Math.round(4 + 20 * logPart(v, a, b)), rc = 8 + 12 * logPart(s.C2, .2, 5);
    S.put(-135, 0, 0, 'charger', () => S.cabinet({ x: -155, y: -18, w: 38, d: 36, r: 3 }, 60) + S.porcelain([-136, 0, 60], 22, 7, 3) + S.ball([-136, 0, 85], 4));
    S.put(-135, 0, 1, null, () => S.dial([-136, 18, 44], 11, s.V0 / 250));
    S.put(-112, 0, 0, 'ch', () => S.wire([[-136, 0, 88], [-104, 0, 88], [-98, 0, 88]]));
    S.put(-82, 0, 0, 'c1', () => S.can([-82, 0, 0], 8, 20, { seams: 0, tone: 'lo' }) + S.can([-82, 0, 8], 40, 17, { seams: 4, tone: 'hi' }) + S.can([-82, 0, 48], 40, 17, { seams: 4, tone: 'hi' }) + S.turned([[0, 12], [6, 12], [9, 8, 1], [12, 5]], [-82, 0, 88]));
    const xl = -46, xr = xl + 20 + gap;
    S.put(-62, 0, 0, 'shank', () => S.rod([-78, 0, z], [1, 0, 0], 26, 2.6) + S.ball([xl, 0, z], 10));
    S.put(-8, 0, 0, `r2${turns(s.R2, 1e3, 5e4)}`, () => S.can([-4, 0, 0], 8, 11, { seams: 0, tone: 'lo' }) + S.resistor([-4, 0, 8], UP, z - 12, 6, turns(s.R2, 1e3, 5e4)));
    S.put(-6, 0, 1, `sph${n1(gap)}`, () => S.rod([xr, 0, z], [1, 0, 0], Math.max(1, -4 - xr), 2.6) + S.ball([xr, 0, z], 10) + S.ball([-4, 0, z], 6, { tone: 'mid' }));
    S.put(-6, 0, 2, null, () => S.arc([xl + 9, 2, z], [xr - 9, 2, z], { amp: .28, steps: 6 }) + S.glow([(xl + xr) / 2, 2, z], 12));
    S.put(26, 0, 0, `r1${turns(s.R1, 50, 5e3)}`, () => S.resistor([1, 0, z], [1, 0, 0], 54, 6, turns(s.R1, 50, 5e3)));
    S.put(68, 0, 0, `c2${n1(rc)}`, () => S.can([68, 0, 0], 16, rc + 3, { seams: 1 }) + S.porcelain([68, 0, 16], 66, rc, 9, { tone: 'hi' }) + S.rod([68, 0, 82], UP, 7, 4) + S.toroid([68, 0, 89], 16, 6));
    S.put(124, 4, 0, 'scope', () => S.box({ x: 100, y: -16, w: 52, d: 36, r: 3 }, 0, 3, { tone: 'lo' }) + S.box({ x: 96, y: -20, w: 60, d: 44, r: 3 }, 3, 62) + S.screws(24, 99, 153, 6, 62)
      + [0, 1, 2, 3].map(i => S.rod([106 + i * 13, 24, 11], [0, 1, 0], 3, 3)).join(''));
    S.put(124, 4, 1, null, () => { const w = (f, t) => Array.from({ length: 70 }, (_, i) => { const u = i / 69; return [u, .06 + .82 * f(t * u ** 2) / 250]; }); return S.screen(24, 100, 152, 20, 60, [{ pts: w(o.wave, 100) }]); });
    S.put(84, 20, 0, 'probe', () => S.wire([[80, 10, 8], [92, 10, 8], [92, 10, 11], [96, 10, 11]], 'mid'));
    S.earth(-82, 32).earth(-4, 32).put(-40, 30, 0, 'gnd', () => S.wire([[-82, 21, 4], [-82, 32, 6], [-4, 32, 6], [-4, 12, 4]], 'lo'));
    S.tag([-82, 0, 60], 'store', 'V0', -30, 0).tag([(xl + xr) / 2, 0, z + 12], 'gap', null, 0, -18).tag([-4, 0, 42], 'tail', 'R2', 22, 0).tag([28, 0, z + 8], 'front', 'R1', 0, -16).tag([68, 0, 101], 'object', 'C2', 0, -20).tag([124, 24, 66], 'scope', 'Vp', 8, -16);
    return S;
  },

  /* Divider, protecting resistor, rectifier, store, bleeder and meter. */
  crest(s, o) {
    const S = scene('crest', 160), turns = (v, a, b) => Math.round(4 + 18 * logPart(v, a, b)), rs = 9 + 7 * logPart(s.Cs, 10, 100);
    S.put(-122, 0, 0, 'divider', () => S.box({ x: -150, y: -24, w: 56, d: 48, r: 4 }, 0, 34) + S.screws(24, -146, -98, 5, 29) + S.line(S.wall(24, -141, -103, 9, 26), 'lo', { closed: true }) + S.slots(24, -136, -108, 12, 3)
      + S.porcelain([-122, 0, 34], 92, 16, 11, { tone: 'hi' }) + S.toroid([-122, 0, 126], 28, 7));
    S.put(-86, 0, 0, 'w1', () => S.wire([[-94, 0, 22], [-76, 0, 22], [-76, 0, 34], [-72, 0, 34]]));
    S.put(-60, 0, 0, `r2${turns(s.R2, 50, 1e3)}`, () => [-70, -36].map(x => S.box({ x: x - 4, y: -9, w: 8, d: 18, r: 1.5 }, 0, 27, { tone: 'lo' })).join('') + S.resistor([-74, 0, 34], [1, 0, 0], 42, 7, turns(s.R2, 50, 1e3)));
    S.put(-22, 0, 0, 'w2', () => S.wire([[-32, 0, 34], [-14, 0, 34]]));
    S.put(0, 0, 0, 'diode', () => S.box({ x: -17, y: -14, w: 34, d: 28, r: 3 }, 0, 22) + S.screws(14, -13, 13, 4, 18) + S.rod([-14, 0, 34], [1, 0, 0], 28, 8, { tone: 'hi' }) + k.lineSvg(G.arcOf(S.frame([-14, 0, 34], [1, 0, 0]), 21, 8, S.P), { tone: 'hi' }) + k.lineSvg(G.arcOf(S.frame([-14, 0, 34], [1, 0, 0]), 23, 8, S.P), { tone: 'hi' }));
    S.put(20, 0, 0, 'w3', () => S.wire([[14, 0, 34], [22, 0, 34], [22, 0, 66], [42, 0, 66]]));
    S.put(42, 0, 0, `cs${n1(rs)}`, () => S.can([42, 0, 0], 6, rs + 3, { seams: 0, tone: 'lo' }) + S.can([42, 0, 6], 52, rs, { seams: 3, tone: 'hi' }) + S.rod([42, 0, 58], UP, 8, 3));
    S.put(62, 0, 0, 'w4', () => S.wire([[42, 0, 66], [76, 0, 66]]));
    S.put(76, 0, 0, `rd${turns(s.Rd, 10, 100)}`, () => S.can([76, 0, 0], 6, 10, { seams: 0, tone: 'lo' }) + S.resistor([76, 0, 6], UP, 58, 5.5, turns(s.Rd, 10, 100)));
    S.put(128, 0, 0, 'meter', () => S.box({ x: 102, y: -16, w: 52, d: 32, r: 3 }, 0, 3, { tone: 'lo' }) + S.box({ x: 98, y: -20, w: 60, d: 40, r: 4 }, 3, 68) + S.screws(20, 101, 155, 7, 67) + S.rod([112, 20, 12], [0, 1, 0], 3, 3.4) + S.rod([144, 20, 12], [0, 1, 0], 3, 3.4) + S.slots(20, 120, 136, 9, 2));
    S.put(128, 0, 1, null, () => S.dial([128, 20, 44], 21, 1 - clamp(o.total / 20), { mark: 1 }));
    S.put(90, 0, 0, 'w5', () => S.wire([[76, 0, 64], [90, 0, 64], [98, 0, 50]]));
    S.earth(42, 32).earth(76, 32).put(60, 30, 0, 'gnd', () => S.wire([[42, 19, 3], [42, 32, 6], [76, 32, 6], [76, 11, 3]], 'lo'));
    S.tag([-122, 0, 128], 'highcap', 'V', 0, -24).tag([-122, 24, 18], 'lowcap', 'er', -34, 0).tag([-53, 0, 41], 'series', 'ep', 0, -18).tag([0, 0, 42], 'rectifier', 'efd', 0, -18).tag([42, 0, 66], 'storecap', 'ed', 0, -18).tag([76, 0, 64], 'bleeder', 'tau', 12, -16).tag([128, 20, 66], 'meter', 'total', 14, -18);
    return S;
  },

  /* Cut end of a gas-filled pipe. Ring colour is field strength divided by breakdown strength. */
  busbar(s, o) {
    const plate = { x: -124, y: -76, w: 264, d: 146, r: 8 }, S = scene('busbar', 164, plate, 38), u = 1.05, R = s.r2 * u, r = s.r1 * u, z = 74, x0 = -108, x1 = 46;
    const F = G.frameOf([x0, 0, z], [1, 0, 0], [0, 1, 0], [0, 0, 1]), L = x1 - x0, face = (rad, x = x1) => Array.from({ length: 64 }, (_, i) => [x, rad * Math.cos(i / 64 * TAU), z + rad * Math.sin(i / 64 * TAU)]);
    for (const x of [-84, 14]) S.put(x, 0, -1e6, `saddle${x},${s.r2}`, () => S.box({ x: x - 9, y: -44, w: 18, d: 88, r: 2 }, 0, 5, { tone: 'lo' }) + S.box({ x: x - 5, y: -30, w: 10, d: 60, r: 1 }, 5, Math.max(4, z - R * .8 - 5), { tone: 'mid' }) + k.dotsSvg([[x, -38, 5], [x, 38, 5]].map(p => S.at(p)), { size: .8 }));
    S.put(0, 0, 0, `pipe${s.r2}`, () => {
      const wall = 4, inner = [24, 25.5, 100, 101.5].map(a => k.lineSvg(G.arcOf(F, a, R + wall, S.P), { tone: 'faint' })).join('');
      return k.solidSvg(G.disc(0, 7, R + 11, F, S.P), { tone: 'mid', crease: 'lo' }) + k.solidSvg(G.disc(7, L - 7, R + wall, F, S.P), { tone: 'mid', crease: 'none', inner }) + k.solidSvg(G.disc(L - 7, L, R + 11, F, S.P), { tone: 'mid', crease: 'lo' })
        + k.dotsSvg(Array.from({ length: 12 }, (_, i) => { const a = (i + .5) / 12 * TAU; return S.at([x1, (R + 7) * Math.cos(a), z + (R + 7) * Math.sin(a)]); }), { size: 1.1, tone: 'hi' });
    });
    S.put(0, 0, 1, null, () => {
      let g = S.shape(face(R), 'bore'); const N = 16;
      for (let i = 0; i < N; i++) { const rad = R - (R - r) * i / N, mid = (rad - (R - r) / N / 2) / u, e = s.V / (mid / 10 * Math.log(s.r2 / s.r1)) / o.Eb; g += S.shape(face(rad), 'stress', `style="--e:${n1(clamp(e) * 100)}%"`); }
      return g + k.lineSvg(k.pathOf(face(R).map(p => S.at(p)), true), { tone: 'mid' });
    });
    if (o.stress >= 1) S.put(0, 0, 2, null, () => {
      if (!o.thin) return S.arc([x1, r * .7, z + r * .7], [x1, R * .72, z + R * .69], { amp: .16 }) + S.glow([x1, r, z + r], 16);
      return Array.from({ length: 14 }, (_, i) => { const a = i / 14 * TAU, m = r + (R - r) * (.18 + .16 * scatter(i, 3)); return S.arc([x1, r * Math.cos(a), z + r * Math.sin(a)], [x1, m * Math.cos(a), z + m * Math.sin(a)], { salt: i, steps: 4, amp: .2 }); }).join('');
    });
    S.put(0, 0, 3, `core${s.r1}`, () => { const E = G.frameOf([x1, 0, z], [1, 0, 0], [0, 1, 0], [0, 0, 1]); return k.solidSvg(G.disc(0, 30, r, E, S.P), { lit: true, crease: 'lo' }) + (r > 5 ? k.lineSvg(G.circleOf(E, 30, r * .6, S.P), { tone: 'lo' }) : ''); });
    S.put(0, 0, 4, `valve${s.r2}`, () => S.rod([-38, 0, z + R + 3], UP, 10, 3) + S.rod([-38, 0, z + R + 11], [0, 1, 0], 6, 5));
    S.put(0, 0, 5, null, () => S.dial([-38, 6, z + R + 26], 14, s.p / 4));
    S.mast(116, -48, 100, { now: s.V / Math.max(s.V, o.Vb) * .94, limit: o.Vb / Math.max(s.V, o.Vb) * .94 });
    S.tag([x1 + 30, 0, z], 'core', 'r1', 12, 16).tag([x1, 0, z + R + 11], 'pipe', 'r2', 8, -12).tag([x1, (r + R) / 2, z + (R - r) * .3], 'gas', 'Emax', 0, 0).tag([-38, 6, z + R + 40], 'gauge', 'p', -20, 0).tag([116, -48, 7 + 94 * s.V / Math.max(s.V, o.Vb)], 'mast', 'V', 26, 0);
    return S;
  },

  /* Two plates in a glass vessel with a pump. Dots stand for gas molecules. */
  paschen(s, o) {
    const S = scene('paschen', 185), x = 0, R = 46, gap = 6 + 56 * logPart(s.d, .1, 10), low = 44, up = low + 5 + gap, lid = 142;
    S.put(-118, 0, 0, 'pump', () => S.cabinet({ x: -148, y: -22, w: 56, d: 44, r: 4 }, 40) + S.can([-132, 0, 40], 22, 12, { seams: 3 }) + S.rod([-104, 0, 40], UP, 14, 4));
    S.put(-104, 0, 1, null, () => S.dial([-104, 2, 66], 15, logPart(s.p, .1, 1500), { mark: logPart(760, .1, 1500) }));
    S.put(-70, 0, 0, 'hose', () => S.rod([-92, 0, 12], [1, 0, 0], 42, 4, { inner: [8, 11, 14, 17, 20, 23, 26, 29, 32].map(a => k.lineSvg(G.arcOf(S.frame([-92, 0, 12], [1, 0, 0]), a, 4, S.P), { tone: 'lo' })).join('') }));
    S.put(x, 0, 0, 'vbase', () => S.turned([[0, 54], [5, 54], [5, 50], [20, 50], [20, 53], [25, 53]], [x, 0, 0]) + k.dotsSvg(Array.from({ length: 12 }, (_, i) => S.at([x + 50 * Math.cos(i / 12 * TAU), 50 * Math.sin(i / 12 * TAU), 25])), { size: .8 }));
    const F = S.frame([x, 0, 0]);
    S.put(x, 0, 1, 'glassback', () => `<g class="vessel"><path class="vessel-fill" d="${G.disc(25, lid, R, F, S.P).fill}"/>${k.lineSvg(k.ring(x, 0, R, 25, S.P, 64), { tone: 'lo' })}</g>` + S.rod([x, 0, 25], UP, low - 25, 4) + S.turned([[0, 22], [1.5, 25, 1], [3.5, 25, 1], [5, 22]], [x, 0, low], { tone: 'hi' }));
    const count = Math.round(3 + 150 * logPart(s.p, .1, 1500));
    const dots = Array.from({ length: count }, (_, i) => { const a = scatter(i, 5) * TAU, q = 41 * Math.sqrt(scatter(i, 6)); return S.at([x + q * Math.cos(a), q * Math.sin(a), 30 + 106 * scatter(i, 7)]); });
    S.put(x, 0, 2, `gas${count}`, () => `<g class="gas">${dots.filter((_, i) => i % 2).map(([a, b]) => `<circle cx="${n1(a)}" cy="${n1(b)}" r="1.1"/>`).join('')}</g>`);
    if (o.broke) S.put(x, 0, 3, null, () => S.glow([x, 6, low + 5 + gap / 2], 12 + gap * .35) + [1, 2, 3].map(i => S.arc([x - 14 + i * 7, 8, low + 5], [x - 13 + i * 7, 8, up], { salt: i, cls: i === 2 ? '' : 'thin' })).join(''));
    S.put(x, 0, 4, `upper${n1(gap)}`, () => S.turned([[0, 22], [1.5, 25, 1], [3.5, 25, 1], [5, 22]], [x, 0, up], { lit: true }) + S.rod([x, 0, up + 5], UP, lid - up - 5, 3.4, { inner: k.lineSvg(k.sideArc(x, 0, 3.4, Math.min(lid - 3, up + 12), S.P), { tone: 'lo' }) }));
    S.put(x, 0, 5, `gasf${count}`, () => `<g class="gas">${dots.filter((_, i) => i % 2 === 0).map(([a, b]) => `<circle cx="${n1(a)}" cy="${n1(b)}" r="1.1"/>`).join('')}</g>`);
    S.put(x, 0, 6, 'glassfront', () => k.lineSvg(G.disc(25, lid, R, F, S.P).outline, { tone: 'mid' }) + S.turned([[0, 52], [7, 52]], [x, 0, lid]) + k.dotsSvg(Array.from({ length: 12 }, (_, i) => S.at([x + 48 * Math.cos(i / 12 * TAU), 48 * Math.sin(i / 12 * TAU), lid + 7])), { size: .8 }) + S.porcelain([x, 0, lid + 7], 24, 9, 4) + S.ball([x, 0, lid + 35], 5));
    S.put(70, 0, 0, 'lead', () => S.wire([[x + 5, 0, lid + 35], [88, 0, lid + 35], [88, 0, 62]]));
    S.put(90, 0, 0, 'supply', () => S.cabinet({ x: 70, y: -20, w: 38, d: 40, r: 3 }, 46) + S.porcelain([88, 0, 46], 14, 6, 2));
    const lv = v => .05 + .9 * logPart(v, .1, 1000);
    S.mast(140, 6, 140, { now: lv(s.V), limit: o.Vb === null || o.Vb > 1000 ? null : lv(o.Vb) });
    S.tag([-104, 2, 80], 'gauge', 'p', 0, -14).tag([x, 0, low + 5 + gap / 2], 'plates', 'd', -62, 0).tag([x, 0, low], 'cathode', 'g', -52, 12).tag([140, 6, 7 + 140 * lv(s.V)], 'mast', 'V', 26, 0);
    if (o.Vb !== null && o.Vb <= 1000) S.tag([140, 6, 7 + 140 * lv(o.Vb)], 'limit', 'Vb', -36, 0);
    return S;
  },

  /* Solid sample cut through its void, coupling capacitor and detector. */
  cavity(s, o, words, sim) {
    const S = scene('cavity', 178), u = 7.2, x = -66, low = 26, h = 10 * u, yf = 26, top = low + 6 + h, mid = low + 6 + h / 2, a = u, t = s.t * u / 2;
    S.put(x, 0, 0, 'stand', () => S.box({ x: x - 44, y: -34, w: 88, d: 68, r: 4 }, 0, 8, { tone: 'lo' }) + [[-34, -24], [34, -24], [-34, 24], [34, 24]].map(([dx, dy]) => S.rod([x + dx, dy, 8], UP, low - 8, 4)).join('') + S.box({ x: x - 40, y: -30, w: 80, d: 60, r: 6 }, low, 6) + S.screws(30, x - 34, x + 34, low + 3, low + 3)
      + S.box({ x: x - 34, y: -yf, w: 68, d: 2 * yf, r: 1 }, low + 6, h, { tone: 'hi' }));
    S.put(x, 0, 1, null, () => {
      const c = Array.from({ length: 40 }, (_, i) => { const q = i / 40 * TAU, e = 2 / 5, f = v => Math.sign(v) * Math.abs(v) ** e; return [x + a * f(Math.cos(q)), yf, mid + t * f(Math.sin(q))]; });
      let g = Array.from({ length: 9 }, (_, i) => { const dx = -28 + i * 7, bend = Math.abs(dx) < a + 3 ? 0 : 0; return S.line([[x + dx + bend, yf, low + 6], [x + dx + bend, yf, top]], 'faint'); }).join('');
      g += S.shape(c, 'void') + k.lineSvg(k.pathOf(c.map(p => S.at(p)), true), { tone: 'lit' });
      if (o.active) g += S.glow([x, yf, mid], 13) + [-.45, .1, .55].map((q, i) => S.arc([x + a * q, yf, mid - t], [x + a * q + 1, yf, mid + t], { salt: i + 4, steps: 5, amp: .16, cls: 'thin' })).join('');
      return g;
    });
    S.put(x, 0, 2, 'upper', () => S.box({ x: x - 40, y: -30, w: 80, d: 60, r: 6 }, top, 6) + S.rod([x, 0, top + 6], UP, 10, 5) + S.toroid([x, 0, top + 16], 26, 7));
    S.put(10, 0, 0, 'lead', () => S.wire([[x + 25, 0, top + 23], [34, 0, top + 23]]));
    const rk = 9 + 8 * logPart(s.Ck, .1, 10);
    S.put(34, 0, 0, `ck${n1(rk)}`, () => S.can([34, 0, 0], 12, rk + 4, { seams: 0 }) + S.can([34, 0, 12], 40, rk, { seams: 3, tone: 'hi' }) + S.can([34, 0, 52], 40, rk, { seams: 3, tone: 'hi' }) + S.rod([34, 0, 92], UP, top - 74, 4) + S.toroid([34, 0, top + 16], 15, 6));
    S.put(112, 0, 0, 'det', () => S.box({ x: 80, y: -16, w: 70, d: 36, r: 3 }, 0, 3, { tone: 'lo' }) + S.box({ x: 76, y: -20, w: 78, d: 44, r: 3 }, 3, 72) + S.screws(24, 79, 151, 6, 72) + [0, 1, 2].map(i => S.rod([90 + i * 14, 24, 13], [0, 1, 0], 3, 3.4)).join(''));
    S.put(112, 0, 1, null, () => {
      const lim = Math.max(1.25, s.Va * o.share / 100 / o.Vcb) * 1.06, y = v => .5 + v / o.Vcb / lim / 2, tr = sim.trace.filter((p, i) => p.hit || i % 6 === 0);
      const free = tr.map(p => [p.x, y(p.free)]), real = tr.flatMap(p => p.hit ? [[p.x, y(p.vc + p.hit * o.Vcb)], [p.x, y(p.vc)]] : [[p.x, y(p.vc)]]), lvl = q => [[0, y(q * o.Vcb)], [1, y(q * o.Vcb)]];
      const lamp = Array.from({ length: 20 }, (_, i) => [140 + 4 * Math.cos(i / 20 * TAU), 24, 13 + 4 * Math.sin(i / 20 * TAU)]);
      return S.screen(24, 82, 148, 24, 70, [{ pts: lvl(1), cls: 'level' }, { pts: lvl(-1), cls: 'level' }, { pts: free, cls: 'pale' }, { pts: real }], S.shape(lamp, `lamp${o.active ? ' on' : ''}`));
    });
    S.put(58, 16, 0, 'sig', () => S.wire([[50, 8, 6], [66, 8, 6], [76, 8, 6]], 'mid')); S.earth(34, 38);
    S.tag([x - 34, yf, low + 20], 'solid', 'er', -4, 0).tag([x, yf, mid], 'void', 't', 32, 8).tag([x, 0, top + 30], 'terminal', 'Va', 0, -16).tag([34, 0, top + 28], 'coupler', 'Ck', 0, -16).tag([112, 24, 76], 'detector', 'qm', 10, -14);
    return S;
  },

  /* Glass test cell with two electrodes in oil. Particles are drawn far too large. */
  oil(s, o) {
    const S = scene('oil', 150), X = -96, Y = -40, w = 190, d = 74, h = 96, z = 58, xl = -34, xr = 42, y1 = Y + d;
    const surf = 84;
    S.put(-140, 0, 0, 'psu', () => S.cabinet({ x: -156, y: -18, w: 36, d: 36, r: 3 }, 58)).put(-140, 0, 1, null, () => S.dial([-138, 18, 42], 12, logPart(s.E0, 1, 100)));
    S.put(0, -20, 0, 'cell', () => S.box({ x: X - 5, y: Y - 5, w: w + 10, d: d + 10, r: 4 }, 0, 8) + S.screws(y1 + 5, X, X + w, 4, 4)
      + S.shape([[X, Y, 8], [X + w, Y, 8], [X + w, Y, h], [X, Y, h]], 'pane') + S.shape([[X, Y, 8], [X, y1, 8], [X, y1, h], [X, Y, h]], 'pane') + S.shape([[X, Y, 8], [X + w, Y, 8], [X + w, y1, 8], [X, y1, 8]], 'oilfloor') + S.line([[X, Y, 8], [X, Y, h]], 'mid'));
    const knob = [[0, 5], [6, 5], [8, 22, 1], [12, 24, 1], [18, 22, 1]];
    S.put(-40, 0, 0, 'left', () => S.rod([X, 0, z], [1, 0, 0], xl - 18 - X, 4) + S.turned([[0, 6], [2, 18, 1], [8, 24, 1], [14, 24, 1], [18, 21]], [xl - 18, 0, z], { axis: [1, 0, 0], tone: 'hi' }));
    const tipLen = 3 + 2.6 * s.g;
    S.put(-20, 0, 0, `bump${s.g}`, () => S.turned(Array.from({ length: 9 }, (_, i) => { const q = i / 8; return [tipLen * q, 7 * Math.sqrt(Math.max(.02, 1 - q * q)), 1]; }), [xl, 0, z], { axis: [1, 0, 0], lit: true }));
    const size = .8 + 1.9 * part(s.dia, 20, 100), N = 90, pull = clamp(o.x / 1.1), near = Math.round(N * (o.bridge ? .7 : .75 * pull)), pts = [];
    for (let i = 0; i < N; i++) {
      const home = [X + 14 + (w - 28) * scatter(i, 11), -26 + 52 * scatter(i, 12), 16 + 62 * scatter(i, 13)];
      if (i >= near) { if (Math.abs(home[0]) < 74 || Math.abs(home[2] - z) > 26) pts.push(home); continue; }
      if (o.bridge) { const q = i / near; pts.push([xl + tipLen + (xr - xl - tipLen) * q, (scatter(i, 14) - .5) * 6, z + (scatter(i, 15) - .5) * 7]); } else { const q = scatter(i, 16), a = scatter(i, 17) * TAU, m = 4 + 11 * scatter(i, 18); pts.push([xl + tipLen * (.6 + q), m * Math.cos(a) * .8, z + m * Math.sin(a)]); }
    }
    S.put(10, 0, 0, `dust${near},${n1(size)},${s.g},${o.bridge}`, () => `<g class="dust">${pts.map(p => S.at(p)).map(([a, b]) => `<circle cx="${n1(a)}" cy="${n1(b)}" r="${n1(size)}"/>`).join('')}</g>`);
    if (o.bridge) S.put(11, 0, 0, null, () => S.arc([xl + tipLen, 2, z], [xr, 2, z], { amp: .06 }) + S.glow([4, 2, z], 26));
    S.put(80, 0, 0, 'right', () => S.rod([xr + 16, 0, z], [1, 0, 0], X + w - xr - 16, 4) + S.turned([[0, 21], [4, 24, 1], [10, 24, 1], [16, 18, 1], [18, 6]], [xr, 0, z], { axis: [1, 0, 0], tone: 'hi' }));
    S.put(0, 60, 0, 'front', () => S.shape([[X, Y, surf], [X + w, Y, surf], [X + w, y1, surf], [X, y1, surf]], 'oiltop') + S.shape([[X, y1, 8], [X + w, y1, 8], [X + w, y1, surf], [X, y1, surf]], 'oilfront') + S.shape([[X + w, Y, 8], [X + w, y1, 8], [X + w, y1, surf], [X + w, Y, surf]], 'oilfront')
      + S.line([[X, y1, h], [X + w, y1, h], [X + w, Y, h], [X, Y, h]], 'hi', { closed: true }) + [[X, y1], [X + w, y1], [X + w, Y]].map(([a, b]) => S.line([[a, b, 8], [a, b, h]], 'mid')).join('') + S.line([[X, y1, surf], [X + w, y1, surf], [X + w, Y, surf]], 'mid'));
    S.put(-110, 0, 0, 'w', () => S.wire([[-120, 0, 30], [-110, 0, 30], [-110, 0, z], [X, 0, z]]));
    S.mast(135, 0, 104, { now: part(s.T, 260, 390) });
    S.tag([-138, 18, 56], 'supply', 'E0', 0, -14).tag([xl + tipLen / 2, 0, z + 8], 'bump', 'tip', 4, -20).tag([20, 20, 22], 'dust', 'dia', 0, 0).tag([xr + 8, 0, z + 26], 'electrode', 'Ec', 6, -10).tag([135, 0, 7 + 104 * part(s.T, 260, 390)], 'thermo', 'T', 26, 0);
    return S;
  },

  /* Schering bridge: standard capacitor, sample, two low-voltage boxes and a null detector. */
  bridge(s, o) {
    const S = scene('bridge', 165), rx = 10 + 9 * logPart(s.Cx, 200, 5000), hv = 134;
    S.put(-128, -14, 0, 'tx', () => S.box({ x: -154, y: -38, w: 48, d: 44, r: 5 }, 0, 40) + S.slots(6, -148, -112, 8, 6) + S.porcelain([-130, -16, 40], 80, 11, 9) + S.ball([-130, -16, 125], 6));
    S.put(-70, -16, 0, 'cn', () => S.can([-66, -16, 0], 10, 18, { seams: 0, tone: 'lo' }) + S.porcelain([-66, -16, 10], 40, 13, 5) + S.can([-66, -16, 50], 62, 20, { seams: 3 }) + S.toroid([-66, -16, 112], 27, 7));
    S.put(12, -16, 0, `cx${n1(rx)}`, () => S.can([12, -16, 0], 14, rx + 5, { seams: 1 }) + S.porcelain([12, -16, 14], 98, rx, 11, { tone: 'hi' }) + S.toroid([12, -16, 112], rx + 6, 6));
    S.last(S.wire([[-130, -16, hv - 3], [-130, -16, hv + 8], [12, -16, hv + 8], [12, -16, 124]]) + S.wire([[-66, -16, hv + 8], [-66, -16, 126]]));
    const small = (name, x, turn, extra) => {
      S.put(x, 36, 0, name, () => S.box({ x: x - 22, y: 18, w: 44, d: 30, r: 3 }, 0, 24, { tone: 'hi' }) + S.screws(48, x - 19, x + 19, 3, 21) + S.line(S.wall(48, x - 14, x + 14, 6, 17), 'lo', { closed: true }) + S.slots(48, x - 10, x + 10, 8.5, 2) + S.rod([x, 33, 24], UP, 1.4, 13, { tone: 'lo' }) + k.lineSvg((t => t.minor + t.major)(k.radialTicks(x, 33, 12.6, 20, 5, 25.4, [1.4, 2.6], S.P)), { tone: 'mid' }) + (extra || ''));
      const a = (.8 + 1.55 * TAU / 2 * turn) * -1 - 2.2; S.put(x, 36, 1, null, () => S.rod([x, 33, 25.4], UP, 6, 7.4, { tone: 'hi' }) + k.lineSvg(k.knurl(x, 33, 7.4, 25.4, 31.4, 26, S.P), { tone: 'lo' }) + `<g class="needle">${k.lineSvg(k.lineOnTop([x, 33], [x + 7 * Math.cos(a), 33 + 7 * Math.sin(a)], 31.4, S.P), { tone: 'lit', free: true })}</g>`);
    };
    small('c4', -70, logPart(s.C4, 1, 1000)); small('r3', 12, logPart(s.R3, 5, 200));
    S.put(-68, 8, 0, 'arms', () => S.wire([[-66, 2, 5], [-66, 18, 5]], 'mid') + S.wire([[12, 6, 5], [12, 18, 5]], 'mid'));
    S.put(110, 6, 0, 'null', () => S.box({ x: 78, y: -18, w: 66, d: 38, r: 3 }, 0, 3, { tone: 'lo' }) + S.box({ x: 74, y: -22, w: 74, d: 46, r: 4 }, 3, 84) + S.screws(24, 77, 145, 7, 83) + [0, 1, 2, 3].map(i => S.rod([88 + i * 15, 24, 12], [0, 1, 0], 3, 3.2)).join(''));
    S.put(110, 6, 1, null, () => {
      const f = (v, z) => .5 + .46 * Math.sign(v) * Math.min(1, Math.log1p(Math.abs(v) / z) / Math.log1p(100 / z)), u = f(o.phase, .3), v = f(o.mag, .5), at = ([a, b]) => [80 + 62 * a, 24, 22 + 60 * b], c = r => Array.from({ length: 40 }, (_, i) => at([.5 + r * Math.cos(i / 40 * TAU), .5 + r * Math.sin(i / 40 * TAU)]));
      const [px, py] = S.at(at([u, v]));
      return S.screen(24, 80, 142, 22, 82, []) + S.line([at([.5, 0]), at([.5, 1])], 'mid') + S.line([at([0, .5]), at([1, .5])], 'mid') + `<g class="target">${S.line(c(.09), 'mid', { closed: true })}</g><g class="null${o.balanced ? ' on' : ''}">${S.line([at([.5, .5]), at([u, v])], 'mid')}<circle cx="${n1(px)}" cy="${n1(py)}" r="4.5"/></g>`;
    });
    S.put(50, 40, 0, 'w3', () => S.wire([[34, 34, 10], [58, 34, 10], [58, 10, 10], [74, 10, 10]], 'mid') + S.wire([[-48, 34, 10], [-10, 34, 10]], 'mid'));
    S.earth(-28, 44);
    S.tag([-130, -16, 131], 'supply', 'V', -14, -8).tag([-66, -16, 82], 'standard', null, -36, 0).tag([12, -16, 70], 'sample', 'Cx', 34, 0).tag([-70, 33, 32], 'c4box', 'C4', -24, -8).tag([12, 33, 32], 'r3box', 'R3', 24, -6).tag([110, 24, 87], 'null', 'phase', 12, -14);
    return S;
  },

  /* Line tower, arrester and transformer on one line. The mast is one scale for all voltages. */
  arrester(s, o) {
    const S = scene('arrester', 185), zno = s.mat === 'zno', full = 1600, line = 142, sv = v => v / full;
    S.put(-130, 0, 0, 'tower', () => {
      const f = (sx, sy, z) => [-128 + sx * (17 - 13 * z / 168), sy * (17 - 13 * z / 168), z], side = [[-1, -1], [1, -1], [1, 1], [-1, 1]]; let g = side.map(([a, b]) => S.box({ x: -128 + a * 17 - 4, y: b * 17 - 4, w: 8, d: 8, r: 1 }, 0, 4, { tone: 'lo' })).join('');
      const lv = [4, 36, 66, 94, 120, 144, 166];
      side.forEach(([a, b], i) => { const [c, d] = side[(i + 1) % 4], tone = i === 0 || i === 3 ? 'lo' : 'mid'; g += S.line([f(a, b, 4), f(a, b, 166)], 'mid'); lv.forEach((z, j) => { g += S.line([f(a, b, z), f(c, d, z)], tone); if (j) g += S.line([f(a, b, lv[j - 1]), f(c, d, z)], tone) + S.line([f(c, d, lv[j - 1]), f(a, b, z)], tone); }); });
      return g + S.box({ x: -132, y: -3, w: 40, d: 6, r: 1 }, 166, 4) + S.porcelain([-96, 0, line + 3], 22, 5, 5);
    });
    const jw = logPart(s.J, .1, 1000), crest = part(s.J, 0, 1000) * 20 + 10 * jw + 6;
    S.last(S.wire([[-96, 0, line], [-30, 0, line], [62, 0, line]]) + `<path class="surge" d="${k.pathOf(Array.from({ length: 30 }, (_, i) => { const u = i / 29; return S.at([-92 + 50 * u, 0, line + 2 + crest * (Math.exp(-3 * (1 - u)) - Math.exp(-26 * (1 - u))) * 1.4]); }))}"/>`);
    S.put(-30, 0, 0, `arr${s.mat}`, () => {
      let g = S.can([-30, 0, 0], 10, 20, { seams: 0, tone: 'lo' }) + S.porcelain([-30, 0, 10], 14, 14, 2); const N = 10, z0 = 24, zt = 116, st = (zt - z0) / N;
      for (let i = 0; i < N; i++) { const z = z0 + i * st, gap = !zno && i % 3 === 1; g += gap ? S.rod([-30, 0, z], UP, st, 3, { tone: 'lo' }) + S.rod([-30, 0, z + .5], UP, 2, 11, { tone: 'mid' }) + S.rod([-30, 0, z + st - 2.5], UP, 2, 11, { tone: 'mid' }) : S.rod([-30, 0, z], UP, st - 1, zno ? 14 : 16, { lit: false, tone: 'hi' }); }
      for (const [dx, dy] of [[-18, 6], [18, 6]]) g += S.rod([-30 + dx, dy, z0 - 4], UP, zt - z0 + 6, 1.4);
      return g + S.can([-30, 0, zt], 6, 20, { seams: 0 }) + S.rod([-30, 0, zt + 6], UP, line - zt - 6, 3);
    });
    S.put(-30, 0, 2, null, () => `<g class="surgeflow" style="--w:${n1(1 + 6 * jw)}px">${S.line([[-30, 15, 118], [-30, 15, 14], [-30, 34, 6]], 'mid', { flow: true })}</g>` + (zno ? '' : [1, 4, 7].map(i => S.arc([-24, 9, 24 + i * 9.2 + 2.5], [-24, 9, 24 + (i + 1) * 9.2 - 2.5], { salt: i, steps: 4, amp: .2, cls: 'thin' })).join('')));
    S.earth(-30, 34);
    S.put(62, 0, 0, 'trafo', () => S.box({ x: 26, y: -26, w: 74, d: 52, r: 4 }, 0, 5, { tone: 'lo' }) + S.box({ x: 28, y: -24, w: 70, d: 48, r: 5 }, 5, 58, { tone: 'hi', inner: k.lineSvg(k.sideSeam({ x: 28, y: -24, w: 70, d: 48, r: 5 }, 56, S.P, 5), { tone: 'lo' }) })
      + Array.from({ length: 8 }, (_, i) => S.box({ x: 35 + i * 7.4, y: 24, w: 3.4, d: 8, r: .6 }, 12, 38)).join('') + S.rod([84, -8, 63], UP, 12, 5) + S.porcelain([62, 0, 63], 62, 13, 8, { tone: 'hi' }) + S.toroid([62, 0, 125], 15, 5) + S.rod([62, 0, 135], UP, line - 135, 2.4));
    if (o.ratio >= 1) S.put(62, 0, 1, null, () => S.arc([66, 14, 126], [70, 24, 60], { amp: .12, steps: 12 }) + S.glow([68, 18, 92], 34, 'hot'));
    S.mast(140, 4, 150, { now: sv(o.Vres), limit: sv(s.bil), ghost: sv(o.Vop) });
    S.tag([-70, 0, line + 16], 'surge', 'J', -6, -16).tag([-30, 0, 70], 'stack', 'Vc', 30, 0).tag([30, 24, 63], 'transformer', 'bil', -12, -8).tag([140, 4, 7 + 150 * sv(o.Vres)], 'mast', 'Vres', 30, 0).tag([140, 4, 7 + 150 * sv(o.Vop)], 'working', 'Vop', -36, 4);
    return S;
  },
};

export const FIGURES = Object.keys(SCENES);
export function drawFigure(id, inputs, outputs, words, extra) {
  const S = SCENES[id](inputs, outputs, words, extra);
  return { svg: S.svg(words), tags: S.tags.map(({ n, part: p, value }) => ({ n, part: p, value })) };
}
