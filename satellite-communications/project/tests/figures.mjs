// Takes a picture of one drawing in a given state: node tests/figures.mjs out-folder id '{"key":value}' ...
import { withPage } from './cdp.mjs';
import { fileURLToPath } from 'node:url';
const [, , out, ...rest] = process.argv, file = fileURLToPath(new URL('../../satellite-communications.html', import.meta.url));
await withPage(file, async page => {
  for (let j = 0; j < rest.length; j += 2) {
    const [id, set] = [rest[j], JSON.parse(rest[j + 1])];
    await page.eval(h => { location.hash = ''; location.hash = h; }, id); await page.wait(150);
    await page.eval(s => { for (const [key, v] of Object.entries(s)) { const e = document.querySelector(`#in-${key}`); if (e) { e.value = v; e.dispatchEvent(new Event('input', { bubbles: true })); } else document.querySelector(`input[name=${key}][value=${v}]`).click(); } }, set); await page.wait(200);
    const r = await page.eval(() => { const b = document.querySelector('.plate').getBoundingClientRect(); return { x: b.x + scrollX, y: b.y + scrollY, width: b.width, height: b.height }; });
    await page.shot(`${out}/fig-${id}${j / 2}.png`, { clip: { ...r, scale: 2 } });
  }
  console.log('errors', page.errors);
}, { width: 1280, height: 900 });
