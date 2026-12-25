const N = (v) => { if (!Number.isFinite(v)) return "–"; const a = Math.abs(v); if (a < 1e-9) return "0"; if (a >= 1000) return Math.round(v).toLocaleString("en-US").replace(/,/g, " "); return String(+v.toPrecision(a >= 100 ? 4 : 3)); };
const si = (u, list) => (v) => { if (!Number.isFinite(v)) return T.none; const a = Math.abs(v); if (a < list[list.length - 1][0] * 1e-2) return "0 " + u; for (const [k, p] of list) if (a >= k * (k === 1 && list.some((q) => q[0] === 1e-3) ? 0.0999 : 0.9995)) return N(v / k) + " " + p + u; const [k, p] = list[list.length - 1]; return N(v / k) + " " + p + u; };
const G_ = [1e6, "M"], K_ = [1e3, "k"], U_ = [1, ""], m_ = [1e-3, "m"], u_ = [1e-6, "µ"], n_ = [1e-9, "n"], p_ = [1e-12, "p"];
const F = { V: si("V", [K_, U_, m_]), A: si("A", [U_, m_]), W: si("W", [K_, U_, m_]), O: si("Ω", [K_, U_, m_]), Hz: (v) => { const [k, p] = v >= 999500 ? G_ : v >= 1e3 ? K_ : U_; return +(v / k).toPrecision(4) + " " + p + "Hz"; }, H: si("H", [m_, u_]), F: si("F", [m_, u_, n_, p_]), C: si("C", [u_, n_, p_]), J: si("J", [m_, u_, n_]), pc: (v) => N(v * 100) + "%", S: si("s", [U_, m_, u_]), n: N, deg: (v) => N(Math.abs(v) < 0.05 ? 0 : v) + "°" };
const T = WORDS[LANG](), QUIT = new AbortController(), OFF = { signal: QUIT.signal };

// --- small maths typesetter: _{ } ^{ } \f{a}{b} \r{a} \t{text}
function tex(s) {
  let i = 0;
  const grp = () => { if (s[i] === "{") { i++; const r = run("}"); i++; return r; } return atom(); };
  const atom = () => { const c = s[i++]; return /[A-Za-zωψηπ]/.test(c) && c !== "π" ? `<i>${c}</i>` : c === "<" ? "&lt;" : c; };
  const run = (end) => { let o = "";
    while (i < s.length && s[i] !== end) {
      if (s[i] === "\\") { const k = s[i + 1]; i += 2;
        if (k === "f") { const a = grp(), b = grp(); o += `<span class="fr"><span>${a}</span><span>${b}</span></span>`; }
        else if (k === "r") o += `<span class="rt"><svg viewBox="0 0 10 20" preserveAspectRatio="none" role="img" aria-label="${T.sqrt}"><path d="M.5 12 3 10.5 6 19.5 10 .5" vector-effect="non-scaling-stroke"/></svg><span>${grp()}</span></span>`;
        else { const e = s.indexOf("}", i); o += s.slice(i + 1, e) + " "; i = e + 1; } }
      else if (s[i] === "_") { i++; const b = grp(); if (s[i] === "^") { i++; o += `<sub>${b}</sub><sup>${grp()}</sup>`; } else o += `<sub>${b}</sub>`; }
      else if (s[i] === "^") { i++; o += `<sup>${grp()}</sup>`; }
      else if (s.startsWith("   ", i)) { i += 3; o += `<span class="gap"></span>`; }
      else o += atom();
    } return o; };
  return run(null);
}
const M = (h) => h.replace(/\$\$([\s\S]+?)\$\$/g, (_, a) => `<p class="eq m">${a.split("   ").map((q) => `<span class="nb">${tex(q)}</span>`).join(" ")}</p>`).replace(/\$([^$]+?)\$/g, (_, a) => `<span class="m nb">${tex(a)}</span>`);

