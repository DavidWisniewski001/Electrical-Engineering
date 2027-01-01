// Joins the sources into one offline file. Run: node build.mjs
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
const here = import.meta.dirname, read = (f) => readFileSync(join(here, f), 'utf8');
const plain = (f) => read(f).replace(/^import .*$/gm, '');
/** Wrap a module so that its names stay private: its exports become one object. */
const module = (name, source) => {
  const names = [...source.matchAll(/^export (?:async )?(?:function|const|let|class) ([A-Za-z_$][\w$]*)/gm)].map((x) => x[1]);
  return `const ${name} = (() => {\n${source.replace(/^export /gm, '')}\nreturn { ${names.join(', ')} };\n})();`;
};
const licence = read('kit/LICENSE').trim();
const script = `(() => {\n'use strict';\n${module('m', plain('src/model.mjs'))}\n/* Drawing kit:\n${licence}\n*/\n${module('k', plain('kit/iso-kit.mjs'))}\n${module('FIGURE_MODULE', plain('src/figures.js'))}\nconst { FIGURES } = FIGURE_MODULE;\n${module('STRING_MODULE', plain('src/strings.js'))}\nconst T = STRING_MODULE.STRINGS;\n${plain('src/app.js').replace(/^export /gm, '')}\n})();`.replace(/<\/(script)/gi, '<\\/$1').replace(/<!--/g, '<\\!--'); // safe inside a script tag
const { STRINGS } = await import('./src/strings.js');
const html = `<!DOCTYPE html>
<html lang="${STRINGS.lang}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${STRINGS.title}</title>
<link rel="icon" href="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 16 16'%3E%3Cpath d='M1 12h3V4h4v8h3V4h4' fill='none' stroke='%230b5a50' stroke-width='2'/%3E%3C/svg%3E">
<style>
${read('kit/iso.css')}
${read('src/style.css')}
</style>
</head>
<body>
<a class="skip" href="#"></a>
<div class="page"><nav aria-label="${STRINGS.ui.contents}"></nav><main></main></div>
<noscript><p>${STRINGS.title}. JavaScript has to be on for this lesson.</p></noscript>
<script>
${script}
</script>
</body>
</html>
`;
const out = join(here, '..', 'digital-communications.html');
writeFileSync(out, html);
console.log(`${out} ${(html.length / 1024).toFixed(0)} kB`);
