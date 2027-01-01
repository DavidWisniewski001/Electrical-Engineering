// Bundles src/ and kit/ into one offline HTML file. No packages needed: node build.mjs
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { ISO_CSS } from './kit/iso-kit.mjs';

const here = dirname(fileURLToPath(import.meta.url));
const read = f => readFileSync(join(here, f), 'utf8');
// Each module becomes a function that returns its exports.
const order = ['kit/iso-kit.mjs', 'kit/lathe.mjs', 'src/model.mjs', 'src/strings.js', 'src/figures.js', 'src/app.js'];
const base = f => f.split('/').pop().replace(/\W/g, '_');
const modules = order.map(f => {
  let code = read(f);
  code = code.replace(/^import\s+\*\s+as\s+(\w+)\s+from\s+['"](.+?)['"];?$/gm, (_, n, p) => `const ${n} = ${base(p)};`)
    .replace(/^import\s+\{(.+?)\}\s+from\s+['"](.+?)['"];?$/gm, (_, n, p) => `const {${n.replace(/ as /g, ': ')}} = ${base(p)};`);
  const names = [...code.matchAll(/^export (?:async )?(?:function|const|let|class) (\w+)/gm)].map(m => m[1]);
  code = code.replace(/^export /gm, '');
  return `const ${base(f)} = (() => {\n${code}\nreturn { ${names.join(', ')} };\n})();`;
}).join('\n');
const js = modules.replace(/<\/script/gi, '<\\/script');
const css = ISO_CSS + read('src/style.css');
const html = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>AC motor drives</title>
<style>${css}</style>
</head>
<body>
<div id="app"></div>
<script type="module">
${js}
</script>
</body>
</html>
`;
const out = join(here, '..', 'ac-motor-drives.html');
writeFileSync(out, html);
console.log(`wrote ${out} (${Math.round(html.length / 1024)} KB)`);
