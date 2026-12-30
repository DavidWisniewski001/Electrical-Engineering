// Builds the static isometric scene. World units: x right-down, y left-down, z up.
import * as k from "./kit/iso-kit.mjs";
import * as G from "./kit/lathe.mjs";
export const W = 1000, H = 664;
const place = (X, Y) => [(Y * 2.8284 + X * 1.41421) / 2, (Y * 2.8284 - X * 1.41421) / 2];
const ISL = { plant: place(0, 0), corr: place(330, -6), sub: place(690, 0), hood: place(330, 262), under: place(-104, 336) };
const g = (isl, p) => [ISL[isl][0] + p[0], ISL[isl][1] + p[1], p[2] ?? 0];
const ext = [...k.boxCorners({ x: ISL.plant[0] - 120, y: ISL.plant[1] - 100, w: 240, d: 200, r: 0 }, -14, 70),
  ...k.boxCorners({ x: ISL.sub[0] - 170, y: ISL.sub[1] - 95, w: 340, d: 190, r: 0 }, -14, 112),
  ...k.boxCorners({ x: ISL.hood[0] - 250, y: ISL.hood[1] - 210, w: 500, d: 420, r: 0 }, -14, 10), g("corr", [-50, 50, 182]), g("corr", [50, -50, 182])];
export const P = k.fitProjection(ext, W, H, { pad: 16 });
const u = k.axisVector(P, [1, 0, 0])[0] / Math.SQRT1_2; // screen px per world unit
let O = ISL.plant;
const at = ([x, y, z = 0]) => [x + O[0], y + O[1], z];
const s2 = (p) => k.iso(at(p), P);
const f1 = (n) => (Math.round(n * 10) / 10);
const path = (pts, close) => pts.map((p, i) => { const [a, b] = s2(p); return (i ? "L" : "M") + f1(a) + " " + f1(b); }).join("") + (close ? "Z" : "");
const M = (m, s) => `<g class="m-${m}">${s}</g>`;
const box = (m, x, y, z, w, d, h, o = {}) => M(m, k.solidSvg(k.slabOf({ x: x + O[0], y: y + O[1], w, d, r: o.r ?? 1 }, z, h, P, o.r > 3 ? 6 : 3, o.b ?? 0), { tone: "mid", inner: o.inner }));
const cyl = (m, x, y, z, r, h, n = 28) => M(m, k.solidSvg(k.cylinder(x + O[0], y + O[1], r, z, h, P, n), { tone: "mid" }));
const lat = (m, prof, o, a) => M(m, k.solidSvg(G.solidOf(prof, G.frameAlong(at(o), a), P), { tone: "mid" }));
const ball = (m, c, r) => M(m, k.solidSvg(G.sphereOf(at(c), r, P), { tone: "lo" }));
const poly = (cls, pts) => `<path class="${cls}" d="${path(pts, true)}"/>`;
const line = (cls, pts) => `<path class="${cls}" d="${path(pts)}"/>`;
const dots = (pts, size = .6) => k.dotsSvg(pts.map(s2), { size, tone: "hi" });
const seam = (x, y, w, d, z, r = 1) => k.lineSvg(k.sideSeam({ x: x + O[0], y: y + O[1], w, d, r }, z, P, 3), { tone: "lo" });
// porcelain insulator standing on z, with sheds
const shedProf = (h, r, n) => { const p = [[0, r * .5]]; for (let i = 0; i < n; i++) { const a = (h * (i + .15)) / n, b = (h * (i + .75)) / n; p.push([a, r * .5], [a, r], [b, r * .55]); } p.push([h, r * .5]); return p; };
const ins = (x, y, z, h, r = 3, n = 4, m = "porc", axis = [0, 0, 1]) => lat(m, shedProf(h, r, n), [x, y, z], axis);
// wires
const wires = [];
const sag = (a, b, s, n = 14) => Array.from({ length: n + 1 }, (_, i) => { const t = i / n; return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t - s * 4 * t * (1 - t)]; });
const gpath = (pts) => pts.map((p, i) => { const [a, b] = k.iso(p, P); return (i ? "L" : "M") + f1(a) + " " + f1(b); }).join("");
const wire = (ph, pts, cls = "") => `<path class="w ${cls}" d="${gpath(pts)}"/><path class="fl ${ph} ${cls}" d="${gpath(pts)}"/>`;
const lw = (ph, pts, cls) => wire(ph, pts.map(at), cls);
const pins = {};
const pin = (id, p) => { const [a, b] = s2(p); pins[id] = [f1(a), f1(b)]; };
const slab = (m, w, d, r = 10) => `<path class="iso-halo" d="${k.haloOf({ x: O[0] - w / 2, y: O[1] - d / 2, w, d, r }, -14, 14, P)}"/>` + box("soil", -w / 2, -d / 2, -14, w, d, 11, { r }) + box(m, -w / 2, -d / 2, -3, w, d, 3, { r });
const sorted = (items) => items.sort((a, b) => a[0] - b[0]).map((i) => i[1]).join("");
const D = (x, y, z = 0) => k.depthOf([x, y, z], P);
const out = [];

