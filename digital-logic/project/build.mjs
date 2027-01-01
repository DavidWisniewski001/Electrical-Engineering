// Joins the sources into one offline HTML file. Needs Node 20 or later and no packages.
import { readFileSync, writeFileSync } from 'node:fs';
const src = f => readFileSync(new URL(f, import.meta.url), 'utf8');
const strip = t => t.replace(/^export (?=const|function|let|class)/gm, '');
const kit = strip(src('kit/iso-kit.mjs')), css = kit.match(/const ISO_CSS = `([\s\S]*?)`;/)[1];
const js = [kit, strip(src('src/model.mjs')), src('src/figures.js'), src('src/strings.js'), src('src/app.js')].join('\n').replace(/<\/script/gi, '<\\/script'); // the kit's page builder holds such a tag in a string
new Function(js); // stops the build on a syntax error or a name declared twice
const html = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Digital logic in ten problems</title>
<style>${css}
${src('src/style.css')}</style>
</head>
<body class="iso" data-theme="light">
<header><h1 id="title">Digital logic in ten problems</h1><p id="intro"></p><p id="code"></p></header>
<div class="shell">
<nav id="nav" aria-label="Problems"></nav>
<label id="jumplabel"> <select id="jump"></select></label>
<main id="main"><noscript>This lesson needs JavaScript.</noscript></main>
</div>
<footer><p id="book"></p><p id="foot"></p></footer>
<script>
${js}
</script>
</body>
</html>
`;
const out = new URL('../digital-logic.html', import.meta.url);
writeFileSync(out, html);
console.log(`digital-logic.html, ${(html.length / 1024).toFixed(0)} KB`);
