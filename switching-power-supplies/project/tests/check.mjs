// Shared checks for the newer chapters: slider sweeps, waveform shape, balance over a cycle and the design challenges.
import { initial, meets } from "../src/problems.mjs";
export const int = (a) => { let e = 0; for (let k = 1; k < a.length; k++) e += ((a[k][1] + a[k - 1][1]) / 2) * (a[k][0] - a[k - 1][0]); return e; };
export const abs = (a) => int(a.map(([x, y]) => [x, Math.abs(y)]));
export function tester(ch) {
  let bad = 0; const M = ch.MODEL, prob = (id) => ch.PROBLEMS.find((p) => p.id === id);
  const fail = (...x) => { bad++; if (bad < 25) console.log("FAIL", ...x); };
  const near = (n, a, b, tol) => { const ok = Math.abs(a - b) <= tol; if (!ok) bad++; console.log(ok ? "ok  " : "FAIL", n, "model", +a.toPrecision(5), "book", b); };
  const run = (id, o = {}) => M[id]({ ...initial(prob(id)), ...o });
  for (const p of ch.PROBLEMS) ch.CHALLENGE[p.id].forEach((g, n) => {
    const S = (x) => { const s = initial(p); for (const k in x) { const c = p.controls.find((q) => q.key === k); if (c) { const st = (x[k] - c.min) / c.step; if (x[k] < c.min || x[k] > c.max || Math.abs(st - Math.round(st)) > 1e-6) fail("off-slider", p.id, n, k); s[k] = x[k] * c.scale; } else s[k] = x[k]; } return s; };
    const a = S(g.keep), b = S({ ...g.keep, ...g.sol }), ra = M[p.id](a), rb = M[p.id](b);
    if (g.need.every((q) => meets(a, ra, q))) fail("already solved", p.id, n); if (!g.need.every((q) => meets(b, rb, q))) fail("solution fails", p.id, n, g.need.map((q) => [q[0], rb[q[0]] ?? b[q[0]]]));
  });
  // each(id, count, check): random and corner slider settings; volts and amps name parts whose mean voltage or current must be zero.
  const each = (id, count, { volts = [], amps = [], semi = [], more, tol = 0.012 } = {}) => {
    const p = prob(id), nc = p.controls.length; for (let n = 0; n < count; n++) {
      const s = initial(p); for (const c of p.controls) s[c.key] = (n < 1 << nc ? ((n >> p.controls.indexOf(c)) & 1 ? c.max : c.min) : c.min + Math.round((Math.random() * (c.max - c.min)) / c.step) * c.step) * c.scale; if (p.toggle) s[p.toggle.key] = p.toggle.options[(n + (n >> nc)) % p.toggle.options.length];
      const r = M[id](s), say = (...t) => fail(id, ...t, JSON.stringify(s)); for (const k in r) if (typeof r[k] === "number" && !isFinite(r[k])) say("NaN", k);
      const w = r.waves(s, r), g = (k) => w.list.find((q) => q.part === k); let ok = true;
      for (const c of w.list) for (const [k, y] of [["x", c.x && c.x.q]]) if (y && y.some((q) => !isFinite(q[1]))) say("shape", c.part, k); for (const c of w.list) for (const k of ["v", "i", "p", "saw", "lev", "gate", "gate2", "fx"]) if (c[k] && (c[k][0][0] !== 0 || Math.abs(c[k].at(-1)[0] - 1) > 1e-9 || c[k].some((q, j) => !isFinite(q[1]) || (j && q[0] < c[k][j - 1][0] - 1e-9)))) { say("shape", c.part, k); ok = false; }
      if (!ok) break;
      if (!r.latch) { for (const k of volts) if (g(k) && Math.abs(int(g(k).v)) > tol * abs(g(k).v) + 1e-3) say("volt-seconds", k, int(g(k).v), abs(g(k).v)); for (const k of amps) if (g(k) && Math.abs(int(g(k).i)) > tol * abs(g(k).i) + 1e-3 * (1 + Math.abs(g("Load")?.i[0][1] ?? 0))) say("charge", k, int(g(k).i), abs(g(k).i)); }
      for (const k of semi) if (g(k) && Math.min(...g(k).i.map((q) => q[1])) < -1e-6) say("reverse current", k); if (more) more(s, r, g, say);
    }
  };
  return { near, run, each, fail, int, abs, done: (n) => { console.log(bad ? `Chapter ${n}: ${bad} FAILURES` : `Chapter ${n}: all pass`); process.exitCode = bad ? 1 : process.exitCode; } };
}