/* ---------- power plant ---------- */
O = ISL.plant;
out.push(slab("conc", 240, 200));
out.push(poly("floorline", [[-106, -82], [106, -82], [106, 88], [-106, 88]]));
out.push(box("brick", -116, -96, 0, 5, 150, 74), box("brick", -111, -96, 0, 150, 5, 74));
for (let i = 0; i < 4; i++) out.push(poly("glass", [[-100 + i * 34, -91, 34], [-78 + i * 34, -91, 34], [-78 + i * 34, -91, 62], [-100 + i * 34, -91, 62]]), line("mull", [[-89 + i * 34, -91, 34], [-89 + i * 34, -91, 62]]));
for (let i = 0; i < 3; i++) out.push(poly("glass", [[-111, -76 + i * 40, 34], [-111, -52 + i * 40, 34], [-111, -52 + i * 40, 62], [-111, -76 + i * 40, 62]]));
// boiler steam main
out.push(M("steel", k.solidSvg(k.cylinder(O[0] - 84, O[1] - 60, 5, 0, 82, P, 24), { tone: "mid" })), cyl("steel", -84, -60, 40, 6.5, 4), cyl("steel", -84, -60, 82, 6.5, 3));
out.push(lat("steel", [[0, 4], [58, 4]], [-84, -56, 78], [0, 1, 0]));
out.push(cyl("steel", -84, 2, 56, 5, 24));
out.push(box("conc", -104, -24, 0, 172, 48, 14, { b: 1 }), box("steel", -100, -20, 14, 164, 40, 5));
const ax = [1, 0, 0], cz = 46;
out.push(lat("blue", [[0, 5], [3, 5], [3, 10], [18, 17], [20, 19], [23, 19]], [-100, 0, cz], ax));
out.push(lat("blue", [[0, 12], [2, 21], [5, 21], [5, 19], [30, 19], [30, 21], [33, 21], [33, 13], [36, 9]], [-77, 0, cz], ax));
out.push(lat("steel", [[0, 5], [8, 5], [8, 8], [11, 8], [11, 5], [16, 5]], [-42, 0, cz], ax));
for (const x of [-24, 8, 44]) out.push(box("steel", x, -22, 19, 8, 44, 8));
out.push(lat("copperdk", [[0, 12], [2, 25], [6, 25], [6, 23.5], [66, 23.5], [66, 25], [70, 25], [70, 24.9]], [-22, 0, cz], ax));
for (const x of [-4, 10, 24]) out.push(line("rib", G.arcPoints ? Array.from({ length: 25 }, (_, i) => { const t = Math.PI * (.02 + .73 * i / 24) - .25; return [x, 23.6 * Math.cos(t), cz + 23.6 * Math.sin(t)]; }) : []));
// generator end face, drawn in the plane x = 48
const face = (p, side) => { const o = s2(p), y = s2(side === "y" ? [p[0] + 1, p[1], p[2]] : [p[0], p[1] + 1, p[2]]), z = s2([p[0], p[1], p[2] + 1]); return `matrix(${[y[0] - o[0], y[1] - o[1], z[0] - o[0], z[1] - o[1], o[0], o[1]].map((n) => n.toFixed(4)).join(" ")})`; };
let st = `<circle r="24" class="stat"/><circle r="15.6" class="bore"/>`;
for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3, ph = "abc"[[0, 2, 1][i % 3]]; for (const da of [-.24, 0, .24]) st += `<circle class="coil c${ph}" cx="${(18.6 * Math.cos(a + da)).toFixed(2)}" cy="${(18.6 * Math.sin(a + da)).toFixed(2)}" r="1.9"/>`; }
for (let i = 0; i < 12; i++) st += `<circle class="bolt" cx="${(22.4 * Math.cos(i * Math.PI / 6 + .26)).toFixed(2)}" cy="${(22.4 * Math.sin(i * Math.PI / 6 + .26)).toFixed(2)}" r=".6"/>`;
out.push(`<g transform="${face([48.2, 0, cz])}">${st}<g id="rotor"><path class="rn" d="M0 -5 L11.5 -8 A14 14 0 0 1 11.5 8 L0 5Z"/><path class="rs" d="M0 -5 L-11.5 -8 A14 14 0 0 0 -11.5 8 L0 5Z"/><circle r="5" class="shaft"/></g></g>`);
out.push(lat("steel", [[0, 4], [14, 4], [14, 5.5], [18, 5.5]], [48.4, 0, cz], ax));
pin("gen", [48, 0, cz + 30]);
// isolated-phase bus to the step-up transformer
const gsuY = [-70, -56, -42];
["a", "b", "c"].forEach((ph, i) => out.push(line("bus", [[-6 + i * 9, -14, cz + 19], [-6 + i * 9, -14, 80], [-6 + i * 9 + 0, gsuY[i], 80], [70, gsuY[i], 80], [70, gsuY[i], 58]])));
const gsu = (() => { let r = box("conc", 58, -86, 0, 54, 62, 3) + box("tank", 64, -78, 3, 40, 46, 38, { b: .8, inner: seam(64, -78, 40, 46, 10) + seam(64, -78, 40, 46, 35) });
  for (let i = 0; i < 6; i++) r += box("tank", 66 + i * 6, -32, 8, 3.4, 9, 28, { r: .5 });
  gsuY.forEach((y) => { r += ins(70, y, 41, 14, 2.6, 4); r += ins(92, y, 41, 26, 3.4, 7); });
  r += lat("tank", [[0, 5], [30, 5]], [100, -74, 56], [0, 1, 0]) + cyl("tank", 100, -70, 41, 1.6, 11, 12) + cyl("tank", 100, -48, 41, 1.6, 11, 12);
  return r; })();
out.push(gsu);
["a", "b", "c"].forEach((ph, i) => out.push(lw(ph, [[-6 + i * 9, -14, cz + 22], [-6 + i * 9, -14, 80], [-6 + i * 9, gsuY[i], 80], [70, gsuY[i], 80], [70, gsuY[i], 56]])));
pin("gsu", [84, -30, 20]);
// control desk, barrels, handrail
out.push(box("steel", -60, 52, 0, 44, 14, 14, { b: .6 }), box("steel", -60, 52, 14, 44, 6, 9));
out.push(poly("scr", [[-56, 58.1, 16], [-44, 58.1, 16], [-44, 58.1, 22], [-56, 58.1, 22]]), poly("scr", [[-40, 58.1, 16], [-28, 58.1, 16], [-28, 58.1, 22], [-40, 58.1, 22]]));
for (const [x, y] of [[74, 40], [86, 44], [78, 54]]) out.push(cyl("blue", x, y, 0, 5, 14, 24), M("blue", k.lineSvg(k.sideArc(x + O[0], y + O[1], 5, 7, P, 14), { tone: "lo" })));

/* ---------- transmission corridor ---------- */
O = ISL.corr;
out.push(slab("grass", 230, 230));
const tree = (x, y, s = 1) => cyl("wood", x, y, 0, 2.6 * s, 16 * s, 14) + ball("leaf", [x, y, 26 * s], 13 * s) + ball("leaf", [x + 2, y + 2, 40 * s], 9 * s);
out.push(tree(-84, -70), tree(-40, -92, .8), tree(-96, -20, .7));
const tower = (x, y) => { let r = ""; const q = [[-1, -1], [1, -1], [1, 1], [-1, 1]], hw = (z) => z < 118 ? 17 - 12 * z / 118 : 5;
  for (const [a, b] of q) r += box("conc", x + a * 17 - 4, y + b * 17 - 4, 0, 8, 8, 3);
  const zs = [3, 32, 58, 82, 102, 118, 134, 150];
  for (const [a, b] of q) r += line("leg", zs.map((z) => [x + a * hw(z), y + b * hw(z), z]));
  for (let i = 0; i < zs.length - 1; i++) for (let j = 0; j < 4; j++) { const A = q[j], B = q[(j + 1) % 4], z0 = zs[i], z1 = zs[i + 1]; const c = (Q, z) => [x + Q[0] * hw(z), y + Q[1] * hw(z), z];
    r += line("brace", [c(A, z0), c(B, z1)]) + line("brace", [c(B, z0), c(A, z1)]) + line("brace", [c(A, z1), c(B, z1)]); }
  for (const e of [-1, 1]) for (const dx of [-5, 5]) { r += line("leg", [[x + dx, y + 5 * e, 150], [x, y + 40 * e, 142], [x + dx, y + 5 * e, 134]]); const n = 4; for (let i = 0; i < n; i++) { const t = i / n, t2 = (i + 1) / n, X = (t) => x + dx * (1 - t), Y = (t) => y + e * (5 + 35 * t); r += line("brace", [[X(t), Y(t), 134 + 8 * t], [X(t2), Y(t2), 150 - 8 * t2]]) + line("brace", [[X(t), Y(t), 134 + 8 * t], [X(t), Y(t), 150 - 8 * t]]); } }
  r += line("leg", [[x - 5, y - 5, 150], [x, y, 176], [x + 5, y + 5, 150]]) + line("leg", [[x + 5, y - 5, 150], [x, y, 176], [x - 5, y + 5, 150]]);
  for (const o of [-36, 0, 36]) r += lat("porc", shedProf(18, 3, 6), [x, y + o, (o ? 142 : 134) - 19], [0, 0, 1]);
  return r; };
