import {readFileSync,writeFileSync,readdirSync} from 'node:fs';
const KIT=process.env.KIT||'kit/';const s=f=>readFileSync('src/'+f,'utf8');
const kit=readFileSync(KIT+'iso-kit.mjs','utf8');const names=[...kit.matchAll(/^export (?:const|function) (\w+)/gm)].map(m=>m[1]);
const iso=/export const ISO_CSS = `([\s\S]*?)`;/.exec(kit)[1];
const K=`const K=(()=>{${kit.replace(/^export /gm,'')}\nreturn{${names.join(',')}}})();`;
const js=[K,s('math.js'),...readdirSync('src').filter(f=>/^ch_/.test(f)).sort().map(s),s('rigs.js'),s('play.js'),s('app.js').replace('// ---------- pages',()=>s('lab.js')+'\n// ---------- pages')].join('\n').replace(/<\/script/g,'<\\/script');
const F=(fam,w,f)=>`@font-face{font-family:"${fam}";font-weight:${w};font-display:swap;src:url(data:font/woff2;base64,${readFileSync('fonts/'+f+'.woff2').toString('base64')}) format('woff2')}`;const fonts=F('Barlow',400,'barlow-latin-400-normal')+F('Barlow',600,'barlow-latin-600-normal')+F('Barlow Condensed',600,'barlow-condensed-latin-600-normal');
const html=`<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Power electronics</title><meta name="description" content="An interactive power electronics lesson with 46 problems you can change, one bench for every chapter.">
<!-- Drawing kit: Anatomy, MIT License. See kit/LICENSE. Fonts: Barlow, SIL Open Font License. See fonts/OFL.txt. -->
<style>${fonts}${iso}${s('style.css')}</style></head><body><script>${js}</script></body></html>`;
writeFileSync('../power-electronics.html',html);console.log((html.length/1024).toFixed(0)+' KB');
