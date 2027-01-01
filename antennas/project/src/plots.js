// The line plots: which curve each problem shows, and one small SVG chart to draw it.
const solveWith = (p, i, o) => p.solve({ ...i, ...o });
const sweep = (a, b, count, log) => Array.from({ length: count + 1 }, (_, j) => log ? a * (b / a) ** (j / count) : a + (b - a) * j / count);
const PLOTS = {
  mismatch: { x: [0, 1], n: 160, at: i => i.len, y: (p, i) => [x => solveWith(p, i, { len: x }).rin, x => solveWith(p, i, { len: x }).xin] },
  stub: { x: [900, 1100], n: 160, at: i => i.f, fixed: [1, 10], y: (p, i, s) => [x => solveWith(p, i, { f: x }).vswr, x => solveWith(p, s, { f: x }).vswr] },
  farfield: { x: [1, 300], n: 240, log: true, at: i => i.l, fixed: [-30, 0], y: (p, i) => [x => solveWith(p, i, { l: x }).err] },
  gain: { x: [1, 10], n: 90, at: i => i.vswr, zero: true, y: (p, i, s) => [x => solveWith(p, i, { vswr: x }).radiated, x => solveWith(p, s, { vswr: x }).radiated] },
  dish: { x: [4, 30], n: 60, at: i => i.f, y: (p, i) => { const b = solveWith(p, i, { f: 12 }), g = k => x => solveWith(p, i, { f: x })[k] - b[k]; return [g('DdBi'), x => -g('loss')(x), g('prDbm')]; } },
  wire: { x: [50, 1000], n: 90, log: true, at: i => i.f, fixed: [0, 100], y: (p, i) => ['dipole', 'loop'].map(type => x => solveWith(p, i, { type, f: x }).eff * 100) },
  balun: { x: [250, 650], n: 400, at: i => i.f, fixed: [-60, 0], y: (p, i) => [x => solveWith(p, i, { f: x }).leakDb, x => solveWith(p, i, { fit: 'none', f: x }).leakDb] },
  horn: { x: [13, 23], n: 50, at: i => i.gain, zero: true, y: (p, i) => [x => solveWith(p, i, { method: 'solve', gain: x }).RH] },
  patch: { x: [0.4, 3.2], n: 40, at: i => i.d, zero: true, y: (p, i, s) => [x => solveWith(p, i, { d: x }).band * 100, x => solveWith(p, s, { d: x }).band * 100] },
  array: { x: [-90, 90], n: 720, at: (i, o) => o.visible ? o.beam : null, fixed: [-40, 0], ticks: [-90, -60, -30, 0, 30, 60, 90], y: (p, i) => [x => 20 * Math.log10(Math.max(arrayFactor(i.N, i.d, i.phi, x), 0.01))] },
};
const niceStep = span => { const e = 10 ** Math.floor(Math.log10(span)), m = span / e; return (m > 5 ? 2 : m > 2 ? 1 : m > 1 ? 0.5 : 0.2) * e; };

function drawPlot(p, i, o, start, words) {
  const c = PLOTS[p.id], W = 460, H = 250, L = 52, R = 24, T = 14, B = 44, [a, b] = c.x, xs = sweep(a, b, c.n, c.log);
  const curves = c.y(p, i, start), data = curves.map(f => xs.map(x => f(x)));
  let lo, hi; if (c.fixed) [lo, hi] = c.fixed; else { const all = data.flat(); lo = Math.min(...all, c.zero ? 0 : Infinity); hi = Math.max(...all); if (hi - lo < 1e-6) hi = lo + 1; }
  const step = niceStep(hi - lo); if (!c.fixed) { lo = Math.floor(lo / step + 1e-9) * step; hi = Math.ceil(hi / step - 1e-9) * step; }
  const X = x => L + (W - L - R) * (c.log ? Math.log(x / a) / Math.log(b / a) : (x - a) / (b - a)), Y = y => T + (H - T - B) * (hi - Math.min(hi, Math.max(lo, y))) / (hi - lo);
  const num = v => String(+v.toPrecision(4)).replace('-', '−');
  let s = '';
  for (let y = Math.ceil(lo / step - 1e-9) * step; y <= hi + step * 1e-6; y += step) s += `<path class="grid" d="M${L} ${Y(y).toFixed(1)}H${W - R}"/><text x="${L - 7}" y="${(Y(y) + 4).toFixed(1)}" text-anchor="end">${num(Math.abs(y) < step * 1e-6 ? 0 : y)}</text>`;
  const xst = niceStep(b - a), ticks = c.ticks || (c.log ? [1, 2, 5, 10, 20, 50, 100, 200, 500, 1000].filter(v => v >= a && v <= b) : Array.from({ length: Math.floor((b - a) / xst) + 2 }, (_, j) => Math.ceil(a / xst - 1e-9) * xst + j * xst).filter(v => v <= b + 1e-9));
  for (const x of ticks) s += `<path class="tick" d="M${X(x).toFixed(1)} ${H - B}v4"/><text x="${X(x).toFixed(1)}" y="${H - B + 17}" text-anchor="middle">${num(x)}</text>`;
  s += `<path class="axis" d="M${L} ${H - B}H${W - R}"/><text x="${(L + W - R) / 2}" y="${H - 6}" text-anchor="middle">${words.x}</text><text transform="translate(12 ${(T + H - B) / 2}) rotate(-90)" text-anchor="middle">${words.y}</text>`;
  data.map((ys, j) => [ys, j]).reverse().forEach(([ys, j]) => { s += `<path class="curve c${j}" d="${ys.map((y, q) => `${q ? 'L' : 'M'}${X(xs[q]).toFixed(1)} ${Y(y).toFixed(1)}`).join('')}"/>`; });
  const at = c.at(i, o);
  if (at !== null) {
    const x = X(Math.min(b, Math.max(a, at))), only = p.id === 'wire' ? (i.type === 'loop' ? 1 : 0) : words.ghost ? 0 : -1;
    s += `<path class="now" d="M${x.toFixed(1)} ${T}V${H - B}"/>`;
    curves.forEach((f, j) => { if (only < 0 || j === only) s += `<circle class="dot c${j}" cx="${x.toFixed(1)}" cy="${Y(p.id === 'horn' ? o.RH : f(at)).toFixed(1)}" r="4"/>`; });
  }
  return `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${words.title}">${s}</svg>`;
}
