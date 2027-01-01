// The filter bench: signal generator, supply and scope behind a trainer board.
// Board coordinates are (u, v) in bench units; every part sits on the net it belongs to.
export function makeBench(k, G) {
  const W = 720, HT = 470, Z = 12;
  const BASE = { x: -146, y: -84, w: 292, d: 192, r: 8 };
  const BRD = { x: -114, y: -4, w: 228, d: 100, r: 4 };
  const GEN = { x: -134, y: -74, w: 74, d: 44, r: 4, h: 42 };
  const SUP = { x: -46, y: -74, w: 54, d: 40, r: 4, h: 30 };
  const SCO = { x: 24, y: -76, w: 112, d: 46, r: 4, h: 78 };
  const P = k.fitProjection([...k.boxCorners(BASE, -14, 0), [SCO.x, SCO.y, SCO.h + 6], [SCO.x + SCO.w, SCO.y, SCO.h + 6], [GEN.x, GEN.y, GEN.h + 6], [GEN.x + GEN.w, GEN.y, GEN.h + 6]], W, HT, { pad: 16, azimuth: 63, elevation: 41 });
  const S = k.solidSvg, L = k.lineSvg, D = k.dotsSvg, at = (p) => k.iso(p, P);
  const w3 = (u, v, z = Z) => [BRD.x + u, BRD.y + v, z];
  const f1 = (n) => n.toFixed(1);
  const poly = (pts) => pts.map((p, i) => { const [x, y] = at(p); return (i ? "L" : "M") + f1(x) + " " + f1(y); }).join("");
  const byDepth = (a) => [...a].sort((p, q) => k.depthOf([p[0], p[1], 0], P) - k.depthOf([q[0], q[1], 0], P));
  const tint = (cls, s) => `<g class="${cls}">${s}</g>`;
  const wallText = (x, y, z, t, size, tone = "hi", anchor = "middle") => k.faceTextSvg(k.sideMatrix([x, y], z, P, "left"), t, { size, tone, anchor });
  const topText = (u, v, t, size = 6.4, anchor = "middle", z = Z) => k.faceTextSvg(k.topMatrix([BRD.x + u, BRD.y + v], z, P, "x"), t, { size, tone: "hi", anchor });
  const turned = (prof, o, a, st) => S(G.solidOf(prof, G.frameAlong(o, a), P, { smooth: false }), st);
  const cable = (pts, cls = "") => {
    const [a, b, c, d] = pts, out = [];
    for (let i = 0; i <= 26; i++) { const t = i / 26, m = 1 - t; out.push([0, 1, 2].map((j) => m * m * m * a[j] + 3 * m * m * t * b[j] + 3 * m * t * t * c[j] + t * t * t * d[j])); }
    const p = poly(out); return `<path class="cbl-e ${cls}" d="${p}"/><path class="cbl ${cls}" d="${p}"/>`;
  };
  // wall rectangle on a front (+y) face
  const wall = (x0, x1, z0, z1, y, r = 2) => {
    const pts = []; for (const [cx, cz, a0] of [[x1 - r, z1 - r, 0], [x0 + r, z1 - r, 90], [x0 + r, z0 + r, 180], [x1 - r, z0 + r, 270]]) for (let i = 0; i <= 5; i++) { const a = (a0 + i * 18) * Math.PI / 180; pts.push([cx + r * Math.cos(a), y, cz + r * Math.sin(a)]); }
    return poly(pts) + "Z";
  };
  const wallKnob = (x, y, z, r, ang) => {
    const F = G.frameOf([x, y, z], [0, 1, 0], [1, 0, 0], [0, 0, 1]);
    return S(G.solidOf([[0, r + 1.2], [1, r + 1.2], [1, r], [6, r - .5]], F, P, { smooth: false }), { tone: "mid" })
      + L(G.ribsOf(F, 1, 6, r, 22, P, { r1: r - .5 }), { tone: "lo" })
      + L(poly([[x, y + 6, z], [x + Math.sin(ang) * (r - .5), y + 6, z + Math.cos(ang) * (r - .5)]]), { tone: "hi" });
  };
  const bnc = (x, y, z) => turned([[0, 4], [1.4, 4], [1.4, 2.8], [6, 2.8], [6, 3.4], [8, 3.4]], [x, y, z], [0, 1, 0], { tone: "mid" });
  const box = (B, foot = 3) => {
    let s = `<path class="iso-halo" d="${k.haloOf(B, 0, 6, P)}"/>`;
    for (const [x, y] of byDepth(k.corners(B, 7))) s += S(k.cylinder(x, y, 3.4, 0, foot, P, 20), { tone: "lo" });
    s += S(k.slabOf(B, foot, B.h - foot, P, 6, 1), { tone: "mid", inner: L(k.sideSeam(B, foot + 4, P, 6), { tone: "faint" }) });
    const sl = []; for (let i = 0; i < 7; i++) sl.push(k.planOutline({ x: B.x + B.w / 2 - 17 + i * 5, y: B.y + 9, w: 2, d: B.d - 20, r: 1 }, B.h, P, 3));
    s += L(sl.join(""), { tone: "lo" });
    return s + D(k.corners(B, 5).map(([x, y]) => at([x, y, B.h])), { size: .6 });
  };
  const SCR = { x0: SCO.x + 7, x1: SCO.x + 81, z0: 22, z1: 71, y: SCO.y + SCO.d };

  function rear() {
    let s = `<path class="iso-halo" d="${k.haloOf(BASE, -14, 12, P)}"/>`;
    for (const [x, y] of byDepth(k.corners(BASE, 20))) s += S(k.cylinder(x, y, 8, -16, 5, P, 28), { tone: "lo" });
    s += tint("bench-base", S(k.slabOf(BASE, -11, 11, P, 8, 1.4), { tone: "mid", inner: L(k.sideSeam(BASE, -6, P, 8), { tone: "faint" }) }) + L(k.planOutline(k.insetPlan(BASE, 5), 0, P), { tone: "lo" }));
    s += L(k.corners(BASE, 11).map(([x, y]) => k.ring(x, y, 2.4, 0, P, 16)).join(""), { tone: "lo" }) + D(k.corners(BASE, 11).map(([x, y]) => at([x, y, 0])), { size: .7 });
    const y = GEN.y + GEN.d;
    s += box(GEN);
    s += `<path class="glass" d="${wall(GEN.x + 6, GEN.x + 50, 22, 37, y)}"/><g data-r="fin">${wallText(GEN.x + 28, y, 26.6, "", 8, "hi")}</g>`;
    s += `<g data-r="tune"></g>` + bnc(GEN.x + 14, y, 12);
    const ys = SUP.y + SUP.d;
    s += box(SUP) + wallText(SUP.x + 27, ys, 20, "±15 V", 7.4, "hi");
    for (const x of [14, 27, 40]) s += turned([[0, 3], [2, 3], [2, 2.2], [5, 2.2]], [SUP.x + x, ys, 11], [0, 1, 0], { tone: "mid" });
    s += box(SCO);
    s += L(wall(SCR.x0 - 3, SCR.x1 + 3, SCR.z0 - 3, SCR.z1 + 3, SCR.y, 4), { tone: "mid" }) + `<path class="glass" d="${wall(SCR.x0, SCR.x1, SCR.z0, SCR.z1, SCR.y, 3)}"/><g data-r="screen"></g>`;
    s += wallKnob(SCO.x + 97, SCR.y, 60, 6, .6) + wallKnob(SCO.x + 97, SCR.y, 42, 6, -.8) + wallKnob(SCO.x + 97, SCR.y, 25, 4.4, .2) + bnc(SCO.x + 20, SCR.y, 11) + bnc(SCO.x + 44, SCR.y, 11);
    s += D([60, 68, 76].map((x) => at([SCO.x + x, SCR.y, 11])), { size: 1.4 });
    return s;
  }

  const BAND = ["#1b1b1b", "#7a4a1f", "#d23b2f", "#e8792b", "#f0cf3a", "#3c9a4b", "#2d66c4", "#8450b5", "#8b8b8b", "#f7f7f7"];
  function bands(ohm) {
    if (!(ohm > 0)) return null;
    let e = Math.floor(Math.log10(ohm)) - 1, d = Math.round(ohm / 10 ** e); if (d > 99) { d = 10; e++; }
    return [BAND[Math.floor(d / 10)], BAND[d % 10], e >= 0 ? BAND[Math.min(9, e)] : e === -1 ? "#c9a227" : "#bdbdbd", "#c9a227"];
  }
  const pad = (u, v) => S(k.cylinder(...w3(u, v).slice(0, 2), 2.1, Z, .5, P, 16), { tone: "mid", flat: false });
  function resistor(a, b, ohm, lit) {
    const horiz = a[1] === b[1], ax = horiz ? [1, 0, 0] : [0, 1, 0], len = horiz ? b[0] - a[0] : b[1] - a[1], zc = Z + 4.6, o = w3(a[0], a[1], zc);
    const p = (t, z = zc) => [o[0] + ax[0] * t, o[1] + ax[1] * t, z], s0 = (len - 19) / 2;
    const lead = `<path class="lead" d="${poly([p(1, Z), p(1), p(s0 + 1)])}${poly([p(len - s0 - 1), p(len - 1), p(len - 1, Z)])}"/>`;
    const body = turned([[0, 2.4], [.6, 3.4], [5, 3.4], [5.8, 2.9], [13.2, 2.9], [14, 3.4], [18.4, 3.4], [19, 2.4]], p(s0), ax, { tone: "mid", crease: "none", lit });
    const c = bands(ohm), at0 = [2, 6.8, 9.4, 15.2];
    const bs = c ? at0.map((t, i) => `<g style="--anatomy-paper:${c[i]};--anatomy-top:${c[i]};--anatomy-shade-0:${c[i]};--anatomy-shade-1:${c[i]};--anatomy-shade-2:${c[i]};--anatomy-shade-3:${c[i]}">` + turned([[t, i === 0 || i === 3 ? 3.5 : 3], [t + 1.6, i === 0 || i === 3 ? 3.5 : 3]], p(s0), ax, { tone: "faint", crease: "none" }) + "</g>").join("") : "";
    return pad(...a) + pad(...b) + lead + tint("res", body) + bs;
  }
  const capSize = (F) => Math.max(5, Math.min(19, 5 + 2.6 * Math.log10(F / 1e-10)));
  function capacitor(a, b, F, lit) {
    const horiz = a[1] === b[1], s = capSize(F), t = s * .42 + 2, cu = (a[0] + b[0]) / 2, cv = (a[1] + b[1]) / 2, l = s + 4;
    const plan = horiz ? { x: BRD.x + cu - l / 2, y: BRD.y + cv - t / 2, w: l, d: t, r: 1.4 } : { x: BRD.x + cu - t / 2, y: BRD.y + cv - l / 2, w: t, d: l, r: 1.4 };
    const e = horiz ? [[cu - l / 2 + 1, cv], [cu + l / 2 - 1, cv]] : [[cu, cv - l / 2 + 1], [cu, cv + l / 2 - 1]];
    return pad(...a) + pad(...b) + `<path class="lead" d="${poly([w3(...a, Z + .5), w3(...e[0], Z + 1)])}${poly([w3(...e[1], Z + 1), w3(...b, Z + .5)])}"/>`
      + tint("cap", S(k.slabOf(plan, Z + .8, s * .8 + 2, P, 4, .7), { tone: "mid", lit, inner: L(k.sideSeam(plan, Z + 2.4, P, 4), { tone: "faint" }) }) + L(k.planOutline(k.insetPlan(plan, 1.3), Z + s * .8 + 2.8, P, 4), { tone: "lo" }));
  }
  function link(a, b) { return pad(...a) + pad(...b) + `<path class="lead" d="${poly([w3(...a), w3(a[0], a[1], Z + 3), w3(b[0], b[1], Z + 3), w3(...b)])}"/>`; }
  // op-amp or OTA carrier. minusTop: inverting pin on the far row. flip: output faces left.
  function amp(u, v, name, { minusTop = true, flip = false, bias = null, lit } = {}) {
    const pl = { x: BRD.x + u, y: BRD.y + v, w: 24, d: 20, r: 1.6 }, chip = { x: pl.x + 6, y: pl.y + 5, w: 12, d: 10, r: .8 };
    let s = tint("carrier", S(k.slabOf(pl, Z + .6, 2.6, P, 4, .4), { tone: "mid" }));
    const z = Z + 3.2, inU = flip ? u + 21.5 : u + 2.5, outU = flip ? u + 2.5 : u + 21.5;
    s += D([at(w3(inU, v + 4, z)), at(w3(inU, v + 16, z)), at(w3(outU, v + 10, z))], { size: 1, tone: "hi" });
    for (const [vv, sg] of [[4, minusTop ? "−" : "+"], [16, minusTop ? "+" : "−"]]) s += topText(flip ? inU - 4 : inU + 4, v + vv + 1.8, sg, 5.4, "middle", z);
    for (let i = 0; i < 4; i++) for (const yy of [chip.y - 1.6, chip.y + chip.d]) s += S(k.slabOf({ x: chip.x + 1 + i * 2.8, y: yy, w: 1.4, d: 1.6, r: .2 }, z, 2.2, P, 2), { tone: "lo", crease: "none" });
    s += tint("chip", S(k.slabOf(chip, z + 1, 4, P, 3, .4), { tone: "mid", lit }) + D([at([chip.x + 2, chip.y + chip.d - 2, z + 5])], { size: .9, tone: "hi" }));
    if (bias !== null) {
      const cx = chip.x + 6, cy = chip.y + 5, zt = z + 5;
      s += S(k.cylinder(cx, cy, 4.4, zt, 4, P, 28), { tone: "mid", lit }) + L(k.knurl(cx, cy, 4.4, zt, zt + 4, 24, P), { tone: "lo" }) + L(k.lineOnTop([cx, cy], [cx + 4 * Math.cos(bias), cy + 4 * Math.sin(bias)], zt + 4, P), { tone: "hi", free: true });
    }
    return s + (bias !== null ? tint("silk", flip ? topText(u - 2, v + 23, name, 6.6, "end") : topText(u + 12, v + 28, name, 6.6)) : tint("silk", k.faceTextSvg(k.topMatrix([chip.x + 7, chip.y + 7], z + 5, P, "x"), name, { size: 5, tone: "hi", anchor: "middle" })));
  }
  const via = (u, v) => L(k.ring(BRD.x + u, BRD.y + v, 2.4, Z, P, 16), { tone: "hi", className: "copper" }) + D([at(w3(u, v))], { size: 1.3, tone: "hi" });
  const post = (u, v, r = 3.6, h = 8, lit) => S(k.cylinder(BRD.x + u, BRD.y + v, r + .8, Z, 1.4, P, 20), { tone: "mid" }) + S(k.cylinder(BRD.x + u, BRD.y + v, r, Z + 1.4, h, P, 20), { tone: "mid", lit }) + L(k.knurl(BRD.x + u, BRD.y + v, r, Z + 1.4, Z + 1.4 + h, 16, P), { tone: "lo" });
  const pin = (u, v) => S(k.cylinder(BRD.x + u, BRD.y + v, 1.2, Z, 6, P, 12), { tone: "mid" }) + topText(u + 4, v + 8, "", 4);

  // Boards: nets as polylines, slots for parts, amplifiers, grounds, test points.
  const BOARDS = {
    sk: { jack: [10, 34], probe: { out: [196, 40] },
      nets: [[[10, 34], [26, 34]], [[54, 34], [72, 34]], [[62, 34], [62, 14], [106, 14]], [[100, 34], [150, 34]], [[112, 34], [112, 46]], [[138, 14], [196, 14], [196, 64], [182, 64]], [[174, 40], [196, 40]], [[150, 46], [140, 46], [140, 68]], [[140, 64], [152, 64]], [[112, 74], [112, 82]]],
      gnd: [[112, 83], [140, 95]], slots: { s1: [[26, 34], [54, 34]], s3: [[72, 34], [100, 34]], s2: [[106, 14], [138, 14]], s4: [[112, 46], [112, 74]], rb: [[152, 64], [182, 64]], ra: [[140, 68], [140, 92]] },
      amps: [[150, 30, "A1", { minusTop: false }]],
      lab: { s1: [40, 46], s3: [86, 46], s2: [122, 28], s4: [101, 66, "end"], rb: [167, 77], ra: [149, 91, "start"] } },
    khn: { jack: [10, 66], probe: { HP: [92, 30], BP: [152, 30], LP: [214, 44] },
      nets: [[[10, 66], [20, 66]], [[48, 66], [62, 66]], [[54, 66], [54, 50], [60, 50]], [[90, 66], [152, 66], [152, 24]], [[84, 44], [94, 44]], [[92, 44], [92, 24], [86, 24]], [[60, 38], [48, 38], [48, 8], [58, 8]], [[48, 24], [58, 24]], [[86, 8], [214, 8], [214, 44], [202, 44]], [[116, 44], [120, 38]], [[116, 44], [116, 24], [120, 24]], [[144, 44], [156, 44]], [[144, 24], [152, 24]], [[178, 44], [180, 38]], [[178, 44], [178, 24], [180, 24]], [[204, 24], [214, 24]], [[120, 50], [114, 54]], [[180, 50], [174, 56]]],
      gnd: [[114, 55], [174, 57]], slots: { R3: [[20, 66], [48, 66]], R4: [[62, 66], [90, 66]], R6: [[58, 24], [86, 24]], R5: [[58, 8], [86, 8]], R1: [[94, 44], [116, 44]], C1: [[120, 24], [144, 24]], R2: [[156, 44], [178, 44]], C2: [[180, 24], [204, 24]] },
      amps: [[60, 34, "A1", {}], [120, 34, "A2", {}], [180, 34, "A3", {}]],
      lab: { R3: [34, 78], R4: [76, 78], R6: [44, 27, "end"], R5: [44, 13, "end"], R1: [98, 57], C1: [132, 25], R2: [159, 57], C2: [192, 25] } },
    ota: { jack: [10, 50], probe: { out: [198, 50] },
      nets: [[[10, 50], [22, 50]], [[46, 50], [92, 50]], [[92, 50], [92, 46]], [[60, 50], [60, 20], [92, 20]], [[116, 52], [156, 52], [156, 46]], [[132, 52], [132, 14], [116, 14]], [[180, 52], [198, 52], [198, 58]], [[190, 52], [190, 76], [132, 76], [132, 52]], [[116, 26], [122, 30]], [[92, 58], [84, 64]], [[156, 58], [148, 64]], [[198, 82], [198, 86]]],
      gnd: [[122, 31], [84, 65], [148, 65], [198, 86]], slots: { C1: [[22, 50], [46, 50]], C2: [[198, 60], [198, 80]] },
      amps: [[92, 10, "gm1", { flip: true }], [92, 42, "gm2", { minusTop: false }], [156, 42, "gm3", {}]],
      lab: { C1: [34, 66], C2: [208, 88, "end"] } },
    tt: { jack: [10, 38], probe: { out: [94, 34] },
      nets: [[[10, 38], [20, 38]], [[46, 38], [60, 38]], [[54, 38], [54, 8], [58, 8]], [[54, 24], [60, 24]], [[84, 24], [92, 24]], [[84, 44], [94, 44]], [[92, 44], [92, 8], [86, 8]], [[116, 44], [120, 38]], [[116, 44], [116, 24], [120, 24]], [[144, 44], [156, 44]], [[144, 24], [152, 24], [152, 44]], [[178, 44], [180, 38]], [[178, 44], [178, 24], [180, 24]], [[208, 24], [214, 24], [214, 72], [150, 72]], [[204, 44], [214, 44]], [[122, 72], [50, 72], [50, 38]], [[60, 50], [58, 58]], [[120, 50], [114, 56]], [[180, 50], [174, 56]]],
      gnd: [[58, 59], [114, 57], [174, 57]], slots: { R4: [[20, 38], [46, 38]], C1: [[60, 24], [84, 24]], R1: [[58, 8], [86, 8]], R2: [[94, 44], [116, 44]], C2: [[120, 24], [144, 24]], r1: [[156, 44], [178, 44]], r2: [[180, 24], [208, 24]], R3: [[122, 72], [150, 72]] },
      amps: [[60, 34, "A1", {}], [120, 34, "A2", {}], [180, 34, "A3", {}]],
      lab: { R4: [42, 52], C1: [46, 27, "end"], R1: [48, 13, "end"], R2: [98, 57], C2: [132, 25], r1: [160, 57], r2: [194, 25], R3: [136, 86] } },
  };
  // The three-amplifier boards get more room between the capacitor row and the amplifier row.
  const down = (q) => [q[0], q[1] <= 24 ? q[1] * .83 : q[1] + 8, ...q.slice(2)];
  for (const n of ["khn", "tt"]) { const b = BOARDS[n];
    b.jack = down(b.jack); b.nets = b.nets.map((t) => t.map(down)); b.gnd = b.gnd.map(down); b.amps = b.amps.map(down);
    for (const o of [b.probe, b.lab]) for (const key in o) o[key] = down(o[key]);
    for (const key in b.slots) b.slots[key] = b.slots[key].map(down); }
  // spec: { board, parts: {slot: {kind, value, label, changed}}, tap, over, ampChanged, bias: {name: angle} }
  function board(spec) {
    const B = BOARDS[spec.board], pl = BRD;
    let s = `<path class="iso-halo" d="${k.haloOf(pl, 0, 4, P)}"/>`;
    for (const [x, y] of byDepth(k.corners(pl, 6))) s += S(k.cylinder(x, y, 3, 0, Z - 2, P, 18), { tone: "mid" });
    s += tint("pcb", S(k.slabOf(pl, Z - 2, 2, P, 5, .4), { tone: "mid" }) + L(k.planOutline(k.insetPlan(pl, 2.4), Z, P, 5), { tone: "lo" }));
    let c = "";
    for (const n of B.nets) c += poly(n.map((q) => w3(...q)));
    s += `<path class="copper" d="${c}"/>` + B.gnd.filter((g) => g[0] !== 140 || spec.parts.ra).map((g) => via(...g)).join("");
    s += L(k.corners(pl, 6).map(([x, y]) => k.ring(x, y, 2.2, Z, P, 14)).join(""), { tone: "hi", className: "silk" }) + D(k.corners(pl, 6).map(([x, y]) => at([x, y, Z])), { size: 1, tone: "hi" });
    let labels = "";
    for (const [slot, p] of Object.entries(spec.parts)) { const l = B.lab[slot]; if (l && p.label) labels += tint(p.changed ? "silk changed" : "silk", topText(l[0], l[1], p.label, 6.6, l[2])); }
    s += tint("silk", topText(B.jack[0], B.jack[1] + 14, "IN", 6));
    const items = [];
    for (const [slot, p] of Object.entries(spec.parts)) {
      const [a, b] = B.slots[slot], d = w3((a[0] + b[0]) / 2, (a[1] + b[1]) / 2);
      items.push([k.depthOf(d, P), p.kind === "none" ? pad(...a) + pad(...b) : p.kind === "link" ? link(a, b) : (p.kind === "R" ? resistor : capacitor)(a, b, p.value, p.changed)]);
    }
    for (const [u, v, n, o] of B.amps) items.push([k.depthOf(w3(u + 12, v + 10), P), (amp(u, v, spec.ampNames?.[n] ?? n, { ...o, lit: spec.ampChanged?.includes(n), bias: spec.bias ? spec.bias[n] : null }))]);
    items.push([k.depthOf(w3(...B.jack), P), post(...B.jack)]);
    for (const q of Object.values(B.probe)) items.push([k.depthOf(w3(...q), P), pin(...q)]);
    const lamp = [218, 90];
    items.push([k.depthOf(w3(...lamp), P), tint(spec.over ? "lamp on" : "lamp", S(k.cylinder(BRD.x + lamp[0], BRD.y + lamp[1], 3, Z, 4, P, 20), { tone: "mid" }) + S(k.cylinder(BRD.x + lamp[0], BRD.y + lamp[1], 2.4, Z + 4, 2, P, 20), { tone: "mid" }))]);
    items.sort((a, b) => a[0] - b[0]);
    s += items.map((i) => i[1]).join("") + labels;
    // supply lead, input lead, probe
    const hy = BRD.y + 3;
    for (const [i, x] of [14, 27, 40].entries()) s += cable([[SUP.x + x, SUP.y + SUP.d + 5, 11], [SUP.x + x, SUP.y + SUP.d + 16, 8], [-22 + i * 4, hy - 8, 24], [-22 + i * 4, hy, Z + 3]]);
    s += S(k.slabOf({ x: -25, y: hy - 2, w: 14, d: 5, r: .8 }, Z, 5, P, 3), { tone: "mid" });
    const j = w3(...B.jack, Z + 9.4);
    s += cable([[GEN.x + 14, GEN.y + GEN.d + 8, 12], [GEN.x + 14, GEN.y + GEN.d + 26, 10], [j[0], j[1] - 6, 40], j], "in");
    const t = w3(...B.probe[spec.tap] , Z + 5), dir = [.12, -.34, .93];
    const F = G.frameAlong(t, dir), tail = [0, 1, 2].map((i) => t[i] + F.a[i] * 30);
    s += cable([[SCO.x + 20, SCR.y + 8, 11], [SCO.x + 20, SCR.y + 22, 6], [tail[0], tail[1] - 8, tail[2] + 14], tail], "out");
    s += tint("probe", S(G.solidOf([[0, .5], [5, 1], [5, 2.4], [8, 2.4], [8, 2], [24, 2.4], [24, 1.6], [30, 1.1]], F, P, { smooth: false }), { tone: "hi" }) + L(G.ribsOf(F, 10, 22, 2.2, 14, P, { seams: true }), { tone: "lo" }));
    return s;
  }
  // moving scope traces, in the plane of the screen
  const M = k.sideMatrix([SCR.x0, SCR.y], SCR.z0, P, "left"), SW = SCR.x1 - SCR.x0, SH = SCR.z1 - SCR.z0;
  const screen = (id) => {
    let g = ""; for (let i = 1; i < 8; i++) g += `M${f1(SW * i / 8)} 0V${-SH}`; for (let i = 1; i < 6; i++) g += `M0 ${f1(-SH * i / 6)}H${SW}`;
    return `<defs><clipPath id="${id}"><rect x="0" y="${-SH}" width="${SW}" height="${SH}" rx="3"/></clipPath></defs><g transform="${M}" clip-path="url(#${id})"><path class="grat" d="${g}"/><path class="t-in" data-r="tin"/><path class="t-out" data-r="tout"/><text class="scr" x="3" y="${-SH + 7}" font-size="5.4" data-r="vdiv"></text></g>`;
  };
  return { W, HT, P, rear, board, screen, SW, SH, tune: (a) => wallKnob(GEN.x + 40, GEN.y + GEN.d, 12, 5, a), BOARDS };
}
