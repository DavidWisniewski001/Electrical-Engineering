// Shared helpers for the newer chapters (6 onwards): waveform building and merging a chapter's text into the page's strings.
import { trace, flat } from "./ch2.mjs";
export const span = (a, b, n) => Array.from({ length: n + 1 }, (_, i) => a + ((b - a) * i) / n);
// g(t) gives { part: [volts, amps, flux?, extra?] }; x = { part: { k: name in the chapter's `extra` text, un, f } } adds a channel for the extra value.
// Times lie within one cycle, and curved stretches need enough cuts.
export const pack = (T, cuts, g, names, { fx = [], pri = [], p = [], x = {} } = {}) => names.map((k) => ({
  part: k, v: trace(T, cuts, g, k, 0), i: trace(T, cuts, g, k, 1), ...(x[k] ? { x: { ...x[k], q: trace(T, cuts, g, k, 3) } } : {}), ...(pri.includes(k) ? { vk: "priV" } : {}), ...(fx.includes(k) ? { fx: trace(T, cuts, g, k, 2) } : {}), ...(p.includes(k) ? { p: trace(T, cuts, (t) => { const q = g(t); return { ...q, [k]: [q[k][0] * q[k][1]] }; }, k, 0) } : {}),
}));
export const load = (V, I) => ({ part: "Load", v: flat(V), i: flat(I) });
export const mean = (q) => { let m = 0; for (let j = 1; j < q.length; j++) m += ((q[j][0] - q[j - 1][0]) * (q[j][1] + q[j - 1][1])) / 2; return m; };
export const centre = (q, k = "i") => { const m = mean(q[k]); q[k] = q[k].map(([a, b]) => [a, b - m]); return q; };
// A drive signal that is on between a and b, both as a share of the cycle.
export const box = (a, b) => [[0, a > 0 ? 0 : 1], ...(a > 0 ? [[a, 0], [a, 1]] : []), [b, 1], ...(b < 1 ? [[b, 0], [1, 0]] : [])];
export const bisect = (f, a, b, n = 60) => { const up = f(b) > f(a); for (let i = 0; i < n; i++) { const m = (a + b) / 2; if (f(m) > 0 === up) b = m; else a = m; } return (a + b) / 2; };
// Chapter text goes into the same strings object the older chapters use.
export function addChapter(STR, STEPS, n, t) {
  Object.assign(STR.problems, t.problems); Object.assign(STR.pwNames, t.names); Object.assign(STR.scopePw, t.scope); Object.assign(STR.dragSet, t.drag || {}); Object.assign(STR.is, t.is || {}); STR.extra = { ...STR.extra, ...t.extra }; Object.assign(STEPS, t.steps);
  for (const [k, v] of Object.entries(t.parts)) STR.parts["pw" + k] = v;
  STR.chapters[n] = t.chapter; STR.openNext[n] = `Open Chapter ${n}`;
  for (const [k, v] of Object.entries(t.recap)) STR[k + n] = v;
}
