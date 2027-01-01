// Ties each problem's controls to its model, drawing and plot. No wording here.
import * as M from "./model.mjs";
import * as F from "./figures.js";

const span = (a, b, n) => Array.from({ length: n + 1 }, (_, i) => a + ((b - a) * i) / n);
/** input: [min, max, step, book value, digits, unit]; a list means a choice. output: [digits, unit]. */
export const P = {
  peukert: {
    inputs: { I: [1, 100, 0.1, 33.6, 1, "A"], C: [20, 120, 1, 42, 0, "Ah"], k: [1, 1.3, 0.001, 1.107, 3, ""] },
    outputs: { T: [2, "h"], delivered: [1, "Ah"], simple: [2, "h"], apparent: [1, "Ah"] },
    solve: (s) => M.peukert(s),
    view: (s, o) => ({ level: Math.min(1, o.share), lost: Math.max(0, 1 - o.share), a: s.I / 100, b: o.T / 10, heat: s.I / 100 }),
    draw: (v, b, t) => F.batteryBench({ ...v, a0: b.a, b0: b.b, ...t }),
    plot: (s) => {
      const f = (I) => M.peukert({ ...s, I }).delivered, xs = span(1, 100, 99);
      return { x: [0, 100], series: [{ pts: xs.map((x) => [x, f(x)]) }], now: [s.I, f(s.I)], zero: true };
    },
  },
  power: {
    inputs: { P: [0.5, 60, 0.5, 5, 1, "kW"], C: [20, 150, 1, 50, 0, "Ah"], dod: [0, 99, 1, 0, 0, "%"] },
    outputs: { I: [1, "A"], V: [1, "V"], heat: [0, "W"], minutes: [1, "min"], energy: [0, "Wh"] },
    solve: (s) => {
      const st = M.loaded({ P: s.P * 1000, C: s.C, dod: s.dod / 100 });
      const run = M.discharge({ P: s.P * 1000, C: s.C, dt: s.P > 15 ? 1 : 10 });
      return { ...st, minutes: run.time / 60, energy: run.energy, run };
    },
    alert: (s, o, T) => (!o.ok ? T.limit(o) : o.eff < 0.85 ? T.warnHeat(o) : ""),
    view: (s, o) => ({ level: 1 - s.dod / 100, lost: 0, a: o.V / 150, b: o.I / 500, heat: o.ok ? Math.sqrt(s.P / 60) : 0 }),
    draw: (v, b, t) => F.batteryBench({ ...v, a0: b.a, b0: b.b, ...t }),
    plot: (s, o) => {
      const all = o.run.pts, step = Math.max(1, Math.ceil(all.length / 160));
      const pts = all.filter((_, i) => i % step === 0 || i === all.length - 1).map(([t, v]) => [t / 60, v]);
      const i = Math.min(all.length - 1, Math.max(0, all.findIndex(([, v]) => v <= o.V + 1e-6)));
      return { x: [0, Math.max(1, (all.length ? all[all.length - 1][0] : 60) / 60)], y: [60, 135], series: [{ pts }], now: o.ok && all.length ? [all[i][0] / 60, all[i][1]] : null };
    },
  },
  mass: {
    inputs: { range: [40, 400, 5, 180, 0, "km"], perKm: [0.05, 0.3, 0.001, 0.244, 3, "kWh/km"], eff: [0.5, 1, 0.01, 0.7, 2, ""], chem: ["lead", ["lead", "nimh", "zebra", "zinc"]] },
    outputs: { wheels: [1, "kWh"], pack: [1, "kWh"], lost: [1, "kWh"], mass: [0, "kg"] },
    // the slider rounds the book's 44/180 to 0.244, so the book's value is restored exactly
    solve: (s) => M.packMass({ ...s, perKm: s.perKm === 0.244 ? 44 / 180 : s.perKm }),
    view: (s, o) => ({ m0: o.all.lead, m1: o.all.nimh, m2: o.all.zebra, m3: o.all.zinc, pick: ["lead", "nimh", "zebra", "zinc"].indexOf(s.chem) }),
    snap: ["pick"],
    draw: (v, b, t) => F.massScale({ masses: [v.m0, v.m1, v.m2, v.m3], pick: v.pick, ...t }),
    plot: (s, o, T) => {
      const f = (range, chem) => M.packMass({ ...s, perKm: s.perKm === 0.244 ? 44 / 180 : s.perKm, range, chem }).mass;
      return { x: [0, 400], series: ["lead", "nimh", "zebra", "zinc"].map((c, i) => ({ pts: [[0, 0], [400, f(400, c)]], label: T.parts[i], quiet: c !== s.chem })), now: [s.range, o.mass], zero: true };
    },
  },
  equal: {
    inputs: { extraB: [2, 20, 1, 10, 0, "%"], trips: [1, 12, 1, 4, 0, ""], full: ["0", ["0", "3", "2", "1"]] },
    outputs: { a: [0, "%"], b: [0, "%"], gap: [0, "%"], failed: [0, ""] },
    solve: (s) => M.equalise({ extraB: s.extraB, trips: s.trips, full: Number(s.full) }),
    alert: (s, o, T) => (o.failed ? T.limit(o) : ""),
    view: (s, o) => ({ a: o.a, b: o.b, full: Number(s.full) > 0, failed: o.failed > 0 }),
    snap: ["full", "failed"],
    draw: (v, b, t) => F.cellPair({ ...v, charging: v.full, a0: b.a, b0: b.b, ...t }),
    plot: (s, o, T) => ({ x: [0, Math.max(1, o.steps.length - 1)], y: [0, 100], whole: true, series: [{ pts: o.steps.map((q, i) => [i, q.a]), label: T.plot.a, quiet: true }, { pts: o.steps.map((q, i) => [i, q.b]), label: T.plot.b }], now: [o.steps.length - 1, o.b] }),
  },
  fuel: {
    inputs: { Vc: [0.3, 1, 0.005, 0.475, 3, "V"], P: [5, 60, 1, 45, 0, "kW"], h2: [1, 8, 0.1, 6.8, 1, "kg"], cells: [100, 400, 10, 200, 0, ""] },
    outputs: { lhvPc: [0, "%"], hhvPc: [0, "%"], gps: [3, "g/s"], min: [0, "min"], heatKw: [1, "kW"], stackV: [0, "V"], I: [0, "A"] },
    alias: { lhvPc: "lhv", hhvPc: "hhv", gps: "rate", min: "hours", heatKw: "heat" },
    solve: (s) => { const o = M.fuelCell({ ...s, P: s.P * 1000 }); return { ...o, lhvPc: o.lhv * 100, hhvPc: o.hhv * 100, gps: o.rate * 1000, min: o.hours * 60, heatKw: o.heat / 1000 }; },
    alert: (s, o, T) => (s.Vc > 0.7 ? T.limit(o) : ""),
    view: (s, o) => ({ plates: s.cells / 10, heat: Math.min(1, o.heat / 100000), tank: s.h2 / 8.5, water: Math.min(1, o.water * 60), a: s.Vc / 1.2, b: Math.min(1, o.I / 1200) }),
    draw: (v, b, t) => F.fuelBench({ ...v, a0: b.a, b0: b.b, ...t }),
    plot: (s, o) => {
      const f = (Vc) => M.fuelCell({ ...s, P: s.P * 1000, Vc }).rate * 1000;
      return { x: [0.3, 1], series: [{ pts: span(0.3, 1, 60).map((x) => [x, f(x)]) }], now: [s.Vc, o.gps], zero: true };
    },
  },
  motor: {
    inputs: { Es: [6, 36, 1, 24, 0, "V"], w: [0, 260, 1, 0, 0, "rad/s"], Imax: [50, 350, 10, 250, 0, "A"] },
    outputs: { wantNow: [0, "A"], I: [0, "A"], T: [1, "N·m"], Pout: [0, "W"], effPc: [0, "%"] },
    alias: { wantNow: "want", effPc: "eff" },
    solve: (s) => { const o = M.motor(s); return { ...o, wantNow: Math.max(0, o.want), effPc: o.eff * 100 }; },
    alert: (s, o, T) => (o.coasting ? T.limit(o) : s.Imax > 250 && o.I > 250 ? T.over : ""),
    view: (s, o) => ({ a: o.I / 350, b: s.w / 260, brake: o.T / 48, hot: Math.min(1, o.copper / 1200), limited: o.limited, spin: s.w }),
    snap: ["limited"],
    draw: (v, b, t, phase) => F.motorBench({ ...v, a0: b.a, b0: b.b, phase, ...t }),
    spokes: F.motorSpokes,
    plot: (s, o, T) => {
      const m = (w, Imax) => M.motor({ ...s, w, Imax }).T;
      return { x: [0, 260], zero: true, series: [{ pts: span(0, 260, 130).map((w) => [w, m(w, 1e6)]), label: T.plot.b, quiet: true, at: 0.14 }, { pts: span(0, 260, 260).map((w) => [w, m(w, s.Imax)]), label: T.plot.a, at: 0.01 }], now: [s.w, o.T] };
    },
  },
  hill: {
    inputs: { slope: [0, 12, 0.5, 10, 1, "°"], m: [800, 2000, 10, 1500, 0, "kg"], v: [20, 130, 1, 80, 0, "km/h"], mu: [0.005, 0.015, 0.001, 0.005, 3, ""] },
    outputs: { Frr: [0, "N"], Fad: [0, "N"], Fhc: [0, "N"], F: [0, "N"], kW: [1, "kW"], ratio: [1, "times"] },
    solve: (s) => { const o = M.traction(s); return { ...o, kW: o.P / 1000 }; },
    view: (s, o) => ({ slope: s.slope, Frr: o.Frr, Fad: o.Fad, Fhc: o.Fhc, F: o.F, load: s.m }),
    draw: (v, b, t) => F.hillCar({ ...v, ...t }),
    plot: (s, o, T) => {
      const f = (slope, m) => M.traction({ ...s, m, slope }).P / 1000;
      return { x: [0, 12], series: [{ pts: span(0, 12, 24).map((x) => [x, f(x, 800)]), label: T.plot.b, quiet: true }, { pts: span(0, 12, 24).map((x) => [x, f(x, s.m)]), label: T.plot.a }], now: [s.slope, o.kW], zero: true };
    },
  },
  gear: {
    inputs: { G: [1, 4, 0.1, 2, 1, ": 1"], load: [40, 150, 1, 70, 0, "kg"], t: [0, 18, 0.1, 12, 1, "s"] },
    outputs: { d: [0, "m"], now: [1, "km/h"], top: [1, "km/h"], t100: [1, "s"], hill: [1, "°"] },
    solve: (s) => {
      const r = M.scooterRun(s), i = Math.round(s.t * 10), q = r.pts[i];
      return { ...r, d: q[2], now: q[1] * 3.6, top: r.vTop * 3.6, hill: r.maxHill };
    },
    view: (s, o) => ({ ratio: s.G, load: s.load, x: o.d }),
    draw: (v, b, t, phase) => F.scooterTrack({ ...v, x0: v.x0 ?? b.x, phase, ...t }),
    ghost: (s) => ({ x0: M.scooterRun({}).pts[Math.round(s.t * 10)][2] }),
    plot: (s, o, T) => ({ x: [0, 20], series: [{ pts: M.scooterRun({}).pts.slice(0, 201).filter((_, i) => i % 2 === 0).map(([t, v]) => [t, v * 3.6]), label: T.plot.b, quiet: true }, { pts: o.pts.slice(0, 201).filter((_, i) => i % 2 === 0).map(([t, v]) => [t, v * 3.6]), label: T.plot.a }], now: [s.t, o.now], zero: true }),
  },
  regen: {
    inputs: { regen: [0, 75, 1, 50, 0, "%"], mass: [155, 200, 1, 185, 0, "kg"], Pac: [0, 300, 10, 50, 0, "W"] },
    outputs: { range: [2, "km"], gain: [1, "%"], brake: [2, "Wh"], back: [2, "Wh"], used: [1, "Wh"] },
    solve: (s) => {
      const a = M.rangeRun({ ...s, regen: s.regen / 100 }), z = s.regen ? M.rangeRun({ ...s, regen: 0 }) : a;
      return { range: a.range, none: z.range, gain: (a.range / z.range - 1) * 100, brake: a.first.brakeKE / 3600, back: a.first.back / 3600, used: a.first.out / 3600 };
    },
    alert: (s, o, T) => (s.regen > 50 ? T.limit() : ""),
    view: (s, o) => ({ load: s.mass - 115, brakeWh: o.brake, backWh: o.back }),
    draw: (v, b, t, phase) => F.scooterRegen({ ...v, phase, ...t }),
    plot: (s, o) => ({ x: [0, 75], near: true, series: [{ pts: [0, 25, 50, 75].map((x) => [x, M.rangeRun({ ...s, regen: x / 100 }).range]) }], now: [s.regen, o.range] }),
  },
  drag: {
    inputs: { v: [40, 160, 1, 160, 0, "km/h"], Cd: [0.16, 0.55, 0.01, 0.19, 2, ""], A: [1.2, 2.4, 0.05, 1.5, 2, "m²"], chem: ["lead", ["lead", "nimh", "zebra", "zinc"]] },
    outputs: { F: [0, "N"], kW: [1, "kW"], kWh: [1, "kWh"], mass: [0, "kg"] },
    solve: (s) => { const SE = M.CHEM[s.chem], o = M.dragMass({ ...s, SE }); return { ...o, SE, kW: o.Pb / 1000, kWh: o.energy / 1000 }; },
    view: (s, o) => ({ Cd: s.Cd, F: o.F, mass: o.mass, wind: 0.5 + (160 - s.v) / 60 }),
    draw: (v, b, t) => F.windTunnel({ ...v, ...t }),
    plot: (s, o, T) => {
      const f = (v, Cd) => M.dragMass({ ...s, v, Cd, SE: M.CHEM[s.chem] }).mass, xs = span(40, 160, 40);
      return { x: [40, 160], series: [{ pts: xs.map((x) => [x, f(x, 0.3)]), label: T.plot.b, quiet: true }, { pts: xs.map((x) => [x, f(x, s.Cd)]), label: T.plot.a }], now: [s.v, o.mass], zero: true };
    },
  },
};
/** The book's settings for a problem. */
export const bookState = (id) => Object.fromEntries(Object.entries(P[id].inputs).map(([key, d]) => [key, Array.isArray(d[1]) ? d[0] : d[3]]));
