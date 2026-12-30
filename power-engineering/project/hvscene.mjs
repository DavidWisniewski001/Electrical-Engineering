// One HVDC link end to end: AC yard, filters, transformers, open converter hall, reactors, DC line, far station.
import { world, k } from "./iso.mjs";
export const XW = 1000, XH = 580, LY = -84, RY = -168;
const w = world([...k.boxCorners({ x: -345, y: -135, w: 486, d: 270, r: 0 }, -14, 10), ...k.boxCorners({ x: 292, y: RY - 135, w: 243, d: 270, r: 0 }, -14, 10), [-300, -110, 118], [370, RY - 92, 112], [216, LY, 162]], XW, XH, 14), { box, cyl, lat, ball, line, poly, dots, seam, wire, D, sag } = w, out = [];
// every insulator of one size is drawn once and reused, which keeps the page a megabyte smaller
const stamps = new Map(), ins = (x, y, z, h, r = 3, n = 4, m = "porc", ax = [0, 0, 1]) => { const key = [h, r, n, m, ax].join(); if (!stamps.has(key)) stamps.set(key, [`hvi${stamps.size}`, w.ins(0, 0, 0, h, r, n, m, ax)]); const a = w.s2([x, y, z]), b = w.s2([0, 0, 0]); return `<use href="#${stamps.get(key)[0]}" x="${(a[0] - b[0]).toFixed(1)}" y="${(a[1] - b[1]).toFixed(1)}"/>`; };
export const xpins = {}, xlabels = []; const pin = (id, p) => { xpins[id] = w.s2(p); }, lab = (t, area, p) => xlabels.push([t, area, w.s2(p)]);
const slab = (x, y, a, d, top = "gravel") => w.halo(x, y, a, d, 10, -14, 14) + box("soil", x, y, -14, a, d, 11, { r: 10 }) + box(top, x, y, -3, a, d, 3, { r: 10 });
out.push(slab(-345, -135, 486, 270), slab(166, LY - 80, 100, 160, "grass"), slab(292, RY - 135, 243, 270));
const PH = ["a", "b", "c"], post = (x, y, h) => box("steel", x - 2.5, y - 2.5, 0, 5, 5, h) + line("brace", [[x + 2.5, y - 2.5, 5], [x + 2.5, y + 2.5, 22], [x + 2.5, y - 2.5, 39], [x + 2.5, y + 2.5, 56]]);
const gantry = (x, y0, y1, h) => post(x, y0, h) + post(x, y1, h) + box("steel", x - 2.5, y0 - 4, h, 5, y1 - y0 + 8, 5);
/* ---- AC yard ---- */
const gy = [-100, -66, -32], bx = -242, ty = [-88, -30, 30, 88];
out.push(gantry(-326, -120, -12, 74)); lab("AC yard", "yard", [-300, -70, 104]);
gy.forEach((y) => out.push(ins(-326, y, 58, 16, 3, 4)));
const brk = (x, y) => box("steel", x - 9, y - 4, 0, 4, 8, 13) + box("steel", x + 5, y - 4, 0, 4, 8, 13) + lat("blue", [[0, 5], [1, 6.5], [23, 6.5], [24, 5]], [x - 12, y, 19], [1, 0, 0]) + ins(x - 8, y, 25, 17, 2.8, 4, "porc", [-.3, 0, .95]) + ins(x + 8, y, 25, 17, 2.8, 4, "porc", [.3, 0, .95]);
const busbar = (y0, y1, x, c) => line("bus " + c, [[x, y0, 50], [x, y1, 50]]);
const yard = []; gy.forEach((y) => yard.push([D(-288, y), brk(-288, y)]));
for (const y of [-112, 116]) for (let i = 0; i < 3; i++) yard.push([D(bx + i * 9, y), box("steel", bx + i * 9 - 1.2, y - 1.2, 0, 2.4, 2.4, 30) + ins(bx + i * 9, y, 30, 19, 2.4, 4)]);
out.push(w.sorted(yard)); pin("acyard", [-288, -66, 50]);
PH.forEach((p, i) => { const y = gy[i], x = bx + i * 9; out.push(wire(p, sag([-326, y, 57], [-299, y, 42], 1), "thin"), wire(p, [[-277, y, 42], [x, y, 50]], "thin"), line("bus", [[x, -114, 50], [x, 118, 50]]), `<path class="fl ${p} thin" d="${w.path([[x, y, 50], [x, 100, 50]])}"/>`); });
/* ---- filter banks ---- */
const bank = (x, y) => { let r = box("conc", x - 21, y - 13, 0, 42, 26, 2); for (const e of [-14, 14]) for (const f of [-7, 7]) r += ins(x + e, y + f, 2, 9, 2, 3); for (let i = 0; i < 4; i++) { const z = 11 + i * 11; r += box("steel", x - 18, y - 10, z, 36, 20, 1.6, { r: .4 }); for (const f of [-6, 4]) for (let j = 0; j < 4; j++) r += box("instd", x - 16 + j * 8.4, y + f - 2.5, z + 1.6, 6.4, 5, 7, { r: .5 }); } return r + box("steel", x - 18, y - 10, 55, 36, 20, 1.6, { r: .4 }); };
const coil = (x, y, z, r, h) => { let s = ""; for (const a of [45, 135, 225, 315]) s += ins(x + r * .6 * Math.cos(a * Math.PI / 180), y + r * .6 * Math.sin(a * Math.PI / 180), 0, z, 2, 3); s += cyl("ivory", x, y, z, r, h, 32); for (let i = 1; i < 6; i++) s += w.band(x, y, r, z + h * i / 6); return s + cyl("steel", x, y, z + h, r * .5, 1.4, 20); };
const filt = []; for (const x of [-312, -266]) filt.push([D(x, 40), bank(x, 40)], [D(x, 84), coil(x, 78, 12, 11, 24)], [D(x, 112), box("conc", x - 12, 100, 0, 24, 16, 2) + box("duct", x - 10, 102, 2, 20, 12, 24, { b: .6, inner: seam(x - 10, 102, 20, 12, 10) + seam(x - 10, 102, 20, 12, 18) })]);
out.push(w.sorted(filt)); PH.forEach((p, i) => out.push(`<g class="lccf">${wire(p, [[bx + i * 9, 30 + i * 5, 50], [-266, 30 + i * 5, 57], [-312, 30 + i * 5, 57]], "thin")}</g>`)); pin("filters", [-312, 44, 66]); lab("Filters", "yard", [-300, 146, 0]);
/* ---- converter transformers ---- */
const tx = (y) => { let r = box("conc", -204, y - 25, 0, 62, 50, 2); r += box("tank", -196, y - 17, 2, 44, 34, 34, { r: 2, b: .8, inner: seam(-196, y - 17, 44, 34, 28) });
  for (let i = 0; i < 6; i++) r += box("tank", -193 + i * 6.6, y + 17, 7, 3, 6, 24, { r: .4 }); r += lat("tank", [[0, 5], [.6, 6], [23, 6], [23.6, 5]], [-198, y - 13, 45], [0, 1, 0]);
  PH.forEach((_, i) => { r += ins(-186, y - 9 + i * 9, 36, 20, 2.6, 5); r += ins(-154, y - 8 + i * 8, 32, 32, 2.1, 7, "porc", [.93, 0, .36]); }); return r; };
