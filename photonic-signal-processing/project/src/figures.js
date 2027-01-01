// All drawing. The rest of the lesson only calls FIG.draw(id, inputs, outputs, opts) and FIG.gauge/scope never leak out.
// opts.unit = drawing units per screen pixel, so number pins stay readable on a phone.
const FIG = (() => {
  const W = 640, Z = 10, AZ = 62, EL = 38;
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, Number.isFinite(v) ? v : a));
  const level = (p) => clamp((10 * Math.log10(Math.max(p, 1e-9)) + 26) / 30); // light power to brightness, 30 dB range
  const plan = (x, y, w, d, r = 2) => ({ x: x - w / 2, y: y - d / 2, w, d, r });

  function stage(bw, bd, H = 372, head = 30) {
    const P = K.fitProjection(K.boxCorners(plan(bw / 2, bd / 2, bw + 8, bd + 8), -8, Z + 12), W, H, { pad: 14, headroom: head, azimuth: AZ, elevation: EL });
    const floor = [], mods = [], pins = [], base = [];
    const S = (pl, z, h, o = {}, bevel = 0) => K.solidSvg(K.slabOf(pl, z, h, P, 5, bevel), o);
    const C = (x, y, r, z, h, o = {}, bevel = 0) => K.solidSvg(K.cylinder(x, y, r, z, h, P, 28, bevel), o);
    const line = (d, tone = "lo") => K.lineSvg(d, { tone });
    const L = (a, b, z, tone) => line(K.lineOnTop(a, b, z, P), tone);
    const dots = (pts, z, tone = "mid", size = 0.9) => K.dotsSvg(pts.map(([x, y]) => K.iso([x, y, z], P)), { size, tone });
    const put = (x, y, z, svg) => mods.push([K.depthOf([x, y, 0], P), svg]);
    const pin = (n, x, y, z) => pins.push([n, K.iso([x, y, z], P)]);

    // the bench: feet, plate, groove, corner screws, ruler and name plate
    const bp = plan(bw / 2, bd / 2, bw, bd, 8);
    for (const [x, y] of K.corners(bp, 14)) base.push(C(x, y, 8, -8, 8, { tone: "lo" }), line(K.sideArc(x, y, 8, -5, P), "faint"));
    base.push(`<path class="iso-halo" d="${K.haloOf(bp, -8, 2, P)}"/>`, S(bp, 0, Z, { tone: "mid" }, 1.2));
    base.push(line(K.planOutline(K.insetPlan(bp, 5), Z, P), "faint"));
    for (const [x, y] of K.corners(bp, 11)) base.push(line(K.ring(x, y, 2.6, Z, P), "lo"), dots([[x, y]], Z, "hi", 0.8));
    const t = K.topTicks(24, bw - 24, 5, 5, bd - 5, Z, [-3, -5.5], P); base.push(line(t.minor, "lo"), line(t.major, "mid"), line(K.lineOnTop([24, bd - 5], [bw - 24, bd - 5], Z, P), "mid"));

    // fibre: a rounded route on the plate, brighter and thicker core when it carries more light
    const round = (pts, r) => {
      const o = [pts[0]];
      for (let i = 1; i < pts.length - 1; i++) {
        const [a, b, c] = [pts[i - 1], pts[i], pts[i + 1]], la = Math.hypot(a[0] - b[0], a[1] - b[1]), lc = Math.hypot(c[0] - b[0], c[1] - b[1]), q = Math.min(r, la / 2, lc / 2);
        const s = [b[0] + ((a[0] - b[0]) * q) / la, b[1] + ((a[1] - b[1]) * q) / la], e = [b[0] + ((c[0] - b[0]) * q) / lc, b[1] + ((c[1] - b[1]) * q) / lc];
        for (let j = 0; j <= 6; j++) { const u = j / 6; o.push([(1 - u) ** 2 * s[0] + 2 * u * (1 - u) * b[0] + u * u * e[0], (1 - u) ** 2 * s[1] + 2 * u * (1 - u) * b[1] + u * u * e[1]]); }
      }
      o.push(pts[pts.length - 1]); return o;
    };
    const core = (d, p, w = 1) => { const v = level(p); return `<path class="fb fb-core" style="stroke-width:${(w * (1 + 2.4 * v)).toFixed(2)};stroke-opacity:${(v < 0.02 ? 0 : 0.18 + 0.82 * v).toFixed(2)}" d="${d}"/>${v > 0.05 ? `<path class="fb fb-flow" style="stroke-width:${(w * (0.6 + v)).toFixed(2)}" d="${d}"/>` : ""}`; };
    const fibre = (pts, p, r = 12, z = Z + 1.5) => { const d = K.onTop(round(pts, r), z, P); floor.push(`<path class="fb fb-edge" d="${d}"/><path class="fb fb-body" d="${d}"/>${core(d, p)}`); };
    const knob = (x, y, r, z, frac, h = 6) => {
      const a = (-135 + 270 * clamp(frac)) * Math.PI / 180, u = [Math.sin(a), -Math.cos(a)], tk = K.radialTicks(x, y, r + 5, 10, 5, z, [1.8, 3], P, -0.75 * Math.PI, 1.5 * Math.PI);
      return line(tk.minor, "lo") + line(tk.major, "mid") + C(x, y, r, z, h, { tone: "mid" }, 0.6) + line(K.knurl(x, y, r, z, z + h - 0.6, 26, P), "lo") + line(K.ring(x, y, r * 0.72, z + h, P), "faint") + `<path class="needle" d="${K.lineOnTop([x + u[0] * r * 0.15, y + u[1] * r * 0.15], [x + u[0] * r * 0.92, y + u[1] * r * 0.92], z + h, P)}"/>`;
    };
    const screws = (pl, z, i = 3) => dots(K.corners(pl, i), z, "hi", 0.8);
    const m = {
      source(x, y) {
        const b = plan(x, y, 34, 26, 3), z = Z + 3;
        put(x, y, 0, K.corners(b, 5).map(([a, c]) => C(a, c, 2.5, Z, 3, { tone: "lo" })).join("") + S(b, z, 17, { tone: "mid", inner: line(K.sideSeam(b, z + 5, P), "faint") }, 1) + line(K.planOutline(K.insetPlan(b, 3), z + 17, P), "faint") +
          [0, 1, 2, 3, 4].map((i) => L([x - 11 + i * 3, y - 8], [x - 11 + i * 3, y + 1], z + 17, "lo")).join("") + C(x + 7, y - 3, 3, z + 17, 2.5, { tone: "mid" }) + `<circle class="lamp-on" cx="${K.iso([x + 7, y - 3, z + 19.5], P)[0].toFixed(1)}" cy="${K.iso([x + 7, y - 3, z + 19.5], P)[1].toFixed(1)}" r="2.4"/>` + L([x - 11, y + 6], [x + 11, y + 6], z + 17, "lo") + screws(b, z + 17, 2.4));
        return m;
      },
      coupler(x, y, frac, w = 40, d = 34, dial = true) {
        const b = plan(x, y, w, d, 3), z = Z + 11, s = Math.min(10, d / 4), e = w / 2 - 4;
        put(x, y, 0, S(b, Z, 11, { tone: "hi", inner: line(K.sideSeam(b, Z + 3, P), "faint") }, 0.8) + line(K.planOutline(K.insetPlan(b, 2.6), z, P), "faint") + screws(b, z) +
          line(K.onTop([[x - e, y - s], [x - 6, y - 1.4], [x + 6, y - 1.4], [x + e, y - s]], z, P), "mid") + line(K.onTop([[x - e, y + s], [x - 6, y + 1.4], [x + 6, y + 1.4], [x + e, y + s]], z, P), "mid") + (dial ? knob(x, y, 7, z, frac) : ""));
        return m;
      },
      heater(x, y, phase, on = 1) {
        const b = plan(x, y, 34, 24, 2), z = Z + 7, zig = []; for (let i = 0; i <= 8; i++) zig.push([x - 13 + i * 3.25, y + (i % 2 ? 9 : 6.5)]);
        put(x, y, 0, S(b, Z, 7, { tone: "hi" }, 0.6) + screws(b, z, 2.2) + `<path class="heat" style="stroke-opacity:${(0.2 + 0.8 * clamp(on)).toFixed(2)}" d="${K.onTop(zig, z, P)}"/>` + line(K.radialTicks(x, y - 2, 9.6, 12, 3, z, [1.6, 2.6], P).major, "mid") +
          C(x, y - 2, 6, z, 5, { tone: "mid" }, 0.5) + line(K.knurl(x, y - 2, 6, z, z + 4.5, 20, P), "lo") + `<path class="needle" d="${K.lineOnTop([x, y - 2], [x + 5.4 * Math.sin(phase || 0), y - 2 - 5.4 * Math.cos(phase || 0)], z + 5, P)}"/>`);
        return m;
      },
      amp(x, y, g, w = 46, d = 28) { // g 0..1: fraction of the gain range
        const b = plan(x, y, w, d, 3), z = Z + 13, fins = [];
        for (let i = 0; i < 7; i++) fins.push(S(plan(x - w / 2 + 5 + i * 3.2, y, 1.4, d - 7, 0.4), z, 7, { tone: "lo" }));
        put(x, y, 0, S(b, Z, 13, { tone: "mid", inner: line(K.sideSeam(b, Z + 4, P), "faint") }, 1) + screws(b, z, 2.4) + fins.join("") + knob(x + w / 2 - 12, y, 7, z, g, 7));
        return m;
      },
      spool(x, y, r, h, p = 0.5, turns = 6) {
        const z = Z, rings = [], b = plan(x, y, r * 2 + 6, r * 2 + 6, 4);
        for (let i = 1; i < turns; i++) rings.push(K.sideArc(x, y, r * 0.86, z + 5 + (h * i) / turns, P));
        const w = rings.map((d) => line(d, "lo") + (level(p) > 0.05 ? `<path class="fb fb-core" style="stroke-width:1.1;stroke-opacity:${(0.15 + 0.7 * level(p)).toFixed(2)}" d="${d}"/>` : "")).join("");
        put(x, y, 0, S(b, z, 3, { tone: "lo" }, 0.5) + screws(b, z + 3, 2.4) + C(x, y, r, z + 3, 2, { tone: "mid" }) + C(x, y, r * 0.86, z + 5, h, { tone: "mid", inner: w }) + C(x, y, r, z + 5 + h, 2, { tone: "hi" }, 0.4) + line(K.ring(x, y, r * 0.72, z + 7 + h, P), "faint") +
          (r > 6 ? dots([0, 1, 2, 3, 4, 5].map((i) => [x + r * 0.56 * Math.cos(i * 1.047), y + r * 0.56 * Math.sin(i * 1.047)]), z + 7 + h, "hi", 0.8) : "") + C(x, y, Math.max(1.6, r * 0.26), z + 7 + h, 3, { tone: "mid" }));
        return m;
      },
      post(x, y, v, sign = 1, r = 5, tall = 40) { // a tap: height is its size, dark collar when the light is taken in antiphase
        const h = 2 + tall * clamp(Math.abs(v), 0, 1.4), z = Z + 4;
        put(x, y, 0, C(x, y, r + 2.4, Z, 4, { tone: "mid" }, 0.5) + C(x, y, r, z, h, { tone: "hi", lit: true, inner: [0.25, 0.5, 0.75].map((q) => line(K.sideArc(x, y, r, z + tall * q, P), h > tall * q ? "lo" : "none")).join("") }, 0.4) + `<path class="${sign < 0 ? "cap-neg" : "cap-pos"}" d="${K.ring(x, y, r * 0.7, z + h, P)}"/>`);
        return m;
      },
      bar(x, y, v, w = 1.6, tall = 40) {
        put(x, y, 0, S(plan(x, y, w, 5, 0.3), Z + 5, 1 + tall * clamp(Math.abs(v), 0, 1.3), { tone: "mid", lit: true }) + `<path class="${v < 0 ? "cap-neg" : "cap-pos"}" d="${K.planOutline(plan(x, y, w, 5, 0.3), Z + 6 + tall * clamp(Math.abs(v), 0, 1.3), P)}"/>`);
        return m;
      },
      box(x, y, w, d, h = 11, seams = 0) {
        const b = plan(x, y, w, d, 2.5), z = Z + h; let s = "";
        for (let i = 1; i <= seams; i++) { const yy = y - d / 2 + (d * i) / (seams + 1); s += L([x - w / 2 + 3, yy], [x + w / 2 - 3, yy], z, "lo"); }
        put(x, y, 0, S(b, Z, h, { tone: "hi", inner: line(K.sideSeam(b, Z + 3, P), "faint") }, 0.8) + line(K.planOutline(K.insetPlan(b, 2.2), z, P), "faint") + s + screws(b, z));
        return m;
      },
      gauge(x, y, v, r = 19) {
        const z = Z + 12, a = (-125 + 250 * clamp(v)) * Math.PI / 180, u = [Math.sin(a), -Math.cos(a)], tk = K.radialTicks(x, y, r * 0.84, 20, 5, z, [2, 3.6], P, -125 * Math.PI / 180, 250 * Math.PI / 180);
        put(x, y, 0, C(x, y, r + 3, Z, 3, { tone: "lo" }, 0.5) + C(x, y, r, Z + 3, 9, { tone: "hi", lit: true }, 0.8) + line(K.knurl(x, y, r, Z + 3, Z + 11, 44, P), "faint") + line(K.ring(x, y, r * 0.88, z, P), "lo") + line(tk.minor, "lo") + line(tk.major, "hi") +
          `<path class="needle needle-big" d="${K.lineOnTop([x - u[0] * r * 0.2, y - u[1] * r * 0.2], [x + u[0] * r * 0.76, y + u[1] * r * 0.76], z + 0.6, P)}"/>` + C(x, y, 2.4, z, 1.6, { tone: "hi" }));
        return m;
      },
      lamp(x, y, state) {
        const z = Z + 3; put(x, y, 0, C(x, y, 8, Z, 3, { tone: "mid" }, 0.5) + C(x, y, 2.6, z, 14, { tone: "mid" }) + C(x, y, 6, z + 14, 7, { tone: "hi", lit: true }, 1) + line(K.sideArc(x, y, 6, z + 17, P), "lo") + `<path class="state s${state}" d="${K.ring(x, y, 4.6, z + 21, P)}"/>`);
        return m;
      },
      /** An upright screen facing the reader. curves: [[ [u,v]... ], class], u and v in 0..1 */
      screen(x, y, w, h, curves) {
        const z = Z + 4, fy = y + 3, at = (u, v) => K.iso([x - w / 2 + 4 + u * (w - 8), fy, z + 5 + v * (h - 10)], P), pl = plan(x, y, w, 6, 1);
        const grid = [0.25, 0.5, 0.75].map((q) => line(K.pathOf([at(q, 0), at(q, 1)]), "faint") + line(K.pathOf([at(0, q), at(1, q)]), "faint")).join("");
        put(x, y, 0, S(plan(x - w / 3, y, 6, 16, 1.5), Z, 4, { tone: "lo" }) + S(plan(x + w / 3, y, 6, 16, 1.5), Z, 4, { tone: "lo" }) + S(pl, z, h, { tone: "hi" }) + `<path class="glass" d="${K.pathOf([at(0, 0), at(1, 0), at(1, 1), at(0, 1)], true)}"/>` + grid +
          curves.map(([pts, cls]) => `<path class="trace ${cls}" d="${K.pathOf(pts.map(([u, v]) => at(clamp(u), clamp(v))))}"/>`).join("") + dots([[x - w / 2 + 2, y], [x + w / 2 - 2, y]], z + h, "hi", 0.8));
        return m;
      },
      chipRing(x, y, r, p, w = 5, z = Z + 1.5) { const pts = K.circleRing(x, y, r, 48), d = K.onTop(pts, z, P, true); floor.push(`<path class="fb fb-edge" d="${d}"/><path class="fb fb-body" d="${d}"/>${core(d, p, w / 5)}`); return m; },
      plate(x, y, w, d) { const b = plan(x, y, w, d, 3); floor.push(S(b, Z, 3, { tone: "mid" }, 0.5) + line(K.planOutline(K.insetPlan(b, 3), Z + 3, P), "faint") + screws(b, Z + 3, 5)); return m; },
      ghost(x, y, r, z = Z + 3) { mods.push([1e6, `<path class="ghost" d="${K.ring(x, y, r, z, P)}"/>`]); return m; },
      fibre: (...a) => (fibre(...a), m), pin: (...a) => (pin(...a), m),
    };
    m.svg = (label, unit = 1) => {
      mods.sort((a, b) => a[0] - b[0]);
      const r = 8.6 * unit, tags = pins.map(([n, [x, y]]) => `<g class="pin"><path d="M${x.toFixed(1)} ${(y + r).toFixed(1)}v${(5 * unit).toFixed(1)}"/><circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${r.toFixed(1)}"/><text x="${x.toFixed(1)}" y="${(y + 4 * unit).toFixed(1)}" font-size="${(11.5 * unit).toFixed(1)}">${n}</text></g>`).join("");
      return K.figureSvg({ width: W, height: H, label, body: base.join("") + floor.join("") + mods.map((q) => q[1]).join("") + tags });
    };
    return m;
  }
  const norm = (pts, x0, x1, y0, y1) => pts.map(([x, y]) => [(x - x0) / (x1 - x0), (y - y0) / (y1 - y0)]);

  const scenes = {
    coupler(i, o) {
      const s = stage(320, 170);
      s.fibre([[45, 85], [80, 85]], 1).fibre([[110, 78], [130, 45], [200, 45], [222, 78]], o.arms[0]).fibre([[110, 92], [130, 125], [200, 125], [222, 92]], o.arms[1]).fibre([[245, 78], [262, 42], [290, 42]], o.p3).fibre([[245, 92], [262, 128], [290, 128]], o.p4);
      s.source(30, 85).coupler(98, 85, i.d).box(165, 45, 26, 12, 6, 0).heater(165, 125, i.phi, i.phi / Math.PI).coupler(234, 85, i.d).gauge(292, 42, o.p3).gauge(292, 128, o.p4);
      return s.pin(1, 30, 85, 48).pin(2, 98, 85, 46).pin(3, 165, 125, 40).pin(4, 234, 85, 46).pin(5, 292, 42, 42).pin(6, 292, 128, 42);
    },
    loop(i, o) {
      const s = stage(320, 170), r = clamp(o.h[3] / 2, 0, 3);
      s.fibre([[45, 118], [80, 118]], 1).fibre([[130, 112], [150, 112], [150, 42], [118, 42]], r).fibre([[90, 42], [62, 42], [62, 106], [80, 106]], r).fibre([[130, 124], [270, 124]], o.h[1]);
      s.source(30, 118).coupler(105, 115, i.k, 44, 36).spool(106, 42, 17, 16, r).amp(150, 72, i.G / 4, 30, 34).gauge(288, 124, o.h[1] / 1.2).lamp(292, 60, o.state);
      const top = Math.max(1, ...o.h); s.screen(218, 42, 84, 46, [[o.h.flatMap((v, n) => [[n / 15, 0], [n / 15, v / top], [n / 15, 0]]), "t1"]]);
      return s.pin(1, 30, 118, 48).pin(2, 105, 115, 46).pin(3, 150, 72, 48).pin(4, 106, 42, 58).pin(5, 218, 42, 74).pin(6, 292, 60, 50);
    },
    rfosp(i, o) {
      const s = stage(330, 175), c = clamp(o.pole / (1 - Math.min(o.pole, 0.98)), 0, 4), r = 11 + 9 * clamp(Math.log10(i.L / 20) / 1.7);
      s.fibre([[46, 125], [80, 125]], 1).fibre([[82, 108], [58, 100], [58, 45], [42, 45]], o.num2[0]).fibre([[120, 122], [225, 122]], c * 0.8).fibre([[242, 98], [242, 45], [180, 45]], c * 0.5).fibre([[150, 45], [104, 45], [104, 100]], c * 0.4).fibre([[262, 125], [300, 125]], clamp(o.dc7 / 40, 0, 1.5));
      s.source(30, 125).gauge(32, 45, clamp(o.num2[0] / 1)).coupler(104, 118, i.k1, 42, 36).amp(172, 122, i.gain / 12).coupler(242, 118, i.k2, 42, 36).spool(165, 45, r, 10 + r * 0.6, c * 0.5, 7).gauge(304, 125, clamp(o.contrast / 40)).lamp(302, 50, o.state).ghost(165, 45, 11 + 9 * clamp(Math.log10(100 / 20) / 1.7), 13);
      return s.pin(1, 30, 125, 48).pin(2, 104, 118, 46).pin(3, 172, 122, 52).pin(4, 242, 118, 46).pin(5, 165, 45, 58).pin(6, 32, 45, 42).pin(7, 304, 125, 42).pin(8, 302, 50, 50);
    },
    dcdr(i, o) {
      const s = stage(330, 185), a = clamp(o.loop1 * 1.4, 0, 1.5), b = clamp(o.loop2 * 1.4, 0, 1.5);
      s.fibre([[45, 130], [78, 130]], 1).fibre([[110, 88], [220, 88]], a).fibre([[110, 132], [220, 132]], b).fibre([[248, 95], [276, 95], [276, 36], [180, 36]], Math.max(a, b)).fibre([[150, 36], [62, 36], [62, 95], [82, 95]], Math.max(a, b)).fibre([[250, 132], [300, 132]], 0.6);
      s.source(30, 130).coupler(95, 110, i.k1, 34, 66).coupler(235, 110, i.k2, 34, 66).amp(165, 88, i.G1 / 6).spool(165, 132, 12, 11, b).spool(165, 36, 15, 14, Math.max(a, b), 7).gauge(303, 132, clamp((o.peak + 20) / 50)).lamp(306, 60, o.state);
      return s.pin(1, 30, 130, 48).pin(2, 95, 110, 46).pin(3, 165, 88, 50).pin(4, 165, 132, 50).pin(5, 165, 36, 58).pin(6, 235, 110, 46).pin(7, 303, 132, 42).pin(8, 306, 60, 50);
    },
    integrator(i, o) {
      const n = o.taps.length, D = 190, s = stage(340, D), y = (k) => D / 2 + (k - (n - 1) / 2) * 27, top = 1.5;
      s.fibre([[42, 95], [62, 95]], 1);
      o.taps.forEach((v, k) => s.fibre([[70, y(k)], [205, y(k)]], v / n));
      s.fibre([[212, 95], [300, 95]], 0.8).fibre([[262, 88], [296, 88], [296, 38], [280, 38]], i.a * 0.7).fibre([[240, 38], [212, 38], [212, 60]], i.a * 0.7);
      s.source(26, 95).box(70, 95, 18, n * 27 + 4, 10, n - 1).box(206, 95, 18, n * 27 + 4, 10, n - 1);
      o.taps.forEach((v, k) => { if (k) s.spool(112, y(k), 4 + k * 1.15, 6 + k * 1.4, v / n, 3 + k); s.post(162, y(k), v / top, 1, 5, 40); });
      s.coupler(256, 95, 0.5, 34, 28, false).amp(260, 38, i.a, 40, 26).gauge(308, 130, clamp(0.5 - o.last / 40), 17);
      return s.pin(1, 26, 95, 48).pin(2, 70, y(0), 38).pin(3, 112, y(n - 1), 48).pin(4, 162, y(0), 30 + 40 * clamp(o.taps[0] / top, 0, 1.4)).pin(5, 206, y(n - 1), 38).pin(6, 260, 38, 50).pin(7, 308, 130, 42);
    },
    differentiator(i, o) {
      const n = o.arms, D = 180, s = stage(340, D), y = (k) => D / 2 + (k - (n - 1) / 2) * 30;
      s.fibre([[42, 90], [62, 90]], 1); o.b.forEach((v, k) => s.fibre([[70, y(k)], [246, y(k)]], v * v)); s.fibre([[250, 90], [300, 90]], 0.5);
      s.source(26, 90).box(70, 90, 18, n * 30, 10, n - 1).box(246, 90, 18, n * 30, 10, n - 1);
      o.b.forEach((v, k) => { if (k) s.spool(108, y(k), 5 + k * 1.3, 6 + k * 1.6, v * v, 3 + k); s.post(150, y(k), v, v, 5, 36).heater(196, y(k), (v < 0 ? Math.PI : 0) + (k === 1 ? i.slip : 0), v < 0 ? 1 : 0.1); });
      s.amp(284, 90, o.GdB / 30, 36, 28).gauge(312, 140, clamp(o.worst / 60), 16).box(312, 90, 14, 14, 8);
      return s.pin(1, 26, 90, 48).pin(2, 70, y(0), 38).pin(3, 108, y(n - 1), 50).pin(4, 150, y(0), 30 + 36 * Math.abs(o.b[0])).pin(5, 196, y(1), 38).pin(6, 284, 90, 50).pin(7, 312, 140, 42);
    },
    ring(i, o) {
      const s = stage(320, 185), r = 12 + 26 * clamp((i.L - 200e-6) / 1800e-6), rb = 12 + 26 * clamp(800 / 1800), cy = 118 - r - 6;
      s.plate(160, 90, 176, 140);
      s.fibre([[45, 124], [82, 124], [238, 124], [280, 124]], 1, 6, 14.5).chipRing(160, cy, r, clamp(o.loopField ** 2 * 1.6), 6, 14.5);
      s.source(30, 124).coupler(160, 124, i.kappa, 40, 24).gauge(290, 124, clamp(o.delay / (12 * o.tau))).heater(218, 60, i.off + Math.PI / 2, clamp(Math.abs(i.off) / 3)).ghost(160, 118 - rb - 6, rb, 14.6);
      return s.pin(1, 30, 124, 48).pin(2, 160, 124, 46).pin(3, 160, cy - r, 34).pin(4, 218, 60, 40).pin(5, 290, 124, 42);
    },
    chebyshev(i, o) {
      const s = stage(330, 200), n = Math.min(20, o.rings), per = 5, rows = Math.ceil(n / per), x = (k) => { const c = k % per; return 85 + (Math.floor(k / per) % 2 ? per - 1 - c : c) * 40; }, y = (k) => 100 + (Math.floor(k / per) - (rows - 1) / 2) * 44;
      const route = [[32, y(0) + 11]]; for (let k = 0; k < n; k++) route.push([x(k), y(k) + 11]);
      const last = route[route.length - 1], odd = rows % 2 === 1, end = odd ? [[302, last[1]], [302, 110]] : [[last[0] - 26, last[1]], [last[0] - 26, last[1] + 22], [304, last[1] + 22], [304, 110]];
      s.fibre([...route, ...end].flatMap((p, q, all) => { const z = all[q + 1]; return z && q && z[1] !== p[1] && z[0] === p[0] && q < n ? [p, [p[0] + (p[0] > 160 ? 22 : -22), p[1]], [p[0] + (p[0] > 160 ? 22 : -22), z[1]]] : [p]; }), 0.7, 8);
      for (let k = 0; k < n; k++) s.spool(x(k), y(k) - 4, 10, 7, 0.4, 4);
      s.source(28, y(0) + 11).gauge(304, 100, clamp((o.atStop + 70) / 70));
      return s.pin(1, 28, y(0) + 11, 48).pin(2, x(0), y(0) - 4, 48).pin(3, x(n - 1), y(n - 1) - 4, 48).pin(4, 304, 100, 42);
    },
    butterworth(i, o) {
      const s = stage(350, 180), a = o.ok ? o.a : 0;
      s.fibre([[45, 128], [330, 128]], 0.8);
      for (const x of [88, 150]) s.fibre([[x - 12, 122], [x - 22, 100], [x - 22, 52], [x + 22, 52], [x + 22, 100], [x + 12, 122]], clamp(o.r * o.r), 16);
      for (const x of [213, 272]) s.fibre([[x - 18, 122], [x - 14, 74], [x + 14, 74], [x + 18, 122]], 0.5, 12);
      s.source(28, 128);
      [[88, o.phi1], [150, o.phi2]].forEach(([x, f]) => s.coupler(x, 124, a, 42, 30).heater(x, 52, f, clamp((f || 0) / TAU2)));
      for (const x of [213, 272]) s.coupler(x, 124, o.g, 42, 30).heater(x, 76, o.Psi, clamp(o.Psi / TAU2));
      s.gauge(324, 128, clamp((o.peak + 30) / 30), 17).lamp(322, 60, o.ok ? 0 : 2);
      return s.pin(1, 28, 128, 48).pin(2, 88, 124, 46).pin(3, 88, 52, 40).pin(4, 150, 52, 40).pin(5, 213, 124, 46).pin(6, 272, 76, 40).pin(7, 324, 128, 42).pin(8, 322, 60, 50);
    },
    dispersion(i, o) {
      const s = stage(350, 185), N = i.N, x0 = 158, x1 = 286, k = clamp(i.L / 250), big = Math.max(...o.taps.map(Math.abs)), span = o.input[o.input.length - 1][0];
      const tr = (p) => norm(p, -span, span, -0.03, 1.12);
      s.fibre([[45, 125], [75, 125]], 1).fibre([[110, 125], [320, 125]], 0.7);
      s.source(28, 125).spool(100, 128, 15 + 13 * k, 10 + 26 * k, 0.5, 5 + Math.round(8 * k)).ghost(100, 128, 15 + 13 * 0.4, 13.2);
      for (let q = 0; q < N; q++) s.bar(x0 + ((x1 - x0) * q) / (N - 1), 125, o.taps[q] / big, Math.min(5, (x1 - x0) / N * 0.62), 34);
      s.box((x0 + x1) / 2, 145, x1 - x0 + 14, 9, 5).gauge(326, 125, clamp((o.repaired / i.tm - 0.5) / 1.5), 16);
      s.screen(52, 32, 76, 48, [[tr(o.input), "t1"]]).screen(175, 32, 76, 48, [[tr(o.input), "t0"], [tr(o.blurred), "t2"]]).screen(296, 32, 76, 48, [[tr(o.input), "t0"], [tr(o.fixed), "t3"]]);
      return s.pin(1, 28, 125, 48).pin(2, 100, 128, 34 + 26 * k + 14).pin(3, x0, 125, 32 + 34 * Math.abs(o.taps[0]) / big).pin(4, 326, 125, 42).pin(5, 52, 32, 76).pin(6, 175, 32, 76).pin(7, 296, 32, 76);
    },
  };
  const TAU2 = 2 * Math.PI;
  return { draw: (id, i, o, { unit = 1, label = "" } = {}) => scenes[id](i, o).svg(label, unit) };
})();