// --- plots
let uid = 0;
class Plot {
  constructor(el, spec) { this.el = el; this.spec = spec; el.className = "plot"; el.innerHTML = `<p class="pt">${spec.title}</p><div class="pc"></div><p class="pr" aria-hidden="true"></p>`; this.box = el.children[1]; this.tip = el.children[2];
    let dn = null; const go = (e) => { if (!this.onDrag || !this.d) return; const r = this.box.getBoundingClientRect(), d = this.d, u = clamp((e.clientX - r.left - this.L) / (this.w - this.L - this.R), 0, 1); this.onDrag(d.x.log ? d.x.a * (d.x.b / d.x.a) ** u : d.x.a + u * (d.x.b - d.x.a)); };
    this.box.addEventListener("pointerdown", (e) => { if (!this.onDrag || e.button) return; dn = { x: e.clientX, on: e.pointerType === "mouse" }; if (dn.on) { this.box.setPointerCapture(e.pointerId); go(e); e.preventDefault(); } });
    this.box.addEventListener("pointermove", (e) => { if (!dn) return; if (!dn.on && Math.abs(e.clientX - dn.x) > 6) { dn.on = true; this.box.setPointerCapture(e.pointerId); } if (dn.on) go(e); });
    this.box.addEventListener("pointerup", (e) => { if (dn && !dn.on) go(e); dn = null; }); this.box.addEventListener("pointercancel", () => dn = null);
    this.box.addEventListener("pointermove", (e) => this.hover(e)); this.box.addEventListener("pointerleave", () => { this.tip.textContent = ""; this.hl?.setAttribute("opacity", 0); }); }
  draw(d) {
    this.d = d; const w = Math.max(260, this.box.clientWidth || 600), h = this.spec.h || 190, L = 46, R = 18, T0 = 28, B = 34, id = "cl" + this.spec.id;
    const fx = d.x.log ? (v) => Math.log(v / d.x.a) / Math.log(d.x.b / d.x.a) : (v) => (v - d.x.a) / (d.x.b - d.x.a);
    const X = (v) => L + fx(v) * (w - L - R), Y = (v) => h - B - (v - d.y.a) / (d.y.b - d.y.a) * (h - B - T0);
    Object.assign(this, { X, w, h, L, R });
    let o = `<svg viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" role="img" aria-label="${this.spec.title}"><clipPath id="${id}"><rect x="${L}" y="${T0 - 6}" width="${w - L - R}" height="${h - B - T0 + 7}"/></clipPath>`;
    for (const b of d.bands || []) { const x0 = X(Math.max(d.x.a, b.a)), x1 = X(Math.min(d.x.b, b.b)); if (x1 - x0 < 1) continue; o += `<rect class="bd ${b.c}" x="${x0}" y="${b.y0 !== undefined ? Y(b.y0) : T0 - 6}" width="${x1 - x0}" height="${b.y1 !== undefined ? Y(b.y1) - Y(b.y0) : h - B - T0 + 6}"/>`; if (b.t && x1 - x0 > b.t.length * 6.2 + 6) o += `<text class="bt" x="${(x0 + x1) / 2}" y="${b.y1 !== undefined ? (Y(b.y0) + Y(b.y1)) / 2 + 4 : T0 + 7}" text-anchor="middle">${b.t}</text>`; }
    for (const t of d.y.t) o += `<line class="gd" x1="${L}" x2="${w - R}" y1="${Y(t)}" y2="${Y(t)}"/><text x="${L - 6}" y="${Y(t) + 4}" text-anchor="end">${d.y.f ? d.y.f(t) : N(t)}</text>`;
    const xt = w < 420 && d.x.t.length > 5 ? d.x.t.filter((_, i) => i % 2 === 0) : d.x.t;
    for (const t of xt) o += `<line class="tk" x1="${X(t)}" x2="${X(t)}" y1="${h - B}" y2="${h - B + 4}"/><text x="${X(t)}" y="${h - B + 16}" text-anchor="middle">${d.x.f ? d.x.f(t) : N(t)}</text>`;
    o += `<text x="${w - R}" y="${h - 3}" text-anchor="end">${d.x.l}</text><text x="${4}" y="${11}">${d.y.l}</text><g clip-path="url(#${id})">`;
    if (d.area) o += `<path class="ar ${d.area.c}" d="M${X(d.area.p[0][0])} ${Y(0)}${d.area.p.map(([a, b]) => `L${X(a).toFixed(1)} ${Y(b).toFixed(1)}`).join("")}L${X(d.area.p[d.area.p.length - 1][0])} ${Y(0)}Z"/>`;
    for (const s of d.s) o += `<path class="ln ${s.c}" d="M${s.p.map(([a, b]) => `${X(a).toFixed(1)} ${Y(b).toFixed(1)}`).join("L")}"/>`;
    for (const l of d.hl || []) o += `<line class="ln ${l.c}" x1="${L}" x2="${w - R}" y1="${Y(l.v)}" y2="${Y(l.v)}"/>`;
    o += `</g>`;
    for (const l of d.hl || []) if (l.t) o += `<text class="halo" x="${w - R - 4}" y="${Y(l.v) - 5}" text-anchor="end">${l.t}</text>`;
    for (const m of d.m || []) o += (this.onDrag && !this.spec.cyc ? `<circle class="grip ${m.c}" cx="${X(clamp(m.x, d.x.a, d.x.b))}" cy="${Y(clamp(m.y, d.y.a, d.y.b))}" r="12"/>` : "") + `<circle class="mk ${m.c}" cx="${X(clamp(m.x, d.x.a, d.x.b))}" cy="${Y(clamp(m.y, d.y.a, d.y.b))}" r="5.5"/>`;
    for (const t of d.tx || []) o += `<text class="halo ${t.c || ""}" x="${X(t.x)}" y="${Y(t.y) - 6}" text-anchor="${t.a || "middle"}">${t.t}</text>`;
    o += `<line class="hl" y1="${T0 - 6}" y2="${h - B}" opacity="0"/><line class="cur" y1="${T0 - 6}" y2="${h - B}" opacity="0"/></svg>`;
    this.box.innerHTML = o; this.hl = this.box.querySelector(".hl"); this.cu = this.box.querySelector(".cur");
    if (d.key) this.box.insertAdjacentHTML("beforeend", `<p class="key">${d.key.map(([c, t]) => `<span><svg width="20" height="8" aria-hidden="true"><path class="ln ${c}" d="M1 4H19"/></svg>${t}</span>`).join("")}</p>`);
  }
  cursor(x) { if (!this.cu) return; const v = this.X(x); this.cu.setAttribute("x1", v); this.cu.setAttribute("x2", v); this.cu.setAttribute("opacity", 1); }
  hover(e) { const d = this.d; if (!d) return; const r = this.box.getBoundingClientRect(), px = clamp(e.clientX - r.left, this.L, this.w - this.R), u = (px - this.L) / (this.w - this.L - this.R), x = d.x.log ? d.x.a * (d.x.b / d.x.a) ** u : d.x.a + u * (d.x.b - d.x.a);
    this.hl.setAttribute("x1", px); this.hl.setAttribute("x2", px); this.hl.setAttribute("opacity", 1);
    this.tip.textContent = `${(d.x.h || d.x.f || N)(x)}: ` + d.s.filter((s) => s.n).map((s) => { let b = s.p[0]; for (const q of s.p) if (Math.abs(q[0] - x) < Math.abs(b[0] - x)) b = q; return `${s.n} ${(d.y.h || N)(b[1])}`; }).join(", "); }
}
const nice = (max, n = 4) => { const r = max / n, p = 10 ** Math.floor(Math.log10(r)), s = [1, 2, 2.5, 5, 10].find((q) => q * p >= r) * p, t = []; for (let v = 0; v <= max * 1.0001 + s * 0.999; v += s) t.push(+v.toPrecision(6)); return t; };
const curve = (a, b, n, fn, log) => Array.from({ length: n + 1 }, (_, i) => { const x = log ? a * (b / a) ** (i / n) : a + (b - a) * i / n; return [x, fn(x)]; });