const T = [[-50, 50], [50, -50]], ty = [-36, 0, 36], tz = [122, 114, 122];
out.push(sorted(T.map(([x, y]) => [D(x, y), tower(x, y)])));
/* a small converter station and a DC tower, used by the HVDC system at the end of this file */
const conv = (x, y) => { let r = box("conc", x - 24, y - 19, 0, 48, 38, 2) + box("wall", x - 21, y - 16, 2, 42, 32, 24) + box("roofc", x - 19, y - 14, 26, 38, 28, 1) + box("duct", x - 12, y - 8, 27, 10, 14, 4) + box("duct", x + 4, y - 8, 27, 10, 14, 4); return r + poly("frame", [[x + 21.2, y + 2, 2], [x + 21.2, y + 11, 2], [x + 21.2, y + 11, 14], [x + 21.2, y + 2, 14]]); };
const mast = (x, y) => { let r = box("conc", x - 5, y - 5, 0, 10, 10, 2); const q = [[-1, -1], [1, -1], [1, 1], [-1, 1]], zs = [2, 18, 34, 48, 60], h = (z) => 6 - 4 * z / 60, c = (Q, z) => [x + Q[0] * h(z), y + Q[1] * h(z), z]; for (const Q of q) r += line("leg", zs.map((z) => c(Q, z))); for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) r += line("brace", [c(q[j], zs[i]), c(q[(j + 1) % 4], zs[i + 1])]);
  for (const e of [-1, 1]) r += line("leg", [[x, y + 2 * e, 60], [x, y + 19 * e, 57], [x, y + 2 * e, 52]]) + lat("porc", shedProf(11, 2.2, 4), [x, y + 18 * e, 46], [0, 0, 1]); return r; };
out.push(tree(84, 60), tree(20, 92, .75));
pin("tower", [0, 0, 128]);

/* ---------- substation ---------- */
O = ISL.sub;
out.push(slab("gravel", 340, 190));
const fence = (a, b, n = 9) => { let r = ""; for (let i = 0; i <= n; i++) { const t = i / n, p = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]; r += line("post", [[...p, 0], [...p, 16]]); } for (const z of [3, 9.5, 16]) r += line("mesh", [[...a, z], [...b, z]]); return r; };
out.push(fence([-164, -89], [164, -89], 14), fence([-164, -89], [-164, 89]));
out.push(box("wall", 84, -82, 0, 60, 26, 28, { inner: seam(84, -82, 60, 26, 24) }), box("roof", 81, -85, 28, 66, 32, 3), poly("door", [[94, -55.9, 0], [104, -55.9, 0], [104, -55.9, 20], [94, -55.9, 20]]), poly("glass", [[114, -55.9, 10], [134, -55.9, 10], [134, -55.9, 20], [114, -55.9, 20]]));
const gantry = (x, hw, h) => { const post = (y) => box("steel", x - 3, y - 3, 0, 6, 6, h) + line("brace", [[x + 3, y - 3, 6], [x + 3, y + 3, 24], [x + 3, y - 3, 42], [x + 3, y + 3, 60]]); return post(-hw) + post(hw) + box("steel", x - 3, -hw - 5, h, 6, hw * 2 + 10, 6); };
// Along the yard, x runs with the power: line gantry, arresters, disconnects, breakers, bus tubes, transformer, regulators, recloser, feeder gantry.
const py = [-30, 0, 30], X = { in: -148, arr: -130, d1: -113, d2: -90, brk: -62, b1: -34, b2: -2, tx: 16, reg: 104, rec: 131, out: 154 };
out.push(gantry(X.in, 46, 84), ...[-46, 46].map((y) => line("rod", [[X.in, y, 90], [X.in, y, 112]])));
py.forEach((y) => out.push(lat("porc", shedProf(16, 2.8, 6), [X.in, y, 67], [0, 0, 1])));
// surge arresters: ribbed columns, each with its own wire down to ground
py.forEach((y) => out.push(box("steel", X.arr - 2.5, y - 2.5, 0, 5, 5, 14), lat("arrest", shedProf(24, 3.4, 7), [X.arr, y, 14], [0, 0, 1]), line("gndw", [[X.arr + 3, y + 3, 14], [X.arr + 3, y + 3, 0]])));
// disconnect switches: two post insulators and a flat blade per phase, drawn closed
py.forEach((y) => { for (const x of [X.d1, X.d2]) out.push(box("steel", x - 2, y - 2, 0, 4, 4, 13)); out.push(box("steel", X.d1 - 4, y - 3, 13, X.d2 - X.d1 + 8, 6, 3)); for (const x of [X.d1, X.d2]) out.push(ins(x, y, 16, 17, 2.8, 5)); out.push(line("blade0", [[X.d1, y, 34.5], [X.d2, y, 34.5]]), line("blade", [[X.d1, y, 34.5], [X.d2, y, 34.5]]), box("copper", X.d2 - 2.2, y - 2, 33, 4.4, 4, 4, { r: .3 }), box("steel", X.d1 - 2, y - 2, 33, 4, 4, 3, { r: .3 })); });
py.forEach((y) => { const x = X.brk; out.push(box("conc", x - 11, y - 7, 0, 22, 14, 4), box("steel", x - 8, y - 5, 4, 16, 10, 16, { b: .5 }), ins(x, y, 20, 18, 3.4, 5), lat("tank", [[0, 4.4], [1, 5], [27, 5], [28, 4.4]], [x - 14, y, 42], [1, 0, 0]), dots([[x - 5, y + 5.1, 14], [x + 5, y + 5.1, 14]])); });
// bus tubes on post insulators
py.forEach((y) => { for (const x of [X.b1, X.b2]) out.push(box("steel", x - 2, y - 2, 0, 4, 4, 22), ins(x, y, 22, 20, 3, 6)); out.push(lat("bustube", [[0, 1.2], [.8, 2], [41.200, 2], [42, 1.2]], [X.b1 - 5, y, 44], [1, 0, 0])); });
{ const x = X.tx; out.push(box("conc", x, -40, 0, 66, 80, 4), box("tank", x + 8, -32, 4, 48, 60, 46, { b: 1, inner: seam(x + 8, -32, 48, 60, 12) + seam(x + 8, -32, 48, 60, 45) }));
  for (let i = 0; i < 7; i++) out.push(box("tank", x + 11 + i * 6.2, 28, 10, 3.6, 10, 34, { r: .5 }));
  out.push(poly("plate", [[x + 56.1, 8, 26], [x + 56.1, -8, 26], [x + 56.1, -8, 36], [x + 56.1, 8, 36]]), dots([[x + 56.2, 6, 34], [x + 56.2, -6, 34], [x + 56.2, 6, 28], [x + 56.2, -6, 28]], .5)); }
const hv = [-22, -2, 18];
hv.forEach((y) => out.push(ins(X.tx + 18, y, 50, 28, 3.6, 8)));
hv.forEach((y) => out.push(ins(X.tx + 46, y, 50, 13, 2.4, 4)));
out.push(cyl("tank", X.tx + 32, -26, 50, 1.6, 12, 12), cyl("tank", X.tx + 32, 14, 50, 1.6, 12, 12), lat("tank", [[0, 4], [1, 6], [51, 6], [52, 4]], [X.tx + 32, -31, 67], [0, 1, 0]));
// voltage regulators: one can per phase, two bushings each
const ry = [-26, 0, 26];
out.push(box("conc", X.reg - 13, -39, 0, 26, 78, 3));
ry.forEach((y) => out.push(cyl("tank", X.reg, y, 3, 9, 34, 28), cyl("tank", X.reg, y, 37, 9.8, 2, 28), ins(X.reg - 4.500, y, 39, 11, 2.2, 4), ins(X.reg + 4.500, y, 39, 11, 2.2, 4), poly("plate", [[X.reg + 9.2, y + 2.5, 18], [X.reg + 9.2, y - 2.5, 18], [X.reg + 9.2, y - 2.5, 26], [X.reg + 9.2, y + 2.5, 26]])));
// recloser: one tank on a stand, three bushings in and three out
const cy = [-9, 0, 9];
out.push(box("steel", X.rec - 2, -11, 0, 4, 3, 18), box("steel", X.rec - 2, 8, 0, 4, 3, 18), box("blue", X.rec - 6, -14, 18, 12, 28, 15, { r: 1.5, b: .6 }));
cy.forEach((y) => out.push(ins(X.rec - 3.5, y, 33, 9, 1.8, 3))); cy.forEach((y) => out.push(ins(X.rec + 3.5, y, 33, 9, 1.8, 3)));
const ly = [-20, 0, 20], outWires = [];
["a", "b", "c"].forEach((ph, i) => { const j = 2 - i, w = (a, b, s, c) => outWires.push(lw(ph, sag(a, b, s, 8), c));
  w([X.in, py[i], 66], [X.arr, py[i], 39], 2); w([X.arr, py[i], 39], [X.d1, py[i], 35], 2); w([X.d2, py[i], 35], [X.brk - 14, py[i], 43], 1.5); w([X.brk + 14, py[i], 43], [X.b1 - 5, py[i], 44], 1.5); w([X.b2 + 3, py[i], 45], [X.tx + 18, hv[i], 79], 3);
  w([X.tx + 46, hv[j], 64], [X.reg - 4.5, ry[j], 51], 2, "mv"); w([X.reg + 4.5, ry[j], 51], [X.rec - 3.5, cy[j], 43], 2, "mv"); w([X.rec + 3.5, cy[j], 43], [X.out, ly[j], 50], 2, "mv"); });
