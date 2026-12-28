/* every language must have the same shape as English, the same numbers, the same right answers, and every worked-step phrase */
import { readFileSync } from "node:fs"; import { dirname, join } from "node:path"; import { fileURLToPath } from "node:url";
const S = join(dirname(fileURLToPath(import.meta.url)), ".."), r = (f) => readFileSync(join(S, f), "utf8");
const STR = new Function(r("src/strings.js") + ["es", "pt", "tl"].map((l) => r(`lang/${l}.js`)).join("\n") + ";return STR")();
const keys = [...new Set([...r("src/app.js").matchAll(/\bw\("([^"]+)"/g)].map((m) => m[1]))]; let bad = 0; const no = (...a) => { bad++; console.log(...a); };
const nums = (t) => (t.replace(/<sub>[^<]*<\/sub>/g, "").match(/\d+(\.\d+)?/g) || []).sort().join(" ");
for (const l of ["es", "pt", "tl"]) {
  const walk = (a, b, p) => { if (typeof a !== typeof b || Array.isArray(a) !== Array.isArray(b)) return no(l, p, "type", typeof a, typeof b);
    if (typeof a === "string") { if (p !== "ui.mt" && !b) no(l, p, "empty"); if (nums(a) !== nums(b)) no(l, p, "numbers\n  ", nums(a), "\n  ", nums(b)); const q = (t) => (t.match(/<\/?(p|ul|li|b)\b|Q<sub>\d|\bC[1-4]\b/g) || []).sort().join(); if (q(a) !== q(b)) no(l, p, "tags or parts\n  ", q(a), "\n  ", q(b)); }
    else if (a && typeof a === "object") { for (const k of new Set([...Object.keys(a), ...Object.keys(b)])) if (!(k in a) || !(k in b)) no(l, p + "." + k, k in a ? "missing" : "extra"); else walk(a[k], b[k], p ? p + "." + k : k); } else if (a !== b) no(l, p, a, b); };
  const { w, ...rest } = STR[l]; walk(STR.en, rest, ""); for (const k of keys) if (!w[k]) no(l, "worked step missing:", k); for (const k of Object.keys(w)) if (!keys.includes(k)) no(l, "unused:", k);
}
console.log(keys.length, "worked phrases,", bad, "problems"); if (bad) process.exit(1);
