/* The converter board. World units: x runs input to output, y runs toward the viewer, z is up.
   Every part stands on its own footprint, so the painter's order can be proved from the footprints. */
const VW = 700, VH = 430;
const PCB = { x: 0, y: 0, w: 352, d: 156, r: 5 };
const BASE = { x: -14, y: -12, w: 380, d: 180, r: 9 };
const P = fitProjection([...boxCorners(BASE, -27, -16), [40, 20, 36], [100, 20, 26]], VW, VH, { pad: 16, azimuth: 63, elevation: 45 });
const S = (p, s) => solidSvg(p, s), L = (d, s) => lineSvg(d, s), at = (p) => iso(p, P);
const dots = (pts, s) => dotsSvg(pts.map(at), s);
/* text on a top face, and on the face that looks at the viewer (+y) */
const onTopText = (x, y, z, t, size, cls = "") => faceTextSvg(topMatrix([x, y], z, P, "x"), t, { size, tone: "hi", anchor: "middle" }).replace("iso-face-text", "iso-face-text " + cls);
const onFront = (x, y, z, t, size, cls = "") => {
  const [ox, oy] = at([x, y, z]), [ax, ay] = at([x + 1, y, z]), [ux, uy] = at([x, y, z - 1]);
  return `<text class="iso-face-text ${cls}" data-tone="hi" text-anchor="middle" font-size="${size}" transform="matrix(${(ax - ox).toFixed(4)} ${(ay - oy).toFixed(4)} ${(ux - ox).toFixed(4)} ${(uy - oy).toFixed(4)} ${ox.toFixed(1)} ${oy.toFixed(1)})">${t}</text>`;
};
const box = (x, y, w, d, z, h, tone = "mid", r = 1, bevel = 0.5, inner = "") => S(slabOf({ x, y, w, d, r }, z, h, P, 3, bevel), { tone, inner });

