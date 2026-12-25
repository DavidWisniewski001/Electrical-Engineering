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
</style></body></html>
`;
writeFileSync(new URL("../maxwells-equations.html", here), html);
console.log(Math.round(html.length / 1024) + " KB");
