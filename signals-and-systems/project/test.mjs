// Opens the built page in headless Chrome, solves all 11 practice problems and checks key numbers. Run: node test.mjs
import { spawnSync } from "node:child_process";
import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
const run = () => {
  const out = [], $ = (id) => document.getElementById(id), ok = (c, m) => out.push((c ? "ok    " : "FAIL  ") + m);
  const set = (id, v) => { const e = $(id); e.value = v; e.dispatchEvent(new Event("input", { bubbles: true })); };
  const check = (p) => { document.querySelector(`#${p} [data-do=check]`).click(); return document.querySelector(`#${p} .fb`).textContent; };
  const solved = (p) => { const t = check(p); ok($(p).hasAttribute("data-ok"), `${p}: right answer accepted (${t})`); };
  for (const p of document.querySelectorAll(".prob")) { check(p.id); ok(!p.hasAttribute("data-ok"), `${p.id}: blank answer refused`); }
  set("d-T", 2); solved("p-period");
  for (const [p, a] of [["p-rate", ["3.82"]], ["p-steps", ["1", "0.8", "0.14", "0.112"]], ["p-chain", ["1", "7", "10", "-1", "-5"]], ["p-gain", ["2.12", "45"]]]) { a.forEach((v, i) => set(`${p}-${i}`, v)); solved(p); }
  for (const [p, a] of [["p-sort", [0, 0, 0, 0, 0, 1, 1, 0, 0, 1, 1, 1]], ["p-verdict", [0, 1, 2, 0]]]) { document.querySelectorAll(`#${p} [data-c]`).forEach((s, i) => s.children[a[i]].click()); solved(p); }
  for (const [p, id, a, step] of [["p-pulse", "b-pulse", [0, 0, 1, 1, 1, 0, 0, 1, 1, 1, 1], 1], ["p-trap", "b-trap", [0, 0, 1, 2, 2, 2, 2, 1, 0, 0, 0], 1], ["p-tri", "b-tri", [0, 2, 4, 6, 4, 2, 0, 0], 1], ["p-bars", "b-bars", [0, 2, 0, 0, 1, 0, 0], .5]]) {
    const key = (k) => $(id).dispatchEvent(new KeyboardEvent("keydown", { key: k, bubbles: true })); a.forEach(() => key("ArrowLeft"));
    a.forEach((v, i) => { for (let j = 0; j < Math.round(v / step); j++) key("ArrowUp"); if (i < a.length - 1) key("ArrowRight"); }); solved(p); }
  const says = (id, t) => ok($(id).textContent.includes(t), `${id} says "${t}"`);
  for (const [k, peak] of [[1, "1.137"], [3, "1.100"], [15, "1.090"]]) { set("h-k", k); says("h-say", peak); }                 // Sundararajan, figure 7.5
  [20, 5, 27, 21, 11, 12, 4].forEach((y, n) => { set("c-n", n); ok($("c-say").textContent.endsWith("= " + y), `convolution y(${n}) = ${y}`); }); // section 4.3
  set("f-0", 2); set("f-c", 2); says("f-say", "0.707"); says("f-say", "45°");
  set("m-f", 9); set("m-s", 10); says("m-say", "looks exactly like 1 Hz");
  ok(document.documentElement.scrollWidth <= innerWidth, "no sideways scrolling");
  return out.join("\n");
};
const dir = fileURLToPath(new URL(".", import.meta.url)), steps = join(mkdtempSync(join(tmpdir(), "signals-")), "steps.json");
writeFileSync(steps, JSON.stringify([["wait", 800], ["eval", `(${run})()`]]));
let bad = 0;
for (const width of ["1280", "360"]) {
  const r = spawnSync(process.execPath, [join(dir, "tools/drive.mjs"), join(dir, "../signals-and-systems.html"), "--actions", steps, "--width", width, "--height", "900"], { encoding: "utf8" });
  const text = r.stdout + r.stderr, line = text.split("\n").find((l) => l.startsWith("eval: ")), lines = line ? JSON.parse(line.slice(6)).split("\n") : [];
  const fails = lines.filter((l) => l.startsWith("FAIL")); console.log(`${width} px wide: ${lines.length - fails.length} of ${lines.length} checks passed`); fails.forEach((l) => console.log(l));
  if (!lines.length || fails.length || !/console: clean/.test(text)) { bad++; if (!lines.length || !/console: clean/.test(text)) console.log(text.slice(-1500)); }
}
process.exit(bad ? 1 : 0);
