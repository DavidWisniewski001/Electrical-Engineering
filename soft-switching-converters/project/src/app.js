/* Page logic. Reads STR, the models (ch1 to ch8) and the board. */
/* wording that sits inside worked formulas: keyed by the English, {0} is a value */
const w = (en, x) => ((T.w && T.w[en]) || en).replace("{0}", x);
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const still = matchMedia("(prefers-reduced-motion: reduce)"), nightQ = matchMedia("(prefers-color-scheme: dark)");
const U = { V: [1, "V"], A: [1, "A"], us: [1e6, "µs"], ns: [1e9, "ns"], uH: [1e6, "µH"], mH: [1e3, "mH"], pct: [100, "%"], nF: [1e9, "nF"], pF: [1e12, "pF"], uF: [1e6, "µF"], W: [1, "W"], kHz: [1e-3, "kHz"], MHz: [1e-6, "MHz"], uJ: [1e6, "µJ"], Apus: [1e-6, "A/µs"], x: [1, ""] };
const digits = (x) => { const a = Math.abs(x); return a >= 1000 ? 0 : a >= 100 ? 0 : a >= 10 ? 1 : a >= 1 ? 2 : 3; };
const num = (x, u, d) => { if (Number.isNaN(x)) return UI.na; if (!Number.isFinite(x)) return UI.never; const y = x * U[u][0]; return (Math.abs(y) < 5e-4 ? "0" : y.toFixed(d ?? digits(y)).replace("-", "−")) + (U[u][1] ? (u === "pct" ? "%" : " " + U[u][1]) : ""); };

/* controls: [key, unit, min, max, step, book] in display units */
const both1 = (r) => ({ prim: 1, sec: 1, ...r });
const SPEC = [
  { fn: ch1, ctl: [["Vin", "V", 150, 400, 1, 210], ["K", "x", 1.5, 6, .1, 3], ["D", "pct", 10, 95, .1, 79.3], ["Io", "A", 2, 12, .1, 10], ["Lf", "uH", 30, 150, 1, 75]], fix: { fs: 1e5 },
    outs: [["Vo", "V"], ["vs", "V"], ["Dneed", "pct"], ["rip", "A"], ["ip", "A"], ["Vsw", "V"]], parts: [], ex: [], noLr: true, K: (i) => i.K,
    lanes: [["vAB", "V"], ["vr", "V", { avg: (m) => m.out.Vo + VD + VL }], ["iL", "A", { zero: true }]],
    badges: (m, s) => [[Math.abs(m.out.Vo - 54) < .6 && m.ccm, s.ok]] },
  { fn: ch2, ctl: [["A", "seg", "aopt", 1], ["B", "seg", "bopt", 1], ["zero", "seg", "zopt", "hold"], ["D", "pct", 30, 80, 1, 60]], fix: {},
    outs: [["n", "x", 0], ["ton", "pct"], ["onA", "pct"], ["onB", "pct"]], parts: [], ex: [], noLr: true, K: () => 1, gates: true,
    lanes: [["vAB", "x", { bare: true }], ["ip", "x", { bare: true }]] },
  { fn: ch3, ctl: [["Vin", "V", 210, 373, 1, 210], ["Io", "A", .5, 12, .1, 10], ["Lr", "uH", 5, 80, .5, 24], ["fs", "kHz", 50, 200, 1, 100]], fix: {},
    outs: [["swing", "V"], ["minLag", "A"], ["minLead", "A"], ["Dloss", "pct"], ["sum", "pct"], ["Vo", "V"], ["Phard", "W"]], parts: ["Lr"], ex: [], K: () => 3, size: { Lr: "Lr" },
    lanes: [["vAB", "V"], ["ip", "A"], ["vr", "V"]], badges: (m, s) => [[m.zvsLag, s.ok], [m.zvsLead, s.ok2], [m.holds, s.ok3]] },
  { fn: ch4, ctl: [["net", "seg", "netopt", true], ["Vin", "V", 430, 618, 1, 537], ["Io", "A", .5, 50, .5, 50], ["La", "uH", 300, 2500, 10, 910], ["Cr", "nF", .5, 4, .1, 1.5], ["td", "us", 1, 2.5, .01, 1.6]], fix: {},
    outs: [["Ia", "A"], ["swing", "V"], ["t01", "us"], ["t02", "us"], ["Dl", "pct"], ["Phard", "W"]], parts: ["Lr", "La", "Ca1", "Ca2", "Da1", "Da2"], ex: ["La", "Le", "Le2", "Lc"], K: () => 5.5, size: { La: "La", Cr: ["C2", "C4"] }, hide: (i) => i.net ? [] : ["La", "Ca1", "Ca2", "Da1", "Da2"],
    lanes: [["vC4", "V", { line: (m, i) => i.Vin }], ["ip", "A"], ["iLa", "A", { zero: true }]], badges: (m, s) => [[m.ok, s.ok]] },
  { fn: ch5, ctl: [["Vin", "V", 430, 645, 1, 537], ["Io", "A", 10, 100, 1, 100], ["Cb", "uF", .5, 10, .1, 2.2], ["Llk", "uH", 1, 20, .1, 5]], fix: {},
    outs: [["Vp", "V"], ["share", "pct"], ["t12", "us"], ["sum", "pct"], ["stress", "V"], ["minLead", "A"]], parts: ["Cb", "Ds2", "Ds4"], ex: [], noLr: true, K: () => 5.5, size: { Cb: "Cb" },
    lanes: [["vAB", "V"], ["ip", "A"], ["vCb", "V"]], badges: (m, s) => [[m.zcs, s.ok], [m.zvsLead, s.ok2], [m.out.share < .13, s.ok3]] },
  { fn: ch6, ctl: [["clamp", "seg", "clopt", false], ["Vin", "V", 243, 297, 1, 270], ["K", "x", 4, 10, .1, 6.5], ["Lr", "uH", 1, 10, .1, 4], ["Cdr", "nF", .5, 5, .1, 2]], fix: {},
    outs: [["peak", "V"], ["flat", "V"], ["Ires", "A"], ["f", "MHz"], ["E", "uJ"]], parts: ["Lr", "Dc1", "Dc2"], ex: ["Dc1", "Dc1b", "Dc2", "Dc2b"], K: (i) => i.K, size: { Lr: "Lr" }, hide: (i) => i.clamp ? [] : ["Dc1", "Dc2"],
    lanes: [["vD", "V", { line: (m) => m.out.flat, fixTop: (m) => m.out.ideal }], ["iLr", "A", { second: "ip", zero: true }]], badges: (m, s) => [[m.out.peak <= m.out.flat * 1.001, s.ok]] },
  { fn: ch7, ctl: [["ct", "seg", "ctopt", true], ["heavy", "seg", "hvopt", true], ["n", "x", 1, 16, 1, 6], ["Vin", "V", 243, 297, 1, 270], ["Cdr", "pF", 100, 1500, 10, 300]], fix: {},
    outs: [["I", "A"], ["tr", "us"], ["slope", "Apus"], ["stress", "V"], ["extra", "V"], ["k", "x", 3], ["kmin", "x", 3]], parts: ["Lr", "Dc1", "Dc2", "CT"], ex: ["Dc1", "Dc1b", "Dc2", "Dc2b"], K: () => 3.75, hide: (i) => i.ct ? [] : ["CT"],
    lanes: [["iD", "A", { zero: true }], ["iLr", "A", { second: "ip" }]], badges: (m, s) => [[m.done, s.ok], [m.meets, m.out.k ? s.ok2 : [s.noct, s.noct]]] },
  { fn: ch8, ctl: [["Vin", "V", 200, 300, 1, 200], ["Io", "A", 1, 12, .1, 10], ["Lf", "uH", 15, 60, .5, 28], ["Cb", "uF", .5, 6, .1, 1.5]], fix: {},
    outs: [["lo", "A"], ["hi", "A"], ["ripple", "A"], ["t45", "ns"], ["LfMax", "uH"], ["tc", "ns"], ["D", "pct"]], parts: ["Cb", "Lf2"], ex: [], doubler: true, noLr: true, K: () => 1.5, size: { Lf: ["Lf", "Lf2"], Cb: "Cb" },
    lanes: [["vAB", "V"], ["ip", "A"], ["L1", "A", { second: "L2", name: "L" }]], badges: (m, s) => [[m.neg, s.ok3], [m.zvsLag, s.ok], [m.commutes, s.ok2]] },
];
const bookOf = (sp) => Object.fromEntries(sp.ctl.map((c) => c[1] === "seg" ? [c[0], c[3]] : [c[0], c[5]]));
const toSI = (sp, raw) => ({ ...sp.fix, ...Object.fromEntries(sp.ctl.map((c) => [c[0], c[1] === "seg" ? raw[c[0]] : raw[c[0]] / U[c[1]][0]])) });

