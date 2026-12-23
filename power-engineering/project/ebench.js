// The test bench. One base, meter cabinet and dynamometer; the machine in the middle changes by chapter.
// Coordinates: x points out of the machine's end face; on that face u runs right and v runs up.
// K is the Anatomy kit, already on the page as ISO.k.
const Bench = (() => {
  const P = K.fitProjection([[-150, 88, -14], [-150, -150, -14], [46, -150, -14], [46, 88, -14], [-40, 0, 186], [-20, -140, 118]], 760, 520, { pad: 12, azimuth: 30, elevation: 20 });
  const cam = K.cameraOf(P), D2R = Math.PI / 180, ZC = 78, FR = 64, SR = 58;
  const at = (x, u, v) => K.iso([x, -u, v], P);
  const pol = (r, a) => [r * Math.cos(a), ZC + r * Math.sin(a)];
  const path = (pts, close = true) => K.pathOf(pts, close);
  const face = (x, poly) => path(poly.map(([u, v]) => at(x, u, v)));
  const line = (d, tone = "lo", w, extra = "") => d ? `<path class="iso-line" data-tone="${tone}" d="${d}"${w ? ` style="stroke-width:${w}"` : ""}${extra}/>` : "";
  const see = (nu, nv) => -nu * cam.sinA * cam.cosE + nv * cam.sinE;
  const circ = (r, n = 48, u0 = 0, v0 = ZC) => Array.from({ length: n }, (_, i) => [u0 + r * Math.cos(i / n * TAU), v0 + r * Math.sin(i / n * TAU)]);
  const arcPts = (r, a0, a1, n) => Array.from({ length: n + 1 }, (_, i) => pol(r, a0 + (a1 - a0) * i / n));
  // a straight solid whose section is a polygon on the (u, v) plane, from x0 back to x1 front
  function ext(poly, x0, x1, { mat = "fe", tone = "mid", top = true, inner = "", w } = {}) {
    let area = 0; const n = poly.length;
    for (let i = 0; i < n; i++) { const [a, b] = poly[i], [c, d] = poly[(i + 1) % n]; area += a * d - b * c; }
    if (area < 0) poly = [...poly].reverse();
    const walls = [], vis = [], nor = [];
    for (let i = 0; i < n; i++) {
      const [a, b] = poly[i], [c, d] = poly[(i + 1) % n], l = Math.hypot(c - a, d - b) || 1, nu = (d - b) / l, nv = -(c - a) / l;
      nor.push([nu, nv]); vis.push(see(nu, nv) > 1e-6);
      if (vis[i]) walls.push({ depth: -(a + c) / 2 * cam.sinA * cam.cosE + (b + d) / 2 * cam.sinE, shade: Math.max(0, Math.min(3, Math.round(1.1 + 1.9 * nv - 0.5 * nu))), d: path([at(x0, a, b), at(x0, c, d), at(x1, c, d), at(x1, a, b)]) });
    }
    walls.sort((a, b) => a.depth - b.depth);
    let edge = "";
    for (let i = 0; i < n; i++) {
      const j = (i + n - 1) % n, [a, b] = poly[i], [c, d] = poly[(i + 1) % n];
      if (vis[i]) edge += path([at(x0, a, b), at(x0, c, d)], false);
      if (vis[i] !== vis[j] || (vis[i] && nor[i][0] * nor[j][0] + nor[i][1] * nor[j][1] < 0.8)) edge += path([at(x0, a, b), at(x1, a, b)], false);
    }
    return `<g class="m ${mat}">${walls.map((q) => `<path class="iso-shade wall" data-shade="${q.shade}" d="${q.d}"/>`).join("")}${line(edge, tone, w)}${top ? `<path class="iso-top" d="${face(x1, poly)}"/>` : ""}${inner}${line(face(x1, poly), tone, w)}</g>`;
  }
  const S = (p, o) => K.solidSvg(p, o), slab = (x, y, w, d, z, h, o = {}, r = 1.5, bev = 0.5) => S(K.slabOf({ x, y, w, d, r }, z, h, P, 3, bev), { tone: "mid", ...o });
  const dots = (list, size = 0.9, tone = "mid") => K.dotsSvg(list.map((p) => at(...p)), { size, tone });
  const circle = (x, r, tone, u0 = 0, v0 = ZC) => line(face(x, circ(r, 56, u0, v0)), tone);
  const label = (x, u, v, t, size = 6, cls = "") => { const [sx, sy] = at(x, u, v), a = at(x, u + 1, v), b = at(x, u, v - 1); return `<text class="plate-text ${cls}" transform="matrix(${a[0] - sx} ${a[1] - sy} ${b[0] - sx} ${b[1] - sy} ${sx} ${sy})" font-size="${size}" text-anchor="middle">${t}</text>`; };

  /* ---------- fixed parts ---------- */
  const BASE = { x: -150, y: -150, w: 196, d: 238, r: 8 };
  function base() {
    const o = [`<path class="iso-halo" d="${K.haloOf(BASE, -14, 10, P)}"/>`];
    const byD = (a) => a.sort((p, q) => K.depthOf([...p, 0], P) - K.depthOf([...q, 0], P));
    for (const [x, y] of byD(K.corners(BASE, 20))) o.push(S(K.cylinder(x, y, 9, -16, 2, P, 24), { tone: "lo" }), S(K.cylinder(x, y, 6.5, -14, 5, P, 24), { tone: "mid" }));
    o.push(S(K.slabOf(BASE, -10, 10, P, 6, 1.4), { tone: "mid" }), line(K.planOutline(K.insetPlan(BASE, 4), 0, P)));
    const sc = K.corners(BASE, 11); o.push(line(sc.map(([x, y]) => K.ring(x, y, 2.6, 0, P, 16)).join("")), K.dotsSvg(sc.map(([x, y]) => K.iso([x, y, 0], P)), { size: 0.8 }));
    // T-slots run the full depth of the plate, edge to edge between grooves
    for (const y of [-52, 52]) o.push(line(K.lineOnTop([BASE.x + 4, y - 2.5], [BASE.x + BASE.w - 4, y - 2.5], 0, P), "faint"), line(K.lineOnTop([BASE.x + 4, y + 2.5], [BASE.x + BASE.w - 4, y + 2.5], 0, P), "faint"));
    const st = { x: 32, y: -84, w: 8, d: 168, r: 1 }; o.push(S(K.slabOf(st, 0, 0.8, P, 3), { tone: "lo", crease: "none" }));
    const tk = K.topTicks(st.y + 4, st.y + st.d - 4, 4, 5, st.x + 0.6, 0.8, [2.4, 4.6], P, "y"); o.push(line(tk.minor), line(tk.major, "mid"));
    return o.join("");
  }
  const CAB = { x: -34, u0: 86, u1: 142, h: 112, f: 6 }; // cabinet: x from -34 to 6
  function cabinet(names) {
    const { u0, u1, h, f } = CAB, o = [], c = (u0 + u1) / 2;
    for (const x of [-28, -4]) o.push(slab(x, -u1 + 3, 5, u1 - u0 - 6, 0, 4, { tone: "lo" }));
    o.push(slab(CAB.x, -u1, f - CAB.x, u1 - u0, 4, h - 4, { tone: "mid" }, 2.5, 1));
    // vents on the side, closed slots
    for (let i = 0; i < 6; i++) { const z = 24 + i * 7; o.push(line(path([[-26, z], [-6, z], [-6, z + 2.6], [-26, z + 2.6]].map(([x, v]) => at(x, u0, v))), "lo")); }
    const box = (a, b, z0, z1, i = 0) => [[a + i, z0 + i], [b - i, z0 + i], [b - i, z1 - i], [a + i, z1 - i]];
    o.push(line(face(f, box(u0, u1, 4, h, 3)), "faint"));
    for (const [u, v] of [[u0 + 6, 10], [u1 - 6, 10], [u0 + 6, h - 6], [u1 - 6, h - 6]]) o.push(line(face(f, circ(1.8, 12, u, v)), "lo"), dots([[f, u, v]], 0.6));
    for (const [i, v] of [[0, 86], [1, 50]]) {
      o.push(ext(circ(16.5, 40, c, v), f, f + 3, { mat: "dark", tone: "mid" }), `<path class="dial" d="${face(f + 3, circ(14.6, 40, c, v))}"/>`);
      let mi = "", ma = ""; for (let k = 0; k <= 20; k++) { const a = (210 - k * 12) * D2R, m = k % 5 === 0, q = m ? 10.4 : 12; const s = path([[14.6, a], [q, a]].map(([r, b]) => at(f + 3, c + r * Math.cos(b), v + r * Math.sin(b))), false); m ? ma += s : mi += s; }
      o.push(line(face(f + 3, circ(14.6, 40, c, v)), "mid"), line(mi, "lo"), line(ma, "hi"), label(f + 3, c, v - 8.6, names[i], 4.6));
    }
    o.push(ext(circ(5, 24, u0 + 14, 22), f, f + 6, { tone: "mid" }), line(face(f + 6, [[u0 + 13.4, 22], [u0 + 14.6, 22], [u0 + 14.6, 26.4], [u0 + 13.4, 26.4]]), "hi"));
    for (let k = 0; k < 3; k++) { const y = -(u0 + 14 + 14 * k); o.push(S(K.cylinder(-14, y, 3.4, h, 3, P, 18), { tone: "mid" }), S(K.cylinder(-14, y, 2.2, h + 3, 4, P, 16), { tone: "lo" })); }
    return o.join("");
  }
  const lampAt = (k) => [CAB.u0 + 28 + 9 * k, 22];
  function cabinetLive(m1, m2, lamps) {
    const f = CAB.f + 3.4, c = (CAB.u0 + CAB.u1) / 2, o = [];
    for (const [q, v] of [[m1, 86], [m2, 50]]) { const a = (210 - Math.max(-0.04, Math.min(1.04, q)) * 240) * D2R; o.push(line(path([[-3, a], [12, a]].map(([r, b]) => at(f, c + r * Math.cos(b), v + r * Math.sin(b))), false), "needle", 1.8, " data-free"), `<path class="hub" d="${face(f, circ(1.9, 14, c, v))}"/>`); }
    lamps.forEach((l, k) => { const [u, v] = lampAt(k); o.push(`<path class="lamp-off" d="${face(CAB.f + 0.5, circ(3.2, 16, u, v))}"/><path class="ph${k}" style="opacity:${Math.min(1, Math.abs(l)).toFixed(2)}" d="${face(CAB.f + 0.5, circ(3.2, 16, u, v))}"/>`, line(face(CAB.f + 0.5, circ(3.2, 16, u, v)), "mid")); });
    return o.join("");
  }
  function dyno() {
    const o = [], R = 40, x0 = -144, x1 = -108, G = [];
    for (let i = 0; i < 32; i++) for (const [r, k] of [[R - 3, 0], [R - 3, .5], [R, .5], [R, 1]]) G.push(pol(r, (i + k) / 32 * TAU));
    o.push(slab(-146, -34, 40, 68, 0, 7, { tone: "mid" }), ext([[-26, 7], [26, 7], [18, 48], [-18, 48]], -136, -116, { tone: "mid" }));
    o.push(ext(G, x0, x1, { tone: "mid" }), circle(x1, 32, "lo"), circle(x1, 18, "lo"));
    o.push(dots(Array.from({ length: 8 }, (_, i) => [x1, ...pol(26, (i + .5) / 8 * TAU)]), 0.9));
    o.push(slab(-138, -13, 26, 26, ZC + R - 1, 13, { tone: "mid" }), ext(circ(5, 24), x1, -72, { mat: "steel" }), ext(circ(14, 32), -100, -94, { mat: "steel" }), ext(circ(10, 32), -94, -90, { mat: "dark" }), ext(circ(14, 32), -90, -84, { mat: "steel" }));
    return o.join("");
  }
  function frame() {
    const o = [], G = [], n = 40;
    for (const x of [-58, -20]) o.push(ext([[-56, 0], [56, 0], [56, 8], [44, 30], [-44, 30], [-56, 8]], x, x + 14, { mat: "paint" }), dots([[x + 14, -50, 4], [x + 14, 50, 4]], 0.9));
    for (let i = 0; i < n; i++) for (const [r, k] of [[FR - 1, 0], [FR - 1, .62], [FR + 4, .66], [FR + 4, .96]]) G.push(pol(r, (i + k) / n * TAU));
    o.push(ext(G, -72, -2, { mat: "paint" }), ext(circ(FR, 72), -2, 0, { mat: "paint" }));
    const st = Array.from({ length: 6 }, (_, i) => pol((FR + SR) / 2 + .3, (i + .5) / 6 * TAU)); for (const [u, v] of st) o.push(`<path class="hole" d="${face(0, circ(1.7, 12, u, v))}"/>`);
    // terminal box, gland posts and lifting eye
    o.push(ext(Array.from({ length: 28 }, (_, i) => [5.5 * Math.cos(i / 28 * TAU), ZC + FR + 9 + 5.5 * Math.sin(i / 28 * TAU)]), -66, -63, { mat: "steel" }), `<path class="hole" d="${face(-63, circ(3, 20, 0, ZC + FR + 9))}"/>`);
    o.push(slab(-52, -21, 38, 42, ZC + FR - 1, 17, { tone: "mid", className: "paint" }), slab(-53, -22, 40, 44, ZC + FR + 16, 3, { tone: "mid", className: "paint" }));
    const z = ZC + FR + 19; o.push(line(K.planOutline({ x: -50, y: -19, w: 34, d: 38, r: 2 }, z, P), "lo"), K.dotsSvg([[-47, -16], [-47, 16], [-19, -16], [-19, 16]].map(([x, y]) => K.iso([x, y, z], P)), { size: 0.8 }));
    for (let k = 0; k < 3; k++) o.push(S(K.cylinder(-33, 11 - 11 * k, 2.6, z, 4, P, 16), { tone: "lo" }));
    return o.join("");
  }
  function leads(n = 3, cls = (k) => "ph" + k) {
    let o = ""; for (let k = 0; k < n; k++) {
      const a = K.iso([-33, 11 - 11 * k, ZC + FR + 23], P), b = K.iso([-14, -(CAB.u0 + 14 + 14 * k), CAB.h + 7], P), up = 22 + 5 * k;
      const d = `M${a[0].toFixed(1)} ${a[1].toFixed(1)}C${(a[0] + 12).toFixed(1)} ${(a[1] - up).toFixed(1)} ${(b[0] - 6).toFixed(1)} ${(b[1] - up - 14).toFixed(1)} ${b[0].toFixed(1)} ${b[1].toFixed(1)}`;
      o += `<path class="lead-case" d="${d}"/><path class="lead ${cls(k)}" d="${d}"/><circle class="lug" cx="${a[0]}" cy="${a[1]}" r="2.4"/><circle class="lug" cx="${b[0]}" cy="${b[1]}" r="2.4"/>`;
    } return o;
  }
  /* ---------- machine sections ---------- */
  // stator lamination: outer circle, inner outline given as [r, angle] list
  function lam(x, outline, extra = "") {
    const pts = outline.map(([r, a]) => pol(r, a));
    return `<g class="m lam"><path class="iso-top" d="${face(x, circ(SR, 72))}"/>${extra}<path class="bore" d="${path(pts.map(([u, v]) => at(x, u, v)))}"/>${line(face(x, circ(SR, 72)), "mid")}${line(path(pts.map(([u, v]) => at(x, u, v))), "hi")}</g>`;
  }
  // salient poles: n poles of half-width hb (rad) at the bore, pole-body half-width hw (units), shoe thickness
  function poleOutline(n, bore, root, half, hw, shoe, off = 0) {
    const o = [], b = Math.asin(hw / root), c = Math.asin(Math.min(.98, hw / (bore + shoe)));
    for (let i = 0; i < n; i++) { const a = off + i / n * TAU, nx = off + (i + 1) / n * TAU;
      for (let k = 0; k <= 8; k++) o.push([bore, a - half + 2 * half * k / 8]);
      if (shoe) o.push([bore + shoe * .6, a + half], [bore + shoe, a + c]);
      o.push([root, a + b]); for (let k = 1; k < 36 / n; k++) o.push([root, a + b + (nx - a - 2 * b) * k * n / 36]); o.push([root, nx - b]);
      if (shoe) o.push([bore + shoe, nx - c], [bore + shoe * .6, nx - half]);
    } return o;
  }
  const local = (a, r, t) => [r * Math.cos(a) - t * Math.sin(a), ZC + r * Math.sin(a) + t * Math.cos(a)];
  // a concentrated coil's end turn, wrapped across a pole at angle a between radii r1 and r2
  function coil(a, r1, r2, hw, x, cls, amp, turns = 5, h = 7) {
    const c = 1.6, poly = [[r1 + c, -hw], [r2 - c, -hw], [r2, -hw + c], [r2, hw - c], [r2 - c, hw], [r1 + c, hw], [r1, hw - c], [r1, -hw + c]].map(([r, t]) => local(a, r, t));
    let t = ""; for (let k = 1; k < turns; k++) { const r = r1 + (r2 - r1) * k / turns; t += path([local(a, r, -hw), local(a, r, hw)].map(([u, v]) => at(x + h, u, v)), false); }
    const tint = amp ? `<path class="${cls}" style="opacity:${(0.15 + 0.8 * Math.min(1, Math.abs(amp))).toFixed(2)}" d="${face(x + h, poly)}"/>` : "";
    return { depth: -poly[0][0] * cam.sinA * cam.cosE + poly[0][1] * cam.sinE, svg: ext(poly, x, x + h, { mat: "cu", tone: "cu-edge", inner: tint + line(t, "cu-edge") }) + mark(x + h, local(a, (r1 + r2) / 2, hw - 3.2), amp) + mark(x + h, local(a, (r1 + r2) / 2, -hw + 3.2), -amp) };
  }
  // current direction: dot out of the page, cross into it
  function mark(x, [u, v], amp, r = 2) {
    if (Math.abs(amp) < 0.08) return ""; const ring = `<path class="mark" d="${face(x, circ(r, 14, u, v))}"/>`;
    if (amp > 0) return ring + `<path class="mark-dot" d="${face(x, circ(r * .4, 8, u, v))}"/>`;
    const q = r * .7; return ring + line(path([at(x, u - q, v - q), at(x, u + q, v + q)], false) + path([at(x, u - q, v + q), at(x, u + q, v - q)], false), "mark-x", 1);
  }
  const sorted = (list) => list.sort((a, b) => a.depth - b.depth).map((q) => q.svg).join("");
  // air-gap flux: B(angle) in -1..1, violet where flux leaves the rotor, teal where it returns
  function gapRing(x, r0, r1, B, n = 72) {
    let o = ""; for (let i = 0; i < n; i++) { const a0 = i / n * TAU, a1 = (i + 1.04) / n * TAU, b = B((a0 + a1) / 2); if (Math.abs(b) < 0.04) continue; o += `<path class="${b > 0 ? "fn" : "fs"}" style="opacity:${Math.min(1, Math.abs(b)).toFixed(2)}" d="${path([...arcPts(r1, a0, a1, 1), ...arcPts(r0, a1, a0, 1)].map(([u, v]) => at(x, u, v)))}"/>`; }
    return o;
  }
  function bead(x, a, r = FR - 3) { const [u, v] = pol(r, a); return ext(circ(3, 16, u, v), x, x + 3, { mat: "lit", tone: "lit" }); }
  function shaft(x0, x1, th, r = 7.5) {
    const key = [[r - .4, -1.6], [r - .1, 0], [r - .4, 1.6], [r - 3, 1.6], [r - 3, -1.6]].map(([q, t]) => local(th, q, t));
    return ext(circ(r, 32), x0, x1, { mat: "steel" }) + `<path class="hole" d="${face(x1, key)}"/>` + line(face(x1, circ(r - 1.4, 24)), "faint") + `<path class="hole" d="${face(x1, circ(1.4, 10))}"/>`;
  }
  const rot = (list, th) => list.map(([r, a]) => pol(r, a + th));
  // slotted stator with a two-layer winding
  function slotOutline(S, bore, depth, open = .3, wide = .55) { const o = []; for (let s = 0; s < S; s++) { const c = s / S * TAU, w = TAU / S; o.push([bore, c - w * .5], [bore, c - w * open / 2], [bore + 1.6, c - w * open / 2], [bore + 2.8, c - w * wide / 2], [bore + depth, c - w * wide / 2 * .92], [bore + depth, c + w * wide / 2 * .92], [bore + 2.8, c + w * wide / 2], [bore + 1.6, c + w * open / 2], [bore, c + w * open / 2]); } return o; }
  function slotWinding(S, bore, depth, slots, y, x, cur) {
    // slots: [{ph,sign}] top layer; bottom layer of slot s belongs to the coil that started at s - y
    let o = ""; const w = TAU / S, r0 = bore + 3.2, r1 = bore + depth - .6, rm = (r0 + r1) / 2, seg = (a, ra, rb) => path([...arcPts(rb, a - w * .25, a + w * .25, 2), ...arcPts(ra, a + w * .25, a - w * .25, 2)].map(([u, v]) => at(x, u, v)));
    for (let s = 0; s < S; s++) for (const [ph, sg, ra, rb] of [[slots[s].ph, slots[s].sign, r0, rm - .2], [slots[(s - y + S) % S].ph, -slots[(s - y + S) % S].sign, rm + .2, r1]]) {
      const a = s / S * TAU, i = cur[ph] * sg; o += `<path class="cubase" d="${seg(a, ra, rb)}"/><path class="ph${ph}" style="opacity:${(.12 + .88 * Math.abs(i)).toFixed(2)}" d="${seg(a, ra, rb)}"/>`;
      if (S <= 48) o += mark(x, pol((ra + rb) / 2, a), i, S <= 24 ? 1.7 : 1.25);
    } return o;
  }
  function endTurns(S, bore, depth, slots, y, x) { // drawn once: each coil arches over the yoke from slot s to slot s + y
    let o = ""; const r = bore + depth, top = SR - 2.5;
    for (let s = 0; s < S; s++) { const a = s / S * TAU, b = (s + y) / S * TAU, m = (a + b) / 2, lane = (s % 3) * 1.3, d = path([...[[r - 1, a]], ...Array.from({ length: 9 }, (_, k) => { const t = k / 8; return [r + 1.5 + (top - lane - r - 1.5) * Math.sin(Math.PI * t) ** .6, a + (b - a) * t]; }), [r - 1, b]].map(([q, c], i, l) => at(x + (i === 0 || i === l.length - 1 ? 0 : 4), ...pol(q, c))), false); o += `<path class="et-case" d="${d}"/><path class="et ph${slots[s].ph}l" d="${d}"/>`; }
    return o;
  }

  /* ---------- the eight machines: still(state) is redrawn when its key changes, live(state) every frame ---------- */
  const back = (n) => base() + dyno() + cabinet(n) + frame();
  const X = 0;
  const machines = {
    device: { names: ["TORQUE", "ANGLE"], still: () => back(["TORQUE", "ANGLE"]) + lam(X, poleOutline(2, 31, 50, 42 * D2R, 15, 6)), front: () => leads(2, () => "cul"),
      live(s) {
        const i1 = s.i1 / 2, i2 = s.i2 / 100, th = s.th, round = s.round, o = [];
        o.push(gapRing(X, 28.6, 31, (a) => { const c = Math.cos(a); return Math.abs(c) > .74 ? Math.max(-1, Math.min(1, (i1 * 1.1 + i2 * .5 * Math.cos(th)) * Math.sign(c))) : 0; }));
        const pole = []; for (let i = 0; i < 2; i++) { const a = i * Math.PI; if (round) { for (let k = 0; k <= 24; k++) pole.push([28, a - Math.PI / 2 + k / 24 * Math.PI]); } else { for (let k = 0; k <= 8; k++) pole.push([28, a - .7 + 1.4 * k / 8]); pole.push([21, a + .62], [12, a + .98], [9.5, a + Math.PI / 2]); } }
        o.push(ext(rot(pole, th), -4, X + 3, { tone: "hi", mat: "lam" }));
        o.push(sorted([0, 1].map((i) => coil(th + i * Math.PI, 14, 20.5, round ? 13 : 13.5, X + 3, "ph1", i2 * (i ? 1 : 1) * (i ? -1 : 1) * 1, 3, 4))));
        const n = local(th, 24, 0); o.push(label(X + 3, n[0], n[1] - 2, "N", 6, "npole"));
        o.push(sorted([0, 1].map((i) => coil(i * Math.PI, 37, 48.5, 22, X, "ph0", i1 * (i ? -1 : 1), 6))));
        o.push(shaft(X + 3, X + 30, th, 6), bead(X, th));
        return o.join("");
      } },
    xfmr: { names: ["VOLTS", "EFF %"],
      still() {
        const o = [base()], cab = cabinet(["VOLTS", "EFF %"]);
        // load bank behind, left
        o.push(slab(-140, 26, 50, 54, 0, 5, { tone: "lo" }), slab(-138, 28, 46, 50, 5, 70, { tone: "mid" }, 2, 1));
        for (let i = 0; i < 7; i++) o.push(line(path([[34, 18 + i * 7], [72, 18 + i * 7], [72, 21 + i * 7], [34, 21 + i * 7]].map(([y, z]) => K.iso([-92, y, z], P))), "lo"));
        o.push(cab);
        for (const y of [-58, 40]) o.push(slab(-58, y, 74, 14, 0, 9, { tone: "mid", className: "paint" }));
        o.push(slab(-46, -64, 48, 128, 9, 26, { tone: "hi", className: "lamx", inner: Array.from({ length: 6 }, (_, i) => line(K.segment([-46 + 8 * (i + 1) - 4, 64, 9], [-46 + 8 * (i + 1) - 4, 64, 35], P), "faint")).join("") }, .6, 0));
        const leg = (y, turns, cls) => {
          const q = [slab(-40, y - 15, 36, 30, 35, 74, { tone: "mid", className: "lamx" }, .6, 0), S(K.cylinder(-22, y, 27, 37, 4, P, 48), { tone: "mid", className: "dark" }), S(K.cylinder(-22, y, 24.5, 41, 60, P, 56), { tone: "cu-edge", crease: "none", className: cls })];
          q.push(line(Array.from({ length: turns - 1 }, (_, i) => K.sideArc(-22, y, 24.5, 41 + 60 * (i + 1) / turns, P, 28)).join(""), "cu-edge", turns > 15 ? .7 : 1.3));
          q.push(S(K.cylinder(-22, y, 27, 101, 4, P, 48), { tone: "mid", className: "dark" })); return q.join("");
        };
        o.push(leg(-37, 7, "cu"), leg(37, 26, "cu"));
        o.push(slab(-46, -64, 48, 128, 107, 26, { tone: "hi", className: "lamx", inner: Array.from({ length: 6 }, (_, i) => line(K.segment([-46 + 8 * (i + 1) - 4, 64, 107], [-46 + 8 * (i + 1) - 4, 64, 133], P), "faint")).join("") }, .6, 0));
        for (const z of [109, 126]) o.push(slab(2, -66, 4, 132, z, 5, { tone: "mid", className: "paint" }, .5, 0));
        o.push(dots([-58, -20, 20, 58].flatMap((u) => [[6, u, 111.5], [6, u, 128.5]]), 1));
        const bush = (y, h) => { const q = [S(K.cylinder(-22, y, 7, 133, 3, P, 24), { tone: "mid" })]; for (let i = 0; i < h; i++) q.push(S(K.cylinder(-22, y, 4.4, 136 + i * 4, 2, P, 20), { tone: "lo", crease: "none" }), S(K.cylinder(-22, y, 6, 138 + i * 4, 2, P, 20), { tone: "mid" })); q.push(S(K.cylinder(-22, y, 2, 136 + h * 4, 5, P, 14), { tone: "mid", className: "cu" })); return q.join(""); };
        o.push(bush(-46, 2), bush(-28, 2), bush(28, 4), bush(46, 4));
        return o.join("");
      },
      front() { let o = ""; [[-46, 0], [-28, 1]].forEach(([y, k]) => { const a = K.iso([-22, y, 149], P), b = K.iso([-14, -(CAB.u0 + 14 + 14 * (1 - k)), CAB.h + 7], P); const d = `M${a}C${a[0] + 20} ${a[1] - 26} ${b[0]} ${b[1] - 50} ${b}`; o += `<path class="lead-case" d="${d}"/><path class="lead cul" d="${d}"/><circle class="lug" cx="${a[0]}" cy="${a[1]}" r="2.4"/><circle class="lug" cx="${b[0]}" cy="${b[1]}" r="2.4"/>`; }); return o; },
      live(s) {
        const f = Math.sin(s.t * 2.4), mid = (y, z) => at(2.2, -y, z), dn = [mid(-37, 34), mid(-37, 22), mid(37, 22), mid(37, 34)], up = [mid(37, 115), mid(37, 120), mid(-37, 120), mid(-37, 115)];
        const off = (Math.cos(s.t * 2.4) * 34).toFixed(1), k = Math.abs(f), o = [];
        for (const q of [dn, up]) o.push(`<path class="flux ${f > 0 ? "fnl" : "fsl"}" style="opacity:${(.25 + .75 * k).toFixed(2)};stroke-width:${(2 + 5 * k).toFixed(1)};stroke-dashoffset:${off}" d="${path(q, false)}"/>`);
        o.push(...Array.from({ length: 7 }, (_, i) => `<path class="heat" style="opacity:${Math.max(0, Math.min(1, s.load * 7 / 1.5 - i)).toFixed(2)}" d="${path([[34, 60 - i * 7], [72, 60 - i * 7], [72, 63 - i * 7], [34, 63 - i * 7]].map(([y, z]) => K.iso([-91.8, y, z], P)))}"/>`));
        return o.join("");
      } },
    srm: { names: ["TORQUE", "CURRENT"], still: () => back(["TORQUE", "CURRENT"]) + lam(X, poleOutline(6, 31, 50, 15 * D2R, 8.2, 0)), front: () => leads(),
      live(s) {
        const o = [], amp = s.phase.map((q) => q.i / 9);
        for (let k = 0; k < 3; k++) if (amp[k]) for (const h of [0, 1]) { const a = k * Math.PI / 3 + h * Math.PI; o.push(gapRing(X, 28.8, 31, (b) => { let d = Math.atan2(Math.sin(b - a), Math.cos(b - a)); if (Math.abs(d) > 15 * D2R) return 0; let e = ((b - s.th) % (Math.PI / 2) + Math.PI / 2) % (Math.PI / 2); if (e > Math.PI / 4) e -= Math.PI / 2; return Math.abs(e) < 15 * D2R ? amp[k] * (h ? -1 : 1) * 1.4 : 0; }, 144)); }
        o.push(ext(rot(poleOutline(4, 28.8, 14, 15 * D2R, 7.2, 0), s.th), -4, X + 3, { tone: "hi", mat: "lam" }));
        o.push(sorted(Array.from({ length: 6 }, (_, i) => coil(i * Math.PI / 3, 36, 48.5, 13.4, X, "ph" + (i % 3), amp[i % 3] * (i < 3 ? 1 : -1), 6))));
        o.push(shaft(X + 3, X + 26, s.th, 6.5)); return o.join("");
      } },
    dc: { names: ["SPEED", "CURRENT"],
      still: () => back(["SPEED", "CURRENT"]) + lam(X, (() => { const o = [], hb = 30 * D2R; for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2, m = a + Math.PI / 4; for (let k = 0; k <= 8; k++) o.push([33.5, a - hb + 2 * hb * k / 8]); o.push([37.5, a + hb], [40, a + .24], [51, a + .18], [51, a + .32], [51, a + .5], [51, m - .08], [34.5, m - .1], [34.5, m + .1], [51, m + .08], [51, a + Math.PI / 2 - .5], [51, a + Math.PI / 2 - .32], [51, a + Math.PI / 2 - .18], [40, a + Math.PI / 2 - .24], [37.5, a + Math.PI / 2 - hb]); } return o; })()), front: () => leads(2, () => "cul"),
      live(s) {
        const o = [], N = 24, ia = Math.max(-1, Math.min(1, s.Ia / 160)), fl = Math.min(1, s.flux), th = s.th, sg = (a) => Math.cos(2 * a) > 0 ? 1 : -1;
        o.push(gapRing(X, 31.4, 33.5, (a) => { let d = ((a + Math.PI / 4) % (Math.PI / 2) + Math.PI / 2) % (Math.PI / 2) - Math.PI / 4; return Math.abs(d) < 30 * D2R ? fl * -sg(a) * (1 - ia * d * .7) : 0; }));
        const g = []; for (let i = 0; i < N; i++) { const c = i / N * TAU, w = TAU / N; g.push([31, c - w * .5], [31, c - w * .22], [23, c - w * .2], [23, c + w * .2], [31, c + w * .22]); }
        o.push(ext(rot(g, th), -4, X + 3, { tone: "hi", mat: "lam" }));
        for (let i = 0; i < N; i++) { const a = th + i / N * TAU, w = TAU / N, q = [...arcPts(29.8, a - w * .2, a + w * .2, 1), ...arcPts(23.6, a + w * .18, a - w * .18, 1)].map(([u, v]) => at(X + 3, u, v)), cur = Math.abs(Math.sin(2 * a + Math.PI / 2)) < .13 ? 0 : -sg(a) * ia; o.push(`<path class="cubase" d="${path(q)}"/><path class="ph0" style="opacity:${Math.abs(cur).toFixed(2)}" d="${path(q)}"/>`, mark(X + 3, pol(26.8, a), cur, 1.9), line(path([at(X + 3, ...pol(23.2, a)), at(X + 5, ...pol(15.6, a + .1))], false), "cu-edge", 1.4)); }
        o.push(sorted([0, 1, 2, 3].map((i) => coil(i * Math.PI / 2, 40.5, 49.5, 14, X, "ph2", fl * (i % 2 ? 1 : -1) * .8, 5)).concat([0, 1, 2, 3].map((i) => coil(i * Math.PI / 2 + Math.PI / 4, 40, 49, 5.8, X, "ph0", ia * (i % 2 ? 1 : -1), 5, 5)))));
        o.push(ext(circ(16.5, 48), X + 3, X + 17, { mat: "cu", tone: "cu-edge", inner: line(Array.from({ length: N }, (_, i) => path([at(X + 17, ...pol(9.5, th + (i + .5) / N * TAU)), at(X + 17, ...pol(16.5, th + (i + .5) / N * TAU))], false)).join(""), "cu-edge", 1.1) }));
        o.push(sorted([0, 1, 2, 3].map((i) => { const a = i * Math.PI / 2 + Math.PI / 4, c = local(a, 20, 0); return { depth: c[1] * cam.sinE - c[0] * cam.sinA, svg: ext([[16.8, -3.4], [16.8, 3.4], [24, 3.4], [24, -3.4]].map(([r, t]) => local(a, r, t)), X + 6, X + 16, { mat: "dark", tone: "hi" }) + ext([[23, -4.6], [23, 4.6], [28.5, 4.6], [28.5, -4.6]].map(([r, t]) => local(a, r, t)), X + 5, X + 17, { mat: "brass" }) }; })));
        o.push(`<path class="iso-top m steel" d="${face(X + 17, circ(9.5, 32))}"/>`, circle(X + 17, 9.5, "mid"), shaft(X + 17, X + 34, th, 6.5)); return o.join("");
      } },
    wind: { names: ["SPEED", "KW1"], still(s) { const S = 6 * s.p * s.q, d = S > 48 ? 9 : 11, sl = M.slotPhases(s.q, s.p); return back(["RPM", "KW1"]) + lam(X, slotOutline(S, 31, d)) + endTurns(S, 31, d, sl, s.y, X); }, front: () => leads(),
      live(s) {
        const S = 6 * s.p * s.q, d = S > 48 ? 9 : 11, sl = s.sl, o = [slotWinding(S, 31, d, sl, s.y, X, s.cur)];
        o.push(gapRing(X, 26, 30.6, (a) => s.B(a), S > 72 ? 96 : 72));
        // a permanent-magnet needle follows the field
        const n = []; for (let i = 0; i < 2 * s.p; i++) { const a = s.axis + i * Math.PI / s.p; n.push([22, a], [9, a + Math.PI / (2 * s.p)]); }
        o.push(ext(rot(n, 0), -3, X + 2, { mat: "lit", tone: "lit" }));
        for (let i = 0; i < 2 * s.p; i++) o.push(`<path class="${i % 2 ? "fs" : "fn"}" d="${face(X + 2, circ(2.4, 14, ...pol(16, s.axis + i * Math.PI / s.p)))}"/>`);
        o.push(shaft(X + 2, X + 10, s.axis, 4.5)); for (let i = 0; i < s.p; i++) o.push(bead(X, s.axis + i * TAU / s.p)); return o.join("");
      } },
    im: { names: ["SPEED", "TORQUE"], still: () => back(["SPEED", "TORQUE"]) + lam(X, slotOutline(24, 33, 11)) + endTurns(24, 33, 11, M.slotPhases(2, 2), 5, X), front: () => leads(),
      live(s) {
        const o = [slotWinding(24, 33, 11, s.sl, 5, X, s.cur)], N = 20, th = s.th;
        o.push(gapRing(X, 30.6, 33, (a) => .95 * Math.cos(2 * (a - s.axis))));
        o.push(ext(circ(30.2, 60), -4, X + 3, { tone: "hi", mat: "lam" }));
        for (let i = 0; i < N; i++) { const a = th + i / N * TAU, cur = Math.max(-1, Math.min(1, s.bar * Math.cos(2 * (a - s.axis)))), q = face(X + 3, [[27.6, -2.1], [28.4, 0], [27.6, 2.1], [20.6, 1.5], [20.6, -1.5]].map(([r, t]) => local(a, r, t))); o.push(`<path class="alu" d="${q}"/><path class="hot" style="opacity:${Math.abs(cur).toFixed(2)}" d="${q}"/>`, line(q, "mid"), mark(X + 3, pol(24.6, a), cur, 1.7)); }
        o.push(circle(X + 3, 18.6, "lo"), ext([[18, -1.6], [18, 1.6], [9, 1.6], [9, -1.6]].map(([r, t]) => local(th, r, t)), X + 3, X + 4.5, { mat: "lit", tone: "lit" }), shaft(X + 3, X + 26, th)); for (let i = 0; i < 2; i++) o.push(bead(X, s.axis + i * Math.PI)); return o.join("");
      } },
    sync: { names: ["POWER", "CURRENT"], still: () => back(["POWER", "CURRENT"]) + lam(X, slotOutline(24, 33, 11)) + endTurns(24, 33, 11, M.slotPhases(4, 1), 10, X), front: () => leads(),
      live(s) {
        const o = [slotWinding(24, 33, 11, s.sl, 10, X, s.cur)], th = s.th, fi = s.If;
        o.push(gapRing(X, 30.4, 33, (a) => Math.min(1, .25 + fi) * Math.cos(a - th)));
        if (s.salient) { o.push(ext(rot(poleOutline(2, 30, 13, 50 * D2R, 10, -7), th), -4, X + 3, { tone: "hi", mat: "lam" }), sorted([0, 1].map((i) => coil(th + i * Math.PI, 14, 21, 15, X + 3, "ph2", fi * (i ? -1 : 1), 4, 4)))); for (const h of [0, Math.PI]) for (let i = -3; i <= 3; i++) o.push(`<path class="cubase" d="${face(X + 3, circ(1.3, 10, ...pol(27.6, th + h + i * .22)))}"/>`); }
        else { const g = []; for (let i = 0; i < 24; i++) { const c = (i + .5) / 24 * TAU, w = TAU / 24, sl = Math.abs(Math.sin(c)) > .56; g.push([30, c - w * .5], [30, c - w * .25]); if (sl) g.push([20.5, c - w * .3], [20.5, c + w * .3]); g.push([30, c + w * .25]); }
          o.push(ext(rot(g, th), -4, X + 3, { tone: "hi", mat: "lam" }));
          for (let i = 0; i < 24; i++) { const c = (i + .5) / 24 * TAU; if (Math.abs(Math.sin(c)) <= .56) continue; const a = th + c, w = TAU / 24, q = path([...arcPts(28.6, a - w * .23, a + w * .23, 1), ...arcPts(21.2, a + w * .27, a - w * .27, 1)].map(([u, v]) => at(X + 3, u, v))), cur = fi * Math.sign(Math.sin(c)); o.push(`<path class="cubase" d="${q}"/><path class="ph2" style="opacity:${Math.abs(cur).toFixed(2)}" d="${q}"/>`, mark(X + 3, pol(25, a), cur, 1.8)); } }
        const n = local(th, s.salient ? 24 : 16, 0), q = local(th + Math.PI, s.salient ? 24 : 16, 0); o.push(label(X + 3, n[0], n[1] - 2.4, "N", 7, "npole"), label(X + 3, q[0], q[1] - 2.4, "S", 7, "spole"));
        // the lit bead marks the terminal-voltage axis; the notch arrow marks the rotor: the gap between them is delta
        o.push(shaft(X + 3, X + 26, th), bead(X, s.axis), ext([[FR - 9, -2.6], [FR - 9, 2.6], [FR - 1, 0]].map(([r, t]) => local(th, r, t)), X, X + 3, { mat: "hotm", tone: "hi" })); return o.join("");
      } },
    bldc: { names: ["SPEED", "CURRENT"], still: () => back(["SPEED", "CURRENT"]) + lam(X, poleOutline(6, 32, 50, 25 * D2R, 7.6, 4)), front: () => leads(),
      live(s) {
        const o = [], th = s.th;
        o.push(ext(circ(26, 48), -4, X + 3, { mat: "lam", tone: "hi" }));
        for (let i = 0; i < 4; i++) { const a = th + i * Math.PI / 2, h = 41 * D2R; o.push(ext([...arcPts(30.6, a - h, a + h, 12), ...arcPts(24, a + h, a - h, 12)], -4, X + 4, { mat: i % 2 ? "magS" : "magN", tone: "hi" })); const q = pol(27.2, a); o.push(label(X + 4, q[0], q[1] - 2.2, i % 2 ? "S" : "N", 6, "onmag")); }
        o.push(sorted(Array.from({ length: 6 }, (_, i) => coil(i * Math.PI / 3, 37.5, 48.8, 13, X, "ph" + (i % 3), s.cur[i % 3] * .95, 6))));
        for (let k = 0; k < 3; k++) { const [u, v] = pol(34, (k * 60 + 30) * D2R); o.push(ext([[-2.4, -2], [2.4, -2], [2.4, 2], [-2.4, 2]].map(([a, b]) => [u + a, v + b]), X, X + 3, { mat: s.hall[k] ? "lit" : "dark", tone: "hi" })); }
        o.push(circle(X + 3, 17, "lo"), shaft(X + 3, X + 26, th, 6.5)); return o.join("");
      } },
  };
  function mount(svg) {
    let kind = "", key = ""; svg.innerHTML = '<g></g><g></g><g></g>'; const [a, b, c] = svg.children;
    return { draw(name, s, m1, m2, lamps) { const k = name + (name === "wind" ? [s.p, s.q, s.y] : ""), m = machines[name]; if (k !== key) { a.innerHTML = m.still(s); c.innerHTML = m.front(s); key = k; kind = name; } b.innerHTML = m.live(s) + cabinetLive(m1, m2, lamps); } };
  }
  return { mount, W: 760, H: 520 };
})();
