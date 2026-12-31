/* Seven machines. Each has: size, camera, static(s,o) redrawn on a change, live(t,s,o) for motion, badges. */
class Rig {
  constructor(box, az = 60, pad = 26, W = 640, H = 420) {
    this.W = W; this.H = H; this.P = fitProjection(box, W, H, { pad, azimuth: az }); this.items = [];
  }
  at(p) { return iso(p, this.P); }
  put(layer, point, svg, part) {
    const d = Array.isArray(point) ? depthOf(point, this.P) : point;
    this.items.push([layer, d, part ? `<g data-part="${part}">${svg}</g>` : svg]); return this;
  }
  flush() { const s = this.items.sort((a, b) => a[0] - b[0] || a[1] - b[1]).map((i) => i[2]).join(""); this.items = []; return s; }
  /* solids */
  boxS(x, y, w, d, z, h, o = {}) { return solidSvg(slabOf({ x, y, w, d, r: o.r ?? 1.2 }, z, h, this.P, 4, o.bevel ?? 0), { tone: o.tone || "mid", ...o }); }
  box(L, x, y, w, d, z, h, o = {}) { return this.put(L, [x + w / 2, y + d / 2, z + h / 2], this.boxS(x, y, w, d, z, h, o) + (o.after || ""), o.part); }
  cylS(x, y, r, z, h, o = {}) { return solidSvg(cylinder(x, y, r, z, h, this.P, 32, o.bevel ?? 0), { tone: o.tone || "mid", ...o }); }
  cyl(L, x, y, r, z, h, o = {}) { return this.put(L, [x, y, z + h / 2], this.cylS(x, y, r, z, h, o) + (o.after || ""), o.part); }
  rodS(a, b, r, o = {}) { const v = G.sub3(b, a), n = G.len3(v); return n < 0.05 ? "" : solidSvg(G.disc(0, n, r, G.frameAlong(a, G.unit3(v)), this.P, { steps: 28 }), { tone: o.tone || "mid", ...o }); }
  rod(L, a, b, r, o = {}) { return this.put(L, G.lerp3(a, b, .5), this.rodS(a, b, r, o), o.part); }
  /* flat marks on a face that looks toward +y (at depth y) */
  yLine(y, pts, o = {}, closed = false) { return lineSvg(pathOf(pts.map(([x, z]) => this.at([x, y, z])), closed), o); }
  yFill(y, x, z, w, h, cls) { return `<path class="${cls}" d="${pathOf([[x, z], [x + w, z], [x + w, z + h], [x, z + h]].map(([a, b]) => this.at([a, y, b])), true)}"/>`; }
  yRing(y, x, z, r, cls = "iso-line", tone = "mid") { return `<path class="${cls}" data-tone="${tone}" d="${sideRing([x, y, z], r, "y", this.P, 40)}"/>`; }
  yText(y, x, z, text, size = 7, tone = "mid", anchor = "middle") { return faceTextSvg(sideMatrix([x, y], z, this.P, "left"), String(text), { size, tone, anchor }); }
  yDots(y, pts, size = .7) { return dotsSvg(pts.map(([x, z]) => this.at([x, y, z])), { size }); }
  /* round gauge on a +y face: frac 0..1 over 270 degrees, zones = [[from,to]] */
  gauge(y, x, z, r, frac, o = {}) {
    const a = (f) => (225 - 270 * f) * Math.PI / 180, pt = (f, k) => this.at([x + Math.cos(a(f)) * r * k, y, z + Math.sin(a(f)) * r * k]);
    let s = solidSvg(G.disc(0, 2, r, G.frameAlong([x, y, z], [0, 1, 0]), this.P, { steps: 40 }), { tone: "hi", lit: true }); y += 2;
    const n = o.ticks || 10;
    for (let i = 0; i <= n; i++) s += lineSvg(pathOf([pt(i / n, .92), pt(i / n, i % 5 ? .8 : .7)]), { tone: i % 5 ? "lo" : "mid", free: true });
    for (const f of o.marks || []) s += lineSvg(pathOf([pt(f, .95), pt(f, .68)]), { className: "hotline", free: true });
    const f = Math.max(0, Math.min(1, frac)), tail = this.at([x - Math.cos(a(f)) * r * .22, y, z - Math.sin(a(f)) * r * .22]);
    return s + `<path class="needle" data-free="both" d="${pathOf([tail, pt(f, .8)])}"/>` + dotsSvg([this.at([x, y, z])], { size: 1.6, tone: "hi" });
  }
  plate(w, d, name, o = {}) {
    const P = this.P, p = { x: -w / 2, y: -d / 2, w, d, r: 7 }, H = 9, F = 5, out = [`<path class="iso-halo" d="${haloOf(p, -H - F, H, P)}"/>`];
    for (const [x, y] of corners(p, 18).sort((a, b) => depthOf([...a, 0], P) - depthOf([...b, 0], P))) out.push(this.cylS(x, y, 7, -H - F, 1.6, { tone: "lo" }), this.cylS(x, y, 5.4, -H - F + 1.6, F - 1.6));
    out.push(solidSvg(slabOf(p, -H, H, P, 8, 1.4), { tone: "mid" }), lineSvg(planOutline(insetPlan(p, 4), 0, P), { tone: "faint" }));
    const sc = corners(p, 9);
    out.push(lineSvg(sc.map(([x, y]) => ring(x, y, 2.2, 0, P, 16)).join("")), dotsSvg(sc.map(([x, y]) => this.at([x, y, 0])), { size: .6 }));
    const sy = d / 2 - 15, st = { x: -w / 2 + 18, y: sy, w: o.strip ?? w * .42, d: 6, r: 1 };
    out.push(solidSvg(slabOf(st, 0, .7, P, 3), { tone: "lo", crease: "none" }));
    const t = topTicks(st.x + 3, st.x + st.w - 3, 5, 5, sy + .3, .7, [2, 3.8], P); out.push(lineSvg(t.minor), lineSvg(t.major, { tone: "mid" }));
    if (name) { const nw = name.length * 5 + 14, np = { x: w / 2 - nw - 18, y: sy - 4, w: nw, d: 11, r: 1.4 };
      out.push(solidSvg(slabOf(np, 0, .9, P, 3), { tone: "mid", crease: "none" }), faceTextSvg(topMatrix([np.x + nw / 2, np.y + 8], .9, P, "x"), name, { size: 7, tone: "mid", anchor: "middle" }), dotsSvg([this.at([np.x + 3, np.y + 5.5, .9]), this.at([np.x + nw - 3, np.y + 5.5, .9])], { size: .5 })); }
    return this.put(0, -1e9, out.join(""));
  }
  slot(L, point, id, part) { return this.put(L, point, `<g data-live="${id}"></g>`, part); }
  wire(L, point, pts, o = {}) { const s = pts.map((p) => this.at(p)); return this.put(L, point, wireSvg(s[0], s[s.length - 1], { via: s.slice(1, -1), tone: "mid", size: 1.3, ...o }).replace('class="iso-wire"', `class="iso-wire ${o.cls || ""}"`), o.part); }
  /* vented front, screws */
  vents(y, x, z, w, n, gap = 3) { let s = ""; for (let i = 0; i < n; i++) s += `<path class="iso-line" data-tone="lo" d="${pathOf([[x, z + i * gap], [x + w, z + i * gap], [x + w, z + i * gap + 1.1], [x, z + i * gap + 1.1]].map(([a, b]) => this.at([a, y, b])), true)}"/>`; return s; }
  insulator(L, x, y, z, h, r = 3, o = {}) { let s = this.cylS(x, y, r * .55, z, h, { crease: "none" }); const n = Math.max(2, Math.round(h / 4)); for (let i = 0; i < n; i++) s += this.cylS(x, y, r, z + (i + .25) * h / n, h / n * .42); s += this.cylS(x, y, r * .5, z + h, 2, { tone: "hi" }); return this.put(L, [x, y, z + h / 2], s, o.part); }
}
/* ticks counted from the zero of the scale */
const ticksFrom = (a, b, st, ev, edge, z, len, P, ax = "x") => { const o = { minor: "", major: "" }; for (let i = 0; a + i * st <= b; i++) { const v = a + i * st, L = i % ev ? len[0] : len[1]; o[i % ev ? "minor" : "major"] += lineOnTop(...(ax === "x" ? [[v, edge], [v, edge + L]] : [[edge, v], [edge + L, v]]), z, P); } return o; };
const boxOf = (w, d, h) => boxCorners({ x: -w / 2, y: -d / 2, w, d }, -14, h);
const TAU2 = Math.PI * 2, RAD = Math.PI / 180;

