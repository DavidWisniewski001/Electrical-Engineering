// Page logic: controls, readouts, plots, quizzes. Physics is in model.mjs (M), drawing in figures.js (FIG), words in strings.js (S).
const U = S.ui, $ = (t, a = {}, ...kids) => { const e = document.createElement(t); for (const [k, v] of Object.entries(a)) k === "html" ? (e.innerHTML = v) : k.startsWith("on") ? e.addEventListener(k.slice(2), v) : v !== undefined && e.setAttribute(k, v); e.append(...kids.filter((x) => x != null)); return e; };
const fill = (t, v) => t.replace(/\{(\w+)\}/g, (m, k) => (k in v ? v[k] : m));
const neg = (s) => s.replace(/-/g, "−");
/** Number to text with d decimals. Large and tiny values switch to powers of ten. */
const n = (x, d = 3) => { if (!Number.isFinite(x)) return Number.isNaN(x) ? U.bad_v : U.none_v; const a = Math.abs(x); if (a >= 1e6) { const e = Math.floor(Math.log10(a)); return neg(`${(x / 10 ** e).toFixed(2)} × 10^${e}`); } return neg(Number(x.toFixed(d)) === 0 ? (0).toFixed(d) : x.toFixed(d)); };
const u = (d, unit = "") => (x) => (Number.isFinite(x) ? n(x, d) + (unit ? " " + unit : "") : n(x));
const R = (book, min, max, step, d, scale = 1) => ({ book, min, max, step, d, scale });
const span = (a, b, k, f) => Array.from({ length: k + 1 }, (_, i) => { const x = a + ((b - a) * i) / k; return [x, f(x)]; });
const db = M.dB, line = (...s) => ({ series: s }), lim = (v, a, b) => Math.min(b, Math.max(a, v));
const plane = (poles, zeros) => ({ plane: true, poles, zeros });
const nice = (lo, hi, whole) => { const w = hi - lo || 1, s = 10 ** Math.floor(Math.log10(w / 4)), st = (whole ? [1, 2, 5, 10] : [1, 2, 2.5, 5, 10]).map((k) => k * s).find((k) => w / k <= 6); return [Math.floor(lo / st + 1e-9) * st, Math.ceil(hi / st - 1e-9) * st, st]; };
const auto = (pts, min0 = false) => { const ys = pts.flat().map((p) => p[1]).filter(Number.isFinite); let a = Math.min(...ys), b = Math.max(...ys); if (min0) a = Math.min(0, a); if (b - a < 1e-9) { a -= 1; b += 1; } return [a, b]; };

