// Joins the parts into one HTML file that works offline. Run from this folder: node build.mjs
import { readFileSync as rd, writeFileSync } from "node:fs";
process.chdir(import.meta.dirname);
const strip = (s) => s.replace(/^import .*$/gm, "").replace(/^export /gm, "");
const names = (s) => [...s.matchAll(/^export (?:const|function) (\w+)/gm)].map((m) => m[1]);
const extra = { "src/model.mjs": ["RHO_CU", "BSAT", "K2", "K3", "EPS0"] }; // later names on shared const lines
const wrap = (n, file) => { const s = rd(file, "utf8"); return `const ${n} = (() => {\n${strip(s)}\nreturn { ${[...names(s), ...(extra[file] ?? [])].join(", ")} };\n})();\n`; };
const css = rd("kit/iso.css", "utf8").split(".iso-figure{")[0].split("@keyframes iso-flow")[0];
const js = [wrap("K", "kit/iso-kit.mjs"), wrap("M", "src/model.mjs"), wrap("IN", "src/inputs.mjs") + "const I = IN.INPUTS;\n", ...["strings", "figures", "app"].map((f) => rd(`src/${f}.js`, "utf8"))].join("\n");
const html = `<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8"><title>Transformer design in ten problems</title>
<meta name="viewport" content="width=device-width,initial-scale=1">
<style>@font-face{font-family:Geist;font-weight:100 900;font-display:swap;src:url(data:font/woff2;base64,${rd("fonts/geist-latin-wght-normal.woff2").toString("base64")}) format("woff2")}
${css}
${rd("src/style.css", "utf8")}</style></head><body>
<header class="wrap top"><h1>Transformer design in ten problems</h1><p id="intro"></p><p id="source"></p></header>
<nav class="bar" aria-label="Problems"><div id="tabs"></div></nav>
<main></main>
<footer><div class="wrap"><p id="safety"></p></div></footer>
<script>
${js.replace(/<\/script/g, "<\\/script")}
</script></body></html>`;
writeFileSync("../transformer-engineering.html", html);
console.log((html.length / 1024).toFixed(0) + " KB");
