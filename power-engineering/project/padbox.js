/* The residential pad-mounted transformer: loop switch, fuse, tap changer, its front panel and its wiring. 100 kVA, 7,200 V to 120/240 V. */
const PD = { sw: "ab", fuse: true, tap: 3, inn: true, far: false, kv: 7200 };
const PM = (d = PD) => { const a = d.sw === "a" || d.sw === "ab", b = d.sw === "b" || d.sw === "ab", up = (a && d.inn) || (b && d.far), pct = [5, 2.5, 0, -2.5, -5][d.tap - 1], v2 = 240 * d.kv / (7200 * (1 + pct / 100));
  return { a, b, up, live: up && d.fuse, pct, v2, h1a: d.inn || (a && b && d.far), h1b: d.far || (a && b && d.inn), next: d.far || (a && b && d.inn), kva: 100, i1: 100e3 / 7200, i2: 100e3 / 240 }; };
const SWN = { a: "A", b: "B", ab: "A and B", off: "Off" };
/* the front panel, laid out like the picture. 360 x 210 */
const padFace = (t) => { const p = PM(), g = (on) => on ? (.35 + .65 * Math.abs(sin(t))).toFixed(2) : .12, GR = "#3f7a4e", ST = "#b9c4c6", DK = "#2a3236", t9 = (x, y, s, o = mid) => `<text x="${x}" y="${y}" ${o} style="font-size:10.5px">${s}</text>`;
  let r = re(8, 4, 344, 10, "#4f9060", 'rx="2"') + re(12, 14, 336, 190, GR) + re(22, 20, 316, 178, "#2f5f3c") + ln("M222 20L178 128V198", "#6fae7f", 3);
  for (const y of [34, 168]) r += re(8, y, 6, 18, "#4f9060") + re(346, y, 6, 18, "#4f9060");
  const plate = (x, y, s) => re(x - s, y - s, 2 * s, 2 * s, ST, 'rx="2"') + [[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([a, b]) => ci(x + a * (s - 3), y + b * (s - 3), 1.2, DK)).join("");
  // high-voltage side: fuse, relief valve, loop switch, bushings with their elbows, tap changer
  r += plate(56, 47, 11) + ci(56, 47, 7, "#d9c79a") + ci(56, 47, 3, PD.fuse ? CU : DK) + (PD.fuse ? "" : ln("M56 47L34 70", "#d9c79a", 5)) + t9(56, 32, "fuse");
  r += ci(140, 42, 7, ST) + ci(140, 51, 5, "none", `stroke="${ST}" stroke-width="2"`) + t9(140, 32, "relief");
  const an = { a: -45, b: 0, ab: 45, off: 90 }[PD.sw], hand = (x, y, d, l) => ln(`M${x} ${y}L${x + l * sin(d * PI / 180)} ${y - l * cos(d * PI / 180)}`, "#fff", 2.5);
  r += ci(104, 80, 9, DK) + hand(104, 80, an, 9) + t9(93, 71, "A", end) + t9(104, 67, "B") + t9(113, 71, "A+B", "") + t9(117, 84, "off", "");
  for (const [x, y, n, on] of [[56, 100, "H1A", p.h1a], [108, 128, "H1B", p.h1b]]) r += plate(x, y, 13) + ln(`M${x} ${y}V206`, DK, 13) + ci(x, y, 10, DK) + ci(x, y, 4.5, CA, `opacity="${g(on)}"`) + ln(`M${x} ${y + 6}V206`, CA, 2, `opacity="${g(on)}"`) + t9(x + 16, y - 4, n, "");
  r += ci(146, 172, 8, DK) + hand(146, 172, (PD.tap - 3) * 36, 8) + [1, 2, 3, 4, 5].map((n) => { const a = (n - 3) * 36 * PI / 180; return t9((146 + 15 * sin(a)).toFixed(1), (175.5 - 14 * cos(a)).toFixed(1), n); }).join("") + t9(146, 194, "taps");
  r += re(26, 186, 18, 8, ST) + ci(31, 190, 1.8, DK) + ci(39, 190, 1.8, DK);
  // gauges, nameplate, spades
  const gauge = (x, a, n) => ci(x, 48, 13, ST) + ci(x, 48, 11, "#f4f6f4") + ln(`M${x} 48L${(x + 8 * sin(a)).toFixed(1)} ${(48 - 8 * cos(a)).toFixed(1)}`, "#14262e", 2) + t9(x, 73, n);
  r += gauge(180, -.5, "psi") + gauge(250, .2, "oil") + gauge(302, p.live ? -.4 : -1.1, "°C") + re(192, 150, 38, 28, ST, 'rx="1"') + [156, 162, 168].map((y) => ln(`M197 ${y}H225`, "#6d7a7d", 1.5)).join("");
  for (const [x, y, n, c, dx, dn2] of [[302, 92, "X1", CA, 12, 0], [262, 122, "X2", CN, -8, 1], [288, 152, "X3", C2, 0, 0]]) { r += (dn2 ? re(x - 3, y - 20, 6, 40, ST) : "") + re(x - 11, y - 10, 22, 20, CU, 'rx="2"') + ln(`M${x + dx} ${y}V206`, "#0f1a1f", 8) + ln(`M${x + dx} ${y}V206`, c, 2.4, `opacity="${n === "X2" ? .9 : g(p.live)}"`) + t9(x - 15, y + 4, n, end); }
  return r + re(320, 186, 14, 8, ST); };
/* the wiring, in two halves. Each is 360 x 210 */
const dash = (d, c, on, t, w = 3) => ln(d, on ? "#14262e" : DIM, w + 2.5) + (on ? ln(d, c, w, `stroke-dasharray="11 8" stroke-dashoffset="${(-(t / TAU * 57) % 19).toFixed(1)}"`) : "");
const padPrim = (t) => { const p = PM(), k = (x, y) => ci(x, y, 4, "#132a33", `stroke="${CN}" stroke-width="2"`), F = PD.fuse; let r = re(76, 6, 280, 176, "#1f4a3a", `rx="6" stroke="#4c8a5f" stroke-dasharray="5 4"`);
  const aIn = PD.inn || (p.a && p.b && PD.far);
  r += dash(PD.inn || !aIn ? "M0 52H100" : "M100 52H0", CA, aIn, t) + dash(PD.far && !(p.a && p.b && PD.inn) ? "M0 138H100" : "M100 138H0", CA, p.h1b, t);
  r += (p.a ? dash("M104 52H132", CA, p.up, t) : ln("M104 52L128 34", CN, 3)) + (p.b ? dash(p.a && PD.inn ? "M150 52V138H104" : "M104 138H150V52", CA, p.up, t) : ln("M104 138L128 120", CN, 3) + dash("M136 138H150V52", CA, p.up, t)) + dash("M132 52H166", CA, p.up, t) + k(102, 52) + k(134, 52) + k(102, 138) + k(134, 138) + ci(150, 52, 4, CA);
  r += re(166, 42, 38, 20, "#132a33", `stroke="${CN}" stroke-width="2"`) + (F ? ln("M168 60L182 44L188 60L202 44", CB, 2.5) : tx(185, 57, "out", mid + ' class="s"')) + dash("M204 52H222", CA, p.live, t) + ln("M222 52C228 38 236 38 240 52S252 66 258 52", p.live ? CA : DIM, 3) + dash("M258 52H300V62", CA, p.live, t);
  let c = "M300 62"; for (let i = 0; i < 6; i++) c += "c14 0 14 16 0 16"; r += ln(c, p.live ? CA : DIM, 3.5) + ln("M300 158V170H222V186", CN, 2.5) + ln("M208 187H236M213 192H231M218 197H226", "#6fe39b", 2.5);
  ["+5%", "+2.5%", "0", "−2.5%", "−5%"].forEach((n, i) => { const y = 78 + i * 16, on = PD.tap === i + 1; r += ln(`M280 ${y}H298`, on ? CB : DIM, on ? 3 : 1.5) + ci(277, y, on ? 5 : 3, on ? CB : DIM) + tx(268, y + 5, n, end + (on ? ' class="b"' : ' class="s"')); });
  r += ln("M338 60V160M346 60V160", CN, 3);
  return r + tx(8, 42, "H1A", 'class="b"') + tx(8, 128, "H1B", 'class="b"') + tx(8, 74, "loop in", 'class="s"') + tx(8, 160, "to next box", 'class="s"') + tx(118, 24, "loop switch", mid + ' class="s"') + tx(186, 34, "fuse", mid + ' class="s"') + tx(240, 30, "link", mid + ' class="s"') + tx(348, 50, "core", end + ' class="s"') + tx(246, 200, "H2: grounded", 'class="s"'); };
const padSec = (t) => { const p = PM(), L = p.live, v = (p.v2 / 2), f = (x) => L ? fmt(x) + " V" : "0 V"; let c = "M40 40"; for (let i = 0; i < 8; i++) c += "c-14 0 -14 16 0 16"; let r = ln("M12 38V170M20 38V170", CN, 3) + ln(c, L ? CA : DIM, 3.5);
  r += re(248, 14, 108, 182, "#1b3843", `rx="6" stroke="${DIM}"`) + re(134, 28, 50, 152, "#33515c", 'rx="10"');
  r += dash("M40 40H262", CA, L, t) + dash("M40 168H262", C2, L, t) + ln("M34 104H352", "#14262e", 5.5) + ln("M34 104H352", CN, 3) + ln("M62 104V120M52 120H72M56 125H68M60 130H64", "#6fe39b", 2.5);
  for (const [y, col] of [[40, CA], [168, C2]]) r += ln(`M264 ${y}H280`, L ? col : DIM, 3) + ln(`M264 ${y - 5}C268 ${y - 14} 276 ${y - 14} 280 ${y - 5}`, CN, 2.5) + ci(263, y, 3.5, CN) + ci(281, y, 3.5, CN) + dash(`M284 ${y}H352`, col, L, t); r += ln("M272 31V159", CN, 1.5, 'stroke-dasharray="4 4"');
  r += ci(216, 104, 24, "#c9d6d9") + ci(216, 104, 19, "#20363f") + re(204, 97, 24, 11, "#b9cfae");
  const load = (x, y0, y1, w, n, on) => ln(`M${x} ${y0}V${y1}`, on ? CB : DIM, 2.5) + re(x - w / 2, (y0 + y1) / 2 - 11, w, 22, on ? CB : "#46606a", 'rx="3"') + tx(x, (y0 + y1) / 2 + 5, n, mid + (on ? ' class="k" style="font-size:12px"' : ' style="font-size:12px"'));
  r += load(303, 40, 104, 30, "120", L) + load(303, 104, 168, 30, "120", L) + load(338, 40, 168, 28, "240", L).replace(ln("M338 40V168", L ? CB : DIM, 2.5), ln("M338 40V98M338 110V168", L ? CB : DIM, 2.5));
  return r + ci(56, 40, 4, CN) + ci(56, 104, 4, CN) + ci(56, 168, 4, CN) + tx(56, 30, "X1", mid + ' class="b"') + tx(66, 98, "X2") + tx(56, 190, "X3", mid + ' class="b"') + tx(84, 76, f(v)) + tx(84, 144, f(v)) + tx(159, 22, "lateral", mid + ' class="s"') + tx(216, 146, "meter", mid + ' class="s"') + tx(302, 10, "", mid) + tx(318, 30, "panel", mid + ' class="s"') + tx(159, 200, "X1 to X3: " + f(p.v2), mid + ' class="b"'); };
const PADT = () => { const p = PM(), haz = !PD.inn && p.a && (p.b && PD.far);
  return haz ? "Careful: with A still closed, power from the far end flows back into the cable being repaired. Choose B alone." : !PD.fuse && p.up ? "The fuse is out, so this transformer is dead. The loop still passes through to the next box." : !p.up ? PD.sw === "off" ? "Off. Neither cable reaches the winding, and the loop is open here. The bushings can still be live." : "No supply on the side you chose. Try the far end of the loop." : `${p.a && p.b ? "A and B are closed. The transformer is fed and the loop carries on to the next box." : `Fed from ${SWN[PD.sw]} only. The loop is open at this box.`} Each leg is ${fmt(p.v2 / 2, 1)} V${p.v2 / 2 > 126 ? ", which is too high. A tap with more turns lowers it." : p.v2 / 2 < 114 ? ", which is too low. A tap with fewer turns raises it." : ", inside the usual 114 to 126 V."}`; };
/* notes on the two pictures. Positions are on a 2000 x 1125 grid */
const PADFRONT = [
  { n: "Bayonet fuse", t: "A fuse on a stick, sitting in the oil. A line worker twists it and draws it out with a long insulated pole. It protects the line from a fault in this transformer.", at: [600, 456], box: [655, 470, 420] },
  { n: "Loop switch", t: "Four positions: A, B, A and B, or off. The picture draws an extra “1” mark at the far left. Ignore it.", at: [730, 556], box: [800, 545, 420] },
  { n: "Bushing H1A", t: "The incoming cable plugs on here with a rubber elbow. The picture shows the bushing bare. In service it always wears an elbow or an insulating cap, and that is what makes the front “dead”.", at: [590, 649], box: [660, 640, 420] },
  { n: "Bushing H1B", t: "The cable to the next box plugs on here. Both bushings are the same phase, joined through the loop switch.", at: [732, 766], box: [800, 760, 420] },
  { n: "Tap changer", t: "Five settings that add or remove a few primary turns, to suit the voltage on this street. It may only be turned with the transformer switched off.", at: [742, 893], box: [800, 880, 420] },
  { n: "Tank ground pad", t: "Ties the steel tank to the ground rod, so the box can’t become live.", at: [583, 938], box: [660, 920, 420] },
  { n: "Pressure relief valve", t: "Lets gas out if the oil heats up and pressure builds. Pulling the ring vents it by hand.", at: [857, 390], box: [880, 430, 420] },
  { n: "Pressure and vacuum gauge", t: "Shows the pressure in the gas space above the oil. The numbers printed on this dial are scrambled. A real one has zero in the middle.", at: [1000, 407], box: [1000, 470, 420] },
  { n: "Oil level gauge", t: "The oil insulates and cools, so a low level is a warning. A real dial reads low, 25 °C and high. This one repeats 25 °C.", at: [1204, 407], box: [1195, 470, 420] },
  { n: "Temperature gauge", t: "Oil temperature. Many small residential boxes leave the three gauges out.", at: [1404, 470], box: [1338, 470, 420] },
  { n: "Spade X1", t: "One hot leg, 120 V to the neutral. The holes take bolted cable lugs, enough for several houses.", at: [1402, 602], box: [1340, 600, 420] },
  { n: "Spade X2, the neutral", t: "The middle of the secondary winding. The metal strap bonds it to the tank, and so to ground.", at: [1286, 721], box: [1230, 720, 420] },
  { n: "Spade X3", t: "The other hot leg. X1 to X3 is 240 V.", at: [1402, 843], box: [1340, 840, 420] },
  { n: "Low-voltage ground pad", t: "A second ground point, for the ground wires on the house side.", at: [1418, 938], box: [1370, 910, 420] },
  { n: "Nameplate", t: () => `Rating, voltages, taps and wiring. At 100 kVA, full load is ${amps(100e3 / 7200)} at 7,200 V and ${amps(100e3 / 240)} at 240 V.`, at: [1108, 937], box: [1110, 880, 420] } ];
const PADWIRE = [
  { n: "Loop in", t: "The cable from the riser pole arrives at H1A.", at: [330, 520], box: [380, 560, 620] },
  { n: "Loop out", t: "H1B passes the same 7,200 V on to the next transformer. The far end of the loop usually joins a second riser, so a damaged cable can be cut out and everyone fed from the other side.", at: [415, 690], box: [380, 640, 620] },
  { n: "Loop switch", t: "One blade for each side. The picture draws both open, which is the off position.", at: [580, 455], box: [600, 470, 520] },
  { n: "Bayonet fuse", t: "Opens on overload and on faults in the house-side wiring.", at: [710, 465], box: [740, 440, 520] },
  { n: "“Current-limiting isolation link”", t: "The label mixes two parts. An isolation link only keeps a failed transformer from being switched back on. A current-limiting fuse stops a very large fault within half a cycle. A box has one or the other in this spot.", at: [844, 465], box: [840, 440, 520] },
  { n: "Taps", t: "More turns, less voltage out. At +5% the box makes 240 V from 7,560 V.", at: [845, 560], box: [860, 610, 520] },
  { n: "Primary neutral, H2", t: "The other end of the winding is grounded to the tank. The cable’s copper neutral wires carry the current back.", at: [536, 734], box: [620, 790, 560] },
  { n: "Split secondary", t: "One winding with its middle brought out. 120 V on each side, 240 V across both. The label calls the two legs Phase A and Phase B, but they are two halves of a single phase.", at: [1000, 505], box: [1080, 590, 620] },
  { n: "Service lateral", t: "Two hot legs and a neutral, buried to the meter. Lesson colors differ: L1 is red here and L2 is purple.", at: [1240, 545], box: [1390, 580, 620] },
  { n: "Meter and main breaker", t: "The main opens both hot legs together. The neutral is never switched.", at: [1700, 560], box: [1690, 480, 620] },
  { n: "240 V breaker", t: "Drawn wrong. Its second pole sits on the neutral line, which would give 120 V. A 240 V breaker takes one pole from each hot leg, as in the wiring above.", at: [1652, 680], box: [1730, 690, 560] } ];
function padPage(home) {
  let T = 0, last = 0, pics = []; const all = (k) => document.querySelectorAll(`#padbox [data-${k}]`);
  const upd = () => { const p = PM(), locked = p.live; all("sw").forEach((b) => b.setAttribute("aria-pressed", b.dataset.sw === PD.sw)); all("tap").forEach((b) => { b.setAttribute("aria-pressed", +b.dataset.tap === PD.tap); b.disabled = locked; });
    $("p-lock").textContent = locked ? "Locked while live. Turn the loop switch to off, or pull the fuse." : "The winding is dead, so it is safe to turn."; $("p-fuse").textContent = PD.fuse ? "Pull the fuse" : "Put the fuse back"; $("p-in").textContent = PD.inn ? "Take the incoming cable out" : "Repair the incoming cable"; $("p-far").setAttribute("aria-pressed", PD.far); $("p-kvo").textContent = fmt(PD.kv) + " V";
    $("p-t").textContent = PADT(); $("p-n").innerHTML = [["This transformer", p.live ? "live" : "dead"], ["Next box on the loop", p.next ? "fed" : "dead"], ["House", p.live ? `${fmt(p.v2 / 2, 1)} / ${fmt(p.v2, 1)} V` : "0 V"]].map(([a, b]) => `<div><dt>${a}</dt><dd>${b}</dd></div>`).join(""); home.refresh(); };
  const has = home.has, pick = home.pick, start = home.start, frame = home.frame, stage = home.stage, SP = { padfront: "padbox", padwiring: "p-wiring" };
  home.has = (id) => has(id) || !!SP[id]; home.pick = (id) => { if (SP[id]) setTimeout(() => $(SP[id]).scrollIntoView({ block: "start" })); else pick(id); };
  home.start = () => { start(); pics = [noted("p-fpic", "p-flegend", "p-fwhole", "padfront", "Front panel of a single-phase 100 kVA pad-mounted transformer, with fifteen numbered parts", PADFRONT), noted("p-wpic", "p-wlegend", "p-wwhole", "padschem", "Wiring diagram of a single-phase pad-mounted transformer from the utility loop to the house panel, with eleven numbered notes", PADWIRE)];
    all("sw").forEach((b) => b.onclick = () => { PD.sw = b.dataset.sw; upd(); }); all("tap").forEach((b) => b.onclick = () => { PD.tap = +b.dataset.tap; upd(); }); $("p-fuse").onclick = () => { PD.fuse = !PD.fuse; upd(); }; $("p-in").onclick = () => { PD.inn = !PD.inn; upd(); }; $("p-far").onclick = () => { PD.far = !PD.far; upd(); }; $("p-kv").oninput = (e) => { PD.kv = +e.target.value; upd(); }; upd(); };
  home.frame = (now) => { const dt = Math.min(.05, (now - last) / 1000 || 0); last = now; frame(now); if (!calm.matches) T += dt * TAU / 5; pics.forEach((p) => p.frame(dt)); $("p-prim").innerHTML = padPrim(T); $("p-sec").innerHTML = padSec(T); };
}
