// Opens the built lesson, moves every control to both ends, presses every button and looks for errors and overflow.
// Run through the browser lock, one part at a time:
//   node tests/browser.mjs <width> <first problem> <last problem> [dark] [reduced]      node tests/browser.mjs preview
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { withPage } from './cdp.mjs';

const here = dirname(fileURLToPath(import.meta.url)), lesson = join(here, '../../power-system-analysis.html'), args = process.argv.slice(2);
const flag = w => args.includes(w);

if (args[0] === 'preview') {
  await withPage(lesson, async page => {
    for (const [id, file, act] of [['line', 'preview-line.png', '[data-case="3"]'], ['fault', 'preview-fault.png', '[data-case="1"]']]) {
      await page.eval(i => { location.hash = i; }, id); await page.wait(300);
      await page.eval(a => { document.querySelector('[data-act=skip]')?.click(); document.querySelector(a).click(); }, act); await page.wait(400);
      const y = await page.eval(() => document.querySelector('.benchwrap').getBoundingClientRect().y + scrollY - 16);
      await page.shot(join(here, '../..', file), { clip: { x: 0, y, width: 1280, height: 1000 } });
    }
    console.log('previews written, errors:', page.errors.length);
  }, { width: 1280, height: 900 });
  process.exit(0);
}

const width = +(args[0] || 1280), first = +(args[1] || 1), last = +(args[2] || 10);
await withPage(lesson, async page => {
  const features = [];
  if (flag('dark')) features.push({ name: 'prefers-color-scheme', value: 'dark' });
  if (flag('reduced')) features.push({ name: 'prefers-reduced-motion', value: 'reduce' });
  if (features.length) await page.send('Emulation.setEmulatedMedia', { features });
  const r = await page.eval(async (first, last) => {
    const problems = [], counts = { problems: 0, sliderEnds: 0, buttons: 0 }, say = m => problems.push(`${location.hash} ${m}`);
    const settle = () => new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done)));
    const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
    const look = what => {
      const t = $('main').innerText; if (/NaN|undefined|Infinity|\{\w+\|/.test(t)) say(`${what}: bad text ${t.match(/.{0,30}(NaN|undefined|Infinity|\{\w+\|).{0,20}/)[0]}`);
      if (document.documentElement.scrollWidth > innerWidth) say(`${what}: page is ${document.documentElement.scrollWidth} wide in ${innerWidth}`);
      for (const svg of $$('svg')) { const b = svg.getBoundingClientRect(); for (const x of svg.querySelectorAll('text')) { const q = x.getBoundingClientRect(); if (q.width && (q.left < b.left - 3 || q.right > b.right + 3 || q.top < b.top - 6 || q.bottom > b.bottom + 6)) say(`${what}: label cut off "${x.textContent}"`); } }
      const L = $$('.bench .lb').map(x => [x.textContent, x.getBoundingClientRect()]);
      L.forEach(([a, p], i) => L.slice(i + 1).forEach(([b, q]) => { const w = Math.min(p.right, q.right) - Math.max(p.left, q.left), h = Math.min(p.bottom, q.bottom) - Math.max(p.top, q.top); if (w > 3 && h > 5) say(`${what}: labels overlap "${a}" and "${b}"`); }));
    };
    const ids = [...$('#jump').options].map(o => o.value).filter(Boolean).slice(first - 1, last);
    if (first === 1) { location.hash = ''; await settle(); look('contents'); if ($$('.toc a').length !== 10) say('contents should list ten problems'); }
    for (const id of ids) {
      location.hash = id; await new Promise(done => setTimeout(done, 60)); await settle(); counts.problems++;
      if (!$('.after').hidden) say('the bench is visible before a guess');
      const guesses = $$('[data-quiz=guess] button'); for (const b of guesses) { b.click(); counts.buttons++; await settle(); if (!$('[data-quiz=guess] .fb').textContent) say('no feedback on a guess'); }
      if ($('.after').hidden) say('the bench stays hidden after a guess'); look('start');
      for (const b of $$('.sw button')) { b.click(); counts.buttons++; await settle(); look(b.textContent); if (b.getAttribute('aria-pressed') !== 'true') say(`${b.textContent} does not stay pressed`); }
      const ends = async note => { for (const i of $$('input[type=range]:not(:disabled)')) { const was = i.value; for (const e of [i.min, i.max]) { i.value = e; i.dispatchEvent(new Event('input', { bubbles: true })); counts.sliderEnds++; await settle(); look(`${note} ${i.id} at ${e}`); if (!$('.effect').textContent.trim()) say('empty effect line'); } i.value = was; i.dispatchEvent(new Event('input', { bubbles: true })); } await settle(); };
      await ends('last switches'); $('[data-act=reset]').click(); await settle(); await ends('book switches');
      for (const e of ['min', 'max']) { $$('input[type=range]:not(:disabled)').forEach(i => { i.value = i[e]; i.dispatchEvent(new Event('input', { bubbles: true })); }); await settle(); look(`all at ${e}`); }
      for (const b of $$('[data-act=book],[data-act=book],[data-case],[data-quiz=check] button,[data-act=reset]')) { b.click(); counts.buttons++; await settle(); look(b.textContent); }
      if (!$('[data-quiz=check] .fb').textContent) say('no feedback on the check question');
      if ($$('.mk').some(x => x.textContent.trim()) ) say('changes are still marked after a reset');
      $$('details').forEach(d => { d.open = true; }); look('notes open');
      const small = $$('main button, main input, main select, summary').filter(x => x.offsetParent && x.getBoundingClientRect().height < 24); if (small.length) say(`${small.length} targets are under 24 px high`);
    }
    return { problems, counts };
  }, first, last);
  // Keyboard: a real arrow key on the first slider
  await page.eval(() => { const i = document.querySelector('input[type=range]:not(:disabled)'); i.dataset.was = i.value; i.focus(); });
  await page.key('ArrowLeft', 'ArrowLeft', 37); await page.key('ArrowLeft', 'ArrowLeft', 37); await page.wait(150);
  const key = await page.eval(() => { const i = document.activeElement; return i.type === 'range' && i.value !== i.dataset.was; });
  if (!key) r.problems.push('arrow keys do not move a slider');
  const all = [...new Set(r.problems)];
  console.log(`${width} px, problems ${first} to ${last}${flag('dark') ? ', dark' : ''}${flag('reduced') ? ', reduced motion' : ''}: ${JSON.stringify(r.counts)}, console errors ${page.errors.length}, faults ${all.length}`);
  for (const p of all.slice(0, 40)) console.log('  ' + p); for (const e of page.errors.slice(0, 5)) console.log('  ' + e);
  if (all.length || page.errors.length) process.exitCode = 1;
}, { width, height: width < 700 ? 800 : 900, mobile: width < 700, reducedMotion: flag('reduced') });
