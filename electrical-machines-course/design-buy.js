// Vendor questions: a practice conversation in which a pretend stator vendor asks what a real one needs to know
// and reacts to the learner's own design. Nothing is sent or ordered. The stock core sizes come from the tooling
// list on jystator.com, read on 24 December 2026.
const DesignBuy = (() => {
  const SITE = "https://jystator.com/";
  // "Inner Stator" rows of the Ready-Made Stator Tooling List: item, OD, ID, slots, sheet thickness
  const TOOLS = [[60, 28.6, 16.8, 6, .35], [61, 28.6, 17.6, 12, .2], [62, 33.8, 16.8, 6, .35], [63, 34.3, 19.1, 12, .35], [64, 34, 23, 18, .35], [65, 38, 20, 12, .35], [66, 38, 21.8, 18, .35], [67, 39.7, 21.8, 6, .35], [68, 41, 23, 6, .35], [69, 41.8, 24, 12, .35], [70, 52, 29, 6, .35], [71, 63.2, 31.2, 12, .35], [72, 63.5, 36.5, 12, .35], [73, 76.1, 44.1, 12, .2], [74, 81.65, 49.8, 12, .35], [75, 100, 77, 24, .35], [76, 101.8, 63.6, 12, .2], [77, 104.6, 56.5, 27, .5], [78, 106, 82, 36, .2]].map(([item, Do, D, S, t]) => ({ item, Do, D, S, t }));
  const STOCK = TOOLS.filter((t) => t.D > 40 && t.S % 6 === 0);
  const r2 = (x, n = 2) => String(+(+x).toFixed(n)), shaftOf = (d) => Math.round(d.D * .34);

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

  const rotorShapes = (d) => { const Dr = d.D - 2 * d.g; return d.kind === "pm" ? [{ r: Dr / 2 - d.hM }, { r: shaftOf(d) / 2 }] : [{ r: Dr / 2 }, { r: shaftOf(d) / 2 }, ...Array.from({ length: d.Nr }, (_, i) => ({ p: barOutline(d, i) }))]; };
  /* ---- words ---- */
  const tool = (d) => TOOLS.find((t) => t.item === d.tool);

  /* ---- the vendor's questions: key, question, options as [value, label, acceptable, reply] ---- */
  function ask(d, o, a) {
    const tl = tool(d), f = Math.round(o.f), gap = r2(d.g), hot = Math.round(50 + (o.rated ? o.rated.dT : 80)), full = Math.round(o.gross * 100), n = d.zc / 2, part = (t) => Math.round(t / d.g * 100), one = +a.qty === 1 && !tl;
    const turns = (v) => [v, tx`${v} turns`, v === n, v === n ? tx`Agreed. Two coil sides share each slot, so ${d.zc} conductors per slot make ${n} turns per coil.` : tx`That doesn't match your design. Two coil sides share each slot, so ${d.zc} conductors per slot make ${n} turns per coil.`];
    const cls = (k, t) => [k, tx`Class ${k}, ${t} °C`, t >= hot, t >= hot ? tx`That covers it. With 40 °C air and your predicted rise, the hottest copper reaches about ${hot} °C.` : tx`Too low. With 40 °C air and your predicted rise, the hottest copper reaches about ${hot} °C.`];
    return [
      ["draw", tx("What can you send us to work from?"), [
        ["photo", tx("A photo of an old stator"), false, tx("We can't cut steel from a photo. We need every dimension: diameters, slot shape, tooth width and stack length.")],
        ["dxf", tx("A dimensioned drawing, as DXF or STEP"), true, tx`Good. We read ${r2(d.Do)} mm outside, ${r2(d.D)} mm bore, ${o.S} slots and a ${d.L} mm stack.`],
        ["power", tx("The power and speed I want"), false, tx("That describes a motor, not a stator. Someone has to design the laminations and winding first. You already did, so send the drawing.")]]],
      ["qty", tx("How many do you need?"), [
        [1, tx("One prototype"), true, tl ? tx("We have a die for this core, so even one piece needs no new tooling.") : tx("We'd cut one piece by wire or laser. You pay for no die, but each lamination takes time.")],
        [200, tx("About 200"), true, tl ? tx("We have a die for this core, so you'd pay mainly for steel, stamping and winding.") : tx("At this volume we'd compare cutting with a simple die. Expect a separate charge for tooling.")],
        [20000, tx("20 000 a year"), true, tx("That justifies a progressive die. It costs a lot once, and then each lamination costs little. Agree in writing who owns the die.")]]],
      ["steel", tx("Which steel sheet?"), [
        [.2, "0.20 mm", tl ? tl.t === .2 : true, tl && tl.t !== .2 ? tx`The existing die is set for ${tl.t} mm sheet.` : f < 120 ? tx`It works, but at ${f} Hz thin sheet costs more and saves little.` : tx`A good choice at ${f} Hz. Thin sheet keeps eddy-current loss down.`],
        [.35, "0.35 mm", tl ? tl.t === .35 : true, tl && tl.t !== .35 ? tx`The existing die is set for ${tl.t} mm sheet.` : tx`A common choice, and it suits ${f} Hz. Name the grade too, such as M270-35A.`],
        [.5, "0.50 mm", tl ? tl.t === .5 : f < 120, tl && tl.t !== .5 ? tx`The existing die is set for ${tl.t} mm sheet.` : f < 120 ? tx`Fine at ${f} Hz and usually the cheapest. Core loss will be somewhat higher than with 0.35 mm.` : tx`Too thick for ${f} Hz. Classical eddy-current loss grows with the square of thickness.`]]],
      ["stack", tx("How should we hold the stack together?"), [
        ["bond", tx("Bonding"), true, tx("Good for prototypes and quiet motors. The laminations stay insulated from each other.")],
        ["interlock", tx("Interlocking dimples"), !one, one ? tx("The dimples are pressed by a stamping die, and a single cut piece has none. Choose bonding or welding.") : tx("Fine for stamped cores. The stack holds itself together as it leaves the die.")],
        ["weld", tx("Welding"), true, tx("Quick and strong. The seams join laminations at the outside, so core loss rises slightly.")]]],
      ["bore", tx("What tolerance do you need on the bore?"), [
        [.02, "±0.02 mm", true, tx`Good. That is about ${part(.02)}% of your ${gap} mm air gap.`],
        [.2, "±0.2 mm", false, tx`That is ${part(.2)}% of your ${gap} mm air gap. The rotor would be pulled to one side, or even rub.`],
        ["none", tx("No tolerance given"), false, tx("Then we have to guess, or stop and ask. Put a tolerance on every dimension that matters.")]]],
      ["turns", tx("How many turns in each coil?"), [Math.max(1, Math.floor(n / 2)), n, d.zc].filter((v, i, l) => l.indexOf(v) === i).map(turns)],
      ["coat", tx("How should we insulate the slots?"), [
        ["powder", tx("Epoxy powder coating"), o.gross <= .74, o.gross <= .74 ? tx`That fits. Your slot is ${full}% full, so there is room for the coating.` : tx`Coating takes space, and your slot is already ${full}% full. Use paper liners, or go back and leave more room.`],
        ["paper", tx("Paper slot liners"), true, tx("The usual choice for wire-wound stators. Tell us the thickness so that the wire still fits.")],
        ["none", tx("Nothing, the wire has enamel"), false, tx("The edges of the steel would cut the enamel and short the winding to the core. Every slot needs insulation.")]]],
      ["cls", tx("Which temperature class?"), [cls("B", 130), cls("F", 155), cls("H", 180)]],
      ["test", tx("What should we test before we ship?"), [
        ["full", tx("Winding resistance, insulation and surge tests"), true, tx("Good. Those catch wrong turns, damaged insulation and shorted turns. Ask for the report with the parts.")],
        ["look", tx("Just check that it looks right"), false, tx("A shorted turn can't be seen. Ask for resistance, high-voltage insulation and surge tests.")]]],
    ];
  }
  const answers = (d, o, ord) => { const a = ord.a, qs = ask(d, o, a); return qs.map(([k, q, opts]) => ({ k, q, opts, hit: opts.find((x) => String(x[0]) === String(a[k])) })); };
  const defaults = () => ({ a: {} });
  const complete = (d, o, ord) => !!o && !!ord?.a && answers(d, o, ord).every((q) => q.hit && q.hit[2]);
  function sheet(d, o, ord) { // what the learner would put in a real request
    const pick = Object.fromEntries(answers(d, o, ord).map((q) => [q.k, q.hit[1]])), sh = shaftOf(d);
    return [[tx("Stator core"), tx`${r2(d.Do)} mm outside, ${r2(d.D)} mm bore ${pick.bore}, ${o.S} slots, ${d.L} mm stack`], [tx("Quantity"), pick.qty], [tx("Steel"), pick.steel], [tx("Stack held by"), pick.stack], [tx("Winding"), tx`${2 * d.p} poles, coil span ${d.y} slots, ${pick.turns} per coil, ${d.str} × ${r2(d.dw)} mm enamelled copper wire, ${d.conn === "D" ? tx("delta") : tx("star")}`], [tx("Slot insulation"), pick.coat], [tx("Temperature class"), pick.cls], [tx("Tests"), pick.test],
      [tx("Rotor"), d.kind === "pm" ? tx`${r2(d.D - 2 * d.g)} mm outside, ${sh} mm shaft bore, ${2 * d.p} magnets ${r2(d.hM)} mm thick` : tx`${r2(d.D - 2 * d.g)} mm outside, ${sh} mm shaft bore, ${d.Nr} bars ${r2(d.bb)} × ${r2(d.hb)} mm`]];
  }

  /* ---- page ---- */
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
  const svgPath = (p) => p.map(([x, y, b], i) => { const [u, v] = p[(i + 1) % p.length], k = Math.abs(b) > 1e-9; return `${i ? "" : `M${x.toFixed(2)} ${(-y).toFixed(2)}`}${k ? `A${(Math.hypot(u - x, v - y) / 2 / Math.sin(2 * Math.atan(Math.abs(b)))).toFixed(2)} ${(Math.hypot(u - x, v - y) / 2 / Math.sin(2 * Math.atan(Math.abs(b)))).toFixed(2)} 0 0 ${b > 0 ? 0 : 1} ` : "L"}${u.toFixed(2)} ${(-v).toFixed(2)}`; }).join("") + "Z", ringPath = (r) => `M${r} 0A${r} ${r} 0 1 0 ${-r} 0A${r} ${r} 0 1 0 ${r} 0Z`;
  function preview(d, o) { const R = d.Do / 2, rot = rotorShapes(d), k = R * 1.04; let m = ""; if (d.kind === "pm") { const r1 = d.D / 2 - d.g, r0 = r1 - d.hM; for (let i = 0; i < 2 * d.p; i++) { const h = d.arc * Math.PI / (2 * d.p), a = i * Math.PI / d.p, q = (r, t) => `${(r * Math.cos(t)).toFixed(2)} ${(-r * Math.sin(t)).toFixed(2)}`; m += `<path class="${i % 2 ? "fs" : "fn"}" d="M${q(r1, a - h)}A${r1} ${r1} 0 0 0 ${q(r1, a + h)}L${q(r0, a + h)}A${r0} ${r0} 0 0 1 ${q(r0, a - h)}Z"/>`; } }
    return `<svg class="cutview" viewBox="${-k} ${-k} ${2 * k} ${2 * k}" role="img" aria-label="${tx`Stator and rotor lamination outlines`}"><path class="plate1" fill-rule="evenodd" d="${ringPath(R)}${svgPath(statorOutline(d, o.S))}"/><path class="plate2" fill-rule="evenodd" d="${rot.map((s) => (s.r ? ringPath(s.r) : svgPath(s.p))).join("")}"/>${m}</svg>`; }
  function view(el, c) { // c: { d, o, why, passed, order, save, go, rail }
    const { d, o } = c, ord = c.order, $$ = (q) => [...el.querySelectorAll(q)];
    if (!o || c.why) { el.innerHTML = `<div class="ask"><h2>${tx`The vendor can't quote this yet`}</h2><p class="wrong">${esc(c.why || tx("These dimensions can't be built."))}</p><p><button data-go="5">${tx`Back to the test`}</button></p></div>`; el.querySelector("[data-go]").onclick = () => c.go(5); return; }
    let open = null;
    const draw = (focus) => {
      const qs = answers(d, o, ord), now = open || qs.find((q) => !q.hit)?.k, done = qs.filter((q) => q.hit && q.hit[2]).length, ok = done === qs.length;
      const first = qs.findIndex((q) => q.k === now);
      const card = (q, i) => q.k === now ? `<li class="now"><h3>${q.q}</h3><div class="opts">${q.opts.map((x) => `<button data-a="${x[0]}">${x[1]}</button>`).join("")}</div></li>` : q.hit ? `<li class="${q.hit[2] ? "ok" : "no"}"><h3>${q.q}</h3><p class="you"><b>${q.hit[2] ? "✓" : "!"}</b> ${q.hit[1]}</p><p>${q.hit[3]}</p><button class="sec" data-e="${q.k}">${tx`Change answer`}</button></li>` : "";
      el.innerHTML = `<div class="lab-grid bld vend"><div><h2>${tx`What a vendor would ask`}</h2><p>${tx`This is practice. A pretend vendor looks at your design and asks what a real one would. Nothing is sent, and no order is placed.`}</p><p class="cnt" role="status">${tx`${done} of ${qs.length} settled`}</p><ol class="talk">${qs.map(card).join("")}</ol></div>
        <div class="side"><figure>${preview(d, o)}<figcaption>${tx`The drawing on the vendor's desk: ${r2(d.Do)} mm across, ${o.S} stator slots${d.kind === "pm" ? tx`, ${2 * d.p} magnets` : tx`, ${d.Nr} rotor bars`}.`}</figcaption></figure>${c.passed ? "" : `<p class="wrong">${tx`This motor doesn\'t meet its specification yet. A vendor would still build it, exactly as drawn. Finish step 5 first.`}</p>`}</div></div>
        ${ok ? `<div class="sheet"><h2 class="sub">${tx`Your request sheet`}</h2><p>${tx`The vendor has what it needs. This is what a complete request for your motor says.`}</p><dl class="req">${sheet(d, o, ord).map(([a, b]) => `<div><dt>${a}</dt><dd>${b}</dd></div>`).join("")}</dl><h2 class="sub">${tx`Expect these too`}</h2><ul><li>${tx`Delivery address, date and who pays freight and duty`}</li><li>${tx`Payment terms, and who owns any tooling`}</li><li>${tx`Certificates for the steel and the insulation system`}</li><li>${tx`A first sample to measure before the rest are made`}</li></ul><p>${tx`A stator vendor usually doesn't supply the shaft, bearings, housing or drive, so plan for those separately.`}</p>
        <h2 class="sub">${tx`Want a real one?`}</h2><p>${tx`You can buy your own stator at <a href="${SITE}">JYStator</a>, which makes stator cores and windings to order. This course has no connection with them. Have a motor engineer check the design before you spend money.`}</p></div>` : ""}`;
      $$("[data-a]").forEach((b) => (b.onclick = () => { ord.a[now] = isNaN(+b.dataset.a) ? b.dataset.a : +b.dataset.a; open = null; c.save(); c.rail(); draw(first + 1); }));
      $$("[data-e]").forEach((b) => (b.onclick = () => { open = b.dataset.e; draw(); el.querySelector(".now button")?.focus(); }));
      if (focus) (el.querySelector(".now button") || el.querySelector(".sheet h2"))?.focus({ preventScroll: true });
    };
    draw();
  }
  return { view, defaults, complete, STOCK, TOOLS, tool, statorOutline, barOutline, area, answers, sheet };
})();
if (typeof module !== "undefined") module.exports = { DesignBuy };
