/* AC or DC lines: comparison rows and page behavior. Numbers come from hvmodel.js, parts from hvparts.js. */
const HROWS = [
  ["Wires for one circuit", "Three, one per phase.", "Two, one positive and one negative. Towers and the strip of land under them can be narrower."],
  ["Skin effect", () => `Current leans toward the surface. At 60 Hz a 28 mm wire gains about ${pct(MG.kskin(HV.X(28)) - 1)} resistance. Thicker wires waste more of their center.`, "None. The whole wire works."],
  ["Long line, light load", "The far end can rise above the near end. This is the Ferranti effect: the line’s own capacitance draws current through its inductance. Shunt reactors hold it down.", "Doesn’t happen once the line is charged."],
  ["Heavy load", "The line’s inductance and motor loads pull the voltage down. Capacitors and other equipment hold it up.", "Only resistance lowers the voltage."],
  ["Corona", "Present. Bundled wires and smooth rings reduce it.", "Present too, usually with less loss. The same bundles and rings help."],
  ["Changing voltage", "Easy. A transformer does it with no moving parts.", "Needs a station full of electronics at each end."],
  ["Stopping a fault", "The current passes through zero 120 times a second, and a breaker puts out the arc there.", "The current never reaches zero by itself. DC breakers exist but cost far more, so most links are switched off from the AC side."],
  ["Measuring", "Current and voltage transformers.", "Shunts and voltage dividers, because transformers can’t see steady DC."],
  ["Joining two grids", "Only if both run exactly in step.", "Any two grids, even 50 Hz to 60 Hz."],
  ["Feeding towns on the way", "Simple. Add a substation.", "Every connection needs another converter station."] ];
const cite = (t, u) => `<a href="${u}" target="_blank" rel="noopener">${t}</a>`;
const HREAL = [
  ["Changji to Guquan", "China", "±1,100 kV, 12 GW, about 3,300 km overhead", `The highest voltage and the most power of any link. Thyristors. In service since 2019. ${cite("Hitachi Energy", "https://www.hitachienergy.com/about-us/case-studies/changji-guquan-uhvdc-link")}`],
  ["Wudongde", "China", "±800 kV, 8 GW, about 1,452 km", `Three stations and two technologies: thyristors at the sending end, transistor modules at both receiving ends. ${cite("CIGRE", "https://www.cigre.org/article/GB/hybrid-lccvsc-hvdc-system-is-being-proved")}`],
  ["Viking Link", "UK to Denmark", "±525 kV, 1.4 GW, 765 km", `Called the longest land and subsea interconnector when it opened in December 2023. About 650 km is under the sea. ${cite("National Grid", "https://www.nationalgrid.com/national-grid-announces-commercial-operations-viking-link-worlds-longest-land-and-subsea")}`],
  ["Western Link", "Scotland to Wales", "600 kV, 2.25 GW, 422 km", `The first subsea link at 600 kV. Thyristors, fully in service in 2019. ${cite("Wikipedia", "https://en.wikipedia.org/wiki/Western_HVDC_Link")}`],
  ["Eastern Green Link 2", "Scotland to England", "2 GW, 505 km", `Being built for £4.3 billion. Due to run in 2029. ${cite("SSE", "https://www.sse.com/news-and-views/2026/11/eastern-green-link-2-marks-two-years-of-construction/")}`],
  ["Xlinks", "Morocco to UK", "3.6 GW, about 3,800 km, proposed", `Not going ahead for now. The UK government declined to support its price in June 2025, and the planning application was withdrawn. ${cite("Our Power", "https://our-power.co.uk/news/uk-amplifies-a-25bn-initiative-to-transport-green-energy-from-sahara-to-england/")}`] ];
