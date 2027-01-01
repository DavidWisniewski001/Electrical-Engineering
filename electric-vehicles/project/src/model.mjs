// Every formula in the lesson, as plain functions: inputs in, all outputs out.
// Equation and page numbers refer to the printed pages of Larminie & Lowry (2003).

export const G_ACC = 9.8;      // m/s², the value the book uses
export const RHO = 1.25;       // kg/m³, air, page 185
export const FARADAY = 96485;  // C/mol, page 93
export const kph = (v) => v * 3.6;
export const mps = (v) => v / 3.6;

// ---------------------------------------------------------------- 1. Peukert
/** Peukert coefficient from two capacity ratings, eq. 2.26. */
export function peukertK(C1, T1, C2, T2) {
  return (Math.log(T2) - Math.log(T1)) / (Math.log(C1 / T1) - Math.log(C2 / T2));
}
/** Discharge at a steady current. C is the capacity at the T-hour rate. Eqs 2.12 to 2.15. */
export function peukert({ I, C = 42, hours = 10, k = 1.107 }) {
  const rated = C / hours;
  const Cp = Math.pow(rated, k) * hours;
  const T = Cp / Math.pow(I, k);
  const delivered = I * T;
  return { rated, Cp, T, delivered, simple: C / I, share: delivered / C, apparent: Math.pow(I, k), cRate: I / C };
}

// ---------------------------------------------------- 2. Constant power discharge
/** Open circuit voltage of a sealed lead acid battery, eq. 2.10. */
export const emfLeadAcid = (dod, cells) => cells * (2.15 - dod * (2.15 - 2.0));
/** Open circuit voltage of a NiCad battery, eq. 2.11. */
export const emfNiCad = (d, cells) =>
  cells * (-8.2816 * d ** 7 + 23.5749 * d ** 6 - 30 * d ** 5 + 23.7053 * d ** 4 - 12.5877 * d ** 3 + 4.1315 * d ** 2 - 0.8658 * d + 1.37);
/** Current that delivers power P, eq. 2.20. Returns null when the battery cannot supply P at all. */
export function currentFor(P, E, R) {
  const root = E * E - 4 * R * P;
  return root < 0 ? null : (E - Math.sqrt(root)) / (2 * R);
}
/** One state of the battery: power P (W), capacity C10 (Ah), depth of discharge 0..1. */
export function loaded({ P, C, dod, cells = 60 }) {
  const R = (0.022 / C) * cells;            // eq. 2.3
  const E = emfLeadAcid(dod, cells);
  const Pmax = (E * E) / (4 * R);
  const I = currentFor(P, E, R);
  if (I === null) return { ok: false, R, E, Pmax, I: 0, V: 0, heat: 0, eff: 0 };
  const V = E - I * R;
  return { ok: true, R, E, Pmax, I, V, heat: I * I * R, eff: V / E };
}
/** The book's step-by-step program, pages 62 and 63. Stops at 99 % discharged. */
export function discharge({ P, C, k = 1.12, cells = 60, dt = 10 }) {
  const R = (0.022 / C) * cells;
  const Cp = Math.pow(C / 10, k) * 10;
  const pts = [];
  let cr = 0, dod = 0, t = 0, supplied = 0;
  let I = currentFor(P, emfLeadAcid(0, cells), R);
  if (I === null) return { pts, time: 0, supplied: 0, energy: 0, Cp };
  pts.push([0, emfLeadAcid(0, cells) - I * R]);
  while (t < 400000) {
    I = currentFor(P, emfLeadAcid(dod, cells), R);
    if (I === null) break;
    cr += (dt * Math.pow(I, k)) / 3600;      // eq. 2.17
    const next = cr / Cp;                    // eq. 2.19
    if (next > 0.99) break;
    supplied += (dt * I) / 3600;             // eq. 2.18
    dod = next; t += dt;
    pts.push([t, emfLeadAcid(dod, cells) - I * R]);
  }
  return { pts, time: t, supplied, energy: (P * t) / 3600, Cp };
}

