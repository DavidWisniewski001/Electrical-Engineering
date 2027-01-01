// Drives the built lesson in a real browser.
//   node tests/browser.mjs 1280            every control to both ends, every button and answer, at this width
//   node tests/browser.mjs 390 --shots DIR also saves a full-page picture of each problem
//   add --only cascade,oil to check some problems, --reduced for reduced motion
import { withPage } from './cdp.mjs';
import { MODELS } from '../src/model.mjs';
import { fileURLToPath } from 'node:url';
const arg = (f, d) => { const i = process.argv.indexOf(f); return i < 0 ? d : process.argv[i + 1]; };
const width = +process.argv[2] || 1280, dir = arg('--shots', null), ids = arg('--only', null)?.split(',') || Object.keys(MODELS), reducedMotion = process.argv.includes('--reduced');
const file = fileURLToPath(new URL('../../high-voltage-engineering.html', import.meta.url));

await withPage(file, async page => {
  let states = 0; const bad = [];
  for (const id of ids) {
    await page.eval(x => { location.hash = x; }, id); await page.wait(250);
    const r = await page.eval(async (id, wide) => {
      const out = { states: 0, bad: [] }, frame = () => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r))), $$ = s => [...document.querySelectorAll(s)];
      const look = what => {
        out.states++; const t = document.body.innerText + document.querySelector('#figure').innerHTML;
        const m = t.match(/NaN|undefined|Infinity|\[object|\{\w+(:n)?\}/); if (m) out.bad.push(`${id} ${what}: found ${m[0]}`);
        if (document.documentElement.scrollWidth > wide) out.bad.push(`${id} ${what}: page is ${document.documentElement.scrollWidth} px wide`);
        const s = document.querySelector('#figure svg').getBoundingClientRect();
        for (const g of $$('#figure .tag')) { const b = g.getBoundingClientRect(); if (b.left < s.left - 2 || b.right > s.right + 2 || b.top < s.top - 4 || b.bottom > s.bottom + 4) out.bad.push(`${id} ${what}: tag ${g.dataset.tag} leaves the drawing`); }
        const c = $$('#figure .tag circle').map(e => e.getBoundingClientRect()); c.forEach((a, i) => c.slice(i + 1).forEach((b, j) => { const d = Math.hypot(a.x - b.x, a.y - b.y); if (d < a.width * .72) out.bad.push(`${id} ${what}: tags ${i + 1} and ${i + j + 2} overlap`); }));
        for (const e of $$('#table td, #parts b, output')) if (e.scrollWidth > e.clientWidth + 1 && e.clientWidth) out.bad.push(`${id} ${what}: cut off "${e.textContent}"`);
      };
      if (document.querySelector('main h1')?.textContent.length < 5) out.bad.push(`${id}: no title`);
      look('start'); const first = document.querySelector('#table').innerText;
      const sliders = $$('.ctl input[type=range]').map(e => e.id), set = (q, v) => { const e = document.getElementById(q); e.value = v; e.dispatchEvent(new Event('input', { bubbles: true })); };
      for (const q of sliders) { const e = document.getElementById(q); for (const end of ['min', 'max']) { set(q, e[end]); await frame(); look(`${q} ${end}`); if (/undefined|null/.test(e.getAttribute('aria-valuetext'))) out.bad.push(`${q}: aria text`); } document.querySelector('#reset').click(); await frame(); }
      for (const end of ['min', 'max']) { for (const q of sliders) set(q, document.getElementById(q)[end]); await frame(); look(`all ${end}`); }
      if (document.querySelector('#balance')) { document.querySelector('#reset').click(); set('i-tan', 700); set('i-Cx', 300); await frame(); if (document.querySelector('#status').dataset.ok === 'true') out.bad.push('bridge: balanced before the button'); document.querySelector('#balance').click(); await frame(); if (document.querySelector('#status').dataset.ok !== 'true') out.bad.push('bridge: button does not balance'); look('balanced'); }
      for (const e of $$('.ctl input[type=radio]')) { e.click(); await frame(); look(`${e.name} ${e.value}`); }
      document.querySelector('#reset').click(); await frame(); if (document.querySelector('#table').innerText !== first) out.bad.push(`${id}: reset does not restore the table`);
      for (const kind of ['predict', 'check']) { let ok = 0; for (const e of $$(`[name=${kind}]`)) { e.click(); const b = document.querySelector(`#${kind}-say`); if (b.textContent.length < 25) out.bad.push(`${id} ${kind}: no feedback`); ok += b.dataset.ok === 'true'; } if (ok !== 1) out.bad.push(`${id} ${kind}: ${ok} right answers`); }
      const small = $$('main button, main select, main input[type=range], .go, #jump').filter(e => e.offsetParent && e.getBoundingClientRect().height < 24); if (small.length) out.bad.push(`${id}: ${small.length} small targets`);
      return out;
    }, id, width);
    // Keyboard: focus the first slider and press the right arrow key.
    const before = await page.eval(() => { const e = document.querySelector('.ctl input[type=range]'); e.focus(); return e.value; });
    await page.key('ArrowRight', 'ArrowRight', 39); await page.wait(60);
    const after = await page.eval(() => { const v = document.querySelector('.ctl input[type=range]').value; document.querySelector('#reset').click(); document.activeElement.blur(); return v; });
    if (before === after) r.bad.push(`${id}: arrow key does not move the slider`);
    if (reducedMotion && await page.eval(() => document.getAnimations().length)) r.bad.push(`${id}: something still moves under reduced motion`);
    states += r.states; bad.push(...r.bad);
    if (dir) { const h = await page.eval(() => { scrollTo(0, 0); return document.documentElement.scrollHeight; }); await page.shot(`${dir}/${id}-${width}.png`, { clip: { x: 0, y: 0, width, height: h } }); }
  }
  bad.push(...page.errors.map(e => `console: ${e}`));
  console.log(`${width} px${reducedMotion ? ', reduced motion' : ''}: ${ids.length} problems, ${states} states, ${page.errors.length} console errors, ${bad.length} faults`);
  bad.slice(0, 40).forEach(b => console.log('  ' + b)); if (bad.length) process.exitCode = 1;
}, { width, height: width < 700 ? 844 : 900, mobile: width < 700, reducedMotion });
