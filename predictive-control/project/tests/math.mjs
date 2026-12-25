import { PROBLEMS, bookOf } from "../src/problems.mjs"; import { ptc, afe } from "../src/more.mjs";
let bad=0; const ok=(n,g,w,t)=>{const p=Math.abs(g-w)<=t;if(!p)bad++;console.log(p?'ok  ':'FAIL',n,+g.toFixed(3),'want',w,'±'+t)};
const S=(id,o={})=>{const p=PROBLEMS.find(q=>q.id===id);return p.solve({...bookOf(p),...o})},O=(id,o)=>S(id,o).out;
ok('p3 V2',O('p3').win,2,0);ok('p4 fs share',O('p4').ratio,.225,.025);ok('p4 25us',O('p4',{Ts:25}).ratio,.225,.025);
ok('p5 l0',O('p5').fsw,2767,277);ok('p5 l1',O('p5',{lam:1}).fsw,525,60);
for(const [L,w] of [[3,3.05],[5,1],[7,.7],[15,.5]])ok('13.9b L'+L,O('p7',{L}).err,w,.2);for(const [R,w] of [[5,1],[10,.72],[20,1.42]])ok('13.9a R'+R,O('p7',{R}).err,w,.2);
ok('p7 L3 corrected',O('p7',{L:3,Lm:3}).err,1.6,.1);ok('p7 L5 vs corrected',O('p7',{L:5}).err-O('p7',{L:5,Lm:5}).err,0,.06);
ok('p6 ignored/comp',O('p6').err/O('p6',{mode:2}).err,2,.35);
ok('npc ln .16 -> 200 Hz',O('npc',{ln:.16}).fsw,200,20);ok('npc ln .001 (book 720, looser)',O('npc').fsw,720,220);ok('npc err falls short of book .165',O('npc').err,.165,.06);ok('npc err .16 grows',O('npc',{ln:.16}).err/O('npc').err>2?1:0,1,0);
const f0=O('npc',{mid:1}),f1=O('npc',{mid:1,ldc:.1});console.log('npc float',f0,f1);
ok('afe amp at 1500 W (Fig 6.10b ~6.7 A)',O('afe').amp,6.67,.1);ok('afe amp 750 W (~3.3 A)',O('afe',{P:750}).amp,3.33,.1);ok('afe 1000 VAR amp',O('afe',{Q:1000}).amp,8.01,.1);
ok('ref lag hold',O('ref').lag,250,15);ok('ref gain by turning = 200 us',O('ref').lag-O('ref',{fut:2}).lag,200,10);ok('ref gain by curve',O('ref').lag-O('ref',{fut:1}).lag,200,10);
ok('ptc torque',O('ptc').Tm,10,.1);ok('ptc flux',O('ptc').Fm,.71,.005);ok('ptc 15Nm .71',O('ptc',{T:15}).iamp,15.8,.2);ok('ptc 15Nm .8',O('ptc',{T:15,F:.8}).iamp,14.2,.2);
{const w=ptc({Vdc:520,Ts:4e-5,F:.71,Tref:10,rpm:2860,k:1,imax:60,T:.05,t0:.02,warm:.03});const a=w.t.findIndex((t,i)=>t>.02&&w.Te[i]>9);ok('torque rise ms',(w.t[a]-.02)*1e3,1,.2)}
const sat=S('ptc',{imax:10,T:20});ok('limit held',sat.out.iamp,9.8,.3);console.log('miss/sat',sat.miss,sat.sat,sat.out.Tm);
const V={p1:{Sb:1,Vdc:600},p5:{lam:.3,L:19.7,Ts:41,R:5.8},afe:{P:-1000,Q:500,L:20},ptc:{T:15,F:.8},p7:{L:3,Lm:3},ref:{f:200,fut:2},npc:{ln:.13,L:63,Vdc:664},p6:{L:22,Ts:36,R:8.5}};
for(const id in V){const p=PROBLEMS.find(q=>q.id===id),v={...bookOf(p),...V[id]},r=p.solve(v);ok('goal '+id,p.goal(r,v)?1:0,1,0)}
// chapters 1, 2, 3, 7, 9 and 11
import * as Q from "../src/more2.mjs";
ok('1.1 formula',O('scr').avg,325/2/Math.PI*(Math.cos(Math.PI/4)-Math.cos(O('scr').beta*Math.PI/180)),.3);ok('1.2 V=D Vs',O('buck').V,28.8,1e-9);
{const s=Q.svm({mag:200,th:100,Vdc:520,T:200}),v=k=>[Math.cos((k-1)*Math.PI/3),Math.sin((k-1)*Math.PI/3)].map(x=>x*520*2/3);for(const i of [0,1])ok('2.2 vectors average to v*',(v(s.k)[i]*s.t1+v(s.k2)[i]*s.t2)/200,s.v[i],1e-9)}
ok('2.1 error reaches twice the limit',O('hyst').big/.5,2,.15);ok('2.1 half band, twice the switching',O('hyst',{band:.5}).fsw/O('hyst').fsw,2,.25);ok('2.1 at 50 us worse than prediction',O('hyst',{Ts:50}).err>O('p6',{mode:2}).err?1:0,1,0);
ok('2.4 table',O('dtc').ripT,.53,.03);ok('2.4 predictive',O('dtc',{how:1}).ripT,.12,.02);
ok('3.1 limit Rf Cf',O('euler').lim,10.5,1e-9);ok('3.1 blows up at 20 us',S('euler',{Ts:20}).blow?1:0,1,0);ok('3.1 stays at 10 us',S('euler').blow?1:0,0,0);
ok('3.2 one ahead',O('horizon').cost,.8,.02);ok('3.2 two ahead',O('horizon',{N:2}).cost,.54,.02);ok('3.2 no gain at lambda 0',O('horizon',{N:2,lam:0}).cost/O('horizon',{lam:0}).cost,1,.03);
{const w=S('xbar').w;ok('7.1 power in = power out',w.P,w.vo.reduce((s,x,i)=>s+x*w.io[i],0),1e-9)}{const w=S('vent').w;for(const j of [0,1,2]){ok('7.2 shares add to 1',w.m[0][j]+w.m[1][j]+w.m[2][j],1,1e-9);ok('7.2 average is the wanted one',w.out[j],w.vj[j],1e-9)}}ok('7.2 limit q = 0.5',Q.venturini({q:.5,thi:0,tho:180}).min,0,1e-9);
ok('7.3 A=0 distorted',O('matrix',{A:0}).thd>100?1:0,1,0);ok('7.3 THD floor (book about 5)',O('matrix').thd,11,1.5);ok('7.3 Q follows 900 VAR',O('matrix',{Q:900}).Qm,900,20);

