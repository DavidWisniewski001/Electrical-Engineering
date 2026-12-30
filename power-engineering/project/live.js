const $ = (i) => document.getElementById(i), calm = matchMedia("(prefers-reduced-motion:reduce)");
let kwh = 0;
/* scopes */
function scope(cv, q, T) {
  const W = cv.clientWidth, H = cv.clientHeight, d = Math.min(2, devicePixelRatio || 1); if (!W) return;
  if (cv.width !== Math.round(W * d)) { cv.width = Math.round(W * d); cv.height = Math.round(H * d); }
  const g = cv.getContext("2d"); g.setTransform(d, 0, 0, d, 0, 0); g.clearRect(0, 0, W, H);
  const L = 54, R = W - 10, top = 10, bot = H - 24, m = (top + bot) / 2, A = (bot - top) / 2 / q.max, X = (t) => L + (R - L) * t / (2 * TAU);
  g.font = "13px Overpass,system-ui,sans-serif"; g.lineWidth = 1; g.strokeStyle = "#ffffff1f"; g.fillStyle = "#a9bcc0"; g.textBaseline = "middle";
  const step = [.5, 1, 2, 5, 10, 20, 50, 100, 200, 500, 1000, 2000, 5000].find((s) => q.max / s <= 2.6) || q.max / 2;
  g.textAlign = "right"; for (let v = 0; v <= q.max; v += step) for (const s of v ? [1, -1] : [1]) { const y = m - s * v * A; g.beginPath(); g.moveTo(L, y); g.lineTo(R, y); g.stroke(); g.fillText((s * v).toLocaleString("en-US").replace("-", "−"), L - 8, y); }
  g.textBaseline = "alphabetic"; for (let i = 0; i <= 4; i++) { const x = X(i * PI); g.beginPath(); g.moveTo(x, top); g.lineTo(x, bot); g.stroke(); g.textAlign = i ? i === 4 ? "right" : "center" : "left"; g.fillText((i * 25 / 3).toFixed(i % 3 ? 1 : 0) + (i === 4 ? " ms" : ""), x, H - 6); }
  if (q.rms) { g.setLineDash([5, 5]); g.strokeStyle = "#ffffff66"; g.beginPath(); g.moveTo(L, m - q.rms * A); g.lineTo(R, m - q.rms * A); g.stroke(); g.setLineDash([]); }
  const now = T % (2 * TAU);
  for (const s of q.t) { g.beginPath(); for (let i = 0; i <= 320; i++) { const t = 2 * TAU * i / 320, y = m - s.f(t) * A; i ? g.lineTo(X(t), y) : g.moveTo(X(t), y); }
    if (s.fill) { g.save(); g.lineTo(R, m); g.lineTo(L, m); g.globalAlpha = .22; g.fillStyle = s.c; g.fill(); g.restore(); g.beginPath(); for (let i = 0; i <= 320; i++) { const t = 2 * TAU * i / 320, y = m - s.f(t) * A; i ? g.lineTo(X(t), y) : g.moveTo(X(t), y); } }
    g.strokeStyle = s.c; g.lineWidth = 2.4; g.setLineDash(s.dash ? [7, 5] : []); g.lineJoin = "round"; g.stroke(); g.setLineDash([]); }
  g.strokeStyle = "#ffffffaa"; g.lineWidth = 1.2; g.beginPath(); g.moveTo(X(now), top); g.lineTo(X(now), bot); g.stroke();
  for (const s of q.t) { g.beginPath(); g.arc(X(now), m - s.f(now) * A, 5, 0, TAU); g.fillStyle = s.c; g.fill(); g.strokeStyle = "#0f2028"; g.lineWidth = 1.5; g.stroke(); }
}
const key = (q) => q.xy ? xyKey(q) : q.t.map((s) => `<span><i style="background:${s.c}"></i>${s.n}</span>`).join("") + (q.rms ? `<span><i class="rms"></i>rms</span>` : "");
const info = (q) => key(q) + (q.note ? `<em>${q.note}</em>` : "");
const scrubber = (cv, set) => { let down = false; const s = (e) => { const r = cv.getBoundingClientRect(), L = cv.pad || 54; set(clamp((e.clientX - r.left - L) / (r.width - L - 10), 0, .9999) * 2 * TAU); }; cv.onpointerdown = (e) => { down = true; cv.setPointerCapture(e.pointerId); s(e); }; cv.onpointermove = (e) => down && s(e); cv.onpointerup = cv.onpointercancel = () => down = false; };
/* One scene with numbered parts, a mechanism drawing and two graphs. The house page and the commercial page are both one of these. */
function explorer(o) {
  const el = (i) => $(o.pre + i), stage = el("stage"), svg = stage.querySelector("svg"), pinEls = [...svg.querySelectorAll(".pin")], labEls = [...svg.querySelectorAll(".lab")], E = { svg, stage };
  let T = .9, playing = !calm.matches, cur = o.parts[0], C = o.calc(), QV, QI, FC = null, cam = [...o.areas.all], from = cam, to = cam, k = 1, last = 0;
  function setCam() {
    if (!stage.clientWidth) return; const r = stage.clientWidth / stage.clientHeight; let w = cam[2]; const need = cam[2] * (.92 - .26 * clamp((cam[2] - 330) / 670, 0, 1)) * r; if (need > w) w = need;
    const h = w / r, s = w / stage.clientWidth; svg.setAttribute("viewBox", `${(cam[0] - w / 2).toFixed(1)} ${(cam[1] - h / 2).toFixed(1)} ${w.toFixed(1)} ${h.toFixed(1)}`);
    for (const p of [...pinEls, ...labEls]) p.setAttribute("transform", `translate(${p.dataset.x} ${p.dataset.y}) scale(${s})`);
    stage.classList.toggle("far", s > 1.45);
  }
  const go = (v) => { from = [...cam]; to = v; k = calm.matches ? .999 : 0; if (calm.matches) { cam = [...v]; setCam(); } }, mech = () => { el("mech").innerHTML = cur.m(T, C); if (FC) FC.frame(T, playing); };
  function refresh() {
    C = o.calc(cur); QV = (cur.g1 || cur.v)(C); QI = cur.g1 ? cur.g2 ? cur.g2(C) : null : cur.i(C); el("scs").classList.toggle("one", !QI);
    el("nums").innerHTML = cur.nums(C).map(([a, b]) => `<div><dt>${a}</dt><dd>${b}</dd></div>`).join("");
    el("vk").innerHTML = info(QV); el("ik").innerHTML = QI ? info(QI) : ""; el("vt").textContent = cur.g1 ? QV.title : "Voltage (" + QV.unit + ")"; if (QI) el("it").textContent = cur.g1 ? QI.title : (QI.title || "Current") + " (" + QI.unit + ")";
    if (cur.ctl) syncCtl(el("ctl"), cur); if (FC) FC.build();
    o.refresh(C, svg); mech();
  }
  function pick(id, move = true) {
    cur = o.parts.find((p) => p.id === id); const i = o.parts.indexOf(cur);
    el("name").textContent = cur.name; el("sum").textContent = cur.sum; el("how").innerHTML = cur.how.map((h) => `<li>${cur.eq ? F(h) : h}</li>`).join("");
    el("more").innerHTML = cur.more ? `<a class="go" href="#${cur.more[0]}">${cur.more[1]}</a>` : "";
    if (cur.ctl) { buildCtl(el("ctl"), cur, E.refresh); FC = figCard(el("fig"), cur, i + 1, E.refresh); } if (el("deep")) el("deep").innerHTML = cur.eq ? mathHtml(cur) : deepHtml(o.deep, cur.id, C);
    el("count").textContent = `Part ${i + 1} of ${o.parts.length}`; el("prev").disabled = !i; el("next").disabled = i === o.parts.length - 1;
    if (o.pic) el("pic").innerHTML = o.pic(id); pinEls.forEach((p) => p.classList.toggle("sel", p.dataset.id === id));
    el("list").querySelectorAll("button").forEach((b) => { const on = b.dataset.id === id; b.setAttribute("aria-current", on); if (on) { const l = el("list"); l.scrollTo({ left: b.offsetLeft - l.clientWidth / 2 + b.clientWidth / 2, behavior: calm.matches ? "auto" : "smooth" }); } });
    if (move) go([...o.pins[id], cur.zoom]); refresh();
  }
  const tick = (dt) => o.tick(T, dt, C, svg), play = () => { el("play").textContent = playing ? "Pause" : "Play"; svg.classList.toggle("still", !playing); };
  E.frame = (now) => {
    const dt = Math.min(.05, (now - last) / 1000 || 0); last = now;
    if (playing) { T += dt * TAU / 5; tick(dt); mech(); }
    if (k < 1) { k = Math.min(1, k + dt / .9); const e = k < .5 ? 4 * k * k * k : 1 - ((-2 * k + 2) ** 3) / 2; cam = from.map((v, i) => i === 2 ? v * (to[2] / v) ** e : v + (to[i] - v) * e); setCam(); }
    paint(el("vc"), QV, T); if (QI) paint(el("ic"), QI, T);
  };
  el("list").innerHTML = o.parts.map((p, i) => `<button data-id="${p.id}"><i>${i + 1}</i>${p.name}</button>`).join("");
  $(o.view).addEventListener("click", (e) => { const b = e.target.closest("[data-id]"), a = e.target.closest("[data-area]"); if (b) { pick(b.dataset.id); if (b.closest(".path")) stage.scrollIntoView({ block: "start", behavior: calm.matches ? "auto" : "smooth" }); } if (a) go(o.areas[a.dataset.area]); });
  svg.addEventListener("keydown", (e) => { const p = e.target.closest(".pin"); if (p && (e.key === "Enter" || e.key === " ")) { e.preventDefault(); pick(p.dataset.id); } });
  const step = (n) => { const p = o.parts[o.parts.indexOf(cur) + n]; if (p) pick(p.id); };
  el("prev").onclick = () => step(-1); el("next").onclick = () => step(1); el("whole").onclick = () => go(o.areas.all); el("play").onclick = () => { playing = !playing; play(); };
  for (const c of ["vc", "ic"]) scrubber(el(c), (t) => { const q = c === "vc" ? QV : QI; if (!q) return; if (q.xy && !q.live) { if (!q.set) return; const u = t / (2 * TAU), x = q.x; q.set(x.log ? x.min * (x.max / x.min) ** u : x.min + (x.max - x.min) * u); refresh(); } else { T = t; playing = false; play(); tick(0); mech(); } });
  const ro = new ResizeObserver(setCam); ro.observe(stage);
  E.has = (id) => o.parts.some((p) => p.id === id); E.pick = pick; E.refresh = refresh; E.cur = () => cur; E.start = () => { play(); pick(o.parts[0].id, false); if (innerWidth < 640) { cam = [...o.areas[o.phone]]; to = cam; } setCam(); tick(0); };
  return E;
}

