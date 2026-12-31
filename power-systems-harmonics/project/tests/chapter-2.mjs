import {readFileSync} from 'fs';
const M=new Function(readFileSync(new URL('../src/model.js',import.meta.url),'utf8')+';return M')();
let bad=0,n=0;const eq=(name,got,want,tol)=>{n++;const ok=Math.abs(got-want)<=tol;if(!ok)bad++;console.log(ok?'ok  ':'FAIL',name,'got',+got.toFixed(5),'book',want)};
const s=M.synth({w:120,n:13,a:1}),c=2*Math.sqrt(3)/Math.PI;
eq('Ex2.2 B1',s.b1,c,1e-9);eq('B3',s.b3,0,1e-9);eq('B5',s.b5,-c/5,1e-9);eq('B7',s.b7,-c/7,1e-9);eq('B11',s.B[5],c/11,1e-9);eq('B13',s.B[6],c/13,1e-9);
eq('Ex2.5 rms',s.rms,.816497,1e-6);eq('Ex2.5 THD',s.thd,31.08,.005);
{let r=0,N=36000;for(let i=0;i<N;i++)r+=M.blockAt(i*360/N,120,1)**2;eq('block wave rms numerically',Math.sqrt(r/N),.8165,1e-3)}
const D={i5:17.5,i7:11.1,i11:4.5,i13:2.4,hi:1,side:'pri'},d=M.drive(D);
eq('Ex2.7 THD',d.thd,21.437,.001);eq('Ex2.7 Irms/I1',d.irms,1.023,.0005);eq('Ex2.7 I.T',d.it,189.5,.05);
{const I=[26.7,7.8,5.4,3.4,1.8,1.7,.9,.8,.7,.6,.4,.4,.23,.38,.2,.2];eq('Ex2.6 THD as read',Math.hypot(...I),28.696,.002)}
const w={i1:100,p3:35,p5:20,conn:'wye'};{const o=M.wires(w);for(const conn of['wye','delta']){const u={...w,conn},p=M.wires(u);let a=0,b=0;for(let i=0;i<3600;i++){a+=M.wiresAt(i/10,0,u)**2;b+=M.wiresAt(i/10,3,u)**2}eq('added '+conn+' line rms vs time',Math.sqrt(a/3600),p.line,1e-6);eq('added '+conn+' neutral vs time',Math.sqrt(b/3600),p.n,1e-6)}console.log(o)}
const p=M.power({p:6.1,qv:26.5,v:227,ti:24,tv:1.1});console.log('P2.6 model',p);eq('P2.6 current read by meter',p.i,71,.5);
{const S=Math.sqrt(3)*.227*71;console.log('direct S',S,'D',Math.sqrt(S*S-6.1**2-26.5**2),'pfd',6.1/(S/Math.hypot(1,.24)/Math.hypot(1,.011)));for(const I of[70.5,71.5]){const S=Math.sqrt(3)*.227*I;console.log(I,Math.sqrt(S*S-6.1**2-26.5**2))}}
const r=M.rlc({mode:'ser',xl:.064,xc:1.6,qf:100,h:5});eq('Ex2.8 hr',r.hr,5,1e-9);eq('Xr',r.xr,.32,1e-9);eq('R',r.r,.0032,1e-9);eq('Z(hr)=R',r.z,.0032,1e-9);
const l={mode:'par',xl:.495,xc:60,qf:3,h:11},pr=M.rlc(l);eq('Ex2.9 hr',pr.hr,11.01,.005);eq('Xr',pr.xr,5.45,.005);eq('R',pr.r,16.35,.005);eq('|Z(hr)|',M.zAt(pr.hr,l),pr.r,1e-9);
[.5,1,2,3,4,5].forEach((Q,i)=>eq('T2.4 Q='+Q,M.rlc({...l,qf:Q}).r,[2.725,5.45,10.899,16.349,21.799,27.249][i],.001));
eq('P2.9',M.rlc({mode:'ser',xl:.05,xc:2.45,qf:1,h:1}).hr,7,1e-9);eq('P2.10',M.rlc({mode:'par',xl:.5,xc:288,qf:1,h:1}).hr,24,1e-9);
const t={20:[11,7.8,6.4,5.5,4.9],80:[14.9,10.5,8.6,7.5,6.7]};for(const k in t)t[k].forEach((v,i)=>eq(`T2.7 SCC${k} Qc${(i+1)*100}`,M.sub({scc:+k,qc:(i+1)*100,xt:6.5}).hr,v,.051));
eq('Ex2.10 hr',M.sub({scc:20,qc:200,xt:6.5}).hr,7.785,.001);eq('Ex2.12 hr',M.sub({scc:80,qc:500,xt:6.5}).hr,6.667,.001);
eq('Eq2.60 dV=1/h2',M.sub({scc:20,qc:200,xt:6.5}).dv,100/7.785**2,.001);
eq('Ex2.14',1/Math.sqrt(400/13800),5.874,.001);
const f=M.pfc({sl:50,pf1:.9,pf2:.95,scc:2000});eq('Ex2.13 Qc',f.qc,7,.01);eq('Ex2.13 hr',f.hr,8.45,.005);eq('SCC22',f.sccb,500,1e-6);
{const q=Math.tan(Math.acos(.85))-Math.tan(Math.acos(.95));console.log('P2.8 Qc',q,'hr',1/Math.sqrt(.07*q))}
/* range ends: no NaN; Infinity only where qc=0 */
const lim={synth:{w:[60,180],n:[1,13],a:[.5,1.2]},drive:{i5:[0,40],i7:[0,30],i11:[0,15],i13:[0,10],hi:[0,3],side:['pri','sec']},wires:{i1:[20,200],p3:[0,80],p5:[0,40],conn:['wye','delta']},power:{p:[2,20],qv:[0,40],v:[200,480],ti:[0,80],tv:[0,10]},rlc:{mode:['ser','par'],xl:[.02,1],xc:[.5,400],qf:[.5,100],h:[1,49]},sub:{scc:[10,200],qc:[0,500],xt:[4,10]},pfc:{sl:[20,60],pf1:[.75,.95],pf2:[.85,.99],scc:[500,5000]}};
let combos=0;for(const f in lim){const ks=Object.keys(lim[f]);for(let m=0;m<2**ks.length;m++){const a={};ks.forEach((k,i)=>a[k]=lim[f][k][m>>i&1]);const o=M[f](a);combos++;for(const k in o)for(const v of[o[k]].flat(2))if(typeof v==='number'&&(Number.isNaN(v)||(!Number.isFinite(v)&&!(a.qc===0||o.qc===0)))){bad++;console.log('BAD',f,a,k,v)}}}
console.log(n,'checks',combos,'range corners',bad,'failures');process.exit(bad?1:0);
