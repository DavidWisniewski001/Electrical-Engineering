// Builds ../substation-automation.html, one self-contained file.
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
const here = dirname(fileURLToPath(import.meta.url));
const read = (f) => readFileSync(join(here, f), 'utf8');
let kit = read('kit/iso-kit.mjs').replace(/^export /gm, '');
kit = kit.slice(0, kit.indexOf('const ISO_CSS')).replaceAll('</script>', '<\\/script>');
const iso = read('kit/iso.css').split('\n').filter((l) => !/^\.iso-(plate|legend|key|swatch|figure)/.test(l)).join('\n');
const font = readFileSync(join(here, 'fonts/hanken-grotesk-latin-wght-normal.woff2')).toString('base64');
const js = ['models', 'text', 'i18n', 'lang/es', 'lang/pt', 'lang/tl', 'config', 'parts', 'figures', 'app'].map((f) => `// ---- ${f}.js ----\n` + read(`src/${f}.js`).replace(/^if \(typeof module.*$/gm, '')).join('\n');
const html = `<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8"><title>Substation automation lesson</title>
<meta name="claude:search" content="Interactive course on substation automation systems: 19 chapters and 22 problems with isometric figures you control. Covers interlocking, synchrocheck, IEC 61850, GOOSE, SCL files, availability, DNP3 polling, factory tests and commissioning. Move a slider, watch the switchyard respond, then read the theory and check yourself.">
<meta name="viewport" content="width=device-width,initial-scale=1">
<style>
@font-face{font-family:"Hanken Grotesk";font-weight:100 900;font-display:swap;src:url(data:font/woff2;base64,${font}) format("woff2")}
${iso}
${read('src/style.css')}</style></head><body>
<div class="pick"><select id="pick"></select><span id="lang"></span></div>
<div class="shell"><nav aria-label="Chapters"></nav><main></main></div>
<script>
(() => {
'use strict';
// ---- isometric drawing kit ----
${kit}
${js}
window.lesson = { M, CFG, TXT: EN, ORDER, startOf, wrap, textFor, setLang, set: (k, v) => set(k, v, true) };
})();
</script></body></html>`;
writeFileSync(join(here, '../substation-automation.html'), html);
console.log(Math.round(html.length / 1024) + ' KB');
