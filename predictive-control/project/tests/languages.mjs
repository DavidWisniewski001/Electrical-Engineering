// Every translation must have the shape of the English text, the same numbers, placeholders and links, and no English left over.
import en from "../src/lang/content.en.mjs"; import es from "../src/lang/content.es.mjs"; import pt from "../src/lang/content.pt.mjs"; import tl from "../src/lang/content.tl.mjs";
import { PROBLEMS, bookOf } from "../src/problems.mjs";
let bad = 0; const fail = (...a) => { bad++; console.log("FAIL", ...a); };
const nums = (s) => (s.replace(/(\d),(?=\d)/g, "$1.").match(/\d+(?:\.\d+)?/g) || []).sort().join(" "), marks = (s) => (s.match(/\{\w+\}|@\w+/g) || []).sort().join(" ");
const same = (l, a, b, at) => {
  if (typeof a !== typeof b || Array.isArray(a) !== Array.isArray(b)) return fail(l, at, "different shape");
  if (typeof a === "string") {
    if (a.startsWith("$$")) { if (a !== b) fail(l, at, "equation changed"); return; }
    if (marks(a) !== marks(b)) fail(l, at, "placeholders", marks(a), "|", marks(b));
    if (nums(a) !== nums(b)) fail(l, at, "numbers", nums(a), "|", nums(b));
    if (a === b && a.split(" ").length > (l === "tl" ? 4 : 3) && !/^[\d\s.,=+−×/()A-Z]*$/.test(a)) fail(l, at, "still English:", a);
  } else if (a && typeof a === "object") for (const k of new Set([...Object.keys(a), ...Object.keys(b)])) k in a && k in b ? same(l, a[k], b[k], `${at}.${k}`) : fail(l, `${at}.${k}`, "missing");
};
for (const [l, t] of Object.entries({ es, pt, tl })) {
  same(l, en, t, "");
  for (const p of PROBLEMS) { // the worked solutions, with the book's values and with every control at both ends
    if (p.seat) continue;
    const b = bookOf(p), cases = [b, ...p.controls.flatMap((c) => (c.type ? [] : [{ ...b, [c.id]: c.min }, { ...b, [c.id]: c.max }]))];
    for (const v of cases) { const r = p.solve(v, 1), x = en.problems[p.id].work(r, v).join(" "), y = t.problems[p.id].work(r, v).join(" "); if (/undefined|NaN/.test(y)) fail(l, p.id, y); if (nums(x) !== nums(y)) fail(l, p.id, "worked numbers", x, "|", y); }
  }
}
console.log(bad, "failures in the translations"); process.exit(bad ? 1 : 0);
