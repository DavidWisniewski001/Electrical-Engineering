// ---------- Physics for the lessons added chapter by chapter. Same rule: pure functions in SI units. ----------
const E_CH = 1.602176634e-19, M_E = 9.1093837e-31, KE = 1 / (4 * Math.PI * EPS0);

const flow = {
  // Plane flow s r + w (k x r), measured with a square frame of side L centred at x (Ex 2.13)
  at: ({ s, w }, x, y) => [s * x - w * y, s * y + w * x],
  // Both sums run round the four edges; nothing here uses the divergence or the curl.
  edges: (q, pick) => { const h = q.L / 2; let t = 0;
    for (const [nx, ny] of [[1, 0], [0, 1], [-1, 0], [0, -1]]) t += quad((e) => { const [a, b] = flow.at(q, q.x + nx * h - ny * e, ny * h + nx * e); return pick === "out" ? a * nx + b * ny : -a * ny + b * nx; }, -h, h, 1);
    return t; },
  flux: (q) => flow.edges(q, "out"), circ: (q) => flow.edges(q, "round"),
  div: (q) => flow.flux(q) / q.L ** 2, curl: (q) => flow.circ(q) / q.L ** 2,
  speed: (q) => Math.hypot(...flow.at(q, q.x, 0)),
};
const dipole = {
  // Charges +q and -q a distance d apart on the x-axis; probe at r, angle o (Ex 3.4)
  V: ({ q, d }, x, y) => KE * q * (1 / Math.hypot(x - d / 2, y) - 1 / Math.hypot(x + d / 2, y)),
  F: ({ q, d }, x, y) => { const a = Math.hypot(x - d / 2, y) ** 3, b = Math.hypot(x + d / 2, y) ** 3; return [KE * q * ((x - d / 2) / a - (x + d / 2) / b), KE * q * (y / a - y / b)]; },
  at: ({ r, o }) => [r * Math.cos(o), r * Math.sin(o)],
  phi: (s) => dipole.V(s, ...dipole.at(s)), E: (s) => Math.hypot(...dipole.F(s, ...dipole.at(s))),
  p: ({ q, d }) => q * d,
  far: (s) => (KE * dipole.p(s) * Math.cos(s.o)) / s.r ** 2,
  farE: (s) => (KE * dipole.p(s) * Math.sqrt(3 * Math.cos(s.o) ** 2 + 1)) / s.r ** 3,
  miss: (s) => Math.abs(dipole.farE(s) / dipole.E(s) - 1) * 100,
};
const magnetron = {
  // Electron leaving the cathode at rest; gap d, voltage V, field B along the plates (Ex 3.10, 3.11)
  E: ({ V, d }) => V / d, w: ({ B }) => (E_CH * B) / M_E,
  rad: (s) => (M_E * magnetron.E(s)) / (E_CH * s.B ** 2),
  top: (s) => 2 * magnetron.rad(s), cut: ({ B, d }) => (E_CH * B * B * d * d) / (2 * M_E), drift: (s) => magnetron.E(s) / s.B,
  at: (s, q) => { const a = magnetron.rad(s); return [a * (q - Math.sin(q)), a * (1 - Math.cos(q))]; },
  hits: (s) => magnetron.top(s) >= s.d,
  end: (s) => (magnetron.hits(s) ? Math.acos(1 - s.d / magnetron.rad(s)) : TAU),
};
const antenna = {
  // Small oscillating dipole p0 cos wt along z, far field (Ex 4.13)
  w: ({ f }) => TAU * f, lambda: ({ f }) => C0 / f,
  E: (s) => (antenna.w(s) ** 2 * s.p * Math.sin(s.o)) / (4 * Math.PI * EPS0 * C0 ** 2 * s.r), B: (s) => antenna.E(s) / C0,
  delay: ({ r }) => r / C0, S: (s) => 0.5 * EPS0 * C0 * antenna.E(s) ** 2,
  P: (s) => quad((o) => antenna.S({ ...s, o }) * TAU * s.r ** 2 * Math.sin(o), 0, Math.PI, 8),
};
const washer = {
  // Radial current through a ring of metal, inner radius a, outer b, thickness h (Ex 5.12)
  R: ({ a, b, h, n }) => (n * Math.log(b / a)) / (TAU * h), V: (s) => s.I * washer.R(s), P: (s) => s.I ** 2 * washer.R(s),
  j: (s, r) => s.I / (TAU * r * s.h), jIn: (s) => washer.j(s, s.a), jOut: (s) => washer.j(s, s.b),
};
const image = {
  // Point charge q a gap g outside an insulated ball of radius a that carries Q (Ex 5.16)
  d: ({ a, g }) => a + g, q1: (s) => (-s.a * s.q) / image.d(s), x1: (s) => s.a ** 2 / image.d(s),
  F: (s) => { const d = image.d(s); return KE * s.q * ((s.Q - image.q1(s)) / d ** 2 + image.q1(s) / (d - image.x1(s)) ** 2); },
  plain: (s) => (KE * s.q * s.Q) / image.d(s) ** 2,
  turn: (s) => { const d = image.d(s), a = s.a; return s.q * ((a * d ** 3) / (d * d - a * a) ** 2 - a / d); },
  sigma: (s, c) => { const d = image.d(s), a = s.a; return (-s.q * (d * d - a * a)) / (4 * Math.PI * a * (a * a + d * d - 2 * a * d * c) ** 1.5) + (s.Q - image.q1(s)) / (4 * Math.PI * a * a); },
};
const box = {
  // Cube with end walls held at P and M, four sides grounded; series with n terms each way (Ex 5.25). Lengths in units of the side.
  wall: (x, y, z, n) => { let t = 0; for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { const m = 2 * i + 1, k = 2 * j + 1, g = Math.PI * Math.hypot(m, k), u = x + 0.5;
    t += (((i + j) % 2 ? -1 : 1) * 16) / (Math.PI ** 2 * m * k) * Math.cos(m * Math.PI * y) * Math.cos(k * Math.PI * z) * Math.exp(g * (u - 1)) * (1 - Math.exp(-2 * g * u)) / (1 - Math.exp(-2 * g)); } return t; },
  phi: (s, x, y = 0, z = 0, n = Math.round(s.n)) => s.P * box.wall(x, y, z, n) + s.M * box.wall(-x, y, z, n),
  probe: (s) => box.phi(s, s.x), exact: (s) => box.phi(s, s.x, 0, 0, 40), mid: (s) => box.phi(s, 0, 0, 0, 40),
  err: (s) => box.probe(s) - box.exact(s), grad: (s) => (box.phi(s, s.x - 0.002, 0, 0, 40) - box.phi(s, s.x + 0.002, 0, 0, 40)) / 0.004 / box.side, side: 0.2,
};
const slab = {
  // Plates l by w, gap d, charged to V with the slab fully in, then disconnected; x is the length still inside (Ex 6.12)
  l: 0.2, w: 0.1, C: ({ k, d, x }) => (EPS0 * slab.w * (slab.l + (k - 1) * x)) / d,
  Q: (s) => slab.C({ ...s, x: slab.l }) * s.V, U: (s) => slab.Q(s) / slab.C(s), W: (s) => slab.Q(s) ** 2 / (2 * slab.C(s)),
  F: (s) => (slab.U(s) ** 2 * EPS0 * (s.k - 1) * slab.w) / (2 * s.d), field: (s) => slab.U(s) / s.d,
};
const shield = {
  // Spherical shell, inner radius a, wall t, permeability m, in a uniform field H (Ex 6.18)
  b: ({ a, t }) => a + t, D: (s) => (2 * s.m + 1) * (s.m + 2) - 2 * (s.a / shield.b(s)) ** 3 * (s.m - 1) ** 2,
  in: (s) => (9 * s.m * s.H) / shield.D(s), factor: (s) => s.H / shield.in(s),
  alpha: (s) => { const b = shield.b(s); return ((2 * s.m + 1) * (s.m - 1) * (b ** 3 - s.a ** 3) * s.H) / shield.D(s); },
  wall: (s) => { const b = shield.b(s); return (b * b * (s.H + (2 * shield.alpha(s)) / b ** 3) - s.a ** 2 * shield.in(s)) / (b * b - s.a ** 2); },
  field: (s, x, y) => { const r = Math.hypot(x, y), c = x / r, n = y / r, b = shield.b(s); let br, bt;
    if (r < s.a) return [shield.in(s), 0];
    if (r > b) { const q = shield.alpha(s) / r ** 3; br = (s.H + 2 * q) * c; bt = (-s.H + q) * n; }
    else { const B = shield.in(s), g = (-B + B / s.m) / 3, be = -B - g, q = g * (s.a / r) ** 3; br = -s.m * (be - 2 * q) * c; bt = s.m * (be + q) * n; }
    return [br * c - bt * n, br * n + bt * c]; },
};
const circuit = {
  // Battery V switched onto R, L and C in series at t = 0 (Ex 7.7). Time is given as w0 t.
  w0: ({ L, C }) => 1 / Math.sqrt(L * C), v: ({ R, L }) => R / (2 * L), z: (s) => circuit.v(s) / circuit.w0(s),
  i: (s, u) => { const z = circuit.z(s), k = s.V / (circuit.w0(s) * s.L), g = Math.sqrt(Math.abs(1 - z * z));
    if (g < 1e-4) return k * u * Math.exp(-u);
    return z < 1 ? (k * Math.exp(-z * u) * Math.sin(g * u)) / g : (k * (Math.exp(-(z - g) * u) - Math.exp(-(z + g) * u))) / (2 * g); },
  uPk: (s) => { const z = circuit.z(s), g = Math.sqrt(Math.abs(1 - z * z)); return g < 1e-4 ? 1 : z < 1 ? Math.atan2(g, z) / g : Math.log((z + g) / (z - g)) / (2 * g); },
  iPk: (s) => circuit.i(s, circuit.uPk(s)), tPk: (s) => circuit.uPk(s) / circuit.w0(s),
  ring: (s) => (circuit.z(s) < 1 ? (circuit.w0(s) * Math.sqrt(1 - circuit.z(s) ** 2)) / TAU : 0), f0: (s) => circuit.w0(s) / TAU,
  // Resistance that just stops the ringing
  crit: ({ L, C }) => 2 * Math.sqrt(L / C),
};
const joint = {
  // Three cables of impedance Z meet through three resistors R; a pulse V comes in on one (Ex 7.15)
  Zin: ({ Z, R }) => R + (R + Z) / 2, G: (s) => (joint.Zin(s) - s.Z) / (joint.Zin(s) + s.Z),
  back: (s) => joint.G(s) * s.V, node: (s) => ((1 + joint.G(s)) * s.V * ((s.R + s.Z) / 2)) / joint.Zin(s), out: (s) => (joint.node(s) * s.Z) / (s.R + s.Z),
  pBack: (s) => 100 * joint.G(s) ** 2, pOut: (s) => (200 * joint.out(s) ** 2) / s.V ** 2,
  // Heat worked out from the current in each resistor
  pLost: (s) => { const i1 = ((1 - joint.G(s)) * s.V) / s.Z, i2 = joint.out(s) / s.Z; return (100 * s.R * (i1 ** 2 + 2 * i2 ** 2)) / (s.V ** 2 / s.Z); },
};
const cable = {
  // Coaxial cable, inner radius a, outer b, voltage V and current I (Ex 8.2)
  E: (s, r) => s.V / (r * Math.log(s.b / s.a)), B: (s, r) => (MU0 * s.I) / (TAU * r), S: (s, r) => (cable.E(s, r) * cable.B(s, r)) / MU0,
  Ea: (s) => cable.E(s, s.a), Ba: (s) => cable.B(s, s.a), Sa: (s) => cable.S(s, s.a),
  P: (s) => quad((r) => cable.S(s, r) * TAU * r, s.a, s.b, 40),
  pull: (s) => (EPS0 * cable.Ea(s) ** 2) / 2, push: (s) => cable.Ba(s) ** 2 / (2 * MU0),
};
const lifter = {
  // U-shaped core of length l, pole separation d, area A, permeability m, N turns; bar held a gap g away (Ex 8.9)
  l: 0.3, d: 0.1, B: (s) => (MU0 * s.N * s.I) / ((lifter.l + lifter.d) / s.m + 2 * s.g), F: (s) => (s.A * lifter.B(s) ** 2) / MU0, kg: (s) => lifter.F(s) / 9.80665,
  gapShare: (s) => (100 * 2 * s.g) / ((lifter.l + lifter.d) / s.m + 2 * s.g),
  // Energy held in the iron and the gaps, and the force again as its slope with the flux held fixed
  W: (s, B = lifter.B(s)) => ((B * B * s.A) / (2 * MU0)) * ((lifter.l + lifter.d) / s.m + 2 * s.g),
};
const glass = {
  // Ray from index n to index m at angle o to the normal (Ex 9.9)
  sin: (s) => (s.n / s.m) * Math.sin(s.o), full: (s) => glass.sin(s) >= 1, t: (s) => (glass.full(s) ? Math.PI / 2 : Math.asin(glass.sin(s))),
  // Rs: electric field along the surface. Rp: magnetic field along the surface.
  Rs: (s) => { if (glass.full(s)) return 100; const a = s.n * Math.cos(s.o), b = s.m * Math.cos(glass.t(s)); return 100 * ((a - b) / (a + b)) ** 2; },
  Rp: (s) => { if (glass.full(s)) return 100; const a = s.m * Math.cos(s.o), b = s.n * Math.cos(glass.t(s)); return 100 * ((a - b) / (a + b)) ** 2; },
  brew: ({ n, m }) => Math.atan(m / n), crit: ({ n, m }) => (n > m ? Math.asin(m / n) : NaN),
};
const skin = {
  // Wave entering a good conductor: conductivity c, permeability m, depth z (Ex 9.10)
  d: ({ f, c, m }) => Math.sqrt(2 / (TAU * f * MU0 * m * c)), left: (s) => 100 * Math.exp(-s.z / skin.d(s)), lag: (s) => ((s.z / skin.d(s)) * 180) / Math.PI,
  ratio: ({ f, c }) => c / (EPS0 * TAU * f), lambda: (s) => TAU * skin.d(s), share: (s) => 100 * (1 - Math.exp((-2 * s.z) / skin.d(s))),
  at: (s, z, q) => Math.exp(-z / skin.d(s)) * Math.cos(z / skin.d(s) - q),
};
const guide = {
  // Rectangular pipe a by b, mode TE(m,0), wall-to-wall field peak 1 kV/m (Ex 9.12)
  E0: 1000, fc: ({ a, m }) => (Math.round(m) * C0) / (2 * a), open: (s) => s.f > guide.fc(s),
  k: (s) => (TAU / C0) * Math.sqrt(Math.abs(s.f ** 2 - guide.fc(s) ** 2)), lambda: (s) => (guide.open(s) ? TAU / guide.k(s) : Infinity),
  vp: (s) => (guide.open(s) ? (TAU * s.f) / guide.k(s) : Infinity), decay: (s) => (guide.open(s) ? Infinity : 1 / guide.k(s)),
  P: (s) => (guide.open(s) ? (guide.E0 ** 2 * s.a * s.b * guide.k(s)) / (4 * TAU * s.f * MU0) : 0), W: (s) => (EPS0 * guide.E0 ** 2 * s.a * s.b) / 4,
  vg: (s) => (guide.open(s) ? guide.P(s) / guide.W(s) : 0),
};
const speeds = {
  // Speeds as fractions of c along one line (Ex 10.2)
  add: ({ u, v }) => (u + v) / (1 + u * v), plain: ({ u, v }) => u + v, gamma: (b) => 1 / Math.sqrt(1 - b * b),
  g: (s) => speeds.gamma(speeds.add(s)), rod: (s) => 1 / speeds.g(s), rap: (s) => Math.atanh(s.u) + Math.atanh(s.v),
};
const mover = {
  // Field of a charge q at steady speed b c, at distance r and angle o from its path (Ex 10.5 with a charge at rest)
  rest: (s) => (KE * s.q) / s.r ** 2, shape: (b, o) => (1 - b * b) / (1 - (b * Math.sin(o)) ** 2) ** 1.5,
  E: (s) => mover.rest(s) * mover.shape(s.b, s.o), B: (s) => (s.b * mover.E(s) * Math.sin(s.o)) / C0,
  side: (s) => mover.shape(s.b, Math.PI / 2), ahead: (s) => mover.shape(s.b, 0),
  flux: (s) => quad((o) => mover.E({ ...s, o }) * TAU * s.r ** 2 * Math.sin(o), 0, Math.PI, 60),
};
const beam = {
  // Charge e swinging along a line, amplitude a, top speed b c; power per solid angle averaged over a swing (Ex 10.11)
  k: ({ a }) => (E_CH ** 2 * C0) / (128 * Math.PI ** 2 * EPS0 * a * a),
  shape: (b, o) => { const c = (b * Math.cos(o)) ** 2; return (b ** 4 * (4 + c) * Math.sin(o) ** 2) / (1 - c) ** 3.5; },
  D: (s) => beam.k(s) * beam.shape(s.b, s.o), P: (s) => quad((o) => beam.k(s) * beam.shape(s.b, o) * TAU * Math.sin(o), 0, Math.PI, 40),
  best: (s) => { let m = 0, at = 0; for (let i = 1; i <= 900; i++) { const o = (Math.PI / 2) * (i / 900), y = beam.shape(s.b, o); if (y > m * (1 + 1e-9)) { m = y; at = o; } } return at; },
  f: (s) => (s.b * C0) / (TAU * s.a), peak: (s) => beam.shape(s.b, beam.best(s)),
};
