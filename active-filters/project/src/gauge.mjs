// The limit gauge: a frame of wires with one bead per frequency. A bead's height is the filter's
// output at that frequency. Red zones on the board behind mark where the specification forbids a bead.
// In front: a rack with one card per filter section, and a plate with pole pegs or the written specification.
export function makeGauge(k, G) {
  const W = 720, HT = 500, N = 45;
  const BASE = { x: -148, y: -62, w: 296, d: 168, r: 8 }, BACK = { x: -136, y: -46, w: 272, d: 6, r: 1.5 }, YB = -40, YW = -37, Z0 = 16, Z1 = 106;
  const P = k.fitProjection([...k.boxCorners(BASE, -14, 0), [-140, -46, 122], [140, -46, 122]], W, HT, { pad: 14, azimuth: 63, elevation: 38 });
  const S = k.solidSvg, L = k.lineSvg, D = k.dotsSvg, at = (p) => k.iso(p, P), f1 = (n) => n.toFixed(1);
  const poly = (pts) => pts.map((p, i) => { const [x, y] = at(p); return (i ? "L" : "M") + f1(x) + " " + f1(y); }).join("");
  const byDepth = (a) => [...a].sort((p, q) => k.depthOf([p[0], p[1], 0], P) - k.depthOf([q[0], q[1], 0], P));
  const tint = (cls, s) => `<g class="${cls}">${s}</g>`;
  const wallText = (x, y, z, t, size, anchor = "middle") => k.faceTextSvg(k.sideMatrix([x, y], z, P, "left"), t, { size, tone: "hi", anchor });
  const topText = (x, y, z, t, size, anchor = "middle") => k.faceTextSvg(k.topMatrix([x, y], z, P, "x"), t, { size, tone: "hi", anchor });
  const X = (u) => -130 + 260 * u, Zv = (v) => Z0 + (Z1 - Z0) * Math.max(0, Math.min(1, v));

  function rear() {
    let s = `<path class="iso-halo" d="${k.haloOf(BASE, -14, 12, P)}"/>`;
    for (const [x, y] of byDepth(k.corners(BASE, 20))) s += S(k.cylinder(x, y, 8, -16, 5, P, 28), { tone: "lo" });
    s += tint("bench-base", S(k.slabOf(BASE, -11, 11, P, 8, 1.4), { tone: "mid", inner: L(k.sideSeam(BASE, -6, P, 8), { tone: "faint" }) }) + L(k.planOutline(k.insetPlan(BASE, 5), 0, P), { tone: "lo" }));
    s += L(k.corners(BASE, 11).map(([x, y]) => k.ring(x, y, 2.4, 0, P, 16)).join(""), { tone: "lo" }) + D(k.corners(BASE, 11).map(([x, y]) => at([x, y, 0])), { size: .7 });
    s += tint("pcb", S(k.slabOf(BACK, 0, 114, P, 4, .8), { tone: "mid" }));
    s += tint("silk", D([[-132, 8], [132, 8], [-132, 110], [132, 110]].map(([x, z]) => at([x, YB, z])), { size: 1.2, tone: "hi" }));
    return s;
  }
  const zone = (z) => { const a = X(z.x0), b = X(z.x1), lo = Zv(z.y0), hi = Zv(z.y1); return Math.abs(b - a) < .5 || hi - lo < .3 ? "" : `<path class="keep" d="${poly([[a, YB, lo], [b, YB, lo], [b, YB, hi], [a, YB, hi]])}Z"/>` + (b - a > 46 && hi - lo > 14 ? tint("silk", wallText((a + b) / 2, YB, (lo + hi) / 2 - 2, z.text, 7)) : ""); };
  const bead = (x, y, z, cls, r = 4.6) => { const [a, b] = at([x, y, z]); return `<circle class="bead ${cls}" cx="${f1(a)}" cy="${f1(b)}" r="${r}"/><circle class="shine" cx="${f1(a - r * .3)}" cy="${f1(b - r * .36)}" r="${f1(r * .3)}"/>`; };
  function rail(y, ticks) {
    const pl = { x: -140, y: YB, w: 280, d: 8, r: 1.4 };
    let s = S(k.slabOf(pl, 0, 9, P, 4, .6), { tone: "mid" }), d = "";
    for (const t of ticks) d += poly([[X(t.u), YB + 8, 9], [X(t.u), YB + 8, t.text ? 5.5 : 7]]);
    return s + L(d, { tone: "hi" }) + ticks.filter((t) => t.text && t.u > .03 && t.u < .985).map((t) => wallText(X(t.u), YB + 8, 1, t.text, 5)).join("");
  }
  const rods = (y) => { let d = ""; for (let i = 0; i < N; i++) { const x = X(i / (N - 1)); d += poly([[x, y, 9], [x, y, 113]]); } return `<path class="wire" d="${d}"/>`; };
  function topRail(y) { return S(k.slabOf({ x: -140, y: YB, w: 280, d: 6, r: 1.2 }, 113, 4, P, 4, .6), { tone: "mid" }) + D([-136, 136].map((x) => at([x, y, 117])), { size: .7 }); }
  const post = (x, y) => S(k.cylinder(x, y, 2.4, 0, 113, P, 20), { tone: "mid" });
  const chipOn = (x, y, z, w = 9) => tint("chip", S(k.slabOf({ x, y, w: 1.6, d: w, r: .3 }, z, w * .8, P, 3, .2), { tone: "mid" }));
  // one tall card per second-order section, one short card for a single pole
  function rack(n, label) {
    const tray = { x: -138, y: 12, w: 166, d: 62, r: 3 }, pairs = Math.floor(n / 2), single = n % 2, total = pairs + single, gap = Math.min(17, 150 / Math.max(total, 1));
    let s = `<path class="iso-halo" d="${k.haloOf(tray, 0, 5, P)}"/>` + S(k.slabOf(tray, 0, 7, P, 5, .8), { tone: "mid", inner: L(k.sideSeam(tray, 1.6, P, 5), { tone: "faint" }) }) + L(k.planOutline({ x: -133, y: 17, w: 156, d: 52, r: 2 }, 7, P), { tone: "lo" });
    for (let i = 0; i < total; i++) {
      const x = -128 + i * gap, one = single && i === total - 1, h = one ? 17 : 34, c = { x, y: 21, w: 2.4, d: 44, r: .6 };
      s += S(k.slabOf({ x: x - 1, y: 19, w: 4.4, d: 48, r: .8 }, 7, 2.4, P, 3), { tone: "lo" }) + tint("pcb card", S(k.slabOf(c, 9, h, P, 3, .3), { tone: "mid" }));
      if (gap > 6) { s += chipOn(x + 2.4, 48, one ? 13 : 24); if (!one) s += chipOn(x + 2.4, 28, 24, 7); s += tint("silk", D([25, 31, 37, 43, 49, 55, 61].map((y) => at([x + 2.4, y, 11.5])), { size: 1, tone: "hi" })); }
    }
    return s + wallText(-55, 74, 1.4, label, 6.2);
  }
  function plate(spec) {
    const pl = { x: 40, y: 8, w: 98, d: 84, r: 4 };
    let s = `<path class="iso-halo" d="${k.haloOf(pl, 0, 5, P)}"/>` + tint("pcb", S(k.slabOf(pl, 0, 5, P, 5, .6), { tone: "mid" }) + L(k.planOutline(k.insetPlan(pl, 3), 5, P), { tone: "lo" })) + tint("silk", D(k.corners(pl, 6).map(([x, y]) => at([x, y, 5])), { size: 1, tone: "hi" }));
    if (!spec.poles) return s + tint("silk", spec.sheet.map((t, i) => topText(47, 25 + i * 13.5, 5, t, i ? 6.6 : 7.4, "start")).join(""));
    const ox = 108, oy = 50, sc = 28, m = ([re, im]) => [ox + re * sc, oy - im * sc, 5], [a, b] = spec.curve, el = [];
    for (let i = 0; i <= 40; i++) { const t = Math.PI / 2 + (Math.PI * i) / 40; el.push(m([a * Math.cos(t), b * Math.sin(t)])); }
    s += tint("silk", L(poly([m([-1.9, 0]), m([.7, 0])]) + poly([m([0, -1.3]), m([0, 1.3])]), { tone: "lo", className: "axis" })) + `<path class="copper" d="${poly(el)}"/>`;
    s += tint("silk", topText(52, 87, 5, spec.poleText, 6.2, "start"));
    return s + byDepth(spec.poles.map((q) => m(q))).map(([x, y]) => S(k.cylinder(x, y, 1.1, 5, 6, P, 12), { tone: "mid" }) + bead(x, y, 13, "", 5)).join("");
  }
  // spec: { beads: [{v, bad, mark}], behind: [v] | null, zones, ticks, n, rackText, poles | sheet }
  function board(spec) {
    let s = spec.zones.map(zone).join("");
    if (spec.behind) s += `<path class="wire" d="${poly([[X(0), YB, Zv(.5)], [X(1), YB, Zv(.5)]])}" opacity=".5"/>`;
    s += [-138, 138].map((x) => post(x, YW)).join("") + rail(YW, spec.ticks) + rods(YW);
    if (spec.behind) s += spec.behind.map((v, i) => bead(X(i / (N - 1)), YW, Zv(v), "in", 3.8)).join("");
    s += spec.beads.map((b, i) => bead(X(i / (N - 1)), YW, Zv(b.v), b.bad ? "bad" : "")).join("");
    if (spec.mark) s += bead(X(spec.mark.u), YW, Zv(spec.mark.v), "mark", 6.4);
    return s + topRail(YW) + rack(spec.n, spec.rackText) + plate(spec);
  }
  return { W, HT, N, rear, board };
}
