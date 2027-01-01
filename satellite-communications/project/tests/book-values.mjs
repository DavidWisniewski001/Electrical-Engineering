// Compares the model with the answers printed in the book, then sweeps every control. Run: node tests/book-values.mjs
import * as m from '../src/model.mjs';
let pass = 0, fail = 0; const differ = [];
const near = (what, got, book, tol) => { if (Math.abs(got - book) <= tol) pass++; else { fail++; console.log(`FAIL ${what}: model ${got}, book ${book}, allowed ${tol}`); } };
/** A printed value the model does not reproduce. ours is the correct figure, checked here so it cannot drift. */
const known = (where, printed, got, ours, tol, why) => { near(where + ' (corrected)', got, ours, tol); differ.push(`${where}: printed ${printed}, model ${+got.toFixed(4)}. ${why}`); };
/** The book adds terms already rounded to 0.1 and prints the sum. Repeat that sum exactly, then report how far the unrounded model is from it. */
const r1 = x => Math.round(x * 10) / 10, summed = [];
const chain = (what, terms, printed, model) => { near(what + ', sum of rounded terms', terms.reduce((a, t) => a + r1(t), 0), printed, 1e-6); const d = model - printed; if (Math.abs(d) > 0.05) summed.push(`${what}: printed ${printed}, model ${model.toFixed(2)}`); near(what + ', within the rounding of its terms', model, printed, 0.05 * terms.length); };
const book = m.bookInputs, run = (id, o = {}) => m.PROBLEMS[id].run({ ...book(id), ...o });