/* everything a reader has set, kept across chapters and across a new version of the page */
let S0 = { raw: SPEC.map(bookOf), pick: {}, ans: {} }, cur = 0, model, input, pos = 0, playing = false, shown = true, last = 0, dash = 0, prev = null, start = null, part = null;

/* ---- which copper carries how much ---- */
function flows(sp, s, inp) {
  const K = sp.K(inp), o = {}, iA = s.iLr ?? s.ip, iB = s.ip + (s.iLa || 0), iC = s.ip;
  const lead = s.lead, lag = s.lag;
  if (lead === 1) o.P0 = o.A1 = iA; else if (lead === 3) o.N0 = -iA, o.A3 = iA; else if (lead === "c") o.P0 = o.A1 = iA / 2, o.N0 = -iA / 2, o.A3 = iA / 2;
  if (lag === 4) o.B4 = o.N1 = iB; else if (lag === 2) o.B2 = iB, o.P1 = -iB; else if (lag === "c") o.B4 = o.N1 = iB / 2, o.B2 = iB / 2, o.P1 = -iB / 2;
  o.A = iA; o.Ca = iA; o.C = iC; o.B = iC;
  if (s.iLr !== undefined) { const d = iA - iC; if (d > 0) o.Dc1 = o.Dc1b = d; else o.Dc2 = o.Dc2b = -d; }
  if (s.iLa) o.La = o.Le = o.Le2 = -s.iLa;
  const sec = {};
  if (sp.doubler) { const is = K * s.ip; Object.assign(sec, { S1a: is, S1: s.L1, S2a: -is, S2: s.L2, K1: Math.max(s.L1 - is, 0), K2: Math.max(s.L2 + is, 0), Oa: s.L1, O2: s.L2, O: s.L1 + s.L2, R: s.L1 + s.L2 }); }
  else { const c = (x) => Math.min(Math.max(x, 0), s.iL); Object.assign(sec, { S1: c((s.iL + K * s.ip) / 2), S2: c((s.iL - K * s.ip) / 2), K: s.iL, O: s.iL, R: s.iL }); }
  return { o, sec };
}
function states(sp, s, seg, fl, eps) {
  const st = {}, iA = s.iLr ?? s.ip, iB = s.ip + (s.iLa || 0), set = (id, on, diode) => { st[id] = on ? "on" : diode ? "diode" : ""; };
  if (Math.abs(iA) > eps) { if (s.lead === 1) set("Q1", iA > 0, 1); if (s.lead === 3) set("Q3", iA < 0, 1); if (s.lead === "c") st.C1 = st.C3 = "on"; }
  if (Math.abs(iB) > eps) { if (s.lag === 4) set("Q4", iB > 0, 1); if (s.lag === 2) set("Q2", iB < 0, 1); if (s.lag === "c") st.C2 = st.C4 = "on"; }
  if (sp.parts.includes("Ds2")) { if (st.Q2 === "on") st.Ds2 = "on"; if (st.Q4 === "on") st.Ds4 = "on"; }
  const sm = sp.doubler ? (s.L1 + s.L2) : s.iL;
  if ((sp.doubler ? fl.sec.K1 : fl.sec.S1) > sm * .02) st.DR1 = "on"; if ((sp.doubler ? fl.sec.K2 : fl.sec.S2) > sm * .02) st.DR2 = "on";
  if (s.iLr !== undefined) { const d = iA - s.ip; if (d > eps) st.Dc1 = "on"; if (d < -eps) st.Dc2 = "on"; if (Math.abs(d) > eps && sp.parts.includes("CT")) st.CT = "on"; }
  if (Math.abs(s.iLa || 0) > eps) st[s.iLa > 0 ? "Da2" : "Da1"] = "on";
  if (seg.hot) { const q = seg.second ? FLIP[seg.hot] : seg.hot; st["Q" + q] = "hot"; }
  return st;
}

