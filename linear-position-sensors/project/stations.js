/* ---------- the seven sensors ---------- */
const trace = (d, cls = "t1") => `<path class="tr ${cls}" d="${d}"/>`;
const stext = (x, y, t, size = 6, cls = "", anchor = "start") => `<text class="st ${cls}" x="${x}" y="${y}" font-size="${size}" text-anchor="${anchor}">${t}</text>`;
const fn = (f, n = 90, w = SC.w) => { let d = ""; for (let i = 0; i <= n; i++) { const x = (i / n) * w; d += (i ? "L" : "M") + x.toFixed(2) + " " + f(x).toFixed(2); } return d; };
const fx = (v, n = 1) => { const s = Math.abs(v) < 0.5 / 10 ** n ? (0).toFixed(n) : v.toFixed(n); return s.replace("-", "−"); };
const pedestal = (x, w, y0, y1, h) => box(x, y0 - 2, 0, w, y1 - y0 + 4, 3, 1, { tone: "lo" }) + box(x + 1.5, y0, 3, w - 3, y1 - y0, h - 3, 1, { tone: "mid" }, 0.4) + D([at([x + w / 2, y1 + 1, 3])], { size: 0.5 });
const cableTo = ([sx, sy, sz], out, jack, lane = -32) => { const y1 = out === sx ? sy - 5 : sy; const pts = G.fillet([[sx, sy, sz], [out, y1, sz], [out, y1, 0.6], [out, lane, 0.6], [jack, lane, 0.6], [jack, lane, 16], [jack, SC.y + 3, 16]], 3); return `<path class="cable0" d="${poly(pts, false)}"/><path class="cable" d="${poly(pts, false)}"/>` + D([at([sx, sy, sz])], { size: 1.6, tone: "hi" }); };
const CY = -4;

/* 1. Potentiometer */
const VS = 5, RE = 5000;
const potV = (x, o) => { let r = x / 100; if (o.element === "wire") r = Math.round(r * 50) / 50; const a = o.load === "none" ? 0 : 1 / Number(o.load); return (VS * r) / (1 + r * (1 - r) * a); };
const pot = {
  cfg: { x0: 0, min: 0, max: 100 }, options: { load: "none", element: "film" },
  label: "A linear potentiometer on a test bench: a carriage slides spring fingers along a resistive strip and a parallel conductor. An oscilloscope behind it shows the wiper voltage.",
  build(id, o) {
    const b = [pedestal(-8, 14, -14, 8, 20), pedestal(43, 14, -14, 8, 20), pedestal(94, 14, -14, 8, 20)];
    b.push(box(-14, -18, 20, 128, 30, 4, 1.5, { tone: "mid" }, 0.5), screwsTop([[-10.5, -3], [110.5, -3]], 24));
    b.push(cableTo([-10, -11, 25], -20, 12, -30), cableTo([104, -15, 25.2], 104, 40, -34));
    b.push(box(-8, -15, 24, 8, 9, 1.4, 0.6, { tone: "hi" }), box(100, -15, 24, 8, 9, 1.4, 0.6, { tone: "hi" }), box(-8, 0, 24, 116, 7, 0.9, 0.6, { tone: "hi", crease: "none" }));
    b.push(box(0, -14.5, 24, 100, 8, 1, 0.2, { tone: "hi", crease: "none", className: "res" }), `<path class="sigtint p-used"/>`);
    if (o.element === "wire") { let t = ""; for (let i = 1; i < 50; i++) t += k.lineOnTop([i * 2, -14.5], [i * 2, -6.5], 25, P) + k.segment([i * 2, -6.5, 25], [i * 2, -6.5, 24], P); b.push(L(t, { tone: "mid" })); }
    const f = [-13, -11, -9].concat([2, 4.5]).map((y) => poly([[-9, y - 0.7, 36], [-9, y + 0.7, 36], [-1, y + 0.7, 26.3], [1.4, y + 0.7, 27.4], [1.4, y - 0.7, 27.4], [-1, y - 0.7, 26.3]]));
    const tool = f.map((d) => fill(d, "finger")).join("") + box(-16, -16, 35, 7, 24, 4, 0.8, { tone: "hi", lit: true }, 0.4) + D([at([-12.5, -13, 39]), at([-12.5, 4, 39])], { size: 0.6 });
    const arm = box(-16, 18, 10, 7, 4.5, 25, 0.8, { tone: "hi" }, 0.3) + box(-16, 8, 35, 7, 14.5, 4, 0.8, { tone: "hi" }, 0.4) + D([at([-12.5, 11, 39]), at([-12.5, 19, 39])], { size: 0.6 });
    return { back: b.join(""), tool, arm };
  },
  update(f) { f.el(".p-used").setAttribute("d", quadZ(0, Math.max(0.3, f.p), -14.5, -6.5, 25)); },
  curve: (p, o) => potV(p, o), ideal: (p) => p / 20, y: [0, 5], yl: "Wiper voltage, V",
  screen(f) {
    const h = (f.state.h ||= Array(120).fill(potV(f.p, f.o))), i = Math.floor(f.t * 30); if (f.state.i !== i) { f.state.i = i; h.push(potV(f.p, f.o)); h.shift(); }
    return trace(h.map((v, j) => (j ? "L" : "M") + (j * SC.w / 119).toFixed(1) + " " + (SC.h - 3 - v * 6).toFixed(2)).join("")) + stext(4, 10, fx(potV(f.p, f.o), 3) + " V", 9, "big");
  },
  out: (f) => [["Position", fx(f.p) + " mm"], ["Output", fx(potV(f.p, f.o), 3) + " V"], ["Error from ideal", fx((potV(f.p, f.o) - f.p / 20) / 5 * 100, 2) + "% of full scale"]],
};

