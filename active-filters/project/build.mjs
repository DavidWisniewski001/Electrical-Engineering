// Packs src/, kit/ and fonts/ into one offline page: ../active-filters.html
import { readFileSync, writeFileSync } from "node:fs";
import { STR } from "./src/text.mjs";
const at = (f) => new URL(f, import.meta.url), read = (f) => readFileSync(at(f), "utf8"), T = STR.en;
const names = (s) => [...s.matchAll(/^export (?:async )?(?:function|const) (\w+)/gm)].map((m) => m[1]);
const plain = (s) => s.replace(/^import .*$/gm, "").replace(/^export /gm, "");
const wrap = (name, f, pre = "") => { const s = read(f); return `// ---- ${f}\nconst ${name} = (() => {${pre}\n${plain(s)}\nreturn { ${names(s).join(", ")} };\n})();\n`; };
const js = [
  wrap("k", "kit/iso-kit.mjs"), wrap("G", "kit/lathe.mjs", "const { cameraOf, iso, pathOf } = k;"),
  wrap("M", "src/model.mjs"), "const { TAU } = M;", wrap("F", "src/shapes.mjs"),
  ...["words", "text-ch3", "text", "bench", "gauge", "app"].map((f) => `// ---- src/${f}.mjs\n` + plain(read(`src/${f}.mjs`))),
].join("\n");
const font = (family, file, weight, range) => `@font-face{font-family:"${family}";font-weight:${weight};font-display:swap;src:url(data:font/woff2;base64,${readFileSync(at("fonts/" + file)).toString("base64")}) format("woff2")${range ? `;unicode-range:${range}` : ""}}`;
const fonts = [font("Inter Variable", "inter-latin-wght-normal.woff2", "100 900", "U+0000-00FF,U+2000-206F,U+2122,U+2212,U+2215"), font("Inter Variable", "inter-greek-wght-normal.woff2", "100 900", "U+0370-03FF"), font("Libre Caslon Text", "libre-caslon-text-latin-400-normal.woff2", 400)].join("\n");
const iso = read("kit/iso.css").replace(/\.iso-plate[\s\S]*?(?=@media \(prefers)/, "").replace(/\.iso-figure\{[^}]*\}/, "");
const fill = { "/*FONTS*/": fonts, "/*ISO*/": iso, "/*FIG*/": read("src/figures.css"), "/*JS*/": js.replace(/<\/script/g, "<\\/script"), "%TITLE%": T.title, "%INTRO%": T.intro, "%NEED%": T.need, "%UNITS%": T.units };
let html = read("src/page.html"); for (const [a, b] of Object.entries(fill)) html = html.replace(a, () => b);
writeFileSync(at("../active-filters.html"), html); console.log(`active-filters.html, ${Math.round(html.length / 1024)} KB`);