out.push(...outWires, gantry(X.out, 30, 60));
ly.forEach((y) => out.push(lat("porc", shedProf(8, 2.4, 3), [X.out, y, 51], [0, 0, 1])));
pin("rods", [X.in, -46, 114]); pin("sarr", [X.arr, 34, 14]); pin("disc", [(X.d1 + X.d2) / 2, -30, 46]); pin("brk", [X.brk, 34, 14]); pin("tube", [(X.b1 + X.b2) / 2, -30, 56]); pin("subx", [X.tx + 32, 28, 34]); pin("reg", [X.reg, 26, 20]); pin("recl", [X.rec + 2, -8, 38]);
out.push(`<g class="nearfence">${fence([164, -89], [164, 89])}${fence([-164, 89], [164, 89], 14)}</g>`);

// spans between islands
const span = (ph, a, b, s, c) => out.push(wire(ph, sag(a, b, s, 22), c));
["a", "b", "c"].forEach((ph, i) => {
  const t1 = g("corr", [T[0][0], T[0][1] + ty[i], tz[i]]), t2 = g("corr", [T[1][0], T[1][1] + ty[i], tz[i]]);
  span(ph, g("plant", [92, gsuY[i], 68]), t1, 7); span(ph, t1, t2, 9);
});
out.push(`<path class="shield" d="${gpath(sag(g("corr", [-50, 50, 176]), g("corr", [50, -50, 176]), 6))}"/>`);

/* ---------- neighbourhood ---------- */
O = ISL.hood;
out.push(slab("grass", 500, 420, 12));
out.push(poly("road", [[60, -210], [132, -210], [132, 210], [60, 210]]), line("kerb", [[60, -210], [60, 210]]), line("kerb", [[132, -210], [132, 210]]));
for (let y = -200; y < 200; y += 34) out.push(poly("dash", [[94.5, y], [97.5, y], [97.5, y + 18], [94.5, y + 18]]));
out.push(poly("walk", [[-20, 66], [60, 66], [60, 100], [-20, 100]]));
const hood = [];
const H0 = (x, y, s) => hood.push([D(x, y), s]);
for (const [x, y, s] of [[-222, -160, 1.1], [-165, -185, .9], [-95, -172, 1.15], [-20, -165, .8], [25, -190, 1], [-228, -80, .8], [222, 165, .9], [222, -150, .8], [-225, 190, .75], [225, 60, .6]]) H0(x, y, tree(x, y, s));
// house
{ let r = box("conc", -190, -72, 0, 184, 136, 3, { r: 1 });
  r += box("wall", -180, -60, 3, 160, 120, 75);
  const gx = -20;
  r += poly("gable", [[gx, -60, 78], [gx, 60, 78], [gx, 0, 131]]);
  r += line("clap", [[gx, -60, 78], [gx, 60, 78]]);
  for (const [y, z] of [[-34, 26], [-34, 26]].slice(0, 1)) r += poly("frame", [[gx + .3, y - 13, z], [gx + .3, y + 13, z], [gx + .3, y + 13, z + 32], [gx + .3, y - 13, z + 32]]) + poly("win", [[gx + .4, y - 11, z + 2], [gx + .4, y + 11, z + 2], [gx + .4, y + 11, z + 30], [gx + .4, y - 11, z + 30]]) + line("mull2", [[gx + .5, y, z + 2], [gx + .5, y, z + 30]]) + line("mull2", [[gx + .5, y - 11, z + 16], [gx + .5, y + 11, z + 16]]);
  r += poly("frame", [[gx + .3, -14, 86], [gx + .3, 6, 86], [gx + .3, 6, 108], [gx + .3, -14, 108]]) + poly("win", [[gx + .4, -12, 88], [gx + .4, 4, 88], [gx + .4, 4, 106], [gx + .4, -12, 106]]) + line("mull2", [[gx + .5, -4, 88], [gx + .5, -4, 106]]);
  // cut-open garage: floor, far wall, stubs
  r += box("conc", -184, 60, 0, 154, 96, 4) + box("wall", -184, 60, 4, 4, 96, 58);
  r += poly("inwall", [[-180, 60.2, 4], [-30, 60.2, 4], [-30, 60.2, 78], [-180, 60.2, 78]]);
  r += line("skirt", [[-180, 60.4, 7], [-30, 60.4, 7]]);
  // roof
  const rz = (y) => 133 - Math.abs(y) * .89;
  r += poly("roofA", [[-188, 0, 133], [-12, 0, 133], [-12, 68, rz(68)], [-188, 68, rz(68)]]);
  for (let i = 1; i < 9; i++) r += line("shing", [[-188, i * 7.5, rz(i * 7.5)], [-12, i * 7.5, rz(i * 7.5)]]);
  r += poly("fascia", [[-12, 0, 133], [-12, 68, rz(68)], [-12, 68, rz(68) - 4], [-12, 0, 128]]) + poly("fascia", [[-12, 0, 133], [-12, -68, rz(68)], [-12, -68, rz(68) - 4], [-12, 0, 128]]) + poly("fascia2", [[-188, 68, rz(68)], [-12, 68, rz(68)], [-12, 68, rz(68) - 4], [-188, 68, rz(68) - 4]]);
  r += box("brick", -150, 12, 112, 16, 14, 34) + box("conc", -152, 10, 146, 20, 18, 3);
  // panel, conduit, outlet, branch circuits
  r += line("conduit", [[-43, 60.6, 62], [-43, 60.6, 70], [-30, 60.6, 70]]);
  r += box("panel", -52, 60.4, 26, 18, 4, 36, { r: .5 }) + poly("panelin", [[-49.5, 64.5, 29], [-36.5, 64.5, 29], [-36.5, 64.5, 59], [-49.5, 64.5, 59]]);
  for (let i = 0; i < 7; i++) r += poly("brkr", [[-48.6, 64.6, 31 + i * 3.6], [-43.6, 64.6, 31 + i * 3.6], [-43.6, 64.6, 33.4 + i * 3.6], [-48.6, 64.6, 33.4 + i * 3.6]]) + poly("brkr", [[-42.4, 64.6, 31 + i * 3.6], [-37.4, 64.6, 31 + i * 3.6], [-37.4, 64.6, 33.4 + i * 3.6], [-42.4, 64.6, 33.4 + i * 3.6]]);
  r += line("conduit", [[-52, 60.6, 44], [-150, 60.6, 44]]) + line("conduit", [[-102, 60.6, 44], [-102, 60.6, 24]]);
  r += poly("outlet", [[-105, 60.8, 14], [-98.5, 60.8, 14], [-98.5, 60.8, 24.5], [-105, 60.8, 24.5]]) + dots([[-103, 61, 21.8], [-100.6, 61, 21.8], [-103, 61, 17.2], [-100.6, 61, 17.2]], .5);
  // worktop, kettle, lamp, heater
  r += box("wood", -178, 62, 4, 48, 18, 24, { inner: "" }) + box("conc", -180, 61, 28, 52, 20, 2);
  r += `<g class="ld ld-kettle">${lat("steel", [[0, 5], [8, 4.4], [10, 3], [11, 1.2], [12.5, 1.2]], [-150, 71, 30], [0, 0, 1])}${[0, 3, 6].map((o) => line("steam", [[-152 + o, 71, 45], [-150 + o, 71, 49], [-153 + o, 71, 53], [-150 + o, 71, 58]])).join("")}</g>`;
  r += `<g class="ld ld-lights">${line("cord", [[-100, 100, 62], [-100, 100, 78]])}${cyl("steel", -168, 71, 30, 3, 2, 14)}${line("cord", [[-168, 71, 32], [-168, 71, 44]])}${lat("lamp", [[0, 7], [9, 4]], [-168, 71, 42], [0, 0, 1])}</g>`;
  r += `<g class="ld ld-heater">${box("steel", -124, 66, 4, 14, 6, 16, { r: 1 })}${[0, 1, 2].map((i) => line("bar", [[-122.5, 72.2, 8 + i * 4], [-111.5, 72.2, 8 + i * 4]])).join("")}</g>`;
  // car and charger
  r += box("steel", -78, 60.4, 28, 9, 4, 14, { r: 1 }) + `<g class="ld ld-ev">${poly("evled", [[-76, 64.6, 37], [-71, 64.6, 37], [-71, 64.6, 39.5], [-76, 64.6, 39.5]])}</g>`;
  for (const x of [-132, -86]) r += lat("tyre", [[0, 6.5], [4, 6.5]], [x, 138, 10.5], [0, 1, 0]);
  r += box("car", -148, 102, 9, 78, 38, 14, { r: 5, b: 1 }) + box("carglass", -130, 105, 23, 42, 32, 11, { r: 4 }) + box("car", -128, 107, 34, 38, 28, 1.6, { r: 4 });
  for (const x of [-132, -86]) r += lat("tyre", [[0, 6.5], [2.6, 6.5], [2.6, 3], [3, 3]], [x, 139, 10.5], [0, 1, 0]);
  r += line("cable", [[-73, 64.6, 28], [-72, 70, 12], [-70, 84, 6], [-72, 98, 8], [-73, 102, 17]]);
  r += box("wall", -30, 60, 4, 4, 96, 7) + box("wall", -184, 152, 4, 158, 4, 7);
  // service on the gable wall: mast, meter, conduit down
  r += line("mast", [[-17.5, 34, 58], [-17.5, 34, 88]]);
  for (const z of [66, 80]) r += line("strap", [[-17, 31, z], [-17, 37, z]]);
  r += lat("steel", [[0, 1.6], [1, 3.4], [5, 3.4], [8, 1.4]], [-16.5, 34, 86], [.55, 0, .84]);
  r += box("steel", -20, 27, 36, 5, 14, 24, { r: .6 });
  r += `<g transform="${face([-14.8, 34, 49])}"><circle r="5.6" class="mring"/><circle r="4.8" class="mglass"/><rect x="-3" y="-.6" width="6" height="2.6" class="mlcd"/><path class="mbar" d="M-3 -2.4H3"/></g>`;
  r += box("steel", -20, 49, 39, 5.5, 8, 10, { r: .6 }) + line("mast", [[-16.5, 41, 44], [-16.5, 49, 44]]);
  // AC condenser
  r += `<g class="ld ld-ac">${box("conc", -16, -52, 0, 30, 28, 3)}${box("steel", -14, -50, 3, 26, 24, 22, { r: 2, b: .6 })}${[0, 1, 2, 3, 4].map((i) => line("vent", [[12.2, -48, 7 + i * 3.6], [12.2, -28, 7 + i * 3.6]])).join("")}<g transform="${(() => { const o = s2([-1, -38, 25.2]), X = s2([0, -38, 25.2]), Y = s2([-1, -37, 25.2]); return `matrix(${[X[0] - o[0], X[1] - o[1], Y[0] - o[0], Y[1] - o[1], o[0], o[1]].map((n) => n.toFixed(4)).join(" ")})`; })()}"><circle r="9" class="fanring"/><path class="fan" d="M0 0L8 2A8 8 0 0 0 7 -4ZM0 0L-5.7 6A8 8 0 0 0 0 8ZM0 0L-2.3 -8A8 8 0 0 0 -7 -4Z"/></g></g>`;
  hood.push([D(-60, 60), r]); }