/* ---- page 1: the whole path to a house ---- */
const home = explorer({ pre: "", view: "v-system", parts: PARTS, pins: PINS, calc: () => calc(), deep: DEEP.house, pic: partPic, phone: "plant",
  areas: { all: [500, 332, 1000], plant: [162, 176, 345], corr: [470, 167, 325], sub: [785, 190, 400], hood: [464, 444, 592], sea: [92, 552, 250] },
  refresh(C, svg) {
    const c = svg.classList; for (const l in LOADS) { c.toggle("on-" + l, S.loads[l] && S.fuse); $("ld-" + l).setAttribute("aria-pressed", S.loads[l]); }
    c.toggle("dead", !S.fuse); c.toggle("ug", S.svc === "ug"); c.toggle("oh", S.svc === "oh"); c.toggle("idle", !C.w);
    $("oh").setAttribute("aria-pressed", S.svc === "oh"); $("ug").setAttribute("aria-pressed", S.svc === "ug");
    $("fuse").textContent = S.fuse ? "Blow the fuse" : "Replace the fuse"; $("fuse").classList.toggle("hot", !S.fuse);
    $("kvo").textContent = S.kv + " kV"; const L = HV.link(S.kv), dc = S.via === "dc"; $("kvs").textContent = dc ? `DC link, 2 wires: ${amps(L.i)} each, ${fmt(L.pct, 1)}% lost with both stations. The AC line would lose ${fmt(C.lossPct, 1)}%.` : `AC line, 3 wires: ${amps(C.iT)} each, ${fmt(C.lossPct, 1)}% lost as heat`; c.toggle("viadc", dc); $("viaac").setAttribute("aria-pressed", !dc); $("viadc").setAttribute("aria-pressed", dc);
    $("use").textContent = S.fuse ? `House is using ${fmt(C.w / 1e3, 2)} kW` : "House is dark: the fuse has blown";
    bars("path", [["gen", "Generator", 20e3, C.iG, "500 MW"], dc ? ["dcl", "DC link", L.v * 1e3, L.i, "500 MW, each wire"] : ["tower", "Transmission", S.kv * 1e3, C.iT, "500 MW"], ["line", "Street line", 12470, C.iF, "one 5 MW feeder"], [S.svc === "oh" ? "drop" : "pad", "To the house", dn() * 240, C.i1, "L1"], ["outlet", "Outlet", dn() * 120, S.loads.kettle && S.fuse ? 12.5 : 0, "kettle"]], 765e3);
  },
  tick(T, dt, C, svg) { kwh += C.w / 1e3 * dt / 60; svg.getElementById("rotor").setAttribute("transform", `rotate(${(T * 180 / PI + 90).toFixed(1)})`); if (S.loads.ac && S.fuse) svg.querySelector(".fan").setAttribute("transform", `rotate(${(T * 200) % 360})`); } });
