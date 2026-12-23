/* Figures for the Magnetics design page, one per part of mparts2.js */
// a demonstration board: green circuit board with power terminals, a transistor and a diode that light in turn
const demoBoard = (o, x, y, a, d) => { const { put, box } = o; put(x, y, o.pcb(x, y, a, d, 4) + o.trk([[x + 8, y + 8], [x + a - 8, y + 8]], 5.45) + o.trk([[x + 8, y + d - 8], [x + a - 8, y + d - 8]], 5.45)); return 5.4; };
const trans = (o, x, y, z, on, l) => o.fins(x - 5, y - 6, z, 17, 17) + o.to220(x, y + 3, z - 1) + (on ? o.glow([x + 3.5, y + 6.1, z + 5.5], 6, "#6fe39b", .35) + o.on([x + 3.5, y + 6.1, z + 5.5], "y", '<circle r="1.6" fill="#b9ffd6"/>') : o.on([x + 3.5, y + 6.1, z + 5.5], "y", '<circle r="1.6" fill="#24363d"/>'));
const diod = (o, x, y, z, on) => o.lat(on ? "magr" : "blk", [[0, 2.8], [9, 2.8]], [x, y, z + 3.4], [1, 0, 0]) + o.lat("steel", [[0, 2.9], [1.6, 2.9]], [x + 6.4, y, z + 3.4], [1, 0, 0]) + o.line("lead", [[x, y, z + 3.4], [x - 3, y, z + 3.4], [x - 3, y, z]]) + (on ? o.glow([x + 4, y + 3, z + 3.4], 7, "#ff9d7a", .32) : "");
const gapDepth = (s) => { const c = MG.ETD49; return c.lc / MG.uopt(s.B, c.lc, 1, s.P, .8, c.Wa, c.mlt) * 1e3; };
Object.assign(FIGS, {
size: { t: "Pick the smallest core that fits", h: "Drag to change the inductance", x: [98, 54, 74], r: (s) => { const A = MG.ApInd(s.L * s.I ** 2, .25, .8, s.T), c = MG.SIZES.find((q) => q.Ap >= A); return c ? "Smallest that fits: " + c.n : "Bigger than all of these"; },
  b(o, s) {
    const { box, line, put, live, cyl, dots } = o, A = MG.ApInd(s.L * s.I ** 2, .25, .8, s.T), k = MG.SIZES.findIndex((q) => q.Ap >= A); let x = -88;
    put(-90, -30, box("steel", -92, -34, 0, 172, 40, 5, { r: 2, b: .6 }) + [-88, 76].map((a) => o.bolt(a, -30, 5)).join("")); const cs = [];
    MG.SIZES.forEach((q, i) => { const w = 13.6 * (q.Ap * 1e8) ** .25 * 1.12, on = i === k, cx = x + w / 2, d = w * .5; cs.push(cx); const c = on ? "#e3bb55" : i < k || k < 0 ? "#46535a" : "#6f8089"; const f = o.frame({ x: cx, y: -14, z: 7, w, h: w * 1.02, d, t: w * .2, m: "dyn", legs: [[-w * .41, w * .18], [0, w * .3, { m: "copper", o: w * .1, n: 6, h: w * .5, z0: w * .05 }], [w * .41, w * .18]] }).replace(/m-dyn"/g, `m-dyn" style="${dyeCss(c)}"`);
      put(cx, -14 + i * .2, box("blk", x - 2, -30, 5, w + 4, 32, 2, { r: 1 }) + f + o.on([cx, 6.05, 0], "y", o.tag(-w * .42, .9, "", 3)) + o.say([cx, 2.05, 5.2], "y", "", 3)); put(cx, 11, box(on ? "tape" : "inst", x, 8, 0, w, 9, 1.4, { r: 1 }) + o.say([cx, 14.4, 1.45], "z", q.n, 5)); x += w + 5.6; });
    // pointer carriage on a rod
    const px = k < 0 ? 84 : cs[k]; put(0, 27, o.rail(-88, 84, 33, 5, 3) + o.stop(84, 33, 5, 3)); live(px, 28, (t) => box("brass", px - 7, 27, 2, 14, 12, 7, { r: 1.4, b: .5 }) + o.knobz(px, 33, 9, 4, 4, "blk", t * .2) + o.poly("ndr", [[px - 3.6, 27, 9.05], [px + 3.6, 27, 9.05], [px, 20 - sin(t * 2) * .6, 9.05]]), 6);
  } },
perm: { t: "Grinding the gap into the middle leg", h: "Drag to change the heat it can shed", x: [92, 58, 102], r: (s) => { const u = MG.ETD49.lc * 1e3 / gapDepth(s); return "Gap " + fmt(gapDepth(s), 2) + " mm, µ " + fmt(u); },
  b(o, s) {
    const { box, cyl, lat, line, put, live, dots, poly } = o, g = gapDepth(s), d = clamp(g * 3, .6, 15), z = 12, cx = -10;
    put(-20, -30, box("steel", -70, -30, 0, 122, 52, 7, { r: 2, b: .6 }) + [-22, -8, 6].map((y) => line("slot", [[-68, y, 7.05], [50, y, 7.05]])).join("") + [[-66, -26], [48, -26], [-66, 18], [48, 18]].map(([a, b]) => o.bolt(a, b, 7)).join(""));
    // half core lying with its legs up on a magnetic chuck
    const Y = -18, D = 30, H = 26; put(cx, 0, box("blk", cx - 40, Y - 3, 7, 80, D + 6, 5, { r: 1 }) + box("ferrite", cx - 36, Y, z, 72, D, 11, { r: .6 }) + box("ferrite", cx - 36, Y, z + 11, 12, D, H, { r: .4 }) + box("ferrite", cx - 11, Y, z + 11, 22, D, H - d, { r: .4 }) + box("ferrite", cx + 24, Y, z + 11, 12, D, H, { r: .4 }) + line("yell", [[cx - 24, Y + D, z + 11 + H], [cx + 24, Y + D, z + 11 + H]]) + poly("lz", [[cx - 11, Y + D, z + 11 + H - d], [cx + 11, Y + D, z + 11 + H - d], [cx + 11, Y, z + 11 + H - d], [cx - 11, Y, z + 11 + H - d]]));
    const zt = z + 11 + H - d, R = 17, zc = zt + R; // wheel just touching the leg
    put(cx, -34, box("instd", cx - 16, -54, 0, 32, 18, 84, { r: 3, b: .8 }) + dots([[cx - 12, -35.9, 80], [cx + 12, -35.9, 80], [cx - 12, -35.9, 60], [cx + 12, -35.9, 60]], 1.1));
    put(cx, -30, lat("steel", [[0, 4], [30, 4]], [cx, -36, zc], [0, 1, 0]) + box("inst", cx - 11, -38, zc - 11, 22, 27, 22, { r: 2, b: .6 }), 30);
    live(cx, 2, (t) => lat("cera", [[0, R - .6], [.6, R], [7.4, R], [8, R - .6]], [cx, -7, zc], [0, 1, 0]) + o.on([cx, 1.05, zc], "y", `<g transform="rotate(${(-t * 220 % 360).toFixed(0)})">${[0, 60, 120, 180, 240, 300].map((a) => `<path class="lamn" d="M0 7L0 15" transform="rotate(${a})"/>`).join("")}<circle r="6" fill="#d9503f" stroke="#4a1a12" stroke-width=".5"/><path d="M-2.4 0H2.4M0 -2.4V2.4" stroke="#f3f0e6" stroke-width=".9"/></g>`) + Array.from({ length: 6 }, (_, i) => { const u = (t * 1.6 + i / 6) % 1, x = cx + 2 + u * 26, zz = zt + 2 + 16 * u - 22 * u * u; return `<path d="${o.path([[x, 2, zz], [x + 3.4, 2, zz + 1.4 - 3 * u]])}" stroke="#ffd447" stroke-width="1.3" stroke-linecap="round" opacity="${(1 - u).toFixed(2)}"/>`; }).join(""), 40);
    o.meter(60, -36, 50, 19, "mm", Math.min(1, g / 5)); put(66, 10, box("instd", 50, 0, 0, 34, 28, 8, { r: 2, b: .6 }) + o.knobz(67, 14, 8, 10, 6, "blk", -2.2 + g * .8) + o.knobz(67, 14, 14, 3, 4, "steel", 0));
    o.lcdBox(-20, 26, 60, 16, 18, [["", "µ " + fmt(MG.ETD49.lc * 1e3 / g) + ", " + fmt(g, 2) + " mm"]]); put(-68, 26, box("ferrite", -84, 22, 0, 34, 14, 5, { r: .5 }) + [-84, -72.5, -56].map((x, i) => box("ferrite", x, 22, 5, i === 1 ? 11 : 6, 14, 10, { r: .3 })).join(""));
  } },
heat: { t: "Core in a stream of air", h: "Drag to change the total loss", x: [98, 54, 88], fan: (s) => 60 + s.h * 24, r: (s) => fmt(40 + riseOf(s.V * 1e-6, s.h) * s.P) + " °C in a 40 °C room",
  b(o, s) {
    const { box, line, put, live, cyl, dots } = o, T = 40 + riseOf(s.V * 1e-6, s.h) * s.P, k = clamp((T - 40) / 130, 0, 1), w = clamp(8.8 * s.V ** (1 / 3), 11, 50), c = ramp3(k), x = 0;
    put(-60, -14, box("blk", -84, -34, 0, 22, 56, 5, { r: 2 }) + `<g transform="">` + o.box("blk", -80, -30, 5, 10, 48, 48, { r: 2 }) + `</g>` + o.on([-69.95, -6, 29], "x", `<circle r="21" class="fnh"/><g class="fan"><path class="fnb" d="${[0, 60, 120, 180, 240, 300].map((q) => { const a = q * PI / 180, P = (r, b) => `${(r * cos(a + b)).toFixed(2)} ${(r * sin(a + b)).toFixed(2)}`; return `M${P(4, 0)}L${P(19, -.2)}A19 19 0 0 1 ${P(19, .5)}Z`; }).join("")}"/></g><circle r="6" class="knb"/><path d="M-21 0H21M0 -21V21M-15 -15L15 15M-15 15L15 -15" stroke="#aebcc2" stroke-width=".7"/><circle r="13" fill="none" stroke="#aebcc2" stroke-width=".7"/>`));
    put(0, -10, box("blk", -40, -32, 0, 76, 50, 3, { r: 3 }) + [[-35, -27], [31, -27], [-35, 13], [31, 13]].map(([a, b]) => o.bolt(a, b, 3)).join("") + [[-10, -16], [10, -16], [-10, 2], [10, 2]].map(([a, b]) => cyl("ivory", a, b, 3, 2.4, 9, 12)).join("") + box("ivory", -26, -24, 12, 52, 34, 2, { r: 1 }));
    put(1, -6, o.frame({ x, y: -7, z: 14, w, h: w, d: w * .55, t: w * .19, m: "dyn", legs: [[-w * .41, w * .18], [0, w * .3, { m: "copper", o: w * .1, n: 8, h: w * .55, z0: w * .03 }], [w * .41, w * .18]] }).replace(/m-dyn"/g, `m-dyn" style="${dyeCss(c)}"`));
    live(2, 12, (t) => { let a = ""; const sp = s.h / 12; for (let i = 0; i < 7; i++) { const y = -26 + i * 6.5, z = 22 + (i * 17) % 26, u = (t * sp * .5 + i * .37) % 1, x0 = -62 + u * 110, hot = x0 > 0 ? k : 0; a += `<path d="${o.path(Array.from({ length: 8 }, (_, j) => [x0 + j * 3, y + sin(j * .6 + t) * .8, z + hot * (x0 + j * 3) * .14]))}" fill="none" stroke="${blend("#bfe4f2", "#ff6f59", hot)}" stroke-width="1.7" stroke-linecap="round" opacity="${(sin(u * PI) * .8).toFixed(2)}"/>`; } return a; }, 10);
    if (k > .15) live(3, -5, (t) => Array.from({ length: 4 }, (_, i) => { const u = (t * .3 + i / 4) % 1, x0 = -w * .3 + i * w * .2, z0 = 16 + w + u * 14; return `<path class="redl" opacity="${(sin(u * PI) * k).toFixed(2)}" d="${o.path([0, 1, 2, 3, 4, 5, 6].map((j) => [x0 + sin(j + t * 2) * 1.2 + u * s.h * .4, -7, z0 + j * 1.6]))}"/>`; }).join(""), 60);
    put(56, -30, box("blk", 47, -39, 0, 18, 18, 3, { r: 2 }) + o.tube(56, -30, 3, 4.4, 58, T / 200) + box("ivory", 62.5, -33, 3, 2, 8, 64, { r: .3 }) + Array.from({ length: 11 }, (_, i) => line("rule", [[64.55, -32.6, 5 + i * 5.8], [64.55, i % 5 ? -30 : -27, 5 + i * 5.8]])).join(""));
    o.lcdBox(52, 0, 38, 22, 26, [["", fmt(T) + " °C"], ["", W3(s.P)]], { jack: 0 }); put(40, 26, o.cable([[w * .2, 2, 16], [30, 14, 1], [44, 26, .6], [70, 28, .6], [70, 22.5, 3]], "sig"));
    put(-40, 28, box("instd", -70, 22, 0, 44, 18, 7, { r: 2, b: .6 }) + o.knobz(-58, 31, 7, 6, 5, "blk", -2 + s.h * .13) + dots([[-44, 31, 7.1], [-38, 31, 7.1], [-32, 31, 7.1]], 1.3));
  } },
buck: { t: "Buck converter board", h: "Drag to change the inductance", x: [96, 58, 98], r: (s) => { const b = MG.buck(s); return "Ripple " + A3(b.dI) + " on 20 A"; },
  b(o, s) {
    const { box, cyl, line, put, live } = o, b = MG.buck(s), D = b.D, on = (t) => per(t) < D, I = ripple(D, b.dI, 20), mx = 20 + Math.max(b.dI, 4) * .9, mn = 20 - Math.max(b.dI, 4) * .9;
    const c = o.scope(-88, -54, 78, 54, "Inductor current", { d: 22 }); live(...c.at, (t) => o.trace(c, (u) => (I((u * 2) % 1) - 20) / (mx - 20) * .9, "scr", (t / TAU / 2) % 1) + o.trace(c, () => 0, "grat"));
    const z = demoBoard(o, -72, -16, 142, 54); live(-54, 0, (t) => trans(o, -58, -4, z, on(t))); live(-28, 12, (t) => diod(o, -30, 14, z, !on(t)));
    put(4, 6, o.frame({ x: 6, y: 8, z, w: 44, h: 38, d: 20, t: 8, gap: 4, legs: [[-18.5, 7], [0, 13, { m: "copper", o: 5, n: clamp(b.N, 2, 24), h: 20, c: "tn tk", nogap: 1 }], [18.5, 7]] }));
    live(5, 9, (t) => `<g opacity="${(.2 + .8 * (I(per(t)) - mn) / (mx - mn)).toFixed(2)}">` + [-18.5, 18.5].map((u) => line("fl cf", [[6, 18.2, z + 4], [6 + u, 18.2, z + 4], [6 + u, 18.2, z + 34], [6, 18.2, z + 34]])).join("") + `</g>`);
    put(44, 6, o.elcap(44, 2, z, 6.5, 19) + o.elcap(44, 19, z, 6.5, 19)); put(-68, 20, o.block(-70, 22, z, 2) ); put(62, 14, o.block(55, 27, z, 2, "green") + o.res(52, -10, z, 14, "cera"));
    live(-71, -15, (t) => line("fl cu", on(t) ? [[-64, 26, z + .1], [-64, 32, z + .1], [66, 32, z + .1], [66, -8, z + .1], [-64, -8, z + .1], [-64, 26, z + .1]].reverse() : [[-22, 14, z + .1], [-22, 32, z + .1], [66, 32, z + .1], [66, -8, z + .1], [-22, -8, z + .1], [-22, 14, z + .1]].reverse()), -10);
    o.lcdBox(14, -52, 30, 18, 20, [["", "12 V"]], { m: "magr" }); o.lcdBox(52, -52, 34, 18, 20, [["", "6 V out"]]); put(-30, -26, o.cable([[29, -33, 3], [29, -24, .6], [-78, -24, .6], [-78, 25, .6], [-70, 25, 7]]) + o.cable([[72, -33, 3], [78, -20, .6], [78, 30, .6], [68, 30, 7]]));
  } },
choke: { t: "Winding a powder ring", h: "Drag to change the load current", x: [92, 58, 96], r: (s) => { const b = MG.fwdL(s); return b.N + " turns, best µ " + fmt(b.uo); },
  b(o, s) {
    const { box, cyl, lat, line, put, live, dots } = o, b = MG.fwdL(s), cx = -18, cy = 2, z = 26, n = clamp(Math.round(b.N / 6), 3, 40), full = clamp(b.uo / 100, 0, 1), sat = b.umax < 60;
    put(-20, -30, box("instd", -72, -36, 0, 110, 74, 7, { r: 4, b: .8 }) + [[-66, -30], [32, -30], [-66, 32], [32, 32]].map(([a, c]) => o.bolt(a, c, 7, 2.1)).join("") + [0, 1, 2, 3].map((i) => line("vent", [[-60, 39 - 1 + .05, 2 + i], [-40, 38.05, 2 + i]])).join(""));
    // three rollers hold the ring, a shuttle carries the wire through it
    put(cx, cy - 20, [[-28, 4], [28, 4], [0, -28]].map(([a, c]) => cyl("steel", cx + a, cy + c, 7, 2, 12, 12) + cyl("rubber", cx + a, cy + c, 19, 5, 14, 22)).join("") + cyl("blk", cx, cy, 7, 12, 3, 26) + cyl("steel", cx, cy, 10, 4, 10, 16));
    const ring = o.ring("powder", cx, cy, z - 4, 12, 24, 13, { n, from: 72, to: 72 - 320 * n / 41 }), gr = Array.from({ length: 50 }, (_, i) => { const a = i * 2.4, q = 13 + (i * 37) % 11; return [cx + q * cos(a), cy + q * sin(a), z + 9.1]; }); put(cx, cy, ring.replace('<path class="tcu dk"', o.dots(gr, .7) + '<path class="tcu dk"'), 10);
    live(cx + 1, cy + 1, (t) => line("fl cf", o.circ(cx, cy, z + 9.3, 18, 40)), 24);
    const sx = cx, R = 17, yc = cy + 18, zc = z + 2.5; live(cx + 6, cy + 20, (t) => { const vis = (v) => v[2] > z + 9 || v[1] > cy + 24.5, p = o.circX(sx, yc, zc, R, 64), i0 = p.findIndex((v, i) => vis(v) && !vis(p[(i + 63) % 64])), arc = []; for (let i = 0; i < 64; i++) { const v = p[(i0 + i) % 64]; if (vis(v)) arc.push(v); else break; } const a = t * 1.7, q = [sx, yc + R * cos(a), zc + R * sin(a)]; return `<g fill="none" stroke-linecap="butt"><path d="${o.path(arc)}" stroke="#26343a" stroke-width="7"/><path d="${o.path(arc)}" stroke="#d9a34c" stroke-width="4.6"/></g>` + (vis(q) ? o.ball("copper", q, 2.8) : ""); }, 40);
    put(40, -30, cyl("steel", 40, -44, 0, 2.2, 74, 14) + lat("ivory", [[0, 12], [2, 12]], [34, -44, 70], [1, 0, 0]) + lat("copper", [[0, 9], [14, 9]], [36, -44, 70], [1, 0, 0]) + lat("ivory", [[0, 12], [2, 12]], [50, -44, 70], [1, 0, 0]) + line("lead", [[43, -36, 66], [sx, yc, zc + R]]));
    o.lcdBox(46, -26, 40, 24, 30, [["", b.N + " turns"], ["", A3(s.I)]]); o.meter(56, 34, 32, 14, sat ? "too full" : "flux", 60 / Math.max(b.umax, 1) * .8, { red: .8 });
    put(-70, 22, o.spool(-80, 12, "copper", 7, 10)); 
  } },
fly: { t: "Flyback: fill the gap, then empty it", h: "Drag to change the output power", x: [96, 58, 98], r: (s, t) => { const b = MG.fly(s); return (per(t) < b.D ? "Storing" : "Delivering") + ", " + (b.cont ? "continuous" : "discontinuous"); },
  b(o, s) {
    const { box, cyl, line, put, live, poly } = o, b = MG.fly(s), D = b.D, lo = b.cont ? 1 - b.y : 0, D2 = b.cont ? 1 - D : Math.min(1 - D, 1 - D), E = (u) => { const i = u < D ? lo + (1 - lo) * u / D : Math.max(0, 1 - (1 - lo) * (u - D) / (1 - D)); return i; };
    const c = o.scope(-88, -54, 78, 56, "Primary, then secondary", { d: 22 }); live(...c.at, (t) => { const u0 = (t / TAU / 2) % 1; return o.trace(c, (u) => { const q = (u * 2) % 1; return q < D ? -.8 + 1.6 * E(q) : -.8; }, "scy") + o.trace(c, (u) => { const q = (u * 2) % 1; return q < D ? -.8 : -.8 + 1.6 * E(q); }, "scr", u0); });
    const z = demoBoard(o, -74, -16, 120, 56), zm = z + 23; live(-56, 14, (t) => trans(o, -60, 8, z, per(t) < D)); live(24, 24, (t) => diod(o, 26, 26, z, per(t) >= D && E(per(t)) > .01));
    put(-10, 2, o.frame({ x: -4, y: 2, z, w: 56, h: 46, d: 24, t: 9, legs: [[-23.5, 9], [0, 16, [{ m: "tape", o: 6, n: 7, h: 9, z0: .5 }, { m: "copper", o: 6, n: 4, h: 9, z0: 18.5, c: "tn tk" }]], [23.5, 9]], gap: 5 }));
    live(-9, 3, (t) => { const e = E(per(t)) ** 2, y = 14.1; return `<g opacity="${(.08 + .92 * e).toFixed(2)}">` + poly("gapg", [[-12, 8.1, zm - 2.5], [4, 8.1, zm - 2.5], [4, 8.1, zm + 2.5], [-12, 8.1, zm + 2.5]].map(([a, , q]) => [a, 14.05, q])) + [-32, 15].map((x) => poly("gapg", [[x, 14.05, zm - 2.5], [x + 9, 14.05, zm - 2.5], [x + 9, 14.05, zm + 2.5], [x, 14.05, zm + 2.5]])).join("") + `</g><g opacity="${(.2 + .8 * Math.sqrt(e)).toFixed(2)}">` + [-27.5, 19.5].map((x) => line("fl cf", [[-4, y, z + 4.5], [x, y, z + 4.5], [x, y, z + 41], [-4, y, z + 41]])).join("") + `</g>`; });
    put(-62, 30, o.block(-70, 30, z, 3)); put(36, 0, o.elcap(37, -4, z, 6.5, 20) + o.elcap(37, 12, z, 6.5, 20, "blk"));
    // one glass column for the energy waiting in the gap
    put(66, -26, box("blk", 54, -38, 0, 24, 24, 4, { r: 2 })); live(66.5, -25, (t) => o.tube(66, -26, 4, 8, 52, E(per(t)) ** 2, "#ffe27a")); o.lcdBox(52, 4, 38, 26, 28, [["", W3(s.P)], ["", A3(b.Ipk) + " peak"]]);
    put(48, 20, o.cable([[37, 20, z], [46, 34, .6], [70, 36, .6], [70, 30.5, 3]]));
  } },
kv: { t: "Volts from one turn", h: "Click to change the wave", x: [96, 58, 84], r: (s) => "Waveform factor " + fmt(MWAVE[s.k].k(s.D), 2),
  b(o, s) {
    const { box, cyl, line, put, live, dots } = o, w = MWAVE[s.k], k = w.k(s.D), vt = k * s.f * 1e-3, mx = Math.max(1.42, s.k === "fwd" ? s.D / (1 - s.D) : 1), n = clamp(Math.round(120 / vt), 1, 24);
    const c = o.scope(-88, -54, 82, 46, "Voltage and flux", { d: 24 }); live(...c.at, (t) => { const u0 = (t / TAU / 2) % 1; return o.trace(c, (u) => w.v((u * 2) % 1, s.D) / mx * .85, "scy", u0, 160) + o.trace(c, (u) => { const b = w.b((u * 2) % 1, s.D); return (s.k === "fwd" ? b * 2 - 1 : b) * .6; }, "scb", u0); });
    put(30, -10, box("blk", 6, -32, 0, 72, 52, 4, { r: 3, b: .5 }) + [[11, -27], [73, -27], [11, 15], [73, 15]].map(([a, b]) => o.bolt(a, b, 4)).join("") + o.frame({ x: 42, y: -6, z: 4, w: 60, h: 56, d: 20, t: 11, m: "lamst", lam: 10, legs: [[-24.5, 11, { m: "tape", o: 4, n, h: 30 }], [24.5, 11]] }));
    // a single heavy loop of copper round the right leg
    const lp = [[59, 6.5, 33], [75, 6.5, 33], [75, -18, 33]]; put(66, 6, `<g fill="none" stroke-linejoin="round" stroke-linecap="round"><path d="${o.path(lp)}" stroke="#4a2513" stroke-width="7"/><path d="${o.path(lp)}" stroke="#d9854a" stroke-width="5"/></g>` + o.cable([[64, 6.8, 33], [64, 22, 14], [66, 30, .6], [70, 34, 2]]));
    live(43, -4, (t) => { const b = w.b(per(t), s.D), a = Math.abs(b); return `<g opacity="${(.12 + .88 * a).toFixed(2)}">` + line("fl cf", (b >= 0 ? (q) => q : (q) => q.reverse())([[17.5, 4.2, 54], [66.5, 4.2, 54], [66.5, 4.2, 9.5], [17.5, 4.2, 9.5]])) + `</g>`; });
    o.meter(70, 34, 32, 14, "V/turn", clamp((Math.log10(vt) + 2) / 5, 0, 1)); o.lcdBox(-24, 22, 46, 20, 26, [["", si(vt, "V") + " a turn"], ["", hz(s.f)]]);
    put(-60, 12, box("instd", -84, 2, 0, 46, 32, 8, { r: 3, b: .7 }) + o.knobz(-72, 18, 8, 7, 6, "blk", -2 + Math.log10(s.f / 50) * 1.1) + o.knobz(-52, 18, 8, 5, 5, "blk", -2 + s.D * 4) + dots([[-80, 6, 8.1], [-42, 6, 8.1], [-80, 30, 8.1], [-42, 30, 8.1]], 1)); put(-30, 6, o.cable([[-38, 18, 3], [-14, 16, .6], [0, 12, .6], [13, 9, 12]]));
  } },
pf: { t: "Same load, different transformer", h: "Click to change the rectifier", x: [96, 58, 98], r: (s) => fmt(RECT[s.k].va, 2) + " VA for each watt",
  b(o, s) {
    const { box, cyl, line, put, live, dots, lat } = o, q = RECT[s.k], w = 40 * (q.va / 2) ** .25 * (1 + (q.va - 2) * .12), half = s.k === "half", none = s.k === "sine", ct = !half && !none;
    // platform scale carries the transformer
    const px = -26; put(px, -24, box("instd", px - 40, -38, 0, 80, 56, 8, { r: 4, b: .8 }) + box("steel", px - 34, -33, 8, 68, 44, 3, { r: 2, b: .5 }) + [[-29, -28], [29, -28], [-29, 6], [29, 6]].map(([a, b]) => o.bolt(px + a, b, 11, 1.3)).join(""));
    put(px, -9, o.frame({ x: px, y: -11, z: 11, w: w * 1.25, h: w * 1.15, d: w * .5, t: w * .2, m: "lamst", lam: 9, legs: [[-w * .53, w * .19], [0, w * .32, [{ m: "tape", o: w * .12, n: 7, h: w * .3, z0: 1 }, { m: "copper", o: w * .12, n: 6, h: w * .3, z0: w * .38 }]], [w * .53, w * .19]] }));
    o.meter(-82, -14, 40, 14.5, "VA", q.va / 4);
    // rectifier board
    const z = demoBoard(o, 18, -34, 44, 46); const w2 = (t, i) => { const p = sin(t) >= 0; return none ? false : half ? i === 0 && p : i === 0 ? p : !p; };
    live(38, -10, (t) => none ? o.line("jump", [[30, -18, z + .6], [50, -18, z + .6]]) : diod(o, 34, -20, z, w2(t, 0)) + (ct ? diod(o, 34, -4, z, w2(t, 1)) : "")); if (s.k === "cti") put(48, 4, o.ring("powder", 40, 4, z, 3.4, 7.4, 6, { n: 9, from: -150, to: 150 }));
    // waveform on a scope and the lamp load
    const lx = 78; live(lx, 0, (t) => { const v = none ? Math.abs(sin(t)) : half ? Math.max(0, sin(t)) : s.k === "cti" ? 1 : Math.abs(sin(t)); return o.lampz(lx, -2, 0, 9, .25 + .7 * v); });
    const c = o.scope(28, 18, 58, 26, "Secondary current", { d: 18, side: 0 }); live(c.at[0], c.at[1], (t) => o.trace(c, (u) => { const a = sin(TAU * u * 2); return .85 * (none ? a : half ? Math.max(0, a) * 1 : s.k === "ctr" ? Math.max(0, a) : a > 0 ? .7 : 0); }, "scr", (t / TAU / 2) % 1));
    put(4, 14, o.cable([[px + 14, 2, 20], [px + 30, 22, .6], [10, 22, .6], [10, -14, .6], [18, -14, 5]]) + (ct ? o.cable([[px + 6, 2, 20], [px + 22, 27, .6], [15, 27, .6], [15, -2, .6], [18, -2, 5]]) : "") + o.cable([[62, -10, 5], [68, -8, .6], [72, -4, .6]])); o.lcdBox(-62, 24, 54, 18, 18, [["", fmt(q.va, 2) + " kVA"]]);
  } },
bopt: { t: "Weighing copper loss against core loss", h: "Click to change the design", x: [92, 56, 108], r: (s) => { const q = MG.trade(s.k === "lo" ? 50 : 5e4, s.B); return s.B > q.bs ? "Saturated" : "Total " + W3(q.cu + q.fe); },
  b(o, s) {
    const { box, cyl, lat, line, put, live, ball, dots } = o, q = MG.trade(s.k === "lo" ? 50 : 5e4, s.B), a0 = clamp(Math.log(q.fe / q.cu) * .1, -.24, .24), Zp = 74, L = 54, sat = s.B > q.bs;
    put(-4, -8, box("blk", -30, -26, 0, 52, 36, 5, { r: 4, b: .7 }) + [[-25, -21], [17, -21], [-25, 5], [17, 5]].map(([a, b]) => o.bolt(a, b, 5)).join("") + lat("brass", [[0, 9], [3, 9], [5, 5], [8, 4], [60, 3], [62, 5], [66, 5], [68, 3]], [-4, -8, 5]));
    const wt = (v) => clamp(5 + 4.4 * Math.log10(v + 1), 3, 22);
    live(-4, -7, (t) => { const A = a0 + .014 * sin(t * 1.4), C = cos(A), S = sin(A), e = (u) => [-4 + u * C, -8, Zp + u * -S]; let r = `<g fill="none" stroke-linecap="round"><path d="${o.path([e(-L), e(L)])}" stroke="#4a3a14" stroke-width="7"/><path d="${o.path([e(-L), e(L)])}" stroke="#d3a94c" stroke-width="4.6"/></g>` + ball("brass", [-4, -8, Zp], 4) + line("ndl2 bg", [[-4, -4, Zp], [-4 - S * 30, -4, Zp - 30 * C]]) + o.on([-4, -3.9, Zp - 30], "y", `<path class="dla" d="M-12 1A32 32 0 0 1 12 1M0 -1V-4M-6 -.4V-3M6 -.4V-3" style="stroke:#f3f0e6"/>`);
      for (const [u, m, v, tag] of [[-L, "copper", q.cu, "copper"], [L, "magr", q.fe, "core"]]) { const p = e(u), zp = p[2] - 44, h = wt(v); r += ball("steel", p, 2.2) + [[-13, 0], [9, -10], [9, 10]].map(([x, y]) => line("cord", [p, [p[0] + x, -8 + y, zp + 2]])).join("") + lat("brass", [[0, 5], [1, 14], [2.4, 15]], [p[0], -8, zp]) + cyl(m, p[0], -8, zp + 2.4, 5 + h * .27, h, 26) + cyl(m, p[0], -8, zp + 2.4 + h, 2.6, 2.4, 14) + (h > 13 ? o.on([p[0], -8 + 5 + h * .27 + .2, zp + 3.6 + h * .3], "y", `<text class="eng" transform="scale(1 -1)" font-size="${clamp(h * .34, 3.4, 5.4).toFixed(1)}">${tag}</text>`) : ""); } return r; }, 60);
    o.lcdBox(-86, 18, 46, 22, 26, [["", "Copper " + W3(q.cu)], ["", "Core " + W3(q.fe)]]); o.lcdBox(-14, 20, 44, 20, 20, [["", sig(s.B, 2) + " T"]]); 
    put(62, 18, o.ring("dyn", 62, 22, 0, 9, 19, 11, { n: 14, from: -140, to: 60 }).replace("m-dyn", 'm-dyn" style="' + dyeCss(sat ? "#d9503f" : s.k === "lo" ? "#93a5ac" : "#55626a")) + (sat ? "" : "") + line("fl cf", o.circ(62, 22, 11.2, 14, 40)));
  } },
rect: { t: "50 Hz rectifier transformer", h: "Drag to change the output power", x: [98, 58, 96], r: (s) => fmt(MG.rect({ P: s.P }).VA) + " VA of windings",
  b(o, s) {
    const { box, cyl, line, put, live, dots, poly } = o, b = MG.rect({ P: s.P }), w = clamp(52 * (b.A2 / 979e-8) ** .25, 28, 66), cx = -34;
    put(cx, -26, box("blk", cx - 48, -40, 0, 96, 62, 4, { r: 3, b: .5 }) + [[-43, -35], [43, -35], [-43, 17], [43, 17]].map(([a, c]) => o.bolt(cx + a, c, 4)).join("") + [-w * .55, w * .55].map((u) => box("steel", cx + u - 4, -36, 4, 8, 54, 3, { r: 1 })).join(""));
    put(cx, -8, o.frame({ x: cx, y: -9, z: 7, w: w * 1.2, h: w, d: w * .58, t: w * .2, m: "lamst", lam: 13, legs: [[-w * .5, w * .2], [0, w * .4, [{ m: "tape", o: w * .13, n: 9, h: w * .26, z0: 1 }, { m: "copper", o: w * .13, n: 7, h: w * .26, z0: w * .31 }]], [w * .5, w * .2]] }) + dots([[cx - w * .52, -9 + w * .3, 7 + w * .1], [cx + w * .52, -9 + w * .3, 7 + w * .1], [cx - w * .52, -9 + w * .3, 7 + w * .9], [cx + w * .52, -9 + w * .3, 7 + w * .9]], 1.3) + (() => { const X = cx - w * .5, y = -9 + w * .29; return line("fl cf", [[cx, y + .3, 7 + w * .9], [cx + w * .5, y + .3, 7 + w * .9], [cx + w * .5, y + .3, 7 + w * .1], [cx, y + .3, 7 + w * .1]]) + line("fl cf", [[cx, y + .3, 7 + w * .9], [X, y + .3, 7 + w * .9], [X, y + .3, 7 + w * .1], [cx, y + .3, 7 + w * .1]]); })());
    // size gauge: a sliding jaw closes on the core
    const jx = cx + w * .6; put(cx, 26, box("steel", cx - w * .6 - 4, 24, 0, 100, 7, 3, { r: .6 }) + box("steel", cx - w * .6 - 4, 14, 3, 4, 17, 9, { r: .8 }) + Array.from({ length: 21 }, (_, i) => line("rule", [[cx - w * .6 + i * 4, 31, 3.05], [cx - w * .6 + i * 4, i % 5 ? 28.6 : 27, 3.05]])).join("") + box("instd", jx, 14, 3, 14, 17, 9, { r: 1.4 }) + o.bolt(jx + 7, 22, 12, 2));
    // heat sink with two diodes that conduct in turn, reservoir capacitor, lamp
    put(48, -34, box("blk", 26, -48, 0, 50, 4, 34, { r: .5 }) + Array.from({ length: 12 }, (_, i) => box("blk", 26 + i * 4.3, -44, 0, 1.4, 9, 34, { r: .2 })).join("")); 
    live(50, -30, (t) => [36, 62].map((x, i) => { const on = (sin(t) >= 0) === (i === 0); return o.lat("brass", [[0, 5], [3, 5]], [x, -34, 20], [0, 1, 0]) + o.lat(on ? "magr" : "cera", [[0, 3.6], [6, 3.6], [8, 2]], [x, -31, 20], [0, 1, 0]) + (on ? o.glow([x, -22.5, 20], 7, "#ff9d7a", .35) : ""); }).join(""), 10);
    put(34, 6, o.elcap(30, 2, 0, 8, 30)); const f = clamp(Math.log10(s.P / 100) / 1.4, .1, 1); live(58, 10, (t) => o.lampz(58, 6, 0, 10, f)); put(40, -10, o.cable([[cx + w * .33, 2, 10], [16, 14, .6], [18, -20, .6], [36, -20, .6], [36, -24, 16]]) + o.cable([[62, -24, 16], [62, -16, .6], [44, -10, .6], [44, 12, .6], [52, 10, .6]]));
    o.lcdBox(40, 24, 44, 18, 22, [["", W3(s.P)]]);
  } },
fwd: { t: "Forward converter: fill and reset", h: "Drag to change the longest duty cycle", x: [96, 58, 98], r: (s, t) => per(t) < s.D ? "Switch on: flux rises" : "Switch off: reset winding empties it",
  b(o, s) {
    const { box, cyl, line, put, live } = o, D = s.D, B = (u) => u < D ? u / D : (1 - u) / (1 - D), dB = 12 * D / (9 * 1.25e-4 * s.f), nr = clamp(Math.round(9 * (1 - D) / D), 1, 21);
    const c = o.scope(-88, -54, 78, 56, "Flux and voltage", { d: 22 }); live(...c.at, (t) => { const u0 = (t / TAU / 2) % 1; return o.trace(c, (u) => ((u * 2) % 1 < D ? .8 : -.8 * Math.min(1, D / (1 - D) / 3)), "scy", null, 160) + o.trace(c, (u) => -.85 + 1.6 * B((u * 2) % 1), "scb", u0); });
    const z = demoBoard(o, -74, -16, 122, 56); live(-56, 16, (t) => trans(o, -62, 8, z, per(t) < D)); live(-30, 26, (t) => diod(o, -36, 28, z, per(t) >= D));
    put(-4, 0, o.frame({ x: -4, y: 0, z, w: 56, h: 52, d: 20, t: 9, legs: [[-23.5, 9], [0, 15, [{ m: "tape", o: 6, n: 9, h: 10, z0: .5 }, { m: "purple", o: 6, n: nr, h: 8, z0: 11.5 }, { m: "copper", o: 6, n: 9, h: 10, z0: 21 }]], [23.5, 9]] }));
    live(-3, 1, (t) => { const b = B(per(t)); return `<g opacity="${(.08 + .92 * b).toFixed(2)}">` + [-27.5, 19.5].map((x) => line("fl cf", [[-4, 10.2, z + 47], [x, 10.2, z + 47], [x, 10.2, z + 4.5], [-4, 10.2, z + 4.5]])).join("") + `</g>`; });
    live(20, 24, (t) => diod(o, 28, 18, z, per(t) < D)); put(38, 0, o.ring("powder", 38, 0, z, 4, 8.6, 7, { n: 10, from: -150, to: 150 })); put(-62, 32, o.block(-72, 31, z, 2));
    put(66, -26, box("blk", 54, -38, 0, 24, 24, 4, { r: 2 })); live(66.5, -25, (t) => o.tube(66, -26, 4, 8, 52, B(per(t)) * clamp(dB / .4, .08, 1), "#62c4ff")); put(54, -14, box("ivory", 77, -29, 4, 2, 7, 56, { r: .3 }) + Array.from({ length: 11 }, (_, i) => line("rule", [[79.05, -28.6, 6 + i * 5.2], [79.05, i % 5 ? -26 : -23.5, 6 + i * 5.2]])).join(""));
    o.lcdBox(52, 6, 38, 26, 28, [["", "D " + pct(D)], ["", si(dB, "T")]]); put(50, 34, o.cable([[45, 18, z], [50, 36, .6], [72, 38, .6], [72, 32.5, 3]]));
  } },
pp: { t: "Push-pull: two switches take turns", h: "Drag to change the duty cycle", x: [96, 58, 98], r: (s, t) => { const u = per(t); return u < s.D / 2 ? "Switch 1 on" : u >= .5 && u < .5 + s.D / 2 ? "Switch 2 on" : "Both off: flux holds"; },
  b(o, s) {
    const { box, line, put, live } = o, D = s.D, w = MWAVE.pp, A = (t) => per(t) < D / 2, C = (t) => { const u = per(t); return u >= .5 && u < .5 + D / 2; };
    const c = o.scope(-88, -54, 78, 56, "Flux and voltage", { d: 22 }); live(...c.at, (t) => o.trace(c, (u) => .85 * w.v((u * 2) % 1, D), "scy", null, 160) + o.trace(c, (u) => .65 * w.b((u * 2) % 1, D), "scb", (t / TAU / 2) % 1));
    const z = demoBoard(o, -74, -16, 124, 56); live(-58, 2, (t) => trans(o, -64, -4, z, A(t))); live(-57, 24, (t) => trans(o, -64, 20, z, C(t)));
    put(-6, 0, o.frame({ x: -2, y: 2, z, w: 56, h: 52, d: 22, t: 9, legs: [[-23.5, 9], [0, 15, [{ m: "tape", o: 6, n: 6, h: 7.4, z0: .5 }, { m: "tape", o: 6, n: 6, h: 7.4, z0: 8.4 }, { m: "copper", o: 6, n: 4, h: 7.4, z0: 16.3, c: "tn tk" }, { m: "copper", o: 6, n: 4, h: 7.4, z0: 24.2, c: "tn tk" }]], [23.5, 9]] }));
    live(-5, 4, (t) => { const b = w.b(per(t), D), f = (q) => b >= 0 ? q : q.reverse(); return `<g opacity="${(.08 + .92 * Math.abs(b)).toFixed(2)}">` + [-25.5, 21.5].map((x) => line("fl cf", f([[-2, 13.2, z + 47], [x, 13.2, z + 47], [x, 13.2, z + 4.5], [-2, 13.2, z + 4.5]]))).join("") + `</g>`; });
    live(24, 0, (t) => diod(o, 30, -8, z, A(t) || (!A(t) && !C(t))) + diod(o, 30, 8, z, C(t) || (!A(t) && !C(t)))); put(36, 24, o.elcap(38, 26, z, 6.5, 18)); put(20, 30, o.ring("powder", 20, 28, z, 4, 8.2, 6, { n: 9, from: -150, to: 150 }));
    o.meter(68, -30, 48, 19, "flux", (t) => .85 * w.b(per(t), D), { mid: 1 }); o.lcdBox(54, 2, 36, 26, 28, [["", "D " + pct(D)], ["", hz(s.f)]]); put(50, 34, o.cable([[45, 28, z], [54, 36, .6], [72, 36, .6], [72, 28.5, 3]]));
  } },
insul: { t: "Winding cut open", h: "Click to pick a path", x: [94, 58, 88], r: (s) => ({ all: "Three paths to check", creep: "Creepage: along the surface", clear: "Clearance: through the air", solid: "Solid: through the tape" })[s.k],
  b(o, s) {
    const { box, line, put, live, dots, cyl, poly } = o, on = (k) => s.k === "all" || s.k === k, y1 = 20, cx = -14;
    put(-20, -30, box("blk", -80, -38, 0, 132, 72, 4, { r: 3, b: .5 }) + [[-75, -33], [47, -33], [-75, 29], [47, 29]].map(([a, b]) => o.bolt(a, b, 4)).join("") + box("ferrite", -72, -30, 4, 116, 52, 11, { r: 1, b: .4 }));
    // bobbin floor, two end cheeks, then layers stepped back toward the rear so each can be seen
    const z0 = 15, L = -62, W = 96; let r = box("ivory", L, -26, z0, W, 46, 4, { r: .6 }) + box("ivory", L, -26, z0 + 4, 5, 46, 46, { r: .6 }); 
    const lay = (z, y, h, m, a = L + 5, w = W - 10) => box(m, a, -24, z, w, y + 24, h, { r: .2 }), wires = (z, y, n, c, R) => { let q = ""; const a = L + 17, w = W - 34; for (let i = 0; i < n; i++) q += o.lat(c, [[0, R], [y + 24, R]], [a + w * (i + .5) / n, -24, z + R], [0, 1, 0]) + o.on([a + w * (i + .5) / n, y + .05, z + R], "y", `<circle r="${(R * .62).toFixed(2)}" fill="${c === "tape" ? "#a5832f" : "#8a4a22"}"/>`); return q; };
    let z = z0 + 4; r += lay(z, 17, 1.4, "glassy"); z += 1.4; r += lay(z, 16, 7, "cera", L + 5, 12) + wires(z, 16, 11, "tape", 3.3) + lay(z, 16, 7, "cera", L + W - 17, 12); z += 7; const zt = z; for (let i = 0; i < 3; i++) r += lay(z + i * 1.6, 13 - i * 1.6, 1.4, "tape"); z += 4.8; const zs = z; r += lay(z, 6, 9, "cera", L + 5, 12) + wires(z, 6, 7, "copper", 4.3) + lay(z, 6, 9, "cera", L + W - 17, 12); z += 9; r += lay(z, 1, 1.4, "tape") + lay(z + 1.6, -2, 1.4, "tape");
    r += box("ivory", L + W - 5, -26, z0 + 4, 5, 46, 46, { r: .6 }); put(-14, 0, r); const gx = L + 22, ps = [gx, 16.4, zt - 3.4];
    live(-13, 2, (t) => { const k = .55 + .45 * sin(t * 2); let a = ""; const w = (c, p, id) => on(id) ? `<path d="${o.path(p)}" fill="none" stroke="#0d1b22" stroke-width="5" stroke-linejoin="round" stroke-linecap="round" opacity=".6"/><path d="${o.path(p)}" class="pathl" stroke="${c}" stroke-dashoffset="${(-t * 9).toFixed(1)}"/>` : "";
      a += w("#ff6f59", [ps, [gx, 13.2, zt + .3], [gx, 9.8, zt + 4.9], [gx, 6.4, zs + 4]], "solid"); a += w("#6fe39b", [[gx - 2, 16.4, zt - 3.4], [L + 5.5, 16.4, zt - 3.4], [L + 5.5, 16.4, zs + 4], [L + 5.5, 6.4, zs + 4], [gx - 2, 6.4, zs + 4]], "creep"); a += w("#ffd447", [[gx + 22, 16.6, zt - 3.4], [gx + 27, 24, zt + 8], [gx + 22, 6.6, zs + 4]], "clear"); return a; });
    // proof tester with two probes
    o.lcdBox(54, -46, 34, 24, 28, [["", "3 kV"], ["", "test"]], { m: "magr", jack: 0 }); put(66, 10, o.cable([[62, -21.5, 3], [62, -16, .6], [55, -16, .6], [55, 40, .6], [gx + 40, 40, .6], [gx + 34, 17, zt - 4]]) + o.cable([[80, -21.5, 3], [80, -10, .6], [59, -10, .6], [59, 44, 2.6]]) + o.lat("magr", [[0, 2], [16, 2.6], [18, 1.4]], [44, 44, 2.6], [1, 0, 0]) + o.lat("steel", [[0, .3], [8, .8]], [36, 44, 2.6], [1, 0, 0]));
    [["#6fe39b", "surface", "creep"], ["#ffd447", "air", "clear"], ["#ff6f59", "solid", "solid"]].forEach(([c, n, id], i) => put(64, 6 + i * 11, o.box2(on(id) ? c : "#46535a", 64, 4 + i * 11, 0, 24, 9, 1.6, { r: 1.2 }) + o.say([76, 10.4 + i * 11, 1.65], "z", n, 5)));
  } },
});
