/* Builds ../circuit-analysis.html. Run it from this folder. */
import {readFileSync as r,writeFileSync as w,existsSync as x} from 'node:fs';import * as k from './kit/iso-kit.mjs';
const kitScript=()=>r('kit/iso-kit.mjs','utf8').replace(/^export /gm,'');
const f=JSON.parse(r('figs.json','utf8')),j=s=>s.replace(/<\/script/gi,'<\\/script');
const css=r('style.css','utf8');const body=r('body.html','utf8');
const eng=r('engine.js','utf8').replace(/if\(typeof module[^\n]*\n?/,'');
const kit=`const K=(()=>{${kitScript()}\nreturn{extrude,solidSvg,lineOnTop,iso,axisVector,translateAlong,segment,sideMatrix}})();`;
const js=[eng,r('i18n.js','utf8'),...['es','pt','tl'].filter(l=>x(`lang/${l}.js`)).map(l=>r(`lang/${l}.js`,'utf8')),...[1,2,3,4,5,6].map(i=>r(`data${i}.js`,'utf8')),kit,`const FIG1=${JSON.stringify(f.fig1)},FIG2=${JSON.stringify(f.fig2)},FIGM=${JSON.stringify(f.m)};`,r('ui.js','utf8'),r('app.js','utf8')].join('\n');
w('../circuit-analysis.html',body.replace('/*ISO*/',()=>k.ISO_CSS).replace('/*CSS*/',()=>css).replace('/*JS*/',()=>j(js)));console.log((r('../circuit-analysis.html').length/1024|0)+' KB');