// -------------------------------------------------------------- 3. Battery mass
/** Specific energies used on page 66, Wh/kg. 2003 figures. */
export const CHEM = { lead: 35, nimh: 60, zebra: 86, zinc: 230 };
/** wheelsPerKm in kWh/km. The book's example is 44 kWh over 180 km. */
export function packMass({ range, perKm = 44 / 180, eff = 0.7, chem = "lead" }) {
  const wheels = range * perKm;              // kWh
  const pack = wheels / eff;
  const all = Object.fromEntries(Object.entries(CHEM).map(([n, se]) => [n, (pack * 1000) / se]));
  return { wheels, pack, lost: pack - wheels, SE: CHEM[chem], mass: all[chem], all };
}

// --------------------------------------------------------------- 4. Equalisation
/** Trips of Table 2.9: discharge 50, 60, 50, 60 % with 50 % put back between. */
export const TRIPS = [50, 60, 50, 60];
/** extraA and extraB: extra percent of charge a cell loses for each 50 % taken out. */
export function equalise({ extraA = 2, extraB = 10, trips = 4, full = 0 }) {
  const steps = [{ a: 100, b: 100, kind: "start", amount: 0 }];
  let a = 100, b = 100, failed = 0;
  for (let i = 0; i < trips; i++) {
    const out = TRIPS[i % 4];
    const nb = b - out * (1 + extraB / 50), na = a - out * (1 + extraA / 50);
    a = Math.max(0, na); b = Math.max(0, nb);
    steps.push({ a, b, kind: "trip", amount: out });
    if (nb < 0 || na < 0) { failed = i + 1; break; }
    if (i === trips - 1) break;
    if (full && (i + 1) % full === 0) { a = 100; b = 100; steps.push({ a, b, kind: "full", amount: 100 }); }
    else { a = Math.min(100, a + 50); b = Math.min(100, b + 50); steps.push({ a, b, kind: "charge", amount: 50 }); }
  }
  const last = steps[steps.length - 1];
  return { steps, a: last.a, b: last.b, gap: last.a - last.b, failed };
}

// ------------------------------------------------------------------- 5. Fuel cell
export const DH_HHV = 285840, DH_LHV = 241830; // J/mol, page 91
export const V_HHV = DH_HHV / (2 * FARADAY), V_LHV = DH_LHV / (2 * FARADAY);
/** Vc is the average cell voltage, P the stack output in W, h2 the usable hydrogen in kg. */
export function fuelCell({ Vc, P, cells = 100, h2 = 6.8 }) {
  const rate = (1.05e-8 * P) / Vc;           // kg/s, eq. 7.30
  const stackV = cells * Vc;
  const I = P / stackV;
  return {
    hhv: Vc / 1.48, lhv: Vc / 1.25, rate, stackV, I,   // eqs 4.6 and 7.28
    heat: P * (1.25 / Vc - 1), chem: (P * 1.25) / Vc,
    hours: h2 / rate / 3600, water: rate * 9,          // 18 g of water from 2 g of hydrogen
  };
}
/** Largest possible cell voltage, eq. 4.7. dG in kJ/mol. */
export const cellVmax = (dG) => (dG * 1000) / (2 * FARADAY);

// -------------------------------------------------------------- 6. Brushed DC motor
/** Km·Φ from the no-load speed constant in rpm per volt, page 146. */
export const kmPhi = (rpmPerVolt) => 60 / (2 * Math.PI * rpmPerVolt);
const LOSS = { kc: 0.8, ki: 0.1, kw: 1e-5, C: 20 };    // page 151
export function motor({ Es, w, Imax, Ra = 0.016, rpmPerVolt = 70, loss = LOSS }) {
  const K = kmPhi(rpmPerVolt);
  const wFree = Es / K;
  const Eb = K * w;                          // eq. 6.6
  const want = (Es - Eb) / Ra;
  const I = Math.max(0, Math.min(want, Imax));
  const limited = want > Imax;
  const T = K * I;                           // eq. 6.4
  const Pout = T * w;
  const losses = loss.kc * T * T + loss.ki * w + loss.kw * w ** 3 + loss.C; // eq. 6.13
  const eff = Pout > 0 ? Pout / (Pout + losses) : 0;                      // eq. 6.14
  return {
    K, wFree, Eb, want, I, limited, T, Pout, losses, eff, coasting: want <= 0,
    stallI: Es / Ra, stallT: (K * Es) / Ra, slope: (K * K) / Ra, Tmax: K * Imax,
    corner: Math.max(0, (Es - Imax * Ra) / K), copper: loss.kc * T * T,
  };
}

