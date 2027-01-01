// Joins the parts into one HTML file that works offline. Run: node build.mjs
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
const here = dirname(fileURLToPath(import.meta.url)), rd = f => readFileSync(join(here, f), 'utf8');
const strip = s => s.replace(/^import .*$/gm, '').replace(/^export /gm, '');
const names = s => [...s.matchAll(/^export (?:async )?(?:const|let|function|class) (\w+)/gm)].map(m => m[1]).join(', ');
const wrap = (name, src, pre = '') => `const ${name} = (() => {\n${pre}${strip(src)}\nreturn { ${names(src)} };\n})();\n`;
const kit = rd('kit/iso-kit.mjs'), lathe = rd('kit/lathe.mjs'), needs = [...lathe.matchAll(/^import \{([^}]+)\}/gm)].map(m => m[1].trim()).join(', ');
const js = [wrap('k', kit), wrap('G', lathe, `const { ${needs} } = k;\n`), wrap('M', rd('src/model.mjs')), wrap('F', rd('src/figures.js')), 'const { scene, SIZE } = F;\n' + strip(rd('src/strings.js')), strip(rd('src/app.js'))].join('\n');
const { S } = await import('./src/strings.js');
const html = `<!DOCTYPE html>
<html lang="${S.lang}"><head><meta charset="utf-8"><title>${S.title}</title>
<meta name="viewport" content="width=device-width,initial-scale=1"><meta name="description" content="${S.intro}">
<style>${rd('kit/iso.css')}\n${rd('src/style.css')}</style></head><body>
<div class="page"><nav aria-label="${S.ui.goto}"></nav><main></main></div>
<noscript>This lesson needs JavaScript. It is all in this file; nothing is downloaded.</noscript>
<script>/* The drawing kit is MIT licensed:\n${rd('kit/LICENSE').replace(/\*\//g, '')}*/\n(() => {\n${js.replace(/<\/script/g, '<\\/script')}\nif (typeof window !== 'undefined') window.lesson = { PROBLEMS, defaults, solve };\n})();</script></body></html>`;
writeFileSync(join(here, '..', 'rectifiers.html'), html); console.log(`rectifiers.html, ${(html.length / 1024).toFixed(0)} KB`);
