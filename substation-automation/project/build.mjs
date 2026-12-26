// Builds ../substation-automation.html, one self-contained file.
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
const here = dirname(fileURLToPath(import.meta.url));
const read = (f) => readFileSync(join(here, f), 'utf8');
let kit = read('kit/iso-kit.mjs').replace(/^export /gm, '');
kit = kit.slice(0, kit.indexOf('const ISO_CSS')).replaceAll('</script>', '<\\/script>');
const iso = read('kit/iso.css').split('\n').filter((l) => !/^\.iso-(plate|legend|key|swatch|figure)/.test(l)).join('\n');
const font = readFileSync(join(here, 'fonts/hanken-grotesk-latin-wght-normal.woff2')).toString('base64');
const js = ['models', 'text', 'i18n', 'lang/es', 'lang/pt', 'lang/tl', 'config', 'parts', 'figures', 'app'].map((f) => `// ---- ${f}.js ----\n` + read(`src/${f}.js`).replace(/^if \(typeof module.*$/gm, '')).join('\n');
const html = `<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8"><title>Substation automation lesson</title>
<meta name="claude:search" content="Interactive course on substation automation systems: 19 chapters and 22 problems with isometric figures you control. Covers interlocking, synchrocheck, IEC 61850, GOOSE, SCL files, availability, DNP3 polling, factory tests and commissioning. Move a slider, watch the switchyard respond, then read the theory and check yourself.">
<meta name="viewport" content="width=device-width,initial-scale=1">
<style>
@font-face{font-family:"Hanken Grotesk";font-weight:100 900;font-display:swap;src:url(data:font/woff2;base64,${font}) format("woff2")}
${iso}
${read('src/style.css')}</style></head><body>
<div class="pick"><select id="pick"></select><span id="lang"></span></div>
<div class="shell"><nav aria-label="Chapters"></nav><main></main></div>
<script>
(() => {
'use strict';
// ---- isometric drawing kit ----
${kit}
${js}
window.lesson = { M, CFG, TXT: EN, ORDER, startOf, wrap, textFor, setLang, set: (k, v) => set(k, v, true) };
})();
</script><aside id="book-sources" aria-labelledby="book-sources-title"><style>#book-sources{position:relative;clear:both;grid-column:1/-1;flex-basis:100%;box-sizing:border-box;width:100%;margin:0;padding:20px max(20px,calc(50% - 480px));background:#f4f3ef;color:#2b2b2b;font:14px/1.55 system-ui,sans-serif;text-align:left}#book-sources div,#book-sources ul{margin:0 0 8px;max-width:none;font:inherit;color:inherit}#book-sources ul{padding-left:20px;list-style:disc}#book-sources li{margin:0 0 4px;font:inherit;color:inherit}#book-sources i{font-family:inherit;font-size:inherit}#book-sources a{color:#0b57a4;text-decoration:underline;overflow-wrap:anywhere}@media print{#book-sources{background:none}}</style><div><b id="book-sources-title"></b><span></span></div><ul><li>E. Padilla, <i>Substation Automation Systems: Design and Implementation</i> (Wiley, 2016): <a href="https://onlinelibrary.wiley.com/doi/book/10.1002/9781118987216" target="_blank" rel="noopener">Wiley</a></li></ul></aside><script>(()=>{const T={"en":["Get the book."," This free lesson is an unofficial study aid. It isn’t affiliated with or endorsed by the authors or publishers, and it doesn’t replace the book. Please buy from the original publisher:"],"es":["Consigue el libro."," Esta lección gratuita es una ayuda de estudio no oficial. No está afiliada a los autores ni a las editoriales, ni cuenta con su respaldo, y no sustituye al libro. Cómpralo a la editorial original:"],"pt":["Compre o livro."," Esta lição gratuita é um material de estudo não oficial. Não tem vínculo com os autores nem com as editoras, nem o apoio deles, e não substitui o livro. Compre da editora original:"],"tl":["Bilhin ang libro."," Hindi opisyal na gabay sa pag-aaral ang libreng araling ito. Wala itong kaugnayan sa mga may-akda o tagapaglathala, hindi nila ito inendorso, at hindi nito pinapalitan ang libro. Bumili sa orihinal na tagapaglathala:"]},b=document.querySelector("#book-sources"),r=document.documentElement,f=()=>{const l=r.lang.slice(0,3).split("-")[0],t=T[l==="fil"?"tl":l]||T.en;b.querySelector("b").textContent=t[0];b.querySelector("div span").textContent=t[1];b.querySelectorAll("li span").forEach(e=>{e.textContent=t[2]})};f();new MutationObserver(f).observe(r,{attributes:true,attributeFilter:["lang"]})})()</script></body></html>`;
writeFileSync(join(here, '../substation-automation.html'), html);
console.log(Math.round(html.length / 1024) + ' KB');
