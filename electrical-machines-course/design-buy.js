// Buying the parts: turns a finished design into the drawing pack JYStator asks for, and tracks quotes and orders.
// Supplier facts were read from jystator.com on 24 December 2026. The site has no prices or online checkout.
const DesignBuy = (() => {
  const SITE = "https://jystator.com/", MAIL = "paul@jystator.com", RAD2 = Math.PI / 180;
  // "Inner Stator" rows of the Ready-Made Stator Tooling List: item, OD, ID, slots, sheet thickness
  const TOOLS = [[60, 28.6, 16.8, 6, .35], [61, 28.6, 17.6, 12, .2], [62, 33.8, 16.8, 6, .35], [63, 34.3, 19.1, 12, .35], [64, 34, 23, 18, .35], [65, 38, 20, 12, .35], [66, 38, 21.8, 18, .35], [67, 39.7, 21.8, 6, .35], [68, 41, 23, 6, .35], [69, 41.8, 24, 12, .35], [70, 52, 29, 6, .35], [71, 63.2, 31.2, 12, .35], [72, 63.5, 36.5, 12, .35], [73, 76.1, 44.1, 12, .2], [74, 81.65, 49.8, 12, .35], [75, 100, 77, 24, .35], [76, 101.8, 63.6, 12, .2], [77, 104.6, 56.5, 27, .5], [78, 106, 82, 36, .2]].map(([item, Do, D, S, t]) => ({ item, Do, D, S, t }));
  const STOCK = TOOLS.filter((t) => t.D > 40 && t.S % 6 === 0);
  const r2 = (x, n = 2) => String(+(+x).toFixed(n)), shaftOf = (d) => Math.round(d.D * .34);
  const STEEL = { .2: "0.20 mm non-oriented silicon steel, NO20 or equivalent", .35: "0.35 mm non-oriented silicon steel, M270-35A or equivalent", .5: "0.50 mm non-oriented silicon steel, B50A series or equivalent" };

  /* ---- outlines: closed polylines as [x, y, bulge]; bulge = tan(angle / 4), positive anticlockwise ---- */
  const at = (r, a, b = 0) => [r * Math.cos(a), r * Math.sin(a), b], bulge = (a) => Math.tan(a / 4);
  function statorOutline(d, S) { // teeth have parallel sides, bt wide
    const rb = d.D / 2, r0 = rb + DM.LIP + DM.WEDGE, r1 = rb + d.hs, side = (r) => Math.PI / S - Math.asin(d.bt / 2 / r), op = (r) => Math.asin(DM.OPEN / 2 / r), out = [];
    for (let s = 0; s < S; s++) { const c = s / S * 2 * Math.PI; out.push(at(rb, c - op(rb)), at(rb + DM.LIP, c - op(rb + DM.LIP)), at(r0, c - side(r0)), at(r1, c - side(r1), bulge(2 * side(r1))), at(r1, c + side(r1)), at(r0, c + side(r0)), at(rb + DM.LIP, c + op(rb + DM.LIP)), at(rb, c + op(rb), bulge(2 * Math.PI / S - 2 * op(rb)))); }
    return out;
  }
  const BRIDGE = .5;
  function barOutline(d, i) { // closed bar slot with rounded corners, BRIDGE below the rotor surface
    const a = i / d.Nr * 2 * Math.PI, R = d.D / 2 - d.g - BRIDGE, w = d.bb / 2, c = Math.min(1, d.bb / 4, d.hb / 4), k = bulge(Math.PI / 2), p = [[R - d.hb + c, -w, 0], [R - c, -w, k], [R, -w + c, 0], [R, w - c, k], [R - c, w, 0], [R - d.hb + c, w, k], [R - d.hb, w - c, 0], [R - d.hb, -w + c, k]];
    return p.map(([x, y, b]) => [x * Math.cos(a) - y * Math.sin(a), x * Math.sin(a) + y * Math.cos(a), b]);
  }
  const area = (p) => { let s = 0; p.forEach(([x, y, b], i) => { const [u, v] = p[(i + 1) % p.length]; s += (x * v - u * y) / 2; if (b) { const c = Math.hypot(u - x, v - y), t = 4 * Math.atan(b), r = c / 2 / Math.sin(t / 2); s += r * r / 2 * (t - Math.sin(t)); } }); return s; };

  /* ---- DXF, release 12, millimetres ---- */
  function dxf(shapes, notes, x, y) {
    const o = ["0", "SECTION", "2", "HEADER", "9", "$ACADVER", "1", "AC1009", "9", "$INSUNITS", "70", "4", "0", "ENDSEC", "0", "SECTION", "2", "TABLES", "0", "TABLE", "2", "LAYER", "70", "2"], n = (v) => v.toFixed(5);
    for (const [l, c] of [["CUT", 7], ["NOTES", 3]]) o.push("0", "LAYER", "2", l, "70", "0", "62", String(c), "6", "CONTINUOUS"); o.push("0", "ENDTAB", "0", "ENDSEC", "0", "SECTION", "2", "ENTITIES");
    for (const s of shapes) if (s.r) o.push("0", "CIRCLE", "8", "CUT", "10", "0.0", "20", "0.0", "30", "0.0", "40", n(s.r)); else { o.push("0", "POLYLINE", "8", "CUT", "66", "1", "70", "1", "10", "0.0", "20", "0.0", "30", "0.0"); for (const [a, b, k] of s.p) o.push("0", "VERTEX", "8", "CUT", "10", n(a), "20", n(b), "30", "0.0", "42", n(k)); o.push("0", "SEQEND", "8", "CUT"); }
    notes.forEach((t, i) => o.push("0", "TEXT", "8", "NOTES", "10", n(x), "20", n(y - i * 7), "30", "0.0", "40", "4.0", "1", t.replace(/[^\x20-\x7e]/g, (c) => ({ "×": "x", "°": " deg", "±": "+/-", "–": "-" })[c] || ""))); o.push("0", "ENDSEC", "0", "EOF"); return o.join("\r\n") + "\r\n";
  }
  const statorShapes = (d, S) => [{ r: d.Do / 2 }, { p: statorOutline(d, S) }];
  const rotorShapes = (d) => { const Dr = d.D - 2 * d.g; return d.kind === "pm" ? [{ r: Dr / 2 - d.hM }, { r: shaftOf(d) / 2 }] : [{ r: Dr / 2 }, { r: shaftOf(d) / 2 }, ...Array.from({ length: d.Nr }, (_, i) => ({ p: barOutline(d, i) }))]; };
  const plates = (d, t) => Math.round(d.L * DM.KI / t);
  function drawings(d, o, w) {
    const st = { interlock: "interlocked", bond: "bonded", weld: "laser welded" }[w.stack], common = [`MATERIAL: ${STEEL[w.t]}`, `STACK LENGTH: ${d.L} mm, ${st}`, "TOLERANCE: ±0.02 mm UNLESS NOTED", "SHARP INTERNAL CORNERS: RADIUS 0.5 mm MAX", "BURR: 0.03 mm MAX", `QUANTITY: ${w.qty}`, "PROTOTYPE - CONFIRM BEFORE CUTTING"];
    const f = [["stator-lamination.dxf", dxf(statorShapes(d, o.S), ["STATOR LAMINATION - ALL DIMENSIONS IN mm", `OD ${r2(d.Do)}  ID ${r2(d.D)}  SLOTS ${o.S}`, `TOOTH WIDTH ${r2(d.bt)} PARALLEL  SLOT DEPTH ${r2(d.hs)}`, `SLOT OPENING ${DM.OPEN} x ${DM.LIP}`, ...(tool(d) && !d.confirmed ? ["SLOT SHAPE IS AN ESTIMATE: TOOLING DRAWING GOVERNS"] : []), ...common], d.Do / 2 + 12, d.Do / 2 - 6)]];
    const Dr = d.D - 2 * d.g; f.push(["rotor-lamination.dxf", dxf(rotorShapes(d), ["ROTOR LAMINATION - ALL DIMENSIONS IN mm", ...(d.kind === "pm" ? [`OD ${r2(Dr - 2 * d.hM)}  SHAFT BORE ${shaftOf(d)}`, `MAGNETS ${r2(d.hM)} THICK FIT OUTSIDE, FINISHED OD ${r2(Dr)}`] : [`OD ${r2(Dr)}  SHAFT BORE ${shaftOf(d)}`, `${d.Nr} CLOSED BAR SLOTS ${r2(d.bb)} x ${r2(d.hb)}, ${BRIDGE} BRIDGE`]), ...common], Dr / 2 + 12, Dr / 2 - 6)]); return f;
  }

  /* ---- words ---- */
  const motor = (d) => `${r2(d.P / 1000)} kW ${d.kind === "pm" ? "surface-magnet brushless" : "three-phase induction"} motor`;
  const tool = (d) => TOOLS.find((t) => t.item === d.tool);
  function lines(d, o, w) {
    const t = tool(d), l = [], pre = t ? ` This is item ${t.item} on your ready-made tooling list (${t.Do}*${t.D}*${t.S} slots*${t.t}).` : "";
    l.push(["Stator core", `OD ${r2(d.Do)} mm, ID ${r2(d.D)} mm, ${o.S} slots, stack ${d.L} mm, ${STEEL[w.t]}, ${{ interlock: "interlocked", bond: "bonded", weld: "laser welded" }[w.stack]}.${pre}`]);
    if (w.coat) l.push(["Slot insulation", "Epoxy powder coating on slots and end faces, thickness to your recommendation."]);
    if (w.wind) l.push(["Winding", `Three-phase double-layer distributed winding, ${2 * d.p} poles, coil span ${d.y} slots, ${d.zc} conductors per slot (${d.zc / 2} turns per coil), ${d.str} × ${r2(d.dw)} mm enamelled copper wire, ${d.conn === "D" ? "delta" : "star"} connection, Class H, varnished, leads 300 mm.`]);
    if (w.rotor) l.push(["Rotor core", d.kind === "pm" ? `OD ${r2(d.D - 2 * d.g - 2 * d.hM)} mm, shaft bore ${shaftOf(d)} mm, stack ${d.L} mm, same steel. Core only, without magnets.` : `OD ${r2(d.D - 2 * d.g)} mm, shaft bore ${shaftOf(d)} mm, ${d.Nr} closed slots, stack ${d.L} mm, same steel. Core only, without the cage.`]);
    return l;
  }
  function email(d, o, w) {
    const t = tool(d), l = lines(d, o, w), one = +w.qty === 1;
    const subject = `Quote request: ${w.wind ? "wound stator" : "stator core"}, ${r2(d.Do)} mm OD, ${o.S} slots, quantity ${w.qty}`;
    const body = [`Hello Paul,`, ``, `I'm building ${one ? "a prototype" : "prototypes"} of a ${motor(d)} and would like your quote for ${w.qty} set${one ? "" : "s"} of the parts below. The attached zip file has the drawings as DXF, in millimetres.`, ``, ...l.map(([a, b], i) => `${i + 1}. ${a}: ${b}`), ``,
      ...(t ? [`Before you quote, could you send the drawing for tooling item ${t.item}? My slot dimensions are estimates, and I'd like to finish the winding around your real slot.`, ``] : [`If one of your existing tools comes close, I can adjust the design to suit it. Please tell me which one.`, ``]),
      `Please include:`, `- unit price at ${w.qty} and at ${Math.max(10, w.qty * 10)}, with any tooling or fixture cost shown separately`, `- lead time from order`, `- shipping${w.to ? " to " + w.to : ""} and the Incoterm you quote on`, `- payment terms`, `- the steel grade you would use, with its data sheet`, `- anything in the drawings you would change to make them easier to produce`, ``, `Thank you,`, w.name || "[Your name]", ...(w.co ? [w.co] : [])].join("\n");
    return { subject, body };
  }
  const BORES = [10, 12, 15, 17, 20, 25, 30, 35, 40, 45, 50, 55, 60], CODE = { 10: "6200", 12: "6201", 15: "6202", 17: "6203" };
  function parts(d, o, w) { // every part of the motor, with who to ask
    const sh = shaftOf(d), b = [...BORES].reverse().find((x) => x <= sh * .85) || 10, code = CODE[b] || "62" + String(b / 5).padStart(2, "0"), Dr = d.D - 2 * d.g, jy = lines(d, o, w).map(([n, t]) => ({ id: n, n, t: t.replace(/ This is item.*$/, ""), jy: true }));
    const r = o.rated, rest = d.kind === "pm" ? [{ id: "magnets", n: "Magnets", t: `${2 * d.p} arc segments, ${{ ferrite: "ferrite", smco: "SmCo", ndfeb: "NdFeB, coated" }[d.grade]}, Br at least ${o.G.Br} T at working temperature, outer radius ${r2(Dr / 2)} mm, inner radius ${r2(Dr / 2 - d.hM)} mm, ${r2(d.arc * 180 / d.p, 1)}° arc, ${d.L} mm long, alternate poles` }, { id: "band", n: "Magnet retaining band", t: `Glass or carbon band over the magnets. It must fit inside the ${r2(d.g)} mm air gap` }] : [{ id: "cage", n: "Rotor cage", t: d.mat === "cu" ? `${d.Nr} copper bars ${r2(d.bb)} × ${r2(d.hb)} mm brazed to two end rings of ${Math.round(o.ring)} mm² section` : `Aluminium cage cast in place: ${d.Nr} bars ${r2(d.bb)} × ${r2(d.hb)} mm, two end rings of ${Math.round(o.ring)} mm² section. For a one-off, brazed copper bars are usually easier to source` }];
    rest.push({ id: "shaft", n: "Shaft", t: `Medium-carbon steel, ${sh} mm at the core, about ${Math.round(d.L * 1.9)} mm long, ${b} mm bearing seats` }, { id: "bearings", n: "Bearings", t: `Two ${code} deep-groove ball bearings (${b} mm bore), sealed` }, { id: "housing", n: "Housing and end covers", t: `Bore to suit a ${r2(d.Do)} mm core, two covers with bearing seats, feet or flange` }, { id: "box", n: "Terminal box, leads and thermal sensors", t: `Leads for ${r ? r2(r.Iline, 1) : "?"} A, one temperature sensor per phase` }, { id: "drive", n: d.kind === "pm" ? "Inverter drive and position sensor" : "Starter or drive", t: `${d.V} V, ${r ? r2(r.Iline, 1) : "?"} A full load${d.kind === "pm" ? `, ${Math.round(o.f)} Hz output` : `, about ${o.st ? r2(o.st.I1 / (r ? r.I1 : 1), 1) : "?"} times that at direct start`}` });
    return [...jy, ...rest];
  }
  function checks(d, o, w, passed) {
    const wd = d.dw + .1, t = tool(d); return [
      [passed, "The design meets its specification", "Finish step 5 first. Otherwise you'd be paying for a motor that misses its rating."],
      [d.L >= 1 && d.L <= 200, "Stack length is within the 1 to 200 mm they list", `Your stack is ${d.L} mm. Shorten it, or ask for two stacks.`],
      [d.Do <= 250, "Outer diameter is within the 11 to 250 mm of their tooling", `At ${d.Do} mm you'd need to ask whether they can cut it.`],
      [wd <= DM.OPEN * .75, "Wire passes through the slot opening", `The ${r2(d.dw)} mm wire is tight in a ${DM.OPEN} mm opening. Use thinner wires in parallel.`],
      [d.bt >= 2.5 && o.w0 >= 3, "Teeth and slots are wide enough to cut and coat", "Very thin teeth bend, and coating narrows a tight slot."],
      [!w.coat || o.gross <= .74, "Room is left for powder coating in the slot", `Coating takes space, and your slot is already ${Math.round(o.gross * 100)}% full. Aim for 74% or less.`],
      ...(t ? [[!!d.confirmed, "Slot dimensions come from JYStator's drawing", "Their list gives only the diameters and slot count. Ask for the drawing, then enter the real slot in step 2 and tick the box there."]] : [])];
  }
  const nearest = (d, S) => TOOLS.map((t) => ({ ...t, off: Math.abs(t.Do - d.Do) / d.Do + Math.abs(t.D - d.D) / d.D + (t.S === S ? 0 : .15) })).sort((a, b) => a.off - b.off)[0];

  /* ---- zip, stored without compression ---- */
  const CRC = Array.from({ length: 256 }, (_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c >>> 0; });
  function zip(files, when = new Date()) {
    const enc = new TextEncoder(), out = [], dir = []; let off = 0; const tm = when.getHours() << 11 | when.getMinutes() << 5, dt = (when.getFullYear() - 1980) << 9 | (when.getMonth() + 1) << 5 | when.getDate();
    const head = (sig, n) => { const b = new DataView(new ArrayBuffer(n)); b.setUint32(0, sig, true); return b; }, put = (b) => { const u = b instanceof DataView ? new Uint8Array(b.buffer) : b; out.push(u); off += u.length; };
    for (const [name, text] of files) { const nm = enc.encode(name), data = enc.encode(text); let c = 0xffffffff; for (const x of data) c = CRC[(c ^ x) & 255] ^ (c >>> 8); c = (c ^ 0xffffffff) >>> 0; const at0 = off, fill = (b, i) => { b.setUint16(i, 20, true); b.setUint16(i + 2, 0x800, true); b.setUint16(i + 6, tm, true); b.setUint16(i + 8, dt, true); b.setUint32(i + 10, c, true); b.setUint32(i + 14, data.length, true); b.setUint32(i + 18, data.length, true); b.setUint16(i + 22, nm.length, true); };
      const l = head(0x04034b50, 30); fill(l, 4); put(l); put(nm); put(data); const e = head(0x02014b50, 46); e.setUint16(4, 20, true); fill(e, 6); e.setUint32(42, at0, true); dir.push(new Uint8Array(e.buffer), nm); }
    const start = off; dir.forEach(put); const e = head(0x06054b50, 22); e.setUint16(8, files.length, true); e.setUint16(10, files.length, true); e.setUint32(12, off - start, true); e.setUint32(16, start, true); put(e);
    const all = new Uint8Array(off); let p = 0; for (const u of out) { all.set(u, p); p += u.length; } return all;
  }
  function spec(d, o, w) { const r = o.rated || {}, m = email(d, o, w); return [`SPECIFICATION: ${motor(d)}`, "", ...lines(d, o, w).map(([a, b]) => `${a}: ${b}`), "", "Predicted by the course's design model, not measured:", `Speed ${Math.round(r.n)} rpm, line current ${r2(r.Iline, 1)} A, efficiency ${r2(r.eta * 100, 1)}%, power factor ${r2(r.pf)}`, `Supply ${d.V} V, ${Math.round(o.f)} Hz, ${d.conn === "D" ? "delta" : "star"}`, `Laminations per stack: about ${plates(d, w.t)}`, "", `Subject: ${m.subject}`].join("\r\n"); }
  const csv = (d, o, w, ord) => ["Part,Specification,Ask,Quote (USD),Status", ...parts(d, o, w).map((p) => [p.n, p.t, p.jy ? "JYStator" : "Another supplier", ord.rows?.[p.id]?.price ?? "", ord.rows?.[p.id]?.st || "Not asked"].map((x) => `"${String(x).replace(/"/g, '""').replace(/^([=+@-])/, "'$1")}"`).join(","))].join("\r\n");
  const pack = (d, o, w, ord) => zip([...drawings(d, o, w).filter(([n]) => w.rotor || !n.startsWith("rotor")), ["specification.txt", spec(d, o, w)], ["email.txt", (({ subject, body }) => `To: ${MAIL}\r\nSubject: ${subject}\r\n\r\n${body.replace(/\n/g, "\r\n")}`)(email(d, o, w))], ["parts-list.csv", "\ufeff" + csv(d, o, w, ord)]]);

  /* ---- page ---- */
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
  const svgPath = (p) => p.map(([x, y, b], i) => { const [u, v] = p[(i + 1) % p.length], k = Math.abs(b) > 1e-9; return `${i ? "" : `M${x.toFixed(2)} ${(-y).toFixed(2)}`}${k ? `A${(Math.hypot(u - x, v - y) / 2 / Math.sin(2 * Math.atan(Math.abs(b)))).toFixed(2)} ${(Math.hypot(u - x, v - y) / 2 / Math.sin(2 * Math.atan(Math.abs(b)))).toFixed(2)} 0 0 ${b > 0 ? 0 : 1} ` : "L"}${u.toFixed(2)} ${(-v).toFixed(2)}`; }).join("") + "Z", ringPath = (r) => `M${r} 0A${r} ${r} 0 1 0 ${-r} 0A${r} ${r} 0 1 0 ${r} 0Z`;
  function preview(d, o) { const R = d.Do / 2, rot = rotorShapes(d), k = R * 1.04; let m = ""; if (d.kind === "pm") { const r1 = d.D / 2 - d.g, r0 = r1 - d.hM; for (let i = 0; i < 2 * d.p; i++) { const h = d.arc * Math.PI / (2 * d.p), a = i * Math.PI / d.p, q = (r, t) => `${(r * Math.cos(t)).toFixed(2)} ${(-r * Math.sin(t)).toFixed(2)}`; m += `<path class="${i % 2 ? "fs" : "fn"}" d="M${q(r1, a - h)}A${r1} ${r1} 0 0 0 ${q(r1, a + h)}L${q(r0, a + h)}A${r0} ${r0} 0 0 1 ${q(r0, a - h)}Z"/>`; } }
    return `<svg class="cutview" viewBox="${-k} ${-k} ${2 * k} ${2 * k}" role="img" aria-label="Stator and rotor lamination outlines, exactly as in the DXF drawings"><path class="plate1" fill-rule="evenodd" d="${ringPath(R)}${svgPath(statorOutline(d, o.S))}"/><path class="plate2" fill-rule="evenodd" d="${rot.map((s) => (s.r ? ringPath(s.r) : svgPath(s.p))).join("")}"/>${m}</svg>`; }
  const STAT = ["Not asked", "Quote requested", "Quoted", "Ordered", "Received"];
  const defaults = (d) => ({ qty: 1, t: tool(d)?.t || .35, stack: "bond", coat: true, wind: true, rotor: true, name: "", co: "", to: "", rows: {} });
  const complete = (d, o, ord) => !!ord && !!o && parts(d, o, ord).every((p) => ["Ordered", "Received"].includes(ord.rows?.[p.id]?.st));

  function view(el, c) { // c: { d, o, why, passed, order, save, toast, go }
    const { d, o } = c, w = c.order, $ = (q) => el.querySelector(q), $$ = (q) => [...el.querySelectorAll(q)];
    if (!o || c.why) { el.innerHTML = `<section class="top"><div class="in"><h2>Not ready to buy</h2><p class="wrong">${esc(c.why || "These dimensions can't be built.")}</p><p><button data-go="5">Back to the test</button></p></div></section>`; $("[data-go]").onclick = () => c.go(5); return; }
    const t = tool(d), near = nearest(d, o.S), seg = (k, opts) => `<div class="seg" role="group" aria-label="${k}">${opts.map(([v, n]) => `<button data-o="${k}" data-v="${v}">${n}</button>`).join("")}</div>`, tick = (k, n) => `<label class="tk"><input type="checkbox" id="b-${k}" data-c="${k}"> ${n}</label>`;
    el.innerHTML = `<div class="lab-grid bld"><div><figure>${preview(d, o)}<figcaption>These are the outlines in the DXF drawings: ${r2(d.Do)} mm across, ${o.S} stator slots${d.kind === "pm" ? `, ${2 * d.p} magnets` : `, ${d.Nr} rotor bars`}.</figcaption></figure><div class="extra"><h2 class="sub">Before you send</h2><ul class="pre">${""}</ul></div></div>
      <div class="side"><h2>Ask JYStator for a quote</h2><p>JYStator makes stator cores and windings to order. It has no online checkout, so you email a drawing, get a quote and pay against a purchase order.</p>
        <div class="ct"><label for="b-qty">Sets</label><input id="b-qty" type="number" min="1" max="100000" step="1" inputmode="numeric"></div>
        <div class="ct"><span>Steel sheet${t ? " (fixed by the tooling)" : ""}</span>${t ? `<b>${t.t} mm</b>` : seg("t", [[.2, "0.20 mm"], [.35, "0.35 mm"], [.5, "0.50 mm"]])}</div><div class="ct"><span>Stack held by</span>${seg("stack", [["bond", "Bonding"], ["interlock", "Interlock"], ["weld", "Welding"]])}</div>
        <fieldset><legend>Also ask for</legend>${tick("coat", "Powder-coated slots")}${tick("wind", "Winding")}${tick("rotor", "Rotor core")}</fieldset>
        <div class="two2"><label>Your name<input id="b-name" autocomplete="name" maxlength="80"></label><label>Company<input id="b-co" autocomplete="organization" maxlength="80"></label><label>Ship to (city, country)<input id="b-to" maxlength="80"></label></div>
        <p class="acts"><button id="b-zip">Download quote pack</button><button class="sec" id="b-copy">Copy email</button><a class="btn sec2" id="b-mail" href="#">Open in mail app</a></p><p id="b-msg" role="status" class="fine">Attach the zip file to the email. It holds the drawings, specification and parts list.</p></div></div>
      <div class="sheet"><h2 class="sub">The email</h2><p class="fine">To ${MAIL}</p><pre id="b-pre" tabindex="0"></pre>
      <h2 class="sub">Everything the motor needs</h2><p>JYStator doesn't list magnets, cast cages, shafts, bearings or housings, so those need other suppliers. Enter quotes as they arrive.</p><div id="b-parts"></div>
      <div class="split"><div><h2 class="sub">Ready-made tooling</h2>${t ? `<p>This design uses item ${t.item} on their list: ${t.Do} × ${t.D} mm, ${t.S} slots, ${t.t} mm steel. Using their existing die avoids paying for a new one.</p>` : `<p>${near.off < .12 ? "One of their dies is close to your design" : "None of their published dies fits this design. The nearest"}${near.off < .12 ? ": " : " is "}item ${near.item}, ${near.Do} × ${near.D} mm with ${near.S} slots. ${near.off < .12 ? "Adjusting to it would avoid tooling cost." : "They say they have over 200 dies, so ask. Otherwise prototypes are wire-cut, which needs no die."}</p>`}${t ? "" : "<p>To start from a size they already make, choose the job <b>From a stock core</b>.</p>"}</div>
      <div><h2 class="sub">How ordering works</h2><ol class="steps"><li>Send the email with the zip file attached. They say a quote takes up to 2 business days.</li><li>Check the quote, the steel data sheet and any changes they suggest. Update the design here if needed.</li><li>Raise a purchase order. They give about 12 days for wire-cut samples and 7 for samples from ready-made dies, before shipping.</li><li>Measure the first part before you order more.</li></ol></div></div>
      <p class="fine">Supplier details read from <a href="${SITE}">jystator.com</a> on 24 December 2026: <a href="${SITE}h-pd-100.html">tooling list</a>, <a href="${SITE}h-col-117.html">laminations</a>, <a href="${SITE}h-col-144.html">prototypes</a>, <a href="${SITE}h-nd-25.html">lead times</a>, <a href="${SITE}col.jsp?id=111">contact</a>. Confirm them before you pay. Ask your customs broker about duty. This course has no connection with JYStator and hasn't vetted it. Before you spend money on parts, have a motor engineer check the design. A home-built motor has no safety listing, and running one needs guarding, earthing and overload protection.</p></div>`;
    const table = () => { const ps = parts(d, o, w); let sum = 0, n = 0; for (const p of ps) { const v = parseFloat(w.rows[p.id]?.price); if (v >= 0) { sum += v; n++; } } $("#b-sum").textContent = n ? `Quoted so far: USD ${sum.toLocaleString("en-US", { maximumFractionDigits: 2 })} for ${n} of ${ps.length} parts` : "No quotes entered yet."; };
    const draw = () => {
      const m = email(d, o, w); $("#b-pre").textContent = `Subject: ${m.subject}\n\n${m.body}`; $("#b-mail").href = `mailto:${MAIL}?subject=${encodeURIComponent(m.subject)}&body=${encodeURIComponent(m.body)}`;
      $(".pre").innerHTML = checks(d, o, w, c.passed).map(([ok, a, b]) => `<li class="${ok ? "ok" : "no"}"><b>${ok ? "✓" : "!"}</b><span>${a}${ok ? "" : `<br><small>${b}</small>`}</span></li>`).join("");
      $$("[data-o]").forEach((b) => b.setAttribute("aria-pressed", String(w[b.dataset.o]) === b.dataset.v)); $$("[data-c]").forEach((b) => (b.checked = !!w[b.dataset.c]));
      $("#b-parts").innerHTML = parts(d, o, w).map((p) => `<div class="pt"><div><b>${p.n}</b> <em>${p.jy ? "JYStator" : "Another supplier"}</em><p>${esc(p.t)}</p></div><label>Quote, USD<input data-p="${p.id}" id="p-${p.id.replace(/\W/g, "")}" type="number" min="0" step="0.01" inputmode="decimal"></label><label>Status<select data-s2="${p.id}" id="s-${p.id.replace(/\W/g, "")}">${STAT.map((s) => `<option>${s}</option>`).join("")}</select></label></div>`).join("") + '<p id="b-sum" class="sum" role="status"></p>';
      $$("[data-p]").forEach((e) => { e.value = w.rows[e.dataset.p]?.price ?? ""; e.oninput = () => { (w.rows[e.dataset.p] = w.rows[e.dataset.p] || {}).price = e.value; c.save(); table(); }; }); $$("[data-s2]").forEach((e) => { e.value = w.rows[e.dataset.s2]?.st || STAT[0]; e.onchange = () => { (w.rows[e.dataset.s2] = w.rows[e.dataset.s2] || {}).st = e.value; c.save(); c.rail(); }; }); table();
    };
    if (t) w.t = t.t; draw(); $("#b-qty").value = w.qty; $("#b-qty").oninput = (e) => { const v = Math.round(+e.target.value); if (v >= 1) { w.qty = v; c.save(); draw(); } };
    for (const k of ["name", "co", "to"]) { const e = $("#b-" + k); e.value = w[k] || ""; e.oninput = () => { w[k] = e.value; c.save(); const m = email(d, o, w); $("#b-pre").textContent = `Subject: ${m.subject}\n\n${m.body}`; $("#b-mail").href = `mailto:${MAIL}?subject=${encodeURIComponent(m.subject)}&body=${encodeURIComponent(m.body)}`; }; }
    $$("[data-o]").forEach((b) => (b.onclick = () => { const v = b.dataset.v; w[b.dataset.o] = isNaN(+v) ? v : +v; c.save(); draw(); })); $$("[data-c]").forEach((b) => (b.onchange = () => { w[b.dataset.c] = b.checked; c.save(); draw(); }));
    const say = (t2) => { $("#b-msg").textContent = t2; };
    $("#b-copy").onclick = async () => { const m = email(d, o, w); try { await navigator.clipboard.writeText(`Subject: ${m.subject}\n\n${m.body}`); say("Email copied. Remember to attach the zip file."); } catch { say("Copying is blocked here. Select the email text and copy it."); } };
    $("#b-zip").onclick = async () => { const data = pack(d, o, w, w), filename = `motor-quote-pack-${r2(d.Do)}mm-${o.S}slot.zip`; try { if (window.claude?.use) { if (!dl) throw { code: "unavailable" }; await dl.save({ filename, data }); } else { const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([data], { type: "application/zip" })); a.download = filename; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); } say("Quote pack saved. Attach it to the email."); } catch (e) { say(e?.code === "declined" ? "Download cancelled." : "This view can't save files. Open the page in a browser, or use the offline file."); } };
  }
  let dl = null; if (typeof window !== "undefined" && window.claude?.use) claude.use("downloads").then((x) => (dl = x)).catch(() => {});
  return { view, defaults, complete, STOCK, TOOLS, tool, statorOutline, barOutline, area, drawings, email, parts, checks, pack, zip, nearest };
})();
if (typeof module !== "undefined") module.exports = { DesignBuy };
