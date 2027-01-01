// Joins the sources into one offline HTML file. No packages needed: node build.mjs
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
const here = dirname(fileURLToPath(import.meta.url)), read = f => readFileSync(join(here, f), 'utf8');
// Each module becomes a function that returns its exports.
const mod = async (name, file, needs) => {
  const names = Object.keys(await import(pathToFileURL(join(here, file)).href));
  const s = read(file).replace(/^import .*$/gm, '').replace(/^export /gm, '');
  return `const ${name} = (() => {\n${needs}\n${s}\nreturn { ${names.join(', ')} };\n})();`;
};
const kit = read('kit/iso-kit.mjs'), css = kit.match(/export const ISO_CSS = `([\s\S]*?)`;/)[1];
const js = [
  await mod('KIT', 'kit/iso-kit.mjs', ''), await mod('MODEL', 'src/model.mjs', ''), await mod('TEXT', 'src/strings.js', ''),
  await mod('FIG', 'src/figures.js', 'const k = KIT, { T } = TEXT;'),
  await mod('PROB', 'src/problems.js', 'const M = MODEL, { logLen } = FIG, { fmt } = TEXT;'),
  `(() => {\nconst { T } = TEXT, { PROBLEMS } = PROB, { figure, needlePath } = FIG;\n${read('src/app.js').replace(/^import .*$/gm, '')}\n})();`,
].join('\n').replace(/<\/script/g, '<\\/script');
const html = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Inside a microcontroller</title>
<link rel="icon" href="data:,">
<style>
${css}
${read('src/style.css')}
</style>
</head>
<body>
<a class="skip" id="skip" href="#main"></a>
<div class="wrap">
<header class="top"><h1 id="title"></h1><p id="intro"></p></header>
<details id="menu"><summary></summary><nav id="nav"></nav></details>
<main id="main"><noscript>This lesson needs JavaScript.</noscript></main>
<footer class="about"><p id="book"></p><p id="safety"></p></footer>
</div>
<script>
'use strict';
/* Drawing kit: anatomy, MIT licence. */
${js}
</script>
</body>
</html>
`;
const out = join(here, '..', 'embedded-stm32.html');
writeFileSync(out, html); console.log(out, (html.length / 1024).toFixed(0) + ' kB');