{ // Tables 2.6 and 2.7, page 59
  const o = run('orbit'); near('T2.7 semi-major axis', o.a, 42164.2, 0.05); near('T2.7 speed', o.speed, 3075, 0.5); near('period, s', o.period * 3600, 86164.1, 0.5);
  known('Table 2.7, ratio R0/RE', 6.614, m.R0 / m.RE, 5.6108, 0.0001, 'The printed figure is close to r/RE = 6.611. Page 60 uses RE/R0 = 0.178, which agrees with 5.61.');
  const rows = [[12, 20240, 1, 10.1, 10.0, 9.9, 9.3], [8, 13940, 2, 4.8, 4.7, 4.6, 4.2], [6, 10390, 3, 3.0, 2.9, 2.8, 2.5], [3, 4190, 7, 1.0, 1.0, 0.9, 0.6]];
  // Visible time, allowed 0.06 h. Four entries miss it. They are pinned to the model's own value and listed, not loosened.
  // Two more pass but are over half a printed digit (0.05 h) away, so they are listed too.
  const off = { '12/0': 10.188, '12/15': 10.122, '12/45': 9.393, '6/15': 2.974 }, close = ['8/45', '6/45'];
  const why = 'The book calls these times approximate and takes them from CCIR Report 215. No choice of horizon (0 to 5 deg), sidereal or solar day, whole-hour period or 6371 km earth radius gives every entry.';
  for (const [T, h, passes, ...seen] of rows) {
    near(`T2.6 period ${T} h`, run('orbit', { h }).period, T, 0.05); near(`T2.6 passes ${T} h`, run('orbit', { h }).passes, passes, 0.05);
    [0, 15, 30, 45].forEach((lat, j) => { const v = run('orbit', { h, lat }).visible, key = `${T}/${lat}`, name = `Table 2.6, ${T} h orbit at ${lat} deg, hours in view`;
      if (key in off) known(name, seen[j], v, off[key], 0.001, why); else { near(name, v, seen[j], 0.06); if (close.includes(key)) differ.push(`${name}: printed ${seen[j]}, model ${v.toFixed(3)}. Within 0.06 h, but not by rounding. ${why}`); } });
  }
}
{ // Sections 2.2.5.1 to 2.2.5.4, pages 60 and 61
  const e = run('look', { lat: 81.3 }), z = run('look', { lat: 0 });
  near('(2.62) largest ratio', e.ratio, 1.356, 0.001); near('largest loss, dB', e.extra, 1.3, 0.05); near('elevation at the edge', e.E, 0, 0.05); near('nadir angle at the edge', e.nadir, 8.7, 0.05); near('(2.65) cone angle', 2 * Math.asin(m.RE / m.RGEO) * 180 / Math.PI, 17.4, 0.05); near('largest latitude', m.orbit({ h: m.R0, lat: 0, emin: 0 }).reach, 81.3, 0.05);
  near('2R0', 2 * z.R, 71572.2, 0.05); near('shortest delay, ms', z.delay, 238, 0.7); near('longest delay, ms', e.delay, 278, 0.5);
  known('Page 61, 2Rmax in km', '83 352.60', 2 * m.look({ lat: m.orbit({ h: m.R0, lat: 0, emin: 0 }).reach, lon: 0 }).R, 83357.9, 0.5, 'Twice the square root of r squared less RE squared. The difference is 5 km in 83 000 and the delay is unchanged.');
  // Table 2.8, azimuth in each quarter; a = arctan(tan 20 / sin 40) = 29.52
  const a = Math.atan(Math.tan(20 * Math.PI / 180) / Math.sin(40 * Math.PI / 180)) * 180 / Math.PI;
  near('T2.8 north, east', m.look({ lat: 40, lon: 20 }).A, 180 - a, 1e-6); near('T2.8 north, west', m.look({ lat: 40, lon: -20 }).A, 180 + a, 1e-6); near('T2.8 south, east', m.look({ lat: -40, lon: 20 }).A, a, 1e-6); near('T2.8 south, west', m.look({ lat: -40, lon: -20 }).A, 360 - a, 1e-6);
}
{ // Sections 5.4.2 and 5.4.3, pages 172 to 174
  near('uplink dish gain', m.gainOf(0.6, 4, 14), 206340, 60); near('uplink dish gain, dBi', m.dB(m.gainOf(0.6, 4, 14)), 53.1, 0.05); near('uplink free space loss', m.freeSpace(40000, 14), 207.4, 0.05);
  const o = run('beam'); near('beam gain', o.G, 6650, 1); near('beam gain, dBi', o.GdB, 38.2, 0.05); near('downlink EIRP', o.eirp, 48.2, 0.05); near('downlink flux', o.flux, -114.8, 0.05); near('downlink free space loss', o.lfs, 206.1, 0.05); near('downlink dish gain', o.gr, 51.8, 0.05); chain('Section 5.4.3 received power, dBW', [o.eirp, -o.lfs, o.gr], -106.1, o.pr); near('downlink power, pW', o.pW, 25, 0.5);
  const up = m.dB(100) + m.dB(m.gainOf(0.6, 4, 14)) - m.freeSpace(40000, 14) + o.GdB; chain('Section 5.4.2 received power, dBW', [73.1, -m.freeSpace(40000, 14), o.GdB], -96.1, up); near('uplink power, pW', 10 ** (up / 10) * 1e12, 250, 10);
}
{ // Section 5.6.2, pages 187 to 190
  const o = run('uplink'); near('uplink LT', o.LT, 0.9, 0.05); chain('Section 5.6.2 EIRP, dBW', [20, o.G, -o.LT, -0.5], 71.7, o.eirp); near('uplink path loss', o.L, 207.7, 0.05); near('uplink receiver temperature', o.Te, 290, 2); near('uplink G/T', o.gt, 6.6, 0.05); chain('Section 5.6.2 C/N0, dBHz', [71.7, -o.L, o.gt, 228.6], 99.2, o.cn0); chain('Figure 5.24 carrier at the receiver, dBW', [71.7, -o.L, o.gr, -o.LR, -1], -101.8, o.cu); near('uplink N0', o.n0, -201, 0.05); chain('Figure 5.24 after the path, dBW', [71.7, -o.L], -136, o.steps[3]); chain('Figure 5.24 after the satellite dish, dBW', [71.7, -o.L, o.gr, -o.LR], -100.8, o.steps[4]);
}
{ // Section 5.5.5, page 186, and the station of section 5.6.3
  near('noise, no feeder loss', run('noise', { L: 0 }).T, 100, 1e-9); const o = run('noise'); near('noise, antenna part', o.sky, 39.7, 0.05); near('noise, feeder part', o.feeder, 59.6, 0.06); chain('Section 5.5.5 system temperature, K', [o.sky, o.feeder, 50], 149.3, o.T); near('noise of 0.1 dB', run('noise', { L: 0.1 }).feeder, 6.6, 0.05);
  const s = run('noise', { TA: 65, L: 0.5, Te: 75 }); near('station TD', s.T, 164.5, 0.1); near('station G/T', s.gt, 28.5, 0.05);
}
{ // Sections 5.6.3 and 5.7.4, pages 189 to 192, 209 and 210
  const d = run('rain', { A: 0 }); near('dry EIRP', d.eirp, 44.2, 0.05); near('dry path loss', d.L, 206.4, 0.05); near('dry dish loss', d.LR, 0.6, 0.05); near('dry receiver temperature', d.Te, 75, 0.2); near('dry TD', d.T, 164.5, 0.2); near('dry G/T', d.gt, 28.5, 0.05); chain('Section 5.6.3 C/N0, dBHz', [d.eirp, -d.L, d.gt, 228.6], 94.9, d.cn0);
  const w = run('rain'); near('rain TA', w.TA, 269, 0.5); near('rain TD', w.T, 346, 0.5); near('rain path loss', w.L, 213.4, 0.05); near('rain G/T', w.gt, 25.3, 0.05); near('rain C/N0', w.cn0, 84.7, 0.05);
  chain('Section 5.7.4.1 uplink C/N0 in rain, dBHz', [71.7, -217.7, 6.6, 228.6], 89.2, run('uplink').cn0 - 10);
  // Table 5.1: the fixed points are the table. The printed formulas between them should meet them.
  near('T5.1 12 to 15 GHz kH at 14', m.rainCoefficients(14).kH, 1.094e-5 * 14 ** 2.9977, 3e-4); near('T5.1 12 to 15 GHz aV at 14', m.rainCoefficients(14).aV, -0.743 * Math.log10(14) + 2.0018, 2e-3);
  known('Table 5.1, kV from 20 to 25 GHz, at 20 GHz', +(3.674e-5 * 20 ** 2.2041).toFixed(4), m.rainCoefficients(20).kV, 0.0691, 1e-9, 'The printed factor 3.674e-5 repeats the row above. The table\'s own value at 20 GHz needs about 9.4e-5.');
}
{ // Section 5.9.3, pages 221 to 225
  near('U at saturation', m.SAT.U, 97.6, 0.05); near('D at saturation', m.SAT.D, 97.6, 0.05); near('T at saturation', run('backoff', { ibo: 0 }).T, 94.6, 0.05);
  const o = run('backoff'); known('Page 224, input back-off for 80 dBHz', -16.4, m.solveIbo(80), -16.55, 0.01, 'The book solves by numbers and stops early: -16.4 dB gives 80.1 dBHz. Its own equation, with 10 to the 1.76, is met at -16.55 dB, where the output back-off is -10.93 dB, not -10.8.'); near('OBO', o.obo, -10.8, 0.05); near('U', o.U, 81.2, 0.05); near('D', o.D, 86.8, 0.06); known('Page 224, overall ratio at -16.4 dB', 80, o.T, 80.13, 0.02, 'Follows from the line above.');
  const u = run('backoff', { up: 6 }); near('uplink rain OBO', u.obo, -16.5, 0.06); near('uplink rain U', u.U, 75.2, 0.05); near('uplink rain D', u.D, 81.1, 0.06); near('uplink rain T', u.T, 74.2, 0.06);
  const d = run('backoff', { down: 8 }); near('downlink rain D', d.D, 78.8, 0.06); near('downlink rain T', d.T, 76.8, 0.06); near('downlink rain, new IBO', m.solveIbo(80, 8), -13, 0.06); near('new OBO', m.obo(-13), -7.7, 0.06); near('new U', -13 + m.SAT.U, 84.6, 0.05); near('new D', m.obo(-13) + m.SAT.D - 8, 81.9, 0.06);
  let best = [0, -99]; for (let ibo = -25; ibo <= 0; ibo += 0.1) { const T = run('backoff', { ibo, carriers: 'two' }).T; if (T > best[1]) best = [ibo, T]; } if (best[0] < -3 && best[0] > -16) pass++; else { fail++; console.log('FAIL best back-off outside the range drawn in Figure 5.35', best); }
  console.log(`Two carriers (added model): best input back-off ${best[0].toFixed(1)} dB, C/N0 ${best[1].toFixed(1)} dBHz. Figure 5.35 marks -3 to -16 dB.`);
}
{ // Sections 6.6.5.3 and 6.7.5.3, pages 271, 281 and 282
  near('TDMA cost per burst', 688 / m.tdma(50, 688, 2).room, 2.85e-3, 5e-6); near('TDMA at 50', run('share').tEff, 85.2, 0.05); near('spreading ratio', m.cdma(9.6).gain, 563, 0.6);
  for (const [eb, n, rate, eff] of [[8.4, 82, 5.3, 15], [9.6, 62, 4.0, 11], [10.5, 51, 3.3, 9]]) { const c = m.cdma(eb); near(`CDMA users at ${eb} dB`, c.users, n, 0); near(`CDMA rate at ${eb} dB`, c.users * 0.064, rate, 0.06); near(`CDMA efficiency at ${eb} dB`, c.eff * 100, eff, 0.5); }
  known('Figure 6.9 caption, single access capacity in Mbit/s', 120, 1.5 * 36, 54, 1e-9, 'The box in the figure and the text of page 259 both give 54 Mbit/s. The caption repeats a TDMA figure.');
}
{ // Sections 2.2.5.5 and 10.4.4, pages 62 to 64 and 578 to 580
  const o = run('eclipse'); near('longest eclipse without penumbra', o.full, 69.6, 0.1); near('longest eclipse', o.minutes, 71.5, 0.15); near('last eclipse, sun at', Math.asin(m.RE / m.RGEO) * 180 / Math.PI, 8.7, 0.05); near('(2.66) constant', Math.sqrt(1 - (m.RE / m.RGEO) ** 2), 0.9885, 5e-5);
  known('Page 62, eclipse formula, minutes', '12.4/360 x 1436 = 69.6', 17.4 / 360 * 1436, 69.4, 0.05, 'The angle has to be 17.4 degrees, as in Figure 2.29: 12.4 gives 49.5 minutes. With 17.4 the product is 69.4; four minutes per degree gives the printed 69.6.');
  let edge = 0; while (m.sunAt(edge) < 8.7) edge += 0.1; near('days from equinox to last eclipse', edge, 22.5, 1);
  known('Page 580, battery cells', 52, m.eclipse({ sun: 0, P: 4000, n: 52 }).min, 53, 0, 'The sum is 52.24. The book rounds down; 52 cells reach 80.4% discharge in 1.2 h, so 53 are needed to stay at 80%. The spare cells the book adds cover it.');
  near('battery cells before rounding', o.exact, 52, 0.25); near('energy to store', 4800 / 0.8 / 0.95, 6315, 1); near('battery mass', o.mass, 115, 0.3); near('section voltage', 26 * m.cell.V, 33.8, 1e-9);
  near('solar flux, W/m2', 1370 * 0.89, 1219.3, 0.05); known('Page 578, solar flux in W/m2', 123, 1370 * 0.89, 1219.3, 0.05, 'A digit is missing: 1370 x 0.89 is about 1219. The later sums use 1370 x 0.89.');
  known('Page 579, cells on the spinning satellite', '78 650 (then 79 750)', m.solarCells({ P: 2000, loss: 0.22, eff: 0.14, wiring: 0.9, area: 4e-4, form: Math.PI }), 131084, 50, 'The mass on the same page uses 131 084, and only that gives the printed 62 m2.');
  near('cells on the three-axis satellite', m.solarCells({ P: 6000, loss: 0.28, eff: 0.13, wiring: 0.88, area: 8e-4 }), 74678, 10);
  known('Page 579, panel mass in kg', 129.6, 74678 * 1.2e-3 + 66.4 * 0.6, 129.45, 0.01, 'A rounding slip.');
}
{ // Table 13.2 and section 13.3.3.4, pages 684, 685 and 690
  for (const [U, T, life, Pf, rate, A, rate2, A2] of [[5, 10, 3.9, .393, .28, .972, .56, .9985], [7, 20, 5.9, .295, .19, .986, .38, .9996], [10, 20, 7.9, .395, .14, .986, .28, .9996]]) { const f = m.fleet({ U, T }); near(`T13.2 ${U} life`, f.life, life, 0.05); near(`T13.2 ${U} Pf`, f.Pf, Pf, 0.0016); near(`T13.2 ${U} rate`, f.rate, rate, 0.005); near(`T13.2 ${U} A`, f.A, A, 0.0005); near(`T13.2 ${U} rate with spare`, f.rate2, rate2, 0.006); near(`T13.2 ${U} A with spare`, f.A2, A2, 0.00006); }
  known('Page 684, months lost in 10 years', 34, (1 - 0.972) * 120, 3.36, 0.001, 'The decimal point is missing.');
  const o = run('spare'); near('RA', o.RA, 0.93765, 2e-5); near('Rsw', o.sw, 0.99563, 5e-6); near('R', o.withSpare, 0.92947, 2e-5); near('one amplifier', o.one, 0.81752, 1e-5); near('four in series', 0.98 ** 4, 0.922, 0.0005);
  near('(13.29) tends to the Poisson form', run('spare', { lr: 0.01 }).RA, o.RA, 1e-5);
}

