// Drawing helpers bound to one camera. Used by the bench and the commercial scene.
import * as k from "./kit/iso-kit.mjs";
import * as G from "./kit/lathe.mjs";
const f1 = (n) => Math.round(n * 10) / 10;
export function world(ext, W, H, pad = 16) {
  const P = k.fitProjection(ext, W, H, { pad }), s2 = (p) => k.iso([p[0], p[1], p[2] ?? 0], P), o = {};
  const path = (pts, close) => pts.map((p, i) => { const [a, b] = s2(p); return (i ? "L" : "M") + f1(a) + " " + f1(b); }).join("") + (close ? "Z" : "");
  const M = (m, s) => `<g class="m-${m}">${s}</g>`, solid = (m, s, inner) => M(m, k.solidSvg(s, { tone: "mid", inner }));
  o.P = P; o.path = path; o.s2 = (p) => s2(p).map(f1);
  o.box = (m, x, y, z, w, d, h, q = {}) => solid(m, k.slabOf({ x, y, w, d, r: q.r ?? 1 }, z, h, P, q.r > 3 ? 6 : 3, q.b ?? 0), q.inner);
  o.cyl = (m, x, y, z, r, h, n = 28) => solid(m, k.cylinder(x, y, r, z, h, P, n));
  o.lat = (m, prof, at, ax = [0, 0, 1]) => solid(m, G.solidOf(prof, G.frameAlong(at, ax), P));
  o.ball = (m, c, r) => M(m, k.solidSvg(G.sphereOf(c, r, P), { tone: "lo" }));
  o.poly = (c, pts) => `<path class="${c}" d="${path(pts, true)}"/>`; o.line = (c, pts) => `<path class="${c}" d="${path(pts)}"/>`;
  o.dots = (pts, size = .6) => k.dotsSvg(pts.map(s2), { size, tone: "hi" });
  o.seam = (x, y, w, d, z, r = 1) => k.lineSvg(k.sideSeam({ x, y, w, d, r }, z, P, 3), { tone: "lo" });
  o.band = (x, y, r, z) => k.lineSvg(k.sideArc(x, y, r, z, P, 18), { tone: "lo" });
  const shed = (h, r, n) => { const p = [[0, r * .5]]; for (let i = 0; i < n; i++) { const a = h * (i + .15) / n, b = h * (i + .75) / n; p.push([a, r * .5], [a, r], [b, r * .55]); } p.push([h, r * .5]); return p; };
  o.ins = (x, y, z, h, r = 3, n = 4, m = "porc", ax = [0, 0, 1]) => o.lat(m, shed(h, r, n), [x, y, z], ax);
  o.wire = (ph, pts, c = "") => `<path class="w ${c}" d="${path(pts)}"/><path class="fl ${ph} ${c}" d="${path(pts)}"/>`;
  o.halo = (x, y, w, d, r, z, h) => `<path class="iso-halo" d="${k.haloOf({ x, y, w, d, r }, z, h, P)}"/>`;
  o.D = (x, y, z = 0) => k.depthOf([x, y, z], P); o.sorted = (a) => a.sort((p, q) => p[0] - q[0]).map((i) => i[1]).join("");
  o.sag = (a, b, s, n = 14) => Array.from({ length: n + 1 }, (_, i) => { const t = i / n; return [0, 1, 2].map((j) => a[j] + (b[j] - a[j]) * t - (j === 2 ? s * 4 * t * (1 - t) : 0)); });
  // matrix for drawing 2D art on a plane: "x" plane has u = y, v = z; "y" plane has u = x, v = z; "z" plane has u = x, v = y
  o.face = (p, pl) => { const q = s2(p), e = { x: [[0, 1, 0], [0, 0, 1]], y: [[1, 0, 0], [0, 0, 1]], z: [[1, 0, 0], [0, 1, 0]] }[pl], [U, V] = e.map((d) => { const r = s2(p.map((v, i) => v + d[i])); return [r[0] - q[0], r[1] - q[1]]; }); return `matrix(${[...U, ...V, ...q].map((n) => n.toFixed(4)).join(" ")})`; };
  return o;
}
export { k, G };