const FAM = [11, 22, 33, 44];
const DEF = {
  coupler: { fn: M.coupler, ins: { phi: R(1.1291, 0, 3.1416, 0.01, 3), d: R(0.5, 0.3, 0.7, 0.01, 2), gamma: R(0.95, 0.8, 1, 0.01, 2) },
    outs: [["a", u(4)], ["p4", u(3)], ["p3", u(3)], ["lost", u(2)], ["amax", u(2)]], tries: { phi: 2 },
    presets: [["a = 0.0625", { phi: 2.6363, d: 0.5 }], ["a = 0.3965", { phi: 1.7793, d: 0.5 }], ["a = 0.6021", { phi: 1.3651, d: 0.5 }], ["a = 0.7137", { phi: 1.1291, d: 0.5 }]],
    plots: (i, o) => [{ ...line(span(0, Math.PI, 90, (x) => M.coupler({ ...i, phi: x }).p4), span(0, Math.PI, 90, (x) => M.coupler({ ...i, phi: x }).p3)), x: [0, Math.PI], y: [0, 1], at: [i.phi, [o.p4, o.p3]] }],
    vals: (i, o) => ({ d: n(i.d, 2), phi: n(i.phi, 4), gamma: n(i.gamma, 2), k: n(2 * i.d * (1 - i.d), 4), c: n(1 + Math.cos(i.phi), 4), a: n(o.a, 4), p4: n(o.p4, 4), p3: n(o.p3, 4) }) },
  loop: { fn: M.singleLoop, ins: { k: R(0.4142, 0.1, 0.9, 0.01, 4), G: R(2.414, 0.2, 4, 0.02, 3), ta: R(1, 0.5, 1, 0.01, 2) }, state: true,
    outs: [["pole", u(4)], ["zero", u(4)], ["first", u(3)], ["ninth", u(3)], ["Gmax", u(3)]], tries: { G: 2.6 },
    plots: (i, o) => [{ ...line(o.h.map((v, k) => [k, v])), stem: true, int: true, x: [0, 15], y: [0, Math.max(1, ...o.h)] }, plane([[o.pole, 0]], [[o.zero, 0]])],
    vals: (i, o) => ({ k: n(i.k, 4), ta: n(i.ta, 2), G: n(i.G, 3), pole: n(o.pole, 4), zero: n(o.zero, 4), h1: n(o.first, 4), h9: n(o.ninth, 4) }) },
  rfosp: { fn: M.rfosp, ins: { k1: R(0.5864, 0.05, 0.95, 0.01, 4), k2: R(0.5, 0.05, 0.95, 0.01, 2), gain: R(5.3 / M.loopLoss({ L: 100 }), 0.5, 12, 0.05, 2), L: R(100, 20, 1000, 10, 0) }, state: true,
    outs: [["pole", u(4)], ["zero", u(4)], ["loss", u(3)], ["contrast", u(1, "dB")], ["fsr", u(3, "MHz"), 1e-6], ["gainMax", u(2, "×")]], tries: { k2: 0.6 },
    plots: (i, o) => [o.state ? { empty: true } : { ...line(...[o.num7, o.num2].map((b) => span(-1, 1, 200, (x) => lim(db(M.magnitude(b, o.den, x * M.TAU)), -60, 60)))), x: [-1, 1], autoY: true }, plane([[o.pole, 0]], [[o.zero, 0]])],
    vals: (i, o) => ({ k1: n(i.k1, 4), k2: n(i.k2, 2), gain: n(i.gain, 2), loss: n(o.loss, 3), G: n(o.G, 3), pole: n(o.pole, 4), zero: n(o.zero, 4), T: n(o.T * 1e6, 2), fsr: n(o.fsr / 1e6, 3), fl: n(0.2 * i.L / 1000 + 0.3, 2) }) },
  dcdr: { fn: M.doubleRing, ins: { k1: R(0.9, 0.05, 0.95, 0.01, 2), k2: R(0.9, 0.05, 0.95, 0.01, 2), G1: R(1.2, 0.5, 6, 0.01, 2) }, state: true,
    outs: [["polemag", u(4)], ["zeromag", (x, o) => n(x, 4) + (o.zeroImag ? " j" : "")], ["peak", u(1, "dB")], ["dip", u(1, "dB")], ["Gmax", u(3, "×")]], tries: { G1: 1.25 },
    presets: [[0.9, 0.9, 1], [0.2, 0.8, 1], [0.5, 0.5, 1], [0.9, 0.9, 1.2], [0.2, 0.8, 5.2], [0.5, 0.5, 3]].map(([k1, k2, G1]) => [`${k1}, ${k2}, G ${G1}`, { k1, k2, G1 }]),
    plots: (i, o) => [o.state ? { empty: true } : { ...line(span(-1, 1, 200, (x) => lim(db(M.magnitude(o.num, o.den, x * M.TAU)), -60, 60))), x: [-1, 1], autoY: true }, plane(o.poles, o.zeros)],
    fix: (i, o) => (o.state ? { ...o, peak: Infinity, dip: Infinity } : o),
    vals: (i, o) => ({ k1: n(i.k1, 2), k2: n(i.k2, 2), G1: n(i.G1, 2), l1: n(o.loop1, 4), l2: n(o.loop2, 4), pole: n(o.polemag, 4), zero: n(o.zeromag, 4) + (o.zeroImag ? " j" : ""), zsq: n((o.zeroImag ? -1 : 1) * o.zeromag ** 2, 4) }) },
  integrator: { fn: (i) => M.integrate({ ...i, fam: FAM[i.fam], r: i.r + 1, N: 20 }), ins: { fam: { book: 0, seg: true }, r: { book: 0, seg: true }, e1: R(0, -0.1, 0.1, 0.005, 1, 100), e0: R(0, -0.1, 0.1, 0.005, 1, 100), a: R(1, 0.9, 1, 0.005, 3) },
    outs: [["out", u(2)], ["want", u(2)], ["last", u(3, "%")], ["one", u(1, "%")], ["arms", u(0)]], tries: { e1: 0.05 },
    presets: [["Δb₁ +5%", { fam: 0, r: 0, e0: 0, e1: 0.05, a: 1 }], ["Δb₀ +5%", { fam: 0, r: 0, e0: 0.05, e1: 0, a: 1 }], ["both +5%", { fam: 0, r: 0, e0: 0.05, e1: 0.05, a: 1 }], ["both −5%", { fam: 0, r: 0, e0: -0.05, e1: -0.05, a: 1 }]],
    plots: (i, o) => [{ ...line(o.y.map((v, k) => [k, v]), o.truth.map((v, k) => [k, v])), under: 1, x: [0, 20], int: true, autoY: true }, { ...line(o.err.map((v, k) => [k, v]).slice(1)), x: [0, 20], int: true, autoY: true, zero: true }],
    vals: (i, o) => ({ taps: o.taps.map((t) => n(t, 4)).join(", "), y: n(o.out, 3), want: n(o.want, 3), rp: i.r + 2, err: n(o.last, 3) }) },
  differentiator: { fn: (i) => M.differentiator({ ...i, q: i.q }), ins: { q: R(2, 1, 4, 1, 0), w: R(5, 2, 20, 0.5, 1), slip: R(0, 0, 0.3, 0.01, 2) },
    outs: [["worst", u(1, "%")], ["half", u(3)], ["leak", u(3)], ["GdB", u(1, "dB")], ["arms", u(0)]], tries: { slip: 0.1 },
    plots: (i, o) => [{ ...line(o.y, o.truth), under: 1, x: [o.y[0][0], o.y.at(-1)[0]], autoY: true }, { ...line(span(0, 0.5, 100, o.mag), span(0, 0.5, 100, (x) => M.TAU * x)), x: [0, 0.5], y: [0, 12] }],
    vals: (i, o) => ({ taps: o.b.map((t) => n(t, 4)).join(", "), bmax: n(o.bmax, 2), leak: n(o.leak, 3), arms: o.arms, gopt: n(o.Gopt, 1), gdb: n(o.GdB, 1), worst: n(o.worst, 1) }) },
  ring: { fn: (i) => M.ring({ ...i, ng: 3 }), ins: { L: R(1e-3, 2e-4, 2e-3, 2e-5, 0, 1e6), kappa: R(0.575, 0.1, 0.9, 0.005, 3), t: R(0.95, 0.8, 1, 0.01, 2), off: R(0, -3.14, 3.14, 0.02, 2) },
    outs: [["tau", u(2, "ps"), 1e12], ["fsr", u(1, "GHz"), 1e-9], ["delay", u(1, "ps"), 1e12], ["notch", u(2, "dB")], ["D", u(0, "ps/nm")], ["Dpeak", u(0, "ps/nm")]], tries: { kappa: 0.275 },
    plots: (i, o) => { const at = (w) => M.ringAt(-Math.PI / 2 + w, { ...i, tau: o.tau }); const dl = span(-3.1416, 3.1416, 240, (w) => lim(at(w).delay / o.tau, -60, 60)).filter((p) => Number.isFinite(p[1])); return [{ ...line(dl), x: [-3.1416, 3.1416], autoY: true, at: Number.isFinite(o.delay) ? [i.off, [lim(o.delay / o.tau, -60, 60)]] : null }, { ...line(span(-3.1416, 3.1416, 240, (w) => at(w).power)), x: [-3.1416, 3.1416], y: [0, 1], at: [i.off, [o.power]] }]; },
    fix: (i, o) => (Math.abs(i.kappa - i.t) < 1e-9 ? { ...o, notch: Math.abs(i.off) < 1e-9 ? NaN : o.notch } : o),
    vals: (i, o) => ({ L: n(i.L * 1e6, 0), tau: n(o.tau * 1e12, 2), fsr: n(o.fsr / 1e9, 1), t: n(i.t, 2), kappa: n(i.kappa, 3), field: n(o.loopField, 3), off: n(i.off, 2), delay: u(1, "ps")(o.delay * 1e12), dt: n(o.delay / o.tau, 2), D: u(0, "ps/nm")(o.D), km: n(Math.abs(o.km), 0) }) },
  chebyshev: { fn: (i) => M.chebyshev({ centre: 1310, ...i }), ins: { ripple: R(1, 0.1, 3, 0.1, 1), stop: R(40, 10, 60, 1, 0), half: R(2, 0.5, 4, 0.1, 1), gap: R(6, 2, 12, 0.1, 1) },
    outs: [["exact", u(3)], ["n", u(0)], ["rings", u(0)], ["atStop", u(1, "dB")], ["radius", u(5)], ["trips", u(0)]], tries: { gap: 3 },
    plots: (i, o) => { const w = i.half + i.gap; return [{ ...line([...span(-1, 1, 320, (x) => lim(db(o.gain(1310 + x * 1.35 * w)), -80, 0))].map(([x, y]) => [1310 + x * 1.35 * w, y])), x: [1310 - 1.35 * w, 1310 + 1.35 * w], y: [-80, 0], ref: [-i.stop, i.stop], refx: [1310 - w, 1310 - i.half, 1310 + i.half] }]; },
    vals: (i, o) => ({ ripple: n(i.ripple, 1), eps: n(o.eps, 4), wst: n(o.wst, 3), exact: n(o.exact, 3), n: o.n, rings: o.rings, radius: n(o.radius, 5) }) },
  butterworth: { fn: M.butterworth, ins: { bw: R(0.2, 0.04, 0.96, 0.01, 2), shift: R(0, -3.14, 3.14, 0.02, 2), stop: { book: 0, seg: true }, loss: R(0.1, 0, 0.3, 0.01, 2) },
    outs: [["r", u(4)], ["a", (x, o) => (o.ok ? n(x, 4) : U.bad_v)], ["phi1", u(4, "rad")], ["phi2", u(4, "rad")], ["peak", u(1, "dB")], ["centre", u(2)]], tries: { bw: 0.1 },
    presets: [0.1, 0.2, 0.5, 0.8].map((b) => [`Δf T = ${b}`, { bw: b, shift: 0, stop: 0, loss: 0.1 }]).concat([["centre 0.2", { bw: 0.2, shift: -0.6 * Math.PI, stop: 0, loss: 0.1 }]]),
    plots: (i, o) => [{ ...line(span(0, 1, 240, (x) => o.H(x) ** 2)), x: [0, 1], y: [0, 1], ref: [0.5, 0] }, plane(o.poles, [o.zero])],
    fix: (i, o) => (o.ok ? o : { ...o, a: NaN }), msg: (i, o) => (o.ok ? null : `|p| = ${n(o.r, 3)} > ${n(o.rmax, 3)}`),
    vals: (i, o) => ({ r: n(o.r, 4), eL: n(o.eL, 3), a: o.ok ? n(o.a, 4) : U.bad_v, phi1: n(o.phi1, 4), phi2: n(o.phi2, 4), Psi: n(o.Psi, 4), rmax: n(o.rmax, 3) }) },
  dispersion: { fn: M.dispersion, ins: { L: R(100, 20, 250, 5, 0), N: R(21, 11, 47, 2, 0), tm: R(50, 40, 100, 1, 0) },
    outs: [["after", u(1, "ps")], ["repaired", u(1, "ps")], ["needN", u(0)], ["ripple", u(1, "dB")], ["band", u(1, "GHz"), 1e-9]], tries: { L: 200 },
    plots: (i, o) => [{ ...line(o.input, o.blurred, o.fixed), under: 0, x: [o.input[0][0], o.input.at(-1)[0]], autoY: true, zero: true }, { ...line(o.taps.map((v, k) => [k, v])), stem: true, int: true, x: [0, i.N - 1], autoY: true, zero: true }],
    vals: (i, o) => ({ Dhat: n(o.Dhat, 3), Dpi: n(o.Dhat * Math.PI, 2), need: n(o.need, 1), needN: o.needN, N: i.N, tm: n(i.tm, 0), spread: n(o.spread, 3), after: n(o.after, 1), repaired: n(o.repaired, 1) }) },
};

