// Moves every control to both ends and presses every button, in a real browser.
// Run through one browser at a time: node tests/browser.mjs [width] [ids]
import { withPage } from "./cdp.mjs";
import { CONTROLS } from "../src/controls.mjs";
const width = +(process.argv[2] ?? 1280), ids = (process.argv[3] ?? Object.keys(CONTROLS).join(",")).split(","), reduced = process.argv[4] === "reduced";
const problems = [];
await withPage(new URL("../../telecommunications.html", import.meta.url).pathname.replace(/^\/(\w:)/, "$1"), async (p) => {
  const wide = await p.eval(() => document.documentElement.scrollWidth - innerWidth); if (wide > 0) problems.push(`page is ${wide}px too wide`);
  let states = 0, presses = 0;
  for (const id of ids) {
    const r = await p.eval((id) => {
      const root = document.getElementById(id), bad = [], seen = new Set(); let states = 0, presses = 0;
      const look = (what) => {
        states++; const add = (m) => { if (!seen.has(m + what)) { seen.add(m + what); bad.push(`${id} [${what}] ${m}`); } };
        if (/NaN|Infinity|undefined|null/.test(root.textContent) || /NaN|Infinity|undefined/.test(root.querySelector(".art").innerHTML + root.querySelector(".plots").innerHTML)) add("bad value on the page");
        const box = root.querySelector(".art").getBoundingClientRect(), tags = [...root.querySelectorAll(".tag text")].map((t) => [t.textContent, t.getBoundingClientRect()]);
        tags.forEach(([t, a], i) => { if (a.left < box.left - 1 || a.right > box.right + 1 || a.top < box.top - 1 || a.bottom > box.bottom + 1) add(`label "${t}" is cut off (L${(a.left - box.left).toFixed(0)} R${(box.right - a.right).toFixed(0)} T${(a.top - box.top).toFixed(0)} B${(box.bottom - a.bottom).toFixed(0)})`); tags.slice(i + 1).forEach(([u, b]) => { const w = Math.min(a.right, b.right) - Math.max(a.left, b.left), h = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top); if (w > 2 && h > 5) add(`labels "${t}" and "${u}" overlap by ${w.toFixed(0)}x${h.toFixed(0)}`); }); });
      };
      const reset = root.querySelector(".reset"); look("start");
      for (const s of root.querySelectorAll(".control input")) { for (const v of [s.min, s.max, (+s.min + +s.max) / 2]) { s.value = v; s.dispatchEvent(new Event("input", { bubbles: true })); look(`${s.id}=${v}`); if (!root.querySelector(".change").textContent) bad.push(`${s.id}: no change text`); } reset.click(); }
      for (const s of root.querySelectorAll(".control select")) { for (let k = 0; k < s.options.length; k++) { s.selectedIndex = k; s.dispatchEvent(new Event("change", { bubbles: true })); look(`${s.id}=${s.options[k].text}`); } reset.click(); }
      const all = [...root.querySelectorAll(".control input")]; for (const end of ["min", "max"]) { for (const s of all) { s.value = s[end]; s.dispatchEvent(new Event("input", { bubbles: true })); } look(`all sliders at ${end}`); } reset.click();
      for (const b of root.querySelectorAll("button")) { b.click(); presses++; look(`button ${b.textContent}`); } reset.click();
      for (const q of root.querySelectorAll(".quiz")) { const n = []; for (const i of q.querySelectorAll("input")) { i.click(); presses++; n.push(q.querySelector(".feedback.yes") ? 1 : 0); if (q.querySelector(".feedback").textContent.length < 20) bad.push(`${id} quiz has no feedback`); } if (n.reduce((a, b) => a + b, 0) !== 1) bad.push(`${id} quiz does not have exactly one right answer`); }
      const back = [...root.querySelectorAll(".results tbody tr")].every((r) => r.children[1].textContent === r.children[2].textContent); if (!back) bad.push(`${id} reset does not return to the book's values`);
      const small = [...root.querySelectorAll("p,td,th,span,li,h2,h3")].filter((e) => e.scrollWidth > e.clientWidth + 2 && getComputedStyle(e).display === "block" && e.clientWidth > 0).length; if (small) bad.push(`${id} ${small} text blocks overflow`);
      return { bad, states, presses };
    }, id);
    problems.push(...r.bad); states += r.states; presses += r.presses;
  }
  // Keyboard: focus a slider and press the right arrow
  const before = await p.eval((id) => { const s = document.querySelector(`#${id} .control input`); s.focus(); return s.value; }, ids[0]); await p.key("ArrowRight", "ArrowRight", 39); const after = await p.eval((id) => document.querySelector(`#${id} .control input`).value, ids[0]); if (before === after) problems.push("arrow key did not move the slider");
  if (reduced && (await p.eval(() => getComputedStyle(document.documentElement).scrollBehavior)) !== "auto") problems.push("reduced motion is ignored");
  problems.push(...p.errors.map((e) => `console: ${e}`));
  console.log(`${width}px${reduced ? ", reduced motion" : ""}: ${ids.length} problems, ${states} control states, ${presses} button and answer presses, ${problems.length} faults`);
}, { width, height: 900, mobile: width < 600, reducedMotion: reduced });
if (problems.length) { console.log(problems.join("\n")); process.exit(1); }