/* 2. Capacitive, variable area */
const E0 = 8.854;
const capPF = (p, o) => { const wm = o.plate === "narrow" ? 22 : 30, s = o.shift; const w = Math.max(0, Math.min(15, wm / 2 + s) - Math.max(-15, -wm / 2 + s)); return (E0 * (o.sheet === "plastic" ? 3 : 1) * w * p) / 1000; };
const cap = {
  cfg: { x0: 20, min: 0, max: 60 }, options: { plate: "equal", sheet: "air", shift: 0 },
  label: "A variable-area capacitive sensor on the bench: a metal plate on the carriage slides over a fixed plate, and the overlapping area sets the capacitance.",
  build(id, o) {
    const b = [pedestal(48, 14, -15, 7, 18), pedestal(100, 14, -15, 7, 18)];
    b.push(cableTo([80, -23, 20], 80, 26));
    b.push(box(44, -23, 18, 74, 38, 4, 1.5, { tone: "mid" }, 0.5), screwsTop([[47, -20], [47, 12], [115, -20], [115, 12]], 22), box(50, -19, 22, 60, 30, 1.6, 0.5, { tone: "hi" }));
    if (o.sheet === "plastic") b.push(box(48, -20.5, 23.6, 64, 33, 1.8, 0.5, { tone: "mid", className: "glass" }));
    const wm = o.plate === "narrow" ? 22 : 30;
    const tool = `<g class="c-shift">` + box(-30, CY - wm / 2, 27, 60, wm, 1.6, 0.5, { tone: "hi", lit: true }, 0.4) + `<path class="sigtint c-over"/>` + S(k.cylinder(0, CY, 4, 28.6, 3, P, 24), { tone: "mid" }) + S(k.cylinder(0, CY, 2.6, 31.6, 8, P, 20), { tone: "mid" }) + `</g>`;
    const arm = box(-4, 18, 10, 8, 4.5, 30, 0.8, { tone: "hi" }, 0.3) + box(-5, -13, 40, 10, 35.5, 4, 1, { tone: "hi" }, 0.4) + L(k.planOutline({ x: -1.6, y: -11, w: 3.2, d: 14, r: 1.6 }, 44, P, 5), { tone: "mid" }) + D([at([0, 12, 44]), at([0, 18, 44])], { size: 0.6 });
    return { back: b.join(""), tool, arm };
  },
  update(f) { const wm = f.o.plate === "narrow" ? 22 : 30, s = f.o.shift, lo = Math.max(-15, -wm / 2 + s) - s, hi = Math.min(15, wm / 2 + s) - s;
    f.el(".c-shift").setAttribute("transform", move(0, s)); f.el(".c-over").setAttribute("d", f.p > 0.2 ? quadZ(30 - f.p, 30, CY + lo, CY + hi, 28.6) : ""); },
  curve: (p, o) => capPF(p, o), ideal: (p, o) => capPF(p, { ...o, shift: 0 }), y: [0, 50], yl: "Capacitance, pF",
  range: (o) => (o.sheet === "plastic" ? [0, 50] : [0, 20]),
  screen(f) { const c = capPF(f.p, f.o), max = f.o.sheet === "plastic" ? 48 : 16, w = 2 + (c / max) * 22; let d = `M0 38`; for (let x = 4; x < SC.w; x += 30) d += `H${x}V20H${(x + w).toFixed(2)}V38`; return trace(d + `H${SC.w}`) + stext(4, 10, fx(c, 2) + " pF", 9, "big") + stext(88, 9, fx(c * 0.693, 1) + " µs pulse", 5, "", "end"); },
  out: (f) => { const c = capPF(f.p, f.o), i = capPF(f.p, { ...f.o, shift: 0 }); return [["Overlap length", fx(f.p) + " mm"], ["Capacitance", fx(c, 2) + " pF"], ["Error from sideways shift", (i ? fx((c / i - 1) * 100, 1) : "0.0") + "% of reading"]]; },
};