$("pics").innerHTML = frontPics(0); $("pics2").innerHTML = frontPics(1);
/* voltage at each stage, one bar per stage on a log scale */
function bars(id, st, top) { const hi = Math.log10(top), lo = 1.2; $(id).innerHTML = st.map(([i, n, v, a, nt]) => `<button data-id="${i}"><b>${n}</b><span class="bar"><i style="width:${v ? ((Math.log10(v) - lo) / (hi - lo) * 100).toFixed(1) : 0}%"></i></span><span class="big">${v >= 1e3 ? fmt(v / 1e3, v === 12470 ? 2 : 0) + " kV" : v + " V"}</span><span class="cur">${amps(a)}<small>${nt}</small></span></button>`).join(""); }
for (const l in LOADS) $("ld-" + l).onclick = () => { S.loads[l] = !S.loads[l]; home.refresh(); };
$("oh").onclick = () => { S.svc = "oh"; home.refresh(); }; $("ug").onclick = () => { S.svc = "ug"; home.refresh(); };
$("fuse").onclick = () => { S.fuse = !S.fuse; home.pick("cut"); };
for (const v of ["ac", "dc"]) $("via" + v).onclick = () => { S.via = v; home.pick(v === "dc" ? "dcl" : "tower"); };
const KV = [69, 138, 230, 345, 500, 765]; $("kv").oninput = (e) => { S.kv = KV[+e.target.value]; if (!["tower", "conv", "dcl", "sea"].includes(home.cur().id)) home.pick(S.via === "dc" ? "dcl" : "tower"); else home.refresh(); };

/* ---- page 3: the commercial customer ---- */
const shop = explorer({ pre: "c-", view: "v-commercial", parts: CPARTS, pins: CPINS, calc: () => ccalc(), deep: DEEP.shop, phone: "elec",
  areas: { all: [500, 330, 1000], yard: [760, 400, 420], elec: [480, 330, 330], room: [330, 300, 330], roof: [450, 160, 300], yard2: [330, 470, 360] },
  refresh(C, svg) {
    for (const l in CL) { svg.classList.toggle("on-" + l, Q.on[l]); $("cl-" + l).setAttribute("aria-pressed", Q.on[l]); }
    svg.classList.toggle("idle", !C.s); $("c-use").textContent = `${fmt(C.p)} kW, ${amps(C.is)} per phase at 480 V, power factor ${fmt(C.pf, 2)}`;
    $("c-loadbar").style.width = Math.min(100, C.load) + "%"; $("c-loadt").textContent = `${fmt(C.s)} of 500 kVA (${fmt(C.load)}%)`;
    bars("c-path", [["prim", "Primary", 12470, C.ip, "per phase"], ["lv", "Pad-mount output", 480, C.is, "per phase"], ["light", "Lighting", 277, C.i.light, "per phase"], ["dry", "Dry-type output", 208, C.io, "per phase"], ["panel", "Office outlet", 120, Q.on.office ? 131.5 : 0, "all outlets, per phase"]], 12470);
  },
  tick(T, dt, C, svg) { if (Q.on.hvac) svg.querySelectorAll(".fan").forEach((f) => f.setAttribute("transform", `rotate(${(T * 200) % 360})`)); } });