pin("head", [-16, 34, 100]); pin("meter", [-14, 40, 42]); pin("panel", [-43, 65, 44]); pin("outlet", [-102, 61, 18]);
// poles
const pole = (x, y, o = {}) => { let r = `<path class="iso-halo sm" d="${path([[x - 5, y - 5], [x + 9, y - 5], [x + 9, y + 9], [x - 5, y + 9]], true)}"/>`;
  r += cyl("wood", x, y, 0, 5, 176, 24);
  r += box("wood", x - 36, y + 4, 156, 72, 5, 6, { r: .4 });
  for (const e of [-1, 1]) r += line("strut", [[x + e * 22, y + 9.2, 157], [x + e * 3, y + 5.2, 140]]);
  r += dots([[x, y + 9.1, 159], [x + 22, y + 9.2, 158.5], [x - 22, y + 9.2, 158.5]], .7);
  for (const dx of [-32, 14, 32]) r += ins(x + dx, y + 6.5, 162, 12, 3.2, 3);
  r += line("strut", [[x + 4, y + 2, 126], [x + 21, y + 2, 126]]) + ins(x + 20, y + 2, 126, 6, 2.2, 2);
  r += line("strap", [[x - 5, y + 3, 62], [x + 5, y + 3, 62]]);
  return r; };
const cutout = (x, y, z) => { // bracket, porcelain body, fuse tube (shut and dropped)
  return line("strut", [[x + 20, y - 4, z + 8], [x + 2, y - 1, z + 8]]) + ins(x + 1, y - 1, z, 17, 2.7, 5) + line("clip", [[x + 1, y - 1, z + 17], [x - 2.5, y + 4, z + 17]]) + line("clip", [[x + 1, y - 1, z], [x - 2.5, y + 4, z]]) +
    `<g class="shut">${line("tube", [[x - 2.5, y + 4, z + 1], [x - 2.5, y + 4, z + 16]])}</g><g class="open">${line("tube", [[x - 2.5, y + 4, z], [x - 9, y + 12, z - 12]])}</g>`; };
