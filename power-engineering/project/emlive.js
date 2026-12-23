// Page 8 behavior: simulators, charts, practice, quizzes, exam and saved progress. Runs inside its own scope, see build.mjs.
const root = document.getElementById("v-machines"), $ = (q, el = root) => el.querySelector(q), $$ = (q, el = root) => [...el.querySelectorAll(q)];
const mx = (t) => t.replace(/\[\[([^\[\]|]*)\|([^\[\]]*)\]\]/g, '<span class="fr"><span>$1</span><span>$2</span></span>')
  .replace(/_(\{[^}]+\}|\d|Fe|[A-ZΔ]%?|[a-zμ]+\d?(?:,[a-z])?%?)/g, (_, a) => `<sub>${a.replace(/[{}]/g, "")}</sub>`)
  .replace(/\^(\{[^}]+\}|−?\d+|[a-z])/g, (_, a) => `<sup>${a.replace(/[{}]/g, "")}</sup>`);
const pick = (a, b, s) => +(a + Math.floor(Math.random() * (Math.round((b - a) / s) + 1)) * s).toFixed(6);
const shuffle = (a) => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const low = (t) => t.replace(/^[A-Z](?=[a-z])/, (c) => c.toLowerCase());
const by = Object.fromEntries(COURSE.map((c) => [c.id, c]));

/* ---------- saved progress ---------- */
const KEY = "em-course-v1", DAY = 864e5, WAIT = [10 / 1440, 1, 3, 7, 21, 60];
let prog = { goals: {}, calcs: {}, quiz: {}, exams: [] }, remote = null, saveTimer = 0;
const merge = (a, b) => ({ goals: { ...a.goals, ...b.goals }, calcs: { ...a.calcs, ...b.calcs }, quiz: Object.fromEntries([...new Set([...Object.keys(a.quiz || {}), ...Object.keys(b.quiz || {})])].map((k) => [k, !(a.quiz || {})[k] ? b.quiz[k] : !(b.quiz || {})[k] ? a.quiz[k] : a.quiz[k].t > b.quiz[k].t ? a.quiz[k] : b.quiz[k]])), exams: [...new Map([...(a.exams || []), ...(b.exams || [])].map((e) => [e.t, e])).values()].sort((x, y) => x.t - y.t).slice(-20) });
try { const raw = JSON.parse(localStorage.getItem(KEY) || "null"); if (raw) prog = merge(prog, raw); } catch {}
function save() {
  try { localStorage.setItem(KEY, JSON.stringify(prog)); } catch {}
  clearTimeout(saveTimer); if (remote) saveTimer = setTimeout(() => remote.set(JSON.parse(JSON.stringify(prog))).catch(() => note("Saved in this browser only. The account copy didn't update.")), 700);
  nav();
}
const note = (t) => { $("#em-sync").textContent = t; };
(async () => {
  try {
    if (!window.claude?.use) return;
    const [db, user] = await Promise.all([claude.use("db"), claude.use("user")]); if (!db || !user) return note("Progress is saved in this browser.");
    const ref = db.doc("data/users/" + (await user.id()) + "/course"), snap = await ref.get();
    if (snap.metadata?.fromCache && !snap.exists) return note("Progress is saved in this browser.");
    if (snap.exists) prog = merge(prog, snap.data()); remote = ref; save(); note("Progress is saved to your account."); if (begun && ["start", "review"].includes(at)) show();
  } catch { note("Progress is saved in this browser."); }
})();
const score = (c) => { const g = c.goals.filter((_, i) => prog.goals[c.id + "." + i]).length, k = c.calcs.filter((_, i) => prog.calcs[c.id + "." + i]).length, q = c.quiz.filter((_, i) => (prog.quiz[c.id + "." + i]?.box || 0) > 0).length; return { g, k, q, pct: Math.round((g + k + q) / (c.goals.length + c.calcs.length + c.quiz.length) * 100) }; };
const due = () => Object.entries(prog.quiz).filter(([k, v]) => v.due <= Date.now() && by[k.split(".")[0]]).sort((a, b) => a[1].due - b[1].due).map(([k]) => k);
function mark(id, right) { const q = prog.quiz[id] || { box: 0 }, box = right ? Math.min(5, q.box + 1) : 0; prog.quiz[id] = { box, t: Date.now(), due: Date.now() + WAIT[box] * DAY }; save(); }

/* ---------- charts ---------- */
function chart(el, c) {
  const W = Math.max(280, el.clientWidth), H = Math.round(Math.min(330, Math.max(230, W * .5))), m = { l: 46, r: 14, t: 16, b: 40 };
  const [x0, x1] = c.x, [y0, y1] = c.y, X = (v) => m.l + (v - x0) / (x1 - x0) * (W - m.l - m.r), Y = (v) => H - m.b - (v - y0) / (y1 - y0) * (H - m.t - m.b), cl = (v) => Math.max(y0 - (y1 - y0), Math.min(y1 + (y1 - y0), v));
  const ticks = (a, b, n = 5) => { const raw = (b - a) / n, p = 10 ** Math.floor(Math.log10(raw)), s = [1, 2, 2.5, 5, 10].map((k) => k * p).find((k) => k >= raw); const o = []; for (let v = Math.ceil(a / s - 1e-9) * s; v <= b + 1e-9; v += s) o.push(+v.toPrecision(10)); return o; };
  let o = `<defs><clipPath id="em-cc"><rect x="${m.l}" y="${m.t}" width="${W - m.l - m.r}" height="${H - m.t - m.b}"/></clipPath></defs>`;
  for (const z of c.zones || []) o += `<rect class="zone ${z.c || ""}" x="${X(Math.max(x0, z.a))}" y="${m.t}" width="${Math.max(0, X(Math.min(x1, z.b)) - X(Math.max(x0, z.a)))}" height="${H - m.t - m.b}"/><text class="zt" x="${(X(Math.max(x0, z.a)) + X(Math.min(x1, z.b))) / 2}" y="${m.t + 15}" text-anchor="middle">${z.t}</text>`;
  for (const v of c.yt || ticks(y0, y1, 4)) o += `<path class="${Math.abs(v) < 1e-9 ? "ax" : "gr"}" d="M${m.l} ${Y(v)}H${W - m.r}"/><text x="${m.l - 7}" y="${Y(v) + 4}" text-anchor="end">${v.toLocaleString("en-US").replace("-", "−")}</text>`;
  for (const v of c.xt || ticks(x0, x1, W < 420 ? 4 : 6)) o += `<path class="gr" d="M${X(v)} ${H - m.b}v4"/><text x="${X(v)}" y="${H - m.b + 17}" text-anchor="middle">${v.toLocaleString("en-US").replace("-", "−")}</text>`;
  o += `<path class="ax" d="M${m.l} ${m.t}V${H - m.b}H${W - m.r}"/><g clip-path="url(#em-cc)">`;
  for (const s of c.series) { let d = ""; s.pts.forEach(([x, y], i) => { d += (i ? "L" : "M") + X(x).toFixed(1) + " " + Y(cl(y)).toFixed(1); }); o += `<path class="ln ${s.c}" d="${d}"/>`; }
  for (const v of c.vlines || []) o += `<path class="vl" d="M${X(v)} ${m.t}V${H - m.b}"/>`; for (const v of c.hlines || []) o += `<path class="vl" d="M${m.l} ${Y(v)}H${W - m.r}"/>`;
  o += "</g>"; if (c.pt && isFinite(c.pt[1])) o += `<circle class="pt" cx="${X(Math.max(x0, Math.min(x1, c.pt[0])))}" cy="${Y(Math.max(y0, Math.min(y1, c.pt[1])))}" r="6"/>`;
  o += `<text class="em-lab" x="${W - m.r}" y="${H - 5}" text-anchor="end">${c.xl}</text><text class="em-lab" x="${m.l + 6}" y="${m.t + 3}">${c.yl}</text>`;
  el.firstElementChild.innerHTML = o; el.firstElementChild.setAttribute("viewBox", `0 0 ${W} ${H}`); el.firstElementChild.setAttribute("height", H);
  const keys = c.series.filter((s) => s.n).map((s) => `<span class="k ${s.c}">${s.n}</span>`).join(""), box = el.lastElementChild; if (box.innerHTML !== keys) box.innerHTML = keys;
}
function phasors(el, s, o) {
  const W = Math.max(280, el.clientWidth), H = Math.round(Math.min(330, Math.max(230, W * .5))), V = M.sg.V, k = Math.min((W - 80) / 17000, (H - 40) / 11500), ox = 40, oy = H * .62, d = o.d;
  const p = (x, y) => [ox + x * k, oy - y * k], A = p(V, 0), E = p(s.Ef * 1e3 * Math.cos(d), s.Ef * 1e3 * Math.sin(d)), Ia = [o.Iq * Math.cos(d) + o.Id * Math.sin(d), o.Iq * Math.sin(d) - o.Id * Math.cos(d)], I = p(Ia[0] * 11, Ia[1] * 11), O = [ox, oy];
  const ar = (a, b, c, t, dx = 8, dy = 0) => { const g = Math.atan2(b[1] - a[1], b[0] - a[0]), l = Math.hypot(b[0] - a[0], b[1] - a[1]); if (l < 3) return ""; return `<path class="ln ${c}" d="M${a}L${b}M${b[0] - 9 * Math.cos(g - .4)} ${b[1] - 9 * Math.sin(g - .4)}L${b}L${b[0] - 9 * Math.cos(g + .4)} ${b[1] - 9 * Math.sin(g + .4)}"/><text class="em-lab" x="${Math.min(W - 60, b[0] + dx)}" y="${Math.max(14, b[1] + dy)}">${t}</text>`; };
  el.firstElementChild.setAttribute("viewBox", `0 0 ${W} ${H}`); el.firstElementChild.setAttribute("height", H);
  el.firstElementChild.innerHTML = o.slip ? `<text class="em-lab" x="${W / 2}" y="${H / 2}" text-anchor="middle">Slipping poles: no steady phasor diagram</text>` : `<path class="gr" d="M${ox} ${oy}H${W - 10}"/>` + ar(A, E, "c2", "", 0) + ar(O, A, "c0", "V₁", 2, 20) + ar(O, E, "c3", 'E<tspan dy="4" font-size="10">f</tspan>', 6, -4) + ar(O, I, "c1", "Iₐ", 6, 14);
  el.lastElementChild.innerHTML = `<span class="k c0">Terminal voltage</span><span class="k c3">Field EMF</span><span class="k c1">Armature current (11 V per A)</span><span class="k c2">${s.salient ? "Reactance drops" : "Drop across X<sub>s</sub>"}</span>`;
}
const span = (a, b, n, f) => Array.from({ length: n + 1 }, (_, i) => { const x = a + (b - a) * i / n; return [x, f(x)]; });

