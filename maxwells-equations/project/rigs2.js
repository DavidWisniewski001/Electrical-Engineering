// ---------- Machines for the lessons added chapter by chapter. ----------
const bench = (W, H, top, o = {}, more = []) => camera([...K.boxCorners({ x: -W / 2, y: -H / 2, w: W, d: H }, -18, 0), ...top.map((z) => (Array.isArray(z) ? z : [0, 0, z])), ...more], o);
const block = (P, x, y, w, d, z, h, tone = "mid", r = 2, bevel = 0.6, inner = "") => S(K.slabOf({ x, y, w, d, r }, z, h, P, 4, bevel), { tone, inner });
const post = (P, x, y, r, z, h, tone = "mid") => S(K.cylinder(x, y, r + 4, z, 3, P, 26, 0.5), { tone }) + S(K.cylinder(x, y, r, z + 3, h - 3, P, 22), { tone, crease: "none", inner: L([0.25, 0.75].map((k) => K.sideArc(x, y, r, z + h * k, P)).join(""), { tone: "faint" }) });
const screwsAt = (P, pts, size = 0.9) => D(pts.map((p) => K.iso(p, P)), { size });
const ball = (P, c, r, tone = "hi", lit = false) => S(G.sphereOf(c, r, P), { tone, lit });
const tube = (P, pts, r, o = {}) => T_KIT.tubePieces(pts, r, P, { maxLength: 40, ...o }).map((p) => T_KIT.tubeSvg(p)).join("");
const ruler = (P, x0, x1, y, step, every = 5, z = 0) => { const t = K.topTicks(x0, x1 + 0.01, step, every, y + 0.6, z + 0.8, [2.4, 4], P); return S(K.slabOf({ x: x0 - 3, y, w: x1 - x0 + 6, d: 9, r: 1 }, z, 0.8, P, 3), { tone: "lo", crease: "none" }) + L(t.minor, { tone: "lo" }) + L(t.major, { tone: "mid" }); };
const signAt = (P, x, y, z, g, plus) => { const [hx, hy] = across(P); return K.lineOnTop([x - g * hx, y - g * hy], [x + g * hx, y + g * hy], z, P) + (plus ? K.lineOnTop([x + g * hy * 1.3, y - g * hx * 1.3], [x - g * hy * 1.3, y + g * hx * 1.3], z, P) : ""); };
const signs = (d, off) => `<path class="sign${off ? " off" : ""}" d="${d}"/>`;
const fib = (n) => Array.from({ length: n }, (_, i) => { const z = 1 - (2 * (i + 0.5)) / n, r = Math.sqrt(1 - z * z), t = i * 2.39996; return [r * Math.cos(t), r * Math.sin(t), z]; });
// A surface z = f(x, y) as small shaded tiles, far ones first, on a solid block that reaches down to `foot`.
function relief(P, f, { x0, x1, nx, y0, y1, ny, foot, cls = () => "" }) {
  const X = (i) => x0 + ((x1 - x0) * i) / nx, Y = (j) => y0 + ((y1 - y0) * j) / ny, z = Array.from({ length: nx + 1 }, (_, i) => Array.from({ length: ny + 1 }, (_, j) => f(X(i), Y(j)))), out = [];
  for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) {
    const a = [X(i), Y(j), z[i][j]], b = [X(i + 1), Y(j), z[i + 1][j]], c = [X(i + 1), Y(j + 1), z[i + 1][j + 1]], d = [X(i), Y(j + 1), z[i][j + 1]];
    const sx = (b[2] + c[2] - a[2] - d[2]) / 2 / (b[0] - a[0]), sy = (c[2] + d[2] - a[2] - b[2]) / 2 / (d[1] - a[1]), m = Math.hypot(sx, sy, 1);
    const lum = Math.max(0, Math.min(1, (0.62 * sx - 0.35 * sy + 0.72) / m));   // light from upper left
    out.push(`<path class="tile ${cls(X(i + 0.5), Y(j + 0.5), (a[2] + c[2]) / 2)}" style="--l:${Math.round(lum * 100)}%" d="${poly([a, b, c, d], P, true)}"/>`);
  }
  const front = Array.from({ length: nx + 1 }, (_, i) => [X(i), y1, z[i][ny]]), side = Array.from({ length: ny + 1 }, (_, j) => [x1, Y(j), z[nx][j]]);
  out.push(`<path class="iso-shade edge" data-shade="2" d="${poly([...front, [x1, y1, foot], [x0, y1, foot]], P, true)}"/><path class="iso-shade edge" data-shade="0" d="${poly([...side, [x1, y1, foot], [x1, y0, foot]], P, true)}"/>`);
  return out.join("");
}

// Ch 2. Flow table with a square measuring frame and a paddle wheel.
RIGS.flow = () => {
  const U = 480, W = 340, H = 270, Z = 12;
  const P = bench(W, H, [40], { azimuth: 56, elevation: 38 }), list = knobs(P, H / 2 - 20, [["s", "s"], ["w", "w"], ["L", "L"], ["x", "x"]], 40, -140);
  const pool = { x: -152, y: -118, w: 304, d: 196, r: 8 }, cy = -20, at = (x, y) => [x * U, y * U + cy];
  return {
    P, animated: true, rate: (s) => 0.12 * s.w, drag: { id: "x", axis: [1, 0, 0], unit: U },
    label: "A shallow flow table with arrows showing which way the water moves. A square frame measures how much flows out through its four sides and how much runs around them. A paddle wheel in its middle turns with the swirl.",
    layers: [
      { key: () => 0, draw: () => base(P, W, H) + block(P, -160, -126, 320, 212, 0, Z, "mid", 11, 1) + L(K.planOutline(K.insetPlan(pool, 0), Z, P), { tone: "hi" }) + `<path class="water" d="${K.planOutline(K.insetPlan(pool, 1), Z, P)}"/>` + screwsAt(P, K.corners({ x: -160, y: -126, w: 320, d: 212 }, 5).map(([x, y]) => [x, y, Z])) },
      ...knobLayers(P, list),
      ...dialLayers(P, 132, H / 2 - 28, 22, "div", "fe", flow.div, () => 5),
      { key: (s) => [s.s, s.w], draw: (s) => {
        const out = [];
        for (let i = -5; i <= 5; i++) for (let j = -3; j <= 3; j++) { const x = i * 0.056, y = j * 0.056, [a, b] = flow.at(s, x, y), v = Math.hypot(a, b); if (v < 1e-9) continue; const l = squash(v, 0.35, 34), [X, Y] = at(x, y); out.push(arrow([X - (a / v) * l / 2, Y - (b / v) * l / 2, Z], [X + (a / v) * l / 2, Y + (b / v) * l / 2, Z], P, "fk", 1.4)); }
        return `<g class="soft">${out.join("")}</g>`;
      } },
      { key: (s, u) => [s.L, s.x, s.s, s.w, u.angle.toFixed(3)], draw: (s, u) => {
        const [X, Y] = at(s.x, 0), h = (s.L * U) / 2, z = Z + 10, out = [], c = [[-h, -h], [h, -h], [h, h], [-h, h]].map(([a, b]) => [X + a, Y + b, z]);
        for (const [a, b] of [[-h, -h], [h, -h], [-h, h]]) out.push(S(K.cylinder(X + a, Y + b, 2.4, Z, 10, P, 16), { tone: "mid" }));
        out.push(`<path class="glass" d="${poly(c, P, true)}"/>`, S(K.cylinder(X, Y, 3, Z, 10, P, 18), { tone: "mid" }));
        for (let k = 0; k < 4; k++) { const a = u.angle + (TAU * k) / 4, r = Math.min(15, h * 0.75); out.push(`<path class="iso-top edge" d="${poly([[X, Y, Z + 2], [X + r * Math.cos(a), Y + r * Math.sin(a), Z + 2], [X + r * Math.cos(a), Y + r * Math.sin(a), Z + 9], [X, Y, Z + 9]], P, true)}"/>`); }
        out.push(ball(P, [X, Y, Z + 11], 3, "hi", true), stroke([...c, c[0]], P, "gs path"), S(K.cylinder(X + h, Y + h, 2.4, Z, 10, P, 16), { tone: "mid" }));
        const f = squash(s.s * s.L, 0.12, 30), g = squash(s.w * s.L, 0.12, Math.max(14, h));
        for (const [nx, ny] of [[1, 0], [0, 1], [-1, 0], [0, -1]]) {
          const m = [X + nx * h, Y + ny * h, z], o = [m[0] + nx * Math.abs(f), m[1] + ny * Math.abs(f), z];
          out.push(f > 0 ? arrow(m, o, P, "fe", 3) : arrow(o, m, P, "fe", 3), arrow([m[0] + ny * g / 2, m[1] - nx * g / 2, z], [m[0] - ny * g / 2, m[1] + nx * g / 2, z], P, "fb", 3));
        }
        return out.join("");
      } },
    ],
  };
};

