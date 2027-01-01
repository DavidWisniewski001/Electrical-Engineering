// Joins the kit, models, drawings, words and page into one offline file: node build.mjs
import { readFileSync, writeFileSync } from 'node:fs';
const read = f => readFileSync(new URL(f, import.meta.url), 'utf8');
const strip = s => s.replace(/^import .*$/gm, '').replace(/^export /gm, '');
const names = s => [...s.matchAll(/^export (?:const|function) (\w+)/gm)].map(m => m[1]);
/** Gives one file its own scope and returns its exports as an object. */
const wrap = (name, src, before = '') => `const ${name} = (() => {${before}\n${strip(src)}\nreturn { ${names(src).join(', ')} };\n})();`;
const js = [wrap('KIT', read('kit/iso-kit.mjs')), wrap('LATHE', read('kit/lathe.mjs'), ' const { cameraOf, iso, pathOf } = KIT;'), wrap('MODEL', read('src/model.mjs')),
  'const { PROBLEMS, bookInputs, arrayFactor } = MODEL;', wrap('FIGURES', read('src/figures.js'), ' const k = KIT, G = LATHE;'), 'const { drawFigure } = FIGURES;',
  read('src/strings.js'), read('src/plots.js'), read('src/app.js')].join('\n').replace(/<\/script/gi, '<\\/script');
const html = `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Antennas in ten problems</title>
<!-- Drawing kit: anatomy, see project/kit/LICENSE. Unofficial lesson, for learning only. -->
<link rel="icon" href="data:,"><style>${read('kit/iso.css')}${read('src/style.css')}</style></head>
<body><a class="skip" href="#start"></a><div class="jump"></div><div class="shell"><nav class="side"></nav><main></main></div>
<script>(() => {'use strict';
${js}
})();</script></body></html>`;
writeFileSync(new URL('../antennas.html', import.meta.url), html);
console.log(`antennas.html ${(html.length / 1024).toFixed(0)} KB`);
