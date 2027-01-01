// The drawn benches. Each function takes a plain state and returns { svg, labels }.
// Labels are placed by the page as HTML, so they stay readable on a phone.
import * as k from '../kit/iso-kit.mjs';
import * as m from './model.mjs';

const W = 640, H = 400;
const S = (paths, style = {}) => k.solidSvg(paths, style);
const L = (d, style) => k.lineSvg(d, style);
const D = (points, style) => k.dotsSvg(points, style);
const bad = (svg) => (svg ? `<g class="bad">${svg}</g>` : '');
const range = (n) => Array.from({ length: n }, (_, i) => i);

/** Heavy base on feet, with a groove, corner screws, a ruler and an engraved plate. */
function base(P, plan, { height = 10, ruler = true, from, to, step = 5, every = 4, plate = true } = {}) {
  const out = [`<path class="iso-halo" d="${k.haloOf(plan, -height - 5, height, P)}"/>`];
  const feet = k.corners(plan, 16).sort((a, b) => k.depthOf([...a, 0], P) - k.depthOf([...b, 0], P));
  for (const [x, y] of feet) {
    out.push(S(k.cylinder(x, y, 6.5, -height - 5, 1.6, P, 24), { tone: 'lo' }), S(k.cylinder(x, y, 5, -height - 3.4, 3.4, P, 24), { tone: 'mid' }));
  }
  const seam = L(k.sideSeam(plan, -height + 3, P, 8), { tone: 'faint' });
  out.push(S(k.slabOf(plan, -height, height, P, 8, 1.4), { tone: 'mid', inner: seam }));
  out.push(L(k.planOutline(k.insetPlan(plan, 4), 0, P), { tone: 'faint' }));
  const screws = k.corners(plan, 9);
  out.push(L(screws.map(([x, y]) => k.ring(x, y, 2, 0, P, 14)).join(''), { tone: 'lo' }), D(screws.map(([x, y]) => k.iso([x, y, 0], P)), { size: 0.5 }));
  if (ruler) {
    const a = from ?? plan.x + 18, b = to ?? plan.x + plan.w - 18, strip = { x: a - 4, y: plan.y + plan.d - 16, w: b - a + 8, d: 7, r: 1 };
    out.push(S(k.slabOf(strip, 0, 0.8, P, 3), { tone: 'lo', crease: 'none' }));
    const t = k.topTicks(a, b, step, every, strip.y + 0.3, 0.8, [2.2, 4], P);
    out.push(L(t.minor, { tone: 'lo' }), L(t.major, { tone: 'mid' }));
  }
  if (plate) {
    const tag = { x: plan.x + plan.w - 40, y: plan.y + 6, w: 24, d: 9, r: 1.2 };
    out.push(S(k.slabOf(tag, 0, 0.8, P, 4), { tone: 'lo' }), D([k.iso([tag.x + 2.4, tag.y + 4.5, 0.8], P), k.iso([tag.x + 21.6, tag.y + 4.5, 0.8], P)], { size: 0.45 }));
  }
  return out.join('');
}
function knob(P, x, y, z, r = 5, turn = 0) {
  return S(k.cylinder(x, y, r + 1.6, z, 1.2, P, 28), { tone: 'mid' }) + S(k.cylinder(x, y, r, z + 1.2, 4.6, P, 28), { tone: 'mid' }) +
    L(k.knurl(x, y, r, z + 1.2, z + 5.8, 26, P), { tone: 'lo' }) + L(k.lineOnTop([x, y], [x + Math.sin(turn) * r, y - Math.cos(turn) * r], z + 5.8, P), { tone: 'hi' });
}
const wrap = (P, label, parts, labels) => ({
  svg: k.figureSvg({ width: W, height: H, label, body: parts }),
  labels: labels.map(({ at, text, tone, align = 'middle' }) => { const [x, y] = k.iso(at, P); return { x: 100 * x / W, y: 100 * y / H, text, tone, align }; }),
});

/* ---------- Pin gauge: rows of pins whose tips trace a curve ---------- */