// Ch 3. Potential of two charges as a carved landscape.
RIGS.dipole = () => {
  const U = 900, W = 344, H = 274, Z = 66;
  const P = bench(W, H, [Z + 62], { azimuth: 58, elevation: 36 }), list = knobs(P, H / 2 - 20, [["q", "q"], ["d", "d"], ["r", "r"], ["\u03b8", "o"]], 40, -142);
  const h = (s, x, y) => Z + squash(Math.max(-1e7, Math.min(1e7, dipole.V(s, x / U, (y + 22) / U))), 1600, 56);
  return {
    P, drag: { id: "r", axis: [1, 0, 0], unit: U },
    label: "A carved landscape shows the electric potential around a positive and a negative charge: a peak over one and a pit over the other. A probe stands on the slope and a red arrow points downhill, which is the direction of the electric field.",
    layers: [
      { key: () => 0, draw: () => base(P, W, H) + block(P, -158, -124, 316, 204, 0, 6, "mid", 5, 1) + screwsAt(P, K.corners({ x: -158, y: -124, w: 316, d: 204 }, 4).map(([x, y]) => [x, y, 6])) },
      { key: (s) => [s.q, s.d], draw: (s) => relief(P, (x, y) => h(s, x, y), { x0: -150, x1: 150, nx: 44, y0: -117, y1: 73, ny: 28, foot: 6 }) },
      { key: (s) => [s.q, s.d, s.r, s.o], draw: (s) => {
        const [x, y] = dipole.at(s), [fx, fy] = dipole.F(s, x, y), E = Math.hypot(fx, fy) || 1, X = x * U, Y = -y * U - 22, z = h(s, X, Y), l = squash(E, 6000, 64), out = [];
        const ringPts = Array.from({ length: 73 }, (_, i) => { const t = (TAU * i) / 72, a = s.r * U * Math.cos(t), b = -22 + s.r * U * Math.sin(t); return [a, b, h(s, a, b) + 0.6]; }).filter((p) => p[1] > -117 && p[1] < 73);
        const cutAt = ringPts.findIndex((p, i) => i && Math.hypot(p[0] - ringPts[i - 1][0], p[1] - ringPts[i - 1][1]) > 24), way = cutAt > 0 ? [...ringPts.slice(cutAt), ...ringPts.slice(0, cutAt)] : ringPts;
        out.push(stroke(way, P, "gs thin"));
        for (const k of [1, -1]) { const cx = (k * s.d * U) / 2, cz = h(s, cx + k * 3, -16); out.push(tint("src", ball(P, [cx, -22, cz + 5], 6.5)), K.faceTextSvg(K.topMatrix([cx - 3, -19], cz + 12, P, "x"), k * s.q > 0 ? "+" : "\u2212", { size: 11, tone: "hi", anchor: "start" })); }
        out.push(S(K.cylinder(X, Y, 1.4, z, 18, P, 12), { tone: "hi", lit: true }), ball(P, [X, Y, z + 19], 4, "hi", true), arrow([X, Y, z + 19], [X + (fx / E) * l, Y - (fy / E) * l, z + 19], P, "fe", 3.4));
        return out.join("");
      } },
      ...knobLayers(P, list),
      ...dialLayers(P, 136, H / 2 - 28, 22, "E", "fe", dipole.E, (s) => niceTop(dipole.E(s))),
    ],
  };
};

// Ch 3. Flat magnetron: electrons leave the lower plate and curl over.
RIGS.magnetron = () => {
  const U = 6000, W = 350, H = 200, Z = 26, PL = { x: -140, y: -52, w: 280, d: 84, r: 4 };
  const P = bench(W, H, [Z + 90 + 16, 140], { azimuth: 64, elevation: 22 }), list = knobs(P, H / 2 - 20, [["V", "V"], ["B", "B"], ["d", "d"]], 42, -146);
  const path = (s) => { const out = [], end = magnetron.end(s), arcs = magnetron.hits(s) ? 1 : 12; for (let k = 0; k < arcs; k++) for (let i = k ? 1 : 0; i <= 40; i++) { const [x, y] = magnetron.at(s, (end * i) / 40), X = -124 + (x + k * TAU * magnetron.rad(s)) * U; if (X > 128) return out; out.push([X, 0, Z + 4 + y * U]); } return out; };
  return {
    P, animated: true, slow: 0.16, drag: null,
    label: "Two flat metal plates face each other with a gap between them. Blue arrows run along the plates and show the magnetic field. Electrons leave the lower plate, curl over in the field, and either drop back or reach the upper plate.",
    layers: [
      { key: () => 0, draw: () => base(P, W, H) + [[-120, -40], [120, -40], [-120, 20], [120, 20]].map(([x, y]) => post(P, x, y, 5, 0, Z - 4)).join("") + S(K.slabOf(PL, Z - 4, 8, P, 5, 0.8), { tone: "hi" }) + L(K.planOutline(K.insetPlan(PL, 4), Z + 4, P), { tone: "faint" }) },
      { key: (s) => s.d, draw: (s) => { const z = Z + 4 + s.d * U; return [-134, 134].map((x) => S(K.cylinder(x, -46, 3.4, Z + 4, z - Z - 4, P, 18), { tone: "mid", inner: L(Array.from({ length: 5 }, (_, i) => K.sideArc(x, -46, 3.4, Z + 4 + ((z - Z - 4) * (i + 0.5)) / 5, P)).join(""), { tone: "lo" }) })).join(""); } },
      { key: (s) => [s.B, s.d], draw: (s) => { const out = [], l = squash(s.B, 0.006, 62); for (const x of [-105, -45, 15, 75]) for (const k of [0.3, 0.75]) out.push(arrow([x, -46, Z + 4 + s.d * U * k], [x, -46 + l, Z + 4 + s.d * U * k], P, "fb", 1.8)); return out.join(""); } },
      { key: (s, u) => [s.V, s.B, s.d, u.angle.toFixed(3)], draw: (s, u) => {
        const pts = path(s), out = [stroke(pts, P, "track")], n = 5;
        if (pts.length > 3) for (let k = 0; k < n; k++) { const q = ((u.angle / TAU + k / n) % 1) * (pts.length - 1), i = Math.floor(q), a = pts[i], b = pts[Math.min(i + 1, pts.length - 1)], f = q - i; out.push(tint("src", ball(P, a.map((v, j) => v + (b[j] - v) * f), 3.4))); }
        const lv = Z + 4 + Math.min(magnetron.top(s), s.d) * U; out.push(stroke([[-140, 0, lv], [140, 0, lv]], P, "gs hair"));
        return out.join("");
      } },
      { key: (s) => s.d, draw: (s) => { const z = Z + 4 + s.d * U; return `<g class="see">${S(K.slabOf(PL, z, 7, P, 5, 0.8), { tone: "hi" })}</g>` + screwsAt(P, K.corners(PL, 8).map(([x, y]) => [x, y, z + 7])) + S(K.cylinder(0, -30, 5, z + 7, 9, P, 20), { tone: "mid" }) + K.faceTextSvg(K.topMatrix([14, -22], z + 7, P, "x"), "+", { size: 18, tone: "hi", anchor: "start" }); } },
      ...knobLayers(P, list),
      ...dialLayers(P, 136, H / 2 - 28, 22, "%", "fk", (s) => Math.min(100, (100 * magnetron.top(s)) / s.d), () => 100),
    ],
  };
};

// Ch 4. Oscillating dipole with a swinging arm that carries the wave.
RIGS.antenna = () => {
  const U = 72, W = 372, H = 200, Z = 26, O = [-126, 0];
  const P = bench(W, H, [[-126, 0, 272]], { azimuth: 62, elevation: 22 }), list = knobs(P, H / 2 - 20, [["p", "p"], ["f", "f"], ["r", "r"], ["\u03b8", "o"]], 40, -158);
  return {
    P, animated: true, slow: 0.3, drag: { id: "r", axis: [1, 0, 0], unit: U },
    label: "A small upright antenna stands on the left. An arm swings from straight up to level, and pins along it show the electric field in red and the magnetic field in blue as the wave travels out. A bead marks the listening point.",
    layers: [
      { key: () => 0, draw: () => base(P, W, H) + S(K.cylinder(O[0], 0, 20, 0, 5, P, 40, 0.8), { tone: "mid" }) + S(K.cylinder(O[0], 0, 8, 5, 10, P, 28), { tone: "mid" }) + ruler(P, O[0] + 12, O[0] + 12 + 3.2 * U, 34, U / 10, 10) },
      { key: (s, u) => u.angle.toFixed(3), draw: (s, u) => { const c = Math.cos(u.angle), z = Z + 6; return tint("copper", S(K.cylinder(O[0], 0, 2.2, 15, 40, P, 16), { tone: "hi", crease: "none" })) + tint("src", ball(P, [O[0], 0, 36 + 15 * c], 5)) + ball(P, [O[0], 0, 36], 2, "hi"); } },
      { key: (s, u) => [s.p, s.f, s.o, s.r, u.angle.toFixed(3)], draw: (s, u) => {
        const n = Math.sin(s.o), c = Math.cos(s.o), out = [], E0 = antenna.E({ ...s, r: 1 }), k = TAU / antenna.lambda(s), far = 3.1, at = (r) => [O[0] + r * U * n, 0, 36 + r * U * c], tE = [], tB = [];
        out.push(ball(P, at(far), 3, "mid"), stroke([at(0.1), at(far)], P, "gs"));
        const amp = squash(E0, 3, 46);
        for (let i = 0, r = 0.22; r <= far; r += 0.0138, i++) { const v = (amp * Math.cos(k * r - u.angle)) / Math.sqrt(1 + r * r) , p = at(r), e = [p[0] - c * v, 0, p[2] + n * v], b = [p[0], v * 0.8, p[2]]; tE.push(e); tB.push(b); if (i % 4 === 0) out.push(`<g class="fb"><path class="ar pin" d="${K.segment(p, b, P)}"/></g><g class="fe"><path class="ar pin" d="${K.segment(p, e, P)}"/></g>`); }
        out.push(`<g class="fb"><path class="ar rib" d="${poly(tB, P)}"/></g><g class="fe"><path class="ar rib" d="${poly(tE, P)}"/></g>`, ball(P, at(s.r), 5, "hi", true));
        const arc = Array.from({ length: 21 }, (_, i) => { const t = (s.o * i) / 20; return [O[0] + 30 * Math.sin(t), 0, 36 + 30 * Math.cos(t)]; }); out.push(stroke(arc, P, "gs thin"));
        return out.join("");
      } },
      ...knobLayers(P, list),
      ...dialLayers(P, 146, H / 2 - 28, 22, "E", "fe", antenna.E, (s) => niceTop(antenna.E({ ...s, o: Math.PI / 2 }))),
    ],
  };
};

