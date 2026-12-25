import {readFileSync,writeFileSync,readdirSync} from 'node:fs';
const KIT=process.env.KIT||'kit/';const s=f=>readFileSync('src/'+f,'utf8');
const kit=readFileSync(KIT+'iso-kit.mjs','utf8');const names=[...kit.matchAll(/^export (?:const|function) (\w+)/gm)].map(m=>m[1]);
const iso=/export const ISO_CSS = `([\s\S]*?)`;/.exec(kit)[1];
const K=`const K=(()=>{${kit.replace(/^export /gm,'')}\nreturn{${names.join(',')}}})();`;
const js=[K,s('math.js'),...readdirSync('src').filter(f=>/^ch_/.test(f)).sort().map(s),s('rigs.js'),s('play.js'),s('app.js').replace('// ---------- pages',()=>s('lab.js')+'\n// ---------- pages')].join('\n').replace(/<\/script/g,'<\\/script');
const html=`<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Power electronics</title><meta name="description" content="An interactive power electronics lesson with 46 problems you can change, one bench for every chapter.">
<!-- Drawing kit: Anatomy, MIT License. See kit/LICENSE. -->
<style>${iso}${s('style.css')}</style></head><body><script>${js}</script></body></html>`;
writeFileSync('../power-electronics.html',html);console.log((html.length/1024).toFixed(0)+' KB');