/* ---------- simulators ---------- */
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a)), D = RAD;
const slotsIM = M.slotPhases(2, 2), cIM = M.fieldAxis(2, 2, 5, 0) * 2, slotsSG = M.slotPhases(4, 1), cSG = M.fieldAxis(4, 1, 10, 0);
const cur3 = (wt, a = 1) => [Math.sin(wt) * a, Math.sin(wt - TAU / 3) * a, Math.sin(wt + TAU / 3) * a];
const n0 = (x, d = 0) => (isFinite(x) ? x.toFixed(d).replace("-", "−") : "—");
const R = (k, l, a, b, s, u, f = (v) => v) => ({ k, l, a, b, s, u, f }), B = (k, l, on, off) => ({ k, l, on, off, bool: 1 });
const sims = {
  device: { init: { i1: 1.2, i2: 60, deg: 40, round: false, free: false, travel: 0, vel: 0, settled: false },
    ctl: [R("i1", "Stator current i_1", 0, 2, .1, "A"), R("i2", "Rotor current i_2", 0, 100, 5, "mA"), R("deg", "Rotor angle θ", -180, 180, 1, "°"), B("round", "Rotor shape", "Round", "Salient"), B("free", "Shaft", "Released", "Held")],
    tq(s, th) { const q = M.deviceTorque(s.i1, s.i2 / 1000, th); if (s.round) q.rel = 0; q.total = q.syn + q.rel; return q; },
    get(s) { return this.tq(s, s.deg * D); },
    set(s, k) { if (k === "deg") { s.free = false; s.travel = 0; s.vel = 0; s.settled = false; } if (k === "free") { s.travel = 0; s.vel = .05; s.settled = false; } if (k === "round" || k === "i1" || k === "i2") { s.settled = false; if (s.free) s.vel += .3; } },
    step(s, o, dt) { if (!s.free) return; let a = s.deg * D; for (let i = 0; i < 6; i++) { const T = this.tq(s, a).total; s.vel += (T * 420 - s.vel * 2.6) * dt / 6; a += s.vel * dt / 6; } s.travel += Math.abs(a / D - s.deg) * 1; a = wrap(a); s.deg = a / D; const T = Math.abs(this.tq(s, a).total); s.settled = Math.abs(s.vel) < .02 && T < .0015; },
    bench: (s, o) => [{ i1: s.i1, i2: s.i2, th: s.deg * D, round: s.round }, .5 + o.total / .4, (s.deg + 180) / 360, [s.i1 / 2, s.i2 / 100, 0]],
    read: (s, o) => [["Torque", n0(o.total * 1000), "mN⋅m"], ["Synchronous part", n0(o.syn * 1000), "mN⋅m"], ["Reluctance part", n0(o.rel * 1000), "mN⋅m"], ["Angle", n0(s.deg), "°"]],
    chart(s, o) { const f = (k) => span(-180, 180, 120, (d) => this.tq(s, d * D)[k] * 1000), mxm = Math.max(20, ...f("total").map((p) => Math.abs(p[1]))) * 1.1; return { x: [-180, 180], xt: [-180, -90, 0, 90, 180], y: [-mxm, mxm], xl: "rotor angle θ (°)", yl: "torque (mN⋅m)", series: [{ c: "c1 thin", n: "Synchronous", pts: f("syn") }, { c: "c2 thin", n: "Reluctance", pts: f("rel") }, { c: "c0", n: "Total", pts: f("total") }], pt: [s.deg, o.total * 1000] }; } },
  xfmr: { init: { load: 75, pf: .8, lead: false, view: "eta", t: 0 }, views: { eta: "Efficiency", reg: "Regulation" },
    ctl: [R("load", "Load", 0, 150, 1, "%"), R("pf", "Load power factor", .2, 1, .01, "", (v) => v.toFixed(2)), B("lead", "Load type", "Leading (capacitive)", "Lagging (inductive)")],
    get: (s) => M.transformer(s.load / 100, s.pf, s.lead), step(s, o, dt) { s.t += dt; },
    bench: (s, o) => [{ t: s.t, load: s.load / 100 }, (o.V2 - 200) / 60, Math.max(0, (o.eta * 100 - 90) / 10), [s.load / 100, 0, 0]],
    read: (s, o) => [["Secondary voltage", n0(o.V2, 1), "V"], ["Regulation", n0(o.reg, 2), "%"], ["Efficiency", s.load ? n0(o.eta * 100, 2) : "—", "%"], ["Winding loss", n0(o.Pw), "W"], ["Core loss", n0(o.PFe), "W"], ["Primary current", n0(o.I1, 1), "A"]],
    chart(s, o) { const f = (pf, lead, k) => span(2, 150, 74, (l) => { const t = M.transformer(l / 100, pf, lead); return k === "eta" ? t.eta * 100 : t.reg; });
      return s.view === "eta" ? { x: [0, 150], y: [95, 99.5], xl: "load (% of 150 kVA)", yl: "efficiency (%)", series: [{ c: "gh", n: "Unity power factor", pts: f(1, false, "eta") }, { c: "c0", n: "Your power factor", pts: f(s.pf, s.lead, "eta") }], vlines: [60.7], pt: [s.load, o.eta * 100] }
        : { x: [0, 150], y: [-3, 4], xl: "load (% of 150 kVA)", yl: "voltage drop (%)", series: [{ c: "gh", n: "Unity power factor", pts: f(1, false, "reg") }, { c: "c0", n: "Your power factor", pts: f(s.pf, s.lead, "reg") }], pt: [s.load, o.reg] }; } },
  srm: { init: { i: 7.4, on: -30, dwell: 30, th: 0 },
    ctl: [R("i", "Phase current", 0, 9, .1, "A", (v) => v.toFixed(1)), R("on", "Turn-on angle (0 = aligned)", -45, 30, 1, "°"), R("dwell", "Conduction angle", 5, 60, 1, "°")],
    get(s) { const a = M.srAverage(s.i, s.on, s.dwell); return { ...a, peak: .5 * s.i * s.i * M.srLa() / (30 * D), B: M.srB(s.i), T: M.srTorque(s.th / D, s.i, s.on, s.dwell) }; },
    step(s, o, dt) { s.th += dt * .3; },
    bench: (s, o) => [{ th: s.th, phase: [0, 1, 2].map((k) => M.srPhase(s.th / D, k, s.i, s.on, s.dwell)) }, .5 + o.T / 3, s.i / 9, [0, 1, 2].map((k) => M.srPhase(s.th / D, k, s.i, s.on, s.dwell).i / 9)],
    read: (s, o) => [["Average torque", n0(o.avg, 3), "N⋅m"], ["Torque ripple", n0(o.ripple, 2), "N⋅m"], ["Pole flux density", n0(o.B, 2) + (o.B > 1.7 ? " ⚠" : ""), "T"], ["Mode", Math.abs(o.avg) < .005 ? "No net torque" : o.avg > 0 ? "Motor" : "Generator", ""]],
    chart(s, o) { const x = ((s.th / D) % 90 + 90) % 90, h = Math.max(.6, o.peak * 1.35), f = (k) => span(0, 90, 360, (a) => M.srPhase(a + .06, k, s.i, s.on, s.dwell).T); return { x: [0, 90], xt: [0, 30, 60, 90], y: [-h, h], xl: "rotor angle (°)", yl: "torque (N⋅m)", series: [{ c: "gh wide", n: "Total", pts: span(0, 90, 360, (a) => M.srTorque(a + .06, s.i, s.on, s.dwell)) }, { c: "pa", n: "Phase A", pts: f(0) }, { c: "pb", n: "Phase B", pts: f(1) }, { c: "pc", n: "Phase C", pts: f(2) }], vlines: [x], hlines: [o.avg], pt: [x, o.T] }; } },
  dc: { init: { series: false, V: 220, field: 100, Rx: 0, T: 120, th: 0, rpm: 0 },
    ctl: [B("series", "Field connection", "Series", "Separate"), R("V", "Armature voltage", 40, 240, 1, "V"), R("field", "Field strength", 40, 100, 1, "%"), R("Rx", "Added armature resistance", 0, 1.5, .01, "Ω", (v) => v.toFixed(2)), R("T", "Load torque", 5, 250, 1, "N⋅m")],
    get: (s) => M.dcSolve(s.series ? "series" : "sep", s.V, s.field / 100, s.Rx, s.T),
    step(s, o, dt) { const t = Math.max(0, Math.min(6000, o.rpm)); s.rpm += (t - s.rpm) * Math.min(1, dt * 2.5); s.th += s.rpm / 60 * TAU * dt / 55; },
    bench: (s, o) => [{ Ia: o.Ia, flux: s.series ? Math.min(1, o.Ia / 111 * s.field / 100) : s.field / 100, th: s.th }, s.rpm / 3000, o.Ia / 250, [Math.min(1, o.Ia / 160), 0, 0]],
    read: (s, o) => [["Speed", o.rpm < 0 ? "Stalled" : n0(o.rpm), o.rpm < 0 ? "" : "rpm"], ["Armature current", n0(o.Ia), "A"], ["EMF", n0(o.E, 1), "V"], ["Shaft power", n0(Math.max(0, o.Pout) / 1000, 1), "kW"], ["Resistive loss", n0(o.heat / 1000, 2), "kW"], ["Current if stalled", n0(o.Istall), "A"]],
    chart(s, o) { const f = (q) => span(5, 250, 90, (T) => Math.min(9000, M.dcSolve(q.series ? "series" : "sep", q.V, q.field / 100, q.Rx, T).rpm)); return { x: [0, 250], y: [0, 3000], xl: "torque (N⋅m)", yl: "speed (rpm)", zones: s.series ? [{ a: 0, b: 45, t: "Overspeed", c: "bad" }] : [], series: [{ c: "gh", n: "Rated voltage and field", pts: f({ ...s, V: 220, field: 100, Rx: 0 }) }, { c: "c0", n: "Your settings", pts: f(s) }], vlines: [M.dcRated()], pt: [s.T, o.rpm] }; } },
  wind: { init: { p: 2, q: 2, y: 5, f: 50, wt: 0 },
    ctl: [R("p", "Pole pairs p", 1, 4, 1, ""), R("q", "Slots per pole per phase q_1", 1, 4, 1, ""), R("y", "Coil span", 1, 12, 1, "slots"), R("f", "Frequency", 10, 100, 5, "Hz")],
    set(s, k) { const t = 3 * s.q; if (k === "q") s.y = Math.max(2, Math.round(t * 5 / 6)); s.y = Math.min(t, Math.max(Math.ceil(t / 2), s.y)); },
    get(s) { const w = M.winding(s.q, s.p, s.y); return { ...w, kp5: M.winding(s.q, s.p, s.y, 5).kp, kp7: M.winding(s.q, s.p, s.y, 7).kp, k5: M.winding(s.q, s.p, s.y, 5).kw, k7: M.winding(s.q, s.p, s.y, 7).kw, ns: 60 * s.f / s.p }; },
    step(s, o, dt) { s.wt += dt * 1.6 * s.f / 50; },
    bench(s, o) { const m = M.mmf(s.q, s.p, s.y, s.wt), S = o.slots, h = 2 * s.q * o.kw; return [{ p: s.p, q: s.q, y: s.y, sl: m.top, cur: m.cur, axis: M.fieldAxis(s.q, s.p, s.y, s.wt), B: (a) => -m.F[Math.floor(((a / TAU) % 1 + 1) % 1 * S) % S] / h }, o.ns / 3600, o.kw, m.cur]; },
    read: (s, o) => [["Field speed", n0(o.ns), "rpm"], ["Stator slots", o.slots, ""], ["Distribution k_d1", n0(o.kd, 3), ""], ["Pitch k_p1", n0(o.kp, 3), ""], ["Winding factor k_w1", n0(o.kw, 3), ""], ["5th / 7th pitch", n0(o.kp5, 2) + " / " + n0(o.kp7, 2), ""]],
    chart(s, o) { const m = M.mmf(s.q, s.p, s.y, s.wt), n = 2 * o.tau, st = []; for (let i = 0; i < n; i++) { st.push([i / n * 360, -m.F[i]], [(i + 1) / n * 360, -m.F[i]]); } let a = 0, b = 0; for (let i = 0; i < n; i++) { const t = (i + .5) / n * TAU; a += -m.F[i] * Math.cos(t) * 2 / n; b += -m.F[i] * Math.sin(t) * 2 / n; } const h = 2.6 * s.q; return { x: [0, 360], xt: [0, 90, 180, 270, 360], y: [-h, h], xl: "position around one pole pair (electrical °)", yl: "MMF (coil ampere-turns)", series: [{ c: "c0", n: "Actual staircase field", pts: st }, { c: "c1 thin", n: "Fundamental wave", pts: span(0, 360, 90, (d) => a * Math.cos(d * D) + b * Math.sin(d * D)) }] }; } },
  im: { init: { T: 49, f: 50, v: 100, r2: 1, star: false, strobe: false, ax: 0, th: 0, n: 1450 },
    ctl: [R("T", "Load torque (negative drives the shaft)", -150, 150, 1, "N⋅m"), R("f", "Inverter frequency (V/f to 50 Hz)", 5, 75, 1, "Hz"), R("v", "Voltage", 50, 100, 1, "% of V/f"), R("r2", "Rotor circuit resistance", 1, 8, .1, "× R_2′", (v) => v.toFixed(1)), B("star", "Stator connection", "Wye", "Delta"), B("strobe", "View", "Strobe at field speed", "Normal")],
    opt: (s) => ({ f: s.f, v: Math.min(1, s.f / 50) * s.v / 100, r2: s.r2, star: s.star }),
    get(s) { const q = this.opt(s), b = M.imBreakdown(q), sl = M.imSlip(s.T, q), st = M.imAt(1, q), stall = sl === null, ns = 30 * s.f; const run = stall ? (s.T > 0 ? st : M.imAt(-.6, q)) : M.imAt(sl, q); return { ...run, s: stall ? (s.T > 0 ? 1 : -.6) : sl, stall, scr: b.scr, Tb: b.T, Tst: st.T, Ist: st.Iline, ns, n: stall ? (s.T > 0 ? 0 : ns * 1.6) : ns * (1 - sl) }; },
    step(s, o, dt) { s.n += (o.n - s.n) * Math.min(1, dt * 2); const k = TAU * .22 / 1500; s.ax += o.ns * k * dt; s.th += s.n * k * dt; },
    bench(s, o) { const sl = (o.ns - s.n) / o.ns, off = s.strobe ? s.ax : 0, lead = (Math.PI / 2 - Math.acos(Math.max(-1, Math.min(1, o.pf)))), a = s.ax - off; return [{ sl: slotsIM, cur: cur3(2 * (a + lead / 2) - cIM, Math.min(1, o.Iph / 14)), axis: a, th: s.th - off, bar: Math.max(-1, Math.min(1, Math.sign(sl) * (Math.abs(sl) / .05) ** .6 * .6)) }, s.n / 2400, .5 + s.T / 300, cur3(2 * a, Math.min(1, o.Iph / 14))]; },
    read: (s, o) => [["Speed", o.stall ? (s.T > 0 ? "Stalled" : "Runaway") : n0(o.n), o.stall ? "" : "rpm"], ["Slip", n0(o.s * 100, 1), "%"], ["Line current", n0(o.Iline, 1), "A"], ["Rotor winding loss", n0(o.P2w), "W"], ["Starting torque", n0(o.Tst, 1), "N⋅m"], ["Starting line current", n0(o.Ist), "A"]],
    chart(s, o) { const q = this.opt(s), f = (q) => span(0, 2400, 240, (n) => M.imAt(1 - n / (30 * q.f), q).T), ns = o.ns; return { x: [0, 2400], y: [-220, 160], xl: "speed (rpm)", yl: "torque (N⋅m)", zones: [{ a: 0, b: ns, t: "Motor", c: "" }, { a: ns, b: 2400, t: "Generator", c: "alt" }], series: [{ c: "gh", n: "Delta, 50 Hz, R<sub>2</sub>′ only", pts: f({ f: 50, v: 1, r2: 1 }) }, { c: "c0", n: "Your settings", pts: f(q) }], hlines: [s.T], pt: [s.n, o.stall ? M.imAt(1 - s.n / ns, q).T : s.T] }; } },
  sync: { init: { P: 5, Ef: 11.7, salient: false, view: "power", strobe: true, d: .3, w: 0, slip: false, everSlipped: false, ax: 0 }, views: { power: "Power angle", phasor: "Phasors", vcurve: "V-curve" },
    ctl: [R("P", "Prime mover power (negative loads the shaft)", -14, 16, .25, "MW", (v) => v.toFixed(2).replace("-", "−")), R("Ef", "Field EMF E_f (field current)", 1, 16, .1, "kV", (v) => v.toFixed(1)), B("salient", "Rotor", "Salient pole", "Round"), B("strobe", "View", "Strobe at grid speed", "Normal")],
    set(s, k) { if (k === "init") { s.slip = false; s.w = 0; s.d = M.sgDelta(s.Ef * 1e3, s.P * 1e6, s.salient) ?? 0; } },
    get(s) { const o = M.sgAt(s.Ef * 1e3, s.d, s.salient), m = M.sgMax(s.Ef * 1e3, s.salient); return { ...o, d: s.d, deg: s.d / D, Pmax: m.P, slip: s.slip }; },
    step(s, o, dt) {
      for (let i = 0; i < 6; i++) { const Pe = M.sgAt(s.Ef * 1e3, s.d, s.salient).P / 1e6; s.w += ((s.P - Pe) * 2.2 - s.w * 2.4) * dt / 6; s.w = Math.max(-9, Math.min(9, s.w)); s.d += s.w * dt / 6; }
      if (Math.abs(s.d) > Math.PI) { s.d -= Math.sign(s.d) * TAU; s.slip = s.everSlipped = true; s.since = 0; }
      if (s.slip) { s.since = (s.since || 0) + dt; if (s.since > 2.2 && Math.abs(s.w) < .25 && Math.abs(s.d) < 1.55) s.slip = false; } s.ax += dt * 1.1; },
    bench(s, o) { const a = s.strobe ? .9 : s.ax, th = a + s.d, g = th + Math.atan2(-o.Iq, -o.Id), am = Math.min(1, o.Ia / 700); return [{ sl: slotsSG, cur: cur3(g - cSG, am), axis: a, th, If: Math.min(1, s.Ef / 14), salient: s.salient }, .5 + o.P / 34e6, o.Ia / 1000, cur3(g - cSG, am)]; },
    read: (s, o) => s.slip ? [["Status", "Slipping poles", ""], ["Pull-out power", n0(o.Pmax / 1e6, 1), "MW"], ["Fix", "More field or less power", ""]] : [["Load angle δ", n0(o.deg, 1), "°"], ["Real power", n0(o.P / 1e6, 2), "MW"], ["Reactive power", n0(o.Q / 1e6, 2), "Mvar"], ["Power factor", o.Ia < 3 ? "—" : n0(o.pf, 3) + (o.pf > .9985 ? "" : o.Q > 0 ? " over" : " under"), ""], ["Armature current", n0(o.Ia), "A"], ["Pull-out power", n0(o.Pmax / 1e6, 1), "MW"]],
    chart(s, o, el) {
      if (s.view === "phasor") return phasors(el, s, o);
      if (s.view === "vcurve") { const f = (P) => { const r = []; for (let e = 1; e <= 16; e += .1) { const d = P ? M.sgDelta(e * 1e3, P * 1e6, s.salient) : 0; if (d !== null) r.push([e, M.sgAt(e * 1e3, d, s.salient).Ia]); } return r; }; return { x: [0, 16], y: [0, 900], xl: "field EMF (kV per phase)", yl: "armature current (A)", series: [{ c: "gh", n: "0, 4, 8 and 12 MW", pts: f(0) }, ...[4, 8, 12].map((P) => ({ c: "gh", pts: f(P) })), { c: "c0", n: "Your power", pts: f(s.P) }], pt: s.slip ? null : [s.Ef, o.Ia] }; }
      const f = (k) => span(-180, 180, 120, (d) => M.sgAt(s.Ef * 1e3, d * D, s.salient)[k] / 1e6); return { x: [-180, 180], xt: [-180, -90, 0, 90, 180], y: [-26, 26], xl: "load angle δ (°)", yl: "power (MW)", zones: [{ a: -180, b: 0, t: "Motor", c: "alt" }, { a: 0, b: 180, t: "Generator" }], series: [...(s.salient ? [{ c: "c1 thin", n: "Field term", pts: f("Psyn") }, { c: "c2 thin", n: "Reluctance term", pts: f("Prel") }] : []), { c: "c0", n: "Power to grid", pts: f("P") }], hlines: [s.P], pt: [s.d / D, o.P / 1e6] }; } },
  bldc: { init: { V: 42, T: 1, adv: 0, hand: false, view: "speed", th: 0, rpm: 0, step: 0, w: 0, handTravel: 0 }, views: { speed: "Speed–torque", ripple: "Torque shape" },
    ctl: [R("V", "DC bus voltage", 6, 48, .5, "V", (v) => v.toFixed(1)), R("T", "Load torque", 0, 4, .05, "N⋅m", (v) => v.toFixed(2)), R("adv", "Commutation shift", -60, 60, 5, "° el"), B("hand", "Commutation", "By hand", "Hall sensors")],
    set(s, k) { if (k === "hand") { s.handTravel = 0; s.w = 0; const e = ((2 * s.th + Math.PI) / D % 360 + 360) % 360; s.step = M.blStep(e); } },
    get(s) { const e = ((2 * s.th + Math.PI) / D % 360 + 360) % 360, st = s.hand ? s.step : M.blStep(e + s.adv), o = M.blSolve(s.V, s.T, s.adv), sh = M.blShape(s.adv); return { ...o, g: sh.avg, e, st, pair: M.blPair(e, st), hall: [0, 1, 2].map((k) => (((e - 120 * k) % 360 + 360) % 360 < 180 ? 1 : 0)) }; },
    step(s, o, dt) { if (s.hand) { for (let i = 0; i < 8; i++) { const e = (2 * s.th + Math.PI) / D; s.w += (M.blPair(e, s.step) * 90 - s.w * 11) * dt / 8; s.th += s.w * dt / 8; s.handTravel += s.w * dt / 8 / D; } } else { s.rpm += (Math.max(0, o.rpm) - s.rpm) * Math.min(1, dt * 2.5); s.th += s.rpm / 60 * TAU * dt / 100; } },
    bench(s, o) { const c = [0, 0, 0], [a, b] = M.STEPS[o.st], i = s.hand ? .8 : Math.min(1, .3 + o.Ia / 20); c[a] = i; c[b] = -i; return [{ th: s.th, cur: c, hall: o.hall }, s.hand ? 0 : s.rpm / 2400, s.hand ? .3 : o.Ia / 25, c]; },
    read: (s, o) => { const nm = M.STEPS[o.st].map((k) => "ABC"[k]).join(""); return s.hand ? [["Phases on", nm, ""], ["Hall code", o.hall.join(""), ""], ["Turned", n0(s.handTravel), "°"], ["Holding torque", n0(o.pair * 100), "% of peak"]] : [["Speed", o.rpm < 0 ? "Stalled" : n0(o.rpm), o.rpm < 0 ? "" : "rpm"], ["Current", n0(o.Ia, 1), "A"], ["Locked current", n0(o.Istall), "A"], ["Copper-only efficiency", o.rpm > 0 && s.T ? n0(o.eta * 100) : "—", "%"], ["Phases on", nm, ""], ["Torque per ampere", n0(o.k, 3), "N⋅m/A"]]; },
    chart(s, o) { if (s.view === "speed") { const f = (V, a) => span(0, 9, 30, (T) => M.blSolve(V, T, a).rpm); return { x: [0, 9], y: [0, 2400], xl: "torque (N⋅m)", yl: "speed (rpm)", series: [{ c: "gh", n: "42 V, correct timing", pts: f(42, 0) }, { c: "c0", n: "Your settings", pts: f(s.V, s.adv) }], pt: s.hand ? null : [s.T, Math.max(0, o.rpm)] }; }
      const f = (k) => span(0, 360, 360, (e) => { const st = M.blStep(e + s.adv), [a, b] = M.STEPS[st]; const v = (j) => (j === a ? 1 : j === b ? -1 : 0) * M.trap(e - 120 * j) / 2; return k < 3 ? v(k) : v(0) + v(1) + v(2); }); return s.hand ? { x: [0, 360], xt: [0, 90, 180, 270, 360], y: [-1.2, 1.2], xl: "rotor angle (electrical °)", yl: "torque, this step held", series: [{ c: "c0", n: "Torque with " + M.STEPS[s.step].map((k) => "ABC"[k]).join("") + " on", pts: span(0, 360, 180, (e) => M.blPair(e, s.step)) }], pt: [o.e, o.pair] } : { x: [0, 360], xt: [0, 60, 120, 180, 240, 300, 360], y: [-1.2, 1.2], xl: "rotor angle (electrical °)", yl: "torque per ampere (fraction of peak)", series: [{ c: "gh wide", n: "Total", pts: f(3) }, { c: "pa", n: "Phase A", pts: f(0) }, { c: "pb", n: "Phase B", pts: f(1) }, { c: "pc", n: "Phase C", pts: f(2) }], vlines: [o.e] }; } },
};
const legends = { device: "Red coils: stator. Amber coils: rotor. Violet and teal: where flux leaves and enters the rotor.", xfmr: "Fine-turned coil: 2400 V side. Heavy coil: 240 V side. The dashed band is core flux; its size doesn't change with load.", srm: "A lit coil is conducting. Violet and teal mark flux crossing the gap. The bare rotor just follows.", dc: "Red conductors carry armature current: dot toward you, cross away. Blue coils are the field, small red ones the interpoles.", wind: "Each color is one phase. The ring in the bore shows flux density, and the yellow rotor follows the field.", im: "Yellow beads: the stator field's axis. Yellow bar on the rotor: rotor position. The gap between their speeds is slip.", sync: "Yellow bead: grid voltage axis. Blue pointer: rotor. The angle between them is δ.", bldc: "Yellow blocks: Hall sensors that see a north pole. Two phases conduct at any time." };

