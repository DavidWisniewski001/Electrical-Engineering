// Puts the source files together into one offline page: ../digital-signal-processing.html
import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { ISO_CSS } from "./kit/iso-kit.mjs";

const here = dirname(fileURLToPath(import.meta.url)), read = (f) => readFileSync(join(here, f), "utf8");
const kit = read("kit/iso-kit.mjs").replace(/export const ISO_CSS = `[\s\S]*?`;/, "").replace(/const PAGE_CSS = `[\s\S]*?`;/, "").replace(/^export /gm, "");
const names = "solidSvg lineSvg dotsSvg cylinder slabOf iso depthOf ring corners insetPlan planOutline sideSeam haloOf topTicks lineOnTop radialTicks knurl extrude sideArc onTop pathOf segment circleRing boxCorners figureSvg fitProjection cameraOf";
const js = `const k = (() => {\n${kit}\nreturn { ${names.split(" ").join(", ")} };\n})();\n` + ["model", "machines", "strings", "app"].map((f) => read(`src/${f}.js`)).join("\n");
const font = readFileSync(join(here, "fonts/archivo-latin-wght-normal.woff2")).toString("base64");
const face = `@font-face{font-family:Archivo;font-weight:100 900;font-display:swap;src:url(data:font/woff2;base64,${font}) format("woff2")}`;
const html = read("src/page.html")
  .replace(/<link rel="stylesheet" href="https:\/\/fonts\.googleapis[^>]*>\n?/, "")
  .replace("/*ISO_CSS*/", () => face + "\n" + ISO_CSS.split("@keyframes")[0])
  .replace("/*APP*/", () => js.replace(/<\/(script)/gi, "<\\/$1"));
writeFileSync(join(here, "../digital-signal-processing.html"), html);
console.log("built", Math.round(html.length / 1024), "KB");
