// Compares the model with the answers printed in the book, then sweeps every input.
// Run: node tests/book-values.mjs
import * as M from "../src/model.mjs";
import { CONTROLS, defaults } from "../src/controls.mjs";
let pass = 0, fail = 0; const differs = [];
const near = (name, got, book, tol) => { const ok = Math.abs(got - book) <= tol; ok ? pass++ : fail++; if (!ok) console.log("FAIL", name, "model", got, "book", book); };
const yes = (name, ok) => { ok ? pass++ : fail++; if (!ok) console.log("FAIL", name); };
// A known book error. The test passes only if the model and the page still disagree in the way recorded.
const differ = (name, got, model, book, tol) => { const ok = Math.abs(got - model) <= tol && Math.abs(got - book) > tol; ok ? pass++ : fail++; differs.push(`${name}: book ${book}, model ${+got.toPrecision(5)}`); if (!ok) console.log("FAIL", name, got); };

// Levels
near("p51 -10 dBm0 at -22 dBr", M.levels({ s0: -10, lx: -22, noise: -60, n: 1 }).at, -32, 1e-9);
near("p634 -20 dBm at -6 level", M.levels({ s0: -20, lx: -6, noise: -60, n: 1 }).at, -26, 1e-9);
near("p625 +3 and +6 dBm", M.combineDbm([3, 6]), 7.76, 0.005);
near("p625 12 channels at -16 dBm", M.levels({ s0: -16, lx: 0, noise: -60, n: 12 }).total, -5.21, 0.005);
near("p625 +13 dBm in mW", M.fromDb(13), 20, 0.06);
// Loop
near("p95 total 2400 ohm", 48 / M.LOOP.iMin, 2400, 1e-9);
near("p95 wire 1700 ohm", M.loop({ awg: 26, kft: 10, volts: 48, loaded: false }).rMax, 1700, 1e-9);
near("p96 26 gauge signaling limit", M.loop({ awg: 26, kft: 10, volts: 48, loaded: false }).sigLimit, 20.359, 0.0005);
near("p96 wire diameter", M.wireDiameterInches(100), 0.0331, 0.00005);
for (const [g, k, t] of [[28, 13.0, 0.05], [26, 15.68, 0.01], [24, 19.51, 0.01], [22, 25.0, 0.01], [19, 38.1, 0.05]]) near(`p97 ${g} gauge loss limit`, 8 / M.GAUGES[g].db, k, t);
near("p98 19H88 loss limit, km", 8 / M.GAUGES[19].dbKmH88, 30.77, 0.005);
const two = M.twoGauges({ kft: 32, limit: 1300, coarse: 32.4, fine: 51.9, coils: 5, coilOhm: 9 });
near("p100 24 gauge length", two.fine, 11.2, 0.05); near("p100 22 gauge length", two.coarse, 20.8, 0.05);
yes("p100 five load coils on 32 kft", M.coilCount(32) === 5);
// Trunks
near("p57 237 calls of 2.5 min", M.trunks({ calls: 237, hold: 2.5, n: 20, target: 0.01 }).a, 9.87, 0.006);
yes("p61 16.68 erlangs at 0.001 needs 30", M.trunksFor(16.67, 0.001) === 30);
for (const [n, p, a] of [[1, 0.02, 0.02], [10, 0.001, 3.09], [10, 0.01, 4.46], [20, 0.005, 11.09], [30, 0.001, 16.68], [30, 0.05, 24.8], [47, 0.001, 30.07], [47, 0.01, 35.21], [47, 0.05, 41.54], [48, 0.005, 34.25], [49, 0.01, 37.0], [49, 0.05, 43.54]]) near(`p62 table 4.1, ${n} trunks at ${p}`, M.loadFor(n, p), a, 0.006);
yes("p66 5 erlangs at 0.01 needs 11", M.trunksFor(5, 0.01) === 11);
yes("p66 20 erlangs at 0.01 needs 30", M.trunksFor(20, 0.01) === 30);
differ("p62 table 4.1, 37 trunks at 0.001 (erlangs)", M.loadFor(37, 0.001), 22.078, 22.03, 0.006);
differ("p66 trunks for 100 erlangs at 0.01", M.trunksFor(100, 0.01), 117, 120, 0);
differ("p65 erlangs carried by 47 trunks at 0.05", M.trunks({ calls: 41.54 * 60 / 2.5, hold: 2.5, n: 47, target: 0.05 }).carried, 39.46, 41.54, 0.01);
// Frames
const T1 = M.frame({ slots: 24, bits: 8, framing: 1, rate: 8000, signaling: "robbed" }), E1 = M.frame({ slots: 32, bits: 8, framing: 0, rate: 8000, signaling: "slot" });
near("p116 DS1 frame bits", T1.frameBits, 193, 0); near("p116 DS1 rate", T1.bps, 1544000, 0); near("p117 E1 frame bits", E1.frameBits, 256, 0); near("p117 E1 rate", E1.bps, 2048000, 0);
near("p109 DS1 gate, µs", T1.gateUs, 5.2, 0.01); near("p109 E1 gate, µs", E1.gateUs, 3.906, 0.001); near("p109 frame, µs", T1.frameUs, 125, 0); near("p112 doubling steps, dB", T1.stepGainDb, 6, 0.05);
near("p123 DS2 above four DS1, kbps", 6312 - 4 * T1.bps / 1000, 136, 1e-9);
// Slips
near("p144 0.37 ppm, slips in a day", M.slips({ far: "hold3", near: "perfect", opposed: true, days: 1, links: 1 }).slipped, 255, 0);
near("p142 two 1e-11 clocks, days per slip", M.slips({ far: "s1", near: "s1", opposed: true, days: 1, links: 1 }).everyDays, 70, 2.4);
near("p144 twelve links, days per slip", M.slips({ far: "s1", near: "s1", opposed: true, days: 1, links: 12 }).everyDays, 5.8, 0.25);
near("p144 four links, days per slip", M.slips({ far: "s1", near: "s1", opposed: true, days: 1, links: 4 }).everyDays, 17.5, 0.6);
// Echo
near("p190 20 ms needs 11 dB", M.curveLoss(20), 11, 0.3); near("p191 4 ms needs 4 dB", M.curveLoss(4), 4, 0.3);
near("p192 11 ms needs 7 dB", M.curveLoss(11), 7, 0.5);
near("p191 210 miles, ms", M.echo({ miles: 210, medium: "carrier", loss: 4, zl: 336 }).delay, 4, 1e-9);
near("p192 578 miles, ms", M.echo({ miles: 578, medium: "carrier", loss: 7, zl: 336 }).delay, 11, 0.02);
near("p631 700 on 600 ohm", M.returnLoss(600, 700), 22.28, 0.005);
differ("p632 return loss of 450 on 600 ohm (dB)", M.returnLoss(600, 450), 16.9, 7.36, 0.01);
// Microwave
near("p205 EIRP", M.toDb(1) - 3 + 34, 31, 1e-9);
near("p206 RSL", -121 + 31 - 5.6, -95.6, 1e-9);
near("p208 Eb", -89 - M.toDb(2.048e6), -152.11, 0.005);
near("p207 N0 for 2.1 dB", M.microwave({ miles: 21, ghz: 4.1, dish: 6.5, watts: 2, mod: "qam64", k: 1.33, nf: 2.1 }).n0, -201.9, 1e-9);
for (const [a, m] of [[0.9, 8], [0.99, 18], [0.999, 28], [0.9999, 38], [0.99999, 48]]) near(`p213 fade margin at ${a}`, M.fadeMargin(a), m, 0.45);
near("p213 nine hops", M.hopAvailability(0.9995, 9), 0.9999445, 1e-7);
for (const [o, d1, d2, f] of [["A", 3.5, 19, 30], ["B", 10, 12.5, 41], ["C", 17, 5.5, 36]]) near(`p202 0.6 Fresnel, obstacle ${o}`, 0.6 * M.fresnel(6, d1, d2), f, 0.7);
differ("p202 0.6 Fresnel, obstacle D (ft)", 0.6 * M.fresnel(6, 20, 2.5), 26.33, 25.2, 0.05);
differ("p202 earth bulge, obstacle B at K = 0.9 (ft)", M.earthBulge(10, 12.5, 0.9), 92.64, 91.7, 0.05);
near("p477 bulge at mid-path of 26.4 mi", M.earthBulge(13.2, 13.2, 1.33), 87.3, 0.1);
// Fiber
const F = M.fiber({ mbps: 140, window: 1550, gain: 40, margin: 4, width: 0.5, km: 161 });
near("p243 power budget", F.budget, 85.7, 1e-9); near("p244 left after connectors and margin", F.left, 80.7, 1e-9); near("p244 table length, km", F.lossKm, 161, 0); near("p244 splices and fiber, dB", F.loss, 80.25, 1e-9); near("p244 extra margin", F.spare, 0.45, 1e-9);
differ("p244 fiber length in the text (km)", F.lossKm, 161, 160, 0);
// Voice in packets
for (const [c, r] of [["g711", 96], ["g726", 64], ["g728", 48], ["g729", 40]]) near(`p390 ${c} packet rate`, ((M.CODECS[c].bytes + 40) * 8) / 10, r, 1e-9);
near("p392 raw packet, 80 bytes", M.voip({ codec: "g711", frames: 1, line: 1544, routers: 2, queue: 20, km: 1000 }).total, 128, 0);
near("p392 raw packet, 160 bytes", M.voip({ codec: "g711", frames: 2, line: 1544, routers: 2, queue: 20, km: 1000 }).total, 208, 0);
near("p393 packet time, 80 samples", M.packetMs(128, 64), 16, 1e-9); near("p393 packet time, 160 samples", M.packetMs(208, 64), 26, 1e-9);
// Cells
near("p477 a for 18 dB", M.ratioFor(18), 4.4, 0.02); near("p477 D for 6 mi", 6 * M.ratioFor(18), 26.4, 0.1); near("p460 channels", Math.floor(12500 / 30) - 21, 395, 0);
yes("p477 N = 3, 4, 7, 9, 12 tile the plane", [3, 4, 7, 9, 12].every(M.validCluster));
yes("p477 multiples do not always tile: 6, 8, 14 fail and 13 works", ![6, 8, 14].some(M.validCluster) && M.validCluster(13));
yes("p478 sector plans need 21 and 24 sets", M.cells({ n: 7, sectors: 3, radius: 6, slope: 4 }).sets === 21 && M.cells({ n: 4, sectors: 6, radius: 6, slope: 4 }).sets === 24);

