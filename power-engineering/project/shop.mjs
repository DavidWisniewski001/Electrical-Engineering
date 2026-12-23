// Commercial customer: riser pole, three-phase pad-mount with its doors open, cutaway electrical room, offices, roof unit, charger.
import { world, k } from "./iso.mjs";
export const SW = 1000, SH = 660;
const w = world([...k.boxCorners({ x: -310, y: -230, w: 620, d: 460, r: 0 }, -14, 10), [-280, -190, 162], [262, -170, 190]], SW, SH, 14), { box, cyl, lat, ball, line, poly, dots, ins, seam, wire, D, face, sag } = w, out = [];
export const cpins = {}; const pin = (id, p) => { cpins[id] = w.s2(p); };
out.push(w.halo(-310, -230, 620, 460, 12, -14, 14), box("soil", -310, -230, -14, 620, 460, 11, { r: 12 }), box("grass", -310, -230, -3, 620, 460, 3, { r: 12 }));
out.push(poly("road", [[-306, 132], [128, 132], [128, 228], [-306, 228]]), line("kerb", [[-306, 132], [128, 132], [128, 228]]));
for (const x of [-250, -180, -110, -40, 30, 100]) out.push(line("park", [[x, 150], [x, 222]]));
out.push(poly("walk", [[94, -60], [150, -60], [150, -34], [94, -34]]));
// main building mass with a flat roof and parapet
out.push(box("conc", -300, -214, 0, 402, 340, 3, { r: 1 }));
out.push(box("brickc", -292, -206, 3, 384, 136, 108), box("roofc", -286, -200, 111, 372, 124, .6));
for (const [x, y, a, d] of [[-292, -206, 384, 5], [-292, -201, 5, 131]]) out.push(box("wall", x, y, 111, a, d, 8, { r: .4 }));
const roof = [];
{ const [x, y] = [-210, -178]; let r = box("steel", x + 4, y + 4, 111.6, 82, 40, 3) + box("steel", x, y, 114.6, 90, 48, 26, { b: .8, inner: seam(x, y, 90, 48, 118) + seam(x, y, 90, 48, 136) });
  for (let i = 0; i < 6; i++) r += line("vent", [[x + 5, y + 48.1, 119 + i * 3], [x + 40, y + 48.1, 119 + i * 3]]);
  r += line("vent", [[x + 46, y + 48.1, 116], [x + 46, y + 48.1, 139]]) + line("vent", [[x + 5, y + 48.1, 119], [x + 5, y + 48.1, 134]]) + line("vent", [[x + 40, y + 48.1, 119], [x + 40, y + 48.1, 134]]);
  for (const dx of [24, 66]) r += `<g transform="${face([x + dx, y + 24, 140.8], "z")}"><circle r="17" class="fanring"/><path class="fan" d="M0 0L15 4A15.5 15.5 0 0 0 13 -8ZM0 0L-11 11A15.5 15.5 0 0 0 1 15.5ZM0 0L-4 -15A15.5 15.5 0 0 0 -13.5 -7.5Z"/></g>`;
  roof.push(r, box("steel", -90, -170, 111.6, 26, 22, 14, { b: .6 }), cyl("steel", -40, -160, 111.6, 5, 12), cyl("steel", -40, -160, 123.6, 7, 3), box("wall", 20, -190, 111.6, 44, 34, 20)); pin("hvac", [x + 72, y + 48, 122]); }
