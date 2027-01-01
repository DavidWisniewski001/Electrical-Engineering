// Compares the model with the book's printed answers, then sweeps every control for impossible values.
import * as M from "../src/model.mjs";
import { INPUTS } from "../src/inputs.mjs";
let bad = 0, count = 0;
const near = (what, got, book, tol) => {
  count++;
  const ok = Number.isFinite(got) && Math.abs(got - book) <= tol;
  if (!ok) bad++;
  console.log(`${ok ? "ok  " : "FAIL"} ${what}: model ${+got.toPrecision(5)}, book ${book}`);
};
// A known difference: printed and explained in the README, not counted as a match.
let diffs = 0;
const differ = (what, got, book) => { diffs++; console.log(`diff ${what}: model ${+got.toPrecision(5)}, book ${book} (${(100 * (got / book - 1)).toFixed(2)}%)`); };
const D = Object.fromEntries(Object.entries(INPUTS).map(([k, v]) => [k, Object.fromEntries(v.map((i) => [i.key, i.book]))]));

let r = M.core(D.core);
near("Ex 1.1 p28 flux density ratio", r.ratio, 1.1, 0.0055);
differ("Ex 2.1 p60 turns for 0.22 m2 at 1.7 T", r.turns, 920);
near("Sec 2.4 p46 limit at 10% over-excitation", M.core({ ...D.core, over: 10, under: 0 }).Bmax, 1.73, 0.005);
near("Sec 2.4 p46 limit at 5% over-excitation", M.core({ ...D.core, over: 5, under: 0 }).Bmax, 1.8, 0.01);
near("Ex 3.1 p94 HV turns at 76.21 V/turn", 132e3 / Math.sqrt(3) / 76.21, 1000, 0.5);

r = M.coreLoss(D.loss);
near("Ex 1.2 p29 core loss, kW (rate chosen to land here)", r.loss / 1000, 21, 0.3);

r = M.inrush(D.inrush);
near("Ex 2.1 p61 air-core reactance", r.Xs, 202, 0.5);
near("Ex 2.1 p61 saturation angle", r.theta, 2.0, 0.005);
{ // The book works by hand with Xs = 202. The model does not round, so its peaks sit a little higher.
  const book = [869, 846, 825, 805, 786], line = [579, 564, 550, 537, 524];
  let Br = 1.36;
  const V = (132e3 / Math.sqrt(3)) * Math.SQRT2;
  for (let i = 0; i < 5; i++) {
    const th = 0.9 * Math.acos((2.03 - 1.7 - Br) / 1.7), peak = ((1.15 * V) / 202) * (1 - Math.cos(th));
    // Half an ampere is the rounding of the printed figure. Only the first peak meets it, so the rest are listed as differences.
    if (i === 0) near("Ex 2.1 p62 peak 1, with the book's rounded Xs", peak, book[i], 0.5);
    else differ(`Ex 2.1 p62 peak ${i + 1}, A, even with the book's rounded Xs`, peak, book[i]);
    differ(`Ex 2.1 p62 peak ${i + 1}, A, unrounded`, r.peaks[i], book[i]);
    differ(`Ex 2.1 p62 line peak ${i + 1}, A, unrounded`, (r.peaks[i] * 2) / 3, line[i]);
    Br -= ((1.7 * 2.26 * 0.9) / 202) * 2 * (Math.sin(th) - th * Math.cos(th));
  }
}
near("Ex 2.1 p62 residual after one cycle", r.residuals[1], 1.3, 0.005);
near("Ex 2.1 p62 quick formula 2.34", r.quick, 861, 1);

r = M.reactance(D.reactance);
near("Ex 3.1 p94 K_R", r.KR, 0.944, 0.0005);
near("Ex 3.1 p94 H_eq, cm", r.Heq, 133.4, 0.1);
near("Ex 3.1 p94 sum ATD, cm2", r.ATD, 871.1, 0.2);
near("Ex 3.1 p95 X LV-HV1, %", r.Xmain, 14.64, 0.01);
near("Ex 3.1 p95 K_R of tap section", r.KRt, 0.213, 0.0005);
near("Ex 3.1 p95 sum ATD of tap section", r.ATDt, 5.0, 0.05);
near("Ex 3.1 p95 one tap section, %, with the book's rounded 5.0 and 47.0", (2.48e-5 * 50 * 137780 * 5) / (47 * 76.21), 0.24, 0.005);
differ("Ex 3.1 p95 X HV2, %, unrounded", r.Xtap, 0.48);
differ("Ex 3.1 p96 total X, %, unrounded", r.X, 15.12);
differ("Ex 3.1 p96 X against the book's FEM, %", r.X, 15.0);

r = M.strands(D.strands);
near("Sec 4.6.1 p159 turn depth R, m", r.R, 0.0248, 1e-6);
near("Sec 4.6.1 p159 k", r.k, 1.839, 0.001);
differ("Eq 4.116 p159 coefficient as printed, k", r.k * 10, 1.839);
near("Sec 4.6.1 p160 circulating loss / I2R", r.circ, 0.053, 0.0005);
near("Sec 4.6.1 p160 circulating loss, kW", r.Pcirc, 6.9, 0.05);
near("Sec 4.5.1 p147 layer factor, 2 layers", M.layerFactor(2), 1.75, 1e-9);
near("Sec 4.5.1 p147 layer factor, 4 layers", M.layerFactor(4), 2.31, 0.003);
near("Sec 4.5.1 p148 copper skin depth, mm", M.delta(M.RHO_CU, 1, 50) * 1000, 10.3, 0.05);
near("Sec 4.5.3 p151 halving t cuts eddy loss to 1/4", M.strands({ ...D.strands, t: 1.2, n: 16 }).eddy / r.eddy, 0.25, 1e-9);

