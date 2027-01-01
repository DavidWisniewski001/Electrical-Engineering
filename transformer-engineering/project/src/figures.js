/* The drawn benches. Interface: FIG[name](input, output) -> { body, label, labels:[{at,text,side}] } drawn by drawFigure().
   Uses the anatomy kit as K. Nothing here computes physics: every size and tint comes from the model's outputs. */
const FW = 640, FH = 430;
const mix = (a, b, t) => a.map((v, i) => Math.round(v + (b[i] - v) * Math.min(1, Math.max(0, t))));
const css = (c) => `rgb(${c.join(",")})`;
const INK = { copper: [205, 134, 84], steel: [176, 184, 190], iron: [142, 153, 163], board: [222, 200, 158], oil: [236, 214, 150], hot: [208, 48, 28], amber: [232, 160, 52], blue: [38, 88, 190], pale: [226, 230, 234], base: [226, 231, 229], porcelain: [150, 92, 66], dark: [70, 78, 86], paper: [252, 252, 250] };
const paint = (c, svg, extra = "") => {
  const dark = [18, 22, 28], white = [255, 255, 255];
  return `<g style="--anatomy-paper:${css(mix(c, dark, 0.12))};--anatomy-top:${css(mix(c, white, 0.3))};--anatomy-shade-0:${css(mix(c, dark, 0.3))};--anatomy-shade-1:${css(mix(c, dark, 0.2))};--anatomy-shade-2:${css(mix(c, dark, 0.09))};--anatomy-shade-3:${css(c)};--anatomy-hi:${css(mix(c, dark, 0.78))};--anatomy-mid:${css(mix(c, dark, 0.66))};--anatomy-lo:${css(mix(c, dark, 0.46))};--anatomy-faint:${css(mix(c, dark, 0.28))}"${extra}>${svg}</g>`;
};
const heatOf = (from, t) => (t < 0.5 ? mix(from, INK.amber, t * 2) : mix(INK.amber, INK.hot, t * 2 - 1));

function kitFor(points, o = {}) {
  const P = K.fitProjection(points, FW, FH, { pad: o.pad ?? 26, headroom: o.headroom ?? 0, azimuth: o.azimuth ?? 45, elevation: o.elevation ?? 30 });
  const S = (p, s) => K.solidSvg(p, s), L = (d, s) => K.lineSvg(d, s), at = (p) => K.iso(p, P);
  const box = (x, y, w, d, z, h, r = 1, bevel = 0, tone = "mid") => S(K.slabOf({ x, y, w, d, r }, z, h, P, r > 3 ? 7 : 3, bevel), { tone });
  const can = (x, y, r, z, h, steps = 32, bevel = 0, tone = "mid") => S(K.cylinder(x, y, r, z, h, P, steps, bevel), { tone });
  const deep = (list) => [...list].sort((a, b) => K.depthOf([a[0], a[1], 0], P) - K.depthOf([b[0], b[1], 0], P));
  return { P, S, L, at, box, can, deep };
}

/* Base plate on feet, with groove, screws, a ruler strip and a label plate. */
const basePlan = (w, d) => ({ x: -w / 2, y: -d / 2, w, d, r: 8 });
function base({ P, S, L, at, deep }, plan, ruler = true) {
  let s = `<path class="iso-halo" d="${K.haloOf(plan, -14, 9, P)}"/>`;
  for (const [x, y] of deep(K.corners(plan, 20))) s += S(K.cylinder(x, y, 6.5, -14, 1.6, P, 24), { tone: "lo" }) + S(K.cylinder(x, y, 5, -12.4, 3.4, P, 24), { tone: "mid" });
  s += S(K.slabOf(plan, -9, 9, P, 8, 1.4), { tone: "mid" }) + L(K.planOutline(K.insetPlan(plan, 4.5), 0, P), { tone: "lo" });
  const sc = K.corners(plan, 10);
  s += L(sc.map(([x, y]) => K.ring(x, y, 2.4, 0, P, 16)).join(""), { tone: "mid" }) + L(sc.map(([x, y]) => K.lineOnTop([x - 1.6, y - 1.2], [x + 1.6, y + 1.2], 0, P)).join(""), { tone: "mid" });
  if (ruler) {
    const st = { x: plan.x + 22, y: plan.y + plan.d - 13, w: plan.w * 0.5, d: 6.5, r: 1 };
    s += S(K.slabOf(st, 0, 0.7, P, 3), { tone: "lo", crease: "none" });
    const t = K.topTicks(st.x + 4, st.x + st.w - 4, 4, 5, st.y + 0.5, 0.7, [2, 3.6], P);
    s += L(t.minor, { tone: "lo" }) + L(t.major, { tone: "mid" });
  }
  return paint(INK.base, s);
}

