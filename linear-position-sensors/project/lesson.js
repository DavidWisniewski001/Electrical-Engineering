/* ---------- the lesson page ---------- */
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const store = (() => { try { return JSON.parse(localStorage.getItem("nyce-lps") || "{}"); } catch { return {}; } })();
const save = () => { try { localStorage.setItem("nyce-lps", JSON.stringify(store)); } catch {} };
store.quiz ||= {}; store.prob ||= {};
const figs = {};
 store.task ||= {};
function segs(host, options, value, on) {
  const d = $("div", host); d.innerHTML = options.map(([v, t]) => `<button type="button" data-v="${v}" aria-pressed="${v === value}">${t}</button>`).join("");
  d.addEventListener("click", (e) => { const b = e.target.closest("button"); if (!b) return; $$("button", d).forEach((x) => x.setAttribute("aria-pressed", x === b)); on(b.dataset.v); });
}

/* hero */
{
  const f = (figs.hero = mountBench($("#hero"), mag, { start: 50 })), s = $("#hs"); let mark = 50; s.min = 0; s.max = 100; s.value = 50;
  f.listeners.push(() => { $("#hp").textContent = fx(f.p) + " mm"; const d = f.p - mark; $("#hd").textContent = (d > 0.05 ? "+" : "") + fx(d) + " mm"; if (document.activeElement !== s || f.tour) s.value = f.p; });
  s.addEventListener("input", () => f.set(+s.value)); $("#hz").addEventListener("click", () => { mark = f.p; f.draw(); }); f.draw();
}

$("#still").addEventListener("click", (ev) => { motion.off = !motion.off; ev.target.textContent = motion.off ? "Resume" : "Pause"; ev.target.setAttribute("aria-label", ev.target.textContent + " motion"); motion.figs.forEach((f) => { f.to = motion.off && f.tour ? f.p : f.to; f.kick(); }); });

/* charts */
function frame(svg, h, x0, x1, y0, y1, xl, yl, xt, yt) {
  const w = Math.max(260, svg.clientWidth), m = { l: 44, r: 12, t: 26, b: 38 }; svg.setAttribute("height", h); svg.setAttribute("viewBox", `0 0 ${w} ${h}`);
  const X = (v) => m.l + ((v - x0) / (x1 - x0)) * (w - m.l - m.r), Y = (v) => h - m.b - ((v - y0) / (y1 - y0)) * (h - m.t - m.b);
  let s = yt.map((v) => `<path class="ax" d="M${m.l} ${Y(v)}H${w - m.r}"/><text x="${m.l - 7}" y="${Y(v) + 4}" text-anchor="end">${String(v).replace("-", "−")}</text>`).join("") + xt.map((v) => `<text x="${X(v)}" y="${h - m.b + 17}" text-anchor="middle">${String(v).replace("-", "−")}</text>`).join("");
  return { X, Y, s: s + `<text x="${m.l}" y="12">${yl}</text><text x="${w - m.r}" y="${h - 3}" text-anchor="end">${xl}</text>` };
}
const lineOf = (f, x0, x1, n, X, Y) => { let d = ""; for (let i = 0; i <= n; i++) { const v = x0 + ((x1 - x0) * i) / n; d += (i ? "L" : "M") + X(v).toFixed(1) + " " + Y(f(v)).toFixed(1); } return d; };