/* ---------- views ---------- */
let S = {}, cur = null, bench = null, last = 0, active = null, lastChart = 0, close = false, paused = false, calcState = {}, exam = null;
let at = "start"; const route = () => at;
function nav() { const el = $("#em-nav"), n = due().length; el.innerHTML = [["start", "Overview"], ...COURSE.map((c, i) => [c.id, c.name, i + 1, score(c).pct]), ["review", "Review" + (n ? ` (${n} due)` : "")], ["exam", "Exam"]].map(([h, t, k, p]) => `<a href="#machines${h === "start" ? "" : "-" + h}"${h === at ? ' aria-current="page"' : ""}>${k ? `<i>${k}</i>` : ""}${t}${p ? `<small>${p}%</small>` : ""}</a>`).join(""); }
function center() { const l = $("#em-nav"), b = $("[aria-current]", l); if (b) l.scrollLeft = b.offsetLeft - l.clientWidth / 2 + b.clientWidth / 2; }
const benchSvg = (id) => `<svg class="bench" id="${id}" viewBox="0 0 760 520" role="img"></svg>`;

function start() {
  const next = COURSE.find((c) => score(c).pct < 100) || COURSE[7], tot = Math.round(COURSE.reduce((a, c) => a + score(c).pct, 0) / 8);
  $("#em-view").innerHTML = `<section class="hero"><div class="in two"><div><h1>Electrical machines, on the bench</h1><p>Eight chapters of Gieras's textbook as machines you can run. Load them, stall them, mis-time them, and learn why they respond as they do.</p><p><a class="btn" href="#machines-${next.id}">${tot ? "Continue with " + low(next.name) : "Start with energy conversion"}</a></p></div><figure>${benchSvg("em-b")}<figcaption>The 7.5 kW induction motor of chapter 6, slowed down about 100 times.</figcaption></figure></div></section>
  <section class="in"><h2>Eight chapters</h2><ol class="em-path">${COURSE.map((c, i) => { const q = score(c); return `<li><a href="#machines-${c.id}"><b>${i + 1}. ${c.name}</b><span>${c.title}</span><span class="em-bar"><i style="width:${q.pct}%"></i></span><small>${q.g} of 3 experiments, ${q.k} of 3 calculations, ${q.q} of 6 questions</small></a></li>`; }).join("")}</ol></section>
  <section class="band"><div class="in"><h2>How this makes you an expert</h2><div class="em-how"><div><h3>Predict, then run</h3><p>In each experiment, say what you expect before you move a control. Being wrong and seeing why is what builds judgment.</p></div><div><h3>Calculate until it's routine</h3><p>Practice problems follow the book's own, with new numbers every time. Work them on paper first, then compare steps.</p></div><div><h3>Come back on schedule</h3><p>Questions return after 1, 3, 7, 21 and 60 days. A miss returns in ten minutes. Clear the Review page before you start new material.</p></div><div><h3>Prove it</h3><p>The exam mixes all eight chapters with no hints. Score 85% twice, a week apart, then work the book's unsolved design problems.</p></div></div><p class="fine">This course teaches the book's core and doesn't replace it. Each lesson names the page to read. A steady pace is one chapter every one to two weeks.</p></div></section>`;
  cur = { kind: "im", home: true }; S.im = S.im || { ...sims.im.init }; bench = Bench.mount($("#em-b")); $("#em-b").setAttribute("aria-label", "Cutaway induction motor on a test bench, field and rotor turning");
}
function chapter(c, i) {
  const sim = sims[c.kind]; S[c.kind] = S[c.kind] || { ...sim.init }; const s = S[c.kind];
  $("#em-view").innerHTML = `<section class="top"><div class="in"><h1>${c.title}</h1><p class="idea">${c.idea}</p><div class="lab-grid"><figure class="em-stage">${benchSvg("em-b")}<div class="em-tools"><button id="em-zoom" aria-pressed="false">Close-up</button><button id="em-pause" aria-pressed="false">Pause</button><button id="em-reset">Reset</button></div><figcaption>${legends[c.kind]}</figcaption></figure><div class="side"><div id="em-ctl"></div><dl id="em-read"></dl></div></div></div></section>
  <section class="in split"><div><h2>Curve</h2>${sim.views ? `<div class="tabs" role="group" aria-label="Chart">${Object.entries(sim.views).map(([k, n]) => `<button data-view="${k}">${n}</button>`).join("")}</div>` : ""}<div id="em-chart" class="chart"><svg role="img" aria-label="Characteristic curve with the present operating point"></svg><div class="keys"></div></div></div><div><h2>Experiments</h2><div id="em-goals"></div></div></section>
  <section class="band"><div class="in"><h2>What to understand</h2><div class="lessons">${c.lessons.map(([h, t, e, p]) => `<article><h3>${h}</h3><p>${mx(t)}</p>${e ? `<p class="eq">${e.split(/ {3,}/).map((q) => `<span>${mx(q)}</span>`).join("")}</p>` : ""}<small>Book p. ${p}</small></article>`).join("")}</div></div></section>
  <section class="in"><h2>Calculate</h2><p>Answers within 2% count. Solve each on paper before you check.</p><div id="em-calcs"></div></section>
  <section class="band"><div class="in narrow"><h2>Check yourself</h2><div id="em-quiz"></div></div></section>
  <section class="in split"><div><h2>Notes on the book</h2><ul>${c.notes.map((n) => `<li>${mx(n)}</li>`).join("")}</ul></div><div><h2>Read next</h2><ul class="read">${c.read.map(([t, p]) => `<li><span>${t}</span><span>p. ${p}</span></li>`).join("")}</ul><h3>Also in this lesson</h3><ul class="read">${c.also.map(([h, t]) => `<li><a href="#${h}">${t}</a></li>`).join("")}</ul>${COURSE[i + 1] ? `<p><a class="btn" href="#machines-${COURSE[i + 1].id}">Next: ${low(COURSE[i + 1].name)}</a></p>` : '<p><a class="btn" href="#machines-exam">Take the exam</a></p>'}</div></section>`;
  cur = c; active = null; bench = Bench.mount($("#em-b")); controls(); goals(); c.calcs.forEach((_, k) => calc(c, k)); 
  quiz($("#em-quiz"), c.quiz.map((_, k) => c.id + "." + k));
  $("#em-b").setAttribute("aria-label", c.name + " bench. " + legends[c.kind]);
  const z = () => { $("#em-b").setAttribute("viewBox", close ? (c.kind === "xfmr" ? "150 40 430 330" : "150 70 380 380") : "0 0 760 520"); $("#em-zoom").setAttribute("aria-pressed", close); $("#em-zoom").textContent = close ? "Whole bench" : "Close-up"; };
  z(); $("#em-zoom").onclick = () => { close = !close; z(); };
  $("#em-pause").onclick = (e) => { paused = !paused; e.target.textContent = paused ? "Run" : "Pause"; e.target.setAttribute("aria-pressed", paused); }; $("#em-pause").textContent = paused ? "Run" : "Pause";
  $("#em-reset").onclick = () => { load(sim.init); active = null; goals(); };
  $$("[data-view]").forEach((b) => (b.onclick = () => { s.view = b.dataset.view; views(); lastChart = 0; }));
  views();
}
const views = () => $$("[data-view]").forEach((b) => b.setAttribute("aria-pressed", S[cur.kind].view === b.dataset.view));
function load(q) { const s = S[cur.kind], sim = sims[cur.kind]; Object.assign(s, sim.init, q); sim.set?.(s, "init"); if (cur.kind === "device") { s.travel = s.vel = 0; s.settled = false; } if (q.hand) sim.set(s, "hand"); controls(); views(); lastChart = 0; }
function controls() {
  const sim = sims[cur.kind], s = S[cur.kind], box = $("#em-ctl");
  box.innerHTML = sim.ctl.map((q) => q.bool ? `<div class="ct"><span id="em-l-${q.k}">${mx(q.l)}</span><div class="seg" role="group" aria-labelledby="em-l-${q.k}"><button data-k="${q.k}" data-v="0">${q.off}</button><button data-k="${q.k}" data-v="1">${q.on}</button></div></div>` : `<div class="ct"><label for="em-c-${q.k}">${mx(q.l)}</label><output id="em-o-${q.k}"></output><input type="range" id="em-c-${q.k}" data-k="${q.k}" min="${q.a}" max="${q.b}" step="${q.s}"></div>`).join("") + (cur.kind === "bldc" ? `<div class="ct hand"><button id="em-prev">Step back</button><button id="em-next">Step forward</button></div>` : "");
  const upd = (k) => { sim.set?.(s, k); paint(); lastChart = 0; };
  $$("input", box).forEach((e) => (e.oninput = () => { s[e.dataset.k] = +e.value; upd(e.dataset.k); }));
  $$(".seg button", box).forEach((e) => (e.onclick = () => { s[e.dataset.k] = e.dataset.v === "1"; upd(e.dataset.k); }));
  if (cur.kind === "bldc") { const go = (d) => { if (!s.hand) { s.hand = true; sim.set(s, "hand"); } s.step = (s.step + d + 6) % 6; paint(); lastChart = 0; }; $("#em-prev").onclick = () => go(-1); $("#em-next").onclick = () => go(1); }
  paint();
}
function paint() { const sim = sims[cur.kind], s = S[cur.kind]; for (const q of sim.ctl) if (q.bool) $$(`[data-k="${q.k}"]`).forEach((b) => b.setAttribute("aria-pressed", String((b.dataset.v === "1") === !!s[q.k]))); else { const e = $("#em-c-" + q.k); if (!e) continue; if (document.activeElement !== e || +e.value !== s[q.k]) e.value = s[q.k]; if (cur.kind === "wind" && q.k === "y") { e.max = 3 * s.q; e.min = Math.ceil(1.5 * s.q); e.value = s.y; } $("#em-o-" + q.k).innerHTML = `${typeof q.f(s[q.k]) === "number" ? String(Math.round(s[q.k] * 100) / 100).replace("-", "−") : q.f(s[q.k])}${/^[%°]/.test(q.u) ? "" : " "}${mx(q.u)}`; } }
function goals() {
  $("#em-goals").innerHTML = cur.goals.map((g, i) => { const done = prog.goals[cur.id + "." + i], on = active === i; return `<article class="goal${on ? " on" : ""}"><h3>${done ? '<span class="tick" aria-label="Done">✓</span> ' : ""}${g.t}</h3><p>${mx(g.ask)}</p>${on ? `<p class="live" role="status">${"Running. Use the controls beside the bench."}</p>` : `<button data-g="${i}">${done ? "Run it again" : "Set up the bench"}</button>`}${done && !on ? `<details${done === "new" ? " open" : ""}><summary>What it shows</summary><p>${mx(g.why)}</p></details>` : ""}</article>`; }).join("");
  $$("[data-g]").forEach((b) => (b.onclick = () => { active = +b.dataset.g; load(cur.goals[active].init); goals(); if (paused) $("#em-pause").click(); $(".top").scrollIntoView({ behavior: calm.matches ? "auto" : "smooth" }); }));
}
let held = 0;
function check(o, dt) { if (active === null) return; const g = cur.goals[active]; if (g.ok(S[cur.kind], o)) { held += dt; if (held > .7) { const k = cur.id + "." + active; prog.goals[k] = 1; const a = active; active = null; held = 0; save(); goals(); const el = $$(".goal")[a]; $("details", el).open = true; toast(`Done: ${g.t}. ${mx(g.why)}`); } } else held = 0; }
let tt = 0; function toast(h) { const t = $("#em-toast"); t.innerHTML = `<p>${h}</p><button>Close</button>`; t.hidden = false; $("button", t).onclick = () => (t.hidden = true); clearTimeout(tt); tt = setTimeout(() => (t.hidden = true), 16000); }