// Ch 5. Washer carrying current from its hole to its rim.
RIGS.washer = () => {
  const U = 1900, W = 330, H = 280, Z = 52;
  const P = bench(W, H, [Z + 60], { azimuth: 56, elevation: 40 }), list = knobs(P, H / 2 - 20, [["I", "I"], ["a", "a"], ["b", "b"], ["\u03b4", "h"], ["\u03b7", "n"]], 38, -142);
  return {
    P, drag: { id: "b", axis: [1, 0, 0], unit: U },
    label: "A flat copper washer lies on four posts. Current comes up a center stud, spreads outward through the metal, and leaves at the rim clamp. Arrows show the current thinning out, and the metal is shaded warmer where it heats most.",
    layers: [
      { key: () => 0, draw: () => base(P, W, H) + block(P, -26, -46, 52, 52, 0, 7, "mid", 5) },
      { key: (s) => [s.b, s.h], draw: (s) => { const b = s.b * U - 8; return byDepth(P, [0.75, 2.35, 3.9, 5.45].map((t) => [Math.cos(t) * b, -20 + Math.sin(t) * b])).map(([x, y]) => post(P, x, y, 5, 0, Z)).join("") + tint("copper", S(K.cylinder(0, -20, 8, 7, Z - 7, P, 28), { tone: "hi", crease: "none" })); } },
      { key: (s) => [s.a, s.b, s.h, s.I, s.n], draw: (s) => {
        const a = s.a * U, b = s.b * U, h = s.h * 1000 * 1.6, z = Z + h, out = [tint("copper", S(K.cylinder(0, -20, b, Z, h, P, 90, 0.8), { tone: "hi" }))], hot = squash(washer.P(s) / s.h, 40000, 0.85), n = 12;
        for (let i = n - 1; i >= 0; i--) { const r = a + ((b - a) * (i + 1)) / n, q = (a / (a + ((b - a) * (i + 0.5)) / n)) ** 2; out.push(`<path class="heat" style="opacity:${(hot * q).toFixed(3)}" fill-rule="evenodd" d="${poly(circlePts(0, -20, z, r), P, true)}${poly(circlePts(0, -20, z, a + ((b - a) * i) / n), P, true)}"/>`); }
        out.push(L([0.25, 0.5, 0.75].map((k) => K.ring(0, -20, a + (b - a) * k, z, P, 72)).join(""), { tone: "faint" }));
        for (let i = 0; i < 12; i++) { const t = (TAU * (i + 0.5)) / 12, u = [Math.cos(t), Math.sin(t)]; for (const k of [0.04, 0.38, 0.7]) { const r = a + (b - a) * k, l = Math.min((b - a) * 0.3, squash(washer.j(s, r / U), 2.5e6, 34)); out.push(arrow([u[0] * r, -20 + u[1] * r, z], [u[0] * (r + l), -20 + u[1] * (r + l), z], P, "fs", 2)); } }
        out.push(tint("copper", S(K.cylinder(0, -20, a, z, 7, P, 40, 0.8), { tone: "hi" })) + S(K.cylinder(0, -20, Math.min(a * 0.75, 11), z + 7, 6, P, 6), { tone: "mid" }));
        out.push(tint("copper", L(K.ring(0, -20, b - 1.5, z, P, 90), { tone: "hi" })), arrow([0, -20, z + 16], [0, -20, z + 16 + 10 + squash(s.I, 600, 30)], P, "fs", 4));
        return out.join("");
      } },
      ...knobLayers(P, list),
      ...dialLayers(P, 130, H / 2 - 28, 22, "W", "fk", washer.P, (s) => niceTop(washer.P(s))),
    ],
  };
};

// Ch 5. Metal ball and a small charge on a slide.
RIGS.image = () => {
  const U = 900, W = 372, H = 220, Z = 86, X0 = -88, V0 = 70;
  const P = bench(W, H, [[X0, 0, Z + 74]], { azimuth: 62, elevation: 26 }), V = G.viewOf(P), pts = fib(150), list = knobs(P, H / 2 - 20, [["q", "q"], ["Q", "Q"], ["a", "a"], ["g", "g"]], 40, -158);
  return {
    P, drag: { id: "g", axis: [1, 0, 0], unit: U },
    label: "A large metal ball on an insulating post faces a small charged bead on a slide. Plus and minus signs on the ball show how its charge crowds toward or away from the bead. Two marks inside the ball show the image charges.",
    layers: [
      { key: () => 0, draw: () => base(P, W, H) + block(P, -8, -13, 180, 26, 0, 6, "mid", 3) + ruler(P, -2, 166, -4, 9, 10, 6) },
      { key: (s) => [s.a, s.q, s.Q, s.g], draw: (s) => {
        const a = s.a * U, foot = Z - a, out = [S(K.cylinder(X0, 0, 20, 0, 4, P, 40, 0.6), { tone: "mid" })], prof = [[4, 9]], n = Math.max(1, Math.floor(foot / 8));
        for (let i = 0; i < n; i++) { const z = 4 + ((foot - 4) * i) / n, h = (foot - 4) / n; prof.push([z + h * 0.35, 5.5], [z + h * 0.35, 9], [z + h * 0.65, 9], [z + h * 0.65, 5.5]); }
        prof.push([foot + a * 0.1, 5.5]); out.push(S(G.solidOf(prof, G.frameAlong([X0, 0, 0], [0, 0, 1]), P), { tone: "mid" }), ball(P, [X0, 0, Z], a));
        const top = Math.max(...[1, 0.5, 0, -0.5, -1].map((c) => Math.abs(image.sigma(s, c)))) || 1; let on = "";
        for (const p of pts) { if (G.dot3(p, V) < 0.12) continue; const v = image.sigma(s, p[0]) / top, g = 0.8 + 3 * Math.sqrt(Math.abs(v)); if (Math.abs(v) < 0.006) continue; const c = K.iso([X0 + p[0] * a, p[1] * a, Z + p[2] * a], P); on += `M${n1(c[0] - g)} ${n1(c[1])}h${n1(2 * g)}` + (v > 0 ? `M${n1(c[0])} ${n1(c[1] - g)}v${n1(2 * g)}` : ""); }
        out.push(signs(on)); return out.join("");
      } },
      { key: (s) => [s.a, s.q, s.Q, s.g], draw: (s) => {
        const x = X0 + image.d(s) * U, xi = X0 + image.x1(s) * U, F = image.F(s), l = Math.sign(F) * squash(Math.abs(F), 3e-6, 44), out = [stroke([[X0, 0, Z], [x, 0, Z]], P, "gs thin")];
        out.push(tint("src ghost", ball(P, [X0, 0, Z], 5) + ball(P, [xi, 0, Z], 3 + squash(Math.abs(image.q1(s)), 5e-9, 5))), block(P, x - 9, -11, 18, 22, 6.8, 6, "mid", 2), S(K.cylinder(x, 0, 2.6, 12.8, Z - 19, P, 18), { tone: "mid", crease: "none" }), tint("src", ball(P, [x, 0, Z], 7)));
        const [bx, by] = K.iso([x, 0, Z], P); out.push(signs(`M${n1(bx - 4)} ${n1(by)}h8M${n1(bx)} ${n1(by - 4)}v8`));
        if (Math.abs(l) > 2) out.push(l > 0 ? arrow([x + 9, 0, Z], [x + 9 + l, 0, Z], P, "fe", 3.4) : arrow([x, 0, Z + 13], [x + l, 0, Z + 13], P, "fe", 3.4));
        return out.join("");
      } },
      ...knobLayers(P, list),
      ...dialLayers(P, 146, H / 2 - 28, 22, "F", "fe", image.F, (s) => niceTop(image.F(s))),
    ],
  };
};