/* ---- parts ------------------------------------------------------------- */
function terminal(x, y, w, d, marks) {
  let s = box(x, y, w, d, 0, 11, "mid", 1.2, .6, L(sideSeam({ x, y, w, d, r: 1.2 }, 4, P, 3), { tone: "faint" }));
  const step = d / marks.length;
  marks.forEach((m, i) => {
    const cy = y + step * (i + .5), cx = x + w / 2;
    s += S(cylinder(cx, cy, 5, 11, 1.4, P, 24), { tone: "hi" }) + L(lineOnTop([cx - 5, cy], [cx + 5, cy], 12.4, P), { tone: "mid" });
    s += onFront(x + w / 2, y + d, 3, i === marks.length - 1 ? "" : "", 6);
  });
  for (let i = 1; i < marks.length; i++) s += L(lineOnTop([x, y + step * i], [x + w, y + step * i], 11, P), { tone: "faint" });
  return s;
}
function can(cx, cy, r, h, label) {
  return S(cylinder(cx, cy, r + .8, 0, 2, P, 32), { tone: "lo" })
    + S(cylinder(cx, cy, r, 2, h - 2, P, 40, .8), { tone: "mid", inner: L(sideArc(cx, cy, r, 5, P, 24) + sideArc(cx, cy, r, h - 3, P, 24), { tone: "faint" }) })
    + L(ring(cx, cy, r - 2, h, P, 36), { tone: "lo" })
    + L(lineOnTop([cx - r + 2, cy], [cx + r - 2, cy], h, P) + lineOnTop([cx, cy - r + 2], [cx, cy + r - 2], h, P), { tone: "faint" });
}
function sink(x, y, w, d, h) {
  /* a comb seen from the plain side: the fins show as slots across the top */
  let slots = "";
  for (let fx = x + 4; fx < x + w - 2; fx += 5) slots += lineOnTop([fx, y], [fx, y + d - 4], h, P);
  return box(x, y, w, d, 0, h, "mid", .6, .5) + L(slots + lineOnTop([x, y + d - 4], [x + w, y + d - 4], h, P), { tone: "lo" });
}
function fet(x, y, label, size = 8.4) {
  /* TO-247 package on its feet: three legs, a moulded body and a screw */
  let s = "";
  for (const lx of [3, 8, 13]) s += box(x + lx - .8, y + 1.4, 1.6, 1.2, 0, 4, "mid", .2, 0);
  s += box(x, y, 16, 4.6, 4, 20, "hi", .6, .5);
  return s + onFront(x + 8, y + 4.6, 9.5, label, size) + L(sideRing([x + 8, y + 4.6, 20.4], 1.7, "y", P, 18), { tone: "mid" });
}
const chip = (x, y, w, d, h, label, size) => box(x, y, w, d, 0, h, "hi", .8, .5) + (label ? onTopText(x + w / 2, y + d / 2 + size * .36, h, label, size) : "");
function wound(x, y, w, d, h, label, size, turns = 5) {
  /* E core with its winding: two core legs, a bobbin between them, a yoke on top */
  const seam = Array.from({ length: turns }, (_, i) => sideSeam({ x: x + 2, y: y + d * .24, w: w - 4 + 5, d: d * .52, r: 3 }, 3 + (h - 9) * (i + 1) / (turns + 1), P, 4)).join("");
  return box(x - 1, y - 1, w + 2, d + 2, 0, 2, "lo", 1, 0)
    + box(x, y, w, d * .22, 2, h - 8, "mid", .6, 0)
    + S(slabOf({ x: x + 2, y: y + d * .24, w: w - 4 + 5, d: d * .52, r: 3 }, 2, h - 8.4, P, 4), { tone: "hi", inner: L(seam, { tone: "lo" }) })
    + box(x, y + d * .78, w, d * .22, 2, h - 8, "mid", .6, 0)
    + box(x, y, w, d, h - 6, 6, "hi", .8, .7) + (label ? onTopText(x + w / 2, y + d / 2 + size * .36, h, label, size) : "");
}
function toroid(cx, cy, r, h, label, size) {
  const hole = r * .42; let wire = "";
  for (let i = 0; i < 22; i++) { const a = i / 22 * Math.PI * 2; wire += lineOnTop([cx + Math.cos(a) * hole, cy + Math.sin(a) * hole], [cx + Math.cos(a) * r, cy + Math.sin(a) * r], h, P); }
  return S(cylinder(cx, cy, r, 0, h, P, 44), { tone: "hi", inner: L(knurl(cx, cy, r, 0, h, 44, P, 0), { tone: "lo" }) })
    + L(wire, { tone: "lo" }) + `<path class="hole" d="${ring(cx, cy, hole, h, P, 28)}"/>`;
}
function axial(x, y, w, label) {
  const m = y + 2.5;
  return box(x, m - .5, 3, 1, 0, 2, "mid", .2, 0) + box(x + 3, y, w - 6, 5, 0, 5, "hi", 1.4, .4) + box(x + w - 3, m - .5, 3, 1, 0, 2, "mid", .2, 0)
    + L(lineOnTop([x + w - 6, y], [x + w - 6, y + 5], 5, P), { tone: "hi" });
}
const silk = (x, y, t, size = 7.4) => onTopText(x, y, 0, t, size, "silk");

