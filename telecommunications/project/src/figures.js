// The drawn benches. One helper (bench) and one function per problem in FIG.
// FIG[id](input, output, bookOutput, words) returns an SVG string. K is the anatomy kit. No formulas and no wording live here.
const VW = 640;
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

function hull(points) {
  const p = [...points].sort((a, b) => a[0] - b[0] || a[1] - b[1]), half = (list) => { const h = []; for (const q of list) { while (h.length > 1 && (h.at(-1)[0] - h.at(-2)[0]) * (q[1] - h.at(-2)[1]) - (h.at(-1)[1] - h.at(-2)[1]) * (q[0] - h.at(-2)[0]) <= 0) h.pop(); h.push(q); } h.pop(); return h; };
  return [...half(p), ...half(p.reverse())];
}

function bench({ W = 300, D = 120, H = 92, az = 60, plate = "" } = {}) {
  const room = K.boxCorners({ x: 0, y: 0, w: W, d: D }, -12, H), P = K.fitProjection(room, VW, 2000, { pad: 20, azimuth: az });
  const ys = room.map((p) => K.iso(p, P)[1]), top = Math.min(...ys) - 22, VH = Math.max(...ys) - top + 16;
  const at = (p) => K.iso(p, P), items = [], floor = [], tags = [], base = [];
  const put = (b, svg) => { const c = K.boxCorners({ x: b[0], y: b[2], w: b[1] - b[0], d: b[3] - b[2] }, b[4], b[5]).map(at), xs = c.map((p) => p[0]), ys = c.map((p) => p[1]); items.push({ b, svg, s: [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)] }); };
  const line = (pts, tone = "lo", o = {}) => K.lineSvg(K.pathOf(pts.map(at), o.closed), { tone, ...o });
  const area = (pts, cls) => `<path class="${cls}" d="${K.pathOf(pts.map(at), true)}"/>`;
  const text = (x, y, z, t, size = 5, tone = "mid", anchor = "middle") => K.faceTextSvg(K.sideMatrix([x, y], z, P, "left"), t, { size, tone, anchor });
  const topText = (x, y, z, t, size = 5, tone = "mid") => K.faceTextSvg(K.topMatrix([x, y], z, P), t, { size, tone, anchor: "middle" });
  const dots = (pts, o) => K.dotsSvg(pts.map(at), o);
  const box = (x, y, z, w, d, h, o = {}) => put([x, x + w, y, y + d, z, z + h], K.solidSvg(K.slabOf({ x, y, w, d, r: o.r ?? Math.min(1.2, w / 4, d / 4) }, z, h, P, o.steps ?? 3, o.bevel ?? Math.min(0.7, h / 5, w / 6, d / 6)), { tone: o.tone ?? "mid", crease: o.crease ?? "faint", lit: o.lit, className: o.cls, inner: o.inner ?? "" }));
  const cyl = (cx, cy, z, r, h, o = {}) => put([cx - r, cx + r, cy - r, cy + r, z, z + h], K.solidSvg(K.cylinder(cx, cy, r, z, h, P, o.steps ?? 20, o.bevel ?? Math.min(0.5, h / 4)), { tone: o.tone ?? "mid", crease: "faint", lit: o.lit, className: o.cls, inner: o.inner ?? "" }));
  const poly = (x, y, z, ring, h, o = {}) => { const xs = ring.map((p) => p[0]), ys = ring.map((p) => p[1]); put([Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys), z, z + h], K.solidSvg(K.extrude(ring, z, h, P, { convex: true }), { tone: o.tone ?? "mid", crease: "faint", lit: o.lit, className: o.cls, inner: o.inner ?? "" })); };
  // A convex outline pushed along x or y. The face toward the viewer is drawn light, the rim darker.
  const prism = (axis, face, from, to, o = {}) => {
    const p3 = (v, u, z) => (axis === "y" ? [u, v, z] : [v, u, z]), back = face.map(([u, z]) => p3(from, u, z)), front = face.map(([u, z]) => p3(to, u, z));
    const us = face.map((p) => p[0]), zs = face.map((p) => p[1]), u = [Math.min(...us), Math.max(...us)], z = [Math.min(...zs), Math.max(...zs)];
    const shell = K.pathOf(hull([...back, ...front].map(at)), true);
    put(axis === "y" ? [...u, from, to, ...z] : [from, to, ...u, ...z], `<g class="iso-solid ${o.cls ?? ""}"${o.lit ? ' data-lit=""' : ""}><path class="iso-fill" d="${shell}"/><path class="iso-shade" data-shade="${o.shade ?? 1}" d="${shell}"/>${area(front, "iso-top")}${line(front, o.tone ?? "mid", { closed: true })}${o.inner ?? ""}<path class="iso-line iso-edge" data-tone="${o.tone ?? "mid"}" d="${shell}"/></g>`);
  };
  const circle = (cu, cz, r, n = 32) => [...Array(n)].map((_, i) => [cu + r * Math.cos((i / n) * 2 * Math.PI), cz + r * Math.sin((i / n) * 2 * Math.PI)]);
  const wheel = (axis, cu, cz, r, from, to, o) => prism(axis, circle(cu, cz, r, r > 8 ? 32 : 18), from, to, o);
  const cone = (x, y, z, rad, h) => { const base = K.circleRing(x, y, rad, 16).map(([a, c]) => at([a, c, z])), d = K.pathOf(hull([...base, at([x, y, z + h])]), true); put([x - rad, x + rad, y - rad, y + rad, z, z + h], `<g class="iso-solid tree"><path class="iso-shade" data-shade="1" d="${d}"/>${[0.35, 0.65].map((q) => line(K.circleRing(x, y, rad * (1 - q), 16).filter(([a, c]) => a - x + (c - y) * 1.7 > 0).sort((m, n) => m[0] - n[0]).map(([a, c]) => [a, c, z + h * q]), "lo")).join("")}<path class="iso-line iso-edge" data-tone="mid" d="${d}"/></g>`); };
  // A cabinet with a raised front panel, screws, vents and a printed plate.
  const unit = (x, y, w, d, h, o = {}) => {
    const z = 2, f = y + d, m = 2.4, rect = (a, b, c, e) => [[a, f, c], [b, f, c], [b, f, e], [a, f, e]];
    for (const [cx, cy] of K.corners({ x, y, w, d }, 3)) cyl(cx, cy, 0, 1.6, z, { tone: "lo", steps: 10 });
    const vents = [...Array(o.vents ?? 4)].map((_, i) => line([[x + w * 0.2, f, z + h - 5 - i * 2.2], [x + w * 0.8, f, z + h - 5 - i * 2.2]], "lo")).join("");
    const side = [0.3, 0.5, 0.7].map((s) => line([[x + w, y + d * 0.2, z + h * s], [x + w, y + d * 0.8, z + h * s]], "faint")).join("");
    box(x, y, z, w, d, h, { bevel: 1, tone: o.tone ?? "mid", lit: o.lit, inner: line(rect(x + m, x + w - m, z + m, z + h - m), "faint", { closed: true }) + dots([[x + m + 1.4, f, z + m + 1.4], [x + w - m - 1.4, f, z + m + 1.4], [x + m + 1.4, f, z + h - m - 1.4], [x + w - m - 1.4, f, z + h - m - 1.4]], { size: 0.8 }) + vents + side + K.lineSvg(K.planOutline({ x: x + 3, y: y + 3, w: w - 6, d: d - 6, r: 1 }, z + h, P), { tone: "faint" }) + (o.name ? text(x + w / 2, f, z + 5, o.name, o.size ?? 5) : "") + (o.inner ?? "") });
  };
  // A round dial on the front of whatever stands at y = f. share runs from 0 to 1.
  const dial = (cx, f, cz, r, share, o = {}) => {
    const a = (s) => (215 - 250 * clamp(s, 0, 1)) * Math.PI / 180, on = (s, q) => [cx + q * Math.cos(a(s)), f + 1.6, cz + q * Math.sin(a(s))];
    let inner = [...Array(11)].map((_, i) => line([on(i / 10, r * (i % 5 ? 0.82 : 0.74)), on(i / 10, r * 0.92)], i % 5 ? "lo" : "mid")).join("");
    if (o.limit !== undefined) inner += line([on(o.limit, r * 0.55), on(o.limit, r * 0.98)], "red");
    if (o.ghost !== undefined) inner += line([on(o.ghost, r * 0.3), on(o.ghost, r * 0.7)], "mid", { dashed: true });
    inner += line([on(share, -r * 0.18), on(share, r * 0.8)], "lit", { className: "needle" }) + dots([[cx, f + 1.6, cz]], { size: 1.6, tone: "hi" });
    wheel("y", cx, cz, r, f, f + 1.6, { inner, tone: "mid" });
  };
  // An upright scale. marks: [value, text, lit]; ghosts: book values; rungs: [value, text].
  const column = (x, y, h, lo, hi, step, o) => {
    const w = 12, d = 7, f = y + d, z0 = 6, zOf = (v) => z0 + ((clamp(v, lo, hi) - lo) / (hi - lo)) * h;
    box(x - 4, y - 3, 0, w + 8, d + 7, 4, { tone: "lo" });
    let inner = "";
    for (let v = lo, i = 0; v <= hi + 1e-9; v += step, i++) inner += line([[x, f, zOf(v)], [x + (i % 2 ? 2.2 : 4), f, zOf(v)]], i % 2 ? "lo" : "mid") + (i % 2 ? "" : text(x + w - 0.8, f, zOf(v) - 1.3, String(Math.round(v)), 4.2, "mid", "end"));
    for (const g of o.ghosts ?? []) inner += line([[x, f, zOf(g)], [x + w, f, zOf(g)]], "hi", { dashed: true });
    for (const [v] of o.limits ?? []) inner += line([[x, f, zOf(v)], [x + w, f, zOf(v)]], "red");
    box(x, y, 4, w, d, h + 6, { inner, bevel: 0.8 });
    for (const [v, lit] of o.marks) box(x - 2, f, zOf(v) - 1.2, w + 4, 2.4, 2.4, { lit, tone: lit ? "hi" : "mid", bevel: 0.3 });
    return zOf;
  };
  const lamp = (x, y, z, good) => { cyl(x, y, z, 3.4, 2, { tone: "mid", steps: 14 }); cyl(x, y, z + 2, 2.4, 3.4, { cls: good ? "good" : "bad", steps: 14, bevel: 1 }); };
  // A ruler strip along x. scale(v) gives the x position of a value.
  const ruler = (x0, x1, y, top, step, every, o = {}) => {
    const scale = (v) => x0 + (clamp(v, 0, top) / top) * (x1 - x0), w = 9; let inner = "";
    for (let v = 0, i = 0; v <= top + 1e-9; v += step, i++) inner += line([[scale(v), y + w, 3], [scale(v), y + w - (i % every ? 2 : 3.6), 3]], i % every ? "lo" : "mid") + (i % every ? "" : topText(clamp(scale(v), x0 + 3, x1 - 5), y + 4.4, 3, String(v), 4.6));
    box(x0 - 2, y, 0, x1 - x0 + 4, w, 3, { inner, tone: "lo", bevel: 0.4 });
    return scale;
  };
  const flag = (x, y, z, h, o = {}) => { box(x - 0.5, y - 0.5, z, 1, 1, h, { r: 0, bevel: 0, tone: o.tone ?? "mid" }); prism("y", [[x + 0.5, z + h], [x + 0.5, z + h - 7], [x + 9, z + h - 3.5]], y - 0.5, y + 0.5, { cls: o.cls, tone: o.tone ?? "mid", lit: o.lit }); };
  const cable = (pts, tone = "mid") => { const d = K.pathOf(pts.map(at)); floor.push(`<path class="cable" d="${d}"/><path class="cable-core" data-tone="${tone}" d="${d}"/>`); };
  const air = (pts, tone, o = {}) => { const g = (i) => pts.map((p) => p[i]); put([Math.min(...g(0)), Math.max(...g(0)), Math.min(...g(1)), Math.max(...g(1)), Math.min(...g(2)), Math.max(...g(2))], line(pts, tone, o)); };
  const tag = (t, p, dx, dy) => { const [x, y] = at(p); tags.push({ t, x, y, ex: x + dx, ey: y + dy, a: Math.abs(dx) < 12 ? "middle" : dx > 0 ? "start" : "end" }); };
  // Keeps labels inside the drawing and off each other. Text is drawn larger on phones, so the sizes depend on the page width.
  const placeTags = () => {
    const size = innerWidth < 600 ? 20 : 13, h = size * 1.3, right = VW - 6, bottom = top + VH - 4;
    const list = tags.map((g) => { const w = g.t.length * size * 0.5 + 6, x = g.a === "middle" ? g.ex - w / 2 : g.a === "start" ? g.ex + 4 : g.ex - 4 - w, y = g.a === "middle" ? (g.ey < g.y ? g.ey - h - 2 : g.ey + 2) : g.ey - h / 2; return { ...g, w, bx: x, by: y }; });
    const fit = (g) => { g.bx = clamp(g.bx, 6, right - g.w); g.by = clamp(g.by, top + 4, bottom - h); };
    list.forEach(fit);
    for (let n = 0; n < 60; n++) {
      let hit = false;
      list.forEach((g, k) => list.slice(k + 1).forEach((q) => { const ox = Math.min(g.bx + g.w, q.bx + q.w) - Math.max(g.bx, q.bx) + 4, oy = h + 1 - Math.abs(g.by - q.by); if (ox <= 0 || oy <= 0) return; hit = true; if (ox < oy * 1.5) { const m = g.bx + g.w / 2 < q.bx + q.w / 2 ? 1 : -1; g.bx -= m * (ox / 2 + 0.5); q.bx += m * (ox / 2 + 0.5); } else { const m = g.by <= q.by ? 1 : -1; g.by -= m * (oy / 2 + 0.5); q.by += m * (oy / 2 + 0.5); } fit(g); fit(q); }));
      if (!hit) break;
    }
    return list.map((g) => { const cx = clamp(g.x, g.bx, g.bx + g.w), cy = clamp(g.y, g.by, g.by + h), n = (v) => v.toFixed(1); return `<g class="tag"><path d="M${n(g.x)} ${n(g.y)}L${n(cx)} ${n(cy)}"/><circle cx="${n(g.x)}" cy="${n(g.y)}" r="1.8"/><text x="${n(g.bx + g.w / 2)}" y="${n(g.by + h * 0.76)}" text-anchor="middle">${g.t}</text></g>`; }).join("");
  };
  // The plate itself: feet, bevelled slab, groove, screws with rings, name plate.
  const plan = { x: 0, y: 0, w: W, d: D, r: 7 };
  for (const [x, y] of K.corners(plan, 14)) base.push(K.solidSvg(K.cylinder(x, y, 6, -12, 5, P, 24, 0.6), { tone: "lo" }));
  base.push(K.solidSvg(K.slabOf(plan, -7, 7, P, 8, 1.2), { tone: "lo", halo: true, inner: K.lineSvg(K.planOutline(K.insetPlan(plan, 4), 0, P), { tone: "faint" }) + K.corners(plan, 8).map(([x, y]) => K.lineSvg(K.ring(x, y, 2, 0, P, 16), { tone: "lo" })).join("") + dots(K.corners(plan, 8).map(([x, y]) => [x, y, 0]), { size: 0.9 }) + (plate ? text(W / 2, D, -5.2, plate, 4.6, "mid") : "") }));
  const render = (label) => {
    const n = items.length, seen = new Uint8Array(n), out = [], e = 1e-6;
    const behind = (a, b) => a.b[1] <= b.b[0] + e || a.b[3] <= b.b[2] + e || a.b[5] <= b.b[4] + e;
    const order = items.map((it, i) => i).sort((i, j) => K.depthOf([items[i].b[0], items[i].b[2], items[i].b[4]], P) - K.depthOf([items[j].b[0], items[j].b[2], items[j].b[4]], P));
    const visit = (i) => { if (seen[i]) return; seen[i] = 1; const a = items[i]; for (const j of order) { if (seen[j]) continue; const c = items[j]; if (c.s[1] <= a.s[0] || c.s[0] >= a.s[1] || c.s[3] <= a.s[2] || c.s[2] >= a.s[3]) continue; if (behind(c, a) && !behind(a, c)) visit(j); } out.push(a.svg); };
    order.forEach(visit);
    return `<svg class="iso-svg" viewBox="0 ${top.toFixed(0)} ${VW} ${VH.toFixed(0)}" role="img" aria-label="${label}">${base.join("")}${floor.join("")}${out.join("")}${placeTags()}</svg>`;
  };
  return { P, box, cyl, cone, poly, prism, wheel, circle, unit, dial, column, lamp, ruler, flag, cable, air, tag, line, area, text, topText, dots, put, render, W, D };
}

