// Opens the built page and uses every control. Run through the lock, one part at a time:
//   node tests/browser.mjs desktop 1     (parts 1 to 3; or phone 1 to 3)
import { withPage } from './cdp.mjs';
import { mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
const here = dirname(fileURLToPath(import.meta.url)), [kind = 'desktop', part = '1'] = process.argv.slice(2), phone = kind === 'phone';
const groups = [['plate', 'pulses', 'runaway'], ['phases', 'filter', 'line', 'doubler'], ['fuse', 'recovery', 'snubber']], ids = groups[+part - 1];
const out = process.env.SHOTS || join(here, 'shots'); mkdirSync(out, { recursive: true });
let bad = 0, done = 0; const check = (ok, name) => { done++; if (!ok) { bad++; console.log('FAIL', name); } };
await withPage(join(here, '..', '..', 'rectifiers.html'), async page => {
  await page.wait(500);
  const size = await page.eval(() => ({ over: document.documentElement.scrollWidth - innerWidth, n: document.querySelectorAll('.problem').length }));
  check(size.over <= 0, `page is ${size.over} px too wide`); check(size.n === 10, 'ten problems');
  for (const id of ids) {
    const res = await page.eval(async id => {
      const root = document.getElementById(id), log = [], tick = () => new Promise(r => requestAnimationFrame(() => setTimeout(r, 0))); let moves = 0, presses = 0;
      const read = () => root.querySelector('.lab').innerText + root.querySelector('.work').innerText;
      const look = where => {
        const t = read(), v = root.querySelector('.bench svg').innerHTML;
        if (/NaN|undefined|Infinity|\{\w/.test(t) || /NaN|undefined|Infinity/.test(root.querySelector('.lab').innerHTML)) log.push(where + ': bad number');
        if (where !== 'start') check();
        if (v.length < 20000) log.push(where + ': drawing missing');
        if (document.documentElement.scrollWidth > innerWidth) log.push(where + ': too wide');
        for (const s of root.querySelectorAll('.pin')) { const b = s.getBoundingClientRect(), f = root.querySelector('.bench svg').getBoundingClientRect(); if (b.left < f.left - 1 || b.right > f.right + 1 || b.top < f.top - 1 || b.bottom > f.bottom + 1) log.push(where + ': pin cut off'); }
        for (const e of root.querySelectorAll('.controls button, .outs td, .outs th, .verdict')) if (e.offsetParent && e.scrollWidth > e.clientWidth + 1) log.push(where + ': text cut in ' + e.textContent);
      };
      look('start'); const first = read();
      const check = () => { const t = root.querySelector('.changes').textContent; for (const tr of root.querySelectorAll('.outs tr.gone')) { const down = t.match(/Down: ([^.]*)\./), name = tr.querySelector('th span:last-child').textContent; if (down && down[1].split('; ').includes(name)) log.push(name + ' has no value but is called down'); } };
      const reset = () => { root.querySelector('.acts button').click(); return tick(); };
      const slide = async input => { for (const v of [input.min, input.max]) { const before = read(), was = input.value; input.value = v; input.dispatchEvent(new Event('input', { bubbles: true })); await tick(); moves++; look(input.id + ' = ' + v); if (was !== v && read() === before) log.push(input.id + ' = ' + v + ' changed nothing'); } await reset(); if (read() !== first) log.push(input.id + ': reset did not restore'); };
      const switches = [...root.querySelectorAll('.switch button')];
      for (const input of root.querySelectorAll('.slide input')) if (input.closest('.slide').offsetParent) await slide(input);
      for (const b of switches) { b.click(); await tick(); presses++; look(b.textContent); if (b.getAttribute('aria-pressed') !== 'true') log.push(b.textContent + ' not marked');
        for (const input of root.querySelectorAll('.slide input')) if (input.closest('.slide').offsetParent) for (const v of [input.min, input.max]) { input.value = v; input.dispatchEvent(new Event('input', { bubbles: true })); await tick(); moves++; look(b.textContent + ', ' + input.id + ' = ' + v); }
        await reset(); }
      for (const b of root.querySelectorAll('.choice')) { b.click(); presses++; const r = b.closest('fieldset').parentElement.querySelector('.reply').textContent; if (r.length < 40) log.push('no feedback for ' + b.textContent); }
      const act = root.querySelector('.guess .act'); if (!act.hidden) { act.click(); await tick(); presses++; look('suggested change'); if (read() === first) log.push('suggested change did nothing'); const mine = read(); const swap = root.querySelectorAll('.acts button')[1]; swap.click(); await tick(); presses++; look('compare'); if (root.querySelector('.outs').innerText.split('\n')[0] === '' ) log.push('table empty'); swap.click(); await tick(); presses++; if (read() !== mine) log.push('compare lost my settings'); }
      for (const s of root.querySelectorAll('.canvas svg')) { s.focus(); s.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true })); if (!/\d/.test(s.closest('.plot').querySelector('.read').textContent)) log.push('plot gives no value'); s.blur(); }
      for (const d of root.querySelectorAll('summary')) { d.click(); presses++; await tick(); } look('tables open'); for (const d of root.querySelectorAll('details')) d.open = false;
      await reset(); return { log, moves, presses };
    }, id);
    for (const l of res.log) check(false, `${id} ${l}`); done += res.moves + res.presses; console.log(`${id}: ${res.moves} slider moves, ${res.presses} presses, ${res.log.length} problems`);
    const box = await page.eval(id => { const r = document.getElementById(id).getBoundingClientRect(); return { y: r.top + scrollY, h: r.height }; }, id);
    await page.shot(join(out, `${kind}-${id}.png`), { clip: { x: 0, y: box.y, width: phone ? 390 : 1280, height: Math.min(box.h, 5200) } });
  }
  if (part === '1') {
    await page.shot(join(out, `${kind}-top.png`), { clip: { x: 0, y: 0, width: phone ? 390 : 1280, height: 900 } });
    // Real keyboard and touch-size checks
    const before = await page.eval(() => { const i = document.querySelector('#plate-ts'); i.focus(); return i.value; }); await page.key('ArrowRight', 'ArrowRight', 39); await page.wait(80);
    const after = await page.eval(() => [document.querySelector('#plate-ts').value, document.querySelector('#plate .verdict').textContent]); check(after[0] !== before, 'arrow key moves a slider');
    const small = await page.eval(() => [...document.querySelectorAll('button,select')].filter(b => b.offsetParent && b.getBoundingClientRect().height < 39).length); check(small === 0, `${small} buttons are too low to tap`);
    const link = await page.eval(() => { const s = document.querySelector('#jump'); s.value = 'fuse'; s.onchange(); return location.hash; }); check(link === '#fuse', 'jump list');
  }
  check(page.errors.length === 0, 'console: ' + page.errors.join(' | '));
}, phone ? { width: 390, height: 844, mobile: true, reducedMotion: true } : { width: 1280, height: 900 });
console.log(`${kind} ${part}: ${done} actions and checks, ${bad} failed`); process.exit(bad ? 1 : 0);