/* 3. LVDT */
const lv = (p) => { const u = p / 20, g = (u * (1 - 0.06 * u * u)) / 0.94; return [1.25 * (1 + 0.8 * g), 1.25 * (1 - 0.8 * g)]; };
const LC = 28;
const lvdt = {
  cfg: { x0: 110, min: -20, max: 20 }, options: { demod: "raw" },
  label: "An LVDT cut open along its length: a primary coil between two secondary coils, with a nickel-iron core sliding through the bore on a rod that the carriage pushes.",
  build() {
    const z = 30, b = [];
    b.push(pedestal(LC - 52, 12, -14, 6, 16), pedestal(LC + 38, 12, -14, 6, 16));
    b.push(cableTo([LC - 56, -8, 34], LC - 66, 12, -30), cableTo([LC - 56, -8, 26], LC - 63, 26, -34));
    b.push(S(G.disc(LC - 56, LC - 52, 17, axisX(CY, z), P), { tone: "mid" }));
    b.push(cutTube(LC - 52, LC + 52, 15, 16.5, CY, z, { tone: "mid" }));
    b.push(cutTube(LC - 52, LC - 16, 7.5, 14.6, CY, z, { tone: "hi", cls: "coilB", wires: 15, turns: 15 }));
    b.push(cutTube(LC - 14, LC + 14, 7.5, 14.6, CY, z, { tone: "hi", cls: "coilP", wires: 12, turns: 12 }));
    b.push(cutTube(LC + 16, LC + 52, 7.5, 14.6, CY, z, { tone: "hi", cls: "coilA", wires: 15, turns: 15 }));
    const F = axisX(CY, z), c = LC - 110;
    const tool = S(G.disc(c - 24, c - 22, 2, F, P), { tone: "mid" }) + S(G.disc(c - 22, c + 22, 5.2, F, P, { bevel: 0.4 }), { tone: "hi", lit: true, inner: L([-20, 20].map((s) => G.arcOf(F, c + s, 5.2, P)).join(""), { tone: "lo" }) }) + S(G.disc(c + 22, 8, 1.7, F, P), { tone: "hi" });
    const F2 = axisX(CY, z);
    const plate = S(G.ringBand(LC + 52, LC + 56, 5.8, 17, F2, P), { tone: "hi" }) + D(G.dotsOf(F2, LC + 56, 12, 6, P, { all: true }), { size: 0.7 });
    const front = plate + `<g class="l-rod"></g>`;
    const arm = box(-4, 18, 10, 8, 4.5, 15, 0.8, { tone: "hi" }, 0.3) + box(-4, -10, 25, 8, 32.5, 10, 1.2, { tone: "hi" }, 0.5) + S(G.disc(4, 7, 3.4, F, P), { tone: "mid" }) + S(G.disc(7, 10, 1.7, F, P), { tone: "hi" }) + D([at([0, 12, 35]), at([0, 18, 35])], { size: 0.6 });
    return { back: b.join(""), tool, front, arm };
  },
  update(f, X) {
    const [a, b] = lv(f.p); f.svg.style.setProperty("--va", (a / 2.3).toFixed(3)); f.svg.style.setProperty("--vb", (b / 2.3).toFixed(3));
    if (f.state.x !== X) { f.state.x = X; f.el(".l-rod").innerHTML = S(G.disc(LC + 54, X - 3, 1.7, axisX(CY, 30), P), { tone: "hi" }) + L(G.arcOf(axisX(CY, 30), LC + 56, 1.7, P), { tone: "lo" }); }
  },
  curve: (p, o) => { const [a, b] = lv(p); return o.demod === "raw" ? Math.abs(a - b) : (a - b) * 5; }, y: [-10, 10], range: (o) => (o.demod === "raw" ? [0, 2.5] : [-10, 10]), yl: "Output, V",
  yname: (o) => (o.demod === "raw" ? "Raw AC amplitude, V rms" : "Demodulated output, V dc"),
  screen(f) {
    const [a, b] = lv(f.p), ph = f.t * 5, s = Math.SQRT2 * 3.4;
    if (f.o.demod === "raw") return trace(fn((x) => 23 - a * s * Math.sin(x * 0.27 - ph)), "ta") + trace(fn((x) => 23 - b * s * Math.sin(x * 0.27 - ph)), "tb") + stext(4, 7, "A " + fx(a, 2) + " V", 5.5, "ca") + stext(88, 7, "B " + fx(b, 2) + " V", 5.5, "cb", "end");
    const v = (a - b) * 5; return `<path class="iso-line" data-tone="mid" d="M0 26H92"/>` + trace(`M0 ${(26 - v * 1.35).toFixed(2)}H92`) + stext(4, 10, (v > 0.05 ? "+" : "") + fx(v, 2) + " V", 9, "big");
  },
  out: (f) => { const [a, b] = lv(f.p); return [["Core position", (f.p > 0.05 ? "+" : "") + fx(f.p, 1) + " mm"], ["Secondary A / B", fx(a, 2) + " / " + fx(b, 2) + " V rms"], f.o.demod === "raw" ? ["Raw difference", fx(Math.abs(a - b), 2) + " V rms"] : ["Demodulated", fx((a - b) * 5, 2) + " V dc"]]; },
};