/* Face-up dial gauge. value and limit run 0 to 1 over three quarters of a turn; past the limit the band is red. */
function dial({ P, S, L }, x, y, value, limit = 1, R = 17) {
  const v = Math.min(1.02, Math.max(0, value)), H = 7, from = -0.75 * Math.PI, span = 1.5 * Math.PI;
  const dir = (f, r) => { const a = from + span * f; return [x + Math.sin(a) * r, y - Math.cos(a) * r]; };
  let s = S(K.cylinder(x, y, R + 2, 0, 2, P, 48), { tone: "mid" }) + S(K.cylinder(x, y, R, 2, H - 2, P, 56, 0.8), { tone: "hi", crease: "lo" });
  s += L(K.knurl(x, y, R, 3, H - 1, 60, P, 0.3), { tone: "lo" }) + L(K.ring(x, y, R - 1.8, H, P, 56), { tone: "lo" });
  if (limit < 1) {
    const arc = Array.from({ length: 15 }, (_, i) => dir(limit + ((1 - limit) * i) / 14, R - 3.4));
    s += `<path class="fig-red" d="${K.onTop(arc, H, P)}"/>`;
  }
  const t = K.radialTicks(x, y, R - 3, 31, 5, H, [1.4, 2.8], P, from, span * (31 / 30));
  s += L(t.minor, { tone: "lo" }) + L(t.major, { tone: "mid" });
  const [tx, ty] = dir(v, R - 4.5), [bx, by] = dir(v, -4);
  s += `<path class="fig-needle" d="${K.lineOnTop([bx, by], [tx, ty], H + 0.2, P)}"/>` + S(K.cylinder(x, y, 1.7, H, 1.4, P, 16), { tone: "hi" });
  return paint(INK.paper, s);
}

