// Run through the browser lock: python .../with_browser.py node tests/browser.mjs <desktop|phone|dark|keys> [first] [last]
import { withPage } from './cdp.mjs';
import { mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
const here = dirname(fileURLToPath(import.meta.url)), file = join(here, '../../embedded-stm32.html'), out = join(here, '../../../work/shots'); mkdirSync(out, { recursive: true });
const mode = process.argv[2] ?? 'desktop', from = +(process.argv[3] ?? 0), to = +(process.argv[4] ?? 9);
const phone = mode === 'phone', width = phone ? 390 : 1280, height = phone ? 844 : 900;
let bad = 0; const fail = m => { bad++; console.log('FAIL', m); };
// Every label must stay inside the drawing and clear of the others.
const layout = () => {
  const r = [], fig = document.querySelector('#fig svg').getBoundingClientRect(), t = [...document.querySelectorAll('#fig .tag text')].map(e => [e.textContent, e.getBoundingClientRect()]);
  if (document.documentElement.scrollWidth > innerWidth) r.push('page scrolls sideways by ' + (document.documentElement.scrollWidth - innerWidth));
  t.forEach(([s, b], i) => { if (b.left < 0 || b.right > innerWidth || b.left < fig.left - 10 || b.right > fig.right + 10 || b.top < fig.top - 12 || b.bottom > fig.bottom + 14) r.push('label outside: ' + s); for (const [q, c] of t.slice(i + 1)) if (b.left < c.right - 1 && c.left < b.right - 1 && b.top < c.bottom - 3 && c.top < b.bottom - 3) r.push(`labels overlap: ${s} / ${q}`); });
  if (/NaN|Infinity|undefined/.test(document.querySelector('#main').innerHTML)) r.push('NaN, Infinity or undefined on screen');
  return r;
};
await withPage(file, async page => {
  if (mode === 'dark') await page.send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-color-scheme', value: 'dark' }, { name: 'prefers-reduced-motion', value: 'reduce' }] });
  let moves = 0, presses = 0;
  for (let i = from; i <= to; i++) {
    const id = await page.eval(i => { const a = document.querySelectorAll('#nav a')[i]; location.hash = a.hash; return a.hash.slice(1); }, i); await page.wait(120);
    for (const m of await page.eval(layout)) fail(`${id}: ${m}`);
    const h = await page.eval(() => document.documentElement.scrollHeight);
    await page.shot(join(out, `${mode}-${id}.png`), { clip: { x: 0, y: 0, width, height: h } });
    if (mode === 'desktop' || phone) {
      const res = await page.eval(async src => {
        const layout = eval('(' + src + ')'), r = [], sleep = () => new Promise(q => setTimeout(q, 0)); let moves = 0, presses = 0;
        const go = (el, v) => { el.value = v; el.dispatchEvent(new Event('input', { bubbles: true })); el.dispatchEvent(new Event('change', { bubbles: true })); moves++; };
        const see = async w => { await new Promise(q => setTimeout(q, 0)); await sleep(); for (const m of layout()) r.push(w + ': ' + m); };
        for (const el of document.querySelectorAll('#controls input[type=range]')) { const v = el.value; for (const x of [el.min, el.max]) { go(el, x); await see(`${el.id}=${x}`); } go(el, v); }
        for (const el of document.querySelectorAll('#controls select')) { const v = el.value; for (const x of [...el.options].map(o => o.value)) { go(el, x); await see(`${el.id}=${x}`); } go(el, v); }
        for (const name of new Set([...document.querySelectorAll('#controls input[type=radio]')].map(e => e.name))) { for (const el of document.getElementsByName(name)) { el.click(); presses++; await see(`${name}=${el.value}`); for (const s of document.querySelectorAll('#controls input[type=range]')) { const v = s.value; for (const x of [s.min, s.max]) { go(s, x); await see(`${name}=${el.value} ${s.id}=${x}`); } go(s, v); } } document.querySelector('#reset').click(); presses++; }
        const first = document.querySelector('#controls input[type=number]'); if (first) { go(first, first.max * 10); if (+first.value > +first.max) r.push('typed value not limited'); go(first, 'x'); }
        for (const b of document.querySelectorAll('.presets button, #play')) { b.click(); presses++; await see(b.textContent); } if (document.querySelector('#play')) document.querySelector('#play').click();
        document.querySelector('#reset').click(); presses++; await see('reset');
        document.querySelectorAll('#main tbody tr').forEach(t => { if (t.children[1].textContent !== t.children[2].textContent) r.push('reset did not restore ' + t.dataset.out); });
        for (const q of document.querySelectorAll('.quiz')) { let right = 0; for (const x of q.querySelectorAll('input')) { x.click(); presses++; const f = q.querySelector('.feedback'); if (f.textContent.length < 20) r.push('no feedback'); right += +f.dataset.ok; } if (right !== 1) r.push('quiz needs one right answer'); }
        return { r: [...new Set(r)], moves, presses };
      }, layout.toString());
      moves += res.moves; presses += res.presses; for (const m of res.r) fail(`${id}: ${m}`);
    }
  }
  if (mode === 'keys') {
    await page.eval(() => { location.hash = 'pwm'; }); await page.wait(150);
    await page.eval(() => document.querySelector('#c-ccr').focus()); await page.key('ArrowRight', 'ArrowRight', 39); await page.wait(400);
    const v = await page.eval(() => [document.querySelector('#n-ccr').value, document.querySelector('#cause').textContent]); v[0] === '149' ? console.log('arrow key moves the slider:', v[1]) : fail('arrow key: ' + v);
    await page.key('Tab', 'Tab', 9); console.log('tab reaches', await page.eval(() => document.activeElement.id));
    const lab = await page.eval(() => [...document.querySelectorAll('#main input,#main select')].filter(e => !e.labels?.length && !e.getAttribute('aria-label')).length); if (lab) fail(lab + ' controls without a name');
    const box = await page.eval(() => { const b = document.querySelector('#reset'); b.scrollIntoView({ block: 'center' }); const r = b.getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; }); await page.click(...box); await page.wait(400);
    (await page.eval(() => document.querySelector('#n-ccr').value)) === '148' ? console.log('mouse click on reset works') : fail('reset click');
    await page.eval(() => { location.hash = 'timer'; }); await page.wait(200); const d = () => page.eval(() => document.querySelector('.needle').getAttribute('d')); const a = await d(); await page.wait(600); (await d()) !== a ? console.log('timer needle runs') : fail('needle still');
    await page.eval(() => document.querySelector('#play').click()); const b = await d(); await page.wait(300); (await d()) === b ? console.log('timer pauses') : fail('needle runs while paused');
    await page.eval(() => history.back()); await page.wait(200); (await page.eval(() => location.hash)) === '#pwm' ? console.log('browser back returns to the last problem') : fail('back');
  }
  for (const e of page.errors) fail('console: ' + e.slice(0, 400));
  console.log(`${mode} ${width}px, problems ${from + 1}-${to + 1}: ${moves} control moves, ${presses} presses, ${page.errors.length} console errors, ${bad} failures`);
}, { width, height, mobile: phone, reducedMotion: mode !== 'keys' });
process.exit(bad ? 1 : 0);
