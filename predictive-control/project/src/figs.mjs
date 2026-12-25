// Figures drawn with the anatomy kit. Every function is state in, SVG markup out.
import * as k from "../kit/iso-kit.mjs";
import * as G from "../kit/lathe.mjs";
const S = (p, tone = "mid", o = {}) => k.solidSvg(p, { tone, ...o });
const L = (d, tone = "lo", o = {}) => k.lineSvg(d, { tone, ...o });
const D = (pts, size = 0.45, tone = "mid") => k.dotsSvg(pts, { size, tone });
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const box = (x, y, w, d, r = 1) => ({ x, y, w, d, r });
class Scene {
  constructor(P) { this.P = P; this.items = []; }
  at(pt) { return k.iso(pt, this.P); }
  add(pt, svg, bias = 0) { this.items.push([k.depthOf(pt, this.P) + bias, svg]); return this; }
  slab(plan, z, h, tone = "mid", { bevel = 0.4, extra = "", bias = 0, steps = 3, ...o } = {}) {
    return this.add([plan.x + plan.w / 2, plan.y + plan.d / 2, z + h / 2], S(k.slabOf(plan, z, h, this.P, steps, bevel), tone, o) + extra, bias);
  }
  cyl(x, y, r, z, h, tone = "mid", { bevel = 0, extra = "", bias = 0, steps = 28, ...o } = {}) {
    return this.add([x, y, z + h / 2], S(k.cylinder(x, y, r, z, h, this.P, steps, bevel), tone, o) + extra, bias);
  }
  text(x, y, z, t, size = 5, tone = "mid", along = "x", anchor = "middle") { return k.faceTextSvg(k.topMatrix([x, y], z, this.P, along), t, { size, tone, anchor }); }
  svg() { return this.items.sort((a, b) => a[0] - b[0]).map((i) => i[1]).join(""); }
}
function base(s, plate, h = 10, inset = 18) {
  const P = s.P, far = (a, b) => k.depthOf([...a, 0], P) - k.depthOf([...b, 0], P);
  let out = `<path class="iso-halo" d="${k.haloOf(plate, -h - 6, h, P)}"/>`;
  for (const [x, y] of k.corners(plate, inset).sort(far)) out += S(k.cylinder(x, y, 8, -h - 6, 2, P, 28), "lo") + S(k.cylinder(x, y, 6, -h - 4, 4, P, 28), "mid");
  out += S(k.slabOf(plate, -h, h, P, 8, 1.4), "mid", { inner: L(k.sideSeam(plate, -h + 3, P, 8), "faint") });
  out += L(k.planOutline(k.insetPlan(plate, 4), 0, P, 8), "lo");
  const sc = k.corners(plate, 9);
  return out + L(sc.map(([x, y]) => k.ring(x, y, 2.2, 0, P, 16)).join(""), "lo") + D(sc.map(([x, y]) => s.at([x, y, 0])), 0.5);
}
const wrap = (w, h, label, st, live) => `<svg class="iso-svg" viewBox="0 0 ${w} ${h}" role="img" aria-label="${label}"><g>${st}</g><g data-live>${live}</g></svg>`;

