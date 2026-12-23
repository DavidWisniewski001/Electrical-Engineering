/* Shared by the three magnetics pages. Copper color is current, blue is magnetic field or flux, red is loss, white is a total. */
const CF = CC, CI = CU, CR = CA, CY = CB, CG = "#6fe39b", FE = "#55656e", BOX = "#12262d";
const F = (s) => s.replace(/_\{([^}]*)\}|_([\p{L}\d])/gu, (_, a, b) => `<sub>${a ?? b}</sub>`).replace(/\^\{([^}]*)\}|\^([\p{L}\d])/gu, (_, a, b) => `<sup>${a ?? b}</sup>`);
const sig = (v, d = 3) => { if (!v) return "0"; const a = Math.abs(v), p = Math.max(0, d - 1 - Math.floor(Math.log10(a) + 1e-9)); return fmt(+v.toPrecision(d), Math.min(p, 9)); };
const si = (v, u, d = 3) => { if (!v) return "0 " + u; const P = [[1e9, "G"], [1e6, "M"], [1e3, "k"], [1, ""], [1e-3, "m"], [1e-6, "µ"], [1e-9, "n"], [1e-12, "p"]], a = Math.abs(+v.toPrecision(d)), q = P.find((p) => a >= p[0] * .9999) || P[7]; return sig(v / q[0], d) + " " + q[1] + u; };
const pct = (v, d = 0) => fmt(v * 100, d) + "%", per = (t) => (t / TAU) % 1;
const flow = (d, c, t, w = 3, sp = 1) => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" stroke-dasharray="7 9" stroke-dashoffset="${(-(t * 14 * sp) % 16).toFixed(1)}"/>`;
/* circuit symbols. h = along x, v = along y */
const lH = (x, y, w, n = 4, c = CI) => { const s = w / n; let d = `M${x} ${y}`; for (let i = 0; i < n; i++) d += `a${s / 2} ${s / 2} 0 0 1 ${s} 0`; return ln(d, c, 3); };
const lV = (x, y, h, n = 4, c = CI, side = 1) => { const s = h / n; let d = `M${x} ${y}`; for (let i = 0; i < n; i++) d += `a${s / 2} ${s / 2} 0 0 ${side > 0 ? 1 : 0} 0 ${s}`; return ln(d, c, 3); };
const rH = (x, y, w, c = CN) => { const s = w / 12; let d = `M${x} ${y}l${s} -7`; for (let i = 0; i < 5; i++) d += `l${2 * s} ${i % 2 ? -14 : 14}`; return ln(d + `L${x + w} ${y}`, c, 2.4); };
const rV = (x, y, h, c = CN) => { const s = h / 12; let d = `M${x} ${y}l7 ${s}`; for (let i = 0; i < 5; i++) d += `l${i % 2 ? 14 : -14} ${2 * s}`; return ln(d + `L${x} ${y + h}`, c, 2.4); };
const cV = (x, y, h, c = CN) => ln(`M${x} ${y}V${y + h / 2 - 4}M${x - 13} ${y + h / 2 - 4}H${x + 13}M${x - 13} ${y + h / 2 + 4}H${x + 13}M${x} ${y + h / 2 + 4}V${y + h}`, c, 2.4);
const dH = (x, y, on, c = CN) => `<path d="M${x - 9} ${y - 9}V${y + 9}L${x + 8} ${y}Z" fill="${on ? CY : "#3b525b"}" stroke="${c}" stroke-width="1.6"/>` + ln(`M${x + 8} ${y - 9}V${y + 9}`, c, 2.4);
const dU = (x, y, on, c = CN) => `<path d="M${x - 9} ${y + 9}H${x + 9}L${x} ${y - 8}Z" fill="${on ? CY : "#3b525b"}" stroke="${c}" stroke-width="1.6"/>` + ln(`M${x - 9} ${y - 8}H${x + 9}`, c, 2.4);
const swH = (x, y, on) => ci(x, y, 3.4, CN) + ci(x + 28, y, 3.4, CN) + ln(on ? `M${x} ${y}H${x + 28}` : `M${x} ${y}L${x + 24} ${y - 14}`, on ? CY : CN, 3.4);
const src = (x, y, s) => ci(x, y, 15, BOX, `stroke="${CN}" stroke-width="2"`) + tx(x, y + 5, s, mid + ' class="b"');
const pill = (x, y, w, s, on, c = CY) => re(x, y, w, 22, on ? c : "#26414b", 'rx="5"') + tx(x + w / 2, y + 16, s, mid + (on ? ' class="k"' : ' class="s"'));
/* a horizontal bar with its value */
const hbar = (x, y, w, v, max, c, l, val) => tx(x, y - 5, l, 'class="s"') + re(x, y, w, 14, BOX, 'rx="3"') + re(x, y, clamp(v / max, 0, 1) * w, 14, c, 'rx="3"') + tx(x + w, y - 5, val, end + ' class="b"');
/* graph with its own axes: see graph() in mlive.js */
const xy = (o) => ({ xy: 1, ...o });
/* two periods of a switching wave. f takes 0..1 through one period */
const tw = (T, o) => xy({ live: 1, ...o, x: { n: "time", min: 0, max: 2 * T, f: (v) => si(v, "s") }, c: o.c.map((q) => ({ ...q, f: (x) => q.f(((x / T) % 1 + 1) % 1) })) });
const hz = (v) => si(v, "Hz"), A3 = (v) => si(v, "A"), W3 = (v) => si(v, "W");
/* log slider for frequency and so on */
const sl = (k, l, min, max, v, f, o = {}) => ({ k, l, min, max, v, f, ...o }), op = (k, l, o, v) => ({ k, l, o, v });
/* E core seen from the front with a gap in the middle leg. th = flux flow 0..1 */
function ecore(t, x, y, w, h, gap, c = FE) { const a = w / 6, b = w / 3, m = y + h / 2, g = gap / 2; return `<path fill="${c}" fill-rule="evenodd" d="M${x} ${y}H${x + w}V${y + h}H${x}ZM${x + a} ${y + a}V${y + h - a}H${x + a + (w - 2 * a - b) / 2}V${m + g}H${x + a + (w - 2 * a + b) / 2}V${y + h - a}H${x + w - a}V${y + a}H${x + a + (w - 2 * a + b) / 2}V${m - g}H${x + a + (w - 2 * a - b) / 2}V${y + a}Z"/>`; }
const deepEx = (rows) => rows.map(([a, b]) => `<tr><td>${a}</td><td>${b}</td></tr>`).join("");