// --------------------------------------------------------------- 7. Tractive effort
export function traction({ m, v, slope, mu = 0.005, Cd = 0.19, A = 1.8, a = 0 }) {
  const u = mps(v), s = (slope * Math.PI) / 180;
  const Frr = mu * m * G_ACC;                // eq. 7.1
  const Fad = 0.5 * RHO * A * Cd * u * u;    // eq. 7.2
  const Fhc = m * G_ACC * Math.sin(s);       // eq. 7.3
  const Fla = 1.05 * m * a;                  // eq. 7.4 with 5 % for rotating parts
  const F = Frr + Fad + Fhc + Fla;           // eq. 7.9
  const flat = Frr + Fad;
  return { Frr, Fad, Fhc, Fla, F, P: F * u, flatP: flat * u, ratio: flat > 0 ? (Frr + Fad + Fhc) / flat : 0 };
}

// ------------------------------------------------------------------ 8. Acceleration
export const SCOOTER = { m: 185, mRot: 194, Cd: 0.75, A: 0.6, mu: 0.007, r: 0.21, G: 2, eff: 0.98, T0: 153, slope: 1.16, Tmax: 34 };
/** Full-power run of the scooter, eqs 7.12 to 7.18. rider is the load in kg on a 115 kg machine. */
export function scooterRun({ G = 2, load = 70, Tmax = 34, dt = 0.1, tEnd = 50 }) {
  const s = SCOOTER, m = 115 + load, mRot = 1.05 * m, g = G / s.r;
  const wc = (s.T0 - Tmax) / s.slope;
  const force = (v) => g * s.eff * Math.max(0, g * v < wc ? Tmax : s.T0 - s.slope * g * v);
  const drag = (v) => s.mu * m * G_ACC + 0.5 * RHO * s.A * s.Cd * v * v;
  const pts = [[0, 0, 0]];
  let v = 0, d = 0, t10 = null, t100 = null, t30 = null;
  const steps = Math.round(tEnd / dt);
  for (let n = 1; n <= steps; n++) {
    const nv = Math.max(0, v + (dt * (force(v) - drag(v))) / mRot), nd = d + dt * v, t = n * dt;
    const cross = (mark, from, to) => t - dt + (dt * (mark - from)) / (to - from);
    if (t10 === null && nd >= 10) t10 = cross(10, d, nd);
    if (t100 === null && nd >= 100) t100 = cross(100, d, nd);
    if (t30 === null && nv >= mps(30)) t30 = cross(mps(30), v, nv);
    v = nv; d = nd; pts.push([t, v, d]);
  }
  let lo = 0, hi = 60;                       // the speed where thrust equals drag
  for (let i = 0; i < 60; i++) { const mid = (lo + hi) / 2; force(mid) > drag(mid) ? (lo = mid) : (hi = mid); }
  return { pts, vTop: lo, t10, t100, t30, vc: wc / g, a0: (force(0) - drag(0)) / mRot, thrust: force(0), drag0: drag(0), maxHill: Math.asin(Math.min(1, Math.max(0, (force(0) / (m * G_ACC) - s.mu)))) * 180 / Math.PI };
}
/** Full-power run of the GM EV1 with the book's rounded constants, eqs 7.21 and 7.22. */
export function ev1Run(dt = 0.1, tEnd = 15) {
  const pts = [[0, 0]]; let v = 0, t96 = null;
  for (let n = 1; n <= Math.round(tEnd / dt); n++) {
    let nv = v < 19.8 ? v + dt * (3.11 - 0.000137 * v * v) : v + dt * (62.1 / v - 0.046 - 0.000137 * v * v);
    nv = Math.min(nv, 35.8);
    if (t96 === null && kph(nv) >= 96) t96 = (n - 1) * dt + (dt * (mps(96) - v)) / (nv - v);
    v = nv; pts.push([n * dt, v]);
  }
  return { pts, t96 };
}

