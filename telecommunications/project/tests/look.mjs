// Screenshots for looking at. node tests/look.mjs <out folder> <width> <ids>
import { withPage } from "./cdp.mjs";
const [out, width, ids] = process.argv.slice(2);
await withPage("../telecommunications.html", async (p) => {
  for (const id of ids.split(",")) { const r = await p.eval((id) => { const b = document.querySelector(`#${id} .lab`).getBoundingClientRect(); return { x: 0, y: b.top + scrollY - 10, width: innerWidth, height: Math.min(b.height + 20, 1100) }; }, id); await p.shot(`${out}/${id}-${width}.png`, { clip: r }); }
  console.log(p.errors.join("\n") || "no console errors");
}, { width: +width, height: 900, mobile: +width < 600 });