/* ---------- calculations ---------- */
const parse = (v) => { v = v.trim().replace(/[−–]/g, "-").replace(/\s/g, ""); if (/^-?\d{1,3}(,\d{3})+(\.\d+)?$/.test(v)) v = v.replace(/,/g, ""); return parseFloat(v.replace(",", ".")); };
const close2 = (v, p) => Math.abs(v - p.a) <= Math.abs(p.a) * (p.tol || .02) + 1e-9;
const make = (g) => { const p = g.gen(pick); return { q: p.q, a: p.a, u: p.u, s: p.s, ref: p.ref, tol: p.tol }; };
function calc(c, k) {
  const id = c.id + "." + k, st = (calcState[id] = calcState[id] || { p: make(c.calcs[k]), v: "", state: "" }), p = st.p;
  let el = $("#em-q-" + c.id + "-" + k); if (!el) { el = document.createElement("article"); el.className = "calc"; el.id = "em-q-" + c.id + "-" + k; $("#em-calcs").append(el); }
  el.innerHTML = `<h3>${prog.calcs[id] ? '<span class="tick" aria-label="Done">✓</span> ' : ""}${c.calcs[k].t}</h3><p>${mx(p.q)}</p><form><label for="em-a-${c.id}-${k}">Your answer</label><input id="em-a-${c.id}-${k}" inputmode="decimal" autocomplete="off"><span>${mx(p.u)}</span><button>Check</button><button type="button" class="sec" data-s>Show steps</button><button type="button" class="sec" data-n>New numbers</button></form><div role="status" class="res ${st.state}">${st.msg || ""}</div>${st.open ? `<ol class="steps">${p.s.map((x) => `<li>${mx(x)}</li>`).join("")}</ol><small>After ${mx(p.ref)}</small>` : ""}`;
  const inp = $("input", el); inp.value = st.v; inp.oninput = () => (st.v = inp.value);
  $("form", el).onsubmit = (e) => { e.preventDefault(); const v = parse(inp.value); if (isNaN(v)) { st.state = ""; st.msg = "Enter a number."; } else if (close2(v, p)) { st.state = "right"; st.msg = st.open ? "Right. Now try new numbers without the steps to earn the check mark." : "Right."; if (!st.open) { prog.calcs[id] = (prog.calcs[id] || 0) + 1; save(); } st.open = true; } else { st.state = "wrong"; const r = v / p.a; st.msg = r < 0 ? "Check the sign." : [1e3, 1e-3, 1e6, 1e-6].some((z) => Math.abs(r / z - 1) < .03) ? "The digits are right. Check the unit prefix." : Math.abs(r / 60 - 1) < .03 || Math.abs(r * 60 - 1) < .03 ? "You are off by 60: check rpm against rev/s." : Math.abs(r / Math.sqrt(3) - 1) < .02 || Math.abs(r * Math.sqrt(3) - 1) < .02 ? "You are off by √3: check line against phase values." : "Not yet. Check your method, or show the steps."; } calc(c, k); $("input", el).focus(); };
  $("[data-s]", el).onclick = () => { st.open = true; calc(c, k); }; $("[data-n]", el).onclick = () => { calcState[id] = null; calc(c, k); $("input", el).focus(); };
}

