// Isometric figures. Each builder returns { svg, draw(state, clock) }. Every moving part is placed by the model in M.
const FIG = (() => {
  const W = 640;
  const S = k.solidSvg, L = k.lineSvg, D = k.dotsSvg, cyl = k.cylinder, slab = k.slabOf;
  const { cos, sin, PI, min, max, abs, hypot } = Math, R = M.RAD;
  const box = (x, y, w, d, r = 1) => ({ x, y, w, d, r });

  function kitFor(P) {
    const at = (p) => k.iso(p, P);
    const near = (a, b) => k.depthOf([a[0], a[1], 0], P) - k.depthOf([b[0], b[1], 0], P);
    const screws = (pts, z, r = 2.2) => L(pts.map(([x, y]) => k.ring(x, y, r, z, P, 14)).join(""), { tone: "lo" }) + D(pts.map(([x, y]) => at([x, y, z])), { size: .5 });
    const plate = (pl, H = 10, feet = 5) => {
      const o = [`<path class="iso-halo" d="${k.haloOf(pl, -H - feet, H, P)}"/>`];
      for (const [x, y] of k.corners(pl, 20).sort(near)) o.push(S(cyl(x, y, 8, -H - feet, 1.6, P, 28), { tone: "lo" }), S(cyl(x, y, 6, -H - feet + 1.6, feet - 1.6, P, 28), { tone: "mid" }));
      o.push(S(slab(pl, -H, H, P, 8, 1.4), { tone: "mid", inner: L(k.sideSeam(pl, -H + 3, P, 8), { tone: "faint" }) }), L(k.planOutline(k.insetPlan(pl, 4.5), 0, P), { tone: "lo" }), screws(k.corners(pl, 11), 0));
      return o.join("");
    };
    // a ruler strip along x or y
    const ruler = (x, y, len, axis, step = 5) => {
      const b = axis === "x" ? box(x, y, len, 8) : box(x, y, 8, len), t = axis === "x" ? k.topTicks(x + 4, x + len - 4, step, 5, y + .6, .8, [2.4, 4.4], P) : k.topTicks(y + 4, y + len - 4, step, 5, x + .6, .8, [2.4, 4.4], P, "y");
      return S(slab(b, 0, .8, P, 3), { tone: "lo", crease: "none" }) + L(t.minor, { tone: "lo" }) + L(t.major, { tone: "mid" });
    };
    const label = (x, y, w, d) => {
      const b = box(x, y, w, d, 1.5), z = .8;
      return S(slab(b, 0, z, P, 4), { tone: "lo" }) + L(k.planOutline(k.insetPlan(b, 1.6), z, P, 4), { tone: "faint" }) + [.3, .52, .74].map((f, i) => L(k.lineOnTop([x + 5, y + d * f], [x + w * [.8, .62, .72][i], y + d * f], z, P), { tone: "lo", free: true })).join("");
    };
    // console of control knobs; each pointer turns with its control
    const deck = (b, spots) => {
      const z = 6, o = [S(slab(b, 0, z, P, 5, .8), { tone: "mid", inner: L(k.sideSeam(b, 2, P, 5), { tone: "faint" }) }), L(k.planOutline(k.insetPlan(b, 2.4), z, P, 5), { tone: "faint" }), D(k.corners(b, 5).map(([x, y]) => at([x, y, z])), { size: .5 })];
      for (const [x, y] of spots) { const t = k.radialTicks(x, y, 11.4, 20, 5, z, [1.4, 2.6], P, -.75 * PI, 1.5 * PI); o.push(L(k.ring(x, y, 11.4, z, P, 40), { tone: "faint" }), L(t.minor, { tone: "lo" }), L(t.major, { tone: "mid" })); }
      return { still: o.join(""), live: (fr) => [...spots].map((s, i) => [s, fr[i]]).sort((a, b2) => near(a[0], b2[0])).map(([[x, y], f]) => {
        const a = -.75 * PI + 1.5 * PI * min(1, max(0, f)), px = x + sin(a) * 6, py = y - cos(a) * 6;
        return S(cyl(x, y, 7.6, z, 1.6, P, 28), { tone: "mid" }) + S(cyl(x, y, 6, z + 1.6, 6, P, 28, .6), { tone: "hi" }) + L(k.knurl(x, y, 6, z + 1.6, z + 7.6, 30, P), { tone: "lo" }) + L(k.lineOnTop([x, y], [px, py], z + 7.6, P), { tone: "hi" }) + D([at([x, y, z + 7.6])], { size: .6, tone: "hi" });
      }).join("") };
    };
    // a flat bar between two floor points
    const bar = (a, b, hw, z, h, style = {}, bevel = 0) => {
      const dx = b[0] - a[0], dy = b[1] - a[1], th = Math.atan2(dy, dx), ring = [];
      for (let i = 0; i <= 8; i++) ring.push([b[0] + hw * cos(th - PI / 2 + i / 8 * PI), b[1] + hw * sin(th - PI / 2 + i / 8 * PI)]);
      for (let i = 0; i <= 8; i++) ring.push([a[0] + hw * cos(th + PI / 2 + i / 8 * PI), a[1] + hw * sin(th + PI / 2 + i / 8 * PI)]);
      return S(k.extrude(ring, z, h, P, { bevel }), style);
    };
    const gauge = (x, y, r, h, marks, every) => {
      const t = k.radialTicks(x, y, r - 3, marks, every, h, [1.8, 3.6], P, -.75 * PI, 1.5 * PI);
      return { still: S(cyl(x, y, r + 2, 0, 1.6, P, 48), { tone: "lo" }) + S(cyl(x, y, r, 1.6, h - 1.6, P, 56, .8), { tone: "hi", crease: "lo" }) + L(k.knurl(x, y, r, h - 4, h, 70, P, .2), { tone: "lo" }) + L(k.sideArc(x, y, r, h - 4, P, 36), { tone: "faint" }) + L(k.ring(x, y, r - 3, h, P, 56), { tone: "lo" }) + L(t.minor, { tone: "lo" }) + L(t.major, { tone: "mid" }),
        live: (f) => { const a = -.75 * PI + 1.5 * PI * min(1, max(0, f)); return L(k.lineOnTop([x - sin(a) * 4, y + cos(a) * 4], [x + sin(a) * (r - 5), y - cos(a) * (r - 5)], h + .3, P), { tone: "lit", className: "needle", free: true }) + S(cyl(x, y, 2.2, h, 1.4, P, 16), { tone: "mid" }); } };
    };
    return { at, near, screws, plate, ruler, label, deck, bar, gauge };
  }
  const fit = (pts, H, az, el, pad = 18) => k.fitProjection(pts, W, H, { pad, azimuth: az, elevation: el });
  const wrapSvg = (H, label, still, slots) => k.figureSvg({ width: W, height: H, label, body: still + slots.map((s) => `<g data-slot="${s}"></g>`).join("") });
  const setter = (root) => { const c = {}; return (slot, html) => { if (c[slot] !== html) { c[slot] = html; root.querySelector(`[data-slot="${slot}"]`).innerHTML = html; } }; };

  // ---------------------------------------------------------------- Ch 2: crank adder with a chart recorder
  function phasorFig(label) {
    const H = 450, PL = box(-112, -112, 262, 306, 9), P = fit([...k.boxCorners(PL, -15, 0), [0, -100, 34]], H, 40, 40), K = kitFor(P);
    const u = 22, C = [0, 0], TOP = 12, paper = box(-96, 106, 192, 78, 1.5);
    const railY = [-98, 96];
    const deck = K.deck(box(112, -86, 32, 220, 4), [[128, -62], [128, -16], [128, 30], [128, 76], [128, 112]]);
    let st = K.plate(PL) + K.label(-104, -108, 30, 14) + deck.still;
    const rail = (y) => S(slab(box(-100, y - 4, 200, 8, 1.5), 0, 5, P, 3, .5), { tone: "mid" }) + L(k.lineOnTop([-100, y], [100, y], 5, P), { tone: "faint" }) + [-104, 100].map((x) => S(slab(box(x, y - 5.5, 5, 11, 1.2), 0, 8, P, 3, .4), { tone: "mid" }) + D([K.at([x + 2.5, y, 8])], { size: .5 })).join("");
    st += rail(railY[0]);
    st += S(cyl(0, 0, 60, 0, 3, P, 56), { tone: "lo" }) + S(cyl(0, 0, 50, 3, 4, P, 56), { tone: "mid" }) + S(cyl(0, 0, 90, 7, 5, P, 96, 1), { tone: "mid", inner: L(k.sideArc(0, 0, 90, 9, P, 60), { tone: "faint" }) });
    const dg = k.radialTicks(0, 0, 88, 72, 9, TOP, [2.4, 4.2], P);
    st += L(k.ring(0, 0, 88, TOP, P, 96), { tone: "faint" }) + L(dg.minor, { tone: "lo" }) + L(dg.major, { tone: "mid" }) + L([1, 2, 3].map((r) => k.ring(0, 0, r * u, TOP, P, 64)).join(""), { tone: "faint" }) + L(k.lineOnTop([-88, 0], [88, 0], TOP, P) + k.lineOnTop([0, -88], [0, 88], TOP, P), { tone: "faint" });
    const ps = slab(paper, 0, 1.4, P, 3);
    st += S(ps, { tone: "mid", crease: "none" }) + L([-3, -2, -1, 0, 1, 2, 3].map((i) => k.lineOnTop([i * u, paper.y], [i * u, paper.y + paper.d + 3], 1.4, P)).join(""), { tone: "faint" });
    st += D([...Array(13)].flatMap((_, i) => [-93, 93].map((x) => K.at([x, 109 + i * 6, 1.4]))), { size: .8, tone: "lo" });
    const over = rail(railY[1]);
    const tear = S(slab(box(-100, 184, 200, 6, 1.2), 0, 5, P, 3, .5), { tone: "mid" }) + D([-94, 94].map((x) => K.at([x, 187, 5])), { size: .5 });
    const svg = wrapSvg(H, label, st, ["trace", "over", "arms", "yoke", "knobs"]);
    return { svg, draw(set, s, c, frac) {
      const v = M.phasor(s), wt = c * 2 * PI, turn = (deg) => deg * R + wt;           // c is time in periods
      const a = [s.A1 * u * cos(turn(s.p1)), -s.A1 * u * sin(turn(s.p1))], b = [s.A2 * u * cos(turn(s.p2)), -s.A2 * u * sin(turn(s.p2))], tip = [a[0] + b[0], a[1] + b[1]];
      const PERIODS = 2, tr = [];
      for (let i = 0; i <= 90; i++) { const q = i / 90 * PERIODS; tr.push([v.A * u * cos((v.phi ?? 0) * R + wt - q * 2 * PI), paper.y + 1 + i / 90 * (paper.d - 2)]); }
      set("trace", L(k.onTop(tr, 1.5, P), { tone: "lit", className: "trace", free: true }) + tear);
      set("over", over);
      const o = [S(cyl(0, 0, 7, TOP, 3, P, 28), { tone: "mid" })];
      if (s.A1 > 0) o.push(K.bar(C, a, 4.6, 15, 3, { tone: "hi", crease: "lo" }, .6), D([K.at([a[0] * .5, a[1] * .5, 18])], { size: .7 }));
      o.push(S(cyl(0, 0, 3, 18, 3, P, 18), { tone: "mid" }), S(cyl(a[0], a[1], 3.4, 18, 1, P, 18), { tone: "mid" }));
      if (s.A2 > 0) o.push(K.bar(a, tip, 3.8, 19, 3, { tone: "mid" }, .6), D([K.at([(a[0] + tip[0]) / 2, (a[1] + tip[1]) / 2, 22])], { size: .7 }));
      o.push(S(cyl(a[0], a[1], 2.4, 22, 2.4, P, 16), { tone: "mid" }));
      if (v.A > .02) o.push(K.bar(C, tip, 1.5, 24.4, 1.6, { tone: "lit", lit: true, className: "accent" }));
      o.push(S(cyl(tip[0], tip[1], 2.6, 22, 13, P, 18), { tone: "lit", lit: true, className: "accent" }));
      set("arms", o.join(""));
      const x = tip[0], y0 = railY[0], y1 = railY[1], bk = (y) => S(slab(box(x - 9, y - 6, 18, 12, 2), 5, 6, P, 3, .5), { tone: "mid" }) + D([-6, 6].map((d) => K.at([x + d, y, 11])), { size: .5 }) + S(slab(box(x - 3, y - 3, 6, 6, 1), 11, 18, P, 3), { tone: "mid" });
      const beam = (dx) => S(slab(box(x + dx, y0 - 5, 2.6, y1 - y0 + 10, .8), 29, 3.4, P, 2), { tone: "hi" });
      const cap = (y) => S(slab(box(x - 7, y - 4, 14, 8, 1.6), 28, 5.4, P, 3, .5), { tone: "mid" }) + D([K.at([x, y, 33.4])], { size: .6 });
      set("yoke", bk(y0) + bk(y1) + cap(y0) + beam(-6) + beam(3.4) + cap(y1)
        + S(slab(box(x - 2, y1 + 4, 4, 7, 1), 24, 4, P, 2), { tone: "mid" }) + S(cyl(x, y1 + 11, 2.8, 5, 24, P, 18), { tone: "mid" }) + S(cyl(x, y1 + 11, 1.4, 1.5, 3.5, P, 12), { tone: "lit", lit: true, className: "accent" }));
      set("knobs", deck.live(frac));
    } };
  }

  // ---------------------------------------------------------------- Ch 3: two forks, one microphone
  function beatFig(label) {
    const H = 430, PL = box(-150, -58, 300, 176, 9), P = fit([...k.boxCorners(PL, -15, 0), [-90, -20, 128], [90, -20, 128]], H, 62, 28), K = kitFor(P);
    const FX = [-92, 92], FY = -14, BZ = 26;
    const deck = K.deck(box(-140, 82, 204, 30, 4), [[-118, 97], [-66, 97], [-12, 97], [42, 97]]);
    const g = K.gauge(0, 40, 27, 12, 30, 5);
    let st = K.plate(PL) + K.ruler(-120, -50, 240, "x");
    const forkBase = (x) => {
      const b = box(x - 34, FY - 22, 68, 44, 3), hx = x;
      const hole = [...Array(24)].map((_, i) => K.at([hx + 13 * cos(i / 24 * 2 * PI), FY + 22, BZ / 2 + 1 + 8 * sin(i / 24 * 2 * PI)]));
      return [[-26, -15], [26, -15], [-26, 15], [26, 15]].sort((p, q) => K.near(p, q)).map(([dx, dy]) => S(cyl(x + dx, FY + dy, 3.4, 0, 3, P, 16), { tone: "lo" })).join("")
        + S(slab(b, 3, BZ - 3, P, 5, .8), { tone: "mid", inner: L(k.sideSeam(b, 6, P, 5) + k.sideSeam(b, BZ - 3, P, 5), { tone: "faint" }) }) + `<path class="hole" d="${k.pathOf(hole, true)}"/>` + L(k.planOutline(k.insetPlan(b, 3), BZ, P, 5), { tone: "faint" }) + K.screws(k.corners(b, 7), BZ, 1.6)
        + S(cyl(x, FY, 8, BZ, 2, P, 26), { tone: "mid" }) + S(cyl(x, FY, 3.4, BZ + 2, 9, P, 18), { tone: "mid" }) + S(slab(box(x - 15, FY - 4, 30, 8, 2.4), BZ + 11, 7, P, 4, .5), { tone: "hi" });
    };
    const wire = (x) => { const s = Math.sign(x); return L(k.onTop([[x - s * 34, FY + 14], [s * 40, FY + 14], [s * 32, 34], [s * 28.6, 38]], .3, P), { tone: "lo" }) + D([K.at([x - s * 34, FY + 14, .3]), K.at([s * 28.6, 38, .3])], { size: 1 }); };
    st += FX.map(forkBase).join("") + deck.still + K.label(80, 88, 56, 20);
    const Z0 = BZ + 18, ZL = 74;
    const tine = (x, d) => {
      const n = 12, hw = 2.6, y0 = FY - 3.4, y1 = FY + 3.4, X = (z) => x + d * (z / ZL) ** 2, col = (dx, y) => [...Array(n + 1)].map((_, i) => K.at([X(i / n * ZL) + dx, y, Z0 + i / n * ZL]));
      const fl = col(-hw, y1), fr = col(hw, y1), br = col(hw, y0), tl = K.at([X(ZL) - hw, y0, Z0 + ZL]);
      const out = k.pathOf([...fl, tl, ...[...br].reverse(), fr[0]], true);
      return S({ fill: out, outline: out, crease: k.pathOf(fr) + k.pathOf([fl[n], fr[n], br[n]]), top: k.pathOf([fl[n], fr[n], br[n], tl], true), shades: ["", k.pathOf([...fr, ...[...br].reverse()], true), "", k.pathOf([...fl, ...[...fr].reverse()], true)] }, { tone: "lit", lit: true, className: "accent" });
    };
    const collar = (x, d, z) => { const X = x + d * ((z + 4) / ZL) ** 2; return S(slab(box(X - 5, FY - 5.6, 10, 11.2, 1.6), Z0 + z, 8, P, 3, .5), { tone: "hi" }) + L(k.sideSeam(box(X - 5, FY - 5.6, 10, 11.2, 1.6), Z0 + z + 4, P, 3), { tone: "faint" }) + D([K.at([X, FY + 5.6, Z0 + z + 2]), K.at([X, FY + 5.6, Z0 + z + 6])], { size: .6 }); };
    const mic = S(cyl(0, -14, 10, 0, 3, P, 32, .5), { tone: "mid" }) + S(cyl(0, -14, 2.4, 3, 52, P, 16), { tone: "mid", crease: "none" }) + L(k.sideArc(0, -14, 2.4, 24, P) + k.sideArc(0, -14, 2.4, 40, P), { tone: "faint" }) + S(cyl(0, -14, 4, 55, 4, P, 20), { tone: "mid" }) + S(cyl(0, -14, 7, 59, 7, P, 28), { tone: "mid" }) + S(cyl(0, -14, 7.8, 66, 13, P, 32, 1), { tone: "hi", inner: L(k.knurl(0, -14, 7.8, 66, 79, 30, P, 0) + [70, 74].map((z) => k.sideArc(0, -14, 7.8, z, P, 24)).join(""), { tone: "lo" }) }) + L(k.onTop([[0, -4], [0, 13]], .3, P), { tone: "lo" }) + D([K.at([0, -4, .3])], { size: 1 });
    st += mic + g.still;
    const svg = wrapSvg(H, label, st, ["forks", "needle", "knobs"]);
    return { svg, draw(set, s, t, frac) {
      const v = M.beat(s), amp = [s.A, s.B], f = [v.f1, v.f2];
      set("forks", FX.map((x, i) => {
        const d = 6 * amp[i] * cos(2 * PI * f[i] * t), z = ZL - 14 - (f[i] - 60) / 280 * (ZL - 20);       // lower clamp = higher pitch
        return [-1, 1].map((q) => tine(x + q * 11, q * d) + collar(x + q * 11, q * d, z)).join("");
      }).join(""));
      set("needle", g.live(M.beatEnv(s, t) / 3)); set("knobs", deck.live(frac));
    } };
  }

  // ---------------------------------------------------------------- Ch 4: strobe disk
  function strobeFig(label) {
    const H = 440, PL = box(-116, -118, 262, 236, 9), P = fit([...k.boxCorners(PL, -15, 0), [-50, -100, 116]], H, 48, 40), K = kitFor(P);
    const Z = 34, SR = 46;
    const deck = K.deck(box(104, -96, 34, 100, 4), [[121, -72], [121, -22]]);
    const g = K.gauge(116, 62, 24, 11, 20, 5);
    let st = K.plate(PL) + K.ruler(-108, 104, 180, "x") + K.label(-110, -112, 30, 15);
    st += S(slab(box(-30, -112, 26, 26, 4), 0, 10, P, 4, .8), { tone: "mid" }) + K.screws(k.corners(box(-30, -112, 26, 26, 4), 5), 10, 1.4) + S(cyl(-17, -99, 6, 10, 4, P, 26), { tone: "mid" }) + S(cyl(-17, -99, 3.2, 14, 84, P, 18), { tone: "mid", crease: "none" }) + L([40, 66].map((z) => k.sideArc(-17, -99, 3.2, z, P)).join(""), { tone: "faint" });
    st += [[-70, -50], [70, -50], [-70, 50], [70, 50]].sort((a, b) => K.near(a, b)).map(([x, y]) => S(slab(box(x - 12, y - 9, 24, 18, 3), 0, 7, P, 4, .5), { tone: "mid" }) + D([K.at([x, y, 7])], { size: .6 })).join("");
    st += S(cyl(0, 0, 80, 3, 7, P, 80), { tone: "mid" }) + S(cyl(0, 0, 76, 10, 15, P, 80), { tone: "lo", inner: L(k.knurl(0, 0, 76, 10, 25, 84, P, 0), { tone: "lo" }) }) + S(cyl(0, 0, 80, 25, 5, P, 80, .8), { tone: "mid" });
    const t = k.radialTicks(0, 0, 79, 72, 9, 30, [2.6, 4.2], P);
    st += L(k.ring(0, 0, 79, 30, P, 80), { tone: "faint" }) + L(t.minor, { tone: "lo" }) + L(t.major, { tone: "mid" });
    st += S(cyl(0, 0, 70, 30.6, Z - 30.6, P, 90, .9), { tone: "hi", crease: "lo" });
    st += L(k.ring(0, 0, SR, Z, P, 72) + k.ring(0, 0, 66, Z, P, 80), { tone: "faint" });
    st += K.screws([0, 90, 180, 270].map((a) => [15 * cos(a * R), 15 * sin(a * R)]), Z, 1.6) + L(k.ring(0, 0, 21, Z, P, 40), { tone: "faint" });
    const hub = S(cyl(0, 0, 9, Z, 3, P, 30, .5), { tone: "mid" }) + S(cyl(0, 0, 3.6, Z + 3, 3, P, 18), { tone: "mid" });
    st += hub + S(slab(box(-92, 74, 34, 20, 3), 0, 16, P, 4, .7), { tone: "mid", inner: L(k.sideSeam(box(-92, 74, 34, 20, 3), 12, P, 4), { tone: "faint" }) }) + K.screws(k.corners(box(-92, 74, 34, 20, 3), 4), 16, 1.2) + L(k.onTop([[-70, 74], [-70, 59]], .3, P), { tone: "lo" }) + D([K.at([-70, 59.6, .3])], { size: 1 });
    st += deck.still + g.still;
    const lamp = S(slab(box(-24, -106, 14, 14, 2.5), 90, 11, P, 4, .6), { tone: "mid" }) + S(slab(box(-19.5, -93, 5, 34, 1.5), 93, 5, P, 3, .4), { tone: "mid" }) + S(cyl(-17, -52, 9, 78, 5, P, 30), { tone: "hi" }) + S(cyl(-17, -52, 11, 83, 17, P, 34, .9), { tone: "hi", inner: L(k.knurl(-17, -52, 11, 88, 97, 30, P, 0) + k.sideArc(-17, -52, 11, 88, P) + k.sideArc(-17, -52, 11, 97, P), { tone: "lo" }) }) + S(cyl(-17, -52, 4, 100, 3, P, 18), { tone: "mid" });
    const svg = wrapSvg(H, label, st, ["spots", "needle", "knobs", "lamp"]);
    const pos = (deg) => [SR * cos(deg * R), -SR * sin(deg * R)];
    // c counts flashes; the true spot turns continuously, the strobed spot only moves at whole numbers
    return { svg, draw(set, s, c, frac) {
      const v = M.strobe(s), n = Math.floor(c), ph = c - n, o = [];
      for (let b = min(5, n); b >= 1; b--) { const [x, y] = pos(90 + v.trueStep * (n - b)); o.push(`<path class="ghost" style="opacity:${(.62 - b * .1).toFixed(2)}" d="${k.ring(x, y, 7.4, Z, P, 28)}"/>`); }
      const tr = pos(90 + v.trueStep * c); o.push(`<path class="true" d="${k.ring(tr[0], tr[1], 5, Z, P, 24)}"/>`);
      const [x, y] = pos(90 + v.trueStep * n); o.push(S(cyl(x, y, 7.4, Z, 1.2, P, 28), { tone: "lit", lit: true, className: "accent spot" }));
      set("spots", o.join("")); set("needle", g.live(.5 + max(-1, min(1, v.rpm / 1500)) * .5)); set("knobs", deck.live(frac));
      set("lamp", `<g style="--glow:${(Math.exp(-ph * 5)).toFixed(2)}"><path class="beam" d="${k.pathOf(k.circleRing(-17, -52, 8, 28).map((p) => K.at([...p, 77.8])), true)}"/>${lamp}</g>`);
    } };
  }

  // ---------------------------------------------------------------- Ch 5: sliding window over sample columns
  function firFig(label) {
    const H = 440, SP = 21, X = (n) => (n - 3) * SP, PL = box(-128, -92, 258, 176, 9), P = fit([...k.boxCorners(PL, -15, 0), ...k.boxCorners(box(-120, -84, 240, 14), 0, 138)], H, 68, 27), K = kitFor(P);
    const WALL = box(-118, -84, 236, 10, 2), ZERO = 50, YF = -74, UY = 5.6, XY = 14, CW = 6;
    const deck = K.deck(box(-118, 46, 170, 32, 4), [[-96, 62], [-50, 62], [-4, 62], [32, 62]]);
    let st = K.plate(PL);
    st += [-104, 92].map((x) => S(slab(box(x, -90, 12, 22, 2), 0, 5, P, 3, .4), { tone: "mid" }) + D([K.at([x + 6, -71, 5])], { size: .5 })).join("") + S(slab(WALL, 2, 132, P, 4, .8), { tone: "mid", inner: L(k.sideSeam(WALL, 8, P, 4) + k.sideSeam(WALL, 128, P, 4), { tone: "faint" }) });
    st += L([5, 10].map((v) => k.segment([-114, YF, ZERO + v * UY], [114, YF, ZERO + v * UY], P)).join(""), { tone: "faint" }) + L(k.segment([-114, YF, ZERO], [114, YF, ZERO], P), { tone: "mid" });
    st += L([...Array(9)].map((_, n) => k.segment([X(n), YF, ZERO - 3], [X(n), YF, ZERO], P)).join(""), { tone: "lo" });
    st += D([-104, 104].flatMap((x) => [14, 122].map((z) => K.at([x, YF, z]))), { size: .7 });
    st += L([...Array(22)].map((_, i) => i - 7).map((u) => { const q = u % 5 ? 2.4 : 3.8; return k.segment([-114, YF, ZERO + u * UY], [-114 + q, YF, ZERO + u * UY], P) + k.segment([114, YF, ZERO + u * UY], [114 - q, YF, ZERO + u * UY], P); }).join("") + [-114, 114].map((x) => k.segment([x, YF, 2], [x, YF, 134], P)).join(""), { tone: "lo" });
    const tray = box(-118, -4, 236, 36, 3);
    st += S(slab(box(-118, -20, 236, 7, 1.5), 0, 4, P, 3, .5), { tone: "mid" }) + L(k.lineOnTop([-118, -16.5], [118, -16.5], 4, P), { tone: "faint" });
    st += S(slab(tray, 0, 6, P, 4, .8), { tone: "mid", inner: L(k.sideSeam(tray, 2, P, 4), { tone: "faint" }) });
    st += [...Array(11)].map((_, i) => L(k.ring(X(i - 2), XY, CW + 1.8, 6, P, 24), { tone: "lo" })).join("") + D([...Array(11)].map((_, i) => K.at([X(i - 2), 28, 6])), { size: .7 });
    st += deck.still + K.label(64, 48, 52, 24);
    const svg = wrapSvg(H, label, st, ["bars", "sled", "cols", "bridge", "knobs"]);
    return { svg, draw(set, s, nn, frac) {
      const unit = s.input === "tri" ? 1 : 5, n = s.n, x0 = X(nn), ux = 5.4 * unit;       // unit inputs drawn 5x taller
      set("bars", [...Array(9)].map((_, i) => {
        const y = M.yAt(s, i), h = y * UY * unit, hw = 6; if (abs(y) < 1e-9) return D([K.at([X(i), YF + .2, ZERO])], { size: 1.6, tone: i === n ? "hi" : "mid" });
        const b = box(X(i) - hw, YF, 2 * hw, 5, .8), z = min(ZERO, ZERO + h), future = i > n;
        return `<g class="${future ? "future" : ""}">` + S(slab(b, z, abs(h), P, 2), i === n ? { tone: "lit", lit: true, className: "accent" } : { tone: "hi", crease: "lo" }) + "</g>";
      }).join(""));
      set("sled", S(slab(box(x0 - 2 * SP - 9, -22, 2 * SP + 18, 11, 2), 4, 5, P, 3, .5), { tone: "mid" }) + D([0, 1, 2].map((q) => K.at([x0 - q * SP, -16.5, 9])), { size: .7 }) + [x0 - 2 * SP - 5, x0 + 1].map((x) => S(slab(box(x + (x > x0 ? 0 : 0), -19, 4, 4, .8), 9, 45, P, 2), { tone: "mid", crease: "none" })).join(""));
      set("cols", [...Array(11)].map((_, i) => {
        const m = i - 2, v = M.xAt(s.input, m), h = v * ux, on = m <= n && m > n - 3;
        const col = v ? S(cyl(X(m), XY, CW, 6, h, P, 26, .6), { tone: on ? "hi" : "mid", crease: "lo" }) + L([...Array(Math.max(0, Math.ceil(h / 5.4) - 1))].map((_, q) => k.sideArc(X(m), XY, CW, 6 + (q + 1) * 5.4, P, 16)).join(""), { tone: "faint" }) : "";
        return col;
      }).join(""));
      // three feelers rest on the columns under the window, bridge above them
      const ZB = 54; let o = "";
      for (const q of [2, 1, 0]) {
        const x = x0 - q * SP, m = n - q, v = M.xAt(s.input, m), settled = abs(nn - n) < .02, top = 6 + (settled ? v * ux : 34), w = s["b" + q];
        o += S(cyl(x, XY, 3.6, top, 1.6, P, 18), { tone: "mid" }) + S(cyl(x, XY, 1.5, top + 1.6, ZB - top - 1.6, P, 12), { tone: w ? "hi" : "lo", crease: "none" });
      }
      const br = box(x0 - 2 * SP - 9, -22, 2 * SP + 18, 44, 3);
      o += S(slab(br, ZB, 5, P, 4, .7), { tone: "hi", crease: "lo" }) + L(k.planOutline(k.insetPlan(br, 2.4), ZB + 5, P, 4), { tone: "faint" });
      for (const q of [2, 1, 0]) {                                               // weight stack on each feeler: height follows |b|
        const x = x0 - q * SP, w = s["b" + q] / 6, h = 1 + abs(w) * 12;
        o += S(cyl(x, XY, 6.6, ZB + 5, 1.2, P, 24), { tone: "mid" }) + (w ? S(cyl(x, XY, 5, ZB + 6.2, h, P, 22, .5), { tone: "mid" }) + (w < 0 ? L(k.lineOnTop([x - 3, XY], [x + 3, XY], ZB + 6.2 + h, P), { tone: "hi", free: true }) : L(k.lineOnTop([x - 3, XY], [x + 3, XY], ZB + 6.2 + h, P) + k.lineOnTop([x, XY - 3], [x, XY + 3], ZB + 6.2 + h, P), { tone: "hi", free: true })) : "");
      }
      set("bridge", o); set("knobs", deck.live(frac));
    } };
  }

  // ---------------------------------------------------------------- Ch 6: folding rule
  function ruleFig(label) {
    const H = 440, PL = box(-118, -118, 268, 236, 9), P = fit([...k.boxCorners(PL, -15, 0), [0, -100, 40]], H, 46, 42), K = kitFor(P), RR = 88, TOP = 12;
    const deck = K.deck(box(108, -104, 34, 146, 4), [[125, -80], [125, -31], [125, 18]]);
    const col = box(112, 62, 26, 44, 3);
    let st = K.plate(PL) + K.label(-112, -112, 32, 15) + K.ruler(-110, 106, 190, "x");
    st += [45, 135, 225, 315].map((a) => [98 * cos(a * R), 98 * sin(a * R)]).sort((a, b) => K.near(a, b)).map(([x, y]) => S(cyl(x, y, 9, 0, 5, P, 26, .5), { tone: "mid" }) + D([K.at([x, y, 5])], { size: .7 })).join("");
    st += S(cyl(0, 0, 99, 2, 3, P, 90), { tone: "lo" }) + S(cyl(0, 0, 96, 5, 7, P, 96, 1), { tone: "mid", inner: L(k.sideArc(0, 0, 96, 8, P, 60), { tone: "faint" }) });
    const t = k.radialTicks(0, 0, 95, 72, 9, TOP, [2.6, 4.2], P);
    st += L(k.ring(0, 0, 95, TOP, P, 96) + [.25, .5, .75, 1].map((r) => k.ring(0, 0, RR * r, TOP, P, 80)).join(""), { tone: "faint" }) + L(t.minor, { tone: "lo" }) + L(t.major, { tone: "mid" }) + L(k.lineOnTop([-RR, 0], [RR, 0], TOP, P) + k.lineOnTop([0, -RR], [0, RR], TOP, P), { tone: "faint" });
    st += deck.still + S(slab(col, 0, 3, P, 4, .5), { tone: "mid" }) + K.screws(k.corners(col, 4.5), 3, 1.2);
    const svg = wrapSvg(H, label, st, ["rule", "knobs", "level", "zoom"]);
    return { svg, draw(set, s, _, frac) {
      const v = M.resp(s), J = v.joints.map(([re, im]) => [re * RR, -im * RR]), lift = min(1.6, 11 / s.L), hw = max(2.6, min(4.4, 34 / s.L)), th = lift * .92;
      const o = [S(cyl(0, 0, 6.5, TOP, 1.6, P, 26), { tone: "mid" })];
      for (let i = 0; i < s.L; i++) { const z = TOP + 1.6 + i * lift; o.push(K.bar(J[i], J[i + 1], hw, z, th, { tone: i % 2 ? "mid" : "hi", crease: "none" }), S(cyl(J[i][0], J[i][1], hw * .45, z, th + .5, P, 12), { tone: "mid", crease: "none" })); }
      const zt = TOP + 1.6 + s.L * lift, e = J[s.L];
      o.push(S(cyl(0, 0, 2.2, TOP + 1.6, zt - TOP - 1, P, 14), { tone: "mid", crease: "none" }));
      if (v.mag > .004) o.push(K.bar([0, 0], e, 1.4, zt + .6, 1.6, { tone: "lit", lit: true, className: "accent" }));
      o.push(S(cyl(e[0], e[1], 3.6, zt - lift, 7, P, 20, .5), { tone: "lit", lit: true, className: "accent" }));
      set("rule", o.join("")); set("knobs", deck.live(frac));
      // inset: the same joints from above, scaled to fit
      const mx = max(...v.joints.map(([a, b]) => hypot(a, b)), 1e-6), Q = v.joints.map(([a, b]) => `${(70 + a / mx * 52).toFixed(1)} ${(70 - b / mx * 52).toFixed(1)}`);
      set("zoom", `<circle class="lens" cx="70" cy="70" r="62"/><path class="links" d="M${Q.join("L")}"/>${Q.map((q) => `<circle class="joint" cx="${q.split(" ")[0]}" cy="${q.split(" ")[1]}" r="2.4"/>`).join("")}<path class="rod" d="M${Q[0]}L${Q[s.L]}"/><circle class="tip" cx="${Q[s.L].split(" ")[0]}" cy="${Q[s.L].split(" ")[1]}" r="4"/>`);
      // level tube: float height is |H|
      const x = 125, y = 84, h = v.mag * 60;
      set("level", S(slab(box(x + 7, y - 4, 3, 8, .6), 3, 66, P, 2), { tone: "mid" }) + S(cyl(x, y, 7, 3, 2.4, P, 26), { tone: "mid" }) + (h > .3 ? S(cyl(x, y, 5, 5.4, h, P, 24), { tone: "lit", lit: true, className: "accent" }) : "") + `<g class="glass">${S(cyl(x, y, 5.8, 5.4, 61, P, 26), { tone: "mid", crease: "none" })}</g>` + L([0, 15, 30, 45, 60].map((z) => k.sideArc(x, y, 5.8, 5.4 + z, P, 16)).join(""), { tone: "lo" }) + S(cyl(x, y, 7, 66.4, 3, P, 26, .5), { tone: "mid" }));
    } };
  }
  // A thin upright plate whose top edge follows a profile [[x, z], ...] at depth y..y+t
  const cutout = (K, P, pts, z0, y, t, style = {}) => {
    const { sinA, cosA, sinE, cosE } = k.cameraOf(P), at = (x, z, back) => k.iso([x, back ? y : y + t, z], P), n = pts.length, a = pts[0], b = pts[n - 1];
    const front = [at(a[0], z0), ...pts.map(([x, z]) => at(x, z)), at(b[0], z0)], strips = [];
    for (let i = 0; i + 1 < n; i++) { const [p, q] = [pts[i], pts[i + 1]]; if (-(q[1] - p[1]) * cosA * cosE + (q[0] - p[0]) * sinE > 0) strips.push(k.pathOf([at(...p), at(...q), at(...q, 1), at(...p, 1)], true)); }
    const side = b[1] > z0 + .01 ? k.pathOf([at(b[0], z0), at(...b), at(...b, 1), at(b[0], z0, 1)], true) : "";
    const cls = style.className || "";
    return `<g class="iso-solid ${cls}">${strips.map((d) => `<path class="iso-top strip" d="${d}"/>`).join("")}${side ? `<path class="iso-shade strip" data-shade="0" d="${side}"/>` : ""}<path class="iso-shade" data-shade="2" d="${k.pathOf(front, true)}"/><path class="iso-line iso-edge" data-tone="mid" d="${k.pathOf(front, true)}"/><path class="iso-line profile" data-tone="${style.tone || "hi"}" data-free d="${k.pathOf(pts.map(([x, z]) => at(x, z)))}"/></g>`;
  };

  // ---------------------------------------------------------------- Ch 7: pin gauge cut by a window, response profile behind
  function lpfFig(label) {
    const H = 440, PL = box(-128, -92, 258, 176, 9), P = fit([...k.boxCorners(PL, -15, 0), ...k.boxCorners(box(-118, -84, 236, 14), 0, 112)], H, 68, 29), K = kitFor(P);
    const X = (w) => -108 + 216 * w, ZR = 34, U = 70, YB = -72, ZP = 27;
    const deck = K.deck(box(-118, 48, 110, 30, 4), [[-92, 63], [-42, 63]]);
    let st = K.plate(PL) + S(slab(box(-118, -84, 236, 34, 3), 0, 26, P, 4, .8), { tone: "mid", inner: L(k.sideSeam(box(-118, -84, 236, 34, 3), 5, P, 4) + k.sideSeam(box(-118, -84, 236, 34, 3), 21, P, 4), { tone: "faint" }) });
    st += D([-112, 112].map((x) => K.at([x, -54, 26])), { size: .7 });
    const rail = S(slab(box(-112, -62, 224, 5, 1.2), 26, 3, P, 3, .4), { tone: "mid" });
    const ticks = L(k.lineOnTop([-108, -56.8], [108, -56.8], 26, P), { tone: "lo" }) + L([...Array(11)].map((_, i) => k.lineOnTop([X(i / 10), -56.8], [X(i / 10), -56.8 + (i % 5 ? 2.4 : 4)], 26, P)).join(""), { tone: "mid" });
    st += K.label(20, 52, 70, 22) + deck.still;
    const ends = [-116, 106].map((x) => S(slab(box(x, -6, 10, 26, 2), 0, 25, P, 3, .5), { tone: "mid" }) + D([K.at([x + 5, 2, 25]), K.at([x + 5, 13, 25])], { size: .6 }));
    const svg = wrapSvg(H, label, st, ["resp", "gates", "pins", "knobs"]);
    return { svg, draw(set, s, _, frac) {
      const v = M.lpf(s), A = M.lpfAmp(s), pts = [];
      for (let i = 0; i <= 216; i++) pts.push([X(i / 216), ZR + abs(A(i / 216)) * U]);
      const ideal = [[X(0), ZR + U], [X(s.wc), ZR + U], [X(s.wc), ZR]].map(([x, z]) => K.at([x, YB + 3, z]));
      set("resp", cutout(K, P, pts, 26, YB, 3, { tone: "lit" }) + `<path class="idealline" d="${k.pathOf(ideal)}"/>` + rail + ticks);
      const gate = (w) => w === null ? "" : S(slab(box(X(w) - 3.4, -64, 6.8, 9, 1.4), 28, 5, P, 3, .4), { tone: "mid" }) + S(slab(box(X(w) - 1.1, -61, 2.2, 3, .5), 33, U + 10, P, 2), { tone: "lit", lit: true, className: "accent" });
      set("gates", gate(v.wp) + gate(v.ws));
      const sp = min(7.6, 206 / s.M), hw = sp * .33, px = (n) => (n - s.M / 2) * sp, uz = 38 / v.mid, arch = [];
      for (let i = 0; i <= 60; i++) arch.push([px(s.M * i / 60), ZP + 38 * M.winAt(s.win, s.M * i / 60, s.M)]);
      const e = sp * .5; arch.unshift([px(0) - e, arch[0][1]]); arch.push([px(s.M) + e, arch[arch.length - 1][1]]);
      const beam = (y) => S(slab(box(-108, y, 216, 2.4, .6), ZP - 3, 3, P, 2), { tone: "mid" });
      set("pins", ends[0] + `<g class="clear">${cutout(K, P, arch, ZP, -3, 1.4)}</g>` + beam(-1) + v.h.map((h, n) => { const z = h * uz, b = box(px(n) - hw, 3, 2 * hw, 5, min(.8, hw * .8)); return abs(z) < .15 ? "" : S(slab(b, min(ZP, ZP + z), abs(z), P, 2), { tone: "hi", crease: hw > 1.2 ? "lo" : "none" }); }).join("") + beam(11) + ends[1]);
      set("knobs", deck.live(frac));
    } };
  }

  // ---------------------------------------------------------------- Ch 8: reed frequency meter
  function dftFig(label) {
    const H = 440, PL = box(-128, -92, 258, 176, 9), P = fit([...k.boxCorners(PL, -15, 0), ...k.boxCorners(box(-118, -84, 236, 14), 0, 84)], H, 67, 29), K = kitFor(P);
    const N = 61, F0 = .1, F1 = .34, fr = (i) => F0 + (F1 - F0) * i / (N - 1), X = (w) => -105 + 210 * (w - F0) / (F1 - F0), U = 58, ZB = 18;
    const deck = K.deck(box(-118, 48, 150, 30, 4), [[-94, 63], [-43, 63], [8, 63]]), strip = box(-113, 6, 226, 26, 2);
    let st = K.plate(PL) + S(slab(box(-118, -80, 236, 36, 3), 0, 6, P, 4, .8), { tone: "lo" }) + S(slab(box(-114, -72, 228, 18, 2.5), 6, ZB - 6, P, 4, .8), { tone: "mid", inner: L(k.sideSeam(box(-114, -72, 228, 18, 2.5), 10, P, 4), { tone: "faint" }) });
    st += L([...Array(7)].map((_, i) => k.segment([X(.1 + i * .04), -54, ZB], [X(.1 + i * .04), -54, ZB - 4], P)).join(""), { tone: "mid" }) + D([-110, 110].flatMap((x) => [K.at([x, -58, ZB]), K.at([x, -48, 6])]), { size: .7 });
    st += S(slab(strip, 0, 3, P, 3, .5), { tone: "mid" }) + D([...Array(38)].flatMap((_, i) => [8.4, 29.6].map((y) => K.at([-111 + i * 6, y, 3]))), { size: .7, tone: "lo" });
    st += [-122, 114].map((x) => S(cyl(x + 4, 19, 5.5, 0, 12, P, 24, .6), { tone: "mid" }) + L(k.knurl(x + 4, 19, 5.5, 5, 12, 26, P, 0) + k.sideArc(x + 4, 19, 5.5, 5, P), { tone: "lo" })).join("");
    st += K.label(50, 52, 62, 22) + deck.still;
    const svg = wrapSvg(H, label, st, ["reeds", "film", "knobs"]);
    return { svg, draw(set, s, _, frac) {
      const G = M.spec(s), v = M.dft(s), hs = Array.from({ length: N }, (_, i) => G(fr(i))), near = v.pk.map((q) => Math.round((q / 512 - F0) / (F1 - F0) * (N - 1)));
      const tones = [M.W1, M.W1 + s.gap].map((w) => S(cyl(X(w), -49, 2.3, 6, 7, P, 16, .4), { tone: "mid" }) + D([K.at([X(w), -49, 13])], { size: .9, tone: "hi" })).join("");
      set("reeds", hs.map((h, i) => { const on = near.includes(i), z = .8 + h * U, x = X(fr(i)); return S(slab(box(x - 1.15, -66, 2.3, 4, .5), ZB, z, P, 2), on ? { tone: "lit", lit: true, className: "accent" } : { tone: "mid", crease: "none" }) + S(slab(box(x - 1.5, -66.6, 3, 5.2, .6), ZB + z, 2.4, P, 2), on ? { tone: "lit", lit: true, className: "accent" } : { tone: "hi", crease: "none" }); }).join("") + tones);
      const px = (n) => (n - (s.L - 1) / 2) * .5, arch = [], wave = [];
      for (let i = 0; i <= 80; i++) arch.push([px((s.L - 1) * i / 80), 3.6 + 34 * M.hann(s.win, (s.L - 1) * i / 80, s.L)]);
      for (let m = -216; m <= 216; m += .5) wave.push([m * .5, 21 - 7 * M.toneAt({ ...s, L: 1 }, m) / (1 + s.A2)]);
      const inW = wave.filter(([x]) => abs(x) <= abs(px(0)));
      set("film", L(k.onTop(wave, 3, P), { tone: "lo", free: true }) + cutout(K, P, arch, 3, 10.4, 1.4) + L(k.onTop(inW, 3, P), { tone: "lit", className: "trace", free: true }));
      set("knobs", deck.live(frac));
    } };
  }

  // ---------------------------------------------------------------- Ch 9: fence of posts round the unit circle, zeros as movable stakes
  function zeroFig(label) {
    const H = 440, PL = box(-118, -118, 268, 236, 9), P = fit([...k.boxCorners(PL, -15, 0), [-60, -90, 64]], H, 46, 40), K = kitFor(P), RR = 72, TOP = 12, U = 14, N = 72;
    const deck = K.deck(box(108, -106, 34, 146, 4), [[125, -82], [125, -33], [125, 16]]), g = K.gauge(118, 78, 24, 11, 25, 5);
    let st = K.plate(PL) + K.label(-112, -112, 32, 15) + K.ruler(-110, 106, 190, "x");
    st += S(cyl(0, 0, 97, 0, 4, P, 90), { tone: "lo" }) + S(cyl(0, 0, 94, 4, 8, P, 96, 1), { tone: "mid", inner: L(k.sideArc(0, 0, 94, 8, P, 60), { tone: "faint" }) });
    const t = k.radialTicks(0, 0, 93, 72, 9, TOP, [2.6, 4.2], P);
    st += L(k.ring(0, 0, 93, TOP, P, 96) + k.ring(0, 0, RR / 2, TOP, P, 64), { tone: "faint" }) + L(k.ring(0, 0, RR, TOP, P, 90), { tone: "mid" }) + L(t.minor, { tone: "lo" }) + L(t.major, { tone: "mid" }) + L(k.lineOnTop([-93, 0], [93, 0], TOP, P) + k.lineOnTop([0, -93], [0, 93], TOP, P), { tone: "faint" });
    st += S(cyl(0, 0, 4.2, TOP, 1.6, P, 22, .4), { tone: "mid" }) + L(k.lineOnTop([-2, -2], [2, 2], TOP + 1.6, P) + k.lineOnTop([-2, 2], [2, -2], TOP + 1.6, P), { tone: "hi", free: true }) + deck.still + g.still;
    const svg = wrapSvg(H, label, st, ["body", "needle", "knobs"]);
    const pos = (deg, r = 1) => [RR * r * cos(deg * R), -RR * r * sin(deg * R)];
    return { svg, draw(set, s, _, frac) {
      const v = M.zeros(s), items = [];
      const post = (deg, lit) => { const p = pos(deg), h = .8 + M.zeros({ ...s, w: deg }).gain * U; items.push([p, S(cyl(p[0], p[1], lit ? 2.6 : 1.5, TOP, h, P, lit ? 16 : 8), lit ? { tone: "lit", lit: true, className: "accent" } : { tone: "mid", crease: "none" }) + (lit ? S(cyl(p[0], p[1], 3.8, TOP + h, 3, P, 18, .5), { tone: "lit", lit: true, className: "accent" }) : "")]); };
      const near = Math.round(s.w / 360 * N) % N; for (let i = 0; i < N; i++) if (i !== near) post(i / N * 360, false); post(s.w, true);
      const tone = pos(s.w), z = [s.th, -s.th].map((a) => pos(a, s.r)); let rods = "";
      for (const q of z) if (hypot(q[0] - tone[0], q[1] - tone[1]) > .5) rods += K.bar(tone, q, 1.2, TOP + .1, 1.4, { tone: "lit", lit: true, className: "accent" });
      for (const q of z) items.push([q, S(cyl(q[0], q[1], 5.6, TOP + 1.6, 3, P, 26, 1.8), { tone: "hi", crease: "hi" }) + `<path class="hole" d="${k.ring(q[0], q[1], 2.6, TOP + 4.6, P, 20)}"/>`]);
      items.sort((a, b) => K.near(a[0], b[0])); set("body", rods + items.map((q) => q[1]).join(""));
      set("needle", g.live(v.gain / 5)); set("knobs", deck.live(frac));
    } };
  }

  // ---------------------------------------------------------------- Ch 10: poles on a table drive a row of output bars
  function poleFig(label) {
    const H = 440, PL = box(-128, -94, 258, 182, 9), P = fit([...k.boxCorners(PL, -15, 0), ...k.boxCorners(box(-118, -86, 236, 10), 0, 130)], H, 66, 31), K = kitFor(P);
    const WALL = box(-118, -86, 236, 10, 2), YF = -76, Z0 = 66, U = 25, LIM = 2.35, X = (n) => -106 + n * 10.6, C = [-52, 18], RR = 44, TOP = 10;
    const deck = K.deck(box(28, 8, 92, 34, 4), [[50, 25], [98, 25]]);
    let st = K.plate(PL) + [-104, 92].map((x) => S(slab(box(x, -92, 12, 22, 2), 0, 5, P, 3, .4), { tone: "mid" }) + D([K.at([x + 6, -73, 5])], { size: .5 })).join("") + S(slab(WALL, 2, 126, P, 4, .8), { tone: "mid", inner: L(k.sideSeam(WALL, 122, P, 4), { tone: "faint" }) });
    st += L([-2, -1, 1, 2].map((q) => k.segment([-114, YF, Z0 + q * U], [114, YF, Z0 + q * U], P)).join("") + [-114, 114].map((x) => k.segment([x, YF, 2], [x, YF, 128], P)).join(""), { tone: "faint" }) + L(k.segment([-114, YF, Z0], [114, YF, Z0], P), { tone: "mid" }) + D([-110, 110].flatMap((x) => [8, 118].map((z) => K.at([x, YF, z]))), { size: .7 });
    const table = S(cyl(C[0], C[1], 60, 0, 3, P, 64), { tone: "lo" }) + S(cyl(C[0], C[1], 57, 3, TOP - 3, P, 72, .8), { tone: "mid", inner: L(k.sideArc(C[0], C[1], 57, 6, P, 48), { tone: "faint" }) });
    const t = k.radialTicks(C[0], C[1], 56, 72, 9, TOP, [2, 3.8], P);
    st += table + L(k.ring(C[0], C[1], 56, TOP, P, 72) + k.ring(C[0], C[1], RR / 2, TOP, P, 48), { tone: "faint" }) + L(k.ring(C[0], C[1], RR, TOP, P, 72), { tone: "hi" }) + L(t.minor, { tone: "lo" }) + L(t.major, { tone: "mid" }) + L(k.lineOnTop([C[0] - 56, C[1]], [C[0] + 56, C[1]], TOP, P) + k.lineOnTop([C[0], C[1] - 56], [C[0], C[1] + 56], TOP, P), { tone: "faint" });
    st += deck.still + K.label(32, 54, 60, 20);
    const svg = wrapSvg(H, label, st, ["bars", "pegs", "knobs"]);
    const pos = (r, deg) => [C[0] + RR * r * cos(deg * R), C[1] - RR * r * sin(deg * R)];
    return { svg, draw(set, s, c, frac) {
      const v = M.poles(s), n = Math.floor(c) % 21;
      set("bars", v.h.map((h, i) => {
        const q = max(-LIM, min(LIM, h)), over = abs(h) > LIM; if (abs(h) < .004) return D([K.at([X(i), YF + .2, Z0])], { size: 1.5, tone: i === n ? "hi" : "mid" });
        const hz = max(.6, abs(q) * U);
        return `<g class="${i > n ? "future" : ""}">` + S(slab(box(X(i) - 3.3, YF, 6.6, 4.4, .7), q > 0 ? Z0 : Z0 - hz, hz, P, 2), i === n ? { tone: "lit", lit: true, className: "accent" } : { tone: "hi", crease: "lo" }) + (over ? S(slab(box(X(i) - 4.2, YF, 8.4, 5.4, .7), q > 0 ? Z0 + hz : Z0 - hz - 2.6, 2.6, P, 2), { tone: "mid" }) : "") + "</g>";
      }).join(""));
      const tr = [], RM = 1.26; for (let i = 0; i <= n * 6; i++) { const rr = s.r ** (i / 6); if (rr <= RM) tr.push([...pos(rr, s.th * i / 6)]); }
      const now = s.r ** n, mark = pos(min(now, RM), s.th * n); let o = tr.length > 1 && s.r > 0 ? L(k.onTop(tr, TOP, P), { tone: "lit", className: "trace", free: true }) : "";
      const pins = [...new Set([s.th, -s.th])].map((a) => { const [x, y] = pos(s.r, a), z = TOP + 3.2; return [[x, y], S(cyl(x, y, 4.8, TOP, 3.2, P, 22, .5), { tone: "hi", crease: "lo" }) + L(k.lineOnTop([x - 2.4, y - 2.4], [x + 2.4, y + 2.4], z, P) + k.lineOnTop([x - 2.4, y + 2.4], [x + 2.4, y - 2.4], z, P), { tone: "hi", className: "cross", free: true })]; });
      pins.push([mark, now < .012 ? "" : S(cyl(mark[0], mark[1], 2.3, TOP, 9, P, 18), { tone: "lit", lit: true, className: "accent" }) + S(cyl(mark[0], mark[1], 3.4, TOP + 9, 2.6, P, 18, .5), { tone: "lit", lit: true, className: "accent" })]);
      set("pegs", o + pins.sort((a, b) => K.near(a[0], b[0])).map((q) => q[1]).join("")); set("knobs", deck.live(frac));
    } };
  }
  return { phasorFig, beatFig, strobeFig, firFig, ruleFig, lpfFig, dftFig, zeroFig, poleFig, setter };
})();
