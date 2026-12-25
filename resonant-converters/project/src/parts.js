// Bench parts, drawn with the anatomy kit. bench(P) binds the camera.
const LAB = { D_12: "D_1,2", D_14: "D_1–4", C_t: "C_s" };
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const bench = (P) => {
  const S = (p, o) => solidSvg(p, o), Ln = (d, o) => lineSvg(d, o), at = (p) => iso(p, P);
  const box = (x, y, w, d, z, h, o = {}, r = 1.5, bev = 0.5) => S(slabOf({ x: x - w / 2, y: y - d / 2, w, d, r }, z, h, P, 4, bev), { tone: "mid", ...o });
  const cyl = (x, y, r, z, h, o = {}, n = 36, bev = 0) => S(cylinder(x, y, r, z, h, P, n, bev), { tone: "mid", ...o });
  const g = (cls, body, id) => `<g class="${cls}"${id ? ` data-tint="${id}"` : ""}>${body}</g>`;
  const screw = (x, y, z, r = 2) => Ln(ring(x, y, r, z, P, 14), { tone: "mid" }) + Ln(lineOnTop([x - r * 0.7, y - r * 0.7], [x + r * 0.7, y + r * 0.7], z, P), { tone: "mid" });
  const pad = (x, y, r = 3) => g("cu", S(cylinder(x, y, r, 0, 0.5, P, 18), { tone: "lo", crease: "none" }));
  const arcs = (x, y, r, z0, z1, step) => { let d = ""; for (let z = z0 + step; z < z1 - 0.2; z += step) d += sideArc(x, y, r, z, P, 26); return d; };
  const lib = {
    P, at, box, cyl, g, S, Ln, screw, pad, arcs,
    board(B) {
      const feet = corners(B, 14).sort((a, b) => depthOf([...a, 0], P) - depthOf([...b, 0], P)).map(([x, y]) => cyl(x, y, 6, -20, 3, { tone: "lo" }) + cyl(x, y, 4, -17, 12, { tone: "mid" }) + Ln(sideArc(x, y, 4, -11, P, 14), { tone: "faint" })).join("");
      const holes = corners(B, 9).map(([x, y]) => Ln(ring(x, y, 4, 0, P, 20), { tone: "mid" }) + cyl(x, y, 2.8, 0, 1.4, {}, 6)).join("");
      return `<path class="iso-halo" d="${haloOf(B, -20, 14, P)}"/>${feet}` + g("pcb", S(slabOf(B, -5, 5, P, 6, 0.8), { tone: "mid", inner: Ln(sideSeam(B, -2.4, P, 6), { tone: "faint" }) }) + Ln(planOutline(insetPlan(B, 4), 0, P, 6), { tone: "faint" })) + holes;
    },
    track(pts, w = 5) { // copper: straight runs with rounded joints
      let o = "";
      for (let i = 0; i < pts.length - 1; i++) {
        const [a, b] = [pts[i], pts[i + 1]], x = Math.min(a[0], b[0]) - w / 2, y = Math.min(a[1], b[1]) - w / 2;
        o += `<path class="cu-run" d="${planOutline({ x, y, w: Math.abs(a[0] - b[0]) + w, d: Math.abs(a[1] - b[1]) + w, r: w / 2 }, 0.05, P, 4)}"/>`;
      }
      return o;
    },
    knob(x, y, z, r, turn) {
      const a = -2.4 + 4.8 * clamp(turn, 0, 1), t = radialTicks(x, y, r + 5, 24, 4, z, [1.6, 3], P, -2.4, 4.8), s = Math.sin(a), c = -Math.cos(a);
      return Ln(ring(x, y, r + 5, z, P, 40) , { tone: "lo" }) + Ln(t.minor, { tone: "lo" }) + Ln(t.major, { tone: "mid" }) + cyl(x, y, r, z, 6, { tone: "hi", inner: Ln(knurl(x, y, r, z, z + 6, 30, P, 0), { tone: "lo" }) }, 36, 0.6) + `<path class="iso-line" data-tone="lit" data-free="" style="stroke-width:1.6" d="${lineOnTop([x + s * r * 0.15, y + c * r * 0.15], [x + s * r * 0.85, y + c * r * 0.85], z + 6, P)}"/>`;
    },
    dial(x, y, R = 19) {
      const z = 14, t = radialTicks(x, y, R - 2.5, 40, 5, z, [1.6, 3.4], P, -2.4, 4.8);
      return box(x, y, R * 1.5, R * 1.5, 0, 4, {}, 3) + S(cylinder(x, y, R, 4, z - 4, P, 60, 0.7), { tone: "hi", crease: "lo", inner: Ln(knurl(x, y, R, z - 4, z, 70, P, 0.3), { tone: "lo" }) + Ln(sideArc(x, y, R, z - 4, P, 40), { tone: "faint" }) }) +
        Ln(ring(x, y, R - 1.8, z, P, 56), { tone: "lo" }) + Ln(t.minor, { tone: "lo" }) + Ln(t.major, { tone: "mid" }) + `<path data-needle class="iso-line" data-tone="lit" data-free="" style="stroke-width:1.7" d=""/>` + cyl(x, y, 1.8, z, 1.4, { tone: "hi" }, 16);
    },
    needle(x, y, R, v) { const a = -2.4 + 4.8 * clamp(v, 0, 1.03), s = Math.sin(a), c = -Math.cos(a); return lineOnTop([x - s * 4, y - c * 4], [x + s * (R - 4.5), y + c * (R - 4.5)], 14.2, P); },
    supply(x, y, txt, w = 46, d = 64) {
      const h = 32, X = x + w / 2;
      let v = "";
      for (let i = 0; i < 5; i++) v += planOutline({ x: x - 16, y: y - 26 + i * 4.4, w: 20, d: 1.8, r: 0.9 }, h, P, 3);
      return corners({ x: x - w / 2, y: y - d / 2, w, d }, 6).map(([a, b]) => cyl(a, b, 3, 0, 2, { tone: "lo" }, 16)).join("") +
        S(slabOf({ x: x - w / 2, y: y - d / 2, w, d, r: 3 }, 2, h - 2, P, 5, 1), { tone: "mid", inner: Ln(sideSeam({ x: x - w / 2, y: y - d / 2, w, d, r: 3 }, 7, P, 5) + sideSeam({ x: x - w / 2, y: y - d / 2, w, d, r: 3 }, h - 4, P, 5), { tone: "faint" }) }) +
        Ln(v, { tone: "lo" }) + corners({ x: x - w / 2, y: y - d / 2, w, d }, 4).map(([a, b]) => screw(a, b, h, 1.4)).join("") +
        S(slabOf({ x: x - 18, y: y + 2, w: 36, d: 14, r: 1.5 }, h, 1, P, 3), { tone: "hi" }) + `<text class="iso-face-text" data-tone="hi" transform="${topMatrix([x, y + 12.2], h + 1, P, "x")}" font-size="9" text-anchor="middle">${txt}</text>` +
        cyl(x + 12, y - 16, 5, h, 5, { inner: Ln(knurl(x + 12, y - 16, 5, h, h + 5, 20, P, 0), { tone: "lo" }) }, 24) + cyl(x - 10, y + 24, 2.2, h, 2, { tone: "hi" }, 14) + cyl(x + 4, y + 24, 2.2, h, 2, {}, 14);
    },
    post(x, y) { return pad(x, y, 4.4) + cyl(x, y, 3.2, 0.5, 3, {}, 20) + cyl(x, y, 3.8, 3.5, 6, { inner: Ln(knurl(x, y, 3.8, 3.5, 9.5, 18, P), { tone: "lo" }) }, 20) + Ln(ring(x, y, 1.6, 9.5, P, 12), { tone: "mid" }); },
    inductor(x, y, h, id = "L") { // drum core, copper winding whose height follows L
      const r = 17, top = 4 + h;
      return pad(x - 21, y, 3) + pad(x + 21, y, 3) + box(x, y, 40, 9, 0, 1.6, { tone: "lo" }) + cyl(x, y, r, 1.6, 2.6, {}, 48) +
        g("wind", S(cylinder(x, y, r - 2.4, 4.2, h, P, 48), { tone: "mid", crease: "none", inner: Ln(arcs(x, y, r - 2.4, 4.2, 4.2 + h, 2), { tone: "mid" }) }), id) +
        cyl(x, y, r, top, 3, { tone: "hi" }, 48, 0.7) + Ln(ring(x, y, r - 4, top + 3, P, 40), { tone: "faint" }) + Ln(ring(x, y, 4.5, top + 3, P, 24), { tone: "mid" }) + Ln(ring(x, y, 2.6, top + 3, P, 20), { tone: "lo" });
    },
    film(x, y, w, h, id = "C", d = 14) { // film capacitor
      const pl = { x: x - w / 2, y: y - d / 2, w, d, r: 2 };
      return pad(x - w / 2 - 3, y, 3) + pad(x + w / 2 + 3, y, 3) + box(x, y, w + 8, 3, 0, 1, { tone: "lo", crease: "none" }) +
        g("dielec", S(slabOf(pl, 1, h, P, 4, 0.8), { tone: "hi", inner: Ln(sideSeam(pl, 3.4, P, 4) + sideSeam(pl, h - 2, P, 4), { tone: "faint" }) }) + Ln(planOutline(insetPlan(pl, 2.4), h + 1, P, 4), { tone: "lo" }) + Ln([0.25, 0.5, 0.75].map((t) => lineOnTop([x - w / 2 + 2.4, y - d / 2 + 2.4 + t * (d - 4.8)], [x + w / 2 - 2.4, y - d / 2 + 2.4 + t * (d - 4.8)], h + 1, P)).join(""), { tone: "lo" }), id);
    },
    load(x, y, n = 7, id = "R", d = 26, h = 17) { // finned power resistor
      const w = n * 5 + 4;
      let f = "";
      for (let i = 0; i < n; i++) f += box(x - w / 2 + 4.5 + i * 5, y, 2.2, d - 4, 6, h - 6, { crease: "lo" }, 0.6, 0);
      return pad(x - w / 2 - 6, y, 3) + pad(x + w / 2 + 6, y, 3) + box(x, y, w + 14, 4, 0, 2, { tone: "lo", crease: "none" }) + g("hot", box(x, y, w, d, 0, 6, { tone: "hi" }, 1.5) + f, id) + screw(x - w / 2 + 1.5, y + d / 2 - 2.5, 6, 1.1);
    },
    sink(x, y, w, h, n) { // comb-section heat sink, fins point away from the viewer
      const r = [[x - w / 2, y + 2], [x + w / 2, y + 2]], pit = w / n;
      for (let i = n - 1; i >= 0; i--) { const a = x - w / 2 + i * pit; r.push([a + pit * 0.99, y - 11], [a + pit * 0.55, y - 11], [a + pit * 0.55, y - 2], [a + (i ? 0 : 0), y - 2]); }
      return S(extrude(r, 0, h, P, { convex: false }), { tone: "mid" });
    },
    fet(x, y, on, id) { // package bolted to its own sink
      return g("hot", lib.sink(x, y - 3, 30, 32, 6), id) + [-5, 0, 5].map((a) => box(x + a, y + 4, 1.8, 1.6, 0, 8, { crease: "none" }, 0.3, 0)).join("") +
        box(x, y + 1, 17, 2, 8, 21, { tone: "mid" }, 0.6, 0) + box(x, y + 4, 17, 4, 8, 15, { tone: on ? "hi" : "mid", lit: on }, 0.8) + Ln(sideRing([x, y + 2.1, 26], 1.8, "y", P, 16), { tone: "mid" });
    },
    diode(x, y, on, id, h = 11, r = 4.4) { // axial diode stood on end
      return pad(x, y, r + 1) + g("hot", cyl(x, y, 1, 0.5, 2.5, {}, 10) + S(cylinder(x, y, r, 3, h, P, 28, 0.5), { tone: on ? "hi" : "mid", lit: on, inner: Ln(sideArc(x, y, r, h - 0.6, P, 18) + sideArc(x, y, r, h + 1, P, 18), { tone: "hi" }) }), id) +
        cyl(x, y, 1, h + 3, 2.5, { crease: "none" }, 10) + pad(x + r + 5, y, 2) + box(x + r + 5, y, 1.4, 1.4, 0.5, h + 4, { crease: "none" }, 0.4, 0) + box(x + (r + 5) / 2, y, r + 6, 1.4, h + 4.5, 1.2, { crease: "none" }, 0.5, 0);
    },
    can(x, y, r, h, id = "Cf") { // electrolytic can
      return pad(x, y, r + 1.6) + g("hot", S(cylinder(x, y, r, 0.5, h, P, 44, 0.8), { tone: "hi", inner: Ln(sideArc(x, y, r, 3.4, P, 30) + sideArc(x, y, r, h - 2.4, P, 30), { tone: "lo" }) }), id) +
        Ln(ring(x, y, r - 1.6, h + 0.5, P, 40), { tone: "lo" }) + Ln([0.6, 2.7, 4.8].map((a) => lineOnTop([x, y], [x + Math.cos(a) * (r - 1.6), y + Math.sin(a) * (r - 1.6)], h + 0.5, P)).join(""), { tone: "mid" });
    },
    chip(x, y) { let p = ""; for (let i = 0; i < 5; i++) p += box(x - 8 + i * 4, y, 1.4, 15, 0, 2, { tone: "lo", crease: "none" }, 0.3, 0); return p + box(x, y, 22, 10, 1, 4, { tone: "hi" }, 0.8) + Ln(ring(x - 8, y + 2, 1, 5, P, 12), { tone: "mid" }); },
    smd(x, y) { return pad(x - 3, y, 1.6) + pad(x + 3, y, 1.6) + box(x, y, 5, 3, 0.5, 2, {}, 0.4, 0); },
    osc(x, y, turn) { return box(x, y, 42, 34, 0, 8, { tone: "mid" }, 3, 0.8) + corners({ x: x - 21, y: y - 17, w: 42, d: 34 }, 3.4).map(([a, b]) => screw(a, b, 8, 1.1)).join("") + lib.knob(x, y + 1, 8, 9.5, turn); },
    xfmr(x, y, id = "T") {
      const w = 40, d = 26, H = 30;
      return [-14, -5, 5, 14].map((a) => pad(x + a, y + d / 2 + 3, 1.8)).join("") + g("hot", box(x, y, w, d, 0, 6, {}, 1) + box(x - w / 2 + 3.5, y, 7, d, 6, H - 6, {}, 1, 0) + g("wind", S(cylinder(x, y, 11.5, 6, 11, P, 40), { tone: "mid", crease: "none", inner: Ln(arcs(x, y, 11.5, 6, 17, 1.4), { tone: "mid" }) })) + cyl(x, y, 12.4, 17, 1.4, {}, 40) + g("wind", S(cylinder(x, y, 11.5, 18.4, H - 18.4, P, 40), { tone: "mid", crease: "none", inner: Ln(arcs(x, y, 11.5, 18.4, H, 3.6), { tone: "mid" }) })) + box(x + w / 2 - 3.5, y, 7, d, 6, H - 6, {}, 1, 0) + box(x, y, w, d, H, 6, { tone: "hi" }, 1), id) + Ln(lineOnTop([x - w / 2 + 7, y - d / 2], [x - w / 2 + 7, y + d / 2], H + 6, P) + lineOnTop([x + w / 2 - 7, y - d / 2], [x + w / 2 - 7, y + d / 2], H + 6, P), { tone: "faint" });
    },
  };
  return lib;
};