const PIN_BASE = { x: -140, y: -52, w: 280, d: 104, r: 8 };
const PIN_FROM = -112, PIN_TO = 112, PIN_FLOOR = 7;
const PIN_VIEW = k.fitProjection([...k.boxCorners(PIN_BASE, -15, 0), [-120, -30, 78], [120, -30, 78]], W, H, { pad: 26, azimuth: 66, elevation: 31 });
/**
 * rows: back to front, each { values: 0..1 per pin, bad: (i) => bool, lit: bool, zero: height of the zero line 0..1 }
 * frames: upright frames across the rows, each { at: 0..1 along the gauge, tone }
 */
function pinGauge({ label, rows, frames = [], labels = [], ticks = {}, turn = 0 }) {
  const P = PIN_VIEW, out = [base(P, PIN_BASE, { from: PIN_FROM, to: PIN_TO, ...ticks })];
  const n = rows[0].values.length, pitch = (PIN_TO - PIN_FROM) / n, gap = rows.length > 2 ? 21 : 27, first = -34;
  const rowY = rows.map((_, i) => first + i * gap), rise = 60;
  const alongX = (t) => PIN_FROM + t * (PIN_TO - PIN_FROM);
  const backY = first - 9, frontY = rowY[rows.length - 1] + 12;
  // End blocks that hold the guide bars.
  const block = (x) => S(k.slabOf({ x: x - 5, y: backY, w: 10, d: frontY - backY, r: 1.6 }, 0, 11, P, 4, 0.7), { tone: 'mid' }) +
    rowY.map((y) => L(k.ring(x, y + 1, 2.2, 11, P, 14), { tone: 'lo' }) + D([k.iso([x, y + 1, 11], P)], { size: 0.45 })).join('');
  const post = (f, y) => { const x = alongX(f.at); return S(k.slabOf({ x: x - 2.4, y: y - 2.4, w: 4.8, d: 4.8, r: 1 }, 0, 4, P, 3), { tone: 'mid' }) + S(k.slabOf({ x: x - 1.1, y: y - 1.1, w: 2.2, d: 2.2, r: 0.4 }, 4, 70, P, 2), { lit: true }); };
  out.push(block(PIN_FROM - 9), frames.map((f) => post(f, backY - 1)).join(''));
  rows.forEach((row, r) => {
    const y = rowY[r];
    out.push(S(k.slabOf({ x: PIN_FROM - 4, y: y - 5, w: PIN_TO - PIN_FROM + 8, d: 12, r: 1.4 }, 0, PIN_FLOOR, P, 3, 0.6), { tone: 'mid' }));
    out.push(D(range(9).map((i) => k.iso([alongX(i / 8), y + 7, 3.5], P)), { size: 0.45 }));
    row.values.forEach((v, i) => {
      const h = Math.max(0.25, Math.min(1.12, v) * rise), x = PIN_FROM + pitch * i;
      const pin = S(k.slabOf({ x: x + pitch * 0.11, y: y - 2.2, w: pitch * 0.78, d: 5.4, r: 0.7 }, PIN_FLOOR, h, P, 2), { tone: row.lit ? 'hi' : 'mid', lit: row.lit });
      out.push(row.bad?.(i) ? bad(pin) : pin);
    });
    if (row.zero !== undefined) {
      const z = PIN_FLOOR + row.zero * rise;
      out.push(L(k.segment([PIN_FROM - 4, y + 4, z], [PIN_TO + 4, y + 4, z], P), { tone: 'hi', className: 'zero' }), D([k.iso([PIN_FROM - 4, y + 4, z], P), k.iso([PIN_TO + 4, y + 4, z], P)], { size: 1, tone: 'hi' }));
    }
  });
  out.push(block(PIN_TO + 9), knob(P, PIN_TO + 9, frontY - 7, 11, 4, turn));
  for (const f of frames) {
    const x = alongX(f.at);
    out.push(post(f, frontY), S(k.slabOf({ x: x - 1.5, y: backY - 2.6, w: 3, d: frontY - backY + 4.2, r: 0.6 }, 74, 3, P, 2), { lit: true }), D([k.iso([x, backY - 1, 77], P), k.iso([x, frontY, 77], P)], { size: 0.5 }));
  }
  const spots = labels.map((l) => l.row !== undefined
    ? { at: [PIN_FROM - 16, rowY[l.row] + 2, 14], text: l.text, tone: l.tone, align: 'end' }
    : l.frame !== undefined ? { at: [alongX(frames[l.frame].at), backY, 86], text: l.text, tone: l.tone }
    : { at: [alongX(l.along), PIN_BASE.y + PIN_BASE.d + 2, -4], text: l.text, tone: l.tone });
  return wrap(P, label, out, spots);
}

