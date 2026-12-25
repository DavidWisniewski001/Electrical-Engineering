const wave = (ph, lag = 0) => Math.sin(ph - lag), rad = Math.PI / 180;
const sizeOf = (v, ref, base, p = 0.45, lo = 0.45, hi = 1.8) => base * clamp((v / ref) ** p, lo, hi);
const heat = (p, ref) => clamp(1 - Math.exp(-p / ref), 0, 1) * 0.85;
const lg = (v, a, b) => Math.log(v / a) / Math.log(b / a);
const CO = 44, TOP = -36;
const FIGS = {
  tank: {
    board: { x: -150, y: -60, w: 300, d: 120, r: 7 }, tall: [[-120, -28, 40], [-20, 0, 44]],
    copper: [[[[-86, -14], [-40, -14], [120, -14], [120, CO], [-86, CO]]]],
    flow: [{ pts: [[-86, -14], [120, -14], [120, CO], [-86, CO]], i: (ph, s, o) => o.Im / 0.4964 * wave(ph, o.psi * rad) }],
    alt: (s, o) => T.alt.tank(s, o),
    parts: (b, s, o) => [
      [-120, 0, b.supply(-116, 4, "100 V~")], [-84, -14, b.post(-84, -14)], [-84, CO, b.post(-84, CO)],
      [-30, -14, b.inductor(-30, -14, sizeOf(s.L, 84e-6, 18))], [28, -14, b.film(28, -14, sizeOf(s.C, 300e-12, 26, 0.35), sizeOf(s.C, 300e-12, 17, 0.35))],
      [88, -14, b.load(86, -14, 7)], [40, 28, b.dial(38, 24, 18)], [-40, 26, b.osc(-36, 22, lg(s.f, 3e5, 2e6))], [128, 24, b.smd(134, 18) + b.smd(134, 28)],
    ],
    dial: (s, o) => [38, 24, 18, o.Im / 1.5],
    tints: (ph, s, o) => { const i = wave(ph, o.psi * rad), E = Math.max(o.VL, o.VC, 1); return { L: i * i * clamp(o.VL / 420, 0.05, 1) ** 0.6, C: (1 - i * i) * clamp(o.VC / 420, 0.05, 1) ** 0.6, R: heat(o.Po, 25) }; },
    tags: (s, o) => [[[-116, 4, 50], "v"], [[-30, -14, 14 + sizeOf(s.L, 84e-6, 18)], "L"], [[28, -14, 9 + sizeOf(s.C, 300e-12, 17, 0.35)], "C"], [[86, -14, 27], "R_i"], [[-36, 22, 27], "f"], [[38, 52, 0], "I_m"]],
  },
  hb: {
    board: { x: -172, y: -66, w: 344, d: 130, r: 7 }, tall: [[-140, -30, 44], [-62, -44, 40]],
    copper: [[[[-108, TOP], [-64, TOP]]], [[[-64, TOP], [-34, TOP], [-34, -14], [144, -14], [144, CO + 4], [-108, CO + 4]]], [[[-34, -14], [-34, 24], [-64, 24], [-64, CO + 4]]]],
    flow: [
      { pts: [[-108, TOP], [-34, TOP], [-34, -14]], i: (ph, s, o) => Math.sin(ph) >= 0 ? o.Im / 2 * wave(ph, o.psi * rad) : 0 },
      { pts: [[-34, -14], [144, -14], [144, CO + 4], [-64, CO + 4]], i: (ph, s, o) => o.Im / 2 * wave(ph, o.psi * rad) },
      { pts: [[-64, CO + 4], [-108, CO + 4]], i: (ph, s, o) => Math.sin(ph) >= 0 ? o.Im / 2 * wave(ph, o.psi * rad) : 0 },
      { pts: [[-64, CO + 4], [-64, 24], [-34, 24], [-34, -14]], i: (ph, s, o) => Math.sin(ph) < 0 ? -o.Im / 2 * wave(ph, o.psi * rad) * -1 : 0 },
    ],
    state: (s, o, ph) => { const up = Math.sin(ph) >= 0, i = wave(ph, o.psi * rad); return up ? (i >= 0 ? "Q1" : "D1") : (i <= 0 ? "Q2" : "D2"); },
    alt: (s, o) => T.alt.hb(s, o),
    parts: (b, s, o, ph) => { const on = FIGS.hb.state(s, o, ph); return [
      [-140, 4, b.supply(-138, 6, F.V(s.Vi))], [-108, TOP, b.post(-108, TOP)], [-108, CO + 4, b.post(-108, CO + 4)],
      [-66, TOP - 6, b.fet(-68, TOP, on === "Q1", "Q1")], [-46, TOP + 9, b.diode(-46, TOP + 9, on === "D1", "D1")],
      [-66, 18, b.fet(-74, 24, on === "Q2", "Q2")], [-48, 33, b.diode(-50, 34, on === "D2", "D2")],
      [6, -14, b.inductor(4, -14, 21)], [58, -14, b.film(56, -14, 24, 17)], [112, -14, b.load(110, -14, 7)],
      [6, 26, b.osc(6, 25, lg(s.f, 7e4, 18e4))], [66, 26, b.dial(66, 26, 17)], [112, 26, b.chip(112, 26)], [154, 10, b.smd(156, 4) + b.smd(156, 14)],
    ]; },
    dial: (s, o) => [66, 26, 17, o.Po / 100],
    tints: (ph, s, o) => { const i = wave(ph, o.psi * rad); return { L: i * i * clamp(o.Im / 3, 0, 1), C: (1 - i * i) * clamp(o.VC / 420, 0, 1), R: heat(o.Po, 50), Q1: heat(o.Im * o.Im * 0.5 / 4, 2), Q2: heat(o.Im * o.Im * 0.5 / 4, 2) }; },
    tags: (s, o) => [[[-138, 6, 50], "V_I"], [[-68, TOP, 38], "Q_1"], [[-44, TOP + 9, 24], "D_1"], [[-78, 24, 38], "Q_2"], [[-48, 34, 24], "D_2"], [[4, -14, 35], "L"], [[56, -14, 27], "C"], [[110, -14, 27], "R_i"], [[6, 25, 27], "f"], [[66, 55, 0], "P"]],
  },
  sw: {
    board: { x: -140, y: -62, w: 280, d: 124, r: 7 }, tall: [[-118, -44, 66], [40, -26, 58]], az: 58,
    copper: [[[[-46, 14], [-10, 14], [-10, 0], [38, 0]]], [[[-74, 40], [-74, 52], [80, 52], [80, 28]]]], flow: [],
    alt: (s, o) => T.alt.sw(s, o),
    parts: (b, s, o) => {
      const gap = 6 + 24 * Math.sqrt(s.Vi / 500), x = 78, y = -2, n = clamp(Math.round(o.Q / 41.3e-9 * 24), 3, 84), cols = 12, dots = [], pl = { x: x - 32, y: y - 24, w: 64, d: 48, r: 3 };
      for (let i = 0; i < n; i++) dots.push([x - 27.5 + (i % cols) * 5, y - 18 + Math.floor(i / cols) * 6]);
      const posts = (f) => [[-27, -19], [27, -19], [-27, 19], [27, 19]].filter(f).map(([a, c]) => b.cyl(x + a, y + c, 1.6, 8, gap, { crease: "none" }, 14)).join("");
      return [
        [-70, -30, b.g("hot", b.sink(-72, -30, 96, 54, 14), "HS")],
        [-72, 4, b.box(-72, 6, 72, 62, 0, 4, { tone: "lo" }, 3) + [-24, 0, 24].map((a) => b.g("cu", b.box(-72 + a, 41, 5, 12, 4, 3, { crease: "none" }, 0.6, 0))).join("") + b.box(-72, 6, 62, 52, 4, 5, { tone: "mid" }, 3) + b.g("cu", b.box(-72, 2, 50, 38, 9, 2, {}, 1.5)) + b.g("hot", b.box(-72, 0, 26, 24, 11, 3, { tone: "hi", lit: true }, 0.8), "die") + b.Ln(planOutline({ x: -83, y: -10, w: 22, d: 20, r: 1 }, 14, b.P, 3), { tone: "lo" }) +
          `<path class="bond" d="${pathOf([[-64, 6, 14], [-62, 14, 23], [-56, 24, 22], [-48, 34, 8]].map((p) => b.at(p)))}"/><path class="bond" d="${pathOf([[-76, 6, 14], [-76, 14, 21], [-74, 24, 20], [-72, 34, 8]].map((p) => b.at(p)))}"/>` + corners({ x: -103, y: -20, w: 62, d: 52 }, 4).map(([p, q]) => b.screw(p, q, 9, 1.6)).join("")],
        [x, y, b.box(x, y, 78, 62, 0, 3, { tone: "lo" }, 3) + b.g("cu", S0(b, pl, 3, 5)) + posts(([a, c]) => c < 0) + `<g class="chq">${dots.map(([p, q]) => { const [u, v] = b.at([p, q, 8.2]); return `<circle cx="${u.toFixed(1)}" cy="${v.toFixed(1)}" r="1.7"/>`; }).join("")}</g>` + posts(([a, c]) => c > 0) + S0(b, pl, 8 + gap, 4, "hi") + b.Ln(planOutline(insetPlan(pl, 3), 12 + gap, b.P, 4), { tone: "lo" }) + `<g class="chq">${dots.map(([p, q]) => { const [u, v] = b.at([p, q, 12.2 + gap]); return `<circle cx="${u.toFixed(1)}" cy="${v.toFixed(1)}" r="1.7"/>`; }).join("")}</g>`],
        [6, 36, b.osc(6, 30, lg(s.f, 2e4, 1e6))],
      ];
    },
    tints: (ph, s, o) => ({ HS: heat(o.Psw, 6), die: heat(o.Psw, 2.5) }),
    tags: (s, o) => [[[-100, 6, 26], "Q"], [[78, -20, 30 + 24 * Math.sqrt(s.Vi / 500)], "C_ds"], [[6, 30, 27], "f"]],
  },
  rect: {
    board: { x: -160, y: -60, w: 320, d: 122, r: 7 }, tall: [[-120, -20, 46], [60, -10, 48]],
    copper: [[[[-96, -20], [-8, -20], [-8, CO], [-96, CO]]], [[[-8, -20], [132, -20], [132, CO], [-8, CO]]], [[[62, -20], [62, CO]]]],
    flow: [
      { pts: [[-96, -20], [-8, -20]], i: (ph, s, o) => ir(o) * wave(ph) }, { pts: [[-8, CO], [-96, CO]], i: (ph, s, o) => ir(o) * wave(ph) },
      { pts: [[-8, -20], [62, -20]], i: (ph, s, o) => ir(o) * Math.max(0, wave(ph)) }, { pts: [[62, CO], [-8, CO]], i: (ph, s, o) => ir(o) * Math.max(0, wave(ph)) },
      { pts: [[-8, CO], [-8, -20]], i: (ph, s, o) => ir(o) * Math.max(0, -wave(ph)) },
      { pts: [[62, -20], [62, CO]], i: (ph, s, o) => ir(o) * (Math.max(0, wave(ph)) - 1 / Math.PI) },
      { pts: [[62, -20], [132, -20], [132, CO], [62, CO]], i: (ph, s, o) => ir(o) / Math.PI },
    ],
    state: (s, o, ph) => Math.sin(ph) >= 0 ? "D1" : "D2",
    alt: (s, o) => T.alt.rect(s, o),
    parts: (b, s, o, ph) => { const on = FIGS.rect.state(s, o, ph); return [
      [-122, 10, b.xfmr(-122, 6)], [-96, -20, b.post(-94, -20)], [-96, CO, b.post(-94, CO)],
      [-50, -20, b.film(-50, -20, 24, 15, "Cc")], [26, -20, b.g("hot", b.sink(24, -31, 34, 22, 7), "S1") + b.diode(22, -20, on === "D1", "D1", 16, 6.5)], [-8, 14, b.diode(-10, 14, on === "D2", "D2", 16, 6.5)],
      [62, 10, b.can(62, 12, 12, 30)], [122, 12, b.load(120, 12, 6, "R", 30, 19)], [24, 24, b.dial(26, 22, 16)], [-50, 20, b.chip(-52, 16)], [146, -30, b.smd(144, -34) + b.smd(132, -40)],
    ]; },
    dial: (s, o) => [26, 22, 16, o.eta],
    tints: (ph, s, o) => ({ D1: heat(o.PD, 25), S1: heat(o.PD, 45), D2: heat(o.PD, 25), Cf: heat(o.PC, 12), R: 0, T: heat(o.Ptr, 14) }),
    tags: () => [[[-122, 6, 44], "n:1"], [[-50, -20, 26], "C_c"], [[22, -20, 37], "D_1"], [[-10, 14, 35], "D_2"], [[62, 12, 38], "C_f"], [[120, 12, 27], "R_L"], [[26, 50, 0], "η"]],
  },
  ripple: {
    board: { x: -130, y: -60, w: 260, d: 120, r: 7 }, tall: [[-10, 0, 74]], az: 60,
    copper: [[[[-110, -24], [104, -24], [104, 38], [-110, 38]]], [[[0, -24], [0, 38]], 7]],
    flow: [
      { pts: [[-110, -24], [0, -24]], i: (ph, s) => ip(s) * Math.max(0, wave(ph)) }, { pts: [[0, 38], [-110, 38]], i: (ph, s) => ip(s) * Math.max(0, wave(ph)) },
      { pts: [[0, -24], [0, 38]], i: (ph, s) => ip(s) * (Math.max(0, wave(ph)) - 1 / Math.PI) }, { pts: [[0, -24], [104, -24], [104, 38], [0, 38]], i: (ph, s) => ip(s) / Math.PI },
    ],
    state: (s, o, ph) => Math.sin(ph) >= 0 ? 1 : 0,
    alt: (s, o) => T.alt.ripple(s, o),
    parts: (b, s, o, ph) => { const r = sizeOf(s.Cf, 6.9e-6, 17, 0.2, 0.7, 1.5), h = sizeOf(s.Cf, 6.9e-6, 44, 0.2, 0.7, 1.35); return [
      [-108, -24, b.post(-110, -24)], [-108, 38, b.post(-110, 38)], [-62, -24, b.g("hot", b.sink(-60, -35, 32, 22, 6), "S") + b.diode(-62, -24, Math.sin(ph) >= 0, "D1", 15, 6)],
      [0, 6, b.can(0, 6, r, h) + `<path data-level class="lvl" d=""/>`], [98, 6, b.load(90, 6, 6, "R", 28)], [-62, 12, b.osc(-58, 10, lg(s.f, 1e5, 2e6))], [44, 20, b.smd(44, 8) + b.smd(44, 18)], [50, -44, b.chip(52, -42)],
    ]; },
    tints: (ph, s, o) => ({ Cf: heat(s.rC * s.Io * s.Io * K4, 0.05), D1: 0, R: 0, S: 0 }),
    tags: (s) => [[[-62, -24, 35], "D_1"], [[0, 6, 10 + sizeOf(s.Cf, 6.9e-6, 44, 0.2, 0.7, 1.35)], "C_f"], [[90, 6, 26], "R_L"], [[-58, 10, 27], "f"]],
  },
  src: {
    board: { x: -214, y: -68, w: 428, d: 134, r: 7 }, tall: [[-184, -30, 44], [-110, -44, 40]], h: 330, az: 63,
    copper: [[[[-152, TOP], [-80, TOP], [-80, -14], [60, -14], [60, 48]]], [[[-80, -14], [-80, 24], [-112, 24], [-112, 48]]], [[[60, -14], [186, -14], [186, 48], [-152, 48]]], [[[126, -14], [126, 48]]]],
    flow: [
      { pts: [[-152, TOP], [-80, TOP], [-80, -14]], i: (ph, s, o) => Math.sin(ph) >= 0 ? ic(ph, o) : 0 }, { pts: [[-112, 48], [-152, 48]], i: (ph, s, o) => Math.sin(ph) >= 0 ? ic(ph, o) : 0 },
      { pts: [[-80, -14], [60, -14]], i: (ph, s, o) => ic(ph, o) }, { pts: [[60, 48], [-112, 48]], i: (ph, s, o) => ic(ph, o) }, { pts: [[-112, 48], [-112, 24], [-80, 24], [-80, -14]], i: (ph, s, o) => Math.sin(ph) < 0 ? ic(ph, o) : 0 },
      { pts: [[60, -14], [126, -14]], i: (ph, s, o) => Math.max(0, ic(ph, o)) }, { pts: [[126, 48], [60, 48]], i: (ph, s, o) => Math.max(0, ic(ph, o)) }, { pts: [[60, 48], [60, -14]], i: (ph, s, o) => Math.max(0, -ic(ph, o)) },
      { pts: [[126, -14], [126, 48]], i: (ph, s, o) => Math.max(0, ic(ph, o)) - o.Io / 1.2 }, { pts: [[126, -14], [186, -14], [186, 48], [126, 48]], i: (ph, s, o) => o.Io / 1.2 },
    ],
    state: (s, o, ph) => { const i = wave(ph, o.psi * rad), up = Math.sin(ph) >= 0; return (up ? (i >= 0 ? "Q1" : "B1") : (i <= 0 ? "Q2" : "B2")) + (i >= 0 ? "D1" : "D2"); },
    alt: (s, o) => T.alt.src(s, o),
    parts: (b, s, o, ph) => { const on = FIGS.src.state(s, o, ph); return [
      [-184, 4, b.supply(-181, 6, F.V(s.Vi))], [-152, TOP, b.post(-152, TOP)], [-152, 48, b.post(-152, 48)],
      [-114, TOP - 6, b.fet(-114, TOP, on.startsWith("Q1"), "Q1")], [-112, 18, b.fet(-116, 24, on.startsWith("Q2"), "Q2")],
      [-42, -14, b.inductor(-44, -14, 24)], [10, -14, b.film(8, -14, 24, 17)], [90, -14, b.diode(88, -14, on.endsWith("D1"), "D1")], [60, 18, b.diode(58, 18, on.endsWith("D2"), "D2")],
      [126, 14, b.can(126, 16, 11, 27)], [186, 16, b.load(182, 16, 6, "R", 28)], [-34, 26, b.osc(-38, 26, lg(s.f, 8e4, 3e5))], [18, 26, b.dial(18, 26, 17)], [98, 26, b.chip(94, 28)], [196, -40, b.smd(150, -42) + b.smd(164, -42)],
    ]; },
    dial: (s, o) => [18, 26, 17, o.Vo / 200],
    tints: (ph, s, o) => { const i = wave(ph, o.psi * rad); return { L: i * i * clamp(o.Im / 3, 0, 1), C: (1 - i * i) * clamp(o.VC / 900, 0, 1), Q1: heat(o.Pr, 6) * 0.8, Q2: heat(o.Pr, 6) * 0.8, D1: heat(o.Pd / 2, 1.2), D2: heat(o.Pd / 2, 1.2), R: heat(o.Po, 60), Cf: 0 }; },
    tags: (s, o) => [[[-181, 6, 50], "V_I"], [[-114, TOP, 38], "Q_1"], [[-116, 24, 38], "Q_2"], [[-44, -14, 38], "L"], [[8, -14, 27], "C"], [[92, -14, 24], "D_1"], [[60, 18, 24], "D_2"], [[126, 16, 35], "C_f"], [[182, 16, 26], "R_L"], [[-38, 26, 27], "f"], [[18, 56, 0], "V_O"]],
  },
};
const S0 = (b, pl, z, h, tone = "mid") => b.S(slabOf(pl, z, h, b.P, 5, 0.6), { tone });
const ir = (o) => clamp(o.IDM / 62.8, 0.06, 1) ** 0.6 * 1.3, ip = (s) => clamp(s.Io / 0.4, 0.1, 3) ** 0.6 * 1.3, ic = (ph, o) => o.Im / 1.2 * wave(ph, o.psi * rad);

// which output to flag with an arrow beside each symbol, against the book's setting
const MARK = { tank: { L: "VL", C: "VC", R_i: "Po", I_m: "Im" }, hb: { Q_1: "Im", Q_2: "Im", L: "VL", C: "VC", R_i: "Po", P: "Po" }, sw: { Q: "Psw", C_ds: "Cds" }, rect: { D_1: "PD", D_2: "PD", C_f: "PC", R_L: "Po", η: "eta" }, ripple: { C_f: "pp" }, src: { Q_1: "Pr", Q_2: "Pr", C: "VC", D_1: "IDM", D_2: "IDM", R_L: "Po", V_O: "Vo" } };
