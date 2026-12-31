/* Isometric figures. K is the anatomy kit (solids and camera), G its lathe (round parts on any axis). */
const VW = 640, VH = 400;
let uid = 0;
const cl = (v, a, b) => Math.min(b, Math.max(a, v));

function bench(plan, top, az = 40) {
  const P = K.fitProjection([...K.boxCorners(plan, -16, 0), ...K.boxCorners(K.insetPlan(plan, 26), 0, top)], VW, VH, { pad: 14, azimuth: az });
  const S = (p, o) => K.solidSvg(p, o), Ln = (d, o) => K.lineSvg(d, o), Dt = (p, o) => K.dotsSvg(p, o);
  const at = (p) => K.iso(p, P), items = [], tags = [], floor = [];
  const V = K.towardViewer(P);
  const put = (x, y, svg, bias = 0) => items.push({ k: K.depthOf([x, y, 0], P) + bias, svg });
  const fill = (d, cls) => `<path class="${cls}" d="${d}"/>`;
  const poly = (pts) => "M" + pts.map((p) => at(p).map((n) => n.toFixed(1)).join(" ")).join("L");
  const px = Math.hypot(...K.axisVector(P, [0, 0, 1])) / Math.cos(Math.PI / 6);

  const b = {
    P, S, Ln, Dt, at, put, floor, poly, V, px,
    tag(p, text, on) { tags.push({ p: at(p), text, on }); },

    base(kind = "pcb") {
      const out = [`<path class="iso-halo" d="${K.haloOf(plan, -16, 12, P)}"/>`];
      const feet = K.corners(plan, 16).sort((a, c) => K.depthOf([...a, 0], P) - K.depthOf([...c, 0], P));
      for (const [x, y] of feet) {
        out.push(S(K.cylinder(x, y, 6.5, -16, 1.6, P, 24), { tone: "lo" }), S(K.cylinder(x, y, 4.6, -14.4, 7, P, 24), { tone: "mid" }));
      }
      out.push(`<g class="${kind}">` + S(K.slabOf(plan, -6, 6, P, 6, 1), { tone: "mid", inner: Ln(K.sideSeam(plan, -3, P, 6), { tone: "faint" }) }) + "</g>");
      out.push(Ln(K.planOutline(K.insetPlan(plan, 4), 0, P), { tone: "faint" }));
      const sc = K.corners(plan, 10);
      out.push(Ln(sc.map(([x, y]) => K.ring(x, y, 3.4, 0, P, 18)).join(""), { tone: "lo" }));
      out.push(sc.map(([x, y]) => S(K.cylinder(x, y, 2.6, 0, 1.2, P, 18), { tone: "mid" }) + Ln(K.lineOnTop([x - 1.8, y - 1], [x + 1.8, y + 1], 1.2, P), { tone: "hi" })).join(""));
      floor.push(out.join(""));
    },
    trace(pts, w = 5, cls = "cu") {
      floor.push(`<path class="tr ${cls}" style="stroke-width:${(w * px).toFixed(1)}" d="${poly(pts.map((p) => [...p, 0]))}"/>`);
    },
    flow(pts, on = true) { if (on) floor.push(`<path class="flow" d="${poly(pts.map((p) => [...p, 0]))}"/>`); },
    pad(x, y, r = 4) { floor.push(fill(K.ring(x, y, r, 0, P, 20), "padcu") + Ln(K.ring(x, y, r * 0.45, 0, P, 14), { tone: "lo" })); },
    vias(x, y, c, r) { floor.push(Dt(K.dotGrid(x, y, c, r, 5, 0, P), { size: 0.8, tone: "mid" })); },
    ghostRing(x, y, r) { floor.push(Ln(K.ring(x, y, r, 0, P, 40), { tone: "mid", dashed: true })); },
    ghostBox(x, y, w, d) { floor.push(Ln(K.planOutline({ x: x - w / 2, y: y - d / 2, w, d, r: 2 }, 0, P, 3), { tone: "mid", dashed: true })); },
    ruler(x, y, w) {
      const strip = { x, y, w, d: 7, r: 1 }, t = K.topTicks(x + 4, x + w - 4, 4, 5, y + 0.8, 0.8, [2, 3.6], P);
      floor.push(S(K.slabOf(strip, 0, 0.8, P, 3), { tone: "lo" }) + Ln(t.minor, { tone: "lo" }) + Ln(t.major, { tone: "mid" }));
    },
    plate(x, y, w = 30, d = 13) {
      const p = { x, y, w, d, r: 1.5 };
      floor.push(S(K.slabOf(p, 0, 0.8, P, 3), { tone: "mid" }) + Ln(K.planOutline(K.insetPlan(p, 1.5), 0.8, P, 3), { tone: "faint" }) +
        [0.75, 0.55, 0.65].map((f, i) => Ln(K.lineOnTop([x + 4, y + 3.6 + i * 3], [x + 4 + (w - 9) * f, y + 3.6 + i * 3], 0.8, P), { tone: "lo", free: true })).join(""));
    },
    chip(x, y, w = 7, d = 4, h = 2.4) {
      put(x, y, S(K.slabOf({ x: x - w / 2, y: y - d / 2, w: w * 0.22, d, r: 0.3 }, 0, h, P, 2), { tone: "mid" }) +
        S(K.slabOf({ x: x - w * 0.28, y: y - d / 2, w: w * 0.56, d, r: 0.3 }, 0, h, P, 2), { tone: "mid" }) +
        S(K.slabOf({ x: x + w * 0.28, y: y - d / 2, w: w * 0.22, d, r: 0.3 }, 0, h, P, 2), { tone: "mid" }), -2);
    },
    ic(x, y, w = 18, d = 14) {
      const legs = [];
      for (let i = 0; i < 4; i++) legs.push([x - w / 2 + 2.4 + (i * (w - 4.8)) / 3, y]);
      const row = (s) => legs.map(([lx]) => S(K.slabOf({ x: lx - 0.8, y: y + s * (d / 2 + 0.8) - 1, w: 1.6, d: 2, r: 0.2 }, 0, 1.4, P, 1), { tone: "mid" })).join("");
      put(x, y, row(-1) + S(K.slabOf({ x: x - w / 2, y: y - d / 2, w, d, r: 1 }, 0.8, 4, P, 2, 0.4), { tone: "hi" }) + row(1) + Ln(K.ring(x - w / 2 + 3, y + d / 2 - 3, 1, 4.8, P, 10), { tone: "lo" }), -2);
    },

    terminal(x, y, n = 2, axis = "y") {
      const pitch = 17, len = n * pitch, p = axis === "y" ? { x: x - 9, y: y - len / 2, w: 18, d: len, r: 1.5 } : { x: x - len / 2, y: y - 9, w: len, d: 18, r: 1.5 };
      let s = `<g class="green">` + S(K.slabOf(p, 0, 11, P, 3, 0.6), { tone: "hi", inner: Ln(K.sideSeam(p, 4, P, 3), { tone: "faint" }) });
      const q = axis === "y" ? { ...p, x: x - 6, w: 12 } : { ...p, y: y - 6, d: 12 };
      s += S(K.slabOf(q, 11, 6, P, 3, 0.5), { tone: "hi" }) + "</g>";
      for (let i = 0; i < n; i++) {
        const o = -len / 2 + pitch * (i + 0.5), cx = axis === "y" ? x : x + o, cy = axis === "y" ? y + o : y;
        s += S(K.cylinder(cx, cy, 4.6, 17, 1.2, P, 24), { tone: "mid" }) + S(K.cylinder(cx, cy, 3.4, 18.2, 1, P, 20), { tone: "hi" }) + Ln(K.lineOnTop([cx - 2.4, cy - 2.4], [cx + 2.4, cy + 2.4], 19.2, P), { tone: "hi" });
        if (i) { const e = -len / 2 + pitch * i; s += Ln(axis === "y" ? K.lineOnTop([x - 6, y + e], [x + 6, y + e], 17, P) : K.lineOnTop([x + e, y - 6], [x + e, y + 6], 17, P), { tone: "lo" }); }
      }
      put(x, y, s);
    },

    /* Toroid lying flat. windings: [{from, to, n, cls}] with angles in turns, measured from the +x axis. */
    toroid(x, y, { Ro, Ri, h, wire = 2, windings, z = 3, lit }) {
      const id = "h" + ++uid, top = z + h, lift = wire * 0.5;
      const hole = K.ring(x, y, Ri, top, P, 72);
      let s = S(K.cylinder(x, y, Ro * 0.92, 0, z, P, 48), { tone: "lo" });
      s += `<g class="ferrite">` + S(K.cylinder(x, y, Ro, z, h, P, 72, 0.8), { tone: "hi", inner: Ln(K.sideArc(x, y, Ro, z + h * 0.5, P, 48), { tone: "faint" }) });
      s += `<clipPath id="${id}"><path d="${hole}"/></clipPath><path class="bore" d="${hole}"/>`;
      s += `<g clip-path="url(#${id})"><path class="borefloor" d="${K.ring(x, y, Ri, z, P, 72)}"/><path class="iso-line" data-tone="lo" d="${K.ring(x, y, Ri, z, P, 72)}"/></g>`;
      s += Ln(hole, { tone: "mid" }) + `</g>`;
      const w = Math.max(1.1, wire * px), pathsIn = {}, pathsOut = {};
      for (const g of windings) {
        let din = "", dout = "";
        for (let i = 0; i < g.n; i++) {
          const a = (g.from + ((g.to - g.from) * (i + 0.5)) / g.n) * Math.PI * 2;
          const c = Math.cos(a), q = Math.sin(a), face = c * V[0] + q * V[1];
          const ri = Ri - lift, ro = Ro + lift;
          if (face < 0.15) din += poly([[x + c * ri, y + q * ri, top + lift], [x + c * ri, y + q * ri, z]]);
          const line = [[x + c * ri, y + q * ri, top], [x + c * (Ri + 0.4), y + q * (Ri + 0.4), top + lift], [x + c * (Ro - 0.4), y + q * (Ro - 0.4), top + lift], [x + c * ro, y + q * ro, top - lift]];
          if (face > -0.05) line.push([x + c * ro, y + q * ro, z]);
          dout += poly(line);
        }
        const three = (d) => `<path class="wire-edge" style="stroke-width:${(w + 0.9).toFixed(2)}" d="${d}"/><path class="wire ${g.cls || "copper"}" style="stroke-width:${(w - 0.5).toFixed(2)}" d="${d}"/><path class="wire-shine" style="stroke-width:${(w * 0.22).toFixed(2)}" d="${d}"/>`;
        s += `<g clip-path="url(#${id})">${three(din)}</g>` + three(dout);
      }
      put(x, y, s);
      return top;
    },

    film(x, y, w, d, h, text, turn) {
      const p = { x: x - w / 2, y: y - d / 2, w, d, r: Math.min(2.2, w * 0.12) };
      let s = Ln(K.planOutline(K.insetPlan(p, -1.4), 0, P, 3), { tone: "lo" });
      s += `<g class="film">` + S(K.slabOf(p, 1, h, P, 4, 0.7), { tone: "hi", inner: Ln(K.sideSeam(p, 1 + h * 0.86, P, 4), { tone: "faint" }) }) + `</g>`;
      const big = Math.min(h * 0.3, w * 0.24);
      if (text && big > 2.6) s += K.faceTextSvg(K.sideMatrix([x, y + d / 2], 1 + h * 0.42, P, "left"), text, { size: big, tone: "hi", anchor: "middle" });
      s += Ln(K.planOutline(K.insetPlan(p, Math.min(3, w * 0.14)), 1 + h, P, 3), { tone: "faint" });
      put(x, y, s);
      return h + 1;
    },
    can(x, y, r, h, cls = "can") {
      let s = S(K.cylinder(x, y, r + 1.2, 0, 1.6, P, 40), { tone: "lo" });
      s += `<g class="${cls}">` + S(K.cylinder(x, y, r, 1.6, h, P, 56, 0.9), { tone: "hi", inner: Ln(K.sideArc(x, y, r, 1.6 + h * 0.1, P, 40) + K.sideArc(x, y, r, 1.6 + h * 0.94, P, 40), { tone: "lo" }) }) + `</g>`;
      const t = 1.6 + h;
      s += Ln(K.ring(x, y, r * 0.8, t, P, 48), { tone: "faint" }) + Ln(K.lineOnTop([x - r * 0.55, y], [x + r * 0.55, y], t, P) + K.lineOnTop([x, y - r * 0.55], [x, y + r * 0.55], t, P), { tone: "lo" });
      /* polarity stripe on the near side */
      const a = Math.atan2(V[1], V[0]) - 0.55, st = [a - 0.14, a + 0.14].map((q) => [x + Math.cos(q) * r, y + Math.sin(q) * r]);
      s += `<path class="stripe" d="${poly([[...st[0], 1.6 + h * 0.1], [...st[0], 1.6 + h * 0.94], [...st[1], 1.6 + h * 0.94], [...st[1], 1.6 + h * 0.1]])}Z"/>`;
      put(x, y, s);
      return t;
    },
    axial(x, y, r, len, { z, cls = "resistor", bands = [], along = "x" } = {}) {
      z = z || r + 3;
      const dir = along === "x" ? [1, 0, 0] : [0, 1, 0], F = G.frameAlong([x, y, z], dir), h = len / 2, E = h + 9;
      const e = (s) => [x + dir[0] * s, y + dir[1] * s], [p, q] = [e(-E), e(E)];
      const lead = (s0, s1) => S(G.disc(s0, s1, 0.9, F, P), { tone: "mid" });
      const post = (c) => S(K.cylinder(c[0], c[1], 0.9, 0, z, P, 12), { tone: "mid" });
      const prof = [[-h, r * 0.72], [-h, r * 0.9], [-h + r * 0.35, r], [h - r * 0.35, r], [h, r * 0.9]];
      let s = post(p) + lead(-E, -h) + `<g class="${cls}">` + S(G.solidOf(prof, F, P), { tone: "hi" });
      for (const [t, c] of bands) s += `<g class="${c}">` + S(G.disc(-h + len * t, -h + len * (t + 0.09), r + 0.25, F, P), { tone: "lo" }) + `</g>`;
      s += `</g>` + lead(h, E) + post(q);
      put(x, y, s);
      return z + r;
    },
    sink(x, y, fins = 7, h = 34) {
      let s = "";
      const w = 40;
      for (let i = 0; i < fins; i++) s += S(K.slabOf({ x: x - w / 2 + (i * (w - 2)) / (fins - 1), y: y - 14, w: 2, d: 13, r: 0.4 }, 0, h, P, 2), { tone: "mid" });
      s += S(K.slabOf({ x: x - w / 2, y: y - 1, w, d: 3.4, r: 0.4 }, 0, h, P, 2, 0.4), { tone: "hi" });
      /* power switch clamped to the plate */
      s += S(K.slabOf({ x: x - 6.5, y: y + 2.4, w: 13, d: 1.4, r: 0.4 }, 8, 21, P, 2), { tone: "mid" });
      s += [-4, 0, 4].map((o) => S(K.slabOf({ x: x + o - 0.7, y: y + 3.6, w: 1.4, d: 1.2, r: 0.2 }, 0, 9, P, 1), { tone: "mid" })).join("");
      s += S(K.slabOf({ x: x - 6.5, y: y + 2.4, w: 13, d: 5.6, r: 0.6 }, 8, 12.5, P, 2, 0.4), { tone: "hi", lit: true });
      s += Ln(K.sideRing([x, y + 3.8, 25], 2, "y", P), { tone: "hi" });
      put(x, y, s);
      return h;
    },
    xfmr(x, y, w = 40, d = 34, h = 26) {
      let s = S(K.slabOf({ x: x - w / 2 - 2, y: y - d / 2 - 2, w: w + 4, d: d + 4, r: 1.5 }, 0, 3, P, 2), { tone: "lo" });
      s += `<g class="ferrite">` + S(K.slabOf({ x: x - w / 2, y: y - d * 0.3, w, d: d * 0.6, r: 0.8 }, 3, h, P, 2, 0.6), { tone: "hi", inner: Ln(K.sideSeam({ x: x - w / 2, y: y - d * 0.3, w, d: d * 0.6, r: 0.8 }, 3 + h / 2, P, 2), { tone: "mid" }) }) + `</g>`;
      const c = { x: x - w * 0.29, y: y + d * 0.3, w: w * 0.58, d: d * 0.2, r: 1.5 };
      let turns = ""; for (let i = 1; i < 9; i++) turns += K.sideSeam(c, 6 + (i * (h - 6)) / 9, P, 3);
      s += `<g class="coil">` + S(K.slabOf(c, 6, h - 6, P, 3), { tone: "hi", inner: Ln(turns, { tone: "mid" }) }) + `</g>`;
      put(x, y, s);
      return h + 3;
    },
    /* Face-up panel meter. v runs 0..1, red marks where the bad zone starts. */
    meter(x, y, v, red, R = 27, h = 11) {
      const A = (t) => (-0.375 + 0.75 * t) * Math.PI * 2, dir = (t) => [Math.sin(A(t)), -Math.cos(A(t))];
      /* turn the dial so its zero-to-full arc faces the reader */
      const base = Math.atan2(V[1], V[0]) - Math.PI / 2;
      const rot = ([a, c]) => [a * Math.cos(base) - c * Math.sin(base), a * Math.sin(base) + c * Math.cos(base)];
      const p = (t, r, z = h) => { const [a, c] = rot(dir(t)); return [x + a * r, y + c * r, z]; };
      let s = S(K.cylinder(x, y, R + 3, 0, 3, P, 56), { tone: "lo" }) + S(K.cylinder(x, y, R, 3, h - 3, P, 64, 0.8), { tone: "hi" });
      s += Ln(K.knurl(x, y, R, 4, h - 2.4, 80, P, 0.3), { tone: "lo" }) + Ln(K.sideArc(x, y, R, h - 2.4, P, 40), { tone: "faint" }) + Ln(K.ring(x, y, R - 2, h, P, 60), { tone: "lo" });
      let mi = "", ma = ""; for (let i = 0; i <= 40; i++) { const t = i / 40; const d = poly([p(t, R - 4), p(t, R - (i % 5 ? 6 : 8.4))]); i % 5 ? (mi += d) : (ma += d); }
      s += Ln(mi, { tone: "mid" }) + Ln(ma, { tone: "hi" });
      if (red != null && red < 1) { const q = []; for (let i = 0; i <= 24; i++) q.push(p(cl(red, 0, 1) + ((1 - cl(red, 0, 1)) * i) / 24, R - 11)); s += `<path class="zone" style="stroke-width:${(2.6 * px).toFixed(1)}" d="${poly(q)}"/>`; }
      s += `<path class="needle" d="${poly([p(cl(v, 0, 1), -5), p(cl(v, 0, 1), R - 6)])}"/>` + S(K.cylinder(x, y, 2.6, h, 1.4, P, 20), { tone: "hi" });
      put(x, y, s);
      return h;
    },
    stud(x, y) {
      const hex = [0, 1, 2, 3, 4, 5].map((i) => [x + 5.4 * Math.cos((i * Math.PI) / 3), y + 5.4 * Math.sin((i * Math.PI) / 3)]);
      put(x, y, S(K.cylinder(x, y, 8, 0, 1.4, P, 32), { tone: "mid" }) + S(K.cylinder(x, y, 6.6, 1.4, 1, P, 28), { tone: "mid" }) + S(K.extrude(hex, 2.4, 5, P), { tone: "hi" }) +
        S(K.cylinder(x, y, 2.8, 7.4, 7, P, 20), { tone: "hi", inner: Ln([9, 10.4, 11.8, 13].map((z) => K.sideArc(x, y, 2.8, z, P, 14)).join(""), { tone: "lo" }) }));
    },
    lamp(x, y, on) {
      put(x, y, S(K.cylinder(x, y, 5.4, 0, 2.4, P, 28), { tone: "mid" }) + `<g class="${on ? "lamp-ok" : "lamp-bad"}">` + S(K.cylinder(x, y, 3.8, 2.4, 6, P, 26, 0.5), { tone: "hi" }) + S(G.sphereOf([x, y, 8.4], 3.8, P), { tone: "hi" }) + "</g>");
    },
    wall(p, h, cls = "") { put(p.x + p.w / 2, p.y + p.d / 2, `<g class="${cls}">` + S(K.slabOf(p, 0, h, P, 3, 0.6), { tone: "mid", inner: Ln(K.sideSeam(p, h - 3, P, 3), { tone: "faint" }) }) + "</g>"); },
    jack(x, y, z, dir) {
      const F = G.frameAlong([x, y, z], [dir, 0, 0]);
      put(x, y, S(G.disc(0, 2, 9, F, P), { tone: "mid" }) + Dt(G.dotsOf(F, 2, 7, 4, P, { phase: 0.78, all: true }), { size: 0.9, tone: "mid" }) + S(G.disc(2, 9, 6, F, P), { tone: "hi", inner: Ln([3.6, 5.2, 6.8].map((s) => G.arcOf(F, s, 6, P)).join(""), { tone: "lo" }) }) + S(G.disc(9, 14, 3, F, P), { tone: "hi" }), dir > 0 ? 3 : -3);
    },
    raw() { items.sort((a, c) => a.k - c.k); return floor.join("") + items.map((i) => i.svg).join(""); },
    draw(label) {
      items.sort((a, c) => a.k - c.k);
      const t = tags.map(({ p, text, on }) => `<text class="tag${on ? " on" : ""}" x="${p[0].toFixed(1)}" y="${(p[1] - 7).toFixed(1)}">${text}</text>`).join("");
      return K.figureSvg({ width: VW, height: VH, label, body: floor.join("") + items.map((i) => i.svg).join("") + t });
    },
  };
  return b;
}

