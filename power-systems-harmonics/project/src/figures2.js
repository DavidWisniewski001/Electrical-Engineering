/* Machines for Chapters 3 to 10, built from the same parts */
Object.assign(Rig.prototype, {
  grid(L, x, y, name, frac, part, o = {}) { /* incoming cubicle with a gauge and three bushings */
    const h = o.h ?? 60; this.box(L, x, y, 34, 38, 0, h, { r: 2, bevel: .8, tone: "hi", part });
    this.put(L + .1, 0, this.gauge(y + 38, x + 17, h - 21, 11, frac, { ticks: 10, marks: o.marks }) + this.yText(y + 38, x + 17, h - 45, name, 7.5, "hi") + this.vents(y + 38, x + 6, 4, 22, 2) + this.yDots(y + 38, [[x + 3, h - 4], [x + 31, h - 4]], .6), part);
    if (!o.bare) for (const dx of [7, 17, 27]) this.insulator(L + .2, x + dx, y + 18, h, 12, 2.8, { part });
  },
  dialDisc(L, k, x, y, z, r, part, name) { this.put(L, k, solidSvg(G.disc(0, 3, r, G.frameAlong([x, y, z], [0, 1, 0]), this.P), { tone: "hi", lit: true }) + (name ? this.yText(y, x - r - 8, z - 3, name, 7.5, "mid") : ""), part); },
  arrow(x, y, z, deg, len, cls = "arrow") { /* arrow on a +y face, angle counter-clockwise from the right */
    if (len < .8) return dotsSvg([this.at([x, y, z])], { size: 1.6, tone: "hi" });
    const c = Math.cos(deg * RAD), n = Math.sin(deg * RAD), p = (r, q) => this.at([x + c * r - n * q, y, z + n * r + c * q]), hd = Math.min(6, len * .55);
    return `<path class="${cls}" data-free="both" d="${pathOf([p(-len * .25, 0), p(len - hd, 0)])}"/><path class="${cls.includes("ink") ? "inkhead" : "arrowhead"}" d="${pathOf([p(len, 0), p(len - hd, hd * .5), p(len - hd, -hd * .5)], true)}"/>`; },
  cans(L, x, y, cols, tiers, n, part, o = {}) { /* capacitor rack, n cans lit */
    const px = 8.4, w = cols * px + 4, d = 20;
    for (const dx of [2, w - 6]) this.box(L, x + dx, y + 2, 4, d - 4, 0, 6);
    for (let t = 0; t < tiers; t++) { const z = 6 + t * 22; this.box(L + 1 + t, x, y, w, d, z, 2.6, { r: .8, tone: "hi", part });
      for (let i = 0; i < cols; i++) { const f = n - (t * cols + i), cx = x + 3 + i * px; this.put(L + 1.3 + t, i, this.boxS(cx, y + 3, 5.8, 13, z + 2.6, 13, { r: 1, tone: f > 0 ? "hi" : "mid", className: f > .5 ? "hot" : "" }) + this.cylS(cx + 2.9, y + 9, 1, z + 15.6, 2.6, { crease: "none" }), part); }
      if (t < tiers - 1 || o.top) for (const dx of [0, w - 3.4]) this.put(L + 1.6 + t, dx, this.boxS(x + dx, y + d - 3, 3.4, 3, z + 2.6, 19.4, { r: .5 }), part); }
  },
  reactor(L, x, y, r, turns, part, z0 = 14) { /* air-core reactor on three insulators: more turns, more ohms */
    for (const [dx, dy] of [[-.62, -.5], [.62, -.5], [0, .7]]) this.insulator(L, x + dx * r, y + dy * r, 0, z0 - 4, 2.4, { part });
    let s = this.cylS(x, y, r + 1.5, z0 - 2, 2, { tone: "hi" }); for (let i = 0; i < turns; i++) s += this.cylS(x, y, r, z0 + i * 3.6, 2.9, { tone: "hi", crease: "none" });
    const zt = z0 + turns * 3.6; s += this.cylS(x, y, r + 1.5, zt, 2, { tone: "hi" }) + this.cylS(x, y, r * .35, zt + 2, 1.5) + dotsSvg([this.at([x, y, zt + 3.5])], { size: 1 }); this.put(L + 1, [x, y, 30], s, part); return zt + 3.5;
  },
  grid4(L, x, y, w, h, heat, part) { /* resistor grid in an open frame, elements darken with heat */
    this.box(L, x, y, w, 18, 0, 5, { tone: "lo" }); this.box(L + .1, x + 2, y + 2, w - 4, 12, 5, h, { r: 1, tone: "mid", part }); let f = this.yFill(y + 14, x + 5, 9, w - 10, h - 8, "window");
    const n = 6; for (let i = 0; i < n; i++) { const zz = 13 + i * (h - 16) / (n - 1), z = []; for (let k = 0; k <= 10; k++) z.push([x + 6 + k * (w - 12) / 10, zz + (k % 2 ? 1.8 : -1.8)]); f += `<path class="element" style="stroke:color-mix(in srgb,var(--hot) ${Math.round(Math.max(0, Math.min(1, heat)) * 100)}%,var(--anatomy-hi))" data-free="both" d="${pathOf(z.map(([a, b]) => this.at([a, y + 14, b])))}"/>`; }
    this.put(L + .2, 0, f + this.yDots(y + 14, [[x + 4, h + 2], [x + w - 4, h + 2]], .6), part); this.box(L + .3, x, y, w, 18, 5 + h, 3, { r: 1, tone: "hi", part });
  },
  ringY(L, x, y, z, t, ri, ro, part, o = {}) { this.put(L, 0, solidSvg(G.ringBand(0, t, ri, ro, G.frameAlong([x, y, z], [0, 1, 0]), this.P, { steps: 72 }), { tone: "hi", ...o }), part); },
  radial(y, x, z, r0, r1, deg) { const c = Math.cos(deg * RAD), s = Math.sin(deg * RAD); return pathOf([[x + c * r0, z + s * r0], [x + c * r1, z + s * r1]].map(([a, b]) => this.at([a, y, b]))); },
  arcY(y, x, z, r, a0, a1) { const p = []; for (let i = 0; i <= 40; i++) { const a = (a0 + (a1 - a0) * i / 40) * RAD; p.push(this.at([x + r * Math.cos(a), y, z + r * Math.sin(a)])); } return pathOf(p); },
});
const paperBoard = (rg, L, x, w, y, h, part, f, ghost, scale, zm) => { /* waveform on a board, f(deg) */
  rg.box(L, x - 6, y - 8, w + 12, 8, 5, h, { r: 2, bevel: .8, tone: "mid", part }); rg.box(L - .5, x + 6, y - 14, 10, 22, 0, 5); rg.box(L - .5, x + w - 16, y - 14, 10, 22, 0, 5);
  let g = rg.yFill(y, x - 1, 10, w + 2, h - 10, "paperface") + rg.yLine(y, [[x - 1, 10], [x + w + 1, 10], [x + w + 1, h], [x - 1, h]], { tone: "lo" }, true) + rg.yLine(y, [[x - 1, zm], [x + w + 1, zm]], { tone: "lo" });
  for (let d = 60; d < 360; d += 60) g += rg.yLine(y, [[x + d / 360 * w, 10], [x + d / 360 * w, h]], { tone: "faint" });
  const tr = (fn, cls) => { const p = []; for (let d = 0; d <= 360; d += 1.5) p.push(rg.at([x + d / 360 * w, y, zm + Math.max(-1.6, Math.min(1.6, fn(d))) * scale])); return `<path class="${cls}" data-free="both" d="${pathOf(p)}"/>`; };
  rg.put(L + .1, 0, g + (ghost ? tr(ghost, "ghost") : "") + tr(f, "trace"), part);
};

