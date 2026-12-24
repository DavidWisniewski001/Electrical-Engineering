// The assembly bench of the motor builder: a stator core on a cradle, and a rotor on a carriage that slides into it.
// Everything is drawn to one scale from the design record. x runs out of the machine; on a face, u is right and v is up.
const DesignBench = (() => {
  const P = K.fitProjection([[-112, 88, -14], [-112, -118, -14], [176, -118, -14], [176, 88, -14], [-60, 0, 172]], 860, 560, { pad: 12, azimuth: 40, elevation: 22 });
  const cam = K.cameraOf(P), D2R = Math.PI / 180, ZC = 74, W = 860, H = 560;
  const at = (x, u, v) => K.iso([x, -u, v], P), path = (p, c = true) => K.pathOf(p, c), pol = (r, a) => [r * Math.cos(a), ZC + r * Math.sin(a)];
  const local = (a, r, t) => [r * Math.cos(a) - t * Math.sin(a), ZC + r * Math.sin(a) + t * Math.cos(a)];
  const face = (x, poly) => path(poly.map(([u, v]) => at(x, u, v))), see = (nu, nv) => -nu * cam.sinA * cam.cosE + nv * cam.sinE;
  const circ = (r, n = 48, u0 = 0, v0 = ZC) => Array.from({ length: n }, (_, i) => [u0 + r * Math.cos(i / n * TAU), v0 + r * Math.sin(i / n * TAU)]);
  const arc = (r, a0, a1, n) => Array.from({ length: n + 1 }, (_, i) => pol(r, a0 + (a1 - a0) * i / n));
  const line = (d, tone = "lo", w, extra = "") => (d ? `<path class="iso-line" data-tone="${tone}" d="${d}"${w ? ` style="stroke-width:${w}"` : ""}${extra}/>` : "");
  function ext(poly, x0, x1, { mat = "fe", tone = "mid", inner = "", side = "", w } = {}) {
    let area = 0; const n = poly.length; for (let i = 0; i < n; i++) { const [a, b] = poly[i], [c, d] = poly[(i + 1) % n]; area += a * d - b * c; } if (area < 0) poly = [...poly].reverse();
    const walls = [], vis = [], nor = [];
    for (let i = 0; i < n; i++) { const [a, b] = poly[i], [c, d] = poly[(i + 1) % n], l = Math.hypot(c - a, d - b) || 1, nu = (d - b) / l, nv = -(c - a) / l; nor.push([nu, nv]); vis.push(see(nu, nv) > 1e-6);
      if (vis[i]) walls.push({ z: -(a + c) / 2 * cam.sinA * cam.cosE + (b + d) / 2 * cam.sinE, s: Math.max(0, Math.min(3, Math.round(1.1 + 1.9 * nv - 0.5 * nu))), d: path([at(x0, a, b), at(x0, c, d), at(x1, c, d), at(x1, a, b)]) }); }
    walls.sort((a, b) => a.z - b.z); let edge = "";
    for (let i = 0; i < n; i++) { const j = (i + n - 1) % n, [a, b] = poly[i], [c, d] = poly[(i + 1) % n]; if (vis[i]) edge += path([at(x0, a, b), at(x0, c, d)], false); if (vis[i] !== vis[j] || (vis[i] && nor[i][0] * nor[j][0] + nor[i][1] * nor[j][1] < 0.8)) edge += path([at(x0, a, b), at(x1, a, b)], false); }
    return `<g class="m ${mat}">${walls.map((q) => `<path class="iso-shade wall" data-shade="${q.s}" d="${q.d}"/>`).join("")}${side}${line(edge, tone, w)}<path class="iso-top" d="${face(x1, poly)}"/>${inner}${line(face(x1, poly), tone, w)}</g>`;
  }
  const S = (p, o) => K.solidSvg(p, o), slab = (x, y, w, d, z, h, o = {}, r = 1.5, b = 0.5) => S(K.slabOf({ x, y, w, d, r }, z, h, P, 3, b), { tone: "mid", ...o });
  const dots = (l, size = 0.9) => K.dotsSvg(l.map((p) => at(...p)), { size, tone: "mid" });
  // the visible half of a ring on a cylinder's side
  const rim = (x, r, n = 40) => { const a0 = Math.atan2(cam.sinE, -cam.sinA * cam.cosE); return path(Array.from({ length: n + 1 }, (_, i) => at(x, ...pol(r, a0 - Math.PI / 2 + Math.PI * i / n))), false); };
  const sides = (a) => see(Math.cos(a), Math.sin(a)) > 0.04;

  /* ---- bench that never changes ---- */
  const BASE = { x: -112, y: -118, w: 288, d: 206, r: 8 };
  function room() {
    const o = [`<path class="iso-halo" d="${K.haloOf(BASE, -14, 10, P)}"/>`], by = (a) => a.sort((p, q) => K.depthOf([...p, 0], P) - K.depthOf([...q, 0], P));
    for (const [x, y] of by(K.corners(BASE, 20))) o.push(S(K.cylinder(x, y, 9, -16, 2, P, 24), { tone: "lo" }), S(K.cylinder(x, y, 6.5, -14, 5, P, 24), { tone: "mid" }));
    o.push(S(K.slabOf(BASE, -10, 10, P, 6, 1.4), { tone: "mid" }), line(K.planOutline(K.insetPlan(BASE, 4), 0, P)));
    const sc = K.corners(BASE, 11); o.push(line(sc.map(([x, y]) => K.ring(x, y, 2.6, 0, P, 16)).join("")), K.dotsSvg(sc.map(([x, y]) => K.iso([x, y, 0], P)), { size: 0.8 }));
    // rails, stops and the length ruler
    for (const y of [-27, 21]) o.push(slab(6, y, 164, 6, 0, 3.4, { tone: "mid" }, 1, 0.4), K.dotsSvg([16, 60, 104, 160].map((x) => K.iso([x, y + 3, 3.4], P)), { size: 0.7 }));
    o.push(slab(169, -31, 5, 62, 0, 8, { tone: "mid" }, 1.2));
    const st = { x: -104, y: 78, w: 272, d: 7, r: 1 }; o.push(S(K.slabOf(st, 0, 0.8, P, 3), { tone: "lo", crease: "none" })); const tk = K.topTicks(st.x + 4, st.x + st.w - 4, 5, 5, st.y + 0.6, 0.8, [2.4, 4.6], P); o.push(line(tk.minor), line(tk.major, "mid"));
    // tray of loose laminations
    o.push(slab(66, -108, 62, 40, 0, 3, { tone: "mid" })); for (let i = 0; i < 6; i++) o.push(S(K.cylinder(97, -88, 17, 3 + i * 1.1, 1, P, 44), { tone: "mid", className: "lam", crease: "none" })); o.push(line(K.ring(97, -88, 10, 9.5, P, 36), "mid"), line(K.radialTicks(97, -88, 13.6, 24, 1, 9.5, [3.2, 3.2], P).major, "mid"));
    return o.join("");
  }

  function reel() {
    const o = [];
    // wire reel on its stand
    const ru = -58, rv = 25, w0 = 22; o.push(slab(w0 - 6, -ru - 17, 56, 34, 0, 4, { tone: "mid" }));
    const leg = [[ru - 13, 4], [ru + 13, 4], [ru + 4, rv + 4], [ru - 4, rv + 4]]; o.push(ext(leg, w0 - 2, w0 + 1, { mat: "paint" }), ext(circ(19, 40, ru, rv), w0 + 3, w0 + 6, { mat: "dark" }));
    const turns = Array.from({ length: 11 }, (_, i) => { const x = w0 + 8 + i * 2.4; return path(Array.from({ length: 25 }, (_, k) => { const a = Math.atan2(cam.sinE, -cam.sinA * cam.cosE) - Math.PI / 2 + Math.PI * k / 24; return at(x, ru + 14 * Math.cos(a), rv + 14 * Math.sin(a)); }), false); }).join("");
    o.push(ext(circ(14, 40, ru, rv), w0 + 6, w0 + 34, { mat: "cu", tone: "cu-edge", side: line(turns, "cu-edge", 0.8) }), ext(circ(19, 40, ru, rv), w0 + 34, w0 + 37, { mat: "dark", inner: `<path class="hole" d="${face(w0 + 37, circ(3, 14, ru, rv))}"/>` }), dots([0, 1, 2, 3, 4, 5].map((i) => [w0 + 37, ru + 11 * Math.cos(i * 1.047), rv + 11 * Math.sin(i * 1.047)])), ext(leg, w0 + 39, w0 + 42, { mat: "paint" }), ext(circ(3.4, 14, ru, rv), w0 + 42, w0 + 45, { mat: "steel" }));
    return o.join("");
  }

  /* ---- the machine ---- */
  function dims(d, o) {
    const sc = Math.min(0.5, 58 * 2 / d.Do, 96 / d.L), hs = Math.max(2, Math.min(d.hs, (d.Do - d.D) / 2 - 1.5));
    return { sc, R: d.Do / 2 * sc, rb: d.D / 2 * sc, hs: hs * sc, L: d.L * sc, rr: Math.max(3, (d.D / 2 - d.g) * sc), rs: d.D * 0.17 * sc, S: o.S, he: Math.min(26, Math.max(7, (o.lend - 25) * 0.24 * sc + 4)) };
  }
  function slots(d, o, q) {
    const S = q.S, w = TAU / S, poly = [], quads = [], g = o, r0 = q.rb + 2.5 * q.sc, r1 = q.rb + q.hs, wa = (r) => Math.max(0.12, Math.min(0.92, (2 * Math.PI * (r / q.sc) / S - d.bt) / (2 * Math.PI * (r / q.sc) / S))) * w / 2, op = Math.min(3 * q.sc / q.rb / 2, wa(r0));
    for (let s = 0; s < S; s++) { const c = s * w; for (const a of [-0.5, -0.36, -0.22]) if (Math.abs(a) * w > op) poly.push([q.rb, c + a * w]); poly.push([q.rb, c - op], [q.rb + 1 * q.sc, c - op], [r0, c - wa(r0)], [r1, c - wa(r1)], [r1, c + wa(r1)], [r0, c + wa(r0)], [q.rb + 1 * q.sc, c + op], [q.rb, c + op]); for (const a of [0.22, 0.36]) if (a * w > op) poly.push([q.rb, c + a * w]);
      const rm = (r0 + r1) / 2; quads.push([[r0 + .2, rm - .1], [rm + .1, r1 - .3]].map(([a, b]) => [[a, c - wa(a) * .84], [b, c - wa(b) * .84], [b, c + wa(b) * .84], [a, c + wa(a) * .84]])); }
    return { poly, quads };
  }
  const toPath = (x, list) => path(list.map(([r, a]) => at(x, ...pol(r, a))));

  function stator(d, o, q, step) {
    const R = q.R, x0 = -q.L, out = [];
    const sad = [[-R * .86, 0], [R * .86, 0], [R * .86, 7], [R * .66, ZC - R * .62], [R * .3, ZC - R * .9], [-R * .3, ZC - R * .9], [-R * .66, ZC - R * .62], [-R * .86, 7]];
    const legs = step < 5 ? [x0 + q.L * .1, -q.L * .1 - 9] : [x0 + q.L * .06, -q.L * .06 - 10];
    for (const x of legs) out.push(ext(sad, x, x + 9, { mat: "paint" }), dots([[x + 9, -R * .72, 3.6], [x + 9, R * .72, 3.6]]));
    if (step < 2) {
      out.push(ext(circ(R, 80), x0, 0, { mat: "steel", side: line([.25, .5, .75].map((t) => rim(x0 * t, R)).join(""), "faint") }));
      out.push(`<path class="bore" d="${face(0, circ(q.rb, 64))}"/>`);
    } else {
      const n = Math.max(8, Math.round(q.L / 2.6)); let lam = ""; for (let i = 1; i < n; i++) lam += rim(x0 * i / n, R);
      if (step < 5) { out.push(ext(circ(R, 80), x0, 0, { mat: "lam", side: line(lam, "lo", .6) })); for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4 + .2; if (sides(a)) out.push(ext([[R - .2, -2.2], [R - .2, 2.2], [R + 1.4, 1.8], [R + 1.4, -1.8]].map(([r, t]) => local(a, r, t)), x0 - 1, 1, { mat: "steel" })); } }
      else {
        const G = [], N = 36; for (let i = 0; i < N; i++) for (const [r, k] of [[R + 3, 0], [R + 3, .6], [R + 8, .66], [R + 8, .94]]) G.push(pol(r, (i + k) / N * TAU));
        out.push(ext(G, x0 - 10, -1, { mat: "paint" }), ext(circ(R + 5, 80), -1, 1, { mat: "paint" })); for (let k = 0; k < 6; k++) out.push(`<path class="hole" d="${face(1, circ(1.3, 10, ...pol(R + 2.7, k * 1.047 + .5)))}"/>`);
        const bx = -q.L * .5 - 17, z = ZC + R + 2; out.push(slab(bx, -17, 34, 34, z, 15, { className: "paint" }), slab(bx - 1, -18, 36, 36, z + 14, 2.6, { className: "paint" })); const zt = z + 16.6; out.push(line(K.planOutline({ x: bx + 2, y: -15, w: 30, d: 30, r: 2 }, zt, P)), K.dotsSvg([[bx + 4, -13], [bx + 4, 13], [bx + 30, -13], [bx + 30, 13]].map(([x, y]) => K.iso([x, y, zt], P)), { size: .8 }));
        for (let k = 0; k < 3; k++) { const y = 9 - 9 * k; out.push(S(K.cylinder(bx + 17, y, 2.4, zt, 4, P, 16), { tone: "lo" }), `<g class="ph${k}l"><path class="stub" d="${path([K.iso([bx + 17, y, zt + 4], P), K.iso([bx + 17, y, zt + 9], P)], false)}"/></g>`); }
      }
      out.push(`<path class="iso-top m lam" d="${face(0, circ(R, 80))}"/>`);
      out.push(`<path class="bore" d="${toPath(0, slots(d, o, q).poly)}"/>`);
      if (step < 5) out.push(line(face(0, circ(R, 80)), "mid")); if (d.hs + d.D / 2 < d.Do / 2 - 6) out.push(dots([0, 1, 2, 3].map((k) => [0, ...pol((q.rb + q.hs + R) / 2, k * Math.PI / 2 + .4)]), 1));
    }
    // far inside wall of the bore, seen through the opening
    const id = "bore-clip", cl = step < 2 ? face(0, circ(q.rb, 64)) : toPath(0, slots(d, o, q).poly); let inn = ""; const M0 = step < 2 ? 48 : q.S * 2;
    for (let i = 0; i < M0; i++) { const a0 = i / M0 * TAU, a1 = (i + 1) / M0 * TAU, m = (a0 + a1) / 2; if (see(-Math.cos(m), -Math.sin(m)) <= 0) continue; const slot = step >= 2 && i % 2 === 0; const f = step < 2 ? 1 : .5, c = step < 2 ? m : i / M0 * TAU + (i % 2 ? 0 : 0); const s0 = step < 2 ? a0 : c - TAU / M0 / 2, s1 = step < 2 ? a1 + .01 : c + TAU / M0 / 2; inn += `<path class="${slot ? "gapdark" : "inwall"}" d="${path([at(0, ...pol(q.rb, s0)), at(0, ...pol(q.rb, s1)), at(x0, ...pol(q.rb, s1)), at(x0, ...pol(q.rb, s0))])}"/>`; }
    out.push(`<clipPath id="${id}"><path d="${cl}"/></clipPath><g clip-path="url(#${id})">${inn}<path class="hole" d="${face(x0, circ(q.rb, 48))}"/></g>`);
    out.push(line(step < 2 ? face(0, circ(q.rb, 64)) : toPath(0, slots(d, o, q).poly), "hi"));
    return out.join("");
  }
  // coil ends, split so that the near half can be drawn in front of the rotor
  function ends(d, o, q) {
    const S = q.S, lay = M.slotPhases(d.q, d.p), r0 = q.rb + q.hs * .62, r1 = q.rb + q.hs * .9, out = [[], []];
    for (let s = 0; s < S; s++) { const a = s / S * TAU, b = (s + d.y) / S * TAU, pts = Array.from({ length: 13 }, (_, k) => { const t = k / 12; return at(q.he * Math.sin(Math.PI * t) ** .55, ...pol(r1 + (r0 - r1) * t + Math.sin(Math.PI * t) * q.hs * .25, a + (b - a) * t)); }), m = (a + b) / 2, z = see(Math.cos(m), Math.sin(m)), w = Math.max(1.4, Math.min(5, 150 / S)) * (.55 + .45 * Math.min(1, o.gross || 0)), dd = path(pts, false); out[z > 0 ? 1 : 0].push([z, `<path class="et-case" style="stroke-width:${(w + 1.4).toFixed(1)}" d="${dd}"/><path class="et ph${lay[s].ph}l" style="stroke-width:${w.toFixed(1)}" d="${dd}"/>`]); }
    return out.map((l) => l.sort((a, b) => a[0] - b[0]).map((x) => x[1]).join(""));
  }
  function copper(d, o, q, cur) { const lay = M.slotPhases(d.q, d.p), S = q.S; return slots(d, o, q).quads.map((two, s) => two.map((quad, k) => { const src = k ? (s - d.y % S + S) % S : s, ph = lay[src].ph, p = toPath(0, quad); return `<path class="cubase" d="${p}"/><path class="ph${ph}" style="opacity:${cur ? (.15 + .85 * Math.abs(cur[ph])).toFixed(2) : .8}" d="${p}"/>`; }).join("")).join(""); }

  // the rotor, built from x = a to x = b only, so the part inside the bore can be clipped
  function rotor(d, o, q, step, xr, th, lo, hi) {
    const seg = (poly, a, b, opt) => { const s = Math.max(a, lo), e = Math.min(b, hi); return e - s > .05 ? ext(poly(), s, e, opt) : ""; }, r = q.rr, x0 = xr - q.L, out = [], pm = d.kind === "pm", built = step >= 4;
    const tr = pm ? 2.5 : Math.max(2, Math.min(9, (o.tr || 8) * q.sc)), key = (x, rad) => `<path class="hole" d="${face(x, [[rad - .3, -1.1], [rad - .3, 1.1], [rad - 2, 1.1], [rad - 2, -1.1]].map(([a, t]) => local(th, a, t)))}"/>`;
    out.push(seg(() => circ(q.rs * .8, 28), x0 - 30, x0 - 4, { mat: "steel" }), seg(() => circ(q.rs, 28), x0 - 4 - (built ? tr : 0), x0, { mat: "steel" }));
    if (!built) { out.push(seg(() => circ(r, 64), x0, xr, { mat: "steel", side: "" })); }
    else if (!pm) {
      const hb = Math.min(d.hb * q.sc, r - q.rs - 1), hr = Math.min(hb * 1.1, r - q.rs - .5), e = Math.min(xr, hi), s = Math.max(x0, lo); let bars = "", lam = "";
      if (e > s) { for (let i = 0; i < d.Nr; i++) { const a = th + i / d.Nr * TAU; if (!sides(a)) continue; const w = Math.min(d.bb, Math.PI * d.D / d.Nr * .8) * q.sc / r / 2; bars += `<path class="alu" d="${path([at(s, ...pol(r, a - w)), at(s, ...pol(r, a + w)), at(e, ...pol(r, a + w)), at(e, ...pol(r, a - w))])}"/>`; } const n = Math.max(6, Math.round(q.L / 4)); for (let i = 1; i < n; i++) { const x = x0 + q.L * i / n; if (x > s && x < e) lam += rim(x, r); } }
      out.push(seg(() => circ(r, 64), x0 - tr, x0, { mat: d.mat === "cu" ? "cu" : "alm" }), seg(() => circ(r, 64), x0, xr, { mat: "lam", side: `<g class="${d.mat === "cu" ? "bcu" : ""}">${bars}</g>` + line(lam, "faint") }));
      out.push(seg(() => circ(r - .5, 64), xr, xr + tr, { mat: d.mat === "cu" ? "cu" : "alm", inner: xr + tr <= hi ? `<path class="iso-top m lam" d="${face(xr + tr, circ(r - hr, 48))}"/>` + line(face(xr + tr, circ(r - hr, 48)), "mid") : "" }));
      if (xr + tr <= hi) { const fins = []; for (let i = 0; i < 8; i++) { const a = th + i * Math.PI / 4, m = (r - .5 + r - hr) / 2, hw = hr * .36; const poly = [[m - hw, -.7], [m + hw, -.7], [m + hw, .7], [m - hw, .7]].map(([p, t]) => local(a, p, t)); fins.push([see(Math.cos(a), Math.sin(a)), ext(poly, xr + tr, xr + tr + 5, { mat: d.mat === "cu" ? "cu" : "alm" })]); } out.push(fins.sort((a, b) => a[0] - b[0]).map((f) => f[1]).join("")); }
    } else {
      const hM = Math.min(d.hM * q.sc, r - q.rs - 2), n = 2 * d.p, mags = []; out.push(seg(() => circ(r - hM, 56), x0, xr, { mat: "lam" }));
      for (let i = 0; i < n; i++) { const a = th + i / n * TAU, h = d.arc * Math.PI / n; mags.push([see(Math.cos(a), Math.sin(a)), seg(() => [...arc(r, a - h, a + h, 12), ...arc(r - hM, a + h, a - h, 12)], x0, xr, { mat: i % 2 ? "magS" : "magN", tone: "hi" })]); }
      out.push(mags.sort((a, b) => a[0] - b[0]).map((m) => m[1]).join("")); if (xr <= hi) out.push(dots([0, 1, 2, 3].map((k) => [xr, ...pol((r - hM + q.rs) / 2, th + k * Math.PI / 2)]), 1));
    }
    const xf = xr + (built && !pm ? tr : 0); out.push(seg(() => circ(q.rs, 28), xf, xf + 6, { mat: "steel" }), seg(() => circ(q.rs * .78, 28), xf + 6, xr + 48, { mat: "steel", inner: xr + 48 <= hi ? key(xr + 48, q.rs * .78) + `<path class="hole" d="${face(xr + 48, circ(1, 10))}"/>` : "" }));
    return out.join("");
  }
  function carriage(x, held, q, front) { // pedestal that grips the shaft end
    const out = [], a = x + 24, r = q.rs * .78;
    if (!front) out.push(slab(x + 10, -31, 44, 62, 3.4, 5, { tone: "mid" }, 2.5), K.dotsSvg([[x + 14, -26], [x + 14, 26], [x + 50, -26], [x + 50, 26]].map(([p, y]) => K.iso([p, y, 8.4], P)), { size: .9 }), ext([[-15, 8.4], [15, 8.4], [9, ZC - r - 5], [-9, ZC - r - 5]], a + 2, a + 12, { mat: "paint" }));
    const cr = r + 5; if (front || !held) out.push(ext(circ(cr, 36), a, a + 14, { mat: "steel", inner: held ? "" : `<path class="hole" d="${face(a + 14, circ(r, 28))}"/>` }), dots([0, 1, 2, 3].map((k) => [a + 14, ...pol(r + 2.6, k * Math.PI / 2 + .78)]), .9), ext([[-2.4, ZC + cr - .4], [2.4, ZC + cr - .4], [2.4, ZC + cr + 6], [-2.4, ZC + cr + 6]], a + 4, a + 9, { mat: "lit", tone: "lit" }));
    return out.join("");
  }

  function mount(svg) {
    svg.innerHTML = "<g>" + room() + "</g><g></g><g></g><g>" + reel() + "</g>"; const [, st, lv] = svg.children; let key = "", near = "", far = "";
    return { draw(d, o, step, slide, th, live) {
      const q = dims(d, o), k = JSON.stringify([d, step]); if (k !== key) { key = k; st.innerHTML = stator(d, o, q, step); [far, near] = step >= 3 ? ends(d, o, q) : ["", ""]; }
      const out0 = Math.max(q.he, 8) + q.L + 12, xr = (1 - slide) * Math.min(out0, 118), out = [], cx = slide > .999 && live ? 112 : xr;
      if (step >= 3) out.push(copper(d, o, q, live?.cur));
      if (live?.B) { const S = q.S, w = TAU / S; for (let s = 0; s < S; s++) { const c = (s + .5) * w, b = live.B(c); if (Math.abs(b) < .06) continue; const h0 = Math.asin(Math.min(1, d.bt * q.sc / 2 / (q.rb + 3))), h1 = Math.asin(Math.min(1, d.bt * q.sc / 2 / (q.rb + q.hs))); out.push(`<path class="${b > 0 ? "fn" : "fs"}" style="opacity:${(.85 * Math.abs(b)).toFixed(2)}" d="${toPath(0, [[q.rb, c - w * .4], [q.rb + 1.2, c - h0], [q.rb + q.hs, c - h1], [q.rb + q.hs, c + h1], [q.rb + 1.2, c + h0], [q.rb, c + w * .4]])}"/>`); } }
      out.push(far, `<g clip-path="url(#bore-clip)">${rotor(d, o, q, step, xr, th, -400, 0)}</g>`);
      const inside = xr < q.he + 1; if (!inside) out.push(near); if (cx > xr + 1) out.push(rotor(d, o, q, step, xr, th, 0, 400), inside ? near : "", rotorTip(d, o, q, step, xr, th), carriage(cx, false, q, false));
      else out.push(carriage(cx, true, q, false), rotor(d, o, q, step, xr, th, 0, 400), inside ? near + rotorTip(d, o, q, step, xr, th) : "", carriage(cx, true, q, true), tail(q, xr, th));
      lv.innerHTML = out.join("");
    } };
  }
  // shaft end and fan ring that stand proud of the coil ends once the rotor is home
  function rotorTip(d, o, q, step, xr, th) { const r = q.rs * .78, x = Math.max(xr + 6, q.he * .7); return xr + 48 > x ? ext(circ(r, 28), x, xr + 48, { mat: "steel", inner: `<path class="hole" d="${face(xr + 48, [[r - .3, -1.1], [r - .3, 1.1], [r - 2, 1.1], [r - 2, -1.1]].map(([a, t]) => local(th, a, t)))}"/><path class="hole" d="${face(xr + 48, circ(1, 10))}"/>` }) : ""; }
  const tail = (q, xr, th) => { const r = q.rs * .78, x = xr + 38; return ext(circ(r, 28), x, xr + 48, { mat: "steel", inner: `<path class="hole" d="${face(xr + 48, [[r - .3, -1.1], [r - .3, 1.1], [r - 2, 1.1], [r - 2, -1.1]].map(([a, t]) => local(th, a, t)))}"/>` }); };

  /* ---- one slot, enlarged, with every wire ---- */
  function heat(B) { const s = [[0, 214, 218, 228], [1.2, 206, 211, 224], [1.55, 246, 206, 120], [1.8, 236, 130, 50], [2.1, 190, 30, 30]]; B = Math.min(2.1, Math.max(0, B || 0)); for (let i = 1; i < s.length; i++) if (B <= s[i][0]) { const t = (B - s[i - 1][0]) / (s[i][0] - s[i - 1][0]); return `rgb(${[1, 2, 3].map((k) => Math.round(s[i - 1][k] + (s[i][k] - s[i - 1][k]) * t))})`; } return "rgb(190,30,30)"; }
  function detail(svg, d, o, step) {
    const VW = 420, VH = 440, pm = d.kind === "pm", hy = Math.max(1, o.hy), hs = Math.min(d.hs, (d.Do - d.D) / 2 - 1), below = pm ? d.hM + 7 : (step >= 4 ? d.hb : 10) + 6, tot = hy + hs + d.g + below, k = Math.min((VH - 20) / tot, 128 / o.t1), cx0 = VW / 2 - 40, y0 = 10 + (VH - 20 - tot * k) / 2;
    const yr = (r) => y0 + (d.Do / 2 - r) * k, half = 0.98 * o.t1 * k, X = (t) => cx0 + t * k, rb = d.D / 2, out = [], i = step >= 3 && isFinite(o.Bt) && o.Bg !== undefined ? o : o.nominal, wA = (r) => Math.max(.4, o.wAt(r)), rt = rb + hs;
    const sat = (B) => (step >= 2 ? heat(B) : "rgb(206,211,224)"), Lx = cx0 - half * 1.0, Rx = cx0 + half * 1.0;
    out.push(`<rect x="${Lx}" y="${yr(d.Do / 2)}" width="${Rx - Lx}" height="${(hy + 1.2) * k}" fill="${sat(i.By)}"/>`);
    if (step < 2) out.push(`<rect x="${Lx}" y="${yr(rt)}" width="${Rx - Lx}" height="${hs * k}" fill="rgb(206,211,224)"/>`);
    else {
      out.push(`<rect x="${Lx}" y="${yr(rt)}" width="${Rx - Lx}" height="${hs * k}" fill="${sat(i.Bt)}"/>`);
      const r0 = rb + DM.LIP + DM.WEDGE, sl = (c) => `M${X(c - DM.OPEN / 2)} ${yr(rb) + 1}V${yr(rb + DM.LIP)}L${X(c - wA(r0) / 2)} ${yr(r0)}L${X(c - wA(rt) / 2)} ${yr(rt)}H${X(c + wA(rt) / 2)}L${X(c + wA(r0) / 2)} ${yr(r0)}L${X(c + DM.OPEN / 2)} ${yr(rb + DM.LIP)}V${yr(rb) + 1}Z`;
      out.push(`<clipPath id="slot-clip"><rect x="${Lx}" y="0" width="${Rx - Lx}" height="${VH}"/></clipPath><g clip-path="url(#slot-clip)">${[-1, 0, 1].map((n) => `<path class="dslot" d="${sl(n * o.t1)}"/>`).join("")}`);
      const ln = (c) => `M${X(c - wA(r0) / 2)} ${yr(r0)}L${X(c - wA(rt) / 2)} ${yr(rt)}H${X(c + wA(rt) / 2)}L${X(c + wA(r0) / 2)} ${yr(r0)}Z`; out.push(`<path class="liner" d="${ln(0)}"/>`);
      if (step >= 3 && o.pts) { const n = Math.min(o.need, o.pts.length), rr = d.dw / 2 * k, ri = o.di / 2 * k, pts = o.pts, halfN = Math.floor(n / 2); let a = "", b = ""; for (let j = 0; j < n; j++) { const [r, t] = pts[j], c = `<circle cx="${X(t).toFixed(1)}" cy="${yr(r).toFixed(1)}" r="${ri.toFixed(1)}" class="enam"/><circle cx="${X(t).toFixed(1)}" cy="${yr(r).toFixed(1)}" r="${rr.toFixed(1)}" class="wire"/>`; j < halfN ? (a += c) : (b += c); } out.push(a, b); }
      out.push("</g>");
    }
    // rotor side
    const ytop = yr(rb - d.g);
    if (pm && step >= 4) { out.push(`<rect x="${Lx}" y="${ytop}" width="${Rx - Lx}" height="${d.hM * k}" class="magn"/><rect x="${Lx}" y="${ytop + d.hM * k}" width="${Rx - Lx}" height="${Math.max(0, VH - 10 - ytop - d.hM * k)}" fill="${sat(i.Byr)}"/>`); }
    else { const h = VH - 10 - ytop; out.push(`<rect x="${Lx}" y="${ytop}" width="${Rx - Lx}" height="${h}" fill="${step >= 4 ? sat(i.Btr) : "rgb(206,211,224)"}"/>`); if (step >= 4) { const t2 = Math.PI * o.Dr / d.Nr; out.push(`<g clip-path="url(#slot-clip)">`); for (let n = -4; n <= 4; n++) out.push(`<rect x="${X(n * t2 - d.bb / 2)}" y="${ytop + .6 * k}" width="${d.bb * k}" height="${d.hb * k}" rx="${Math.min(d.bb, 4) * k * .4}" class="${d.mat === "cu" ? "wire" : "alu"}"/>`); out.push("</g>"); } }
    const T = (y, a, b) => `<text x="${Rx + 12}" y="${y}"><tspan class="b">${a}</tspan><tspan x="${Rx + 12}" dy="17">${b}</tspan></text>`, tesla = (B) => (step >= 2 && isFinite(B) ? B.toFixed(2) + " T" : tx("steel")), ys = [[yr(d.Do / 2 - hy / 2), tx("Yoke"), tesla(i.By)], [yr(rb + hs / 2), step >= 2 ? tx("Tooth") : tx("Core"), tesla(i.Bt)], [yr(rb) + 4, tx("Air gap"), d.g.toFixed(2) + " mm"], [ytop + (pm && step >= 4 ? d.hM : 9) * k / 2 + 26, step < 4 ? tx("Rotor") : pm ? tx("Magnet") : tx("Rotor tooth"), step < 4 ? tx("blank") : pm ? d.hM + " mm" : tesla(i.Btr)]];
    let last = -40; for (const l of ys) { l[0] = Math.max(l[0], last + 42); last = l[0]; } if (last > VH - 24) { let b = VH - 24; for (const l of [...ys].reverse()) { l[0] = Math.min(l[0], b); b = l[0] - 42; } } out.push(ys.map((l) => T(...l)).join(""));
    svg.setAttribute("viewBox", `0 0 ${VW} ${VH}`); svg.innerHTML = out.join("");
  }
  return { mount, detail, W, H };
})();
