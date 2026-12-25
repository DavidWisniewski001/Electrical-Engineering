// Makes the promo pictures and videos in ../../promo. Needs ffmpeg, Chrome, and playwright-core, @fontsource/barlow and
// @fontsource/stix-two-text installed in the folder named by TOOLS. Run: TOOLS=/path/to/folder node make.mjs pictures|reel|feed|frames
import {createRequire} from 'node:module';import {readFileSync,writeFileSync,mkdirSync,renameSync} from 'node:fs';import {spawn,execFileSync} from 'node:child_process';
import {tmpdir} from 'node:os';import {join} from 'node:path';import {fileURLToPath,pathToFileURL} from 'node:url';import {ISO_CSS} from '../kit/iso-kit.mjs';
const require=createRequire(join(process.env.TOOLS||process.cwd(),'x.js')),{chromium}=require('playwright-core');
const src=f=>readFileSync(new URL('../'+f,import.meta.url),'utf8'),OUT=fileURLToPath(new URL('../../promo/',import.meta.url)),LESSON=pathToFileURL(fileURLToPath(new URL('../../circuit-analysis.html',import.meta.url))).href;mkdirSync(OUT,{recursive:true});
const face=(pkg,fam,w,st='normal')=>`@font-face{font-family:"${fam}";font-weight:${w};font-style:${st};src:url(data:font/woff2;base64,${readFileSync(join(require.resolve(`@fontsource/${pkg}/package.json`),`../files/${pkg}-latin-${w}-${st}.woff2`)).toString('base64')})}`;
const FONTS=[400,500,600,700].map(w=>face('barlow','Barlow',w)).join('')+face('stix-two-text','STIX Two Text',400,'italic')+face('stix-two-text','STIX Two Text',400);
const kit=`const K=(()=>{${src('kit/iso-kit.mjs').replace(/^export /gm,'')}\nreturn{extrude,solidSvg,lineOnTop,iso,axisVector,translateAlong,segment,sideMatrix}})();`,f=JSON.parse(src('figs.json')),app=src('app.js');
/* the two machines, without the page around them; make.mjs owns their clock */
const machines=app.slice(app.indexOf('/* ---------- figure 1'),app.indexOf('/* ---------- pages'));
const js=[src('engine.js').replace(/if\(typeof module[^\n]*\n?/,''),src('i18n.js'),...[1,2,3,4,5,6].map(i=>src(`data${i}.js`)),kit,`const FIG1=${JSON.stringify(f.fig1)},FIG2=${JSON.stringify(f.fig2)},FIGM=${JSON.stringify(f.m)};`,src('ui.js'),machines,'let STEP=null;function onSeen(el,cb){STEP=cb;return()=>{}}'].join('\n');
const bodyCss=[...src('body.html').matchAll(/<style>([\s\S]*?)<\/style>/g)].map(m=>m[1].replace(/\/\*(ISO|CSS)\*\//g,'')).join('\n');
const size={reel:[1080,1920],feed:[1080,1350],pictures:[1080,1350]};
const page=(mode,shots=[])=>`<!DOCTYPE html><meta charset="utf-8"><style>${ISO_CSS}${src('style.css')}${bodyCss}${FONTS}
:root{color-scheme:light}*{box-sizing:border-box}html,body{margin:0;background:#0d5c70;color:#fff;font-family:Barlow,sans-serif}
#stage{position:relative;width:${size[mode][0]}px;height:${size[mode][1]}px;overflow:hidden}#stage>*{position:absolute;visibility:hidden}
#title{left:72px;right:56px;font-weight:600;font-size:96px;line-height:1.04;letter-spacing:-.015em;text-wrap:balance}#card{left:60px;width:960px;background:#fff;color:#12181b;border-radius:18px;overflow:hidden}#card svg{display:block;font-family:Barlow}#card .sc{padding:36px 24px}#card .sch{width:100%!important;max-width:none!important;min-width:0!important}.hot .sy{stroke:var(--v)!important}
.fig .card{background:none;overflow:visible}.fig .panel{display:none}.fig svg{overflow:visible}
#stat{left:72px;right:56px;display:flex;gap:64px}#stat small{display:block;font-size:36px;font-weight:500}#stat b{font-size:88px;font-weight:600;line-height:1.1;font-variant-numeric:tabular-nums;white-space:nowrap}
#end{inset:0;padding:0 72px;display:flex;flex-direction:column;justify-content:center}#end h1{margin:0;font-size:112px;font-weight:600;line-height:1.0;letter-spacing:-.015em}#end p{margin:34px 0 0;font-size:46px;line-height:1.3;font-weight:500}#end .l{display:flex;gap:14px;margin-top:56px}#end .l span{border:3px solid #fff;border-radius:9px;padding:12px 20px;font-size:37px;font-weight:600}#end .u{font-size:42px;font-weight:600;margin-top:60px;line-height:1.25}
#foot{left:72px;right:72px;font-size:42px;font-weight:500;line-height:1.25;text-wrap:balance}#langs4{left:60px;width:960px;display:grid;grid-template-columns:1fr 1fr;gap:20px}#langs4 img{width:100%;display:block;border-radius:14px;border:3px solid #fff}
.reel #title{top:270px}.reel .fig{left:10px;width:1060px;top:580px}.reel #card{top:560px}.reel #stat{top:1395px}.reel #end{padding-bottom:180px}
.feed #title{top:70px;font-size:88px}.feed #card{top:300px}.feed #foot{top:1130px}
.pic #title{top:70px}.pic .fig{left:10px;width:1060px;top:380px}.pic #card{top:330px}.pic #foot{top:1190px}.p2 #stat{top:1140px}.p3 #title{font-size:88px}.p3 #card{top:430px}.p4 #foot{top:1160px}.p5 #title{font-size:104px}.p5 #langs4{top:330px}
</style><body class="${mode}"><div id="stage"><div id="figA" class="fig"></div><div id="figB" class="fig"></div><div id="card"></div><div id="title"></div><div id="stat"></div><div id="foot"></div><div id="langs4">${shots.map(s=>`<img src="${s}">`).join('')}</div>
<div id="end"><h1>Circuit analysis,<br>live</h1><p>226 problems you can change and<br>solve. Free, and it works offline.</p><div class="l"><span>English</span><span>Español</span><span>Português</span><span>Tagalog</span></div><div class="u">github.com/DavidWisniewski001/<br>Electrical-Engineering</div></div></div>
<script>${js.replace(/<\/script/gi,'<\\/script')}
{const MODE="${mode}";
${readFileSync(new URL('film.js',import.meta.url),'utf8')}}</script>`;
const browser=await chromium.launch({executablePath:process.env.CHROME||'/usr/bin/google-chrome',args:['--no-sandbox','--force-color-profile=srgb']});
const fonts=p=>p.evaluate(()=>Promise.all([...document.fonts].map(x=>x.load().catch(()=>0))));
async function open(mode,shots){const p=await browser.newPage({viewport:{width:size[mode][0],height:size[mode][1]}}),file=join(tmpdir(),`circuits-${mode}.html`);p.on('pageerror',e=>{console.error(e);process.exit(1)});writeFileSync(file,page(mode,shots));await p.goto(pathToFileURL(file).href);await fonts(p);return p}
// The lesson itself, in each language, for the languages picture
async function lessonShots(){const out=[];for(const l of['en','es','pt','tl']){const p=await browser.newPage({viewport:{width:390,height:385},deviceScaleFactor:2.4});await p.route(/^https?:/,r=>r.abort());await p.goto(LESSON);await p.addStyleTag({content:FONTS});await fonts(p);await p.selectOption('#lang',l);await p.waitForTimeout(300);out.push('data:image/png;base64,'+(await p.screenshot()).toString('base64'));await p.close()}return out}
const NAMES=['slide-a-resistor','lost-neutral','coil-kicks-back','ghost-voltage','four-languages'],VIDEO={reel:'facebook-reel-circuits-you-can-move',feed:'facebook-video-ghost-voltage'};
const[job,...args]=process.argv.slice(2);
if(job==='pictures'){const p=await open('pictures',await lessonShots());for(let n=1;n<=5;n++){await p.evaluate(k=>picture(k),n);await p.screenshot({path:`${OUT}facebook-${n}-${NAMES[n-1]}.png`})}}
else if(job==='frames'){const[mode,...ts]=args,p=await open(mode);for(const t of ts){await p.evaluate(x=>seek(x),+t);await p.screenshot({path:join(tmpdir(),`frame-${mode}-${t}.png`)})}}
else{const p=await open(job),len=await p.evaluate(()=>LEN),file=OUT+VIDEO[job]+'.mp4',tmp=file.replace('.mp4','.part.mp4');
 const ff=spawn('ffmpeg',['-v','error','-y','-f','image2pipe','-c:v','mjpeg','-framerate','30','-i','-','-vf','scale=out_color_matrix=bt709:out_range=tv,format=yuv420p','-c:v','libx264','-crf','18','-preset','medium','-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709','-movflags','+faststart',tmp],{stdio:['pipe','inherit','inherit']}),done=new Promise(r=>ff.on('close',r));
 for(let i=0;i<Math.round(len*30);i++){await p.evaluate(t=>seek(t),i/30);if(!ff.stdin.write(await p.screenshot({type:'jpeg',quality:92})))await new Promise(r=>ff.stdin.once('drain',r))}
 ff.stdin.end();if(await done)process.exit(1);renameSync(tmp,file);
 execFileSync('ffmpeg',['-v','error','-y','-i',file,'-filter_complex',`fps=10,scale=${job==='reel'?320:400}:-1:flags=lanczos,split[a][b];[a]palettegen=max_colors=64[p];[b][p]paletteuse=dither=none`,OUT+VIDEO[job].replace('facebook-','preview-')+'.gif'])}
await browser.close();
