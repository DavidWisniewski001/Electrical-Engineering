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
<script type="module">${js}</script></body></html>`;
writeFileSync(new URL("../resonant-converters.html", import.meta.url), html); console.log(`${Math.round(html.length / 1024)} KB, ${langs.length} languages`);
