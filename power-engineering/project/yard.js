/* Substation equipment: David's guide, with its three pictures. All positions are on a 2000 x 1125 grid laid over each picture. */
/* at: pin. box: [center x, center y, width] to move in on. pic: a second view, [picture, x, y, w, h, caption]. mech: a moving drawing from page 1. */
const YARD = [
  { id: "rods", name: "Lightning rods", at: [560, 88], box: [420, 215, 680], sum: "Bare metal points at the very top of the yard. They take the strike so the equipment doesn’t.",
    nums: [["Look for", "Thin spikes on the tallest steel"], ["Side", "Over the whole yard"], ["Connected to", "Ground, never a live wire"]],
    how: ["Lightning tends to strike the tallest grounded thing nearby.", "The rod is tied to the steel, and the steel to a grid of copper buried under the yard.", "The strike runs into the earth, past the transformer and the buses."],
    pic: ["photo", 440, 60, 260, 200, "A rod on a steel mast, taller than the transformer beside it."] },
  { id: "arresters", name: "Lightning arresters", at: [413, 515], box: [430, 540, 600], sum: "Ribbed columns wired from each live phase to ground. They block normal voltage and let a surge through.",
    nums: [["Look for", "One ribbed column per phase, near the line or a bushing"], ["Side", "Both"], ["Also called", "Surge arresters"]],
    how: ["At normal voltage they pass almost nothing, like an open switch.", "When lightning pushes the voltage up, they conduct within a millionth of a second and send the surge to ground.", "Then they block again by themselves.", "A rod catches the strike itself. An arrester deals with the surge that still gets onto the wires."], mech: "arr", more: ["system-arr", "See the voltage with and without one"] },
  { id: "switches", name: "Disconnect switches", at: [600, 592], box: [600, 620, 600], sum: "Hinged metal blades that leave a gap you can see. They prove that a piece of equipment is cut off.",
    nums: [["Look for", "Long flat blades between pairs of insulators"], ["Side", "Mostly high side"], ["Can stop a fault", "No"]],
    how: ["The breaker stops the current first. Then the disconnect opens.", "Opened under load, it draws a long arc in open air, because it has nothing to put the arc out with.", "Crews want one on each side of whatever they work on."], pic: ["arc", 60, 215, 880, 660, "One phase of a disconnect with its blade up. The arc is the thing to avoid."] },
  { id: "breaker", name: "Circuit breaker", at: [786, 752], box: [785, 715, 600], sum: "The switch that can stop anything, including a short circuit, without a person touching it.",
    nums: [["Look for", "A tank or cabinet with bushings leaning outward"], ["Side", "Both"], ["Can stop a fault", "Yes"]],
    how: ["Relays watch the current. When it jumps, they trip the breaker.", "The contacts part inside a closed chamber, and gas or vacuum puts out the arc.", "Operators can open it from far away too, for repairs or planned outages."], pic: ["arc", 1070, 215, 860, 645, "A breaker chamber cut open. Arrows show gas blown across the arc."], more: ["system-brk", "Watch a breaker trip"] },
  { id: "busbars", name: "Bus bars", at: [905, 408], box: [850, 440, 640], sum: "Stiff metal tubes that carry current across the yard. Everything connects to them.",
    nums: [["Look for", "Straight tubes in threes, high on insulators"], ["Side", "Both"], ["Why three", "One for each phase"]],
    how: ["A tube carries a lot of current and holds its own weight between posts.", "Lines, breakers and transformers tap onto it with short flexible jumpers.", "It stays put when a fault pushes the phases apart."], pic: ["photo", 830, 0, 1170, 658, "Three bus tubes, one per phase, with jumpers dropping to the regulators."], more: ["switchboard", "See buses inside a switchboard"] },
  { id: "insulators", name: "Insulators", at: [692, 432], box: [710, 440, 560], sum: "Ribbed columns that hold live metal up and keep it away from grounded steel.",
    nums: [["Look for", "Stacked skirts, brown or gray"], ["Side", "Both"], ["Taller means", "More voltage"]],
    how: ["They are made of porcelain, glass or a polymer, none of which conducts.", "The skirts make the path along the surface long, and keep part of it dry in rain.", "An arrester looks much the same from outside. A plain insulator only holds something up. An arrester also has a wire to ground."], mech: "ins", more: ["system-ins", "Compare the two paths"] },
  { id: "transformer", name: "Three-phase power transformer", at: [1030, 742], box: [1100, 690, 720], sum: "The reason the yard exists. It takes high voltage in and gives street voltage out.",
    nums: [["Look for", "The biggest tank, with cooling fins, on a concrete pad"], ["Example", "34.5 kV in, 12.47 kV out"], ["High side", "The three tall bushings"]],
    how: ["Tall bushings are the high-voltage side. Short ones are the low-voltage side. More voltage needs more distance to the tank.", "Oil inside carries heat out to the fins.", "It is usually bought larger than today’s load, so the area has room to grow."], pic: ["photo", 300, 150, 780, 760, "Tall bushings at the left bring power in. Short ones at the right take it out to the bus."], more: ["system-subx", "See inside a substation transformer"] },
  { id: "regulators", name: "Voltage regulators", at: [1410, 795], box: [1400, 780, 640], sum: "Three cylinders that keep street voltage steady as the load goes up and down.",
    nums: [["Look for", "Three matching cans in a row, one per phase"], ["Side", "Low side, after the transformer"], ["Typical range", "10% up or down, in 32 small steps"]],
    how: ["Heavy load pulls the voltage down along the line.", "Each regulator watches its own phase and switches taps on a winding to add or take away a little voltage.", "Each step is about 5/8 of a percent, which is hard to notice in a lamp."], pic: ["photo", 985, 380, 580, 650, "The round dial on each tank shows which step it is on."] },
  { id: "fused", name: "Fused disconnects", at: [1465, 425], box: [1455, 450, 600], sum: "A fuse inside a hinged tube. When it blows, the tube drops open where everyone can see it.",
    nums: [["Look for", "Slanted tubes hanging from a crossarm"], ["Side", "Low side, on branch circuits"], ["Also called", "Fused cutouts"]],
    how: ["Too much current melts the fuse link.", "The melted link lets go of a latch, and the tube swings down.", "Only that branch goes dark. A crew fits a new link and closes it again."], mech: "cut", more: ["system-cut", "Blow a fuse and see what goes dark"] },
  { id: "recloser", name: "Recloser", at: [1716, 547], box: [1720, 520, 600], sum: "A breaker that tries again. Most faults on overhead lines clear by themselves, so it tests the line before giving up.",
    nums: [["Look for", "A small tank with bushings, on a pole or stand"], ["Side", "Low side, on outgoing lines"], ["Label in the picture", "Reconnector"]],
    how: ["A branch or an animal touches the line, and the recloser opens.", "It waits a moment, then closes again. If the fault is gone, the lights only blinked.", "If the fault is still there it opens again. After a few tries, at most four, it locks open and a crew has to come."],
    draw: (t) => { const u = (t / TAU * .5) % 1, x0 = 24, W = 312, seg = [[0, .16, 1], [.16, .2, 9], [.2, .3, 0], [.3, .34, 9], [.34, .52, 0], [.52, .56, 9], [.56, .78, 0], [.78, .82, 9], [.82, 1, 0]], now = seg.find((s) => u >= s[0] && u < s[1]) || seg[8];
      let r = ""; for (const [a, b, v] of seg) { const h = v === 9 ? 78 : v ? 16 : 2, on = u >= a; r += re(x0 + a * W, 132 - h, (Math.min(b, Math.max(a, u)) - a) * W, h, v === 9 ? CA : v ? "#6fe39b" : DIM); if (on && v === 9) r += tx(x0 + (a + b) / 2 * W, 46, "trip", mid + ' class="s"'); }
      return tx(180, 24, now[2] === 9 ? "Fault current: it opens" : now[2] ? "Normal current" : u > .82 ? "Locked open: a crew is needed" : "Open, waiting to try again", mid + ' class="b"') + r + ln(`M${x0} 133H${x0 + W}`, "#b4c5c8", 1.5) + ln(`M${x0 + u * W} 54V140`, "#fff", 1.5) + tx(24, 158, "Current over time, fault never clears", 'class="s"') + tx(24, 178, "Real waits run from under a second to many", 'class="s"') + tx(24, 196, "seconds. The first is often the shortest.", 'class="s"'); } } ];