/* labs */
const LABS = {
  pot: { s: pot, start: 40, ctl: [["load", "Load on the wiper", [["none", "None"], ["50", "50 × strip"], ["10", "10 × strip"], ["2", "2 × strip"], ["1", "Equal to strip"]]], ["element", "Resistive strip", [["film", "Smooth film"], ["wire", "Wirewound, 50 turns"]]]] },
  cap: { s: cap, start: 38, ctl: [["plate", "Moving plate", [["equal", "Same width, 30 mm"], ["narrow", "Narrower, 22 mm"]]], ["sheet", "Insulator", [["air", "Air, εᵣ = 1"], ["plastic", "Plastic, εᵣ = 3"]]]], shift: true },
  lvdt: { s: lvdt, start: 9, ctl: [["demod", "Signal shown", [["raw", "Raw AC from A and B"], ["dc", "Demodulated, A − B"]]]] },
  ind: { s: ind, start: 12, ctl: [["coils", "Coils", [["one", "One coil"], ["two", "Two coils compared"]]], ["wire", "Coil wire", [["copper", "Copper"], ["manganin", "Manganin"]]], ["temp", "Coil temperature", [["20", "20 °C"], ["80", "80 °C"]]]] },
  hall: { s: hall, start: 37, ctl: [["type", "Chip type", [["hall", "Hall"], ["mr", "Magnetoresistive"]]], ["face", "Magnet pole facing the chips", [["N", "North"], ["S", "South"]]]] },
  mag: { s: mag, start: 80, ctl: [["damper", "Damper at the far end", [["on", "Fitted"], ["off", "Removed"]]]] },
  enc: { s: enc, start: 46, ctl: [["code", "Code on the five tracks", [["binary", "Plain binary"], ["gray", "Gray code"]]]], power: true },
};
const done = (t, msg) => { const o = $(`[data-t="${t}"] output`); if (o.textContent !== msg) o.textContent = msg; if (!store.task[t]) { store.task[t] = 1; save(); score(); } };
const done1 = (t, msg) => { if (!store.task[t]) $(`[data-t="${t}"] output`).textContent = msg; };
function buildLab(host) {
  if (host.dataset.up) return; host.dataset.up = 1;
  const key = host.dataset.s, lab = LABS[key], st = lab.s, c = st.cfg;
  host.innerHTML = `<div><div class="stage"></div><div class="slide"><label for="${key}-p">${key === "lvdt" || key === "ind" ? "Core" : "Carriage"}</label><input id="${key}-p" type="range" min="${c.min}" max="${c.max}" step="0.1"></div></div><div><dl class="rows"></dl><div class="ctl"></div><svg class="chart" role="img" aria-label="Transfer curve"></svg></div>`;
  const f = mountBench($(".stage", host), st, { start: lab.start }), s = $("input", host), rows = $(".rows", host), ctl = $(".ctl", host), chart = $(".chart", host); figs[key] = f;
  const task = {}; let geo = null;
  const redraw = () => {
    const o = f.o, y = st.range ? st.range(o) : st.y, mid = (y[0] + y[1]) / 2;
    geo = frame(chart, 200, c.min, c.max, y[0], y[1], "Position, mm", st.yname ? st.yname(o) : st.yl, st.xt || [c.min, (c.min + c.max) / 2, c.max], [y[0], mid, y[1]]);
    chart.innerHTML = geo.s + (st.ideal ? `<path class="i" d="${lineOf((v) => st.ideal(v, o), c.min, c.max, 60, geo.X, geo.Y)}"/>` : "") + `<path class="c" d="${lineOf((v) => st.curve(v, o), c.min, c.max, st.steps || 300, geo.X, geo.Y)}"/><circle class="dot" r="6"/>`; f.draw();
  };
  for (const [name, label, options] of lab.ctl) { const fs = document.createElement("fieldset"); fs.className = "seg"; fs.innerHTML = `<legend>${label}</legend><div></div>`; ctl.append(fs); segs(fs, options, f.o[name], (v) => { f.o[name] = v; if (f.tour) { f.tour = false; f.to = f.p; } f.rebuild(); redraw(); }); }
  if (lab.shift) { const d = document.createElement("div"); d.className = "slide"; d.innerHTML = `<label for="cap-s">Sideways shift</label><input id="cap-s" type="range" min="-4" max="4" step="0.1" value="0">`; ctl.append(d); $("input", d).addEventListener("input", (e) => { f.o.shift = +e.target.value; if (f.tour) { f.tour = false; f.to = f.p; } redraw(); }); }
  if (lab.power) { const b = document.createElement("button"); b.className = "btn"; b.type = "button"; b.textContent = "Cut the power"; b.style.marginBottom = "14px"; ctl.append(b); b.addEventListener("click", () => { const q = f.state; if (f.tour) { f.tour = false; f.to = f.p; } q.on = !q.on; if (!q.on) q.off = f.p; else { q.zero = Math.floor(f.p); if (Math.abs(f.p - q.off) >= 10) done("enc", "The absolute code. The counter restarted at zero."); } b.textContent = q.on ? "Cut the power" : "Restore the power"; f.draw(); }); }
  let was = "";
  f.listeners.push(() => {
    const p = f.p, o = f.o, html = st.out(f).map(([a, b]) => `<div><dt>${a}</dt><dd>${b}</dd></div>`).join(""); if (html !== was) rows.innerHTML = was = html;
    if (document.activeElement !== s || f.tour || Math.abs(+s.value - f.to) > 0.2) s.value = f.to;
    if (geo) { const d = $(".dot", chart); d.setAttribute("cx", geo.X(p)); d.setAttribute("cy", geo.Y(st.curve(p, o))); }
    if (f.tour) return;
    if (key === "pot" && o.load === "1" && o.element === "film") { const e = (x) => x / 20 - potV(x, o); if (e(p) >= e(65) * 0.997 && Math.abs(p - f.to) < 0.05) done("pot", `Found it at ${fx(p, 0)} mm. The curve peaks near 66 mm, close to the book's 67%.`); }
    if (key === "cap") { if (o.plate === "equal" && Math.abs(o.shift) >= 2) task.a = 1; if (task.a && o.plate === "narrow" && Math.abs(o.shift) >= 2) done("cap", "Yes. The narrow plate stays over the wide one."); }
    if (key === "lvdt") { const [a, b] = lv(p); if (o.demod === "raw" && Math.abs(a - b) <= 0.02) task.a = 1; if (o.demod !== "raw") { if (p > 1) task.pos = 1; if (p < -1) task.neg = 1; if (task.a && task.pos && task.neg) done("lvdt", "Null found, and the sign now shows the side."); } }
    if (key === "ind" && o.temp === "80") { const e = Math.abs(indFalse(p, o)); if (e >= 0.2) task.bad = 1; if (task.bad && e <= 0.03) { task[o.wire === "manganin" ? "w" : "c"] = 1; if (task.w && task.c) done("ind", "Both work. Manganin removes the cause. Two matched coils cancel it, exactly so at the center."); else done1("ind", o.wire === "manganin" ? "That is one way: wire that hardly changes. Now do it with copper." : "That is one way: two coils that drift together. Now do it with a single coil."); } }
    if (key === "hall" && [20, 40, 60, 80].some((x) => Math.abs(p - x) <= 0.25) && Math.abs(p - f.to) < 0.05) done("hall", "Balanced. Fine position comes from this comparison.");
    if (key === "mag" && Math.abs(tof(p) - 25) < 0.06 && Math.abs(p - f.to) < 0.05) done("mag", "Right. 25 µs is 75 mm from the pickup, so 55 mm on the ruler.");
  });
  s.addEventListener("input", () => f.set(+s.value));
  new ResizeObserver(redraw).observe(chart); redraw(); buildWave(host, key, f);
}