out.push(...roof); for (const [x, y, a, d] of [[87, -206, 5, 136], [-292, -75, 384, 5]]) out.push(box("wall", x, y, 111, a, d, 8, { r: .4 }));
for (let i = 0; i < 3; i++) out.push(poly("frame", [[92.3, -194 + i * 40, 30], [92.3, -166 + i * 40, 30], [92.3, -166 + i * 40, 84], [92.3, -194 + i * 40, 84]]), poly("cwin", [[92.5, -192 + i * 40, 32], [92.5, -168 + i * 40, 32], [92.5, -168 + i * 40, 82], [92.5, -192 + i * 40, 82]]), line("mull2", [[92.6, -180 + i * 40, 32], [92.6, -180 + i * 40, 82]]), line("mull2", [[92.6, -192 + i * 40, 57], [92.6, -168 + i * 40, 57]]));
// cutaway rooms
out.push(poly("inwallc", [[-288, -69.8, 3], [92, -69.8, 3], [92, -69.8, 111], [-288, -69.8, 111]]), poly("floorc", [[-288, -70, 3.1], [92, -70, 3.1], [92, 118, 3.1], [-288, 118, 3.1]]), box("wall", -292, -70, 3, 4, 188, 60));
for (const x of [-250, -210]) out.push(poly("frame", [[x, -69.6, 40], [x + 30, -69.6, 40], [x + 30, -69.6, 74], [x, -69.6, 74]]), poly("cwin", [[x + 2, -69.5, 42], [x + 28, -69.5, 42], [x + 28, -69.5, 72], [x + 2, -69.5, 72]]));
out.push(line("skirt", [[-288, -69.6, 7], [92, -69.6, 7]]));
// conduits on the wall, behind the gear
const yw = -69.2;
out.push(line("cond", [[-46, yw, 80], [-46, yw, 111]]), line("cond", [[-30, yw, 80], [-30, yw, 100], [-262, yw, 100]]), line("cond", [[-60, yw, 80], [-60, yw, 90], [-142, yw, 90], [-142, yw, 46]]), line("cond", [[-178, yw, 30], [-178, yw, 18], [-250, yw, 18]]));
const rooms = [], R = (x, y, s) => rooms.push([D(x, y), s]);
// main switchboard, four sections
{ const x = -70; let r = box("conc", x - 3, -69, 3, 114, 32, 3); for (let i = 0; i < 4; i++) { const a = x + i * 27, f = -41; r += box("ansi", a, -68, 6, 27, 27, 74, { r: .4, b: .3 }); r += poly("doorp", [[a + 2, f + .2, 10], [a + 25, f + .2, 10], [a + 25, f + .2, 76], [a + 2, f + .2, 76]]);
    if (i === 3) r += poly("brk", [[a + 6, f + .4, 30], [a + 21, f + .4, 30], [a + 21, f + .4, 54], [a + 6, f + .4, 54]]) + poly("brkh", [[a + 11, f + .6, 38], [a + 16, f + .6, 38], [a + 16, f + .6, 48], [a + 11, f + .6, 48]]) + poly("plate", [[a + 7, f + .4, 60], [a + 20, f + .4, 60], [a + 20, f + .4, 65], [a + 7, f + .4, 65]]);
    else for (let j = 0; j < 4; j++) { const z = 14 + j * 15, id = [["", "", "", ""], ["ev", "mcc", "caps", "icp"], ["light", "office", "hvac", ""]][i][j]; r += poly("brk", [[a + 4, f + .4, z], [a + 23, f + .4, z], [a + 23, f + .4, z + 10], [a + 4, f + .4, z + 10]]) + poly("brkh ch-" + (id || "x"), [[a + 10, f + .6, z + 3], [a + 17, f + .6, z + 3], [a + 17, f + .6, z + 7], [a + 10, f + .6, z + 7]]); }
    r += dots([[a + 4, f + .4, 12], [a + 23, f + .4, 12], [a + 4, f + .4, 74], [a + 23, f + .4, 74]], .5); }
  R(-20, -50, r); pin("board", [10, -41, 70]); }
