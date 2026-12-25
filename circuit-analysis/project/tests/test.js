/* Solves every problem and compares it with its reference answer. Run from project/: node tests/test.js */
process.chdir(require('path').join(__dirname,'..'));
const fs=require('fs'),vm=require('vm');const E=require('../engine.js');
const ctx=vm.createContext({...E,Math,console,Float64Array,Array,Object,Number});
const files=['i18n.js',...['es','pt','tl'].map(l=>`lang/${l}.js`).filter(f=>fs.existsSync(f)),...(process.argv[2]?process.argv.slice(2):[1,2,3,4,5,6].map(i=>`data${i}.js`))];let src=files.map(f=>fs.readFileSync(f,'utf8')).join('\n')+'\n;CH';
const CH=vm.runInContext(src,ctx);{const all=CH.flatMap(c=>c.labs.map(l=>l.id)),dup=all.filter((q,i)=>all.indexOf(q)<i);if(dup.length)console.log('same number in both books:',dup.join(', '))}let n=0,bad=0,ids=[];
const F=(v,u)=>v&&v.re!==undefined?v.abs.toPrecision(4)+'∠'+v.deg.toFixed(1)+u:(+v).toPrecision(4)+u;
for(const c of CH)for(const L of c.labs){ids.push(L.id);const x=E.bookX(L);let s;try{s=E.run(L,x);if(!s){console.log('SINGULAR',L.id);bad++;continue}
 if(L.pre)L.pre(s);
 const chk=(lab,v,r)=>{n++;if(r===undefined){console.log('  noref',L.id,lab,F(v,''));return}let ok,msg;if(Array.isArray(r)){const d=Math.abs(((v.deg-r[1]+540)%360)-180);ok=Math.abs(v.abs-r[0])<=.012*r[0]&&d<1;msg=v.abs.toPrecision(5)+'∠'+v.deg.toFixed(2)}else{const q=v&&v.re!==undefined?v.abs:v;ok=Math.abs(q-r)<=Math.max(.006*Math.abs(r),1e-9);msg=q}
  if(!ok){bad++;console.log('MISMATCH',L.id,lab,msg,'ref',r)}};
 if(L.tr){for(const o of L.o){if(!o[3]){console.log('  noref',L.id,o[0],[.01,.3,1].map(q=>F(s.at(q*s.T,(r,t)=>o[2](r,t)),'')).join(' '));continue}let mx=0;for(let q=.004;q<=1;q+=.0415){mx=Math.max(mx,Math.abs(o[3](q*s.T,x)))}
   for(let q=.004;q<=1;q+=.0415){const t=q*s.T,v=s.at(t,(r,t)=>o[2](r,t)),r=o[3](t,x);if(r!==r)continue;n++;if(Math.abs(v-r)>.006*mx+1e-15){bad++;console.log('MISMATCH',L.id,o[0],'t',t,v,'ref',r);break}}}}
 else if(L.mf)for(const o of L.o)s.parts.forEach((p,k)=>chk(o[0]+k,o[2](p.s),o[3][k]));
 else for(const o of L.o)chk(o[0],o[2](s),o[3]);
 for(const k of L.k||[])chk(k[0],k[2](x),k[3]);
 if(!L.mf&&!L.tr){const t=L.h(s,F);if(/undefined|NaN/.test(t))console.log('HOW?',L.id,t)}else {const t=L.h(s,F);if(/undefined|NaN/.test(t))console.log('HOW?',L.id,t)}
 for(const p of L.pr||[]){const y={...x,...p[1]};const q=E.run(L,y);if(!q){console.log('preset singular',L.id,p[0]);bad++}}
 }catch(e){bad++;console.log('ERROR',L.id,e.message.slice(0,200))}}
console.log(ids.length,'labs',n,'checks',bad,'bad');
process.exit(bad?1:0);
