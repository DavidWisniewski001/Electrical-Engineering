// Drives the built lesson in one browser page. node tests/browser.mjs [desktop|phone] [first-last]
// On a computer shared with other jobs, run it in parts, such as 0-4 and 5-9.
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { withPage } from "./cdp.mjs";
import { PROBLEMS } from "../src/config.mjs";
const [mode = "desktop", part = "0-9"] = process.argv.slice(2), phone = mode === "phone", [from, to] = part.split("-").map(Number);
const file = fileURLToPath(new URL("../../fpga-digital-design.html", import.meta.url));
let checks = 0, failed = 0, where = "start";
// never hold a browser for long: throw inside the page run so that cdp.mjs still closes the browser
let expire; const deadline = new Promise((_, no) => { expire = setTimeout(() => no(new Error("timed out at " + where)), 15000 * (to - from + 1)); });
const ok = (name, good, note = "") => { checks++; if (!good) { failed++; console.log("FAIL", name, note); } };
const outside = [...readFileSync(file, "utf8").matchAll(/(?:src|href)=["'](https?:[^"']+)|\burl\((?!#)([^)]+)\)|@import/g)].map((m) => m[0]);
ok("no outside files", outside.length === 0, outside.join());

await withPage(file, (page) => Promise.race([deadline, run(page)]), phone ? { width: 390, height: 844, mobile: true } : { width: 1280, height: 900 });
clearTimeout(expire);
async function run(page) {
  const inspect = (id) => (where = id, page.eval)(() => {
    const bad = [], app = document.querySelector("#app"), svg = document.querySelector("#figure svg").getBoundingClientRect();
    if (/NaN|undefined|Infinity|\[object/.test(app.innerText + document.querySelector("#figure").innerHTML + (document.querySelector("#plot")?.innerHTML || ""))) bad.push("bad value on screen");
    if (document.documentElement.scrollWidth > innerWidth) bad.push("sideways scroll " + document.documentElement.scrollWidth);
    const tags = [...document.querySelectorAll(".tag text")].map((t) => ({ n: t.textContent, b: t.getBoundingClientRect() }));
    for (const { n, b } of tags) if (b.left < 0 || b.right > innerWidth || b.top < svg.top - 1 || b.bottom > svg.bottom + 1) bad.push("label cut off: " + n);
    tags.forEach((a, i) => tags.slice(i + 1).forEach((c) => { const x = Math.min(a.b.right, c.b.right) - Math.max(a.b.left, c.b.left), y = Math.min(a.b.bottom, c.b.bottom) - Math.max(a.b.top, c.b.top); if (x > 2 && y > 4) bad.push(`labels overlap: ${a.n} / ${c.n}`); }));
    return bad;
  }).then((bad) => bad.forEach((b) => ok(id, false, b))).then(() => checks++);
  const change = (sel, v) => page.eval((s, x) => { const e = document.querySelector(s); if (x === null) e.click(); else { e.value = x; e.dispatchEvent(new Event("input", { bubbles: true })); } }, sel, v);
  const reset = () => page.eval(() => document.querySelector("#reset").click());
  const state = () => page.eval(() => document.querySelector("#rows").innerText + document.querySelector("#steps").innerText);
  // reduced motion for the sweeps: drawings settle at once
  await page.send("Emulation.setEmulatedMedia", { features: [{ name: "prefers-reduced-motion", value: "reduce" }] });
  for (const p of PROBLEMS.slice(from, to + 1)) {
    await page.eval((i) => { location.hash = i; }, p.id); await page.wait(60);
    ok(p.id + " opens", await page.eval((i) => document.querySelector("#jump").value === i && document.activeElement.tagName === "H1", p.id));
    await inspect(p.id + " start");
    const first = await state();
    for (const c of p.controls) {
      const values = c.type === "range" ? [c.min, c.max] : c.options;
      if (c.type === "set") for (let b = 0; b < 8; b++) { await change(`[data-bit="${b}"]`, null); await inspect(`${p.id} set ${b}`); }
      else for (const v of values) { if (c.type === "choice") { await change(`[name="c-${c.key}"][value="${v}"]`, null); } else await change(`#c-${c.key}`, String(v)); await inspect(`${p.id} ${c.key}=${v}`); }
      ok(`${p.id} ${c.key} cause line`, await page.eval(() => document.querySelector("#cause").textContent.length > 20));
      await reset(); ok(`${p.id} reset after ${c.key}`, (await state()) === first);
    }
    // all controls at their low ends together, then all at the high ends
    for (const end of [0, 1]) { for (const c of p.controls) if (c.type === "range") await change(`#c-${c.key}`, String(end ? c.max : c.min)); else if (c.type === "select") await change(`#c-${c.key}`, c.options.at(end - 1)); else if (c.type === "choice") await change(`[name="c-${c.key}"][value="${c.options.at(end ? -1 : 0)}"]`, null); await inspect(`${p.id} all ${end ? "high" : "low"}`); }
    await reset();
    for (const q of ["predict", "check"]) { const good = []; for (let k = 0; k < 3; k++) good.push(await page.eval((n, j) => { document.querySelectorAll(`[name="${n}"]`)[j].click(); const a = document.querySelector(`[data-quiz="${n}"] .answer`); return a.classList.contains("good") + "|" + (a.textContent.length > 15); }, q, k)); ok(`${p.id} ${q} answers`, good.filter((g) => g === "true|true").length === 1 && good.filter((g) => g === "false|true").length === 2, good.join()); }
    if (await page.eval(() => !!document.querySelector("details"))) { await page.eval(() => { document.querySelector("details").open = true; const s = document.querySelector(".chart svg"), b = s.getBoundingClientRect(); s.dispatchEvent(new PointerEvent("pointermove", { clientX: b.left + b.width / 2, clientY: b.top + 40, bubbles: true })); }); ok(p.id + " hover value", await page.eval(() => document.querySelector("#tip").textContent.length > 4)); await inspect(p.id + " table open"); }
    // a real arrow key on the first slider
    const slider = p.controls.find((c) => c.type === "range");
    if (slider) { const before = await page.eval((k) => { const e = document.querySelector("#c-" + k); e.focus(); return e.value; }, slider.key); const k = before === String(slider.min) ? ["ArrowRight", "ArrowRight", 39] : ["ArrowLeft", "ArrowLeft", 37]; await page.key(...k); ok(p.id + " arrow key", (await page.eval((k) => document.querySelector("#c-" + k).value, slider.key)) !== before); await reset(); }
    for (const c of p.controls.filter((q) => q.play)) { await page.eval((k) => document.querySelector(`[data-play="${k}"]`).click(), c.key); await page.wait(c.play * 2 + 60); const v = await page.eval((k) => document.querySelector("#c-" + k).value, c.key); await page.eval((k) => document.querySelector(`[data-play="${k}"]`).click(), c.key); ok(`${p.id} play runs, stops`, Number(v) !== p.start[c.key] && (await page.eval((k) => document.querySelector(`[data-play="${k}"]`).textContent, c.key)) === "Play", v); }
  }
  // with motion: the drawing eases to the same end state
  await page.send("Emulation.setEmulatedMedia", { features: [{ name: "prefers-reduced-motion", value: "no-preference" }] });
  await reset(); const c0 = PROBLEMS[Math.min(to, 9)].controls.find((c) => c.type === "range"); await change(`#c-${c0.key}`, String(c0.max)); await page.wait(500); const eased = await page.eval(() => document.querySelector("#figure").innerHTML);
  await page.send("Emulation.setEmulatedMedia", { features: [{ name: "prefers-reduced-motion", value: "reduce" }] }); await change(`#c-${c0.key}`, String(c0.max)); ok("eased drawing ends where the still one is", eased === (await page.eval(() => document.querySelector("#figure").innerHTML)));
  ok("no console errors", page.errors.length === 0, page.errors.join("\n"));
}
console.log(`${mode} ${part}: ${checks} checks, ${failed} failed`);
process.exitCode = failed ? 1 : 0;
