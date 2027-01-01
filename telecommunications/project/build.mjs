// Joins the parts into one HTML file that works offline. Run: node build.mjs
import { readFileSync, writeFileSync } from "node:fs";
import { S } from "./src/strings.js";
import { CONTROLS } from "./src/controls.mjs";
process.chdir(import.meta.dirname);
const rd = (f) => readFileSync(f, "utf8"), strip = (s) => s.replace(/^import .*$/gm, "").replace(/^export /gm, "");
const names = (s) => [...s.matchAll(/^export (?:const|function) (\w+)/gm)].map((m) => m[1]).join(", ");
const wrap = (n, src) => `const ${n} = (() => {\n${strip(src)}\nreturn { ${names(src)} };\n})();\n`;
const js = [wrap("K", rd("kit/iso-kit.mjs")), wrap("M", rd("src/model.mjs")), strip(rd("src/controls.mjs")), strip(rd("src/strings.js")), rd("src/figures.js"), rd("src/app.js")].join("\n").replace(/<\/script/g, "<\\/script");
const css = rd("kit/iso.css").split(".iso-figure{")[0].split("@keyframes iso-flow")[0] + rd("src/style.css");
const u = S.ui, list = (a) => a.map((x) => `<li>${x}</li>`).join("");
const html = `<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${u.title}</title>
<style>${css}</style></head><body>
<header class="wrap top"><h1>${u.title}</h1>${u.intro.map((p) => `<p>${p}</p>`).join("")}</header>
<nav class="bar" aria-label="${u.problems}"><div class="wrap tabs">${Object.keys(CONTROLS).map((id) => `<a href="#${id}">${S.p[id].nav}</a>`).join("")}</div></nav>
<main>${Object.keys(CONTROLS).map((id) => `<section class="wrap prob" id="${id}"></section>`).join("\n")}
<section class="wrap end"><h2>${u.endTitle}</h2><ul>${list(u.end)}</ul>${u.limits.map((p) => `<p>${p}</p>`).join("")}</section></main>
<noscript><p class="wrap">${u.noscript}</p></noscript>
<script>
${js}
</script></body></html>`;
writeFileSync("../telecommunications.html", html); console.log(`${(html.length / 1024).toFixed(0)} KB`);
