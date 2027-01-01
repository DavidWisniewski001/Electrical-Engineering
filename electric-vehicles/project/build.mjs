// Joins the sources into one self-contained HTML file. No dependencies: node build.mjs
import { readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
import { ISO_CSS } from "./kit/iso-kit.mjs";
const here = dirname(fileURLToPath(import.meta.url));
const read = (f) => readFileSync(join(here, f), "utf8");
// Each module becomes a function that returns its exports, so names never clash.
const order = ["kit/iso-kit.mjs", "kit/lathe.mjs", "src/model.mjs", "src/figures.js", "src/strings.js", "src/problems.js", "src/app.js"];
const key = (f) => f.split("/").pop().replace(/\W/g, "_");
const wrap = (file) => {
  const names = [];
  const code = read(file)
    .replace(/^import \* as (\w+) from "[^"]*?([^/"]+)";$/gm, (_, n, f) => `const ${n} = ${key(f)};`)
    .replace(/^import (\{[^}]+\}) from "[^"]*?([^/"]+)";$/gm, (_, n, f) => `const ${n} = ${key(f)};`)
    .replace(/^export (const|function|let) (\w+)/gm, (_, kind, n) => (names.push(n), `${kind} ${n}`));
  if (/^(import|export) /m.test(code)) throw new Error(`unhandled import or export in ${file}`);
  return `const ${key(file)} = (() => {\n${code}\nreturn { ${names.join(", ")} };\n})();`;
};
const script = order.map(wrap).join("\n").replace(/<\/script/gi, "<\\/script");
const html = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Electric vehicles in ten problems</title>
<link rel="icon" href="data:,">
<style>${ISO_CSS}
${read("src/style.css")}</style>
</head>
<body>
<header></header>
<nav id="contents"></nav>
<main></main>
<noscript>This lesson needs JavaScript.</noscript>
<!-- Drawings use the anatomy kit, MIT License. ${read("kit/LICENSE").match(/Copyright.*/)?.[0] ?? ""} -->
<script type="module">
${script}
</script>
</body>
</html>`;
const out = join(here, "..", "electric-vehicles.html");
writeFileSync(out, html);
console.log(out, (html.length / 1024).toFixed(0) + " KB");
