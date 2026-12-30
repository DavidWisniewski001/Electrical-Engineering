import { readFileSync, writeFileSync } from "node:fs";
import { svg, pins, labels, W, H } from "./scene.mjs";
import { matCss } from "./mats.mjs";
import { benchSvg, benchLabels, BW, BH } from "./bench.mjs";
import { shopSvg, cpins, SW, SH } from "./shop.mjs";
import { svg as svgA, pins as pinsA } from "./magA.mjs";
import { svg as svgB, pins as pinsB } from "./magB.mjs";
import { svg as svgC, pins as pinsC } from "./magC.mjs";
import { QW, QH } from "./magkit.mjs";
import { isoScript } from "./isoscript.mjs";
import { refA, refB, refC } from "./refs.mjs";
import { hvSvg, xpins, xlabels, XW, XH } from "./hvscene.mjs";
import { boardSvg, boardLabels, MW, MH } from "./swbd.mjs";
const isoCss = readFileSync("kit/iso.css", "utf8").split("\n").filter((l) => /^\.iso-(svg|fill|solid|shade|top|line|halo|dots)/.test(l) && !/data-flow|data-dott|data-dash/.test(l)).join("\n");
const names = (f) => [...readFileSync(f, "utf8").matchAll(/^\{ id: "(\w+)".*?name: "([^"]+)"/gm)].map((m) => [m[1], m[2]]);
const mkPins = (f, pins) => names(f).map(([id, n], i) => `<g class="pin" data-id="${id}" data-x="${pins[id][0]}" data-y="${pins[id][1]}" role="button" tabindex="0" aria-label="${n}"><circle r="20" class="hit"/><circle r="11.5" class="dot"/><text y="4.6">${i + 1}</text></g>`).join(""), pinSvg = mkPins("parts.js", pins), cpinSvg = mkPins("cparts.js", cpins);
const magView = (svg, pins, f, label) => `<svg class="iso-svg mg" viewBox="0 0 ${QW} ${QH}" role="group" aria-label="${label}">${svg}${mkPins(f, pins)}</svg>`;
const cloads = [["hvac", "Rooftop cooling"], ["light", "277 V lighting"], ["office", "Office outlets"], ["mcc", "Motors"], ["icp", "Process line"], ["ev", "Car fast charger"], ["caps", "Capacitors"]];
const partHtml = (p, mag) => `<nav id="${p}list" class="list" aria-label="Parts"></nav><section class="part in"><div><div class="head"><span id="${p}count"></span><div><button id="${p}prev">Previous</button><button id="${p}next">Next</button></div></div><h2 id="${p}name" aria-live="polite"></h2><p id="${p}sum" class="sum"></p><dl id="${p}nums" class="nums"></dl><ol id="${p}how" class="how"></ol><p id="${p}more"></p></div><div>${mag ? `<figure id="${p}fig" class="fig"><figcaption><span class="fg-n"></span><span class="fg-t"></span></figcaption><svg class="iso-svg mg" viewBox="0 0 560 430" role="img"></svg><div class="fg-b"><span class="fg-h"></span><span class="fg-r"></span></div></figure><div id="${p}ctl" class="ctl"></div><p class="soft">Copper color is current. Blue is magnetic field or flux. Red is loss.</p><div class="flat"><h3>The same thing as a diagram</h3>` : p ? "" : `<figure id="pic" class="ppic"></figure>`}<svg id="${p}mech" class="mech" viewBox="0 0 360 210" role="img" aria-label="Moving drawing of how this part works"></svg>${mag ? "</div>" : `<div id="${p}deep"></div>`}</div><div class="scs" id="${p}scs"><div class="sc"><h3 id="${p}vt"></h3><canvas id="${p}vc" role="img" aria-label="${mag ? "First graph for this part" : "Voltage waveform over two cycles"}"></canvas><div class="key" id="${p}vk"></div></div><div class="sc"><h3 id="${p}it"></h3><canvas id="${p}ic" role="img" aria-label="${mag ? "Second graph for this part" : "Current or power waveform over two cycles"}"></canvas><div class="key" id="${p}ik"></div></div>${mag ? "" : `<p class="soft">Two cycles, 33.3 ms, shown 300 times slower than real. Drag across a graph to move through time.</p>`}</div>${mag ? `<div id="${p}deep" class="deep"></div>` : ""}</section>`;
const labSvg = labels.map((l) => `<g class="lab" data-area="${l.id}" data-x="${l.x}" data-y="${l.y}"><text>${l.t}</text></g>`).join("");
const loads = [["lights", "Lights and TV"], ["kettle", "Kettle"], ["heater", "Space heater"], ["ac", "Air conditioner"], ["ev", "Car charger"]];
const page = `<!DOCTYPE html>
<html lang="en"><!-- Drawing styles from Anatomy, https://github.com/wheresryan22/anatomy
${readFileSync("kit/LICENSE", "utf8").trim()} --><head><meta charset="utf-8"><title>Power Engineering</title>
<meta name="claude:search" content="Interactive animated explainer of electric power, from generator to wall outlet, with clickable isometric scenes and live waveforms. Further pages cover substation equipment in pictures, HVAC and HVDC transmission lines with converter stations and break-even distance, transformer connections, a commercial building, a UL 891 main-tie-gen-tie-main switchboard, transformer and inductor design, and electrical machines: magnetic fields, cores, air gaps, skin effect, core loss, harmonics, and a test bench of transformers, motors and generators to run, with practice problems, quizzes and an exam. Also called a power grid diagram, electrical service diagram or magnetics course.">
<meta name="viewport" content="width=device-width,initial-scale=1">
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Overpass:wght@400;600;800&display=swap">
<style>
:root{color-scheme:dark;--bg:#132a33;--deep:#0f2028;--panel:#1b3843;--ink:#f3f0e6;--soft:#b4c5c8;--line:#35545f;--hot:#ff6f59;--sun:#ffd447}
*{box-sizing:border-box;min-width:0}
body{margin:0;background:var(--bg);color:var(--ink);font:16px/1.55 Overpass,system-ui,sans-serif;overflow-x:clip}
h1,h2,h3{line-height:1.1;margin:0;font-weight:800}p{margin:0}
button{font:inherit;color:inherit;background:var(--panel);border:1px solid var(--line);border-radius:8px;min-height:44px;padding:6px 14px;cursor:pointer}
button:hover{border-color:var(--soft)}button:disabled{opacity:.4;cursor:default}
:focus-visible{outline:3px solid var(--sun);outline-offset:2px}
button[aria-pressed=true]{background:var(--sun);color:#14262e;border-color:var(--sun)}
.in{max-width:1240px;margin:auto;padding:0 16px}.soft{color:var(--soft);font-size:14px}[hidden]{display:none!important}a.go{display:inline-block;margin-top:14px;color:var(--sun);font-weight:600;padding:8px 0}
#pages{background:var(--deep);border-bottom:1px solid var(--line)}#pages .in{display:flex;gap:2px;overflow-x:auto;scrollbar-width:none}#pages a{flex:none;color:var(--soft);text-decoration:none;padding:13px 5px;border-bottom:4px solid transparent}@media(max-width:640px){#pages .in{flex-wrap:wrap;gap:0}#pages a{flex:1 0 50%;padding:10px 4px;border-width:3px}}#pages a[aria-current]{color:var(--ink);font-weight:800;border-color:var(--hot)}
@media (prefers-reduced-motion:reduce){*,*::before,*::after{animation:none!important;transition:none!important}}
</style></head><body>
<style>
header.in{padding-block:20px 14px}header h1{font-size:clamp(28px,4.4vw,44px)}header p{color:var(--soft);margin-top:6px;max-width:68ch}
.stage{position:relative;height:clamp(330px,58vh,640px);background:#1d404b;overflow:hidden}
.scene,.scene svg{display:block;width:100%;height:100%}
.stage .tools{position:absolute;left:12px;bottom:12px;display:flex;gap:8px}.stage .tools button:not([aria-pressed=true]){background:#132a33}.stage .tools{flex-wrap:wrap;right:12px;pointer-events:none}.stage .tools>*{pointer-events:auto}.tb{display:flex;align-items:center;min-height:44px;padding:6px 14px;border-radius:8px;background:var(--sun);color:#14262e;font-weight:600;text-decoration:none}
.ppic{margin:0 0 14px}.ppic a,.pics a{display:block;color:inherit;text-decoration:none}.ppic a.go{display:inline-block;color:var(--sun)}.ppic svg,.pics svg{display:block;width:100%;height:auto;background:#fff;border-radius:10px}.ppic figcaption{color:var(--soft);font-size:14px;margin-top:6px}.pics{display:grid;gap:18px;margin-top:16px}.pics b{display:block;margin-top:8px}.pics span{color:var(--soft)}.pics a:hover b{text-decoration:underline}@media(min-width:760px){.pics{grid-template-columns:1fr 1fr}}@media(min-width:1000px){#pics{grid-template-columns:repeat(3,1fr)}#pics2{grid-template-columns:repeat(4,1fr)}}
${isoCss}
.iso-svg{overflow:hidden}.iso-line{stroke-width:.7px}.iso-halo{fill:#0b1a20;opacity:.55;filter:none}.sm{opacity:.3}
${matCss}
.floorline,.mull,.mull2,.clap,.shing,.kerb,.skirt,.doorl{fill:none;stroke:#14262e55;stroke-width:.7}.kerb{stroke:#c3cbc7;stroke-width:1.6}
.glass{fill:#86b7c7;stroke:#33515c;stroke-width:.7}.frame{fill:#f6efdc;stroke:#6e6450;stroke-width:.5}
.win{fill:#ffdf86;stroke:#6e6450;stroke-width:.5}.dead .win,.iso-svg:not(.on-lights) .win{fill:#40606e}
.gable{fill:#d7c5a2;stroke:#5c5344;stroke-width:.7}.roofA{fill:#76607c;stroke:#2f2536;stroke-width:.8}.shing{stroke:#2f253666}.fascia{fill:#f6efdc;stroke:#5c5344;stroke-width:.5}.fascia2{fill:#e3d8bd;stroke:#5c5344;stroke-width:.5}
.inwall{fill:#f2e6ca;stroke:#5c5344;stroke-width:.6}.on-lights .inwall{fill:#ffeebb}.dead .inwall,.iso-svg:not(.on-lights) .inwall{fill:#b3ac98}
.road{fill:#4d5c63}.dash{fill:#e9e4d2}.walk{fill:#b9bfb8}.door{fill:#7a5b46;stroke:#33271f;stroke-width:.5}.plate{fill:#f3e27d;stroke:#4d4622;stroke-width:.4}.scr{fill:#ffd447}
.bus{fill:none;stroke:#c5d2d5;stroke-width:4;stroke-linejoin:round}.rib,.vent,.strap{fill:none;stroke:#14262e88;stroke-width:.8}
.leg{fill:none;stroke:#d7e2e4;stroke-width:1.25;stroke-linejoin:round}.brace{fill:none;stroke:#aebfc4;stroke-width:.55}.post{stroke:#c3ced0;stroke-width:.9}.mesh{stroke:#c3ced0;stroke-width:.5}.nearfence{opacity:.6}
.strut,.clip{fill:none;stroke:#c9d4d6;stroke-width:1.8;stroke-linecap:round}.tube{fill:none;stroke:#f0dfa4;stroke-width:2.8;stroke-linecap:round}.tank2{stroke:none}
.open{display:none}.dead.oh .cA .open,.dead.ug .cC .open{display:inline}.dead.oh .cA .shut,.dead.ug .cC .shut{display:none}.iso-svg:not(.on-kettle) .fl.hid{display:none}
.rod{stroke:#eef4f4;stroke-width:1.6;fill:none;stroke-linecap:round}.blade0{stroke:#14262e;stroke-width:4.4;fill:none}.blade{stroke:#e39a5f;stroke-width:3;fill:none}.gndw{stroke:#e39a5f;stroke-width:1.1}.mast{fill:none;stroke:#9fb0b6;stroke-width:3.4;stroke-linecap:round;stroke-linejoin:round}.conduit{fill:none;stroke:#8d9aa0;stroke-width:1.5}.big{stroke-width:3.6}.guard{stroke:#ffd447;stroke-width:3.4;stroke-linecap:round}
.panelin{fill:#23343c}.brkr{fill:#0f1a1f;stroke:#7d8d94;stroke-width:.3}.outlet{fill:#fff;stroke:#4f4a3c;stroke-width:.5}.cord{stroke:#2a3a41;stroke-width:.9;fill:none}.cable{stroke:#14262e;stroke-width:1.6;fill:none}
.stat{fill:#8b9da4;stroke:#22363f;stroke-width:.6}.bore{fill:#14262e}.ca{fill:#ff6f59}.cb{fill:#ffd447}.cc{fill:#62c4ff}.bolt{fill:#22363f}.rn{fill:#ff6f59}.rs{fill:#62c4ff}.shaft{fill:#d7e2e4;stroke:#22363f;stroke-width:.5}
.mring{fill:#93a2a8;stroke:#22363f;stroke-width:.5}.mglass{fill:#e4eef0;stroke:#22363f;stroke-width:.4}.mlcd{fill:#5d7a58}.mbar{stroke:#22363f;stroke-width:.5}
.steam{fill:none;stroke:#fff;stroke-width:1;opacity:0}.on-kettle .steam{opacity:.9;animation:st 1.6s linear infinite}@keyframes st{from{opacity:.9;transform:none}to{opacity:0;transform:translateY(-8px)}}
.bar{stroke:#5b6a70;stroke-width:1.2}.on-heater .ld-heater .bar{stroke:#ff6f59;stroke-width:1.8}.evled{fill:#33444b}.on-ev .evled{fill:#6fe39b}.fanring{fill:#22363f}.fan{fill:#9fb0b6}
.on-lights .m-lamp{--anatomy-top:#fffbe6;--anatomy-shade-0:#ffe28a;--anatomy-shade-1:#ffe796;--anatomy-shade-2:#ffeca8;--anatomy-shade-3:#fff3c4}
.w,.shield,.comm,.trench{vector-effect:none!important;fill:none;stroke:#0f1c22;stroke-width:1.7;stroke-linecap:round;stroke-linejoin:round}.w.mv{stroke-width:1.4}.w.thin,.w.lv{stroke-width:1.1}.w.bur,.w.hid{stroke:none}.guyw{stroke:#dfe7e8;stroke-width:1}.shield{stroke:#8fa3aa;stroke-width:.7}.comm{stroke:#0b171c;stroke-width:2.2}.trench{stroke:#2c3f38;stroke-width:3.2;stroke-dasharray:5 3;stroke-linecap:butt;opacity:.6}
.fl{vector-effect:none!important;fill:none;stroke-width:2;stroke-linecap:round;stroke-dasharray:5 11;animation:fl 1.1s linear infinite}.fl.mv{stroke-width:1.7}.fl.thin,.fl.lv{stroke-width:1.5;stroke-dasharray:3 6}
@keyframes fl{to{stroke-dashoffset:-32}}.fl.thin,.fl.lv{animation-name:fl2}@keyframes fl2{to{stroke-dashoffset:-18}}
.fl.a,.fl.l1{stroke:#ff6f59}.fl.b{stroke:#ffd447;animation-delay:-.37s}.fl.c{stroke:#62c4ff;animation-delay:-.73s}.fl.n{stroke:#fff;animation-direction:reverse}.fl.l2{stroke:#c9a2ff}
.viadc .fl.acmid,.iso-svg:not(.viadc) .fl.dcv{display:none}.w.dcv{opacity:.85}.fl.dp{stroke:#f58bb8}.fl.dm{stroke:#6fe39b}.sea1{fill:#3d9cc2;opacity:.42}.sea2{fill:#2b7ea3;opacity:.45}.sea3{fill:#7cc9e4;opacity:.5;stroke:#bfe7f3;stroke-width:.6}.spin{animation:spin 5s linear infinite}@keyframes spin{to{transform:rotate(360deg)}}.still .spin{animation-play-state:paused}
.dead .fl.dn,.idle .fl.dn,.oh .fl.ugd,.ug .fl.ohd{display:none}.still .fl,.still .steam{animation-play-state:paused}
.pin{cursor:pointer;outline:none}.pin .hit{fill:transparent}.pin .dot{fill:#f3f0e6;stroke:#14262e;stroke-width:1.5}.pin text{font:800 13px Overpass,system-ui,sans-serif;text-anchor:middle;fill:#14262e}.pin:hover .dot{fill:var(--sun)}.pin.sel .dot{fill:var(--hot);r:15}.pin:focus-visible .dot{stroke:var(--sun);stroke-width:4}
.far .pin:not(.sel){display:none}.far .lab text{font-size:13px!important}.lab{cursor:pointer}.lab text{font:800 16px Overpass,system-ui,sans-serif;fill:#f3f0e6;text-anchor:middle;paint-order:stroke;stroke:#1d404b;stroke-width:5px;stroke-linejoin:round}
.list{display:flex;gap:8px;overflow-x:auto;padding:12px 16px;background:var(--deep);scrollbar-width:thin;position:relative}
.list button{flex:none;display:flex;gap:8px;align-items:center}.list i{font-style:normal;font-weight:800;color:var(--sun)}.list button[aria-current=true]{background:var(--hot);border-color:var(--hot);color:#14262e}.list button[aria-current=true] i{color:#14262e}
</style>
<nav id="pages" aria-label="Pages"><div class="in">${[["system", "To your outlet"], ["yard", "Substation"], ["hvdc", "AC or DC"], ["connections", "Transformer connections"], ["commercial", "Commercial"], ["switchboard", "UL 891 switchboard"], ["magnetics", "Magnetics"], ["design", "Magnetics design"], ["highfreq", "High frequency"], ["machines", "Electrical machines"]].map(([i, n]) => `<a href="#${i}">${n}</a>`).join("")}</div></nav>
<div id="v-system"><header class="in"><h1>Power Engineering</h1><p>Follow power from a spinning magnet to a kettle. Tap any numbered part to see how it works inside and what its voltage and current are doing.</p></header>
<div id="stage" class="stage"><div class="scene"><svg class="iso-svg oh" viewBox="0 0 ${W} ${H}" role="group" aria-label="Cutaway drawing of a power system: a power plant, a high-voltage transmission line, a substation, and a street with poles, transformers and a house">${svg}${labSvg}${pinSvg}</svg></div>
<div class="tools"><button id="whole">Whole system</button><button id="play">Pause</button><a class="tb" href="#yard">Substation in pictures</a><a class="tb" href="#hvdc">AC or DC lines</a></div></div>
<style>
.part{display:grid;gap:28px;padding-block:26px}.part h2{font-size:clamp(26px,3.4vw,36px)}.sum{font-size:18px;margin-top:8px}
.how{padding-left:1.2em;margin:14px 0 0}.how li{margin:7px 0}.how li::marker{color:var(--sun)}
.head{display:flex;justify-content:space-between;gap:12px;align-items:center;margin-bottom:12px;color:var(--soft)}.head div{display:flex;gap:8px}
.mech{display:block;width:100%;height:auto;background:var(--panel);border-radius:10px;padding:6px}
.mech text{fill:var(--ink);font:14px Overpass,system-ui,sans-serif}.mech .b{font-weight:800}.mech .s{font-size:13px;fill:var(--soft)}.mech .k{fill:#14262e;font-weight:800}
.nums{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:14px 20px;margin:16px 0 0}.nums dt{color:var(--soft);font-size:14px}.nums dd{margin:0;font-weight:800;font-size:19px;line-height:1.25}
.sc h3{font-size:18px}.sc canvas{display:block;width:100%;height:190px;background:var(--deep);border-radius:10px;margin:8px 0;touch-action:pan-y;cursor:ew-resize}.scs{display:grid;gap:20px 28px}.scs>p{grid-column:1/-1}
.key{display:flex;flex-wrap:wrap;gap:4px 16px;font-size:14px;color:var(--soft)}.key i{display:inline-block;width:18px;height:4px;border-radius:2px;margin-right:7px;vertical-align:middle}.key .rms{height:0;border-top:2px dashed #ffffff88}.key em{font-style:normal;flex-basis:100%}
@media(min-width:760px){.part{grid-template-columns:1.05fr 1fr}.scs{grid-column:1/-1;grid-template-columns:1fr 1fr}}
</style>
${partHtml("")}
<section class="in" style="padding-block:6px 36px"><h2 style="font-size:clamp(24px,3vw,32px)">The equipment in pictures</h2><p style="color:var(--soft);margin-top:6px;max-width:72ch">What the parts above look like outside. Tap a picture to explore it.</p><h3 style="font-size:22px;margin-top:18px">Substation</h3><div id="pics" class="pics"></div><h3 style="font-size:22px;margin-top:30px">Long-distance lines</h3><div id="pics2" class="pics"></div></section>
<style>
.try{background:#ffd447;color:#14262e;padding:30px 0}.try h2{font-size:clamp(24px,3vw,32px)}.try .g{display:grid;gap:26px;margin-top:18px}@media(min-width:860px){.try .g{grid-template-columns:1.2fr 1fr 1fr}}
.try h3{font-size:18px;margin-bottom:10px}.try .r{display:flex;flex-wrap:wrap;gap:8px}.try button{background:transparent;border:2px solid #14262e;color:#14262e;font-weight:600}.try button[aria-pressed=true],.try .hot{background:#14262e;color:#ffd447}.try p{margin-top:10px}.try :focus-visible{outline-color:#14262e}
#kv{width:100%;height:44px;accent-color:#14262e;margin:0}
.sum2{padding-block:34px}.sum2 h2{font-size:clamp(24px,3vw,32px)}.path{display:grid;gap:4px;margin-top:16px}
.path button{display:grid;grid-template-columns:130px 1fr 104px 130px;gap:14px;align-items:center;text-align:left;background:none;border:0;border-bottom:1px solid var(--line);border-radius:0;padding:10px 0}
.path .bar{height:22px;background:var(--deep);border-radius:4px;stroke:none}.path .bar i{display:block;height:100%;background:var(--hot);border-radius:4px;transition:width .4s}.path .big{font-weight:800;font-size:21px}.path .cur{text-align:right}.path small{display:block;color:var(--soft);font-size:13px;line-height:1.2}
@media(max-width:600px){.path button{grid-template-columns:1fr auto auto}.path .bar{grid-column:1/-1;grid-row:2;height:12px}.path .big{font-size:18px}}
footer{background:var(--deep);padding:26px 0 40px;color:var(--soft);font-size:15px}footer p{max-width:78ch;margin-bottom:10px}
</style>
<section class="try"><div class="in"><h2>Change something and watch the waves</h2><div class="g">
<div><h3>Switch things on in the house</h3><div class="r">${loads.map(([i, n]) => `<button id="ld-${i}" aria-pressed="false">${n}</button>`).join("")}</div><p id="use"></p></div>
<div><h3>Feed the house from</h3><div class="r"><button id="oh" aria-pressed="true">Overhead</button><button id="ug" aria-pressed="false">Underground</button><button id="fuse">Blow the fuse</button></div><p>The fuse protects one transformer. The rest of the street stays live.</p></div>
<div><h3><label for="kv">Transmission voltage: <span id="kvo"></span></label></h3><input id="kv" type="range" min="0" max="5" step="1" value="3"><p id="kvs"></p><h3 style="margin-top:18px">Send the 500 MW by</h3><div class="r"><button id="viaac">AC line</button><button id="viadc">DC link</button></div></div></div></div></section>
<section class="sum2 in"><h2>High voltage for distance, low voltage for safety</h2><p style="color:var(--soft);margin-top:6px">Voltage at each stage. Each step along the bar multiplies, because the range is too wide for an even scale.</p><div id="path" class="path"></div></section>
<footer><div class="in"><p>Drawn for
 a typical US 60 Hz system and not to scale. The plant, line resistance (0.036 Ω per km per phase), 100 km distance, 5 MW feeder and 25 kVA transformer are example values. Every current and loss is calculated from them; transformer losses and line voltage drop are left out.</p><p>Moving dashes show the direction energy travels. The current itself reverses 120 times a second.</p><p><strong style="color:var(--ink)">Never go near a downed line, open a pad-mount, or pull a meter.</strong> Call the utility.</p></div></footer></div>
${readFileSync("yard.html", "utf8")}
${readFileSync("hvdc.html", "utf8").replace("{{PX}}", () => partHtml("x-")).replace("{{HVDC}}", () => `<svg class="iso-svg lcc" viewBox="0 0 ${XW} ${XH}" role="group" aria-label="Cutaway drawing of an HVDC link: AC yard, filters, transformers, converter hall, DC line and a second station">${hvSvg}${xlabels.map(([t, a, p]) => `<g class="lab" data-area="${a}" data-x="${p[0]}" data-y="${p[1]}"><text>${t}</text></g>`).join("")}${mkPins("hvparts.js", xpins)}</svg>`)}
${(readFileSync("views.html", "utf8") + readFileSync("mviews.html", "utf8") + readFileSync("emviews.html", "utf8")).replace("{{EMCSS}}", () => readFileSync("em.css", "utf8")).replace("{{MAGCSS}}", () => readFileSync("mag.css", "utf8") + readFileSync("figcss.css", "utf8")).replace("{{SA}}", () => magView(svgA, pinsA, "mparts1.js", "Workbench with eleven magnetics experiments")).replace("{{SB}}", () => magView(svgB, pinsB, "mparts2.js", "Design bench with cores, converters and test gear")).replace("{{SC}}", () => magView(svgC, pinsC, "mparts3.js", "High-frequency laboratory bench with fifteen experiments")).replace("{{PA}}", () => partHtml("m-", 1)).replace("{{PB}}", () => partHtml("d-", 1)).replace("{{PC}}", () => partHtml("h-", 1)).replace("{{RA}}", () => refA).replace("{{RB}}", () => refB).replace("{{RC}}", () => refC).replace("{{BENCH}}", `<svg class="iso-svg" viewBox="0 0 ${BW} ${BH}" role="img" aria-label="Three transformers on a test bench, wired to overhead primary bars and low secondary bars">${benchSvg}${benchLabels}</svg>`).replace("{{SHOP}}", `<svg class="iso-svg" viewBox="0 0 ${SW} ${SH}" role="group" aria-label="Cutaway commercial building fed by a three-phase pad-mounted transformer">${shopSvg}${cpinSvg}</svg>`).replace("{{BOARD}}", `<svg class="iso-svg" viewBox="0 0 ${MW} ${MH}" role="group" aria-label="Seven-section UL 891 switchboard with two utility transformers, a generator and five loads">${boardSvg}${boardLabels}</svg>`).replace("{{CPART}}", partHtml("c-")).replace("{{CLOADS}}", cloads.map(([i, n]) => `<button id="cl-${i}" aria-pressed="false">${n}</button>`).join(""))}
<script>{
const PINS=${JSON.stringify(pins)}, XPINS=${JSON.stringify(xpins)}, XAREAS={ all: innerWidth < 900 ? [500, 290, 1000] : [500, 300, 610], yard: [200, 240, 420], hall: [320, 260, 440], dc: [440, 320, 330], line: [590, 330, 380], far: [800, 380, 420] }, CPINS=${JSON.stringify(cpins)}, MPINS=${JSON.stringify([pinsA, pinsB, pinsC])};
${readFileSync("model.js", "utf8")}
${readFileSync("conn.js", "utf8")}
${readFileSync("cmodel.js", "utf8")}
${readFileSync("swmodel.js", "utf8")}
${readFileSync("parts.js", "utf8")}
${readFileSync("cparts.js", "utf8")}
${isoScript()}
${["mag.js", "mlib.js", "mparts1.js", "mparts2.js", "mparts3.js", "hvmodel.js", "hvparts.js", "deeper.js", "mlive.js", "figkit.js", "figs1.js", "figs2.js", "figs3.js"].map((f) => readFileSync(f, "utf8")).join("\n")}
// the machines page keeps its own scope, so its short names cannot clash with the rest
const MACHINES = (() => { const K = ISO.k;
${["emodel.js", "ebench.js", "ecourse.js", "emlive.js"].map((f) => readFileSync(f, "utf8")).join("\n")} })();
/* the pictures David supplied, stored once each */
const YPICS = ${JSON.stringify(Object.fromEntries(["yard", "photo", "arc", "acdc", "convs", "links", "cable"].map((n) => [n, "data:image/webp;base64," + readFileSync(`img/${n}.webp`).toString("base64")])))};
${readFileSync("yard.js", "utf8").trim()}
${readFileSync("hvdc.js", "utf8").trim()}
${readFileSync("live.js", "utf8")}
}</script><aside id="book-sources" aria-labelledby="book-sources-title"><style>#book-sources{position:relative;clear:both;grid-column:1/-1;flex-basis:100%;box-sizing:border-box;width:100%;margin:0;padding:20px max(20px,calc(50% - 480px));background:#f4f3ef;color:#2b2b2b;font:14px/1.55 system-ui,sans-serif;text-align:left}#book-sources div,#book-sources ul{margin:0 0 8px;max-width:none;font:inherit;color:inherit}#book-sources ul{padding-left:20px;list-style:disc}#book-sources li{margin:0 0 4px;font:inherit;color:inherit}#book-sources i{font-family:inherit;font-size:inherit}#book-sources a{color:#0b57a4;text-decoration:underline;overflow-wrap:anywhere}@media print{#book-sources{background:none}}</style><div><b id="book-sources-title"></b><span></span></div><ul><li>W. G. Hurley &amp; W. H. Wölfle, <i>Transformers and Inductors for Power Electronics</i> (Wiley, 2013): <a href="https://www.wiley.com/en-us/Transformers+and+Inductors+for+Power+Electronics:+Theory,+Design+and+Applications-p-9781119950578" target="_blank" rel="noopener">Wiley</a></li><li>J. F. Gieras, <i>Electrical Machines: Fundamentals of Electromechanical Energy Conversion</i> (CRC Press): <a href="https://www.routledge.com/Electrical-Machines-Fundamentals-of-Electromechanical-Energy-Conversion/Gieras/p/book/9780367736941" target="_blank" rel="noopener">Routledge / CRC Press</a></li></ul></aside><script>(()=>{const T={"en":["Get the books."," This free lesson is an unofficial study aid. It isn’t affiliated with or endorsed by the authors or publishers, and it doesn’t replace the books. Please buy from the original publisher:"],"es":["Consigue los libros."," Esta lección gratuita es una ayuda de estudio no oficial. No está afiliada a los autores ni a las editoriales, ni cuenta con su respaldo, y no sustituye a los libros. Cómpralos a la editorial original:"],"pt":["Compre os livros."," Esta lição gratuita é um material de estudo não oficial. Não tem vínculo com os autores nem com as editoras, nem o apoio deles, e não substitui os livros. Compre da editora original:"],"tl":["Bilhin ang mga libro."," Hindi opisyal na gabay sa pag-aaral ang libreng araling ito. Wala itong kaugnayan sa mga may-akda o tagapaglathala, hindi nila ito inendorso, at hindi nito pinapalitan ang mga libro. Bumili sa orihinal na tagapaglathala:"]},b=document.querySelector("#book-sources"),r=document.documentElement,f=()=>{const l=r.lang.slice(0,3).split("-")[0],t=T[l==="fil"?"tl":l]||T.en;b.querySelector("b").textContent=t[0];b.querySelector("div span").textContent=t[1];b.querySelectorAll("li span").forEach(e=>{e.textContent=t[2]})};f();new MutationObserver(f).observe(r,{attributes:true,attributeFilter:["lang"]})})()</script></body></html>`;
const out = process.argv[2] || "index.html"; writeFileSync(out, page); console.log((page.length / 1024).toFixed(0) + " KB");