/* Bench 1: three-limb core with its windings. Problems 1 to 3. */
function coreBench({ D, B, lines, gap = 0, lams = 8, meter, limit, tape }) {
  const plan = basePlan(278, 176), top = 178, pitch = 66;
  const k = kitFor([...K.boxCorners(plan, -14, 0), [-pitch - 45, -45, top + 14], [pitch, 0, top]], { azimuth: 58, pad: 22 });
  const { P, S, L, box, can } = k, w = D * 44, yd = w * 0.84, yc = -30, z0 = 7, limb = 92, lift = gap * 3;
  const iron = heatOf(INK.iron, (B - 1.6) / 0.6), cuR = w * 0.61 + 6.5;
  let s = base(k, plan);
  const frame = (z, y) => paint(INK.dark, box(-pitch - w / 2 - 7, y, 2 * pitch + w + 14, 4, z + w * 0.2, w * 0.6, 1, 0.5));
  const bolts = (z, y) => K.dotsSvg([-pitch - 14, -pitch / 2, pitch / 2, pitch + 14].map((x) => K.iso([x, y, z + w * 0.5], P)), { size: 1.7, tone: "hi" });
  s += paint(INK.dark, [-pitch, pitch].map((x) => box(x - 9, yc - yd / 2 - 8, 18, yd + 16, 0, z0, 1.5, 0.5)).join(""));
  const yoke = (z, laid) => {
    const plan2 = { x: -pitch - w / 2, y: yc - yd / 2, w: 2 * pitch + w, d: yd, r: 0.6 };
    let y = S(K.slabOf(plan2, z, w, P, 2, 0.4), { tone: "hi" });
    if (laid) y += L(Array.from({ length: lams }, (_, i) => K.lineOnTop([plan2.x, plan2.y + (yd * (i + 1)) / (lams + 1)], [plan2.x + plan2.w, plan2.y + (yd * (i + 1)) / (lams + 1)], z + w, P)).join(""), { tone: "lo" });
    return y;
  };
  s += frame(z0, yc - yd / 2 - 4) + paint(iron, yoke(z0)) + frame(z0, yc + yd / 2) + bolts(z0, yc + yd / 2 + 4);
  const zl = z0 + w;
  for (const x of [-pitch, 0, pitch]) {
    const a = w / 2, b = w * 0.36, cross = [[-a, -b], [-b, -b], [-b, -a], [b, -a], [b, -b], [a, -b], [a, b], [b, b], [b, a], [-b, a], [-b, b], [-a, b]].map(([p, q]) => [x + p, yc + q * 0.84]);
    s += paint(iron, S(K.extrude(cross, zl, limb, P, { convex: false }), { tone: "hi" }));
    s += paint(INK.board, can(x, yc, cuR + 1.5, zl + 4, 3, 48));
    const n = Math.max(5, Math.min(30, Math.round(lines)));
    s += paint(INK.copper, S(K.cylinder(x, yc, cuR, zl + 7, limb - 14, P, 56), { tone: "hi", inner: L(Array.from({ length: n - 1 }, (_, i) => K.sideArc(x, yc, cuR, zl + 7 + ((limb - 14) * (i + 1)) / n, P, 28)).join(""), { tone: "lo" }) }));
    s += paint(INK.board, can(x, yc, cuR + 1.5, zl + limb - 7, 3, 48));
    s += paint(iron, S(K.extrude(cross, zl + limb - 4, 4, P, { convex: false }), { tone: "hi", crease: "lo" }));
  }
  const zt = zl + limb + lift;
  s += frame(zt, yc - yd / 2 - 4) + paint(iron, yoke(zt, true)) + frame(zt, yc + yd / 2) + bolts(zt, yc + yd / 2 + 4);
  if (tape) {
    const t = { x: -112, y: 28, w: 128, d: 38, r: 2 }, px = t.x + 6, py = t.y + t.d - 5, scale = 29 / 1300;
    s += paint(INK.dark, box(t.x - 5, t.y - 3, t.w + 10, t.d + 6, 0, 5, 2, 0.6));
    s += paint(INK.paper, S(K.slabOf(t, 5, 0.8, P, 3), { tone: "lo" }) + L([0, 10, 20].map((v) => K.lineOnTop([t.x, py - v], [t.x + t.w, py - v], 5.8, P)).join(""), { tone: "faint" }));
    const pts = [[px, py]];
    tape.forEach((v, i) => { const c = px + 11 + i * 23; pts.push([c - 6, py]); for (let j = 1; j < 9; j++) pts.push([c - 6 + (12 * j) / 9, py - v * scale * Math.sin((Math.PI * j) / 9)]); pts.push([c + 6, py]); });
    pts.push([t.x + t.w, py]);
    s += `<path class="fig-pen" d="${K.onTop(pts, 6, P)}"/>`;
    s += paint(INK.dark, can(t.x - 1, t.y + t.d / 2, 5, 5, 6, 24) + can(t.x + t.w + 1, t.y + t.d / 2, 5, 5, 6, 24));
  }
  s += dial(k, 98, 46, meter, limit, 21);
  return { body: s, P, labels: [{ at: [pitch + w / 2, yc, zt + w], text: "yoke", dx: 10 }, { at: [pitch + cuR, yc, zl + 46], text: "windings", dx: 16 }, ...(tape ? [{ at: [-52, 70, 0], text: "current recorder", dy: 24, dx: -30 }] : [])] };
}