// --------------------------------------------------------- 9. Range and regeneration
/** ECE-47 cycle for the scooter, page 281: speeds in m/s, one per second. */
export function ece47() {
  const vel = [0];
  for (let n = 0; n < 500; n++) {
    const v = vel[n];
    vel.push(v < 10.8 ? v + 0.1 * (1.57 - 0.00145 * v * v) : v + 0.1 * (7.3 - 0.53 * v - 0.00145 * v * v));
  }
  const V = [];
  for (let n = 0; n <= 50; n++) V.push(vel[n * 10]);
  let step = (V[50] - 5.56) / 15;
  for (let n = 51; n <= 64; n++) V.push(V[n - 1] - step);
  for (let n = 65; n <= 100; n++) V.push(5.56);
  step = 5.56 / 8;
  for (let n = 101; n <= 107; n++) V.push(V[n - 1] - step);
  V.push(0, 0, 0);
  return V;
}
const CYCLE = ece47();
/** The book's range program, pages 282 to 288. regen is 0..1, mass in kg, Pac in W. */
export function rangeRun({ regen = 0.5, mass = 185, Pac = 50, limit = 0.8, V = CYCLE }) {
  const A = 0.6, Cd = 0.75, g = 2 / 0.21, eff = 0.97, cells = 15, C = 100, k = 1.05;
  const kc = 1.5, ki = 0.1, kw = 1e-5, con = 20;
  const Frr = 0.007 * mass * G_ACC, R = (0.06 / C) * cells + 0.004, Cp = Math.pow(C / 5, k) * 5;
  let cr = 0, dod = 0, d = 0, cycles = 0;
  const first = { out: 0, back: 0, brakeKE: 0, drive: 0, trace: [] };
  const ends = [[0, 0]];
  while (dod < limit && cycles < 400) {
    const before = cr;
    for (let c = 1; c < V.length; c++) {
      const v = V[c], a = v - V[c - 1];
      let Pte = (Frr + 0.5 * RHO * A * Cd * v * v + 1.05 * mass * a) * v, Pin = 0;
      const w = g * v;
      if (w > 0) {
        if (cycles === 0 && Pte < 0) first.brakeKE -= Pte;
        if (cycles === 0 && Pte > 0) first.drive += Pte;
        if (Pte < 0) Pte *= regen;
        const Pm = Pte >= 0 ? Pte / eff : Pte * eff, T = Pm / w, mech = Math.abs(T) * w;
        const em = mech / (mech + T * T * kc + w * ki + w ** 3 * kw + con);
        Pin = Pm >= 0 ? (em > 0 ? Pm / em : 0) : Pm * em;
      }
      const Pb = Pin + Pac, E = emfNiCad(dod, cells);
      if (Pb > 0) {
        const I = currentFor(Pb, E, R);
        if (I === null) return { range: d, cycles, stalled: true, first, ends };
        cr += Math.pow(I, k) / 3600;
        if (cycles === 0) first.out += Pb;
      } else if (Pb < 0) {
        const I = (-E + Math.sqrt(E * E + 8 * R * -Pb)) / (4 * R); // eq. 2.22, resistance doubled
        cr -= I / 3600;
        if (cycles === 0) first.back -= Pb;
      }
      dod = Math.min(1, Math.max(0, cr / Cp)); d += v / 1000;
      if (cycles === 0) first.trace.push([c, Pb]);
    }
    cycles++; ends.push([d, dod]);
    if (cr <= before) return { range: Infinity, cycles, stalled: false, first, ends };
  }
  return { range: (d * limit) / dod, cycles, stalled: false, first, ends, perCycle: V.reduce((s, v) => s + v, 0) / 1000 };
}

// ------------------------------------------------------------ 10. Drag and battery mass
/** Battery needed only to push through the air, eqs 8.2 to 8.4. dist in km, SE in Wh/kg. */
export function dragMass({ v, Cd, A = 1.5, dist = 100, SE = 35, eff = 0.7, rho = RHO }) {
  const u = mps(v), F = 0.5 * rho * A * Cd * u * u, Pw = F * u, Pb = Pw / eff;
  const energy = (F * dist) / 3.6 / eff;     // Wh
  return { F, Pw, Pb, energy, mass: energy / SE, minutes: (dist / v) * 60 };
}