/* ---------- questions ---------- */
const Q = (id) => { const [c, k] = id.split("."); return by[c].quiz[k]; };
function quiz(el, ids, end) {
  let n = 0, right = 0;
  const ask = () => {
    if (n >= ids.length) { el.innerHTML = `<p class="em-big">${right} of ${ids.length} right</p><p>${right === ids.length ? "Clean sheet. These come back tomorrow, then at longer gaps." : "The ones you missed return on the Review page in ten minutes."}</p><button>${end ? "Back to review" : "Go again"}</button>`; $("button", el).onclick = () => { if (end) return end(); n = right = 0; ask(); }; return; }
    const id = ids[n], [q, opts, why] = Q(id), ord = shuffle(opts.map((_, i) => i));
    el.innerHTML = `<p class="cnt">Question ${n + 1} of ${ids.length}${end ? ", " + low(by[id.split(".")[0]].name) : ""}</p><h3 class="qq">${mx(q)}</h3><div class="em-opts">${ord.map((i) => `<button data-o="${i}">${mx(opts[i])}</button>`).join("")}</div><div role="status" class="why"></div>`;
    $$("[data-o]", el).forEach((b) => (b.onclick = () => { const ok = b.dataset.o === "0"; right += ok; mark(id, ok); $$("[data-o]", el).forEach((x) => { x.disabled = true; if (x.dataset.o === "0") x.classList.add("yes"); }); if (!ok) b.classList.add("no"); $(".why", el).innerHTML = `<p><b>${ok ? "Right." : "Not this one."}</b> ${mx(why)}</p><button>${n + 1 < ids.length ? "Next question" : "See result"}</button>`; $(".why button", el).onclick = () => { n++; ask(); }; $(".why button", el).focus({ preventScroll: true }); }));
  }; ask();
}
function review() {
  const d = due(), all = Object.values(prog.quiz), next = all.filter((q) => q.due > Date.now()).sort((a, b) => a.due - b.due)[0], h = next ? (next.due - Date.now()) / 36e5 : 0;
  $("#em-view").innerHTML = `<section class="in narrow em-page"><h1>Review</h1>${d.length ? `<p>${d.length} question${d.length > 1 ? "s are" : " is"} due. Answer from memory before you look at the options.</p><div id="em-quiz"></div>` : all.length ? `<p>Nothing is due. The next question returns in ${h < 1 ? Math.max(1, Math.round(h * 60)) + " minutes" : h < 36 ? Math.round(h) + " hours" : Math.round(h / 24) + " days"}.</p>` : `<p>Answer questions in any chapter and they come back here at growing intervals.</p><p><a class="btn" href="#machines-energy">Go to chapter 1</a></p>`}${all.length ? `<h2>How firmly each chapter sits</h2><div class="rows">${COURSE.map((c) => { const b = c.quiz.reduce((a, _, i) => a + (prog.quiz[c.id + "." + i]?.box || 0), 0) / (c.quiz.length * 5) * 100; return `<div><span>${c.name}</span><span class="em-bar"><i style="width:${b}%"></i></span><span>${Math.round(b)}%</span></div>`; }).join("")}</div><p class="fine">100% means every question has survived the 21-day gap.</p>` : ""}</section>`;
  if (d.length) quiz($("#em-quiz"), d.slice(0, 20), show);
}
function examView() {
  const v = $("#em-view"), past = prog.exams;
  if (!exam) { v.innerHTML = `<section class="in narrow em-page"><h1>Exam</h1><p>24 items: two questions and one calculation from each chapter, in mixed order. You see no feedback until you hand it in. Have paper and a calculator ready, and allow about an hour.</p><p><button class="btn" id="em-go">Start the exam</button></p>${past.length ? `<h2>Past results</h2><div class="rows">${[...past].reverse().map((e) => `<div><span>${new Date(e.t).toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" })}</span><span class="em-bar"><i style="width:${e.pct}%"></i></span><span>${+e.pct}%</span></div>`).join("")}</div>` : ""}</section>`;
    $("#em-go").onclick = () => { exam = { n: 0, items: shuffle(COURSE.flatMap((c) => [...shuffle(c.quiz.map((_, i) => i)).slice(0, 2).map((i) => ({ c: c.id, id: c.id + "." + i, ord: shuffle([0, 1, 2, 3]) })), { c: c.id, p: make(c.calcs[pick(0, 2, 1)]) }])), ans: Array(24).fill(null) }; examView(); }; return; }
  if (exam.done) { const r = exam.items.map((it, i) => (it.id ? exam.ans[i] === 0 : exam.ans[i] && close2(parse(exam.ans[i]), it.p))), ok = r.filter(Boolean).length, pct = Math.round(ok / 24 * 100);
    v.innerHTML = `<section class="in narrow em-page"><h1>${pct}%</h1><p>${ok} of 24 right. ${pct >= 85 ? "That is a strong pass. Repeat it in a week to show that it holds." : pct >= 60 ? "The base is there. Go back to the weakest chapters below." : "Work through the chapters below again, starting with their experiments."}</p><div class="rows">${COURSE.map((c) => { const k = exam.items.reduce((a, it, i) => a + (it.c === c.id && r[i] ? 1 : 0), 0); return `<div><a href="#machines-${c.id}">${c.name}</a><span class="em-bar"><i style="width:${k / 3 * 100}%"></i></span><span>${k} of 3</span></div>`; }).join("")}</div><h2>What you missed</h2>${ok === 24 ? "<p>Nothing.</p>" : exam.items.map((it, i) => r[i] ? "" : `<article class="miss"><p><b>${mx(it.id ? Q(it.id)[0] : it.p.q)}</b></p>${it.id ? `<p>${mx(Q(it.id)[1][0])}. ${mx(Q(it.id)[2])}</p>` : `<ol class="steps">${it.p.s.map((x) => `<li>${mx(x)}</li>`).join("")}</ol>`}</article>`).join("")}<p><button class="btn" id="em-again">Finish</button></p></section>`;
    $("#em-again").onclick = () => { exam = null; examView(); scrollTo(0, 0); }; return; }
  const i = exam.n, it = exam.items[i], left = exam.ans.filter((a) => a === null || a === "").length;
  v.innerHTML = `<section class="in narrow em-page"><p class="cnt">Item ${i + 1} of 24, ${low(by[it.c].name)}</p><h1 class="qq">${mx(it.id ? Q(it.id)[0] : it.p.q)}</h1>${it.id ? `<div class="em-opts">${it.ord.map((o) => `<button data-o="${o}" aria-pressed="${exam.ans[i] === o}">${mx(Q(it.id)[1][o])}</button>`).join("")}</div>` : `<p class="exin"><label for="em-ex">Your answer</label><input id="em-ex" inputmode="decimal" autocomplete="off"><span>${mx(it.p.u)}</span></p>`}<p class="exnav"><button class="sec" id="em-bk"${i ? "" : " disabled"}>Back</button>${i < 23 ? '<button id="em-fw">Next</button>' : ""}<button class="${i < 23 ? "sec" : ""}" id="em-hand">Hand in${left ? ` (${left} unanswered)` : ""}</button></p></section>`;
  $$("[data-o]").forEach((b) => (b.onclick = () => { exam.ans[i] = +b.dataset.o; if (i < 23) exam.n++; examView(); }));
  const ex = $("#em-ex"); if (ex) { ex.value = exam.ans[i] || ""; ex.oninput = () => (exam.ans[i] = ex.value); ex.onkeydown = (e) => { if (e.key === "Enter" && i < 23) { exam.n++; examView(); } }; ex.focus({ preventScroll: true }); }
  $("#em-bk").onclick = () => { exam.n--; examView(); }; if ($("#em-fw")) $("#em-fw").onclick = () => { exam.n++; examView(); };
  let sure = !left; $("#em-hand").onclick = (e) => { if (!sure) { sure = true; e.target.textContent = `Hand in with ${left} blank?`; return; } exam.done = true; const ok = exam.items.filter((it, j) => { const good = it.id ? exam.ans[j] === 0 : !!exam.ans[j] && close2(parse(exam.ans[j]), it.p); if (it.id && exam.ans[j] !== null) mark(it.id, good); return good; }).length; prog.exams.push({ t: Date.now(), pct: Math.round(ok / 24 * 100) }); save(); examView(); scrollTo(0, 0); };
}

