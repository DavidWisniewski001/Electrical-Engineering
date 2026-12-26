// Builds ../maxwells-equations.html, one file that works offline. Run: node build.mjs
import { readFileSync, writeFileSync } from "node:fs";
const here = new URL("./", import.meta.url), read = (f) => readFileSync(new URL(f, here), "utf8"), b64 = (f) => readFileSync(new URL("fonts/" + f, here)).toString("base64");
// Each kit module becomes one object, so its names cannot clash with the lesson's.
const wrap = (name, file, cut) => {
  let t = read("kit/" + file); if (cut) t = t.slice(0, t.indexOf(cut));
  const names = [...t.matchAll(/^export (?:const|function) (\w+)/gm)].map((m) => m[1]);
  t = t.replaceAll("</script", "<\\/script").replace(/^import \{([^}]+)\} from "\.\/iso-kit\.mjs";/gm, "const {$1} = K;").replace(/^import \* as G from "\.\/lathe\.mjs";\n/gm, "").replace(/^export /gm, "");
  return `// Anatomy drawing kit: ${file}\nconst ${name} = (() => {\n${t}\nreturn { ${names.join(", ")} };\n})();\n`;
};
const iso = read("kit/iso.css"), kitCss = iso.slice(iso.indexOf(".iso-svg{"), iso.indexOf(".iso-figure{"));
const face = (family, file, weight, style = "normal") => `@font-face{font-family:"${family}";font-weight:${weight};font-style:${style};font-display:swap;src:url(data:font/woff2;base64,${b64(file)}) format("woff2")}`;
const fonts = [face("IBM Plex Sans", "ibm-plex-sans-latin-400-normal.woff2", 400), face("IBM Plex Sans", "ibm-plex-sans-latin-600-normal.woff2", "500 700"),
  face("STIX Two Text", "stix-two-text-latin-wght-normal.woff2", "400 700"), face("STIX Two Text", "stix-two-text-latin-wght-italic.woff2", "400 700", "italic"), face("STIX Two Math", "stix-two-math.woff2", 400)].join("\n");
const html = `<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Maxwell’s equations at the bench</title>
<meta name="claude:search" content="An interactive physics lesson on Maxwell's equations in English, Spanish, Portuguese and Tagalog. Twenty-six detailed isometric machines, each built from a textbook problem and grouped by chapter: vector fields, steady and changing fields, conductors, dielectric and magnetic materials, circuits and cables, energy, radiation, and relativity. Sliders change the settings, and a table shows how every reading responds. Includes worked solutions, graphs, tasks and a quiz.">
<style>
${read("style.css")}
/* Anatomy drawing kit */
${kitCss}</style></head><body>
${read("body.html")}
<script type="module">
${wrap("K", "iso-kit.mjs", "export const ISO_CSS")}
${wrap("G", "lathe.mjs")}
${wrap("T_KIT", "tube.mjs")}
${read("physics.js")}
${read("physics2.js")}
const DICT = {};
${["es", "pt", "tl"].map((l) => read(`lang/${l}.js`)).join("\n")}
${read("i18n.js")}
${read("rigs.js")}
${read("rigs2.js")}
${read("labs.js")}
${read("labs2.js")}
${read("app.js")}
</script>
<style>
${fonts}
</style><aside id="book-sources" aria-labelledby="book-sources-title"><style>#book-sources{position:relative;clear:both;grid-column:1/-1;flex-basis:100%;box-sizing:border-box;width:100%;margin:0;padding:20px max(20px,calc(50% - 480px));background:#f4f3ef;color:#2b2b2b;font:14px/1.55 system-ui,sans-serif;text-align:left}#book-sources div,#book-sources ul{margin:0 0 8px;max-width:none;font:inherit;color:inherit}#book-sources ul{padding-left:20px;list-style:disc}#book-sources li{margin:0 0 4px;font:inherit;color:inherit}#book-sources i{font-family:inherit;font-size:inherit}#book-sources a{color:#0b57a4;text-decoration:underline;overflow-wrap:anywhere}@media print{#book-sources{background:none}}</style><div><b id="book-sources-title"></b><span></span></div><ul><li>R. Fitzpatrick, <i>Maxwell’s Equations and the Principles of Electromagnetism</i> (Infinity Science Press, 2008, ISBN 978-1-934015-20-9): <a href="https://farside.ph.utexas.edu/Books/Maxwell/Maxwell.html" target="_blank" rel="noopener">farside.ph.utexas.edu</a>; <span></span></li></ul></aside><script>(()=>{const T={"en":["Get the book."," This free lesson is an unofficial study aid. It isn’t affiliated with or endorsed by the authors or publishers, and it doesn’t replace the book. Please buy from the original publisher:","no publisher sales page found"],"es":["Consigue el libro."," Esta lección gratuita es una ayuda de estudio no oficial. No está afiliada a los autores ni a las editoriales, ni cuenta con su respaldo, y no sustituye al libro. Cómpralo a la editorial original:","no se encontró una página de venta de la editorial"],"pt":["Compre o livro."," Esta lição gratuita é um material de estudo não oficial. Não tem vínculo com os autores nem com as editoras, nem o apoio deles, e não substitui o livro. Compre da editora original:","nenhuma página de venda da editora foi encontrada"],"tl":["Bilhin ang libro."," Hindi opisyal na gabay sa pag-aaral ang libreng araling ito. Wala itong kaugnayan sa mga may-akda o tagapaglathala, hindi nila ito inendorso, at hindi nito pinapalitan ang libro. Bumili sa orihinal na tagapaglathala:","walang nakitang pahina ng bentahan ng tagapaglathala"]},b=document.querySelector("#book-sources"),r=document.documentElement,f=()=>{const l=r.lang.slice(0,3).split("-")[0],t=T[l==="fil"?"tl":l]||T.en;b.querySelector("b").textContent=t[0];b.querySelector("div span").textContent=t[1];b.querySelectorAll("li span").forEach(e=>{e.textContent=t[2]})};f();new MutationObserver(f).observe(r,{attributes:true,attributeFilter:["lang"]})})()</script></body></html>
`;
writeFileSync(new URL("../maxwells-equations.html", here), html);
console.log(Math.round(html.length / 1024) + " KB");