/* ---------- 1. Inverter bench: three change-over levers between two busbars ---------- */
const A = (() => {
  const plate = box(-150, -76, 304, 152, 8);
  const P = k.fitProjection([...k.boxCorners(plate, -16, 0), [134, 40, 90], [-134, -46, 68], [-134, 46, 68]], 680, 430, { pad: 16, azimuth: 50, elevation: 34 });
  return { plate, P, legs: [-42, 0, 42], piv: [-34, 25], len: 41 };
})();
function blade(s, y, angle, on) {
  const F = G.frameOf([A.piv[0], y, A.piv[1]], [0, 1, 0], [1, 0, 0], [0, 0, 1]), c = Math.cos(angle), n = Math.sin(angle);
  const poly = (a, b, t) => [[a, -t], [b, -t], [b, t], [a, t]].map(([u, v]) => [u * c - v * n, u * n + v * c]);
  return S(G.prismOf(F, poly(-3, A.len + 5, 1.5), -3.4, 3.4, s.P), "hi", { lit: true }) + S(G.prismOf(F, poly(A.len * 0.5, A.len * 0.78, 3.4), -5.2, 5.2, s.P), "hi", { lit: true });
}
// st: {throwOf:[0..1 x3], phase:[V x3], Vdc}
export function inverter(st, label, tag) {
  const s = new Scene(A.P), P = A.P, at = (p) => s.at(p);
  let floor = base(s, A.plate);
  // DC link case
  const cs = box(-142, -58, 44, 116, 4);
  s.slab(cs, 0, 46, "mid", { bevel: 1, steps: 5, inner: L(k.sideSeam(cs, 38, P, 5), "faint") + L(k.sideSeam(cs, 6, P, 5), "faint"),
    extra: L(k.planOutline(k.insetPlan(cs, 3.5), 46, P, 5), "faint") + D(k.corners(cs, 7).map(([x, y]) => at([x, y, 46]))) });
  for (const y of [-39, 39]) {
    s.cyl(-120, y, 14, 46, 12, "mid", { bias: 40, bevel: 0.8, inner: L([50, 54].map((z) => k.sideArc(-120, y, 14, z, P, 24)).join(""), "faint"), extra: L(k.ring(-120, y, 10.5, 58, P, 32) + k.lineOnTop([-127.4, y - 7.4], [-112.6, y + 7.4], 58, P) + k.lineOnTop([-127.4, y + 7.4], [-112.6, y - 7.4], 58, P), "lo") });
  }
  const win = box(-130, -19, 20, 38, 1.5);
  s.slab(win, 46, 1.2, "hi", { bias: 42, bevel: 0, extra: s.text(-117, 0, 47.2, `${Math.round(st.Vdc)} V`, 9, "hi", "y") });
  floor += s.svg(); s.items = [];
  // the order below is fixed: leg bases, straps, bar P, bar N, then each lever from far to near
  const put = (x) => { floor += x; }, slab = (b, z, h, tone = "mid", o = {}) => S(k.slabOf(b, z, h, P, 3, o.bevel ?? 0.4), tone, o);
  const names = ["a", "b", "c"];
  A.legs.forEach((y) => {
    const b = box(-72, y - 14, 76, 28, 2);
    put(slab(b, 0, 7, "lo") + L(k.planOutline(k.insetPlan(b, 2), 7, P, 3), "faint") + D(k.corners(b, 4.5).map(([x, yy]) => at([x, yy, 7]))));
    put(slab(box(-30, y - 3, 74, 6, 1), 7, 3, "hi"));
  });
  put(slab(box(-98, -71, 106, 5, 1), 17, 4, "hi"));
  for (const [x, nm, y0] of [[-84, "P", -56], [8, "N", -71]]) {
    for (const y of [y0 + 5, -21, 21, 63]) put(S(k.cylinder(x + 4, y, 4.2, 0, 17, P, 28), "mid", { inner: L([5, 9, 13].map((z) => k.sideArc(x + 4, y, 4.2, z, P, 14)).join(""), "lo") }));
    put(slab(box(x, y0, 8, 68 - y0, 1), 17, 4, "hi") + D([y0 + 5, -21, 21, 63].map((y) => at([x + 4, y, 21])), 0.7, "hi") + s.text(x + 6.4, 56, 21, nm, 7, "hi", "y"));
    if (nm === "P") put(slab(box(-98, 59, 14, 6, 1), 17, 4, "hi"));
    A.legs.forEach((y) => put(slab(box(x + 1, y - 7.6, 6, 2.8, 0.5), 21, 9, "mid", { bevel: 0 })));
  }
  A.legs.forEach((y, n) => {
    const jaws = [-84, 8].map((x) => slab(box(x + 1, y + 4.8, 6, 2.8, 0.5), 21, 9, "mid", { bevel: 0 }));
    s.items.push([-1e6 + n, `<g class="hit" data-leg="${n}">` + slab(box(-40, y - 9.4, 12, 3, 0.8), 7, 23) + blade(s, y, st.throwOf[n] * Math.PI) + jaws.join("") + slab(box(-40, y + 6.4, 12, 3, 0.8), 7, 23) + L(k.sideRing([-34, y + 9.4, 25], 2.6, "y", P), "lo") + D([at([-34, y + 9.4, 25])], 0.7, "hi") + "</g>"]);
    // terminal, coil, resistor
    s.cyl(42, y, 5, 0, 13, "mid", { extra: L(k.ring(42, y, 2.4, 13, P, 16), "lo") + D([at([42, y, 13])], 0.6) });
    s.slab(box(46, y - 2, 10, 4, 0.8), 7, 3, "hi");
    s.cyl(64, y, 12, 0, 3, "mid");
    s.cyl(64, y, 9.6, 3, 21, "mid", { bias: 2, inner: L([5, 7, 9, 11, 13, 15, 17, 19, 21, 23].map((z) => k.sideArc(64, y, 9.6, z, P, 24)).join(""), "lo") });
    s.cyl(64, y, 12, 24, 3, "mid", { bias: 4, extra: L(k.ring(64, y, 9, 27, P, 28), "faint") + s.text(64, y + 3.6, 27, names[n], 11, "hi") });
    s.slab(box(76, y - 2, 6, 4, 0.8), 7, 3, "hi", { bias: 3 });
    for (const x of [83, 101]) s.slab(box(x, y - 5, 4, 10, 0.6), 0, 5, "mid", { bias: -3 });
    s.slab(box(80, y - 6, 28, 12, 1.5), 5, 10, "mid", { bias: 5, extra: L([84, 88, 92, 96, 100, 104].map((x) => k.lineOnTop([x, y - 6], [x, y + 6], 15, P)).join(""), "lo") });
    s.slab(box(108, y - 2, 4, 4, 0.5), 7, 3, "hi", { bias: 5 });
  });
  s.slab(box(111, -56, 6, 112, 1), 7, 4, "hi", { bias: 2, extra: s.text(115.7, 21, 11, "n", 6, "hi", "y") });
  // phase voltage gauges
  A.legs.forEach((y, n) => {
    const z = 44 + (st.phase[n] / 700) * 54, face = 131;
    s.slab(box(120, y - 9, 26, 18, 2), 0, 4, "mid", { bias: 3 });
    let ticks = "";
    for (let i = -4; i <= 4; i++) ticks += k.segment([face, y - 7, 44 + i * 9], [face, y - 7 + (i % 2 ? 2.4 : 4.4), 44 + i * 9], P);
    s.slab(box(128, y - 7, 3, 14, 0.05), 4, 82, "mid", { bias: 6, extra: L(ticks, "mid") + L(k.segment([face, y - 7, 44], [face, y + 7, 44], P), "hi") });
    s.cyl(138, y, 1.2, 4, 82, "mid", { bias: 10, steps: 12 });
    s.cyl(138, y, 5, z - 3, 6, "hi", { bias: 40, lit: true, inner: L(k.sideArc(138, y, 5, z, P, 20), "lit") });
    s.cyl(138, y, 3, 86, 2, "mid", { bias: 42 });
  });
  return wrap(680, 430, label, floor, s.svg());
}

