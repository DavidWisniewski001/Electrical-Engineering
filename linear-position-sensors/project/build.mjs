/* Builds ../linear-position-sensors.html, one file that works offline.  node build.mjs */
import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
const here = dirname(fileURLToPath(import.meta.url)), read = (f) => readFileSync(join(here, f), "utf8");

export function build(extra = "") {
  const kit = read("kit/iso-kit.mjs"), lathe = read("kit/lathe.mjs");
  const names = (s) => [...s.matchAll(/^export (?:const|function) (\w+)/gm)].map((m) => m[1]);
  const strip = (s) => s.replace(/^import .*$/gm, "").replace(/^export /gm, "");
  const css = kit.match(/export const ISO_CSS = `([\s\S]*?)`;/)[1];
  const kitBody = strip(kit.replace(/export const ISO_CSS = `[\s\S]*?`;/, 'const ISO_CSS = "";'));
  const uses = lathe.match(/^import \{([^}]*)\}.*$/m)[1].replace(/ as /g, ":");
  const js = `const k=(()=>{${kitBody}\nreturn {${names(kit).filter((n) => n !== "ISO_CSS")}}})();\nconst G=(()=>{const {${uses}}=k;\n${strip(lathe)}\nreturn {${names(lathe)}}})();\n` + ["engine.js", "models.js", "stations.js", "problems.js", "book.js", "waves.js", "demos.js", "lesson.js"].map(read).join("\n") + extra;
  const face = (family, file, weight) => `@font-face{font-family:"${family}";font-weight:${weight};font-display:swap;src:url(data:font/woff2;base64,${readFileSync(join(here, "fonts", file)).toString("base64")}) format("woff2")}`;
  const fonts = [400, 500, 600].map((w) => face("Barlow", `barlow-latin-${w}-normal.woff2`, w)).concat([600, 700].map((w) => face("Barlow Semi Condensed", `barlow-semi-condensed-latin-${w}-normal.woff2`, w))).join("\n");
  return read("lesson.html").replace("/*FONTS*/", () => fonts).replace("/*ISO*/", () => css).replace("/*JS*/", () => js.replace(/<\/script/g, "<\\/script"));
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const html = build(); writeFileSync(join(here, "../linear-position-sensors.html"), html); console.log(`linear-position-sensors.html, ${Math.round(html.length / 1024)} KB`);
}