export function samplingFigure(s, words) {
  const r = m.sampling(s), n = 73, span = 12, peak = r.gain, at = (i) => -span + 2 * span * (i + 0.5) / n;
  const all = range(n).map((i) => r.spectrum(at(i)) / peak * 0.72), own = range(n).map((i) => r.ownCopy(at(i)) / peak * 0.72);
  return pinGauge({
    label: words.figure, turn: s.fs / 3, ticks: { step: 224 / 24, every: 4 },
    rows: [{ values: own }, { values: all, lit: true, bad: (i) => Math.abs(at(i)) < 4 && all[i] - own[i] > 1e-3 }],
    frames: [{ at: (span - 4) / (2 * span) }, { at: (span + 4) / (2 * span) }],
    labels: [{ frame: 0, text: '−4 kHz' }, { frame: 1, text: '+4 kHz' }, { along: 0.5, text: '0' }, { along: 0.5 + s.fs / 24, text: s.fs <= 12 ? words.copyAt(s.fs) : '' }].filter((l) => l.text),
  });
}
export function detectionFigure(s, words) {
  const r = m.detection(s), n = 61, lo = s.a2 - 3.4 * r.sigma, hi = s.a1 + 3.4 * r.sigma, z = (i) => lo + (hi - lo) * (i + 0.5) / n;
  const zero = range(n).map((i) => (1 - s.p1) * m.bell(z(i), s.a2, s.variance)), one = range(n).map((i) => s.p1 * m.bell(z(i), s.a1, s.variance));
  const top = Math.max(...zero, ...one, 1e-9) / 0.8, at = Math.min(1, Math.max(0, (r.threshold - lo) / (hi - lo)));
  return pinGauge({
    label: words.figure, turn: r.threshold,
    rows: [{ values: zero.map((v) => v / top), lit: true, bad: (i) => z(i) > r.threshold }, { values: one.map((v) => v / top), lit: true, bad: (i) => z(i) < r.threshold }],
    frames: [{ at }], labels: [{ row: 0, text: words.sentZero }, { row: 1, text: words.sentOne }, { frame: 0, text: words.threshold }],
  });
}
export function pulseFigure(s, words) {
  const n = 57, t = (i) => -3.5 + 7 * (i + 0.5) / n, lift = 0.24, scale = 0.66;
  const row = (shift) => ({ values: range(n).map((i) => lift + scale * m.raisedCosine(t(i) - shift, s.rolloff)), zero: lift });
  const near = (i) => Math.abs(t(i) - s.offset) < 3.6 / n;
  const wrongAt = (shift) => (i) => near(i) && Math.abs(m.raisedCosine(s.offset - shift, s.rolloff)) > 0.01;
  return pinGauge({
    label: words.figure, turn: s.offset * 6, ticks: { step: 8, every: 4 },
    rows: [{ ...row(-1), bad: wrongAt(-1) }, { ...row(1), bad: wrongAt(1) }, { ...row(0), lit: true }],
    frames: [{ at: (3.5 + s.offset) / 7 }],
    labels: [{ row: 0, text: words.before }, { row: 1, text: words.after }, { row: 2, text: words.current }, { frame: 0, text: words.sampleHere }],
  });
}
const noiseDraw = (() => { const rnd = m.randomSource(41); return range(220).map(() => rnd.normal()); })();
export function filterFigure(s, words) {
  const n = 49, p = m.sampledPulse(s.rolloff), size = Math.sqrt(m.PER_SYMBOL / 2 / m.fromDb(s.ebn0));
  const received = range(97 + 96).map((i) => (p[i - 48] ?? 0) + noiseDraw[i] * size);
  const cleaned = range(97).map((i) => { let v = 0; for (let j = 0; j < 97; j++) v += (received[i + j] ?? 0) * p[j]; return v / m.PER_SYMBOL; });
  const lift = 0.36, scale = 0.42, third = s.filter === 'matched' ? cleaned : received.slice(48, 145);
  const pick = (list, g) => range(n).map((i) => Math.max(0.01, lift + g * scale * list[2 * i])), at = (48 + s.offset) / 96;
  const centre = (at * 96) / 2;
  return pinGauge({
    label: words.figure, turn: s.offset / 3, ticks: { step: 224 / 24, every: 4 },
    rows: [{ values: pick(p, 0.8), zero: lift }, { values: pick(received.slice(48, 145), 0.45), zero: lift, bad: () => false },
      { values: pick(third, s.filter === 'matched' ? 1.05 : 0.45), zero: lift, lit: true, bad: (i) => Math.abs(i - centre) <= 0.75 && third[Math.round(2 * centre)] < 0 }],
    frames: [{ at }], labels: [{ row: 0, text: words.sent }, { row: 1, text: words.received }, { row: 2, text: words.output }, { frame: 0, text: words.sampleHere }],
  });
}
export function fadingFigure(s, words) {
  const r = m.fading(s), n = 60, c = (i) => 2 * (i + 0.5) / n, peak = r.errorDensity(0);
  return pinGauge({
    label: words.figure, turn: s.strength,
    rows: [{ values: range(n).map((i) => 0.95 * r.density(c(i))) }, { values: range(n).map((i) => 0.95 * r.errorDensity(c(i)) / peak), lit: true, bad: (i) => c(i) <= s.strength }],
    frames: [{ at: s.strength / 2 }], ticks: { step: 224 / 20, every: 5 },
    labels: [{ row: 0, text: words.howOften }, { row: 1, text: words.errors }, { frame: 0, text: words.now }, { along: 0, text: '0' }, { along: 0.5, text: '1' }, { along: 1, text: '2' }],
  });
}