// A figure: static board, copper with moving charge, depth-sorted parts, upright symbols.
class Figure {
  constructor(el, spec) {
    this.el = el; this.spec = spec; this.mark = {}; this.o0 = null;
    const B = spec.board;
    this.P = fitProjection([...boxCorners(B, -20, 0), ...(spec.tall || [])], 640, spec.h || 330, { pad: 14, azimuth: spec.az || 62, elevation: 34 });
    this.b = bench(this.P);
    this.svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    this.svg.setAttribute("viewBox", `0 0 640 ${spec.h || 330}`);
    this.svg.setAttribute("class", "iso-svg"); this.svg.setAttribute("role", "img");
    this.svg.innerHTML = `<g>${this.b.board(B)}</g><g>${(spec.copper || []).map((t) => this.b.track(t[0], t[1])).join("")}</g><g class="q"></g><g class="parts"></g><g class="tags"></g>`;
    [, , this.q, this.parts, this.tags] = this.svg.children;
    el.prepend(this.svg);
    this.segs = (spec.flow || []).map((s) => {
      const p = s.pts, L = [0]; for (let i = 1; i < p.length; i++) L.push(L[i - 1] + Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]));
      const len = L[L.length - 1], n = Math.max(1, Math.round(len / 13)), dots = [];
      for (let i = 0; i < n; i++) { const c = document.createElementNS("http://www.w3.org/2000/svg", "circle"); c.setAttribute("r", 2.3); this.q.append(c); dots.push(c); }
      return { ...s, L, len, n, dots, off: 0 };
    });
  }
  update(s, o) {
    this.s = s; this.o = o;
    this.svg.setAttribute("aria-label", this.spec.alt(s, o));
    const list = this.spec.parts(this.b, s, o, this.phase || 0).map(([x, y, svg, dy = 0], i) => ({ k: depthOf([x, y, 0], this.P) + dy, svg: this.ids && this.ids[i] ? `<g class="pt-${this.grab[this.ids[i]] ? "grab" : "tap"}${this.ids[i] === this.sel ? " sel" : ""}" data-part="${this.ids[i]}">${svg}</g>` : svg })).sort((a, b) => a.k - b.k);
    this.parts.innerHTML = list.map((p) => p.svg).join("");
    this.lit = this.spec.state ? this.spec.state(s, o, this.phase || 0) : 0;
    this.tint = Object.fromEntries([...this.parts.querySelectorAll("[data-tint]")].map((e) => [e.dataset.tint, e]));
    this.needle = this.parts.querySelector("[data-needle]");
    this.tags.innerHTML = this.spec.tags(s, o).map(([p, sym]) => { const [x, y] = this.b.at(p), k = this.mark[sym], e = k && this.o0 ? o[k] / this.o0[k] - 1 : 0, ar = e > 0.004 ? "▲" : e < -0.004 ? "▼" : ""; return `<text data-part="${sym}" x="${x.toFixed(1)}" y="${y.toFixed(1)}" >${(LAB[sym] || sym).replace(/_(.+)$/, '<tspan dy="4" font-size="72%">$1</tspan><tspan dy="-4">\u200b</tspan>')}${ar ? `<tspan class="ar" dx="3" font-size="72%">${ar}</tspan>` : ""}</text>`; }).join("");
    this.frame(this.phase || 0, 0);
  }
  frame(ph, dt) {
    this.phase = ph; if (!this.o) return;
    const { s, o, spec } = this;
    if (spec.state && spec.state(s, o, ph) !== this.lit) return this.update(s, o);
    for (const g of this.segs) {
      const i = this.dead ? 0 : g.i(ph, s, o); g.off += clamp(i, -2.6, 2.6) * 30 * dt;
      const sp = g.len / g.n, base = ((g.off % sp) + sp) % sp, a = 0.22 + 0.78 * Math.min(1, Math.abs(i) * 1.6);
      g.dots.forEach((c, k) => {
        const u = base + k * sp; let j = 1; while (j < g.L.length - 1 && g.L[j] < u) j++;
        const t = (u - g.L[j - 1]) / (g.L[j] - g.L[j - 1] || 1), A = g.pts[j - 1], Z = g.pts[j], [x, y] = iso([A[0] + (Z[0] - A[0]) * t, A[1] + (Z[1] - A[1]) * t, 0.6], this.P);
        c.setAttribute("cx", x.toFixed(1)); c.setAttribute("cy", y.toFixed(1)); c.setAttribute("opacity", a.toFixed(2));
      });
    }
    const T = spec.tints ? spec.tints(ph, s, o) : {};
    for (const k in T) if (this.tint[k]) this.tint[k].style.setProperty("--t", (clamp(T[k], 0, 1) * 100).toFixed(1) + "%");
    if (this.needle && spec.dial) { const [x, y, R, v] = spec.dial(s, o); this.needle.setAttribute("d", this.b.needle(x, y, R, v)); }
  }
}