// --- the six benches
const c_ = (k, sym, min, max, f, log = 0, step = 0) => ({ k, sym, min, max, f, log, step });
const o_ = (k, sym, f, part = "") => ({ k, sym, f, part });
const ALL = [
  { id: "tank", model: M_.tank, book: { f: 1 / (W * Math.sqrt(84e-6 * 300e-12)), L: 84e-6, C: 300e-12, Ri: 200 }, show: (b) => ({ ...b, f: b.f * 1.2 }),
    c: [c_("f", "f", 3e5, 2e6, F.Hz, 1), c_("L", "L", 20e-6, 300e-6, F.H, 1), c_("C", "C", 100e-12, 1e-9, F.F, 1), c_("Ri", "R_i", 10, 1000, F.O, 1)],
    o: [o_("f0", "f_0", F.Hz), o_("Z0", "Z_0", F.O), o_("QL", "Q_L", N), o_("X", "X", F.O), o_("psi", "ψ", F.deg), o_("Im", "I_m", F.A), o_("VL", "V_{Lm}", F.V), o_("VC", "V_{Cm}", F.V), o_("Po", "P", F.W), o_("eta", "η", F.pc)],
    plots: [{ title: T.six[0], k: "f", d: (s, o, B) => { const g = (S) => curve(3e5, 2e6, 240, (f) => M_.tank({ ...S, f }).Im, 1), top = nice(Math.max(100 / o.R, 0.5)); return { x: { a: 3e5, b: 2e6, log: 1, t: [3e5, 5e5, 7e5, 1e6, 1.5e6, 2e6], f: (v) => N(v / 1e6), h: F.Hz, l: T.ax.MHz }, y: { a: 0, b: top[top.length - 1], t: top, l: T.six[1], h: F.A }, s: [{ c: "bk", p: g(B), n: T.leg.bk.toLowerCase() }, { c: "i", p: g(s), n: T.leg.now }], m: [{ x: s.f, y: o.Im, c: "i" }], key: [["i", T.leg.you], ["bk", T.leg.bk]] }; } }] },
  { id: "hb", model: M_.hb, book: { f: 110e3, Ri: HB.Ri, Vi: 100, parts: 0 }, show: (b) => ({ ...b, f: 104.376e3 / HB.fr }),
    c: [c_("f", "f", 70e3, 180e3, F.Hz, 1), c_("Ri", "R_i", 3, 200, F.O, 1), c_("Vi", "V_I", 50, 200, F.V, 0, 1), { k: "parts", sym: "r", sw: 1 }],
    o: [o_("f0", "f_0", F.Hz), o_("QL", "Q_L", N), o_("psi", "ψ", F.deg), o_("Im", "I_m", F.A), o_("Po", "P", F.W), o_("Pr", "P_r", F.W), o_("Ii", "I_I", F.A), o_("VC", "V_{Cm}", F.V), o_("eta", "η", F.pc)],
    plots: [
      { title: T.six[2], cyc: 1, h: 220, d: (s, o) => { const k = s.Vi / Math.max(o.Im, 0.01) * 0.75, a = ((o.psi * rad) + W) % W, z = -s.Vi * 1.32, y1 = -s.Vi * 1.02, bd = [], p = o.psi * rad; const seg = p >= 0 ? [[0, p, "D₁"], [p, PI, "Q₁"], [PI, PI + p, "D₂"], [PI + p, W, "Q₂"]] : [[0, PI + p, "Q₁"], [PI + p, PI, "D₁"], [PI, W + p, "Q₂"], [W + p, W, "D₂"]]; for (const [u, v, t] of seg) bd.push({ a: u, b: v, t, c: t[0] === "D" ? "dd" : "qq", y0: y1, y1: z }); return { x: { a: 0, b: W, t: [0, PI / 2, PI, 1.5 * PI, W], f: (v) => N(v * 180 / PI) + "°", l: T.ax.angle }, y: { a: z, b: s.Vi * 1.12, t: [-s.Vi * 0.75, 0, s.Vi * 0.75], f: (v) => N(v / k), l: T.six[3].replace("V_I", F.V(s.Vi)), h: N }, bands: bd, s: [{ c: "v", p: [[0, 0], [0, s.Vi], [PI, s.Vi], [PI, 0], [W, 0]] }, { c: "i", p: curve(0, W, 160, (t) => o.Im * k * Math.sin(t - p)) }], key: [["v", T.six[4]], ["i", T.six[5]]] }; } },
      { title: T.six[6], k: "f", d: (s, o, B) => { const g = (S) => curve(7e4, 18e4, 240, (f) => M_.hb({ ...S, f }).Po, 1), top = nice(Math.max(o.Pmax, 60)); return { x: { a: 7e4, b: 18e4, log: 1, t: [7e4, 9e4, 11e4, 13e4, 15e4, 18e4], f: (v) => N(v / 1e3), h: F.Hz, l: T.ax.kHz }, y: { a: 0, b: top[top.length - 1], t: top, l: T.six[7], h: F.W }, bands: [{ a: 7e4, b: o.f0, c: "bad", t: T.six[8] }], s: [{ c: "bk", p: g(B), n: T.leg.bk.toLowerCase() }, { c: "i", p: g(s), n: T.leg.now }], m: [{ x: s.f, y: o.Po, c: "i" }], key: [["i", T.leg.you], ["bk", T.leg.bk]] }; } }] },
  { id: "sw", model: M_.sw, book: { Vi: 350, f: 1e5, C25: 220e-12, below: 1 }, show: (b) => ({ ...b, Vi: 175 }),
    c: [c_("Vi", "V_I", 50, 500, F.V, 0, 1), c_("f", "f", 2e4, 1e6, F.Hz, 1), c_("C25", "C_{ds(25V)}", 50e-12, 600e-12, F.F, 1), { k: "below", sym: "", sw: 1, rev: 1 }],
    o: [o_("Cds", "C_{ds}", F.F), o_("Q", "Q_j", F.C), o_("WI", "W_I", F.J), o_("Wj", "W_j", F.J), o_("Pon", "P_{on}", F.W), o_("Pch", "P_{ch}", F.W), o_("Psw", "P_{sw}", F.W)],
    plots: [{ title: T.six[9], k: "Vi", d: (s, o, B) => { const cv = (S) => (v) => S.C25 * Math.sqrt((25 + 0.57) / (v + 0.57)) * 1e12, top = nice(Math.max(s.C25 * 1e12 * 2.4, 300)); return { x: { a: 0, b: 500, t: [0, 100, 200, 300, 400, 500], f: N, h: F.V, l: T.six[10] }, y: { a: 0, b: top[top.length - 1], t: top, l: T.six[11], h: (v) => N(v) + " pF" }, area: { c: "v", p: curve(0, s.Vi, 200, cv(s)) }, s: [{ c: "bk", p: curve(0, 500, 250, cv(B)), n: T.leg.bk.toLowerCase() }, { c: "v", p: curve(0, 500, 250, cv(s)), n: T.leg.now }], m: [{ x: s.Vi, y: o.Cds * 1e12, c: "v" }], key: [["v", T.leg.you], ["bk", T.leg.bk]] }; } }] },
  { id: "rect", model: M_.rect, book: { Vo: 5, Io: 20, VF: 0.5, RF: 0.025 }, show: (b) => ({ ...b, Vo: 50, Io: 2 }),
    c: [c_("Vo", "V_O", 2, 100, F.V, 1), c_("Io", "I_O", 0.5, 30, F.A, 1), c_("VF", "V_F", 0, 1, F.V, 0, 0.01), c_("RF", "R_F", 0, 0.1, F.O, 0, 0.001)],
    o: [o_("Po", "P_O", F.W), o_("PD", "P_D", F.W), o_("PC", "P_{rC}", F.W), o_("IDM", "I_{DM}", F.A), o_("eta", "η_R", F.pc), o_("Ri", "R_i", F.O), o_("MVR", "M_{VR}", N)],
    bar: { title: T.six[12], p: [["ok", T.six[13], "Po"], ["h1", T.six[14], "Pvf"], ["h2", T.six[15], "Prf"], ["h3", T.six[16], "PC"], ["h4", T.six[17], "Ptr"]] }, plots: [] },
  { id: "ripple", model: (s) => { const o = M_.ripple(s); o.need = M_.ripple.Cmin({ ...s, Vr: 0.07 }); return o; }, book: { Cf: 6.9e-6, rC: 0.03, f: 1e6, Io: 0.4 }, show: (b) => ({ ...b, Cf: 13.8e-6 }),
    c: [c_("Cf", "C_f", 1e-6, 50e-6, F.F, 1), c_("rC", "r_C", 0, 0.1, F.O, 0, 0.001), c_("f", "f", 1e5, 2e6, F.Hz, 1), c_("Io", "I_O", 0.05, 2, F.A, 1)],
    o: [o_("VE", "V_{rESR}", F.V), o_("VC", "V_C", F.V), o_("Vr", "V_r", F.V), o_("pp", "", F.V), o_("need", "C_{min}", F.F)],
    plots: [{ title: T.six[18], cyc: 1, h: 230, d: (s, o) => { const p = (v) => v.filter((_, i) => i % 4 === 0).map((y, i) => [i * 4 / 720 * W, y * 1e3]), hi = Math.max(40, ...o.tot.map((v) => Math.abs(v) * 1100)), t = nice(hi, 2); const T1 = t[t.length - 1]; return { x: { a: 0, b: W, t: [0, PI / 2, PI, 1.5 * PI, W], f: (v) => N(v * 180 / PI) + "°", l: T.ax.angle }, y: { a: -T1, b: T1, t: [...t.slice(1).map((v) => -v).reverse(), ...t], l: T.six[19], h: (v) => N(v) + " mV" }, s: [{ c: "h", p: p(o.es), n: T.six[20] }, { c: "v", p: p(o.vc), n: T.six[21] }, { c: "i", p: p(o.tot), n: T.six[22] }], key: [["i", T.six[23]], ["h", T.six[24]], ["v", T.six[21]]] }; } }] },
  { id: "src", model: M_.src, book: { f: 110e3, RL: 200, Vi: 180 }, show: (b) => ({ ...b, RL: 1000 }),
    c: [c_("f", "f", 80e3, 300e3, F.Hz, 1), c_("RL", "R_L", 50, 5000, F.O, 1), c_("Vi", "V_I", 120, 240, F.V, 0, 1)],
    o: [o_("Vo", "V_O", F.V), o_("Io", "I_O", F.A), o_("Ri", "R_i", F.O), o_("QL", "Q_L", N), o_("Im", "I_m", F.A), o_("VC", "V_{Cm}", F.V), o_("Po", "P_O", F.W), o_("eta", "η", F.pc)],
    plots: [{ title: T.six[25], h: 220, k: "f", d: (s, o, B) => { const g = (S) => curve(8e4, 3e5, 260, (f) => M_.src({ ...S, f }).Vo, 1); return { x: { a: 8e4, b: 3e5, log: 1, t: [8e4, 1e5, 125e3, 160e3, 2e5, 25e4, 3e5], f: (v) => N(v / 1e3), h: F.Hz, l: T.ax.kHz }, y: { a: 0, b: 250, t: [0, 50, 100, 150, 200, 250], l: T.six[26], h: F.V }, bands: [{ a: 8e4, b: 1e5, c: "bad", t: T.avoid }], hl: [{ v: 100, c: "tg", t: T.six[27] }], s: [{ c: "bk", p: g(B), n: T.leg.bk.toLowerCase() }, { c: "i", p: g(s), n: T.leg.now }], m: [{ x: s.f, y: o.Vo, c: "i" }], key: [["i", T.leg.you], ["bk", T.leg.bk]] }; } }] },
];

