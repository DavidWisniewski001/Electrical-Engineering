// Geometry of the two isometric figures. Fig A: crank recorder. Fig B: spring and damper bench.
import * as k from "./kit/iso-kit.mjs";
import * as G from "./kit/lathe.mjs";
const S = k.solidSvg, L = k.lineSvg, D = k.dotsSvg;
export const Y = -38, AMP = 22, ZP = 14.4, YW = -4, YF = 72;

function common(PLATE, P, lanes, tab) {
  const at = (p) => k.iso(p, P), depth = (x, y) => k.depthOf([x, y, 0], P);
  const xs = (a, b, r, z, y = Y) => G.disc(0, b - a, r, G.frameAlong([a, y, z], [1, 0, 0]), P);
  const plate = () => {
    const o = [`<path class="iso-halo" d="${k.haloOf(PLATE, -15, 10, P)}"/>`];
    for (const [x, y] of k.corners(PLATE, 20).sort((a, b) => depth(...a) - depth(...b))) {
      o.push(S(k.cylinder(x, y, 7, -15, 1.6, P, 28), { tone: "lo" }), S(k.cylinder(x, y, 5.4, -13.4, 3.4, P, 28), { tone: "mid" }));
    }
    o.push(S(k.slabOf(PLATE, -10, 10, P, 8, 1.6), { tone: "mid" }), L(k.planOutline(k.insetPlan(PLATE, 4), 0, P), { tone: "lo" }));
    const sc = k.corners(PLATE, 9);
    o.push(L(sc.map(([x, y]) => k.ring(x, y, 2.2, 0, P, 16)).join(""), { tone: "lo" }), D(sc.map(([x, y]) => at([x, y, 0]))));
    return o.join("");
  };
  const rail = (x0, x1) => {
    const o = [S(k.slabOf({ x: x0, y: Y - 13, w: x1 - x0, d: 26, r: 2 }, 0, 10, P, 4, .6), { tone: "lo" })];
    for (const y of [Y - 9, Y + 5]) {
      o.push(S(k.slabOf({ x: x0 + 2, y, w: x1 - x0 - 4, d: 4, r: 1 }, 10, 3, P, 3, .4), { tone: "mid" }));
      const n = Math.round((x1 - x0) / 18), pts = [];
      for (let i = 0; i <= n; i++) pts.push(at([x0 + 6 + i * (x1 - x0 - 12) / n, y + 2, 13]));
      o.push(D(pts, { size: .4 }));
    }
    const t = k.topTicks(x0 + 4, x1 - 4, 4, 5, Y + 9.4, 10, [1.4, 2.8], P);
    o.push(L(t.minor, { tone: "lo" }), L(t.major, { tone: "mid" }));
    return o.join("");
  };
  const carriage = (x, lit) => {
    const o = [S(k.slabOf({ x: x - 10, y: Y - 12, w: 20, d: 24, r: 2 }, 13, 6, P, 4, .6), { tone: "mid" })];
    o.push(D([[-7, -9], [7, -9], [-7, 9], [7, 9]].map(([a, b]) => at([x + a, Y + b, 19])), { size: .5 }));
    o.push(S(k.slabOf({ x: x - 6, y: Y - 6, w: 12, d: 12, r: 1.5 }, 19, 15, P, 3, .5), { tone: "hi", lit }));
    return o.join("");
  };
  const arm = (x, c) => {
    const o = [S(k.cylinder(x, YW, .8, ZP, 3, P, 12), { tone: "hi", crease: "none" }), S(k.cylinder(x, YW, 2.4, ZP + 3, 34 - ZP - 3, P, 20), { tone: "hi" })];
    o.push(`<g class="ink-${c}">${S(k.cylinder(x, YW, 2.7, 21, 6, P, 20), { tone: "hi" })}</g>`);
    o.push(S(k.slabOf({ x: x - 3, y: Y - 5, w: 6, d: YW - Y + 10, r: 2.6 }, 34, 3, P, 4, .4), { tone: "hi", crease: "lo" }));
    o.push(D([at([x, Y - 2, 37]), at([x, Y + 3, 37])], { size: .5 }), L(k.lineOnTop([x, Y + 6], [x, YW - 4], 37, P), { tone: "faint", free: true }));
    o.push(S(k.cylinder(x, YW, 2.4, 37, 9, P, 20), { tone: "hi" }), L(k.knurl(x, YW, 2.4, 40, 46, 16, P, 0) + k.sideArc(x, YW, 2.4, 40, P, 16), { tone: "lo" }));
    return o.join("");
  };
  const T = { x: tab[0], y: -13, w: tab[1] - tab[0], d: YF + 13, r: 2 };
  const table = () => {
    const x1 = tab[1], o = [];
    o.push(S(xs(tab[0] + 6, x1 - 6, 6, 11, -20), { tone: "mid" }));
    const seam = k.sideSeam(T, 4, P, 4);
    o.push(S(k.slabOf(T, 0, 14, P, 4, .6), { tone: "mid", inner: L(seam, { tone: "faint" }) }));
    for (const y of [10, 17, 24, 31]) {                                   // closed vent slots on the +x face
      const q = [[x1, y, 7], [x1, y + 4, 7], [x1, y + 4, 9], [x1, y, 9]].map(at);
      o.push(L(k.pathOf(q) + "Z", { tone: "lo" }));
    }
    o.push(S(xs(x1, x1 + 3, 5, 8, 50), { tone: "mid" }), S(xs(x1 + 3, x1 + 9, 3.8, 8, 50), { tone: "hi" }));
    for (const x of [tab[0] + 3, x1 - 3]) o.push(D([-9, 20, 45, 67].map((y) => at([x, y, 14])), { size: .45 }));
    return o.join("");
  };
  const PX = [tab[0] + 7, tab[1] - 7];
  const quad = (a, b, y0, y1, z) => k.pathOf([[a, y0, z], [b, y0, z], [b, y1, z], [a, y1, z]].map(at)) + "Z";
  const paper = () => {
    let o = `<path class="paper" d="${quad(PX[0], PX[1], -13, YF, 14.2)}"/>`;
    let g = "";
    for (const c of lanes) for (let i = -4; i <= 4; i++) g += k.segment([c + i * AMP / 4, -13, 14.2], [c + i * AMP / 4, YF, 14.2], P);
    o += `<path class="pgrid" d="${g}"/><path class="pgrid cross" d=""/>`;
    o += `<path class="pzero" d="${lanes.map((c) => k.segment([c, -13, 14.2], [c, YF, 14.2], P)).join("")}"/>`;
    return o;
  };
  const takeup = () => S(xs(PX[0] - 5, PX[0], 3, 7, YF + 7), { tone: "mid" }) + `<g class="roll">${S(xs(PX[0], PX[1], 7.2, 7.2, YF + 7), { tone: "mid" })}</g>` + S(xs(PX[1], PX[1] + 5, 3, 7, YF + 7), { tone: "mid" });
  return { at, xs, plate, rail, carriage, arm, table, paper, takeup, PX, depth };
}