/* ---- page ---- */
const range = (c, raw) => { const [k, u, lo, hi, st, bk] = c, p = (bk - lo) / (hi - lo) * 100; return `<div class="ctl"><label for="c-${k}">${T.ch[cur].ctl[k]}</label><output id="o-${k}" for="c-${k}"></output><div class="rail"><i style="left:calc(11px + (100% - 22px) * ${(p / 100).toFixed(4)})" title="${UI.book}"></i><input type="range" id="c-${k}" data-k="${k}" min="${lo}" max="${hi}" step="${st}" value="${raw[k]}"></div></div>`; };
const seg = (c, raw) => { const [k, , opt] = c, list = T.ch[cur][opt].map((o, i) => Array.isArray(o) ? o : [i + 1, o]); return `<fieldset class="segs"><legend>${T.ch[cur].ctl[k]}</legend><div>${list.map(([val, name], i) => `<label><input type="radio" id="c-${k}-${i}" name="c-${k}" data-k="${k}" data-v='${JSON.stringify(val)}' ${raw[k] === val ? "checked" : ""}><span>${name}</span></label>`).join("")}</div></fieldset>`; };
const quiz = (id, q) => `<fieldset class="quiz" data-q="${id}"><legend>${q.q}</legend>${q.opts.map((o, i) => `<label><input type="radio" id="${id}-${i}" name="${id}" value="${i}"><span>${o}</span></label>`).join("")}<p class="why" aria-live="polite" hidden></p></fieldset>`;

function show(i, focus) {
  cur = i; const sp = SPEC[i], s = T.ch[i], raw = S0.raw[i]; pos = 0; prev = null; part = null;
  $$("nav a").forEach((a, j) => { j === i ? a.setAttribute("aria-current", "page") : a.removeAttribute("aria-current"); if (j === i) { const box = a.parentElement; box.scrollLeft = a.offsetLeft - box.clientWidth / 2 + a.offsetWidth / 2; } });
  const extra = { 0: `<div class="wide"><h3>${s.tableTitle}</h3><p>${s.tableNote}</p><div class="scroll"><table class="stack"><thead><tr>${(s.tableHead || []).map((h) => `<th>${h}</th>`).join("")}</tr></thead><tbody id="tab"></tbody></table></div></div>` }[i] || "";
  $("main").innerHTML = `<article>
  <header class="top"><h2 tabindex="-1">${i + 1}. ${s.title}</h2><p class="ref">${s.ref}</p></header>
  <div class="two intro"><section><h3>${UI.problem}</h3>${s.problem}</section><section><h3>${UI.predict}</h3>${quiz("p" + i, s.predict)}</section></div>
  <section class="bench">
    <div class="stage">
      <div class="iso fig"><div id="fig">${boardSvg({ parts: sp.parts, traces: traceSet(sp.doubler, sp.ex), noLr: sp.noLr, label: s.alt })}</div></div>
      <p id="say" aria-live="off"></p>
      <div class="scrub"><button type="button" id="play"></button><label for="pos" class="vh">${UI.time}</label><input type="range" id="pos" min="0" max="1000" step="1" value="0"></div>
      <div id="scope"></div>
      <p class="fine">${UI.scale} ${UI.copper}</p>
      <div class="legend">${UI.legend.map(([k, t]) => `<span><i class="sw ${k}"></i>${t}</span>`).join("")}</div>
      <p class="fine" id="partinfo" aria-live="polite">${UI.partsHint}</p>
      <div class="partlist">${[...new Set([...COMMON, ...sp.parts])].filter((p) => !["HS1", "HS2", "HS3", "RG", "U1", "U2", "F1", "Cin2", "Co2", "Ca2", "Da2"].includes(p)).map((p) => `<button type="button" data-p="${p}">${p.replace(/^(DR|Ds|Dc|Da|Q|C|L)([0-9rfba]+)$/, "$1<sub>$2</sub>").replace("Cin1", "C<sub>in</sub>").replace("Co1", "C<sub>f</sub>").replace("J1", v("V", "in")).replace("J2", v("V", "o")).replace("Tr", "Tr")}</button>`).join("")}</div>
    </div>
    <div class="side">
      <h3>${UI.controls}</h3><form>${sp.ctl.map((c) => c[1] === "seg" ? seg(c, raw) : range(c, raw)).join("")}</form>
      <button type="button" id="reset">${UI.reset}</button>
      <ul id="badges"></ul><p id="cause" aria-live="polite"></p>
      <table id="outs"><thead><tr><th>${UI.out}</th><th>${UI.now}</th><th>${UI.ref}</th></tr></thead><tbody></tbody></table>
    </div>
  </section>
  <section id="more" class="two"></section>${extra}
  <div class="two"><section><h3>${UI.theory}</h3>${s.theory}</section><section><h3>${UI.steps}</h3><ol id="steps"></ol></section></div>
  ${s.note ? `<section class="note">${s.note}</section>` : ""}
  <div class="two"><section><h3>${UI.check}</h3>${quiz("q" + i, s.check)}</section><section><h3>${UI.recap}</h3><ul>${s.recap.map((r) => `<li>${r}</li>`).join("")}</ul>${i < 7 ? `<a class="next" href="#ch${i + 2}">${UI.next}: ${T.ch[i + 1].title}</a>` : ""}</section></div></article>`;
  $$(".iso").forEach(paintTheme);
  start = sp.fn(toSI(sp, bookOf(sp)));
  for (const id of ["p" + i, "q" + i]) if (S0.ans[id] !== undefined) { $(`#${id}-${S0.ans[id]}`).checked = true; judge(id); }
  bind(); compute(); setPlay(!still.matches);
  if (focus) { $("h2").focus({ preventScroll: true }); scrollTo(0, 0); }
}
function judge(id) { const q = id[0] === "p" ? T.ch[cur].predict : T.ch[cur].check, a = S0.ans[id], p = $(`[data-q=${id}] .why`); p.hidden = false; p.dataset.ok = a === q.a; p.innerHTML = `<b>${a === q.a ? UI.right : UI.wrong}</b> ${q.why}`; }
function bind() {
  const sp = SPEC[cur];
  $("main form").addEventListener("submit", (e) => e.preventDefault());
  $("main form").addEventListener("input", (e) => { const t = e.target, k = t.dataset.k; if (!k) return; const was = S0.raw[cur][k]; S0.raw[cur][k] = t.type === "radio" ? JSON.parse(t.dataset.v) : +t.value; compute(k, was); });
  $("#reset").onclick = () => { S0.raw[cur] = bookOf(sp); for (const c of sp.ctl) if (c[1] === "seg") $$(`[name=c-${c[0]}]`).forEach((r) => { r.checked = JSON.parse(r.dataset.v) === c[3]; }); else $("#c-" + c[0]).value = c[5]; prev = null; compute(); };
  $("#play").onclick = () => setPlay(!playing);
  $("#pos").oninput = (e) => { setPlay(false); pos = e.target.value / 1000; frame(0); };
  $$(".quiz").forEach((f) => f.addEventListener("change", (e) => { S0.ans[f.dataset.q] = +e.target.value; judge(f.dataset.q); }));
  const tell = (p) => { part = part === p ? null : p; $$(".partlist button").forEach((b) => b.setAttribute("aria-pressed", b.dataset.p === part)); $$("#fig .part").forEach((g) => g.classList.toggle("pick", g.dataset.part === part)); $("#partinfo").innerHTML = part ? `<b>${T.parts[part][0]}.</b> ${T.parts[part][1]}` : UI.partsHint; };
  $$(".partlist button").forEach((b) => { b.onclick = () => tell(b.dataset.p); b.setAttribute("aria-pressed", false); });
  $("#fig").addEventListener("click", (e) => { const g = e.target.closest(".part"); if (g && T.parts[g.dataset.part]) tell(g.dataset.part); });
  new ResizeObserver(() => { drawScope(); drawMore(); frame(0); }).observe($("#scope"));
}
function setPlay(on) { playing = on; $("#play").textContent = on ? UI.pause : UI.play; if (on) kick(); }

