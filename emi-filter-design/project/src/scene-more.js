/* Figures for the problems in content-more.js. Same rules as scene.js. */
Object.assign(SCENES, {
  supply(i, o, B) {
    const b = bench({ x: -138, y: -70, w: 276, d: 140, r: 6 }, 54);
    b.base(); b.trace([[-70, -18], [104, -18]], 7); b.trace([[-70, 22], [104, 22]], 7); b.flow([[-70, -18], [36, -18], [36, 22], [-70, 22]]);
    /* the supply: a vented box */
    const box = { x: -128, y: -34, w: 46, d: 70, r: 2 };
    b.put(-105, 1, `<g class="tin">` + b.S(K.slabOf(box, 0, 34, b.P, 3, 0.8), { tone: "hi", inner: b.Ln(K.sideSeam(box, 6, b.P, 3) + K.sideSeam(box, 29, b.P, 3), { tone: "faint" }) }) + "</g>" +
      [-118, -111, -104, -97].map((x) => b.S(K.slabOf({ x, y: -22, w: 2.6, d: 46, r: 1.2 }, 34, 0.5, b.P, 4), { tone: "lo" })).join(""));
    const Ro = side(i.L, 176.8e-6, 19, 0.55, 1.4), t = b.toroid(-44, -18, { Ro, Ri: Ro * 0.54, h: Ro * 0.52, wire: 2, windings: [{ ...FULL[0], n: turnsFor(i.L, 176.8e-6, 20) }] });
    b.ghostRing(36, 24, 16); b.axial(36, -8, 4.6, 14, { z: 8, along: "y", bands: [[0.16, "bandhot"], [0.4, "bandlite"], [0.64, "bandhot"]] });
    const tc = b.can(36, 30, side(o.C, B.C, 14, 0.45, 1.5), side(o.C, B.C, 28, 0.45, 1.4)), m = b.meter(96, 0, o.peak / (i.R * 1.6), 1 / 1.6, 25);
    b.lamp(122, -50, o.peak <= i.R); b.ruler(-50, 55, 110); b.plate(70, 50); b.vias(-10, -58, 10, 3); [-70, -56, -20, -8].forEach((x) => b.chip(x, 44)); b.ic(62, -48); b.chip(10, -46);
    b.tag([-105, 0, 38], "supply"); b.tag([-44, -18, t + 8], mark("L", i.L, 176.8e-6), off(i.L, 176.8e-6)); b.tag([36, -14, 13], "R"); b.tag([36, 30, tc], mark("C", o.C, B.C), off(o.C, B.C)); b.tag([96, 0, m + 16], "peak Ω", o.peak > i.R);
    return b.draw(T.p.supply.alt);
  },
  rectifier(i, o, B) {
    const b = bench({ x: -138, y: -72, w: 276, d: 144, r: 6 }, 54), w = cl(2 + Math.sqrt(o.Ipk), 3, 13);
    b.base(); b.trace([[-106, -20], [-62, -20]], w); b.trace([[-106, 20], [-62, 20]], w); b.trace([[-46, -30], [56, -30], [56, -10]], w); b.trace([[-46, 30], [56, 30], [56, 10]], 7); b.flow([[-106, -20], [-62, -20]]); b.flow([[-46, -30], [18, -30], [18, 30], [-46, 30]]);
    b.terminal(-112, 0, 3); [[-62, -34], [-62, -12], [-62, 12], [-62, 34]].forEach(([x, y]) => b.axial(x, y, 3.8, 12, { z: 7, cls: "tvs", bands: [[0.72, "bandlite"]] }));
    b.ghostRing(8, 0, 21); const tc = b.can(8, 0, side(i.C, 1e-3, 20, 0.5, 1.45), side(i.C, 1e-3, 40, 0.5, 1.25));
    b.axial(58, 0, side(1 / i.RL, 1 / 22, 6, 0.6, 1.6), 22, { along: "y", z: 12, bands: [[0.2, "bandhot"], [0.45, "bandlite"], [0.7, "bandhot"]] }); const m = b.meter(102, 8, o.Ipk / 60, null, 25);
    b.ruler(-54, 56, 110); b.plate(72, 52); b.vias(-30, -62, 10, 3); [-96, -84, 34, 46].forEach((x) => b.chip(x, x < 0 ? 46 : 46)); b.ic(96, -50); b.can(66, -50, 6, 14); b.chip(120, -34);
    b.tag([-112, -4, 22], "AC line"); b.tag([-62, -40, 13], "diodes"); b.tag([8, 0, tc], mark("C", i.C, 1e-3), off(i.C, 1e-3)); b.tag([58, -18, 20], mark("load", 1 / i.RL, 1 / 22), off(i.RL, 22)); b.tag([106, 4, m + 15], mark("peak A", o.Ipk, B.Ipk), off(o.Ipk, B.Ipk));
    return b.draw(T.p.rectifier.alt);
  },
  spectrum(i, o, B) {
    const b = bench({ x: -140, y: -66, w: 280, d: 132, r: 6 }, 66);
    b.base(); b.trace([[-108, -14], [-66, -14], [-66, 14], [128, 14]], 6); b.sink(-108, -30, 6, 30);
    /* one pipe per harmonic, height in dB above 40 dBµA */
    const N = [1, 2, 3, 5, 8, 13, 21, 34, 55, 89], x = (k) => -46 + k * 18.5;
    const h = (q, n) => cl((M.db(M.envelope(n * q.f, q) / 1e-6) - 35) * 0.72, 1.5, 72);
    N.forEach((n, k) => {
      const z = h(o.q, n), z0 = h(B.q, n), lit = k === N.length - 1;
      b.put(x(k), 14, b.S(K.cylinder(x(k), 14, 7.6, 0, 2, b.P, 28), { tone: "mid" }) + `<g class="${z < z0 - 0.6 || z > z0 + 0.6 ? "coil" : "can"}">` + b.S(K.cylinder(x(k), 14, 5.6, 2, z, b.P, 32, 0.7), { tone: "hi", inner: b.Ln([0.25, 0.5, 0.75].map((f) => K.sideArc(x(k), 14, 5.6, 2 + z * f, b.P, 20)).join(""), { tone: "lo" }) }) + "</g>" + b.Ln(K.ring(x(k), 14, 3.6, 2 + z, b.P, 22), { tone: "lo" }) + (z0 > z + 0.6 ? b.Ln(K.ring(x(k), 14, 5.6, 2 + z0, b.P, 26), { tone: "hi", dashed: true }) : ""));
    });
    b.ruler(-70, 38, 200); b.plate(-130, 40); b.vias(-40, -52, 16, 4); b.ic(-30, -34); b.ic(110, -44); [0, 14, 28, 60, 74].forEach((c) => b.chip(c, -26)); b.can(90, -30, 6, 14); b.chip(-116, 24); b.chip(-116, 32);
    b.tag([-118, -30, 32], mark("edge time", i.tr, 4e-7), off(i.tr, 4e-7)); b.tag([x(0), 14, h(o.q, 1) + 2], u(i.f, "Hz")); b.tag([x(9), 14, h(o.q, 89) + 4], u(89 * i.f, "Hz"));
    return b.draw(T.p.spectrum.alt);
  },
  foil(i, o) {
    const b = bench({ x: -140, y: -66, w: 280, d: 132, r: 6 }, 58);
    b.base("steel"); const P = b.P, wd = cl(20 + i.w * 34, 22, 78), r = cl(9 + Math.sqrt(i.len * i.t * 12) * 26, 12, 30), y0 = -wd / 2, X0 = -84, X1 = 104;
    /* the unrolled strip, a film under it, and its margin line */
    const film = { x: X0, y: y0 - 4, w: X1 - X0 + 8, d: wd + 8, r: 1 }, al = { x: X0, y: y0 + (i.ext ? 4 : 0), w: X1 - X0, d: wd + (i.ext ? 2 : 0), r: 0.6 };
    b.floor.push(`<g class="film">` + b.S(K.slabOf(film, 0, 0.7, P, 3), { tone: "mid" }) + `</g><g class="bandlite">` + b.S(K.slabOf(al, 0.7, 0.8, P, 2), { tone: "hi" }) + "</g>" + b.Ln(K.lineOnTop([X0, y0 + 6], [X1, y0 + 6], 1.5, P), { tone: "lo" }));
    const line = (pts) => `<path class="flow" d="${b.poly(pts.map((p) => [...p, 1.5]))}"/>`;
    if (i.ext) for (let k = 0; k < 9; k++) b.floor.push(line([[X0 + 34 + k * 17, y0 + 6], [X0 + 34 + k * 17, y0 + wd + 4]])); else for (let k = 0; k < 3; k++) b.floor.push(line([[X1 - 4, y0 + wd * (0.3 + k * 0.22)], [X0 + 16, y0 + wd * (0.3 + k * 0.22)]]));
    /* the roll */
    const F = G.frameAlong([X0, 0, r + 1], [0, 1, 0]), h = wd / 2 + 3, turns = [0.3, 0.45, 0.6, 0.75, 0.9].map((f) => K.sideRing([X0, h, r + 1], r * f, "y", P)).join("");
    b.put(X0, 0, `<g class="film">` + b.S(G.solidOf([[-h, r * 0.9], [-h + 1.5, r], [h - 1.5, r], [h, r * 0.9]], F, P), { tone: "hi" }) + "</g>" + b.Ln(turns, { tone: "mid" }) + (i.ext ? `<g class="bandlite">` + b.S(G.disc(h, h + 2.4, r * 0.86, F, P), { tone: "hi" }) + b.S(G.disc(h + 2.4, h + 3.4, r * 0.3, F, P), { tone: "mid" }) + "</g>" : b.S(G.disc(h, h + 3, r * 0.16, F, P), { tone: "hi" })), 6);
    if (!i.ext) { b.floor.push(b.S(K.slabOf({ x: X1 - 3, y: y0 + wd * 0.5 - 2, w: 24, d: 4, r: 1 }, 1.5, 1.4, P, 2), { tone: "hi" })); b.stud(122, 0); } else { const s = { x: X0 + 26, y: y0 + wd + 3, w: X1 - X0 - 28, d: 5, r: 1 }; b.floor.push(`<g class="bandlite">` + b.S(K.slabOf(s, 0, 3, P, 2, 0.5), { tone: "hi" }) + "</g>"); b.stud(122, y0 + wd + 4); }
    b.ruler(-60, 54, 140); b.plate(-132, 48); b.vias(90, -56, 8, 3); b.chip(-120, -52); b.chip(-108, -52); b.chip(-96, -52); [0, 24, 48].forEach((x) => floorScrew(b, x, -56));
    b.tag([X0, 0, r * 2 + 4], "wound roll"); b.tag([20, y0 - 2, 2], i.ext ? "current crosses" : "current runs along", !i.ext); b.tag([122, i.ext ? y0 + wd + 4 : 0, 16], i.ext ? "edge soldered" : "lead");
    return b.draw(T.p.foil.alt);
  },
  inductor(i, o, B) {
    const b = bench({ x: -132, y: -76, w: 264, d: 152, r: 6 }, 54, 42);
    b.base(); b.trace([[-104, -30], [-60, -30], [-46, -20]], 6); b.trace([[-104, 30], [-60, 30], [-46, 20]], 6); b.flow([[-104, -30], [-60, -30], [-46, -20]]);
    b.terminal(-108, 0, 4); const layers = cl(o.fill * 2.6, 0.4, 3.2), wire = cl(1.05 + (24 - i.wire) * 0.24, 1, 2.2), inner = 26 - layers * 2.4;
    const t = b.toroid(-6, 0, { Ro: 44, Ri: Math.max(12, inner), h: 24, wire, z: 5, windings: [{ from: 0.53, to: 1.47, n: Math.min(o.N, Math.round(180 / wire)) }] });
    /* wire spool */
    const s = [84, -34]; b.put(...s, b.S(K.cylinder(s[0], s[1], 19, 0, 3, b.P, 48), { tone: "mid" }) + `<g class="coil">` + b.S(K.cylinder(s[0], s[1], 14, 3, 18, b.P, 44), { tone: "hi", inner: b.Ln([5, 7, 9, 11, 13, 15, 17, 19].map((z) => K.sideArc(s[0], s[1], 14, z, b.P, 30)).join(""), { tone: "mid" }) }) + "</g>" + b.S(K.cylinder(s[0], s[1], 19, 21, 3, b.P, 48, 0.6), { tone: "hi" }) + b.S(K.cylinder(s[0], s[1], 4, 24, 0.8, b.P, 24), { tone: "lo" }));
    const m = b.meter(82, 30, o.fill / 1.5, 1 / 1.5, 25); b.lamp(114, -4, o.fits);
    b.ruler(-60, 62, 116); b.plate(-124, 52); b.vias(-50, -66, 14, 2); [-78, -66].forEach((x) => b.chip(x, 52)); b.chip(40, -62); b.chip(52, -62); 
    b.tag([-6, -20, t + 8], `${o.N} turns`, off(o.N, B.N)); b.tag([84, -34, 26], "No. " + i.wire, i.wire !== 23); b.tag([82, 30, m + 15], "window used", !o.fits);
    return b.draw(T.p.inductor.alt);
  },
  strands(i, o) {
    const b = bench({ x: -132, y: -76, w: 264, d: 152, r: 6 }, 48, 42), P = b.P, U = 720, D = (o.D / 2.54) * U;
    b.base("steel"); const n = Math.min(o.n, 160), r = Math.max(1.6, (o.d * U) / 2), pts = [];
    for (let k = 0; k < 14 && pts.length < 400; k++) for (let q = -k; q <= k; q++) for (let s = -k; s <= k; s++) if (Math.max(Math.abs(q), Math.abs(s), Math.abs(q + s)) === k) pts.push([(q + s / 2) * r * 2.12, s * r * 1.836]);
    pts.sort((a, c) => Math.hypot(...a) - Math.hypot(...c)); const use = pts.slice(0, n), R = Math.max(...use.map((p) => Math.hypot(...p))) + r, C = [-52, 0], sc = Math.min(1, 52 / R);
    /* a cut wire standing up: bright ring where current flows, dull core */
    const post = (x, y, q, h, skin) => `<g class="coil">` + b.S(K.cylinder(x, y, q, 3, h, P, q > 9 ? 56 : q > 4 ? 28 : 14), { tone: "hi" }) + "</g>" + (skin < q * 0.92 ? `<path class="dead" d="${K.ring(x, y, q - skin, 3 + h, P, 40)}"/>` : "");
    b.put(C[0], C[1], b.S(K.cylinder(C[0], C[1], R * sc + 5, 0, 3, P, 64), { tone: "mid" }) + use.map(([x, y]) => [C[0] + x * sc, C[1] + y * sc]).sort((a, c) => K.depthOf([...a, 0], P) - K.depthOf([...c, 0], P)).map(([x, y]) => post(x, y, r * sc * 0.97, 30, D * sc)).join(""));
    const q = Math.min(48, (o.solid * U) / 2) * sc; b.put(62, 0, b.S(K.cylinder(62, 0, q + 5, 0, 3, P, 64), { tone: "mid" }) + post(62, 0, q, 30, D * sc));
    b.ruler(-60, 62, 116); b.plate(76, 58); b.vias(-20, -66, 14, 2); b.stud(116, -60); [-116, 116].forEach((x) => floorScrew(b, x, 0)); b.chip(-112, 60); b.chip(-100, 60); floorScrew(b, 0, -40); floorScrew(b, 0, 40);
    b.tag([C[0], C[1] - R * sc, 34], `${o.n} × No. ${i.gauge}`, o.n !== 5 || i.gauge !== 20); b.tag([62, -q, 34], "one solid wire");
    return b.draw(T.p.strands.alt);
  },
  transformer(i, o, B) {
    const b = bench({ x: -146, y: -72, w: 292, d: 144, r: 6 }, 54), k = (v) => (o.none ? 0.3 : cl(Math.cbrt(B.fc / v), 0.35, 1.6));
    b.base(); b.trace([[-124, -16], [118, -16]], 7); b.trace([[-124, 20], [118, 20]], 7); b.flow([[118, -16], [-124, -16]]);
    b.terminal(-128, 2, 2); b.terminal(126, 2, 2); const tx = b.xfmr(-76, 0, 54, 52, 40), s = k(o.fc);
    const cell = (x) => { b.ghostRing(x, -14, 18); const Ro = 18 * s, t = b.toroid(x, -14, { Ro, Ri: Ro * 0.54, h: Ro * 0.52, wire: 1.9, windings: [{ ...FULL[0], n: Math.round(18 * cl(s, 0.4, 1.3)) }] }); const c = b.can(x + 27, 18, 9.5 * s, 20 * s); return [t + 7, c]; };
    if (!o.none) { const a = cell(-14); b.tag([-14, -14, a[0]], mark("L", 1 / o.fc, 1 / B.fc), off(o.fc, B.fc)); b.tag([13, 18, a[1]], mark("C", 1 / o.fc, 1 / B.fc), off(o.fc, B.fc)); if (+i.el === 4) { cell(52); } }
    b.ruler(-70, 56, 116); b.plate(-136, 50); b.vias(-20, -62, 12, 3); b.chip(66, 50); b.chip(80, 50); b.chip(94, 50); b.ic(104, -50); b.chip(-116, -50); b.can(-126, -50, 6, 14);
    b.tag([-76, 0, tx], `transformer ${o.got.toFixed(0)} dB`, off(o.got, B.got));
    return b.draw(T.p.transformer.alt);
  },
  cmTrade(i, o, B) {
    const b = bench({ x: -138, y: -74, w: 276, d: 148, r: 6 }, 52);
    b.base("steel"); [-26, 26].forEach((y) => { b.trace([[-110, y], [112, y]], 6); b.flow([[112, y], [66, y], [66, 0]]); }); b.trace([[66, -26], [66, 26]], 5, "gnd"); b.trace([[66, 0], [100, 0]], 6, "gnd");
    b.terminal(-116, 0, 3); b.terminal(118, 0, 3); const k = side(o.Luse, B.Luse, 1, 0.45, 1.35), Ro = 36 * k, n = turnsFor(o.Luse, B.Luse, 22, 3, 30);
    b.ghostRing(-34, 0, 37); const t = b.toroid(-34, 0, { Ro, Ri: Ro * 0.58, h: Ro * 0.5, wire: 2, z: 4, windings: [{ from: 0.53, to: 0.97, n }, { from: 0.03, to: 0.47, n, cls: "enamel" }] });
    const s = side(o.Cuse, B.Cuse, 1, 0.55, 2.1), want = Math.cbrt(o.C / B.Cuse), c = [-34, 34].map((y) => { if (o.m > 1.02) b.ghostBox(52, y, 9 * want, 11 * want); return b.film(52, y, 9 * s, 11 * s, 11 * s); });
    b.stud(92, 0); b.ruler(-60, 60, 116); b.plate(-130, 56); b.vias(-10, -66, 14, 2); [0, 14].forEach((x) => b.chip(x, 50)); b.chip(96, 58); b.chip(108, 58); [-90, 100].forEach((x) => floorScrew(b, x, -60));
    b.tag([-34, -8, t + 6], mark("choke", o.Luse, B.Luse), off(o.Luse, B.Luse)); b.tag([52, -34, c[0] + 1], mark("C", i.Cmax, 2e-8), off(i.Cmax, 2e-8)); b.tag([52, 34, c[1] + 1], mark("C", i.Cmax, 2e-8), off(i.Cmax, 2e-8)); b.tag([92, 0, 14], "GND");
    return b.draw(T.p.cmTrade.alt);
  },
  doubleL(i, o, B) {
    const b = bench({ x: -146, y: -68, w: 292, d: 136, r: 6 }, 48), X = 120, Y = 46;
    b.base("steel"); b.trace([[-X, 0], [X, 0]], 6); b.flow([[-X, 0], [X, 0]]);
    b.wall({ x: -X, y: -Y, w: 2 * X, d: 3, r: 0.6 }, 38, "tin"); b.wall({ x: -X, y: -Y + 3, w: 3, d: 2 * Y - 3, r: 0.6 }, 38, "tin"); b.jack(-X, 0, 18, -1);
    const s = side(o.L, B.L, 1, 0.5, 1.35), c = side(o.C, B.C, 1, 0.5, 1.4), n = turnsFor(o.L, B.L, 20), put = (x, y) => { const Ro = 20 * s; return b.toroid(x, y, { Ro, Ri: Ro * 0.54, h: Ro * 0.52, wire: 2, windings: [{ ...FULL[0], n }] }) + 8; };
    const t1 = put(-84, -4), f1 = b.film(-46, 4, 12 * c, 20 * c, 17 * c), t2 = put(-4, -4), f2 = b.film(34, 4, 12 * c, 20 * c, 17 * c);
    if (i.on) { b.axial(72, -16, 4.4, 14, { z: 8, bands: [[0.16, "bandhot"], [0.4, "bandlite"], [0.64, "bandhot"]] }); b.film(76, 14, 12, 16, 13); b.tag([74, -16, 13], "RC shunt"); }
    b.wall({ x: X - 3, y: -Y + 3, w: 3, d: 2 * Y - 3, r: 0.6 }, 7, "tin"); b.wall({ x: -X + 3, y: Y - 3, w: 2 * X - 6, d: 3, r: 0.6 }, 7, "tin"); b.jack(X, 0, 18, 1);
    [-100, -50, 0, 50, 100].forEach((x) => { floorScrew(b, x, 57); floorScrew(b, x, -57); }); b.lamp(134, 30, o.rise <= 0.05); b.plate(-140, 50, 26, 11); [-64, -24, 16, 56].forEach((x) => b.chip(x, 34));
    b.tag([-84, -4, t1], mark("L", o.L, B.L), off(o.L, B.L)); b.tag([-46, 4, f1 + 1], mark("C", o.C, B.C), off(o.C, B.C)); b.tag([-4, -4, t2], mark("L", o.L, B.L), off(o.L, B.L)); b.tag([34, 4, f2 + 1], mark("C", o.C, B.C), off(o.C, B.C)); b.tag([-X, 0, 42], `line ${u(i.Rline, "Ω")}`, off(i.Rline, 50)); b.tag([134, 30, 13], o.rise <= 0.05 ? "no gain" : "gain", o.rise > 0.05);
    return b.draw(T.p.doubleL.alt);
  },
  butter(i, o, B) {
    const b = bench({ x: -138, y: -68, w: 276, d: 136, r: 6 }, 50);
    b.base(); b.trace([[-108, -14], [56, -14]], 5); b.trace([[-108, 20], [56, 20]], 5); b.trace([[56, -14], [56, 20]], 5); b.flow([[-108, -14], [56, -14], [56, 20], [-108, 20]]); b.terminal(-114, 3, 2);
    const r = (v) => side(v, 50, 4.6, 0.6, 1.7), rs = b.axial(-74, -14, r(i.RS), 18, { z: 9, bands: [[0.16, "bandhot"], [0.4, "bandlite"], [0.64, "bandhot"]] });
    const Ro = side(o.L, B.L, 24, 0.45, 1.4), t = b.toroid(-26, -16, { Ro, Ri: Ro * 0.54, h: Ro * 0.52, wire: 1.8, windings: [{ ...FULL[0], n: turnsFor(o.L, B.L, 28) }] }), c = side(o.C, B.C, 1, 0.45, 1.6); b.ghostBox(22, 4, 14, 22); const f = b.film(22, 4, 14 * c, 22 * c, 20 * c, K_uF(o.C));
    const rl = b.axial(56, 3, r(i.RL), 16, { z: 9, along: "y", bands: [[0.16, "bandlite"], [0.4, "bandhot"], [0.64, "bandlite"]] }), m = b.meter(102, 4, o.Q / 2, 0.7071 / 2 + 0.02, 25);
    b.ruler(-60, 54, 116); b.plate(-128, 46); b.vias(-20, -58, 12, 2); [-96, -82, -68].forEach((x) => b.chip(x, 42)); b.ic(76, -48); b.chip(110, -44); b.chip(122, -44); b.chip(0, 42); b.chip(14, 42); b.can(44, -48, 5, 12);
    b.tag([-74, -14, rs], mark("source", i.RS, 50), off(i.RS, 50)); b.tag([-26, -16, t + 10], mark("L", o.L, B.L), off(o.L, B.L)); b.tag([22, 4, f + 1], mark("C", o.C, B.C), off(o.C, B.C)); b.tag([56, 3, rl + 3], mark("load", i.RL, 50), off(i.RL, 50)); b.tag([102, 4, m + 16], mark("Q", o.Q, B.Q), off(o.Q, B.Q));
    return b.draw(T.p.butter.alt);
  },
  ground(i, o, B) {
    const b = bench({ x: -138, y: -78, w: 276, d: 156, r: 6 }, 50), P = b.P;
    b.base("steel"); const X0 = -112, X1 = 30, Y0 = -48, Y1 = 34, lift = i.len > 0 ? 7 : 0;
    /* case, on plastic standoffs unless it is bolted down */
    if (lift) for (const [x, y] of [[X0 + 8, Y0 + 8], [X1 - 8, Y0 + 8], [X0 + 8, Y1 - 8], [X1 - 8, Y1 - 8]]) b.floor.push(`<g class="film">` + b.S(K.cylinder(x, y, 4.4, 0, lift, P, 22), { tone: "mid" }) + "</g>");
    const tray = { x: X0, y: Y0, w: X1 - X0, d: Y1 - Y0, r: 1.5 }; b.floor.push(`<g class="tin">` + b.S(K.slabOf(tray, lift, 3, P, 3, 0.6), { tone: "hi" }) + "</g>");
    const zs = 3 + lift, up = (svg) => `<g transform="translate(0 ${(b.at([0, 0, zs])[1] - b.at([0, 0, 0])[1]).toFixed(2)})">${svg}</g>`, mid = b.floor.length;
    const raised = bench({ x: -138, y: -78, w: 276, d: 156, r: 6 }, 50);
    [-22, 12].forEach((y) => { raised.trace([[X0 + 8, y], [X1 - 6, y]], 4); });
    const k = side(i.L, 1.8e-3, 1, 0.5, 1.2), Ro = 27 * k, n = turnsFor(i.L, 1.8e-3, 16, 3, 24), t = raised.toroid(-68, -5, { Ro, Ri: Ro * 0.58, h: Ro * 0.5, wire: 2, z: 3, windings: [{ from: 0.53, to: 0.97, n }, { from: 0.03, to: 0.47, n, cls: "enamel" }] });
    const s = side(i.Cy, 2.2e-8, 1, 0.55, 1.5), c = [-28, 16].map((y) => raised.film(-4, y, 11 * s, 14 * s, 14 * s)); raised.chip(-30, -36); raised.chip(-30, 26); raised.chip(18, -8);
    b.put(-40, -5, up(raised.raw()), -40);
    if (i.len > 0) { const L = cl(20 + i.len * 9, 26, 200), pts = [[X1, 12], [46, 12]]; let left = L, x = 46, d = 1; while (left > 0 && x < 112) { const a = Math.min(left, 34); pts.push([x, 12 + d * a]); left -= a; if (left > 0) { x += 9; pts.push([x, 12 + d * a]); pts.push([x, 12]); } } const e = pts[pts.length - 1]; pts.push([Math.min(118, x + 12), e[1]]); b.floor.push(`<path class="gw-e" d="${b.poly(pts.map((p) => [...p, 2]))}"/><path class="gw" d="${b.poly(pts.map((p) => [...p, 2]))}"/>`); const q = pts[pts.length - 1]; b.stud(...q); b.tag([(X1 + q[0]) / 2 + 4, 30, 6], `${+i.len.toFixed(1)} in ground wire`, i.len > 2); }
    else { [[X0 + 6, Y1 - 5], [X1 - 6, Y1 - 5], [X1 - 6, Y0 + 6], [X0 + 6, Y0 + 6]].forEach(([x, y]) => b.put(x, y, up(b.S(K.cylinder(x, y, 3.4, 0, 2, P, 22), { tone: "hi" }) + b.Ln(K.lineOnTop([x - 2, y], [x + 2, y], 2, P), { tone: "hi" })), 30)); b.stud(84, 10); b.tag([84, 10, 14], "GND"); }
    b.ruler(-60, 62, 116); b.plate(76, 60); b.vias(60, -66, 12, 3); b.stud(118, -58); [50, 84].forEach((x) => floorScrew(b, x, -40)); b.chip(66, -24); b.chip(80, -24); b.chip(94, -24);
    b.tag([-68, -5, t + zs + 6], mark("choke", i.L, 1.8e-3), off(i.L, 1.8e-3)); b.tag([-4, -28, c[0] + zs], mark("C", i.Cy, 2.2e-8), off(i.Cy, 2.2e-8)); b.tag([-4, 16, c[1] + zs], mark("C", i.Cy, 2.2e-8), off(i.Cy, 2.2e-8));
    return b.draw(T.p.ground.alt);
  },
  volume(i, o, B) {
    const b = bench({ x: -150, y: -62, w: 300, d: 124, r: 6 }, 46), P = b.P, n = i.n, s = cl(Math.pow(o.Ap / B.Ap, 0.25), 0.45, 1.75);
    b.base("steel"); const cols = Math.ceil(n / 2), pitch = cl(50 * s, 24, 230 / cols), len = Math.min(250, cols * pitch + 26), k = Math.min(1, pitch / (50 * s)), Ro = 16.5 * s * k, dep = Ro * 2 + 12, X = -len / 2, Y = dep * (n > 1 ? 1 : 0.5);
    b.wall({ x: X, y: -Y, w: len, d: 3, r: 0.6 }, 30 * Math.max(0.7, s * k), "tin"); b.wall({ x: X, y: -Y + 3, w: 3, d: 2 * Y - 3, r: 0.6 }, 30 * Math.max(0.7, s * k), "tin"); b.jack(X, 0, 14, -1);
    for (let q = 0; q < n; q++) { const c = Math.floor(q / 2), x = X + 14 + pitch * (c + 0.42), y = n === 1 ? 0 : (q % 2 ? 1 : -1) * dep * 0.5; b.toroid(x, y, { Ro, Ri: Ro * 0.54, h: Ro * 0.52, wire: cl(1.2 + i.Ip * 0.06, 1.2, 2.6), windings: [{ ...FULL[0], n: Math.round(18 * cl(s * k, 0.6, 1.3)) }] }); if (q % 2 === 0) b.film(x + pitch * 0.5, 0, 7 * s * k, 15 * s * k, 13 * s * k); }
    b.wall({ x: X + len - 3, y: -Y + 3, w: 3, d: 2 * Y - 3, r: 0.6 }, 6, "tin"); b.wall({ x: X + 3, y: Y - 3, w: len - 6, d: 3, r: 0.6 }, 6, "tin"); b.jack(X + len, 0, 14, 1);
    b.ruler(-120, 51, 180); b.plate(90, 48, 30, 10); [-130, -90, -50, 50, 90, 130].forEach((x) => floorScrew(b, x, -56));
    b.tag([X + 14 + pitch * 0.42, n === 1 ? 0 : -dep * 0.5, Ro + 10], `${n} inductors`, n !== 6); b.tag([X + len * 0.6, Y + 13, 0], `${cm3(o.box)}`, off(o.box, B.box));
    return b.draw(T.p.volume.alt);
  },
});