/* 3b. Inductive: a coil whose inductance falls as the core is drawn out */
const COP = 0.0039, MANG = 0.00002, WC = 2 * Math.PI * 10000; /* resistance change per °C; 10 kHz drive */
const indZ = (p, o, hot) => {
  const r = 60 * (1 + (o.wire === "manganin" ? MANG : COP) * (hot ? 60 : 0)), z = (l) => Math.hypot(r, WC * l * 1e-3);
  return o.coils === "one" ? [z(indL(p))] : [z(8 - p / 5), z(2 + p / 5)];
};
const indL = (p) => 2 + 6 * (1 - p / 36);
const indV = (p, o, hot) => { const z = indZ(p, o, hot); return o.coils === "one" ? z[0] * 0.01 : (z[1] - z[0]) * 0.01; };
const indFalse = (p, o) => (o.temp === "80" ? (indV(p, o, true) - indV(p, o, false)) / ((indV(p + 0.01, o, false) - indV(p - 0.01, o, false)) / 0.02) : 0);
const ind = {
  cfg: { x0: 100, min: 0, max: 30 }, options: { coils: "one", wire: "copper", temp: "20" },
  label: "An inductive sensor cut open: a nickel-iron core on an aluminum rod slides out of a wound coil inside a steel housing as the carriage moves right.",
  build(id, o) {
    const z = 30, F = axisX(CY, z), b = [], two = o.coils === "two", h0 = -52, h1 = 14, c = two ? -133 : -106, r = two ? 14 : 18;
    b.push(pedestal(h0 + 2, 12, -14, 6, 16), pedestal(h1 - 14, 12, -14, 6, 16));
    b.push(cableTo([h0 - 4, -8, 34], h0 - 14 > -54 ? h0 - 14 : -54, 12, -30));
    b.push(S(G.disc(h0 - 4, h0, 17, F, P), { tone: "mid" }), cutTube(h0, h1, 15, 16.5, CY, z, { tone: "mid" }));
    if (two) b.push(cutTube(-47, -19, 7.5, 14.6, CY, z, { tone: "hi", cls: "coilB", wires: 13, turns: 13 }), cutTube(-17, 11, 7.5, 14.6, CY, z, { tone: "hi", cls: "coilA", wires: 13, turns: 13 }));
    else b.push(cutTube(-24, 12, 7.5, 14.6, CY, z, { tone: "hi", cls: "coilA", wires: 17, turns: 17 }));
    const tool = S(G.disc(c - r, c + r, 5.2, F, P, { bevel: 0.4 }), { tone: "hi", lit: true, inner: L([-r + 2, r - 2].map((s) => G.arcOf(F, c + s, 5.2, P)).join(""), { tone: "lo" }) }) + S(G.disc(c + r, 8, 1.7, F, P), { tone: "hi" });
    const front = S(G.ringBand(h1, h1 + 4, 5.8, 17, F, P), { tone: "hi" }) + D(G.dotsOf(F, h1 + 4, 12, 6, P, { all: true }), { size: 0.7 }) + `<g class="l-rod"></g>`;
    const arm = box(-4, 18, 10, 8, 4.5, 15, 0.8, { tone: "hi" }, 0.3) + box(-4, -10, 25, 8, 32.5, 10, 1.2, { tone: "hi" }, 0.5) + S(G.disc(4, 7, 3.4, F, P), { tone: "mid" }) + S(G.disc(7, 10, 1.7, F, P), { tone: "hi" }) + D([at([0, 12, 35]), at([0, 18, 35])], { size: 0.6 });
    return { back: b.join(""), tool, front, arm };
  },
  update(f, X) {
    const z = indZ(f.p, f.o, f.o.temp === "80"), two = f.o.coils === "two"; f.svg.style.setProperty("--va", ((two ? z[1] : z[0]) / 520).toFixed(3)); f.svg.style.setProperty("--vb", (z[0] / 520).toFixed(3));
    const key = X + f.o.coils; if (f.state.x !== key || !f.el(".l-rod").firstChild) { f.state.x = key; const F = axisX(CY, 30), end = X + (two ? -119 : -88), x0 = 16;
      f.el(".l-rod").innerHTML = (end > x0 + 2.4 ? S(G.disc(x0, end, 5.2, F, P, { bevel: 0.4 }), { tone: "hi", lit: true }) : "") + S(G.disc(Math.max(x0, end), X - 3, 1.7, F, P), { tone: "hi" }) + L(G.arcOf(F, 18, end > x0 + 2.4 ? 5.2 : 1.7, P), { tone: "lo" }); }
  },
  curve: (p, o) => indV(p, o, o.temp === "80"), ideal: (p, o) => indV(p, o, false), y: [0, 6], range: (o) => (o.coils === "one" ? [0, 6] : [-4, 4]), yl: "Output, V", xt: [0, 10, 20, 30],
  yname: (o) => (o.coils === "one" ? "Coil voltage, V rms" : "Coil 2 minus coil 1, V dc"),
  screen(f) {
    const hot = f.o.temp === "80", z = indZ(f.p, f.o, hot).map((v) => v * 0.01), ph = f.t * 5, w = (a) => fn((x) => 24 - a * 2.9 * Math.sin(x * 0.27 - ph)), v = indV(f.p, f.o, hot);
    return f.o.coils === "one" ? trace(w(z[0])) + stext(4, 8, fx(v, 3) + " V", 7, "big") : trace(w(z[1]), "ta") + trace(w(z[0]), "tb") + stext(4, 7, "1  " + fx(z[0], 2) + " V", 5.5, "cb") + stext(88, 7, "2  " + fx(z[1], 2) + " V", 5.5, "ca", "end");
  },
  out: (f) => { const v = indV(f.p, f.o, f.o.temp === "80"), e = indFalse(f.p, f.o); return [["Core drawn out by", fx(f.p) + " mm"], f.o.coils === "one" ? ["Inductance", fx(indL(f.p), 2) + " mH"] : ["Coil 1 / coil 2", fx(8 - f.p / 5, 2) + " / " + fx(2 + f.p / 5, 2) + " mH"], ["Output", (f.o.coils === "two" && v > 0.0005 ? "+" : "") + fx(v, 3) + " V"], ["False movement from heat", (e > 0.005 ? "+" : "") + fx(e, 2) + " mm"]]; },
};