// Numbers quoted in the lesson's predictions and questions
const run = (id, x) => M[id]({ ...defaults(id), ...x });
near("text: 800 calls on 30 trunks", run("trunks", { calls: 800 }).lost, 153, 0.5);
near("text: five groups of 10", 5 * M.loadFor(10, 0.01), 22.3, 0.05);
near("text: 1200 Mb/s, power", run("fiber", { mbps: 1200 }).lossKm, 136, 0); near("text: 1200 Mb/s, spread", run("fiber", { mbps: 1200 }).dispKm, 25, 0.5);
near("text: 1330 nm", run("fiber", { window: 1330 }).lossKm, 54, 0);
near("text: G.729 load", run("voip", { codec: "g729" }).rate, 46.4, 0.01); near("text: starting call", run("voip", {}).sum, 68.3, 0.05);
near("text: twice the frequency", run("microwave", { ghz: 8.2 }).rsl - run("microwave", {}).rsl, 6.02, 0.01);
near("text: twice the distance", run("echo", { miles: 1156 }).base, 12, 0.1);
near("text: pattern of 4", run("cells", { n: 4 }).ci, 13.8, 0.01); near("text: channels", run("cells", { n: 4 }).perCell, 98, 0);
near("text: half the radius", run("cells", { radius: 3 }).erlPerSqMi / run("cells", {}).erlPerSqMi, 4, 1e-9);
near("text: one clock off, days per slip", run("slips", { far: "s1", near: "perfect" }).everyDays, 145, 0.5);

