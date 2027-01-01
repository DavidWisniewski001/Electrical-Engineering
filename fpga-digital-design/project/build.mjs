// Puts everything into one HTML file: node build.mjs
import { readFileSync, writeFileSync } from "node:fs";
const read = (p) => readFileSync(new URL(p, import.meta.url), "utf8");
const strip = (s) => s.replace(/^import .*$/gm, "").replace(/^export /gm, "");
const names = (s) => [...s.matchAll(/^export (?:const|function) (\w+)/gm)].map((m) => m[1]).join(", ");
const wrap = (n, src, pre = "") => `const ${n} = (() => {\n${pre}${strip(src)}\nreturn { ${names(src)} };\n})();\n`;
const js = (wrap("K", read("kit/iso-kit.mjs")) + wrap("G", read("kit/lathe.mjs"), "const { cameraOf, iso, pathOf } = K;\n") + wrap("M", read("src/model.mjs")) + strip(read("src/config.mjs")) + read("src/strings.js") + read("src/figures.js") + read("src/app.js")).replace(/<\/script/gi, "<\\/script");
const css = read("kit/iso.css").split(".iso-figure{")[0].split("@keyframes iso-flow")[0] + read("src/style.css");
const html = `<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Digital design with FPGAs</title><style>${css}</style></head>
<body class="iso" data-theme="light"><div class="page"><aside class="side"><strong id="title"></strong><p id="intro"></p><nav id="nav"></nav><div id="pick"></div></aside><main><div id="app"></div><p id="book" class="foot"></p></main></div>
<noscript>This lesson needs JavaScript.</noscript><script>${js}</script></body></html>
`;
const out = new URL("../fpga-digital-design.html", import.meta.url);
writeFileSync(out, html); console.log("built", Math.round(html.length / 1024), "kB");
