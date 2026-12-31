// Joins the parts into one HTML file that works offline. Run from this folder: npm run build
import { readFileSync as rd, writeFileSync } from "node:fs";
process.chdir(import.meta.dirname);
const strip = (s) => s.replace(/^import .*$/gm, "").replace(/^export /gm, "");
const names = (s) => [...s.matchAll(/^export (?:const|function) (\w+)/gm)].map((m) => m[1]).join(", ");
const kit = rd("kit/iso-kit.mjs", "utf8"), lathe = rd("kit/lathe.mjs", "utf8"), model = rd("src/model.mjs", "utf8");
const css = rd("kit/iso.css", "utf8").split(".iso-figure{")[0].split("@keyframes iso-flow")[0];
const wrap = (n, src, pre = "") => `const ${n} = (() => {\n${pre}${strip(src)}\nreturn { ${names(src)} };\n})();\n`;
const js = [wrap("K", kit), wrap("G", lathe, "const { cameraOf, iso, pathOf } = K;\n"), wrap("M", model), rd("src/content.js", "utf8"), rd("src/content-more.js", "utf8"), rd("src/scene.js", "utf8"), rd("src/scene-more.js", "utf8"), rd("src/app.js", "utf8")].join("\n");
const order = rd("src/app.js", "utf8").match(/const GROUPS = .*/)[0], ids = [...order.slice(order.indexOf("[[")).matchAll(/"(\w+)"/g)].map((m) => m[1]);
const html = `<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8"><title>EMI filter design</title>
<meta name="claude:search" content="Interactive electrical engineering lesson on EMI filter design. Twenty worked problems with isometric drawings of filter boards, sliders, live results, plots and quizzes. Covers line and load impedance, rectifiers, pulse spectra, capacitors, inductors, chokes, transformers, surge suppressors, L and pi filters, damping, stability, grounding and size.">
<meta name="viewport" content="width=device-width,initial-scale=1">
<style>@font-face{font-family:Geist;font-weight:100 900;font-display:swap;src:url(data:font/woff2;base64,${rd("fonts/geist-latin-wght-normal.woff2").toString("base64")}) format("woff2")}
${css}
${rd("src/style.css", "utf8")}</style></head><body>
<div class="wrap top"><h1>EMI filter design in twenty problems</h1><p>The problems come from <cite>EMI Filter Design</cite>, third edition, by Richard Lee Ozenbaugh and Timothy M. Pullen (CRC Press, 2012). Start from the book’s numbers, change one thing, and see which parts of the filter have to change with it.</p></div>
<nav class="wrap toc" aria-label="Contents"></nav>
<nav class="bar" aria-label="Problems"><div class="tabs"></div></nav>
<main>${ids.map((i) => `<section class="prob" id="${i}"><div class="wrap" id="${i}-in"></div></section>`).join("\n")}
<section class="wrap end"><h2>What to carry into a real design</h2><ul>
<li>Capacitance to ground is limited by leakage current, so the common-mode choke has to supply the rest.</li>
<li>Parts are chosen by impedance at the frequency that matters. Raise that frequency and they shrink.</li>
<li>Start from the loss you need. The loss gives the cutoff, and the cutoff gives L and C.</li>
<li>Every LC filter rings. Damp it, and keep its output impedance below the converter’s input resistance at the lowest input voltage.</li>
<li>Rate inductors for the peak current, not the RMS.</li>
<li>Keep leads and ground connections as short as you can. A few inches of wire can cost more loss than a whole stage adds.</li>
<li>When the loss is large, two small stages take less material than one big one.</li></ul>
<p>The models use ideal parts. Unless a problem says otherwise, capacitors stay capacitors at every frequency, cores never saturate and no noise leaks around the filter. Real ones are less kind, so simulate with measured parts and test early. In the drawings, capacitor volume follows capacitance and the number of turns follows the square root of inductance, within limits. Only the common-mode choke in “Will the winding fit through the core?” shows its true turn count. A dashed outline marks the size at the book’s values.</p>
<p>This lesson is for learning. Filters connect to supplies that can kill, and their capacitors stay charged after power is removed. Have a qualified person check any design before it is built or energised.</p></section></main>
<script>
${js.replace(/<\/script/g, "<\\/script")}
</script></body></html>`.replace(/ id="(\w+)-in"/g, "");
writeFileSync("../emi-filter-design.html", html); console.log((html.length / 1024).toFixed(0) + " KB");
