// Moves every control to both ends and presses every button in a real browser.
// Run: node tests/browser.mjs [desktop|phone|still] [problem ids...]
import { join } from 'node:path';
import { withPage } from './cdp.mjs';
const file = join(import.meta.dirname, '..', '..', 'digital-communications.html');
const [mode = 'desktop', ...only] = process.argv.slice(2);
const size = { desktop: { width: 1280, height: 900 }, phone: { width: 390, height: 844, mobile: true }, still: { width: 1280, height: 900, reducedMotion: true } }[mode];
let checks = 0; const faults = []; const check = (ok, text) => { checks++; if (!ok) faults.push(text); };

await withPage(file, async (page) => {
  /** Faults that can be seen from inside the page after any change. */
  const look = () => page.eval(() => {
    const bad = [], text = document.querySelector('main').innerText; if (/NaN|undefined|Infinity|\[object/.test(text)) bad.push('text ' + text.match(/.{20}(NaN|undefined|Infinity|\[object).{10}/s)?.[0]);
    if (document.documentElement.scrollWidth > innerWidth) bad.push('page scrolls sideways ' + document.documentElement.scrollWidth);
    for (const p of document.querySelectorAll('.figure path, .plots path')) if (/NaN|undefined/.test(p.getAttribute('d'))) bad.push('path');
    for (const s of document.querySelectorAll('.labels span')) { const b = s.getBoundingClientRect(); if (b.left < 0 || b.right > innerWidth) bad.push('label cut: ' + s.textContent); }
    for (const s of document.querySelectorAll('.plots text')) { const b = s.getBoundingClientRect(), o = s.ownerSVGElement.getBoundingClientRect(); if (b.left < o.left - 1 || b.right > o.right + 1) bad.push('plot text cut: ' + s.textContent); }
    return bad;
  });
  const ids = await page.eval(() => [...document.querySelectorAll('.contents a')].map((a) => a.hash.slice(1))); check(ids.length === 10, 'ten problems on the list');
  for (const f of await look()) check(false, 'home: ' + f);
  for (const id of only.length ? only : ids) {
    await page.eval((i) => { location.hash = i; }, id); await page.wait(60);
    check(await page.eval(() => document.querySelector('.rest').hidden && document.activeElement.tagName === 'H1' && /page/.test(document.querySelector('.source').textContent)), `${id}: opens on the question with a book reference`);
    const answers = await page.eval(() => document.querySelectorAll('[data-guess]').length);
    for (let i = 0; i < answers; i++) { await page.eval((n) => document.querySelector(`[data-guess="${n}"]`).click(), i); check(await page.eval(() => /Right|Not quite/.test(document.querySelector('[data-feedback="guess"]').textContent) && !document.querySelector('.rest').hidden), `${id}: guess ${i}`); }
    check(await page.eval(() => [...document.querySelectorAll('[data-guess]')].length === 3), `${id}: three answers`);
    for (const f of await look()) check(false, `${id} start: ${f}`);
    const start = await page.eval(() => document.querySelector('.readouts').innerText);
    const sliders = await page.eval(() => [...document.querySelectorAll('input[type=range]')].map((i) => i.id));
    for (const s of sliders) for (const end of ['max', 'min']) {
      const said = await page.eval((i, e) => { const el = document.getElementById(i); el.value = el[e]; el.dispatchEvent(new Event('input', { bubbles: true })); el.dispatchEvent(new Event('change', { bubbles: true })); return [document.querySelector('.cause').textContent, el.value === el[e]]; }, s, end);
      check(said[1] && said[0].length > 10, `${s} ${end}`); for (const f of await look()) check(false, `${s} ${end}: ${f}`);
    }
    const presses = await page.eval(() => [...document.querySelectorAll('.bench input[type=radio], .bench button')].length);
    for (let n = 0; n < presses; n++) { await page.eval((i) => [...document.querySelectorAll('.bench input[type=radio], .bench button')][i].click(), n); if (n % 4 === 0 && mode !== 'still') await page.wait(300); for (const f of await look()) check(false, `${id} press ${n}: ${f}`); checks++; }
    await page.eval(() => document.querySelector('[data-reset]').click()); await page.wait(mode === 'still' ? 20 : 320);
    check(await page.eval(() => document.querySelector('.readouts').innerText) === start, `${id}: reset returns to the start`);
    const quiz = await page.eval(() => { const out = []; for (const b of document.querySelectorAll('[data-check]')) { b.click(); out.push(document.querySelector('[data-feedback="check"]').textContent); } return out; });
    check(quiz.length === 3 && quiz.filter((q) => q.startsWith('Right')).length === 1, `${id}: one right answer to the last question`);
    const small = await page.eval(() => [...document.querySelectorAll('main button, main input[type=range], main a.button')].filter((b) => b.offsetParent && b.getBoundingClientRect().height < 43.5).length); check(small === 0, `${id}: ${small} controls under 44 px`);
  }
  // Keyboard, back button.
  await page.eval(() => { location.hash = 'psk'; }); await page.wait(80); await page.eval(() => { document.querySelector('[data-guess]')?.click(); document.querySelector('input[type=range]').focus(); });
  const was = await page.eval(() => document.querySelector('input[type=range]').value); await page.key('ArrowRight', 'ArrowRight', 39); await page.wait(80);
  check(Number(await page.eval(() => document.querySelector('input[type=range]').value)) === Number(was) + 1 && await page.eval(() => /Phase error up/.test(document.querySelector('.cause').textContent)), 'arrow key moves a slider');
  await page.key('Tab', 'Tab', 9); check(await page.eval(() => document.activeElement.matches('.bench :focus-visible')), 'Tab moves on with a visible focus');
  await page.eval(() => { location.hash = 'qam'; }); await page.wait(80); await page.eval(() => history.back()); await page.wait(150); check(await page.eval(() => location.hash === '#psk' && document.querySelector('h1').textContent.includes('carrier')), 'the back button returns to the last problem');
  for (const e of page.errors) check(false, 'console: ' + e);
}, size);
console.log(`${mode}: ${checks} checks, ${faults.length} failed`); for (const f of new Set(faults)) console.log('  FAIL ' + f); process.exitCode = faults.length ? 1 : 0;