/* Sizes: volume follows the value for capacitors, turns follow the square root of inductance. */
const side = (v, ref, s, lo = 0.35, hi = 1.75) => s * cl(Math.cbrt(v / ref), lo, hi);
const turnsFor = (L, ref, n, lo = 3, hi = 46) => Math.round(cl(n * Math.sqrt(L / ref), lo, hi));
const FULL = [{ from: 0, to: 1 }];
const mark = (name, now, book) => { const r = now / book; return r > 1.02 ? name + " ▲" : r < 0.98 ? name + " ▼" : name; };
const off = (now, book) => Math.abs(now / book - 1) > 0.02;

const SCENES = {
  leakage(i, o, B) {
    const b = bench({ x: -130, y: -78, w: 260, d: 156, r: 7 }, 56);
    b.base("steel");
    const wd = (I) => cl(2 + Math.log10(1 + I * 1e3) * 4.2, 2, 13);
    const p1 = [[-96, -30], [-44, -30]], p2 = [[-96, 30], [-44, 30]];
    b.trace(p1, wd(o.iHi)); if (!i.open) b.trace(p2, wd(o.iLo)); else b.trace([[-96, 30], [-78, 30]], 4), b.trace([[-62, 30], [-44, 30]], 4);
    b.trace([[-44, -30], [6, -30], [6, 0]], wd(o.iHi)); b.trace([[-44, 30], [6, 30], [6, 0]], i.open ? 4 : wd(o.iLo));
    b.trace([[6, 0], [78, 0]], wd(o.ground), "gnd"); b.flow([[6, 0], [78, 0]]);
    b.flow([...p1, [6, -30], [6, 0]]); if (!i.open) b.flow([[6, 0], [6, 30], [-44, 30], [-96, 30]]);
    const h = (c) => side(c, 1.15e-6, 40, 0.4, 1.35), r = (c) => side(c, 1.15e-6, 13, 0.4, 1.35);
    b.terminal(-104, 0, 4);
    const t1 = b.can(-40, -30, r(o.cHi), h(o.cHi)), t2 = b.can(-40, 30, r(o.cLo), h(o.cLo));
    b.stud(6, 0); const m = b.meter(80, 0, o.ground / 0.02, i.limit / 0.02);
    b.ruler(-60, 62, 120); b.plate(66, 54); b.vias(30, -64, 8, 3); b.chip(40, -40); b.chip(54, -40); b.chip(-6, -56); b.chip(40, 38);
    b.tag([-104, -30, 22], "L1"); b.tag([-104, 28, 22], i.open ? "L2 open" : "L2", i.open);
    b.tag([-40, -30, t1], mark("C1", o.cHi, B.cHi), off(o.cHi, B.cHi)); b.tag([-40, 30, t2], mark("C2", o.cLo, B.cLo), off(o.cLo, B.cLo));
    b.tag([6, 0, 14], "GND"); b.tag([80, 0, m + 18], mark("ground mA", o.ground, B.ground), !o.ok);
    return b.draw(T.p.leakage.alt);
  },
  switcher(i, o, B) {
    const b = bench({ x: -138, y: -70, w: 276, d: 140, r: 6 }, 48);
    b.base(); b.trace([[-106, -16], [-58, -16]], 7); b.trace([[-58, -16], [2, -16], [40, -16]], 7); b.trace([[-106, 16], [104, 16], [104, 0]], 7);
    b.flow([[-106, -16], [40, -16]]); b.ghostRing(-52, -16, 27);
    b.terminal(-112, 0, 2);
    const n = turnsFor(o.L, B.L, 26), Ro = side(o.L, B.L, 25, 0.55, 1.3);
    const t = b.toroid(-52, -16, { Ro, Ri: Ro * 0.54, h: Ro * 0.52, wire: 2, windings: [{ ...FULL[0], n }] });
    const s = (k) => side(o.C, B.C, k, 0.4, 1.6), tc = b.film(12, 6, s(26), s(13), s(20), K_uF(o.C));
    b.sink(56, -26); const tx = b.xfmr(100, 14, 38, 34, 24); b.can(66, 34, 6, 15); b.ic(28, -46); b.chip(-6, -48); b.chip(4, -48); b.chip(-84, 40); b.chip(-70, 40); b.chip(-56, 40); b.chip(30, 40);
    b.ruler(-50, 54, 110); b.plate(-124, 46); b.vias(-30, 30, 9, 3); b.can(120, -40, 5, 12); b.can(106, -46, 5, 12);
    b.tag([-112, 0, 22], "DC in"); b.tag([-52, -16, t + 14], mark("L", o.L, B.L), off(o.L, B.L)); b.tag([12, 6, tc + 4], mark("C", o.C, B.C), off(o.C, B.C)); b.tag([56, -26, 34], mark("switch", 1 / o.Ron, 1 / B.Ron), off(o.Ron, B.Ron)); b.tag([100, 14, tx], "T1");
    return b.draw(T.p.switcher.alt);
  },
  choke(i, o) {
    const b = bench({ x: -120, y: -84, w: 240, d: 168, r: 7 }, 52, 44), c = M.CORES[i.core], U = 72;
    b.base(); const Ro = (c.OD * U) / 2, Ri = (c.hole * U) / 2, share = cl(o.turns / Math.max(o.half, 1), 0.03, 1) * 0.5;
    /* the book's own ID is really the outside diameter, so with that figure the drawing packs the turns to show the count */
    const w = Math.min(i.d * U, (2 * Math.PI * Ri * share) / o.turns * 0.96);
    b.trace([[-100, -46], [-60, -46], [-34, -30]], 6); b.trace([[-100, 46], [-60, 46], [-34, 30]], 6); b.trace([[96, -46], [50, -46], [30, -30]], 6); b.trace([[96, 46], [50, 46], [30, 30]], 6);
    b.terminal(-100, 0, 4); b.terminal(100, 0, 4);
    const t = b.toroid(0, 0, { Ro, Ri, h: c.H * U * 0.55 * i.stack, wire: w, z: 5, windings: [{ from: 0.75 - share / 2, to: 0.75 + share / 2, n: o.turns }, { from: 0.25 - share / 2, to: 0.25 + share / 2, n: o.turns, cls: "enamel" }] });
    b.ruler(-60, 70, 120); b.plate(70, 62); b.vias(-40, -76, 16, 2); b.chip(-66, 66); b.chip(66, -68); b.chip(80, -68); b.lamp(-88, 66, o.ok); b.can(-70, -66, 5, 11); b.can(-84, -66, 5, 11);
    b.tag([0, -Ro, t + 6], "line winding"); b.tag([0, Ro + 6, 4], "return winding"); b.tag([-88, 66, 13], o.ok ? "fits" : "too many turns", !o.ok);
    return b.draw(T.p.choke.alt);
  },
  tvs(i, o, B) {
    const b = bench({ x: -134, y: -70, w: 268, d: 140, r: 6 }, 54);
    b.base(); const I = cl(3 + Math.sqrt(i.Ipp) * 0.6, 3, 14);
    b.trace([[-104, -22], [-30, -22]], I); b.trace([[-30, -22], [84, -22]], 6); b.trace([[-104, 26], [84, 26]], I);
    b.flow([[-104, -22], [-30, -22], [-30, 26], [-104, 26]]);
    b.terminal(-110, 2, 3); b.ghostBox(-30, 2, 14, 30);
    const r = side(o.rating, B.rating, 8, 0.5, 1.9), t = b.axial(-30, 2, r, 28 + r * 0.6, { cls: "tvs", along: "y", bands: [[0.12, "bandlite"], [0.78, "bandlite"]] });
    const v = side(i.Vcap, 200, 1, 0.65, 1.7), tc = b.film(26, 2, 24 * v, 14 * v, 21 * v, Math.round(i.Vcap) + "V");
    const m = b.meter(88, 0, Math.max(i.Vcl) / (1.5 * i.Vcap), 1 / 1.5, 25);
    b.ruler(-60, 54, 120); b.plate(70, 48); b.vias(-4, -60, 12, 3); b.chip(-70, 46); b.chip(-58, 46); b.chip(54, -44); b.chip(66, -44); b.ic(-66, -50); b.lamp(114, -52, o.capOk && o.works); b.chip(-90, -52); b.can(30, -44, 6, 14);
    b.tag([-110, 2, 22], "surge in"); b.tag([-30, 2, t + 2], mark("TVS", o.rating, B.rating), off(o.rating, B.rating)); b.tag([26, 2, tc + 2], mark("C", i.Vcap, 200), !o.capOk); b.tag([88, 0, m + 16], "clamp vs C rating", !o.capOk);
    return b.draw(T.p.tvs.alt);
  },
  pi(i, o, B) {
    const b = bench({ x: -136, y: -66, w: 272, d: 132, r: 6 }, 50);
    b.base("steel"); const X = 104, Y = 46;
    b.trace([[-X, 0], [X, 0]], 6); b.flow([[-X, 0], [X, 0]]);
    b.wall({ x: -X, y: -Y, w: 2 * X, d: 3, r: 0.6 }, 40, "tin"); b.wall({ x: -X, y: -Y + 3, w: 3, d: 2 * Y - 3, r: 0.6 }, 40, "tin");
    b.jack(-X, 0, 20, -1); 
    const s = (k) => side(o.end, B.end, k, 0.4, 1.7), y = 6, t1 = b.film(-66, y, s(17), s(26), s(20)), n = turnsFor(o.L, B.L, 24), Ro = side(o.L, B.L, 25, 0.55, 1.4);
    b.ghostRing(0, 0, 25); const t = b.toroid(0, 0, { Ro, Ri: Ro * 0.54, h: Ro * 0.5, wire: 2.2, windings: [{ ...FULL[0], n }] }), t2 = b.film(66, y, s(17), s(26), s(20));
    b.wall({ x: X - 3, y: -Y + 3, w: 3, d: 2 * Y - 3, r: 0.6 }, 7, "tin"); b.wall({ x: -X + 3, y: Y - 3, w: 2 * X - 6, d: 3, r: 0.6 }, 7, "tin"); b.jack(X, 0, 20, 1);
    [-80, -40, 0, 40, 80].forEach((x) => floorScrew(b, x, 56)); [-80, -40, 0, 40, 80].forEach((x) => floorScrew(b, x, -56)); b.plate(-124, 48, 26, 12);
    b.chip(-36, -30); b.chip(36, -30); b.chip(-36, 34); b.chip(36, 34); b.stud(120, 48);
    b.tag([-66, y, t1 + 2], mark("C/2", o.end, B.end), off(o.end, B.end)); b.tag([0, 0, t + 12], mark("L", o.L, B.L), off(o.L, B.L)); b.tag([66, y, t2 + 2], mark("C/2", o.end, B.end), off(o.end, B.end)); b.tag([-104, 0, 42], "line"); b.tag([118, 0, 32], "load");
    return b.draw(T.p.pi.alt);
  },
  flyback(i, o, B) {
    const b = bench({ x: -146, y: -74, w: 292, d: 148, r: 6 }, 54);
    b.base(); b.trace([[-116, -18], [54, -18]], cl(2 + o.Iav, 3, 13)); b.trace([[-116, 18], [70, 18]], cl(2 + o.Iav, 3, 13)); b.flow([[54, -18], [-116, -18]]);
    b.terminal(-120, 0, 2); b.ghostRing(-62, -14, 25); b.ghostRing(-2, 8, 15);
    const Ro = side(o.L, B.L, 25, 0.5, 1.35), t = b.toroid(-62, -14, { Ro, Ri: Ro * 0.54, h: Ro * 0.52, wire: cl(1.4 + o.Iav * 0.12, 1.4, 3), windings: [{ ...FULL[0], n: turnsFor(o.L, B.L, 22) }] });
    const tc = b.can(-2, 8, side(o.C, B.C, 14, 0.4, 1.5), side(o.C, B.C, 34, 0.4, 1.35));
    b.sink(50, -28); const tx = b.xfmr(98, 4, 44, 40, 28); b.can(120, 48, 7, 18); b.can(100, 52, 7, 18); b.ic(44, 40); b.chip(24, 40); b.chip(24, 48); b.chip(64, 34); b.chip(-92, -50); b.chip(-78, -50);
    b.ruler(-70, 58, 110); b.plate(-134, 50); b.vias(-10, -64, 8, 3); b.chip(-40, 40); b.chip(-28, 40); b.can(126, -48, 6, 14);
    b.tag([-120, 0, 22], "DC in"); b.tag([-62, -14, t + 13], mark("L", o.L, B.L), off(o.L, B.L)); b.tag([-2, 8, tc], mark("C", o.C, B.C), off(o.C, B.C)); b.tag([50, -28, 34], mark("Q1", o.I1, B.I1), off(o.I1, B.I1)); b.tag([98, 4, tx], "T1");
    return b.draw(T.p.flyback.alt);
  },
  damping(i, o, B) {
    const b = bench({ x: -146, y: -74, w: 292, d: 148, r: 6 }, 56);
    b.base(); b.trace([[-116, -18], [56, -18]], 7); b.trace([[-116, 22], [90, 22]], 7); if (i.n > 0) { b.trace([[14, -18], [14, -40], [40, -40]], 5); b.trace([[56, -38], [60, 22]], 5); b.flow([[14, -18], [14, -40], [58, -40], [60, 22]]); }
    b.terminal(-120, 2, 2);
    const t = b.toroid(-68, -10, { Ro: 25, Ri: 13.5, h: 13, wire: 2.4, windings: [{ ...FULL[0], n: 22 }] }), tc = b.can(-16, 8, 10, 24);
    b.ghostRing(50, 12, 16);
    if (i.n > 0) b.axial(18, -42, 4.4, 20, { z: 8, bands: [[0.16, "bandhot"], [0.38, "bandlite"], [0.6, "bandhot"]] });
    const td = i.n > 0 ? b.can(50, 12, 10 * cl(Math.cbrt(i.n), 0.4, 2), 24 * cl(Math.cbrt(i.n), 0.4, 2)) : 0;
    const m = b.meter(108, 4, (o.GpkdB) / 40, 0.15, 26); b.lamp(118, -52, o.stable);
    b.ruler(-70, 58, 110); b.plate(-134, 50); b.vias(-60, -64, 10, 3); b.chip(-92, 46); b.chip(-40, 44); b.chip(-26, 44); b.ic(84, 52); b.chip(108, 52); b.chip(-96, -50); b.chip(78, -46); b.chip(90, -52);
    b.tag([-68, -10, t + 12], "L"); b.tag([-16, 8, tc], "C"); if (i.n > 0) { b.tag([50, 12, td], mark("Cd", o.Cd, B.Cd), off(o.Cd, B.Cd)); b.tag([18, -42, 13], mark("Rd", i.Rd, 3), off(i.Rd, 3)); }
    b.tag([108, 4, m + 17], mark("peak", o.GpkdB, B.GpkdB), off(o.GpkdB, B.GpkdB)); b.tag([118, -52, 13], o.stable ? "stable" : "oscillates", !o.stable);
    return b.draw(T.p.damping.alt);
  },
  stages(i, o, B) {
    const b = bench({ x: -146, y: -92, w: 292, d: 184, r: 6 }, 40);
    b.base(); const row = (y) => { b.trace([[-116, y - 14], [112, y - 14]], 6); b.trace([[-116, y + 14], [112, y + 14]], 6); b.flow([[-116, y - 14], [112, y - 14]]); b.terminal(-120, y, 2); b.terminal(122, y, 2); };
    const ind = (x, y, L) => { const Ro = side(L, 200e-6, 25, 0.3, 1.35); return b.toroid(x, y, { Ro, Ri: Ro * 0.54, h: Ro * 0.52, wire: 2, windings: [{ ...FULL[0], n: turnsFor(L, 200e-6, 24, 5) }] }) + Ro * 0.4; };
    const cap = (x, y, C) => b.can(x, y, side(C, 22e-6, 13, 0.3, 1.4), side(C, 22e-6, 30, 0.3, 1.35));
    row(-46); row(46);
    const a = ind(-54, -46, o.L0), c = cap(36, -46, o.C0), d = ind(-76, 46, o.L1), e = cap(-26, 46, o.C1), f = ind(24, 46, o.L2), g = cap(72, 46, o.C2);
    floorLine(b); b.plate(60, 78, 30, 11); b.ruler(-60, 78, 110); [-90, -30, 10, 64, 86].forEach((x) => b.chip(x, -80)); [-100, -50, 0, 48, 92].forEach((x) => b.chip(x, 8)); b.vias(-10, -76, 3, 2);
    b.tag([-54, -46, a], mark("L", o.L0, B.L0), off(o.L0, B.L0)); b.tag([36, -46, c], mark("C", o.C0, B.C0), off(o.C0, B.C0)); b.tag([-76, 46, d + 4], mark("L1", o.L1, B.L1), off(o.L1, B.L1)); b.tag([-26, 46, e], mark("C1", o.C1, B.C1), off(o.C1, B.C1)); b.tag([24, 46, f + 4], mark("L2", o.L2, B.L2), off(o.L2, B.L2)); b.tag([72, 46, g], mark("C2", o.C2, B.C2), off(o.C2, B.C2));
    return b.draw(T.p.stages.alt);
  },
};
function floorScrew(b, x, y) { b.floor.push(b.S(K.cylinder(x, y, 2.6, 0, 1.4, b.P, 18), { tone: "mid" }) + b.Ln(K.lineOnTop([x - 1.7, y], [x + 1.7, y], 1.4, b.P), { tone: "hi" })); }
function floorLine(b) { b.floor.push(b.Ln(K.lineOnTop([-142, 0], [142, 0], 0, b.P), { tone: "mid", dashed: true })); }
function K_uF(C) { return C >= 1e-6 ? (C * 1e6).toFixed(1) + "µF" : C >= 1e-7 ? (C * 1e6).toFixed(2) + "µF" : (C * 1e9).toFixed(0) + "nF"; }
