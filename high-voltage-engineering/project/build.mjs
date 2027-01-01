// Puts the lesson into one HTML file. Run: node build.mjs. Nothing to install.
import { readFileSync, writeFileSync } from 'node:fs';
const read = f => readFileSync(new URL(f, import.meta.url), 'utf8');
const NAMES = { './iso-kit.mjs': 'Kit', '../kit/iso-kit.mjs': 'Kit', '../kit/lathe.mjs': 'Lathe', './model.mjs': 'Model', './strings.js': 'Strings', './figures.js': 'Figures' };
/** Turns one ES module into an object, so that all of them fit in one script. */
function wrap(name, file) {
  let src = read(file).replace(/^import\s+([\s\S]*?)\s+from\s+['"]([^'"]+)['"];?/gm, (_, what, from) => { if (!NAMES[from]) throw new Error(`${file}: unknown import ${from}`); return `const ${what.replace(/^\*\s+as\s+/, '').replace(/\s+as\s+/g, ': ')} = ${NAMES[from]};`; });
  const out = [...src.matchAll(/^export\s+(?:async\s+)?(?:const|let|function|class)\s+([\w$]+)/gm)].map(m => m[1]);
  src = src.replace(/^export\s+/gm, '');
  if (/^(import|export)\b/m.test(src)) throw new Error(`${file}: an import or export was missed`);
  return name ? `const ${name} = (() => {\n${src}\nreturn { ${out.join(', ')} };\n})();` : `(() => {\n${src}\n})();`;
}
const { ISO_CSS } = await import('./kit/iso-kit.mjs');
const { STRINGS } = await import('./src/strings.js');
const kitCss = ISO_CSS.split('\n').filter(l => !/^\.(iso-plate|iso-legend|iso-key|iso-swatch|iso-figure|tb-)|max-width:560px/.test(l)).join('\n');
const licence = `/* Drawings use the anatomy kit.\n${read('./kit/LICENSE').trim()} */`;
const js = [wrap('Kit', './kit/iso-kit.mjs'), wrap('Lathe', './kit/lathe.mjs'), wrap('Model', './src/model.mjs'), wrap('Strings', './src/strings.js'), wrap('Figures', './src/figures.js'), wrap('', './src/app.js')].join('\n').replace(/<\/script/gi, '<\\/script');
const html = `<!DOCTYPE html>
<html lang="${STRINGS.lang}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${STRINGS.title}</title>
<link rel="icon" href="data:,">
<style>
${licence}
${kitCss}
${read('./src/style.css')}
${read('./src/figure.css')}
</style>
</head>
<body>
<div id="top"></div>
<div class="frame"><nav></nav><main></main></div>
<script>
${js}
</script>
</body>
</html>
`;
writeFileSync(new URL('../high-voltage-engineering.html', import.meta.url), html);
console.log(`high-voltage-engineering.html, ${(html.length / 1024).toFixed(0)} kB`);
