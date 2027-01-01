// Joins the parts into one HTML file that works offline. Run: node build.mjs
import { readFileSync, writeFileSync } from "node:fs";
process.chdir(import.meta.dirname);
const rd = (p) => readFileSync(p, "utf8");
const strip = (s) => s.replace(/^import .*$/gm, "").replace(/^export /gm, "");
const names = (s) => [...s.matchAll(/^export (?:const|function) (\w+)/gm)].map((m) => m[1]).join(", ");
const wrap = (n, src) => `const ${n} = (() => {\n${strip(src)}\nreturn { ${names(src)} };\n})();\n`;
const css = rd("kit/iso.css").split(".iso-figure{")[0] + rd("src/style.css");
const js = [wrap("K", rd("kit/iso-kit.mjs")), wrap("M", rd("src/model.mjs")), rd("src/strings.js"), rd("src/figures.js"), rd("src/app.js")].join("\n");
const html = `<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Photonic signal processing in ten circuits</title>
<!-- Drawing kit: Anatomy by Ryan, MIT licence, see project/kit/LICENSE -->
<style>${css}</style></head><body><noscript>This lesson needs JavaScript.</noscript>
<script>
${js.replace(/<\/script/g, "<\\/script")}
</script></body></html>`;
writeFileSync("../photonic-signal-processing.html", html);
console.log(`photonic-signal-processing.html ${(html.length / 1024).toFixed(0)} KB`);