const YPHOTO = [
  { n: "High-voltage bushings", t: "Three tall ones. This is where power comes in.", at: [567, 330], box: [570, 320, 620] },
  { n: "Low-voltage bushings", t: "Shorter, because the voltage is lower. They feed the bus tubes.", at: [770, 395], box: [780, 380, 560] },
  { n: "Oil expansion tank", t: "Also called a conservator. Gives the oil room to swell as it warms.", at: [440, 368], box: [500, 380, 620] },
  { n: "Cooling fins", t: "Oil flows through them and gives its heat to the air.", at: [580, 640], box: [560, 640, 760] },
  { n: "Bus tubes", t: "Three of them, one per phase, running above the regulators.", at: [1420, 135], box: [1400, 230, 900] },
  { n: "Voltage regulators", t: "Three cans for three phases. Each corrects its own.", at: [1100, 830], box: [1270, 740, 760] },
  { n: "Step indicator", t: "The pointer shows how far the regulator is raising or lowering the voltage.", at: [1128, 562], box: [1170, 590, 460] },
  { n: "Concrete curb", t: "Holds the oil in if a tank leaks.", at: [600, 1030], box: [640, 950, 900] } ];
const YQUIZ = [
  ["How can you tell the high-voltage side of a substation transformer from the low-voltage side?", ["The low-voltage side has more cooling fins", "The high-voltage side has much taller bushings", "The low-voltage side has taller lightning rods", "The high-voltage side is painted darker"], 1, "Higher voltage needs more distance between the live terminal and the grounded tank, so its bushings are taller."],
  ["Why do voltage regulators often stand in groups of three?", ["One runs, one is a backup and one is a spare", "One each for high, medium and low voltage", "One for each phase", "They step the voltage down in three stages"], 2, "The line has three phases, and each can carry a different load. One regulator corrects one phase."],
  ["What closes a line again by itself after a branch or an animal touches it?", ["A disconnect switch", "A recloser", "A fused disconnect", "A lightning arrester"], 1, "A recloser opens, waits and tries again. The yard picture calls it a “Reconnector.”"],
  ["What can a circuit breaker do that a disconnect switch can’t?", ["Work without insulators", "Leave a gap you can see", "Stop fault current, by putting out the arc in a chamber", "Hang on a wooden pole"], 2, "A disconnect has no way to put out a large arc. Its strength is the visible gap."] ];