/* Bench 2: one limb and its windings, front half cut away. Problems 4, 8 and 10. */
function limbBench({ gap, T1, height, hv, lv = () => INK.copper, tapGap, field, tank, meter, limit, lead, count = 14, names, maxH = 1260 }) {
  const plan = basePlan(236, 236), a = Math.PI / 4, u = [-Math.sin(a), Math.cos(a)], zb = 12, h = height * 0.105;
  const k = kitFor([...K.boxCorners(plan, -14, 0), [-80, -80, zb + maxH * 0.105], ...(tank ? [[-104, -104, zb + h]] : [])], { pad: 16, headroom: 14 });
  const { P, S, L, box, can, at } = k, q = 0.165, core = 280 * q;
  const half = (r1, r2, z, hh, color, tone = "mid", steps = 26) => {
    const p = (r, i) => { const g = a + Math.PI / 2 + (Math.PI * i) / steps; return [r * Math.cos(g), r * Math.sin(g)]; };
    const ring = [...Array.from({ length: steps + 1 }, (_, i) => p(r2, i)), ...(r1 > 0 ? Array.from({ length: steps + 1 }, (_, i) => p(r1, steps - i)) : [])];
    return paint(color, S(K.extrude(ring, z, hh, P, { convex: r1 <= 0 }), { tone, crease: "lo" }));
  };
  const r1 = 303 * q, r2 = r1 + T1 * q, r3 = r2 + gap * q, r4 = r3 + 100 * q;
  let s = base(k, plan);
  s += paint(INK.dark, can(0, 0, tank ? tank.r + 6 : r4 + 7, 0, 5, 64, 0.8)) + paint(INK.board, can(0, 0, tank ? tank.r + 3 : r4 + 3, 5, zb - 5, 64, 0.6));
  if (tank) {
    s += half(tank.r, tank.r + 3, zb, h + 22, INK.dark, "mid", 32);
    s += half(0, tank.r, zb, h + 14, tank.oil, "lo", 32);
  }
  const n = count, step = h / n;
  for (let i = 0; i < n; i++) {
    const mid = (i + 0.5) / n;
    if (tapGap && Math.abs(mid - 0.5) < 0.05 + 0.5 / n - 1e-6) { s += half(r3 + 2, r4 - 2, zb + i * step, step, INK.board, "lo"); continue; }
    s += half(r3, r4, zb + i * step, step * 0.72, hv(mid)) + (i < n - 1 ? half(r3 + 3, r4 - 3, zb + i * step + step * 0.72, step * 0.28, INK.board, "lo") : "");
  }
  const mr = (r2 + r3) / 2;
  s += half(mr - 0.7, mr + 0.7, zb, h + 5, INK.board);
  for (let i = 0; i < n; i++) s += half(r1, r2, zb + i * step, step * 0.72, lv((i + 0.5) / n)) + (i < n - 1 ? half(r1 + 2, r2 - 2, zb + i * step + step * 0.72, step * 0.28, INK.board, "lo") : "");
  s += half(0, core, zb, h + 16, INK.iron, "hi");
  const sec = (r, z) => at([u[0] * r, u[1] * r, z]);
  const lam = Array.from({ length: 9 }, (_, i) => core * (-0.8 + 0.2 * i));
  s += paint(INK.iron, L(lam.map((r) => K.pathOf([sec(r, zb), sec(r, zb + h + 16)])).join(""), { tone: "lo" }));
  if (field) for (const side of [-1, 1]) for (const f of field) {
    const r = side * (r1 + (r4 - r1) * f.x);
    s += `<path class="fig-field" style="opacity:${(0.25 + 0.75 * f.b).toFixed(2)};--w:${(0.8 + 1.6 * f.b).toFixed(2)}" d="${K.pathOf([sec(r, zb - 2), sec(r, zb + h + 4)])}"/>`;
  }
  if (lead) {
    const p = u.map((v) => v * (r3 + r4) / 2 * 1);
    s += paint(INK.copper, can(p[0], p[1], 2, zb + h, 20, 16)) + paint(INK.porcelain, [0, 4, 8].map((z) => can(p[0], p[1], 5, zb + h + 6 + z, 2.4, 24)).join("")) + paint(INK.steel, can(p[0], p[1], 3.2, zb + h + 19, 4, 20));
  }
  if (tank) for (const j of [0, 1, 2, 3, 4]) s += paint(INK.steel, box(-104 + j * 7, 72, 3.4, 34, 6, h * 0.86, 0.8, 0.3));
  s += dial(k, 94, tank ? 58 : 20, meter, limit, 20);
  const lab = (r, z, text, dx, dy) => ({ at: [u[0] * r, u[1] * r, z], text, dx, dy });
  return { body: s, P, labels: [lab(-(r3 + r4) / 2, zb + h, names?.hv ?? "HV", -8, -34), lab(-(r1 + r2) / 2, zb + h, names?.lv ?? "LV", -2, -20), lab(0, zb + h + 16, "core", -12, -38), ...(tank ? [{ at: [-90, 106, 6 + h * 0.5], text: "radiator", dx: 6, dy: 78 }] : [])] };
}

