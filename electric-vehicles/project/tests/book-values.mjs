// Compares the model with the numbers printed in the book, then sweeps every control. node tests/book-values.mjs
import * as M from "../src/model.mjs";
import { P, bookState } from "../src/problems.js";
import { S, ORDER } from "../src/strings.js";
let bad = 0, passed = 0;
const differ = [];
/** tol is half of the last printed digit unless the book says "about". */
const same = (page, what, got, printed, tol) => { const ok = Math.abs(got - printed) <= tol + 1e-9; ok ? passed++ : bad++; console.log(`${ok ? "ok  " : "FAIL"} p.${page} ${what}: model ${+got.toPrecision(5)}, book ${printed}`); };
/** A place where the book is known to disagree. want is what the book's own equations give; it must stay different from the print. */
const known = (page, what, got, printed, want, tol) => { const ok = Math.abs(got - want) <= tol; ok ? passed++ : bad++; differ.push(`p.${page} ${what}: book ${printed}, model ${+got.toPrecision(5)}`); if (!ok) console.log("FAIL", what, got, want); };

same(65, "Peukert coefficient", M.peukertK(42, 10, 33.6, 1), 1.107, 0.0005);
same(58, "Peukert capacity, 42 Ah", M.peukert({ I: 4.2 }).Cp, 49, 0.5);
same(57, "Peukert capacity, 40 Ah at 5 h", M.peukert({ I: 8, C: 40, hours: 5, k: 1.2 }).Cp, 60.6, 0.05);
same(64, "capacity at the 1 h rate", M.peukert({ I: 33.6 }).delivered, 33.6, 0.05);
const run = M.discharge({ P: 5000, C: 50 });
same(63, "discharge time read from Figure 2.17, s", run.time, 3430, 40);
same(63, "starting voltage read from Figure 2.17", run.pts[0][1], 128, 0.5);
same(63, "final voltage read from Figure 2.17", run.pts.at(-1)[1], 119, 0.5);
same(66, "energy from the battery, kWh", M.packMass({ range: 180 }).pack, 62.8, 0.1);
const at1 = M.packMass({ range: 180, eff: 1 }).all, at7 = M.packMass({ range: 180 }).all;
for (const [c, printed] of [["lead", 1257], ["nimh", 733], ["zebra", 511], ["zinc", 191]]) {
  same(66, `mass without the 70 %, ${c}`, at1[c], printed, 0.7);
  known(66, `battery mass with the 70 %, ${c}`, at7[c], printed, 44000 / 0.7 / M.CHEM[c], 0.01);
}
const cells = M.equalise({}).steps, A = [100, 48, 98, 35, 85, 33, 83, 18], B = [100, 40, 90, 19, 69, 9, 59];
A.forEach((v, i) => (Math.round(cells[i].a) === v ? passed++ : known(49, `cell A, line ${i + 1}, %`, cells[i].a, v, v, 3.3)));
B.forEach((v, i) => (Math.round(cells[i].b) === v ? passed++ : known(49, `cell B, line ${i + 1}, %`, cells[i].b, v, v, 3.3)));
same(49, "trip on which cell B fails", M.equalise({}).failed, 4, 0);
same(93, "100 % voltage, higher heating value", M.V_HHV, 1.48, 0.005);
same(93, "100 % voltage, lower heating value", M.V_LHV, 1.25, 0.005);
same(92, "largest cell voltage at 80 C", M.cellVmax(228.2), 1.18, 0.005);
same(210, "efficiency at 0.475 V", M.fuelCell({ Vc: 0.475, P: 1 }).lhv, 0.38, 0.0005);
same(210, "hydrogen per watt, 1e-8 kg/s", M.fuelCell({ Vc: 0.475, P: 1 }).rate * 1e8, 2.21, 0.005);
known(290, "hydrogen per watt in the listing, 1e-8 kg/s", M.fuelCell({ Vc: 0.475, P: 1 }).rate * 1e8, 2.1, 2.2105, 0.001);
const mo = M.motor({ Es: 24, w: 0, Imax: 250 });
same(146, "motor constant", mo.K, 0.136, 0.0005);
same(146, "standstill torque", mo.stallT, 205, 0.5);
same(146, "slope of the torque line", mo.slope, 1.16, 0.005);
same(147, "standstill current", mo.stallI, 1500, 0.5);
same(147, "torque at 250 A", mo.T, 34, 0.5);
same(147, "largest power, kW (about 5)", (mo.Tmax * mo.corner) / 1000, 5, 0.2);
const heavy = M.traction({ m: 1500, v: 80, slope: 10 }), light = M.traction({ m: 800, v: 80, slope: 10 });
same(224, "1500 kg at 10 degrees, kW, from Figure 8.10", heavy.P / 1000, 61, 1);
same(224, "800 kg at 10 degrees, kW, from Figure 8.10", light.P / 1000, 33.5, 1);
known(224, "times the flat-road power, 1500 kg", heavy.ratio, 12, 15.256, 0.01);
known(225, "times the flat-road power, 800 kg", light.ratio, 8, 10.405, 0.01);
const sc = M.scooterRun({});
same(190, "push at the start, N", sc.thrust, 317, 0.5);
same(191, "first acceleration", sc.a0, 1.57, 0.005);
same(191, "speed where torque falls, m/s", sc.vc, 10.8, 0.05);
same(192, "top speed, km/h (about 48)", sc.vTop * 3.6, 48, 0.5);
same(193, "100 m from Figure 7.5, s", sc.t100, 12, 0.15);
same(193, "10 m read from Figure 7.5, s", sc.t10, 3.6, 0.1);
known(193, "10 m, maker's figure, s", sc.t10, 3.2, 3.629, 0.01);
known(195, "GM EV1 to 96 km/h, s (just under 9)", M.ev1Run().t96, 9, 9.079, 0.01);
for (const [r, km] of [[0, 48.82], [0.25, 49.59], [0.5, 50.47], [0.75, 51.3]]) same(206, `range with ${r * 100} % regeneration, km`, M.rangeRun({ regen: r }).range, km, 0.006);
same(215, "lead acid mass for drag, kg (about 400)", M.dragMass({ v: 160, Cd: 0.19 }).mass, 400, 10);
known(216, "lead acid mass for drag read from Figure 8.3, kg", M.dragMass({ v: 160, Cd: 0.19 }).mass, 435, 398.9, 0.1);
same(215, "power for drag read from Figure 8.2, kW", M.dragMass({ v: 160, Cd: 0.19 }).Pw / 1000, 15.6, 0.3);
known(214, "teardrop body at 100 km/h, W", M.dragMass({ v: 100, Cd: 0.04, A: 1, rho: 1.23 }).Pw, 664, 527.3, 0.5);