/* ---- catalogue: id, footprint, how to draw it at a given size (1 = the book's value) --- */
const PARTS = {
  J1: { b: [4, 48, 20, 92], d: () => terminal(4, 48, 16, 44, ["+", "-"]) },
  Cin1: { b: [29, 18, 61, 50], d: () => can(45, 34, 14.5, 32) },
  Cin2: { b: [29, 96, 61, 128], d: () => can(45, 112, 14.5, 32) },
  HS1: { b: [74, 14, 140, 27], d: () => sink(74, 14, 66, 13, 25) },
  HS2: { b: [74, 82, 140, 95], d: () => sink(74, 82, 66, 13, 25) },
  Q1: { b: [78, 27.4, 94, 32], d: () => fet(78, 27.4, "Q1") },
  Q3: { b: [112, 27.4, 128, 32], d: () => fet(112, 27.4, "Q3") },
  Q2: { b: [78, 95.4, 94, 100], d: () => fet(78, 95.4, "Q2") },
  Q4: { b: [112, 95.4, 128, 100], d: () => fet(112, 95.4, "Q4") },
  C1: { b: [97, 27.4, 106, 32], d: (k) => box(97, 27.4, 9, 4.6, 0, 8 * k, "hi", 1, .4) },
  C3: { b: [131, 27.4, 140, 32], d: (k) => box(131, 27.4, 9, 4.6, 0, 8 * k, "hi", 1, .4) },
  C2: { b: [97, 95.4, 106, 100], d: (k) => box(97, 95.4, 9, 4.6, 0, 8 * k, "hi", 1, .4) },
  C4: { b: [131, 95.4, 140, 100], d: (k) => box(131, 95.4, 9, 4.6, 0, 8 * k, "hi", 1, .4) },
  Lr: { b: [155, 14, 190, 54], d: (k) => { const w = 27 * k, d = 28 * k; return wound(171 - w / 2, 34 - d / 2, w, d, 20 * k, "Lr", 9 * k, 4); } },
  Tr: { b: [201, 38, 251, 102], d: () => wound(203, 40, 42, 60, 31, "Tr", 14, 6) },
  HS3: { b: [264, 10, 306, 21], d: () => sink(264, 10, 42, 11, 25) },
  DR1: { b: [266, 21.4, 282, 26], d: () => fet(266, 21.4, "DR1", 6.4) },
  DR2: { b: [287, 21.4, 303, 26], d: () => fet(287, 21.4, "DR2", 6.4) },
  Lf: { b: [265, 61, 299, 95], d: (k) => toroid(282, 78, 15 * k, 12 * k) },
  Co1: { b: [314, 26, 334, 46], d: () => can(324, 36, 8.6, 24) },
  Co2: { b: [314, 50, 334, 70], d: () => can(324, 60, 8.6, 24) },
  J2: { b: [324, 92, 340, 136], d: () => terminal(324, 92, 16, 44, ["+", "-"]) },
  U1: { b: [18, 138, 48, 150], d: () => { let s = ""; for (let i = 0; i < 6; i++) s += box(20.5 + i * 4.4, 148.6, 1.6, 2, 0, 1.6, "mid", .2, 0); return box(18, 138, 30, 10.4, .6, 5, "mid", .6, .4) + s + dots([[21, 140.6, 5.6]], { size: .8, tone: "hi" }); } },
  RG: { b: [54, 138, 68, 150], d: () => [0, 1, 2, 3].map((i) => box(54 + i * 3.6, 139, 2.4, 8, 0, 1.8, "lo", .2, 0)).join("") },
  U2: { b: [212, 122, 232, 136], d: () => { let s = ""; for (let i = 0; i < 4; i++) s += box(214 + i * 4.6, 133.8, 1.6, 2, 0, 1.6, "mid", .2, 0); return box(212, 124, 19, 9.6, .6, 6, "mid", .6, .4) + s + dots([[215, 126.6, 6.6]], { size: .8, tone: "hi" }); } },
  F1: { b: [176, 128, 198, 136], d: () => box(176, 128, 22, 8, 0, 2, "lo", .6, 0) + box(177, 129, 4, 6, 2, 5, "mid", .6, .3) + box(181, 130, 12, 4, 2.6, 4, "hi", 1.4, .3) + box(193, 129, 4, 6, 2, 5, "mid", .6, .3) },
  /* added by later chapters */
  La: { b: [119, 122, 143, 146], d: (k) => toroid(131, 134, 11 * k, 8 * k) },
  Ca1: { b: [94, 118, 108, 127], d: () => box(94, 118, 14, 8, 0, 9, "hi", 1, .4) },
  Ca2: { b: [94, 140, 108, 149], d: () => box(94, 141, 14, 8, 0, 9, "hi", 1, .4) },
  Da1: { b: [74, 119, 91, 125], d: () => axial(74, 119.5, 17) },
  Da2: { b: [74, 142, 91, 148], d: () => axial(74, 142.5, 17) },
  Cb: { b: [150, 101, 180, 117], d: (k) => { const w = 27 * k, d = 13 * k; return chip(165 - w / 2, 109 - d / 2, w, d, 15 * k, "Cb", 8.4 * k); } },
  Ds2: { b: [76, 120, 94, 126], d: () => axial(76, 120.5, 18) },
  Ds4: { b: [111, 120, 129, 126], d: () => axial(111, 120.5, 18) },
  Dc1: { b: [158, 60, 180, 66], d: () => axial(158, 60.5, 22) },
  Dc2: { b: [158, 73, 180, 79], d: () => axial(158, 73.5, 22) },
  CT: { b: [160, 86, 178, 101], d: () => toroid(169, 93.5, 7.4, 7) },
  Lf2: { b: [265, 100, 299, 134], d: (k) => toroid(282, 117, 15 * k, 12 * k) },
};
const COMMON = ["J1", "Cin1", "Cin2", "HS1", "HS2", "Q1", "Q2", "Q3", "Q4", "C1", "C2", "C3", "C4", "Tr", "HS3", "DR1", "DR2", "Lf", "Co1", "Co2", "J2", "U1", "RG", "U2", "F1"];