/* Bench 3: disk section, strands side by side. Problem 5. */
function strandBench({ t, n, turns, share, circ, trans, meter }) {
  const plan = basePlan(290, 150), k = kitFor([...K.boxCorners(plan, -14, 0), [-140, -60, 92], [140, -60, 92]], { azimuth: 60, pad: 24 });
  const { P, S, L, box, at } = k, m = n * turns, depth = m * (t + 0.7), q = Math.min(2.5, 226 / depth), x0 = 112 - depth * q, y0 = -34, dd = 48;
  let s = base(k, plan);
  s += paint(INK.dark, [-122, 108].map((x) => box(x, -62, 12, 14, 0, 6, 1.5, 0.4)).join("")) + paint(INK.paper, box(-126, -58, 250, 4, 6, 84, 1, 0.4));
  const px = (f) => x0 + depth * q * f, wall = (x, z) => at([x, -54, z]);
  s += `<path class="fig-ramp" d="${K.pathOf([wall(px(0), 62), wall(px(1), 62), wall(px(1), 87)], true)}"/>` + paint(INK.paper, L(K.pathOf([wall(px(0), 62), wall(px(1), 62)]), { tone: "mid" }));
  s += paint(INK.board, box(-126, y0 - 5, 246, dd + 10, 0, 5, 1.5, 0.6));
  const disk = (z) => {
    let g = "";
    for (let i = 0; i < m; i++) {
      const b = (i + 0.5) / m, first = i % n === 0;
      g += paint(first ? mix(INK.board, INK.dark, 0.18) : INK.board, box(x0 + i * (t + 0.7) * q, y0, 0.7 * q * (first && i ? 1 : 0.9), dd, z, 20, 0.1));
      g += paint(heatOf(INK.copper, b * b * share), box(x0 + (i * (t + 0.7) + 0.7) * q, y0, t * q, dd, z, 22, 0.3));
    }
    return g;
  };
  s += disk(5);
  for (const y of [y0 + 3, y0 + dd - 11]) s += paint(INK.board, box(x0, y, depth * q, 8, 27, 7, 0.6));
  s += disk(34);
  const mid = (i) => x0 + (i * (t + 0.7) + 0.7 + t / 2) * q, yf = y0 + dd;
  for (let j = 0; j < turns; j++) {
    const a = mid(j * n), b = mid(j * n + n - 1);
    if (trans) s += `<path class="fig-cross" d="${K.pathOf([at([a, yf, 34]), at([b, yf, 27])])}${K.pathOf([at([b, yf, 34]), at([a, yf, 27])])}"/>`;
    else if (n > 1) s += `<path class="fig-loop" style="opacity:${Math.min(1, 0.35 + circ * 6).toFixed(2)}" d="${K.pathOf([at([a, yf, 45]), at([a, yf, 12]), at([b, yf, 12]), at([b, yf, 45])], true)}"/>`;
  }
  s += dial(k, 40, 52, meter, 1, 17);
  return { body: s, P, labels: [{ at: [-126, -54, 88], text: "leakage field", dx: 8, dy: -8 }, ...(turns * n > 10 ? [{ at: [mid(0), yf, 5], text: "far side", dx: -20, dy: 24 }] : []), { at: [px(1), yf, 5], text: "gap side", dx: -4, dy: 30 }] };
}

