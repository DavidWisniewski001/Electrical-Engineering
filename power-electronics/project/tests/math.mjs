import {readFileSync,readdirSync} from 'node:fs';
const src='src/'; const files=['math.js',...readdirSync(src).filter(f=>/^ch_/.test(f)).sort()];
const stub=`const RIG={17:0,19:0},NET={},CAM={},P0=0,fitP=()=>0,Y1=0,Y2=0,PT={};`; // play.js needs names from the drawing code, not the drawings
const {PROBLEMS}=new Function(files.map(f=>readFileSync(src+f,'utf8')).join('\n')+stub+readFileSync(src+'play.js','utf8')+';return{PROBLEMS}')();
let bad=0,tn=0,ends=0;const V=process.argv.includes('-v');
for(const p of PROBLEMS){const b=Object.fromEntries(p.inputs.map(i=>[i.k,i.val]));
 for(const[inp,exp,tol=.012]of p.tests){const o=p.model({...b,...inp});for(const k in exp){tn++;const e=Math.abs(o[k]-exp[k])/(Math.abs(exp[k])||1);const ok=e<=tol;if(!ok)bad++;if(!ok||V)console.log(ok?'ok  ':'FAIL',p.id,k,o[k],'expected',exp[k])}}
 const combos=[b];for(const i of p.inputs){const c=i.type?i.opts.map((_,x)=>x):[i.min,i.max];for(const x of c)combos.push({...b,[i.k]:x})}
 for(let s=0;s<200;s++)combos.push(Object.fromEntries(p.inputs.map((i,j)=>{const r=((s*9301+j*49297+s*s*7)%233280)/233280;return[i.k,i.type?Math.floor(r*i.opts.length):[i.min,i.max,i.val][Math.floor(r*3)]]})));
 for(const v of combos){ends++;let o;try{o=p.model(v);const L=p.limit?p.limit(v,o):'';for(const q of p.outputs)if(!isFinite(o[q.k])&&!L){bad++;console.log('NONFINITE',p.id,q.k,o[q.k],JSON.stringify(v));break}
  if(o)for(const s of p.steps(v,o))if(!L&&/NaN|undefined|Infinity/.test(s.join())){bad++;console.log('STEP',p.id,s)}
  if(p.live){const l=p.live(v,o);if(!L&&/NaN|undefined/.test(JSON.stringify(l,(k,x)=>typeof x==='number'&&!isFinite(x)?'NaN':x))){bad++;console.log('LIVE',p.id,JSON.stringify(v))}}
  for(const pl of p.plots){const cs=pl.c(v,p.model);for(const c of cs)if(!L&&!c[1].some(q=>isFinite(q[1]))){bad++;console.log('PLOT',p.id,c[0])}}
 }catch(e){bad++;console.log('THROW',p.id,e.message,JSON.stringify(v));break}}}
// Goals: not already met at the start, and reachable with the page's own controls.
const steps=(i)=>i.type?i.opts.map((_,x)=>x):i.scale==='log'?Array.from({length:1001},(_,p)=>+(i.min*(i.max/i.min)**(p/1000)).toPrecision(3)).concat(i.val):Array.from({length:Math.round((i.max-i.min)/i.step)+1},(_,k)=>+(i.min+k*i.step).toFixed(9));
let goals=0;for(const p of PROBLEMS){const b=Object.fromEntries(p.inputs.map(i=>[i.k,i.val])),S=Object.fromEntries(p.inputs.map(i=>[i.k,steps(i)]));if(!p.live||!p.parts||!p.goals||!p.run){bad++;console.log('MISSING',p.id)}
 for(const k of Object.values(p.parts||{}).concat((p.run||[])[0]))if(!p.inputs.some(i=>i.k===k)){bad++;console.log('NO CONTROL',p.id,k)}
 for(const[t,ok]of p.goals||[]){goals++;if(ok(b,p.model(b))){bad++;console.log('ALREADY MET',p.id,t);continue}let hit=null;const ks=p.inputs.map(i=>i.k);
  for(const k of ks)for(const x of S[k])if(!hit){const v={...b,[k]:x};if(ok(v,p.model(v)))hit=v}
  if(!hit)for(let a=0;a<ks.length&&!hit;a++)for(let c=a+1;c<ks.length&&!hit;c++){const A=S[ks[a]],B=S[ks[c]],da=Math.max(1,A.length>>7),db=Math.max(1,B.length>>7);for(let i=0;i<A.length&&!hit;i+=da)for(let j=0;j<B.length;j+=db){const v={...b,[ks[a]]:A[i],[ks[c]]:B[j]};if(ok(v,p.model(v))){hit=v;break}}}
  let r=12345;const rnd=()=>(r=(r*1103515245+12345)%2147483648)/2147483648;for(let s=0;s<60000&&!hit;s++){const v={...b};for(const k of ks)if(rnd()<.6)v[k]=S[k][Math.floor(rnd()*S[k].length)];if(ok(v,p.model(v)))hit=v}
  if(!hit){bad++;console.log('UNREACHABLE',p.id,t)}else if(V)console.log('goal',p.id,t,JSON.stringify(Object.fromEntries(ks.filter(k=>hit[k]!==b[k]).map(k=>[k,hit[k]]))))}}
// Energy balance: power in must equal power out plus every listed loss.
const g=id=>PROBLEMS.find(p=>p.id===id),near=(id,a,b)=>{tn++;if(!(Math.abs(a-b)<=1e-6*Math.max(1,Math.abs(b)))){bad++;console.log('ENERGY',id,a,b)}};
for(let s=0;s<60;s++){const r=k=>((s*7919+k*104729)%1009)/1009,pick=id=>Object.fromEntries(g(id).inputs.map((i,j)=>[i.k,i.type?s%i.opts.length:i.min+(i.max-i.min)*r(j)]));let v,o;
 v=pick('3.1');o=g('3.1').model(v);if(o.V>0)near('3.1',o.Pin,o.Po+o.Pq+o.Pd+o.Pl);
 v=pick('4.1');o=g('4.1').model(v);near('4.1',24*o.IL,o.Po+o.Psw+o.Pc);
 v=pick('6.1');o=g('6.1').model(v);const d=1-v.D,V1=o.V/v.nt;near('6.1',o.Prr,(v.Vg*v.nt+o.V)*(v.Qr*1e5+75e-4*(o.IM-V1/v.RM)/v.nt));
 v=pick('14.1');o=g('14.1').model(v);if(o.V>0)near('14.1',v.Vg*o.I1,o.Po+o.Pq+o.Pd+o.Pl);
 v=pick('6.2');o=g('6.2').model(v);if(o.nt>0){const po=v.V*v.I;near('6.2',100*po/(po+o.Pr+o.Pq),o.eta)}}
console.log(goals,'goals reachable');console.log(PROBLEMS.length,'problems,',tn,'value checks,',ends,'range checks,',bad,'bad');process.exit(bad?1:0);