// Sweep: 13 values of each input against 13 of every other, all switches, then checks on what is physically possible.
let states = 0; const bad = (id, i, why) => { fail++; if (fail < 20) console.log('FAIL sweep', id, why, JSON.stringify(i)); };
const inRange = { orbit: o => o.period > 0 && o.area > 0 && o.area < 50 && o.reach > 0 && o.visible >= 0, look: o => o.R >= m.R0 - 1e-6 && o.A >= 0 && o.A <= 360 && o.E <= 90, beam: o => o.pW > 0 && o.D > 0 && o.across > 0, uplink: o => o.T >= 290 && o.LT <= 3 && o.LR <= 3.0001, noise: o => o.T > 0 && Math.abs(o.sky + o.feeder + o.rx - o.T) < 1e-9,
  rain: o => o.drop >= -1e-9 && o.TA < 330 && o.rate >= 0, backoff: o => o.obo <= 1e-9 && o.T <= Math.min(o.U, o.D) + 1e-9, share: o => o.tEff >= 0 && o.tEff <= 100 && o.cEff > 0 && o.cEff < 100, eclipse: o => o.minutes >= 0 && o.minutes < 73 && o.dod >= 0 && o.dod <= 100, spare: o => o.R > 0 && o.R <= 1 && o.RA >= o.bare - 1e-12 && o.withSpare <= o.RA };