//@benches2
// --- join the remaining chapters to the first six
{ const old = { tank: 6, hb: 6, sw: 6, rect: 2, ripple: 2, src: 15 }; ALL.forEach((D) => D.ch = old[D.id]);
  for (const D of B2) { const S = T.p3[D.id], g = layBoard({ ...D.fig, alt: (s, o) => `${S.title}. ${S.say(s, o)}` });
    T.p[D.id] = { ...S, c: { ...T.CN, ...S.c }, o: { ...T.ON, ...S.o } }; T.goals[D.id] = S.goals; IDS[D.id] = g.ids; FIGS[D.id] = g.spec; GRAB[D.id] = D.grab; SHOW[D.id] = D.see; MARK[D.id] = D.mark; GOALS[D.id] = D.goals;
    const seen = []; for (const i of g.ids) if (i && !seen.includes(i)) seen.push(i); T.part[D.id] = Object.fromEntries(seen.filter((i) => i !== "C_t").map((i) => [i, S.part?.[i] || T.PN[i] || [i, ""]]));
    ALL.push({ ...D, plots: D.plots(S.pl || []), bar: D.bar && { title: S.bar.title, p: D.bar.map(([c, k], i) => [c, S.bar.l[i], k]) } }); } }
// setting that brings the DC output back to its target, on the soft-switching side; null when out of reach
const regulate = (D, s) => { const k = D.regK || "f", c = D.c.find((x) => x.k === k), g = (v) => D.model({ ...s, [k]: v }), o = D.model(s); let a = c.min, b = c.max; if (k === "f") { if (D.regDown) { a = o.f0; b = c.min; } else a = Math.max(c.min, o.fr || o.f0 || c.min); }
  const at = (i) => c.log ? a * (b / a) ** (i / 300) : a + (b - a) * i / 300; for (let i = 0; i < 300; i++) { const x = at(i), y = at(i + 1), u = g(x), v = g(y); if (u.psi !== undefined && k === "f" && !D.regDown && u.psi < 0) continue; if ((u.Vo - D.reg) * (v.Vo - D.reg) <= 0) return bis((z) => g(z).Vo - D.reg, x, y, 40); } return null; };