/* ---------- plots ---------- */
function plot(host, spec, text, book) {
  if (book?.series) book = spec.stem && book.series[0].length !== spec.series[0].length ? null : { ...book, series: book.series.map((s) => (spec.x ? s.filter((q) => q[0] >= spec.x[0] - 1e-9 && q[0] <= spec.x[1] + 1e-9) : s)) };
  const w = Math.max(260, host.clientWidth || 420), h = spec.plane ? Math.min(300, w) : 250, [title, [xl, yl], names, refs] = text;
  host.replaceChildren(); host.append($("h4", {}, title));
  if (spec.empty) { host.append($("p", { class: "empty" }, U.nosteady)); return; }
  const ml = 50, mr = 14, mt = 10, mb = 42, esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;");
  let xr = spec.x, yr = spec.y;
  if (spec.plane) { const m = Math.max(1.25, ...[...spec.poles, ...spec.zeros].map((p) => 1.12 * Math.max(Math.abs(p[0]), Math.abs(p[1])))), a = (w - ml - mr) / (h - mt - mb); yr = [-m, m]; xr = [-m * a, m * a]; }
  else if (spec.autoY) yr = auto(book ? [...spec.series, ...book.series ?? []] : spec.series, spec.zero);
  const [x0, x1, xs] = spec.plane ? [xr[0], xr[1], nice(...yr)[2]] : [xr[0], xr[1], nice(...xr, spec.int)[2]], [ya, yb, ys] = nice(...yr), y0 = spec.plane ? yr[0] : ya, y1 = spec.plane ? yr[1] : yb;
  const X = (v) => ml + ((v - x0) / (x1 - x0)) * (w - ml - mr), Y = (v) => h - mb - ((lim(v, y0, y1) - y0) / (y1 - y0)) * (h - mt - mb);
  const tick = (v, s) => { const d = Math.max(0, -Math.floor(Math.log10(s) + 1e-9)), dd = Math.abs(s * 10 ** d - Math.round(s * 10 ** d)) > 1e-6 ? d + 1 : d; return n(v, Math.min(6, dd)); };
  let g = "", late = ""; const T = (x, y, s, a = "middle") => `<text x="${x.toFixed(1)}" y="${y.toFixed(1)}" text-anchor="${a}">${esc(s)}</text>`;
  for (let v = Math.ceil(y0 / ys - 1e-9) * ys; v <= y1 + ys * 1e-6; v += ys) g += `<path class="grid" d="M${ml} ${Y(v).toFixed(1)}H${w - mr}"/>` + T(ml - 7, Y(v) + 4, tick(v, ys), "end");
  for (let v = Math.ceil(x0 / xs - 1e-9) * xs; v <= x1 + xs * 1e-6; v += xs) g += `<path class="axis" d="M${X(v).toFixed(1)} ${h - mb}v4"/>` + T(X(v), h - mb + 17, tick(v, xs));
  g += `<path class="axis" d="M${ml} ${h - mb}H${w - mr}"/>` + T((ml + w - mr) / 2, h - 7, xl) + `<text transform="translate(12 ${(h - mb + mt) / 2}) rotate(-90)" text-anchor="middle">${esc(yl)}</text>`;
  const P = (pts) => pts.map((p, k) => `${k ? "L" : "M"}${X(p[0]).toFixed(1)} ${Y(p[1]).toFixed(1)}`).join("");
  if (spec.plane) {
    const rx = X(1) - X(0), ry = Y(0) - Y(1), cross = (p, c) => `<path class="${c}" d="M${X(p[0]) - 6} ${Y(p[1]) - 6}l12 12m0-12l-12 12"/>`, dot = (p, c) => `<circle class="${c}" cx="${X(p[0])}" cy="${Y(p[1])}" r="6"/>`;
    g += `<path class="axis" d="M${X(0)} ${mt}V${h - mb}M${ml} ${Y(0)}H${w - mr}"/><ellipse class="unit" cx="${X(0)}" cy="${Y(0)}" rx="${rx}" ry="${ry}"/>`;
    if (book) g += book.zeros.map((p) => dot(p, "pz old")).join("") + book.poles.map((p) => cross(p, "pz old")).join("");
    g += spec.zeros.map((p) => dot(p, "pz c2")).join("") + spec.poles.map((p) => cross(p, "pz c1")).join("");
  } else {
    if (spec.ref) { g += `<path class="refl" d="M${ml} ${Y(spec.ref[0])}H${w - mr}"/>`; late += (spec.refx ? T((ml + w - mr) / 2, Y(spec.ref[0]) - 6, refs[0] ?? "") : T(w - mr, Y(spec.ref[0]) - 6, refs[0] ?? "", "end")); }
    (spec.refx ?? []).forEach((v, k) => { g += `<path class="refl" d="M${X(v)} ${mt}V${h - mb}"/>`; late += T(X(v) + 5, h - mb - 8, refs[k + 1] ?? "", "start"); });
    if (y0 < 0 && y1 > 0) g += `<path class="axis" d="M${ml} ${Y(0)}H${w - mr}"/>`;
    if (book && !spec.stem) g += book.series.slice(0, 1).map((p) => `<path class="ln old" d="${P(p)}"/>`).join("");
    if (spec.stem) { const p = spec.series[0]; if (book) g += book.series[0].map(([x, y]) => `<path class="old tick" d="M${X(x) - 5} ${Y(y)}h10"/>`).join(""); g += p.map(([x, y]) => `<path class="stem c1" d="M${X(x)} ${Y(0)}V${Y(y)}"/><circle class="dotm c1" cx="${X(x)}" cy="${Y(y)}" r="${p.length > 25 ? 3 : 4}"/>`).join(""); }
    else g += spec.series.map((p, k) => [k, p]).sort((a, b) => (b[0] === spec.under) - (a[0] === spec.under) || b[0] - a[0]).map(([k, p]) => `<path class="ln c${k + 1}${spec.under === k ? " under" : ""}" d="${P(p)}"/>`).join("");
    if (spec.at) g += `<path class="refl" d="M${X(spec.at[0])} ${mt}V${h - mb}"/>` + spec.at[1].map((v, k) => `<circle class="dotm c${k + 1}" cx="${X(spec.at[0])}" cy="${Y(v)}" r="5"/>`).join("");
  }
  const box = $("div", { class: "pbox", html: `<svg viewBox="0 0 ${w} ${h}" height="${h}" role="img" aria-label="${esc(title)}">${g}${late}<path class="cross"/></svg><div class="tip" hidden></div>` });
  if (names.length > 1 || book || spec.plane) host.append($("ul", { class: "keys" }, ...names.map((s, k) => $("li", {}, $("i", { class: `${spec.plane ? "pk" + k : "k"} c${k + 1}` }), s)), book ? $("li", {}, $("i", { class: "k old" }), U.bookcurve) : null));
  host.append(box);
  if (spec.plane) return;
  const s0 = spec.series[0], cross = box.querySelector(".cross"), tip = box.querySelector(".tip"); let at = Math.floor(s0.length / 2);
  const show = (k) => { at = lim(k, 0, s0.length - 1); const x = s0[at][0], px = X(x); cross.setAttribute("d", `M${px} ${mt}V${h - mb}`); tip.hidden = false; tip.replaceChildren($("div", {}, `${xl}: ${n(x, spec.int ? 0 : xs < 1 ? 3 : xs < 5 ? 2 : 1)}`), ...spec.series.map((s, j) => $("div", {}, $("i", { class: `k c${j + 1}` }), $("b", {}, n((s[at] ?? s.at(-1))[1], 3)), " " + names[j]))); tip.style.left = lim(px + 10, 0, w - tip.offsetWidth - 2) + "px"; };
  const hide = () => { tip.hidden = true; cross.removeAttribute("d"); };
  box.tabIndex = 0; box.setAttribute("aria-label", title);
  box.addEventListener("pointermove", (e) => { const r = box.getBoundingClientRect(), v = x0 + ((e.clientX - r.left - ml) / (w - ml - mr)) * (x1 - x0); let b = 0; s0.forEach((p, k) => { if (Math.abs(p[0] - v) < Math.abs(s0[b][0] - v)) b = k; }); show(b); });
  box.addEventListener("pointerleave", hide); box.addEventListener("blur", hide); box.addEventListener("focus", () => show(at));
  box.addEventListener("keydown", (e) => { const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (d) { e.preventDefault(); show(at + d * Math.max(1, Math.round(s0.length / 40))); } });
  const st = Math.max(1, Math.ceil(s0.length / 12)), rows = s0.filter((_, k) => k % st === 0);
  host.append($("details", {}, $("summary", {}, U.table), $("div", { class: "scroll" }, $("table", {}, $("tr", {}, $("th", {}, xl), ...names.map((s) => $("th", {}, s))), ...rows.map((p, r) => $("tr", {}, $("td", {}, n(p[0], 2)), ...spec.series.map((s) => $("td", {}, n((s[r * st] ?? [0, NaN])[1], 3)))))))));
}

