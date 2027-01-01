// Works every control in the built lesson. Run: node tests/browser.mjs desktop|phone [picture folder]
import { withPage } from "./cdp.mjs";
import { fileURLToPath } from "node:url";
const file = fileURLToPath(new URL("../../photonic-signal-processing.html", import.meta.url)), [only, out] = process.argv.slice(2); let bad = 0, n = 0;
const ok = (name, v, extra = "") => { n++; if (!v) { bad++; console.log("FAIL", name, extra); } };
for (const [name, o] of [["desktop", { width: 1280, height: 900 }], ["phone", { width: 390, height: 844, mobile: true, reducedMotion: true }]].filter(([k]) => !only || k === only)) await withPage(file, async (p) => {
  const r = { sliders: 0, buttons: 0, junk: [], dead: [], wide: [], small: [], figs: 0 };
  for (const id of await p.eval(() => Object.keys(LABS))) { const one = await p.eval(async (pid) => {
    const t0 = performance.now(); for (let k = 0; k < 5; k++) LABS[pid].draw(); const ms = (performance.now() - t0) / 5;
    const res = { sliders: 0, buttons: 0, junk: [], dead: [], wide: [], small: [], figs: 0 }, tick = () => new Promise((f) => requestAnimationFrame(() => setTimeout(f, 0)));
    const look = (id, w) => { const a = document.getElementById(id), m = (a.textContent + a.querySelector(".fig").innerHTML + [...a.querySelectorAll(".plot svg")].map((e) => e.innerHTML).join("")).match(/NaN|Infinity|undefined|\[object|\{[a-zA-Z]\w*\}/); if (m) res.junk.push(`${id} ${w}: ${m[0]}`); if (document.documentElement.scrollWidth > innerWidth + 1) res.wide.push(`${id} ${w}: ${document.documentElement.scrollWidth}`); };
    for (const a of [document.getElementById(pid)]) {
      const id = a.id, read = () => a.querySelector(".read").textContent + a.querySelector(".fig").innerHTML; look(id, "start"); if (a.querySelectorAll(".fig path").length > 60) res.figs++;
      const start = read();
      for (const s of a.querySelectorAll("input[type=range]")) for (const v of [s.min, s.max]) { s.value = v; s.dispatchEvent(new Event("input", { bubbles: true })); await tick(); look(id, `${s.id}=${v}`); if (/Nothing changed/.test(a.querySelector(".cause").textContent)) res.dead.push(`${s.id}=${v}`); res.sliders++; }
      for (const s of a.querySelectorAll("input[type=range]")) { a.querySelector(".reset").click(); await tick(); const before = read(); s.value = s.value === s.max ? s.min : s.max; s.dispatchEvent(new Event("input", { bubbles: true })); await tick(); if (read() === before) res.dead.push(`${s.id} moves nothing`); }
      for (const b of a.querySelectorAll("button")) { b.click(); await tick(); look(id, "button " + b.textContent); res.buttons++; const go = a.querySelector(".go"); if (go) { go.click(); await tick(); look(id, "try it"); } }
      a.querySelector(".reset").click(); await tick(); if (read() !== start) res.dead.push(`${id} reset does not restore the start`);
      a.querySelectorAll("details").forEach((d) => (d.open = true)); look(id, "tables open"); a.querySelectorAll("details").forEach((d) => (d.open = false));
      for (const e of a.querySelectorAll("button,input,summary")) { const h = e.getBoundingClientRect(); if (h.height < 24 || h.width < 24) res.small.push(e.textContent || e.id); }
      for (const x of a.querySelectorAll(".pin text")) if (x.getBoundingClientRect().height < 10) { res.small.push(id + " pin"); break; }
    }
    scrollTo(0, 0); res.ms = ms; return res;
  }, id); for (const k in r) r[k] = r[k].concat ? r[k].concat(one[k]) : r[k] + one[k]; console.log(`  ${name} ${id}: ${one.ms.toFixed(0)} ms a redraw`); }
  ok(name + " sliders", r.sliders === 66, r.sliders); ok(name + " ten detailed figures", r.figs === 10, r.figs);
  ok(name + " no broken values", !r.junk.length, r.junk.slice(0, 8)); ok(name + " every control acts", !r.dead.length, r.dead); ok(name + " no sideways scroll", !r.wide.length, r.wide.slice(0, 5)); ok(name + " targets and pins large enough", !r.small.length, r.small.slice(0, 5));
  await p.eval(() => document.querySelector("#coupler-phi").focus()); await p.wait(50); const a = await p.eval(() => LABS.coupler.state.phi); await p.key("ArrowRight", "ArrowRight", 39); await p.wait(80); ok(name + " arrow key moves a slider", (await p.eval(() => LABS.coupler.state.phi)) > a);
  await p.eval(() => { document.querySelector("#coupler .reset").click(); document.querySelector("#coupler .pbox").focus(); }); await p.key("ArrowRight", "ArrowRight", 39); ok(name + " plot reads out by keyboard", await p.eval(() => !document.querySelector("#coupler .tip").hidden));
  ok(name + " no network", await p.eval(() => performance.getEntriesByType("resource").length === 0));
  ok(name + " console", !p.errors.length, p.errors.slice(0, 3)); console.log(`${name}: ${r.sliders} slider ends, ${r.buttons} buttons, ${p.errors.length} console errors`);
  if (out) await p.shot(`${out}/top-${name}.png`);
}, o);
console.log(`${n - bad} of ${n} browser checks passed`); process.exit(bad ? 1 : 0);