const FIG = {
  /* 1. Harmonic synthesiser after the tide predictor: one crank wheel per odd order, one cord that adds them */
  synth: (() => {
    const rg = new Rig(boxOf(352, 96, 138), 62, 18), K = 7, X = (i) => -152 + i * 24, ZW = 46, ZP = 98, YF = -14, X0 = 40, XW = 118, ZM = 65, V = 28;
    const px = (deg) => X0 + deg / 360 * XW, pz = (v) => ZM + V * v;
    return { rg, spin: 1, speed: 45,
      draw(s, o) {
        rg.plate(352, 96, "ODD ORDERS 1-13");
        for (const x of [-158, -4, 34, 160]) { rg.box(1, x - 5, -30, 10, 24, 0, 5, { tone: "mid", bevel: .4 }); rg.put(2, 0, dotsSvg([rg.at([x, -9, 5]), rg.at([x, -27, 5])], { size: .6 })); }
        rg.box(3, -168, -24, 180, 8, 5, 124, { r: 2, bevel: .8, tone: "mid" });
        rg.put(4, 0, rg.yLine(-16, [[-164, 9], [8, 9], [8, 125], [-164, 125]], { tone: "faint" }, true) + rg.yDots(-16, [[-161, 12], [5, 12], [-161, 122], [5, 122]], .7));
        /* paper board */
        rg.box(3, 28, -24, 144, 8, 5, 124, { r: 2, bevel: .8, tone: "mid", part: "paper" });
        let g = rg.yFill(-16, 33, 11, 134, 106, "paperface") + rg.yLine(-16, [[33, 11], [167, 11], [167, 117], [33, 117]], { tone: "lo" }, true);
        for (let d = 0; d <= 360; d += 60) g += rg.yLine(-16, [[px(d), 11], [px(d), 117]], { tone: "faint" });
        g += rg.yLine(-16, [[33, ZM], [167, ZM]], { tone: "lo" });
        const tgt = []; for (let d = 0; d <= 360; d += 1) tgt.push([px(d), pz(M.blockAt(d, s.w, s.a))]);
        const sm = []; for (let d = 0; d <= 360; d += 1.5) sm.push([px(d), pz(M.synthAt(d, s))]);
        g += `<path class="ghost" data-free="both" d="${pathOf(tgt.map(([x, z]) => rg.at([x, -16, z])))}"/><path class="trace" data-free="both" d="${pathOf(sm.map(([x, z]) => rg.at([x, -16, z])))}"/>`;
        rg.put(4, 1, g, "paper");
        rg.box(5, 28, -17, 144, 5, 126, 4, { tone: "mid", part: "pen" });
        /* wheels */
        for (let i = 0; i < K; i++) {
          const h = M.ODD[i], on = h <= s.n, dim = on ? 1 : .32, pt = "w" + (i < 4 ? i : 4);
          let w = rg.rodS([X(i), -16, ZW], [X(i), YF, ZW], 3.2) + solidSvg(G.disc(0, 4, 10, G.frameAlong([X(i), YF, ZW], [0, 1, 0]), rg.P, { steps: 40 }), { tone: "hi" });
          w += rg.yRing(YF + 4, X(i), ZW, 7.8, "iso-line", "faint") + rg.yText(-16, X(i), 24, h, 9, on ? "hi" : "lo");
          rg.put(6, i, `<g opacity="${dim}">${w}</g>`, pt);
          rg.put(6, i + .3, `<g opacity="${dim}">${solidSvg(G.disc(0, 5, 8, G.frameAlong([X(i) + 12, -15, 72], [0, 1, 0]), rg.P, { steps: 36 }), { tone: "mid" })}${rg.yRing(-10, X(i) + 12, 72, 6, "iso-line", "faint")}${rg.yDots(-10, [[X(i) + 12, 72]], 1)}</g>`);
        }
        rg.put(6, 20, rg.boxS(-166, -15, 6, 5, 70, 5, { tone: "hi" }) + rg.boxS(8, -22, 8, 16, 122, 4, { tone: "hi" }) + solidSvg(G.disc(0, 4, 4, G.frameAlong([16, -7, 128], [0, 1, 0]), rg.P, { steps: 24 }), { tone: "hi", lit: true }));
        rg.slot(7, 0, "gear"); rg.slot(8, 0, "cord", "pen"); rg.slot(9, 0, "pen", "pen");
        /* rigid moving set per wheel, built once */
        this.yoke = M.ODD.map((h, i) => { const x = X(i), y = -8;
          return rg.boxS(x - 1, y, 2, 2, ZW + 2, ZP - ZW, { r: .4, crease: "none" }) + rg.boxS(x - 10, y, 20, 2, ZW - 1.8, 3.6, { r: .6, tone: "hi" }) + solidSvg(G.disc(0, 4, 4, G.frameAlong([x, y - 1, ZP], [0, 1, 0]), rg.P, { steps: 24 }), { tone: "hi", lit: true }) + rg.yDots(y + 3, [[x, ZP]], .8); });
        this.pin = M.ODD.map((h, i) => solidSvg(G.disc(0, 5, 1.7, G.frameAlong([X(i), YF + 4, ZW], [0, 1, 0]), rg.P, { steps: 20 }), { tone: "hi", className: "hot" }));
        this.B = o.B; return rg.flush();
      },
      live(deg, s) {
        const d = [[-161, 75]], arc = (cx, cz, r, a0, a1) => { for (let k = 0; k <= 8; k++) { const a = a0 + (a1 - a0) * k / 8; d.push([cx + r * Math.cos(a), cz + r * Math.sin(a)]); } };
        const c = this.B.map((b, i) => (M.ODD[i] <= s.n ? b * 7 : 0)), z = [], y = -5; let gear = "";
        for (let i = 0; i < K; i++) {
          const f = M.ODD[i] * deg * RAD, dx = c[i] * Math.cos(f), dz = c[i] * Math.sin(f), op = M.ODD[i] <= s.n ? 1 : .32; z[i] = ZP + dz;
          gear += `<g opacity="${op}"><g transform="${translateAlong(rg.P, [dx, 0, dz])}">${this.pin[i]}</g><g transform="${translateAlong(rg.P, [0, 0, dz])}">${this.yoke[i]}</g></g>`;
          arc(X(i), z[i], 4, Math.PI, 0); arc(X(i) + 12, 72, 8, Math.PI, TAU2);
        }
        const xp = px(deg % 360), v = M.synthAt(deg, s); d.push([12, 128]); arc(16, 128, 4, Math.PI, Math.PI / 2); d.push([xp, 132], [xp, pz(v)]);
        return { gear, cord: `<path class="cord" data-free="both" d="${pathOf(d.map(([a, b]) => rg.at([a, y, b])))}"/>`,
          pen: rg.boxS(xp - 5, -17, 10, 7, 130, 5, { tone: "hi" }) + rg.boxS(xp - 3, -14, 6, 5, pz(v) - 2.5, 5, { r: 1, className: "hot", tone: "hi" }) };
      },
      badges: () => [["A", [X(0), -4, 28], "w0"], ["B", [X(1), -4, 28], "w1"], ["C", [X(2), -4, 28], "w2"], ["D", [X(3), -4, 28], "w3"], ["E", [150, -10, 22], "paper"]].map(([l, p, k]) => [l, l === "E" ? p : [p[0], p[1], 10], k]),
      note: "synth" };
  })(),

  /* 2. Vibrating-reed harmonic meter clamped on the drive cable, telephone pair alongside */
  drive: (() => {
    const rg = new Rig(boxOf(300, 156, 112), 62, 20), Y = 14, H = [1, 5, 7, 11, 13, 17, 19, 23], X = (i) => -113.5 + i * 18.2, ZR = 62;
    return { rg, spin: 1, speed: 60,
      draw(s, o) {
        rg.plate(300, 156, "REED METER");
        for (const x of [-118, 122]) for (const y of [-34, 6]) rg.cyl(1, x, y, 5, 0, 5);
        rg.box(2, -130, -44, 264, 58, 5, 92, { r: 5, bevel: 1.4, tone: "hi" });
        rg.put(3, 0, lineSvg(planOutline(insetPlan({ x: -130, y: -44, w: 264, d: 58, r: 5 }, 5), 97, rg.P), { tone: "faint" }));
        for (const x of [-60, 60]) rg.cyl(3, x, -15, 3, 97, 9); rg.box(4, -66, -19, 132, 8, 106, 5, { r: 2.5, tone: "hi", bevel: .6 });
        const wx = -124, ww = 148; let f = rg.yFill(Y, wx, 30, ww, 60, "window") + rg.yLine(Y, [[wx, 30], [wx + ww, 30], [wx + ww, 90], [wx, 90]], { tone: "mid" }, true) + rg.yLine(Y, [[wx, ZR], [wx + ww, ZR]], { tone: "lo" });
        H.forEach((h, i) => { f += rg.yText(Y, X(i), 18, h, 9, "hi"); });
        f += rg.yDots(Y, [[-127, 27], [28, 27], [-127, 93], [28, 93], [130, 10], [130, 92]], .7) + rg.vents(Y, 66, 9, 40, 4);
        rg.put(5, 0, f, "reeds"); rg.slot(6, 0, "reeds", "reeds");
        rg.put(7, 0, rg.gauge(Y, 54, 62, 22, o.thd / 50, { ticks: 10 }) + rg.yText(Y, 54, 30, "THD %", 8, "mid"), "dthd");
        rg.put(7, 1, rg.gauge(Y, 106, 62, 22, o.it / 400, { ticks: 8 }) + rg.yText(Y, 106, 30, "I·T", 8, "mid"), "dit");
        /* clamp, drive cable, telephone pair */
        rg.rod(8, [-146, 34, 7], [-40, 34, 7], 4.4, { tone: "mid", part: "cable" });
        const F = G.frameAlong([-40, 34, 7], [1, 0, 0]);
        rg.put(9, 0, solidSvg(G.disc(0, 12, 10, F, rg.P), { tone: "hi", lit: true }) + solidSvg(G.disc(12, 13, 5.2, F, rg.P), { tone: "lo" }) + rg.boxS(-37, 30, 6, 8, 16, 6, { tone: "hi" }));
        rg.rod(10, [-27, 34, 7], [146, 34, 7], 4.4, { tone: "mid", part: "cable" });
        for (const x of [-120, -80, 10, 60, 110]) rg.put(11, x, rg.boxS(x, 28, 5, 12, 10.5, 2, { r: .6 }), "cable");
        rg.wire(11.5, 0, [[-34, 30, 22], [-34, 20, 22], [-34, 15, 12]], { tone: "hi" });
        rg.rod(12, [-146, 47, 2.4], [146, 47, 2.4], 1.6, { tone: "hi", part: "dit" });
        for (const x of [-134, -60, 0, 90, 136]) rg.put(13, x, rg.boxS(x, 44, 4, 6, 3.4, 1.4, { r: .5 }));
        return rg.flush();
      },
      live(t, s) {
        const y = Y; let g = "";
        M.spec(s).forEach(([h, i], k) => {
          const amp = Math.min(27, h === 1 ? i / 5 : i * 1.0), x = X(k);
          g += rg.yFill(y, x - 5, ZR - amp, 10, Math.max(.4, 2 * amp), h === 1 ? "reedband fund" : "reedband") + rg.yFill(y, x - 5, ZR + amp * Math.sin(t * RAD * (1 + k * .55)) - 1.6, 10, 3.2, h === 1 ? "reed fund" : "reed");
        });
        return { reeds: g };
      },
      badges: () => [["A", [-122, Y, 98], "reeds"], ["B", [54, Y, 92], "dthd"], ["C", [106, Y, 92], "dit"], ["D", [140, 34, 18], "cable"]], note: "drive" };
  })(),

  /* 3. Four-wire board: three phase bars, a neutral bar, three rectifier loads, three phasor discs */
  wires: (() => {
    const rg = new Rig(boxOf(320, 120, 138), 60, 18), ZB = [112, 90, 68, 38], LX = [-88, -34, 20];
    return { rg, spin: 1, speed: 40,
      draw(s, o) {
        const wye = s.conn === "wye"; rg.plate(320, 120, "PANEL L1 L2 L3 N");
        for (const x of [-148, 56]) { rg.box(1, x - 3, -44, 14, 26, 0, 4); rg.box(2, x, -38, 8, 12, 4, 126, { r: 1.4, bevel: .5 }); }
        rg.box(1.5, -144, -36, 204, 4, 8, 118, { tone: "lo", r: 1 }); rg.put(2.5, 0, rg.yDots(-32, [[-136, 14], [52, 14], [-136, 120], [52, 120]], .7));
        rg.box(3, -150, -40, 214, 16, 130, 5, { r: 1.6, bevel: .5, tone: "hi" });
        ZB.forEach((z, i) => {
          const part = i < 3 ? "phase" : "neut";
          for (const x of [-126, 40]) rg.put(4, x, rg.rodS([x, -32, z], [x, -22, z], 4.4) + rg.rodS([x, -26, z], [x, -24, z], 5.6));
          const heat = i === 3 ? Math.min(1, o.heat / 3) : 0;
          rg.box(5, -138, -22, 190, 5, z - 5, 10, { r: .8, tone: "hi", part, after: i === 3 ? `<path class="heat" style="opacity:${(heat * .95).toFixed(2)}" d="${slabOf({ x: -138, y: -22, w: 190, d: 5, r: .8 }, z - 5, 10, rg.P, 4).fill}"/>` : "" });
          rg.put(6, i, rg.gauge(-17, 34, z, 10, (i < 3 ? o.line : o.n) / 600, { ticks: 6 }) + rg.yText(-17, -130, z - 3, ["L1", "L2", "L3", "N"][i], 8, "hi") + rg.yDots(-17, [[-112, z], [14, z]], .9), part);
        });
        LX.forEach((x, i) => {
          rg.box(8, x - 18, 10, 36, 26, 0, 24, { r: 2, bevel: .8, tone: "hi", part: "loads" });
          rg.put(9, i, rg.vents(36, x - 13, 5, 14, 5) + rg.yRing(36, x + 9, 12, 6) + rg.yRing(36, x + 9, 12, 2.4) + rg.yDots(36, [[x - 15, 21], [x + 15, 21]], .6), "loads");
          for (const dx of [-8, 8]) rg.cyl(9, x + dx, 16, 2.4, 24, 3, { tone: "hi" });
          const a = ZB[i], b = wye ? ZB[3] : ZB[(i + 1) % 3];
          rg.wire(7 + i / 10, 0, [[x - 8, -17, a], [x - 8, -4, a], [x - 8, -4, 34], [x - 8, 16, 27]], { tone: "hi", part: "phase" });
          rg.wire(7 + i / 10, 1, [[x + 8, -17, b], [x + 8, 0, b], [x + 8, 0, 34], [x + 8, 16, 27]], { tone: wye ? "lit" : "hi", part: wye ? "neut" : "phase", cls: wye && s.p3 ? "hotwire" : "" });
        });
        /* phasor stand */
        rg.box(3, 84, -30, 64, 6, 0, 132, { r: 2, bevel: .8, tone: "mid", part: "seq" }); rg.box(2, 78, -36, 76, 22, 0, 4);
        [108, 68, 28].forEach((z, i) => { rg.put(6, i, solidSvg(G.disc(0, 3, 17, G.frameAlong([116, -24, z], [0, 1, 0]), rg.P), { tone: "hi", lit: true }) + rg.yText(-24, 91, z - 3, ["L1", "L2", "L3"][i], 8, "mid"), "seq"); });
        rg.slot(10, 0, "seq", "seq"); return rg.flush();
      },
      live(t, s) {
        let g = ""; [108, 68, 28].forEach((z, k) => {
          const a = ((s.h % 3 === 0 ? 0 : 0) + t - 120 * k * s.h + 90) * RAD, c = Math.cos(a), n = Math.sin(a), y = -21, p = (r, q) => [116 + c * r - n * q, z + n * r + c * q];
          g += `<path class="arrow" data-free="both" d="${pathOf([p(-5, 0), p(13, 0)].map(([x, w]) => rg.at([x, y, w])))}"/><path class="arrowhead" d="${pathOf([p(15, 0), p(8, 3.4), p(8, -3.4)].map(([x, w]) => rg.at([x, y, w])), true)}"/>`;
        }); return { seq: g };
      },
      badges: () => [["A", [-146, -17, 90], "phase"], ["B", [-146, -17, 38], "neut"], ["C", [38, 36, 16], "loads"], ["D", [146, -21, 130], "seq"]], note: "wires" };
  })(),

  /* 4. Power box: P, Q and D as three rods at right angles, S as the space diagonal */
  power: (() => {
    const rg = new Rig(boxOf(262, 150, 116), 52, 20), K = 4.4, O = [-104, -50, 8];
    return { rg,
      draw(s, o) {
        rg.plate(262, 150, "kW kVAr kVA", { strip: 60 });
        const [ox, oy, z0] = O, Q = s.qv * K, Pp = s.p * K, D = o.d * K, a = [ox, oy, z0], q = [ox + Q, oy, z0], c = [ox + Q, oy + Pp, z0], t = [ox + Q, oy + Pp, z0 + D], p = [ox, oy + Pp, z0];
        rg.box(1, ox - 9, oy - 13, 172, 7, 0, 5, { tone: "lo" }); rg.box(1, ox - 13, oy - 6, 7, 78, 0, 5, { tone: "lo" });
        const tk = ticksFrom(ox, ox + 35 * K + .1, K, 5, oy - 12.6, 5, [2, 4], rg.P); rg.put(2, 0, lineSvg(tk.minor) + lineSvg(tk.major, { tone: "mid" }));
        const ty = ticksFrom(oy, oy + 15 * K + .1, K, 5, ox - 12.6, 5, [2, 4], rg.P, "y"); rg.put(2, 1, lineSvg(ty.minor) + lineSvg(ty.major, { tone: "mid", free: "end" }));
        rg.box(2, ox - 6, oy - 6, 12, 12, 0, 12, { tone: "hi", bevel: .6, r: 2 });
        const face = (pts, cls) => `<path class="${cls}" d="${pathOf(pts.map((x) => rg.at(x)), true)}"/>`;
        rg.put(3, 0, face([a, q, c], "tri") + face([a, c, t], "tri hotface"));
        rg.rod(4, a, q, 1.7, { tone: "hi", part: "q" }); rg.rod(4.2, q, c, 1.7, { tone: "hi", part: "p" });
        rg.rod(4.3, a, c, 1.1, { tone: "mid" }); 
        for (const [m, l] of [[q, 4.4], [c, 5]]) rg.put(l, 0, solidSvg(G.sphereOf(m, 3.1, rg.P), { tone: "hi" }));
        rg.box(3.9, q[0] - 4, q[1] - 4, 8, 8, 0, z0 - 3, { r: 1 }); if (Pp > 12) rg.box(4.1, c[0] - 4, c[1] - 4, 8, 8, 0, z0 - 3, { r: 1 });
        if (D > 1) { rg.rod(5.1, c, t, 1.9, { tone: "hi", className: "hot", part: "d" }); }
        rg.rod(5.2, a, t, 1.5, { tone: "hi", lit: true, part: "s" }); rg.put(5.3, 0, solidSvg(G.sphereOf(t, 3.4, rg.P), { tone: "hi", lit: true }), "s");
        this.t = t; this.c = c; this.q = q; this.a = a;
        /* analyser with clamp */
        rg.box(6, -44, 34, 88, 26, 0, 12, { r: 4, bevel: 1, tone: "hi", part: "meter" });
        const T = (x, y, tx, sz, tone = "hi", an = "start") => faceTextSvg(topMatrix([x, y], 12, rg.P, "x"), tx, { size: sz, tone, anchor: an });
        rg.put(7, 0, `<path class="window" d="${planOutline({ x: -39, y: 38, w: 58, d: 18, r: 1.5 }, 12, rg.P)}"/>` + T(-36, 45, `S ${o.s.toFixed(1)} kVA`, 6.4) + T(-36, 53, `PF ${o.pf.toFixed(2)}`, 6.4) + [[27, 42], [36, 42], [27, 51], [36, 51]].map(([x, y]) => lineSvg(ring(x, y, 2.6, 12, rg.P, 20), { tone: "mid" })).join(""), "meter");
        rg.rod(6, [62, 47, 6], [84, 47, 6], 4); rg.put(7, 1, solidSvg(G.disc(0, 9, 9, G.frameAlong([84, 47, 6], [1, 0, 0]), rg.P), { tone: "hi", lit: true })); rg.rod(7.5, [93, 47, 6], [120, 47, 6], 4);
        rg.wire(7.6, 0, [[44, 44, 7], [52, 38, .3], [84, 34, .3], [88, 39, 8]], { tone: "hi" });
        return rg.flush();
      },
      badges() { const m = G.lerp3, up = (p, z) => [p[0], p[1], p[2] + z]; return [["A", [this.a[0] + 24, this.a[1] - 22, 6], "q"], ["B", [this.q[0] + 14, (this.q[1] + this.c[1]) / 2 - 8, 8], "p"], ["C", [this.t[0] - 12, this.t[1] + 6, (this.c[2] + this.t[2]) / 2], "d"], ["D", up(this.t, 16), "s"], ["E", [-44, 62, 6], "meter"]]; }, note: "power" };
  })(),

  /* 5. RLC bench with a sliding core, meshing plates and two reactance columns */
  rlc: (() => {
    const rg = new Rig(boxOf(330, 136, 118), 60, 18), L2 = Math.log2, cl = (v, a, b) => Math.max(a, Math.min(b, v));
    return { rg,
      draw(s, o) {
        const ser = s.mode === "ser"; rg.plate(330, 136, ser ? "SERIES R L C" : "PARALLEL R L C");
        /* generator */
        rg.box(3, -156, -34, 46, 46, 0, 62, { r: 3, bevel: 1, tone: "hi", part: "gen" });
        rg.put(4, 0, rg.gauge(12, -133, 40, 16, (s.h - 1) / 48, { ticks: 12 }) + rg.yText(12, -133, 13, "h = " + (+s.h.toFixed(1)), 8, "hi") + rg.yDots(12, [[-152, 58], [-114, 58], [-152, 4], [-114, 4]], .7), "gen");
        /* inductor: coil on a former, core slides out as XL drops */
        const xl0 = ser ? .02 : .1, xl1 = ser ? .2 : 1, inn = cl((s.xl - xl0) / (xl1 - xl0), 0, 1), cx = -84, cw = 52, zc = 22, yc = -14, out = (1 - inn) * 26;
        for (const x of [cx - 2, cx + cw - 2]) rg.box(3, x, yc - 10, 5, 20, 0, 5);
        const co = coil(cx + 4, cx + cw - 4, [yc, zc], 12, 11, "x", rg.P, 18);
        rg.put(4, -90, rg.rodS([cx - 2, yc, zc], [cx + 2, yc, zc], 15, { tone: "hi" }) + rg.rodS([cx + 2, yc, zc], [cx + cw - 2, yc, zc], 9) + lineSvg(co.back, { tone: "mid" }) + `<g class="wind">${lineSvg(co.front, { tone: "hi" })}</g>` + rg.rodS([cx + cw - 2, yc, zc], [cx + cw + 2, yc, zc], 15, { tone: "hi" }) + rg.rodS([cx + cw + 2, yc, zc], [cx + cw + 5 + out, yc, zc], 6, { tone: "hi", lit: true }), "ind");
        /* capacitor: fixed and moving plates, overlap grows as XC drops */
        const xc0 = ser ? .5 : 10, xc1 = ser ? 5 : 400, ov = cl(1 - L2(s.xc / xc0) / L2(xc1 / xc0), 0, 1), kx = 18, sh = (1 - ov) * 26;
        rg.box(3, kx - 4, -34, 48, 62, 0, 4, { tone: "lo" });
        for (let i = 0; i < 5; i++) { rg.put(5, i * 2, rg.boxS(kx + i * 8.4, -28, 2, 28, 6, 36, { r: .4, tone: "mid" }), "cap"); if (i < 4) rg.put(5, i * 2 + 1, rg.boxS(kx + 4.2 + i * 8.4, -26 + sh, 2, 28, 10, 32, { r: .4, tone: "hi", lit: true }), "cap"); }
        rg.put(6, 0, rg.boxS(kx + 3, 1 + sh, 30, 3, 14, 6, { tone: "hi", r: .8 }), "cap");
        /* resistor: height of the hot band is not a scale */
        const rx = 72; for (const x of [rx, rx + 34]) rg.box(3, x, -20, 5, 12, 0, 14);
        rg.put(5, 60, rg.rodS([rx - 2, -14, 19], [rx + 42, -14, 19], 6, { tone: "hi" }) + [6, 14, 22, 30].map((d) => rg.rodS([rx + d, -14, 19], [rx + d + 3, -14, 19], 6.5, { tone: "mid" })).join(""), "res");
        /* reactance columns: height = log2 of X over Xr */
        const zm = 56, zh = (r) => cl(zm + 9.5 * L2(r), 14, 98), hl = zh(o.xlh / o.xr), hc = zh(o.xch / o.xr);
        rg.box(6, 122, -34, 36, 22, 0, 8, { tone: "mid", bevel: .6 }); rg.box(5.5, 120, -34, 40, 3, 8, 98, { tone: "lo" });
        let col = ""; for (let i = -4; i <= 4; i++) col += rg.yLine(-31, [[122, zm + i * 9.5], [i ? 125 : 158, zm + i * 9.5]], { tone: i ? "lo" : "mid", free: true });
        [[132, hl, "ind"], [148, hc, "cap"]].forEach(([x, z, part], i) => { col += `<g data-part="${part}">` + rg.cylS(x, -22, 5, 8, z - 8, { tone: "hi", className: Math.abs(hl - hc) < 1.2 ? "hot" : "" }) + rg.yText(-12, x, 1, i ? "XC" : "XL", 6.5, "hi") + "</g>"; });
        rg.put(8, 0, col);
        /* wiring */
        const Z = .4, w = (pts, part) => rg.wire(7, 0, pts, { tone: "hi", part, cls: "bus" });
        if (ser) { w([[-116, 12, 6], [-104, 22, Z], [-88, 22, Z], [-84, 0, 10]]); w([[cx + cw, 0, 10], [-28, 22, Z], [12, 34, Z], [16, 28, 6]]); w([[58, 28, 6], [66, 22, Z], [68, 22, Z], [72, -8, 14]]); w([[111, -8, 14], [112, 40, Z], [-128, 40, Z], [-128, 12, 6]]); }
        else { w([[-116, 12, 6], [-110, 34, Z], [112, 34, Z], [111, -8, 14]]); w([[-128, 12, 6], [-128, 44, Z], [66, 44, Z], [72, -8, 14]]); w([[cx + 2, 0, 10], [cx + 2, 44, Z]], "ind"); w([[cx + cw - 2, 0, 10], [cx + cw - 2, 34, Z]], "ind"); w([[24, 28, 6], [24, 44, Z]], "cap"); w([[50, 28, 6], [50, 34, Z]], "cap"); }
        return rg.flush();
      },
      badges: () => [["A", [-133, 4, 74], "gen"], ["B", [-60, -14, 48], "ind"], ["C", [38, -14, 56], "cap"], ["D", [93, -14, 38], "res"], ["E", [140, -30, 116], "cols"]], note: "rlc" };
  })(),

  /* 6. 15/0.4 kV substation with five 100 kVAr steps */
  sub: (() => {
    const rg = new Rig(boxOf(360, 130, 118), 60, 16);
    return { rg,
      draw(s, o) {
        rg.plate(360, 130, "15 / 0.4 kV  2 MVA");
        /* grid cubicle with SCC gauge */
        rg.box(3, -168, -36, 36, 42, 0, 66, { r: 2, bevel: .8, tone: "hi", part: "grid" }); rg.put(4, 0, rg.gauge(6, -150, 44, 12, s.scc / 200, { ticks: 10 }) + rg.yText(6, -150, 20, "15 kV", 8, "hi") + rg.vents(6, -161, 6, 22, 3) + rg.yDots(6, [[-165, 62], [-135, 62]], .6), "grid");
        for (const x of [-160, -150, -140]) rg.insulator(4, x, -15, 66, 14, 3, { part: "grid" });
        /* transformer */
        rg.transformer(-108, -28, 52, 40, 54, "xf");
        [-160, -150, -140].forEach((x, i) => rg.wire(6, i, [[x, -15, 82], [(x - 98 + i * 12.7) / 2, -17, 79], [-98 + i * 12.7, -18, 82]], { tone: "mid", part: "xf" }));
        /* busbar trunk into the board */
        rg.box(5, -58, -10, 42, 12, 62, 10, { tone: "hi", bevel: .4, part: "bus" });
        /* seven cubicles */
        for (let i = 0; i < 7; i++) {
          const x = -20 + i * 27, step = i >= 1 && i <= 5, on = step && s.qc >= i * 100;
          rg.box(7, x, -34, 26, 44, 0, 80, { r: 1.4, bevel: .6, tone: on ? "hi" : "mid", part: step ? "caps" : i ? "drive" : "bus" });
          let f = rg.yLine(10, [[x + 3, 4], [x + 23, 4], [x + 23, 76], [x + 3, 76]], { tone: "lo" }, true) + rg.yDots(10, [[x + 2, 2], [x + 24, 2], [x + 2, 78], [x + 24, 78]], .5);
          if (i === 0) f += rg.gauge(10, x + 13, 58, 10.5, isFinite(o.hr) ? o.hr / 25 : 0, { ticks: 5, marks: [5, 7, 11, 13].map((h) => h / 25) }) + rg.yText(10, x + 13, 36, "hr", 8, "hi") + rg.vents(10, x + 7, 10, 12, 5);
          else if (step) {
            f += rg.yFill(10, x + 5, 20, 16, 36, "window") + rg.yLine(10, [[x + 5, 20], [x + 21, 20], [x + 21, 56], [x + 5, 56]], { tone: "mid" }, true);
            for (let k = 0; k < 3; k++) f += rg.yFill(10, x + 6.4 + k * 4.8, 23, 3.6, 24, on ? "can on" : "can") + rg.yLine(10, [[x + 8.2 + k * 4.8, 47], [x + 8.2 + k * 4.8, 52]], { tone: "mid" });
            f += rg.yLine(10, [[x + 6, 52], [x + 20, 52]], { tone: "mid", free: true }) + `<path class="lamp ${on ? "on" : ""}" d="${sideRing([x + 13, 10, 66], 3.2, "y", rg.P, 24)}"/>` + rg.yText(10, x + 13, 9, "100", 7, "mid");
          } else f += rg.yRing(10, x + 13, 52, 8) + rg.yText(10, x + 13, 49, "M", 9, "hi") + rg.vents(10, x + 6, 14, 14, 6);
          rg.put(8, i, f, step ? "caps" : i ? "drive" : "bus");
        }
        rg.box(9, -20, -26, 188, 14, 80, 5, { tone: "hi", bevel: .4, part: "bus" });
        return rg.flush();
      },
      badges: () => [["A", [-150, -15, 104], "grid"], ["B", [-82, 24, 30], "xf"], ["C", [-8, 0, 104], "bus"], ["D", [73, -10, 104], "caps"], ["E", [155, -10, 104], "drive"]], note: "sub" };
  })(),

  /* 7. 300/22 kV transformer, 22 kV busbars, capacitor rack, plant */
  pfc: (() => {
    const rg = new Rig(boxOf(360, 140, 118), 60, 16);
    return { rg,
      draw(s, o) {
        rg.plate(360, 140, "300 / 22 kV  80 MVA"); rg.transformer(-166, -36, 62, 46, 60, "xf");
        /* busbars on posts */
        for (const x of [-78, 80]) { rg.box(3, x - 4, -48, 10, 48, 0, 4); [-42, -24, -6].forEach((y) => rg.insulator(4, x + 1, y, 4, 82, 4, { part: "line" })); }
        [-42, -24, -6].forEach((y, i) => { rg.rod(5 + i / 10, [-98, y, 90], [96, y, 90], 1.9, { tone: "hi", part: "line" }); rg.wire(6, i, [[-156 + i * 17.3, -26, 88], [-126 + i * 8, (y - 26) / 2, 86], [-98, y, 90]], { part: "line" }); rg.insulator(8, 113, y, 45, 12, 3, { part: "line" }); rg.wire(9, i, [[96, y, 90], [104, y, 73], [113, y, 59]], { part: "line" }); });
        /* capacitor rack: 36 cans of 1 MVAr */
        const n = Math.min(36, o.qc);
        for (const x of [-56, 58]) rg.box(4, x, -8, 4, 30, 0, 8);
        for (let t = 0; t < 3; t++) {
          const z = 8 + t * 24; rg.box(6 + t, -58, -6, 122, 26, z, 3, { r: .8, tone: "hi", part: "caps" });
          for (let i = 0; i < 12; i++) { const k = t * 12 + i, f = Math.max(0, Math.min(1, n - k)), x = -53 + i * 9.6;
            rg.put(6.3 + t, i, rg.boxS(x, -1, 6.4, 15, z + 3, 14, { r: 1, tone: f ? "hi" : "mid", className: f > .5 ? "hot" : "" }) + rg.cylS(x + 3.2, 6, 1.1, z + 17, 3, { crease: "none" }), "caps"); }
          for (const x of [-58, 60]) rg.put(6.6 + t, x, rg.boxS(x, 17, 4, 3, z + 3, 21, { r: .5 }), "caps");
        }
        rg.wire(9, 0, [[2, -6, 90], [2, 20, 84], [2, 20, 58]], { tone: "hi", part: "caps" });
        /* ammeter on the feeder */
        rg.box(9, -112, 26, 34, 14, 0, 44, { r: 2, bevel: .6, tone: "hi", part: "line" }); rg.put(10, 0, rg.gauge(40, -95, 25, 13, o.i2 / 2000, { ticks: 10 }) + rg.yText(40, -95, 4, "A", 7, "hi"), "line");
        /* plant */
        rg.box(5, 108, -46, 60, 56, 0, 44, { r: 1.4, bevel: .6, tone: "hi", part: "load" });
        for (let i = 0; i < 3; i++) rg.put(7, i, solidSvg(G.prismOf(G.frameOf([110 + i * 19, -46, 44], [0, 1, 0], [1, 0, 0], [0, 0, 1]), [[0, 0], [18, 0], [18, 13]], 0, 56, rg.P), { tone: "hi" }), "load");
        rg.put(7, 5, rg.yFill(10, 116, 0, 18, 26, "window") + rg.yLine(10, [[116, 0], [116, 26], [134, 26], [134, 0]], { tone: "mid" }) + [140, 152].map((x) => rg.yFill(10, x, 20, 9, 11, "window") + rg.yLine(10, [[x, 20], [x + 9, 20], [x + 9, 31], [x, 31]], { tone: "mid" }, true)).join("") + rg.vents(10, 117, 3, 16, 7), "load");
        return rg.flush();
      },
      badges: () => [["A", [-135, 22, 34], "xf"], ["B", [-78, -20, 110], "line"], ["C", [30, 20, 96], "caps"], ["D", [140, -10, 76], "load"]], note: "pfc" };
  })(),
};
/* shared transformer: tank, radiators, conservator, bushings, wheels */
Rig.prototype.transformer = function (x, y, w, d, h, part) {
  const o = { part };
  for (const dx of [6, w - 12]) this.box(2, x + dx, y + 2, 6, d + 6, 0, 5, { tone: "lo" });
  this.box(3, x, y, w, d, 5, h, { r: 3, bevel: 1, tone: "hi", ...o }); this.box(3.2, x - 2, y - 2, w + 4, d + 4, 5 + h, 3, { r: 3, tone: "hi", ...o });
  const n = Math.floor((w - 8) / 6); for (let i = 0; i < n; i++) this.put(3.4, i, this.boxS(x + 5 + i * 6, y + d, 3, 11, 10, h - 12, { r: .8, tone: "mid" }), part);
  const zt = h + 8; for (let i = 0; i < 3; i++) this.insulator(4, x + 10 + i * (w - 24) / 2.2, y + 10, zt, 18, 3.4, o);
  this.rod(3.8, [x + 6, y + d - 6, zt + 9], [x + w - 10, y + d - 6, zt + 9], 6, { tone: "hi", ...o }); this.box(3.7, x + 14, y + d - 9, 4, 6, zt, 5); this.box(3.7, x + w - 22, y + d - 9, 4, 6, zt, 5);
};
/* extra vertical room is measured from the drawing itself, so nothing is clipped */