// --- page
const $ = (h) => { const t = document.createElement("template"); t.innerHTML = h.trim(); return t.content.firstElementChild; };
const main = document.querySelector("main"), navc = document.querySelector("nav .cur-");
const home = $(`<div id="home"><header>${T.intro}<p class="safe">${T.safety}</p></header>${T.groups.map((g) => `<section class="grp"><h2>${g.t}</h2><p>${g.s}</p><ol>${g.ids.map((id) => { const n = ALL.findIndex((D) => D.id === id), D = ALL[n]; return `<li><a href="#${id}"><b class="no">${n + 1}</b><span class="tt-">${T.p[id].title}<small>${T.chapter(D.ch)}. ${T.p[id].nav}</small></span><span class="gc-" data-id="${id}"></span></a></li>`; }).join("")}</ol></section>`).join("")}</div>`);
main.append(home);
const toP = (c, v) => c.log ? Math.log(v / c.min) / Math.log(c.max / c.min) * 2000 : v, fromP = (c, p) => c.log ? c.min * (c.max / c.min) ** (p / 2000) : +p;
const DONE = new Set(); try { JSON.parse(localStorage.getItem("rcb-goals") || "[]").forEach((x) => DONE.add(x)); } catch {}
const save = () => { try { localStorage.setItem("rcb-goals", JSON.stringify([...DONE])); } catch {} };
const count = (id) => GOALS[id].filter((_, i) => DONE.has(id + i)).length;
const tally = () => { BENCH.forEach((b) => b.tally()); home.querySelectorAll(".gc-").forEach((e) => { const n = count(e.dataset.id), t = GOALS[e.dataset.id].length; e.textContent = n ? (n === t ? "✓ " : "") + `${n}/${t}` : ""; e.classList.toggle("full", n === t); }); };
const BENCH = [], still = matchMedia("(prefers-reduced-motion: reduce)");
function game(b, t) {
  const g = T.game, el = $(`<div class="game"><h3>${g.h}</h3><p>${g.p}</p><div class="gb"><button type="button" class="g1">${g.start}</button><button type="button" class="g2">${g.auto}</button></div>
    <div class="live" hidden><dl><div><dt>${g.out}</dt><dd class="gv"></dd></div><div><dt>${g.load}</dt><dd class="gl"></dd></div><div><dt>${g.sup}</dt><dd class="gs"></dd></div></dl><p class="gt"></p></div>
    <div class="ct gf"><label for="src-g">${t.c.f} ${M("$f$")}</label><output></output><input type="range" id="src-g" min="0" max="2000" step="1"></div><div class="gc"></div>
    <p class="gm" role="status">${g.tip}</p><p class="cap">${g.note}</p></div>`);
  b.el.querySelector(".theory").previousElementSibling.before(el);
  const q = (s) => el.querySelector(s), fi = q("#src-g"), fc = b.D.c.find((c) => c.k === "f"), P = new Plot(q(".gc"), { title: g.title, h: 210, id: "game" });
  const best = { me: null, ctl: null }, tr = { me: [], ctl: [] }; let run = null;
  const draw = () => P.draw({ x: { a: 0, b: GAME.T, t: [0, 10, 20, 30, 40], h: (x) => N(x) + " s", l: g.time + ", s" }, y: { a: 60, b: 180, t: [60, 80, 100, 120, 140, 160, 180], l: T.six[26], h: F.V }, bands: [{ a: 0, b: GAME.T, c: "good", y0: 105, y1: 95 }], s: [{ c: "v", p: tr.ctl.length ? tr.ctl : [[0, 100]], n: tr.ctl.length ? g.ctl : "" }, { c: "i", p: tr.me.length ? tr.me : [[0, 100]], n: tr.me.length ? g.me : "" }], key: [["i", g.me], ["v", g.ctl]] });
  const syncF = () => { fi.value = toP(fc, run ? run.f : b.s.f); fi.style.setProperty("--p", fi.value / 20 + "%"); fi.previousElementSibling.textContent = F.Hz(run ? run.f : b.s.f); fi.setAttribute("aria-valuetext", F.Hz(run ? run.f : b.s.f)); };
  fi.addEventListener("input", () => { const f = fromP(fc, +fi.value); if (run) { if (run.who === "me") run.f = f; syncF(); } else { b.s = { ...b.s, f }; b.render(); b.goals(); syncF(); } });
  const lock = (y) => { for (const k in b.inputs) b.inputs[k].disabled = y; b.el.querySelectorAll(".reg,.rst,.flt button").forEach((x) => x.disabled = y); };
  const end = (full) => { const r = run; run = null; b.over = null; lock(false); b.s = { ...b.D.book }; b.render(); syncF(); q(".live").hidden = true; q(".g1").textContent = tr.me.length ? g.again : g.start; q(".g2").textContent = g.auto; q(".g1").disabled = q(".g2").disabled = false; fi.disabled = false; if (full) { best[r.who] = Math.round(r.ok / r.t * 100); q(".gm").textContent = g.after(best.me, best.ctl); } else q(".gm").textContent = g.tip; draw(); };
  const start = (who) => { if (b.fault) b.fault_(""); lock(true); tr[who] = [[0, 100]]; run = { who, t: 0, ok: 0, v: 100, f: 110e3, c: { i: 110e3 }, last: 0, dr: 0 }; fi.disabled = who === "ctl"; q(".live").hidden = false; q(who === "me" ? ".g1" : ".g2").textContent = g.stop; q(who === "me" ? ".g2" : ".g1").disabled = true; q(".gm").textContent = g.tip; if (who === "me") fi.focus({ preventScroll: true }); if (innerWidth < 860) q(".gb").scrollIntoView({ behavior: still.matches ? "auto" : "smooth", block: "start" }); requestAnimationFrame(step); };
  const step = (now) => { const r = run; if (!r) return; const dt = r.last ? Math.min((now - r.last) / 1000, 0.1) : 0; r.last = now; r.t += dt;
    if (r.t >= GAME.T) return end(true);
    const RL = GAME.load(r.t), Vi = GAME.vin(r.t); if (r.who === "ctl") r.f = GAME.auto(r.c, r.v, dt);
    r.v += (M_.src({ Vi, f: r.f, RL }).Vo - r.v) * (1 - Math.exp(-dt / GAME.tau)); const ok = Math.abs(r.v - 100) <= GAME.tol; if (ok) r.ok += dt;
    if (now - r.dr > 90) { r.dr = now; tr[r.who].push([r.t, r.v]); b.over = { Vo: r.v }; b.s = { f: r.f, RL, Vi }; if (b.vis) b.render(); draw(); syncF(); q(".gv").textContent = r.v.toFixed(1) + " V"; q(".gv").className = "gv " + (ok ? "in" : "outr"); q(".gl").textContent = F.O(RL); q(".gs").textContent = Math.round(Vi) + " V"; q(".gt").textContent = `${g.left(Math.ceil(GAME.T - r.t))}. ${g.score(Math.round(r.ok / Math.max(r.t, 0.01) * 100))}`; }
    requestAnimationFrame(step); };
  q(".g1").addEventListener("click", () => run ? end(false) : start("me")); q(".g2").addEventListener("click", () => run ? end(false) : start("ctl"));
  b.gone = () => { run = null; }; b.after = () => { syncF(); draw(); }; b.sync = () => { if (!run) syncF(); };
}
const make = (ix) => { const D = ALL[ix];
  const t = T.p[D.id], n = ix + 1, B = D.model(D.book);
  const ctl = D.c.map((c) => c.sw ? `<fieldset class="sw"><legend>${t.c[c.k]}</legend>${(c.rev ? [1, 0] : [0, 1]).map((v, i) => `<label><input type="radio" name="${D.id}-${c.k}" value="${v}"><span>${t.sw[c.k][i]}</span></label>`).join("")}</fieldset>` : `<div class="ct"><label for="${D.id}-${c.k}">${t.c[c.k]}\u00a0${M(`$${c.sym}$`)}</label><output for="${D.id}-${c.k}"></output><input type="range" id="${D.id}-${c.k}" min="${c.log ? 0 : c.min}" max="${c.log ? 2000 : c.max}" step="${c.log ? 1 : c.step}"></div>`).join("");
  const quiz = (cls, q) => `<div class="qz ${cls}" role="group">${q.a.map((a, i) => `<button type="button" data-i="${i}">${M(a)}</button>`).join("")}</div><div class="fb" aria-live="polite"></div>`;
  const el = $(`<section class="prob" id="${D.id}">
    <h2><span class="num">${n}</span>${t.title}</h2><p class="ref">${T.chapter(D.ch)}. ${t.ref}</p><p class="story">${M(t.story)}</p>
    <h3>${T.hPredict}</h3><p>${M(t.q)}</p>${quiz("pre", t)}
    <h3>${T.hBench}</h3>
    <div class="bench"><div class="col"><div class="see"><figure class="plate"><div class="fig"></div><p class="say" aria-live="off"></p></figure><div class="insp"><p class="how">${T.how}</p><div class="chips" role="group" aria-label="${T.look}">${Object.entries(T.part[D.id]).map(([k, v]) => `<button type="button" data-p="${k}" aria-pressed="false">${k === "n:1" ? "n:1" : M(`$${(LAB[k] || k).replace(/_(.+)$/, "_{$1}")}$`)}<span class="sr"> ${v[0]}</span></button>`).join("")}</div><div class="card" aria-live="polite"></div></div><p class="cap">${t.cap} ${D.id === "sw" ? "" : T.slow}</p><p class="chg" role="status">${T.hintLine}</p></div>
      <div class="plots"></div></div><div class="col"><div class="do">${ctl}${D.id === "src" || D.reg ? `<button type="button" class="reg">${t.reg || T.regb(F.V(D.reg))}</button><p class="regn" role="status"></p>` : ""}<button type="button" class="rst">${T.reset}</button></div>
      <div class="read"><p class="warn" role="status" hidden></p><table><thead><tr><th scope="col">${T.qty}</th><th scope="col">${T.now}</th><th scope="col">${t.bkh || T.book}</th></tr></thead><tbody>${D.o.map((o) => `<tr data-k="${o.k}"><th scope="row">${t.o[o.k]}${o.sym ? "\u00a0" : ""}${o.sym ? M(`$${o.sym}$`) : ""}</th><td class="nw"></td><td>${o.f(B[o.k])}</td></tr>`).join("")}</tbody></table></div></div></div>
    ${FAULT[D.id] ? `<h3>${T.hFault}</h3><p>${T.faultIntro}</p><div class="flt"><button type="button" data-f="short">${T.fshort}</button><button type="button" data-f="open">${T.fopen}</button><button type="button" data-f="">${T.ffix}</button></div><p class="fmsg" role="status"></p>` : ""}
    <h3>${T.hGoals}</h3><ol class="goals">${T.goals[D.id].map(([g, h]) => `<li><span class="tk-" aria-hidden="true"></span><div><p>${M(g)} <b class="dn"></b></p><details><summary>${T.hint}</summary><p>${M(h)}</p></details></div></li>`).join("")}</ol>
    <h3>${T.hTheory}</h3><div class="theory"><div class="tt">${M(t.th)}</div><aside><h4>${T.hParts}</h4><dl>${t.sy.map(([a, b]) => `<div><dt>${M(a)}</dt><dd>${M(b)}</dd></div>`).join("")}</dl></aside></div>
    <h3>${T.hWork}</h3><table class="wk"><tbody></tbody></table><p class="wkn" hidden></p><p class="bk">${M(t.bk)}</p>
    <h3>${T.hCheck}</h3><p class="ref">${t.ck.ref}</p><p>${M(t.ck.q)}</p>${quiz("chk", t.ck)}
  </section>`);
  const P0 = ALL[ix - 1], N0 = ALL[ix + 1];
  el.append($(`<div class="recap">${M(T.recap[D.id] || `<h3>${T.hRecap}</h3><ul>${(t.rc || T.rc0[D.id]).map((x) => `<li>${x}</li>`).join("")}</ul>`)}</div>`), $(`<div class="pn">${P0 ? `<a href="#${P0.id}"><small>${T.prev}</small>${ix}. ${T.p[P0.id].title}</a>` : `<a href="#contents"><small>${T.prev}</small>${T.home}</a>`}${N0 ? `<a href="#${N0.id}" class="nx"><small>${T.next}</small>${ix + 2}. ${T.p[N0.id].title}</a>` : `<a href="#contents" class="nx"><small>${T.next}</small>${T.home}</a>`}</div>`));
  main.append(el);

  const fig = new Figure(el.querySelector(".fig"), FIGS[D.id]), q = (s) => el.querySelector(s), warn = q(".warn"), chg = q(".chg");
  fig.mark = MARK[D.id]; fig.o0 = B; fig.ids = IDS[D.id]; fig.grab = GRAB[D.id];
  const plots = D.plots.map((p, i) => { const d = document.createElement("div"); q(".plots").append(d); return new Plot(d, { ...p, id: D.id + i }); });
  let bars; if (D.bar) { bars = $(`<div class="plot bars"><p class="pt">${D.bar.title}</p><div></div><p class="key">${D.bar.p.map(([c, l]) => `<span><i class="sq ${c}"></i>${l}</span>`).join("")}</p></div>`); q(".plots").append(bars); }
  const b = { D, el, fig, plots, s: { ...D.book, ...KEEP[D.id] }, o: B, vis: false };
  const inputs = Object.fromEntries(D.c.filter((c) => !c.sw).map((c) => [c.k, el.querySelector(`#${D.id}-${c.k}`)]));
  const render = () => {
    const s = b.s, o = b.o = D.model(b.fault ? { ...s, [FAULT[D.id]]: b.fault === "short" ? 1e-3 : 1e9 } : s); if (b.over) o.Vo = b.over.Vo;
    fig.dead = b.fault === "open" || b.blown; if (b.fault) faulty(o);
    for (const c of D.c) if (c.sw) el.querySelector(`input[name="${D.id}-${c.k}"][value="${s[c.k]}"]`).checked = true; else { const i = inputs[c.k], v = c.f(s[c.k]); i.value = toP(c, s[c.k]); i.setAttribute("aria-valuetext", v); i.previousElementSibling.textContent = v; i.style.setProperty("--p", (i.value - i.min) / (i.max - i.min) * 100 + "%"); }
    for (const r of D.o) { const tr = el.querySelector(`tr[data-k="${r.k}"]`), nw = o[r.k], bk = B[r.k], tx = r.f(nw), same = tx === r.f(bk); tr.querySelector(".nw").innerHTML = `${tx}<span class="ar" aria-hidden="true">${same ? "" : nw > bk ? "▲" : "▼"}</span>`; tr.classList.toggle("dif", !same); }
    fig.update(s, o); q(".say").textContent = t.say(s, o);
    inspect(); b.sync?.();
    const w = t.warn && !b.fault ? t.warn(s, o) : ""; warn.hidden = !w; warn.textContent = w;
    q(".wk tbody").innerHTML = t.wk(s, o).map(([a, e, r]) => `<tr><th scope="row">${a}</th><td>${M(e)}</td><td class="rs">${r}</td></tr>`).join("");
    const nn = t.wkNote ? t.wkNote(s, o) : ""; q(".wkn").hidden = !nn; q(".wkn").textContent = nn;
    plots.forEach((p) => p.draw(p.spec.d(s, o, D.book, D.model)));
    if (bars) bars.children[1].innerHTML = [[T.now, o], [T.book, B]].map(([l, z]) => `<div class="br"><span>${l}</span><div role="img" aria-label="${D.bar.p.map(([, m, k]) => `${m} ${F.pc(z[k] / z.Pi)}`).join(", ")}">${D.bar.p.map(([c, m, k]) => { const f = z[k] / z.Pi * 100; return `<i class="${c}" style="width:${f}%" title="${m}: ${F.W(z[k])}">${f > 9 ? Math.round(f) + "%" : ""}</i>`; }).join("")}</div></div>`).join("");
  };
  let base = null, timer;
  const faulty = (o) => { const m = q(".fmsg"); if (o.Im > FUSE) b.blown = true; m.textContent = b.blown ? T.fr.blown(F.A(b.peak = Math.max(b.peak || 0, o.Im))) : b.fault === "short" ? T.fr.short(F.A(o.Im)) : T.fr.open("", D.id === "src" ? T.fr.openV(F.V(o.Vo)) : ""); m.classList.toggle("bad", !!b.blown); };
  const fault = (f) => { b.fault = f || null; b.blown = false; b.peak = 0; el.querySelectorAll(".flt button[data-f]").forEach((x) => x.dataset.f && x.setAttribute("aria-pressed", x.dataset.f === f)); if (!f) q(".fmsg").textContent = ""; inputs[FAULT[D.id]].disabled = !!f; el.classList.toggle("faulted", !!f); render(); };
  q(".flt")?.addEventListener("click", (e) => { const x = e.target.closest("button"); if (x) fault(x.dataset.f); });
  const inspect = () => { const id = fig.sel, c = q(".card"); if (!id) { c.innerHTML = ""; return; } const [nm, tx] = t0[id], k = GRAB[D.id][id]; c.innerHTML = `<p><b>${nm}.</b> ${tx} ${k ? T.drag(t.c[k]) : T.fixed}</p><p class="vals">${k ? `<span>${t.c[k]} <b>${D.c.find((x) => x.k === k).f(b.s[k])}</b></span>` : ""}${(SHOW[D.id][id] || []).map((r) => { const z = D.o.find((x) => x.k === r); return z ? `<span>${t.o[r]} <b>${z.f(b.o[r])}</b></span>` : ""; }).join("")}</p>`; };
  const t0 = T.part[D.id], pick = (id) => { fig.sel = fig.sel === id ? null : id; el.querySelectorAll(".chips button").forEach((x) => x.setAttribute("aria-pressed", x.dataset.p === fig.sel)); fig.update(b.s, b.o); inspect(); };
  q(".chips").addEventListener("click", (e) => { const x = e.target.closest("button"); if (x) pick(x.dataset.p); });
  { let d = null; const sv = fig.svg;
    sv.addEventListener("pointerdown", (e) => { const g = e.target.closest("[data-part]"); if (!g || e.button) return; const id = g.dataset.part, k = GRAB[D.id][id], c = k && D.c.find((x) => x.k === k); d = { id, c, x: e.clientX, p: c && toP(c, b.s[k]), mv: false }; });
    sv.addEventListener("pointermove", (e) => { if (!d) return; const dx = e.clientX - d.x; if (!d.mv && Math.abs(dx) > 5) { d.mv = true; sv.setPointerCapture(e.pointerId); if (d.c && fig.sel !== d.id) pick(d.id); } if (d.mv && d.c && !inputs[d.c.k].disabled) { const lo = d.c.log ? 0 : d.c.min, hi = d.c.log ? 2000 : d.c.max, st = d.c.log ? 1 : d.c.step; set(d.c.k, fromP(d.c, clamp(Math.round((d.p + dx / 260 * (hi - lo)) / st) * st, lo, hi))); } });
    sv.addEventListener("pointerup", () => { if (d && !d.mv) pick(d.id); d = null; }); sv.addEventListener("pointercancel", () => d = null); }
  plots.forEach((p) => { if (p.spec.k) p.onDrag = (x) => { const c = D.c.find((c) => c.k === p.spec.k); if (!inputs[c.k].disabled) set(c.k, clamp(c.log ? x : Math.round(x), c.min, c.max)); }; else if (p.spec.cyc) p.onDrag = (x) => { stopMotion(); ph = Math.min(x, W - 0.001); paint(0); }; if (p.onDrag) p.el.classList.add("dragme"); p.el.querySelector(".pt").insertAdjacentHTML("beforeend", ` <span class="dh">${p.spec.cyc ? T.scrub : p.spec.k ? T.dragdot : ""}</span>`); });
  const goals = () => { if (b.fault || b.over) return; GOALS[D.id].forEach((g, i) => { if (!DONE.has(D.id + i) && g(b.s, b.o)) { DONE.add(D.id + i); save(); q(`.goals li:nth-child(${i + 1})`).classList.add("just"); tally(); } }); };
  b.tally = () => { const li = [...el.querySelectorAll(".goals li")]; let n = 0; li.forEach((x, i) => { const y = DONE.has(D.id + i); n += y; x.classList.toggle("done", y); if (!y) x.classList.remove("just"); x.querySelector(".dn").textContent = y ? T.done : ""; }); };
  b.fault_ = fault;
  const report = (k, from) => {
    const s0 = from, o0 = D.model(s0), up = [], dn = [], eq = [], name = (r) => r.sym ? M(`$${r.sym}$`) : t.o[r.k].toLowerCase();
    for (const r of D.o) { const a = o0[r.k], z = b.o[r.k], e = Math.max(Math.abs(a), Math.abs(z)); (r.f(a) === r.f(z) || Math.abs(z - a) < 0.002 * e ? eq : z > a ? up : dn).push(name(r)); }
    const ch = D.c.filter((c) => b.s[c.k] !== s0[c.k]);
    const head = ch.map((c) => c.sw ? `${t.c[c.k]}: ${t.sw[c.k][c.rev ? 1 - b.s[c.k] : b.s[c.k]]}.` : (b.s[c.k] > s0[c.k] ? T.raised : T.lowered)(t.c[c.k], c.f(b.s[c.k]))).join(" "), why = ch.map((c) => t.why[c.k]).join(" ");
    const pt = (l, a) => a.length ? `<span class="nbg"><b>${l}</b> ${a.join(", ")}.</span> ` : "";
    chg.innerHTML = `${head} ${pt("▲ " + T.up, up)}${pt("▼ " + T.down, dn)}${pt("＝ " + T.same, eq)}<br>${M(why)}`;
  };
  const set = (k, v) => { if (!base) base = { ...b.s }; clearTimeout(timer); timer = setTimeout(() => base = null, 900); b.s = { ...b.s, [k]: v }; render(); if (b.s[k] !== base[k]) report(k, base); goals(); };
  for (const c of D.c) if (c.sw) el.querySelectorAll(`input[name="${D.id}-${c.k}"]`).forEach((i) => i.addEventListener("change", () => { base = null; set(c.k, +i.value); })); else inputs[c.k].addEventListener("input", () => set(c.k, fromP(c, inputs[c.k].value)));
  const glide = (to, k) => { const from = { ...b.s }, t0 = performance.now(), dur = still.matches ? 0 : 900; const step = (now) => { const u = dur ? clamp((now - t0) / dur, 0, 1) : 1, e = u * u * (3 - 2 * u), s = { ...to }; for (const c of D.c) if (!c.sw) s[c.k] = c.log ? from[c.k] * (to[c.k] / from[c.k]) ** e : from[c.k] + (to[c.k] - from[c.k]) * e; b.s = u === 1 ? { ...to } : s; render(); if (u < 1) requestAnimationFrame(step); else if (k) report(k, from); }; requestAnimationFrame(step); };
  q(".rst").addEventListener("click", () => { base = null; b.s = { ...D.book }; if (b.fault) fault(""); render(); chg.textContent = T.atBook; const r = q(".regn"); if (r) r.textContent = ""; });
  q(".reg")?.addEventListener("click", () => { if (b.fault) fault(""); const m = q(".regn"); if (D.reg) { const v = regulate(D, b.s); m.textContent = v === null ? T.noreg2 : ""; if (v !== null) glide({ ...b.s, [D.regK || "f"]: v }, D.regK || "f"); return; } const f = M_.src.regulate(b.s, 100); if (f === null) { m.textContent = t.noreg; return; } m.textContent = f > 3e5 ? t.farreg(F.Hz(f)) : ""; glide({ ...b.s, f: Math.min(f, 3e5) }, "f"); });
  for (const [cls, z] of [[".pre", t], [".chk", t.ck]]) { const g = q(cls), fb = g.nextElementSibling; g.addEventListener("click", (e) => { const bt = e.target.closest("button"); if (!bt) return; const i = +bt.dataset.i, ok = i === z.ok; g.querySelectorAll("button").forEach((x, j) => { x.classList.toggle("yes", j === z.ok); x.classList.toggle("no", j === i && !ok); x.setAttribute("aria-pressed", j === i); });
    fb.innerHTML = `<p><b>${ok ? T.right : `${T.wrong} ${T.also} ${M(z.a[z.ok])}.`}</b> ${M(z.fb)}</p>${cls === ".pre" ? `<button type="button" class="shw">${T.show}</button>` : ""}`; }); }
  el.addEventListener("click", (e) => { if (!e.target.closest(".shw")) return; b.s = { ...D.book }; if (b.fault) fault(""); const to = D.show(D.book), k = D.c.find((c) => to[c.k] !== D.book[c.k]).k; q(".bench").scrollIntoView({ behavior: still.matches ? "auto" : "smooth", block: "start" }); glide(to, k); });
  b.render = render; b.inputs = inputs; b.goals = goals; BENCH.push(b);
  if (D.id === "src") game(b, t);
  io.observe(fig.el); render(); b.tally(); b.after?.(); return b;
};

