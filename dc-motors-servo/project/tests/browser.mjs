// Moves every control to both ends, presses every button and looks for errors, bad numbers and sideways scrolling.
// Usage: node tests/browser.mjs <width> <part 1 or 2>
import { fileURLToPath } from "node:url";
import { withPage } from "./cdp.mjs";
const width = Number(process.argv[2] ?? 1280), part = Number(process.argv[3] ?? 1), file = fileURLToPath(new URL("../../dc-motors-servo.html", import.meta.url));
const result = await withPage(file, async (page) => {
  const r = await page.eval(async (part) => {
    const problems = [], frame = () => new Promise((r) => setTimeout(r, 40)), all = [...document.querySelectorAll(".prob")], use = part === 1 ? all.slice(0, 5) : all.slice(5); let sliders = 0, buttons = 0, checks = 0;
    const look = (s, what) => { checks++; const t = s.textContent, h = s.querySelector(".bench").innerHTML; if (/NaN|undefined|Infinity|\[object/.test(t) || /NaN|undefined|Infinity/.test(h)) problems.push(`${s.id}: bad number after ${what}`); if (document.documentElement.scrollWidth > innerWidth) problems.push(`${s.id}: scrolls sideways after ${what}`);
      for (const e of s.querySelectorAll("output,.outs .v,.outs .b,button,.change")) if (e.offsetParent && e.scrollWidth > e.clientWidth + 1 && e.clientWidth) problems.push(`${s.id}: text cut off after ${what}: ${e.textContent.slice(0, 40)}`); };
    const start = {};
    for (const s of use) {
      const outs = () => s.querySelector(".outs").textContent + s.querySelector(".work").textContent, reset = s.querySelector(".reset"); reset.click(); await frame(); start[s.id] = outs(); look(s, "start");
      const slide = async () => { for (const i of s.querySelectorAll("input[type=range]")) { if (!i.offsetParent) continue; sliders++; for (const v of [i.min, i.max, (Number(i.min) + Number(i.max)) / 2]) { const before = i.value; i.value = v; i.dispatchEvent(new Event("input", { bubbles: true })); await frame(); look(s, `${i.id} = ${v}`); if (i.value !== before && !s.querySelector(".change").textContent.trim()) problems.push(`${s.id}: no change line`); } } };
      await slide();
      for (const b of s.querySelectorAll(".seg button")) { buttons++; b.click(); await frame(); if (b.getAttribute("aria-pressed") !== "true") problems.push(`${s.id}: ${b.textContent} not pressed`); look(s, b.textContent); await slide(); }
      for (const q of s.querySelectorAll(".quiz")) { let right = 0; for (const b of q.querySelectorAll("button")) { buttons++; b.click(); right += b.classList.contains("right"); const f = q.querySelector(".feedback"); if (f.hidden || f.textContent.length < 40) problems.push(`${s.id}: no feedback`); } if (right !== 1) problems.push(`${s.id}: ${right} right answers`); }
      for (const b of s.querySelectorAll(".acts button:not(.reset)")) { buttons += 1; b.click(); await new Promise((r) => setTimeout(r, 200)); look(s, b.textContent); b.click(); }
      reset.click(); buttons++; await frame(); if (outs() !== start[s.id]) problems.push(`${s.id}: reset does not restore the start`);
    }
    const small = [...document.querySelectorAll("button,input[type=range]")].filter((e) => e.offsetParent && e.getBoundingClientRect().height < 32).length;
    const dead = [...document.querySelectorAll('a[href^="#"]')].filter((a) => !document.getElementById(a.hash.slice(1))).length;
    return { sliders, buttons, checks, problems: [...new Set(problems)], small, dead, sections: use.map((s) => s.id) };
  }, part);
  // keyboard: arrow key moves a slider, and the bench turns while motion is on
  const id = r.sections[0];
  await page.eval((id) => { const i = document.querySelector(`#${id} input[type=range]`); i.scrollIntoView({ block: "center" }); i.focus({ preventScroll: true }); }, id);
  const before = await page.eval((id) => document.querySelector(`#${id} input[type=range]`).value, id); await page.key("ArrowRight", "ArrowRight", 39); await page.wait(100);
  r.keyboard = before !== (await page.eval((id) => document.querySelector(`#${id} input[type=range]`).value, id));
  const spot = () => page.eval((id) => document.querySelector(`#${id} .fig`).innerHTML, id);
  for (let y = -1, i = 0; i < 40; i++) { const now = await page.eval(() => scrollY); if (now === y) break; y = now; await page.wait(150); } // smooth scrolling must finish first
  const s1 = await spot(); await page.wait(700); r.moves = s1 !== (await spot());
  r.errors = page.errors; return r;
}, { width, height: 850, mobile: width < 600 });
const still = await withPage(file, async (page) => { const snap = () => page.eval(() => [...document.querySelectorAll(".fig")].map((f) => f.innerHTML).join("").length + document.querySelector(".fig").innerHTML); await page.eval(() => document.querySelector(".fig").scrollIntoView()); await page.wait(200); const a = await snap(); await page.wait(600); return a === (await snap()) && !page.errors.length; }, { width, height: 850, mobile: width < 600, reducedMotion: true });
const good = !result.problems.length && !result.errors.length && !result.dead && !result.small && result.keyboard && result.moves && still;
console.log(`${width} px, part ${part}: ${good ? "PASS" : "FAIL"}`, JSON.stringify({ ...result, stillUnderReducedMotion: still }));
process.exit(good ? 0 : 1);
