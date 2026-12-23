/* graphs with their own axes, sliders and the "math" block. Used by the magnetics pages and by the deeper notes on the older ones */
const paint = (cv, q, T) => q.xy ? graph(cv, q, T) : scope(cv, q, T);
const lerpAt = (p, x) => { for (let i = 1; i < p.length; i++) if (x <= p[i][0] && x >= p[i - 1][0]) return p[i - 1][1] + (p[i][1] - p[i - 1][1]) * (x - p[i - 1][0]) / (p[i][0] - p[i - 1][0] || 1); return null; };
const niceTicks = (a, b, n) => { const raw = (b - a) / n, m = 10 ** Math.floor(Math.log10(raw)), s = [1, 2, 2.5, 5, 10].map((k) => k * m).find((k) => k >= raw * .999), r = []; for (let v = Math.ceil(a / s - 1e-6) * s; v <= b + s * 1e-6; v += s) r.push(Math.abs(v) < s * 1e-6 ? 0 : v); return r; };
const logTicks = (a, b, n) => { const r = [], e0 = Math.ceil(Math.log10(a) - 1e-6), e1 = Math.floor(Math.log10(b) + 1e-6), k = Math.max(1, Math.ceil((e1 - e0 + 1) / n)); for (let e = e0; e <= e1; e += k) r.push(10 ** e); if (r.length < 3) { const q = []; for (let e = e0 - 1; e <= e1; e++) for (const m of [1, 2, 5]) { const v = m * 10 ** e; if (v >= a * .999 && v <= b * 1.001) q.push(v); } return q; } return r; };
const lead = (s) => s.replace(/^-/, "−");
function graph(cv, q, T) {
  const W = cv.clientWidth, H = cv.clientHeight, d = Math.min(2, devicePixelRatio || 1); if (!W) return;
  if (cv.width !== Math.round(W * d)) { cv.width = Math.round(W * d); cv.height = Math.round(H * d); }
  const g = cv.getContext("2d"), { x, y } = q; g.setTransform(d, 0, 0, d, 0, 0); g.clearRect(0, 0, W, H); g.font = "13px Overpass,system-ui,sans-serif";
  const yt = q.yt ??= (y.log ? logTicks(y.min, y.max, 5) : niceTicks(y.min, y.max, 4)), yl = yt.map((v) => lead(y.f(v))), L = Math.min(W * .34, Math.max(34, ...yl.map((s) => g.measureText(s).width)) + 14), R = W - 10, top = 10, bot = H - 24; cv.pad = L;
  const u = (v, a) => a.log ? Math.log(Math.max(v, 1e-30) / a.min) / Math.log(a.max / a.min) : (v - a.min) / (a.max - a.min), X = (v) => L + (R - L) * u(v, x), Y = (v) => bot - (bot - top) * u(v, y);
  g.lineWidth = 1; g.strokeStyle = "#ffffff1f"; g.fillStyle = "#a9bcc0"; g.textAlign = "right"; g.textBaseline = "middle"; yt.forEach((v, i) => { const p = Y(v); g.beginPath(); g.moveTo(L, p); g.lineTo(R, p); g.stroke(); g.fillText(yl[i], L - 8, p); });
  g.textBaseline = "alphabetic"; let edge = -1e9; const xt = q.xt ??= (x.log ? logTicks(x.min, x.max, 7) : niceTicks(x.min, x.max, 5)); for (const v of xt) { const p = X(v), s = lead(x.f(v)); if (!s) continue; const w = g.measureText(s).width, c = clamp(p, L + w / 2 - 4, R - w / 2 + 2); g.beginPath(); g.moveTo(p, top); g.lineTo(p, bot); g.stroke(); if (c - w / 2 > edge + 10) { g.textAlign = "center"; g.fillText(s, c, H - 6); edge = c + w / 2; } }
  if (y.min < 0 && !y.log) { g.strokeStyle = "#ffffff55"; g.beginPath(); g.moveTo(L, Y(0)); g.lineTo(R, Y(0)); g.stroke(); }
  g.save(); g.beginPath(); g.rect(L - 1, top - 3, R - L + 5, bot - top + 5); g.clip();
  if (q.wall) { const p = X(q.wall[0]); g.fillStyle = CA + "2e"; g.fillRect(p, top, R - p, bot - top); g.strokeStyle = CA; g.setLineDash([4, 4]); g.beginPath(); g.moveTo(p, top); g.lineTo(p, bot); g.stroke(); g.setLineDash([]); g.fillStyle = CA; g.textAlign = "left"; g.fillText(q.wall[1], p + 6, top + 14); }
  if (q.bars) for (const b of q.bars) { const p = X(b.x), w = Math.min(16, (R - L) / 24); g.fillStyle = b.c; g.fillRect(p - w / 2, Y(b.y), w, bot - Y(b.y)); g.strokeStyle = CN; g.lineWidth = 2; g.beginPath(); g.moveTo(p - w, Y(b.lim)); g.lineTo(p + w, Y(b.lim)); g.stroke(); }
  for (const c of q.c) {
    const pts = c.pts ??= c.p ? c.p : c.f ? Array.from({ length: 321 }, (_, i) => { const v = x.log ? x.min * (x.max / x.min) ** (i / 320) : x.min + (x.max - x.min) * i / 320; return [v, c.f(v)]; }) : []; if (!pts.length) continue; const draw = () => { g.beginPath(); pts.forEach((p, i) => { const a = X(p[0]), b = clamp(Y(p[1]), -999, 9999); i ? g.lineTo(a, b) : g.moveTo(a, b); }); };
    if (c.fill) { draw(); if (!c.loop) { const z = y.log ? bot : Y(clamp(0, y.min, y.max)); g.lineTo(X(pts[pts.length - 1][0]), z); g.lineTo(X(pts[0][0]), z); } g.globalAlpha = .2; g.fillStyle = c.c; g.fill(); g.globalAlpha = 1; }
    draw(); g.globalAlpha = c.dim ? .55 : 1; g.strokeStyle = c.c; g.lineWidth = c.w || 2.4; g.lineJoin = "round"; g.setLineDash(c.dash ? [7, 5] : []); g.stroke(); g.setLineDash([]); if (c.marks) for (const p of pts) { g.beginPath(); g.arc(X(p[0]), Y(p[1]), 3.4, 0, TAU); g.fillStyle = c.c; g.fill(); } g.globalAlpha = 1;
  }
  const dot = (a, b, c) => { if (b < top - 2 || b > bot + 2) return; g.beginPath(); g.arc(a, b, 5, 0, TAU); g.fillStyle = c; g.fill(); g.strokeStyle = "#0f2028"; g.lineWidth = 1.5; g.stroke(); };
  if (q.dot) { const p = q.dot(T); dot(X(p[0]), Y(p[1]), "#fff"); }
  const at = q.live ? x.min + (x.max - x.min) * (T % (2 * TAU)) / (2 * TAU) : q.at;
  if (at != null) { const p = X(at); g.strokeStyle = "#ffffffaa"; g.lineWidth = 1.2; g.beginPath(); g.moveTo(p, top); g.lineTo(p, bot); g.stroke(); for (const c of q.c) if (!c.dim && (c.f || c.p?.length)) { const v = c.f ? c.f(at) : lerpAt(c.p, at); if (v != null) dot(p, Y(v), c.c); } }
  g.restore(); if (at != null && q.set) { const p = X(at); g.fillStyle = "#f3f0e6"; g.beginPath(); g.moveTo(p - 7, bot + 1); g.lineTo(p + 7, bot + 1); g.lineTo(p, bot - 9); g.fill(); }
}
const xyKey = (q) => q.c.map((s) => `<span><i style="background:${s.c}"></i>${s.n}${!q.live && q.at != null && s.f ? ` <b>${lead(q.y.f(s.f(q.at)))}</b>` : ""}</span>`).join("") + (q.set ? `<em>Along the bottom: ${q.x.n}. Drag across the graph to change it.</em>` : q.live ? "" : `<em>Along the bottom: ${q.x.n}.</em>`);
/* sliders and choices for one part */
const toBar = (c, v) => c.log ? Math.round(1000 * Math.log(v / c.min) / Math.log(c.max / c.min)) : v, fromBar = (c, v) => c.log ? c.min * (c.max / c.min) ** (v / 1000) : v;
function buildCtl(box, p, redo) {
  const id = box.id + p.id; if (box.dataset.p === p.id) return; box.dataset.p = p.id;
  box.innerHTML = p.ctl.map((c) => c.o ? `<div role="group" aria-label="${c.l}"><span class="cl">${c.l}</span><div class="opts">${c.o.map(([v, n]) => `<button data-k="${c.k}" data-v="${v}">${n}</button>`).join("")}</div></div>` : `<div><label for="${id}${c.k}"><span class="cl">${c.l}</span><output id="${id}${c.k}o"></output></label><input id="${id}${c.k}" data-k="${c.k}" type="range" min="${c.log ? 0 : c.min}" max="${c.log ? 1000 : c.max}" step="${c.log ? 1 : c.step || "any"}"></div>`).join("");
  box.oninput = (e) => { const c = p.ctl.find((q) => q.k === e.target.dataset.k); if (c) { p.s[c.k] = fromBar(c, +e.target.value); redo(); } };
  box.onclick = (e) => { const b = e.target.closest("button[data-k]"); if (b) { const c = p.ctl.find((q) => q.k === b.dataset.k); p.s[c.k] = c.o.find((q) => String(q[0]) === b.dataset.v)[0]; redo(); } };
}
function syncCtl(box, p) { const id = box.id + p.id; for (const c of p.ctl) if (c.o) box.querySelectorAll(`button[data-k="${c.k}"]`).forEach((b) => b.setAttribute("aria-pressed", b.dataset.v === String(p.s[c.k]))); else { const v = p.s[c.k], e = $(id + c.k), t = c.f(v); e.value = toBar(c, v); $(id + c.k + "o").textContent = t; e.setAttribute("aria-valuetext", t); } }
const mathHtml = (p) => `<div><h3>The math</h3><dl class="eqs">${p.eq.map(([a, b]) => `<div><dt>${F(a)}</dt><dd>${F(b)}</dd></div>`).join("")}</dl></div><div><h3>Worked example</h3><p class="exq">${F(p.ex.t)}</p><table class="ex"><tbody>${deepEx(p.ex.r())}</tbody></table></div>`;
const deepHtml = (D, id, c) => { const d = D && D[id]; return d ? `<div class="inside"><h3>${d.h || "The magnetics inside"}</h3><p>${F(typeof d.p === "function" ? d.p(c) : d.p)}</p><a class="go" href="#${d.to[0]}">${d.to[1]}</a>${d.more ? `<br><a class="go" href="#${d.more[0]}">${d.more[1]}</a>` : ""}</div>` : ""; };