Object.assign(FIG, {
  /* 3.1 rectifier, smoothing choke, motor */
  recti: (() => { const rg = new Rig(boxOf(330, 124, 104), 60, 18); return { rg, spin: 1, speed: 1,
    draw(s, o) {
      rg.plate(330, 124, "220 V  CENTRE TAP");
      /* supply transformer: core and two half windings */
      rg.box(3, -154, -34, 44, 12, 0, 58, { r: 1, tone: "mid", part: "ac" }); rg.put(4, -132, rg.cylS(-146, -16, 11, 8, 40, { tone: "hi" }) + rg.cylS(-146, -16, 11.8, 26, 4, { tone: "mid" }) + rg.cylS(-118, -16, 11, 8, 18, { tone: "hi" }) + rg.cylS(-118, -16, 11, 30, 18, { tone: "hi" }), "ac"); rg.box(4.5, -156, -30, 48, 20, 48, 9, { r: 1, tone: "mid", part: "ac" });
      /* two thyristors in heat sinks */
      [-84, -50].forEach((x, i) => { for (let k = 0; k < 5; k++) rg.put(5 + i, k, rg.boxS(x - 11, -36 + k * 5, 22, 2, 6, 20, { r: .4, tone: "mid" }), "scr"); rg.put(5.5 + i, 0, rg.cylS(x, -8, 9, 6, 7, { tone: "hi", lit: true }) + rg.cylS(x, -8, 6.5, 13, 5, { tone: "hi", className: "hot" }) + rg.cylS(x, -8, 9, 18, 5, { tone: "hi", lit: true }) + rg.yText(4, x, 0, "T" + (i + 1), 7.5, "hi"), "scr"); rg.box(4.8, x - 13, -40, 26, 44, 0, 6, { tone: "lo" }); });
      /* firing unit */
      rg.box(8, -154, 16, 34, 24, 0, 36, { r: 2, bevel: .8, tone: "hi", part: "fire" }); rg.put(9, 0, rg.gauge(40, -137, 21, 11.5, s.al / 180, { ticks: 12 }) + rg.yText(40, -137, 1.5, "\u03b1", 7.5, "hi"), "fire"); rg.wire(8.4, 1, [[-120, 28, 5], [-108, 28, .3], [-84, 22, .3], [-84, 4, 4]], { tone: "hi", part: "fire" }); rg.wire(8.4, 2, [[-84, 22, .3], [-50, 22, .3], [-50, 4, 4]], { tone: "hi", part: "fire" });
      /* choke or a plain link */
      rg.box(3, -22, -34, 52, 34, 0, 5, { tone: "lo" });
      if (s.ld === "big") { rg.box(4, -14, -28, 36, 8, 5, 40, { r: 1, tone: "mid", part: "choke" }); const c = coil(-13, 21, [-14, 24], 13, 9, "x", rg.P, 18); rg.put(5, 60, rg.rodS([-18, -14, 24], [-14, -14, 24], 15, { tone: "hi" }) + rg.rodS([-14, -14, 24], [22, -14, 24], 9) + lineSvg(c.back, { tone: "mid" }) + `<g class="wind">${lineSvg(c.front, { tone: "hi", free: true })}</g>` + rg.rodS([22, -14, 24], [26, -14, 24], 15, { tone: "hi" }), "choke"); }
      else { rg.cyl(4, -14, -14, 3, 5, 12, { part: "choke" }); rg.cyl(4, 22, -14, 3, 5, 12, { part: "choke" }); rg.rod(5, [-16, -14, 19], [24, -14, 19], 2.2, { tone: "hi", part: "choke" }); }
      /* dc motor with flywheel */
      rg.box(5, 62, -30, 60, 32, 0, 7, { tone: "mid" }); rg.rod(6, [60, -14, 30], [70, -14, 30], 14, { tone: "hi", part: "mot" }); rg.rod(6.1, [70, -14, 30], [112, -14, 30], 20, { tone: "hi", part: "mot" }); rg.rod(6.2, [112, -14, 30], [118, -14, 30], 15, { tone: "hi", part: "mot" }); rg.rod(6.3, [118, -14, 30], [130, -14, 30], 3.4, { tone: "hi" }); rg.box(6.05, 80, -20, 22, 12, 49, 7, { r: 1, tone: "mid" });
      rg.rod(6.4, [130, -14, 30], [137, -14, 30], 22, { tone: "hi", lit: true, part: "mot" }); rg.slot(7, 0, "wheel", "mot");
      rg.box(8, 60, 18, 40, 22, 0, 40, { r: 2, bevel: .8, tone: "hi", part: "mot" }); rg.put(9, 0, rg.gauge(40, 80, 23, 13, (o.vo + 200) / 400, { ticks: 8 }) + rg.yText(40, 80, 1, "Vdc", 7, "hi"), "mot");
      const w = (p, part) => rg.wire(7.5, 0, p, { tone: "hi", cls: "bus", part });
      w([[-118, -4, 26], [-106, 8, .3], [-96, 8, .3], [-84, 1, 13]], "ac"); w([[-41, -8, 20], [-32, 10, .3], [-24, 10, .3], [-14, -4, 12]], "scr"); w([[24, -4, 12], [36, 10, .3], [54, 10, .3], [72, -2, 14]], "choke");
      return rg.flush();
    },
    live(t, s, o) { const a = t * o.vo * .7, F = (d, r) => { const c = Math.cos((a + d) * RAD), n = Math.sin((a + d) * RAD); return rg.at([137, -14 + r * c, 30 + r * n]); }; let g = ""; for (const d of [0, 60, 120]) g += lineSvg(pathOf([F(d, 19), F(d + 180, 19)]), { tone: "mid", free: true }); return { wheel: g + `<path class="hotline" data-free="both" d="${pathOf([F(0, 4), F(0, 19)])}"/>` + dotsSvg([rg.at([137, -14, 30])], { size: 2.4, tone: "hi" }) }; },
    badges: () => [["A", [-132, -10, 78], "ac"], ["B", [-67, -20, 46], "scr"], ["C", [-120, 40, 34], "fire"], ["D", [4, -14, 60], "choke"], ["E", [96, -10, 74], "mot"]], note: "recti" }; })(),

  /* 3.2 up to four bridges with phase-shifting transformers; dials show their 5th harmonic */
  pulse: (() => { const rg = new Rig(boxOf(372, 116, 116), 62, 16), X = [-172, -134, -96, -58]; return { rg,
    draw(s, o) {
      rg.plate(372, 116, "6 / 12 / 18 / 24 PULSE"); const P5 = M.pulseH(5, s).each;
      X.forEach((x, i) => { const on = i < s.n, op = on ? 1 : .3; const put = (L, k, v, p) => rg.put(L, k, `<g opacity="${op}">${v}</g>`, p);
        put(3 + i * .1, 0, rg.boxS(x, -34, 34, 40, 0, 60, { r: 2, bevel: .8, tone: "hi" }) + solidSvg(G.disc(0, 2, 13, G.frameAlong([x + 17, 6, 40], [0, 1, 0]), rg.P), { tone: "hi", lit: true }) + rg.vents(6, x + 6, 5, 22, 5), "br");
        put(3.05 + i * .1, 0, rg.cylS(x + 17, -14, 13, 60, 4) + rg.cylS(x + 17, -14, 10, 64, 14, { tone: "hi" }) + rg.cylS(x + 17, -14, 11, 78, 2.5, { tone: "hi" }) + rg.cylS(x + 17, -14, 10, 80.5, 14, { tone: "hi" }) + rg.cylS(x + 17, -14, 13, 94.5, 3), "tx");
        if (on) { const v = P5[i], m = Math.hypot(v[0], v[1]) * 5 * s.n; put(4 + i * .1, 0, rg.arrow(x + 17, 8.2, 40, Math.atan2(v[1], v[0]) / RAD + 270, 11 * Math.min(1.1, m)), "br"); } });
      rg.box(6, -170, -18, 148, 6, 100, 4, { tone: "hi", part: "bus" }); rg.box(5.9, -20, -20, 6, 10, 0, 104, { tone: "mid", part: "bus" });
      paperBoard(rg, 7, 14, 148, -10, 106, "paper", (d) => M.pulseAt(d, s), null, 32, 58);
      return rg.flush();
    }, badges: () => [["A", [-155, -14, 112], "tx"], ["B", [-155, 8, 14], "br"], ["C", [-17, -12, 118], "bus"], ["D", [156, -8, 20], "paper"]], note: "pulse" }; })(),

  /* 4.1 capacitor bank behind a 110/20 kV transformer */
  amp: (() => { const rg = new Rig(boxOf(350, 126, 116), 60, 16); return { rg,
    draw(s, o) {
      rg.plate(350, 126, "110 / 20 kV  31.5 MVA"); rg.grid(3, -164, -34, "110 kV", s.scc / 5000, "grid"); rg.transformer(-112, -28, 54, 40, 54, "xf");
      [-157, -147, -137].forEach((x, i) => rg.wire(6, i, [[x, -16, 74], [(x - 102 + i * 13.6) / 2, -17, 77], [-102 + i * 13.6, -18, 82]], { part: "xf" }));
      for (const x of [-42, 86]) rg.insulator(4, x, -12, 0, 78, 4, { part: "bus" }); rg.rod(5, [-58, -12, 82], [100, -12, 82], 3, { tone: "hi", part: "bus" });
      rg.cans(4, -36, 0, 10, 2, s.qc * 2, "caps", { top: 0 }); rg.wire(8, 0, [[6, -12, 82], [6, 8, 74], [6, 9, 46]], { tone: "hi", part: "caps" });
      rg.box(7, 108, -34, 48, 40, 0, 74, { r: 2, bevel: .8, tone: "hi", part: "meter" }); rg.put(8, 0, rg.gauge(6, 132, 46, 19, (Math.log10(o.gain) + 1) / 4, { ticks: 4 }) + rg.yText(6, 132, 14, "V C / V S", 7.5, "hi") + rg.vents(6, 118, 4, 28, 2), "meter"); rg.wire(6, 9, [[100, -12, 82], [110, -12, 84], [122, -14, 74]], { part: "meter" });
      return rg.flush();
    }, badges: () => [["A", [-147, -15, 96], "grid"], ["B", [-85, 24, 30], "xf"], ["C", [66, -12, 98], "bus"], ["D", [28, 22, 62], "caps"], ["E", [132, -10, 90], "meter"]], note: "amp" }; })(),

  /* 4.2 generator: stator with slots, one phase of one pole wound, turning rotor, four voltage columns */
  gen: (() => { const rg = new Rig(boxOf(320, 116, 138), 60, 16), CX = -62, CZ = 72, Y = -4; return { rg, spin: 1, speed: 30,
    draw(s, o) {
      rg.plate(320, 116, "4 POLE  50 Hz"); for (const x of [CX - 46, CX + 30]) rg.box(2, x, -34, 16, 40, 0, 22, { r: 1.5, bevel: .6 });
      rg.ringY(3, CX, -30, CZ, 26, 41, 62, "stator", { lit: true }); let g = "";
      for (let i = 0; i < 60; i++) g += rg.radial(Y, CX, CZ, 41.4, 49, i * 6 + 3); let c = "", hot = "";
      const span = s.be / 2, w = s.nq === 1 ? 0 : 30 / s.nq; /* mechanical degrees */
      for (let j = 0; j < s.nq; j++) { const a = 90 - span / 2 + (j - (s.nq - 1) / 2) * w, r = 50 + (j % 5) * 1.9; c += rg.arcY(Y, CX, CZ, r, a, a + span); hot += rg.radial(Y, CX, CZ, 42, r, a) + rg.radial(Y, CX, CZ, 42, r, a + span); }
      rg.put(4, 0, lineSvg(g, { tone: "lo", free: true }), "stator"); rg.slot(4.5, 0, "rotor"); rg.put(5, 0, `<path class="coilhot" d="${c}${hot}"/>`, "coil");
      rg.box(3, 26, -30, 122, 40, 0, 8, { r: 2, bevel: .6 }); rg.box(3.1, 28, -30, 118, 3, 8, 116, { tone: "lo", part: "cols" }); let m = ""; for (let i = 0; i <= 10; i++) m += rg.yLine(-27, [[28, 14 + i * 10], [i % 5 ? 32 : 146, 14 + i * 10]], { tone: i % 5 ? "lo" : "faint", free: true }); rg.put(3.2, 0, m, "cols");
      o.E.forEach((e, i) => { const pc = Math.abs(e / o.E[0]) * 100, v = i ? Math.min(100, pc * 3) : 100, x = 44 + i * 28; rg.put(6, i, rg.cylS(x, -8, 8, 8, 6, { tone: "mid" }) + (v > .3 ? rg.cylS(x, -8, 6.5, 14, v, { tone: "hi", className: i ? "hot" : "" }) : "") + rg.yText(10, x, 0, ["1", "3", "5", "7"][i], 7, "hi"), "cols"); });
      return rg.flush();
    },
    live(t) { const p = (r, a) => rg.at([CX + r * Math.cos(a * RAD), Y, CZ + r * Math.sin(a * RAD)]); let g = `<path class="rotorface" d="${pathOf(Array.from({ length: 40 }, (_, i) => p(20, i * 9)), true)}"/>`; for (let k = 0; k < 4; k++) { const a = t + k * 90, q = [[19, -26], [27, -19], [32, -34]].map(([r, d]) => p(r, a + d)); for (let d = -34; d <= 34; d += 4) q.push(p(38.5, a + d)); q.push(p(32, a + 34), p(27, a + 19), p(19, a + 26)); g += `<path class="rotorface ${k % 2 ? "s" : "n"}" d="${pathOf(q, true)}"/>`; } return { rotor: g + `<path class="rotorface" d="${pathOf(Array.from({ length: 24 }, (_, i) => p(7, i * 15)), true)}"/>` + dotsSvg([p(0, 0)], { size: 1.6, tone: "hi" }) }; },
    badges: () => [["A", [CX + 38, Y, CZ + 58], "coil"], ["B", [CX - 60, Y, CZ - 26], "stator"], ["C", [140, -26, 132], "cols"]], note: "gen" }; })(),

  /* 5.1 dry-type transformer with load gauge */
  kfac: (() => { const rg = new Rig(boxOf(300, 124, 116), 60, 18); return { rg,
    draw(s, o) {
      rg.plate(300, 124, "3 MVA  11 / 0.69 kV"); const X = [-104, -58, -12], ht = Math.min(1, Math.max(0, (o.heat - .5) / 2.2));
      rg.box(2, -134, -24, 152, 26, 0, 6, { tone: "mid" }); rg.box(3, -130, -20, 144, 18, 6, 14, { r: 1, tone: "mid", part: "core" });
      X.forEach((x, i) => { let v = rg.cylS(x, -11, 20, 20, 3, { tone: "mid" }); for (let k = 0; k < 5; k++) { const c = cylinder(x, -11, 19, 24 + k * 11, 9.6, rg.P, 36); v += solidSvg(c, { tone: "hi" }) + `<path class="heat" style="opacity:${(ht * .9).toFixed(2)}" d="${c.fill}"/>`; } v += rg.cylS(x, -11, 20, 80, 3, { tone: "mid" }); rg.put(4 + i * .1, 0, v, "wind"); });
      rg.box(6, -130, -20, 144, 18, 84, 15, { r: 1, tone: "mid", part: "core" }); X.forEach((x) => { rg.insulator(6.5, x, -11, 99, 8, 2.6); rg.box(5, x - 8, 9, 16, 5, 30, 8, { r: .8, tone: "hi", part: "wind" }); });
      rg.box(3, 48, -30, 78, 40, 0, 92, { r: 2.4, bevel: .8, tone: "hi", part: "load" }); rg.put(4, 99, rg.gauge(10, 87, 58, 26, s.ld / 125, { ticks: 10, marks: [o.d / 125] }) + rg.yText(10, 87, 20, "LOAD %", 8, "hi") + rg.vents(10, 62, 5, 50, 4) + rg.yDots(10, [[52, 88], [122, 88]], .7), "load"); 
      return rg.flush();
    }, badges: () => [["A", [-58, 9, 64], "wind"], ["B", [6, -8, 108], "core"], ["C", [120, 0, 104], "load"]], note: "kfac" }; })(),

  tuned: filterBay("tuned"), damp: filterBay("damp"), rate: filterBay("rate"),

  /* 6. Go / no-go gauge: a plate at the limit, four rods */
  limits: (() => { const rg = new Rig(boxOf(300, 116, 126), 60, 18), Z = 52, U = 44; return { rg,
    draw(s, o) {
      rg.plate(300, 116, "GO / NO-GO"); const X = [-84, -28, 28, 84], K = ["u5", "u7", "u11", "u13"];
      for (const x of [-126, 118]) for (const y of [-32, 6]) rg.cyl(y < 0 ? 2 : 6, x + 4, y + 2, 3.4, 0, Z, { tone: "hi", part: "plate" });
      rg.box(1, -128, -36, 256, 48, 0, 3, { tone: "lo" });
      X.forEach((x, i) => { const h = Math.min(104, o[K[i]] * U), over = o[K[i]] > 1; rg.put(3 + i * .1, 0, rg.cylS(x, -12, 14, 3, 5, { tone: "mid" }) + rg.cylS(x, -12, 9, 8, Math.max(.4, Math.min(h, Z - 8)), { tone: "hi", className: over ? "hot" : "" }), "r" + i); });
      rg.box(4, -130, -36, 260, 48, Z, 3.4, { r: 3, bevel: .6, tone: "hi", lit: true, part: "plate" });
      X.forEach((x, i) => { const h = Math.min(104, o[K[i]] * U), over = o[K[i]] > 1; rg.put(5 + i * .1, 0, lineSvg(ring(x, -12, 12, Z + 3.4, rg.P, 36), { tone: "mid" }) + (over ? rg.cylS(x, -12, 9, Z + 3.4, Math.max(.6, h + 8 - Z - 3.4), { tone: "hi", className: "hot" }) + dotsSvg([rg.at([x, -12, h + 8])], { size: 1 }) : `<path class="window" d="${ring(x, -12, 9.6, Z + 3.4, rg.P, 36)}"/>`), "r" + i); rg.put(2.5, i, faceTextSvg(topMatrix([x, 9.5], 3, rg.P, "x"), ["5", "7", "11", "13"][i], { size: 10, tone: "hi", anchor: "middle" })); });
      return rg.flush();
    }, badges: (s, o) => [["A", 0, "u5"], ["B", 1, "u7"], ["C", 2, "u11"], ["D", 3, "u13"]].map(([l, i, k]) => [l, [[-84, -28, 28, 84][i], -12, Math.max(Z + 18, Math.min(104, o[k] * U) + 24)], "r" + i]).concat([["E", [128, 12, Z + 2], "plate"]]), note: "limits" }; })(),

  /* 7. Induction motor, end cover off, field arrow and squirrel cage */
  motor: (() => { const rg = new Rig(boxOf(310, 116, 138), 60, 16), CX = -58, CZ = 72, Y = -4; return { rg, spin: 1, speed: 1,
    draw(s, o) {
      rg.plate(310, 116, "11 kV  3.2 MW  2 POLE"); for (const x of [CX - 44, CX + 28]) rg.box(2, x, -34, 16, 40, 0, 20, { r: 1.5, bevel: .6 });
      rg.ringY(3, CX, -30, CZ, 26, 36, 60, "stator", { lit: true }); let g = ""; for (let i = 0; i < 36; i++) g += rg.radial(Y, CX, CZ, 36.4, 45, i * 10); rg.put(4, 0, lineSvg(g, { tone: "lo", free: true }) + rg.yRing(Y, CX, CZ, 55, "iso-line", "faint"), "stator"); rg.slot(5, 0, "rot", "rotor"); rg.slot(6, 0, "field", "field");
      rg.box(3, 34, -32, 108, 40, 0, 96, { r: 2.4, bevel: .8, tone: "hi", part: "meter" }); rg.put(4, 99, rg.gauge(8, 62, 62, 20, isFinite(o.slip) ? o.slip / 2 : 0, { ticks: 8 }) + rg.yText(8, 62, 26, "SLIP", 8, "hi") + rg.gauge(8, 113, 62, 20, isFinite(o.z) ? Math.log10(o.z) / 3 : 1, { ticks: 6 }) + rg.yText(8, 113, 26, "Z", 8, "hi") + rg.vents(8, 48, 6, 80, 4), "meter");
      return rg.flush();
    },
    live(t, s, o) { const p = (r, a) => rg.at([CX + r * Math.cos(a * RAD), Y, CZ + r * Math.sin(a * RAD)]), rot = -t * s.n / 3000 * 16, C = (r) => pathOf(Array.from({ length: 48 }, (_, i) => p(r, i * 7.5)), true); let g = `<path class="rotorface" d="${C(33)}"/><path class="rotorface" d="${C(27)}"/>`;
      for (let i = 0; i < 18; i++) g += dotsSvg([p(30, rot + i * 20)], { size: 1.9, tone: i ? "mid" : "hi" }); g += `<path class="rotorface" d="${C(9)}"/>` + lineSvg(pathOf([p(9, rot), p(27, rot)]), { tone: "hi", free: true });
      let f = ""; if (o.seq) { const a = -t * o.field / 3000 * 16 + 90, d = 1 * o.seq, q = []; for (let i = 0; i <= 14; i++) q.push(p(50, a + d * i * 3)); f = `<path class="arrow" data-free="both" d="${pathOf(q)}"/><path class="arrowhead" d="${pathOf([p(50, a - d * 9), p(54, a + d * 2), p(46, a + d * 2)], true)}"/>`; } return { rot: g, field: f }; },
    badges: () => [["A", [CX + 36, Y, CZ + 58], "field"], ["B", [CX, Y, CZ - 2], "rotor"], ["C", [138, 0, 108], "meter"]], note: "motor" }; })(),

  /* 8. Phase shift across a transformer: three discs on each side */
  vec: (() => { const rg = new Rig(boxOf(320, 116, 138), 60, 16), ZZ = [108, 68, 28]; return { rg,
    draw(s, o) {
      rg.plate(320, 116, "72 / 14.5 kV  10 MVA"); [[-126, "hv", "ABC"], [122, "lv", "abc"]].forEach(([x, part, n]) => { rg.box(3, x - 32, -30, 62, 6, 0, 132, { r: 2, bevel: .8, part }); rg.box(2, x - 36, -36, 70, 20, 0, 4); ZZ.forEach((z, i) => rg.dialDisc(5, x + i, x + 4, -24, z, 17, part, n[i])); });
      rg.transformer(-54, -30, 100, 44, 62, "xf");
      const Yf = 27; rg.box(6, -34, 24, 58, 3, 16, 34, { r: 1, tone: "hi", lit: true, part: "xf" }); const tri = (cx) => rg.yLine(Yf, [[cx - 9, 26], [cx + 9, 26], [cx, 42]], { tone: "hi" }, true), wy = (cx) => [90, 210, 330].map((a) => rg.yLine(Yf, [[cx, 32], [cx + 10 * Math.cos(a * RAD), 32 + 10 * Math.sin(a * RAD)]], { tone: "hi", free: true })).join("");
      rg.put(7, 0, (s.conn === "yy0" ? wy(-19) : tri(-19)) + wy(9) + rg.yDots(Yf, [[-32, 18], [22, 18], [-32, 48], [22, 48]], .6), "xf");
      let a = ""; const len = (m, r) => 15.5 * Math.min(1, m / r) ** .5; o.I.forEach((v, i) => (a += rg.arrow(-122, -20.8, ZZ[i], M.C.ang(v) + 90, len(o.ip, 80.2), "arrow ink"))); rg.put(9, 0, a, "hv"); a = ""; o.S.forEach((v, i) => (a += rg.arrow(126, -20.8, ZZ[i], (o.blocked ? 0 : M.C.ang(v)) + 90, o.blocked ? 0 : len(o.is, 398.2)))); rg.put(9, 1, a, "lv");
      return rg.flush();
    }, badges: () => [["A", [-98, -24, 128], "hv"], ["B", [34, 16, 60], "xf"], ["C", [150, -24, 128], "lv"]], note: "vec" }; })(),

  /* 9. A line on pylons; the ribbon is the harmonic voltage along it */
  line: (() => { const rg = new Rig(boxOf(380, 96, 130), 62, 14), X0 = -118, W = 262, ZC = 62; return { rg, spin: 1, speed: 160,
    draw(s, o) {
      rg.plate(380, 96, "300 kV  50 Hz"); rg.grid(3, -176, -30, "300 kV", s.scc / 12000, "src", { h: 58 }); const n = Math.max(2, Math.round(s.len / 50) + 1), wl = W * s.len / 600;
      for (let i = 0; i < n; i++) { const x = X0 + wl * i / (n - 1), y = -12, a = [[-6, -6], [6, -6], [-6, 6], [6, 6]]; let v = ""; for (const [dx, dy] of a) v += rg.boxS(x + dx - 1.6, y + dy - 1.6, 3.2, 3.2, 0, 2, { r: .5 }); for (const [dx, dy] of a) v += lineSvg(pathOf([rg.at([x + dx, y + dy, 2]), rg.at([x, y, ZC + 6])]), { tone: "hi", free: true }); for (const z of [16, 32, 46]) { const k = 6 * (1 - z / (ZC + 6)); v += lineSvg(pathOf([[-k, -k], [k, -k], [k, k], [-k, k]].map(([p, q]) => rg.at([x + p, y + q, z])), true), { tone: "mid" }); } v += rg.boxS(x - 1.4, y - 13, 2.8, 26, ZC + 2, 2.4, { r: .4, tone: "hi" }); rg.put(4, i, v, "pyl"); }
      for (const y of [-24, -12, 0]) rg.put(5, y, `<path class="conductor" data-free="both" d="${pathOf([rg.at([-150, -12, 72]), rg.at([X0, y, ZC]), rg.at([X0 + wl, y, ZC])])}"/>`, "cond");
      rg.slot(6, 0, "rib", "cond"); const xe = X0 + wl; rg.rod(7, [xe, -12, ZC], [xe + 9, -12, ZC], 2.4, { tone: "hi", lit: true, part: "end" }); this.wl = wl;
      return rg.flush();
    },
    live(t, s, o) { const wl = this.wl, c = Math.cos(t * RAD), N = 60, up = [], lo = [], K = 14, f = (v) => Math.sign(v) * Math.min(4.2, Math.abs(v)) * K / 1.6; const re = []; for (let i = 0; i <= N; i++) { const km = s.len * (1 - i / N), v = M.lineAt(km, s), k = 2 * Math.PI * km / o.lamh; re.push(v * (Math.cos(k) < 0 ? -1 : 1)); }
      re.forEach((v, i) => { const x = X0 + wl * i / N; up.push(rg.at([x, -12, ZC + 14 + Math.abs(f(v))])); lo.unshift(rg.at([x, -12, ZC + 14])); }); const now = re.map((v, i) => rg.at([X0 + wl * i / N, -12, ZC + 14 + Math.abs(f(v)) * Math.abs(c)])); return { rib: `<path class="ribbon" d="${pathOf([...up, ...lo], true)}"/><path class="ribline" data-free="both" d="${pathOf(now)}"/>` }; },
    badges: (s) => { const wl = W * s.len / 600; return [["A", [-160, -14, 96], "src"], ["B", [X0 + wl / 2, 6, 24], "pyl"], ["C", [X0 + wl + 20, -12, ZC], "end"]]; }, note: "line" }; })(),

  /* 10. Bus with capacitor bank, load, drive and a four-branch filter */
  scan: (() => { const rg = new Rig(boxOf(380, 136, 116), 60, 14); return { rg,
    draw(s, o) {
      rg.plate(380, 136, "110 / 20 kV  FILTER 5 7 11 13"); rg.grid(3, -182, -38, "110 kV", s.scc / 5000, "grid"); rg.transformer(-138, -34, 44, 36, 48, "xf"); [-175, -165, -155].forEach((x, i) => rg.wire(6, i, [[x, -20, 74], [(x - 128 + i * 9.1) / 2, -22, 74], [-128 + i * 9.1, -24, 76]], { part: "xf" }));
      for (const x of [-82, 172]) rg.insulator(3, x, -34, 0, 74, 4); rg.rod(4, [-92, -34, 78], [180, -34, 78], 2.6, { tone: "hi", part: "bus" });
      rg.cans(5, -84, -6, 5, 2, s.qc * 1.25, "caps"); rg.wire(5.5, 0, [[-60, -34, 78], [-60, -8, 72], [-60, 2, 44]], { tone: "hi", part: "caps" });
      for (let i = 0; i < 4; i++) { const x = -14 + i * 33, on = i < s.n; let v = rg.boxS(x - 12, -16, 24, 40, 0, 4, { tone: "lo" }); for (let k = 0; k < 5; k++) v += rg.cylS(x, -4, 9.5, 6 + k * 3.6, 2.9, { tone: "hi", crease: "none" }); v += rg.cylS(x, -4, 10.5, 24, 1.8, { tone: "hi" }); for (const dx of [-8, 1]) v += rg.boxS(x + dx, 10, 7, 11, 4, 18, { r: 1, tone: "hi", className: on ? "hot" : "" }) + rg.cylS(x + dx + 3.5, 15, 1, 22, 2.6, { crease: "none" }); rg.put(7 + i * .1, 0, `<g opacity="${on ? 1 : .32}">${v}</g>` + rg.yText(24, x, -8.5 + 0, "", 7), "filt"); if (on) rg.wire(6.9 + i * .1, 0, [[x, -34, 78], [x, -20, 72], [x, -4, 26]], { tone: "hi", part: "filt" }); }
      rg.box(6, 128, -24, 46, 44, 0, 66, { r: 2, bevel: .8, tone: "hi", part: "drv" }); rg.put(7.8, 0, rg.gauge(20, 151, 42, 15, o.thd / 12, { ticks: 6, marks: [5 / 12] }) + rg.yText(20, 151, 16, "THD V", 7.5, "hi") + rg.vents(20, 136, 5, 30, 3), "drv"); rg.wire(6.5, 9, [[150, -34, 78], [150, -20, 74], [150, -6, 66]], { tone: "hi", part: "drv" });
      return rg.flush();
    }, badges: () => [["A", [-165, -20, 94], "grid"], ["B", [-40, -34, 92], "bus"], ["C", [-60, 14, 56], "caps"], ["D", [35, 26, 34], "filt"], ["E", [168, 0, 80], "drv"]], note: "scan" }; })(),
});