const A = [168, -70], B = [168, -196], C = [168, 118];
H0(B[0], B[1], pole(...B));
{ const [x, y] = A; let r = pole(x, y);
  r += line("gndw", [[x + 3, y + 4.5, 88], [x + 3, y + 4.5, 0]]);
  r += box("steel", x - 5, y + 4, 92, 10, 6, 4) + box("steel", x - 5, y + 4, 112, 10, 6, 4);
  r += lat("tank", [[0, 12.4], [1, 13.4], [30, 13.4], [30, 14.4], [33, 14.4], [36, 9]], [x + 1, y + 23, 86], [0, 0, 1]);
  r += line("rib2", G.arcPoints ? [] : []) + ins(x - 5, y + 23, 121, 12, 2.6, 4) + line("tank2", [[x - 5, y + 23, 121], [x - 5, y + 23, 122]]);
  r += lat("arrest", shedProf(15, 2.5, 5), [x + 8, y + 30, 119], [0, 0, 1]);
  for (const dy of [-6, 0, 6]) r += lat("copper", [[0, 1.4], [4, 1.4]], [x - 11.5, y + 23 + dy, 108], [-1, 0, 0]);
  r += box("steel", x + 5, y + 33.5, 98, 7, 1.4, 8, { r: .2 });
  r += `<g class="cA">${cutout(x - 26, y + 6, 134)}</g>`;
  H0(x, y + 14, r); }
{ const [x, y] = C; let r = pole(x, y);
  r += box("conc", x - 5, 196, 0, 10, 10, 2) + `<path class="w guyw" d="${path([[x, y + 3, 150], [x, 201, 2]])}"/>` + line("guard", [[x, y + 3 + 80 * .66, 150 - 148 * .66], [x, 201, 2]]);
  r += lat("porc", [[0, 1.4], [1, 2.2], [7, 2.2], [8, 1.4]], [x, y + 3 + 80 * .2, 150 - 148 * .2], [0, 80, -148]);
  H0(x, y, r); }
H0(34, 136, tree(34, 136, .7));
out.push(sorted(hood));
pin("line", [168 - 32, 10, 170]); pin("ins", [A[0] + 32, A[1] + 6, 178]); pin("cut", [A[0] - 34, A[1] + 8, 142]); pin("arr", [A[0] + 13, A[1] + 32, 131]); pin("xfm", [A[0] + 4, A[1] + 37, 100]);
pin("guy", [168, 172, 46]); pin("com", [163, 30, 59]); pin("gnd", [A[0] + 3, A[1] + 5, 14]);
// overhead conductors
const dx = [-32, 14, 32];
const bPole = dx.map((d) => g("hood", [B[0] + d, B[1] + 6.5, 175]));
["a", "b", "c"].forEach((ph, i) => { span(ph, g("sub", [X.out, ly[2 - i], 50]), bPole[i], 8, "mv"); });
["a", "b", "c"].forEach((ph, i) => { const y = [B, A, C].map((q) => [q[0] + dx[i], q[1] + 6.5, 175]); out.push(lw(ph, sag(y[0], y[1], 6), "mv"), lw(ph, sag(y[1], y[2], 8, 18), "mv")); });
out.push(lw("n", sag([B[0] + 20, B[1] + 2, 132], [A[0] + 20, A[1] + 2, 132], 5), "mv"), lw("n", sag([A[0] + 20, A[1] + 2, 132], [C[0] + 20, C[1] + 2, 132], 7), "mv"));
for (const o of [0, 5]) out.push(`<path class="comm" d="${path(sag([163, -207, 62 - o], [163, A[1] + 2, 62 - o], 4))}"/><path class="comm" d="${path(sag([163, A[1] + 2, 62 - o], [163, C[1] + 2, 62 - o], 5))}"/>`);
// tap: conductor, cutout, transformer
{ const [x, y] = A; out.push(lw("a", [[x - 32, y + 6.5, 175], [x - 34, y + 8, 160], [x - 25, y + 5, 152]], "mv thin"), lw("a", [[x - 28.5, y + 10, 134], [x - 22, y + 14, 126], [x - 10, y + 22, 128], [x - 5, y + 23, 134]], "mv thin dn"));
  out.push(`<path class="w thin" d="${path([[x - 5, y + 23, 134], [x + 2, y + 27, 140], [x + 8, y + 30, 135]])}"/>`);
  const e = [-17.5, 34, 90]; ["l1", "n", "l2"].forEach((ph, i) => { const o = (i - 1) * 6, a = [x - 16, y + 23 + o, 108], q = [e[0] + 6, e[1] + (i - 1) * 2, e[2] + 2]; const s = sag(a, q, 7, 18); out.push(lw(ph, [...s, [e[0] + 5, e[1] + (i - 1) * 1.6, e[2] - 5], [e[0] + 1.5, e[1] + (i - 1), e[2] + 1]], "lv dn")); }); }