/* accuracy lab */
{
  const N = 60, xs = Array.from({ length: N + 1 }, (_, i) => i / N), svg = $("#nl"); let mode = "end", bow = 0.6;
  const fy = (u) => 0.05 + 0.86 * u + bow * 0.62 * u * (1 - u) * (1 + 0.25 * u);
  const dev = (m, b) => { let w = 0, at = 0; for (const u of xs) { const e = fy(u) - m * u - b; if (Math.abs(e) > Math.abs(w)) { w = e; at = u; } } return [w, at]; };
  const span = (m) => { const e = xs.map((u) => fy(u) - m * u); return [Math.min(...e), Math.max(...e)]; };
  const mini = (cost, lo, hi) => { for (let i = 0; i < 60; i++) { const a = lo + (hi - lo) / 3, b = hi - (hi - lo) / 3; if (cost(a) < cost(b)) hi = b; else lo = a; } return (lo + hi) / 2; };
  const M = { end: ["Endpoint", () => [fy(1) - fy(0), fy(0)], "The line joins the first and last points. It gives the harshest number, and it is the honest one if your controller cannot correct gain."], zero: ["Zero-based", () => [mini((m) => Math.abs(dev(m, 0)[0]), 0, 2), 0], "The line must pass through zero in, zero out. Only its slope can move, so any offset at the start counts as error."], lsr: ["Least squares", () => { const n = xs.length, mx = 0.5, my = xs.reduce((a, u) => a + fy(u), 0) / n; const m = xs.reduce((a, u) => a + (u - mx) * (fy(u) - my), 0) / xs.reduce((a, u) => a + (u - mx) ** 2, 0); return [m, my - m * mx]; }, "The regression line any spreadsheet draws. It is close to the best line but not always the best. This is the most common specification."], bsl: ["Best straight line", () => { const m = mini((q) => { const [a, b] = span(q); return b - a; }, 0, 2), [a, b] = span(m); return [m, (a + b) / 2]; }, "Slope and offset are both free. The curve is squeezed between two parallel lines and the reference runs midway. It gives the smallest number."] };
  const draw = () => {
    const [m, b] = M[mode][1](), [e, u] = dev(m, b), pct = Math.abs(e) * 100, g = frame(svg, Math.min(380, Math.max(280, svg.clientWidth * 0.55)), 0, 1, 0, 1.2, "Stroke", "Output, share of full scale", [0, 0.5, 1], [0, 0.4, 0.8, 1.2]);
    const a = Math.abs(e); svg.innerHTML = g.s + `<path class="band" d="M${g.X(0)} ${g.Y(b + a)}L${g.X(1)} ${g.Y(m + b + a)}V${g.Y(m + b - a)}L${g.X(0)} ${g.Y(b - a)}Z"/><path class="r" d="M${g.X(0)} ${g.Y(b)}L${g.X(1)} ${g.Y(m + b)}"/><path class="c" d="${lineOf(fy, 0, 1, 60, g.X, g.Y)}"/><path class="err" d="M${g.X(u)} ${g.Y(fy(u))}V${g.Y(m * u + b)}"/>`;
    $("#nlv").textContent = pct.toFixed(1) + "% of full range"; $("#nlt").textContent = M[mode][2];
  };
  segs($("#nlm"), Object.entries(M).map(([key, v]) => [key, v[0]]), mode, (v) => { mode = v; draw(); });
  $("#bow").addEventListener("input", (e) => { bow = +e.target.value; draw(); }); new ResizeObserver(draw).observe(svg);
  const E = [["Temperature", 0.21], ["Calibration", 0.13], ["Nonlinearity", 0.05]]; $("#rs").innerHTML = E.map(([n, v], i) => `<div class="slide" style="grid-template-columns:7em 1fr 4em"><label for="e${i}">${n}</label><input id="e${i}" type="range" min="0" max="0.5" step="0.01" value="${v}"><b id="e${i}v"></b></div>`).join("");
  const sum = () => { const v = E.map((_, i) => +$("#e" + i).value); v.forEach((x, i) => ($(`#e${i}v`).textContent = x.toFixed(2) + "%")); const r = Math.hypot(...v); $("#rso").innerHTML = [["Simple sum, everything at its worst", v.reduce((a, b) => a + b, 0)], ["RSS, one sigma", r], ["3 × RSS, three sigma", 3 * r]].map(([a, b]) => `<div><dt>${a}</dt><dd class="figure" style="font-size:28px">${b.toFixed(2)}%</dd></div>`).join(""); };
  $("#rs").addEventListener("input", sum); sum();
}