/* 5.2, 5.3, 10.2 one filter bay in three forms */
function filterBay(kind) {
  const rg = new Rig(boxOf(330, 126, 116), 60, 16), dampd = kind !== "tuned";
  return { rg,
    draw(s, o) {
      rg.plate(330, 126, kind === "tuned" ? "33 kV  SERIES TUNED" : kind === "damp" ? "33 kV  DAMPED" : "34 kV  7.2 MVAr  DAMPED"); const qc = kind === "rate" ? 7.2 : s.qc, hn = kind === "rate" ? 10.7 : s.hn;
      rg.grid(3, -154, -34, kind === "tuned" ? "33 kV" : "BUS", kind === "tuned" ? s.scc / 2000 : kind === "damp" ? s.h / 25 : o.irms / 200, "src", { h: 64 });
      for (const x of [-98, 130]) rg.insulator(3, x, -40, 0, 88, 4); rg.rod(4, [-112, -40, 92], [138, -40, 92], 2.8, { tone: "hi", part: "src" }); rg.wire(4.5, 0, [[-137, -16, 78], [-124, -26, 88], [-112, -40, 92]], { part: "src" });
      rg.cans(5, -92, -8, 7, 2, qc * 14 / 12, "caps"); rg.wire(5.5, 0, [[-60, -40, 92], [-60, -10, 84], [-60, 1, 46]], { tone: "hi", part: "caps" });
      const turns = Math.round(Math.max(3, Math.min(17, 3 + 11 * Math.log10(1 + (o.xl || 1))))), zt = rg.reactor(6, 8, -4, 19, turns, "reac");
      rg.wire(7.5, 0, [[-30, 10, 20], [-20, 22, .3], [-4, 22, .3], [0, 14, 13]], { tone: "hi", cls: "bus", part: "reac" });
      const heat = kind === "tuned" ? .15 : kind === "damp" ? o.ir / 100 : Math.min(1, o.load / 200);
      rg.grid4(8, 52, -20, 58, 52, heat, "res");
      if (dampd) { rg.wire(9, 0, [[8, -4, zt], [36, 4, Math.max(zt, 66)], [62, -8, 60]], { tone: "hi", cls: "bus", part: "res" }); rg.wire(9, 1, [[8, 16, 11], [16, 32, .3], [84, 32, .3], [84, -2, 6]], { tone: "hi", cls: "bus", part: "res" }); }
      else rg.wire(9, 0, [[8, -4, zt], [36, 4, Math.max(zt, 66)], [62, -8, 60]], { tone: "hi", cls: "bus", part: "res" });
      rg.wire(9.2, 0, [[104, -2, 6], [116, 14, .3], [124, 14, .3]], { tone: "hi", part: "res" }); rg.box(8, 118, 6, 18, 16, 0, 2.4, { tone: "mid" });
      if (kind === "rate") { rg.box(8.5, 122, -28, 30, 26, 0, 58, { r: 2, bevel: .6, tone: "hi", part: "res" }); rg.put(8.6, 99, rg.gauge(-2, 137, 38, 12, o.load / 250, { ticks: 5, marks: [100 / 250] }) + rg.yText(-2, 137, 14, "kW", 7.5, "hi"), "res"); }
      this.zt = zt; return rg.flush();
    },
    badges() { return [["A", [-137, -15, 96], "src"], ["B", [-60, 14, 60], "caps"], ["C", [8, 16, this.zt * .5 + 10], "reac"], ["D", [81, -6, 78], "res"]]; }, note: kind };
}
