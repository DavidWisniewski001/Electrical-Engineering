// Joins the parts into one HTML file that works offline. Run from this folder: node build.mjs
import { readFileSync, writeFileSync } from 'node:fs';
process.chdir(import.meta.dirname);
const rd = (p) => readFileSync(p, 'utf8').replace(/\r\n/g, '\n');
const strip = (s) => s.replace(/^import .*$/gm, '').replace(/^export \{.*\};?$/gm, '').replace(/^export /gm, '');
const names = (s) => [...[...s.matchAll(/^export (?:const|function) (\w+)/gm)].map((m) => m[1]), ...(s.match(/^export \{(.*)\}/m)?.[1].split(',').map((q) => q.trim()) ?? [])].join(', ');
const wrap = (n, src, pre = '') => `const ${n} = (() => {\n${pre}${strip(src)}\nreturn { ${names(src)} };\n})();\n`;
const js = [
  wrap('K', rd('kit/iso-kit.mjs')), wrap('G', rd('kit/lathe.mjs'), 'const { cameraOf, iso, pathOf } = K;\n'), wrap('M', rd('src/model.mjs')),
  wrap('{ S }', rd('src/strings.js')), wrap('{ FIG, plot, smith, live, SIZE, W }', rd('src/figures.js'), 'const k = K;\n'), `(() => {\n${strip(rd('src/app.js'))}\n})();`,
].join('\n').replace(/<\/script/g, '<\\/script');
const css = rd('kit/iso.css').split('.iso-figure{')[0].split('@keyframes iso-flow')[0];
const title = 'Electronic communication in ten problems';
const html = `<!DOCTYPE html>
<html lang="en" class="iso" data-theme="light"><head><meta charset="utf-8"><title>${title}</title>
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="description" content="An interactive lesson on radio, cable and fiber: decibels, tuned circuits, AM, FM, synthesizers, receivers, noise, multiplexing, the Smith chart and a fiber link.">
<!-- Drawings use the anatomy kit. ${rd('kit/LICENSE').split('\n').slice(0, 3).filter(Boolean).join('. ')}. Full text in project/kit/LICENSE. -->
<style>
${css}
${rd('src/style.css')}
${rd('src/figure.css')}</style></head><body><div id="app"></div>
<script>
${js}
</script></body></html>
`;
writeFileSync('../electronic-communications.html', html);
console.log(`${Math.round(html.length / 1024)} KB`);