/* ---------- one problem ---------- */
const LABS = {};
function quiz(q, opts, right, why, extra) {
  const out = $("div", { class: "fb-text", "aria-live": "polite" }), name = "q" + Math.random().toString(36).slice(2);
  const pick = (k, b) => { list.querySelectorAll("button").forEach((e, j) => { e.setAttribute("aria-pressed", j === k); e.className = j === k ? (k === right ? "ok" : "no") : ""; }); out.replaceChildren($("p", { html: `<b>${k === right ? U.right : U.wrong}</b> ${why}` }), ...(extra ? [extra()] : [])); };
  const list = $("div", { class: "opts", role: "group", "aria-labelledby": name }, ...opts.map((o, k) => $("button", { type: "button", "aria-pressed": "false", onclick: (e) => pick(k, e.target) }, o)));
  return [$("p", { id: name, class: "ask", html: q }), list, out];
}
function problem(id, num) {
  const D = DEF[id], t = S.p[id], keys = Object.keys(D.ins), book = Object.fromEntries(keys.map((k) => [k, D.ins[k].book]));
  const solve = (i) => { const o = D.fn(i); return D.fix ? D.fix(i, o) : o; };
  let st = { ...book }, base = null, last = null, raf = 0; const bookOut = solve(book), ctl = {};
  const val = (o, [k, , s]) => o[k] * (s ?? 1), show = (o, q) => q[1](val(o, q), o);
  const fig = $("div", { class: "fig iso" }), cause = $("p", { class: "cause", "aria-live": "polite" }, U.idle), stateEl = D.state || D.msg ? $("p", { class: "state-line" }) : null, cells = [], steps = $("ol", { class: "steps" }), plots = t.plots.map(() => $("div", { class: "plot" }));
  const changed = () => keys.some((k) => Math.abs(st[k] - book[k]) > 1e-12);
  const label = (k, v) => { const c = D.ins[k], [, , unit] = t.ins[k]; return c.seg ? t.choices[k][v] : n(v * c.scale, c.d) + (unit ? " " + unit : ""); };
  function draw() {
    raf = 0; const o = solve(st), b = changed();
    fig.innerHTML = FIG.draw(id, st, o, { unit: 640 / Math.max(280, fig.clientWidth || 640), label: `${t.title}. ${t.parts.join(", ")}` });
    D.outs.forEach((q, k) => { const v = val(o, q), w = val(bookOut, q), same = v === w || Math.abs(v - w) <= 1e-6 * Math.max(1e-6, Math.abs(w)) || show(o, q) === show(bookOut, q); cells[k][0].textContent = show(o, q); cells[k][1].textContent = same || !(Number.isFinite(v) && Number.isFinite(w)) ? "" : v > w ? "▲" : "▼"; cells[k][1].setAttribute("aria-label", same ? "" : v > w ? U.up : U.down); });
    for (const k of keys) ctl[k].sync();
    const now = D.plots(st, o), was = b ? D.plots(book, bookOut) : null; now.forEach((p, k) => plot(plots[k], p, [t.plots[k], t.axes[k], t.series[k], t.refs ?? []], was && !was[k].empty && !p.empty ? was[k] : null));
    const v = D.vals(st, o); steps.replaceChildren(...t.steps.map((s) => $("li", { html: fill(s, v) })));
    if (stateEl) { const bad = D.msg ? (D.msg(st, o) ? 2 : 0) : o.state; stateEl.className = `state-line s${bad}`; stateEl.textContent = D.msg ? (bad ? `${U.butter[1]} ${D.msg(st, o)}` : U.butter[0]) : U.state[bad]; }
    if (last && base) {
      const dir = Math.abs(st[last] - base.i[last]) < 1e-12 ? null : st[last] > base.i[last];
      if (dir !== null) { const mv = [], same = []; D.outs.forEach((q, k) => { const a = show(base.o, q), c = show(o, q), va = val(base.o, q), vc = val(o, q); a === c ? same.push(t.outs[k]) : mv.push(`${t.outs[k]} ${Number.isFinite(va) && Number.isFinite(vc) ? (vc > va ? U.up : U.down) : c}`); });
        cause.textContent = `${D.ins[last].seg ? label(last, st[last]) + ":" : fill(U.moved, { name: t.ins[last][1], dir: dir ? U.up : U.down })} ${mv.length ? mv.join(", ") + "." : U.none}${same.length ? ` ${U.same} ${same.join(", ")}.` : ""}`; }
    } else cause.textContent = b ? U.several : U.idle;
  }
  const queue = () => { if (!raf) raf = requestAnimationFrame(draw); };
  const touch = (k) => { if (last !== k) { base = { i: { ...st }, o: solve(st) }; last = k; } };
  const setAll = (s) => { const ks = Object.keys(s).filter((k) => st[k] !== s[k]); base = { i: { ...st }, o: solve(st) }; last = ks.length === 1 ? ks[0] : null; Object.assign(st, s); draw(); };
  const controls = keys.map((k) => {
    const c = D.ins[k], [sym, name] = t.ins[k], idc = `${id}-${k}`;
    if (c.seg) { const bs = t.choices[k].map((s, j) => $("button", { type: "button", onclick: () => { touch(k); st[k] = j; queue(); } }, s)); ctl[k] = { sync: () => bs.forEach((e, j) => e.setAttribute("aria-pressed", j === st[k])) }; return $("div", { class: "ctl" }, $("span", { class: "lab", id: idc }, name), $("div", { class: "seg", role: "group", "aria-labelledby": idc }, ...bs)); }
    const val = $("output", { for: idc }), inp = $("input", { type: "range", id: idc, min: c.min, max: c.max, step: c.step, oninput: (e) => { touch(k); st[k] = Number(e.target.value); queue(); } });
    ctl[k] = { sync: () => { if (Math.abs(Number(inp.value) - st[k]) > c.step / 2 + 1e-12) inp.value = st[k]; val.textContent = label(k, st[k]); inp.setAttribute("aria-valuetext", label(k, st[k])); inp.style.setProperty("--p", ((st[k] - c.min) / (c.max - c.min)) * 100 + "%"); } }; inp.value = c.book;
    return $("div", { class: "ctl" }, $("label", { for: idc, html: `<i>${sym}</i> ${name}` }), val, inp);
  });
  const sect = (cls, h, ...kids) => $("section", { class: cls }, $("h3", {}, h), ...kids);
  const el = $("article", { class: "prob", id }, $("header", {}, $("h2", {}, $("span", { class: "num" }, String(num)), t.title), $("p", { class: "ref" }, t.ref), $("p", { class: "story" }, t.story)),
    sect("predict", U.predict, ...quiz(t.ask, t.opts, t.ans, t.because, () => $("button", { type: "button", class: "go", onclick: () => { Object.assign(st, book); setAll(D.tries); fig.scrollIntoView({ block: "center", behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" }); } }, U.tryit))),
    $("section", { class: "lab", "aria-label": U.bench }, $("div", { class: "see" }, fig, $("ol", { class: "parts" }, ...t.parts.map((p) => $("li", {}, p))), stateEl, cause),
      $("div", { class: "do" }, ...controls, D.presets ? $("div", { class: "presets" }, $("span", { class: "lab" }, U.presets), ...D.presets.map(([l, s]) => $("button", { type: "button", onclick: () => setAll(s) }, l))) : null, $("button", { type: "button", class: "reset", onclick: () => { setAll({ ...book }); base = last = null; draw(); } }, U.reset),
        $("table", { class: "read" }, $("thead", {}, $("tr", {}, $("th", {}, U.result), $("th", {}, U.now), $("th", {}, U.start))), $("tbody", {}, ...D.outs.map((q, k) => { const a = $("span"), m = $("span", { class: "mv" }); cells.push([a, m]); return $("tr", {}, $("th", { scope: "row" }, t.outs[k]), $("td", {}, a, m), $("td", {}, show(bookOut, q))); }))))),
    $("div", { class: "plots" }, ...plots),
    $("div", { class: "words" }, sect("theory", U.theory, $("p", { html: t.explain }), $("p", { class: "eq", html: t.eq }), $("dl", {}, ...t.sym.flatMap(([a, b]) => [$("dt", { html: a }), $("dd", { html: b })]))), sect("work", U.work, steps, t.limit ? $("p", { class: "limit" }, t.limit) : null)),
    sect("check", U.check, ...quiz(t.q, t.qo, t.qa, t.qw)), sect("note", U.why, $("p", { html: t.note })), t.next ? $("p", { class: "next" }, `${U.next} ${t.next}`) : null);
  LABS[id] = { draw, get state() { return st; }, out: () => solve(st), set: setAll };
  return el;
}

/* ---------- page ---------- */
document.title = U.title;
const main = $("main"), nav = $("nav", { "aria-label": U.nav }); let count = 0;
document.body.append($("header", { class: "top" }, $("h1", {}, U.title), $("p", { html: U.intro }), $("p", { class: "safe" }, U.learn)), nav, main);
for (const g of S.groups) {
  main.append($("h2", { class: "group" }, g.name)); const ol = $("ol", { start: count + 1 }); nav.append($("div", {}, $("span", {}, g.name), ol));
  for (const id of g.ids) { count++; main.append(problem(id, count)); ol.append($("li", {}, $("a", { href: "#" + id }, S.p[id].title))); }
  main.append($("p", { class: "recap", html: `<b>${U.recap}.</b> ${g.recap}` }));
}
main.append($("section", { class: "end" }, $("h2", {}, U.end), $("ul", {}, ...U.endList.map((x) => $("li", { html: x }))), $("h3", {}, U.limits), $("p", {}, U.model), $("p", {}, U.learn), $("p", {}, U.source)));
const theme = matchMedia("(prefers-color-scheme: dark)"), paint = () => { document.documentElement.dataset.theme = theme.matches ? "dark" : "light"; document.querySelectorAll(".iso").forEach((e) => (e.dataset.theme = theme.matches ? "dark" : "light")); };
paint(); theme.addEventListener("change", paint);
for (const l of Object.values(LABS)) l.draw();
let wide = innerWidth, wait = 0; addEventListener("resize", () => { if (innerWidth === wide) return; wide = innerWidth; clearTimeout(wait); wait = setTimeout(() => Object.values(LABS).forEach((l) => l.draw()), 120); });
const seen = new IntersectionObserver((es) => es.forEach((e) => e.target.classList.toggle("live", e.isIntersecting))); document.querySelectorAll(".fig").forEach((e) => seen.observe(e));
