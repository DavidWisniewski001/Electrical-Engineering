// Joins the kit, models, drawings, words and page into one offline file: node build.mjs
import { readFileSync, writeFileSync } from 'node:fs';
const read = f => readFileSync(new URL(f, import.meta.url), 'utf8').replace(/\r\n/g, '\n');
const strip = s => s.replace(/^import .*$/gm, '').replace(/^export /gm, '');
const names = s => [...s.matchAll(/^export (?:const|function) (\w+)/gm)].map(m => m[1]);
/** Gives one file its own scope and returns its exports as an object. */
const wrap = (name, src, before = '') => `const ${name} = (() => {${before}\n${strip(src)}\nreturn { ${names(src).join(', ')} };\n})();`;
const js = [
  wrap('KIT', read('kit/iso-kit.mjs')), wrap('LATHE', read('kit/lathe.mjs'), ' const { cameraOf, iso, pathOf } = KIT;'),
  wrap('MODEL', read('src/model.mjs')), wrap('FIGURES', read('src/figures.js'), ' const k = KIT, G = LATHE;'),
  wrap('WORDS', read('src/strings.js'), ' const M = MODEL;'), wrap('PAGE', read('src/app.js'), ' const M = MODEL, { drawFigure } = FIGURES, { T } = WORDS;'),
].join('\n').replace(/<\/script/gi, '<\\/script');
const html = `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Satellite links in ten problems</title>
<!-- Drawing kit: anatomy, MIT, see project/kit/LICENSE. Unofficial lesson, for learning only. -->
<link rel="icon" href="data:,"><style>${read('kit/iso.css')}${read('src/style.css')}</style></head>
<body><noscript>This lesson needs JavaScript.</noscript><div id="app"></div>
<script>(() => {'use strict';
${js}
})();</script></body></html>`;
writeFileSync(new URL('../satellite-communications.html', import.meta.url), html);
console.log(`satellite-communications.html ${(html.length / 1024).toFixed(0)} KB`);