pin("drop", [70, -5, 98]);
// house flows: meter to panel, panel to outlet
O = ISL.hood;
out.push(lw("l1", [[-15.5, 41, 45], [-15.5, 49, 45]], "lv dn"), lw("l2", [[-15.5, 41, 43], [-15.5, 49, 43]], "lv dn"));
out.push(lw("l1", [[-52, 60.7, 44.6], [-102, 60.7, 44.6], [-102, 60.7, 25]], "lv dn hid"));
const lab = (id, t, isl, p) => { O = ISL[isl]; const [a, b] = s2(p); return { id, t, x: f1(a), y: f1(b) }; };
const lab0 = [lab("plant", "Power plant", "plant", [-60, 124]), lab("corr", "Transmission", "corr", [10, 138]), lab("sub", "Substation", "sub", [172, 20]), lab("hood", "Your street", "hood", [70, 250])];
/* ---------- an underground supply: its own small system. The front of the ground is cut away to show the cables ---------- */
O = ISL.under;
{ const cx = 44; // the cut face
  out.push(`<path class="iso-halo" d="${k.haloOf({ x: O[0] - 132, y: O[1] - 92, w: 264, d: 184, r: 4 }, -40, 10, P)}"/>`, box("soil", -132, -92, -40, 264, 184, 10, { r: 4 }), box("soil", -132, -92, -30, 264, 92 + cx, 27, { r: 2 }), box("grass", -132, -92, -3, 264, 92 + cx, 3, { r: 2 }));
  for (const [x, z] of [[-90, -12], [-8, -25], [60, -24], [92, -10], [112, -20]]) out.push(ball("conc", [x, cx, z], 2.4));
  const it = [], put = (x, y, r) => it.push([D(x, y), r]), px = -104, y1 = -70, y2 = 32;
  const post = (y) => { let r = cyl("wood", px, y, 0, 3.6, 112, 18) + box("wood", px - 24, y + 3, 100, 48, 4, 5, { r: .4 }); for (const d of [-20, 0, 20]) r += ins(px + d, y + 5, 105, 9, 2.6, 3); return r; };
  put(px, y1, post(y1)); for (const [x, y, q] of [[-50, -66, .8], [-10, -74, .6], [118, -78, .7]]) put(x, y, tree(x, y, q));
  // the house
  { const a = 34, b = 120, c = -62, d = 26, h = 46, m = (c + d) / 2, rg = 82; let r = box("conc", a - 4, c - 4, 0, b - a + 8, d - c + 8, 2) + box("wall", a, c, 2, b - a, d - c, h);
    r += poly("gable", [[b, c, h + 2], [b, d, h + 2], [b, m, rg]]) + poly("roofA", [[a - 5, m, rg + 1], [b + 5, m, rg + 1], [b + 5, d + 6, h - 3], [a - 5, d + 6, h - 3]]) + poly("fascia", [[b + 5, m, rg + 1], [b + 5, d + 6, h - 3], [b + 5, d + 6, h - 6], [b + 5, m, rg - 3]]) + poly("fascia", [[b + 5, m, rg + 1], [b + 5, c - 6, h - 3], [b + 5, c - 6, h - 6], [b + 5, m, rg - 3]]) + poly("fascia2", [[a - 5, d + 6, h - 3], [b + 5, d + 6, h - 3], [b + 5, d + 6, h - 6], [a - 5, d + 6, h - 6]]);
    const win = (p) => poly("win uw", p); r += win([[84, d + .3, 16], [106, d + .3, 16], [106, d + .3, 34], [84, d + .3, 34]]) + line("mull2", [[95, d + .4, 16], [95, d + .4, 34]]) + win([[b + .3, -8, 16], [b + .3, 12, 16], [b + .3, 12, 34], [b + .3, -8, 34]]) + line("mull2", [[b + .4, 2, 16], [b + .4, 2, 34]]) + poly("panelin", [[b + .3, -40, 2], [b + .3, -24, 2], [b + .3, -24, 34], [b + .3, -40, 34]]);
    r += box("steel", 50, d, 18, 14, 5, 20, { r: .6 }) + `<g transform="${face([57, d + 5.2, 30], "y")}"><circle r="5" class="mring"/><circle r="4.2" class="mglass"/></g>` + line("conduit big", [[57, d + 3, 0], [57, d + 3, 18]]); put(77, -18, r); }
  // the transformer, front panel laid out like David's picture: fx, fz are fractions of the front, from its lower left corner
  const a = -62, w = 80, fy = 34, z0 = 4, h = 54, FX = (f) => a + f * w, FZ = (f) => z0 + f * h, on = (e, pts) => pts.map(([x, z]) => [FX(x), fy + e, FZ(z)]), rect = (x, z, dx, dz, e) => on(e, [[x - dx, z - dz], [x + dx, z - dz], [x + dx, z + dz], [x - dx, z + dz]]);
  { let r = box("conc", a - 6, -6, 0, w + 12, 47, z0) + box("pad", a, 0, z0, w, fy, h, { r: .6 }) + box("pad", a - 2, -2, z0 + h, w + 4, fy + 4, 4, { r: 1, b: .8 });
    r += poly("padin", rect(.5, .48, .46, .43, .2)) + line("padbar", on(.6, [[.63, .91], [.49, .34], [.49, .05]]));
    for (const x of [.015, .985]) for (const z of [.2, .8]) r += poly("padst", rect(x, z, .012, .05, .4));
    const plate = (x, z, q) => poly("padst", rect(x, z, q, q * w / h, .4)), dial = (x, z, q, c) => lat(c, [[0, q], [1.6, q]], [FX(x), fy, FZ(z)], [0, 1, 0]);
    r += plate(.16, .76, .042) + dial(.16, .76, 2.2, "brass") + dial(.376, .82, 1.9, "steel") + dial(.3, .64, 2.4, "tyre") + line("padw", on(1.8, [[.3, .64], [.33, .675]])) + dial(.3, .165, 2.2, "tyre") + line("padw", on(1.8, [[.3, .165], [.3, .205]]));
    for (const x of [.5, .69, .83]) r += dial(x, .76, 3.7, "steel") + lat("wall", [[0, 3], [.4, 3]], [FX(x), fy + 1.6, FZ(.76)], [0, 1, 0]) + line("padn", [[FX(x), fy + 2.2, FZ(.76)], [FX(x) + 1.6, fy + 2.2, FZ(.8)]]);
    r += poly("padst", rect(.6, .19, .065, .065, .4)) + poly("padst", rect(.13, .1, .03, .02, .4)) + poly("padst", rect(.92, .08, .025, .02, .4));
    for (const [x, z] of [[.16, .51], [.3, .35]]) r += plate(x, z, .05) + lat("tyre", [[0, 3.2], [5, 3], [8, 2.6], [9, 1.4]], [FX(x), fy + .4, FZ(z)], [0, 1, 0]) + line("elbow", [[FX(x), fy + 6, FZ(z)], [FX(x), fy + 6, 2]]);
    r += poly("padst", rect(.72, .41, .012, .12, .4)); for (const [x, z] of [[.84, .576], [.72, .41], [.84, .244]]) r += poly("padcu", rect(x, z, .043, .064, .5)) + box("copper", FX(x) - .7, fy, FZ(z) - 2.4, 1.4, 5, 4.8, { r: .1 });
    put(a + w / 2, fy / 2, r); }
  { let r = post(y2) + cutout(px - 18, y2 + 4, 82) + line("conduit big", [[px, y2 + 5, 0], [px, y2 + 5, 72]]) + lat("steel", [[0, 2], [5, 3], [7, 1]], [px, y2 + 5, 71], [0, 0, 1]); put(px, y2, r); }
  out.push(sorted(it));
  // street wires, then the tapped phase: cutout, riser, buried cable, elbow
  ["a", "b", "c"].forEach((ph, i) => { const x = px + (i - 1) * 20; out.push(lw(ph, sag([x, -92, 113], [x, y1 + 5, 114], 1), "mv"), lw(ph, sag([x, y1 + 5, 114], [x, y2 + 5, 114], 7), "mv")); });
  out.push(lw("a", [[px - 20, y2 + 5, 114], [px - 21, y2 + 5, 106], [px - 17, y2 + 3, 100]], "mv thin"), lw("a", [[px - 20, y2 + 8, 82], [px - 10, y2 + 7, 72], [px, y2 + 5, 78], [px, y2 + 5.6, 0], [px, cx + .4, 0], [px, cx + .4, -20], [FX(.16), cx + .4, -20], [FX(.16), cx + .4, 0], [FX(.16), fy + 7, 4], [FX(.16), fy + 7, FZ(.51)]], "mv thin uin"));
  // out of H1B and on to the next box
  out.push(lw("a", [[FX(.3), fy + 7, FZ(.35)], [FX(.3), fy + 7, 4], [FX(.3), cx + .4, 0], [FX(.3), cx + .4, -25], [132, cx + .4, -25]], "mv thin unx"));
  [["l1", .93, .576, 0], ["n", .72, .41, 2], ["l2", .84, .244, 1]].forEach(([ph, x, z, i]) => { const X = FX(x), Z = -7 - i * 3; out.push(lw(ph, [[FX(ph === "n" ? .72 : .84), fy + 4, FZ(z)], [X, fy + 6, FZ(z) - 2], [X, fy + 6, 4], [X, cx + .4, 0], [X, cx + .4, Z], [54 + i * 3, cx + .4, Z], [54 + i * 3, cx + .4, 0], [54 + i * 3, 30, 0], [54 + i * 3, 30, 18]], "lv thin udn")); });
  pin("rise", [px, y2 + 6, 52]); pin("ucab", [-74, cx, -20]); pin("pad", [-20, 36, 58]); pin("ulat", [57, 32, 48]); }
/* ---------- the HVDC system: separate from everything above, joined to it by nothing ---------- */
{ // put the world point (0, 0) of this group at a chosen place in the drawing
  const TX = 1186, TY = 236; O = [0, 0]; const [a0, b0] = s2([0, 0]), [a1, b1] = s2([1, 0]), dx = (TX - a0) / (a1 - a0), dy = (TY - b0) / (b1 - b0); ISL.dc = [(dx + dy) / 2, (dy - dx) / 2]; }
