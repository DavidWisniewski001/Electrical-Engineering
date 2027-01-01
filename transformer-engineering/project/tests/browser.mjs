// Opens the built lesson, moves every control to both ends, presses every button and looks for faults.
// Usage: node tests/browser.mjs desktop|phone [folder for screenshots] [problem ids...]
import { withPage } from "./cdp.mjs";
import { INPUTS } from "../src/inputs.mjs";
const [size = "desktop", out, ...only] = process.argv.slice(2), phone = size === "phone";
const file = new URL("../../transformer-engineering.html", import.meta.url).pathname.replace(/^\/([A-Z]:)/i, "$1");
let faults = 0, moves = 0, presses = 0;
const fail = (m) => { faults++; console.log("FAIL", m); };
await withPage(file, async (p) => {
  for (const id of only.length ? only : Object.keys(INPUTS)) {
    await p.eval(`location.hash=${JSON.stringify(id)}`); await p.wait(60);
    const r = await p.eval((id) => {
      const el = document.getElementById(id), bad = [], stats = { moves: 0, presses: 0 };
      const look = (when) => {
        if (/NaN|undefined|Infinity/.test(el.innerHTML)) bad.push(when + ": bad number");
        if (document.documentElement.scrollWidth > innerWidth) bad.push(when + ": page scrolls sideways, " + document.documentElement.scrollWidth);
        const s = el.querySelector(".stage svg"), box = s.getBoundingClientRect();
        for (const t of s.querySelectorAll(".fig-label")) { const b = t.getBoundingClientRect(); if (b.left < box.left - 1 || b.right > box.right + 1 || b.top < box.top - 1 || b.bottom > box.bottom + 1) bad.push(when + ": label cut off, " + t.textContent); }
        for (const t of s.querySelectorAll(".iso-solid")) { const b = t.getBoundingClientRect(); if (b.top < box.top || b.left < box.left || b.right > box.right || b.bottom > box.bottom + 12) { bad.push(when + ": drawing cut off"); break; } }
        const g = el.querySelector(".plot svg").getBoundingClientRect();
        for (const t of el.querySelectorAll(".plot text")) { const b = t.getBoundingClientRect(); if (b.left < g.left - 1 || b.right > g.right + 1 || b.bottom > g.bottom + 2) bad.push(when + ": chart label cut off, " + t.textContent); if (t.textContent.startsWith("-0")) bad.push(when + ": minus zero on the chart"); }
        for (const o of el.querySelectorAll(".outs strong")) if (o.scrollWidth > o.clientWidth + 1) bad.push(when + ": readout too wide, " + o.textContent);
      };
      look("start");
      for (const s of el.querySelectorAll("input[type=range]")) { const was = s.value; for (const v of [s.min, s.max]) { s.value = v; s.dispatchEvent(new Event("input", { bubbles: true })); stats.moves++; look(s.id + "=" + v); } s.value = was; s.dispatchEvent(new Event("input", { bubbles: true })); }
      for (const s of el.querySelectorAll("input[type=radio]")) { s.click(); stats.moves++; look(s.name + "=" + s.value); }
      for (const b of el.querySelectorAll("button")) { b.click(); stats.presses++; look(b.textContent); }
      for (const q of el.querySelectorAll(".quiz")) { let right = 0; for (const b of q.querySelectorAll("button")) { b.click(); if (q.querySelector(".reply").textContent.startsWith("Right")) right++; } if (right !== 1) bad.push("quiz has " + right + " right answers"); }
      return { bad, ...stats };
    }, id);
    await p.wait(500); // let the reset finish
    const reset = await p.eval((id) => { const el = document.getElementById(id); el.querySelector(".reset").click(); return new Promise((ok) => setTimeout(() => ok(el.querySelector(".change").textContent), 600)); }, id);
    if (!reset.startsWith("Everything is at")) fail(id + ": reset left " + reset);
    moves += r.moves; presses += r.presses + 1; [...new Set(r.bad)].forEach((b) => fail(id + ": " + b));
    if (out) { const h = await p.eval((id) => document.getElementById(id).getBoundingClientRect().height, id); const y = await p.eval((id) => document.getElementById(id).getBoundingClientRect().top + scrollY, id); await p.shot(`${out}/${size}-${id}.png`, { clip: { x: 0, y, width: phone ? 390 : 1280, height: Math.min(h, 5000) } }); }
  }
  // The keyboard moves a slider.
  await p.eval(`document.querySelector("article:not([hidden]) input[type=range]").focus()`);
  const get = `document.querySelector("article:not([hidden]) input[type=range]").value`, a = await p.eval(get);
  await p.key("ArrowRight", "ArrowRight", 39); await p.wait(60);
  if ((await p.eval(get)) === a) fail("arrow key did not move the slider");
  p.errors.forEach((e) => fail("console: " + e));
}, phone ? { width: 390, height: 844, mobile: true } : { width: 1280, height: 900 });
console.log(`${size}: ${moves} control moves, ${presses} button presses, ${faults} faults`);
process.exit(faults ? 1 : 0);