ok('9.1 half the current, twice the time',O('pmsm',{imax:11.3}).tRev/O('pmsm').tRev,2,.25);ok('9.1',O('pmsm').tRev,36,1.5);ok('9.2',O('pspeed').tRev,31.3,.6);ok('9.2 weight of a few hundred keeps id small',O('pspeed',{li:300}).idr,1.4,.4);
ok('Fig 9.8 lower level 1465 rpm',3*O('encoder').lsb,1465,1);ok('Fig 9.8 upper level 1953 rpm',4*O('encoder').lsb,1953,1);
for(let k=0;k<4;k++){let hit=0;for(let l=-3;l<=2;l+=.05)hit+=S('tune',{kase:k,ll:l}).ok?1:0;ok('11.1 case '+k+' has an answer',hit>0?1:0,1,0)}
const V2={scr:{alpha:87},buck:{D:.25,C:400,L:300},hyst:{L:30},svm:{mag:299},foc:{isd:7.8,isq:7.8},dtc:{Ts:10,bT:1.2,bF:.04},euler:{Cf:40,Ts:20},horizon:{N:2},xbar:{a:2,b:0,c:1},vent:{q:.5,thi:0,tho:0},matrix:{Q:900},pmsm:{rpm:1500,imax:29,J:1.5},pspeed:{li:300},encoder:{ppr:16384,tau:.1},tune:{ll:-1.1}};
for(const id in V2){const p=PROBLEMS.find(q=>q.id===id),v={...bookOf(p),...V2[id]},r=p.solve(v);ok('goal '+id,p.goal(r,v)?1:0,1,0);if(!p.goal(r,v))console.log(r.out)}
for(const p of PROBLEMS){if(p.seat)continue;if(p.goal(p.solve(bookOf(p)),bookOf(p))){bad++;console.log('goal pre-met',p.id)}let n=0,seed=3;const rnd=()=>(seed=(seed*16807)%2147483647)/2147483647;for(let k=0;k<160;k++){const v={};for(const c of p.controls)v[c.id]=c.type==='seg'?Math.floor(rnd()*c.n):c.type?+(rnd()<.5):rnd()<.7?(rnd()<.5?c.min:c.max):c.min+rnd()*(c.max-c.min);const o=p.solve(v,1).out;for(const q in o)if(!Number.isFinite(o[q])){n++;console.log('NONFINITE',p.id,q,v);break}}bad+=n}
console.log(bad,'failures');
process.exit(bad ? 1 : 0);
