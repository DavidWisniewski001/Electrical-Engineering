/* Figures for the Magnetics page, one per part of mparts1.js */
const pulse = (t) => .5 + .5 * sin(t);
Object.assign(FIGS, {
wire: { t: "Compass beside a heavy current", h: "Rod cut away at the card. Drag to change the current.", x: [94, 58, 60], r: (s) => "Field " + si(MG.wireB(s.I, s.r / 1e3, .001), "T"),
  b(o, s) {
    const { box, cyl, line, poly, dots, put, live, circ } = o, B = MG.wireB(s.I, s.r / 1e3, .001), X = -16, Z = 34, U = 6, Y0 = -14;
    o.lcdBox(34, 18, 50, 20, 24, [["", fmt(s.I) + " A"]], { jack: 1, handle: 1 });
    put(20, 6, o.cable([[73, 38.5, 5], [73, 40.5, .6], [20, 40.5, .6], [20, 22, .6], [X + 4, 20, .6], [X + 4, Y0 + 9, 4.5]]) + o.cable([[79, 38.5, 5], [79, 43.5, .6], [14, 43.5, .6], [14, 26, .6], [X - 4, 24, .6], [X - 4, Y0 + 9, 4.5]]));
    let r = cyl("blk", X, Y0, 0, 14, 4, 30) + [[-9, -6], [9, -6], [-9, 6], [9, 6]].map(([a, b]) => o.bolt(X + a, Y0 + b, 4, 1.2)).join("") + cyl("brass", X, Y0, 4, 9, 5, 26) + cyl("copper", X, Y0, 9, U, Z - 9, 30);
    for (const [x, y] of [[-60, -40], [58, -40], [-60, 14]]) r += cyl("brass", x, y, 0, 3.4, 3, 18) + cyl("steel", x, y, 3, 1.8, Z - 3, 14);
    put(-30, -30, r); put(58, 14, cyl("brass", 58, 14, 0, 3.4, 3, 18) + cyl("steel", 58, 14, 3, 1.8, Z - 3, 14), 0);
    let c = box("ivory", -66, -46, Z, 130, 66, 2.4, { r: 3, b: .4 }) + [[-60, -40], [58, -40], [-60, 14], [58, 14]].map(([x, y]) => o.bolt(x, y, Z + 2.4, 1.6)).join(""); const z = Z + 2.45;
    let g = ""; for (let i = 0; i <= 10; i++) g += o.path([[X + i * U, Y0 + 1.6, z], [X + i * U, Y0 + (i % 5 ? 4 : 6), z]]);
    c += `<path class="rule" d="${g}"/>` + line("rule", [[X, Y0 + 1.6, z], [X + 62, Y0 + 1.6, z]]);
    const op = clamp(.25 + Math.log10(s.I) * .38, .2, 1); for (const q of [10, 15.5, 22, 29.5]) c += `<g opacity="${(op * clamp(14 / q + .3, 0, 1)).toFixed(2)}">${line("ringb", circ(X, Y0, z, q, 48))}</g>` + (s.I > 3 ? line("fl cf" + (q > 20 ? " slow" : ""), circ(X, Y0, z + .1, q, 48).reverse()) : "");
    c += poly("copt", circ(X, Y0, z, U, 30)) + line("lamn", circ(X, Y0, z, U * .66)) + line("lamn", circ(X, Y0, z, U * .33)); for (let i = 1; i <= 2; i++) c += "";
    c += o.say([X + 5 * U, Y0 + 11, z], "z", "5 mm", 4.4) + o.say([X + 10 * U, Y0 + 11, z], "z", "10", 4.4);
    put(0, -14, c, 20);
    // the wire field at this place, added to the steady 20 µT of the Earth pointing left
    const a0 = Math.atan2(-B, -2e-5), cx = X + s.r * U;
    live(cx, Y0 + 2, (t) => { const a = a0 + .05 * sin(t * 2.4), u = [cos(a), sin(a)], zz = z + 3.2, tip = (k, w) => [[cx + k * 5.6 * u[0], Y0 + k * 5.6 * u[1], zz], [cx - w * u[1], Y0 + w * u[0], zz], [cx + w * u[1], Y0 - w * u[0], zz]]; return `<g>${cyl("brass", cx, Y0, z, 7.6, 2.6, 30)}${poly("cface", circ(cx, Y0, z + 2.65, 6.7, 28))}${Array.from({ length: 12 }, (_, i) => { const q = i * TAU / 12; return line("rule", [[cx + 5.6 * cos(q), Y0 + 5.6 * sin(q), z + 2.7], [cx + 6.5 * cos(q), Y0 + 6.5 * sin(q), z + 2.7]]); }).join("")}${poly("ndr", tip(1, 1.5))}${poly("ndb", tip(-1, 1.5))}${cyl("brass", cx, Y0, zz - .2, .9, .9, 10)}</g>`; }, 40);
    put(-72, 26, o.driver(-80, 34, "magr"));
  } },
induct: { t: "Magnet, coil and a turning wheel", h: "Drag to change the number of turns", x: [96, 52, 84], r: (s) => "Peak " + si(s.N * 1e-4 * TAU * s.f * EPK, "V"),
  b(o, s) {
    const { box, cyl, lat, line, poly, put, live, dots } = o, Z = 34, cx = 36, W = -62, pin = (t) => W - 24 * cos(t), mz = (t) => pin(t) + 70, d = (t) => (1 + cos(t)) / 2;
    put(W, -24, box("instd", W - 13, -37, 0, 26, 18, 42, { r: 2, b: .6 }) + dots([[W - 9, -18.9, 5], [W + 9, -18.9, 5], [W - 9, -18.9, 38], [W + 9, -18.9, 38]], 1) + lat("steel", [[0, 3], [8, 3]], [W, -19, Z], [0, 1, 0]) + o.on([W + 13.05, -28, 26], "x", `<path class="vent" d="${[0, 2, 4, 6, 8].map((i) => `M-5 ${i}H5`).join("")}"/>`));
    put(W, -12, lat("brass", [[0, 28], [.6, 29], [4, 29], [4.6, 28]], [W, -12, Z], [0, 1, 0]) + [23, 20].map((r) => line("lamn", o.circY(W, -7.3, Z, r, 44))).join("") + [0, 1, 2, 3, 4].map((i) => poly("bore2", o.circY(W + 13 * cos(i * TAU / 5), -7.3, Z + 13 * sin(i * TAU / 5), 3.6, 16))).join("") + lat("steel", [[0, 4], [2, 4]], [W, -7.4, Z], [0, 1, 0]));
    live(W, -5, (t) => { const x = pin(t), z = Z + 24 * sin(t); return box("steel", x - 3.6, -4, Z - 29, 7.2, 3, 58, { r: .8 }) + o.on([x, -.95, Z], "y", `<rect x="-1.7" y="-26" width="3.4" height="52" rx="1.6" fill="#0f1c22"/><circle cx="0" cy="${(z - Z).toFixed(2)}" r="1.9" class="jk1"/><circle cx="0" cy="${(z - Z).toFixed(2)}" r=".7" class="jkh"/>`) + lat("steel", [[0, 1.6], [58, 1.6]], [x, 1, Z], [1, 0, 0]) + lat("magb", [[0, 5], [.6, 5.8], [13, 5.8]], [x + 57, 1, Z], [1, 0, 0]) + lat("magr", [[0, 5.8], [12.4, 5.8], [13, 5]], [x + 70, 1, Z], [1, 0, 0]) + [59, 81].map((q) => line("lamn", o.circX(x + q, 1, Z, 5.85, 24).slice(18, 25).concat(o.circX(x + q, 1, Z, 5.85, 24).slice(1, 8)))).join(""); });
    put(-22, 1, box("blk", -28, -9, 0, 10, 20, 3, { r: 1 }) + box("steel", -25, -2, 3, 4, 6, Z - 11) + lat("brass", [[0, 4.4], [4, 4.4]], [-25, 1, Z - 6.5], [1, 0, 0])); 
    let r = box("blk", cx - 17, -16, 0, 34, 34, 3, { r: 2 }) + [[-13, 14], [13, 14], [13, -12]].map(([a, b]) => o.bolt(cx + a, b, 3, 1.3)).join("") + box("ivory", cx - 12, -8, 3, 3, 18, Z - 16) + box("ivory", cx + 9, -8, 3, 3, 18, Z - 16);
    r += lat("ivory", [[0, 17], [2.4, 17]], [cx - 14, 1, Z], [1, 0, 0]) + lat("cera", [[0, 13.2], [23, 13.2]], [cx - 11.6, 1, Z], [1, 0, 0]); let k = ""; for (let i = 0; i < s.N; i++) k += o.path(o.circX(cx - 11 + 22 * (i + .5) / s.N, 1, Z, 13.8, 24).slice(18, 25).concat(o.circX(cx - 11 + 22 * (i + .5) / s.N, 1, Z, 13.8, 24).slice(1, 8))); r += `<path class="tcu" style="stroke-width:${clamp(46 / s.N, .8, 3.4).toFixed(2)}" d="${k}"/>`;
    r += lat("ivory", [[0, 17], [2.4, 17]], [cx + 11.4, 1, Z], [1, 0, 0]) + poly("bore2", o.circX(cx + 13.9, 1, Z, 7.6, 30)) + o.on([cx + 13.9, 1, Z], "x", `<text class="eng" transform="translate(0 10.5) scale(-1 -1)" font-size="4.6">${s.N} turns</text>`); put(cx, 2, r);
    live(cx + 12, 3, (t) => mz(t) + 13 > cx + 10 ? poly("ndr", o.circX(cx + 13.95, 1, Z, 5.2, 24)) : "");
    o.meter(74, -30, 48, 19, "volts", (t) => 4 * d(t) * Math.exp(-4 * d(t) ** 2) * sin(t) / EPK, { mid: 1 });
    put(60, 24, o.cable([[cx - 8, 16, 2], [cx - 8, 26, .6], [60, 26, .6], [60, -8, .6], [70, -22, 3]], "cu") + o.cable([[cx + 8, 16, 2], [cx + 8, 22, .6], [80, 22, .6], [80, -20, 3]], "cu"));
    put(-10, 30, o.driver(-40, 32, "magb"));
  } },
loop: { t: "B-H loop tracer", h: "Click to change the ring under test", x: [92, 60, 84], r: (s, t) => { const [h, b] = bh(s.k, s.q).at(t); return ("B " + fmt(b, 2) + " T at H " + kA(h)).replace(/-/g, "−"); },
  b(o, s) {
    const { box, cyl, line, put, live } = o, b = bh(s.k, s.q), M = b.m, top = b.tip * 1.12, hm = M.hm, col = { ferrite: "#55626a", steel: "#93a5ac", hard: "#6f7a9c" }[s.k];
    const c = o.scope(-84, -52, 88, 52, "B up, H across", { d: 26 }); const X = (h) => c.u + c.w / 2 + h / hm * (c.w / 2 - 4), Y = (v) => c.v + c.h / 2 + v / (M.bs * 1.05) * (c.h / 2 - 3); let d = ""; for (let i = 0; i <= 120; i++) { const [h, v] = b.at(i * TAU / 120); d += (i ? "L" : "M") + X(h).toFixed(2) + " " + Y(v).toFixed(2); }
    put(...c.at, o.on([c.x, c.y, 1.6], "y", `<path d="${d}Z" fill="#ff6f59" opacity=".28"/><path class="scg" d="${d}Z"/>`)); live(c.at[0] + .5, c.at[1] + .5, (t) => { const [h, v] = b.at(t); return o.on([c.x, c.y, 1.6], "y", `<circle class="spot" cx="${X(h).toFixed(2)}" cy="${Y(v).toFixed(2)}" r="1.5"/>`); });
    o.lcdBox(26, -50, 52, 24, 30, [["", kA(hm * 1)], ["", T3(b.tip)]], { jack: 1, handle: 1 });
    put(-10, 18, box("blk", -34, -4, 0, 62, 46, 4, { r: 3, b: .5 }) + [[-29, 1], [23, 1], [-29, 37], [23, 37]].map(([x, y]) => o.bolt(x, y, 4)).join("")); const rx = -3, ry = 19;
    put(rx, ry, cyl("ivory", rx, ry, 4, 20, 2, 36) + o.ring("dyn", rx, ry, 6, 9.5, 18, 9, { n: 13, from: -150, to: -20 }).replace("m-dyn", "m-dyn\" style=\"" + dyeCss(col)) + (() => { const q = o.ring("dyn", rx, ry, 6, 9.5, 18, 9, { n: 8, from: 20, to: 120, c: "tye" }); return q.slice(q.indexOf('<path class="tye dk"')); })(), 6);
    live(rx + 6, ry + 6, (t) => { const [, v] = b.at(t), k = v / M.bs, pts = o.circ(rx, ry, 15.2, 13.8, 36, -.2, -.2 + clamp(Math.abs(k), .02, 1) * 1.02 * TAU * .98); return `<path class="ringb" style="stroke-width:${(1 + 2.4 * Math.abs(k)).toFixed(1)};opacity:.85" d="${o.path(k < 0 ? pts.slice().reverse() : pts)}"/>`; }, 14);
    put(-32, 34, o.plug(-29, 19, 4, "magr") + o.plug(-29, 27, 4, "blk")); put(24, 20, o.plug(23, 14, 4, "magb") + o.plug(23, 22, 4, "blk"));
    put(40, 10, o.cable([[23, 14, 8.5], [32, 14, 12], [40, 0, .6], [62, -10, .6], [71, -24, 4]]) + o.cable([[23, 22, 8.5], [34, 22, 12], [50, 6, .6], [77, -10, .6], [77, -24, 4]])); put(-40, 20, o.cable([[-29, 19, 8.5], [-42, 19, 12], [-52, 0, .6], [-10, -12, .6], [-9, -24, 5]], "sig"));
    put(62, 18, box("instd", 44, 8, 0, 38, 28, 7, { r: 2, b: .6 }) + o.knobz(63, 21, 7, 10, 7, "blk", -2.2 + s.q * 4) + Array.from({ length: 11 }, (_, i) => { const a = -2.2 + i * .4; return line("wht", [[63 + 11.4 * cos(a), 21 + 11.4 * sin(a), 7.05], [63 + 13 * cos(a), 21 + 13 * sin(a), 7.05]]); }).join("")); 
    put(-66, 14, o.box2("#55626a", -84, 4, 0, 24, 40, 3, { r: 1.5 }) + [["#55626a", 13], ["#93a5ac", 25], ["#6f7a9c", 37]].map(([q, y]) => o.cyl2(q, -72, y, 3, 5, 3, 22) + o.poly("bore2", o.circ(-72, y, 6.05, 2.4, 16))).join(""));
  } },
mats: { t: "How hard each core can pull", h: "Click to change the material", x: [92, 58, 112], r: (s) => { const m = MG.mat(s.k), B = s.T >= m.tc ? 0 : bsT(m, s.T); return B ? "Pull " + fmt(B * B / (2 * MG.u0) / 1e4, 1) + " N per cm²" : "Past Curie: no pull"; },
  b(o, s) {
    const { box, cyl, line, put, live, dots } = o, m = MG.mat(s.k), dead = s.T >= m.tc, B = dead ? 0 : bsT(m, s.T), col = { n87: "#55626a", nano: "#b8c2c4", amor: "#9a93b8", si: "#93a5ac", nife: "#d3a94c", pow: "#9a7d58" }[s.k], hot = blend(col, "#d9503f", (s.T - 25) / 260);
    put(-10, -30, box("blk", -52, -40, 0, 76, 24, 4, { r: 2 }) + [-46, 18].map((x) => o.bolt(x, -20, 4)).join("") + cyl("steel", -44, -28, 4, 3, 84, 18) + cyl("steel", 16, -28, 4, 3, 84, 18) + box("instd", -50, -33, 86, 72, 10, 8, { r: 2, b: .6 }) + dots([[-44, -22.9, 90], [16, -22.9, 90]], 1.1));
    const cx = -14, cy = -28; put(cx, cy + 2, box("steel", cx - 18, cy - 5, 76, 36, 12, 10, { r: .6 }) + box("steel", cx - 18, cy - 5, 58, 9, 12, 18, { r: .4 }) + box("steel", cx + 9, cy - 5, 58, 9, 12, 18, { r: .4 }) + o.coil("copper", cx - 20.5, cy - 7.5, 62, 14, 17, 13, 7) + o.coil("copper", cx + 6.5, cy - 7.5, 62, 14, 17, 13, 7), 50);
    const n = Math.round(B * B / 4 * 10), drop = dead ? 34 : 0, zb = 50.5 - drop; let r = o.box2(hot, cx - 20, cy - 6, zb, 40, 14, 7, { r: .8, b: .3 });
    if (!dead) r += [cx - 13.5, cx + 13.5].map((x) => line("fl cf", [[x, cy + 8.2, 74], [x, cy + 8.2, zb + 3], [cx, cy + 8.2, zb + 3]])).join("");
    live(cx, cy + 12, (t) => { const sw = dead ? 0 : .7 * sin(t * 1.3); let q = r; if (dead) return q; q += line("hndl", [[cx, cy + 1, zb], [cx + sw * .4, cy + 1, zb - 6]]); for (let i = 0; i < n; i++) q += cyl(i % 2 ? "brass" : "steel", cx + sw * .6, cy + 1, zb - 9 - i * 3.1, 10, 2.7, 26); return q; }, 20);
    if (dead) put(cx + 20, cy + 24, Array.from({ length: 4 }, (_, i) => cyl(i % 2 ? "brass" : "steel", cx + 24, cy + 40, i * 3.1, 10, 2.7, 26)).join(""));
    put(cx, cy + 22, box("cera", cx - 26, cy + 14, 0, 52, 14, 8, { r: 1.5 }) + (s.T > 40 ? `<g opacity="${clamp((s.T - 25) / 130, .15, 1).toFixed(2)}">` + [0, 1, 2, 3, 4, 5].map((i) => line("redl", [[cx - 21 + i * 7.6, cy + 17, 8.1], [cx - 21 + i * 7.6, cy + 25, 8.1], [cx - 17.5 + i * 7.6, cy + 25, 8.1], [cx - 17.5 + i * 7.6, cy + 17, 8.1]])).join("") + `</g>` : ""), -10);
    put(58, -34, box("blk", 47, -45, 0, 22, 22, 3, { r: 2 }) + o.tube(58, -34, 3, 4.6, 64, (s.T - 0) / 220) + o.box2("#ece5d2", 65, -37, 3, 2, 8, 70, { r: .4 }) + Array.from({ length: 12 }, (_, i) => line("rule", [[67.05, -36.6, 6 + i * 5.8], [67.05, i % 2 ? -34 : -31, 6 + i * 5.8]])).join("")); put(60, -14, o.cable([[58, -23, 1], [58, -10, .6], [12, -10, .6]]));
    MG.MAT.forEach((q, i) => { const x = -70 + i * 26, on = q.id === s.k, c = { n87: "#55626a", nano: "#b8c2c4", amor: "#9a93b8", si: "#93a5ac", nife: "#d3a94c", pow: "#9a7d58" }[q.id]; put(x, 26, box("instd", x - 11, 16, 0, 22, 20, 2, { r: 1.6 }) + (on ? line("yell", [[x - 11, 16, 2.1], [x + 11, 16, 2.1], [x + 11, 36, 2.1], [x - 11, 36, 2.1], [x - 11, 16, 2.1]]) : "") + o.ring("dyn", x, 26, 2, 3.6, 8, 5).replace("m-dyn", 'm-dyn" style="' + dyeCss(c))); });
    o.lcdBox(62, -10, 26, 18, 18, [["", fmt(s.T) + "°"]]);
  } },
lam: { t: "Sheet steel in a press", h: "Drag to change the sheet thickness", x: [90, 58, 96], r: (s) => { const n = Math.max(1, 10 / s.d); return fmt(n) + (n < 1.5 ? " sheet" : " sheets") + " in 10 mm"; },
  b(o, s) {
    const { box, cyl, lat, line, put, live, dots } = o, n = Math.max(1, Math.round(10 / s.d)), loss = MG.lamLoss(s.d / 1e3, s.f, 1.5), q = clamp((Math.log10(loss) - 2.6) / 4.4, 0, 1), H = 42, z0 = 13, m = Math.min(n, 42), h = H / m, c = blend("#93a5ac", "#d9503f", q * .75), x0 = -34, w = 64, y0 = -16, d = 34;
    put(-10, -30, box("blk", -52, -36, 0, 100, 66, 5, { r: 4, b: .6 }) + [[-46, -30], [42, -30], [-46, 24], [42, 24]].map(([x, y]) => o.bolt(x, y, 5, 2.2)).join("") + box("steel", -42, -22, 5, 80, 46, 8, { r: 1.5, b: .4 }));
    let r = ""; for (const x of [-39, 35]) r += cyl("steel", x, -10, 13, 2, H + 22, 14); put(-20, -20, r);
    r = o.box2(c, x0, y0, z0, w, d, H, { r: .3 }); let e = ""; for (let i = 1; i < m; i++) { const z = z0 + i * h; e += o.path([[x0, y0 + d + .05, z], [x0 + w + .05, y0 + d + .05, z], [x0 + w + .05, y0, z]]); } r += `<path d="${e}" fill="none" stroke="#14262e" stroke-width="${clamp(h * .35, .5, 1.6).toFixed(2)}" opacity="${clamp(h * .5 + .3, .4, .95).toFixed(2)}"/>`; put(0, 4, r);
    // eddy loops seen in the cut end, one round each sheet
    live(1, 6, (t) => { const v = cos(t), L = Math.min(m, 14), st = m / L; let a = ""; for (let i = 0; i < L; i++) { const z = z0 + (Math.floor(i * st) + .5) * h, k = Math.min(h * .3, 7); if (h < .9) continue; const p = [[x0 + 5, 18.1, z - k], [x0 + w - 5, 18.1, z - k], [x0 + w - 5, 18.1, z + k], [x0 + 5, 18.1, z + k], [x0 + 5, 18.1, z - k]]; a += o.line("redl", p); } return `<g opacity="${(Math.abs(v) * (.25 + .75 * q)).toFixed(2)}">${a}</g>` + o.on([x0 + w / 2, 18.15, z0 + H / 2], "y", [-20, 0, 20].map((x) => `<circle cx="${x}" r="${(1.2 + 2 * Math.abs(v)).toFixed(2)}" fill="none" stroke="#62c4ff" stroke-width="1"/>` + (v > 0 ? `<circle cx="${x}" r=".9" fill="#62c4ff"/>` : `<path d="M${x - 1.4} -1.4l2.8 2.8M${x + 1.4} -1.4l-2.8 2.8" stroke="#62c4ff" stroke-width=".9"/>`)).join("")); });
    put(8, 6, box("steel", -44, -20, z0 + H, 84, 42, 6, { r: 1.5, b: .4 }) + [-39, 35].map((x) => cyl("brass", x, -10, z0 + H + 6, 4.4, 4, 6) + cyl("steel", x, -10, z0 + H + 10, 2, 7, 14) + cyl("brass", x, 12, z0 + H + 6, 4.4, 4, 6) + cyl("steel", x, 12, z0 + H + 10, 2, 5, 14)).join("") + cyl("steel", -2, 0, z0 + H + 6, 5, 12, 20) + o.knobz(-2, 0, z0 + H + 18, 10, 5, "blk", .5) + lat("steel", [[0, 1.2], [34, 1.2]], [-19, 0, z0 + H + 25], [1, 0, 0]) + o.ball("magr", [-19, 0, z0 + H + 25], 2.4) + o.ball("magr", [15, 0, z0 + H + 25], 2.4), 60);
    // edge of a sheet under a micrometer, and the loss dial
    put(-68, 20, box("blk", -84, 8, 0, 26, 36, 3, { r: 2 }) + box("steel", -82, 30, 3, 5, 8, 20, { r: 1 }) + box("steel", -82, 12, 3, 5, 26, 5, { r: 1 }) + box("steel", -82, 12, 3, 5, 6, 20, { r: 1 }) + lat("steel", [[0, 1.6], [6, 1.6]], [-79.5, 18, 18], [0, 1, 0]) + o.box2("#93a5ac", -82, 24, 8, 16, Math.max(.7, s.d * 2.2), 18, { r: .2 }) + lat("inst", [[0, 2.6], [8, 2.6]], [-79.5, 38, 18], [0, 1, 0]) + lat("blk", [[0, 3.4], [7, 3.4]], [-79.5, 44, 18], [0, 1, 0]));
    o.meter(70, -34, 40, 17, "loss", q, { red: .72 }); o.lcdBox(48, -6, 42, 20, 20, [["", hz(s.f)]], { jack: 1 }); put(56, 20, o.cable([[79, 14.5, 4], [79, 24, .6], [52, 24, .6], [52, 6, .6], [48, 6, 1]]));
  } },
gap: { t: "Core with a screw-set air gap", h: "Drag to open the gap", x: [90, 56, 100], r: (s) => "L " + si(MG.gap(s.g / 1e3, s.N).L, "H"),
  b(o, s) {
    const { box, cyl, line, put, live, dots, poly } = o, q = MG.gap(s.g / 1e3, s.N), g = s.g * 4.2, z = 4, x = -22, D = 20, T = 14, W = 72, H = 66, y0 = -12;
    put(-20, -26, box("blk", -66, -30, 0, 92, 52, 4, { r: 3, b: .5 }) + [[-61, -25], [21, -25], [-61, 17], [21, 17]].map(([a, b]) => o.bolt(a, b, 4)).join(""));
    const L = x - W / 2, R = x + W / 2; let r = box("ferrite", L, y0, z, W, D, T, { r: .6 }) + box("ferrite", L, y0, z + T, T, D, H - 2 * T, { r: .4 }) + box("ferrite", R - T, y0, z + T, T, D, 16, { r: .4 });
    const zt = z + T + 16; if (g > .2) r += `<g opacity=".95">` + poly("gapg", [[R - T + .3, y0 + D, zt], [R, y0 + D, zt], [R, y0 + D, zt + g], [R - T + .3, y0 + D, zt + g]]) + poly("gapg", [[R, y0 + D, zt], [R, y0, zt], [R, y0, zt + g], [R, y0 + D, zt + g]]) + `</g>`;
    r += box("ferrite", R - T, y0, zt + g, T, D, H - T - T - 16 - g, { r: .4 }) + o.coil("copper", L - 5, y0 - 5, z + T + 2, T + 10, D + 10, H - 2 * T - 4, Math.max(2, s.N), "tn") + box("ferrite", L, y0, z + H - T, W, D, T, { r: .6, b: .4 });
    for (const [a, b] of [[T, zt], [zt + g, z + H - T]]) ; put(x, 0, r);
    const yf = y0 + D + .1, zc = zt + g / 2; let f = ""; const xc = R - T / 2; f += o.line("fl cf", [[xc, yf, zt], [xc, yf, z + T / 2], [L + T / 2, yf, z + T / 2]].reverse()) + o.line("fl cf", [[xc, yf, zt + g], [xc, yf, z + H - T / 2], [L + T / 2, yf, z + H - T / 2]]); if (g > .6) for (const k of [-1, -.4, .4, 1]) f += `<path class="scb" style="stroke-width:1.8" d="${o.path([0, .25, .5, .75, 1].map((u) => [xc + k * (5.4 + g * .5 * sin(u * PI)), yf + .3, zt + g * u]))}"/>`; put(x + 1, 2, f);
    // screw jack that sets the pole
    put(R + 10, 4, box("instd", R + 4, y0 - 2, z, 10, 24, 50, { r: 1.4, b: .4 }) + dots([[R + 14.05, y0 + 4, z + 6], [R + 14.05, y0 + 16, z + 6], [R + 14.05, y0 + 4, z + 44], [R + 14.05, y0 + 16, z + 44]], 1.1) + Array.from({ length: 9 }, (_, i) => line("wht", [[R + 14.05, y0 + 6, z + 10 + i * 3.6], [R + 14.05, y0 + (i % 4 ? 9 : 12), z + 10 + i * 3.6]])).join("") + poly("ndr", [[R + 14.1, y0 + 13, z + 10 + g * 2.2], [R + 14.1, y0 + 17, z + 8.4 + g * 2.2], [R + 14.1, y0 + 17, z + 11.6 + g * 2.2]]) + cyl("steel", R + 9, 0, z + 50, 2.4, 6 + g * .5, 16) + o.knobz(R + 9, 0, z + 56 + g * .5, 8, 6, "blk", g * 1.4));
    o.meter(66, -36, 46, 18, "gap", s.g / 3); o.lcdBox(52, 6, 34, 26, 26, [["", si(q.L, "H")], ["", s.N + " turns"]], { jack: 0 });
    put(20, 32, o.cable([[-52, 14, 14], [-50, 28, .6], [46, 28, .6], [51, 24, 2]]) + o.cable([[-48, 14, 10], [-44, 22, .6], [40, 22, .6], [51, 16, 2]]));
    put(-74, 20, o.spool(-76, 18, "copper", 9, 11));
  } },
mutual: { t: "Two rings on a sliding rail", h: "Drag to pull the rings apart", x: [96, 58, 88], r: (s) => "k = " + fmt(Math.min(1, MG.ring(.03, .03, Math.max(s.z / 1e3, .001)) / MG.ring(.03, .03, .779e-3)), 2),
  b(o, s) {
    const { box, cyl, lat, line, put, live, dots } = o, M = MG.ring(.03, .03, Math.max(s.z / 1e3, .001)), L = MG.ring(.03, .03, .779e-3), k = Math.min(1, M / L), y = 0, x1 = -46, x2 = x1 + 9 + s.z * 1.25, Z = 44, R = 26;
    let r = box("steel", -72, -9, 0, 122, 18, 6, { r: 1, b: .4 }) + box("ivory", -72, 5, 6, 122, 4, .5, { r: .3 }); let tk = ""; for (let i = 0; i <= 60; i += 2) tk += o.path([[x1 + 9 + i * 1.25, 9, 6.55], [x1 + 9 + i * 1.25, i % 10 ? 7.2 : 5.4, 6.55]]); r += `<path class="rule" d="${tk}"/>` + [-68, 46].map((x) => o.bolt(x, -4, 6, 1.4)).join(""); put(-60, 0, r);
    const ring = (x, c, dk) => { const p = o.circX(x, 0, Z, R, 48); return box("blk", x - 4, -11, 6, 8, 22, 5, { r: 1 }) + cyl("ivory", x, 0, 11, 2.4, Z - R - 11, 14) + `<g fill="none"><path d="${o.path(p)}" stroke="${dk}" stroke-width="8.4"/><path d="${o.path(p)}" stroke="${c}" stroke-width="6"/><path d="${o.path(o.circX(x + .9, 0, Z + .5, R + .4, 48).slice(4, 22))}" stroke="#ffffff66" stroke-width="1.3" stroke-linecap="round"/></g>` + box("brass", x - 2.5, -3, Z - R - 4, 5, 6, 4, { r: .6 }); };
    // field lines through both rings: the share that links is the coupling factor
    const N = 8, link = Math.round(k * N); live(x1 - 1, -3, (t) => { let a = ""; const u = sin(t); for (let i = 0; i < N; i++) { const on = i < link, a0 = i * 2.4, rr = 6 + 15 * ((i * .37) % 1), yy = rr * cos(a0), zz = Z + rr * sin(a0), e = on ? x2 + 14 : x1 + 11, b = on ? 0 : 7; a += `<path class="fl cf" d="${o.path([[x1 - 16, yy * 1.3, Z + (zz - Z) * 1.3], [x1, yy, zz], ...(on ? [[x2, yy, zz], [e, yy * 1.25, Z + (zz - Z) * 1.25]] : [[x1 + 5, yy * 1.25, Z + (zz - Z) * 1.25]])])}"/>`; } return `<g opacity="${(.35 + .65 * Math.abs(u)).toFixed(2)}">${a}</g>`; });
    put(x1, 0, ring(x1, "#d9854a", "#4a2513")); put(x2, 0, ring(x2, "#ffd447", "#5a4a1c"));
    const g = o.scope(-88, -54, 0 + 34, 26, "", { side: 0, d: 14 }); live(g.at[0], g.at[1], (t) => o.trace(g, (u) => .8 * sin(TAU * u * 2 + t), "scy")); put(-70, -30, o.cable([[-72, -39, 2], [-72, -18, .6], [x1, -18, .6], [x1, -11, 7]]));
    o.meter(74, -36, 44, 18, "shared", (t) => k * sin(t), { mid: 1 }); put(60, -20, o.cable([[x2, -11, 7], [x2, -20, .6], [70, -20, .6], [70, -29, 3]]));
    // two-wire line, spacing on a log scale
    const w = 5 + 13 * Math.log(s.D / 5) / Math.log(100); let q = ""; for (const x of [-62, 56]) q += box("blk", x - 3, 22 - 2, 0, 6, 26, 3, { r: 1 }) + o.ins(x, 34 - w / 2, 3, 9, 2.6, 3) + o.ins(x, 34 + w / 2, 3, 9, 2.6, 3); put(0, 34, q + [-1, 1].map((e) => o.line("lead tw", [[-68, 34 + e * w / 2, 13], [62, 34 + e * w / 2, 13]]) + o.line("fl cu", e > 0 ? [[-68, 34 + w / 2, 13], [62, 34 + w / 2, 13]] : [[62, 34 - w / 2, 13], [-68, 34 - w / 2, 13]])).join("") + dots([[-62, 34 - w / 2, 13], [-62, 34 + w / 2, 13], [56, 34 - w / 2, 13], [56, 34 + w / 2, 13]], 1.4));
    o.lcdBox(66, 2, 26, 22, 20, [["", si(M, "H")]]);
  } },
energy: { t: "Where the energy sits", h: "Drag to open the gap", x: [90, 56, 96], r: (s) => { const q = MG.gap(s.g / 1e3, 5, s.B); return pct(q.Wg / (q.Wc + q.Wg)) + " of it in the gap"; },
  b(o, s) {
    const { box, cyl, line, put, live, poly, dots } = o, q = MG.gap(s.g / 1e3, 5, s.B), g = s.g * 3.4, z = 5, x = -34, W = 76, D = 26, T = 12, H = 66, y0 = -14, L = x - W / 2, zm = z + H / 2, mx = Math.max(.5e-3, Math.ceil((q.Wc + q.Wg) * 1e3 / 2) * 2e-3);
    put(-40, -30, box("blk", L - 6, y0 - 8, 0, W + 12, D + 16, 5, { r: 3, b: .5 }) + [[L - 1, y0 - 3], [L + W + 1, y0 - 3], [L - 1, y0 + D + 3], [L + W + 1, y0 + D + 3]].map(([a, b]) => o.bolt(a, b, 5)).join(""));
    const legs = [[L, T], [x - 11, 22], [L + W - T, T]]; let r = box("ferrite", L, y0, z, W, D, T, { r: .5 }); for (const [a, w] of legs) { const h = H / 2 - T - g / 2; r += box("ferrite", a, y0, z + T, w, D, h, { r: .3 }) + (g > .2 ? box("cera", a, y0, z + T + h, w, D, g, { r: .3 }) : "") + box("ferrite", a, y0, zm + g / 2, w, D, h, { r: .3 }); if (w > 20) r += o.coil("copper", a - 4, y0 - 4, z + T + 2, w + 8, D + 8, 9, 3, "tn tk") + o.coil("copper", a - 4, y0 - 4, z + H - T - 11, w + 8, D + 8, 9, 3, "tn tk"); }
    r += box("ferrite", L, y0, z + H - T, W, D, T, { r: .5, b: .4 }); put(x, 0, r); const yf = y0 + D + .15;
    live(x + 1, 3, (t) => { const v = (.35 + .65 * pulse(t * 1.3)) * clamp(Math.sqrt(q.Wg / mx) + .15, 0, 1); let a = ""; if (g > .2) for (const [u, w] of legs) { const e = w > 20 ? 4 : 0; a += `<g opacity="${v.toFixed(2)}">` + poly("gapg", [[u, yf, zm - g / 2], [u + w, yf, zm - g / 2], [u + w, yf, zm + g / 2], [u, yf, zm + g / 2]]) + (u + w > x + 30 ? poly("gapg", [[u + w + .1, y0, zm - g / 2], [u + w + .1, y0 + D, zm - g / 2], [u + w + .1, y0 + D, zm + g / 2], [u + w + .1, y0, zm + g / 2]]) : "") + `</g>`; } return a; });
    put(x + 2, 4, [[L + T / 2, 1], [L + W - T / 2, 1]].map(([a]) => line("fl cf", [[x, yf + 4.1, z + T + 14], [x, yf + 4.1, z + H - T - 14]]) + line("fl cf", [[x, yf, z + H - T / 2], [a, yf, z + H - T / 2], [a, yf, z + T / 2], [x, yf, z + T / 2]])).join(""));
    // two glass columns on one scale: joules in the core and in the gap
    const col = (cx, v, c, l) => put(cx, -14, box("blk", cx - 11, -26, 0, 22, 25, 4, { r: 2 }) + o.tube(cx, -14, 4, 8, 60, v / mx, c) + o.on([cx, -.95, 0], "y", o.tag(-6, .6, l, 4.6).replace('"tag"', '"tag"'))); col(34, q.Wc, "#62c4ff", "core"); col(66, q.Wg, "#ffe27a", "gap");
    put(50, -10, box("ivory", 49, -17, 0, 3, 3, 68, { r: .3 }) + Array.from({ length: 11 }, (_, i) => line("rule", [[49.3, -13.95, 6 + i * 6], [i % 5 ? 50.8 : 52, -13.95, 6 + i * 6]])).join(""));
    o.lcdBox(26, 12, 54, 22, 24, [["", si(q.Wc + q.Wg, "J") + " in all"], ["", fmt(s.B, 2) + " T"]]);
    put(0, 34, o.cable([[x - 4, 17, 12], [x - 2, 30, .6], [14, 30, .6], [25, 28, 3]]) + o.cable([[x + 6, 17, 12], [x + 8, 24, .6], [16, 24, .6], [25, 22, 3]])); put(-70, 28, o.caliper(-84, 30));
  } },
ideal: { t: "Turns ratio on the bench", h: "Drag to change the turns ratio", x: [96, 56, 92], r: (s) => fmt(120 / s.a, 1) + " V, " + amps(120 / s.a / s.R),
  b(o, s) {
    const { box, cyl, line, put, live, dots } = o, V2 = 120 / s.a, I2 = V2 / s.R, P = V2 * I2, n1 = Math.max(4, Math.round(s.a >= 1 ? 24 : 24 * s.a)), n2 = Math.max(2, Math.round(s.a >= 1 ? 24 / s.a : 24));
    put(-20, -20, box("blk", -52, -26, 0, 88, 46, 4, { r: 3, b: .5 }) + [[-47, -21], [31, -21], [-47, 15], [31, 15]].map(([a, b]) => o.bolt(a, b, 4)).join(""));
    put(-8, -2, o.frame({ x: -8, y: -4, z: 4, w: 68, h: 62, d: 18, t: 12, m: "lamst", lam: 9, legs: [[-28, 12, { m: "tape", o: 4.4, n: n1, h: 32 }], [28, 12, { m: "copper", o: 4.4, n: n2, h: 32 }]] }) + dots([[-38, 5.1, 10], [22, 5.1, 10], [-38, 5.1, 60], [22, 5.1, 60]], 1.3));
    put(-7, 0, line("fl cf", [[-36, 5.3, 60], [20, 5.3, 60]]) + line("fl cf", [[20, 5.3, 10], [-36, 5.3, 10]]));
    o.meter(-80, -8, 44, 17, "volts", (t) => .5 + .5 * .9 * sin(t), {}); o.meter(62, -36, 44, 17, "volts", (t) => .5 + .5 * .9 * sin(t) * clamp(V2 / 480, .02, 1) ** .5, {});
    put(-46, 14, o.plug(-44, 14, 4, "magr") + o.plug(-36, 14, 4, "blk")); put(22, 14, o.plug(20, 14, 4, "magr") + o.plug(28, 14, 4, "blk"));
    const lx = 66, ly = 10, f = clamp((Math.log10(P + 1)) / 3.6, 0, 1); live(lx, ly, (t) => o.lampz(lx, ly, 0, 9, f * (.75 + .25 * sin(t) ** 2)));
    put(10, 34, o.rheo(-10, 34, 66, clamp(Math.log(s.R) / Math.log(100), 0, 1)));
    put(40, 24, o.cable([[28, 14, 9], [40, 16, .6], [56, 12, .6], [59, 10, 2]]) + o.cable([[20, 14, 9], [20, 24, .6], [-8, 24, .6], [-8, 28, 4]]) + o.cable([[56, 34, 6], [66, 34, .6], [66, 18, .6]]), -40);
    put(-64, 4, o.cable([[-44, 14, 9], [-60, 14, .6], [-84, 8, .6], [-84, -1, 3]], "cu") + o.cable([[-36, 14, 9], [-40, 24, .6], [-66, 24, .6], [-76, 14, .6], [-76, -1, 3]], "cu"));
    o.lcdBox(-86, 22, 38, 18, 20, [["", fmt(s.a, 2) + " : 1"]]);
  } },
real: { t: "Reeds that ring at each harmonic", h: "Drag to push the core harder", x: [92, 58, 84], r: (s) => "Distortion " + pct(imag(s.b).thd),
  b(o, s) {
    const { box, cyl, lat, line, put, live, dots } = o, q = imag(s.b), pk = q.h(PI / 2), hot = clamp((s.b - 1.5) / .5, 0, 1);
    const c = o.scope(-86, -54, 84, 46, "Magnetizing current", { d: 24 }); live(...c.at, (t) => o.trace(c, (u) => .92 * q.h(TAU * u * 2) / pk, "scr", (t / TAU / 2) % 1, 140) + o.trace(c, (u) => .55 * cos(TAU * u * 2 + PI) * -1, "scb"));
    // transformer under test
    put(44, -26, box("blk", 12, -50, 0, 70, 44, 4, { r: 3 }) + [[17, -45], [77, -45], [17, -11], [77, -11]].map(([a, b]) => o.bolt(a, b, 4)).join("") + o.frame({ x: 47, y: -30, z: 4, w: 56, h: 50, d: 20, t: 10, m: "lamst", lam: 11, legs: [[-23, 10], [0, 16, { m: "tape", o: 6, n: 14, h: 28 }], [23, 10]] }) + dots([[23, -19.8, 9], [71, -19.8, 9], [23, -19.8, 49], [71, -19.8, 49]], 1.4));
    live(48, -24, (t) => { const v = Math.abs(sin(t)), e = hot * v; return `<g opacity="${(.25 + .75 * v).toFixed(2)}">` + [[24.5, 1], [69.5, -1]].map(([x]) => line("fl cf", [[47, -19.6, 9], [x, -19.6, 9], [x, -19.6, 49], [47, -19.6, 49]])).join("") + `</g>` + (e > .05 ? `<g opacity="${e.toFixed(2)}">` + [[78, 1], [83, 1.25]].map(([x, k]) => `<path class="redl" d="${o.path(Array.from({ length: 13 }, (_, i) => [76 + (x - 74) * sin(i * PI / 12), -19.6, 29 - 24 * cos(i * PI / 12) * k * .9]))}"/>`).join("") + `</g>` : ""); });
    put(8, -10, o.cable([[-20, -29.5, 6], [-20, -4, .6], [36, -4, .6], [36, -14, 8]]) + o.cable([[-14, -29.5, 6], [-14, -9, .6], [28, -9, .6], [28, -16, 8]]));
    // five steel reeds, each tuned to one harmonic. How far each swings is that harmonic's share
    const R = [1, 3, 5, 7, 9].map((n, i) => [n, Math.abs(q.a[i] / q.a[0])]), y = 26; put(-14, y, box("instd", -76, 12, 0, 112, 28, 10, { r: 2.5, b: .7 }) + box("steel", -72, 17, 10, 104, 12, 3, { r: .8 }) + R.map(([n], i) => o.bolt(-58 + i * 21.5, 20, 13, 1.1)).join("") + R.map(([n], i) => o.say([-58 + i * 21.5, 40.05, 3], "y", 60 * n, 5.4, "eng lt")).join(""));
    live(-14, y + 1, (t) => R.map(([n, a], i) => { const x = -58 + i * 21.5, w = clamp(a, 0, 1) * 8.6, h = 34 - i * 4.2; const at = (k) => [[x - 2, 24, 13], [x - 2 + k * .3, 24, 13 + h * .55], [x - 2 + k, 24, 13 + h], [x + 2 + k, 24, 13 + h], [x + 2 + k * .3, 24, 13 + h * .55], [x + 2, 24, 13]]; return `<g opacity=".3">${o.poly("reed", at(-w))}${o.poly("reed", at(w))}</g>` + o.poly("reed", at(w * sin(t * n * .9))) + o.poly(i ? "reedr" : "reedt", (() => { const k = w * sin(t * n * .9); return [[x - 3 + k, 24.1, 13 + h - 3], [x + 3 + k, 24.1, 13 + h - 3], [x + 3 + k, 24.1, 13 + h + 2], [x - 3 + k, 24.1, 13 + h + 2]]; })()); }).join(""));
    o.lcdBox(46, 14, 36, 22, 24, [["", fmt(s.b, 2) + " T"], ["", "3rd " + pct(R[1][1])]]);
  } },
tests: { t: "Transformer test bench", h: "Click to swap the test", x: [96, 58, 84], r: (s) => { const q = MG.tests(MG.TX); return s.k === "oc" ? "Core loss " + W3(q.Poc) : "Copper loss " + W3(q.Pcu * s.x ** 2); },
  b(o, s) {
    const { box, cyl, line, put, live, dots, lat } = o, T = MG.TX, oc = s.k === "oc", q = MG.tests(T);
    put(18, -14, box("blk", -14, -32, 0, 70, 44, 4, { r: 3, b: .5 }) + [[-9, -27], [51, -27], [-9, 7], [51, 7]].map(([a, b]) => o.bolt(a, b, 4)).join("") + o.frame({ x: 21, y: -12, z: 4, w: 58, h: 56, d: 20, t: 11, m: "lamst", lam: 11, legs: [[-23.5, 11, { m: "tape", o: 4, n: 15, h: 30 }], [23.5, 11, { m: "copper", o: 4, n: 8, h: 30 }]] }) + dots([[-5, -1.8, 9], [47, -1.8, 9], [-5, -1.8, 54], [47, -1.8, 54]], 1.4));
    live(19, -11, (t) => { const v = Math.abs(cos(t)); return oc ? `<g opacity="${(.3 + .7 * v).toFixed(2)}">` + line("fl cf", [[-2.5, -1.6, 54], [44.5, -1.6, 54]]) + line("fl cf", [[44.5, -1.6, 9], [-2.5, -1.6, 9]]) + `</g><g opacity="${(.5 * v).toFixed(2)}">` + o.on([21, -1.6, 54.5], "y", '<ellipse rx="20" ry="3" class="redl"/>') + `</g>` : `<g opacity="${((.3 + .7 * Math.abs(sin(t))) * clamp(s.x, .1, 1)).toFixed(2)}">` + [[-2.5, 13.5], [44.5, 13.5]].map(([x]) => [21, 29, 37, 45].map((z) => line("redl", [[x - 9, 2.3, z], [x + 9, 2.3, z]])).join("")).join("") + `</g>`; });
    const V = oc ? T.Voc : T.Vsc * s.x, I = oc ? T.Ioc : T.Isc * s.x, P = oc ? T.Poc : T.Psc * s.x ** 2;
    [[-82, "V", V / (oc ? 150 : 15)], [-60, "A", I / (oc ? 1 : 15)], [-38, "W", P / (oc ? 30 : 60)]].forEach(([x, u, f]) => o.meter(x, -32, 42, 12.4, u, (t) => f + .006 * sin(t * 5)));
    o.lcdBox(-88, -22, 62, 18, 24, [["", oc ? fmt(V) + " V, " + fmt(I, 2) + " A" : fmt(V, 1) + " V, " + fmt(I, 1) + " A"], ["", fmt(P, 1) + " W"]]);
    // variable supply
    put(-60, 24, box("instd", -84, 12, 0, 40, 30, 10, { r: 3, b: .8 }) + cyl("copperdk", -64, 27, 10, 13, 5, 34) + Array.from({ length: 30 }, (_, i) => { const a = i * TAU / 30; return line("tn", [[-64 + 8 * cos(a), 27 + 8 * sin(a), 15.05], [-64 + 13 * cos(a), 27 + 13 * sin(a), 15.05]]); }).join("") + o.knobz(-64, 27, 15, 7.4, 6, "blk", -2 + (oc ? 3.2 : s.x * 1)));
    put(-20, 20, o.plug(0, 8, 4, "magr") + o.plug(8, 8, 4, "blk") + o.plug(36, 8, 4, "magr") + o.plug(46, 8, 4, "blk") + o.cable([[-44, 24, 5], [-20, 24, .6], [0, 20, .6], [0, 8, 9]]) + o.cable([[-44, 32, 5], [-14, 32, .6], [8, 26, .6], [8, 8, 9]]));
    put(44, 14, oc ? o.ball("magr", [36, 8, 10], 1.8) + o.ball("blk", [46, 8, 10], 1.8) : box("copper", 33, 5, 9.6, 16, 6, 2, { r: .8 }) + o.bolt(36, 8, 11.6, 1.6) + o.bolt(46, 8, 11.6, 1.6) + line("fl cu", [[34, 11.1, 10.6], [49, 11.1, 10.6]]));
    put(66, 24, box("ivory", 28, 20, 0, 52, 20, 2, { r: 1.4 }) + o.say([54, 28, 2.05], "z", oc ? "output open" : "output shorted", 6) + o.say([54, 36, 2.05], "z", oc ? "full voltage" : "low voltage", 5)); 
    const e = q.eff(s.x, s.p); o.lcdBox(62, -30, 28, 18, 20, [["", pct(e, 1)]]);
  } },
});