/* 4. Hall and magnetoresistive array */
const HX = [10, 30, 50, 70, 90];
const field = (p, x) => 1 / (1 + ((p - x) / 9) ** 2) ** 1.5;
const hallV = (p, x, o) => { const b = field(p, x); return o.type === "hall" ? (o.face === "N" ? 1 : -1) * 80 * b : 60 * b * b; };
function hallRead(p, o) {
  const v = HX.map((x) => Math.abs(hallV(p, x, o))); let i = v.indexOf(Math.max(...v)); let j = i === 0 ? 1 : i === 4 ? 3 : v[i - 1] > v[i + 1] ? i - 1 : i + 1; const a = Math.min(i, j), r = v[a + 1] / v[a];
  /* past an end chip there is no neighbor on the far side, so use that chip's own strength */
  if (i === 0 || i === 4) { const top = o.type === "hall" ? 80 : 60, b = (v[i] / top) ** (o.type === "hall" ? 1 : 0.5), off = 9 * Math.sqrt(Math.max(0, b ** (-2 / 3) - 1)), out = HX[i] + (i ? off : -off); if (Math.abs(Math.abs(hallV(out, HX[j], o)) - v[j]) < Math.abs(Math.abs(hallV(2 * HX[i] - out, HX[j], o)) - v[j])) return { near: i, pos: out }; }
  let lo = HX[a], hi = HX[a + 1]; for (let n = 0; n < 40; n++) { const m = (lo + hi) / 2; const q = Math.abs(hallV(m, HX[a + 1], o)) / Math.abs(hallV(m, HX[a], o)); if (q < r) lo = m; else hi = m; }
  return { near: i, pos: (lo + hi) / 2 };
}
const hall = {
  cfg: { x0: 0, min: 0, max: 100 }, options: { type: "hall", face: "N" },
  label: "Five magnetic sensing chips in a row on a circuit board, with a bar magnet carried above them by the carriage. The scope shows one bar per chip.",
  build(id, o) {
    const b = [pedestal(-6, 12, -14, 6, 18), pedestal(44, 12, -14, 6, 18), pedestal(94, 12, -14, 6, 18)];
    b.push(cableTo([86, -18, 19.5], 86, 26));
    b.push(box(-12, -18, 18, 124, 28, 2.6, 1.5, { tone: "mid" }, 0.4), screwsTop([[-8, -14], [-8, 6], [108, 6]], 20.6), box(100, -12, 20.6, 6, 12, 3.4, 0.6, { tone: "mid" }), D([-10, -7.5, -5, -2.5].map((y) => at([103, y, 24])), { size: 0.5 }));
    HX.forEach((x, i) => { let legs = ""; for (const y of [-2.4, 0, 2.4]) legs += k.lineOnTop([x + y, CY + 4], [x + y, CY + 7], 20.6, P); let run = k.onTop([[x - 2.4, CY + 7], [x - 2.4, CY + 7 + 1 + i * 0.9], [100, CY + 8 + i * 0.9]], 20.6, P).replace(/^/, "");
      b.push(L(legs, { tone: "hi" }), L(run + k.lineOnTop([100, CY + 8 + i * 0.9], [106, CY + 8 + i * 0.9], 20.6, P), { tone: "faint", free: true }));
      b.push(box(x - 4, CY - 4, 20.6, 8, 8, 2.4, 0.6, { tone: "hi", className: "chip" }), `<path class="sigtint chip${i}" d="${quadZ(x - 4, x + 4, CY - 4, CY + 4, 23)}"/>`, D([at([x - 2.6, CY + 2.6, 23])], { size: 0.6 })); });
    const N = (z) => box(-7, CY - 6, z, 14, 12, 6, 0.8, { tone: "hi", className: "npole" }) + sideText(0, CY + 6, z + 1.2, "N", 5, "hi"), So = (z) => box(-7, CY - 6, z, 14, 12, 6, 0.8, { tone: "hi", className: "spole" }) + sideText(0, CY + 6, z + 1.2, "S", 5, "hi");
    const tool = (o.face === "N" ? N(27) + So(33) : So(27) + N(33));
    const arm = box(-17, 18, 10, 8, 4.5, 29, 0.8, { tone: "hi" }, 0.3) + box(-17, -9, 39, 23, 31.5, 4, 1, { tone: "hi" }, 0.5) + screwsTop([[0, -5], [-13, 1], [-13, 18]], 43);
    return { back: b.join(""), tool, arm };
  },
  update(f) { HX.forEach((x, i) => f.el(".chip" + i).setAttribute("style", `opacity:${(field(f.p, x) * 0.95).toFixed(2)}`)); },
  curve: (p, o) => hallV(p, 50, o), y: [-80, 80], range: (o) => (o.type === "hall" ? [-80, 80] : [0, 80]), yname: (o) => (o.type === "hall" ? "Middle chip alone, mV" : "Middle chip alone, resistance change (arbitrary units)"),
  screen(f) {
    const h = f.o.type === "hall", zero = h ? 24 : 38; let s = `<path class="iso-line" data-tone="mid" d="M0 ${zero}H92"/>`;
    HX.forEach((x, i) => { const v = hallV(f.p, x, f.o) * (h ? 0.2 : 0.45); s += `<rect class="bar" x="${8 + i * 17}" y="${(v > 0 ? zero - v : zero).toFixed(2)}" width="9" height="${Math.max(0.2, Math.abs(v)).toFixed(2)}"/>`; });
    return s + stext(4, 7, h ? "five Hall outputs" : "five MR outputs", 5) ;
  },
  out: (f) => { const r = hallRead(f.p, f.o), v = hallV(f.p, HX[r.near], f.o); return [["Strongest chip (coarse)", "no. " + (r.near + 1) + " at " + HX[r.near] + " mm"], ["Its signal", fx(v, 1) + (f.o.type === "hall" ? " mV" : " units")], ["Coarse and fine combined", fx(r.pos) + " mm"]]; },
};