// Ch 5. Cube with two live walls; the sheet inside shows the potential on the middle level.
RIGS.box = () => {
  const A = 150, W = 320, H = 270, Z = 82, h = A / 2, cy = -18;
  const P = bench(W, H, [[-h, cy - h, 166], [h, cy - h, 166]], { azimuth: 57, elevation: 34 }), list = knobs(P, H / 2 - 20, [["V", "P"], ["V\u2032", "M"], ["x", "x"], ["n", "n"]], 42, -132);
  const wallAt = (x, v) => `<path class="iso-shade edge" data-shade="${x > 0 ? 0 : 1}" d="${poly([[x, cy - h, 8], [x, cy + h, 8], [x, cy + h, 8 + A], [x, cy - h, 8 + A]], P, true)}"/><path class="live" style="opacity:${(Math.abs(v) / 130).toFixed(2)}" d="${poly([[x, cy - h, 8], [x, cy + h, 8], [x, cy + h, 8 + A], [x, cy - h, 8 + A]], P, true)}"/>`;
  return {
    P, drag: { id: "x", axis: [1, 0, 0], unit: A },
    label: "A cube with two metal end walls held at set voltages and four grounded sides drawn as clear glass. A sheet across the middle rises where the potential is positive and sinks where it is negative. A bead rides on the center line.",
    layers: [
      { key: () => 0, draw: () => base(P, W, H) + block(P, -h - 14, cy - h - 10, A + 28, A + 20, 0, 8, "mid", 6, 1) + screwsAt(P, K.corners({ x: -h - 14, y: cy - h - 10, w: A + 28, d: A + 20 }, 6).map(([x, y]) => [x, y, 8])) },
      { key: (s) => s.M, draw: (s) => wallAt(-h, s.M) + `<path class="glass" d="${poly([[-h, cy - h, 8], [h, cy - h, 8], [h, cy - h, 8 + A], [-h, cy - h, 8 + A]], P, true)}"/>` },
      { key: (s) => [s.P, s.M, s.n], draw: (s) => { const f = (x, y) => Z + 0.6 * box.phi(s, Math.max(-0.5, Math.min(0.5, x / A)), (y - cy) / A); return relief(P, f, { x0: -h, x1: h, nx: 30, y0: cy - h, y1: cy + h, ny: 20, foot: Z - 1, cls: () => "" }).replace(/<path class="iso-shade edge".*$/, "") + L(poly(Array.from({ length: 31 }, (_, i) => [-h + (A * i) / 30, cy, f(-h + (A * i) / 30, cy) + 0.4]), P), { tone: "hi" }); } },
      { key: (s) => [s.P, s.M, s.n, s.x], draw: (s) => { const X = s.x * A, z = Z + 0.6 * box.probe(s), E = box.grad(s), l = Math.sign(E) * squash(Math.abs(E), 700, 48); return stroke([[X, cy, 8], [X, cy, z]], P, "gs hair") + ball(P, [X, cy, z + 3], 4.6, "hi", true) + (Math.abs(l) > 2 ? arrow([X, cy, z + 3], [X + l, cy, z + 3], P, "fe", 3.2) : ""); } },
      { key: (s) => s.P, draw: (s) => `<g class="see">${wallAt(h, s.P)}</g><path class="glass" d="${poly([[-h, cy + h, 8], [h, cy + h, 8], [h, cy + h, 8 + A], [-h, cy + h, 8 + A]], P, true)}"/><path class="glass" d="${poly([[-h, cy - h, 8 + A], [h, cy - h, 8 + A], [h, cy + h, 8 + A], [-h, cy + h, 8 + A]], P, true)}"/>` + [[-h, cy + h], [h, cy + h], [h, cy - h]].map(([x, y]) => S(K.cylinder(x, y, 2.6, 8, A, P, 14), { tone: "mid", crease: "none" })).join("") },
      ...knobLayers(P, list),
      ...dialLayers(P, 126, H / 2 - 28, 22, "V", "fk", box.probe, () => 100),
    ],
  };
};

// Ch 6. Capacitor with a sliding slab.
RIGS.slab = () => {
  const U = 900, W = 414, H = 196, Z = 30, X0 = -186, LL = slab.l * U, D0 = 88, y0 = -56;
  const P = bench(W, H, [[-100, 0, 124]], { azimuth: 62, elevation: 27 }), list = knobs(P, H / 2 - 20, [["V", "V"], ["\u03b5", "k"], ["d", "d"], ["x", "x"]], 40, -178), gap = (s) => 6 + s.d * 4200;
  return {
    P, drag: { id: "x", axis: [-1, 0, 0], unit: U },
    label: "Two flat plates hold a fixed charge. A clear plastic slab fills the space between them and can be drawn out to the right. A red arrow on the slab shows the force pulling it back in.",
    layers: [
      { key: () => 0, draw: () => base(P, W, H) + [[-172, -46], [-20, -46], [-172, 22], [-20, 22]].map(([x, y]) => post(P, x, y, 4, 0, Z)).join("") + block(P, 30, -50, 150, 76, 0, Z + 3, "mid", 4) + S(K.slabOf({ x: X0, y: y0, w: LL, d: D0, r: 3 }, Z, 4, P, 4, 0.6), { tone: "hi" }) },
      { key: (s) => [s.V, s.k, s.x, s.d], draw: (s) => { const z = Z + 4, n = Math.round(4 + squash(slab.Q(s), 2e-7, 34)), all = []; let on = ""; for (let i = 0; i < n; i++) { const x = X0 + 8 + ((i * 0.618) % 1) * (LL - 16), y = y0 + 8 + ((i + 0.5) / n) * (D0 - 16); on += signAt(P, x, y, z, 2.4, false); } return signs(on); } },
      { key: (s) => [s.x, s.d, s.k], draw: (s) => { const X = X0 + LL - s.x * U, h = gap(s) - 1.5; return `<g class="plastic" style="--k:${Math.round(18 + 9 * s.k)}%">${S(K.slabOf({ x: X, y: y0 + 2, w: LL, d: D0 - 4, r: 2 }, Z + 4.4, h, P, 3, 0.5), { tone: "hi" })}</g>` + S(K.cylinder(X + LL - 12, y0 + D0 / 2, 6, Z + 4.4 + h, 8, P, 24, 0.6), { tone: "mid" }); } },
      { key: (s) => [s.V, s.k, s.x, s.d], draw: (s) => { const z = Z + 5 + gap(s), n = Math.round(4 + squash(slab.Q(s), 2e-7, 34)); let on = ""; for (let i = 0; i < n; i++) on += signAt(P, X0 + 8 + ((i * 0.618) % 1) * (LL - 16), y0 + 8 + ((i + 0.5) / n) * (D0 - 16), z + 4, 2.4, true);
        const F = squash(slab.F(s), 2e-4, 70), X = X0 + 2 * LL - s.x * U + 4, zz = Z + 4 + gap(s) / 2, E = squash(slab.field(s), 2e5, gap(s) * 0.8);
        return S(K.slabOf({ x: X0, y: y0, w: LL, d: D0, r: 3 }, z, 4, P, 4, 0.6), { tone: "hi" }) + signs(on) + [0.1, 0.3, 0.5, 0.7, 0.9].map((k) => arrow([X0 + LL * k, y0 + D0 + 2, z], [X0 + LL * k, y0 + D0 + 2, z - Math.max(4, E)], P, "fe", 1.8)).join("") + (F > 1 ? arrow([X + F, y0 + D0 / 2, zz], [X, y0 + D0 / 2, zz], P, "fe", 4) : ""); } },
      ...knobLayers(P, list),
      ...dialLayers(P, 170, H / 2 - 28, 22, "V", "fk", slab.U, (s) => niceTop(slab.U(s))),
    ],
  };
};

// Ch 6. Iron shell, cut in half, in a uniform field.
RIGS.shield = () => {
  const U = 820, W = 350, H = 288, Z = 88, cy = -14;
  const P = bench(W, H, [[0, cy, Z + 40], [-160, cy - 100, Z]], { azimuth: 57, elevation: 36 }), list = knobs(P, H / 2 - 20, [["B", "H"], ["\u03bc", "m"], ["a", "a"], ["t", "t"]], 40, -146);
  const lines = (s) => { const u = { ...s, H: 1 }, out = []; for (let k = -6; k <= 6; k++) { let x = -0.19, y = k * 0.0195 + 1e-6; const pts = []; for (let i = 0; i < 520 && x < 0.19; i++) { pts.push([x, y]); const [a, b] = shield.field(u, x, y), m = Math.hypot(a, b) || 1, h = 0.0011, [c, d] = shield.field(u, x + (a / m) * h / 2, y + (b / m) * h / 2), n = Math.hypot(c, d) || 1; x += (c / n) * h; y += (d / n) * h; } out.push(pts); } return out; };
  return {
    P, drag: { id: "a", axis: [1, 0, 0], unit: U },
    label: "A hollow iron ball is cut in half to show its wall. Blue field lines come in from the left, bend into the iron, run around the cavity inside the wall, and leave on the right, so very few cross the hollow middle.",
    layers: [
      { key: () => 0, draw: () => base(P, W, H) + [-1, 1].map((k) => block(P, k * 160 - 5, cy - 104, 10, 208, 0, 12, "mid", 3)).join("") },
      { key: (s) => [s.a, s.t], draw: (s) => { const b = shield.b(s) * U, [bx, by] = K.iso([0, cy, Z], P), k = K.cameraOf(P).k * b + 3; return post(P, 0, cy, 14, 0, Math.max(4, Z - b)) + `<clipPath id="half2"><rect x="${n1(bx - k)}" y="${n1(by)}" width="${n1(2 * k)}" height="${n1(k)}"/></clipPath><g clip-path="url(#half2)">${S(G.sphereOf([0, cy, Z], b, P), { tone: "hi" })}</g><path class="iso-top edge iron" d="${poly(circlePts(0, cy, Z, b), P, true)}"/><path class="bowl" d="${poly(circlePts(0, cy, Z, s.a * U), P, true)}"/>` + L([0.5, 0.75].map((q) => K.ring(0, cy, s.a * U * q, Z - s.a * U * Math.sqrt(1 - q * q) * 0.0 , P, 50)).join(""), { tone: "faint" }); } },
      { key: (s) => [s.a, s.t, s.m], draw: (s) => lines(s).map((l) => { const p = l.filter((_, i) => i % 3 === 0 || i === l.length - 1).map(([x, y]) => [x * U, cy + y * U, Z + 0.5]), i = Math.floor(p.length * 0.12), j = Math.floor(p.length * 0.9); return stroke(p, P, "fl") + (p[i + 3] ? arrow(p[i], p[i + 3], P, "fb", 1.8) : "") + (p[j + 3] ? arrow(p[j], p[j + 3], P, "fb", 1.8) : ""); }).join("") },
      { key: (s) => [s.a, s.t, s.m, s.H], draw: (s) => { const l = 2 * s.a * U * Math.min(0.8, shield.in(s) / s.H); return (l > 2 ? arrow([-l / 2, cy, Z + 6], [l / 2, cy, Z + 6], P, "fb", 4) : "") + ball(P, [0, cy, Z + 6], 3.4, "hi", true); } },
      ...knobLayers(P, list),
      ...dialLayers(P, 138, H / 2 - 28, 22, "%", "fb", (s) => 100 / shield.factor(s), () => 100),
    ],
  };
};