for (const l in CL) $("cl-" + l).onclick = () => { Q.on[l] = !Q.on[l]; if (l === "caps" && shop.cur().id !== "caps") shop.pick("caps"); else shop.refresh(); };

/* ---- page 2: transformer connections ---- */
const UC = ["#f58bb8", "#6fe39b", "#e39a5f"], PC = { A: CA, B: CB, C: CC, a: CA, b: CB, c: CC };
const bench = (() => {
  const st = $("bstage"), svg = st.querySelector("svg"), labs = [...svg.querySelectorAll(".blab")]; let c = CONN[2], s = solveConn(c), T = .9, playing = !calm.matches, last = 0, QV, QI;
  const vname = (x) => (c.bars && c.bars[x]) || x;
  /* winding diagram: each coil lies along its own voltage, so matching colours are parallel */
  function coil(a, b, col, tap) { const L = Math.hypot(b[0] - a[0], b[1] - a[1]), ux = (b[0] - a[0]) / L, uy = (b[1] - a[1]) / L, n = 5, m = Math.min(L * .62, 74), h = m / n, s0 = (L - m) / 2, at = (d, o) => `${(a[0] + ux * d - uy * o).toFixed(1)} ${(a[1] + uy * d + ux * o).toFixed(1)}`; let d = `M${at(0, 0)}L${at(s0, 0)}`; for (let i = 0; i < n; i++) d += `C${at(s0 + i * h, -h * .95)} ${at(s0 + (i + 1) * h, -h * .95)} ${at(s0 + (i + 1) * h, 0)}`; return ln(d + `L${at(L, 0)}`, col, 3.4); }
  function diagram(V, units, i0, i1, scale, ox, oy, star, title) {
    const pt = (n) => [ox + V[n][0] * scale, oy - V[n][1] * scale], used = [...new Set(units.flatMap((u) => [u[i0], u[i1], ...(i0 === 2 && u[4] ? [u[4]] : [])]))]; let r = tx(ox, 20, title, mid + ' class="b"');
    const ph = used.filter((x) => !"Nn".includes(x)), cc = ph.reduce((q, n) => [q[0] + pt(n)[0] / ph.length, q[1] + pt(n)[1] / ph.length], [0, 0]);
    if (i0 === 2 && s.ph.length > 2 && units.length === 2) { const e = [["a", "b"], ["b", "c"], ["c", "a"]].find(([p, q]) => !units.some((u) => (u[2] === p && u[3] === q) || (u[2] === q && u[3] === p))); if (e) { const [p, q] = e.map(pt); r += ln(`M${p}L${q}`, "#ffffff88", 2, 'stroke-dasharray="6 5"'); } }
    units.forEach((u, i) => r += coil(pt(u[i1]), pt(u[i0]), UC[i]));
    used.forEach((n) => { const p = pt(n), g = i0 === 2 ? c.gnd === n : n === "N" && !c.float, neutral = "Nn".includes(n), dx = p[0] - cc[0], dy = p[1] - cc[1], d = Math.hypot(dx, dy) || 1, k = 20;
      if (g) r += ln(`M${p}v16m-9 0h18m-15 5h12m-9 5h6`, CN, 2); r += ci(p[0], p[1], 5, PC[n] || "#fff"); const tap = i0 === 2 && neutral && units.some((u) => u[4]), lone = Math.hypot(dx, dy) < 1, lx = tap ? p[0] - 14 : neutral ? p[0] - 13 : g ? p[0] - 20 : p[0] + (lone ? 1 : dx / d) * k, ly = tap ? p[1] + 22 : neutral || g || lone ? p[1] + 5 : p[1] + dy / d * k + 5; r += tx(lx, ly, i0 === 2 ? vname(n) : n === "N" ? (c.float ? "star" : "N") : n, (neutral ? end : mid) + ' class="b"'); });
    return r;
  }
  function draw() {
    const pmax = 62 / 7200, sR = Math.max(...s.ph.map((x) => cAbs(cSub(s.V[x], s.ph.length > 2 ? cMul(s.ph.reduce((q, y) => cAdd(q, s.V[y]), [0, 0]), 1 / 3) : [0, 0])))), sc = 62 / sR, ctr = s.ph.length > 2 ? cMul(s.ph.reduce((q, y) => cAdd(q, s.V[y]), [0, 0]), 1 / 3) : [0, 0];
    const p = { ...PRI }; $("cdiag").innerHTML = diagram(p, c.units, 0, 1, pmax, 92, 122, 0, "Primary, 12.47 kV") + diagram(s.V, c.units, 2, 3, sc, 272 - ctr[0] * sc, 122 + ctr[1] * sc, 0, "").replace(/<text[^>]*><\/text>/, "") + tx(272, 20, "Secondary", mid + ' class="b"') + ln("M182 34V206", DIM, 1);
  }
  function pick(id) {
    c = CONN.find((x) => x.id === id); s = solveConn(c); const i = CONN.indexOf(c);
    svg.querySelectorAll(".jset").forEach((g) => g.classList.toggle("on", g.dataset.c === id)); svg.classList.toggle("no3", c.units.length < 3); svg.classList.toggle("no2", c.units.length < 2);
    svg.querySelectorAll(".gnd").forEach((g) => g.classList.toggle("on", g.classList.contains("g-" + c.gnd)));
    document.querySelectorAll("#clist button").forEach((b) => { const on = b.dataset.conn === id, l = $("clist"); b.setAttribute("aria-current", on); if (on) l.scrollTo({ left: b.offsetLeft - l.clientWidth / 2 + b.clientWidth / 2, behavior: calm.matches ? "auto" : "smooth" }); });
    $("cname").textContent = c.name; $("ctag").textContent = c.tag; $("csum").textContent = c.sum; $("cdeep").innerHTML = deepHtml(DEEP.conn, c.id, s); $("cwhy").innerHTML = c.why.map((h) => `<li>${h}</li>`).join("");
    const r0 = (v) => fmt(v) + " V", nx = c.gnd ? "to ground" : "to ground", lg = s.lg.map(([p, v]) => [vname(p), v]);
    const L = [["Phase to phase", s.ph.length > 2 ? r0(s.ll[0][1]) : r0(s.ll[0][1]) + " (L1 to L2)"], [c.gnd ? "To ground" : "To ground, no fault", c.gnd ? lg.every((q) => Math.abs(q[1] - lg[0][1]) < 1) ? r0(lg[0][1]) + " each" : lg.map((q) => q[0] + " " + r0(q[1])).join(", ") : "floats, about " + r0(lg[0][1])], ["Phase shift", s.shift === null ? "none" : Math.abs(s.shift) < .1 ? "none" : Math.abs(Math.round(s.shift)) + "° " + (s.shift < 0 ? "behind" : "ahead")], ["From " + (c.units.length === 1 ? "one 25 kVA can" : (c.units.length === 2 ? "two" : "three") + " 25 kVA cans"), fmt(c.cap, c.cap % 1 ? 1 : 0) + " kVA"]];
    $("cnums").innerHTML = L.map(([a, b]) => `<div><dt>${a}</dt><dd>${b}</dd></div>`).join("");
    const w = (z) => { const m = cAbs(z) * R2, a = Math.atan2(z[1], z[0]); return (t) => m * sin(t + a); };
    const pu = ["A", "B", "C"].filter((x) => c.units.some((u) => u[0] === x || u[1] === x)); QV = { t: pu.map((x) => ({ c: PC[x], n: "Phase " + x, f: (t) => w(PRI[x])(t) / 1e3 })), max: 11.5, unit: "kV" };
    const top = Math.max(...s.lg.map((q) => q[1])); QI = { t: s.ph.map((x) => ({ c: PC[x], n: `${s.ph.length < 3 ? "" : "Phase "}${vname(x)}: ${fmt(cAbs(s.V[x]))} V`, f: w(s.V[x]) })), max: top * 1.6, unit: "V", note: c.gnd ? "each output terminal to ground" : "each output terminal to ground, with no fault: only stray capacitance holds it there" };
    $("bvk").innerHTML = info(QV); $("bik").innerHTML = info(QI); draw();
  }
  const setCam = () => { if (!st.clientWidth) return; const r = st.clientWidth / st.clientHeight; let w = r < 1 ? 770 : 900, h = w / r; if (h < 650) { h = 650; w = h * r; } svg.setAttribute("viewBox", `${500 - w / 2} ${318 - h / 2} ${w} ${h}`); const k = w / st.clientWidth; labs.forEach((l) => l.setAttribute("transform", `translate(${l.dataset.x} ${l.dataset.y}) scale(${k})`)); svg.classList.toggle("tiny", k > 1.5); };
  $("clist").innerHTML = CONN.map((x) => `<button data-conn="${x.id}">${x.name}</button>`).join("");
  $("v-connections").addEventListener("click", (e) => { const b = e.target.closest("[data-conn]"); if (b) { pick(b.dataset.conn); if (!b.closest("#clist")) st.scrollIntoView({ block: "start", behavior: calm.matches ? "auto" : "smooth" }); } });
  const play = () => { $("bplay").textContent = playing ? "Pause" : "Play"; svg.classList.toggle("still", !playing); }; $("bplay").onclick = () => { playing = !playing; play(); };
  for (const x of ["bvc", "bic"]) scrubber($(x), (t) => { T = t; playing = false; play(); });
  const ro = new ResizeObserver(setCam); ro.observe(st);
  return { start() { play(); pick("dy"); setCam(); }, frame(now) { const dt = Math.min(.05, (now - last) / 1000 || 0); last = now; if (playing) T += dt * TAU / 5; scope($("bvc"), QV, T); scope($("bic"), QI, T); } };
})();