const FIG = {
  levels(i, o, b, t) {
    const B = bench({ plate: t.plate });
    B.cable([[36, 82, 0], [36, 96, 0], [150, 96, 0], [150, 74, 0]]); B.cable([[196, 40, 0], [196, 96, 0], [250, 96, 0], [250, 84, 0]]);
    B.unit(12, 42, 40, 30, 36, { name: t.osc }); B.dial(32, 72, 25, 9, (i.s0 + 30) / 36, { ghost: 20 / 36 });
    B.column(62, 22, 80, -90, 40, 10, { marks: [[i.s0, true]], ghosts: [-10] });
    B.box(92, 52, 0, 72, 26, 6, { inner: B.dots([[96, 78, 3], [160, 78, 3]], { size: 0.8 }) + B.text(128, 78, 1.6, t.path, 4) });
    if (i.lx < 0) { const n = Math.ceil(-i.lx / 2); for (let k = 0; k < 15; k++) if (k < n) B.box(97 + k * 4.2, 56, 6, 2.6, 18, 22, { tone: "mid", lit: k === n - 1 }); else B.box(97 + k * 4.2, 62, 6, 2.6, 6, 2, { tone: "lo" }); }
    else { const s = 10 + i.lx * 2; B.poly(0, 0, 6, [[128 - s * 0.7, 65 - 9], [128 + s * 0.7, 65 - 1.5], [128 + s * 0.7, 65 + 1.5], [128 - s * 0.7, 65 + 9]], 12 + i.lx, { lit: i.lx > 0 }); }
    const z = B.column(176, 22, 80, -90, 40, 10, { marks: [[o.at, true], [i.noise, false]], ghosts: [-32], limits: [] });
    const lo = z(Math.min(i.noise, o.at)) + 1.4, hi = z(Math.max(i.noise, o.at)) - 1.4; if (hi > lo) B.box(191, 26, lo, 1.6, 1.6, hi - lo, { r: 0, cls: o.good ? "good" : "bad", bevel: 0 });
    for (let r = 0; r < 3; r++) { B.box(212, 42 + r * 22, 0, 82, 16, 3, { tone: "lo" }); for (let k = 0; k < 20; k++) { const on = r * 20 + k < i.n; B.box(214 + k * 3.95, 44 + r * 22, 3, 2.4, 12, on ? 12 : 1.4, { tone: on ? "mid" : "lo", lit: r * 20 + k === i.n - 1 }); } }
    B.column(262, 16, 80, -90, 40, 10, { marks: [[o.total, true]], ghosts: [b.total] });
    B.tag(t.tone, [60, 32, z(i.s0)], -24, -24); B.tag(t.pad, [128, 65, 26], -14, -74); const up = o.at >= i.noise ? 1 : -1; B.tag(t.signal, [189, 31, z(o.at)], 18, -20 * up); B.tag(t.noise, [189, 31, z(i.noise)], 18, 18 * up); B.tag(t.cards, [250, 100, 6], 34, 46); B.tag(t.total, [270, 26, z(o.total)], 10, -34);
    return B.render(t.alt);
  },
  loop(i, o, b, t) {
    const B = bench({ H: 84, plate: t.plate }), sc = (k) => 44 + (clamp(k, 0, 60) / 60) * 240, X = sc(i.kft), y = 56;
    B.unit(6, 34, 32, 34, 50, { name: t.office, tone: "mid" });
    const cells = i.volts / 12; for (let k = 0; k < 8; k++) if (k < cells) { B.box(6 + (k % 4) * 8, 76 + Math.floor(k / 4) * 11, 0, 7, 9, 9, { lit: k >= 4 }); B.cyl(9.5 + (k % 4) * 8, 80 + Math.floor(k / 4) * 11, 9, 1, 1.6, { steps: 8 }); }
    B.unit(66, 6, 34, 12, 32, { vents: 0 }); B.dial(83, 18, 19, 12, o.mA / 80, { limit: 0.25, ghost: b.mA / 80 });
    B.unit(116, 6, 34, 12, 32, { vents: 0 }); B.dial(133, 18, 19, 12, o.loss / 16, { limit: 0.5, ghost: b.loss / 16 });
    B.lamp(83, 11, 34, o.dialTone); B.lamp(133, 11, 34, o.loud);
    const poles = []; for (let k = 3; k < i.kft - 0.3; k += 6) poles.push(k);
    for (const k of poles) { const x = sc(k); B.cyl(x, y, 0, 3, 2, { tone: "lo", steps: 12 }); B.cyl(x, y, 2, 1.1, 38, { steps: 10, bevel: 0 }); B.box(x - 1, y - 7, 36, 2, 14, 1.6, { tone: "mid" }); if (i.loaded) B.cyl(x, y + 4.2, 24, 3, 9, { lit: true, steps: 14 }); }
    const fat = { 26: 1, 24: 1.5, 22: 2.1, 19: 3 }[i.awg];
    const hang = []; const pts = [38, ...poles.map(sc), X + 5]; for (let k = 1; k < pts.length; k++) for (let q = k === 1 ? 0 : 1; q <= 8; q++) { const s = q / 8; hang.push([pts[k - 1] + (pts[k] - pts[k - 1]) * s, 0, 38 - Math.sin(Math.PI * s) * Math.min(5, (pts[k] - pts[k - 1]) * 0.16)]); }
    for (const dy of [-5, 5]) B.put([38, X + 5, y + dy, y + dy, 38, 40], `<g style="--anatomy-weight:${fat}px">${B.line(hang.map((p) => [p[0], y + dy, p[2]]), "hi")}</g>`);
    B.box(X, y - 9, 0, 15, 18, 16, { inner: B.line([[X + 5, y + 9, 0.5], [X + 5, y + 9, 9], [X + 10, y + 9, 9], [X + 10, y + 9, 0.5]], "lo") });
    B.prism("y", [[X - 1.5, 16], [X + 16.5, 16], [X + 7.5, 25]], y - 10, y + 10, { shade: 0 });
    B.box(X + 1, y + 13, 0, 10, 8, 4, { lit: true }); B.box(X, y + 15, 4, 12, 3, 2.4, { lit: true });
    B.ruler(44, 284, 98, 60, 1, 10);
    B.flag(sc(o.sigLimit), 95, 0, 22, { cls: o.dialTone ? "good" : "bad" }); B.flag(sc(o.lossLimit), 91, 0, 30, { cls: o.loud ? "good" : "bad" });
    B.air([[sc(15), 97, 3], [sc(15), 97, 12]], "hi", { dashed: true });
    B.tag(t.mA, [83, 20, 34], -20, -46); B.tag(t.db, [133, 20, 34], 20, -46); const lr = o.sigLimit < o.lossLimit ? -1 : 1; B.tag(t.phone, [X + 11, y + 17, 6], i.kft > 48 ? -40 : 30, i.kft > 48 ? -90 : -2); B.tag(t.sig, [sc(o.sigLimit), 95, 0], 24 * lr, 50); B.tag(t.lossFlag, [sc(o.lossLimit), 91, 0], -24 * lr, 74); B.tag(t.battery, [12, 96, 2], -6, 44);
    return B.render(t.alt);
  },
  trunks(i, o, b, t) {
    const B = bench({ H: 84, plate: t.plate });
    B.unit(6, 24, 38, 60, 52, { name: t.a, vents: 6 }); B.unit(256, 14, 38, 46, 42, { name: t.b, vents: 4 });
    for (let r = 0; r < 3; r++) {
      const y = 34 + r * 23; B.box(50, y - 5, 0, 200, 10, 3, { tone: "lo", inner: B.dots([[53, y + 5, 1.5], [247, y + 5, 1.5]], { size: 0.7 }) });
      for (let k = 0; k < 20; k++) { const q = r * 20 + k, x = 60 + k * 9.5; if (q >= i.n) { B.cyl(x, y, 3, 2.2, 0.5, { tone: "lo", steps: 10, bevel: 0 }); continue; } B.cyl(x, y, 3, 3, 1.4, { tone: "mid", steps: 12 }); const h = o.each[q] * 40; if (h > 0.3) B.cyl(x, y, 4.4, 2.2, h, { tone: "mid", lit: q === i.n - 1 || o.each[q] > 0.5, steps: 12 }); }
    }
    B.box(104, 101, 0, 92, 15, 2, { tone: "lo" }); for (const [x, y, w, d] of [[104, 101, 92, 1.4], [104, 101, 1.4, 15], [194.6, 101, 1.4, 15]]) B.box(x, y, 2, w, d, 6, { tone: "lo", r: 0, bevel: 0 });
    const balls = Math.min(44, Math.round(o.lost)); for (let k = 0; k < balls; k++) B.cyl(108.5 + (k % 22) * 4, 106 + Math.floor(k / 22) * 5, 2, 1.7, 3, { cls: "bad", steps: 10, bevel: 1 });
    B.box(104, 116, 2, 92, 1.2, 4, { tone: "lo", r: 0, bevel: 0 });
    B.unit(132, 4, 36, 12, 66, { vents: 0 }); B.dial(150, 16, 52, 14, clamp(Math.log10(Math.max(o.b, 1e-5)) + 5, 0, 5) / 5, { limit: (Math.log10(+i.target) + 5) / 5, ghost: (Math.log10(b.b) + 5) / 5 }); B.lamp(150, 10, 68, o.meets);
    B.tag(t.block, [158, 17, 66], 40, -16); B.tag(t.first, [60, 34, 4 + o.each[0] * 40], -14, -64); const L = i.n - 1; B.tag(t.last, [60 + (L % 20) * 9.5, 34 + Math.floor(L / 20) * 23, 4], -60 - (L % 20) * 3, 56 + (L % 20) * 4.4 - Math.floor(L / 20) * 14); B.tag(t.lost, [160, 114, 3], 44, 34);
    return B.render(t.alt);
  },
  frame(i, o, b, t) {
    const B = bench({ H: 82, plate: t.plate });
    B.box(18, 24, 0, 48, 22, 4, { tone: "lo" }); B.box(37, 30, 4, 10, 6, 34, { tone: "mid" });
    const rim = [...Array(+i.slots)].map((_, k) => { const a = Math.PI / 2 - (k / i.slots) * 2 * Math.PI; return [42 + 24 * Math.cos(a), 42, 46 + 24 * Math.sin(a)]; });
    B.wheel("y", 42, 46, 29, 36, 42, { inner: B.dots(rim, { size: 1.6, tone: "hi" }) + B.line(B.circle(42, 46, 19).map(([x, z]) => [x, 42, z]), "faint", { closed: true }) + B.line(B.circle(42, 46, 5, 16).map(([x, z]) => [x, 42, z]), "mid", { closed: true }) });
    B.prism("y", [[40.6, 44], [43.4, 44], [43, 69], [41, 69]], 42, 45, { lit: true, tone: "hi" });
    B.unit(96, 18, 88, 14, 50, { vents: 0 });
    { const f = 32, wave = [...Array(61)].map((_, k) => [102 + k * 1.27, f, 28 + 14 * Math.sin((k / 60) * 2 * Math.PI)]), n = Math.round(i.rate / 500), s = [...Array(n)].map((_, k) => { const u = (k + 0.5) / n; return [[102 + u * 76, f, 28], [102 + u * 76, f, 28 + 14 * Math.sin(u * 2 * Math.PI)]]; }); B.put([100, 182, 32, 32.2, 10, 48], B.area([[100, f, 10], [180, f, 10], [180, f, 46], [100, f, 46]], "screen") + B.line([[102, f, 28], [178, f, 28]], "lo") + B.line(wave, "mid") + s.map((p) => B.line(p, "lit")).join("") + B.dots(s.map((p) => p[1]), { size: 1.5, tone: "hi" })); }
    B.cyl(222, 32, 0, 13, 4, { tone: "lo" }); for (let k = 0; k < 12; k++) if (k < i.bits) B.cyl(222, 32, 4 + k * 5.4, 9 - k * 0.35, 4.6, { lit: k === i.bits - 1 }); B.cyl(222, 32, 4 + i.bits * 5.4, 1.2, (12 - i.bits) * 5.4 + 3, { tone: "lo", steps: 8 });
    B.unit(250, 18, 38, 16, 36, { vents: 0 }); B.dial(269, 34, 23, 13, o.bps / 8e6, { ghost: b.bps / 8e6 });
    const u = 276 / o.frameBits, sig = i.signaling === "slot"; B.box(8, 70, 0, 284, 24, 4, { tone: "lo" }); let x = 12;
    if (i.framing > 0) { B.box(x, 74, 4, Math.max(1.3, i.framing * u - 0.3), 16, 20, { lit: true, cls: "mark", r: 0, bevel: 0 }); x += Math.max(i.framing * u, 1.4); }
    const w = (288 - x) / i.slots; for (let s = 0; s < i.slots; s++) { const f = sig && s === 0, g = sig && s === Math.floor(i.slots / 2); let inner = ""; for (let k = 1; k < i.bits; k++) inner += B.line([[x + (w - 0.7) * k / i.bits, 90, 4.6], [x + (w - 0.7) * k / i.bits, 90, 12]], "faint"); B.box(x, 74, 4, w - 0.7, 16, f ? 20 : 12, { lit: f || g, cls: f ? "mark" : g ? "sig" : "", r: 0.4, inner }); if (!sig) B.box(x + (w - 0.7) * (1 - 1 / i.bits), 76, 16, (w - 0.7) / i.bits, 12, 2, { cls: "sig", r: 0, bevel: 0 }); x += w; }
    { let inner = ""; for (let k = 0; k <= 20; k++) inner += B.line([[12 + k * 13.8, 98, 3], [12 + k * 13.8, k % 4 ? 100 : 102, 3]], k % 4 ? "lo" : "mid"); B.box(8, 98, 0, 284, 12, 3, { tone: "lo", inner: inner + B.topText(150, 107.5, 3, t.time, 5.4) }); }
    B.tag(t.wheel, [42, 44, 74], -8, -28); B.tag(t.wave, [140, 32, 50], -4, -40); B.tag(t.bits, [222, 32, 4 + i.bits * 5.4], 0, -Math.max(24, 86 - i.bits * 5)); B.tag(t.rate, [269, 36, 36], 10, -58); B.tag(t.framing, [13, 82, 22], -10, -44); B.tag(t.signal, [sig ? 12 + 276 * (Math.floor(i.slots / 2) + 0.5) / i.slots : 180, 88, 14], 60, 84);
    return B.render(t.alt);
  },
  slips(i, o, b, t) {
    const B = bench({ H: 68, plate: t.plate });
    for (const [x, name, f] of [[8, t.far, i.far], [240, t.near, i.near]]) { B.unit(x, 26, 50, 30, 54, { name, vents: 0 }); const n = M.CLOCKS[f] ? (Math.log10(M.CLOCKS[f]) + 12) / 8 : 0; B.dial(x + 25, 56, 34, 17, n); B.lamp(x + 25, 40, 56, M.CLOCKS[f] < 1e-7); }
    B.cable([[33, 60, 0], [33, 74, 0], [74, 74, 0]]); B.cable([[226, 74, 0], [264, 74, 0], [264, 60, 0]]);
    for (let k = 0; k < i.links; k++) { B.box(72 + k * 13, 10, 0, 10, 12, 16, { lit: k === 0, inner: B.line([[74 + k * 13, 22, 12], [80 + k * 13, 22, 12]], "lo") + B.dots([[77 + k * 13, 22, 5]], { size: 1 }) }); if (k) B.box(69 + k * 13, 15, 6, 3, 2, 2, { r: 0, tone: "lo" }); }
    B.box(72, 60, 0, 156, 26, 4, { tone: "lo" }); B.box(72, 60, 4, 156, 2, 14, { tone: "mid", r: 0 });
    const len = 148 * o.fill, full = [...Array(24)].map((_, k) => k * 6.17); if (len > 0.4) B.box(76, 63, 4, len, 18, 10, { lit: true, inner: full.filter((x) => x > 1 && x < len - 1).map((x) => B.line([[76 + x, 63, 14], [76 + x, 81, 14]], "faint") + B.line([[76 + x, 81, 14], [76 + x, 81, 4]], "faint")).join("") });
    B.box(76 + len, 62, 4, 2.4, 20, 16, { cls: "mark" }); B.box(72, 82.5, 4, 156, 1.6, 4, { r: 0, tone: "lo", bevel: 0 });
    { let inner = ""; for (let k = 0; k <= 25; k++) inner += B.line([[76 + k * 5.92, 115, 2.4], [76 + k * 5.92, k % 5 ? 113 : 111.4, 2.4]], k % 5 ? "lo" : "mid"); for (let k = 0; k <= 5; k++) inner += B.topText(78 + k * 28.8, 110.6, 2.4, String(k * 25), 4.4); B.box(72, 106, 0, 156, 9, 2.4, { tone: "lo", inner }); }
    B.box(76, 88, 0, 148, 16, 2, { tone: "lo" }); const n = Math.min(60, o.slipped); for (let k = 0; k < n; k++) B.box(79 + (k % 30) * 4.8, 89.5 + Math.floor(k / 30) * 7, 2, 1.8, 5.6, 5, { cls: "bad", r: 0, bevel: 0 });
    B.tag(t.fill, [76 + len, 72, 20], 0, -118 + len * 0.25); B.tag(t.links, [77, 16, 16], -20, -44); B.tag(t.full, [226, 63, 17], 26, -80); B.tag(t.slipped, [150, 103, 4], -30, 62);
    return B.render(t.alt);
  },
  echo(i, o, b, t) {
    const B = bench({ H: 78, plate: t.plate }), sc = (m) => 96 + (m / 3500) * 150, X = sc(i.miles);
    B.unit(8, 44, 28, 38, 26, { name: t.hybrid, vents: 2 }); B.box(12, 90, 0, 16, 12, 5, { lit: true }); B.box(10, 93, 5, 20, 5, 3, { lit: true });
    for (const [y, z] of [[50, 12], [72, 12]]) { B.box(36, y, z, X - 36, 2.6, 2.6, { r: 0, bevel: 0, tone: "mid" }); for (let x = 96; x < X; x += 25) B.box(x, y - 1, 0, 2, 4.6, z, { r: 0, tone: "lo" }); }
    B.air([[60, 54, 24], [82, 54, 24], [78, 54, 26.5]], "lit"); B.air([[82, 76, 24], [60, 76, 24], [64, 76, 26.5]], "lit");
    const n = Math.round(i.loss); B.box(40, 45, 0, 44, 36, 3, { tone: "lo" }); for (let k = 0; k < n; k++) for (const y of [45, 67]) B.box(42 + k * 2.7, y, 7, 1.8, 12.6, 13, { tone: "mid", r: 0, bevel: 0.3 });
    B.unit(X, 44, 26, 38, 26, { name: t.hybrid, vents: 2 });
    B.cyl(X + 13, 63, 28, 8, 4, { tone: "mid" }); { const a = (i.zl / 1800) * 5 - 2.5; B.box(X + 12, 62, 32, 2, 2, 5, { lit: true }); B.cyl(X + 13, 63, 32, 5.5, 3, { lit: true, inner: B.line([[X + 13, 63, 35], [X + 13 + 5 * Math.sin(a), 63 - 5 * Math.cos(a), 35]], "lit") }); }
    B.box(X + 30, 56, 0, 12, 16, 5, { lit: true }); B.box(X + 32, 54, 5, 5, 20, 3, { lit: true });
    const need = o.need, z = B.column(92, 8, 72, 0, 30, 2, { marks: [[i.loss, true]], ghosts: [7], limits: need === null ? [] : [[need]] });
    B.unit(130, 8, 36, 12, 34, { vents: 0 }); B.dial(148, 20, 21, 13, o.delay / 100, { limit: 0.45, ghost: b.delay / 100 }); B.lamp(148, 14, 36, o.verdict === "ok" || o.verdict === "edge");
    B.ruler(96, 246, 102, 3500, 100, 10);
    if (need !== null) B.tag(t.need, [104, 16, z(need)], 16, Math.min(-10, -90 + need * 3.4)); B.tag(t.delay, [152, 21, 34], 34, -40); B.tag(t.balance, [X + 13, 82, 6], i.miles > 2600 ? -40 : 30, i.miles > 2600 ? 60 : 74); B.tag(t.talker, [20, 100, 5], -4, 52); B.tag(t.pads, [54, 50, 20], -4, -46);
    return B.render(t.alt);
  },
  microwave(i, o, b, t) {
    const B = bench({ H: 108, plate: t.plate }), zs = 0.17, x0 = 26, sc = (m) => x0 + (m / 40) * 232, X = sc(+i.miles), y = 56, g = 3, zOf = (x) => { const d1 = ((x - x0) / 232) * 40; return g + M.earthBulge(d1, Math.max(0, i.miles - d1), i.k) * zs; };
    const n = 28; for (let k = 0; k < n; k++) { const a = x0 + ((X - x0) * k) / n, c = x0 + ((X - x0) * (k + 1)) / n; B.box(a, y - 15, 0, c - a, 30, zOf((a + c) / 2), { tone: "lo", r: 0, bevel: 0, crease: "faint" }); }
    const mid = (x0 + X) / 2, zm = zOf(mid); for (const [dx, dy] of [[-9, -9], [0, -10], [9, -8], [-5, 9], [6, 10]]) { const zt = zOf(mid + dx); B.cyl(mid + dx, y + dy, zt, 0.7, 2.4, { steps: 8, bevel: 0, tone: "lo" }); B.cone(mid + dx, y + dy, zt + 2.4, 3.4, 60 * zs - 2.4); }
    const top = g + o.tower * zs, r = 2.2 + i.dish * 0.55;
    for (const [x, s] of [[x0 - 8, 1], [X + 8, -1]]) {
      B.box(x - 6, y - 7, 0, 12, 14, g, { tone: "lo" }); const f = y + 3, h = top + 3 - g; let inner = ""; const m = Math.max(3, Math.round(h / 6)); for (let k = 0; k < m; k++) { const a = g + (h * k) / m, c = g + (h * (k + 1)) / m; inner += B.line([[x - 3, f, a], [x + 3, f, c]], "lo") + B.line([[x + 3, f, a], [x - 3, f, c]], "lo") + B.line([[x - 3, f, c], [x + 3, f, c]], "faint") + B.line([[x + 3, y - 3, a], [x + 3, f, c]], "faint"); }
      if (o.tall) inner += B.line([[x - 3, f, g + 300 * zs], [x + 3, f, g + 300 * zs]], "red");
      B.box(x - 3, y - 3, g, 6, 6, h, { r: 0, bevel: 0, inner }); const xa = s > 0 ? x + 3 : x - 5; B.wheel("x", y, top, r, xa, xa + 2, { lit: true, tone: "hi" });
      B.box(x - 8, y + 16, 0, 16, 12, 11, { inner: B.line([[x - 5, y + 28, 8], [x + 2, y + 28, 8]], "lo") + B.line([[x - 5, y + 28, 6], [x + 2, y + 28, 6]], "lo") }); B.cyl(x, y - 11, 0, 2.6, 6, { steps: 12 });
    }
    const a = x0 - 3, c = X + 3, F = (x) => { const d1 = ((x - x0) / 232) * 40, d2 = i.miles - d1; return d1 <= 0 || d2 <= 0 ? 0 : M.fresnel(i.ghz, d1, d2) * zs; }, xs = [...Array(41)].map((_, k) => x0 + ((X - x0) * k) / 40);
    B.air([[a, y, top], [c, y, top]], "lit"); for (const s of [1, -1]) B.air(xs.map((x) => [x, y, top + s * F(x)]), "hi", { dashed: true });
    const z = B.column(268, 14, 78, 0, 60, 5, { marks: [[clamp(o.margin, 0, 60), true]], ghosts: [b.margin], limits: [[38 + 2]] }); B.lamp(290, 20, 0, o.avail >= 0.9999);
    B.ruler(x0, x0 + 232, 100, 40, 1, 5);
    B.tag(t.tower, [x0 - 8, y, top + 4], -6, -32); B.tag(t.fresnel, [mid, y, top + F(mid)], 0, -40); B.tag(t.bulge, [mid, y + 15, Math.max(1, zm * 0.5)], -40, 74); B.tag(t.margin, [270, 24, z(clamp(o.margin, 0, 60))], -34, -46 + 0.7 * clamp(o.margin, 0, 50)); B.tag(t.goal, [280, 22, z(40)], 26, -44); B.tag(t.dish, [X + 4, y, top - r * 0.6], 40, 40);
    return B.render(t.alt);
  },
  fiber(i, o, b, t) {
    const B = bench({ H: 84, plate: t.plate }), sc = (k) => 88 + (clamp(k, 0, 250) / 250) * 154;
    B.unit(8, 44, 30, 32, 28, { name: t.laser }); B.unit(46, 44, 30, 32, 28, { name: t.amp, lit: o.g > 0, tone: o.g > 0 ? "hi" : "lo" }); B.unit(256, 44, 36, 32, 28, { name: t.rx }); B.lamp(274, 60, 30, o.ok);
    B.box(38, 59, 14, 8, 2, 2, { r: 0 }); B.box(76, 59, 14, 180, 2, 2, { r: 0, tone: "hi" }); for (const x of [82, 248]) B.box(x, 54, 0, 3, 12, 20, { tone: "lo" });
    const reels = Math.ceil(i.km / 10); for (let k = 0; k < reels; k++) { const x = sc(k * 10), w = 154 / 25; B.wheel("x", 60, 16, 14, x, x + 1.1, { tone: "mid" }); const full = Math.min(1, (i.km - k * 10) / 10); B.wheel("x", 60, 16, 7 + 5 * full, x + 1.1, x + w - 0.5, { tone: "lo", lit: k === reels - 1 }); }
    const z = B.column(62, 10, 70, -60, 40, 5, { marks: [[clamp(o.rx, -60, 40), true]], limits: [[o.sens]], ghosts: [b.rx] });
    B.unit(118, 8, 112, 12, 46, { vents: 0 });
    { const f = 20, T = 34, sig = 0.16 + 0.5 * Math.min(1.5, o.share), ps = [0, 1, 2].map((q) => [...Array(41)].map((_, k) => { const x = (k / 40) * 3, u = (x - q - 0.5) / sig; return [123 + x * T, f, 12 + (26 * Math.exp(-u * u * 1.6)) * Math.min(1, 0.34 / sig + 0.3)]; }));
      B.put([120, 228, 20, 20.2, 8, 46], B.area([[121, f, 8], [227, f, 8], [227, f, 45], [121, f, 45]], "screen") + [0, 1, 2, 3].map((q) => B.line([[123 + q * T, f, 12], [123 + q * T, f, 42]], "lo", { dashed: true })).join("") + B.line([[123, f, 12], [225, f, 12]], "mid") + ps.map((p) => B.line(p, o.share > 0.25 ? "red" : "lit")).join("")); }
    const s = B.ruler(88, 242, 98, 250, 10, 5); B.flag(s(o.lossKm), 95, 0, 28, { cls: i.km <= o.lossKm ? "good" : "bad" }); B.flag(s(o.dispKm), 91, 0, 38, { cls: i.km <= o.dispKm ? "good" : "bad" });
    B.tag(t.power, [62, 20, z(clamp(o.rx, -60, 40))], -26, -Math.max(8, 44 - (clamp(o.rx, -60, 40) + 60) * 0.5)); B.tag(t.sens, [74, 18, z(o.sens)], 14, -74); B.tag(t.pulse, [174, 20, 46], 0, -40); B.tag(t.lossFlag, [s(o.lossKm), 96, 0], -46, 62); B.tag(t.dispFlag, [s(o.dispKm), 92, 38], 40, -96); B.tag(t.reels, [sc(4), 72, 8], -44, 110);
    return B.render(t.alt);
  },
  voip(i, o, b, t) {
    const B = bench({ H: 50, plate: t.plate }), sc = (v) => 14 + (clamp(v, 0, 420) / 420) * 272;
    B.unit(8, 12, 32, 22, 30, { name: t.codec, vents: 3 }); B.box(44, 16, 0, 12, 12, 5, { lit: true }); B.box(42, 19, 5, 16, 5, 3, { lit: true });
    B.box(62, 22, 8, 176, 2, 2, { r: 0, tone: "lo" }); for (let k = 0; k < 12; k++) { const x = 66 + k * 14; if (k < i.routers) { B.box(x, 14, 0, 11, 17, 18, { inner: [5, 8, 11].map((q) => B.line([[x + 2, 31, q], [x + 9, 31, q]], "lo")).join("") + B.dots([[x + 3, 31, 15], [x + 5.5, 31, 15], [x + 8, 31, 15]], { size: 0.9, tone: "hi" }) }); B.cyl(x + 5.5, 22, 18, 1, 1 + i.queue / 9, { lit: true, steps: 8, bevel: 0.2 }); } else B.box(x + 2, 18, 0, 7, 10, 1.4, { tone: "lo" }); }
    B.unit(246, 10, 40, 22, 40, { name: t.buffer, vents: 0 }); B.dial(266, 32, 26, 12, o.load / 2, { limit: 0.5 }); B.lamp(266, 21, 42, o.verdict !== "overload" && o.sum <= 150);
    const s = 206 / 540; B.box(78, 48, 0, 212, 20, 3, { tone: "lo" }); let x = 81; [[8, "lo"], [20, "mid"], [8, "mid"], [12, "mid"]].forEach(([n], k) => { B.box(x, 51, 3, n * s - 0.5, 14, 14, { tone: "mid", r: 0, bevel: 0.3 }); x += n * s; });
    { let inner = ""; const w = o.payload * s; for (let k = 1; k < i.frames; k++) inner += B.line([[x + (w * k) / i.frames, 51, 15], [x + (w * k) / i.frames, 65, 15], [x + (w * k) / i.frames, 65, 3]], "mid"); B.box(x, 51, 3, w, 14, 12, { lit: true, inner }); }
    const R = B.ruler(14, 286, 104, 420, 10, 5); B.box(10, 80, 0, 280, 20, 3, { tone: "lo" });
    let at = 0; const cls = ["s0", "s1", "s2", "s3", "s4"], parts = [o.fill, o.send, o.queue, o.jitter, o.prop], where = []; parts.forEach((v, k) => { const a = sc(at), e = sc(at + v); where.push((a + e) / 2); if (e - a > 0.5) B.box(a, 83, 3, e - a - 0.3, 14, 12, { cls: cls[k], r: 0.3, bevel: 0.3 }); at += v; });
    if (at > 420) B.box(286, 82, 3, 4, 16, 16, { cls: "bad" });
    B.flag(sc(100), 101, 0, 26, { cls: o.sum <= 100 ? "good" : "" }); B.flag(sc(150), 101, 0, 26, { cls: o.sum <= 150 ? "good" : "bad" }); B.flag(sc(400), 101, 0, 26, { cls: o.sum <= 400 ? "" : "bad" });
    B.air([[sc(b.sum), 98, 3], [sc(b.sum), 98, 22]], "hi", { dashed: true });
    B.tag(t.codecTag, [24, 23, 32], -6, -40); B.tag(t.routers, [71, 22, 18 + i.queue / 9], 30, -54); B.tag(t.link, [274, 32, 42], 6, -46); B.tag(t.payload, [98 + o.payload * s, 60, 12], 22, o.payload > 300 ? -46 : -14); B.tag(t.sum, [Math.min(286, sc(o.sum)), 97, 6], o.sum > 300 ? -40 : -16, 64);
    return B.render(t.alt);
  },
  cells(i, o, b, t) {
    const B = bench({ W: 290, D: 178, H: 62, az: 56, plate: t.plate }), s = 11.4, cx = 113, cy = 89, pos = (q, r) => [cx + s * Math.sqrt(3) * (q + r / 2), cy + s * 1.5 * r];
    const [a, c] = { 3: [1, 1], 4: [2, 0], 7: [2, 1], 9: [3, 0], 12: [2, 2], 13: [3, 1] }[i.n], same = (q, r) => { const u = (q * (a + c) + r * c) / i.n, v = (-q * c + r * a) / i.n; return Number.isInteger(+u.toFixed(6)) && Number.isInteger(+v.toFixed(6)); };
    const reps = [], setOf = (q, r) => { let k = reps.findIndex(([x, y]) => same(q - x, r - y)); if (k < 0) { reps.push([q, r]); k = reps.length - 1; } return k + 1; };
    const all = []; for (let q = -4; q <= 4; q++) for (let r = -4; r <= 4; r++) if (Math.abs(q + r) <= 4) all.push([q, r]); all.sort((m, n) => Math.hypot(...pos(...m).map((v, k) => v - [cx, cy][k])) - Math.hypot(...pos(...n).map((v, k) => v - [cx, cy][k]))); all.forEach(([q, r]) => setOf(q, r));
    B.box(5, 6, 0, 216, 166, 3, { tone: "lo", r: 4 }); const mates = [];
    for (const [q, r] of all) { const [x, y] = pos(q, r), one = same(q, r), home = !q && !r, first = all.findIndex((m) => m[0] === q && m[1] === r) < 0 ? false : reps.some((m) => m[0] === q && m[1] === r), h = one ? 9 : first ? 5 : 3, ring = [...Array(6)].map((_, k) => [x + (s - 0.5) * Math.sin((k * Math.PI) / 3), y - (s - 0.5) * Math.cos((k * Math.PI) / 3)]);
      let inner = B.topText(x, y + (one ? 7 : 2.4), 3 + h, String(setOf(q, r)), 6.4, one ? "hi" : first ? "mid" : "lo"); if (i.sectors > 1 && one) for (let k = 0; k < i.sectors; k++) { const an = (k * 2 * Math.PI) / i.sectors; inner += B.line([[x, y, 3 + h], [x + (i.sectors == 3 ? s * 0.86 : s * 0.95) * Math.sin(an + (i.sectors == 3 ? Math.PI / 6 : 0)), y - (i.sectors == 3 ? s * 0.86 : s * 0.95) * Math.cos(an + (i.sectors == 3 ? Math.PI / 6 : 0)), 3 + h]], "mid"); }
      B.poly(0, 0, 3, ring, h, { tone: one ? "hi" : "lo", lit: one, inner, cls: home ? "home" : "" }); if (one) { B.cyl(x, y, 3 + h, 0.9, 18, { steps: 8, bevel: 0 }); B.cyl(x, y, 21 + h, 2.2, 2, { steps: 12 }); if (!home) mates.push([x, y, q, r]); } }
    const ph = [cx + s * Math.sin(Math.PI / 3), cy - s * Math.cos(Math.PI / 3)]; const near = mates.map((m) => [m, Math.hypot(m[0] - cx, m[1] - cy)]).sort((m, n) => m[1] - n[1]).slice(0, 6).map((m) => m[0]).sort((m, n) => Math.atan2(m[1] - cy, m[0] - cx) - Math.atan2(n[1] - cy, n[0] - cx)).slice(0, o.interferers);
    B.box(ph[0] - 1.6, ph[1] - 1.6, 12, 3.2, 3.2, 6, { cls: "good", r: 0.3 }); for (const [x, y] of near) B.air([[x, y, 32], [ph[0], ph[1], 19]], "red", { dashed: true }); B.air([[cx, cy, 33], [ph[0], ph[1], 19]], "lit");
    const far = near[0] ?? mates[0]; const z = B.column(246, 34, 46, 0, 40, 2, { marks: [[clamp(o.ci, 0, 40), true]], limits: [[18]], ghosts: [b.ci] }); B.lamp(276, 38, 0, o.meets);
    B.box(230, 84, 0, 52, 66, 3, { tone: "lo" }); const cards = Math.ceil(o.perCell / 5); for (let k = 0; k < 27; k++) { const x = 234 + (k % 9) * 5.2, y = 88 + Math.floor(k / 9) * 20; B.box(x, y, 3, 3.4, 16, k < cards ? 14 : 1.4, { tone: k < cards ? "mid" : "lo", lit: k === cards - 1 }); }
    B.tag(t.home, [cx, cy, 32], -10, -92); B.tag(t.mate, [far[0], far[1], 33], far[0] > cx ? 60 : -50, -64); B.tag(t.ci, [246, 43, z(clamp(o.ci, 0, 40))], 22, -72); B.tag(t.cards, [256, 146, 8], 6, 64);
    return B.render(t.alt);
  },
};