/* 5. Magnetostrictive */
const VSON = 3000, PICK = 20; /* m/s ; mm from pickup to zero */
const tof = (p) => ((p + PICK) / 1000 / VSON) * 1e6;
const span = (o) => (o.damper === "off" ? 100 : 50); /* µs across the scope */
const tofR = (p) => (244 - p) / 3; /* reflection from the bare end */
const CYC = 60, SHOW = 4.2; /* µs shown per cycle, seconds on screen per cycle */
const ringing = (t) => (t < 0 ? 0 : 9 * Math.exp(-t / 1.5) * Math.sin(t * 4.4));
const echo = (t) => Math.exp(-((t / 1.15) ** 2)) * Math.cos(t * 3.2);
const mag = {
  cfg: { x0: 0, min: 0, max: 100 }, options: { damper: "on" },
  label: "A magnetostrictive transducer cut open: an electronics head and pickup coil on the left, a waveguide wire inside a tube, a damper at the far end and a ring magnet on the carriage around the tube. A pulse of current and the returning sonic wave are shown along the wire.",
  build(id, o) {
    const z = 30, F = axisX(CY, z), b = [];
    b.push(pedestal(-50, 24, -14, 6, 12), pedestal(110, 12, -12, 4, 20));
    b.push(cableTo([-40, -19, 20], -40, 12));
    b.push(box(-54, -19, 12, 27, 30, 36, 3, { tone: "hi" }, 0.8), L(k.planOutline({ x: -51, y: -16, w: 21, d: 24, r: 2 }, 48, P, 4), { tone: "lo" }), screwsTop([[-49, -14], [-32, -14], [-49, 6], [-32, 6]], 48));
    const fins = []; for (let i = 0; i < 4; i++) fins.push(quadY(-50, -31, 18 + i * 3, 19.4 + i * 3, 11)); b.push(L(fins.join(""), { tone: "lo" }), `<path class="led" d="${quadY(-50, -46, 40, 43, 11)}"/>`);
    b.push(S(G.disc(-27, -25, 9, F, P), { tone: "mid" }), S(G.disc(-25, -15, 7, F, P), { tone: "hi", className: "pick", inner: L([1, 2, 3, 4, 5, 6, 7, 8, 9].map((s) => G.arcOf(F, -25 + s, 7, P)).join(""), { tone: "mid" }) }), S(G.disc(-15, -13.5, 8, F, P), { tone: "mid" }));
    const wave = `<path class="wire2" d="${k.segment([-13.5, CY, z], [112, CY, z], P)}"/><path class="wire" d="${k.segment([-13.5, CY, z], [112, CY, z], P)}"/><path class="cur"/><g class="wv"></g>`;
    const guide = S(G.disc(-13.5, -10, 10, F, P), { tone: "hi" }) + D(G.dotsOf(F, -10, 8, 6, P, { all: true }), { size: 0.5 }) + cutTube(-10, 108, 5.2, 6.6, CY, z, { tone: "hi" }) + wave;
    b.push(`<defs><clipPath id="${id}-c"><path class="m-clip"/></clipPath></defs><g id="${id}-g">${guide}</g>`);
    const tool = S(G.ringBand(-5, 5, 9, 15, F, P), { tone: "hi", lit: true, inner: L(G.arcOf(F, 0, 15, P), { tone: "lo" }) }) + G.dotsOf(F, 5, 12, 4, P, { all: true, phase: Math.PI / 4 }).map(([x, y]) => `<circle class="mdot" cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="2.6"/>`).join("");
    const front = `<g clip-path="url(#${id}-c)"><use href="#${id}-g"/></g>` + S(G.disc(108, 112, 9, F, P), { tone: "mid" }) + (o.damper === "off" ? S(G.disc(112, 118, 1.2, F, P), { tone: "hi" }) : S(G.solidOf([[112, 6.4], [117, 7.4], [122, 6.6]], F, P), { tone: "hi", className: "damp" }));
    const arm = box(-4, 18, 10, 8, 4.5, 26, 0.8, { tone: "hi" }, 0.3) + box(-4, 10.4, 25, 8, 9, 10, 1, { tone: "hi" }, 0.4) + D([at([0, 13, 35]), at([0, 17, 35])], { size: 0.6 });
    return { back: b.join(""), tool, front, arm };
  },
  update(f, X) {
    if (f.state.x !== X) { f.state.x = X; const F = axisX(CY, 30), pts = []; for (const s of [X + 5, 109]) for (let i = 0; i < 24; i++) pts.push(at(G.pointOf(F, s, 8.6, (i / 24) * 2 * Math.PI))); f.el(".m-clip").setAttribute("d", k.pathOf(G.hullOf(pts), true)); }
    const T = matchMedia("(prefers-reduced-motion: reduce)").matches ? tof(f.p) * 0.55 : ((f.t * CYC / SHOW) % (span(f.o) + 10)) - 3; f.state.T = T;
    const on = T > 0 && T < 2.2; f.el(".cur").setAttribute("d", on ? k.segment([-13.5, CY, 30], [112, CY, 30], P) : ""); f.el(".cur").style.opacity = on ? Math.sin((T / 2.2) * Math.PI) : 0;
    const w = [], tw = (x, a) => { if (x < -14 || x > 111 || a < 0.03) return; for (let i = -3; i <= 3; i++) { const e = Math.exp(-(i * i) / 4) * a, th = 2.2 + i * 0.5; const c = Math.cos(th), s = Math.sin(th), r = 1.2 + 3.2 * e; w.push(`<path class="twist" style="opacity:${e.toFixed(2)}" d="${k.segment([x + i * 1.7, CY - r * c, 30 - r * s], [x + i * 1.7, CY + r * c, 30 + r * s], P)}"/>`); } };
    if (T > 0) { const d = (T * VSON) / 1000; const birth = Math.min(1, T / 1.5); tw(X - d, birth); if (f.o.damper === "off") tw(X + d < 112 ? X + d : 224 - X - d, birth); else tw(X + d, birth * clamp((110 - X - d) / 12, 0, 1)); }
    f.el(".wv").innerHTML = w.join(""); f.el(".pick").classList.toggle("on", Math.abs(T - tof(f.p)) < 1.6 || (f.o.damper === "off" && Math.abs(T - tofR(f.p)) < 1.6));
  },
  curve: (p) => tof(p), y: [0, 45], yl: "Time of flight, µs",
  screen(f) {
    const T = f.state.T ?? 0, t1 = tof(f.p), sp = span(f.o), X = (t) => 6 + (t / sp) * 84, end = clamp(X(T), 6, 90);
    const y = (x) => { const t = ((x - 6) / 84) * sp; return 26 - (t < 0 ? 0 : ringing(t) * 0.9) - 9 * echo(t - t1) - (sp > 50 ? 8 * echo(t - tofR(f.p)) : 0); };
    let d = "", g = ""; for (let i = 0; i <= 460; i++) { const x = (i / 460) * 92; const s = x.toFixed(2) + " " + clamp(y(x), 2, 41).toFixed(2); g += (i ? "L" : "M") + s; if (x <= end) d += (i ? "L" : "M") + s; }
    return trace(g, "ghost") + trace(d) + `<path class="iso-line" data-tone="hi" d="M${X(0)} 40V36M${X(t1).toFixed(2)} 40V36M${X(0)} 38H${X(t1).toFixed(2)}"/>` + stext(88, 9, fx(t1, 2) + " µs", 8, "big", "end");
  },
  out: (f) => [["Magnet position", fx(f.p) + " mm"], ["Time of flight", fx(tof(f.p), 2) + " µs"], ["Distance from pickup", fx(tof(f.p), 2) + " µs × 3000 m/s = " + fx(f.p + PICK) + " mm"], ...(f.o.damper === "off" ? [["False echo from the bare end", fx(tofR(f.p), 1) + " µs"]] : [])],
};