function compute(key, was) {
  const sp = SPEC[cur], s = T.ch[cur], raw = S0.raw[cur], before = model; input = toSI(sp, raw); model = sp.fn(input);
  if (key !== undefined && (!prev || prev.key !== key)) prev = { key, was, out: before.out, marks: $$("#badges li").map((b) => b.textContent) };
  for (const c of sp.ctl) if (c[1] !== "seg") { const [k, u, , , st] = c, d = String(st).split(".")[1]?.length || 0; $("#o-" + k).textContent = raw[k].toFixed(d) + (u === "x" ? "" : u === "pct" ? "%" : " " + U[u][1]); }
  $("#outs tbody").innerHTML = sp.outs.map(([k, u, d]) => { const a = model.out[k], b = start.out[k], w = Number.isFinite(a) ? arrow(a, b) : "eq"; return `<tr><th scope="row">${s.outs[k]}</th><td class="${w}">${num(a, u, d)}</td><td>${num(b, u, d)}</td></tr>`; }).join("");
  $("#badges").innerHTML = cur === 1 ? ["lead", "lag"].map((l) => `<li data-ok="${/zvs|zcs/.test(model.verdict[l])}">${s.leg[l]}: ${s.verdicts[model.verdict[l]]}</li>`).join("") + `<li data-ok="${model.good}">${model.good ? s.good : s.bad}</li>` : sp.badges(model, s).map(([ok, t]) => `<li data-ok="${!!ok}">${ok ? t[0] : t[1]}</li>`).join("");
  cause(key); sizes(sp); drawScope(); drawMore(); steps(); if (cur === 0) table(); frame(0); kick();
}
const arrow = (a, b) => { if (Number.isNaN(a) || Number.isNaN(b)) return "eq"; const fa = Number.isFinite(a), fb = Number.isFinite(b); if (!fa && !fb) return "eq"; if (!fa) return "up"; if (!fb) return "dn"; const e = Math.max(Math.abs(a), Math.abs(b)) * 2e-3 + 1e-15; return a - b > e ? "up" : b - a > e ? "dn" : "eq"; };
function cause(key) {
  const sp = SPEC[cur], s = T.ch[cur], el = $("#cause");
  if (!prev) { const b = bookOf(sp); el.textContent = Object.keys(b).every((k) => b[k] === S0.raw[cur][k]) ? UI.atBook : ""; return; }
  const c = sp.ctl.find((x) => x[0] === prev.key), now = S0.raw[cur][prev.key], up = [], dn = [], eq = [], gone = [];
  for (const [k] of sp.outs) if (Number.isNaN(model.out[k])) continue; else if (model.out[k] === Infinity && prev.out[k] !== Infinity) gone.push(low(s.outs[k])); else ({ up, dn, eq })[arrow(model.out[k], prev.out[k])].push(low(s.outs[k]));
  const list = [up.length ? `${UI.up}: ${up.join(", ")}` : "", dn.length ? `${UI.down}: ${dn.join(", ")}` : "", gone.length ? `${UI.gone}: ${gone.join(", ")}` : ""].filter(Boolean).join(". ");
  const head = c[1] === "seg" ? `${s.ctl[prev.key]}: ${(s[c[2]].map((o, i) => Array.isArray(o) ? o : [i + 1, o]).find((o) => o[0] === now) || [])[1]}` : now === prev.was ? s.ctl[prev.key] : (now > prev.was ? UI.ctlUp : UI.ctlDown).replace("{0}", s.ctl[prev.key]);
  const cap = (t) => t ? t[0].toUpperCase() + t.slice(1) : t;
  const flips = $$("#badges li").map((b) => b.textContent).filter((t) => !prev.marks.includes(t)); el.innerHTML = `<b>${head}.</b> ${flips.length ? `<b>${UI.nowIs}: ${flips.map((t) => t.replace(/\.$/, "")).join("; ")}.</b> ` : ""}${list ? list.split(". ").map(cap).join(". ") + "." : ""} ${eq.length ? `${UI.same}: ${eq.join(", ")}.` : ""}${model.ccm === false ? ` <b>${s.warn || s.dcm}</b>` : ""}`;
}
const low = (t) => /^(Q[0-9]|DR|IG|ZVS)/.test(t) ? t : t[0].toLowerCase() + t.slice(1);
/* parts grow and shrink with their value (loosely: cube root, within their footprint) */
let lastSize = {};
function sizes(sp) {
  const hid = sp.hide ? sp.hide(S0.raw[cur]) : [];
  $$("#fig .part").forEach((g) => g.classList.toggle("off", hid.includes(g.dataset.part)));
  $$("#fig .silk").forEach((t) => t.classList.toggle("off", hid.some((h) => SILK[h] && SILK[h][2] === t.textContent)));
  for (const [k, ids] of Object.entries(sp.size || {})) { const b = bookOf(sp)[k], q = Math.min(1.12, Math.max(.62, (S0.raw[cur][k] / b) ** .34)), r = Math.round(q * 40) / 40; for (const id of [].concat(ids)) { const g = $(`#fig [data-part=${id}]`); if (g && g.dataset.size !== String(r)) { g.dataset.size = r; g.innerHTML = PARTS[id].d(r); } } }
}

