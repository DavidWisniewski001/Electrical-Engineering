// Pictures for review: [DARK=1] [SET="LABS.loop.set({G:3})"] node tests/shot.mjs <out folder> <width> [ids...]
import { withPage } from "./cdp.mjs";
const [out, width, ...ids] = process.argv.slice(2);
await withPage(new URL("../../photonic-signal-processing.html", import.meta.url).pathname.slice(1), async (p) => {
  if (process.env.DARK) { await p.send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-color-scheme', value: 'dark' }] }); await p.wait(300); }
  for (const s of (process.env.SET ? [process.env.SET] : [])) { await p.eval(s); await p.wait(200); }
  for (const id of ids) {
    const r = await p.eval((q) => { const e = document.querySelector(q); const b = e.getBoundingClientRect(); return { x: 0, y: b.top + scrollY, width: innerWidth, height: b.height }; }, id[0] === "." ? id : "#" + id);
    await p.shot(`${out}/${width}-${id.replace(/\W/g, "")}.png`, { clip: { ...r, scale: 1 } });
  }
  console.log("errors", p.errors);
}, { width: +width, height: 900, mobile: +width < 600 });