/* ---------- Constellation table: studs on a plate, fences between decisions ---------- */

const TABLE = { x: -96, y: -96, w: 192, d: 192, r: 9 }, FIELD = 74;
const TABLE_VIEW = k.fitProjection([...k.boxCorners(TABLE, -15, 0), [0, 0, 22]], W, H, { pad: 22, azimuth: 52, elevation: 43 });
const cloud = (() => { const rnd = m.randomSource(77); return range(320).map(() => [rnd.normal(), rnd.normal()]); })();
/** I runs along +x, Q runs away from the reader (-y). */
function table({ label, points, fencesI, fencesQ, reach, sigma, dial, words, decide }) {
  const P = TABLE_VIEW, out = [base(P, TABLE, { ruler: false })], unit = FIELD / reach;
  const spot = (i, q) => [i * unit, -q * unit], inside = ([x, y]) => Math.abs(x) <= FIELD + 6 && Math.abs(y) <= FIELD + 6;
  const top = 5;
  if (dial !== null) {
    out.push(S(k.cylinder(0, 0, 84, 0, 2, P, 72), { tone: 'mid' }), S(k.cylinder(0, 0, 81, 2, top - 2, P, 72, 0.8), { tone: 'mid' }));
    const t = k.radialTicks(0, 0, 79.5, 72, 6, top, [2, 4.2], P, -dial); out.push(L(t.minor, { tone: 'lo' }), L(t.major, { tone: 'mid' }));
    const a = -dial; out.push(L(k.lineOnTop([75 * Math.cos(a), 75 * Math.sin(a)], [81 * Math.cos(a), 81 * Math.sin(a)], top, P), { tone: 'lit', className: 'thick' }));
  } else {
    out.push(S(k.slabOf({ x: -84, y: -84, w: 168, d: 168, r: 4 }, 0, top, P, 5, 0.9), { tone: 'mid' }));
    const lines = range(9).map((i) => -80 + i * 20);
    out.push(L(lines.map((v) => k.lineOnTop([v, -84], [v, 84], top, P) + k.lineOnTop([-84, v], [84, v], top, P)).join(''), { tone: 'faint' }));
  }
  // Received symbols: the same noise every time, so only the settings move them.
  const fine = [], wrong = [];
  cloud.forEach(([a, b], i) => {
    const p = points[(i * 7) % points.length], xy = spot(p.x + a * sigma, p.y + b * sigma);
    if (inside(xy)) (decide(p, p.x + a * sigma, p.y + b * sigma) ? fine : wrong).push(k.iso([...xy, top], P));
  });
  out.push(D(fine, { size: 1.25, tone: 'hi' }), bad(D(wrong, { size: 1.7, tone: 'hi' })));
  const items = [];
  for (const f of fencesI) items.push({ depth: k.depthOf([f * unit, 0, 0], P), svg: S(k.slabOf({ x: f * unit - 0.8, y: -88, w: 1.6, d: 176, r: 0.4 }, top, 5, P, 2), { tone: 'hi' }) });
  for (const f of fencesQ) items.push({ depth: k.depthOf([0, -f * unit, 0], P), svg: S(k.slabOf({ x: -88, y: -f * unit - 0.8, w: 176, d: 1.6, r: 0.4 }, top, 5, P, 2), { tone: 'hi' }) });
  out.push(items.sort((a, b) => a.depth - b.depth).map((i) => i.svg).join(''));
  const r = Math.min(3.6, unit * 0.42);
  [...points].map((p) => ({ p, xy: spot(p.x, p.y) })).filter(({ xy }) => inside(xy)).sort((a, b) => k.depthOf([...a.xy, 0], P) - k.depthOf([...b.xy, 0], P)).forEach(({ p, xy }) => {
    const stud = S(k.cylinder(xy[0], xy[1], r, top, 1.4, P, 20), { tone: 'mid' }) + S(k.cylinder(xy[0], xy[1], r * 0.62, top + 1.4, 9, P, 18), { lit: true });
    out.push(p.correct === false ? bad(stud) : stud);
  });
  // Four fence clamps and a lock knob on the plate.
  for (const [x, y] of [[-91, -91], [91, -91], [-91, 91]]) out.push(S(k.slabOf({ x: x - 3, y: y - 3, w: 6, d: 6, r: 1 }, 0, 3, P, 3), { tone: 'lo' }));
  const names = points.length <= 16 ? points.filter((p) => inside(spot(p.x, p.y))).map((p) => ({ at: [...spot(p.x, p.y), top + 21], text: p.bits, tone: p.correct === false ? 'bad' : undefined })) : [];
  return wrap(P, label, out, [...names, { at: [112, 4, 0], text: words.axisI }, { at: [4, -114, 0], text: words.axisQ }]);
}
export function pskFigure(s, words) {
  const r = m.psk(s), quad = s.scheme === 'qpsk';
  return table({ label: words.figure, points: r.points.map((p) => ({ ...p, correct: quad ? (p.x > 1e-9) === (p.i > 0) && (p.y > 1e-9) === (p.q > 0) : (p.x > 1e-9) === (p.i > 0) })), fencesI: [0], fencesQ: quad ? [0] : [], reach: quad ? 1.75 : 1.6, sigma: r.sigma, dial: s.phase * Math.PI / 180, words,
    decide: (p, x, y) => (x > 0) === (p.i > 0) && (!quad || (y > 0) === (p.q > 0)) });
}
export function qamFigure(s, words) {
  const r = m.qam(s), side = Math.sqrt(s.order), cell = (v) => Math.min(side - 1, Math.max(0, Math.floor((v + side) / 2)));
  return table({ label: words.figure, points: r.points, fencesI: r.fences, fencesQ: r.fences, reach: Math.max(side, r.reach + 1), sigma: r.sigma * s.gain, dial: null, words,
    decide: (p, x, y) => cell(x) === cell(p.x / s.gain) && cell(y) === cell(p.y / s.gain) });
}