// Ch 7. Coil, capacitor and resistor on a board with a knife switch.
RIGS.circuit = () => {
  const W = 360, H = 264, z = 8, loop = [[-130, 34], [-130, -84], [130, -84], [130, 34], [-130, 34]];
  const P = bench(W, H, [[-60, -84, 70], [130, -30, 78]], { azimuth: 57, elevation: 36 }), list = knobs(P, H / 2 - 20, [["V", "V"], ["R", "R"], ["L", "L"], ["C", "C"]], 40, -150);
  const lens = loop.slice(1).map((p, i) => Math.hypot(p[0] - loop[i][0], p[1] - loop[i][1])), all = lens.reduce((a, b) => a + b), at = (t) => { t = ((t % 1) + 1) % 1 * all; for (let i = 0; i < 4; i++) { if (t <= lens[i]) { const f = t / lens[i]; return [loop[i][0] + (loop[i + 1][0] - loop[i][0]) * f, loop[i][1] + (loop[i + 1][1] - loop[i][1]) * f]; } t -= lens[i]; } return loop[0]; };
  return {
    P, animated: true, slow: 0.1, drag: null, clock: 20,
    label: "A circuit board with a battery, a knife switch, a coil, a capacitor can and a resistor joined in one loop. Beads move along the wire to show the current after the switch closes.",
    layers: [
      { key: () => 0, draw: () => base(P, W, H) + block(P, -150, -104, 300, 160, 0, 5, "lo", 6, 0.8) + tint("coil", tube(P, G.fillet(loop.map(([x, y]) => [x, y, z]), 8, 5), 2, { maxLength: 50 })) },
      { key: (s) => s.L, draw: (s) => { const F = G.frameAlong([0, -84, 34], [1, 0, 0]), n = Math.round(8 + 14 * Math.log10(s.L / 0.001) / 2), r = 21, out = [block(P, -62, -100, 14, 32, 5, 12, "mid"), block(P, 48, -100, 14, 32, 5, 12, "mid"), S(G.solidOf([[-60, r], [60, r]], F, P), { tone: "hi" })]; const w = []; for (let i = 0; i < n; i++) w.push(G.arcOf(F, -50 + (100 * i) / (n - 1), r + 1.2, P, { least: -0.05 })); out.push(`<path class="turns" d="${w.join("")}"/>`); return out.join(""); } },
      { key: (s) => s.C, draw: (s) => { const h = 22 + 13 * Math.log10(s.C / 1e-7); return S(K.cylinder(130, -30, 19, 5, 3, P, 36), { tone: "mid" }) + S(K.cylinder(130, -30, 17, 8, h, P, 44, 1), { tone: "hi", inner: L(K.sideArc(130, -30, 17, 13, P, 30) + K.sideArc(130, -30, 17, 5 + h, P, 30), { tone: "lo" }) }) + L(K.lineOnTop([122, -38], [138, -22], 8 + h, P) + K.lineOnTop([138, -38], [122, -22], 8 + h, P), { tone: "lo", free: true }); } },
      { key: () => 0, draw: () => block(P, -150, -62, 40, 54, 5, 34, "mid", 3, 1, "") + S(K.cylinder(-138, -48, 4, 39, 4, P, 18), { tone: "hi" }) + S(K.cylinder(-122, -48, 4, 39, 4, P, 18), { tone: "hi" }) + block(P, -98, 26, 12, 16, 5, 9, "mid") + block(P, -52, 26, 12, 16, 5, 9, "mid") },
      { key: (s) => s.R, draw: (s) => { const F = G.frameAlong([50, 34, 15], [1, 0, 0]); return block(P, 14, 27, 8, 14, 5, 6, "mid") + block(P, 78, 27, 8, 14, 5, 6, "mid") + S(G.solidOf([[-38, 6], [-34, 9.5], [34, 9.5], [38, 6]], F, P), { tone: "hi", inner: L([-20, -10, 0, 10, 20].map((x) => G.arcOf(F, x, 9.5, P)).join(""), { tone: "mid" }) }); } },
      { key: (s, u) => [s.V, s.R, s.L, s.C, u.angle.toFixed(3)], draw: (s, u) => {
        const T = (u.angle / TAU) * 20, on = T > 0.15, a = on ? 0 : 0.7, out = [stroke([[-92, 34, 15], [-92 + 48 * Math.cos(a), 34, 15 + 48 * Math.sin(a)]], P, "blade"), ball(P, [-92 + 48 * Math.cos(a), 34, 16 + 48 * Math.sin(a)], 3.4)];
        const top = circuit.iPk(s), n = 90; let q = 0; for (let i = 0; i < n; i++) q += (circuit.i(s, (T * (i + 0.5)) / n) / top) * (T / n);
        for (let k = 0; k < 16; k++) { const [x, y] = at(k / 16 + q * 0.05); if ((y < -80 && Math.abs(x) < 62) || (x > 110 && y > -50 && y < -10) || (x < -108 && y > -64 && y < -6) || (y > 30 && x > 12 && x < 88) || (y > 30 && x < -40 && x > -100)) continue; out.push(tint("src", ball(P, [x, y, z + 2.5], 2.8))); }
        const i = circuit.i(s, T) / top, l = 46 * i; if (Math.abs(l) > 2) out.push(arrow([100 - l / 2, -84, z + 14], [100 + l / 2, -84, z + 14], P, "fs", 3.4));
        return out.join("");
      } },
      ...knobLayers(P, list),
      ...dialLayers(P, 142, H / 2 - 28, 22, "I", "fs", (s, u) => circuit.i(s, (u.angle / TAU) * 20), (s) => niceTop(circuit.iPk(s))),
    ],
  };
};

// Ch 7. Three cables meeting in a box, with a pulse on its way in.
RIGS.joint = () => {
  const W = 380, H = 270, z = 22, c = [0, -20], arms = [[-1, 0], [0.86, -0.5], [0.86, 0.5]], far = 160;
  const P = bench(W, H, [[-100, -20, 84]], { azimuth: 57, elevation: 36 }), list = knobs(P, H / 2 - 20, [["Z", "Z"], ["R", "R"], ["V", "V"]], 42, -156);
  const at = (a, r, h = 0) => [c[0] + a[0] * r, c[1] + a[1] * r, z + h];
  const hump = (a, r0, v, V) => { const A = squash(v, V * 0.6, 58), pts = []; if (Math.abs(A) < 1.5) return ""; for (let i = -20; i <= 20; i++) { const r = r0 + i * 1.7; if (r < 34 || r > far) continue; pts.push([r, A * Math.exp(-((i / 8) ** 2))]); } if (pts.length < 3) return ""; const up = pts.map(([r, h]) => at(a, r, 9 + h)), low = [at(a, pts[pts.length - 1][0], 9), at(a, pts[0][0], 9)]; return `<path class="hump" d="${poly([...up, ...low], P, true)}"/>` + stroke(up, P, "crest"); };
  return {
    P, animated: true, slow: 0.2, drag: null,
    label: "Three coaxial cables meet at a junction box that holds three equal resistors. A voltage pulse arrives on the left cable, splits toward the other two, and part of it may bounce back.",
    layers: [
      { key: () => 0, draw: () => base(P, W, H) + arms.map((a) => at(a, 140)).map(([x, y]) => block(P, x - 9, y - 9, 18, 18, 0, 14, "mid")).join("") },
      { key: (s) => s.Z, draw: (s) => byDepth(P, arms.map((a) => [a[0], a[1], a])).map(([, , a]) => tint("jacket", tube(P, [at(a, 24), at(a, 126)], 8, { rings: { pitch: 5 } })) + tube(P, [at(a, 126), at(a, 144)], 6, { rings: { pitch: 2, twist: 1 } }) + tint("copper", tube(P, [at(a, 144), at(a, far)], 1.4 + 40 / s.Z))).join("") },
      { key: (s) => s.R, draw: (s) => { const p = K.circleRing(c[0], c[1], 32, 6), out = [S(K.cylinder(c[0], c[1], 33, 0, 38, P, 48, 1.2), { tone: "hi", inner: L(K.sideArc(c[0], c[1], 33, 31, P, 40), { tone: "lo" }) }), `<path class="bowl" d="${poly(circlePts(c[0], c[1], 38, 28), P, true)}"/>`]; for (const a of arms) out.push(tint("coil", tube(P, [[c[0], c[1], 40], [c[0] + a[0] * 27, c[1] + a[1] * 27, 40]], 1.2)), S(G.solidOf([[8, 3 + s.R / 40], [21, 3 + s.R / 40]], G.frameAlong([c[0], c[1], 40], [a[0], a[1], 0]), P), { tone: "hi", lit: true })); out.push(ball(P, [c[0], c[1], 41], 3)); return out.join(""); } },
      { key: (s, u) => [s.Z, s.R, s.V, u.angle.toFixed(3)], draw: (s, u) => { const t = u.angle / TAU, r = 34 + 126 * Math.abs(1 - 2 * t); return t < 0.5 ? hump(arms[0], r, s.V, s.V) + arrow(at(arms[0], r + 10, 16), at(arms[0], r - 14, 16), P, "fk", 2) : [1, 0, 2].map((i) => hump(arms[i], r, i ? joint.out(s) : joint.back(s), s.V)).join(""); } },
      ...knobLayers(P, list),
      ...dialLayers(P, 150, H / 2 - 28, 22, "%", "fk", (s) => 100 * joint.G(s), () => 100),
    ],
  };
};