const txs = ty.map((y) => [D(-174, y), tx(y)]);
/* ---- converter hall, near walls cut away ---- */
const HX = -124, HE = 28, HT = 98; let h = "";
out.push(w.sorted(txs)); ty.forEach((y) => PH.forEach((p, i) => out.push(wire(p, sag([bx + i * 9, y - 9 + i * 9, 50], [-186, y - 9 + i * 9, 56], 3, 8), "thin")))); pin("ctx", [-174, 30, 52]);
h += box("conc", HX, -118, 0, HE - HX, 236, 2) + box("wall", HX, -118, 2, HE - HX, 4, HT) + poly("floorc", [[HX + 3, -114, 2.1], [HE - 3, -114, 2.1], [HE - 3, 114, 2.1], [HX + 3, 114, 2.1]]);
h += poly("inwallc", [[HX, -113.8, 2], [HE, -113.8, 2], [HE, -113.8, HT + 2], [HX, -113.8, HT + 2]]); for (let x = HX + 19; x < HE; x += 19) h += line("brace", [[x, -113.7, 2], [x, -113.7, HT + 2]]);
h += box("wall", HX, -114, 2, 4, 228, 16);
const beam = (x) => box("steel", x - 2, -114, HT - 4, 4, 228, 5);
const VX = [-98, -48, 2], VY = [-58, 58], tw = [];
/* thyristor towers hang from the roof steel. Module towers stand on the floor. */
const hang = (x, y) => { let r = ""; for (let i = 0; i < 6; i++) { const z = 20 + i * 10.8; if (!i) r += box("steel", x - 15, y - 15, 13, 30, 30, 2.4, { r: 7 }); r += box("duct", x - 14, y - 14, z, 28, 28, 6.4, { r: 6, b: .8 }) + box("chip", x - 11, y + 14.1, z + 1.4, 22, .5, 3.4, { r: .2 }); for (const e of [-9, 9]) r += i < 5 ? line("rod", [[x + e, y + 9, z + 6.4], [x + e, y + 9, z + 10.8]]) : ""; } for (const e of [-8, 8]) for (const f of [-8, 8]) r += line("rod", [[x + e, y + f, 80.4], [x + e, y + f, HT - 4]]); return r; };
const stand = (x, y) => { let r = ""; for (const e of [-11, 11]) for (const f of [-10, 10]) r += ins(x + e, y + f, 2, 14, 2.2, 4); for (let i = 0; i < 4; i++) { const z = 16 + i * 17; r += box("steel", x - 16, y - 15, z, 32, 30, 2, { r: 2 }); for (let j = 0; j < 4; j++) r += box("green", x - 14.4 + j * 7.4, y - 12, z + 2, 6, 24, 10, { r: .5 }); if (i < 3) for (const e of [-13, 13]) for (const f of [-12, 12]) r += ins(x + e, y + f, z + 2, 15, 1.4, 4); } return r; };
for (const x of VX) for (const y of VY) tw.push([D(x, y), `<g class="lccv">${hang(x, y)}</g><g class="vscv">${stand(x, y)}</g>`]);
out.push(h, w.sorted(tw)); VX.forEach((x) => out.push(beam(x))); out.push(box("steel", HX, -116, HT - 4, HE - HX, 3, 5), box("steel", HX, 112, HT - 4, HE - HX, 3, 5));
for (const x of [HX + 3, HE - 5]) out.push(box("steel", x, 112, 2, 3, 3, HT - 6)); out.push(box("wall", HX, 114, 2, HE - HX, 4, 9), box("wall", HE - 4, -114, 2, 4, 228, 9)); out.push(box("steel", HE - 4, -114, 38, 4, 228, 3)); pin("hall", [-48, 58, 66]); lab("Converter hall", "hall", [-40, -118, 126]);
/* ---- DC yard: reactor, then divider and shunt, then the way out ---- */
const DC = [["dp", -58], ["dm", 58]], dcy = [];
for (const [, y] of DC) { dcy.push([D(62, y), coil(62, y, 16, 17, 38)], [D(98, y), box("conc", 93, y - 5, 0, 10, 10, 2) + ins(98, y, 2, 50, 3.6, 10) + lat("steel", [[0, 7], [1.2, 8], [2.4, 7]], [98, y, 50])], [D(98, y + 22), box("steel", 96, y + 20, 0, 4, 4, 26) + ins(98, y + 22, 26, 22, 2.6, 5) + lat("brass", [[0, 3.4], [12, 3.4]], [92, y + 22, 51], [1, 0, 0])]); }
out.push(w.sorted(dcy)); DC.forEach(([p, y]) => out.push(ins(24, y, 46, 20, 3, 6, "porc", [1, 0, 0]), wire(p, [[2, y, 48], [44, y, 46], [62, y, 56]]), wire(p, [[62, y, 56], [98, y, 54], [92, y + 22, 51]], "thin"), wire(p, [[104, y + 22, 51], [122, y, 64]], "thin")));
pin("reactor", [62, 58, 60]); pin("meters", [98, -36, 58]); out.push(gantry(124, -72, 72, 66)); lab("DC yard", "dc", [84, 120, 20]);
/* ---- DC line ---- */
const mast = (x, Y) => { const q = [[-1, -1], [1, -1], [1, 1], [-1, 1]], hw = (z) => 13 - 9 * z / 118, zs = [2, 28, 52, 74, 92, 106, 118]; let r = ""; const c = (Q, z) => [x + Q[0] * hw(z), Y + Q[1] * hw(z), z];
  for (const Q of q) r += box("conc", x + Q[0] * 13 - 3, Y + Q[1] * 13 - 3, 0, 6, 6, 2) + line("leg", zs.map((z) => c(Q, z)));
  for (let i = 0; i < 6; i++) for (let j = 0; j < 4; j++) { const A = q[j], B = q[(j + 1) % 4]; r += line("brace", [c(A, zs[i]), c(B, zs[i + 1])]) + line("brace", [c(B, zs[i]), c(A, zs[i + 1])]); }
  for (const e of [-1, 1]) { for (const o of [-4, 4]) r += line("leg", [[x + o, Y + e * 4, 118], [x, Y + e * 44, 112], [x + o, Y + e * 5, 104]]); for (let i = 1; i < 5; i++) r += line("brace", [[x, Y + e * (4 + 8 * i), 118 - 1.2 * i], [x, Y + e * (4 + 8 * i - 6), 105 + 1.5 * i]]); r += ins(x, Y + e * 42, 88, 24, 3.4, 7); }
  return r + line("leg", [[x - 4, Y - 4, 118], [x, Y, 134], [x + 4, Y + 4, 118]]); };