/* ---------- Trellis board: posts for states, cords for paths ---------- */

const BOARD = { x: -146, y: -72, w: 292, d: 144, r: 8 };
const BOARD_VIEW = k.fitProjection([...k.boxCorners(BOARD, -15, 0), [-120, -50, 20]], W, H, { pad: 26, azimuth: 68, elevation: 42 });
export function trellisFigure(s, words) {
  const P = BOARD_VIEW, r = m.coding(s), out = [base(P, BOARD, { ruler: false, plate: false })];
  const px = (t) => -104 + t * 33, py = (st) => -50 + st * 24, top = 13;
  for (let st = 0; st < 4; st++) out.push(S(k.slabOf({ x: -112, y: py(st) - 6, w: 247, d: 12, r: 2 }, 0, 3, P, 4, 0.6), { tone: 'mid' }));
  const live = (t, st) => r.result.history[t][st] !== Infinity;
  for (let st = 0; st < 4; st++) for (let t = 0; t <= 7; t++) {
    const on = r.result.states[t] === st;
    if (!live(t, st)) { out.push(L(k.ring(px(t), py(st), 2, 3, P, 14), { tone: 'lo' })); continue; }
    out.push(S(k.cylinder(px(t), py(st), 4.2, 3, 1.6, P, 20), { tone: 'mid' }), S(k.cylinder(px(t), py(st), 2.5, 4.6, top - 4.6, P, 18), { tone: 'mid', lit: on }));
  }
  const cord = (t, a, b) => k.segment([px(t), py(a), top], [px(t + 1), py(b), top], P), all = [], kept = [], truth = [], chosen = [];
  for (let t = 0; t < 7; t++) {
    for (let a = 0; a < 4; a++) if (live(t, a)) for (const bit of [0, 1]) all.push(cord(t, a, bit + 2 * m.STATES[a][0]));
    r.result.steps[t].forEach((a, b) => { if (a !== null) kept.push(cord(t, a, b)); });
    chosen.push(cord(t, r.result.states[t], r.result.states[t + 1]));
    if (r.trueStates[t] !== r.result.states[t] || r.trueStates[t + 1] !== r.result.states[t + 1]) truth.push(cord(t, r.trueStates[t], r.trueStates[t + 1]));
  }
  out.push(L(all.join(''), { tone: 'faint' }), L(kept.join(''), { tone: 'mid', className: 'kept' }), bad(L(truth.join(''), { tone: 'lit', className: 'truth' })), L(chosen.join(''), { tone: 'lit', className: 'winner' }));
  out.push(D(range(8).map((t) => k.iso([px(t), py(r.result.states[t]), top], P)), { size: 2, tone: 'hi' }));
  // Received pairs as tiles on the front rail. A flipped bit stands up.
  out.push(S(k.slabOf({ x: -104, y: 46, w: 239, d: 16, r: 2 }, 0, 3, P, 4, 0.6), { tone: 'mid' }));
  const tags = [];
  r.received.forEach((bit, i) => {
    const x = px(Math.floor(i / 2)) + 10.5 + (i % 2) * 12, tile = S(k.slabOf({ x: x - 5, y: 48.5, w: 10, d: 11, r: 1.4 }, 3, s.errors[i] ? 13 : 2, P, 3, 0.5), { lit: true });
    out.push(s.errors[i] ? bad(tile) : tile); tags.push({ at: [x, 54, s.errors[i] ? 16 : 5], text: String(bit), tone: s.errors[i] ? 'bad tile' : 'tile' });
  });
  return wrap(P, words.figure, out, [...m.STATES.map((st, i) => ({ at: [-124, py(i), 4], text: st.join(''), align: 'end' })), ...tags]);
}

