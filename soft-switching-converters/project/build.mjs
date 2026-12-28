// Puts the source files together into one offline page: ../soft-switching-converters.html
import { readFileSync, writeFileSync } from "node:fs"; import { dirname, join } from "node:path"; import { fileURLToPath } from "node:url";
import { ISO_CSS } from "./kit/iso-kit.mjs";
const here = dirname(fileURLToPath(import.meta.url)), r = (f) => readFileSync(join(here, f), "utf8");
let kit = r("kit/iso-kit.mjs").replace(/^export /gm, ""); // the drawing kit, without its page builder
const cut = kit.indexOf("function plateHtml"), css = kit.indexOf("const ISO_CSS"); if (cut > 0 && (css < 0 || css > cut)) kit = kit.slice(0, cut);
const js = [kit, r("src/model.js"), r("src/strings.js"), ...["es", "pt", "tl"].map((l) => r(`lang/${l}.js`)), r("src/board.js"), r("src/app.js")].join("\n").replace(/<\/script/g, "<\\/script");
const font = readFileSync(join(here, "fonts/archivo-latin-wght-normal.woff2")).toString("base64");
const ui = new Function(r("src/strings.js") + ";return STR.en.ui")();
const html = `<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8"><title>${ui.title}</title>
<meta name="claude:search" content="Interactive power electronics lesson on soft-switching full-bridge converters, based on Xinbo Ruan's textbook, in English, Spanish, Portuguese and Tagalog. Eight worked problems on one isometric circuit board: ZVS, ZCS, phase shift control, auxiliary current source, blocking capacitor, clamping diodes, current transformer reset and the current-doubler rectifier. The reader moves sliders, steps through a switching cycle and answers questions.">
<meta name="viewport" content="width=device-width,initial-scale=1">
<style>
@font-face{font-family:Archivo;font-weight:100 900;font-display:swap;src:url(data:font/woff2;base64,${font}) format("woff2")}
${ISO_CSS}
${r("src/theme.css")}
${r("src/page.css")}</style></head><body>
<header><div><h1>${ui.title}</h1><p id="lede">${ui.lede}</p></div><label class="pick-lang"><span id="langname">${ui.lang}</span><select id="lang"></select></label></header>
<nav aria-label="${ui.nav}"></nav>
<main></main>
<footer></footer>
<script type="module">
${js}
</script></body></html>`;
writeFileSync(join(here, "../soft-switching-converters.html"), html); console.log("built", Math.round(html.length / 1024), "KB");
