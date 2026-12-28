// ---------- Physics. Pure functions in SI units; every drawing, dial and number reads from here. ----------
const EPS0 = 8.8541878128e-12, MU0 = 1.25663706212e-6, C0 = 299792458, TAU = Math.PI * 2, G0 = 9.8, NM = 1852, CU = 5.8e7;

const boat = {   // Ex 1.3: vectors for a boat, a walker and their sum. East is +x, south is +y.
  hull: ({ b, h }) => [b * Math.cos(h), b * Math.sin(h)],
  walk: ({ w, h, a }) => { const f = [Math.cos(h), Math.sin(h)], r = [-Math.sin(h), Math.cos(h)]; return [0, 1].map((i) => w * (Math.cos(a) * f[i] + Math.sin(a) * r[i])); },
  sum: (s) => { const p = boat.hull(s), q = boat.walk(s); return [p[0] + q[0], p[1] + q[1]]; },
  speed: (s) => Math.hypot(...boat.sum(s)),
  dir: (s) => { const [e, so] = boat.sum(s); return Math.atan2(so, e); },   // measured from east toward south
  east: (s) => boat.sum(s)[0], south: (s) => boat.sum(s)[1],
  along: (s) => boat.walk(s)[0] * Math.cos(s.h) + boat.walk(s)[1] * Math.sin(s.h),
};
const point = {   // Ex 2.1: one point and one vector, three coordinate systems. A = y ax + (x + z) ay
  rho: ({ x, y }) => Math.hypot(x, y), r: ({ x, y, z }) => Math.hypot(x, y, z),
  phi: ({ x, y }) => { const a = Math.atan2(y, x); return a < -1e-12 ? a + TAU : Math.max(0, a); },
  th: ({ x, y, z }) => Math.atan2(Math.hypot(x, y), z),
  A: ({ x, y, z }) => [y, x + z],
  Arho: (s) => { const [p, q] = point.A(s), f = point.phi(s); return p * Math.cos(f) + q * Math.sin(f); },
  Aphi: (s) => { const [p, q] = point.A(s), f = point.phi(s); return -p * Math.sin(f) + q * Math.cos(f); },
  Ar: (s) => point.Arho(s) * Math.sin(point.th(s)), Ath: (s) => point.Arho(s) * Math.cos(point.th(s)),
  size: (s) => Math.hypot(...point.A(s)),
};
const tank = {   // Ex 3.7: G = 10 exp(-k z) (rho a_rho + a_z) through a closed cylinder
  fade: ({ h, k }) => (Math.abs(k * h) < 1e-9 ? h : (1 - Math.exp(-k * h)) / k),
  top: ({ R, h, k }) => 10 * Math.exp(-k * h) * Math.PI * R * R,
  bottom: ({ R }) => -10 * Math.PI * R * R,
  side: (s) => 20 * Math.PI * s.R ** 2 * tank.fade(s),
  net: (s) => { const v = tank.top(s) + tank.bottom(s) + tank.side(s); return Math.abs(v) < 1e-9 ? 0 : v; },
  inside: (s) => 10 * (2 - s.k) * Math.PI * s.R ** 2 * tank.fade(s),
};
const sorter = {   // Ex 4.3: charged grains falling through a sideways field
  time: ({ h }) => Math.sqrt((2 * h) / G0), pull: ({ E, q }) => E * q,
  shift: (s) => 0.5 * sorter.pull(s) * sorter.time(s) ** 2, gap: (s) => 2 * sorter.shift(s),
  angle: (s) => Math.atan(sorter.pull(s) / G0), speed: (s) => Math.hypot(G0, sorter.pull(s)) * sorter.time(s),
};
const graaff = {   // Ex 5.2 and Practice 5.2. Dome radius 0.3 m, spark limit 3 MV/m in air
  a: 0.3, I: ({ p, u, w }) => p * u * w, Q: (s) => graaff.I(s) * s.t,
  C: 4 * Math.PI * EPS0 * 0.3, V: (s) => graaff.I(s) * s.R,
  now: (s) => graaff.V(s) * -Math.expm1(-s.t / (s.R * graaff.C)), limit: 3e6 * 0.3,
};
const pump = {   // Ex 6.1: uniform charge between two electrodes. Oil: er 2.2, 870 kg/m3
  e: 2.2 * EPS0, dens: 870,
  P: ({ p, V }) => p * V, head: (s) => pump.P(s) / (pump.dens * G0),
  E: ({ p, V, d }, z) => V / d + (p / pump.e) * (z - d / 2),
  V: ({ p, V, d }, z) => V * (1 - z / d) + (p / (2 * pump.e)) * z * (d - z),
  most: ({ V, d }) => (2 * pump.e * V) / (d * d), left: (s) => pump.E(s, 0), right: (s) => pump.E(s, s.d),
};
const coil = {   // Ex 7.4: field on the axis of a solenoid; z is measured from its left end
  ideal: ({ N, I, l }) => (N * I) / l,
  H: (s, z = s.z) => (coil.ideal(s) / 2) * (z / Math.hypot(s.a, z) + (s.l - z) / Math.hypot(s.a, s.l - z)),
  mid: (s) => coil.H(s, s.l / 2), end: (s) => coil.H(s, 0), B: (s) => MU0 * coil.H(s), share: (s) => (100 * coil.H(s)) / coil.ideal(s),
};
const core = {   // Ex 8.15: three-legged core, 10 cm between leg centers, coil and gap on the middle leg
  rel: (len, mu, A) => len / (MU0 * mu * A),
  gapR: (s) => core.rel(s.g, 1, s.A), sideR: (s) => core.rel(0.3, s.m, s.A), midR: (s) => core.rel(0.1 - s.g, s.m, s.A),
  R: (s) => core.gapR(s) + core.midR(s) + core.sideR(s) / 2,
  flux: (s) => (400 * s.I) / core.R(s), B: (s) => core.flux(s) / s.A, side: (s) => core.B(s) / 2,
  share: (s) => (100 * core.gapR(s)) / core.R(s), need: (s) => (1.5 * s.A * core.R(s)) / 400,
};
const rails = {   // Ex 9.1: bar on two rails in B0 cos(wt)
  area: ({ l, y }) => l * y, flux: (s) => s.B * rails.area(s),
  still: (s) => s.w * rails.flux(s), move: ({ B, l, u }) => B * l * u, peak: (s) => Math.hypot(rails.still(s), rails.move(s)),
  at: (s, q) => rails.still(s) * Math.sin(q) - rails.move(s) * Math.cos(q), share: (s) => (rails.peak(s) ? (100 * rails.move(s) ** 2) / rails.peak(s) ** 2 : 0),
};
const cx = { mul: ([a, b], [c, d]) => [a * c - b * d, a * d + b * c], div: ([a, b], [c, d]) => { const m = c * c + d * d; return [(a * c + b * d) / m, (b * c - a * d) / m]; }, add: ([a, b], [c, d]) => [a + c, b + d] };
const coax = {   // Ex 10.6: resistance of a copper coaxial cable
  d: ({ f }) => 1 / Math.sqrt(Math.PI * f * MU0 * CU), Rs: (s) => 1 / (CU * coax.d(s)),
  dcIn: ({ a, L }) => L / (CU * Math.PI * a * a), dcOut: ({ b, t, L }) => L / (CU * Math.PI * (t * t + 2 * b * t)), dc: (s) => coax.dcIn(s) + coax.dcOut(s),
  bessel: (x) => {   // I0/I1 of a complex number
    if (Math.hypot(...x) > 40) return cx.add([1, 0], cx.add(cx.div([0.5, 0], x), cx.div([0.375, 0], cx.mul(x, x))));
    let r = cx.div([160, 0], x); for (let n = 79; n >= 1; n--) r = cx.add(cx.div([2 * n, 0], x), cx.div([1, 0], r)); return r;
  },
  acIn: (s) => { const d = coax.d(s), k = [1 / d, 1 / d], z = cx.mul(k, coax.bessel([s.a / d, s.a / d])); return (z[0] * s.L) / (CU * TAU * s.a); },
  acOut: (s) => { const d = coax.d(s), q = s.t / d, den = Math.cosh(Math.min(2 * q, 600)) - Math.cos(2 * q), re = (Math.sinh(Math.min(2 * q, 600)) + Math.sin(2 * q)) / den / d; return (re * s.L) / (CU * TAU * (s.b + (s.t / 2) * Math.exp(-q * q))); },
  ac: (s) => coax.acIn(s) + coax.acOut(s), ratio: (s) => coax.ac(s) / coax.dc(s),
  thin: (s) => (coax.Rs(s) * s.L) / TAU * (1 / s.a + 1 / s.b),   // the book's high-frequency formula
};
const slot = {   // Ex 11.6: slotted line, x is the distance from the load
  G: ({ R, X, Z }) => cx.div([R - Z, X], [R + Z, X]), size: (s) => Math.hypot(...slot.G(s)), ang: (s) => { const g = slot.G(s); return Math.atan2(g[1], g[0]); },
  swr: (s) => (1 + slot.size(s)) / (1 - slot.size(s)), lam: ({ f }) => C0 / f,
  min: (s) => { const l = slot.lam(s) / 2, x = ((slot.ang(s) + Math.PI) / TAU) * l; return ((x % l) + l) % l; },
  at: (s, x) => { const q = slot.ang(s) - (2 * TAU * x) / slot.lam(s), m = slot.size(s); return [m * Math.cos(q), m * Math.sin(q)]; },
  V: (s, x = s.x) => { const g = slot.at(s, x); return Math.hypot(1 + g[0], g[1]); },
  Zin: (s, x = s.x) => { const g = slot.at(s, x); return cx.mul([s.Z, 0], cx.div([1 + g[0], g[1]], [1 - g[0], -g[1]])); },
  back: (s) => 100 * slot.size(s) ** 2,
  load: (swr, l, lam, Z) => { const t = Math.tan((TAU * l) / lam); return cx.mul([Z, 0], cx.div([1, -swr * t], [swr, -t])); },   // what the instrument reports
};
const bounce = {   // Ex 11.8: a step sent down a line, bouncing between two mismatches. Signal speed 1e8 m/s
  gG: ({ Rg, Z }) => (Rg - Z) / (Rg + Z), gL: ({ RL, Z }) => (RL - Z) / (RL + Z), first: ({ V, Rg, Z }) => (V * Z) / (Z + Rg), final: ({ V, Rg, RL }) => (V * RL) / (RL + Rg), T: ({ L }) => L / 1e8,
  at: (s, x, t) => {   // x from 0 to 1 along the line, t in transit times
    let v = bounce.first(s), sum = 0; const a = bounce.gG(s), b = bounce.gL(s);
    for (let n = 0; n < 40 && n <= t; n++) { const front = t - n; if (front >= (n % 2 ? 1 - x : x)) sum += v; v *= n % 2 ? a : b; }
    return sum;
  },
  load: (s, t) => bounce.at(s, 1, t), source: (s, t) => bounce.at(s, 0, t),
  peak: (s) => { let m = 0; for (let k = 0; k < 40; k++) m = Math.max(m, bounce.load(s, k + 0.5)); return m; },
  settle: (s) => { const f = bounce.final(s); let last = 0; for (let k = 0; k < 40; k++) if (Math.abs(bounce.load(s, k + 0.5) - f) > 0.05 * f) last = k + 1; return last; },
};
const cavity = {   // Ex 12.8: box resonator with copper walls
  f: ({ a, b, c, e }, m, n, p) => (C0 / (2 * Math.sqrt(e))) * Math.hypot(m / a, n / b, p / c),
  modes: (s) => { const out = []; for (let m = 0; m < 9; m++) for (let n = 0; n < 9; n++) for (let p = 0; p < 12; p++) { if ((m > 0) + (n > 0) + (p > 0) < 2) continue; out.push([cavity.f(s, m, n, p), `${m && n && p ? "TE, TM" : p === 0 ? "TM" : "TE"} ${m}${n}${p}`]); } return out.sort((x, y) => x[0] - y[0]); },
  nth: (s, i) => cavity.modes(s)[i][0], name: (s, i) => cavity.modes(s)[i][1],
  d: (s) => 1 / Math.sqrt(Math.PI * cavity.f(s, 1, 0, 1) * MU0 * CU),
  Q: (s) => { const { a, b, c } = s; return ((a * a + c * c) * a * b * c) / (cavity.d(s) * (2 * b * (a ** 3 + c ** 3) + a * c * (a * a + c * c))); },
  band: (s) => cavity.f(s, 1, 0, 1) / cavity.Q(s),
};
const array = {   // Ex 13.6: N dipoles in a row, spacing d in wavelengths, phase step p
  psi: ({ d, p }, o) => TAU * d * Math.cos(o) + p,
  group: (s, o) => { const x = array.psi(s, o) / 2, n = Math.round(s.N), den = Math.sin(x); return Math.abs(den) < 1e-9 ? 1 : Math.abs(Math.sin(n * x) / (n * den)); },
  unit: (o) => Math.abs(Math.cos(o)), all: (s, o) => array.unit(o) * array.group(s, o),
  best: (s, f = array.all) => { let top = -1, at = 0; for (let i = 0; i <= 720; i++) { const o = (Math.PI * i) / 720, v = f(s, o); if (v > top + 1e-9) { top = v; at = o; } } return at; },
  front: (s) => array.all(s, 0), back: (s) => array.all(s, Math.PI),
};
const radar = {   // Ex 13.10: r in nautical miles
  lam: ({ f }) => C0 / f, G: (s) => (4 * Math.PI * s.A) / radar.lam(s) ** 2, m: ({ r }) => r * NM,
  S: (s, r = s.r) => (radar.G(s) * s.P) / (4 * Math.PI * (r * NM) ** 2),
  Pr: (s, r = s.r) => (radar.S(s, r) * s.o * s.A) / (4 * Math.PI * (r * NM) ** 2), wait: (s) => (2 * radar.m(s)) / C0,
  far: (s) => s.r * (radar.Pr(s) / 1e-14) ** 0.25,   // nautical miles at which the echo is 0.01 pW
};
const mesh = {   // Ex 14.3: finite differences on an L-shaped region, 0.5 m squares
  at: [[1, 1], [1, 2], [2, 1], [2, 2], [3, 1], [3, 2], [3, 3], [3, 4]],
  edge: (s, x, y) => (y === 0 ? (x === 4 ? (s.T + s.R) / 2 : x === 0 ? (s.T + s.O) / 2 : s.T) : x === 4 ? (y === 5 ? (s.R + s.O) / 2 : s.R) : s.O),
  run: (s, n) => {
    const v = {}, id = mesh.at.map((p) => p.join()); id.forEach((k) => (v[k] = 0));
    const get = (x, y) => { const k = x + "," + y; return k in v ? v[k] : mesh.edge(s, x, y); };
    for (let i = 0; i < n; i++) for (const [x, y] of mesh.at) v[x + "," + y] = (get(x - 1, y) + get(x + 1, y) + get(x, y - 1) + get(x, y + 1)) / 4;
    return id.map((k) => v[k]);
  },
  V: (s, i) => mesh.run(s, Math.round(s.n))[i], end: (s, i) => mesh.run(s, 200)[i],
  err: (s, n = Math.round(s.n)) => { const a = mesh.run(s, n), b = mesh.run(s, 200); return Math.max(...a.map((v, i) => Math.abs(v - b[i]))); },
};