O = ISL.dc;
const at0 = (X, Y, fn) => { const was = O; O = [was[0] + X, was[1] + Y]; const r = fn(); O = was; return r; };
{ /* the sea. Seabed at -36, surface at -3 */
  const h = 95, b = -36, z = -3; out.push(`<path class="iso-halo" d="${k.haloOf({ x: O[0] - h, y: O[1] - h, w: 190, d: 190, r: 4 }, b - 14, 14, P)}"/>`, box("powder", -h, -h, b - 14, 190, 190, 14, { r: 4 }));
  out.push(ball("leaf", [-60, 70, b + 1], 4), ball("conc", [40, 74, b + 1], 5), ball("conc", [52, 66, b], 3), ball("conc", [-74, 20, b], 3));
  const px = 14, py = 22, legs = [[-17, -13], [17, -13], [-17, 13], [17, 13]], tb = [[-66, -62], [-8, -70], [52, -66], [-70, 0]];
  for (const [x, y] of tb) out.push(cyl("steel", x, y, b, 2.4, z - b, 14)); for (const [a, c] of legs) out.push(cyl("brass", px + a, py + c, b, 1.8, z - b, 10));
  tb.forEach(([x, y]) => ["a", "b", "c"].forEach((ph, i) => { const o = (i - 1) * 2.4; out.push(lw(ph, [[x + 3, y + 3 + o, b + 1], [px - 6 + o, y + 3 + o, b + 1], [px - 6 + o, py - 6, b + 1], [px - 6 + o, py - 6, z]], "thin")); }));
  const run = (e) => [[px + 12, py + e, z], [px + 16, py + e, b + 18], [px + 24, py + e, b + 3], [px + 40, py + e * .8, b + 1.5], [h, py + e * .8, b + 1.5]];
  out.push(lw("dp", run(-5)), lw("dm", run(5))); pin("sea", [68, py, b + 4]);
  out.push(poly("sea1", [[-h, h, b], [h, h, b], [h, h, z], [-h, h, z]]), poly("sea2", [[h, -h, b], [h, h, b], [h, h, z], [h, -h, z]]), poly("sea3", [[-h, -h, z], [h, -h, z], [h, h, z], [-h, h, z]]));
  for (const [x, y] of tb) { out.push(cyl("wall", x, y, z, 2, 66, 14), box("wall", x - 3, y - 2.5, z + 66, 10, 5, 5)); const [a, c] = s2([x + 8, y, z + 68.5]); out.push(`<g transform="translate(${f1(a)} ${f1(c)})"><g class="spin">${[0, 120, 240].map((d) => `<path d="M-1.5 0L0 -${f1(34 * u)}L1.9 0Z" fill="#f3f0e6" stroke="#22363f" stroke-width=".4" transform="rotate(${d})"/>`).join("")}</g><circle r="2.2" fill="#d7e2e4" stroke="#22363f" stroke-width=".4"/></g>`); }
  pin("wind", [-8, -70, 52]);
  for (const [a, c] of legs) out.push(cyl("brass", px + a, py + c, z, 1.8, 16, 10)); const t = z + 16;
  out.push(box("steel", px - 24, py - 19, t, 48, 38, 3), box("wall", px - 19, py - 15, t + 3, 34, 30, 19), box("roofc", px - 18, py - 14, t + 22, 32, 28, 1), box("duct", px - 13, py - 9, t + 23, 9, 12, 4), box("duct", px + 1, py - 9, t + 23, 9, 12, 4)); pin("conv", [px, py + 10, t + 26]); }
{ /* the land the DC line crosses */
  const LX = 238, LY = 12; at0(LX, LY, () => out.push(slab("grass", 216, 130), tree(-84, -42, .8), tree(-20, -48, 1), tree(74, -44, .7)));
  const e = [-5, 5]; ["dp", "dm"].forEach((p, i) => { const y = 22 + e[i] * .8, Y = LY + e[i] * 1.6; out.push(lw(p, [[95, y, -34.5], [122, y, -20], [133, Y, 0], [152, Y, 1], [156, Y, 4], [156, Y, 26]])); });
  for (const o of e) out.push(cyl("steel", 156, LY + o * 1.6, 0, 1.8, 8, 12), lat("porc", shedProf(18, 3, 6), [156, LY + o * 1.6, 8], [0, 0, 1]));
  const M1 = [226, LY], M2 = [308, LY]; out.push(mast(...M1), mast(...M2), at0(LX, LY, () => tree(-40, 46, .7) + tree(20, 48, .55)));
  [["dp", -1], ["dm", 1]].forEach(([p, s]) => { out.push(lw(p, sag([156, LY + 8 * s, 26], [M1[0], LY + 18 * s, 46], 3)), lw(p, sag([M1[0], LY + 18 * s, 46], [M2[0], LY + 18 * s, 46], 5))); }); pin("dcl", [267, LY, 52]); }
{ /* the receiving station and the town it feeds */
  const RX = 300, RY = 196; at0(RX, RY, () => { out.push(slab("grass", 210, 190), box("gravel", -46, -90, 0, 100, 96, .6, { r: 3 }));
    out.push(box("conc", -34, -76, 0, 76, 48, 2), box("wall", -30, -72, 2, 68, 40, 32), box("roofc", -28, -70, 34, 64, 36, 1.2), box("duct", -20, -62, 35, 12, 16, 5), box("duct", 2, -62, 35, 12, 16, 5), poly("frame", [[38.3, -56, 2], [38.3, -44, 2], [38.3, -44, 18], [38.3, -56, 18]]));
    out.push(box("conc", -14, -20, .6, 36, 22, 2), box("tank", -10, -17, 2.6, 28, 15, 19, { r: 1.5, b: .6 })); for (const x of [-4, 4, 12]) out.push(ins(x, -10, 21, 11, 2, 4)); pin("inv", [4, -52, 40]);
    const blocks = [[-86, 32, 34, 30, 40, "brickc"], [-40, 40, 30, 28, 58, "wall"], [62, 30, 32, 30, 46, "carb"], [-66, 70, 26, 18, 18, "wall"], [44, 68, 40, 20, 24, "brickc"]];
    out.push(sorted(blocks.map(([x, y, w, d, hh, m]) => { let r = box(m, x, y, 0, w, d, hh) + box("roofc", x + 1.5, y + 1.5, hh, w - 3, d - 3, 1); for (let zz = 7; zz < hh - 7; zz += 11) { for (let i = 5; i < w - 6; i += 8) r += `<path fill="#ffdf86" d="${path([[x + i, y + d + .2, zz], [x + i + 4, y + d + .2, zz], [x + i + 4, y + d + .2, zz + 6], [x + i, y + d + .2, zz + 6]], true)}"/>`; for (let i = 5; i < d - 6; i += 8) r += `<path fill="#e6bf62" d="${path([[x + w + .2, y + i, zz], [x + w + .2, y + i + 4, zz], [x + w + .2, y + i + 4, zz + 6], [x + w + .2, y + i, zz + 6]], true)}"/>`; } return [D(x + w / 2, y + d / 2), r]; })));
    out.push(cyl("wood", 14, 34, 0, 2.2, 52, 12), box("wood", 0, 32.5, 45, 28, 3, 3)); ["a", "b", "c"].forEach((ph, i) => { const X = 4 + i * 10; out.push(lw(ph, sag([-4 + i * 8, -10, 32], [X, 34, 50], 3), "thin"), lw(ph, sag([X, 34, 50], [i === 0 ? -24 : i === 1 ? 14 : 64, i === 1 ? 92 : 52, i === 1 ? 26 : 44], 3), "thin")); }); });
  const LY = 12; [["dp", -1], ["dm", 1]].forEach(([p, s]) => out.push(lw(p, sag([308, LY + 18 * s, 46], [RX + 4 - 14 * s, RY - 72, 30], 4)))); }
out.push(`<path d="M1024 60V610" fill="none" stroke="#7f979c" stroke-width="1.6" stroke-dasharray="3 9" stroke-linecap="round"/>`);
const more = [["hvdc", "HVDC system", [1235, 74], 1], ["ac", "AC system", [500, 24], 1], ["under", "Underground supply", [96, 352], 1], ["hvdc", "Offshore wind", [1104, 352]], ["hvdc", "Receiving station", [1345, 480]]].map(([id, t, [x, y], big]) => ({ id, t, x, y, big }));
export const labels = lab0.map((l) => ({ ...l, x: Math.min(905, Math.max(95, l.x)), y: l.id === "plant" ? 256 : l.y })).concat(more);
export { pins };
export const svg = out.join("\n");