/* ---------- Mast bench: one aerial per copy, feeding a combiner ---------- */

const YARD = { x: -146, y: -70, w: 292, d: 140, r: 8 };
const YARD_VIEW = k.fitProjection([...k.boxCorners(YARD, -15, 0), [-110, -44, 104], [110, -44, 104]], W, H, { pad: 22, azimuth: 63, elevation: 28 });
export function mastFigure(s, words) {
  const P = YARD_VIEW, r = m.diversity(s), out = [base(P, YARD, { ruler: false })], gap = Math.min(52, 212 / s.branches), x0 = -14 - gap * (s.branches - 1) / 2, labels = [];
  const box = { x: -112, y: 22, w: 164, d: 30, r: 3 };
  r.h.forEach((h, i) => {
    const x = x0 + i * gap, y = -46, used = r.weights[i] > 0;
    out.push(S(k.slabOf({ x: x - 11, y: y - 8, w: 22, d: 16, r: 2 }, 0, 6, P, 4, 0.6), { tone: 'mid' }), D(k.corners({ x: x - 11, y: y - 8, w: 22, d: 16 }, 2.6).map(([a, b]) => k.iso([a, b, 6], P)), { size: 0.45 }));
    out.push(S(k.cylinder(x - 4, y, 3.2, 6, 4, P, 20), { tone: 'mid' }), S(k.cylinder(x - 4, y, 1.4, 10, 82, P, 14), { tone: 'mid', crease: 'none' }));
    for (const [z, w] of [[72, 11], [80, 8.5], [88, 6]]) out.push(S(k.slabOf({ x: x - 4 - w, y: y - 0.7, w: 2 * w, d: 1.4, r: 0.4 }, z, 1.4, P, 2), { tone: 'mid' }));
    // Level column: 60 units tall at |h|^2 = 3.
    const level = Math.min(60, r.power[i] * 20), col = S(k.slabOf({ x: x + 3, y: y + 1, w: 6, d: 6, r: 1 }, 6, Math.max(0.6, level), P, 3, 0.4), { lit: true });
    out.push(r.power[i] < 0.3 ? bad(col) : col);
    const route = [[x + 1, y + 8, 0], [x + 1, 6, 0], [-92 + i * 124 / Math.max(1, s.branches - 1 || 1) * (s.branches > 1 ? 1 : 0) + 0, 6, 0]], port = [route[2][0], box.y, 0];
    out.push(k.wireSvg(k.iso(route[0], P), k.iso(port, P), { via: [k.iso(route[1], P), k.iso(route[2], P)].slice(0, 2), tone: used ? 'hi' : 'faint', size: 1.6 }));
    labels.push({ at: [x + 6, y + 4, Math.max(8, level) + 13], text: r.power[i].toFixed(2), tone: r.power[i] < 0.3 ? 'bad' : undefined });
  });
  out.push(S(k.slabOf(box, 0, 14, P, 5, 0.9), { tone: 'mid', inner: L(k.sideSeam(box, 5, P, 5), { tone: 'faint' }) }), L(k.planOutline(k.insetPlan(box, 2.4), 14, P), { tone: 'faint' }));
  const largest = Math.max(...r.weights);
  r.h.forEach((h, i) => { // one slider per copy; its travel is the weight given to that copy
    const x = -92 + (s.branches > 1 ? i * 124 / (s.branches - 1) : 0), slot = { x: x - 1.2, y: box.y + 5, w: 2.4, d: 20, r: 1.2 }, y = box.y + 22 - 14 * (r.weights[i] / largest);
    out.push(L(k.planOutline(slot, 14, P), { tone: 'lo' }), S(k.slabOf({ x: x - 4.5, y: y - 2, w: 9, d: 5, r: 1 }, 14, 3.4, P, 3, 0.5), { tone: 'hi', lit: r.weights[i] > 0 }));
  });
  // Result column.
  const tall = Math.min(64, r.factor * 20), cx = 104, cy = 36;
  out.push(k.wireSvg(k.iso([box.x + box.w, cy, 0], P), k.iso([cx - 12, cy, 0], P), { tone: 'hi', size: 1.6 }));
  out.push(S(k.slabOf({ x: cx - 12, y: cy - 11, w: 24, d: 22, r: 3 }, 0, 8, P, 4, 0.7), { tone: 'mid' }));
  const column = S(k.slabOf({ x: cx - 6, y: cy - 5, w: 12, d: 10, r: 1.6 }, 8, Math.max(0.6, tall), P, 4, 0.6), { lit: true });
  out.push(r.factor < 0.3 ? bad(column) : column);
  labels.push({ at: [cx, cy, Math.max(4, tall) + 18], text: words.total(r.factor), tone: r.factor < 0.3 ? 'bad' : undefined }, { at: [-34, 64, 0], text: words.weights });
  return wrap(P, words.figure, out, labels);
}