// Ch 8. Coaxial cable upright; the energy flows in the gap.
RIGS.cable = () => {
  const U = 4200, W = 330, H = 250, Z0 = 14, HT = 146, az = (56 * Math.PI) / 180, side = [Math.sin(az), -Math.cos(az)], cx = -14, cy = -18;
  const P = bench(W, H, [[-103, -107, Z0 + HT], [0, 0, Z0 + HT + 26]], { azimuth: 56, elevation: 28 }), list = knobs(P, H / 2 - 20, [["V", "V"], ["I", "I"], ["a", "a"], ["b", "b"]], 40, -138);
  return {
    P, animated: true, slow: 0.3, drag: { id: "b", axis: [side[0], side[1], 0], unit: U },
    label: "A coaxial cable stands upright with a window cut in its outer conductor. Red arrows point outward for the electric field, blue rings circle the core for the magnetic field, and dark arrows rising in the gap show where the energy travels.",
    layers: [
      { key: () => 0, draw: () => base(P, W, H) + S(K.cylinder(cx, cy, 98, 0, 5, P, 80, 0.8), { tone: "mid" }) + S(K.cylinder(cx, cy, 92, 5, 9, P, 80, 0.8), { tone: "mid", inner: L(K.sideArc(cx, cy, 92, 9, P, 50), { tone: "faint" }) }) },
      { key: (s) => s.b, draw: (s) => shell(P, cx, cy, az, s.b * U, Z0, HT) },
      { key: (s) => s.a, draw: (s) => tint("copper", S(K.cylinder(cx, cy, s.a * U, Z0, HT + 8, P, 40, 0.6), { tone: "hi", crease: "none" })) },
      { key: (s, u) => [s.V, s.I, s.a, s.b, u.angle.toFixed(3)], draw: (s, u) => {
        const out = [], at = (r, z) => [cx + side[0] * r * U, cy + side[1] * r * U, z], w = s.b - s.a;
        for (const q of [0.25, 0.65]) { const r = s.a + w * q, z = Z0 + 92; out.push(stroke(circlePts(cx, cy, z, r * U, 40, az - 1.45, az + 1.45), P, "fl ringb")); const d = 6 / (r * U), t = az + 0.35, p = (e) => [cx + r * U * Math.cos(e), cy + r * U * Math.sin(e), z]; out.push(arrow(p(t - d), p(t + d), P, "fb", 1.2 + squash(cable.B(s, r), 1e-3, 2.2))); }
        for (const z of [Z0 + 128, Z0 + 112]) for (const k of [-1, 1]) { const l = Math.min(w * U * 0.85, squash(cable.Ea(s), 6e4, w * U)); out.push(arrow(at(k * s.a, z), at(k * (s.a + l / U), z), P, "fe", 2.2)); }
        for (const k of [-1, 1]) for (const q of [0.14, 0.38, 0.62, 0.86]) { const r = s.a + w * q, l = 6 + squash(cable.S(s, r), 4e6, 40), z = Z0 + 14 + ((u.angle / TAU + q * 0.4) % 1) * 22; out.push(arrow(at(k * r, z), at(k * r, z + l), P, "fk", 1.4 + squash(cable.S(s, r), 4e6, 3))); }
        out.push(arrow([cx, cy, Z0 + HT + 10], [cx, cy, Z0 + HT + 12 + squash(s.I, 12, 26)], P, "fs", 4));
        return out.join("");
      } },
      ...knobLayers(P, list),
      ...dialLayers(P, 130, H / 2 - 28, 22, "W", "fk", cable.P, (s) => niceTop(cable.P(s))),
    ],
  };
};

// Ch 8. U-shaped lifting magnet and its bar.
RIGS.lifter = () => {
  const W = 350, H = 230, y0 = -34, D0 = 44, T0 = 112;
  const P = bench(W, H, [[0, 0, 206]], { azimuth: 60, elevation: 25 }), list = knobs(P, H / 2 - 20, [["I", "I"], ["N", "N"], ["\u03bc", "m"], ["g", "g"], ["A", "A"]], 38, -150), wd = (s) => 14 + s.A * 1e4 * 1.2;
  return {
    P, drag: { id: "g", axis: [0, 0, 1], unit: 5200 },
    label: "A U-shaped iron core with a coil on each leg faces an iron bar hanging from a frame. Blue arrows run through the core and across the two gaps, and red arrows show the pull on the bar.",
    layers: [
      { key: () => 0, draw: () => base(P, W, H) + [-128].map((x) => post(P, x, -12, 6, 0, 184)).join("") },
      { key: (s) => [s.A, s.N, s.I], draw: (s) => {
        const w = wd(s), out = [block(P, -46 - w / 2, y0, 92 + w, D0, 6, w * 0.8, "hi", 3, 1)];
        for (const x of [-46, 46]) { const z = 6 + w * 0.8, plan = { x: x - w / 2, y: y0, w, d: D0, r: 2 }, c = { x: x - w / 2 - 8, y: y0 - 8, w: w + 16, d: D0 + 16, r: 9 }; out.push(S(K.slabOf(plan, z, T0 - z, P, 3, 0.8), { tone: "hi" })); const n = Math.round(5 + s.N / 90), h = T0 - z - 26; out.push(tint("copper", S(K.slabOf(c, z + 8, h, P, 6, 2), { tone: "hi", inner: L(Array.from({ length: n - 1 }, (_, i) => K.sideSeam(c, z + 8 + (h * (i + 1)) / n, P, 6)).join(""), { tone: "mid" }) })), `<path class="iso-top edge" d="${K.planOutline(plan, z + 8 + h, P)}"/>`, S(K.slabOf(plan, z + 8 + h, T0 - z - 8 - h, P, 3, 0.8), { tone: "hi" })); }
        return out.join("");
      } },
      { key: (s) => [s.A, s.g, s.I, s.N, s.m], draw: (s) => {
        const w = wd(s), z = T0 + 1 + s.g * 5200, B = squash(lifter.B(s), 0.7, 40), F = squash(lifter.F(s), 150, 44), out = [];
        for (const x of [-46, 46]) if (s.g > 2e-4) for (const y of [-26, -4]) out.push(x < 0 ? arrow([x, y, T0], [x, y, z], P, "fb", 1.2 + B / 20) : arrow([x, y, z], [x, y, T0], P, "fb", 1.2 + B / 20));
        out.push(S(K.slabOf({ x: -62 - w / 4, y: y0, w: 124 + w / 2, d: D0, r: 3 }, z, 20, P, 3, 1), { tone: "hi" }), S(K.cylinder(0, -12, 5, z + 20, 8, P, 20), { tone: "mid" }));
        const n = 7, zt = 178, zb = z + 28; if (zt - zb > 8) out.push(stroke(Array.from({ length: n * 12 + 1 }, (_, i) => { const t = (TAU * i) / 12; return [6 * Math.cos(t), -12 + 6 * Math.sin(t), zb + ((zt - zb) * i) / (n * 12)]; }), P, "gs"));
        out.push(block(P, -138, -20, 150, 16, 178, 9, "mid", 3));
        const f = y0 + D0 + 0.5; if (B > 1) out.push(arrow([-20, f, z + 10], [-20 + B, f, z + 10], P, "fb", 3), arrow([20, f, 6 + w * 0.4], [20 - B, f, 6 + w * 0.4], P, "fb", 3));
        if (F > 1.5) for (const x of [-46, 46]) out.push(arrow([x + (x < 0 ? -28 : 28), f, z + 12], [x + (x < 0 ? -28 : 28), f, z + 12 - F], P, "fe", 4));
        return out.join("");
      } },
      ...knobLayers(P, list),
      ...dialLayers(P, 138, H / 2 - 28, 22, "F", "fe", lifter.F, (s) => niceTop(lifter.F(s))),
    ],
  };
};

// Ch 9. Two half-discs of glass on a protractor table.
RIGS.glass = () => {
  const W = 340, H = 300, Z = 22, R = 92, cy = -14, TR = 122;
  const P = bench(W, H, [Z + 40], { azimuth: 57, elevation: 44 }), list = knobs(P, H / 2 - 20, [["\u03b8", "o"], ["n", "n"], ["n\u2032", "m"]], 42, -138), z = Z + 20;
  const halfDisc = (from) => Array.from({ length: 41 }, (_, i) => { const t = from + (Math.PI * i) / 40; return [R * Math.cos(t), cy + R * Math.sin(t)]; });
  const tone = (n) => `--k:${Math.round(8 + 38 * (n - 1))}%`;
  return {
    P, drag: null,
    label: "A round table marked in degrees holds two half-discs of clear material that meet along a straight edge. A ray comes in through the near half. At the edge part of it bounces and part bends into the far half. Red and blue lines show the two polarizations.",
    layers: [
      { key: () => 0, draw: () => { const t = K.radialTicks(0, cy, TR - 3, 72, 6, Z, [2, 3.2], P); return base(P, W, H) + S(K.cylinder(0, cy, 40, 0, 6, P, 50), { tone: "mid" }) + S(K.cylinder(0, cy, TR, 6, Z - 6, P, 96, 1), { tone: "mid", inner: L(K.knurl(0, cy, TR, 9, Z - 4, 120, P) + K.sideArc(0, cy, TR, 9, P, 60) + K.sideArc(0, cy, TR, Z - 4, P, 60), { tone: "lo" }) }) + L(K.ring(0, cy, TR - 3, Z, P, 90) + t.minor, { tone: "lo" }) + L(t.major, { tone: "mid" }); } },
      { key: (s) => s.m, draw: (s) => `<g class="plastic" style="${tone(s.m)}">${S(K.extrude(halfDisc(Math.PI), Z, 18, P), { tone: "hi" })}</g>` },
      { key: (s) => s.n, draw: (s) => `<g class="plastic" style="${tone(s.n)}">${S(K.extrude(halfDisc(0), Z, 18, P), { tone: "hi" })}</g>` },
      { key: (s) => [s.o, s.n, s.m], draw: (s) => {
        const at = (a, r, up) => [r * Math.sin(a), cy + up * r * Math.cos(a), z], O = [0, cy, z], out = [stroke([[0, cy - R, z], [0, cy + R, z]], P, "gs hair")], Rs = glass.Rs(s) / 100, Rp = glass.Rp(s) / 100, t = glass.t(s), off = 2.4;
        const beam = (a, b, cls, p) => (p < 0.0015 ? "" : `<g class="${cls}" style="opacity:${(0.25 + 0.75 * Math.sqrt(p)).toFixed(2)}">${stroke([a, b], P, "ar").replace("<path", `<path style="stroke-width:${(0.8 + 4.4 * Math.sqrt(p)).toFixed(1)}"`)}</g>`), sh = (p, k) => [p[0] + k * Math.cos(s.o), p[1], p[2]];
        const src = at(-s.o, R + 20, 1); out.push(tint("", block(P, src[0] - 8, src[1] - 8, 16, 16, Z, 24, "hi", 4)));
        for (const [cls, r, k] of [["fe", Rs, -off], ["fb", Rp, off]]) { out.push(beam(sh(at(-s.o, R + 10, 1), k), sh(O, k), cls, 1), beam(sh(O, k), sh(at(s.o, R + 16, 1), k), cls, r)); if (!glass.full(s)) out.push(beam(sh(O, k), sh(at(t, R + 16, -1), k), cls, 1 - r)); }
        const m = at(-s.o, R * 0.55, 1), m2 = at(-s.o, R * 0.45, 1); out.push(arrow(m, m2, P, "fk", 3));
        const arc = (a, up, r) => stroke(Array.from({ length: 13 }, (_, i) => at((a * i) / 12, r, up)), P, "gs thin"); out.push(arc(-s.o, 1, 26), arc(s.o, 1, 26)); if (!glass.full(s)) out.push(arc(t, -1, 30));
        return out.join("");
      } },
      ...knobLayers(P, list),
      ...dialLayers(P, 134, H / 2 - 28, 22, "%", "fb", glass.Rp, () => 100),
    ],
  };
};

