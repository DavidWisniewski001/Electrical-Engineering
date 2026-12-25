import { readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { ISO_CSS } from "./kit/iso-kit.mjs";
import { addChapter } from "./src/lib.mjs"; import { STEPS } from "./src/steps.en.mjs";
import { STR } from "./src/strings.en.mjs"; import { PROBLEMS } from "./src/problems.mjs";
// Chapters 6 onwards keep everything in their own files: chN.mjs (models, boards, problems), chN.en.mjs (text), chN.ui.js (page wiring).
const NEW = [6, 8, 9, 10, 13, 14, 15, 16, 17], own = {}; for (const n of NEW) { const [m, t] = await Promise.all([import(`./src/ch${n}.mjs`), import(`./src/ch${n}.en.mjs`)]); own[n] = m; PROBLEMS.push(...m.PROBLEMS); addChapter(STR, STEPS, n, t.TEXT); }
const CH = [1, 2, 3, 4, 5, 7, 11, 12, ...NEW].sort((a, b) => a - b);
process.chdir(fileURLToPath(new URL(".", import.meta.url)));
const rd = (f) => readFileSync(f, "utf8"), strip = (f) => rd("src/" + f).replace(/^import .*$/gm, "").replace(/^export /gm, "");
const used = (css) => css.split("\n").filter((l) => !/iso-(plate|legend|key|swatch|figure|wire|dots circle\[data-pulse|pulse)/.test(l) || l.startsWith("@media")).join("\n").replace(/@media \(max-width:560px\)\{.*\}\}/, "");
const font = [400, 500, 600].map((w) => `@font-face{font-family:Barlow;font-weight:${w};font-display:swap;src:url(data:font/woff2;base64,${readFileSync(`fonts/barlow-latin-${w}-normal.woff2`).toString("base64")}) format("woff2")}`).join("\n");
// The kit's own names stay at module level; each lesson file is wrapped so names cannot clash.
const js = [rd("kit/iso-kit.mjs").replace(/^export /gm, "").replace(/(?:const|let) (PAGE_CSS|ISO_CSS) = `[^`]*`;?/g, "const $1 = \"\";"),
  `const { slaves, stair, walk, pushHeat, reset, ends, waves02, mains, block, shoot, bridge, waves03, peak, turnon, overlap, feed, waves05 } = (() => {${strip("ch2.mjs")}\n${strip("ch3.mjs")}\n${strip("ch5.mjs")}\nreturn { peak, turnon, overlap, feed, waves05, mains, block, shoot, bridge, waves03, slaves, stair, walk, pushHeat, reset, ends, waves02 }; })();`,
  `const { linear, buckLoss, buckChoke, outCap, boost, inverter, instant, flyback, flyStress, flyCap, mppCore, MPP, flyInstant, waves, at01, xcore, layers, layerJ, gapChoke, koolChoke, powder, swingChoke, hardOff, rcd, spike, lossless, clamped, soaV, lcFilter, loop2, loop3, condLoop, flyLoop, eaGain } = (() => {${strip("loop.mjs")}\n${strip("model.mjs")}\nreturn { linear, buckLoss, buckChoke, outCap, boost, inverter, instant, flyback, flyStress, flyCap, mppCore, MPP, flyInstant, waves, at01, xcore, layers, layerJ, gapChoke, koolChoke, powder, swingChoke, hardOff, rcd, spike, lossless, clamped, soaV, lcFilter, loop2, loop3, condLoop, flyLoop, eaGain }; })();`,
  `const { PROBLEMS, CHALLENGES, meets, initial } = (() => {${strip("problems.mjs")}\nreturn { PROBLEMS, CHALLENGES, meets, initial }; })();`,
  `const { sym, STR } = (() => {${strip("strings.en.mjs")}\nreturn { sym, STR }; })();`,
  `const { STEPS } = (() => {${strip("steps.en.mjs")}\nreturn { STEPS }; })();`,
  `const { boardKit } = (() => {${strip("board.mjs")}\nreturn { boardKit }; })();`,
  `const { trace, flat } = (() => {${strip("ch2.mjs")}\nreturn { trace, flat }; })(), libs = (() => {${strip("lib.mjs")}\nreturn { span, pack, load, mean, centre, box, bisect, addChapter }; })(), MODELS = {}, PLANS = {}, CHAPTERS = ${JSON.stringify(CH)};`,
  ...NEW.map((n) => `{ const { span, pack, load, mean, centre, box, bisect } = libs, own = (() => {${strip(`ch${n}.mjs`)}\nreturn { MODEL, PLAN, PROBLEMS, CHALLENGE }; })(), text = (() => {${strip(`ch${n}.en.mjs`)}\nreturn TEXT; })();
Object.assign(MODELS, own.MODEL); Object.assign(PLANS, own.PLAN); PROBLEMS.push(...own.PROBLEMS); Object.assign(CHALLENGES, own.CHALLENGE); libs.addChapter(STR, STEPS, ${n}, text); }`),
  `(() => {${rd("src/app.js").replace("/*CHAPTERS*/", () => NEW.map((n) => rd(`src/ch${n}.ui.js`)).join("\n"))}
})();`].join("\n");
const P = STR.problems;
const RID = { ...Object.fromEntries(NEW.map((n) => [n, "recap-" + n])), 1: "recap", 2: "recap-forward", 3: "recap-bridge", 5: "recap-current", 4: "recap-flyback", 7: "recap-magnetics", 11: "recap-snubbers", 12: "recap-loop" }, NEXT = Object.fromEntries(CH.slice(0, -1).map((c, i) => [c, CH[i + 1]]));
const recap = (c) => { const x = c === 1 ? "" : String(c), H = STR["recapHead" + x]; return `<section class="recap" id="${RID[c]}" data-c="${c}"><h2>${STR["recapTitle" + x]}</h2><p>${STR["recapIntro" + x]}</p>
<table><thead><tr>${H.map((h) => `<th scope="col">${h}</th>`).join("")}</tr></thead><tbody>${STR["recapRows" + x].map((r) => `<tr><th scope="row">${r[0]}</th>${r.slice(1).map((q, i) => `<td data-l="${H[i + 1]}">${q}</td>`).join("")}</tr>`).join("")}</tbody></table>
<ol>${PROBLEMS.filter((p) => (p.ch || 1) === c).map((p) => `<li>${P[p.id].recap}</li>`).join("")}</ol><h2 class="nx">${STR["nextTitle" + x]}</h2><p>${STR["nextText" + x]}</p>${NEXT[c] ? `<button type="button" class="try" data-goto="${NEXT[c]}">${STR.openNext[NEXT[c]]}</button>` : ""}</section>`; };
const html = `<!DOCTYPE html>
<html lang="${STR.lang}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${STR.title}</title>
<meta name="claude:search" content="Interactive lesson on switching power supplies for engineers: linear, buck, boost, polarity-inverting, push-pull, forward, half-bridge, full-bridge and flyback converters, plus transformer cores, foil windings, chokes, snubbers, feedback loop stability, resonant converters, power factor correction, lamp ballasts and small integrated regulators. Change sliders on an isometric circuit board and watch heat sinks, choke, capacitor, current paths and waveforms respond, with oscilloscope-style voltage and current waveforms at every component, a cycle scrubber, design challenges, a plot explorer, worked steps and quiz questions. Also called an SMPS or DC-DC converter tutorial.">
<!-- Figures drawn with the anatomy isometric kit (see its LICENSE). Barlow typeface: SIL Open Font License 1.1. -->
<style>${font}
${used(ISO_CSS)}
${rd("src/board.css")}
${rd("src/page.css")}</style></head>
<body class="iso" data-theme="light">
<header class="top"><div><h1>${STR.title}</h1><p class="lede">${STR.lede}</p><p class="source">${STR.source}</p></div><svg class="iso-svg hero" viewBox="0 50 760 380" aria-hidden="true"></svg><p class="safety">${STR.safety}</p></header>
<nav aria-label="${STR.navLabel}"><div class="chs" role="group" aria-label="${STR.chapLabel}">${CH.map((c) => `<button type="button" data-ch="${c}">${STR.chapters[c]}</button>`).join("")}</div><div>${PROBLEMS.map((p) => `<a href="#${p.id}" data-c="${p.ch || 1}">${P[p.id].nav}</a>`).join("")}${CH.map((c) => `<a href="#${RID[c]}" data-c="${c}">${STR.recapNav}</a>`).join("")}</div></nav>
<main>${CH.map((c) => PROBLEMS.filter((p) => (p.ch || 1) === c).map((p) => `<section class="prob" id="${p.id}" data-c="${c}"></section>`).join("\n") + recap(c)).join("\n")}</main>
<script type="module">${js.replace(/<\/(script)/gi, "<\\/$1")}</script></body></html>`;
writeFileSync("../switching-power-supplies.html", html); console.log((html.length / 1024).toFixed(0) + " KB");