/* ---------- loop ---------- */
let visible = true, io = null, seen = 0;
function frame(now) {
  if (!cur || !visible || now - seen < 30) return; seen = now;
  const dt = Math.min(.05, (now - (last || now)) / 1000); last = now; const sim = sims[cur.kind], s = S[cur.kind]; let o = sim.get(s);
  const spin = !["device", "sync"].includes(cur.kind) && !(cur.kind === "bldc" && s.hand);
  if (!paused && (!calm.matches || !spin)) sim.step(s, o, dt); else if (cur.kind === "im") s.n = o.n; else if (["dc", "bldc"].includes(cur.kind)) s.rpm = Math.max(0, Math.min(6000, o.rpm));
  o = sim.get(s); bench.draw(cur.kind, ...sim.bench(s, o)); if (cur.home) return;
  if (cur.kind === "device" && s.free) paint();
  if (now - lastChart > 110) { lastChart = now; const r = sim.read(s, o), h = r.map(([l, v, u]) => `<div><dt>${mx(l)}</dt><dd>${v}${/^[%°]$/.test(u) ? u : ` <small>${u}</small>`}</dd></div>`).join(""), el = $("#em-read"); if (el.innerHTML !== h) el.innerHTML = h; const c = sim.chart(s, o, $("#em-chart")); if (c) chart($("#em-chart"), c); }
  check(o, dt || .03);
}
function show() { cur = null; const h = route(); held = 0; io?.disconnect(); visible = true; $("#em-toast").hidden = true; if (by[h]) chapter(by[h], COURSE.indexOf(by[h])); else ({ start, review, exam: examView })[h](); nav(); center();
  if ($("#em-b")) { const v = new Set(); io = new IntersectionObserver((es) => { es.forEach((e) => (e.isIntersecting ? v.add(e.target) : v.delete(e.target))); visible = v.size > 0; if (visible) last = 0; }); io.observe($("#em-b")); if ($("#em-chart")) io.observe($("#em-chart")); } }
/* ---------- what the lesson's page switcher calls ---------- */
let begun = false;
const go = (h) => { at = by[h] || h === "review" || h === "exam" ? h : "start"; show(); };
const keep = window.claude?.hot, boot = (d) => { if (!d?.S) return; S = d.S; calcState = d.calcState || {}; exam = d.exam || null; if (begun) show(); };
keep?.snapshot?.(() => JSON.parse(JSON.stringify({ S, calcState, exam }))); keep?.ready ? keep.ready(boot) : boot(keep?.data);
return { M, COURSE, sims, start() { begun = true; if (innerWidth < 640) close = true; }, route(h) { const was = at; go(h || "start"); return was !== at; }, frame, stage: root, get prog() { return prog; }, get S() { return S; } };