// Sweep: every pair of controls across its full range, the others at the book's values
let states = 0, bad = 0;
const values = (c) => (c.options ? c.options.map((o) => o[0]) : [...Array(13)].map((_, i) => +(c.min + ((c.max - c.min) * i) / 12).toFixed(6)));
const allowNull = { slips: ["everyDays"], echo: ["rl", "base", "need", "margin", "path"] };
const mustBePositive = { levels: ["mw", "totalMw"], loop: ["r", "mA", "loss", "sigLimit", "lossLimit"], trunks: ["a", "carried"], frame: ["frameBits", "bps"], echo: ["delay"], microwave: ["tower", "avail"], fiber: ["budget", "bitPs"], voip: ["sum", "rate"], cells: ["d", "erl", "perSet"] };
function check(id, out, input) {
  states++;
  for (const [k, v] of Object.entries(out)) {
    const list = Array.isArray(v) ? v : [v];
    for (const x of list) if ((typeof x === "number" && !Number.isFinite(x)) || x === undefined || (x === null && !(allowNull[id] || []).includes(k))) { bad++; if (bad < 9) console.log("BAD", id, k, x, JSON.stringify(input)); }
  }
  for (const k of mustBePositive[id] || []) if (!(out[k] > 0)) { bad++; if (bad < 9) console.log("NOT POSITIVE", id, k, out[k], JSON.stringify(input)); }
  if (id === "trunks" && (out.b < 0 || out.b > 1 || out.carried > input.n + 1e-9 || Math.abs(out.each.reduce((s, x) => s + x, 0) - out.carried) > 1e-6)) { bad++; console.log("TRUNK SUM", JSON.stringify(input)); }
  if (id === "microwave" && (out.avail < 0 || out.avail > 1)) bad++;
  if (id === "slips" && (out.fill < -1e-6 || out.fill >= 1)) { bad++; console.log("FILL", out.fill); }
}
for (const [id, list] of Object.entries(CONTROLS)) for (let i = 0; i < list.length; i++) for (let j = i; j < list.length; j++) for (const a of values(list[i])) for (const b of values(list[j])) {
  const input = { ...defaults(id), [list[i].key]: a, [list[j].key]: b };
  check(id, M[id](input), input);
}
console.log(`${pass} checks passed, ${fail} failed. ${states} swept states, ${bad} bad.`);
console.log("Known differences from the book, all confirmed:\n  " + differs.join("\n  "));
process.exit(fail || bad ? 1 : 0);