// --- motion
const dark = matchMedia("(prefers-color-scheme: dark)"), btn = document.querySelector("#motion");
let on = !still.matches, ph = 1.1, last = 0, raf = 0;
const lvl = (b) => { const e = b.fig.parts.querySelector("[data-level]"); if (!e) return; const s = b.s, o = b.o, i = Math.round((ph % W) / W * 720), r = sizeOf(s.Cf, 6.9e-6, 17, 0.2, 0.7, 1.5) + 0.3, h = sizeOf(s.Cf, 6.9e-6, 44, 0.2, 0.7, 1.35); e.setAttribute("d", sideArc(0, 6, r, clamp(h * 0.55 + o.tot[i] * 1e3 * 0.28, 5, h - 4), b.fig.P, 40)); };
const paint = (dt) => { for (const b of BENCH) if (b.vis) { b.fig.frame(ph, dt); lvl(b); b.plots.forEach((p) => p.spec.cyc && p.cursor(ph % W)); } };
const tick = (now) => { const dt = last ? Math.min((now - last) / 1000, 0.05) : 0; last = now; ph += dt * W / 4; paint(dt); raf = on && BENCH.some((b) => b.vis) ? requestAnimationFrame(tick) : 0; };
const go = () => { if (on && !raf) { last = 0; raf = requestAnimationFrame(tick); } else paint(0); };
const label = () => { btn.textContent = on ? T.pause : T.play; };
btn.addEventListener("click", () => { on = !on; label(); if (!on) { cancelAnimationFrame(raf); raf = 0; } go(); }, OFF);
const theme = () => { document.body.dataset.theme = (document.documentElement.dataset.theme || (dark.matches ? "dark" : "light")); };
dark.addEventListener("change", theme, OFF); const themeWatch = new MutationObserver(theme); themeWatch.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] }); theme(); label();
const stopMotion = () => { if (!on) return; on = false; label(); cancelAnimationFrame(raf); raf = 0; };