/* Bench 4: bushing plate on posts. Problem 6. */
function plateBench({ d, t, mat, glow, meter, limit }) {
  const plan = basePlan(360, 150), q = 0.32, z = 46, th = 1.5 + t * 0.45, L2 = d * q + 40;
  const k = kitFor([...K.boxCorners(plan, -14, 0), [-128, 0, 124], [128, 0, 124]], { azimuth: 56, pad: 22 });
  const { P, S, L, box, can, deep } = k, yc = -14, metal = mat === "ss" ? INK.pale : INK.iron;
  let s = base(k, plan);
  const X = [-1, 0, 1].map((i) => i * d * q);
  for (const [x, y] of deep([[-L2 + 8, yc - 28], [L2 - 8, yc - 28], [-L2 + 8, yc + 28], [L2 - 8, yc + 28]])) s += paint(INK.steel, can(x, y, 5, 0, 3, 24) + can(x, y, 3, 3, z - 3, 24));
  for (const x of X) s += paint(INK.copper, can(x, yc, 4.4, 5, z - 5, 28) + can(x, yc, 7, 1, 5, 28));
  const slab = { x: -L2, y: yc - 36, w: 2 * L2, d: 72, r: 4 };
  s += paint(metal, S(K.slabOf(slab, z, th, P, 6, 0.7), { tone: "hi" }) + L(K.planOutline(K.insetPlan(slab, 3), z + th, P), { tone: "lo" }) + K.dotsSvg(K.corners(slab, 7).map(([x, y]) => K.iso([x, y, z + th], P)), { size: 1.6, tone: "hi" }));
  const spots = [[(X[0] + X[1]) / 2, 0.8], [(X[1] + X[2]) / 2, 0.8], [X[0], 1], [X[1], 1], [X[2], 1]];
  for (const [x, f] of spots) for (const r of [30, 26, 22, 18, 15]) s += `<path class="fig-glow" style="opacity:${(0.2 * glow * f).toFixed(3)}" d="${K.ring(x, yc, Math.min(r, 34), z + th, P, 40)}"/>`;
  for (const x of X) {
    s += paint(INK.steel, can(x, yc, 14, z + th, 3, 40, 0.5) + K.dotsSvg(Array.from({ length: 8 }, (_, i) => K.iso([x + 11.6 * Math.cos((i * Math.PI) / 4), yc + 11.6 * Math.sin((i * Math.PI) / 4), z + th + 3], P)), { size: 1.2, tone: "hi" }));
    s += paint(INK.porcelain, [0, 1, 2, 3, 4].map((i) => can(x, yc, 6.4, z + th + 3 + i * 9, 5, 28) + can(x, yc, 11 - i * 0.7, z + th + 8 + i * 9, 3.4, 36, 0.4)).join(""));
    s += paint(INK.copper, can(x, yc, 4.4, z + th + 48, 12, 24, 0.4)) + paint(INK.steel, can(x, yc, 6, z + th + 52, 3, 24));
  }
  s += dial(k, 140, 50, meter, limit, 19);
  return { body: s, P, labels: [{ at: [L2, yc + 36, z], text: mat === "ss" ? "stainless plate" : "mild steel plate", dx: -46, dy: 24 }, { at: [X[0], yc, z + th + 60], text: "bushings", dx: -76, dy: 0 }] };
}

