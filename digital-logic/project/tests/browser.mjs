// Drives the built lesson in a headless browser. Usage: node tests/browser.mjs [width] [light|dark] [first] [last] [motion]
// Moves every control to both ends, presses every button and answers every question, and looks for errors,
// impossible values, sideways scrolling and cut-off text. Problems are numbered 1 to 10.
import { fileURLToPath } from 'node:url';
import { withPage } from './cdp.mjs';
const [width = '1280', theme = 'light', first = '1', last = '10', motion = ''] = process.argv.slice(2);
const file = fileURLToPath(new URL('../../digital-logic.html', import.meta.url)), fails = [];
let actions = 0;
await withPage(file, async p => {
  await p.send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-color-scheme', value: theme }, { name: 'prefers-reduced-motion', value: motion ? 'no-preference' : 'reduce' }] });
  const ids = (await p.eval(() => [...document.querySelectorAll('#jump option')].map(o => o.value))).slice(first - 1, +last);
  for (const id of ids) {
    await p.eval(i => { location.hash = i; }, id); await p.wait(120);
    const r = await p.eval(async () => {
      const bad = [], $$ = s => [...document.querySelectorAll(s)], main = document.querySelector('#main'); let n = 0;
      const look = what => {
        n++;
        const html = main.innerHTML, m = html.match(/.{0,30}(NaN|undefined|Infinity|\[object).{0,30}/);
        if (m) bad.push(`${what}: ${m[0]}`);
        if (document.documentElement.scrollWidth > innerWidth) bad.push(`${what}: page is ${document.documentElement.scrollWidth} px wide`);
        if (!document.querySelector('#why').textContent || !document.querySelector('#delta').textContent) bad.push(`${what}: empty line of text`);
      };
      const start = document.querySelector('#rows').innerHTML;
      look('start');
      for (let round = 0; round < 2; round++) { // the second round starts from the far end of every control
        for (const i of $$('#controls input[type=range]')) for (const v of [i.min, i.max]) { i.value = v; i.dispatchEvent(new Event('input', { bubbles: true })); look(`${i.id}=${v}`); }
        for (const k of $$('#controls .ctl-choice').map(f => f.dataset.k)) for (let j = 0; ; j++) { const o = $$(`.ctl[data-k="${k}"] input`)[j]; if (!o) break; o.click(); look(`${k}=${o.value}`); }
        for (const b of $$('#controls .bitb')) { const was = b.textContent; b.click(); look(b.getAttribute('aria-label')); if (b.textContent === was) bad.push(`${b.getAttribute('aria-label')} did not change`); }
      }
      const c = $$('.cases button').length; for (let k = 0; k < c; k++) { $$('.cases button')[k].click(); look(`case ${k}`); }
      const names = [...new Set($$('#stage [data-toggle]').map(g => g.dataset.toggle))];
      document.querySelector('#stage').scrollIntoView({ block: 'center' });
      for (const t of names) { // press and release at the first visible point of the drawn key
        const said = document.querySelector('#delta').textContent, g = document.querySelector(`#stage [data-toggle="${t}"]`), b = g.getBoundingClientRect(); let at;
        for (let i = 1; i < 12 && !at; i++) for (let j = 1; j < 12 && !at; j++) { const x = b.x + b.width * i / 12, y = b.y + b.height * j / 12; if (document.elementFromPoint(x, y)?.closest('[data-toggle]') === g) at = { clientX: x, clientY: y, bubbles: true, button: 0 }; }
        if (!at) { bad.push(`drawn key ${t} cannot be reached`); continue; }
        for (const type of ['pointerdown', 'pointerup']) document.elementFromPoint(at.clientX, at.clientY).dispatchEvent(new PointerEvent(type, at));
        look(`drawing ${t}`); if (document.querySelector('#delta').textContent === said) bad.push(`drawn key ${t} does nothing`);
      }
      for (const q of $$('.quiz')) for (const i of q.querySelectorAll('input')) { i.click(); n++; if (!q.querySelector('.fb').textContent) bad.push('question without feedback'); }
      const reset = document.querySelector('#reset'); if (reset.disabled) bad.push('reset is off after changes'); reset.click(); look('reset');
      if (document.querySelector('#rows').innerHTML !== start) bad.push('reset does not restore the starting values');
      for (const e of $$('#main button, #main label, #main legend, #main td, #main th')) if (e.scrollWidth > e.clientWidth + 1 && getComputedStyle(e).display !== 'inline') bad.push(`cut off: ${e.textContent.trim().slice(0, 40)}`);
      const view = document.querySelector('#stage svg').getBoundingClientRect();
      for (const t of $$('#stage text')) { const b = t.getBoundingClientRect(); if (b.left < view.left - 1 || b.right > view.right + 1 || b.top < view.top - 1 || b.bottom > view.bottom + 1) bad.push(`label outside the figure: ${t.textContent}`); }
      for (const svg of $$('#plot svg')) { const v = svg.getBoundingClientRect(); for (const t of svg.querySelectorAll('text')) { const b = t.getBoundingClientRect(); if (b.left < v.left - 1 || b.right > v.right + 1) bad.push(`plot label cut off: ${t.textContent}`); } }
      return { bad: [...new Set(bad)], n };
    });
    actions += r.n; fails.push(...r.bad.map(b => `${id}: ${b}`));
    // one real key press and one real click
    const key = await p.eval(() => { const i = document.querySelector('#controls input[type=range]'); if (!i) return null; i.focus(); return i.value; });
    if (key !== null) { const k = await p.eval(() => { const i = document.activeElement; return +i.value < +i.max ? ['ArrowRight', 39] : ['ArrowLeft', 37]; }); await p.key(k[0], k[0], k[1]); await p.wait(40); if (await p.eval(() => document.activeElement.value) === key) fails.push(`${id}: arrow key does nothing`); }
    const at = await p.eval(() => { const g = document.querySelector('#stage [data-toggle] .bn-cap, #stage path[data-v]'); if (!g) return null; g.scrollIntoView({ block: 'center' }); const b = g.getBoundingClientRect(); return [b.x + b.width / 2, b.y + b.height / 2, document.querySelector('#delta').textContent]; });
    if (at) { await p.click(at[0], at[1]); await p.wait(motion ? 350 : 60); if (await p.eval(() => document.querySelector('#delta').textContent) === at[2]) fails.push(`${id}: a click on the drawing does nothing`); }
    await p.eval(() => { document.querySelector('#reset').click(); });
  }
  fails.push(...p.errors.map(e => `console: ${e}`));
}, { width: +width, height: 900, mobile: +width < 500, reducedMotion: !motion });
if (fails.length) { console.log(fails.join('\n')); console.error(`${fails.length} problems at ${width} px, ${theme}`); process.exit(1); }
console.log(`Problems ${first} to ${last}, ${width} px, ${theme}${motion ? ', with motion' : ''}: ${actions} actions, no errors.`);