/* ---- the scope ---- */
const W = { m: 8 }; let warp = [];
function buildWarp() { const w = model.wave, m = w.segs.map((s) => Math.max(s.d / w.dur, .6 / w.segs.length)), t = m.reduce((a, b) => a + b, 0); let p = 0; warp = w.segs.map((s, i) => { const o = { p0: p, p1: p + m[i] / t, s }; p = o.p1; return o; }); }
const timeAt = (p) => { const w = warp.find((x) => p < x.p1) || warp[warp.length - 1]; return w.s.t0 + Math.min(1, (p - w.p0) / (w.p1 - w.p0)) * w.s.d * .9999; };
const nice = (x) => { const e = 10 ** Math.floor(Math.log10(x)); return [1, 2, 5, 10].find((n) => n * e >= x) * e; };
function drawScope() {
  buildWarp(); const sp = SPEC[cur], s = T.ch[cur], w = model.wave, box = $("#scope"), cw = box.clientWidth; if (!cw) return;
  const x = (t) => W.m + t / w.dur * (cw - 2 * W.m), N = 700, lanes = []; let y = 0, h = "";
  const ts = [...new Set([...Array.from({ length: N + 1 }, (_, i) => i / N * w.dur), ...w.segs.flatMap((q) => [q.t0 + q.d * 1e-4, q.t0 + q.d * .5, q.t1 - q.d * 1e-4])])].sort((a, b) => a - b);
  const S1 = ts.map((t) => w.at(t));
  if (sp.gates) for (const g of ["Q1", "Q3", "Q4", "Q2"]) { const H = 34; let d = "", pv = null; for (const t of ts) { if (t > w.dur * .9995) break; const val = model.gate[g](t), yy = y + H - 2 - val * 13; d += pv === null ? `M${x(t)} ${yy}` : val !== pv ? `H${x(t).toFixed(1)}V${yy}` : ""; pv = val; } d += `H${x(w.dur)}`; h += `<path class="gate" d="${d}"/><text x="${W.m}" y="${y + 12}" class="lane">${s.lanes[g]}</text>`; y += H + 6; }
  for (const [k, u, o = {}] of sp.lanes) {
    const H = 62, vals = S1.map((q) => q[k]), v2 = o.second ? S1.map((q) => q[o.second]) : [], all = [...vals, ...v2, 0, ...(o.line ? [o.line(model, input)] : []), ...(o.fixTop ? [o.fixTop(model)] : [])];
    let hi = Math.max(...all), lo = Math.min(...all); if (hi - lo < 1e-9) hi = lo + 1; const top = y + 24, yy = (q) => top + H - (q - lo) / (hi - lo) * H;
    const path = (a) => a.map((q, i) => (i ? "L" : "M") + x(ts[i]).toFixed(1) + " " + yy(q).toFixed(1)).join("");
    h += `<text x="${W.m}" y="${y + 14}" class="lane">${s.lanes[o.name || k]}</text>${o.bare ? "" : `<text x="${cw - W.m}" y="${y + 14}" class="lane val" id="v-${k}"></text>`}<path class="zero" d="M${x(0)} ${yy(0)}H${x(w.dur)}"/>`;
    if (o.line) h += `<path class="lim" d="M${x(0)} ${yy(o.line(model, input))}H${x(w.dur)}"/>`; if (o.avg) h += `<path class="lim" d="M${x(0)} ${yy(o.avg(model))}H${x(w.dur)}"/>`;
    if (o.second) h += `<path class="tr two" d="${path(v2)}"/>`; h += `<path class="tr" d="${path(vals)}"/>`;
    lanes.push(k); y = top + H + 12;
  }
  /* time axis */
  let ax = ""; if (sp.gates) ax = [0, 1, 2].map((q) => `<path class="zero" d="M${x(q)} ${y}v5"/><text x="${x(q)}" y="${y + 18}" class="lane" text-anchor="${["start", "middle", "end"][q]}">${["0", UI.half, UI.full][q]}</text>`).join("");
  else { const us = w.dur * 1e6, z = (w.zero || 0) * 1e6, st = nice(us / 5); for (let q = 0; q <= us - z + 1e-9; q += st) { const px = x((q + z) / 1e6), last = q + st > us - z; ax += `<path class="zero" d="M${px} ${y}v5"/><text x="${px}" y="${y + 18}" class="lane" text-anchor="${px < 20 ? "start" : px > cw - 30 ? "end" : "middle"}">${+q.toFixed(2)}${last ? " µs" : ""}</text>`; } }
  box.innerHTML = `<svg width="${cw}" height="${y + 24}" viewBox="0 0 ${cw} ${y + 24}" role="img" aria-label="${sp.lanes.map((l) => s.lanes[(l[2] || {}).name || l[0]]).join("; ")}"><rect id="band" y="0" height="${y}" />${h}${ax}<path id="cursor" d="M0 0V${y}"/></svg>`;
  box._x = x;
}
let pk = { p: 1, s: 1, key: null };
function frame(dt) {
  if (!model || !warp.length) return; const sp = SPEC[cur], s = T.ch[cur], w = model.wave;
  if (playing) { pos += dt / (cur === 3 || cur === 5 || cur === 6 ? 11 : 22); if (pos >= 1) pos -= 1; $("#pos").value = pos * 1000; }
  const t = timeAt(pos), st = w.at(t), sg = w.seg(t), fl = flows(sp, st, input);
  if (pk.key !== model) { pk = { key: model, p: 1e-9, s: 1e-9 }; for (let i = 0; i <= 120; i++) { const q = w.at(i / 120 * w.dur); pk.p = Math.max(pk.p, Math.abs(q.ip), Math.abs(q.iLr || 0), Math.abs(q.iLa || 0)); pk.s = Math.max(pk.s, q.iL || 0, Math.abs((q.L1 || 0) + (q.L2 || 0))); } }
  dash -= dt * 26;
  const put = (o, m) => { for (const e of $$("#fig .amp")) { const id = e.dataset.trace; if (!(id in o)) continue; const r = o[id] / m, a = Math.abs(r); e.style.opacity = a > .015 ? 1 : 0; e.style.strokeWidth = 2.6 + 3 * Math.min(a, 1); e.style.strokeDashoffset = (dash * Math.sign(r)).toFixed(1); } };
  $$("#fig .amp").forEach((e) => { const id = e.dataset.trace; if (!(id in fl.o) && !(id in fl.sec)) e.style.opacity = 0; }); put(fl.o, pk.p); put(fl.sec, pk.s);
  const ps = states(sp, st, sg, fl, pk.p * .015); $$("#fig .part").forEach((g) => { const q = ps[g.dataset.part] || ""; if (g.dataset.state !== q) g.dataset.state = q; });
  const words = s.seg[sg.key] + (sg.second ? ` <span>${UI.second}</span>` : ""), say = $("#say"); if (say._w !== words + sg.second) { say._w = words + sg.second; say.innerHTML = sg.second ? swap(s.seg[sg.key]) + ` <span>${UI.second}</span>` : words; }
  const x = $("#scope")._x; if (x && $("#cursor")) { $("#cursor").setAttribute("transform", `translate(${x(t).toFixed(1)} 0)`); const b = $("#band"); b.setAttribute("x", x(sg.t0)); b.setAttribute("width", Math.max(x(sg.t1) - x(sg.t0), 2)); for (const [k, u, o = {}] of sp.lanes) { const e = $("#v-" + k); if (e) e.textContent = num(st[k], u) + (o.second ? " / " + num(st[o.second], u) : ""); } }
}
/* in the second half cycle every part trades places with its opposite */
const swap = (h) => { const m = { 1: 3, 3: 1, 2: 4, 4: 2 }; return h.replace(/Q<sub>([1-4])<\/sub>/g, (_, n) => `Q<sub>${m[n]}</sub>`).replace(/\bC([1-4])\b/g, (_, n) => "C" + m[n]).replace("DR1", "DR2"); };
let raf = 0; function tick(n) { raf = 0; const dt = last ? Math.min((n - last) / 1000, .05) : 0; last = n; if (playing && shown) { frame(dt); raf = requestAnimationFrame(tick); } else last = 0; }
const kick = () => { if (!raf && playing && shown) { last = 0; raf = requestAnimationFrame(tick); } };

