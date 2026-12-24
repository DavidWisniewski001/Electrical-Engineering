// ---------- Physics. Pure functions in SI units; every drawing, dial and number reads from here. ----------
const EPS0 = 8.8541878128e-12, MU0 = 1.25663706212e-6, C0 = 299792458, TAU = Math.PI * 2;

const gauss = {
  // Uniform ball of charge Q, radius a (Ex 3.1)
  enclosed: ({ Q, a, r }) => (r >= a ? Q : Q * (r / a) ** 3),
  E: (s) => gauss.enclosed(s) / (4 * Math.PI * EPS0 * s.r ** 2),
  flux: (s) => gauss.E(s) * 4 * Math.PI * s.r ** 2,
  V: ({ Q, a, r }) => (r >= a ? Q / (4 * Math.PI * EPS0 * r) : (Q * (3 * a * a - r * r)) / (8 * Math.PI * EPS0 * a ** 3)),
};

const loopSteps = 72, loopCos = Array.from({ length: loopSteps }, (_, i) => Math.cos((TAU * (i + 0.5)) / loopSteps));
// Field of one circular loop at axial distance x and radius p, summed straight from Biot-Savart.
function loopField(I, a, x, p) {
  let bx = 0, bp = 0;
  for (const c of loopCos) {
    const d = x * x + p * p + a * a - 2 * a * p * c, k = 1 / (d * Math.sqrt(d));
    bx += (a - p * c) * k;
    bp += x * c * k;
  }
  const f = (MU0 * I * a) / (2 * loopSteps);
  return [bx * f, bp * f];
}
const GL = [[-0.9061798459, 0.2369268851], [-0.5384693101, 0.4786286705], [0, 0.5688888889], [0.5384693101, 0.4786286705], [0.9061798459, 0.2369268851]];
const quad = (f, lo, hi, parts = 4) => {
  let sum = 0;
  const h = (hi - lo) / parts;
  for (let i = 0; i < parts; i++) for (const [t, w] of GL) sum += (f(lo + h * (i + 0.5 + t / 2)) * w * h) / 2;
  return sum;
};
const DRUM = { p: 0.03, half: 0.03 };
const coils = {
  // Two coaxial loops of radius a, separation d (Ex 3.17, 3.18)
  field: ({ I, a, d }, x, p) => {
    const m = loopField(I, a, x + d / 2, p), n = loopField(I, a, x - d / 2, p);
    return [m[0] + n[0], m[1] + n[1]];
  },
  axis: ({ I, a, d }, x) => [x + d / 2, x - d / 2].map((z) => (MU0 * I * a * a) / (2 * (a * a + z * z) ** 1.5)),
  B: (s) => coils.axis(s, s.x)[0] + coils.axis(s, s.x)[1],
  mid: (s) => coils.axis(s, 0)[0] + coils.axis(s, 0)[1],
  // Three separate integrals: nothing here assumes that they cancel.
  capL: (s) => -quad((p) => coils.field(s, s.x - DRUM.half, p)[0] * TAU * p, 0, DRUM.p),
  capR: (s) => quad((p) => coils.field(s, s.x + DRUM.half, p)[0] * TAU * p, 0, DRUM.p),
  side: (s) => quad((x) => coils.field(s, x, DRUM.p)[1] * TAU * DRUM.p, s.x - DRUM.half, s.x + DRUM.half),
  // Worst departure from the midpoint value over the middle half-radius, in percent
  ripple: (s) => {
    const m = coils.mid(s) || 1e-30;
    let worst = 0;
    for (let i = 0; i <= 20; i++) {
      const [p, q] = coils.axis(s, (i / 20) * s.a * 0.25);
      worst = Math.max(worst, Math.abs((p + q) / m - 1));
    }
    return worst * 100;
  },
};

const generator = {
  // Loop of area A turning at n rev/s in a uniform field B, resistance R (Ex 7.1)
  w: ({ n }) => TAU * n,
  fluxPk: ({ B, A }) => B * A,
  emfPk: (s) => s.B * s.A * generator.w(s),
  iPk: (s) => generator.emfPk(s) / s.R,
  torquePk: (s) => generator.iPk(s) * s.A * s.B,
  mean: (f) => { let t = 0; for (let i = 0; i < 180; i++) t += f((TAU * (i + 0.5)) / 180); return t / 180; },
  // Averaged separately over one turn: torque x speed, and I squared R
  pMech: (s) => generator.mean((q) => generator.torquePk(s) * Math.sin(q) ** 2 * generator.w(s)),
  pHeat: (s) => generator.mean((q) => (generator.iPk(s) * Math.sin(q)) ** 2 * s.R),
};

const wire = {
  // Long conductor of radius a, uniform current I (Ex 3.12)
  enclosed: ({ I, a, r }) => (r >= a ? I : I * (r / a) ** 2),
  B: (s) => (MU0 * wire.enclosed(s)) / (TAU * s.r),
  circ: (s) => wire.B(s) * TAU * s.r,
  surface: ({ I, a }) => (MU0 * I) / (TAU * a),
};

const coax = {
  // Thin wire, return shell of radius R, I = I0 cos wt (Ex 4.7). r is given as a fraction q of R.
  w: ({ f }) => TAU * f,
  // Outside the shell (q > 1) the two currents cancel and there is no field.
  ePk: (s) => (s.q >= 1 ? 0 : (MU0 * s.I0 * coax.w(s)) / TAU * Math.log(1 / s.q)),
  jPk: (s) => EPS0 * coax.w(s) * coax.ePk(s),
  // integrate jd over the cross-section
  idPk: (s) => quad((q) => EPS0 * coax.w(s) * ((MU0 * s.I0 * coax.w(s)) / TAU) * Math.log(1 / (q * q)) * TAU * q * q * 2 * q * s.R ** 2, 0, 1, 12),
  ratio: (s) => ((coax.w(s) * s.R) / (2 * C0)) ** 2,
  f1: (s) => (0.2 * C0) / (TAU * s.R),
};

const wave = {
  // E = A cos(kz - wt) x + A cos(kz - wt + phi) y with A = |E|/sqrt2, in a dielectric (Ex 4.11, 9.3)
  u: ({ k }) => C0 / Math.sqrt(k),
  lambda: (s) => wave.u(s) / s.f,
  bPk: (s) => s.E / wave.u(s),
  major: (s) => s.E * Math.abs(Math.cos(s.phi / 2)),
  minor: (s) => s.E * Math.abs(Math.sin(s.phi / 2)),
  S: (s) => 0.5 * Math.sqrt(s.k) * EPS0 * C0 * s.E ** 2,
  at: (s, angle) => [(s.E / Math.SQRT2) * Math.cos(angle), (s.E / Math.SQRT2) * Math.cos(angle + s.phi)],
};

const rogowski = {
  // Ring of radius a, N turns of area A, conductor a fraction e of a off centre (Ex 4.5)
  M: ({ N, A, a }) => (MU0 * N * A) / (TAU * a),
  slope: ({ I, f }) => TAU * f * I,
  vPk: (s) => rogowski.M(s) * rogowski.slope(s),
  // Field along the winding at angle q, relative to a centred conductor
  local: ({ e }, q) => (1 - e * Math.cos(q)) / (1 + e * e - 2 * e * Math.cos(q)),
  // The same voltage, added up turn by turn
  vSum: (s) => {
    let t = 0;
    for (let i = 0; i < 400; i++) t += rogowski.local(s, (TAU * i) / 400);
    return (rogowski.vPk(s) * t) / 400;
  },
  best: ({ e }) => 1 / (1 - e),
  worst: ({ e }) => 1 / (1 + e),
};