/* ---------- 2 and 3. Current table: the alpha-beta plane as an engraved plate ---------- */
const B = (() => {
  const plate = box(-92, -92, 184, 184, 8);
  const P = k.fitProjection([...k.boxCorners(plate, -17, 0), [-60, -60, 40]], 680, 500, { pad: 16, azimuth: 58, elevation: 52 });
  return { plate, P, u: 9, half: 68 };
})();
// st: {c:[A,A] window centre, i:[], ref:[]|null, pts:[{j,next,g}], pick:j, cols:bool, diamond:number|null, off:[0,0]}
export function table(st, label) {
  const s = new Scene(B.P), P = B.P, { u, half } = B;
  const X = (a) => clamp((a - st.c[0]) * u, -half, half), Y = (b) => clamp(-(b - st.c[1]) * u, -half, half);
  let f = base(s, B.plate, 11, 22);
  const top = box(-half - 3, -half - 3, 2 * half + 6, 2 * half + 6, 2);
  f += S(k.slabOf(top, 0, 1.2, P, 3, 0), "hi");
  let g1 = "", g2 = "";
  for (let n = -7; n <= 7; n++) { const p = n * u, d = k.lineOnTop([p, -half - 3], [p, half + 3], 1.2, P) + k.lineOnTop([-half - 3, p], [half + 3, p], 1.2, P); if (n === 0) g2 += d; else g1 += d; }
  f += L(g1, "faint") + L(g2, "lo");
  // rulers on the two near edges
  const ra = box(-half - 3, 76, 2 * half + 6, 9, 1), rb = box(76, -half - 3, 9, 2 * half + 6, 1);
  f += S(k.slabOf(ra, 0, 3, P, 2, 0.3), "mid") + S(k.slabOf(rb, 0, 3, P, 2, 0.3), "mid");
  let ta = "", tb = "";
  for (let n = -14; n <= 14; n++) { const p = (n * u) / 2, l = n % 2 ? 1.7 : 2.8; ta += k.lineOnTop([p, 76], [p, 76 + l], 3, P); tb += k.lineOnTop([76, p], [76 + l, p], 3, P); }
  f += L(ta + tb, "mid");
  for (const n of [-6, -3, 0, 3, 6]) f += s.text(n * u, 83.6, 3, `${(st.c[0] + n) * (st.k || 1)}`, 4.4, "hi") + k.faceTextSvg(k.topMatrix([83.6, -n * u], 3, P, "y"), `${(st.c[1] + n) * (st.k || 1)}`, { size: 4.4, tone: "hi", anchor: "middle" });
  // knurled feed knobs at the ruler ends
  for (const [x, y] of [[83, 83]]) f += S(k.cylinder(x, y, 5.5, 0, 7, P, 28), "mid") + L(k.knurl(x, y, 5.5, 0, 7, 30, P), "lo") + D([s.at([x, y, 7])], 0.6);
  // engraved working on the plate
  const v0 = st.pts[0].next, h = [X(v0[0]), Y(v0[1])], here = [X(st.i[0]), Y(st.i[1])];
  const clip = `<clipPath id="tb-${st.id}"><path d="${k.onTop([[-half - 3, -half - 3], [half + 3, -half - 3], [half + 3, half + 3], [-half - 3, half + 3]], 1.2, P, true)}"/></clipPath>`;
  let e = clip + `<g clip-path="url(#tb-${st.id})">`;
  if (st.ref) {
    const r = [X(st.ref[0]), Y(st.ref[1])];
    e += L(k.lineOnTop([r[0], r[1]], [r[0], half + 3], 1.2, P) + k.lineOnTop([r[0], r[1]], [half + 3, r[1]], 1.2, P), "mid");
    if (st.diamond) { const q = st.diamond * u; e += `<path class="iso-line diamond" data-tone="lit" d="${k.onTop([[r[0] + q, r[1]], [r[0], r[1] + q], [r[0] - q, r[1]], [r[0], r[1] - q]], 1.2, P, true)}"/>`; }
  }
  e += "</g>";
  e += L(k.lineOnTop(here, h, 1.2, P), "hi");
  for (const c of st.pts) if (c.j > 0 && c.j < 7 && c.j !== st.pick) e += L(k.lineOnTop(h, [X(c.next[0]), Y(c.next[1])], 1.2, P), "lo");
  const pk = st.pts[st.pick] || st.pts[0], tip = [X(pk.next[0]), Y(pk.next[1])], dx = tip[0] - h[0], dy = tip[1] - h[1], len = Math.hypot(dx, dy);
  if (len > 2) { const nx = (-dy / len) * 1.7, ny = (dx / len) * 1.7; e += S(k.extrude([[h[0] + nx, h[1] + ny], [tip[0] + nx, tip[1] + ny], [tip[0] - nx, tip[1] - ny], [h[0] - nx, h[1] - ny]], 1.2, 1.6, P), "hi", { lit: true }); }
  if (st.ref) {
    const r = [X(st.ref[0]), Y(st.ref[1])];
    e += S(k.slabOf(box(r[0] - 4, 74, 8, 5, 0.8), 3, 5, P, 2, 0.3), "hi") + S(k.slabOf(box(74, r[1] - 4, 5, 8, 0.8), 3, 5, P, 2, 0.3), "hi");
  }
  // standing parts
  const tags = [];
  s.cyl(here[0], here[1], 4.6, 1.2, 2.2, "mid", { extra: L(k.ring(here[0], here[1], 2.6, 3.4, P, 20), "lo") + D([s.at([here[0], here[1], 3.4])], 0.8, "hi") });
  for (const c of st.pts) {
    if (c.j === 7) continue;
    const p = [X(c.next[0]), Y(c.next[1])], lit = c.j === st.pick || (c.j === 0 && st.pick === 7), H = st.cols ? clamp(c.g * 6.5, 0.6, 84) : 3;
    const ribs = H > 12 ? L([...Array(Math.floor((H - 1) / 6.5)).keys()].map((n) => k.sideArc(p[0], p[1], 3.6, 2.8 + 6.5 * (n + 1), P, 16)).join(""), lit ? "lit" : "faint") : "";
    s.add([p[0], p[1], 3], `<g class="hit" data-pin="${c.j}">` + S(k.cylinder(p[0], p[1], 5, 1.2, 1.6, P, 24), "mid") + S(k.cylinder(p[0], p[1], 3.6, 2.8, H, P, 24), "hi", { lit }) + L(k.ring(p[0], p[1], 2, 2.8 + H, P, 18), lit ? "lit" : "lo") + ribs + "</g>");
    const a = c.j ? Math.atan2(p[1] - h[1], p[0] - h[0]) : Math.atan2(h[1] - here[1], h[0] - here[0]) , q = [p[0] + Math.cos(a) * 11, p[1] + Math.sin(a) * 11 + 2];
    if (st.cols) { const t = s.at([p[0], p[1], 2.8 + H]); tags.push([t[0], t[1], c.j ? `V${c.j}` : "V0 V7", lit]); }
    else s.items.push([-1e6, k.faceTextSvg(k.topMatrix(q, 1.2, P, "x"), c.j ? `V${c.j}` : "V0 V7", { size: c.j ? 6.4 : 5, tone: "hi", anchor: "middle" })]);
  }
  if (st.ref) {
    const r = [X(st.ref[0]), Y(st.ref[1])];
    s.cyl(r[0], r[1], 3, 1.2, 2, "mid", { bias: -2 });
    s.add([r[0], r[1], 26], S(k.cylinder(r[0], r[1], 0.8, 3.2, 54, P, 10), "hi", { crease: "none" }) + S(G.sphereOf([r[0], r[1], 59], 2.8, P), "hi"), 0.5);
  }
  // tags sit on top of their column, or beside it where two would collide
  const used = []; let tg = "";
  for (const [x, y, t, lit] of tags.sort((a, b) => b[3] - a[3])) {
    const w = t.length > 2 ? 21 : 11, spots = [[0, -8], [-w - 9, 4], [w + 9, 4], [0, -22], [-w - 9, -11], [w + 9, -11]].map(([a, b]) => [x + a, y + b]);
    const q = spots.find((o) => used.every((u) => Math.abs(u[0] - o[0]) > u[2] + w + 2 || Math.abs(u[1] - o[1]) > 13)) || spots[0]; used.push([...q, w]);
    tg += `<text class="tag" x="${q[0].toFixed(1)}" y="${q[1].toFixed(1)}" text-anchor="middle"${lit ? " data-lit" : ""}>${t}</text>`;
  }
  return wrap(680, 500, label, f, e + s.svg() + tg);
}