/* ---- the extra picture each chapter needs ---- */
const bar = (title, parts, top = 1, lim = 1, unit = "pct") => `<h3>${title}</h3><div class="budget"><div class="bar">${parts.map(([n, q], i) => `<i class="b${i}" style="width:${Math.max(0, Math.min(q / top, 1)) * 100}%"></i>`).join("")}<b style="left:${lim / top * 100}%"></b></div><ul>${parts.map(([n, q], i) => `<li><i class="b${i}"></i>${n} <strong>${num(q, unit)}</strong></li>`).join("")}</ul></div>`;
const gauge = (title, val, lim, max, u, label) => { const ok = val <= lim; return `<div class="gauge" data-ok="${ok}"><h3>${title}</h3><div class="bar"><i style="width:${Math.min(val / max, 1) * 100}%"></i><b style="left:${Math.min(lim / max, 1) * 100}%"></b></div><p><strong>${num(val, u)}</strong> ${label}: ${num(lim, u)}</p></div>`; };
function drawMore() {
  const s = T.ch[cur], o = model.out, el = $("#more"), cw = Math.min(el.clientWidth, el.clientWidth > 760 ? el.clientWidth / 2 - 24 : el.clientWidth); let h = "";
  if (cur === 2) {
    const H = 170, z = model.zoom, x = (t) => 8 + t / z.span * (cw - 16), top = input.Vin * 1.2, y = (q) => H - 26 - q / top * (H - 46); let d = ""; for (let i = 0; i <= 240; i++) { const t = i / 240 * z.span; d += (i ? "L" : "M") + x(t).toFixed(1) + " " + y(z.v(t)).toFixed(1); }
    h += `<section><h3>${s.zoomTitle}</h3><svg class="mini" width="${cw}" height="${H}" role="img" aria-label="${s.zoomNote}"><path class="lim" d="M8 ${y(input.Vin)}H${cw - 8}"/><path class="zero" d="M8 ${y(0)}H${cw - 8}"/><path class="tr ${model.zvsLag ? "" : "bad"}" d="${d}"/>${[0, 50, 100, 150, 200].map((q) => `<text class="lane" x="${x(q * 1e-9)}" y="${H - 8}" text-anchor="${q ? q === 200 ? "end" : "middle" : "start"}">${q}${q === 200 ? " ns" : ""}</text>`).join("")}</svg><p class="fine">${s.zoomNote}</p>${bar(s.budget, [[s.budgetL.need, o.need], [s.budgetL.loss, o.Dloss]], 1.25)}</section>`;
    const M = 230, X = (q) => 34 + (q - 210) / 163 * (cw - 46), Y = (q) => M - 28 - q / 12 * (M - 42), ln = (fn) => Array.from({ length: 41 }, (_, i) => { const V = 210 + i / 40 * 163; return `${X(V).toFixed(1)} ${Y(Math.min(fn(V), 12)).toFixed(1)}`; }), a = ln(model.map.lag), b = ln(model.map.lead), T0 = `${X(373)} ${Y(12)} L${X(210)} ${Y(12)}`, B0 = `${X(373)} ${Y(0)} L${X(210)} ${Y(0)}`;
    h += `<section><h3>${s.mapTitle}</h3><svg class="mini" width="${cw}" height="${M}" role="img" aria-label="${s.mapNote}"><path class="z0" d="M${a.join("L")}L${T0}Z"/><path class="z1" d="M${a.join("L")}L${[...b].reverse().join("L")}Z"/><path class="z2" d="M${b.join("L")}L${B0}Z"/>${[0, 4, 8, 12].map((q) => `<text class="lane" x="28" y="${Y(q) + 4}" text-anchor="end">${q}</text>`).join("")}${[210, 260, 310, 373].map((q) => `<text class="lane" x="${X(q)}" y="${M - 10}" text-anchor="${q === 373 ? "end" : q === 210 ? "start" : "middle"}">${q}${q === 373 ? " V" : ""}</text>`).join("")}<circle class="dot" cx="${X(input.Vin)}" cy="${Y(input.Io)}" r="7"/></svg><ul class="keys"><li><i class="z0"></i>${s.mapL.lag}</li><li><i class="z1"></i>${s.mapL.mid}</li><li><i class="z2"></i>${s.mapL.none}</li></ul><p class="fine">${s.mapNote}</p></section>`;
  }
  if (cur === 3) { const max = 3e-6, p = (q) => Math.min(Math.max(q / max, 0), 1) * 100, a = Number.isFinite(o.t01) ? o.t01 : max, b = Number.isFinite(o.t02) ? o.t02 : max;
    h = `<section class="full"><h3>${s.win}</h3><div class="win"><div class="bar"><i class="w0" style="width:${p(a)}%"></i><i class="w1" style="width:${p(b) - p(a)}%"></i><i class="w2" style="width:${100 - p(b)}%"></i><b style="left:${p(input.td)}%"></b></div><ul class="keys"><li><i class="w0"></i>${s.winL.a} (${num(o.t01, "us")})</li><li><i class="w1"></i>${s.winL.b} (${num(o.t02, "us")})</li><li><i class="w2"></i>${s.winL.c}</li><li><i class="mk"></i>${s.winM}: ${num(input.td, "us")}</li></ul></div></section>`; }
  if (cur === 4) h = `<section class="full">${bar(s.budget, [[s.budgetL.need, o.need], [s.budgetL.reset, o.Dreset], [s.budgetL.loss, o.Dloss], [s.budgetL.dz, o.Dz]], 1.25)}</section>`;
  if (cur === 6) h = `<section class="full">${gauge(s.limit, o.tr, 1e-6, 3e-6, "us", s.limitL)}</section>`;
  if (cur === 7) h = `<section>${gauge(s.limitLf, input.Lf, o.LfMax, 60e-6, "uH", s.limitL)}</section><section>${gauge(s.limitCb, input.Cb, cbMax(input.Vin), 6e-6, "uF", s.limitL)}</section>`;
  el.hidden = !h; el.innerHTML = h;
}
function table() { const s = T.ch[0]; $("#tab").innerHTML = model.table.map((r) => `<tr class="${r.id}"><td class="name">${s.tnames[r.id]}</td><td>${num(r.v, "V", 0)}</td><td>${r.k.toFixed(2)}</td><td>${num(r.i, "A", 2)}</td><td>${r.n}</td><td>${Math.round(r.va)} VA</td></tr>`).join(""); }