/* Bench 5: windings seen from above during a short circuit. Problem 7. */
function ringBench({ Ns, t, holds, push, over, meter, limit, warm }) {
  const plan = basePlan(280, 230), k = kitFor([...K.boxCorners(plan, -14, 0), [0, 0, 26]], { elevation: 40, pad: 18 });
  const { P, S, L, can } = k, cx = -22, cy = -8, R = 58, thick = 1.5 + t * 1.1, H = 15, lobes = Math.max(3, Math.round(Ns / 2));
  const amp = holds ? 0 : Math.min(9, 3 + over * 4);
  const lvR = (g) => R - amp * Math.pow(Math.abs(Math.sin((g * lobes) / 2)), 1.6), hvR = 84 + push * 6;
  const arc = (fr, th, front) => {
    const a0 = Math.PI / 4 + (front ? -Math.PI / 2 : Math.PI / 2), N = 72, p = (r, g) => [cx + r * Math.cos(g), cy + r * Math.sin(g)];
    const gs = Array.from({ length: N + 1 }, (_, i) => a0 + (Math.PI * i) / N);
    return [...gs.map((g) => p(fr(g) + th / 2, g)), ...gs.reverse().map((g) => p(fr(g) - th / 2, g))];
  };
  const ring = (fr, th, front, c, h = H) => paint(c, S(K.extrude(arc(fr, th, front), 5, h, P, { convex: false }), { tone: "hi", crease: "lo" }));
  let s = base(k, plan) + paint(INK.board, can(cx, cy, 98, 0, 5, 80, 0.8));
  const cu = heatOf(INK.copper, warm), sticks = Array.from({ length: Ns }, (_, i) => (i * 2 * Math.PI) / Ns).map((g) => [cx + 50.5 * Math.cos(g), cy + 50.5 * Math.sin(g)]);
  const stick = ([x, y]) => paint(INK.board, can(x, y, Math.min(3.2, 130 / Ns), 5, H + 3, 14));
  const front = ([x, y]) => x - cx + (y - cy) > 0, sorted = k.deep(sticks);
  s += ring(() => hvR, 9, false, cu) + ring(lvR, thick, false, holds ? cu : INK.hot) + sorted.filter((p) => !front(p)).map(stick).join("");
  s += paint(INK.board, can(cx, cy, 45.5, 5, H + 5, 64)) + paint(INK.iron, can(cx, cy, 42, 5, H + 9, 64, 0.8) + L([-30, -20, -10, 0, 10, 20, 30].map((y) => { const x = Math.sqrt(42 * 42 - y * y); return K.lineOnTop([cx - x, cy + y], [cx + x, cy + y], H + 14, P); }).join(""), { tone: "lo" }));
  s += sorted.filter(front).map(stick).join("") + ring(lvR, thick, true, holds ? cu : INK.hot) + ring(() => hvR, 9, true, cu);
  s += dial(k, 108, 84, meter, limit, 19);
  return { body: s, P, labels: [{ at: [cx, cy, 24], text: "core", dx: -14, dy: 4 }, { at: [cx + 62, cy + 62, 5], text: "HV, pushed out", dx: -50, dy: 32 }, { at: [cx + 41, cy + 41, 12], text: holds ? "LV, pushed in" : "LV has buckled", dx: -46, dy: 6 }] };
}

/* Bench 6: the oil gap between windings, sliced. Problem 9. */
function gapBench({ gap, n, tb, load, meter, limit }) {
  const plan = basePlan(300, 150), q = Math.min(2.4, 176 / gap), wide = gap * q, x0 = -wide / 2 - 24, y0 = -50, dd = 74, H = 78;
  const k = kitFor([...K.boxCorners(plan, -14, 0), [-110, -50, H + 12], [110, -50, H + 12]], { azimuth: 58, pad: 24 });
  const { P, S, L, box } = k, duct = (gap - n * tb) / (n + 1);
  let s = base(k, plan) + paint(INK.dark, box(-124, y0 - 5, 248, dd + 10, 0, 5, 2, 0.6));
  const coil = (x, w) => Array.from({ length: 7 }, (_, i) => paint(INK.board, box(x, y0, w, dd, 5 + i * 11, 1.4, 0.3)) + paint(INK.copper, box(x, y0, w, dd, 6.4 + i * 11, 9, 1.4, 0.3))).join("");
  s += coil(x0 - 24, 24);
  let x = x0;
  const oil = heatOf(INK.oil, load * 0.9);
  for (let i = 0; i <= n; i++) {
    s += paint(oil, box(x, y0, duct * q, dd, 5, H - 6, 0.2, 0, "lo"));
    x += duct * q;
    if (i < n) { s += paint(INK.board, box(x, y0, tb * q, dd, 5, H + 3, 0.2, 0, "hi")); x += tb * q; }
  }
  s += coil(x, 24);
  s += dial(k, 112, 50, meter, limit, 18);
  return { body: s, P, labels: [{ at: [x0 - 12, y0, 86], text: "LV", dx: -8, dy: -16 }, { at: [x + 12, y0, 86], text: "HV", dx: -4, dy: -14 }, { at: [x0, y0 + dd, 5], text: "oil ducts", dx: -10, dy: 26 }] };
}

