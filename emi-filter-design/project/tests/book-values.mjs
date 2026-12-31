// Checks every model against the numbers printed in the book, then the ends of every control.
import * as M from "../src/model.mjs";
let bad=0; const eq=(n,a,b,p=.01)=>{const ok=Math.abs(a-b)<=Math.abs(b)*p; if(!ok)bad++; console.log(ok?"ok  ":"FAIL",n,+a.toPrecision(5),"book",b)};
let r=M.leakage({V:115,F:60,tol:.05,C:1.15e-6,limit:.005}); eq("3.2 Cmax",r.Cmax,1.15e-6); eq("ground",r.ground,.005);
eq("open 120V 1uF",M.leakage({V:120,F:60,tol:0,C:1e-6,limit:.005,open:true}).ground,.045);
r=M.switcher({Vdc:60,ipk:1.2,F:60e3,ton:4e-6,ratio:10}); eq("6.5 C",r.C,.5305e-6);eq("6.5 L",r.L,1.326e-3);eq("6.4 I",r.Iavg,.57,.012);
r=M.choke({core:0,d:.0429,target:8}); eq("10.4",r.all,83.629);eq("fit 41 turns -> printed 6.502",r.Lmax,6.502);
r=M.choke({core:1,d:.0429,target:8}); eq("10.6",r.all,103.768);eq("10.7",r.Lmax,10.508);eq("turns",r.turns,45,0);eq("gap",r.gap,.295);
r=M.choke({core:1,d:.0429,target:8,real:1});eq("real hole fit",r.fit,33,0);eq("real L",r.Lmax,4.4);
r=M.choke({core:1,d:.0429,target:8,real:1,stack:2});eq("two cores need",r.need,32,0);eq("ok",+r.ok,1,0);
r=M.tvs({Vin:100,Vcl:160,Ipp:100,t1:10e-6,T2:1e-3,Vcap:200});eq("VBR",r.VBR,120);eq("ramp",r.Eramp,.08);eq("tail",r.Etail,22.176);eq("rating",r.rating,26.7);
{let s=0,N=2e5;for(let i=0;i<N;i++)s+=M.surge(1e-5+990e-6*20*i/N,1e-5,990e-6)*20/N;eq("K tail",s,1.4,.035)}
r=M.piFilter({f1:160e3,a1:12,f2:250e3,a2:25,margin:3,R:50});eq("K1",r.K1,3.6);eq("K2",r.K2,5.9);eq("f0",r.f0,42.4e3);eq("17.11",r.L,187.7e-6);eq("17.12",r.C,75e-9);eq("16.8dB plot",r.got1,16.756,.05);
// ABCD check of eq 17.10
{const K=4.2,R=50;const mul=(a,b)=>[a[0]*b[0]-a[1]*b[1],a[0]*b[1]+a[1]*b[0]],add=(a,b)=>[a[0]+b[0],a[1]+b[1]];let v=[1,0],i=[1/R,0];i=add(i,mul(v,[0,K/(2*R)]));v=add(v,mul(i,[0,K*R]));i=add(i,mul(v,[0,K/(2*R)]));v=add(v,mul(i,[R,0]));eq("pi vs ladder",M.db(Math.hypot(...v)/2),M.piLoss(K),1e-6)}
r=M.flyback({Vmin:18,P:100,eta:.9,F:150e3,limit:.002,margin:6,shape:"triangle"});eq("Rin",r.Rin,2.9);eq("Iav",r.Iav,6.17);eq("need",r.need,66);eq("loss",r.loss,72);eq("fc",r.fc,2.4e3);eq("C",r.C,22e-6,.05);eq("L",r.L,190e-6,.03);eq("dBuV of 2mA",r.dBuV,100);
eq("square",M.flyback({Vmin:18,P:100,eta:.9,F:150e3,limit:.002,margin:0,shape:"square"}).I1,7.85);
const D={L:190e-6,C:22e-6,r:.03,Rn:2.916};
r=M.damping({...D,n:4,Rd:3});eq("Q0",r.Q0,100,.03);eq("Cd",r.Cd,88e-6);
r=M.stages({loss:72,k:3,F:150e3,Z:3});eq("f1",r.f1,10.9e3);eq("f2",r.f2,32.7e3);eq("L1",r.L1,44e-6);eq("L2",r.L2,15e-6,.03);eq("C1",r.C1,4.8e-6,.02);eq("C2",r.C2,1.6e-6,.02);
for(const s of [[{L:r.L0,C:r.C0}],[{L:r.L1,C:r.C1},{L:r.L2,C:r.C2}],[{L:r.L2,C:r.C2},{L:r.L1,C:r.C1}]])