/* Labels printed on the board, each in front of its part */
const SILK = {
  J1: [12, 101, "Vin"], C1: [102, 57, ""], Lf: [282, 103, "Lf"], J2: [332, 146, "Vo"], Co1: [306, 58, "Cf"],
  La: [131, 153.4, "La"], Ca1: [115, 125, ""], Ca2: [115, 151, "Ca"], Da2: [82, 154, "Da"], Ds2: [85, 134, "Ds2"], Ds4: [120, 134, "Ds4"],
  Dc1: [149, 66, ""], Dc2: [150, 71, "Dc"], Lf2: [282, 142, "Lf2"], CT: [186, 99, "CT"],
};

/* ---- copper: each trace is drawn once dim, once as a live current ------- */
const TRACES = {
  P0: [[20, 60], [25, 60], [25, 9], [68, 9], [68, 38], [82, 38], [82, 32]],
  P1: [[20, 60], [66, 60], [66, 106], [82, 106], [82, 100]],
  N0: [[124, 32], [124, 48], [72, 48], [72, 78], [20, 78]],
  N1: [[124, 100], [124, 114], [70, 114], [70, 133], [25, 133], [25, 82], [20, 82]],
  A1: [[90, 32], [90, 42], [116, 42]],
  A3: [[116, 32], [116, 42]],
  A: [[116, 42], [148, 42], [148, 34], [157, 34]],
  Ca: [[185, 34], [195, 34], [195, 56]],
  C: [[195, 56], [203, 56]],
  B: [[203, 84], [195, 84], [195, 109], [116, 109]],
  B4: [[116, 109], [116, 100]],
  B2: [[116, 109], [90, 109], [90, 100]],
};
const FULLWAVE = {
  S1: [[245, 52], [257, 52], [257, 34], [274, 34], [274, 26]],
  S2: [[245, 88], [261, 88], [261, 40], [295, 40], [295, 26]],
  K: [[284.5, 26], [284.5, 63]],
  O: [[297, 78], [310, 78], [310, 103], [324, 103]],
  R: [[324, 125], [308, 125], [308, 146], [255, 146], [255, 70], [245, 70]],
};
const DOUBLER = {
  S1a: [[245, 52], [257, 52]],
  S1: [[257, 52], [257, 78], [267, 78]],
  S2a: [[245, 88], [253, 88], [253, 98]],
  S2: [[253, 98], [253, 117], [267, 117]],
  K1: [[274, 26], [274, 36], [257, 36], [257, 52]],
  K2: [[295, 26], [295, 46], [261, 46], [261, 98], [253, 98]],
  Oa: [[297, 78], [310, 78], [310, 103]],
  O: [[310, 103], [324, 103]],
  O2: [[297, 117], [310, 117], [310, 103]],
  R: [[324, 125], [318, 125], [318, 142], [346, 142], [346, 32], [284.5, 32], [284.5, 26]],
};
const EXTRA = {
  La: [[148, 109], [148, 134], [142, 134]],
  Le: [[120, 134], [101, 134]],
  Le1: [[101, 134], [82, 134], [82, 125]],
  Le2: [[101, 134], [82, 134], [82, 142]],
  Lc: [[101, 126], [101, 141]],
  Dc1: [[195, 56], [195, 63], [180, 63]],
  Dc1b: [[158, 63], [66, 63]],
  Dc2: [[180, 76], [195, 76], [195, 56]],
  Dc2b: [[72, 76], [158, 76]],
};

