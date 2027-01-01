// Drives the built page. node tests/browser.mjs desktop|phone [first] [last] [screenshot folder]
// Every slider goes to both ends and the middle, and every option, preset, reset and answer is pressed.
import { withPage } from './cdp.mjs';
import { fileURLToPath } from 'node:url';
import { PROBLEMS } from '../src/model.mjs'; const ids = Object.keys(PROBLEMS);
const [, , size = 'desktop', first = '0', last = '99', shots] = process.argv, phone = size === 'phone';
const pages = ['start', ...ids].slice(+first, +last + 1), file = fileURLToPath(new URL('../../satellite-communications.html', import.meta.url));
let checks = 0; const bad = [], ok = (c, m) => { checks++; if (!c) bad.push(m); };
await withPage(file, async page => {
  for (const id of pages) {
    await page.eval(h => { location.hash = h; }, id); await page.wait(120);
    const r = await page.eval(async () => {
      const wait = () => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r))), out = { states: 0, bad: [] };
      const settle = async done => { for (let j = 0; j < 75 && !done(); j++) await new Promise(r => setTimeout(r, 40)); await wait(); }; // reset and presets glide; 3 s at most
      const look = what => {
        out.states++; const main = document.querySelector('main');
        const wrong = main.innerHTML.match(/.{0,40}(NaN|Infinity|undefined|\[object).{0,20}/); if (wrong) out.bad.push(`${what}: ${wrong[0]}`);
        const split = [...main.querySelectorAll('.work .sum, .results td')].map(e => e.textContent).find(t => /\.\d+[\u202f ]\d{3}/.test(t)); if (split) out.bad.push(`${what}: decimals split: ${split}`);
        const over = document.documentElement.scrollWidth - innerWidth; if (over > 0) out.bad.push(`${what}: page ${over}px too wide`);
        for (const e of main.querySelectorAll('.eq,td,dd,output,th')) if (e.scrollWidth > e.clientWidth + 1 && getComputedStyle(e).display !== 'inline') out.bad.push(`${what}: text cut off: ${e.textContent.slice(0, 40)}`);
        const svg = main.querySelector('.drawing svg'); if (svg) { const p = main.querySelector('.plate').getBoundingClientRect(); for (const s of svg.querySelectorAll('.iso-solid')) { const b = s.getBoundingClientRect(); if (b.left < p.left - 1 || b.right > p.right + 1 || b.top < p.top - 1 || b.bottom > p.bottom + 1) { out.bad.push(`${what}: drawing leaves its plate`); break; } } }
      };
      await wait(); look('open');
      const values = () => [...document.querySelectorAll('.results .v')].map(e => e.textContent).join('|'), before = values();
      const put = (r, v) => { r.value = v; r.dispatchEvent(new Event('input', { bubbles: true })); };
      const set = async (r, v, what) => { put(r, v); await wait(); look(what); };
      const ranges = [...document.querySelectorAll('.controls input[type=range]')], radios = [...document.querySelectorAll('.controls input[type=radio]')], reset = document.querySelector('.reset');
      for (const r of ranges) { for (const v of [r.min, r.max, (+r.min + +r.max) / 2]) await set(r, v, `${r.id}=${v}`); reset.click(); await settle(() => reset.disabled); }
      for (const o of radios) { o.click(); await wait(); look(`${o.name}=${o.value}`); for (const r of ranges) for (const v of [r.min, r.max]) await set(r, v, `${o.value} ${r.id}=${v}`); }
      for (const b of document.querySelectorAll('[data-preset]')) { b.click(); await settle(() => b.getAttribute('aria-pressed') === 'true'); look(b.textContent); if (b.getAttribute('aria-pressed') !== 'true') out.bad.push('preset not marked: ' + b.textContent + ' ' + [...document.querySelectorAll('.controls output')].map(e => e.textContent).join(', ')); }
      if (reset) { for (const v of ['min', 'max']) { ranges.forEach(r => put(r, r[v])); await wait(); look(`all at ${v}`); } reset.click(); await settle(() => reset.disabled); if (values() !== before) out.bad.push('reset does not restore the start'); if (!reset.disabled) out.bad.push('reset still active'); }
      for (const q of document.querySelectorAll('.question')) { for (const o of q.querySelectorAll('input')) { o.click(); if (!q.querySelector('.answer').textContent) out.bad.push('no feedback'); } if (q.querySelectorAll('.good').length !== 1) out.bad.push('answer not marked'); }
      out.small = [...document.querySelectorAll('main button, main input[type=range], .question label, .jump select')].filter(e => e.offsetParent && e.getBoundingClientRect().height < 36).length;
      return out;
    });
    ok(!r.bad.length, `${id}: ${[...new Set(r.bad)].slice(0, 5).join('; ')} (${r.bad.length})`); ok(!r.small, `${id}: ${r.small} targets under 36px`);
    const range = await page.eval(() => { const r = document.querySelector('.controls input[type=range]'); if (!r) return null; r.focus(); return r.value; });
    if (range !== null) {
      await page.key('ArrowLeft', 'ArrowLeft', 37); await page.key('ArrowLeft', 'ArrowLeft', 37); await page.wait(60);
      let now = await page.eval(() => [document.querySelector('.controls input[type=range]').value, document.querySelector('.effect').textContent]);
      if (now[0] === range) { await page.key('ArrowRight', 'ArrowRight', 39); await page.wait(60); now = await page.eval(() => [document.querySelector('.controls input[type=range]').value, document.querySelector('.effect').textContent]); }
      ok(now[0] !== range, `${id}: arrow key does not move the slider`); ok(/\. This (raised|lowered)|is now|No result/.test(now[1]), `${id}: effect line missing: ${now[1]}`);
      await page.eval(() => document.querySelector('.reset').click()); await page.wait(430);
    }
    if (shots) { await page.eval(() => { document.activeElement.blur(); scrollTo(0, 0); }); await page.wait(80); const h = await page.eval(() => document.documentElement.scrollHeight); await page.shot(`${shots}/${size}-${id}.png`, { clip: { x: 0, y: 0, width: phone ? 390 : 1280, height: Math.min(h, phone ? 5200 : 3400) } }); }
    console.log(`${size} ${id}: ${r.states} states, ${r.bad.length} problems`);
  }
  ok(!page.errors.length, 'console: ' + page.errors.slice(0, 3).join(' / '));
}, { width: phone ? 390 : 1280, height: phone ? 844 : 900, mobile: phone, reducedMotion: phone });
bad.forEach(b => console.log('FAIL', b)); console.log(`${size}: ${checks - bad.length} of ${checks} checks passed`); process.exitCode = bad.length ? 1 : 0;
