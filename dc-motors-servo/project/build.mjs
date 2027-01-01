// Joins the parts into one HTML file that works offline. Run from anywhere: node build.mjs
import { readFileSync, writeFileSync } from "node:fs";
const rd = (f) => readFileSync(new URL(f, import.meta.url), "utf8");
const strip = (s) => s.replace(/^import .*$/gm, "").replace(/^export /gm, "");
const names = (s) => [...s.matchAll(/^export (?:const|function) (\w+)/gm)].map((m) => m[1]).join(", ");
const wrap = (n, src, pre = "") => `const ${n} = (() => {\n${pre}${strip(src)}\nreturn { ${names(src)} };\n})();\n`;
const css = rd("kit/iso.css").split(".iso-figure{")[0].split("@keyframes iso-flow")[0];
const js = [`/* Drawing kit: MIT License, see project/kit/LICENSE */`, wrap("K", rd("kit/iso-kit.mjs")), wrap("G", rd("kit/lathe.mjs"), "const { cameraOf, iso, pathOf } = K;\n"), wrap("M", rd("src/model.mjs")), rd("src/strings.js"), rd("src/figures.js"), rd("src/app.js")].join("\n").replace(/<\/script/g, "<\\/script");
const html = `<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8"><title>DC motors and servo systems</title>
<meta name="viewport" content="width=device-width,initial-scale=1">
<style>${css}
${rd("src/style.css")}</style></head><body class="iso" data-theme="light">
<div id="app"></div><noscript>This lesson needs JavaScript. It runs offline and loads nothing from the network.</noscript>
<script>
${js}
</script></body></html>`;
writeFileSync(new URL("../dc-motors-servo.html", import.meta.url), html);
console.log(`dc-motors-servo.html, ${(html.length / 1024).toFixed(0)} KB`);