/* ---------- 4 to 7. Strip chart recorder with a control module on its left ---------- */
const C = (() => {
  const plate = box(-236, -82, 404, 164, 8);
  const P = k.fitProjection([...k.boxCorners(plate, -16, 0), [140, 30, 96], [-200, -40, 60]], 760, 470, { pad: 14, azimuth: 56, elevation: 40 });
  return { plate, P, bed: 30, x0: -124, x1: 76, mid: -12, amp: 2.3, lane: 33 };
})();
// screen point (viewBox units) back to amperes on the table
export function toTable(x, y, c) {
  const o = k.iso([0, 0, 1.2], B.P), a = k.iso([1, 0, 1.2], B.P), b = k.iso([0, 1, 1.2], B.P), m = [a[0] - o[0], a[1] - o[1], b[0] - o[0], b[1] - o[1]], d = m[0] * m[3] - m[1] * m[2], u = x - o[0], v = y - o[1];
  return [c[0] + (u * m[3] - v * m[2]) / d / B.u, c[1] - (v * m[0] - u * m[1]) / d / B.u];
}
export const REC = C;
const tx = (st, t) => C.x0 + ((t - st.t0) / (st.t1 - st.t0)) * (C.x1 - C.x0);
const poly = (pts) => pts.map((p, n) => `${n ? "L" : "M"}${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join("");
export function bridge(st, t) {
  const s = new Scene(C.P), P = C.P, x = clamp(tx(st, t), C.x0, C.x1), n = clamp(Math.round(((t - st.w.t[0]) / (st.w.t[st.w.t.length - 1] - st.w.t[0])) * (st.w.t.length - 1)), 0, st.w.t.length - 1);
  const y = C.mid - clamp(st.w.ia[n], -15, 15) * C.amp, z = C.bed;
  let o = "";
  o += S(k.slabOf(box(x - 6, -58, 12, 7, 1.4), z + 3, 12, P, 3, 0.4), "mid");
  o += S(k.cylinder(x, y, 0.9, z + 0.8, 9, P, 10), "hi", { lit: true });
  o += S(k.slabOf(box(x - 2.4, -52, 4.8, 104, 1), z + 10, 4, P, 2, 0.3), "mid");
  o += S(k.slabOf(box(x - 4.6, y - 5, 9.2, 10, 1.2), z + 8, 8, P, 3, 0.4), "hi", { lit: true }) + D([s.at([x, y, z + 16])], 0.8, "hi");
  o += S(k.slabOf(box(x - 6, 51, 12, 7, 1.4), z + 3, 12, P, 3, 0.4), "mid") + D([s.at([x - 3, 54.5, z + 15]), s.at([x + 3, 54.5, z + 15])], 0.45);
  return o;
}
function gauge(s, y, share, mark, name) {
  const P = s.P, x = 132, face = x - 5, z0 = 8, H = 80;
  s.slab(box(x - 16, y - 13, 32, 26, 3), 0, 6, "mid", { extra: s.text(x + 11, y, 6, name, 5.4, "hi", "y") });
  let t = ""; for (let i = 0; i <= 10; i++) t += k.segment([face, y - 9, z0 + (i * H) / 10], [face, y - 9 + (i % 5 ? 2.6 : 5), z0 + (i * H) / 10], P);
  s.slab(box(x - 8, y - 9, 3, 18, 0.05), 6, H + 6, "mid", { bias: 4, extra: L(t, "mid") });
  const zz = z0 + clamp(share, 0.01, 1) * H, zm = z0 + clamp(mark, 0.01, 1) * H;
  s.cyl(x + 2, y, 4.6, 6, zz - 6, "hi", { bias: 6, lit: true, steps: 24 });
  s.add([x + 2, y, 50], L(k.ring(x + 2, y, 6.6, zm, P, 28), "hi") + L(k.segment([x - 3, y - 4.4, zm], [face, y - 9, zm], P), "hi"), 60);
}
const hand = (P, c, a, len, z, w) => { const d = [Math.cos(a), -Math.sin(a)], n = [-d[1] * w, d[0] * w], t = [c[0] + d[0] * len, c[1] + d[1] * len]; return k.extrude([[c[0] + n[0], c[1] + n[1]], [t[0] + n[0] * 0.4, t[1] + n[1] * 0.4], [t[0] - n[0] * 0.4, t[1] - n[1] * 0.4], [c[0] - n[0], c[1] - n[1]]], z, 2, P); };
const modules = {
  // two hands on a degree dial
  dial(s, m) {
    const P = s.P, c = [-196, 0];
    s.cyl(...c, 34, 0, 5, "mid", { bevel: 0.6, steps: 56 }); s.cyl(...c, 9, 5, 10, "mid", { bias: 1 });
    const t = k.radialTicks(...c, 31, 72, 6, 19, [1.8, 4], P);
    let e = L(k.ring(...c, 31, 19, P, 64), "lo") + L(t.minor, "lo") + L(t.major, "mid");
    e += S(hand(P, c, m.a, 29, 19, 1.8), "hi") + S(hand(P, c, m.b, m.lb ?? 29, 21.4, 1.8), "hi", { lit: true });
    s.cyl(...c, 32, 15, 4, "hi", { bias: 3, bevel: 0.6, steps: 64, extra: e });
    s.cyl(...c, 4, 19, 6, "mid", { bias: 5, extra: L(k.knurl(...c, 4, 19, 25, 20, P), "lo") + D([s.at([...c, 25])], 0.7, "hi") });
  },
  // the two DC link capacitors; the level is each one's voltage, differences drawn larger than life
  caps(s, m) {
    const P = s.P, x = -196;
    s.slab(box(x - 26, -66, 52, 132, 3), 0, 5, "mid", { bias: -40, extra: D(k.corners(box(x - 26, -66, 52, 132, 3), 5).map((p) => s.at([...p, 5]))) });
    s.slab(box(x - 3, -34, 6, 68, 1), 5, 4, "hi", { bias: -20 });
    [[-34, m.v1, m.n1 || "C1"], [34, m.v2, m.n2 || "C2"]].forEach(([y, v, nm]) => {
      const h = clamp(30 + (v - m.half) * (m.gain || 0.55), 2, 64), rim = 8 + 30;
      s.cyl(x, y, 20, 5, 3, "mid", { bias: -4, extra: L(k.ring(x, y, 19, rim, P, 40), "mid") });
      s.cyl(x, y, 15, 8, h, "hi", { lit: true, steps: 40, extra: s.text(x, y + 3, 8 + h, nm, 9, "hi") });
      s.add([x, y, rim], L(k.sideArc(x, y, 19, rim, P, 40), "mid"), 30);
      for (const [dx, dy] of [[-13.4, 13.4], [13.4, 13.4], [13.4, -13.4]]) s.cyl(x + dx, y + dy, 1.2, 8, 62, "mid", { bias: dx > 0 && dy > 0 ? 32 : 0, steps: 10 });
    });
  },
  // nine switches in a 3 by 3 field; the lit posts are closed right now
  nine(s, m) {
    const P = s.P, x = -196;
    s.slab(box(x - 36, -46, 72, 92, 4), 0, 5, "mid", { bias: -60, extra: L(k.planOutline(k.insetPlan(box(x - 36, -46, 72, 92, 4), 4), 5, P, 4), "lo") });
    for (let i = 0; i < 3; i++) s.slab(box(x - 32, -28 + i * 26 - 3, 64, 6, 1), 5, 3, "hi", { bias: -30, extra: s.text(x - 27, -28 + i * 26 + 2, 8, "uvw"[i], 6, "hi") });
    for (let j = 0; j < 3; j++) for (let i = 0; i < 3; i++) { const on = m.pick[j] === i; s.cyl(x - 14 + j * 18, -28 + i * 26, 4.6, 8, on ? 20 : 4, "hi", { lit: on, steps: 22 }); }
    for (let j = 0; j < 3; j++) s.slab(box(x - 14 + j * 18 - 2.5, -42, 5, 84, 1), 28, 3, "hi", { bias: 50, extra: s.text(x - 14 + j * 18 + 2, 37, 31, "abc"[j], 6, "hi", "y") });
  },
  // one deck per sample looked ahead; eight pegs per deck are the eight states
  tower(s, m) {
    const P = s.P, x = -196, H = 26;
    s.slab(box(x - 34, -34, 68, 68, 4), 0, 5, "mid", { bias: -60, extra: L(k.planOutline(k.insetPlan(box(x - 34, -34, 68, 68, 4), 4), 5, P, 4), "lo") });
    let o = "";
    for (let d = 0; d < m.N; d++) {
      const z = 5 + d * H, r = 29 - d * 5;
      for (let i = 0; i < 4; i++) { const a = Math.PI / 4 + (i * Math.PI) / 2; if (d) o += S(k.cylinder(x + (r - 4) * Math.cos(a), (r - 4) * Math.sin(a), 1.5, z - H + 6, H - 6, P, 10), "mid"); }
      o += S(k.cylinder(x, 0, r, z, 6, P, 48, 0.6), d ? "mid" : "hi") + L(k.ring(x, 0, r - 3, z + 6, P, 40), "lo");
      const pegs = [...Array(8).keys()].map((i) => { const a = (i * Math.PI) / 4 + 0.2; return [x + (r - 6.5) * Math.cos(a), (r - 6.5) * Math.sin(a)]; }).sort((a, b) => k.depthOf([...a, 0], P) - k.depthOf([...b, 0], P));
      for (const [a, b] of pegs) o += S(k.cylinder(a, b, 1.9, z + 6, 5, P, 14), "hi", { lit: true });
    }
    s.add([x, 0, 20], o, 0);
  },
  // two jaws set the allowed band
  band(s, m) {
    const P = s.P, x = -196, g = clamp(m.band * 11, 3, 48);
    s.slab(box(x - 24, -72, 48, 144, 4), 0, 6, "mid", { bias: -80, extra: L(k.planOutline(k.insetPlan(box(x - 24, -72, 48, 144, 4), 4), 6, P, 4), "lo") });
    const t = k.topTicks(-60, 60, 5.5, 5, x + 18, 10, [-3, -7], P, "y");
    s.slab(box(x - 6, -66, 24, 132, 1.5), 6, 4, "mid", { bias: -60, extra: L(t.minor, "lo") + L(t.major, "mid") });
    s.slab(box(x - 2, -60, 5, 120, 1), 10, 4, "mid", { bias: -40 });
    for (const q of [-1, 1]) { const y = q * g; s.slab(box(x - 8, y - (q < 0 ? 9 : 0), 17, 9, 1.4), 10, 26, "hi", { lit: true, bias: q > 0 ? 8 : 0, extra: D([s.at([x - 4, y + q * 4.5, 36]), s.at([x + 5, y + q * 4.5, 36])], 0.6) }); }
    s.cyl(x, 0, 3.4, 14, 14, "hi", { bias: 2 });
  },
  motor(s, m) {
    const P = s.P, x = -196, z = 27;
    for (const y of [-34, 14]) s.slab(box(x - 22, y, 44, 10, 1.5), 0, 9, "mid", { bias: -30, extra: D([s.at([x - 18, y + 5, 9]), s.at([x + 18, y + 5, 9])], 0.7) });
    const F = G.frameAlong([x, -46, z], [0, 1, 0]);
    let o = S(G.solidOf([[0, 14], [5, 19], [8, 19]], F, P), "mid");
    o += S(G.disc(8, 66, 20, F, P), "hi", { inner: L(G.ribsOf(F, 8, 66, 20, 44, P, { seams: true, least: 0.02 }), "lo") });
    o += S(G.solidOf([[66, 21], [71, 21], [75, 15]], F, P), "mid") + L(G.circleOf(F, 75, 9, P, 30), "lo") + D(G.dotsOf(F, 75, 12, 6, P, { all: true }), 0.6);
    o += S(G.disc(75, 90, 4, F, P), "hi", { lit: true }) + S(G.disc(90, 97, 11, F, P), "hi", { lit: true }) + D(G.dotsOf(F, 97, 7.5, 5, P, { all: true }), 0.8, "hi");
    s.add([x, 0, z], o, 0);
    s.slab(box(x - 9, -26, 18, 22, 1.5), z + 19, 10, "mid", { bias: 40, extra: L(k.planOutline(k.insetPlan(box(x - 9, -26, 18, 22, 1.5), 2), z + 29, P, 3), "lo") + D(k.corners(box(x - 9, -26, 18, 22, 1.5), 3.4).map((p) => s.at([...p, z + 29]))) });
  },
  // one turn of the dial is 1 ms; one peg is one sample
  clock(s, m) {
    const P = s.P, c = [-196, 0], n = m.pegs || Math.max(1, Math.round(1e-3 / m.Ts));
    s.cyl(...c, 34, 0, 5, "mid", { bevel: 0.6, steps: 56 });
    s.cyl(...c, 9, 5, 10, "mid", { bias: 1 });
    const t = k.radialTicks(...c, 31, 40, 10, 19, [1.6, 3.4], P);
    s.cyl(...c, 32, 15, 4, "hi", { bias: 3, bevel: 0.6, steps: 64, inner: "", extra: L(k.ring(...c, 31, 19, P, 64) + k.ring(...c, 21, 19, P, 48), "lo") + L(t.minor, "lo") + L(t.major, "mid") + s.text(c[0], c[1] + 14, 19, m.pegs ? "" : "1 ms", 6, "mid") });
    const r = n > 60 ? 0.7 : 1.3;
    for (let i = 0; i < n; i++) { const a = (i / n) * 2 * Math.PI, x = c[0] + 26 * Math.cos(a), y = c[1] + 26 * Math.sin(a); s.cyl(x, y, r, 19, 4, "hi", { bias: 60, lit: true, steps: 10 }); }
    s.cyl(...c, 4.6, 19, 5, "mid", { bias: 5, extra: L(k.knurl(...c, 4.6, 19, 24, 22, P), "lo") + D([s.at([...c, 24])], 0.7, "hi") });
  },
  // steelyard: the rider's distance from the pivot is lambda
  beam(s, m) {
    const P = s.P, x = -196, y0 = 34, z = 40, per = 42, yr = y0 - 8 - m.lam * per;
    s.slab(box(x - 16, y0 - 14, 32, 28, 3), 0, 6, "mid", { extra: D([[x - 11, y0 - 9], [x + 11, y0 - 9], [x - 11, y0 + 9], [x + 11, y0 + 9]].map((p) => s.at([...p, 6]))) });
    s.slab(box(x - 9, y0 - 3, 4, 6, 0.8), 6, 38, "mid"); s.slab(box(x + 5, y0 - 3, 4, 6, 0.8), 6, 38, "mid", { bias: 14, extra: D([s.at([x + 9, y0, 40])], 0.8, "hi") });
    let t = ""; for (let i = 0; i <= 20; i++) { const y = y0 - 8 - (i * per) / 10; t += k.lineOnTop([x + 3, y], [x + 3 - (i % 5 ? 2 : 4), y], z + 4, P); }
    const b = box(x - 3, y0 - 100, 6, 130, 1);
    s.slab(b, z, 4, "mid", { bias: 4, extra: L(t, "hi") });
    s.slab(box(x - 9, y0 + 22, 18, 16, 2), z - 16, 16, "mid", { bias: 14, inner: L(k.sideSeam(box(x - 9, y0 + 22, 18, 16, 2), z - 8, P, 3), "faint") });
    s.slab(box(x - 6, yr - 5, 12, 10, 1.2), z - 9, 9, "hi", { lit: true, bias: -60 });
    s.slab(box(x - 6, yr - 4, 12, 8, 1.2), z + 4, 6, "hi", { lit: true, bias: 90, extra: s.text(x + 3.6, yr, z + 10, "λ", 7, "hi", "y") });
    s.cyl(x, -64, 5, 0, 30, "mid", { bias: -10 }); s.slab(box(x - 8, -68, 16, 8, 1), 30, 3, "mid", { bias: -8 });
  },
  // measure, compute, apply: a card waits one period in the middle tray when there is a calculation delay
  trays(s, m) {
    const P = s.P, x = -198, ys = [-46, 0, 46], nm = ["i(k)", "g", "S"];
    for (const dx of [-14, 11]) s.slab(box(x + dx, -72, 3, 144, 0.8), 0, 5, "mid", { bias: -400 });
    ys.forEach((y, n) => {
      const low = n === 1 && !m.delay, h = low ? 3 : 14, b = box(x - 19, y - 17, 38, 34, 2.5);
      s.slab(b, 5, h, "mid", { extra: L(k.planOutline(k.insetPlan(b, 4), 5 + h, P, 3), "lo") + D(k.corners(b, 2.2).map((p) => s.at([...p, 5 + h]))) + s.text(x + 15, y, 5 + h, nm[n], 6, "hi", "y") });
      const on = n === 1 ? m.delay : true;
      if (on) s.slab(box(x - 13, y - 10, 20, 20, 1), 5 + h, 2.4, "hi", { lit: n === 1, bias: 6, extra: L([-5, -1, 3].map((q) => k.lineOnTop([x - 10, y + q], [x + (q ? 2 : 4), y + q], 7.4 + h, P)).join(""), n === 1 ? "lit" : "lo", { free: true }) });
    });
    if (m.comp) { // the look-ahead arm: i(k+1) estimated before the search starts
      s.cyl(x - 15, 0, 2.4, 19, 26, "hi", { lit: true, bias: 8 }); s.slab(box(x - 17, -3, 30, 6, 1.2), 45, 4, "hi", { lit: true, bias: 30, extra: s.text(x, 2, 49, "k+1", 5, "hi") });
      s.cyl(x + 9, 0, 1.6, 33, 12, "hi", { lit: true, bias: 24 }); s.cyl(x + 9, 0, 4, 30, 3, "hi", { lit: true, bias: 23 });
    }
  },
  // the real coil and resistor; the collar and the slider show what the controller believes
  load(s, m) {
    const P = s.P, x = -196, y = -34, hz = (L) => L * 1000 * 3.6, h = hz(m.L);
    s.slab(box(x - 26, y - 26, 52, 52, 3), 0, 5, "mid", { bias: -10, extra: D(k.corners(box(x - 26, y - 26, 52, 52, 3), 4).map((p) => s.at([...p, 5]))) });
    s.cyl(x, y, 19, 5, 3, "mid", { bias: -4, extra: L(k.ring(x, y, 21, 8 + hz(m.Lm), P, 40), "hi") });
    s.cyl(x, y, 15, 8, h, "hi", { steps: 48, lit: true, inner: L([...Array(Math.max(1, Math.floor(h / 3.6))).keys()].map((n) => k.sideArc(x, y, 15, 8 + 3.6 * n + 1.8, P, 30)).join(""), "lo") });
    s.cyl(x, y, 19, 8 + h, 3, "mid", { bias: 16, extra: L(k.ring(x, y, 6, 11 + h, P, 28), "lo") + D([s.at([x, y, 11 + h])], 0.8) });
    const g = [x + 21, y + 20], zm = 8 + hz(m.Lm);
    s.cyl(...g, 1.6, 5, 62, "mid", { bias: 20 }); s.cyl(...g, 4, zm - 2, 4, "hi", { bias: 24 });
    s.add([...g, zm], L(k.sideArc(x, y, 21, zm, P, 40) + k.segment([g[0] - 2.9, g[1] - 2.8, zm], [x + 15.2, y + 14.5, zm], P), "hi"), 60);
    // resistor
    const y0 = 10, len = m.R * 2.8, ym = y0 + 4 + m.Rm * 2.8;
    s.slab(box(x - 14, y0 - 2, 28, 68, 2), 0, 5, "mid", { bias: -6 });
    s.slab(box(x - 7, y0 + 4, 14, len, 2), 5, 11, "hi", { lit: true, extra: L([...Array(Math.floor((len - 2) / 3.5)).keys()].map((n) => k.lineOnTop([x - 7, y0 + 7 + n * 3.5], [x + 7, y0 + 7 + n * 3.5], 16, P)).join(""), "lo") });
    s.slab(box(x + 9, ym - 1.5, 3, 3, 0.4), 5, 17, "hi", { bias: 20 }); 
  },
};
// st: {w:{t,ia,ref,state(leg a per point)}, t0,t1, gauges:[{share,mark,name}x2], digits:[..], mod, m}
export function recorder(st, label, t) {
  const s = new Scene(C.P), P = C.P, z = C.bed;
  let f = base(s, C.plate, 10, 20);
  const m = new Scene(P); modules[st.mod](m, st.m);
  f += m.svg();
  // case and rollers
  const cs = box(-146, -60, 246, 120, 4);
  const legsz = L(k.sideSeam(cs, 5, P, 5) + k.sideSeam(cs, 26, P, 5), "faint");
  for (const x of [-140, 92]) f += "";
  f += S(k.slabOf(cs, 0, z, P, 5, 0.9), "mid", { inner: legsz });
  // front windows with the counters
  st.digits.forEach((d, n) => {
    const x = -70 + n * 96, w = 40, q = [[x - w, 60, 9], [x + w, 60, 9], [x + w, 60, 22], [x - w, 60, 22]].map((p) => s.at(p));
    f += `<path class="iso-top" d="${poly(q)}Z"/><path class="iso-line" data-tone="mid" d="${poly(q)}Z"/>` + k.faceTextSvg(k.sideMatrix([x, 60], 12.4, P, "left"), d, { size: 7.4, tone: "hi", anchor: "middle" });
  });
  f += D([-138, 92].flatMap((x) => [12, 20].map((zz) => s.at([x, 60, zz]))), 0.6);
  f += L(k.planOutline(k.insetPlan(cs, 3), z, P, 5), "faint");
  const roll = (x) => { const F = G.frameAlong([x, -50, z + 2], [0, 1, 0]); return S(G.solidOf([[0, 3], [3, 3], [3, 6], [97, 6], [97, 3], [100, 3]], F, P), "mid", { inner: "" }); };
  f += roll(-134);
  const paper = box(C.x0 - 8, -47, C.x1 - C.x0 + 16, 94, 0.05);
  f += S(k.slabOf(paper, z, 0.8, P, 1), "hi", { crease: "none" });
  // chart grid: 5 A by 5 ms
  let g = "", g0 = "";
  for (const a of [-15, -10, -5, 5, 10, 15]) g += k.lineOnTop([paper.x, C.mid - a * C.amp], [paper.x + paper.w, C.mid - a * C.amp], z + 0.8, P);
  g0 = k.lineOnTop([paper.x, C.mid], [paper.x + paper.w, C.mid], z + 0.8, P);
  const n5 = st.cells || Math.round((st.t1 - st.t0) / 5e-3);
  for (let i = 0; i <= n5; i++) { const x = C.x0 + (i / n5) * (C.x1 - C.x0); g += k.lineOnTop([x, -47], [x, 47], z + 0.8, P); }
  f += L(g, "faint") + L(g0, "lo");
  const pts = (arr) => poly(arr.map((v, n) => s.at([tx(st, st.w.t[n]), C.mid - clamp(v, -15, 15) * C.amp, z + 0.8])));
  if (st.w.refb) f += `<path class="iso-line trace-ref" data-tone="mid" d="${pts(st.w.refb)}"/>`;
  if (st.w.b) f += `<path class="iso-line trace-b" data-tone="hi" d="${pts(st.w.b)}"/>`;
  f += `<path class="iso-line trace-ref" data-tone="mid" d="${pts(st.w.ref)}"/><path class="iso-line trace" data-tone="lit" d="${pts(st.w.ia)}"/>`;
  const lo = Math.min(...st.w.on, 0), hi = Math.max(...st.w.on, 1), Yl = (v) => C.lane + 9 * (1 - (v - lo) / (hi - lo)), sq = [];
  st.w.on.forEach((v, n) => { const x = tx(st, st.w.t[n]), q = st.w.on[n - 1]; if (n && q !== v) sq.push(s.at([x, Yl(q), z + 0.8])); if (!n || n === st.w.on.length - 1 || q !== v) sq.push(s.at([x, Yl(v), z + 0.8])); });
  f += `<path class="iso-line" data-tone="hi" d="${poly(sq)}"/>`;
  f += roll(86);
  // side rails for the bridge
  for (const y of [-56.5, 52]) f += S(k.slabOf(box(-130, y, 212, 4, 1), z, 3, P, 2, 0.3), "mid");
  const r = new Scene(P);
  gauge(r, -34, st.gauges[0].share, st.gauges[0].mark, st.gauges[0].name); gauge(r, 34, st.gauges[1].share, st.gauges[1].mark, st.gauges[1].name);
  return `<svg class="iso-svg" viewBox="0 0 760 470" role="img" aria-label="${label}"><g>${f}</g><g data-live>${bridge(st, t)}</g><g>${r.svg()}</g></svg>`;
}
/* ---------- Matrix converter: three input bars, three output bars, a post wherever they are joined ---------- */
const X = (() => {
  const plate = box(-150, -120, 300, 240, 8);
  const P = k.fitProjection([...k.boxCorners(plate, -16, 0), [-130, -70, 70], [130, 70, 60]], 680, 480, { pad: 14, azimuth: 52, elevation: 40 });
  return { plate, P, y: [-56, 0, 56], x: [-44, 12, 68] };
})();
// st: { m: 3x3 share of time (row = input u v w, column = output a b c), vin:[-1..1], vout:[-1..1], iin:[-1..1] }
export function crossbar(st, label) {
  const s = new Scene(X.P), P = X.P, at = (p) => s.at(p), nu = ["u", "v", "w"], na = ["a", "b", "c"]; let f = base(s, X.plate, 10, 20);
  const put = (v) => { f += v; }, slab = (b, z, h, tone, o = {}) => S(k.slabOf(b, z, h, P, 3, o.bevel ?? 0.4), tone || "mid", o);
  // input bars, low, on standoffs, with a riser gauge at their left end
  X.y.forEach((y, n) => {
    const face = -128; let t = ""; for (let i = -4; i <= 4; i++) t += k.segment([face, y - 8, 36 + i * 6], [face, y - 8 + (i % 2 ? 2.4 : 5), 36 + i * 6], P);
    put(slab(box(-142, y - 11, 32, 22, 2), 0, 4)); put(slab(box(-131, y - 8, 3, 16, 0.05), 4, 60, "mid") + L(t, "mid") + L(k.segment([face, y - 8, 36], [face, y + 8, 36], P), "hi"));
    put(S(k.cylinder(-119, y, 1.2, 4, 60, P, 12), "mid")); put(S(k.cylinder(-119, y, 5.5, 36 + st.vin[n] * 24 - 3, 6, P, 24), "hi"));
    for (const x of [-92, 96]) put(S(k.cylinder(x, y, 4.4, 0, 9, P, 24), "mid", { inner: L([3, 6].map((z) => k.sideArc(x, y, 4.4, z, P, 14)).join(""), "lo") }));
    put(slab(box(-104, y - 4.5, 210, 9, 1), 9, 4, "hi") + s.text(-82, y + 2.6, 13, nu[n], 9, "hi") + D([at([-94, y, 13]), at([100, y, 13])], 0.7, "hi"));
  });
  // posts, far to near, with the output bar of each column drawn over them
  X.x.forEach((x, j) => {
    for (const y of [-92, 96]) put(S(k.cylinder(x, y, 4.4, 0, 33, P, 24), "mid", { inner: L([6, 12, 18, 24].map((z) => k.sideArc(x, y, 4.4, z, P, 14)).join(""), "lo") }));
    X.y.forEach((y, i) => { const on = st.m[i][j]; put(`<g class="hit" data-x="${i},${j}">` + S(k.cylinder(x, y, 6.5, 13, 3, P, 26), "mid") + (on > 0.999 ? S(k.cylinder(x, y, 5, 16, 17, P, 26), "hi", { lit: true }) : on > 0.004 ? "" : S(k.cylinder(x, y, 5, 16, 5, P, 26), "hi")) + "</g>"); });
    put(slab(box(x - 4.5, -104, 9, 208, 1), 33, 4, "hi") + s.text(x + 3, 84, 37, na[j], 9, "hi", "y") + D([at([x, -96, 37]), at([x, 96, 37])], 0.7, "hi"));
    X.y.forEach((y, i) => { const on = st.m[i][j]; let q = S(k.cylinder(x, y, 6.5, 37, 2, P, 26), "mid"); if (on > 0.004 && on < 0.999) q += S(k.cylinder(x, y, 5, 39, on * 60, P, 26), "hi", { lit: true, inner: L([...Array(Math.floor(on * 10)).keys()].map((n) => k.sideArc(x, y, 5, 39 + 6 * (n + 1), P, 18)).join(""), "lit") }); else q += L(k.ring(x, y, 3, 39, P, 18), on ? "lit" : "lo") + D([at([x, y, 39])], 0.8, on ? "hi" : "lo"); put(`<g class="hit" data-x="${i},${j}">${q}</g>`); });
  });
  // output gauges on the right
  X.y.forEach((y, n) => {
    const face = 125; let t = ""; for (let i = -4; i <= 4; i++) t += k.segment([face, y - 8, 36 + i * 6], [face, y - 8 + (i % 2 ? 2.4 : 5), 36 + i * 6], P);
    put(slab(box(112, y - 11, 32, 22, 2), 0, 4) ); put(slab(box(122, y - 8, 3, 16, 0.05), 4, 60, "mid") + L(t, "mid") + L(k.segment([face, y - 8, 36], [face, y + 8, 36], P), "hi"));
    put(S(k.cylinder(134, y, 1.2, 4, 60, P, 12), "mid")); put(S(k.cylinder(134, y, 5.5, 36 + st.vout[n] * 24 - 3, 6, P, 24), "hi", { lit: true, extra: "" }) + s.text(139, y + 9, 4, na[n], 8, "hi", "y"));
  });
  return wrap(680, 480, label, f, "");
}
export { k };
