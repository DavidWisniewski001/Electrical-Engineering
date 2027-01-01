// Moves every control to both ends, presses every button and looks for errors and overflow.
// Run: node tests/browser.mjs <width> [problem ...]     Set CHROME to use another browser.
import { withPage } from './cdp.mjs';
import { ORDER } from '../src/strings.js';
const [w = '1280', ...only] = process.argv.slice(2), width = +w, ids = only.length ? only : ORDER, bad = [];
let presses = 0, moves = 0;
await withPage(new URL('../../electronic-devices.html', import.meta.url).pathname.replace(/^\/(\w:)/, '$1'), async page => {
  for (const id of ids) {
    await page.eval(`location.hash = '${id}'`); await page.wait(120);
    const r = await page.eval(() => {
      const out = { moves: 0, presses: 0, bad: [] }, $$ = q => [...document.querySelectorAll(q)];
      const junk = where => { const t = document.querySelector('main').innerText + document.querySelector('.iso-svg').textContent; if (/NaN|undefined|\[object|Infinity|null/.test(t)) out.bad.push(where + ': bad text'); if (/NaN|undefined|Infinity/.test(document.querySelector('main').innerHTML)) out.bad.push(where + ': bad markup'); };
      const wide = where => { const over = document.documentElement.scrollWidth - innerWidth; if (over > 0) out.bad.push(`${where}: page is ${over}px too wide`); };
      const labels = where => { const box = document.querySelector('.iso-svg').getBoundingClientRect(), L = $$('.tag').map(t => ({ n: t.textContent, b: t.getBoundingClientRect() }));
        for (const [i, a] of L.entries()) { if (a.b.left < 0 || a.b.right > innerWidth || a.b.top < box.top - 26) out.bad.push(`${where}: label “${a.n}” is cut off`); for (const c of L.slice(i + 1)) { const x = Math.min(a.b.right, c.b.right) - Math.max(a.b.left, c.b.left), y = Math.min(a.b.bottom, c.b.bottom) - Math.max(a.b.top, c.b.top); if (x > 2 && y > 3) out.bad.push(`${where}: labels “${a.n}” and “${c.n}” overlap by ${Math.round(x)}x${Math.round(y)}`); } } };
      wide('start'); labels('start'); junk('start');
      const start = $$('.outs .now').map(t => t.textContent).join('|');
      for (const el of $$('[data-k]')) {
        const name = el.dataset.k, send = () => { el.dispatchEvent(new Event('input', { bubbles: true })); el.dispatchEvent(new Event('change', { bubbles: true })); out.moves++; };
        if (el.type === 'checkbox') { for (let i = 0; i < 2; i++) { el.click(); out.moves++; junk(name); labels(name + (i ? ' on' : ' off')); } }
        else for (const v of [el.min, el.max]) { el.value = v; send(); const where = `${name}=${el.getAttribute('aria-valuetext')}`; junk(where); wide(where); labels(where); if (!document.querySelector('.change').textContent.trim()) out.bad.push(where + ': no change line'); }
        document.querySelector('.reset').click(); out.presses++;
        if ($$('.outs .now').map(t => t.textContent).join('|') !== start) out.bad.push(name + ': reset did not restore the book values');
      }
      const rows = $$('.outs tbody tr'); if (rows.some(r => r.children[1].textContent !== r.children[2].textContent)) out.bad.push('Now differs from the book column after reset');
      for (const b of $$('.quiz button')) { b.click(); out.presses++; if (b.closest('.quiz').querySelector('.verdict').textContent.length < 20) out.bad.push('no feedback for ' + b.textContent); }
      for (const d of $$('summary')) { d.click(); out.presses++; } wide('all open');
      for (const c of $$('.canvas')) { c.focus(); for (const key of ['ArrowRight', 'End', 'Home']) c.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true })); if (!/: .+\d/.test(c.parentElement.querySelector('.readout').textContent)) out.bad.push('plot readout is empty'); }
      for (const el of $$('button,select,.onward a,summary,input[type=range]')) { const b = el.getBoundingClientRect(); if (b.height && b.height < 43.5) out.bad.push(`small target: ${el.textContent.slice(0, 30)} ${Math.round(b.height)}px`); }
      junk('end'); return out;
    });
    moves += r.moves; presses += r.presses; bad.push(...r.bad.map(b => `${id}: ${b}`));
  }
  // real keyboard and pointer input, links and the back button
  await page.eval(`location.hash = '${ids[0]}'`); await page.wait(150);
  await page.eval(() => document.querySelector('input[type=range]').focus()); const a = await page.eval(() => document.querySelector('.ctl output').textContent);
  await page.key('ArrowRight', 'ArrowRight', 39); if (a === await page.eval(() => document.querySelector('.ctl output').textContent)) bad.push('arrow key does not move a slider');
  const go = await page.eval(() => { const b = document.querySelector('.reset'); b.scrollIntoView({ block: 'center' }); const r = b.getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; });
  await page.click(...go); if (a !== await page.eval(() => document.querySelector('.ctl output').textContent)) bad.push('a real click on reset does nothing');
  const h = await page.eval('location.hash'); await page.eval(() => document.querySelector('.onward .go, .onward a').click()); await page.wait(200); if (h === await page.eval('location.hash')) bad.push('next link does nothing');
  await page.eval('history.back()'); await page.wait(250); if (h !== await page.eval('location.hash')) bad.push('back button does not return');
  bad.push(...page.errors.map(e => 'console: ' + e));
}, { width, height: 900, mobile: width < 700 });
console.log(`${width}px, ${ids.length} problems: ${moves} control moves, ${presses} presses, ${bad.length} faults`); bad.forEach(b => console.log('  ' + b)); process.exit(bad.length ? 1 : 0);
