// Builds ../resonant-converters.html, one file that works offline.
import { readFileSync, writeFileSync } from "node:fs";
import * as k from "./kit/iso-kit.mjs";
import { translate } from "./i18n.mjs";
import es from "./lang/es.js"; import pt from "./lang/pt.js"; import tl from "./lang/tl.js";
const r = (f) => readFileSync(new URL(f, import.meta.url), "utf8"), src = (f) => r("src/" + f);
const words = ["strings.js", "strings2.js", "strings3.js"].map(src), missing = [];
const pack = (code) => `() => {\n${code}\nreturn STR.en; }`;
const langs = [["en", words], ...Object.entries({ es, pt, tl }).map(([l, d]) => [l, words.map((w) => translate(w, d, l, missing))])];
if (missing.length) { console.error(`${missing.length} texts have no translation:\n${missing.join("\n")}`); process.exit(1); }
const app = src("app.js").replace("//@benches2", () => src("benches2.js"));
const js = `${r("kit/iso-kit.mjs").replace(/^export /gm, "")}
{
const boot = (LANG, KEEP) => {
const WORDS = { ${langs.map(([l, w]) => `${l}: ${pack(w.join("\n"))}`).join(",\n")} };
${["model.js", "model2.js", "parts.js", "figs.js", "more.js", "figs2.js"].map(src).join("\n")}
${app}
};
${src("start.js")}
}`.replace(/<\/script/gi, "<\\/script");
const html = `<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Resonant converter bench</title><meta name="claude:search" content="Interactive course on resonant power converters: 26 worked textbook problems covering rectifiers, inverters, DC-DC converters, quasiresonant switches and control. Each is an isometric circuit board with draggable parts, sliders, live readouts and plots, goals to solve and short questions. Also a resonant converter simulator, with a contents page and progress counts. In English, Spanish, Portuguese and Tagalog.">
<style>${k.ISO_CSS}${src("style.css")}</style></head>
<body class="iso" data-theme="light"><nav><a class="hm" href="#contents"></a><div class="cur-"></div><button type="button" id="motion"></button><select id="lang"></select></nav><main></main>
<script type="module">${js}</script><aside id="book-sources" aria-labelledby="book-sources-title"><style>#book-sources{position:relative;clear:both;grid-column:1/-1;flex-basis:100%;box-sizing:border-box;width:100%;margin:0;padding:20px max(20px,calc(50% - 480px));background:#f4f3ef;color:#2b2b2b;font:14px/1.55 system-ui,sans-serif;text-align:left}#book-sources div,#book-sources ul{margin:0 0 8px;max-width:none;font:inherit;color:inherit}#book-sources ul{padding-left:20px;list-style:disc}#book-sources li{margin:0 0 4px;font:inherit;color:inherit}#book-sources i{font-family:inherit;font-size:inherit}#book-sources a{color:#0b57a4;text-decoration:underline;overflow-wrap:anywhere}@media print{#book-sources{background:none}}</style><div><b id="book-sources-title"></b><span></span></div><ul><li>M. K. Kazimierczuk &amp; D. Czarkowski, <i>Resonant Power Converters</i> (2nd ed., Wiley, 2011): <a href="https://www.wiley.com/en-us/Resonant+Power+Converters,+2nd+Edition-p-9780470905388" target="_blank" rel="noopener">Wiley</a></li></ul></aside><script>(()=>{const T={"en":["Get the book."," This free lesson is an unofficial study aid. It isn’t affiliated with or endorsed by the authors or publishers, and it doesn’t replace the book. Please buy from the original publisher:"],"es":["Consigue el libro."," Esta lección gratuita es una ayuda de estudio no oficial. No está afiliada a los autores ni a las editoriales, ni cuenta con su respaldo, y no sustituye al libro. Cómpralo a la editorial original:"],"pt":["Compre o livro."," Esta lição gratuita é um material de estudo não oficial. Não tem vínculo com os autores nem com as editoras, nem o apoio deles, e não substitui o livro. Compre da editora original:"],"tl":["Bilhin ang libro."," Hindi opisyal na gabay sa pag-aaral ang libreng araling ito. Wala itong kaugnayan sa mga may-akda o tagapaglathala, hindi nila ito inendorso, at hindi nito pinapalitan ang libro. Bumili sa orihinal na tagapaglathala:"]},b=document.querySelector("#book-sources"),r=document.documentElement,f=()=>{const l=r.lang.slice(0,3).split("-")[0],t=T[l==="fil"?"tl":l]||T.en;b.querySelector("b").textContent=t[0];b.querySelector("div span").textContent=t[1];b.querySelectorAll("li span").forEach(e=>{e.textContent=t[2]})};f();new MutationObserver(f).observe(r,{attributes:true,attributeFilter:["lang"]})})()</script></body></html>`;
writeFileSync(new URL("../resonant-converters.html", import.meta.url), html); console.log(`${Math.round(html.length / 1024)} KB, ${langs.length} languages`);