// ---------- Fig A
export const A = { cx: -110, link: 62, lane: -48, W: 720, H: 430, dial: [30, -28], k1: [30, 14], k2: [30, 44] };
{
  const PLATE = { x: -152, y: -72, w: 216, d: 164, r: 8 };
  A.P = k.fitProjection([...k.boxCorners(PLATE, -15, 0), [-48, Y, 46], [A.dial[0], A.dial[1], 24], [-139, -70, 26], [-118, -70, 26], [-152, -60, 30]], A.W, A.H, { pad: 18, azimuth: 42, elevation: 34 });
  const P = A.P, c = common(PLATE, P, [A.lane], [-84, -8]), { at } = c;
  const wheel = S(k.cylinder(A.cx, Y, 17, 0, 9, P, 48, .6), { tone: "lo" }) + L([3, 6].map((z) => k.sideArc(A.cx, Y, 17, z, P, 32)).join(""), { tone: "faint" })
    + S(k.cylinder(A.cx, Y, 28, 9, 6, P, 72, .8), { tone: "mid" }) + L(k.sideArc(A.cx, Y, 28, 11, P, 48), { tone: "faint" })
    + L(k.ring(A.cx, Y, 24.6, 15, P, 60), { tone: "faint" });
  const bx = (x, y, w, d) => S(k.slabOf({ x: A.cx + x, y: Y + y, w, d, r: 1 }, 17, 4, P, 2, .4), { tone: "hi", lit: true, crease: "lo" });
  const yokeBack = bx(-7, -30, 14, 4) + bx(-7, -26, 3.5, 52);
  const yokeFront = bx(3.5, -26, 3.5, 52) + bx(-7, 26, 14, 4) + D([-28, 28].map((y) => at([A.cx, Y + y, 21])), { size: .5 })
    + S(k.slabOf({ x: A.cx + 7, y: Y - 2, w: A.link - 17, d: 4, r: .8 }, 17, 4, P, 2), { tone: "hi", crease: "lo" });
  const consolePlan = { x: 2, y: -62, w: 54, d: 126, r: 5 };
  const [dx, dy] = A.dial;
  const t = k.radialTicks(dx, dy, 18, 40, 5, 20, [1.6, 3.2], P);
  let con = S(k.slabOf(consolePlan, 0, 10, P, 6, 1), { tone: "mid", inner: L(k.sideSeam(consolePlan, 3, P, 6), { tone: "faint" }) }) + L(k.planOutline(k.insetPlan(consolePlan, 3.5), 10, P), { tone: "faint" })
    + D(k.corners(consolePlan, 6.5).map(([x, y]) => at([x, y, 10])))
    + S(k.cylinder(dx, dy, 21, 10, 10, P, 64, .8), { tone: "hi", crease: "lo" }) + L(k.knurl(dx, dy, 21, 12, 17, 90, P, 0) + k.sideArc(dx, dy, 21, 12, P, 48) + k.sideArc(dx, dy, 21, 17, P, 48), { tone: "lo" }) + L(k.ring(dx, dy, 19, 20, P, 64), { tone: "lo" })
    + L(t.minor, { tone: "lo" }) + L(t.major, { tone: "mid" }) + `<path class="needle" d=""/>` + S(k.cylinder(dx, dy, 2, 20, 1.5, P, 16), { tone: "mid" });
  for (const [i, [x, y]] of [A.k1, A.k2].entries()) {
    const m = k.radialTicks(x, y, 14, 24, 4, 10, [1.2, 2.4], P);
    con += L(k.ring(x, y, 14, 10, P, 48), { tone: "lo" }) + L(m.minor, { tone: "lo" }) + L(m.major, { tone: "mid" })
      + S(k.cylinder(x, y, 10, 10, 3, P, 40), { tone: "mid" }) + S(k.cylinder(x, y, 8, 13, 8, P, 40, .6), { tone: "hi" }) + L(k.knurl(x, y, 8, 13, 19.6, 44, P, .2), { tone: "lo" })
      + `<path class="iso-line kp${i}" data-tone="hi" data-free="both" d=""/>`;
  }
  { const lb = { x: 6, y: 72, w: 46, d: 11, r: 1.4 }; con += S(k.slabOf(lb, 0, .8, P, 3), { tone: "mid", crease: "none" }) + k.faceTextSvg(k.topMatrix([lb.x + 4, lb.y + 7.4], .8, P, "x"), "SIGNAL MAKER", { size: 4.4, tone: "hi" }); }
  const spare = [[-134, 22], [-114, 34]].map(([x, y]) => S(k.cylinder(x, y, 9, 0, 34, P, 40, .5), { tone: "mid" }) + L(k.ring(x, y, 3.4, 34, P, 24) + k.ring(x, y, 6.2, 34, P, 24), { tone: "lo" }) + L([8, 26].map((z) => k.sideArc(x, y, 9, z, P, 24)).join(""), { tone: "faint" })).join("");
  const rack = S(k.slabOf({ x: -146, y: 10, w: 45, d: 37, r: 3 }, 0, 3, P, 4, .4), { tone: "lo" });
  const slide = `<g data-m="slide">`;
  A.svg = k.figureSvg({ width: A.W, height: A.H, className: "figA", label: "A crank wheel turns under a slotted bar. The bar slides a carriage from side to side, and a pen on the carriage draws a smooth red wave on paper rolling out underneath.", body: [
    c.plate(), wheel, `<path class="iso-line wt" data-tone="lo" d=""/>`, `<path class="wslot" d=""/>`,
    c.rail(-80, -14), slide + yokeBack + "</g>", `<g class="pinlow"></g>`, slide + yokeFront + "</g>", `<g class="pintop"></g>`,
    slide + c.carriage(A.lane) + "</g>", rack, spare, c.table(), c.paper(), `<path class="ink in" d=""/>`, c.takeup(), con, slide + c.arm(A.lane, "in") + "</g>"] });
  A.PX = c.PX;
}

