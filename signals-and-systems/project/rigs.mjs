// Geometry of the two later machines. Fig C: quarter-car suspension rig. Fig D: inverted pendulum on a cart.
import * as k from "./kit/iso-kit.mjs";
import * as G from "./kit/lathe.mjs";
const S = k.solidSvg, L = k.lineSvg, D = k.dotsSvg;
const plateOn = (PLATE, P) => { const at = (p) => k.iso(p, P), o = [`<path class="iso-halo" d="${k.haloOf(PLATE, -15, 10, P)}"/>`], depth = (x, y) => k.depthOf([x, y, 0], P);
  for (const [x, y] of k.corners(PLATE, 16).sort((a, b) => depth(...a) - depth(...b))) o.push(S(k.cylinder(x, y, 7, -15, 1.6, P, 28), { tone: "lo" }), S(k.cylinder(x, y, 5.4, -13.4, 3.4, P, 28), { tone: "mid" }));
  o.push(S(k.slabOf(PLATE, -10, 10, P, 8, 1.6), { tone: "mid" }), L(k.planOutline(k.insetPlan(PLATE, 4), 0, P), { tone: "lo" })); const sc = k.corners(PLATE, 9);
  o.push(L(sc.map(([x, y]) => k.ring(x, y, 2.2, 0, P, 16)).join(""), { tone: "lo" }), D(sc.map(([x, y]) => at([x, y, 0])))); return o.join(""); };

// ---------- Fig C: the road table lifts, the car body rides on a spring and a shock absorber
export const C = { W: 560, H: 560, road: 34, body: 96, sx: -20, dx: 22 };
{
  const PLATE = { x: -88, y: -48, w: 176, d: 96, r: 8 }, P = C.P = k.fitProjection([...k.boxCorners(PLATE, -15, 0), ...k.boxCorners({ x: -52, y: -32, w: 104, d: 64 }, 80, 172), [-70, 0, 188], [70, 0, 188]], C.W, C.H, { pad: 14, azimuth: 40, elevation: 26 }), at = (p) => k.iso(p, P);
  const column = (x) => { let o = S(k.cylinder(x, 0, 9, 0, 5, P, 32, .6), { tone: "mid" }) + D([0, 1, 2, 3].map((i) => at([x + 6.6 * Math.cos(i * Math.PI / 2 + .6), 6.6 * Math.sin(i * Math.PI / 2 + .6), 5]))) + S(k.cylinder(x, 0, 3.6, 5, 175, P, 24), { tone: "hi" }) + L(Array.from({ length: 33 }, (_, i) => k.sideArc(x, 0, 3.6, 12 + i * 5, P, 10)).join(""), { tone: "faint" });
    return o + S(k.cylinder(x, 0, 6, 180, 5, P, 28, .6), { tone: "mid" }); };
  const sleeve = (x, z) => S(k.cylinder(x, 0, 7, z - 6, 15, P, 28, .5), { tone: "hi" }) + L(k.sideArc(x, 0, 7, z - 3, P, 16) + k.sideArc(x, 0, 7, z + 6, P, 16), { tone: "lo" }) + S(k.cylinder(x, 0, 3.6, z + 9, 6, P, 24), { tone: "hi", crease: "none" });
  const table = { x: -48, y: -28, w: 96, d: 56, r: 4 }, r = C.road, b = C.body;
  const actuator = S(k.cylinder(0, 0, 20, 0, 4, P, 40, .6), { tone: "lo" }) + S(k.cylinder(0, 0, 15, 4, 10, P, 40, .6), { tone: "mid" }) + L(k.sideArc(0, 0, 15, 7, P, 28) + k.sideArc(0, 0, 15, 11, P, 28), { tone: "faint" });
  const road = S(k.cylinder(0, 0, 7, r - 26, 26, P, 28), { tone: "hi" }) + S(k.slabOf({ x: -64, y: -6, w: 16, d: 12, r: 1 }, r + 1, 5, P, 3), { tone: "mid" }) + `<g class="ink-in">${S(k.slabOf(table, r, 7, P, 5, .8), { tone: "hi", inner: L(k.sideSeam(table, r + 3.5, P, 5), { tone: "faint" }) })}</g>` + L(k.planOutline(k.insetPlan(table, 3), r + 7, P), { tone: "faint" }) + D(k.corners(table, 6).map(([x, y]) => at([x, y, r + 7])))
    + S(k.cylinder(C.sx, 0, 14, r + 7, 3, P, 36, .4), { tone: "mid" }) + S(k.cylinder(C.dx, 0, 8, r + 7, 4, P, 28, .4), { tone: "mid" });
  const shockLow = S(k.cylinder(C.dx, 0, 7, r + 11, 24, P, 28, .6), { tone: "hi" }) + L([r + 14, r + 31].map((z) => k.sideArc(C.dx, 0, 7, z, P, 20)).join(""), { tone: "lo" });
  const car = { x: -52, y: -32, w: 104, d: 64, r: 6 }, cab = { x: -30, y: -26, w: 56, d: 52, r: 7 };
  const body = S(k.cylinder(C.sx, 0, 13, b - 3, 3, P, 36), { tone: "mid" }) + S(k.slabOf({ x: -66, y: -6, w: 14, d: 12, r: 1 }, b + 8, 6, P, 3), { tone: "mid" }) + `<g class="ink-out">${S(k.slabOf(car, b, 24, P, 6, 1.4), { tone: "hi", inner: L(k.sideSeam(car, b + 6, P, 6) + k.sideSeam(car, b + 18, P, 6), { tone: "faint" }) })}</g>` + L(k.planOutline(k.insetPlan(car, 4), b + 24, P), { tone: "faint" }) + D(k.corners(car, 8).map(([x, y]) => at([x, y, b + 24])));
  const weights = [0, 1, 2, 3, 4].map((i) => `<g class="wt${i}">${S(k.slabOf(k.insetPlan(cab, i * .8), b + 24 + i * 6.4, 5.6, P, 6, .7), { tone: "hi", lit: i === 0, crease: "lo" })}${D(k.corners(k.insetPlan(cab, i * .8), 8).map(([x, y]) => at([x, y, b + 29.6 + i * 6.4])))}</g>`).join("");
  const lb = { x: 30, y: 33, w: 50, d: 11, r: 1.4 }, label = S(k.slabOf(lb, 0, .8, P, 3), { tone: "mid", crease: "none" }) + k.faceTextSvg(k.topMatrix([lb.x + 4, lb.y + 7.4], .8, P, "x"), "QUARTER CAR", { size: 4.4, tone: "hi" });
  const g = (n, s) => `<g data-m="${n}">${s}</g>`;
  C.svg = k.figureSvg({ width: C.W, height: C.H, className: "figC", label: "A red road table moves up and down. A coil spring and a shock absorber stand on it and carry a blue car body, which slides on two guide columns.", body: [
    plateOn(PLATE, P), column(-70), g("in", sleeve(-70, r + 4)), g("out", sleeve(-70, b + 11)), actuator, g("in", road), `<path class="iso-line spb" data-tone="lo" data-free="both" d=""/>`, g("in", shockLow), `<g class="rod"></g>`, `<path class="iso-line spf" data-tone="hi" data-free="both" d=""/>`, g("out", body + weights),
    column(70), g("in", S(k.slabOf({ x: 48, y: -6, w: 16, d: 12, r: 1 }, r + 1, 5, P, 3), { tone: "mid" }) + sleeve(70, r + 4)), g("out", S(k.slabOf({ x: 52, y: -6, w: 12, d: 12, r: 1 }, b + 8, 6, P, 3), { tone: "mid" }) + sleeve(70, b + 11)), label] });
}