// Ch 9. Block of metal with the wave dying out along its top edge.
RIGS.skin = () => {
  const W = 384, H = 210, U = 11000, X0 = -64, Z = 58;
  const P = bench(W, H, [[-100, 0, Z + 66], [60, 0, Z + 40]], { azimuth: 62, elevation: 26 }), list = knobs(P, H / 2 - 20, [["f", "f"], ["\u03c3", "c"], ["\u03bc", "m"], ["z", "z"]], 40, -164);
  return {
    P, animated: true, slow: 0.25, drag: { id: "z", axis: [1, 0, 0], unit: U },
    label: "A wave arrives from the left and enters a block of metal. Red pins show the electric field and blue pins the magnetic field, both shrinking with depth. The metal is shaded where the current flows, and a marker shows the chosen depth.",
    layers: [
      { key: () => 0, draw: () => base(P, W, H) + block(P, X0 - 6, -50, 240, 92, 0, 6, "mid", 4) + tint("metal", block(P, X0, -44, 228, 80, 6, Z - 6, "hi", 2, 0.8)) + ruler(P, X0 + 4, X0 + 224, 24, 11, 5, Z) },
      { key: (s) => [s.f, s.c, s.m], draw: (s) => { const out = [], n = 40; for (let i = 0; i < n; i++) { const a = (0.02 * i) / n, q = Math.exp((-2 * (a + 0.01 / n)) / skin.d(s)); if (q < 0.01) break; out.push(`<path class="heat" style="opacity:${(q * 0.9).toFixed(2)}" d="${poly([[X0 + 1 + a * U, -43, Z + 0.2], [X0 + 1 + (a + 0.02 / n) * U, -43, Z + 0.2], [X0 + 1 + (a + 0.02 / n) * U, 23, Z + 0.2], [X0 + 1 + a * U, 23, Z + 0.2]], P, true)}"/>`); } return out.join(""); } },
      { key: (s, u) => [s.f, s.c, s.m, u.angle.toFixed(3)], draw: (s, u) => {
        const out = [], y = -10, z0 = Z + 34, tE = [], tB = [];
        for (let x = -108; x < 0; x += 6) { const v = Math.cos(x * 0.06 - u.angle), p = [X0 + x, y, z0]; out.push(`<g class="fb"><path class="ar pin" d="${K.segment(p, [p[0], y + 30 * v, z0], P)}"/></g><g class="fe"><path class="ar pin" d="${K.segment(p, [p[0], y, z0 + 30 * v], P)}"/></g>`); }
        for (let i = 0; i <= 110; i++) { const d = (0.02 * i) / 110, e = 30 * skin.at(s, d, u.angle), b = 30 * skin.at(s, d, u.angle - Math.PI / 4), p = [X0 + d * U, y, z0]; tE.push([p[0], y, z0 + e]); tB.push([p[0], y + b, z0]); if (i % 3 === 0) out.push(`<g class="fb"><path class="ar pin" d="${K.segment(p, tB[i], P)}"/></g><g class="fe"><path class="ar pin" d="${K.segment(p, tE[i], P)}"/></g>`); }
        out.push(stroke([[X0 - 110, y, z0], [X0 + 224, y, z0]], P, "gs thin"), `<g class="fb"><path class="ar rib" d="${poly(tB, P)}"/></g><g class="fe"><path class="ar rib" d="${poly(tE, P)}"/></g>`);
        return out.join("");
      } },
      { key: (s) => [s.z, s.f, s.c, s.m], draw: (s) => { const x = X0 + s.z * U, d = X0 + Math.min(0.02, skin.d(s)) * U; return stroke([[d, -43, Z + 0.4], [d, 23, Z + 0.4]], P, "gs") + S(K.cylinder(x, 28, 2, Z, 40, P, 14), { tone: "hi", lit: true }) + ball(P, [x, 28, Z + 42], 4, "hi", true) + stroke([[x, 28, Z + 0.6], [x, -43, Z + 0.6]], P, "gs thin"); } },
      ...knobLayers(P, list),
      ...dialLayers(P, 152, H / 2 - 28, 22, "%", "fe", skin.left, () => 100),
    ],
  };
};

// Ch 9. Rectangular waveguide with its lid off.
RIGS.guide = () => {
  const W = 390, H = 230, U = 2400, X0 = -160, LL = 316, Z = 28, cy = -26, S1 = LL / 0.2;
  const P = bench(W, H, [[-100, -90, Z + 74]], { azimuth: 60, elevation: 33 }), list = knobs(P, H / 2 - 18, [["f", "f"], ["a", "a"], ["b", "b"], ["m", "m"]], 40, -168);
  return {
    P, animated: true, slow: 0.35, drag: null,
    label: "A rectangular metal pipe with its lid removed. Red arrows stand between floor and lid and show the electric field of a wave travelling along the pipe, zero at the side walls. Below the cutoff frequency the pattern dies out near the feed.",
    layers: [
      { key: () => 0, draw: () => base(P, W, H) + [-110, 110].map((x) => block(P, x - 8, cy - 40, 16, 80, 0, Z - 4, "mid", 3)).join("") },
      { key: (s) => [s.a, s.b], draw: (s) => { const a = s.a * U, h = s.b * U, y = cy - a / 2; return tint("copper", S(K.slabOf({ x: X0, y: y - 4, w: LL, d: a + 8, r: 1 }, Z - 4, 4, P, 2), { tone: "hi" }) + S(K.slabOf({ x: X0, y: y - 4, w: LL, d: 4, r: 0.5 }, Z, h, P, 2), { tone: "hi" })) + ruler(P, X0 + 4, X0 + LL - 4, cy + a / 2 + 10 > H / 2 - 50 ? cy - a / 2 - 16 : cy - a / 2 - 16, S1 * 0.01, 5); } },
      { key: (s, u) => [s.a, s.b, s.f, s.m, u.angle.toFixed(3)], draw: (s, u) => {
        const a = s.a * U, h = s.b * U, m = Math.round(s.m), k = guide.k(s) / S1, open = guide.open(s), rows = 4 * m + 1, out = [];
        for (let j = 1; j < rows + 1; j++) { const q = j / (rows + 1), y = cy - a / 2 + a * q, w = Math.sin(m * Math.PI * q); if (Math.abs(w) < 0.05) continue; for (let i = 0; i < 26; i++) { const x = i * 12 + 8, v = w * (open ? Math.cos(k * x - u.angle) : Math.exp(-k * x) * Math.cos(u.angle)), l = h * 0.92 * v; if (Math.abs(l) < 1.6) continue; out.push(l > 0 ? arrow([X0 + x, y, Z], [X0 + x, y, Z + l], P, "fe", 1.5) : arrow([X0 + x, y, Z - l], [X0 + x, y, Z], P, "fe", 1.5)); } }
        return out.join("");
      } },
      { key: (s) => [s.a, s.b], draw: (s) => { const a = s.a * U, h = s.b * U, y = cy + a / 2; return `<path class="glass strong" d="${poly([[X0, y, Z], [X0 + LL, y, Z], [X0 + LL, y, Z + h], [X0, y, Z + h]], P, true)}"/>` + tint("copper", S(K.slabOf({ x: X0, y, w: LL, d: 4, r: 0.5 }, Z - 4, 4, P, 2), { tone: "hi" })) + stroke([[X0 + LL, cy - a / 2, Z + h], [X0 + LL, y, Z + h], [X0 + LL, y, Z], [X0 + LL, cy - a / 2, Z], [X0 + LL, cy - a / 2, Z + h]], P, "gs") + S(K.cylinder(X0 + 8, cy, 3, Z, Math.max(4, h * 0.7), P, 16), { tone: "hi", lit: true }); } },
      ...knobLayers(P, list),
      ...dialLayers(P, 158, H / 2 - 27, 21, "v", "fk", (s) => (100 * guide.vg(s)) / C0, () => 100),
    ],
  };
};