// ---------- Fig B
export const B = { a: -48, b: 40, W: 860, H: 470, gland: -86, damp: 84, valve: [108, Y] };
{
  const PLATE = { x: -152, y: -66, w: 304, d: 158, r: 8 };
  B.P = k.fitProjection([...k.boxCorners(PLATE, -15, 0), [-48, Y, 46], [120, Y, 48], [-140, -52, 42], [-128, -48, 44]], B.W, B.H, { pad: 18, azimuth: 45, elevation: 34 });
  const P = B.P, c = common(PLATE, P, [B.a, B.b], [-84, 76]), { at, xs } = c;
  const body = (x0, x1, r, bands) => {
    const o = [S(k.slabOf({ x: x0 + 3, y: Y - r - 2, w: 8, d: 2 * r + 4, r: 1.5 }, 0, 27 - r + 5, P, 3, .4), { tone: "lo" }), S(k.slabOf({ x: x1 - 11, y: Y - r - 2, w: 8, d: 2 * r + 4, r: 1.5 }, 0, 27 - r + 5, P, 3, .4), { tone: "lo" })];
    o.push(S(xs(x0, x0 + 3, r * .5, 27), { tone: "mid" }), S(xs(x0 + 3, x0 + 9, r + 1.6, 27), { tone: "mid" }), S(xs(x0 + 9, x1 - 9, r, 27), { tone: "hi" }));
    const F = G.frameAlong([0, Y, 27], [1, 0, 0]);
    o.push(L(bands.map((s) => G.arcOf(F, s, r, P)).join(""), { tone: "lo" }));
    o.push(S(xs(x1 - 9, x1 - 3, r + 1.6, 27), { tone: "mid" }), S(xs(x1 - 3, x1, r * .55, 27), { tone: "mid" }));
    const pts = []; for (let i = 0; i < 6; i++) { const q = i * Math.PI / 3; pts.push(at([x1 - 3, Y + Math.cos(q) * (r - 1.4), 27 + Math.sin(q) * (r - 1.4)])); }
    o.push(D(pts, { size: .55 }));
    return o.join("");
  };
  const coil = []; for (let x = -124; x <= -99; x += 2.5) coil.push(x);
  const driver = body(-140, B.gland, 11, coil);
  const damper = body(B.damp, 138, 12.5, [97, 125]) + (() => {
    const [x, y] = B.valve;
    return S(k.cylinder(x, y, 5, 38, 4, P, 28), { tone: "mid" }) + S(k.cylinder(x, y, 7, 42, 6, P, 36, .5), { tone: "hi" }) + L(k.knurl(x, y, 7, 42, 47, 36, P, .2), { tone: "lo" }) + `<path class="iso-line vp" data-tone="hi" data-free="both" d=""/>`;
  })();
  const tray = { x: 94, y: -4, w: 44, d: 74, r: 4 };
  let ink = S(k.slabOf(tray, 0, 4, P, 5, .5), { tone: "lo" }) + L(k.planOutline(k.insetPlan(tray, 2.5), 4, P), { tone: "faint" });
  for (const [y, cl] of [[14, "in"], [52, "out"]]) ink += S(k.cylinder(116, y, 13.5, 4, 1.6, P, 48), { tone: "lo" }) + `<g class="ink-${cl}">${S(k.cylinder(116, y, 12, 5.6, 14, P, 48, .5), { tone: "hi" })}</g>` + S(k.cylinder(116, y, 7, 19.6, 3, P, 32), { tone: "mid" }) + S(k.cylinder(116, y, 8, 22.6, 7, P, 36, .5), { tone: "hi" }) + L(k.knurl(116, y, 8, 22.6, 28.4, 40, P, .2), { tone: "lo" });
  const box = { x: -142, y: -4, w: 46, d: 60, r: 4 };
  let amp = S(k.slabOf(box, 0, 22, P, 5, .8), { tone: "mid", inner: L(k.sideSeam(box, 5, P, 5) + k.sideSeam(box, 17, P, 5), { tone: "faint" }) }) + L(k.planOutline(k.insetPlan(box, 3), 22, P), { tone: "faint" }) + D(k.corners(box, 6).map(([x, y]) => at([x, y, 22])))
    + D(k.dotGrid(-131, 34, 9, 4, 3, 22, P), { size: .45, tone: "lo" });
  for (const [x, y] of [[-130, 13], [-108, 13]]) { const m = k.radialTicks(x, y, 9.5, 20, 5, 22, [1, 2], P); amp += L(k.ring(x, y, 9.5, 22, P, 40), { tone: "lo" }) + L(m.minor, { tone: "lo" }) + L(m.major, { tone: "mid" }) + S(k.cylinder(x, y, 6, 22, 6, P, 32, .5), { tone: "hi" }) + L(k.knurl(x, y, 6, 22, 26.8, 30, P, .2), { tone: "lo" }) + L(k.lineOnTop([x, y], [x + 4.4, y - 2.6], 28, P), { tone: "hi", free: true }); }
  { const lb = { x: -142, y: 72, w: 46, d: 11, r: 1.4 }; amp += S(k.slabOf(lb, 0, .8, P, 3), { tone: "mid", crease: "none" }) + k.faceTextSvg(k.topMatrix([lb.x + 4, lb.y + 7.4], .8, P, "x"), "SYSTEM BENCH", { size: 4.4, tone: "hi" }); }
  B.svg = k.figureSvg({ width: B.W, height: B.H, className: "figB", label: "A driver pushes an input carriage. A spring joins it to an output carriage, which is held back by an oil damper. Each carriage has a pen: red draws the input, blue draws the output, on the same moving paper.", body: [
    c.plate(), driver, c.rail(-80, 78), `<g class="rodin"></g>`, `<g data-m="in">${c.carriage(B.a)}</g>`, `<path class="iso-line spb" data-tone="lo" data-free="both" d=""/><path class="iso-line spf" data-tone="hi" data-free="both" d=""/>`,
    `<g data-m="out">${c.carriage(B.b)}</g>`, `<g class="rodout"></g>`, damper, amp, c.table(), c.paper(), `<path class="ink in" d=""/><path class="ink out" d=""/>`, c.takeup(), ink,
    `<g data-m="in">${c.arm(B.a, "in")}</g><g data-m="out">${c.arm(B.b, "out")}</g>`] });
  B.PX = c.PX;
}