const tree = (x, y, s) => cyl("wood", x, y, 0, 2.4 * s, 12 * s, 12) + ball("leaf", [x, y, 21 * s], 11 * s) + ball("leaf", [x + 1, y + 2, 32 * s], 7.5 * s);
out.push(tree(184, LY - 60, .8), mast(216, LY), tree(236, LY + 58, 1), tree(190, LY + 62, .7)); pin("dcline", [216, LY - 42, 90]); lab("DC line", "line", [216, LY, 146]);
DC.forEach(([p], i) => { const y = LY + (i ? 42 : -42); out.push(wire(p, sag([124, i ? 58 : -58, 66], [216, y, 88], 6)), wire(p, sag([216, y, 88], [312, RY + (i ? 58 : -58), 60], 6))); });
/* ---- far station ---- */
const far = []; far.push([D(330, RY), box("wall", 318, RY - 92, 0, 92, 184, 74) + box("roofc", 322, RY - 88, 74, 84, 176, 1.4) + [-60, -20, 20, 60].map((y) => box("duct", 352, RY + y - 9, 75.4, 22, 18, 9, { b: .6 })).join("") + line("skirt", [[410.2, RY - 92, 20], [410.2, RY + 92, 20]]) + [-58, 58].map((y) => ins(312, RY + y, 58, 8, 3, 3, "porc", [-1, 0, 0])).join("") + poly("frame", [[410.2, RY + 60, 0], [410.2, RY + 82, 0], [410.2, RY + 82, 26], [410.2, RY + 60, 26]])]);
for (const y of [RY - 46, RY + 34]) far.push([D(436, y), box("conc", 418, y - 25, 0, 48, 50, 2) + box("tank", 424, y - 17, 2, 36, 34, 32, { r: 2, b: .8 }) + [0, 1, 2, 3, 4].map((i) => box("tank", 427 + i * 6.4, y + 17, 7, 3, 6, 22, { r: .4 })).join("") + [0, 1, 2].map((i) => ins(450, y - 9 + i * 9, 34, 19, 2.5, 5)).join("")]);
out.push(w.sorted(far)); const fy = [RY - 46, RY, RY + 46]; out.push(gantry(500, RY - 66, RY + 66, 74)); fy.forEach((y, i) => { out.push(ins(500, y, 58, 16, 3, 4), wire(PH[i], sag([450, RY - 55 + i * 9, 53], [500, y, 57], 3, 8), "thin"), wire(PH[i], sag([450, RY + 25 + i * 9, 53], [500, y, 57], 3, 8), "thin"), wire(PH[i], sag([500, y, 57], [534, y, 60], 1, 8), "thin")); });
out.push(tree(512, RY + 108, .9), tree(478, RY + 114, .7)); pin("inverter", [410, RY, 60]); lab("Far station", "far", [370, RY - 92, 104]);
export const hvSvg = `<defs>${[...stamps.values()].map(([id, g]) => `<g id="${id}">${g}</g>`).join("")}</defs>` + out.join("\n");