// surge protective device beside the main
R(20, -40, box("steel", 13, -40.8, 14, 12, 4, 13, { r: .4 }) + poly("led l-ok", [[15, -36.6, 22], [17.4, -36.6, 22], [17.4, -36.6, 24], [15, -36.6, 24]]) + poly("led l-ok", [[18, -36.6, 22], [20.4, -36.6, 22], [20.4, -36.6, 24], [18, -36.6, 24]]) + poly("led l-ok", [[21, -36.6, 22], [23.4, -36.6, 22], [23.4, -36.6, 24], [21, -36.6, 24]])); pin("spd", [19, -36, 14]);
// motor control center: four sections of withdrawable buckets
{ const x = -124, y = 74; let r = box("conc", x - 2, y - 2, 3, 88, 28, 2); for (let i = 0; i < 4; i++) { const a = x + i * 21, f = y + 24; r += box("ansi", a, y, 5, 21, 24, 58, { r: .3, b: .3 }); for (let j = 0; j < 4; j++) { const z = 9 + j * 13; r += poly("doorp", [[a + 1.5, f + .2, z], [a + 19.5, f + .2, z], [a + 19.5, f + .2, z + 11.5], [a + 1.5, f + .2, z + 11.5]]) + poly("brk", [[a + 3.5, f + .4, z + 3], [a + 9, f + .4, z + 3], [a + 9, f + .4, z + 9], [a + 3.5, f + .4, z + 9]]) + poly("led l-mcc", [[a + 12, f + .4, z + 7], [a + 14, f + .4, z + 7], [a + 14, f + .4, z + 9], [a + 12, f + .4, z + 9]]) + poly("brkh", [[a + 15.5, f + .4, z + 7], [a + 17.5, f + .4, z + 7], [a + 17.5, f + .4, z + 9], [a + 15.5, f + .4, z + 9]]); } r += line("doorl", [[a + 1.5, f + .3, 6.8], [a + 19.5, f + .3, 6.8]]); } R(x + 42, y + 24, r); pin("mcc", [x + 62, y + 24, 40]); }
// industrial control panel
{ const x = 26, y = 74, f = y + 20; let r = box("conc", x - 2, y - 2, 3, 38, 24, 2) + box("ansi", x, y, 5, 34, 20, 60, { r: .5, b: .5 }) + poly("doorp", [[x + 2, f + .2, 8], [x + 32, f + .2, 8], [x + 32, f + .2, 62], [x + 2, f + .2, 62]]) + poly("cscr", [[x + 8, f + .4, 42], [x + 26, f + .4, 42], [x + 26, f + .4, 55], [x + 8, f + .4, 55]]);
  for (let i = 0; i < 3; i++) for (let j = 0; j < 4; j++) r += lat(["pad", "car", "lamp", "steel"][(i + j) % 4], [[0, 1.5], [1.6, 1.3]], [x + 9 + j * 5.3, f + .3, 22 + i * 6], [0, 1, 0]); r += box("steel", x + 29, f, 30, 1.6, 1.4, 8, { r: .2 }); R(x + 17, y + 20, r); pin("icp", [x + 17, f, 34]); }
// CT cabinet and meter
{ let r = box("steel", 50, -68, 3, 30, 22, 66, { r: .5, b: .4 }) + poly("doorp", [[52, -45.8, 7], [78, -45.8, 7], [78, -45.8, 65], [52, -45.8, 65]]) + `<g transform="${face([65, -45.4, 48], "y")}"><circle r="8" class="mring"/><circle r="6.8" class="mglass"/><rect x="-4.4" y="-1" width="8.8" height="4" class="mlcd"/><path class="mbar" d="M-4 -3.4H4"/></g>` + dots([[54, -45.6, 9], [76, -45.6, 9]], .6); R(65, -50, r); pin("ct", [65, -45, 22]); }
// capacitor bank
{ let r = box("steel", -112, -68, 3, 30, 22, 50, { r: .5, b: .4 }) + poly("doorp", [[-110, -45.8, 7], [-84, -45.8, 7], [-84, -45.8, 50], [-110, -45.8, 50]]); for (let i = 0; i < 4; i++) r += line("vent", [[-106, -45.5, 12 + i * 3], [-88, -45.5, 12 + i * 3]]); r += line("vent", [[-106, -45.5, 12], [-106, -45.5, 21]]) + line("vent", [[-88, -45.5, 12], [-88, -45.5, 21]]) + poly("led l-caps", [[-100, -45.4, 38], [-94, -45.4, 38], [-94, -45.4, 42], [-100, -45.4, 42]]); R(-97, -50, r); pin("caps", [-97, -45, 28]); }
// dry-type transformer: louvred case with the front panel off, three coils on a core
{ const x = -164; let r = box("conc", x - 2, -68, 3, 44, 36, 3) + box("ansi", x, -66, 6, 40, 30, 40, { r: .5, b: .5 }) + poly("dark", [[x + 3, -35.8, 9], [x + 37, -35.8, 9], [x + 37, -35.8, 42], [x + 3, -35.8, 42]]);
  r += poly("iron", [[x + 4, -35.7, 11], [x + 36, -35.7, 11], [x + 36, -35.7, 15], [x + 4, -35.7, 15]]) + poly("iron", [[x + 4, -35.7, 36], [x + 36, -35.7, 36], [x + 36, -35.7, 40], [x + 4, -35.7, 40]]);
  ["a", "b", "c"].forEach((p, i) => { r += poly("coil3 c" + p, [[x + 5.5 + i * 10.5, -35.5, 16], [x + 13.5 + i * 10.5, -35.5, 16], [x + 13.5 + i * 10.5, -35.5, 35], [x + 5.5 + i * 10.5, -35.5, 35]]); for (let j = 1; j < 6; j++) r += line("turn", [[x + 5.5 + i * 10.5, -35.4, 16 + j * 3.2], [x + 13.5 + i * 10.5, -35.4, 16 + j * 3.2]]); });
  R(-144, -50, r); pin("dry", [x + 20, -35, 24]); }