console.log("\nPlaces where the book disagrees (kept, and explained in the lesson):"); differ.forEach((d) => console.log("  " + d));

// ---- sweep: every control across its range, alone and at all corners together
let states = 0, errs = 0, slowest = [0, ""];
const finite = (v, path) => {
  if (typeof v === "number") { if (!Number.isFinite(v)) throw new Error(`${path} is ${v}`); }
  else if (v && typeof v === "object") for (const [key, x] of Object.entries(v)) if (x !== null) finite(x, `${path}.${key}`);
};
const probe = (id, s) => {
  states++;
  try {
    const D = P[id], T = S[id], t0 = performance.now(), o = D.solve(s), pl = D.plot(s, o, T), ms = performance.now() - t0; finite(o, id);
    if (ms > slowest[0]) slowest = [ms, `${id} ${JSON.stringify(s)}`];
    const ys = pl.series.flatMap((q) => q.pts.map((p) => p[1])), top = Math.max(...ys), low = Math.min(...ys);
    if (!pl.near && !pl.y && top - (pl.zero ? 0 : low) < 1e-6) throw new Error("the plot has no height, so its axis cannot be divided");
    for (const key of Object.keys(D.outputs)) if (o[key] < -1e-9) throw new Error(`${key} is negative: ${o[key]}`);
    for (const key of ["eff", "lhv", "hhv", "share"]) if (key !== "share" && o[key] > 1) throw new Error(`${key} above 1`);
    if (id === "equal" && (o.a > 100 || o.b > 100)) throw new Error("charge above 100 %");
    if (id === "regen" && (M.rangeRun({ ...s, regen: s.regen / 100 }).stalled || o.range < 10)) throw new Error("the battery cannot finish the test cycle");
    if (/data-shade="[^0-3]"/.test(D.draw({ ...D.view(s, o), x0: 0 }, D.view(bookState(id), o), { labels: T.parts, label: "" }, 0))) throw new Error("a face has no shade");
    if (id === "power" && o.ok && o.V < o.E / 2 - 1e-6) throw new Error("wrong root of the quadratic");
    const b = bookState(id), view = D.view(s, o); finite(view, "view");
    const svg = D.draw({ ...view, ...(D.ghost ? D.ghost(s) : {}) }, D.view(b, D.solve(b)), { labels: T.parts, label: T.figure }, 0);
    finite(D.plot(s, o, T), "plot");
    const text = svg + T.steps(s, o).join() + (D.alert ? D.alert(s, o, T) : "");
    const m = text.match(/.{30}(NaN|undefined|Infinity).{10}/); if (m) throw new Error("bad text: " + m[0]);
  } catch (e) { if (errs++ < 12) console.log("FAIL", id, JSON.stringify(s), e.message); bad++; }
};
for (const id of ORDER) {
  const b = bookState(id), ends = {};
  for (const [key, d] of Object.entries(P[id].inputs)) {
    const vals = Array.isArray(d[1]) ? d[1] : Array.from({ length: 26 }, (_, i) => +(d[0] + Math.round(((d[1] - d[0]) * i) / 25 / d[2]) * d[2]).toFixed(6));
    ends[key] = Array.isArray(d[1]) ? d[1] : [d[0], d[1]];
    for (const v of vals) probe(id, { ...b, [key]: v });
  }
  let all = [{}]; for (const [key, vs] of Object.entries(ends)) all = all.flatMap((s) => vs.map((v) => ({ ...s, [key]: v })));
  all.forEach((s) => probe(id, s));
}
console.log(`\nSlowest setting: ${slowest[0].toFixed(0)} ms, ${slowest[1]}`);
console.log(`${passed} comparisons as expected, ${differ.length} of them known disagreements. ${states} control settings swept, ${errs} with errors.`);
process.exit(bad ? 1 : 0);
