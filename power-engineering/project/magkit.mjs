// Bench, cores, coils and instruments shared by the three magnetics scenes. Positions are world units, z = 0 is the top of the mat.
import { world, k, G } from "./iso.mjs";
export const QW = 1000, QH = 660;
// Cores, coils, instruments, boards and tools, added to a drawing o made in world w
export function parts(o, w) {
  const { box, cyl, lat, line, poly, dots, seam, face } = w;
  // stripes that run around the visible sides of a box-shaped coil
  o.turns = (x, y, z, a, d, h, n, c = "tn") => { let s = ""; for (let i = 1; i < n; i++) { const q = z + h * i / n; s += w.path([[x + .9, y + d + .02, q], [x + a - .6, y + d + .02, q], [x + a + .02, y + d - .6, q], [x + a + .02, y + .9, q]]); } return `<path class="${c}" d="${s}"/>`; };
  o.coil = (m, x, y, z, a, d, h, n, c) => box(m, x, y, z, a, d, h, { r: 2, b: .4 }) + o.turns(x, y, z, a, d, h, n, c);
  // standing core seen from the front. legs: [x offset, width, coil?], coil = { m, o: overhang, n: turns, z0, h }
  o.frame = ({ x, y, z = 0, w: a, h, d, t, m = "ferrite", legs, gap, gm = "tape", lam, clamp }) => {
    const x0 = x - a / 2, y0 = y - d / 2, L = (X0, Z0, A, H) => { if (!lam) return ""; let s = ""; for (let i = 1; i < lam; i++) { const q = y0 + d * i / lam; s += w.path([[X0, q, Z0 + H], [X0 + A, q, Z0 + H], [X0 + A, q, Z0]]); } return `<path class="lamn" d="${s}"/>`; };
    let r = box(m, x0, y0, z, a, d, t, { r: .5 }) + L(x0, z, a, t);
    for (const [u, lw, c] of legs) { const lx = x + u - lw / 2, lh = h - 2 * t, one = (z1, h1) => box(m, lx, y0, z1, lw, d, h1, { r: .4 }) + (lam ? `<path class="lamn" d="${Array.from({ length: lam - 1 }, (_, i) => w.path([[lx + lw, y0 + d * (i + 1) / lam, z1], [lx + lw, y0 + d * (i + 1) / lam, z1 + h1]])).join("")}"/>` : "");
      if (gap && !(c && c.nogap)) { const q = (lh - gap) / 2; r += one(z + t, q) + box(gm, lx, y0, z + t + q, lw, d, gap, { r: .3 }) + one(z + t + q + gap, q); } else r += one(z + t, lh);
      if (c) for (const q of Array.isArray(c) ? c : [c]) r += o.coil(q.m || "copper", lx - q.o, y0 - q.o, z + t + (q.z0 ?? 1), lw + 2 * q.o, d + 2 * q.o, q.h ?? lh - 2, q.n || 9, q.c) + (q.lead ? w.line("lead", [[lx + lw + q.o, y0 + d + q.o - 1, z + t + (q.z0 ?? 1) + 2], [lx + lw + q.o + 5, y0 + d + q.o + 4, z + t + (q.z0 ?? 1) - 1], ...q.lead]) : ""); }
    return r + box(m, x0, y0, z + h - t, a, d, t, { r: .5, b: .3 }) + L(x0, z + h - t, a, t);
  };
  // flat ring core with a winding over part or all of it
  o.ring = (m, x, y, z, ri, ro, h, { n = 0, from = 0, to = 360, c = "tcu", lead } = {}) => { let r = `<g class="m-${m}">` + k.solidSvg(G.ringBand(0, h, ri, ro, G.frameAlong([x, y, z], [0, 0, 1]), w.P), { tone: "mid" }) + `</g>`, a = "", b = ""; for (let i = 0; i < n; i++) { const q = (from + (to - from) * i / (n - (to - from < 360 ? 1 : 0))) * Math.PI / 180, C = Math.cos(q), S = Math.sin(q), e = .7; a += w.path([[x + (ri - e) * C, y + (ri - e) * S, z + h + e], [x + (ro + e) * C, y + (ro + e) * S, z + h + e], ...(C + S > -.05 ? [[x + (ro + e) * C, y + (ro + e) * S, z]] : [])]); if (C + S < -.2) b += w.path([[x + (ri - e) * C, y + (ri - e) * S, z + h + e], [x + (ri - e) * C, y + (ri - e) * S, z + h * .35]]); } if (n) r += `<path class="${c} dk" d="${b}${a}"/><path class="${c}" d="${b}${a}"/>`; return r + (lead ? w.wire("cu", lead, "ld") : ""); };
  o.post = (x, y, z, m) => cyl(m, x, y, z, 2, 1.4, 14) + cyl("steel", x, y, z + 1.4, .9, 3, 10) + cyl(m, x, y, z + 3, 1.7, 3, 14);
  // instrument: a box whose front (+y) face carries 2D art. art(u, v) uses the lower left corner of the face as origin, v up
  o.inst = (m, x, y, z, a, d, h, art = "", q = {}) => { let r = ""; for (const [u, v] of [[3, 3], [a - 6, 3], [3, d - 6], [a - 6, d - 6]]) r += box("rubber", x + u, y + v, z, 3, 3, 1.6); r += box(m, x, y, z + 1.6, a, d, h, { r: 1.6, b: .6, inner: seam(x, y, a, d, z + 3.4) }); let v = ""; for (let i = 0; i < 6; i++) v += w.path([[x + a + .05, y + d * .25, z + h * .35 + i * h * .07], [x + a + .05, y + d * .75, z + h * .35 + i * h * .07]]); r += `<path class="vent" d="${v}"/>` + line("vent", [[x + a + .05, y + d * .25, z + h * .35], [x + a + .05, y + d * .25, z + h * .7]]) + line("vent", [[x + a + .05, y + d * .75, z + h * .35], [x + a + .05, y + d * .75, z + h * .7]]);
    if (q.handle) r += line("hndl", [[x + a * .3, y + d / 2, z + h + 1.6], [x + a * .3, y + d / 2, z + h + 6], [x + a * .7, y + d / 2, z + h + 6], [x + a * .7, y + d / 2, z + h + 1.6]]); return r + `<g transform="${face([x, y + d + .05, z + 1.6], "y")}">${art}</g>`; };
  o.screen = (u, v, a, h, d, c = "scg") => `<rect x="${u}" y="${v}" width="${a}" height="${h}" rx=".8" class="scrn"/><path class="grat" d="M${u + a / 2} ${v}V${v + h}M${u} ${v + h / 2}H${u + a}M${u + a / 4} ${v}V${v + h}M${u + a * .75} ${v}V${v + h}M${u} ${v + h / 4}H${u + a}M${u} ${v + h * .75}H${u + a}"/><path class="${c}" d="${d}"/>`;
  o.knob = (u, v, r) => `<circle cx="${u}" cy="${v}" r="${r}" class="knb"/><path class="knl" d="M${u} ${v}L${u + r * .6} ${v + r * .6}"/>`;
  o.dial = (u, v, r, l) => `<rect x="${u - r - 1}" y="${v - r * .55}" width="${2 * r + 2}" height="${r * 1.75}" rx="1" class="dlf"/><path class="dla" d="M${u - r * .8} ${v + r * .55}A${r} ${r} 0 0 0 ${u + r * .8} ${v + r * .55}"/><path class="dla" d="${[-40, -20, 0, 20, 40].map((q) => { const a = q * Math.PI / 180; return `M${(u + r * Math.sin(a)).toFixed(2)} ${(v + r * Math.cos(a)).toFixed(2)}L${(u + r * .84 * Math.sin(a)).toFixed(2)} ${(v + r * .84 * Math.cos(a)).toFixed(2)}`; }).join("")}"/><g transform="translate(${u} ${v})"><g class="needle"><path class="ndl" d="M0 0V${(r * .92).toFixed(2)}"/></g></g><circle cx="${u}" cy="${v}" r="${r * .1}" class="knb"/><text class="dlt" transform="translate(${u} ${v - r * .42}) scale(1 -1)" font-size="${r * .5}">${l}</text>`;
  o.plate = (x, y, a, z = 0) => box("inst", x, y, z, a, 5, .5, { r: .8 }) + line("rule", [[x + 2, y + 1.6, z + .55], [x + a - 2, y + 1.6, z + .55]]) + line("rule", [[x + 2, y + 3.2, z + .55], [x + a - 6, y + 3.2, z + .55]]);
  // graph paper with a pencil across it
  o.paper = (x, y, a, d, curve) => { let g = ""; for (let i = 0; i <= a; i += 4) g += `M${i} 0V${d}`; for (let i = 0; i <= d; i += 4) g += `M0 ${i}H${a}`; return box("ivory", x, y, 0, a, d, .6, { r: .4 }) + `<g transform="${face([x, y + d, .65], "z")} scale(1 -1)"><path class="gpg" d="${g}"/><path class="gpa" d="M4 ${d - 2}V4H${a - 2}"/><path class="gpc" d="${curve}"/></g>`; };
  // loose tools for the front of the bench
  o.spool = (x, y, m = "copper", r = 9, h = 13) => cyl("ivory", x, y, 0, r, 1.6, 30) + cyl(m, x, y, 1.6, r * .78, h, 30) + Array.from({ length: 5 }, (_, i) => `<g class="cob">` + o.band(x, y, r * .78, 3.4 + i * (h - 3) / 5) + `</g>`).join("") + cyl("ivory", x, y, h + 1.6, r, 1.6, 30) + poly("bore2", Array.from({ length: 21 }, (_, i) => [x + r * .28 * Math.cos(i * .3142), y + r * .28 * Math.sin(i * .3142), h + 3.25]));
  o.driver = (x, y, m = "magr") => lat("steel", [[0, 1.1], [26, 1.1]], [x, y, 3], [1, 0, 0]) + lat(m, [[0, 2], [2, 3], [17, 3], [20, 2]], [x + 26, y, 3], [1, 0, 0]);
  o.caliper = (x, y) => box("steel", x, y, 0, 58, 5, 1.2, { r: .3 }) + box("steel", x, y - 6, 0, 3, 18, 1.4, { r: .3 }) + box("steel", x + 14, y - 6, 1.2, 3, 18, 1.4, { r: .3 }) + box("instd", x + 14, y - 2, 1.4, 17, 9, 2.6, { r: .8 }) + `<g transform="${face([x + 16, y + 5.6, 4.1], "z")} scale(1 -1)"><rect width="13" height="5.500" rx=".5" class="scrn"/><path class="scg" style="stroke-width:.6" d="M3 1.400v2.700M5 1.400h2v2.700h-2M9 1.400h2l-1.500 2.700"/></g>` + `<path class="vent" d="${Array.from({ length: 12 }, (_, i) => o.path([[x + 33 + i * 2, y + 5, 1.25], [x + 33 + i * 2, y + (i % 5 ? 3.4 : 2), 1.25]])).join("")}"/>`;
  // cooling fan in a square frame, facing +y
  o.fan = (x, y, z, s) => box("blk", x, y, z, s, 6, s, { r: 1 }) + `<g transform="${face([x + s / 2, y + 6.05, z + s / 2], "y")}"><circle r="${s * .44}" class="fnh"/><g class="fan"><path class="fnb" d="${[0, 72, 144, 216, 288].map((q) => { const a = q * Math.PI / 180, R = s * .4, P = (r, b) => `${(r * Math.cos(a + b)).toFixed(2)} ${(r * Math.sin(a + b)).toFixed(2)}`; return `M${P(s * .1, 0)}L${P(R, -.2)}A${R} ${R} 0 0 1 ${P(R, .55)}Z`; }).join("")}"/></g><circle r="${s * .13}" class="knb"/></g>`;
  o.res = (x, y, z, l, m = "cera") => box(m, x, y, z, l, 5, 5, { r: 1 });
  o.block = (x, y, z, n, m = "green") => { let r = box(m, x, y, z, n * 6, 7, 7, { r: .5 }); for (let i = 0; i < n; i++) r += dots([[x + 3 + i * 6, y + 3.5, z + 7.1]], 1.1) + poly("bore2", [[x + 1.4 + i * 6, y + 7.05, z + 1.5], [x + 4.6 + i * 6, y + 7.05, z + 1.5], [x + 4.6 + i * 6, y + 7.05, z + 4.5], [x + 1.4 + i * 6, y + 7.05, z + 4.5]]); return r; };
  o.fins = (x, y, z, a, h) => box("blk", x, y, z, a, 3, h, { r: .3 }) + Array.from({ length: Math.floor(a / 4) }, (_, i) => box("blk", x + i * 4, y + 3, z, 1.2, 5, h, { r: .2 })).join("");
  // circuit board with a few parts
  o.pcb = (x, y, a, d, z = 3) => { let r = ""; for (const [u, v] of [[3, 3], [a - 3, 3], [3, d - 3], [a - 3, d - 3]]) r += cyl("brass", x + u, y + v, 0, 1.2, z, 10); r += box("pcb", x, y, z, a, d, 1.4, { r: 1.2 }); return r + dots([[x + 3, y + 3, z + 1.5], [x + a - 3, y + 3, z + 1.5], [x + 3, y + d - 3, z + 1.5], [x + a - 3, y + d - 3, z + 1.5]], .8); };
  o.trk = (pts, z = 4.5) => line("trk", pts.map(([a, b]) => [a, b, z]));
  o.elcap = (x, y, z, r, h, m = "magb") => cyl("blk", x, y, z, r, 1) + cyl(m, x, y, z + 1, r, h - 1) + line("vent", [[x - r * .5, y - r * .5, z + h + .02], [x + r * .5, y + r * .5, z + h + .02]]) + line("vent", [[x + r * .5, y - r * .5, z + h + .02], [x - r * .5, y + r * .5, z + h + .02]]);
  o.to220 = (x, y, z) => box("blk", x, y, z + 3, 7, 3, 7) + box("steel", x, y - 1, z + 3, 7, 1, 11) + [1.2, 3.5, 5.8].map((u) => line("lead", [[x + u, y + 1.5, z + 3], [x + u, y + 1.5, z]])).join("");
  return o;
}
export function bench(X = 226, Y = 124, top = 92) {
  const w = world([...k.boxCorners({ x: -X, y: -Y, w: 2 * X, d: 2 * Y, r: 0 }, -26, 26), [-X + 24, -Y + 20, top], [X - 24, -Y + 20, top]], QW, QH, 20), { box, line, dots, seam, D } = w, out = [], items = [], pins = {};
  const o = { ...w, out, items, pins };
  out.push(w.halo(-X, -Y, 2 * X, 2 * Y, 8, -26, 26)); for (const [x, y] of [[-X + 14, -Y + 12], [X - 32, -Y + 12], [-X + 14, Y - 26], [X - 32, Y - 26]]) out.push(box("rubber", x, y, -26, 18, 14, 9, { r: 3 }));
  out.push(box("bench", -X, -Y, -17, 2 * X, 2 * Y, 14, { r: 8, b: .8, inner: seam(-X, -Y, 2 * X, 2 * Y, -12, 8) + seam(-X, -Y, 2 * X, 2 * Y, -7, 8) }), box("mat", -X + 8, -Y + 8, -3, 2 * X - 16, 2 * Y - 16, 3, { r: 5 }));
  { const a = X - 14, b = Y - 14; out.push(line("groove", [[-a, -b], [a, -b], [a, b], [-a, b], [-a, -b]])); out.push(dots([[-a - 3, -b - 3], [a + 3, -b - 3], [-a - 3, b + 3], [a + 3, b + 3]], .9)); let d = ""; for (let i = -Math.floor(a / 8); i <= a / 8; i++) d += w.path([[i * 8, b, 0], [i * 8, b - (i % 5 ? 2 : 4), 0]]); out.push(`<path class="groove" d="${d}"/>`); }
  o.put = (x, y, s, z = 0) => items.push([D(x, y, z), s]);
  o.pin = (id, p) => pins[id] = w.s2(p);
  parts(o, w);
  o.done = () => ({ svg: out.join("") + w.sorted(items), pins });
  return o;
}