/* 6. Encoder */
const gray = (n) => n ^ (n >> 1), PIT = 3;
const code = (n, o) => (o.code === "gray" ? gray(n) : n);
const cell = (p) => clamp(Math.floor(p / PIT), 0, 31);
/* the most significant detector sits 0.6 mm ahead of the others */
const bitsAt = (p, o) => [4, 3, 2, 1, 0].map((b) => (code(cell(p + (b === 4 ? 0.6 : 0)), o) >> b) & 1);
const decode = (bits, o) => { let n = bits.reduce((a, b) => a * 2 + b, 0); if (o.code === "gray") for (let s = n >> 1; s; s >>= 1) n ^= s; return n; };
const enc = {
  cfg: { x0: 0, min: 0, max: 95 }, options: { code: "binary" },
  label: "A glass encoder scale standing on edge, with five coded tracks and one fine incremental track. A read head on the carriage straddles it and reads the pattern under its slit.",
  build(id, o) {
    const b = [], y = -3;
    b.push(cableTo([90, -12, 3], 90, 26));
    b.push(box(-12, -12, 0, 124, 18, 5, 1.5, { tone: "mid" }, 0.6), screwsTop([[-8, -8], [-8, 2], [108, -8], [108, 2]], 5), box(-8, -9, 5, 116, 12, 5, 0.8, { tone: "mid" }, 0.4));
    b.push(`<g class="head-b">${box(-9, -16, 12, 18, 6, 38, 1.2, { tone: "mid" })}</g>`);
    b.push(box(-6, -5, 10, 111, 2, 36, 0.3, { tone: "hi", className: "glass" }));
    const row = (i) => [41 - i * 5.2, 45.2 - i * 5.2]; let d = "";
    for (let i = 0; i < 5; i++) { const bit = 4 - i; let s = -1; for (let n = 0; n <= 32; n++) { const on = n < 32 && (code(n, o) >> bit) & 1; if (on && s < 0) s = n; if (!on && s >= 0) { d += quadY(s * PIT, n * PIT, ...row(i), y); s = -1; } } }
    for (let x = 0; x < 96; x += 4) d += quadY(x, x + 2, 12.5, 18, y);
    b.push(fill(d, "opaque"));
    const tool = "";
    const dots = [0, 1, 2, 3, 4].map((i) => { const q = at([i === 0 ? 0.6 : 0, 0.5, (row(i)[0] + row(i)[1]) / 2]); return `<circle class="bit bit${i}" cx="${q[0].toFixed(1)}" cy="${q[1].toFixed(1)}" r="3"/>`; }).join("") + [0, 1].map((i) => { const q = at([i ? 1 : 0, 0.5, i ? 13.4 : 16.8]); return `<circle class="bit inc${i}" cx="${q[0].toFixed(1)}" cy="${q[1].toFixed(1)}" r="2.2"/>`; }).join("");
    const front = `<g class="head-f">${box(-9, -16, 48, 18, 21, 5, 1.2, { tone: "hi", lit: true }, 0.4)}${box(-9, 0.5, 11, 3, 4.5, 37, 0.6, { tone: "hi", lit: true })}${box(6, 0.5, 11, 3, 4.5, 37, 0.6, { tone: "hi", lit: true })}${dots}</g>`;
    const arm = box(-17, 18, 10, 8, 4.5, 38, 0.8, { tone: "hi" }, 0.3) + box(-17, 5, 48, 14, 17.5, 5, 1, { tone: "hi" }, 0.4) + screwsTop([[-6, 9], [-13, 18]], 53);
    return { back: b.join(""), tool, front, arm };
  },
  update(f, X) {
    const m = move(X); f.el(".head-b").setAttribute("transform", m); f.el(".head-f").setAttribute("transform", m);
    const s = f.state; if (s.on === undefined) { s.on = true; s.zero = 0; }
    const b = bitsAt(f.p, f.o); b.forEach((v, i) => f.el(".bit" + i).classList.toggle("on", s.on && !!v));
    const ph = ((f.p % 4) + 4) % 4; f.el(".inc0").classList.toggle("on", s.on && ph < 2); f.el(".inc1").classList.toggle("on", s.on && ph >= 1 && ph < 3);
  },
  curve: (p, o) => decode(bitsAt(p, o), o) * PIT, y: [0, 96], yl: "Absolute reading, mm", steps: 760, xt: [0, 48, 95],
  screen(f) {
    if (f.state.on === false) return stext(46, 24, "power off", 8, "", "middle");
    const wv = (off, hi) => { let d = ""; for (let i = 0; i <= 184; i++) { const x = i / 2, p = f.p + (x - 46) / 5, ph = (((p - off) % 4) + 4) % 4, y = ph < 2 && p >= 0 && p < 96 ? hi - 7 : hi; d += (i ? "L" : "M") + x + " " + y; } return d; };
    return trace(wv(0, 24), "ta") + trace(wv(1, 37), "tb") + `<path class="iso-line" data-tone="hi" d="M46 13V41"/>` + stext(3, 9, bitsAt(f.p, f.o).join(" "), 7, "big") + stext(89, 22, "A", 5, "ca", "end") + stext(89, 35, "B", 5, "cb", "end");
  },
  out: (f) => { const s = f.state, on = s.on !== false; return [["True position", fx(f.p) + " mm"], ["Incremental count × 1 mm", on ? Math.floor(f.p) - (s.zero || 0) + " mm" : "no power"], ["Absolute code", on ? bitsAt(f.p, f.o).join("") + " → " + decode(bitsAt(f.p, f.o), f.o) * PIT + " mm" : "no power"]]; },
};