/* ---------- Delay rails: the same block arriving over several paths ---------- */

const RAILS = { x: -152, y: -66, w: 304, d: 132, r: 8 };
const RAIL_VIEW = k.fitProjection([...k.boxCorners(RAILS, -15, 0), [-60, -50, 50], [130, -50, 50]], W, H, { pad: 24, azimuth: 66, elevation: 34 });
export function railFigure(s, words) {
  const P = RAIL_VIEW, r = m.ofdm.scene(s), out = [base(P, RAILS, { from: -130, to: 130, step: 5, every: 4 })], g = s.guard / 100;
  const lo = -0.62, hi = 1.06, x = (t) => -132 + 264 * (Math.min(hi, Math.max(lo, t)) - lo) / (hi - lo);
  const y = (i) => -46 + i * 19, windowPost = (t, yy) => S(k.slabOf({ x: x(t) - 2.4, y: yy - 2.4, w: 4.8, d: 4.8, r: 1 }, 0, 4, P, 3), { tone: 'mid' }) + S(k.slabOf({ x: x(t) - 1.1, y: yy - 1.1, w: 2.2, d: 2.2, r: 0.4 }, 4, 40, P, 2), { lit: true });
  out.push(windowPost(0, -58), windowPost(1, -58));
  r.paths.forEach((p, i) => {
    const d = p.d, piece = (a, b, h, style) => (x(b) - x(a) < 0.05 ? '' : S(k.slabOf({ x: x(a) + 0.25, y: y(i) - 5.5, w: x(b) - x(a) - 0.5, d: 11, r: 0.8 }, 4, h, P, 2, 0.4), style));
    out.push(S(k.slabOf({ x: -138, y: y(i) - 3, w: 276, d: 6, r: 1 }, 0, 4, P, 3, 0.4), { tone: 'mid' }));
    const cut = d - g; // where the block before ends on this path
    out.push(piece(lo, Math.min(cut, 0), 8, { tone: 'lo' }), cut > 0 ? bad(piece(0, cut, 8, { lit: true })) : '', piece(cut, d, 11, { tone: 'hi' }), piece(d, hi, 15, { tone: 'hi', lit: true }));
  });
  for (const t of [0, 1]) out.push(windowPost(t, 47), S(k.slabOf({ x: x(t) - 1.5, y: -59.6, w: 3, d: 108.2, r: 0.6 }, 44, 3, P, 2), { lit: true }));
  return wrap(P, words.figure, out, [{ at: [x(0.5), -58, 54], text: words.window }, { at: [x(lo) - 8, y(0), 12], text: words.first, align: 'end' }, { at: [x(lo) - 8, y(4), 12], text: words.last, align: 'end' }]);
}

export const FIGURES = { sampling: samplingFigure, detection: detectionFigure, pulse: pulseFigure, filter: filterFigure, psk: pskFigure, qam: qamFigure, coding: trellisFigure, fading: fadingFigure, diversity: mastFigure, ofdm: railFigure };