for (const [id, p] of Object.entries(m.PROBLEMS)) {
  const keys = Object.keys(p.inputs), vals = keys.map(key => { const s = p.inputs[key]; return s.options ?? Array.from({ length: 13 }, (_, j) => s.min + (s.max - s.min) * j / 12).concat(s.book); });
  const go = i => { states++; let o; try { o = p.run(i); } catch (e) { return bad(id, i, e.message); } for (const [key, v] of Object.entries(o)) if (typeof v === 'number' && !Number.isFinite(v) && !(id === 'orbit' && key === 'visible' && o.fixed) && !(id === 'backoff' && key === 'IM' && i.carriers === 'one')) bad(id, i, `${key} is ${v}`); if (!inRange[id](o)) bad(id, i, 'impossible state'); };
  const walk = (j, i) => { if (j === keys.length) return go(i); const list = keys.length > 4 && vals[j].length > 5 ? vals[j].filter((_, q) => q % 3 === 0 || q === 13) : vals[j]; for (const v of list) walk(j + 1, { ...i, [keys[j]]: v }); };
  walk(0, {});
}
for (let f = 10; f <= 30; f += 0.5) for (let E = 5; E <= 90; E += 5) for (let rate = 0; rate <= 150; rate += 10) for (const lat of [0, 20, 45]) { states++; const a = m.rainFade({ rate, f, E, lat }); if (!(a >= 0 && a < 1000)) bad('rainFade', { rate, f, E, lat }, a); }
console.log(`${pass} checks passed, ${fail} failed. ${states} swept states.`);
console.log(`Sums the book makes from terms rounded to 0.1, where the unrounded model differs by more than 0.05 (${summed.length}):`); for (const d of summed) console.log(' - ' + d);
console.log(`Printed values the model does not reproduce (${differ.length}):`); for (const d of differ) console.log(' - ' + d);
process.exit(fail ? 1 : 0);
