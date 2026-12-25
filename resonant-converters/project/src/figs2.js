// Circuit boards for the remaining chapters, laid out from a short description of each circuit.
// s: in line on the top rail. d: from the top rail down to the bottom rail. par: side-by-side branches. cut: isolation gap.
const WID = { ind: 48, film: 42, diode: 32, fet: 38, can: 34, load: 52, xf: 58, block: 40 };
const TALL = { ind: 40, film: 26, diode: 25, fet: 38, can: 37, load: 27, xf: 44, block: 26 };
const drawP = (b, p, x, y, id, on, sc, dn) => p === "ind" ? b.inductor(x, y, 18 * sc, id) : p === "film" ? b.film(x, y, 22 * Math.sqrt(sc), 16 * Math.sqrt(sc), id) : p === "diode" ? b.diode(x, y, on, id) : p === "fet" ? b.fet(x, y, on, id) : p === "can" ? b.can(x, y, 11, 27, id) : p === "load" ? b.load(x, y, 6, id, 27) : p === "xf" ? b.xfmr(x, y, id) : b.g("hot", b.box(x, y, 28, 24, 0, 14, { tone: "hi", lit: on }, 2), id) + b.screw(x, y, 14, 2);
const at_ = (arr, ph) => arr[Math.floor(((ph % W + W) % W) / W * (arr.length - 1))];
function layBoard(S) {
  const TY = -14, BY = 48, copper = [], flow = [], parts = [], tags = [], A = S.amps;
  const put = (x, y, fn, id, z, k) => { parts.push({ x, y, fn, id: id || "" }); if (id) tags.push({ p: [x, y, z], id }); };
  const cur = (f) => (ph, s, o) => f(ph, s, o) / A(s, o);
  const bridge = (x, dir, f, ids, snub, rail) => { // half bridge whose node sits at x; dir -1: to the left of the node, 1: to the right
    const fx = x + dir * 34, T0 = rail;
    copper.push([[[fx + dir * 40, T0], [x, T0], [x, TY]]], [[[x, TY], [x, 24], [x + dir * 32, 24], [x + dir * 32, BY]]]);
    const hi = (ph, s) => Math.sin(ph + (S.lead ? -dir * S.lead(s) : 0)) >= 0, sg = dir < 0 ? 1 : -1;
    flow.push({ pts: [[fx + dir * 40, T0], [x, T0], [x, TY]], i: cur((ph, s, o) => hi(ph, s) ? sg * f(ph, s, o) : 0) }, { pts: [[x + dir * 32, BY], [x + dir * 32, 24], [x, 24], [x, TY]], i: cur((ph, s, o) => hi(ph, s) ? 0 : sg * f(ph, s, o)) });
    put(fx, T0 - 4, (b, on) => b.fet(fx, T0, on(ids[0]), ids[0]), ids[0], 38); put(fx - 2, 20, (b, on) => b.fet(fx - 2, 24, on(ids[1]), ids[1]), ids[1], 38);
    if (snub) { put(x + dir * 8, T0 + 11, (b) => b.film(x + dir * 10, T0 + 12, 13, 11, "C_1", 9), "C_1", 21); put(x + dir * 8, 36, (b) => b.film(x + dir * 10, 37, 13, 11, "C_2", 9), "C_2", 21); }
  };
  const row = (items, x, ty, by, f0) => { // returns the x where the row ends
    let f = f0, a = x, open = x;
    const seg = (x1) => { if (x1 - a < 2) return; const g = f; copper.push([[[a, ty], [x1, ty]]], [[[a, by], [x1, by]]]); flow.push({ pts: [[a, ty], [x1, ty]], i: cur(g) }, { pts: [[x1, by], [a, by]], i: cur(g) }); a = x1; };
    for (const it of items) {
      const w = it.w || WID[it.p] || 40, sc = it.sc || (() => 1);
      if (it.t === "s") { const c = x + w / 2; put(c, ty, (b, on, s) => drawP(b, it.p, c, ty, it.id, on(it.id), sc(s)), it.id, TALL[it.p]); x += w; }
      else if (it.t === "d") { const c = x + w / 2, m = (ty + by) / 2; seg(c); const g = it.i; copper.push([[[c, ty], [c, by]]]); flow.push({ pts: [[c, ty], [c, by]], i: cur(g) }); put(c, m, (b, on, s) => drawP(b, it.p, c, it.p === "fet" ? m + 4 : m, it.id, on(it.id), sc(s)), it.id, TALL[it.p]); const p = f; f = (ph, s, o) => p(ph, s, o) - g(ph, s, o); x += w; }
      else if (it.t === "par") { const W0 = Math.max(...it.rows.map((r) => r.ps.reduce((q, [p]) => q + WID[p], 0))) + 10; seg(x + 4); it.rows.forEach((r, i) => { const y = ty + (it.ys || [0, -36, 34])[i], x0 = x + 4, x1 = x + W0; copper.push([[[x0, ty], [x0, y], [x1, y], [x1, ty]]]); flow.push({ pts: [[x0, ty], [x0, y], [x1, y], [x1, ty]], i: cur(r.i) }); const tot = r.ps.reduce((q, [p]) => q + WID[p], 0); let c = (x0 + x1) / 2 - tot / 2; for (const [p, id, k] of r.ps) { const m = c + WID[p] / 2; put(m, y, (b, on, s) => drawP(b, p, m, y, id, on(id), (k || (() => 1))(s)), id, TALL[p]); c += WID[p]; } }); const g = f; copper.push([[[a, by], [x + W0, by]]]); flow.push({ pts: [[x + W0, by], [a, by]], i: cur(g) }); x += W0; a = x; }
      else if (it.t === "cut") { a = x + 12; x += 12; f = it.f; }
      else if (it.t === "src") { const c = x + 20; put(c, (ty + by) / 2, (b) => b.xfmr(c, (ty + by) / 2 - 4, it.id), it.id, 44); x += 46; a = x; const q = x; parts.push({ x: q, y: ty, id: "", fn: (b) => b.post(q, ty) }, { x: q, y: by, id: "", fn: (b) => b.post(q, by) }); }
    }
    return { x, seg, f: () => f, a: () => a };
  };
  let x0 = 0, r;
  if (S.src !== "xf") put(0, 10, (b, on, s) => b.supply(0, 10, F.V(s.Vi || S.V)), S.sid || "V_I", 50);
  const post = (x, y) => parts.push({ x, y, id: "", fn: (b) => b.post(x, y) });
  if (S.src === "hb" || S.src === "twin") { post(29, -36); post(29, BY); bridge(101, -1, S.i0, ["Q_1", "Q_2"], S.snub, -36); copper.push([[[29, BY], [101, BY]]]); flow.push({ pts: [[69, BY], [29, BY]], i: cur((ph, s, o) => Math.sin(ph + (S.lead ? S.lead(s) : 0)) >= 0 ? S.i0(ph, s, o) : 0) }, { pts: [[101, BY], [69, BY]], i: cur(S.i0) }); r = row(S.items, 101, TY, BY, S.i0); }
  else if (S.src === "xf") r = row([{ t: "src", id: S.sid || "T" }, ...S.items], -20, TY, BY, S.i0);
  else { post(29, TY); post(29, BY); r = row(S.items, 29, TY, BY, S.i0); }
  let X = r.x;
  if (S.src === "twin") { r.seg(X + 8); bridge(X + 8, 1, r.f(), ["Q_3", "Q_4"], false, -58); const xe = X + 8 + 74; copper.push([[[29, -36], [29, -58], [xe, -58]]], [[[X + 8, BY], [X + 40, BY]]]); X = xe - 8; }
  if (S.front) { for (const l of S.front.link || []) copper.push([l]); const fr = row(S.front.items, S.front.x(X), 82, 132, S.front.i0); }
  const yk = S.front ? 104 : 80, kb = S.front ? 8 : 60;
  S.knobs.forEach(([id, v], i) => { const kx = kb + i * 58; put(kx, yk, (b, on, s) => b.osc(kx, yk, v(s)), id, 27); });
  const dx = kb + S.knobs.length * 58; put(dx, yk, (b) => b.dial(dx, yk, 17), S.dial[0], 0); tags[tags.length - 1].p = [dx + 28, yk + 6, 0];
  const chipx = S.front ? null : Math.min(X - 30, dx + 90); if (chipx && chipx > dx + 60) parts.push({ x: chipx, y: yk, id: "", fn: (b) => b.chip(chipx, yk) + b.smd(chipx + 26, yk - 6) + b.smd(chipx + 26, yk + 6) });
  const lo = S.src === "xf" ? -34 : -38, hi = X + 16;
  return { ids: parts.map((p) => p.id), spec: { board: { x: lo, y: S.src === "twin" ? -78 : -68, w: hi - lo, d: (S.front ? 156 : 114) + (S.src === "twin" ? 78 : 68), r: 7 }, tall: [[0, -20, 50], [(lo + hi) / 2, -60, 34]], h: 330, az: 62, copper, flow, alt: S.alt, state: (s, o, ph) => (S.lit ? S.lit(ph, s, o) : []).join(), tints: S.tints,
    parts: (b, s, o, ph) => { const L = S.lit ? S.lit(ph, s, o) : [], on = (id) => L.includes(id); return parts.map((p) => [p.x, p.y, p.fn(b, on, s)]); }, dial: (s, o) => [dx, yk, 17, S.dial[1](s, o)], tags: () => tags.map((t) => [t.p, t.id]) } };
}
