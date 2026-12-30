// AC or DC lines: every number on that page, and the DC link on page 1, comes from here.
const HD = { tech: "lcc", mode: "ac", mm: 28, hz: 60, km: 300, link: "bi", lost: false, cable: 50, sea: false, dist: 400, pole: true };
const HV = (() => {
  const w = TAU * 60, G = {};
  G.V = 500; G.P = 3000; G.KM = 900; G.R = .006; G.I = G.P / (2 * G.V) * 1e3;              // example link: ±500 kV, 3,000 MW, 900 km, ohms per km for each pole
  G.LCC = .007; G.MMC = .01;                                                               // loss in one station, share of the power
  G.lossLine = 2 * G.I ** 2 * G.R * G.KM / 1e6;                                             // MW
  G.station = () => HD.tech === "lcc" ? G.LCC : G.MMC;
  G.lossAll = () => G.lossLine + 2 * G.station() * G.P;
  G.Iac = G.P * 1e3 / (R3 * 500);                                                          // 500 kV grid at each end, amps
  G.Q = .5 * G.P; G.pf = G.P / Math.hypot(G.P, G.Q); G.lag = Math.atan2(G.Q, G.P);          // reactive power a thyristor station draws: half the real power
  G.Vv = G.V / 2 / (3 * R2 / PI) / .906;                                                   // valve side, phase to phase, kV: two six-pulse groups in series, 15° delay, 6% commutation drop
  /* six-pulse and twelve-pulse waves. a = angle */
  const six = (a) => { const s = PI / 3, u = ((a % s) + s) % s; return Math.cos(u - s / 2); };
  G.p6 = (a) => six(a) * PI / 3; G.p12 = (a) => (G.p6(a) + G.p6(a + PI / 6)) / 2;             // both average 1
  const blk = (a) => { const c = Math.cos(a); return Math.abs(c) >= .5 ? Math.sign(c) : 0; };
  const dlt = (a) => { const u = ((a + PI) % TAU + TAU) % TAU - PI, m = Math.abs(u), s = m > PI / 2 ? -1 : 1, q = m > PI / 2 ? PI - m : m; return s * (q < PI / 6 ? 2 : 1) / R3; };
  G.star = blk; G.delta = dlt; G.i12 = (a) => (blk(a) + dlt(a)) / 2;                         // supply current of the two groups, peak near 1
  G.K1 = 2 * R3 / PI;                                                                      // fundamental of blk, dlt and i12
  G.harm = (f, n) => { let s = 0, c = 0; const N = 7200; for (let i = 0; i < N; i++) { const a = TAU * (i + .5) / N; s += f(a) * Math.sin(n * a); c += f(a) * Math.cos(n * a); } return Math.hypot(s, c) * 2 / N; };
  G.L0 = .025; G.L1 = .29; G.ripV = 2 / (12 * 12 - 1) * G.V * 1e3;                            // henry: left over without a reactor, and in the reactor
  G.rip = (L) => G.ripV / (12 * w * L);                                                    // amps, peak
  G.N = 12; G.mmc = (a) => Math.round(Math.sin(a) * G.N / 2) / (G.N / 2);                    // staircase, modules per arm in the drawing
  /* electric field at the wire surface, kV/cm. n wires of radius r (m) on a square of side s, height h */
  G.field = (n, r = .014, s = .45, h = 18) => { const R = s / R2, q = n > 1 ? (n * r * R ** (n - 1)) ** (1 / n) : r; return G.V / (n * r * 100 * Math.log(2 * h / q)) * (n > 1 ? 1 + (n - 1) * r / R : 1); };
  /* the wire itself: aluminum */
  G.skinAt = (hz) => Math.sqrt(2.82e-8 / (PI * hz * 4e-7 * PI)) * 1e3; G.skin = G.skinAt(60);  // mm
  G.X = (mm, hz = 60) => mm / 2 / G.skinAt(hz);
  /* a long line with nothing connected at the far end, and how much of a cable its own charging uses up */
  G.LAM = 2.94e5 / 60;                                                                     // km
  G.rise = (km) => 1 / Math.cos(TAU * km / G.LAM);
  G.icKm = w * .2e-6 * 345e3 / R3; G.icMax = 1000 / G.icKm;                                 // 345 kV cable, 0.2 µF per km, 1,000 A rating
  G.left = (km) => km >= G.icMax ? 0 : Math.sqrt(1 - (km / G.icMax) ** 2);
  G.used = (km) => Math.min(1, km / G.icMax);                                              // charging current is a quarter cycle ahead of the load, so used² + left² = 1
  /* what is left of each kind of link when one converter or its line is out. MW for the 500 kV, 3,000 A example */
  G.LINKS = { b2b: { full: 1500, lost: 0 }, mono: { full: G.P / 2, lost: 0 }, bi: { full: G.P, lost: G.P / 2 } };
  /* cost index: the stations are the starting height, the line is the slope. Shapes, not prices */
  const C = { land: [30, .16, 100, .06, 2000], sea: [30, 2.2, 100, .8, 150] };
  G.cost = (d, sea) => { const c = C[sea ? "sea" : "land"]; return { ac: c[0] + c[1] * d, dc: c[2] + c[3] * d }; };
  G.even = (sea) => { const c = C[sea ? "sea" : "land"]; return (c[2] - c[0]) / (c[1] - c[3]); }; G.dmax = (sea) => C[sea ? "sea" : "land"][4];
  /* page 1: the separate HVDC system. ±320 kV, 900 MW, 100 km of cable and 600 km of line at 0.01 ohm per km for each wire, module stations */
  const o = G.OFF = { V: 320, P: 900, sea: 100, land: 600 }; o.I = o.P * 1e3 / (2 * o.V); o.line = 2 * o.I ** 2 * .01 * (o.sea + o.land) / 1e6; o.out = o.P - o.line - 2 * G.MMC * o.P;
  /* for the comparison chart: the AC system's 500 MW by DC, same peak voltage to ground and same wire */
  G.link = (kv, km = KM) => { const v = kv * R2 / R3, i = PLANT_W / (2 * v * 1e3), line = 2 * i * i * OHM_KM * km, st = 2 * G.LCC * PLANT_W; return { v, i, line, st, pct: (line + st) / PLANT_W * 100 }; };
  G.acPct = (kv, km = KM) => 3 * (PLANT_W / (R3 * kv * 1e3)) ** 2 * OHM_KM * km / PLANT_W * 100;
  G.evenLoss = (kv) => 2 * G.LCC * 100 / ((G.acPct(kv) - G.link(kv).line / PLANT_W * 100) / KM);  // km where the two losses match
  return G;
})();