// 208Y/120 panel
{ let r = box("ansi", -192, -69.5, 26, 20, 5, 44, { r: .4 }) + poly("panelin", [[-189, -64.2, 29], [-175, -64.2, 29], [-175, -64.2, 67], [-189, -64.2, 67]]); for (let i = 0; i < 9; i++) r += poly("brkr", [[-188, -64, 31 + i * 3.9], [-182.6, -64, 31 + i * 3.9], [-182.6, -64, 33.6 + i * 3.9], [-188, -64, 33.6 + i * 3.9]]) + poly("brkr", [[-181.4, -64, 31 + i * 3.9], [-176, -64, 31 + i * 3.9], [-176, -64, 33.6 + i * 3.9], [-181.4, -64, 33.6 + i * 3.9]]); R(-182, -68, r); pin("panel", [-182, -64, 60]); }
// desks with computers, and hanging 277 V lights
for (const [x, y] of [[-270, -30], [-270, 34], [-200, 34]]) { let r = ""; for (const [a, b] of [[2, 2], [44, 2], [2, 22], [44, 22]]) r += box("steel", x + a, y + b, 3, 2, 2, 20, { r: .2 }); r += box("wood", x, y, 23, 48, 26, 2.4) + box("rubber", x + 18, y + 5, 25.4, 12, 6, 1) + box("rubber", x + 23, y + 7, 26.4, 2, 2, 5, { r: .2 }) + box("rubber", x + 11, y + 7, 31, 26, 2, 17, { r: .4 }) + poly("cscr", [[x + 12.5, y + 9.3, 32.5], [x + 35.5, y + 9.3, 32.5], [x + 35.5, y + 9.3, 46.5], [x + 12.5, y + 9.3, 46.5]]) + box("wall", x + 14, y + 14, 25.4, 20, 6, .8, { r: .3 }) + box("steel", x + 38, y + 4, 25.4, 5, 12, 11, { r: .4 }); r += box("blue", x + 15, y + 34, 13, 18, 14, 2, { r: 3 }) + cyl("steel", x + 24, y + 41, 3, 1.4, 10, 10) + box("blue", x + 15, y + 46, 15, 18, 2.4, 14, { r: 1 }); R(x + 24, y + 30, r); }
const lamp = (x, y) => `${line("cordc", [[x, y, 82], [x, y, 111]])}${line("cordc", [[x + 44, y, 82], [x + 44, y, 111]])}${box("lampc", x - 4, y - 4, 77, 52, 8, 5, { r: 1 })}`;
// flows inside
out.push(wire("a", [[-46, yw, 80], [-46, yw, 111]], "lv ch-hvac"), wire("a", [[-60, yw, 90], [-108, yw, 90], [-142, yw, 90], [-142, yw, 47]], "lv ch-office"), wire("a", [[-31, yw, 100], [-262, yw, 100]], "lv ch-light"), wire("a", [[-178, yw, 26], [-178, yw, 18], [-250, yw, 18]], "lv ch-office"), wire("a", [[-162, -60, 40], [-172, -60, 40]], "lv ch-office"));
// yard: riser pole
const yard = [], Y = (x, y, s) => yard.push([D(x, y), s]);
{ const x = 262, y = -170; let r = cyl("wood", x, y, 0, 5.4, 178, 24) + box("wood", x - 38, y + 4.4, 156, 76, 5, 6, { r: .4 }); for (const e of [-1, 1]) r += line("strut", [[x + e * 22, y + 9.6, 157], [x + e * 3, y + 5.4, 138]]);
  [-32, 12, 32].forEach((d) => r += ins(x + d, y + 7, 162, 12, 3.2, 3)); r += box("wood", x - 36, y + 4.4, 128, 72, 5, 5, { r: .4 });
  [-32, 12, 32].forEach((d) => { r += ins(x + d, y + 12, 114, 15, 2.6, 4) + line("clip", [[x + d, y + 12, 130], [x + d, y + 17, 130]]) + line("clip", [[x + d, y + 12, 114], [x + d, y + 17, 114]]) + line("tube", [[x + d, y + 17, 115], [x + d, y + 17, 129]]); });
  r += line("conduit big", [[x, y + 7, 0], [x, y + 7, 92]]) + lat("steel", [[0, 2.4], [6, 4], [9, 1.4]], [x, y + 7, 92]); for (const z of [24, 60]) r += line("strap", [[x - 4, y + 7, z], [x + 4, y + 7, z]]); Y(x, y, r);
  [-32, 12, 32].forEach((d, i) => { const ph = "abc"[i]; Y(x, y + 1, wire(ph, sag([x + d, -229, 176], [x + d, y + 7, 174], 2, 6), "mv") + wire(ph, [[x + d, y + 7, 174], [x + d, y + 14, 150], [x + d, y + 14, 131]], "mv thin") + wire(ph, [[x + d, y + 17, 113], [x + d * .5, y + 12, 104], [x, y + 7, 101]], "mv thin")); });
  pin("prim", [x, y + 8, 52]); }