/* Parts must be painted back to front. A is behind B when its footprint ends before B's begins in x or in y. */
function paintOrder(ids) {
  const left = new Set(ids), out = [];
  const behind = (a, b) => { const A = PARTS[a].b, B = PARTS[b].b; return (A[2] <= B[0] + .01 && !(B[3] <= A[1] + .01)) || (A[3] <= B[1] + .01 && !(B[2] <= A[0] + .01)); };
  while (left.size) {
    const next = [...left].find((id) => ![...left].some((o) => o !== id && behind(o, id)));
    if (!next) throw new Error("paint order cycle: " + [...left]);
    left.delete(next); out.push(next);
  }
  return out;
}
const overlaps = (ids) => ids.flatMap((a, i) => ids.slice(i + 1).filter((b) => { const A = PARTS[a].b, B = PARTS[b].b; return A[0] < B[2] - .01 && B[0] < A[2] - .01 && A[1] < B[3] - .01 && B[1] < A[3] - .01; }).map((b) => a + "/" + b));

function boardBase() {
  const byDepth = (pts) => [...pts].sort((a, b) => depthOf([...a, 0], P) - depthOf([...b, 0], P));
  let s = `<path class="iso-halo" d="${haloOf(BASE, -27, 11, P)}"/>`;
  for (const [x, y] of byDepth(corners(BASE, 20))) s += S(cylinder(x, y, 8, -27, 3, P, 26), { tone: "lo" });
  s += S(slabOf(BASE, -24, 8, P, 8, 1.4), { tone: "mid" }) + L(planOutline(insetPlan(BASE, 4), -16, P), { tone: "lo" });
  const holes = corners(PCB, 6);
  for (const [x, y] of byDepth(holes)) s += S(cylinder(x, y, 3, -16, 13, P, 18), { tone: "mid" });
  s += `<g class="mask">${S(slabOf(PCB, -3, 3, P, 6, 0), { tone: "mid" })}</g>`;
  s += holes.map(([x, y]) => S(cylinder(x, y, 2.6, 0, 1, P, 18), { tone: "mid" }) + L(lineOnTop([x - 2.6, y], [x + 2.6, y], 1, P), { tone: "lo" })).join("");
  return s;
}
const traceSet = (doubler, extra) => ({ ...TRACES, ...(doubler ? DOUBLER : FULLWAVE), ...Object.fromEntries(extra.map((id) => [id, EXTRA[id]])) });

function boardSvg({ parts, traces, label, noLr }) {
  const ids = [...COMMON, ...parts], order = paintOrder(ids);
  const T = { ...traces };
  if (noLr) T.A = [...TRACES.A.slice(0, 2), [148, 56], [203, 56]], delete T.C, delete T.Ca;
  const copper = Object.entries(T).map(([id, pts]) => { const d = onTop(pts, .05, P); return `<path class="cu" d="${d}"/>`; }).join("")
    + `<g class="vias">${dotsSvg(Object.values(T).flatMap((t) => [at([...t[0], .05]), at([...t[t.length - 1], .05])]), { size: 1.5 })}</g>`;
  const live = Object.entries(T).map(([id, pts]) => `<path class="amp" data-trace="${id}" d="${onTop(pts, .05, P)}"/>`).join("");
  /* printed outlines round the footprints, and the isolation line under the transformer */
  const prints = ids.filter((id) => !/^(HS|Co|F1|U2)/.test(id)).map((id) => { const b = PARTS[id].b; return planOutline({ x: b[0] - 1.5, y: b[1] - 1.5, w: b[2] - b[0] + 3, d: b[3] - b[1] + 3, r: 2 }, .02, P); }).join("");
  const barrier = onTop([[222, 0], [222, 156]], .02, P);
  const words = ids.filter((id) => SILK[id] && SILK[id][2]).map((id) => silk(...SILK[id])).join("");
  const body = boardBase() + `<path class="print" d="${prints}"/><path class="barrier" d="${barrier}"/>` + copper + live + words + order.map((id) => `<g class="part" data-part="${id}">${PARTS[id].d(1)}</g>`).join("");
  return figureSvg({ width: VW, height: VH, label, body, className: "board" });
}
