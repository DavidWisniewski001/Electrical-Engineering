import {readFileSync as r,writeFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
const root=fileURLToPath(new URL('./',import.meta.url)),A=root+'kit/',D=root+'src/';
const strip=f=>r(A+f,'utf8').replace(/^import .*$/gm,'').replace(/^export /gm,'');
const lathe=strip('lathe.mjs');const names=[...r(A+'lathe.mjs','utf8').matchAll(/^export (?:const|function) (\w+)/gm)].map(m=>m[1]);
/* kit tokens as one light-dark set */
let css=r(A+'iso.css','utf8');const blk=k=>Object.fromEntries([...css.match(k)[1].matchAll(/(--anatomy-[\w-]+):([^;]+);/g)].map(m=>[m[1],m[2]]));
const dk=blk(/^\.iso\{([\s\S]*?)\n\}/),lt=blk(/\.iso\[data-theme="light"\]\{([\s\S]*?)\n\}/);
const tok=Object.entries(dk).map(([k,v])=>/^#[0-9a-f]{3,8}$/i.test(v)&&lt[k]?`${k}:light-dark(${lt[k]},${v})`:`${k}:${k==='--anatomy-halo-opacity'?'.4':v}`).filter(x=>!x.startsWith('--anatomy-lift')).join(';');
css=`.iso{${tok}}`+css.slice(css.indexOf('.iso-svg{')).replace(/\.iso-figure\{[\s\S]*?(?=@media \(prefers-reduced)/,'');
const kit=strip('iso-kit.mjs').replace(/(const|let) ISO_CSS = `[\s\S]*?`;/,'').replace(/const PAGE_CSS = `[\s\S]*?`;/,'');
const font=r(root+'fonts/geist-latin-wght-normal.woff2').toString('base64');
const js=[kit,`const G=(()=>{${lathe}\nreturn{${names.join(',')}}})();`,r(D+'model.js','utf8'),r(D+'model2.js','utf8'),'/* END MODELS */',r(D+'strings.js','utf8'),r(D+'strings2.js','utf8'),r(D+'figures.js','utf8'),r(D+'figures2.js','utf8'),r(D+'app.js','utf8')].join('\n').replace(/<\/(script)/gi,'<\\/$1');
const html=`<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Power systems harmonics</title>
<meta name="claude:search" content="Interactive course on power system harmonics, Chapters 2 to 10 of George J. Wakileh's Power Systems Harmonics. Twenty problems, each an isometric machine with sliders: rectifier, 12-pulse converter, capacitor bank, generator, transformer derating, tuned and damped filters, limits gauge, motor, long line and a full harmonic study. Covers THD, resonance, filters and IEEE 519.">
<style>@font-face{font-family:"Geist Variable";src:url(data:font/woff2;base64,${font}) format("woff2");font-weight:100 900;font-display:swap}
${css}
${r(D+'style.css','utf8')}</style></head><body><nav id="chaps" aria-label="Chapters"></nav><div id="top"></div><main id="probs"></main><footer id="recap"></footer><script>{${js}}</script></body></html>`;
writeFileSync(root+'../power-systems-harmonics.html',html);console.log((html.length/1024).toFixed(0)+' KB');
