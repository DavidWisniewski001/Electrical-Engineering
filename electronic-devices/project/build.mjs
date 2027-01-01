// Joins the parts into one HTML file that works offline. Run: node build.mjs
import { readFileSync, writeFileSync } from 'node:fs';
process.chdir(import.meta.dirname);
const rd = f => readFileSync(f, 'utf8');
const names = s => [...s.matchAll(/^export (?:const|function) (\w+)/gm)].map(m => m[1]).join(', ');
const strip = s => s.replace(/^import .*$/gm, '').replace(/^export /gm, '');
const wrap = (name, file, pre = '') => { const s = rd(file); return `const ${name} = (() => {\n${pre}${strip(s)}\nreturn { ${names(s)} };\n})();\n`; };
const js = [
  wrap('K', 'kit/iso-kit.mjs'), wrap('G', 'kit/lathe.mjs', 'const { cameraOf, iso, pathOf } = K;\n'), wrap('M', 'src/model.mjs'),
  wrap('FIG', 'src/figures.js'), wrap('TXT', 'src/strings.js'),
  wrap('APP', 'src/app.js', 'const { figures } = FIG, { S, ORDER } = TXT;\n'), 'APP.start();',
].join('\n').replace(/<\/script/g, '<\\/script');
const css = rd('kit/iso.css').split('.iso-figure{')[0] + rd('src/style.css');
const { S } = await import('./src/strings.js');
const html = `<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8"><title>${S.title}</title>
<meta name="viewport" content="width=device-width,initial-scale=1"><meta name="description" content="${S.intro}">
<link rel="icon" href="data:,"><style>${css}</style></head><body>
<noscript>This lesson needs JavaScript.</noscript><script>
${js}
</script></body></html>`;
writeFileSync('../electronic-devices.html', html);
console.log(`electronic-devices.html, ${(html.length / 1024).toFixed(0)} KB`);