// ---------- Fig D: a cart on a rail with a weighted rod hinged on top
export const N = { W: 760, H: 430, hinge: 34, L: 92, scale: 92 / .6125, half: 128 };
{
  const PLATE = { x: -172, y: -40, w: 344, d: 80, r: 8 }, P = N.P = k.fitProjection([...k.boxCorners(PLATE, -15, 0), [-120, 0, 140], [120, 0, 140]], N.W, N.H, { pad: 14, azimuth: 28, elevation: 24 }), at = (p) => k.iso(p, P), o = [];
  for (const y of [-17, 13]) { o.push(S(k.slabOf({ x: -160, y: y - 3, w: 320, d: 10, r: 1.5 }, 0, 4, P, 3, .4), { tone: "lo" }), S(k.slabOf({ x: -158, y, w: 316, d: 4, r: 1 }, 4, 6, P, 3, .4), { tone: "mid" }), D(Array.from({ length: 13 }, (_, i) => at([-150 + i * 25, y - 1.4, 4])), { size: .45 })); }
  const strip = { x: -158, y: 25, w: 316, d: 9, r: 1 }, t = k.topTicks(-150, 150, 5, 5, 25.6, 1, [2.4, 5], P); o.push(S(k.slabOf(strip, 0, 1, P, 3), { tone: "mid", crease: "none" }), L(t.minor, { tone: "lo" }), L(t.major, { tone: "mid" }));
  const stop = (x) => S(k.slabOf({ x: x - 5, y: -24, w: 10, d: 46, r: 1.5 }, 0, 17, P, 3, .6), { tone: "mid" }) + D([-18, 16].map((y) => at([x, y, 17])));
  const wheel = (x, y) => { const F = G.frameAlong([x, y, 15], [0, 1, 0]); return S(G.disc(0, 5, 6, F, P), { tone: "hi" }) + L(G.arcOf(F, 5, 3.4, P), { tone: "lo" }) + D([at([x, y + 5, 15])], { size: .8 }); };
  const deck = { x: -26, y: -22, w: 52, d: 40, r: 4 };
  const cart = [-16, 16].map((x) => wheel(x, -20)).join("") + `<g class="ink-in">${S(k.slabOf(deck, 17, 9, P, 5, 1), { tone: "hi", inner: L(k.sideSeam(deck, 21, P, 5), { tone: "faint" }) })}</g>` + L(k.planOutline(k.insetPlan(deck, 3), 26, P), { tone: "faint" }) + D(k.corners(deck, 6).map(([x, y]) => at([x, y, 26]))) + [-16, 16].map((x) => wheel(x, 14)).join("") + S(k.slabOf({ x: -8, y: -10, w: 16, d: 5, r: 1 }, 26, 13, P, 3, .5), { tone: "hi" });
  const front = S(k.slabOf({ x: -8, y: 3, w: 16, d: 5, r: 1 }, 26, 13, P, 3, .5), { tone: "hi" }) + D([at([0, 8, N.hinge])], { size: 1 });
  const lb = { x: 96, y: -36, w: 54, d: 11, r: 1.4 }, label = S(k.slabOf(lb, 0, .8, P, 3), { tone: "mid", crease: "none" }) + k.faceTextSvg(k.topMatrix([lb.x + 4, lb.y + 7.4], .8, P, "x"), "BALANCE CART", { size: 4.4, tone: "hi" });
  N.svg = k.figureSvg({ width: N.W, height: N.H, className: "figD", label: "A red cart rolls on two rails between end stops. A rod with a blue weight on top is hinged on the cart and can fall either way.", body: [plateOn(PLATE, P), label, ...o, stop(-164), `<g data-m="cart">${cart}</g>`, `<g class="pole"></g>`, `<g data-m="cart">${front}</g>`, stop(164)] });
}