/* ---- page 4: the switchboard ---- */
const board = (() => {
  const st = $("sstage"), svg = st.querySelector("svg"), labs = [...svg.querySelectorAll(".blab")]; let b = mkBoard(), T = .9, playing = true, last = 0, sig = "", hist = [], hn = 0; b.log = []; say(b, "Normal: each utility feeds its own bus, both ties open");
  const COL = { u1: CA, u2: CC, gen: CB }, SN = { u1: "Utility 1", u2: "Utility 2", gen: "Generator" };
  function oneline() {
    const r = trace(b), k = b.br, col = (x) => r.src[x].length ? COL[r.src[x][0]] : "#5b7580", on = { u1: b.u1, u2: b.u2, gen: b.gen === "run" }; let h = "";
    const L = (d, c, w = 4, flow) => ln(d, c, w) + (flow ? `<path class="olf" d="${d}"/>` : ""), sw = (id, x, y, horiz, name, amp) => { const c = k[id]; return `<g class="ob" data-br="${id}" role="button" tabindex="0" aria-label="${BN[id]}, ${c ? "closed" : "open"}"><rect x="${x - 23}" y="${y - 23}" width="46" height="46" fill="transparent"/><rect x="${x - 14}" y="${y - 14}" width="28" height="28" rx="4" fill="${c ? "#e5484d" : "#1f8a5b"}" stroke="#f3f0e6" stroke-width="2"/>` + (horiz ? c ? ln(`M${x - 9} ${y}H${x + 9}`, "#fff", 3) : ln(`M${x - 9} ${y}L${x + 7} ${y - 8}`, "#fff", 3) : c ? ln(`M${x} ${y - 9}V${y + 9}`, "#fff", 3) : ln(`M${x} ${y + 9}L${x - 8} ${y - 7}`, "#fff", 3)) + `</g>` + (horiz ? tx(x, y + 36, name, mid + ' class="b"') : tx(x + 22, y - 1, name, 'class="b"') + (amp ? tx(x + 22, y + 15, amp, 'class="s"') : "")); };
    const srcBox = (id, x, sub) => re(x - 76, 14, 152, 52, on[id] ? "#24505c" : "#24363d", `rx="8" stroke="${on[id] ? COL[id] : "#5b7580"}" stroke-width="2"`) + tx(x, 36, SN[id], mid + ' class="b"') + tx(x, 54, sub, mid + ' class="s"');
    const gs = { off: "standby, stopped", start: `starting, ${Math.ceil(b.gt)} s`, run: "running, 60 Hz" }[b.gen];
    h += srcBox("u1", 150, b.u1 ? "1,000 kVA, live" : "lost") + srcBox("gen", 500, gs) + srcBox("u2", 850, b.u2 ? "1,000 kVA, live" : "lost");
    h += re(20, 92, 960, 222, "#173a35", 'rx="10" stroke="#3f9a72" stroke-width="2"') + tx(500, 278, "UL 891 switchboard", mid + ' fill="#8fe0b8" class="b"') + tx(500, 296, "1,600 A bus, 480Y/277 V", mid + ' class="s"');
    const X = { u1: 150, gen: 500, u2: 850 }, main = { u1: "m1", gen: "g", u2: "m2" }, bus = { u1: "A", gen: "G", u2: "B" };
    for (const s in X) { const x = X[s], c = on[s] ? COL[s] : "#5b7580", f = r.load[s] > 0; h += L(`M${x} 66V126`, c, 4, f) + L(`M${x} 154V200`, col(bus[s]), 4, f); }
    h += L("M50 200H330", col("A"), 8) + L("M430 200H570", col("G"), 8) + L("M670 200H950", col("B"), 8) + L("M330 200H366M394 200H430", "#5b7580", 4) + (k.t1 ? L("M330 200H430", col("A"), 4) : L("M330 200H366", col("A"), 4) + L("M394 200H430", col("G"), 4)) + (k.t2 ? L("M570 200H670", col("B"), 4) : L("M570 200H606", col("G"), 4) + L("M634 200H670", col("B"), 4));
    h += tx(56, 190, "Bus A", 'class="b"') + tx(944, 190, "Bus B", end + ' class="b"') + tx(500, 222, "Generator bus", mid + ' class="s"');
    h += sw("m1", 150, 140, 0, "Main 1", "1,600 A") + sw("g", 500, 140, 0, "Gen", "1,000 A") + sw("m2", 850, 140, 0, "Main 2", "1,600 A") + sw("t1", 380, 200, 1, "Tie 1") + sw("t2", 620, 200, 1, "Tie 2");
    h += `<g opacity=".95">${re(236, 122, 96, 34, "#12262d", 'rx="6" stroke="#8fe0b8"')}${tx(284, 144, "Metering", mid)}${re(690, 122, 96, 34, "#12262d", 'rx="6" stroke="#8fe0b8"')}${tx(738, 144, "Surge prot.", mid)}</g>` + ln("M284 156V196M738 156V196", "#8fe0b8", 1.5);
    const FX = { f1: 76, f2: 172, f3: 268, f4: 716, f5: 812 }; for (const f in FD) { const x = FX[f], d = FD[f], live = k[f] && r.live[d.bus], c = live ? col(d.bus) : "#5b7580"; h += L(`M${x} 200V250`, r.live[d.bus] ? col(d.bus) : "#5b7580", 3, live) + L(`M${x} 278V340`, c, 3, live) + sw(f, x, 264, 0, "", "") + tx(x + 20, 262, BN[f].replace("eeder ", ""), 'class="b"') + tx(x + 20, 278, d.br + " A", 'class="s"'); h += re(x - 46, 340, 92, 66, live ? "#24505c" : "#24363d", `rx="7" stroke="${c}" stroke-width="2"`) + d.n.split(" ").reduce((o, q) => { const e = o[o.length - 1]; if (e && (e + " " + q).length < 13) o[o.length - 1] = e + " " + q; else o.push(q); return o; }, []).map((q, i, a) => tx(x, 358 + i * 15 + (a.length < 2 ? 7 : 0), q, mid + ' style="font-size:13px"')).join("") + tx(x, 398, live ? d.a + " A" : "off", mid + ' class="b"'); }
    h += ln("M908 200V236", "#5b7580", 3) + re(894, 236, 28, 28, "#24363d", 'rx="4" stroke="#7f979c" stroke-dasharray="4 3"') + tx(908, 284, "Spare", mid + ' class="s"'); return h;
  }
  function refresh() {
    const r = trace(b), c = svg.classList, k = b.br; $("ol").innerHTML = oneline();
    for (const i in k) c.toggle("c-" + i, k[i]); for (const s of ["u1", "u2", "gen"]) { c.toggle("s-" + s, s === "gen" ? b.gen === "run" : b[s]); c.toggle("n-" + s, r.load[s] > 0); }
    for (const f in FD) c.toggle("n-" + f, k[f] && r.live[FD[f].bus]); for (const x of ["A", "G", "B"]) { const e = svg.querySelector(".bus" + x); e.style.stroke = r.src[x].length ? COL[r.src[x][0]] : "#3a4a50"; }
    $("s-log").innerHTML = b.log.map((q) => `<li${q.warn ? ' class="warn"' : ""}><i>${q.t.toFixed(0)} s</i>${q.s}</li>`).join("");
    $("s-u1").textContent = b.u1 ? "Lose utility 1" : "Restore utility 1"; $("s-u2").textContent = b.u2 ? "Lose utility 2" : "Restore utility 2"; $("s-u1").classList.toggle("hot", !b.u1); $("s-u2").classList.toggle("hot", !b.u2);
    $("s-auto").setAttribute("aria-pressed", b.auto); $("s-man").setAttribute("aria-pressed", !b.auto); $("s-gen").hidden = b.auto; $("s-gen").textContent = b.gen === "off" ? "Start generator" : "Stop generator";
    $("s-hint").textContent = b.auto ? "The controller works the breakers. Lose a utility and watch." : "You work the breakers. Click any one in the picture or the diagram.";
    const A = [["u1", XFA], ["gen", GENA], ["u2", XFA]]; $("s-load").innerHTML = A.map(([s, m]) => { const p = r.load[s] / m * 100; return `<div><span><b>${SN[s]}</b> ${fmt(r.load[s])} of ${fmt(m)} A</span><span class="lb"><i style="width:${Math.min(100, p)}%;background:${p > 100 ? "#fff" : COL[s]}"></i></span>${p > 100 ? `<strong>Overloaded: ${fmt(p)}%. Open a feeder.</strong>` : ""}</div>`; }).join("");
  }
  const touch = (id) => { if (!BN[id]) return; if (b.auto) { b.auto = false; say(b, "Switched to manual"); } tryBreaker(b, id); refresh(); };
  $("v-switchboard").addEventListener("click", (e) => { const g = e.target.closest("[data-br]"); if (g) touch(g.dataset.br); }); $("v-switchboard").addEventListener("keydown", (e) => { const g = e.target.closest("[data-br]"); if (g && (e.key === "Enter" || e.key === " ")) { e.preventDefault(); const id = g.dataset.br, inOl = !!g.closest("#ol"); touch(id); if (inOl) $("ol").querySelector(`[data-br="${id}"]`)?.focus(); } });
  for (const u of ["u1", "u2"]) $("s-" + u).onclick = () => { b[u] = !b[u]; say(b, SN[u] + (b[u] ? " restored" : " lost")); refresh(); };
  $("s-auto").onclick = () => { b.auto = true; b.goal = "manual"; b.shed = ["f1", "f2", "f3", "f4", "f5"].some((f) => !b.br[f]) && (SHED.forEach((f) => b.br[f] = false), b.br.f1 = b.br.f2 = b.br.f5 = true); say(b, "Automatic control on"); refresh(); }; $("s-man").onclick = () => { b.auto = false; say(b, "Switched to manual"); refresh(); };
  $("s-gen").onclick = () => { if (b.gen === "off") { b.gen = "start"; b.gt = 8; say(b, "Generator starting"); } else stopGen(b); refresh(); };
  $("s-reset").onclick = () => { b = mkBoard(); say(b, "Normal: each utility feeds its own bus, both ties open"); hist = []; refresh(); };
  const setCam = () => { if (!st.clientWidth) return; const q = st.clientWidth / st.clientHeight; let w = 1000, h = w / q; if (h < 610) { h = 610; w = h * q; } svg.setAttribute("viewBox", `${500 - w / 2} ${312 - h / 2} ${w} ${h}`); const s = w / st.clientWidth; labs.forEach((l) => l.setAttribute("transform", `translate(${l.dataset.x} ${l.dataset.y}) scale(${s})`)); svg.classList.toggle("tiny", s > 1.4); };
  const ro = new ResizeObserver(setCam); ro.observe(st);
  function strip() {                                              // voltage on each bus over the last 40 seconds
    const cv = $("s-strip"), W = cv.clientWidth, H = cv.clientHeight, d = Math.min(2, devicePixelRatio || 1); if (!W) return; if (cv.width !== Math.round(W * d)) { cv.width = Math.round(W * d); cv.height = Math.round(H * d); } const g = cv.getContext("2d"); g.setTransform(d, 0, 0, d, 0, 0); g.clearRect(0, 0, W, H); g.font = "13px Overpass,system-ui,sans-serif"; const L = 64, R = W - 10, X = (t) => R - (b.clock - t) / 40 * (R - L);
    ["A", "G", "B"].forEach((x, i) => { const y0 = 14 + i * 52 + 34; g.fillStyle = "#a9bcc0"; g.textAlign = "right"; g.fillText(x === "G" ? "Gen bus" : "Bus " + x, L - 6, y0 - 12); g.strokeStyle = "#ffffff1f"; g.beginPath(); g.moveTo(L, y0); g.lineTo(R, y0); g.stroke(); hist.forEach((h, j) => { const n = hist[j + 1]?.t ?? b.clock, s = h[x], a = Math.max(L, X(h.t)), e = X(n); if (e < L) return; if (s) { g.fillStyle = COL[s]; g.fillRect(a, y0 - 30, Math.max(1, e - a), 30); } }); });
    g.fillStyle = "#a9bcc0"; g.textAlign = "left"; g.fillText("40 s ago", L, H - 6); g.textAlign = "right"; g.fillText("now", R, H - 6);
  }
  return { start() { setCam(); refresh(); }, frame(now) {
    const dt = Math.min(.05, (now - last) / 1000 || 0); last = now; T += dt * TAU / 5; stepBoard(b, dt); const r = trace(b), q = JSON.stringify([b.br, b.u1, b.u2, b.gen, Math.ceil(b.gt), b.log.length, b.log[0], b.auto]); if (q !== sig) { sig = q; refresh(); }
    const h = { t: b.clock, A: r.src.A[0], G: r.src.G[0], B: r.src.B[0] }, p = hist[hist.length - 1]; if (!p || p.A !== h.A || p.G !== h.G || p.B !== h.B) hist.push(h); while (hist.length > 2 && hist[1].t < b.clock - 42) hist.shift();
    if (r.live.B && b.br.f4 && !calm.matches) svg.querySelectorAll(".fan").forEach((f) => f.setAttribute("transform", `rotate(${(T * 200) % 360})`)); strip();
    const gen = b.gen === "run", drift = b.clock * .35; scope($("s-wave"), { max: 440, unit: "V", t: [{ c: COL.u1, n: "", f: (t) => (b.u1 ? 1 : 0) * 277.1 * R2 * sin(t) }, { c: COL.u2, n: "", dash: 1, f: (t) => (b.u2 ? 1 : 0) * 277.1 * R2 * sin(t) }, { c: COL.gen, n: "", f: (t) => (gen ? 1 : 0) * 277.1 * R2 * sin(t + drift) }] }, T);
  } };
})();