// chapters added later
r=M.supply({R:2,L:2/(2*Math.PI*1800),div:2.5});eq("cross",r.fx,1800);eq("4.5 C",r.C,110e-6);eq("720 Hz",r.fr,720);
r=M.rectifier({V:120,F:60,Rs:1,RL:22,C:1e-3});eq("5.3 start",r.A,.8,.05);eq("5.3 stop",r.B,2,.05);eq("Fig 5.3 peak",r.Ipk,25,.02);eq("peak angle",r.peakAt*180/Math.PI,71.6,.03);{const{wave,...x}=r;}
r=M.spectrum({I:1.2,a:4e-6,tr:4e-7,f:120e3});{const q=r.q;let s=0;const N=20000;for(let i=0;i<N;i++){const t=(i/N-.5)/q.f,x=Math.abs(t),y=x<(q.a-q.tr)/2?1:x>(q.a+q.tr)/2?0:((q.a+q.tr)/2-x)/q.tr;s+=q.I*y*Math.cos(2*Math.PI*q.f*3*t)*2/N}eq("Fourier n=3",M.harmonic(3,q),Math.abs(s),.002)}
r=M.foil({len:100,w:.5,t:.00023,ext:false,lead:0});eq("foil ohm",r.ESR,11.61);eq("foil H",r.ESL,45e-6,.02);
r=M.inductor({L:.8,AL:51,I:1,wire:23});eq("9.11",r.N,125);eq("9.12",r.area,203125);eq("22 AWG",M.inductor({L:.8,AL:51,I:1,wire:22}).area,253125);
r=M.strands({F:30e3,I:10,gauge:20,dens:500});eq("9.3 depth in",r.D/2.54,.015);eq("9.3 dia",r.dMax,.030);eq("strand",r.d,.032);
r=M.transformer({d1:6,f1:600,A:1.993,need:60,f:20e3,el:4});eq("11 gain",r.got-6,30.35);eq("short",r.short,24,.02);eq("fc",r.fc,10e3,.02);
r=M.cmTrade({R:50,F0:10e3,Cmax:.02e-6});eq("15 L",r.L,800e-6);eq("15 C",r.C,.32e-6);eq("m",r.m,8);eq("L use",r.Luse,6400e-6,.015);
r=M.doubleL({loss:60,F:80e3,R:50,fs:17e3,on:0,Rline:50});eq("16 K",r.K,6.8);eq("F0",r.f0,11.6e3,.015);eq("16.35",r.L,686e-6,.015);eq("16.36",r.C,.27e-6,.015);eq("16.37",r.Cs,.18e-6,.05);
eq("LL eq table K=6.8",M.db(M.LL_A(6.8)),60.2);
{const p={L:686e-6,C:.27e-6,R:50,Rs:50,Cs:.18e-6,on:0,Rline:50};eq("16.14 80.6k",M.llGain(80616,p),-60.702);for(const [Cs,db] of [[.18e-6,-2.886],[1e-6,-4.359]])eq("shunt "+Cs,M.llGain(17438,{...p,Cs,on:1}),db)}
r=M.butter({R:50,f0:6280/2/Math.PI,RS:50,RL:50,scaled:0});eq("18 L",r.L,11.25e-3);eq("18 C",r.C,2.25e-6);eq("Zf",r.Zf,70.7);eq("dB",r.kdB,-6.02);r=M.butter({R:50,f0:1000,RS:50,RL:50,scaled:1});eq("Q",r.Q,.7071);eq("f",r.f,1000);eq("3 dB",M.butterH(1000,r)-r.kdB,-3.01);
r=M.ground({L:1.8e-3,Cy:.022e-6,len:0,est:"book",f:1.5e6});eq("19.49",r.ideal,72,.02);eq("fcm",r.fc,24e3,.06);eq("loss",r.got,72,.02);
eq("19.46",M.db(1+1500/2.652),55);eq("19.45",50/(2*Math.PI*.003),2652);
r=M.volume({L:250e-6,Ip:5,n:6,core:"power",whole:false});eq("20.3",r.E,.0031);eq("20.4",r.Ap,.9792,.015);eq("20.5",r.cores,78.6,.02);eq("box",r.box,267,.04);eq("lb",r.kg*2.2046,1.55,.02);
// range ends
const R={leakage:{V:[24,277],F:[50,400],tol:[.01,.2],C:[1e-8,2e-6],limit:[1e-4,.01],open:[0,1]},switcher:{Vdc:[12,400],ipk:[.2,20],F:[2e4,5e5],ton:[5e-7,2e-5],ratio:[2,20]},choke:{stack:[1,2],real:[0,1],core:[0,1],d:[.02,.1],target:[.5,30]},tvs:{Vin:[12,400],Vcl:[20,800],Ipp:[5,500],t1:[1e-6,1e-4],T2:[2e-4,3e-3],Vcap:[50,1000]},piFilter:{f1:[1e5,2.4e5],a1:[0,60],f2:[2.5e5,1e6],a2:[0,60],margin:[1,12],R:[10,200]},flyback:{Vmin:[9,48],P:[5,300],eta:[.6,.98],F:[5e4,1e6],limit:[2e-5,2e-2],margin:[0,12],shape:["square","triangle"]},damping:{L:[190e-6,190e-6],C:[22e-6,22e-6],r:[.005,.3],n:[0,8],Rd:[.2,30],Rn:[1.5,30]},supply:{R:[.5,10],L:[2e-5,2e-3],div:[1,5]},rectifier:{V:[90,265],F:[50,400],Rs:[.2,5],RL:[10,200],C:[1e-4,5e-3]},spectrum:{I:[.1,20],a:[5e-7,2e-5],tr:[1e-8,2e-6],f:[2e4,1e6]},foil:{len:[10,300],w:[.25,3],t:[1e-4,1e-3],ext:[0,1],lead:[0,3]},inductor:{L:[.05,5],AL:[20,300],I:[.2,3],wire:[24,20]},strands:{F:[1e3,1e6],I:[1,30],gauge:[14,30],dens:[200,1000]},transformer:{d1:[0,20],f1:[100,2e3],A:[1.2,2.2],need:[20,100],f:[5e3,1e5],el:[2,4]},cmTrade:{R:[10,200],F0:[1e3,1e5],Cmax:[1e-9,1e-6]},doubleL:{loss:[30,90],F:[2e4,1e6],R:[5,200],fs:[5e3,1e5],on:[0,1],Rline:[1,100]},butter:{scaled:[0,1],R:[10,600],f0:[100,1e5],RS:[1,1000],RL:[1,5000]},ground:{L:[1e-4,1e-2],Cy:[1e-9,1e-7],len:[1,24],est:["book","wire"],f:[1e5,3e7]},volume:{L:[2e-5,2e-3],Ip:[1,30],n:[1,8],core:["power","tape"],whole:[0,1]},stages:{loss:[30,100],k:[1,6],F:[5e4,5e5],Z:[1,50]}};
for(const [f,ranges] of Object.entries(R)){const ks=Object.keys(ranges);let nb=0;for(let m=0;m<2**ks.length;m++){const a={};ks.forEach((k,i)=>a[k]=ranges[k][(m>>i)&1]);const o=M[f](a);for(const [k,v] of Object.entries(o))if(typeof v==="number"&&!Number.isFinite(v)&&!(f==="damping"&&a.n===0)){nb++;console.log("BAD",f,k,v,a);break}}if(nb)bad++;console.log("ends",f,nb?"FAIL":"ok")}
console.log(bad?bad+" FAILED":"all passed");process.exit(bad?1:0)
