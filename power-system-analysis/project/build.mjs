// Builds ../power-system-analysis.html, one file with no outside links. Run: node build.mjs
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { ISO_CSS } from './kit/iso-kit.mjs';

const here = dirname(fileURLToPath(import.meta.url)), order = [], seen = new Map();
/** Each module becomes a function that returns its exports, in the order the imports need. */
function bundle(file) {
  if (seen.has(file)) return seen.get(file);
  const name = 'mod' + seen.size, names = []; seen.set(file, name);
  let s = readFileSync(file, 'utf8');
  s = s.replace(/^import\s+(?:\*\s+as\s+(\w+)|(\{[^}]*\}))\s+from\s+['"]([^'"]+)['"];?/gm, (_, all, some, from) => `const ${all || some.replace(/\s+as\s+/g, ': ')} = ${bundle(resolve(dirname(file), from))};`);
  s = s.replace(/^export\s+(const|let|function|class)\s+(\w+)/gm, (_, kind, n) => { names.push(n); return `${kind} ${n}`; });
  if (/^(import|export)\s/m.test(s)) throw new Error(`Unhandled import or export in ${file}`);
  order.push(`const ${name} = (() => {\n${s}\nreturn { ${names.join(', ')} };\n})();`);
  return name;
}
bundle(join(here, 'src/app.js'));
const js = order.join('\n').replace(/<\/script/gi, '<\\/script'), css = ISO_CSS + readFileSync(join(here, 'src/style.css'), 'utf8');
const licence = readFileSync(join(here, 'kit/LICENSE'), 'utf8').trim();
const html = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Power system analysis in ten problems</title>
<link rel="icon" href="data:,">
<!-- The drawings use the anatomy kit:
${licence}
-->
<style>${css}</style>
</head>
<body>
<script>${js}</script>
</body>
</html>
`;
const out = join(here, '../power-system-analysis.html');
writeFileSync(out, html);
console.log(`${out}, ${Math.round(html.length / 1024)} KB`);
