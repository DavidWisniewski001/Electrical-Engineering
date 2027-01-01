// Drives the built page: every control to both ends, every button, every answer, at one width per run.
// Run: node tests/browser.mjs desktop | phone [first problem] [count]   (needs Chrome or Edge)
import { withPage } from './cdp.mjs';
const [,, size = 'desktop', from = 0, many = 10] = process.argv;
const phone = size === 'phone';
await withPage('../ac-motor-drives.html', async p => {
  const ids = await p.eval(() => [...document.querySelectorAll('nav option')].map(o => o.value));
  let bad = 0;
  for (const id of ids.slice(+from, +from + +many)) {
    await p.eval(`location.hash='${id}'`); await p.wait(250);
    const r = await p.eval(async () => {
      const out = { problems: [], ranges: 0, buttons: 0, choices: 0, tooSmall: [] }, $$ = q => [...document.querySelectorAll(q)], tick = () => new Promise(f => setTimeout(f, 25));
      const look = where => {
        const text = document.querySelector('main').innerText;
        for (const w of ['NaN', 'undefined', 'Infinity', '{', '[object']) if (text.includes(w)) out.problems.push(`${where}: "${w}" on screen`);
        const svg = document.querySelector('.try').innerHTML; if (/NaN|undefined|Infinity/.test(svg)) out.problems.push(`${where}: bad drawing`);
        if (document.documentElement.scrollWidth > innerWidth) out.problems.push(`${where}: page ${document.documentElement.scrollWidth} px wide`);
        for (const e of $$('.panel *, .parts button, .quiz *, h2, .steps li, .eq')) if (e.scrollWidth > e.clientWidth + 2 && getComputedStyle(e).display !== 'inline' && e.clientWidth && !e.matches('input')) out.problems.push(`${where}: clipped ${e.className || e.tagName}`);
      };
      look('start');
      const start = document.querySelector('tbody').innerText;
      const sweep = async tag => { for (const s of $$('input[type=range]')) for (const v of [s.min, s.max]) { const was = s.value; s.value = v; s.dispatchEvent(new Event('input', { bubbles: true })); s.dispatchEvent(new Event('change', { bubbles: true })); out.ranges++; await tick(); look(`${tag} ${s.dataset.key}=${v}`); if (was !== v && !document.querySelector('.cause').textContent) out.problems.push(`${s.dataset.key}: no cause line`); } };
      await sweep('book');
      for (const b of $$('[data-preset]')) { b.click(); out.buttons++; await tick(); look(b.textContent); if (b.getAttribute('aria-pressed') !== 'true') out.problems.push(`${b.textContent}: not marked`); await sweep(b.textContent); }
      for (const c of $$('.switch input')) { c.click(); out.choices++; await tick(); look(c.value); await sweep(c.value); }
      document.querySelector('[data-preset=book]').click();
      if (document.querySelector('tbody').innerText !== start) out.problems.push('reset does not restore the start');
      for (const b of $$('[data-part-name]')) { b.click(); out.buttons++; if (!document.querySelector('.stage .picked')) out.problems.push(`${b.textContent}: nothing highlighted`); b.click(); }
      const play = document.querySelector('[data-do=play]'), step = document.querySelector('[data-do=step]');
      if (step.hidden === false) play.click(); play.click(); out.buttons++; if (step.hidden) out.problems.push('no Step when paused'); step.click(); out.buttons++; play.click();
      for (const q of $$('.quiz')) { let ok = 0; for (const c of q.querySelectorAll('input')) { c.click(); out.choices++; const a = q.querySelector('.answer'); if (a.textContent.length < 40) out.problems.push('answer without a reason'); ok += a.classList.contains('ok'); } if (ok !== 1) out.problems.push(`${ok} right answers`); }
      look('end');
      for (const b of $$('main button, main .quiz label, main .turn a, nav select')) { const h = b.getBoundingClientRect().height; if (h && h < 24) out.tooSmall.push(b.textContent); }
      return out;
    });
    if (r.problems.length || r.tooSmall.length || p.errors.length) bad++;
    console.log(`${size} ${id}: ${r.ranges} slider ends, ${r.buttons} buttons, ${r.choices} choices, ${r.problems.length} problems, ${p.errors.length} console errors`, [...new Set(r.problems)].slice(0, 8), r.tooSmall.slice(0, 3));
  }
  if (+from === 0) {
    await p.eval(`location.hash='volts'`); await p.wait(300);
    await p.eval(() => document.querySelector('input[type=range]').focus());
    const a = await p.eval(() => document.querySelector('output').textContent); await p.key('ArrowRight'); await p.wait(100);
    const b = await p.eval(() => document.querySelector('output').textContent); console.log(`arrow key: ${a} -> ${b}`); if (a === b) bad++;
  }
  if (bad) process.exitCode = 1;
}, { width: phone ? 390 : 1280, height: phone ? 844 : 900, mobile: phone });