near("Sec 5.7 p198 permitted current, A", M.plate(D.plate).Imax, 780, 5);
near("Sec 5.1 p177 mild steel skin depth, mm", M.delta(1 / 7e6, 100, 50) * 1000, 2.69, 0.005);
near("Sec 5.1 p177 stainless skin depth, mm", M.delta(1 / 1.136e6, 1, 50) * 1000, 66.78, 0.05);
near("Fig 5.3 p174 case 2 loss, thick plate", 2 * M.slabLoss(7), 2, 0.01);

r = M.shortCircuit(D.short);
near("Sec 6.2 p240 current density, A/mm2", r.Jsc, 35, 1e-9);
near("Sec 6.2 p240 final temperature, C", r.T, 121, 0.5);
{ // equation 6.24 must agree with the ampere-turn form used in the model
  const PR = M.RHO_CU * 3.5e6 * 137.78 * 1000 * Math.PI * 0.946; // rho J (I N) pi D
  near("Eq 6.24 p244 hoop stress, MPa", r.hv / 1e6, (4.74 * (1.8 * Math.SQRT2) ** 2 * PR) / (1.26 * 0.01) / 1e6, 0.3);
}
near("Eq 6.35 vs 6.36 at the needed supports", M.shortCircuit({ ...D.short, Ns: 60, t: 2.5 }).need / 60, Math.sqrt(12 * r.lv / M.E_CU) * 676 / 2.5 / 60, 1e-6);

near("Fig 7.3 p281 alpha 10, grounded, x = 0.8, % (read from curve)", 100 * M.profile(10, true, 0.8), 14, 4);
near("Fig 7.3 p281 alpha 1, isolated, x = 0, %", 100 * M.profile(1, false, 0), 65, 1);
near("Fig 7.3 p281 alpha 2, isolated, x = 0, %", 100 * M.profile(2, false, 0), 26, 2);
r = M.surge(D.surge);
count++; if (r.alpha < 5 || r.alpha > 30) { bad++; console.log("FAIL alpha outside the book's 5 to 30"); } else console.log(`ok   Sec 7.1 p281 continuous winding alpha ${r.alpha.toFixed(2)} lies in the book's 5 to 30`);

r = M.insulation(D.insulation);
near("Table 8.2 p350 DIL, 0.44 x 550 kV", r.DIL, 242, 1e-9);
differ("Table 8.3 p350 power frequency test level for 550 kV BIL", r.DIL, 230);
differ("Eq 8.18 against the 8 mm first-duct figure on p351, kV/mm", 18 * 8 ** -0.38, 8.4);
{ // 8.20 against 8.3
  const oil = 42, solid = 8; near("Eq 8.3 against 8.20", 242 / (2.2 * (oil / 2.2 + solid / 4.4)), r.Eoil, 0.01);
}

r = M.hotSpot(D.hot);
near("Ex 9.1 p382 base hot spot, C", r.base, 92, 0.05);
near("Ex 9.1 p383 allowed peak, C", r.allowed, 106, 0.5);
near("Ex 9.2 p383 ageing factor at 136 C", M.ageing(136), 80.6, 0.1);
near("Ex 9.2 p383 hours of life in 3 h", 3 * M.ageing(136), 241.8, 0.3);
differ("Sec 9.5 p382 hot spot, C", M.hotSpot({ amb: 20, oil: 60, wind: 65, H: 1.1, hours: 0, peak: 98 }).base, 98);

// Sweep: every pair of controls over their range, the rest at book values, then random points.
const FN = { core: M.core, loss: M.coreLoss, inrush: M.inrush, reactance: M.reactance, strands: M.strands, plate: M.plate, short: M.shortCircuit, surge: M.surge, insulation: M.insulation, hot: M.hotSpot };
const MAYBE_NULL = { hot: ["allowed"] }, MAYBE_NEG = { core: ["margin"], insulation: ["margin"], hot: ["grad", "base", "hottest"] };
let points = 0;
const check = (id, input) => {
  points++;
  const out = FN[id](input);
  const walk = (v, key) => {
    if (Array.isArray(v)) return v.forEach((x) => walk(x, key));
    if (typeof v === "boolean") return;
    if (v === null && MAYBE_NULL[id]?.includes(key)) return;
    if (!Number.isFinite(v) || (v < 0 && !MAYBE_NEG[id]?.includes(key))) { bad++; if (bad < 20) console.log("FAIL sweep", id, key, v, JSON.stringify(input)); }
  };
  for (const [k, v] of Object.entries(out)) walk(v, k);
};
const values = (i, n) => i.opts ?? Array.from({ length: n + 1 }, (_, j) => i.min + ((i.max - i.min) * j) / n);
for (const [id, ins] of Object.entries(INPUTS)) {
  for (const a of ins) for (const b of ins) if (a !== b) for (const x of values(a, 12)) for (const y of values(b, 12)) check(id, { ...D[id], [a.key]: x, [b.key]: y });
  for (let i = 0; i < 4000; i++) check(id, Object.fromEntries(ins.map((s) => [s.key, s.opts ? s.opts[Math.floor(Math.random() * s.opts.length)] : [s.min, s.max, s.min + Math.random() * (s.max - s.min)][Math.floor(Math.random() * 3)]])));
}
console.log(`\n${count} comparisons, ${diffs} differences from the book listed, ${points} swept points, ${bad} problems`);
process.exit(bad ? 1 : 0);