/* ---- worked steps, live ---- */
function steps() {
  const o = model.out, i = input, n = num, e = (a, b) => `<li><span>${a}</span><span class="eq">${b}</span></li>`, sq = (x) => `√(${x})`; let h = "";
  const st = [
    () => e(w("Pulse height after the transformer"), `${f(Vin_, K_)} = ${f(n(i.Vin, "V"), i.K.toFixed(1))} = ${n(o.vs, "V")}`) + e(w("Average, less the drops"), `${i.D.toFixed(3)} × ${n(o.vs, "V")} − 1.6 V = <b>${n(o.Vo, "V")}</b>`) + e(w("Turn it round for the duty 54 V needs"), `${f("54 + 1.5 + 0.1", n(o.vs, "V"))} = <b>${o.Dneed.toFixed(3)}</b>${o.Dneed > 1 ? w(", which is more than 1, so this turns ratio cannot do it") : ""}`) + e(w("Primary current while the bridge is on"), `${f(n(i.Io, "A"), i.K.toFixed(1))} = ${n(o.ip, "A")}`),
    () => e(w("Diagonal overlap sets the output"), `${v("T", "on")} = ${v("D")} · ${f(Ts_, 2)} = ${w("{0} of a half cycle", n(o.ton, "pct"))}`) + e(w("On-time of Q1 and Q3"), w("{0} of a half cycle", n(o.onA, "pct"))) + e(w("On-time of Q2 and Q4"), w("{0} of a half cycle", n(o.onB, "pct"))) + e(w("Pattern"), `3 × (${i.B} − 1) + ${i.A} = <b>${o.n}</b>`) + e(w("Turn-off order"), i.B === 1 ? w("Together, so the bridge jumps from +1 to −1") : w("Q1 and Q3 first, so the bridge passes through zero")),
    () => e(w("Effective capacitance of one switch (eq. 3.55)"), `${f(4, 3)} × 310 pF × ${sq(`25/${i.Vin.toFixed(0)}`)} = ${n(o.C, "pF")}`) + e(w("Voltage the inductor can swing"), `${f(Io_, K_)} ${sq(`${Lr_}/2C`)} = ${f(n(i.Io, "A"), 3)} × ${n(o.swing / (i.Io / 3), "x")} Ω = <b>${n(o.swing, "V")}</b>`) + e(w("Compare with the input"), `${n(o.swing, "V")} ${model.zvsLag ? "≥" : "&lt;"} ${n(i.Vin, "V")}, ${model.zvsLag ? w("so ZVS holds") : w("so {0} is left on the switch", n(o.left, "V"))}`) + e(w("Duty cycle lost (eq. 3.22)"), `${f(`4 × ${n(i.Lr, "uH")} × ${n(i.Io, "A")} × ${n(i.fs, "kHz")}`, `3 × ${n(i.Vin, "V")}`)} = <b>${o.Dloss.toFixed(3)}</b>`) + e(w("Duty cycle needed for 54 V"), `${f("55.6 V × 3", n(i.Vin, "V"))} = ${o.need.toFixed(3)}`) + e(w("Total"), `${o.need.toFixed(3)} + ${o.Dloss.toFixed(3)} = <b>${o.sum.toFixed(3)}</b> ${model.holds ? "≤ 1" : "&gt; 1, " + w("so the output sags")}`) + e(w("The book's sizing at 210.3 V with 0.15 allowed (eq. 3.50)"), `${f("3 × 210.3 × 0.15", "4 × 10 × 100 kHz")} = 23.66 µH → 24 µH`),
    () => (i.net ? e(w("Auxiliary current (eq. 4.31)"), `${Vin_} / ${sq(`${v("L", "a")}/2${v("C", "a")}`)} = ${f(n(i.Vin, "V"), Math.sqrt(i.La / 4.4e-9).toFixed(0) + " Ω")} = <b>${n(o.Ia, "A")}</b>`) : e(w("Auxiliary current"), w("none: the network is removed"))) + e(w("Voltage swing"), `${v("Z", 1)} (${v("I", "c")} + ${v("I", "a")}) = ${o.Z.toFixed(0)} Ω × ${n(Math.min(.07, i.Io / 5.5) + o.Ia, "A")} = <b>${n(o.swing, "V")}</b>`) + e(w("Compare with the input"), `${n(o.swing, "V")} ${model.reach ? "≥" : "&lt;"} ${n(i.Vin, "V")}`) + (model.reach ? e(w("Time to get there (eq. 4.14)"), `${v("t", "01")} = <b>${n(o.t01, "us", 3)}</b>`) + e(w("Time until Lr saturates"), `${v("t", "12")} = ${n(o.t12, "us", 3)} → ${v("t", "02")} = ${n(o.t02, "us", 3)}`) + e(w("Dead time inside the window?"), `${n(o.t01, "us")} ≤ ${n(i.td, "us")} ≤ ${n(o.t02, "us")}: <b>${model.ok ? w("yes") : w("no")}</b>`) : e(w("Result"), w("The voltage never reaches the input, so no dead time will do."))),
    () => e(w("Turns ratio, sized at the lowest input (eq. 5.20)"), `${f("429.6", "55.5 / 0.7")} = 5.42 → 22:4 = 5.5`) + e(w("Duty cycle needed now"), `${f("5.5 × 55.5", n(i.Vin, "V"))} = ${o.need.toFixed(3)}`) + e(w("Peak voltage on Cb (eq. 5.15)"), `${f(`${n(i.Io / 5.5, "A")} × ${n(o.need * 2e-5, "us")}`, `2 × ${n(i.Cb, "uF")}`)} = <b>${n(o.Vp, "V")}</b>`) + e(w("Time to bring the current to zero (eq. 5.9)"), `${f(`${n(i.Llk, "uH")} × ${n(i.Io / 5.5, "A")}`, n(o.Vp, "V"))} = <b>${n(o.t12, "us")}</b>`) + e(w("Everything in half a cycle (eq. 5.25)"), `${o.need.toFixed(3)} + ${o.Dreset.toFixed(3)} + ${o.Dloss.toFixed(3)} + ${o.Dz.toFixed(4)} = <b>${o.sum.toFixed(3)}</b> ${model.zcs ? "≤ 1" : "&gt; 1"}`) + e(w("Lagging-leg switch must block (eq. 5.18)"), `${n(i.Vin, "V")} + ${n(o.Vp, "V")} = <b>${n(o.stress, "V")}</b>`),
    () => e(w("Diode capacitance seen from the primary"), `${f(`4 × ${n(i.Cdr, "nF")}`, `${i.K.toFixed(1)}²`)} = ${n(o.C, "pF")}`) + e(w("Impedance of the ringing pair"), `${sq(`${n(i.Lr, "uH")} / ${n(o.C, "pF")}`)} = ${o.Zr.toFixed(0)} Ω`) + e(w("Extra current in Lr"), `${f(n(i.Vin, "V"), o.Zr.toFixed(0) + " Ω")} = <b>${n(o.Ires, "A")}</b>`) + e(w("Settled diode voltage"), `2 × ${f(n(i.Vin, "V"), i.K.toFixed(1))} = ${n(o.flat, "V")}`) + e(w("Peak with no losses (eq. 6.3)"), `4 × ${f(n(i.Vin, "V"), i.K.toFixed(1))} = ${n(o.ideal, "V")}`) + e(i.clamp ? w("Peak with the clamp fitted") : w("Peak with the damping assumed here"), `<b>${n(o.peak, "V")}</b>`),
    () => e(w("Clamp current at the start"), `${i.heavy ? f(Vin_, v("Z", "r1")) : f(Vin_, `√2 ${v("Z", "r1")}`)} = <b>${n(o.I, "A")}</b>`) + e(w("Ratio of the current transformer"), i.ct ? `${i.n} : 77 = ${o.k.toFixed(3)}` : w("none fitted")) + e(w("Rate the current falls"), n(o.slope, "Apus")) + e(w("Time to clear, by the book's formula"), i.ct ? `${f(1, `${i.heavy ? "" : "√2 "}${v("k", "ct")} ${v("ω", 1)}`)} = ${n(o.book, "us")}` : w("no reset voltage")) + e(w("Time to clear on this page"), `<b>${n(o.tr, "us")}</b>${model.done ? "" : w(", longer than the {0} available", n(o.win, "us"))}`) + e(w("Extra voltage on the output diodes (eq. 7.32)"), `${f(`2 × ${o.k.toFixed(3)} × ${n(i.Vin, "V")}`, "3.75")} = <b>${n(o.extra, "V")}</b>`) + e(w("Smallest ratio (eq. 7.34)"), `${f("5√2", `${Ts_}${v("ω", 1)}`)} = ${o.kmin.toFixed(3)}`),
    () => e(w("Duty cycle"), `${model.ccm ? f("2 × 1.5 × 54", n(i.Vin, "V")) : w("from eq. A15, light load")} = ${o.D.toFixed(3)}`) + e(w("Lowest inductor current"), `${model.ccm ? `${f(n(i.Io, "A"), 2)} − ${n((o.hi - o.lo) / 2, "A")}` : w("from eq. 8.28")} = <b>${n(o.lo, "A")}</b>`) + e(w("Effective capacitance of one switch (eq. 8.24)"), `${f(4, 3)} × 720 pF × ${sq(`25/${i.Vin.toFixed(0)}`)} = ${n(o.C, "pF")}`) + (model.neg ? e(w("Time to move the lagging-leg voltage (eq. 8.20)"), `${f(`2 × ${n(o.C, "pF")} × ${n(i.Vin, "V")} × 1.5`, n(-o.lo, "A"))} = <b>${n(o.t45, "ns")}</b> ${o.t45 <= o.td ? "≤" : "&gt;"} 308 ns`) : e(w("Time to move the lagging-leg voltage"), w("never: the current does not reverse"))) + e(w("Largest filter inductor at this input and load (eq. 8.21)"), `<b>${n(o.LfMax, "uH")}</b>`) + e(w("Diode handover test (eq. 8.37)"), model.commutes && o.y > 1e3 ? w("passes easily") : `y = ${o.y.toFixed(1)} ${o.y >= 0 ? "≥ 0, " + w("passes") : "&lt; 0, " + w("fails")}`),
  ];
  $("#steps").innerHTML = st[cur]();
}