/* quiz */
const Q = [
  ["A magnetic tape encoder is zeroed, moved up 25 counts, then back 5. It has 1000 counts per millimeter. What does it report?", ["0.02 mm of displacement", "0.02 mm of absolute position", "0.03 mm of travel"], 0, "The count is 20, which is 0.02 mm from where it was zeroed. It has no idea where that zero lies on the machine."],
  ["Two suppliers quote the same sensor curve: 1.0% endpoint and 0.5% best straight line. What should you conclude?", ["The second sensor is twice as good", "They may be the same sensor", "The first supplier made an error"], 1, "For a smoothly bowed curve the endpoint figure runs about twice the best-straight-line figure. Compare only like with like."],
  ["A 5 kΩ potentiometer feeds a PLC input that loads it with 10 kΩ. What happens?", ["The reading is low, worst about two thirds up", "The reading is off by the same amount everywhere", "Nothing, because it is a voltage divider"], 0, "The load is in parallel with the lower part of the strip. It has no effect at either end and does the most harm near 67%. The advice is a load of at least 50 times, or 250 kΩ."],
  ["Why make one capacitor plate narrower than the other?", ["To raise the capacitance", "To ignore sideways movement", "To reduce friction"], 1, "The narrow plate stays inside the edges of the wide one, so a small sideways shift leaves the shared area alone. The price is a slightly smaller signal."],
  ["An LVDT's raw AC output reads 0.8 V. Where is the core?", ["Right of the null", "Left of the null", "It could be on either side"], 2, "Amplitude alone gives the distance from null. The side is in the phase, which is why the signal is demodulated against the drive."],
  ["A magnet is refitted upside down on a machine. Which sensor's output changes sign?", ["The Hall sensor", "The magnetoresistive sensor", "Both"], 0, "Hall voltage follows the direction of the field. Resistance change follows only its strength."],
  ["What would happen to a magnetostrictive sensor without its damper?", ["The current pulse would not flow", "Reflections from the wire end would reach the pickup", "The wire would stretch over time"], 1, "The twist leaves the magnet in both directions. The one heading away would bounce off the end and arrive later as a false signal."],
  ["Which step makes plain binary most risky with slightly misaligned detectors?", ["4 to 5", "6 to 7", "7 to 8"], 2, "0111 becomes 1000, so four bits change together. In Gray code the same step is 0100 to 1100, a single bit."],
  ["A hydraulic cylinder has a 2 m stroke, constant vibration, and must know its position at start-up. What fits best?", ["LVDT", "Potentiometer", "Magnetostrictive"], 2, "It is contactless and absolute, and it covers meters of range. The LVDT's range is too short and the potentiometer would wear."],
  ["A sensor should give 4 to 20 mA. It reads 4.16 mA at zero and 20.32 mA at full range. What is wrong?", ["A 1% zero error and a 1% span error", "A 1% zero error and a 2% span error", "A 2% span error only"], 0, "At zero it is off by 0.16 of 16 mA, or 1%. At full range it is off by 0.32, or 2%. Span error is the difference between the two: 1%."],
  ["A sensor has a lag of 2 ms and a time constant of 5 ms. How long after a sudden move should you wait to trust the reading?", ["5 ms", "7 ms", "27 ms"], 2, "Lag plus five time constants: 2 + 5 × 5 = 27 ms. At 7 ms the output has covered only 63% of the change."],
  ["Flammable gas is present around a machine in normal operation. The cabinet must be nonhazardous inside. Which purge does that?", ["Type X", "Type Y", "Type Z"], 0, "Gas present in normal operation is Division 1. Type X takes Division 1 to nonhazardous. Type Y only gets it to Division 2, and type Z starts from Division 2."],
  ["You swap an inductive sensor's aluminum pushrod for a plain steel one. What happens?", ["Nothing, because only the core counts", "The reading shifts, because steel adds inductance", "The coil resistance rises"], 1, "Steel is ferromagnetic, so wherever the rod sits inside the coil it raises the inductance as the core does. Rods are made of aluminum, plastic or annealed nonmagnetic stainless steel."],
];
/* What each question sets up on the bench, and the nudge given after a wrong pick. */
const press = (sel) => { const b = $(sel); if (b && b.getAttribute("aria-pressed") !== "true") b.click(); };
const slideTo = (id, v) => { const r = $("#" + id); r.value = v; r.dispatchEvent(new Event("input", { bubbles: true })); };
const TRY = [
  ["#hero", () => { const f = figs.hero; slideTo("hs", 30); f.p = 30; $("#hz").click(); }, "The bench has marked a spot at 30 mm. Move up 25, then back 5, and compare the two numbers.", "Ask what the counter was told about the machine when it was zeroed."],
  ["#nl", () => press('#nlm [data-v="end"]'), "Switch between Endpoint and Best straight line. The sensor's curve never changes. Does the number?", "Look at whether the sensor changed, or only the line it was judged against."],
  ["#potentiometer .lab", () => { press('#potentiometer [data-v="film"]'); press('#potentiometer [data-v="2"]'); slideTo("pot-p", 5); }, "The load is now twice the strip, as in the question. Sweep the carriage from end to end and watch the error row.", "Check the error at both ends of travel as well as in the middle."],
  ["#capacitive .lab", () => { press('#capacitive [data-v="equal"]'); slideTo("cap-s", 3); }, "The plate is pushed 3 mm sideways. Note the error, then pick the narrower plate.", "Compare the capacitance and the error for both plates before you decide."],
  ["#lvdt .lab", () => { press('#lvdt [data-v="raw"]'); slideTo("lvdt-p", 7.6); }, "The raw difference reads about 0.8 V here. Is there anywhere else that gives the same reading?", "The transfer curve is a V. Draw a level line across it in your mind."],
  ["#hall .lab", () => { press('#hall [data-v="hall"]'); slideTo("hall-p", 50); }, "Flip the magnet and watch the bars. Then change the chip type and flip it again.", "One of the two chips responds to strength only."],
  ["#magnetostrictive .lab", () => { slideTo("mag-p", 60); press('#magnetostrictive [data-v="off"]'); }, "The damper is off. Follow the twist that heads right, and watch the scope after the real echo.", "The twist leaves the magnet in both directions. Where does the second one go?"],
  ["#encoder .lab", () => { press('#encoder [data-v="binary"]'); slideTo("enc-p", 46); }, "Creep past 48 mm, where 15 becomes 16, and watch the absolute reading. Then find a step on the scale that changes only one track.", "Write both numbers in binary and count the digits that change."],
  ["#choose .pick2", () => { slideTo("st", 72); press('#pw [data-v="yes"]'); press('#pp [data-v="yes"]'); }, "The picker is set to this job. See which of the three survive.", "Check the stroke first, then the vibration."],
  ['[data-d="zs"]', () => { slideTo("d-zs-z", 1); slideTo("d-zs-g", 2); slideTo("d-zs-p", 100); }, "The figure has 1% of zero error and 2% of span error. Compare its two end readings with the question, then adjust the sliders until they match.", "Work out the error at each end, as a share of the 16 mA span. Then subtract."],
  ['[data-d="step"]', () => { slideTo("d-step-l", 2); slideTo("d-step-t", 5); }, "The curve is set to 2 ms and 5 ms. Find where it stops climbing.", "Look at how much of the change has arrived at that moment."],
  ['[data-d="area"]', () => { press('[data-d="area"] [data-v="gas"]'); press('[data-d="area"] [data-v="often"]'); }, "The picker is set to this site. Read the last row, then switch to “Only when something goes wrong”.", "Name the division first. Then ask where each purge type starts and ends."],
  ["#inductive .lab", () => { press('#inductive [data-v="one"]'); press('#inductive [data-v="20"]'); slideTo("ind-p", 25); }, "The core is mostly out, so the rod now sits where the core was. Slide the core back in and watch the inductance.", "Look at which part of the moving assembly changes the inductance, and why."],
];
const tried = {};
function drawQuiz(host) {
  const n = +host.dataset.q, [q, ops, right, why] = Q[n], a = store.quiz[n], T = (tried[n] ||= new Set(a !== undefined && a !== right ? [a] : [])), ok = a === right;
  host.innerHTML = `<h3 id="q${n}">${q}</h3><div class="ops" role="group" aria-labelledby="q${n}">${ops.map((o, i) => `<button type="button" data-i="${i}" class="${ok && i === right ? "ok" : T.has(i) ? "no" : ""}">${o}${ok && i === right ? " <em>Correct</em>" : T.has(i) ? " <em>Not this one</em>" : ""}</button>`).join("")}</div>
  <div class="tools"><button type="button" class="btn" data-try>Test it on the bench</button><p aria-live="polite">${ok ? `<strong>Correct.</strong> ${why}` : T.size ? `<strong>Not that one.</strong> ${TRY[n][3]} Test it, then pick again.` : ""}</p></div>`;
}
const calm = () => (matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth");
$$(".quiz").forEach((h) => { drawQuiz(h); h.addEventListener("click", (e) => {
  const b = e.target.closest("button"), n = +h.dataset.q; if (!b) return;
  if ("try" in b.dataset) { const [sel, setup, tip] = TRY[n], t = $(sel); if (t.classList.contains("lab")) buildLab(t); if (t.dataset.d) buildDemo(t); setup(); t.scrollIntoView({ block: t.offsetHeight > innerHeight * 0.8 ? "start" : "center", behavior: calm() }); showTip(tip, h); return; }
  const i = +b.dataset.i; store.quiz[n] = i; if (i !== Q[n][2]) tried[n].add(i); save(); drawQuiz(h); $(`[data-i="${i}"]`, h).focus({ preventScroll: true }); score(); }); });

/* a floating instruction while testing, with the way back to the question */
const tipBox = document.createElement("div"); tipBox.className = "tip"; tipBox.hidden = true; tipBox.setAttribute("role", "status"); document.body.append(tipBox); let tipFrom = null;
function showTip(t, from) { tipFrom = from; tipBox.innerHTML = `<p>${t}</p><button type="button" class="btn">Back to the question</button>`; tipBox.hidden = false; }
tipBox.addEventListener("click", (e) => { if (!e.target.closest("button")) return; tipBox.hidden = true; tipFrom.scrollIntoView({ block: "center", behavior: calm() }); $("button", tipFrom).focus({ preventScroll: true }); });

/* ---------- problems with live numbers ---------- */
function mountProb(host) {
  const n = +host.dataset.p, D = PROB[n], unit = (u) => (u ? (/^%|^°/.test(u) && u !== "°C" ? u : "\u00a0" + u) : "");
  const fresh = () => ({ x: Object.fromEntries(D.v.map((v) => [v[0], v[6]])), open: 0, right: 0, goal: 0, g: "" });
  let st = store.prob[n]?.x ? store.prob[n] : (store.prob[n] = fresh()), x = st.x;
  const val = (v) => num(x[v[0]]) + unit(v[2]);
  let pick = D.v[0][0], base = { ...x }, touched = null, geo = null;
  host.innerHTML = `<div class="g"><div><h3>${D.t}</h3><p class="q"></p>${D.v.map((v) => `<div class="var"><label for="p${n}${v[0]}">${v[1]}</label><output></output><input type="range" id="p${n}${v[0]}" data-k="${v[0]}" min="${v[3]}" max="${v[4]}" step="${v[5]}"></div>`).join("")}<ol hidden></ol></div>
  <div class="side"><form class="ans"><label for="a${n}">Your answer</label><input id="a${n}" type="text" inputmode="decimal" autocomplete="off"><span>${D.u}</span><button class="btn go">Check</button></form>
  <div class="more"><button type="button" data-a="hint">Hint</button><button type="button" data-a="work">Show the working</button><button type="button" data-a="new">New numbers</button></div><p class="say" aria-live="polite"></p>
  <p class="lock">A graph of the answer opens here once you solve it or show the working.</p>
  <div class="open" hidden><div class="res2"></div><p class="was"></p><svg class="chart" role="img" aria-label="Answer against the chosen variable"></svg><div class="sens"><p>Effect on the answer of raising each variable by 10%${D.v.some((v) => v[2] === "bits") ? ", or by one bit" : ""}. Choose one to plot it.</p><div></div></div><div class="goal"><p><strong>Your turn.</strong> ${D.goal[0]}</p><output></output></div></div></div></div>`;
  const say = $(".say", host), ol = $("ol", host), inp = $("form input", host), chart = $(".chart", host), sens = $(".sens div", host); inp.value = st.g || "";
  const V = (k) => D.v.find((v) => v[0] === k);
  const nudge = (v) => D.f({ ...x, [v[0]]: v[2] === "bits" ? x[v[0]] + 1 : x[v[0]] * 1.1 });
  const plot = () => {
    if (!st.open) return; const v = V(pick), at = (q) => D.f({ ...x, [pick]: q }), ys = Array.from({ length: 81 }, (_, i) => at(v[3] + ((v[4] - v[3]) * i) / 80)), y = D.f(x), yb = D.f(base);
    /* one near-singular end should not flatten the rest of the curve */
    let top = Math.max(...ys); const mid = [...ys].sort((a, b) => a - b)[60]; if (top > mid * 6) top = mid * 3; top = Math.max(top, y * 1.1, 1e-9);
    const e = 10 ** Math.floor(Math.log10(top)), nice = [1, 1.5, 2, 3, 4, 5, 6, 8, 10].find((m) => m * e >= top * 0.999) * e;
    geo = frame(chart, 210, v[3], v[4], 0, nice, v[1] + (v[2] ? ", " + v[2] : ""), "Answer, " + D.u, [v[3], v[4]], [0, +(nice / 2).toPrecision(3), +nice.toPrecision(3)]);
    let d = "", on = false; ys.forEach((q, i) => { if (q > nice * 1.001) { on = false; return; } d += (on ? "L" : "M") + geo.X(v[3] + ((v[4] - v[3]) * i) / 80).toFixed(1) + " " + geo.Y(q).toFixed(1); on = true; });
    const moved = base[pick] !== x[pick] && yb <= nice;
    chart.innerHTML = geo.s + `<path class="c" d="${d}"/>` + (moved ? `<circle class="was0" r="6" cx="${geo.X(base[pick])}" cy="${geo.Y(yb)}"/>` : "") + `<circle class="dot" r="7" cx="${geo.X(x[pick])}" cy="${geo.Y(y)}"/>`;
  };
  const draw = () => {
    const y = D.f(x); $(".q", host).innerHTML = D.q(Object.fromEntries(D.v.map((v) => [v[0], `<b>${val(v)}</b>`])));
    $$(".var", host).forEach((r, i) => { $("output", r).textContent = val(D.v[i]); const s = $("input", r); if (+s.value !== x[D.v[i][0]]) s.value = x[D.v[i][0]]; });
    $(".lock", host).hidden = !!st.open; $(".open", host).hidden = !st.open; ol.hidden = !st.open;
    if (!st.open) return;
    ol.innerHTML = D.s(x).map((l) => `<li>${l}</li>`).join(""); $(".res2", host).textContent = num(y) + " " + D.u;
    const v = V(pick), yb = D.f(base), r = y / yb; $(".was", host).textContent = touched && base[touched] !== x[touched] ? `${V(touched)[1]} went from ${num(base[touched])} to ${num(x[touched])}${unit(V(touched)[2])}. The answer went from ${num(yb)} to ${num(y)}${isFinite(r) && yb ? (r > 1.95 ? `, ${num(r)} times as much` : `, a change of ${r >= 1 ? "+" : ""}${fx((r - 1) * 100)}%`) : ""}.` : "Move a slider to compare.";
    const ds = D.v.map((q) => (y ? (nudge(q) / y - 1) * 100 : 0)), m = Math.max(...ds.map(Math.abs), 1);
    sens.innerHTML = D.v.map((q, i) => { const w = (Math.abs(ds[i]) / m) * 50; return `<button type="button" data-k="${q[0]}" aria-pressed="${q[0] === pick}"><span>${q[1]}</span><i aria-hidden="true"><u class="${ds[i] < 0 ? "neg" : ""}" style="width:${w}%;${ds[i] < 0 ? "right" : "left"}:50%"></u></i><b>${ds[i] > 0.05 ? "+" : ""}${fx(ds[i])}%</b></button>`; }).join("");
    const hit = D.goal[1](x, y); if (hit && !st.goal) { st.goal = 1; save(); score(); } $(".goal output", host).classList.toggle("hit", hit); $(".goal output", host).textContent = hit ? "Done. That design meets the target." : st.goal ? "You met this earlier. These numbers do not." : "Not there yet.";
    plot();
  };
  const reveal = () => { st.open = 1; base = { ...x }; touched = null; save(); draw(); score(); };
  $$(".var input", host).forEach((s) => s.addEventListener("input", () => { const k = s.dataset.k; if (touched !== k) { base = { ...x }; touched = k; pick = k; } x[k] = +s.value; say.textContent = ""; save(); draw(); }));
  sens.addEventListener("click", (e) => { const b = e.target.closest("button"); if (!b) return; pick = b.dataset.k; draw(); $(`[data-k="${pick}"]`, sens).focus(); });
  $("form", host).addEventListener("submit", (e) => {
    e.preventDefault(); const raw = inp.value.trim().replace(/−/g, "-").replace(/^(-?\d+),(\d{1,2})$/, "$1.$2").replace(/,/g, ""), g = raw === "" ? NaN : Number(raw), y = D.f(x), near = (a, b) => Math.abs(a - b) <= Math.max(Math.abs(b) * 0.02, 1e-9); st.g = inp.value; save();
    if (!isFinite(g)) { say.innerHTML = "Enter a number, without the unit."; return; }
    if (near(g, y)) { if (st.open && !st.right) { say.innerHTML = "That matches the working shown. Press New numbers to solve one unaided."; return; } st.right = 1; say.innerHTML = `<strong>Correct.</strong> The exact value is ${num(y)} ${D.u}. Now move the sliders.`; reveal(); return; }
    const slip = D.slip.find(([f]) => near(g, f(x)) && !near(f(x), y)), p = g && y ? Math.log10(Math.abs(g / y)) : 0.5, ten = Math.abs(p - Math.round(p)) < 0.009 && Math.round(p) !== 0 && g * y > 0;
    say.innerHTML = "<strong>Not yet.</strong> " + (slip ? slip[1] : ten ? "The digits are right but the decimal point is not. Check your units." : `Your answer is ${g > y ? "too high" : "too low"}${g > 0 && Math.abs(g / y - 1) < 0.1 ? ", but close" : ""}. Try the hint, or adjust it and check again.`);
  });
  $(".more", host).addEventListener("click", (e) => { const a = e.target.closest("button")?.dataset.a; if (!a) return;
    if (a === "hint") say.innerHTML = `<strong>Hint.</strong> ${D.hint}`;
    if (a === "work") { say.textContent = "Here is the working for these numbers. It updates as you move the sliders. Press New numbers to try one yourself."; reveal(); }
    if (a === "new") { for (const v of D.v) { const w = v[4] - v[3], q = v[3] + w * (0.15 + 0.6 * Math.random()); x[v[0]] = +(Math.round((q - v[3]) / v[5]) * v[5] + v[3]).toFixed(4); } st.open = 0; st.right = st.right ? 1 : 0; st.g = ""; inp.value = ""; base = { ...x }; touched = null; say.textContent = "New numbers. Work this one out."; save(); draw(); inp.focus({ preventScroll: true }); }
  });
  host.load = () => { st = store.prob[n]?.x ? store.prob[n] : (store.prob[n] = fresh()); x = st.x; inp.value = st.g || ""; say.textContent = ""; base = { ...x }; touched = null; draw(); };
  new ResizeObserver(plot).observe(chart); draw();
}
let cleared = null;
function score() {
  const n = Object.keys(store.quiz).length + Object.keys(store.task).length + Object.values(store.prob).filter((p) => p.open).length; if (cleared && n) { cleared = null; $("#again").textContent = "Clear answers"; }
  const r = Q.filter((q, i) => store.quiz[i] === q[2]).length, pr = Object.values(store.prob), t = Object.keys(store.task).length;
  $("#sc").textContent = `${pr.filter((p) => p.right).length} of ${PROB.length} problems solved`; $("#sct").textContent = `${r} of ${Q.length} questions right, ${pr.filter((p) => p.goal).length} of ${PROB.length} design targets met, ${t} of ${$$(".task").length} bench tasks finished.`;
}
$$(".prob").forEach(mountProb);
const refill = () => { for (const k in tried) delete tried[k]; $$(".quiz").forEach(drawQuiz); $$(".prob").forEach((p) => p.load()); $$(".task output").forEach((o) => (o.textContent = store.task[o.closest(".task").dataset.t] ? "Finished earlier" : "")); save(); score(); };
$("#again").addEventListener("click", () => {
  if (cleared) { Object.assign(store, cleared); cleared = null; } else { cleared = { quiz: store.quiz, task: store.task, prob: store.prob }; Object.assign(store, { quiz: {}, task: {}, prob: {} }); }
  refill(); $("#again").textContent = cleared ? "Undo clear" : "Clear answers";
});
$$(".task").forEach((t) => { if (store.task[t.dataset.t]) $("output", t).textContent = "Finished earlier"; }); score();


/* chooser */
{
  const T = [["Potentiometer", 10, 1200, 0.1, 1, 1, "Lowest cost, high-level signal, no electronics."], ["Capacitive, target type", 0.1, 8, 0.5, 0, 1, "Reads a bare metal target."], ["Inductive", 2, 600, 0.25, 0, 1, "Simple and robust. Needs temperature compensation."], ["LVDT", 1, 200, 0.2, 0, 1, "Very rugged, resolution limited only by electronics."], ["Hall, single chip", 1, 25, 2, 0, 1, "Small and cheap, with electronics on the chip."], ["Magnetoresistive array", 25, 2000, 0.05, 0, 1, "A row of chips read by a small controller."], ["Magnetostrictive", 10, 20000, 0.01, 0, 1, "Long range and very stable. Higher cost than simple coils."], ["Encoder, incremental", 10, 40000, 0.01, 0, 0, "Finest resolution. Must be zeroed again after a power loss."], ["Encoder, absolute", 10, 3000, 0.01, 0, 1, "Reads its address at power-up, with a coarser scale for its size."]];
  const need = { a: "0.5", w: "yes", p: "yes" }, len = () => 10 ** (0.3 + ($("#st").value / 100) * 4.2), nice = (v) => (v >= 1000 ? (v / 1000).toFixed(1) + " m" : v >= 10 ? Math.round(v) + " mm" : +v.toFixed(1) + " mm");
  const show = () => {
    const s = len(); $("#stv").textContent = nice(s);
    $("#res").innerHTML = T.map(([n, lo, hi, nl, rub, abs, note]) => { const no = []; if (s > hi) no.push(`tops out near ${nice(hi)}`); if (s < lo) no.push(`normally starts near ${nice(lo)}`); if (nl > +need.a) no.push(`about ${nl}% nonlinearity${/^(Cap|Enc)/.test(n) ? " (estimate)" : ""}`); if (rub && need.w === "yes") no.push("its wiper wears"); if (!abs && need.p === "yes") no.push("loses its count when power fails"); return { n, no, note }; }).sort((a, b) => a.no.length - b.no.length).map(({ n, no, note }) => `<li class="${no.length ? "out" : ""}"><i aria-hidden="true">${no.length ? "×" : "✓"}</i><b>${n}</b><span>${no.length ? "Ruled out: " + no.join("; ") + "." : note}</span></li>`).join("");
  };
  segs($("#pa"), [["2", "2%"], ["0.5", "0.5%"], ["0.1", "0.1%"], ["0.02", "0.02%"]], need.a, (v) => { need.a = v; show(); });
  segs($("#pw"), [["yes", "Yes"], ["no", "No"]], need.w, (v) => { need.w = v; show(); }); segs($("#pp"), [["yes", "Yes"], ["no", "No"]], need.p, (v) => { need.p = v; show(); });
  $("#st").addEventListener("input", show); show();
}
/* build each bench when it comes near; keep space until then */
{
  const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { io.unobserve(e.target); (e.target.dataset.d ? buildDemo : buildLab)(e.target); } }), { rootMargin: "900px" });
  $$(".lab").forEach((l) => { l.style.minHeight = Math.min(l.clientWidth, 760) * 0.68 + "px"; io.observe(l); });
  $$(".demo").forEach((l) => { l.style.minHeight = "360px"; io.observe(l); });
  const nav = $$("nav a"), seen = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) nav.forEach((a) => { const on = a.hash === "#" + e.target.id; a.classList.toggle("now", on); if (on) { a.setAttribute("aria-current", "true"); const w = a.parentElement; w.scrollTo({ left: a.offsetLeft - w.clientWidth / 3 }); } else a.removeAttribute("aria-current"); }); }), { rootMargin: "-40% 0px -55%" });
  $$("main section[id]").forEach((s) => seen.observe(s));
}

/* where each section of the book is taught */
$("#map").innerHTML = BOOK.map(([t, list], i) => `<details><summary><b>${i + 1}</b> ${t} <span>${list.length} sections</span></summary><ul>${list.map(([a, n], j) => `<li><span>${i + 1}.${j + 1}</span> <a href="#${a}">${n}</a></li>`).join("")}</ul></details>`).join("");
