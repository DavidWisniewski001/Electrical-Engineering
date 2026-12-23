// Checks for page 8, Electrical machines: the model against the book's answers, every simulator, calculation, experiment and link.
import { readFileSync } from "node:fs";
const r = (f) => readFileSync(new URL(f, import.meta.url), "utf8");
export function emTests(ISO, near, ok, known) {
  // the engine asks the page for one element while it loads; it draws nothing until start()
  const stub = { getElementById: () => ({ querySelector: () => ({}), querySelectorAll: () => [] }) }, noStore = { getItem: () => null, setItem() {} };
  const { M, COURSE, sims, Bench } = new Function("ISO", "document", "window", "calm", "localStorage", `const K = ISO.k;\n${["emodel.js", "ebench.js", "ecourse.js", "emlive.js"].map(r).join("\n").replace("return { M, COURSE, sims,", "return { Bench, M, COURSE, sims,")}`)(ISO, stub, {}, { matches: true }, noStore);
  const p = (a, b, pct, m) => near(a, b, Math.abs(b) * pct / 100, m), RAD = Math.PI / 180, broken = /NaN|undefined|Infinity/;
  // answers printed in Gieras, or worked by hand from its formulas
  let t = M.transformer(1, .8, false); p(t.reg, 2.25, .5, "regulation [2.3]"); p(t.PFe, 576, .1, "core loss"); p(100 * Math.sqrt(576 / t.Pw), 60.7, .2, "load of best efficiency"); p(M.transformer(1, .406, false).reg, 2.56, 1, "worst regulation");
  p(M.srAverage(7.4, -30, 30).avg, .888, .3, "SRM torque [3.3]"); p(M.srAverage(7.4, 0, 30).avg, -.888, .3, "SRM braking"); near(M.srAverage(7.4, -45, 90).avg, 0, 1e-6, "SRM phase always on");
  p(M.dcRated(), 184.5, .2, "DC rated torque [4.7]"); p(M.dcSolve("sep", 115.6, 1, 0, M.dcRated()).rpm, 600, .2, "half speed at 115 V [4.7]"); p(M.dcSolve("series", 220, 1, 0, M.dcRated()).rpm, 1200, .1, "series motor at its rating"); p(M.dcSolve("sep", 220, 1, 0, 100).Istall, 2200, .1, "standstill current");
  let w = M.winding(3, 4, 7); near(w.kw, .902, .001, "winding factor [5.2]"); near(w.slots, 72, 0, "slots [5.2]"); near(Math.abs(M.winding(2, 2, 5, 5).kp), .259, .001, "5th pitch factor"); near(Math.abs(M.winding(2, 2, 5, 7).kp), .259, .001, "7th pitch factor"); near(M.winding(5, 1, 12, 5).kp, 0, 1e-9, "4/5 span removes the 5th");
  p(M.imBreakdown().T, 123, .7, "breakdown torque [6.3]"); p(M.imBreakdown({ star: true }).T, 41, .7, "breakdown torque in wye"); p(M.imBreakdown({ r2: 6.5 }).T, M.imBreakdown().T, .01, "breakdown torque ignores rotor resistance"); near(M.imBreakdown({ r2: 6.5 }).scr, 1, .05, "6.5 times R2 peaks at standstill"); p(M.imBreakdown({ f: 5, v: .1 }).T, 30, 3, "breakdown torque at 5 Hz"); p(M.imAt(M.imSlip(49)).n, 1458, .1, "speed at rated torque"); p(M.imAt(M.imSlip(49)).Iph, 8.3, 1, "phase current at rated torque");
  p(M.sgMax(11700, false).P, 3 * M.sg.V * 11700 / 17, .01, "pull-out power"); { const d = M.sgDelta(11700, 6e6, false); p(M.sgAt(11700, d, false).P, 6e6, .01, "power angle"); } ok(M.sgMax(11700, true).d < Math.PI / 2, "salient peak falls below 90 degrees");
  p(M.blSolve(42, 10.5 * M.blkT(), 0).rpm, 1500, .1, "brushless speed [8.7]"); near(M.blShape(60).avg, .5, .03, "60 degree error halves the torque");
  // more printed answers, from the course repository's own tests (DavidWisniewski001/Electrical-Engineering)
  for (const [d, T] of [[10, -.013], [60, -.044], [120, 2.494e-3]]) p(M.deviceTorque(1.2, .04, d * RAD).total, T, 5, `device torque at ${d} degrees [1.8]`);
  p(M.transformer(1, .8, false).eta * 100, 98.2, .2, "transformer efficiency [2.3]"); p(M.srB(7.4), 1.49, 1, "SRM gap flux density [3.3]"); p(M.winding(3, 4, 7, 11).kw, -.136, 2, "11th winding factor [5.3]"); p(M.winding(3, 4, 7, 13).kw, -.038, 3, "13th winding factor [5.3]");
  p(M.imAt(1).T, 43.06, 1, "starting torque [6.3]"); p(M.imAt(1, { f: 5, v: .1 }).T, 28.12, 1, "starting torque at 5 Hz [6.3]"); p(M.imAt(1, { f: 75, v: 1.5 }).T, 31.21, 2, "starting torque at 75 Hz [6.3]"); p(M.imAt(1).Iph, 41.91, 3, "starting current [6.3]");
  // Table 6.3 with its misprints corrected, see the chapter's notes on the book
  for (const [k, T] of [[5, 150.3], [3, 145.33], [2, 139.39], [1.5, 133.72], [1.2, 128.32], [1, 123.17], [.8, 115.9], [.6, 105.07], [.4, 87.26], [.2, 55.12], [.1, 30.23]]) p(M.imBreakdown({ f: 50 * k, v: k }).T, T, 1, `breakdown torque at k = ${k} [T6.3]`);
  { const g = M.sgAt(11700, 18 * RAD, false); p(g.Ia, 282.46, 1, "generator current [7.2]"); p(g.pf, .753, 1, "generator power factor [7.2]"); p(g.P / 1e6, 5.083, 1, "generator power [7.2]"); p(M.sgAt(11700, Math.PI / 2, false).Ia, 832.66, 1, "current at pull-out [7.2]"); }
  // field, currents and torque agree: energy balance in the DC and brushless machines
  { const q = M.dcSolve("sep", 220, .8, .2, 120); p(q.Pin, q.Pout + q.heat, .01, "DC power balance"); const b = M.imAt(.03); p(b.T * 2 * Math.PI * b.ns / 60 * .03, b.P2w, 1.5, "rotor loss is slip times air-gap power"); }
  // each simulator at every end of every control: readings, bench drawing and curve
  const svg = () => { const c = [{ innerHTML: "" }, { innerHTML: "" }, { innerHTML: "" }]; return { children: c, set innerHTML(v) {} }; }, el = { clientWidth: 600, firstElementChild: { set innerHTML(v) { ok(!broken.test(v), "phasor drawing"); }, setAttribute() {} }, lastElementChild: {} };
  for (const c of COURSE) {
    const sim = sims[c.kind], sets = [{}], views = sim.views ? Object.keys(sim.views) : [0]; for (const q of sim.ctl) for (const v of q.bool ? [false, true] : [q.a, q.b]) sets.push({ [q.k]: v }, ...(sim.ctl.filter((x) => x.bool && x !== q).map((x) => ({ [q.k]: v, [x.k]: true }))));
    for (const set of sets) for (const view of views) {
      const s = { ...sim.init, view: view || undefined }, tag = `${c.id} ${JSON.stringify(set)} ${view || ""}`; sim.set?.(s, "init"); for (const k in set) { s[k] = set[k]; sim.set?.(s, k); }
      const b = svg(), bench = Bench.mount(b); for (let i = 0; i < 40; i++) sim.step(s, sim.get(s), .03); const o = sim.get(s); bench.draw(c.kind, ...sim.bench(s, o));
      ok(!broken.test(b.children.map((x) => x.innerHTML).join("")), `${tag}: bench`); ok(!broken.test(JSON.stringify(sim.read(s, o))), `${tag}: readings`); const g = sim.chart(s, o, el); if (g) ok(g.series.every((q) => q.pts.length && q.pts.every((z) => z.every((n) => !Number.isNaN(n)))), `${tag}: curve`);
    }
    // each experiment starts unsolved
    c.goals.forEach((g, i) => { const s = { ...sim.init, ...g.init }; sim.set?.(s, "init"); ok(!g.ok(s, sim.get(s)), `${c.id} experiment ${i + 1} is solved before it starts`); for (const k in g.init) ok(k in sim.init, `${c.id} experiment ${i + 1}: unknown setting ${k}`); });
    // random problems: finite answer, and the last bold step shows that answer
    const pick = (a, b, s) => +(a + Math.floor(Math.random() * (Math.round((b - a) / s) + 1)) * s).toFixed(6);
    for (const k of c.calcs) for (let i = 0; i < 300; i++) { const q = k.gen(pick), text = q.q + q.s.join(" "); if (!Number.isFinite(q.a) || broken.test(text)) { ok(false, `${c.id} "${k.t}": ${text.slice(0, 160)}`); break; } const shown = [...q.s.join(" ").matchAll(/<b>([^<]*)<\/b>/g)].map((m) => parseFloat(m[1].replace(/,/g, "").replace("−", "-"))); if (!shown.some((v) => Math.abs(v - q.a) <= Math.abs(q.a) * .006 + 1e-9)) { ok(false, `${c.id} "${k.t}": steps show ${shown}, answer is ${q.a}`); break; } }
    c.quiz.forEach(([q, o, why], i) => ok(o.length === 4 && new Set(o).size === 4 && why, `${c.id} question ${i + 1}: needs four different answers and a reason`));
    for (const [h] of c.also) ok(known(h), `${c.id}: link to #${h} goes nowhere`);
  }
  // each experiment can be solved: settings that do it
  const solve = { energy: [{ i1: 0, deg: 45 }, { round: true, deg: 90 }, null], transformers: [{ load: 61 }, { load: 100, pf: .91, lead: true }, { pf: .41 }], srm: [{ on: -30, dwell: 30 }, { on: 0, dwell: 30 }, { i: 7.1 }], dc: [{ V: 116 }, { Rx: .95 }, { series: true, T: 40 }], windings: [{ p: 3 }, { y: 5 }, { p: 4, q: 3, y: 7 }], induction: [{ r2: 6.5 }, { T: 38 }, { T: -40 }], synchronous: [{ P: 6, Ef: 9 }, { P: 0, Ef: 12 }, null], brushless: [{ V: 42, T: 2.1 }, null, { adv: 60 }] };
  for (const c of COURSE) solve[c.id].forEach((q, i) => { if (!q) return; const sim = sims[c.kind], s = { ...sim.init, ...c.goals[i].init, ...q }; if (c.kind === "sync") sim.set(s, "init"); ok(c.goals[i].ok(s, sim.get(s)), `${c.id} experiment ${i + 1} can't be solved with ${JSON.stringify(q)}`); });
  // the three that need motion
  { const sim = sims.device, s = { ...sim.init, ...COURSE[0].goals[2].init, travel: 0 }; sim.set(s, "free"); s.free = true; const run = () => { for (let i = 0; i < 1500; i++) sim.step(s, 0, .03); }; run(); near(Math.abs(s.deg), 180, 2, "salient rotor settles at 180 degrees"); s.round = true; sim.set(s, "round"); run(); ok(COURSE[0].goals[2].ok(s), "round rotor comes home to 0 degrees"); }
  { const sim = sims.sync, s = { ...sim.init, ...COURSE[6].goals[2].init }; sim.set(s, "init"); const run = (n) => { for (let i = 0; i < n; i++) sim.step(s, 0, .03); }; s.Ef = 5; run(400); ok(s.everSlipped && s.slip, "weak field slips a pole"); s.Ef = 14; run(1500); ok(COURSE[6].goals[2].ok(s, sim.get(s)), "strong field pulls it back into step"); }
  { const sim = sims.bldc, s = { ...sim.init, ...COURSE[7].goals[1].init }; sim.set(s, "hand"); for (let k = 0; k < 12; k++) { s.step = (s.step + 1) % 6; for (let i = 0; i < 60; i++) sim.step(s, 0, .03); } ok(Math.abs(s.handTravel) >= 355, "twelve steps by hand make one turn, got " + s.handTravel); }
  return { COURSE };
}