/* ---- start ---- */
const dark = () => { const t = document.documentElement.dataset.theme; return t ? t === "dark" : nightQ.matches; };
const paintTheme = (e) => { e.dataset.theme = dark() ? "dark" : "light"; };
const rethemed = new MutationObserver(() => $$(".iso").forEach(paintTheme)); rethemed.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] }); nightQ.addEventListener("change", () => $$(".iso").forEach(paintTheme));
const route = (focus) => { const n = +(location.hash.match(/^#ch([1-8])$/) || [])[1] || 1; show(n - 1, focus); };
const setLang = (l) => { LANG = STR[l] ? l : "en"; T = STR[LANG]; UI = T.ui; document.documentElement.lang = LANG === "tl" ? "fil" : LANG; document.title = UI.title; $("h1").textContent = UI.title; $("#lede").textContent = UI.lede; $("footer").innerHTML = `<p><b>${UI.safety}</b></p><p>${UI.source}</p>${LANG === "en" ? "" : `<p>${UI.mt}</p>`}`; $("#langname").textContent = UI.lang; $("#lang").value = LANG; $("nav").setAttribute("aria-label", UI.nav); $("nav").innerHTML = T.ch.map((c, i) => `<a href="#ch${i + 1}">${i + 1}. ${c.nav}</a>`).join(""); };
const keep = (l) => { try { if (l) localStorage.setItem("soft-switching-lang", l); return localStorage.getItem("soft-switching-lang"); } catch { return null; } };
$("#lang").innerHTML = Object.keys(STR).map((l) => `<option value="${l}">${STR[l].ui.name}</option>`).join("");
$("#lang").onchange = (e) => { S0.lang = e.target.value; keep(S0.lang); const p = pos, on = playing; setLang(S0.lang); show(cur, false); pos = p; $("#pos").value = p * 1000; setPlay(on); frame(0); };
addEventListener("hashchange", () => route(true));
document.addEventListener("visibilitychange", () => { shown = !document.hidden; kick(); });
const boot = (d) => { if (d && d.raw && d.raw.length === 8) S0 = { raw: SPEC.map((sp, i) => ({ ...bookOf(sp), ...d.raw[i] })), pick: {}, ans: d.ans || {}, lang: d.lang }; setLang(S0.lang || keep() || "en"); route(false); };
window.claude?.hot?.snapshot?.(() => S0);
window.claude?.hot?.ready ? window.claude.hot.ready(boot) : boot(window.claude?.hot?.data);
