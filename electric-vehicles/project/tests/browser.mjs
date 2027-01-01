// Browser checks, no packages: node tests/browser.mjs [desktop|phone|reduced] [folder for screenshots]
import { withPage } from "./cdp.mjs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
import { mkdirSync } from "node:fs";
const here = dirname(fileURLToPath(import.meta.url)), file = join(here, "..", "..", "electric-vehicles.html");
const mode = process.argv[2] ?? "desktop", shots = process.argv[3];
const size = { desktop: { width: 1280, height: 900 }, phone: { width: 375, height: 812, mobile: true }, reduced: { width: 1280, height: 900, reducedMotion: true }, wide: { width: 1920, height: 1080 }, tablet: { width: 768, height: 1024 } }[mode];
if (shots) mkdirSync(shots, { recursive: true });
let bad = 0; const say = (ok, t) => { if (!ok) bad++; console.log(`${ok ? "ok  " : "FAIL"} ${t}`); };
await withPage(file, async (p) => {
  await p.wait(500);
  const r = await p.eval(async () => {
    const pause = (ms) => new Promise((f) => setTimeout(f, ms)), junk = [], small = []; let moves = 0, radios = 0;
    const look = (where, sec) => { const m = (sec.innerText + sec.querySelector(".art").innerHTML + sec.querySelector(".plot").innerHTML).match(/NaN|undefined|Infinity|\[object/); if (m) junk.push(`${where}: ${m[0]}`); };
    const over = () => document.documentElement.scrollWidth - innerWidth;
    let widest = over();
    const secs = [...document.querySelectorAll("section:not(#recap)")], resets = [];
    for (const s of secs) {
      s.scrollIntoView(); const before = s.querySelector("tbody").innerText;
      for (const i of s.querySelectorAll("input[type=range]")) for (const v of [i.min, i.max]) { i.value = v; i.dispatchEvent(new Event("input", { bubbles: true })); moves++; look(`${s.id} ${i.id}=${v}`, s); widest = Math.max(widest, over()); await pause(8); }
      for (const q of s.querySelectorAll("select")) for (const o of q.options) { q.value = o.value; q.dispatchEvent(new Event("change", { bubbles: true })); moves++; look(`${s.id} ${o.value}`, s); await pause(8); }
      s.querySelector(".side button").click(); await pause(380); look(s.id + " reset", s);
      resets.push(s.querySelector("tbody").innerText === before);
      for (const x of s.querySelectorAll("input[type=radio]")) { x.click(); radios++; if (!x.closest(".ask").querySelector(".answer").textContent) junk.push(`${s.id} no feedback`); }
      s.querySelectorAll("input[type=range],button,select,fieldset label").forEach((e) => { const h = e.getBoundingClientRect().height; if (h < 28) small.push(`${e.id || e.textContent} ${h}`); });
    }
    const names = [...document.querySelectorAll("input,select,button")].filter((e) => !(e.labels?.length || e.textContent)).length;
    // labels in the drawings: overlaps and cut-offs
    const labels = [];
    for (const s of secs) {
      const box = s.querySelector("figure").getBoundingClientRect(), t = [...s.querySelectorAll(".ev-name text")].map((e) => [e.textContent, e.getBoundingClientRect()]);
      t.forEach(([a, x], i) => {
        if (x.left < box.left - 1 || x.right > box.right + 1 || x.top < box.top - 1) labels.push(`${s.id}: ${a} is cut off`);
        for (const [b, y] of t.slice(i + 1)) if (x.left < y.right - 2 && y.left < x.right - 2 && x.top < y.bottom - 3 && y.top < x.bottom - 3) labels.push(`${s.id}: ${a} overlaps ${b}`);
      });
      const pt = [...s.querySelectorAll(".plot text")].map((e) => [e.textContent, e.getBoundingClientRect()]);
      const pb = s.querySelector(".plot").getBoundingClientRect();
      pt.forEach(([a, x], i) => { if (x.right > innerWidth) labels.push(`${s.id}: plot text ${a} runs off`); for (const [b, y] of pt.slice(i + 1)) if (x.left < y.right - 1 && y.left < x.right - 1 && x.top < y.bottom - 4 && y.top < x.bottom - 4) labels.push(`${s.id}: plot ${a} overlaps ${b}`); });
    }
    return { n: secs.length, moves, radios, junk, small, widest, resets, names, labels, running: document.getAnimations().filter((a) => a.playState === "running").length };
  });
  say(r.n === 10, `${r.n} problems`);
  say(!r.junk.length, `${r.moves} control moves and ${r.radios} answers, bad text: ${r.junk.join("; ") || "none"}`);
  say(r.resets.every(Boolean), `reset restores the book's values in ${r.resets.filter(Boolean).length} of ${r.n}`);
  say(r.widest <= 0, `sideways overflow ${r.widest} px`);
  say(!r.small.length, `controls under 28 px high: ${r.small.join("; ") || "none"}`);
  say(!r.names, `controls without a name: ${r.names}`);
  say(!r.labels.length, `label problems: ${r.labels.join("; ") || "none"}`);
  if (mode === "reduced") say(r.running === 0, `running animations with reduced motion: ${r.running}`);
  // keyboard
  await p.eval(() => { document.documentElement.style.scrollBehavior = "auto"; document.getElementById("peukert-I").focus(); });
  await p.key("ArrowRight", "ArrowRight", 39);
  const kb = await p.eval(() => [document.getElementById("peukert-I").value, document.querySelector("#peukert .change").textContent.length > 40]);
  say(kb[0] === "33.7" && kb[1], `arrow key moves the current slider to ${kb[0]} and the text follows`);
  await p.eval(() => document.querySelector("#peukert .side button").click());
  say(!p.errors.length, `console errors: ${p.errors.join("; ") || "none"}`);
  if (shots) {
    await p.eval(() => document.activeElement.blur());
    await p.shot(join(shots, `${mode}-top.png`));
    for (const id of await p.eval(() => [...document.querySelectorAll("section")].map((s) => s.id))) {
      const c = await p.eval((id) => { const s = document.getElementById(id); s.scrollIntoView(); const b = s.getBoundingClientRect(); return { x: 0, y: b.top + scrollY, width: innerWidth, height: b.height }; }, id);
      await p.wait(420); await p.shot(join(shots, `${mode}-${id}.png`), { clip: c });
    }
  }
}, size);
process.exit(bad ? 1 : 0);