// Ch 10. Three lanes: the wagon, the runner on it, and a flash of light.
RIGS.speeds = () => {
  const W = 390, H = 230, half = 160, ys = [-78, -34, 10];
  const P = bench(W, H, [[-100, -78, 60]], { azimuth: 62, elevation: 30 }), list = knobs(P, H / 2 - 20, [["u", "u"], ["v", "v"]], 44, -160);
  const lane = (y) => block(P, -170, y - 13, 340, 26, 0, 6, "mid", 3) + L(K.lineOnTop([-half, y - 7], [half, y - 7], 6, P) + K.lineOnTop([-half, y + 7], [half, y + 7], 6, P), { tone: "lo", free: true });
  const car = (x, y, l, tone, lit) => [-1, 1].map((k) => S(K.cylinder(x + k * l * 0.3, y - 7, 3.4, 6, 4, P, 16), { tone: "mid" })).join("") + S(K.slabOf({ x: x - l / 2, y: y - 9, w: l, d: 18, r: 2 }, 10, 9, P, 3, 0.8), { tone, lit }) + [-1, 1].map((k) => S(K.cylinder(x + k * l * 0.3, y + 7, 3.4, 6, 4, P, 16), { tone: "mid" })).join("");
  return {
    P, animated: true, slow: 0.16, drag: null,
    label: "Three lanes side by side. In the back lane a wagon moves at speed u. In the middle lane a runner moves at the combined speed and is drawn shorter as it nears the speed of light. In the front lane a flash of light sets the limit.",
    layers: [
      { key: () => 0, draw: () => base(P, W, H) + ys.map(lane).join("") + S(K.cylinder(0, -100, 3, 0, 40, P, 18), { tone: "mid" }) + block(P, -14, -102, 28, 5, 36, 14, "hi", 1) },
      { key: (s, u) => [s.u, s.v, u.angle.toFixed(3)], draw: (s, u) => {
        const t = (u.angle / TAU) * half, w = speeds.add(s), g = speeds.plain(s), l = 46, out = [car(t * s.u, ys[0], l * Math.sqrt(1 - s.u ** 2), "hi"), car(t * w, ys[1], Math.max(3, l * speeds.rod(s)), "hi", true)], gx = t * g;
        if (Math.abs(gx) < half + 6) out.push(stroke([[gx - l / 2, ys[1] - 11, 10], [gx + l / 2, ys[1] - 11, 10], [gx + l / 2, ys[1] + 11, 10], [gx - l / 2, ys[1] + 11, 10], [gx - l / 2, ys[1] - 11, 10]], P, "rule3"));
        for (const k of [-1, 1]) { const p = [k * t, ys[2], 14], [x, y] = K.iso(p, P); out.push(`<circle class="glow" cx="${n1(x)}" cy="${n1(y)}" r="16" style="opacity:.6"/>` + tint("src", ball(P, p, 5))); }
        const a = squash(Math.abs(w), 0.3, 40) * Math.sign(w); if (Math.abs(a) > 2) out.push(arrow([t * w, ys[1], 26], [t * w + a, ys[1], 26], P, "fk", 3));
        return out.join("");
      } },
      ...knobLayers(P, list),
      ...dialLayers(P, 154, H / 2 - 28, 22, "c", "fk", speeds.add, () => 1),
    ],
  };
};

// Ch 10. Field spikes of a charge in steady motion.
RIGS.mover = () => {
  const W = 370, H = 220, Z = 96, dirs = fib(74);
  const P = bench(W, H, [Z + 104], { azimuth: 60, elevation: 24 }), V = G.viewOf(P), list = knobs(P, H / 2 - 20, [["q", "q"], ["v", "b"], ["r", "r"], ["\u03b8", "o"]], 40, -158);
  return {
    P, drag: { id: "b", axis: [1, 0, 0], unit: 190 },
    label: "A charged ball on a rail with red spikes for its electric field. At rest the spikes are equal in every direction. As its speed rises they shrink ahead and behind and grow at the sides, until the field is a flat disc.",
    layers: [
      { key: () => 0, draw: () => base(P, W, H) + block(P, -170, -14, 340, 28, 0, 6, "mid", 3) + ruler(P, -160, 160, -4, 8, 5, 6) },
      { key: (s) => [s.b, s.q], draw: (s) => {
        const list = [...dirs].sort((p, q) => G.dot3(p, V) - G.dot3(q, V)), sp = (u) => { const l = 12 + squash(mover.shape(s.b, Math.acos(u[0])) * s.q, 3e-9, 92), a = u.map((c, i) => c * 11 + (i === 2 ? Z : 0)), b = u.map((c, i) => c * l + (i === 2 ? Z : 0)); return arrow(a, b, P, "fe", 1.7); };
        const ring = circlePts(0, 0, 0, 58).map(([x, y]) => [0, x, Z + y]), back = ring.filter(([, y, z]) => y * V[1] + (z - Z) * V[2] <= 0), bw = squash(s.b, 0.4, 3.4);
        return block(P, -13, -11, 26, 22, 6.8, 7, "mid", 2) + S(K.cylinder(0, 0, 3, 13.8, Z - 22, P, 18), { tone: "mid", crease: "none" }) + list.filter((u) => G.dot3(u, V) < 0).map(sp).join("") + tint("src", ball(P, [0, 0, Z], 11)) + list.filter((u) => G.dot3(u, V) >= 0).map(sp).join("") +
          `<g class="fb"><path class="ar" style="stroke-width:${bw.toFixed(1)};opacity:.85" d="${poly(ring, P, true)}"/></g>` + arrow([0, 58 * Math.cos(0.1), Z + 58 * Math.sin(0.1)], [0, 58 * Math.cos(0.32), Z + 58 * Math.sin(0.32)], P, "fb", 1 + bw) + (s.b > 0.02 ? arrow([18, 0, 28], [18 + 90 * s.b, 0, 28], P, "fk", 3.6) : "");
      } },
      { key: (s) => [s.r, s.o], draw: (s) => { const l = 40 + s.r * 260, p = [l * Math.cos(s.o), 0, Z + l * Math.sin(s.o)]; return stroke([[0, 0, Z], p], P, "gs thin") + ball(P, p, 4.6, "hi", true); } },
      ...knobLayers(P, list),
      ...dialLayers(P, 148, H / 2 - 28, 22, "E", "fe", mover.E, (s) => niceTop(mover.E(s))),
    ],
  };
};

// Ch 10. Radiation pattern of a charge swinging fast along a line.
RIGS.beam = () => {
  const W = 370, H = 230, Z = 98, R = 118;
  const P = bench(W, H, [Z + 90], { azimuth: 60, elevation: 26 }), V = G.viewOf(P), list = knobs(P, H / 2 - 20, [["v", "b"], ["a", "a"], ["\u03b8", "o"]], 42, -158);
  return {
    P, animated: true, slow: 0.5, drag: null,
    label: "A charge swings back and forth along a rail. A red cage around it shows how much power it radiates in each direction. At low speed the cage is a ring around the sides, and at high speed it splits into two narrow beams along the rail.",
    layers: [
      { key: () => 0, draw: () => base(P, W, H) + [-140, 140].map((x) => post(P, x, 0, 4, 0, Z - 5) + block(P, x - 6, -6, 12, 12, Z - 6, 12, "mid")).join("") + block(P, -26, -46, 52, 60, 0, 5, "mid", 4) },
      { key: () => 0, draw: () => S(K.slabOf({ x: -136, y: -1.2, w: 272, d: 2.4, r: 0.5 }, Z - 1.2, 2.4, P, 2), { tone: "mid", crease: "none" }) },
      { key: (s, u) => [s.b, u.angle.toFixed(2)], draw: (s, u) => tint("src", ball(P, [(5 + 9 * s.b) * Math.cos(u.angle), 0, Z], 6)) },
      { key: (s) => s.b, draw: (s) => {
        const top = beam.peak(s), curve = Array.from({ length: 181 }, (_, i) => { const o = (Math.PI * i) / 180, l = (R * beam.shape(s.b, o)) / top; return [l * Math.cos(o), l * Math.sin(o)]; }), out = [], n = 14, loops = Array.from({ length: n }, (_, i) => { const t = (TAU * (i + 0.5)) / n; return [G.dot3([0, Math.cos(t), Math.sin(t)], V), curve.map(([x, r]) => [x, r * Math.cos(t), Z + r * Math.sin(t)])]; }).sort((a, b) => a[0] - b[0]);
        for (const [d, pts] of loops) out.push(`<path class="lobe" d="${poly(pts, P, true)}"/>`, `<g class="fe"><path class="ar" style="stroke-width:1.3;opacity:${d < 0 ? 0.4 : 0.95}" d="${poly(pts, P)}"/></g>`);
        for (const i of [12, 24, 36, 54, 72, 90, 108, 126, 144, 156, 168]) { const [x, r] = curve[i]; if (r > 3) out.push(`<g class="fe"><path class="ar" style="stroke-width:.9;opacity:.5" d="${poly(circlePts(0, 0, 0, r, 48).map(([a, b]) => [x, a, Z + b]), P, true)}"/></g>`); }
        return out.join("");
      } },
      { key: (s) => [s.b, s.o], draw: (s) => { const l = Math.max(14, (R * beam.shape(s.b, s.o)) / beam.peak(s)); return arrow([0, 0, Z], [l * Math.cos(s.o), 0, Z + l * Math.sin(s.o)], P, "fk", 3) + stroke([[0, 0, Z], [R * Math.cos(s.o), 0, Z + R * Math.sin(s.o)]], P, "gs hair"); } },
      ...knobLayers(P, list),
      ...dialLayers(P, 150, H / 2 - 28, 22, "%", "fe", (s) => (100 * beam.shape(s.b, s.o)) / beam.peak(s), () => 100),
    ],
  };
};