$("sdeep").innerHTML = deepHtml(DEEP.board, "bus");
/* pages 5 to 7: magnetics. A link can name a part too: #highfreq-skin */
const magPage = (pre, view, parts, pins, areas) => { for (const p of parts) p.s = Object.fromEntries(p.ctl.map((c) => [c.k, c.v])); return explorer({ pre, view: "v-" + view, parts, pins, areas, phone: "near", calc: (p) => (p || parts[0]).s, refresh() {}, tick(T, dt, C, svg) { const f = svg.querySelectorAll(".fan"), n = svg.querySelectorAll(".needle"); f.forEach((e) => e.setAttribute("transform", `rotate(${(T * 200) % 360})`)); n.forEach((e) => e.setAttribute("transform", `rotate(${(sin(T) * 34).toFixed(1)})`)); } }); };
const mag1 = magPage("m-", "magnetics", MP1, MPINS[0], { all: [500, 330, 1000], near: [500, 340, 560] }), mag2 = magPage("d-", "design", MP2, MPINS[1], { all: [500, 330, 1000], near: [500, 340, 560] }), mag3 = magPage("h-", "highfreq", MP3, MPINS[2], { all: [500, 330, 1000], near: [500, 340, 560] });
/* page 8 (Electrical machines) is MACHINES, from emlive.js. Its links name a chapter: #machines-induction */
/* pages */
const VIEWS = { system: home, yard: yardPage(), hvdc: hvPage(), connections: bench, commercial: shop, switchboard: board, magnetics: mag1, design: mag2, highfreq: mag3, machines: MACHINES }, begun = {}; let view = null;
function show(first) {
  const [h, sub] = location.hash.slice(1).split("-"), id = VIEWS[h] ? h : "system", jump = () => { const v = VIEWS[id]; if (v.route) return v.route(sub) && first !== true && scrollTo(0, 0); if (sub && v.pick && v.has(sub)) { v.pick(sub); v.stage.scrollIntoView({ block: "start" }); return true; } }; if (id === view) return void jump(); view = id;
  for (const v in VIEWS) $("v-" + v).hidden = v !== id; document.querySelectorAll("#pages a").forEach((a) => a.getAttribute("href") === "#" + id ? a.setAttribute("aria-current", "page") : a.removeAttribute("aria-current")); { const b = document.querySelector("#pages [aria-current]"), l = b.parentNode; l.scrollLeft = b.offsetLeft - l.clientWidth / 2 + b.clientWidth / 2; }
  if (!begun[id]) { begun[id] = 1; VIEWS[id].start(); } if (first !== true) scrollTo(0, 0); jump();
}
addEventListener("hashchange", show); show(true);
const loop = (now) => { VIEWS[view].frame(now); requestAnimationFrame(loop); }; requestAnimationFrame(loop);
