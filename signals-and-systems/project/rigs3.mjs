// Fig F: a telescope on a motor-driven turntable. The page redraws the turning parts and the red target marker.
import * as k from "./kit/iso-kit.mjs";
const S = k.solidSvg, L = k.lineSvg, D = k.dotsSvg;
export const M = { W: 640, H: 400, top: 45 };
{
  const PLATE = { x: -100, y: -100, w: 200, d: 200, r: 16 }, P = M.P = k.fitProjection([...k.boxCorners(PLATE, -14, 0), ...k.boxCorners({ x: -70, y: -70, w: 140, d: 140 }, 0, 112)], M.W, M.H, { pad: 10, azimuth: 45, elevation: 32 }), at = (p) => k.iso(p, P), depth = ([x, y]) => k.depthOf([x, y, 0], P), o = [`<path class="iso-halo" d="${k.haloOf(PLATE, -14, 10, P)}"/>`];
  for (const [x, y] of k.corners(PLATE, 20).sort((a, b) => depth(a) - depth(b))) o.push(S(k.cylinder(x, y, 9, -14, 1.6, P, 28), { tone: "lo" }), S(k.cylinder(x, y, 7, -12.4, 3.4, P, 28), { tone: "mid" }));
  o.push(S(k.slabOf(PLATE, -9, 9, P, 10, 1.6), { tone: "mid" }), L(k.planOutline(k.insetPlan(PLATE, 5), 0, P), { tone: "lo" }), L(k.corners(PLATE, 12).map(([x, y]) => k.ring(x, y, 2.4, 0, P, 16)).join(""), { tone: "lo" }), D(k.corners(PLATE, 12).map(([x, y]) => at([x, y, 0]))));
  // the motor at the back corner, geared to the turntable
  o.push(S(k.cylinder(-64, -64, 19, 0, 5, P, 40, .6), { tone: "mid" }), S(k.cylinder(-64, -64, 16, 5, 34, P, 40, .8), { tone: "hi" }), L([10, 15, 20, 25, 30, 35].map((z) => k.sideArc(-64, -64, 16, z, P, 24)).join(""), { tone: "faint" }), S(k.cylinder(-64, -64, 12, 39, 3, P, 32, .5), { tone: "mid" }), D([0, 1, 2, 3].map((i) => at([-64 + 8 * Math.cos(i * 1.57 + .8), -64 + 8 * Math.sin(i * 1.57 + .8), 42]))));
  // fixed base ring with a degree scale; 0 degrees points at the reader's right
  o.push(S(k.cylinder(0, 0, 78, 0, 10, P, 72, .8), { tone: "mid" }), S(k.cylinder(0, 0, 74, 10, 4, P, 72, .6), { tone: "lo" }));
  const t = k.radialTicks(0, 0, 73, 72, 6, 14, [4, 8], P); o.push(L(t.minor ?? t[0], { tone: "lo" }), L(t.major ?? t[1], { tone: "hi" }));
  o.push(S(k.cylinder(0, 0, 60, 14, 5, P, 64, .6), { tone: "mid" }), S(k.cylinder(0, 0, 57, 19, 6, P, 64, .8), { tone: "hi" }));
  const lb = { x: 34, y: 82, w: 52, d: 12, r: 1.4 }, label = S(k.slabOf(lb, 0, .8, P, 3), { tone: "mid", crease: "none" }) + k.faceTextSvg(k.topMatrix([lb.x + 4, lb.y + 8.2], .8, P, "x"), "TELESCOPE", { size: 5, tone: "hi" });
  M.svg = k.figureSvg({ width: M.W, height: M.H, className: "figF", label: "A telescope on a round turntable, driven by a motor at the back. A red marker on the degree scale shows where it should point.", body: [...o, `<g class="mark ink-in"></g>`, `<g class="spin"></g>`, label] });
}
