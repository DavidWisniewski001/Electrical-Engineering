// Three pole-type cans on a test bench. Primary bars run overhead behind them, secondary bars in front.
import { readFileSync } from "node:fs";
import { world, k } from "./iso.mjs";
const { CONN } = new Function(readFileSync("model.js", "utf8") + readFileSync("conn.js", "utf8") + ";return {CONN}")();
export const BW = 1000, BH = 640;
const B = { x: -215, y: -82, w: 430, d: 190, r: 8 };
const w = world([...k.boxCorners({ ...B, r: 0 }, -24, 26), [-190, -60, 176], [190, -60, 176]], BW, BH, 26), { box, cyl, lat, line, poly, dots, ins, seam, band, wire, D } = w, out = [];
out.push(w.halo(B.x, B.y, B.w, B.d, 8, -24, 24));
for (const [x, y] of [[-200, -70], [185, -70], [-200, 88], [185, 88]]) out.push(box("rubber", x, y, -24, 16, 12, 8, { r: 3 }));
out.push(box("bench", B.x, B.y, -16, B.w, B.d, 13, { r: 8, b: .8, inner: seam(B.x, B.y, B.w, B.d, -12, 8) + seam(B.x, B.y, B.w, B.d, -7, 8) }), box("mat", B.x + 8, B.y + 8, -3, B.w - 16, B.d - 16, 3, { r: 5 }));
out.push(line("groove", [[-200, -66], [200, -66], [200, 94], [-200, 94], [-200, -66]]), dots([[-204, -71], [204, -71], [-204, 99], [204, 99]], .9));
// primary frame: two posts, two cross arms, four overhead bars on insulators
const PY = { A: -26, B: -38, C: -50, N: -62 }, PZ = 158;
for (const e of [-1, 1]) { const x = e * 186; out.push(box("steel", x - 9, -53, 0, 18, 18, 3), box("steel", x - 4, -48, 3, 8, 8, 139, { r: .6 }), dots([[x - 7, -36.5, 3.1], [x + 7, -36.5, 3.1]], .6)); out.push(box("steel", x - 4, -68, 142, 8, 48, 5, { r: .6 })); for (const p of "NCBA") out.push(ins(x, PY[p], 147, 9, 2.6, 3)); }
for (const p of "NCBA") out.push(box("p" + p.toLowerCase(), -196, PY[p] - 1.6, PZ - 2, 392, 3.2, 5, { r: .3 }));
// secondary frame: four low bars on standoffs, stepping forward
const SY = { a: 42, b: 54, c: 66, n: 78 }, SZ = 14, X = [-112, 0, 112];
const bars2 = () => { let r = ""; for (const e of [-1, 1]) r += box("steel", e * 176 - 5, 36, 0, 10, 50, 5, { r: .6 }); for (const p of "abcn") { for (const e of [-1, 1]) r += cyl("porc", e * 176, SY[p], 5, 2.6, 7, 14); r += box("p" + p, -190, SY[p] - 1.6, SZ - 2, 380, 3.2, 5, { r: .3 }); } return r; };
// the cans
const can = (i) => { const x = X[i]; let r = box("steel", x - 28, -24, 0, 56, 48, 3, { r: 3 }) + dots([[x - 24, 20, 3.1], [x + 24, 20, 3.1], [x - 24, -20, 3.1], [x + 24, -20, 3.1]], .8);
  let c = cyl("steel", x, 0, 3, 22, 3, 40) + lat("tank", [[0, 24], [2, 26], [70, 26], [70, 27.6], [75, 27.6], [79, 20], [80, 15]], [x, 0, 6]);
  c += w.G ?? "";
  c += [16, 66].map((z) => band(x, 0, 26, z)).join("") + `<g class="m-tank">${box("tank", x - 5, 24.4, 52, 10, 4, 5, { r: .6 })}</g>`;
  for (const dx of [-11, 11]) c += ins(x + dx, 0, 86, 22, 4.6, 5) + cyl("copper", x + dx, 0, 108, 1.7, 4, 12);
  c += lat("steel", [[0, 2.4], [3, 2.4], [4, 1]], [x, -13, 86]);
  for (const [n, dx] of [["X3", -13], ["X2", 0], ["X1", 13]]) { const y = Math.sqrt(26 * 26 - dx * dx); c += lat("porc", [[0, 3.6], [2, 3.6], [2, 2.6], [5, 2.6]], [x + dx, y - .6, 64], [0, 1, 0]) + lat("copper", [[0, 1.5], [4, 1.5]], [x + dx, y + 4.2, 64], [0, 1, 0]); }
  c += `<g transform="${w.face([x + 26.4, 0, 36], "x")} scale(-1 -1)"><rect x="-9" y="-9" width="18" height="18" rx="1.6" class="cap u${i + 1}"/><text class="capt" y="4.6">T${i + 1}</text></g>`;
  return `<g>${r}<g class="can c${i + 1}">${c}</g></g>`; };
out.push(can(0), can(1), can(2), bars2());
// ground strap from a bar to the ground lug, one version for each grounded bar
out.push(box("copper", 194, 82, 0, 12, 12, 3, { r: .5 }), dots([[200, 88, 3.2]], 1));
for (const p of ["n", "b"]) out.push(`<g class="gnd g-${p}">${line("strapc", [[186, SY[p], SZ + 3.4], [200, SY[p], SZ + 3.4], [200, 88, SZ + 3.4], [200, 88, 3]])}</g>`);
// jumpers for every connection. Each leaves its terminal, rises (or runs out) clear of the other bars and drops on its own bar.
const up = (x, p, ph, n, c = "") => wire(ph, [[x, 0, 112], [x, 0, PZ + 12 + n], [x, PY[p], PZ + 12 + n], [x, PY[p], PZ + 3]], "jp " + ph + c), dn = (x, y0, p, ph, n, c = "") => wire(ph, [[x, y0, 64], [x, SY[p], 64], [x, SY[p], SZ + 3]], "jp " + ph + c);
for (const c of CONN) { let r = ""; c.units.forEach((u, i) => { const x = X[i];
  r += up(x - 11, u[1], "k" + (i + 1), 0, " back") + up(x + 11, u[0], "k" + (i + 1), 0);
  r += dn(x - 13, 31, u[3], "k" + (i + 1), 0, " back"); if (u[4]) r += dn(x, 34.8, u[4], "n", 0); r += dn(x + 13, 31, u[2], "k" + (i + 1), 0); });
  out.push(`<g class="jset" data-c="${c.id}">${r}</g>`); }
const L = (t, p, a = "middle", cls = "") => { const [x, y] = w.s2(p); return `<g class="blab ${cls}" data-x="${x}" data-y="${y}"><text text-anchor="${a}">${t}</text></g>`; };
export const benchSvg = out.join("\n");
export const benchLabels = ["A", "B", "C", "N"].map((p) => L(p, [-205, PY[p], PZ], "end", "bl P" + p)).join("") + ["a", "b", "c", "n"].map((p) => L(p, [-199, SY[p], SZ - 3], "end", "bl S" + p)).join("") + X.map((x, i) => L("H2", [x - 11, 6, 90], "end", "tm c" + (i + 1)) + L("H1", [x + 11, 6, 90], "start", "tm c" + (i + 1)) + L("X3", [x - 13, 30, 52], "middle", "tm c" + (i + 1)) + L("X1", [x + 13, 30, 52], "middle", "tm c" + (i + 1))).join("");