const picSvg = (k, vb, label, extra = "") => `<svg viewBox="${vb}" role="${extra ? "group" : "img"}" aria-label="${label}"><image href="${YPICS[k]}" width="2000" height="1125"/>${extra}</svg>`;
/* which item in the pictures belongs to which part of the drawing on page 1 */
const YARDOF = { rods: "rods", sarr: "arresters", disc: "switches", brk: "breaker", tube: "busbars", subx: "transformer", reg: "regulators", recl: "recloser", ins: "insulators", cut: "fused" };
const YCROP = { arresters: [270, 415, 330, 250, "The ribbed columns on the stand are the arresters."], recloser: [1575, 330, 320, 240, "The box on the pole is the recloser. The picture calls it a “Reconnector.”"], insulators: [590, 330, 300, 225, "Ribbed columns holding up the live tubes."], fused: [1330, 335, 260, 195, "Three slanted fuse tubes on a crossarm."] };
const ACOF = { pad: ["padfront", "system-padfront", "The front panel, part by part.", "Explore the picture"], ulat: ["padschem", "system-padwiring", "The wiring from the loop to the house panel.", "Explore the wiring"], tower: ["acdc", "picture", "How an AC line differs from a DC one. This system uses AC only.", "Compare AC and DC"], conv: ["convs", "converters", "The two kinds of converter. Offshore platforms use the kind on the right.", "Explore the picture"], sea: ["cable", "cable", "A subsea cable cut across, with its field under AC and under DC.", "Explore the picture"], dcl: ["acdc", "picture", "How a DC line differs from an AC one. This system uses DC between its two stations.", "Compare AC and DC"], inv: ["links", "links", "Three ways to build a DC link.", "Explore the picture"] };
const partPic = (id) => { if (ACOF[id]) { const [k, at, cap, go] = ACOF[id], to = at.includes("-") ? at : "hvdc-" + at; return `<a href="#${to}">${picSvg(k, "0 0 2000 1125", cap)}</a><figcaption>${cap} <a class="go" style="margin:0;padding:4px 0" href="#${to}">${go}</a></figcaption>`; } const p = YARD.find((y) => y.id === YARDOF[id]); if (!p) return ""; const [k, x, y, w, h, cap] = p.pic || ["yard", ...YCROP[p.id]]; return `<a href="#yard-${p.id}">${picSvg(k, [x, y, w, h].join(" "), cap)}</a><figcaption>${cap} <a class="go" style="margin:0;padding:4px 0" href="#yard-${p.id}">Find it in the yard</a></figcaption>`; };
const frontPics = (set) => [[["yard", "yard", "The whole yard", "Ten numbered items to recognize"], ["yard-transformer", "photo", "Transformer and regulators", "Tall and short bushings, cooling fins and dials"], ["yard-switches", "arc", "Disconnect switch and circuit breaker", "Why only one can stop a current"]], [["hvdc-picture", "acdc", "AC and DC lines", "Three wires or two, and what the current does inside them"], ["hvdc-converters", "convs", "Two kinds of converter", "Thyristor valves and transistor modules"], ["hvdc-links", "links", "Three ways to build a DC link", "Back-to-back, monopole and bipole"], ["hvdc-cable", "cable", "Inside a subsea cable", "Why long undersea cables carry DC"]]][set].map(([h, k, t, s]) => `<a href="#${h}">${picSvg(k, "0 0 2000 1125", t)}<b>${t}</b><span>${s}</span></a>`).join("");
/* a picture with numbered pins that can move in on one of them */
function quizBox(host, tally, items, hello) {
  let right = 0, done = 0; const score = () => $(tally).textContent = done ? `${right} right out of ${done} answered.` : hello;
  $(host).innerHTML = items.map(([q, o]) => `<div class="q" style="display:block"><h3>${q}</h3><div>${o.map((a) => `<button>${a}</button>`).join("")}</div><p aria-live="polite"></p></div>`).join("");
  [...$(host).children].forEach((box, i) => { const [, , ok, why] = items[i], bs = [...box.querySelectorAll("button")]; bs.forEach((b, j) => b.onclick = () => { bs.forEach((x) => x.disabled = true); bs[ok].classList.add("yes"); if (j !== ok) b.classList.add("no"); done++; if (j === ok) right++; box.querySelector("p").textContent = (j === ok ? "Right. " : "Not quite. ") + why; score(); }); }); score();
}
/* a list of notes that goes with a picture in viewer(). Returns the viewer */
function noted(pic, legend, whole, k, label, items) {
  const V = viewer($(pic), k, label, items, (i) => place(i)), L = $(legend), place = (i) => { V.sel(i); V.go(items[i].box); L.querySelectorAll("button").forEach((b, j) => b.setAttribute("aria-current", i === j)); };
  L.innerHTML = items.map((p, i) => `<li><button><i>${i + 1}</i><span><b>${p.n}</b><span>${typeof p.t === "function" ? p.t() : p.t}</span></span></button></li>`).join("");
  L.querySelectorAll("button").forEach((b, i) => b.onclick = () => { place(i); if ($(pic).getBoundingClientRect().top < 0) $(pic).scrollIntoView({ block: "start", behavior: calm.matches ? "auto" : "smooth" }); }); $(whole).onclick = () => V.whole(); return V;
}
function viewer(host, k, label, items, pickItem) {
  host.innerHTML = picSvg(k, "0 0 2000 1125", label, items.map((p, i) => `<g class="pin" data-i="${i}" role="button" tabindex="0" aria-label="${p.name || p.n}"><circle r="20" class="hit"/><circle r="11.5" class="dot"/><text y="4.6">${i + 1}</text></g>`).join(""));
  const svg = host.firstElementChild, pinEls = [...svg.querySelectorAll(".pin")], all = [1000, 562.5, 2000]; let cam = all, from = all, to = all, k1 = 1;
  const draw = () => { const cw = svg.clientWidth; if (!cw) return; const r = cw / svg.clientHeight, w = cam[2], h = w / r, s = w / cw, put = (c, d, max) => d >= max ? (max - d) / 2 : clamp(c - d / 2, 0, max - d);
    svg.setAttribute("viewBox", `${put(cam[0], w, 2000).toFixed(1)} ${put(cam[1], h, 1125).toFixed(1)} ${w.toFixed(1)} ${h.toFixed(1)}`); pinEls.forEach((p, i) => p.setAttribute("transform", `translate(${items[i].at}) scale(${s})`)); };
  const go = (v) => { from = cam; to = v; k1 = calm.matches ? 1 : 0; if (k1) { cam = v; draw(); } };
  svg.addEventListener("click", (e) => { const p = e.target.closest(".pin"); if (p) pickItem(+p.dataset.i); });
  svg.addEventListener("keydown", (e) => { const p = e.target.closest(".pin"); if (p && (e.key === "Enter" || e.key === " ")) { e.preventDefault(); pickItem(+p.dataset.i); } });
  new ResizeObserver(draw).observe(svg);
  return { go, whole: () => go(all), sel: (i) => pinEls.forEach((p, j) => p.classList.toggle("sel", i === j)), frame(dt) { if (k1 < 1) { k1 = Math.min(1, k1 + dt / .8); const e = k1 < .5 ? 4 * k1 ** 3 : 1 - ((-2 * k1 + 2) ** 3) / 2; cam = from.map((v, i) => i === 2 ? v * (to[2] / v) ** e : v + (to[i] - v) * e); draw(); } } };
}
function yardPage() {
  const pic = picSvg;
  let V, P, cur = 0, T = .9, last = 0, playing = !calm.matches; const E = { stage: $("y-stage"), has: (id) => YARD.some((p) => p.id === id) };
  const mech = () => { const p = YARD[cur], q = p.mech && PARTS.find((x) => x.id === p.mech); if (!q && !p.draw) return; const was = S.fuse; if (p.mech === "cut") S.fuse = T % 12 < 6; $("y-mech").innerHTML = q ? q.m(T, calc()) : p.draw(T); S.fuse = was; };
  function pick(i, move = true) {
    cur = i; const p = YARD[i]; $("y-name").textContent = p.name; $("y-sum").textContent = p.sum; $("y-count").textContent = `Item ${i + 1} of ${YARD.length}`; $("y-prev").disabled = !i; $("y-next").disabled = i === YARD.length - 1;
    $("y-nums").innerHTML = p.nums.map(([a, b]) => `<div><dt>${a}</dt><dd>${b}</dd></div>`).join(""); $("y-how").innerHTML = p.how.map((h) => `<li>${h}</li>`).join(""); $("y-more").innerHTML = p.more ? `<a class="go" href="#${p.more[0]}">${p.more[1]}</a>` : "";
    $("y-pic").innerHTML = p.pic ? `<div class="shot">${pic(p.pic[0], p.pic.slice(1, 5).join(" "), p.pic[5])}</div><figcaption>${p.pic[5]}</figcaption>` : ""; $("y-mechbox").hidden = !(p.mech || p.draw);
    $("y-list").querySelectorAll("button").forEach((b, j) => { b.setAttribute("aria-current", i === j); if (i === j) { const l = $("y-list"); l.scrollTo({ left: b.offsetLeft - l.clientWidth / 2 + b.clientWidth / 2, behavior: calm.matches ? "auto" : "smooth" }); } });
    V.sel(i); if (move) V.go(p.box); mech();
  }
  const pickPhoto = (i) => { P.sel(i); P.go(YPHOTO[i].box); $("y-legend").querySelectorAll("button").forEach((b, j) => b.setAttribute("aria-current", i === j)); };
  /* breaker and its two disconnects. A disconnect may move only while the breaker is open. */
  let sw = { s1: 1, b: 1, s2: 1 }, arc = "", msg;
  const HELLO = "Power is flowing from the line to the transformer. Where do you start?";
  function drawSw() {
    const live = sw.s1 && sw.b && sw.s2, RED = "#ff4d4f", GRN = "#1f8a5b", hot = "#ffd447", x = { s1: 105, b: 180, s2: 255 }; let r = "";
    const wire = (a, b, on) => ln(`M${a} 70H${b}`, on ? hot : "#5b6a70", 5);
    r += wire(20, 87, 1) + wire(123, 162, sw.s1) + wire(198, 237, sw.s1 && sw.b) + wire(273, 316, live);
    for (const k of ["s1", "s2"]) { const X = x[k], up = !sw[k] || arc === k, on = k === "s1" ? 1 : sw.s1 && sw.b; r += ci(X - 18, 70, 4, "#f3f0e6") + ci(X + 18, 70, 4, "#f3f0e6") + `<g transform="rotate(${up ? -48 : 0} ${X - 18} 70)">${ln(`M${X - 18} 70H${X + 18}`, up ? GRN : RED, 6)}</g>`; if (arc === k) r += ln(`M${X + 6} 43L${X + 14} 48L${X + 8} 54L${X + 18} 59L${X + 13} 64L${X + 18} 70`, "#9fdcff", 3); }
    r += re(162, 52, 36, 36, sw.b ? RED : GRN, 'rx="4" stroke="#f3f0e6" stroke-width="1.5"') + ci(328, 62, 13, "none", 'stroke="#f3f0e6" stroke-width="3"') + ci(328, 80, 13, "none", 'stroke="#f3f0e6" stroke-width="3"');
    r += tx(20, 58, "Line") + tx(105, 116, "Switch 1", mid) + tx(180, 116, "Breaker", mid + ' class="b"') + tx(255, 116, "Switch 2", mid) + tx(350, 38, "Transformer", 'text-anchor="end"') + tx(180, 24, live ? "Current is flowing" : "No current", mid + ' class="s"') + tx(180, 140, "Red closed, green open, yellow live", mid + ' class="s"');
    $("y-sw").innerHTML = r; for (const b of document.querySelectorAll("#v-yard [data-sw]")) { const k = b.dataset.sw; if (k !== "reset") b.textContent = (sw[k] ? "Open " : "Close ") + { s1: "switch 1", b: "breaker", s2: "switch 2" }[k]; } $("y-msg").textContent = msg;
  }
  function turn(k) {
    arc = "";
    if (k === "reset") { sw = { s1: 1, b: 1, s2: 1 }; msg = HELLO; }
    else if (k !== "b" && sw.b) { const live = sw.s1 && sw.s2; if (live) arc = k; msg = live ? "Stopped. This switch would pull a long arc in open air, like the picture above. Open the breaker first." : "Stopped. Only move a switch while the breaker is open."; }
    else { sw[k] = 1 - sw[k];
      msg = !sw.b && !sw.s1 && !sw.s2 ? "Done. There is a gap you can see on both sides. A crew would still lock the switches, test for voltage and ground the breaker before touching it." : k === "b" ? sw.b ? sw.s1 && sw.s2 ? "Power is back. The breaker was the last to close, so it took the load." : "The breaker closed, but a switch is still open, so nothing flows." : "The breaker put out the arc inside its chamber. The current has stopped, and now the switches can move." : sw[k] ? "Closed with no current, so no arc. Close both switches before the breaker." : "Opened with no current, so no arc. Now the other side."; }
    drawSw();
  }
  E.pick = (id) => pick(YARD.findIndex((p) => p.id === id));
  E.frame = (now) => { const dt = Math.min(.05, (now - last) / 1000 || 0); last = now; V.frame(dt); P.frame(dt); if (playing && !$("y-mechbox").hidden) { T += dt * TAU / 5; mech(); } };
  E.start = () => {
    V = viewer(E.stage, "yard", "Drawing of a substation yard with ten numbered pieces of equipment", YARD, (i) => pick(i)); P = viewer($("y-photo"), "photo", "Large transformer and three voltage regulators in a fenced yard, with eight numbered parts", YPHOTO, pickPhoto);
    $("y-ds").innerHTML = pic("arc", "30 80 940 1040", "Disconnect switch with its blade raised and an arc in open air. Labels: electrical arc, insulators"); $("y-cb").innerHTML = pic("arc", "1030 80 940 1040", "Circuit breaker cut open, with gas blown across the arc. Labels: arc-extinguishing chamber, insulators");
    $("y-list").innerHTML = YARD.map((p, i) => `<button><i>${i + 1}</i>${p.name}</button>`).join(""); $("y-list").querySelectorAll("button").forEach((b, i) => b.onclick = () => pick(i));
    $("y-legend").innerHTML = YPHOTO.map((p, i) => `<li><button><i>${i + 1}</i><span><b>${p.n}</b><span>${p.t}</span></span></button></li>`).join(""); $("y-legend").querySelectorAll("button").forEach((b, i) => b.onclick = () => { pickPhoto(i); const r = $("y-photo").getBoundingClientRect(); if (r.top < 0) $("y-photo").scrollIntoView({ block: "start", behavior: calm.matches ? "auto" : "smooth" }); });
    $("y-prev").onclick = () => pick(cur - 1); $("y-next").onclick = () => pick(cur + 1); $("y-whole").onclick = () => V.whole(); $("y-pwhole").onclick = () => P.whole(); $("y-play").textContent = playing ? "Pause" : "Play"; $("y-play").onclick = () => { playing = !playing; $("y-play").textContent = playing ? "Pause" : "Play"; };
    document.querySelectorAll("#v-yard [data-sw]").forEach((b) => b.onclick = () => turn(b.dataset.sw)); turn("reset");
    quizBox("y-quiz", "y-score", YQUIZ, "Four questions. Pick an answer to see why.");
    pick(0, false);
  };
  return E;
}