function drawFigure(fig, label) {
  const text = fig.labels.map((l) => { const [x, y] = K.iso(l.at, fig.P), w = l.text.length * 11; /* keep labels inside the picture, also at the larger phone size */ return `<text class="fig-label" x="${Math.max(4, Math.min(FW - 4 - w, x + (l.dx ?? 0))).toFixed(1)}" y="${Math.max(24, Math.min(FH - 8, y + (l.dy ?? 0))).toFixed(1)}">${l.text}</text>`; }).join("");
  return K.figureSvg({ width: FW, height: FH, label, body: fig.body + text });
}

const FIELD = (o) => { const w = [o.t1, o.gap, 100], all = w[0] + w[1] + w[2]; return Array.from({ length: 15 }, (_, i) => { const x = (i + 0.5) / 15, mm = x * all; return { x, b: mm < w[0] ? mm / w[0] : mm < w[0] + w[1] ? 1 : (all - mm) / w[2] }; }); };
/* One entry per problem: turns model state into bench settings. */
const FIG = {
  core: (i, o) => coreBench({ D: o.D, B: o.Bstress, lines: o.turns / 50, meter: (o.Bstress - 1.4) / 0.9, limit: (1.9 - 1.4) / 0.9 }),
  loss: (i, o) => coreBench({ D: o.D, B: 1.55 + (o.loss / 21000 - 0.9) * 0.6, lines: 18, gap: i.g, lams: Math.round(12 * 0.27 / i.t), meter: o.loss / 40000 }),
  inrush: (i, o) => coreBench({ D: 0.584, B: o.Bpeak > 2.03 ? 1.6 + (o.Bpeak - 2.03) * 0.25 : 1.5, lines: 18, meter: o.first / 1300, tape: o.peaks }),
  reactance: (i, o) => limbBench({ gap: i.gap, T1: i.T1, height: i.Hw, hv: () => INK.copper, tapGap: !!i.taps, field: FIELD({ t1: i.T1, gap: i.gap }), meter: o.X / 40, count: 15, maxH: 1700 }),
  strands: (i, o) => strandBench({ t: i.t, n: i.n, turns: i.turns, share: Math.min(1, o.hotEddy * 1.8), circ: o.circ, trans: !!i.trans, meter: o.total / 500 }),
  plate: (i, o) => plateBench({ d: i.d, t: i.t, mat: i.mat, glow: Math.min(1, o.heat / 3000), meter: Math.min(1, o.use / 2), limit: i.mat === "ss" ? 1 : 0.5 }),
  short: (i, o) => ringBench({ Ns: i.Ns, t: i.t, holds: o.holds, push: Math.min(1, o.hv / 300e6), over: o.lv / Math.max(o.crit, 1) - 1, meter: o.lv / 200e6, limit: Math.min(1, o.crit / 200e6), warm: Math.min(1, (o.T - 105) / 300) }),
  surge: (i, o) => limbBench({ gap: i.gap, T1: 70, height: 1260, hv: (z) => mix(INK.pale, INK.blue, profile01(o.alpha, i.grounded, z)), lv: () => INK.steel, lead: true, meter: o.pair / 0.4, count: 20, names: { hv: "HV disks", lv: "LV" } }),
  insulation: (i, o) => gapBench({ gap: i.gap, n: i.n, tb: i.tb, load: o.Eoil / o.strength, meter: o.Eoil / o.strength / 1.5, limit: 1 / 1.5 }),
  hot: (i, o) => limbBench({ gap: 50, T1: 70, height: 1000, hv: (z) => heatOf(INK.copper, (o.hottest - 98 - 22 * (1 - z)) / 42 + 0.35), lv: (z) => heatOf(INK.copper, (o.hottest - 102 - 22 * (1 - z)) / 42 + 0.35), tank: { r: 104, oil: INK.oil }, meter: (o.hottest - 40) / 140, limit: (98 - 40) / 140, count: 10, names: { hv: "windings", lv: "" } }),
};
const profile01 = (alpha, grounded, x) => M.profile(alpha, !!grounded, x);