main.append($(`<p class="clr"><button type="button">${T.clear}</button> <span role="status"></span></p>`)); document.querySelector(".clr button").addEventListener("click", (e) => { DONE.clear(); save(); tally(); e.target.nextElementSibling.textContent = T.cleared; });
const io = new IntersectionObserver((es) => { es.forEach((e) => { BENCH.find((b) => b.fig.el === e.target).vis = e.isIntersecting; }); go(); }, { rootMargin: "80px" });
const route = (first) => { const id = location.hash.slice(1), ix = ALL.findIndex((D) => D.id === id); home.hidden = ix >= 0; document.querySelector(".clr").hidden = ix >= 0;
  BENCH.forEach((b) => { b.el.hidden = b.D.id !== id; }); if (ix >= 0) { const b = BENCH.find((x) => x.D.id === id); if (b) { b.render(); b.after?.(); } else make(ix); }
  navc.innerHTML = ix < 0 ? "" : `${ix ? `<a href="#${ALL[ix - 1].id}" aria-label="${T.prev}: ${T.p[ALL[ix - 1].id].nav}">‹</a>` : ""}<span><b>${ix + 1}</b> ${T.p[id].nav}</span>${ix < ALL.length - 1 ? `<a href="#${ALL[ix + 1].id}" aria-label="${T.next}: ${T.p[ALL[ix + 1].id].nav}">›</a>` : ""}`;
  btn.hidden = ix < 0; tally(); if (!first) scrollTo(0, 0); go(); };
document.querySelector("nav .hm").textContent = T.home; addEventListener("hashchange", () => route(), OFF); document.title = T.doc; document.querySelector("nav").setAttribute("aria-label", T.probs); document.querySelector("#lang").setAttribute("aria-label", T.langs);
let rw = innerWidth, rt; addEventListener("resize", () => { if (innerWidth === rw) return; rw = innerWidth; clearTimeout(rt); rt = setTimeout(() => BENCH.filter((b) => !b.el.hidden).forEach((b) => { b.plots.forEach((p) => p.draw(p.spec.d(b.s, b.o, b.D.book, b.D.model))); b.after?.(); }) || go(), 120); }, OFF);
window.__bench = { BENCH, M_, ALL, GOALS, make };
route(true);
return { state: () => ({ ...KEEP, ...Object.fromEntries(BENCH.map((b) => [b.D.id, b.s])) }),
  stop: () => { QUIT.abort(); themeWatch.disconnect(); io.disconnect(); on = false; cancelAnimationFrame(raf); for (const b of BENCH) b.gone?.(); } };