for (const [x, y, s] of [[290, 60, .8], [170, -200, 1], [200, -130, .8], [286, 190, 1], [180, 206, .8], [135, -215, .7]]) Y(x, y, cyl("wood", x, y, 0, 2.6 * s, 16 * s, 14) + ball("leaf", [x, y, 26 * s], 13 * s) + ball("leaf", [x + 2, y + 2, 40 * s], 9 * s));
// the pad-mount: cabinet facing +x, doors folded flat, high side at larger y, low side at smaller y
const px = 200, y0 = 4, y1 = 84, ym = 46; let pd = box("conc", 134, -6, 0, 78, 100, 5, { r: 1, b: .5 });
for (let i = 0; i < 9; i++) pd += "";
pd += box("pad", 140, y0 + 4, 5, 34, y1 - y0 - 8, 46, { r: 1, b: .6, inner: seam(140, y0 + 4, 34, y1 - y0 - 8, 20) });
pd += box("pad", 174, y0, 5, px - 174, y1 - y0, 60, { r: .6, b: .6 });
const F = (cls, a, b, z, h, d = .2) => poly(cls, [[px + d, a, z], [px + d, b, z], [px + d, b, z + h], [px + d, a, z + h]]);
pd += F("dark", y0 + 2, y1 - 2, 7, 55) + F("barr", ym - .8, ym + .8, 7, 55, .4);
// high side: six wells in two rows, elbows on the upper three, spare parking on the lower three, fuses above
[78, 67, 56].forEach((y, i) => { const ph = "abc"[i]; pd += lat("steel", [[0, 3.4], [2, 3.4]], [px + .4, y, 38], [1, 0, 0]) + lat("steel", [[0, 3], [2, 3], [3, 2]], [px + .4, y - 3.6, 25], [1, 0, 0]) + cyl("rubber", px + 6, y, 26, 2.3, 12, 14) + lat("rubber", [[0, 2.6], [6, 2.6], [6, 1.6]], [px + 1.6, y, 38], [1, 0, 0]) + lat("steel", [[0, 1.8], [4, 1.8], [4, 2.8], [6, 2.8]], [px + .4, y, 54], [1, 0, 0]) + line("w cab", [[px + 6, y, 26], [px + 6, y, 5]]) + line("fl " + ph, [[px + 6, y, 38], [px + 6, y, 5]]); });
// low side: four spades with service cables
[38, 29, 20, 11].forEach((y, i) => { const ph = "abcn"[i], z = i === 3 ? 34 : 46; pd += lat("porc", [[0, 3.4], [2, 3.4], [2, 2.4], [4, 2.4]], [px + .4, y, z], [1, 0, 0]) + box("copper", px + 4.4, y - 2.4, z - 7, 1.6, 4.8, 9, { r: .2 }) + line("w cab", [[px + 6.4, y - 1.2, z - 6], [px + 6.4, y - 1.2, 5]]) + line("w cab", [[px + 6.4, y + 1.2, z - 6], [px + 6.4, y + 1.2, 5]]) + line("fl lv " + ph, [[px + 6.6, y, z - 6], [px + 6.6, y, 5]]); });
pd += box("copper", px + .4, y0 + 5, 11, 2, y1 - y0 - 10, 2.4, { r: .2 });
// doors folded back flat against the ends
pd += box("pad", px - 3, y1 + .6, 7, 3, 36, 55, { r: .4 }) + box("pad", px - 3, y0 - 37, 7, 3, 36, 55, { r: .4 });
pd += F("plate", y1 + 8, y1 + 26, 34, 12, .3) + F("plate", y0 - 28, y0 - 10, 34, 12, .3) + F("doorin", y1 + 3, y1 + 34, 10, 49, .2) + F("doorin", y0 - 34, y0 - 3, 10, 49, .2) + F("warn", y1 + 11, y1 + 26, 36, 12, .4) + F("warn", y0 - 26, y0 - 11, 36, 12, .4);
Y(172, 50, pd); pin("pad", [px, 67, 60]); pin("lv", [px + 4, 25, 58]);
// charger and car
{ let r = box("conc", -42, 136, 0, 22, 18, 3) + box("steel", -39, 139, 3, 16, 12, 42, { r: 1.4, b: .6 }) + poly("cscr", [[-36, 151.2, 30], [-26, 151.2, 30], [-26, 151.2, 39], [-36, 151.2, 39]]) + poly("led l-ev", [[-36, 151.3, 25], [-26, 151.3, 25], [-26, 151.3, 27], [-36, 151.3, 27]]); Y(-31, 145, r); pin("ev", [-31, 152, 20]);
  let c = ""; for (const x of [-94, -48]) c += lat("tyre", [[0, 7], [4, 7]], [x, 214, 10], [0, 1, 0]); c += box("carb", -112, 174, 9, 84, 42, 14, { r: 5, b: 1 }) + box("carglass", -92, 177, 23, 44, 36, 12, { r: 4 }) + box("carb", -90, 179, 35, 40, 32, 1.6, { r: 4 }); for (const x of [-94, -48]) c += lat("tyre", [[0, 7], [2.8, 7], [2.8, 3], [3.2, 3]], [x, 215, 10], [0, 1, 0]); c += line("cable", [[-31, 151, 20], [-26, 158, 8], [-30, 168, 7], [-36, 174, 18]]); Y(-70, 195, c); }
{ let c = ""; for (const x of [-236, -192]) c += lat("tyre", [[0, 7], [2.8, 7], [2.8, 3], [3.2, 3]], [x, 209, 10], [0, 1, 0]); let b = box("blue", -254, 168, 9, 80, 42, 14, { r: 5, b: 1 }) + box("carglass", -236, 171, 23, 42, 36, 12, { r: 4 }) + box("blue", -234, 173, 35, 38, 32, 1.6, { r: 4 }); Y(-214, 190, b + c); }
// buried runs go on the ground first
const gr = (pts) => line("trench", pts);
out.push(gr([[262, -160, .2], [262, 67, .2], [207, 67, .2]]), gr([[207, 25, .2], [224, 25, .2], [224, -20, .2], [65, -20, .2], [65, -44, .2]]), gr([[-10, -36, 3.2], [-10, 108, 3.2], [-31, 108, 3.2], [-31, 136, .2]]), gr([[-56, -36, 3.2], [-56, 72, 3.2]]), gr([[42, -20, 3.2], [42, 72, 3.2]]), gr([[42, -20, 3.2], [4, -20, 3.2], [4, -36, 3.2]]));
[-3, 0, 3].forEach((o, i) => out.push(line("fl mv " + "abc"[i], [[262 + o, -160, .3], [262 + o, 67 + o, .3], [208, 67 + o, .3]])));
["a", "b", "c", "n"].forEach((ph, i) => { const o = i * 2.6 - 3.9; out.push(line("fl lv " + ph, [[208, 25 + o, .3], [224 + o, 25 + o, .3], [224 + o, -20 + o, .3], [65 + o, -20 + o, .3], [65 + o, -44, .3]])); });
["a", "b", "c"].forEach((ph, i) => { const o = i * 2.6 - 2.6; out.push(line("fl lv ch-ev " + ph, [[-10 + o, -36, 3.3], [-10 + o, 108 + o, 3.3], [-31 + o, 108 + o, 3.3], [-31 + o, 136, .3]])); });
["a", "b", "c"].forEach((ph, i) => { const o = i * 2.6 - 2.6; out.push(line("fl lv ch-mcc " + ph, [[-56 + o, -36, 3.3], [-56 + o, 72, 3.3]]), line("fl lv ch-icp " + ph, [[4 + o, -36, 3.3], [4 + o, -20 - o, 3.3], [42 + o, -20 - o, 3.3], [42 + o, 72, 3.3]])); });

out.push(w.sorted(rooms), `<g class="cl-light">${[-269, -225, -197, -153].map((x) => box("steel", x, -70, 111, 2.4, x < -200 ? 126 : 126, 2.4, { r: .2 })).join("")}${lamp(-268, -20)}${lamp(-268, 44)}${lamp(-196, 44)}</g>`);
pin("light", [-172, 44, 80]);
out.push(box("wall", 88, -70, 3, 4, 188, 8), box("wall", -292, 114, 3, 384, 4, 8));
out.push(w.sorted(yard)); pin("svc", [72, -6, 4]);
export const shopSvg = out.join("\n");
