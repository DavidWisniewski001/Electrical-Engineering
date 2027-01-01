// Moves every control to both ends, presses every button, and looks for errors, bad numbers and sideways scrolling.
// Usage: node tests/browser.mjs desktop|phone [first problem] [how many]
import { withPage } from './cdp.mjs';
const [mode = 'desktop', first = 0, count = 10] = process.argv.slice(2), phone = mode === 'phone';
const size = phone ? { width: 390, height: 844, mobile: true, reducedMotion: true } : { width: 1280, height: 900 };
process.chdir(import.meta.dirname);
const result = await withPage('../../electronic-communications.html', async (page) => {
  const out = await page.eval(async (first, count) => {
    const wait = (ms) => new Promise((r) => setTimeout(r, ms)), frame = () => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
    const log = { problems: [], ranges: 0, choices: 0, buttons: 0, checks: 0, bad: [] };
    const BAD = /NaN|undefined|Infinity|\[object|null/;
    const look = (el, what) => {
      log.checks++;
      if (BAD.test(el.textContent)) log.bad.push(`${what}: text ${el.textContent.match(BAD)[0]}`);
      if (BAD.test(el.querySelector('.draw').innerHTML + el.querySelector('.chart').innerHTML)) log.bad.push(`${what}: drawing`);
      if (!el.querySelector('.draw svg')) log.bad.push(`${what}: no drawing`);
      if (document.documentElement.scrollWidth > document.documentElement.clientWidth) log.bad.push(`${what}: page scrolls sideways`);
    };
    const books = [];
    for (const el of [...document.querySelectorAll('.prob')].slice(+first, +first + +count)) {
      log.problems.push(el.id); el.querySelector('.bench').scrollIntoView(); await wait(250); look(el, `${el.id} start`);
      const book = [...el.querySelectorAll('.now')].map((c) => c.textContent).join('|');
      if (book !== [...el.querySelectorAll('.was')].map((c) => c.textContent).join('|')) log.bad.push(`${el.id}: does not start at the book's values`);
      for (const r of el.querySelectorAll('input[type=range]')) { for (const v of [r.min, r.max]) { r.value = v; r.dispatchEvent(new Event('input', { bubbles: true })); r.dispatchEvent(new Event('change', { bubbles: true })); await frame(); look(el, `${r.id}=${v}`); } log.ranges++; }
      for (const r of el.querySelectorAll('input[type=radio]')) { r.click(); await frame(); look(el, `${r.name}=${r.value}`); log.choices++; }
      for (const b of el.querySelectorAll('button')) { if (b.hidden) { log.bad.push(`${el.id}: hidden button ${b.textContent}`); continue; } b.click(); await wait(300); look(el, `${el.id} button ${b.textContent}`); log.buttons++; }
      const cmp = el.querySelector('[data-act=compare]'); if (cmp.getAttribute('aria-pressed') === 'true') cmp.click();
      el.querySelector('[data-act=reset]').click(); await wait(320); look(el, `${el.id} reset`);
      if (book !== [...el.querySelectorAll('.now')].map((c) => c.textContent).join('|')) log.bad.push(`${el.id}: reset does not restore the book's values`);
      if (!el.querySelector('.ref').textContent.match(/page/)) log.bad.push(`${el.id}: no page reference`);
    }
    return log;
  }, first, count);
  return { ...out, errors: page.errors };
}, size);
console.log(mode, result.problems.join(' '), `| sliders ${result.ranges}, choices ${result.choices}, buttons ${result.buttons}, states looked at ${result.checks}, faults ${result.bad.length}, console errors ${result.errors.length}`);
[...result.bad, ...result.errors].slice(0, 30).forEach((q) => console.log('  ', q));
process.exit(result.bad.length || result.errors.length ? 1 : 0);