const HQUIZ = [
  ["Why does a 12-pulse thyristor converter cancel the 5th and 7th harmonics?", ["It uses transistors instead of thyristors", "One valve group is fed by a star winding and the other by a delta winding, 30° apart", "It runs from 600 Hz AC", "Its smoothing reactor absorbs them"], 1, "With a 30° shift the two groups draw their 5th and 7th harmonics in opposite directions, so they cancel on the grid side."],
  ["Which converter can bring a dead grid back to life?", ["Thyristor (LCC)", "Both kinds", "Transistor modules (VSC or MMC)", "Neither kind"], 2, "Transistor modules make their own AC voltage. Thyristors need a live grid to turn them off."],
  ["What does AC do in a long undersea cable that DC doesn’t?", ["It heats the conductor", "It needs insulation", "It keeps charging and discharging the cable", "It makes an electric field"], 2, "Both heat the wire and both make a field. Only AC keeps reversing the field, so charging current takes up room the load could use."],
  ["One pole of a bipole fails. What happens?", ["All power stops", "About half the power continues, using the return path", "Nothing changes", "It turns into an AC line"], 1, "The healthy pole keeps working, and the return conductor carries its current back."] ];
const LINKT = { b2b: { n: [["Used for", "Joining two grids that aren’t in step"], ["Conductors between", "None: same building"]], ok: "Power goes to DC and straight back to AC. The DC never leaves the station.", bad: "There is only one path. Real stations often build two or more blocks side by side for this reason." }, mono: { n: [["Used for", "Smaller or cheaper links"], ["Conductors", "One high-voltage, one return"]], ok: "One pole at 500 kV and a return near ground voltage. A common variant with transistor modules has no return: it uses +V and −V from a single converter.", bad: "With one converter in each station, there is no spare path." }, bi: { n: [["Used for", "Large and long links"], ["Conductors", "Two high-voltage, usually one return"]], ok: "Each pole carries 3,000 A. The two currents cancel in the return, so it is nearly idle.", bad: "The other pole carries on. Its 3,000 A now comes back through the return." } };
function hvPage() {
  const o = explorer({ pre: "x-", view: "v-hvdc", parts: HPARTS, pins: XPINS, calc: () => HV, deep: {}, phone: "hall", areas: XAREAS,
    refresh(C, svg) { svg.classList.toggle("lcc", HD.tech === "lcc"); svg.classList.toggle("vsc", HD.tech !== "lcc"); press("tech", HD.tech); }, tick() {} });
  const all = (k) => document.querySelectorAll(`#v-hvdc [data-${k}]`), press = (k, v) => all(k).forEach((b) => b.setAttribute("aria-pressed", b.dataset[k] === String(v)));
  let pics = [], T = .9, last = 0, qw, qf, qc;
  const show = (h) => typeof h === "function" ? h() : h;
  function lab() {
    const ac = HD.mode === "ac", X = HV.X(HD.mm, HD.hz), kr = MG.kskin(X); press("mode", HD.mode);
    qw = ac ? { t: [sine(CA, "To ground", 500 / R3)], max: 640, unit: "kV", rms: 500 / R3 } : { t: [{ c: DP, n: "Positive pole", f: () => 500 }, { c: DN, n: "Negative pole", f: () => -500 }], max: 640, unit: "kV" };
    $("x-wavek").innerHTML = key(qw); $("x-wavet").textContent = ac ? "Crosses zero 120 times a second. The insulators must stand the peak, but the heating value is only 71% of it." : "Always at full voltage, so the insulation is used all the time.";
    let r = ""; const R = 34 + HD.mm * .95, n = 26; for (let i = 0; i < n; i++) { const x = 1 - i / n, v = ac ? MG.J(Math.max(x - .5 / n, 1e-3), X) : 1; r += ci(130, 105, (R * x).toFixed(1), CU, `fill-opacity="1" style="filter:brightness(${(.22 + .78 * v).toFixed(3)})"`); }
    const c0 = ac ? MG.J(1e-3, X) : 1; $("x-wire").innerHTML = r + ci(130, 105, R, "none", `stroke="${CN}" stroke-width="1.5"`) + tx(246, 84, "center works at") + tx(246, 112, pct(c0), 'class="b" style="font-size:26px"') + tx(246, 134, "of the edge");
    $("x-hzo").textContent = ac ? HD.hz + " Hz" + (HD.hz === 400 ? ", as on aircraft" : HD.hz === 50 || HD.hz === 60 ? ", as on the grid" : "") : "0 Hz"; $("x-hz").disabled = !ac; $("x-mmo").textContent = HD.mm + " mm"; $("x-wiret").textContent = ac ? `The skin is ${fmt(HV.skinAt(HD.hz), 1)} mm deep in aluminum, and resistance is ${kr < 1.01 ? "less than 1%" : pct(kr - 1)} higher than with DC. Lines use several thinner wires instead of one thick one. Stranding them makes them flexible, but it doesn’t cure this.` : "Current spreads evenly at any thickness.";
    const f = ac ? HV.rise : () => 1; qf = xy({ title: "", x: { n: "line length", min: 0, max: 800, f: (v) => fmt(v) + (v ? "" : " km") }, y: { min: .9, max: 2, f: (v) => pct(v) }, c: [{ n: "Far end, share of the near end", c: ac ? CA : DP, w: 3, f }], at: HD.km, set: (v) => { HD.km = Math.round(v / 20) * 20; $("x-km").value = HD.km; } });
    $("x-kmo").textContent = HD.km + " km"; $("x-fart").textContent = ac ? HD.km < 20 ? "A short line does nothing unusual." : `The far end sits ${pct(f(HD.km) - 1, HD.km < 200 ? 1 : 0)} above the near end. The line’s capacitance draws current through its own inductance.` : "Same voltage at both ends. A charged line draws no more current.";
  }
  function links() {
    const k = HD.link, d = LINKT[k]; press("link", k); $("x-linkn").innerHTML = d.n.map(([a, b]) => `<div><dt>${a}</dt><dd>${b}</dd></div>`).join(""); $("x-lose").textContent = HD.lost ? "Repair it" : k === "bi" ? "Lose the + pole" : k === "mono" ? "Lose the line" : "Lose a converter"; $("x-linkt").textContent = HD.lost ? d.bad : d.ok;
  }
  function cable() {
    const km = HD.cable, ac = HD.mode === "ac", l = HV.left(km); $("x-ckmo").textContent = km + " km";
    $("x-cablet").textContent = ac ? `Charging takes ${fmt(HV.icKm * km)} A of the cable’s 1,000 A. ${l ? `The two currents are a quarter cycle apart, so they don’t simply add: ${pct(l)} is still there for the load.` : `Past ${fmt(HV.icMax)} km nothing is left for the load.`} Feeding the charging current from both ends roughly doubles the reach. That is why AC cables stop somewhere around 100 km.` : `All 1,000 A can go to the load at any length. Only resistance adds up, so DC cables run for hundreds of kilometers.`;
  }
  function cost() {
    const sea = HD.sea, e = HV.even(sea), m = HV.dmax(sea), c = HV.cost(HD.dist, sea), top = Math.max(...Object.values(HV.cost(m, sea))) * 1.05, dc = c.dc < c.ac, tie = Math.abs(HD.dist - e) < e * .02; press("sea", +sea);
    qc = xy({ x: { n: "distance", min: 0, max: m, f: (v) => fmt(v) + (v ? "" : " km") }, y: { min: 0, max: top, f: (v) => fmt(v) }, c: [{ n: "AC", c: CA, w: 3.4, f: (d) => HV.cost(d, sea).ac }, { n: "DC", c: DP, w: 3.4, f: (d) => HV.cost(d, sea).dc }], at: HD.dist, set: (v) => { HD.dist = clamp(Math.round(v / (m / 100)) * m / 100, 0, m); $("x-dist").value = HD.dist; } });
    $("x-costk").innerHTML = xyKey({ ...qc, set: null }).replace(/<em>.*<\/em>/, `<em>Relative cost to build and run. The unit is made up; the crossing point is real.</em>`); $("x-disto").textContent = fmt(HD.dist, sea ? 1 : 0).replace(/\.0$/, "") + " km";
    $("x-verdict").textContent = tie ? "Break-even: they cost about the same." : `${dc ? "DC" : "AC"} is cheaper, by about ${fmt(Math.abs(c.ac - c.dc) / Math.max(c.ac, c.dc) * 100)}%.`;
    const I = HV.left(HD.dist); $("x-why").textContent = sea ? `A cable is a long capacitor. Fed with AC from one end, a 345 kV cable spends its current on charging itself: ${HD.dist ? `at ${fmt(HD.dist)} km, ${I ? pct(I) + " is left for the load" : "nothing is left for the load"}` : "a little more with every kilometer"}. DC charges it once.` : dc ? "The line is long enough for its savings, two conductors and lower losses, to pay back the two stations." : "Two converter stations cost more than the shorter line can save.";
  }
  const SPOTS = { picture: "x-pic", lab: "x-lab", even: "x-even", converters: "x-converters", links: "x-links", cable: "x-cable", real: "x-real", quiz: "x-quiz" };
  const E = { stage: o.stage, has: (id) => o.has(id) || !!SPOTS[id], pick(id) { const at = SPOTS[id]; if (at) setTimeout(() => $(at).scrollIntoView({ block: "start" })); else o.pick(id); } };
  E.frame = (now) => { const dt = Math.min(.05, (now - last) / 1000 || 0); last = now; o.frame(now); pics.forEach((p) => p.frame(dt)); if (!calm.matches) T += dt * TAU / 5; paint($("x-wave"), qw, T); paint($("x-far"), qf, T); paint($("x-cost"), qc, T); $("x-link").innerHTML = linkMap(T, HD.link, HD.lost); $("x-cut").innerHTML = cableCut(T, HD.mode === "ac", HD.cable); };
  E.start = () => {
    pics = [noted("x-pic", "x-legend", "x-pwhole", "acdc", "Picture comparing an AC tower on the left with a DC tower on the right, with nine numbered notes", ACDC), noted("x-cpic", "x-clegend", "x-cwhole", "convs", "Picture comparing a thyristor converter on the left with a transistor module converter on the right, with twelve numbered notes", CONVS),
      noted("x-lpic", "x-llegend", "x-lwhole", "links", "Diagrams of a back-to-back link, a monopole and a bipole, with six numbered notes", LINKPICS), noted("x-kpic", "x-klegend", "x-kwhole", "cable", "Cross-section of a subsea cable on the seabed, with its field under AC and under DC, and seven numbered notes", CABLES)];
    $("x-tab").innerHTML = HROWS.map(([h, a, d]) => `<tr><th scope="row">${h}</th><td data-h="AC">${show(a)}</td><td data-h="DC">${show(d)}</td></tr>`).join("");
    all("tech").forEach((b) => b.onclick = () => { HD.tech = b.dataset.tech; if (!["filters", "ctx", "hall", "inverter", "dcline"].includes(o.cur().id)) o.pick("hall"); else o.refresh(); });
    all("mode").forEach((b) => b.onclick = () => { HD.mode = b.dataset.mode; lab(); cable(); });
    all("link").forEach((b) => b.onclick = () => { HD.link = b.dataset.link; HD.lost = false; links(); }); $("x-lose").onclick = () => { HD.lost = !HD.lost; links(); }; $("x-ckm").oninput = (e) => { HD.cable = +e.target.value; cable(); }; $("x-hz").oninput = (e) => { HD.hz = +e.target.value; lab(); };
    $("x-realt").innerHTML = HREAL.map(([n, w, s, t]) => `<tr><th scope="row">${n}<br><span class="soft" style="font-weight:400">${w}</span></th><td data-h="Size">${s}</td><td data-h="Worth knowing">${t}</td></tr>`).join(""); quizBox("x-quizb", "x-score", HQUIZ, "Four questions. Pick an answer to see why.");
    all("sea").forEach((b) => b.onclick = () => { HD.sea = b.dataset.sea === "1"; const m = HV.dmax(HD.sea), s = $("x-dist"); s.max = m; s.step = m / 100; HD.dist = HD.sea ? 30 : 400; s.value = HD.dist; cost(); });
    $("x-mm").oninput = (e) => { HD.mm = +e.target.value; lab(); }; $("x-km").oninput = (e) => { HD.km = +e.target.value; lab(); }; $("x-dist").oninput = (e) => { HD.dist = +e.target.value; cost(); };
    for (const [id, q, f] of [["x-far", () => qf, lab], ["x-cost", () => qc, cost]]) scrubber($(id), (t) => { const g = q(); g.set(g.x.max * t / (2 * TAU)); f(); });
    lab(); cost(); links(); cable(); o.start();
  };
  return E;
}
