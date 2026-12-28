import {readFileSync} from "node:fs";
const src=readFileSync(new URL("../src/model.js",import.meta.url),"utf8")+"\nreturn {ch1,ch2,ch3,ch3design,ch4,ch4design,ch5,ch5design,ch6,ch7,ch8,cbMax,cEff}";const M=new Function(src)();
let bad=0,n=0;const eq=(name,v,b,tol=.01)=>{n++;const ok=Math.abs(v-b)<=Math.abs(b)*tol;if(!ok)bad++;console.log(ok?"ok  ":"FAIL",name,+v.toPrecision(5),"book",b)};
let r=M.ch1({Vin:210.3,K:3,D:.793,Io:10,Lf:75e-6,fs:1e5}).out;eq("1 Vo",r.Vo,54);eq("3.49 D",r.Dneed,.793);
eq("3.48 Vsec",M.ch3design.Vsec(.85),65.41);eq("3.50 Lr uH",M.ch3design.Lr(3,210.3,.15,10,1e5)*1e6,23.66);eq("3.51 Lf",M.ch3design.Lf(373,3,1e5,2)*1e6,75.6);eq("3.52 Cf",M.ch3design.Cf(373,3,1e5,75e-6,.05)*1e6,25.2);
const c3=(V,I)=>M.ch3({Vin:V,Io:I,Lr:24e-6,fs:1e5});eq("Fig3.10 lag 373 (1/3 load)",c3(373,10).out.minLag,3.34,.02);eq("Fig3.10 lag 210",c3(210,10).out.minLag,2.17,.02);eq("lead 380 (~13%)",c3(380,10).out.minLead,1.21,.02);
let d=M.ch4design({La:1e-3,Ca:2.2e-9});eq("4.43 Lr mH",d.Lr*1e3,4.808);eq("4.42 Cr",d.Cr*1e9,1.475);eq("4.44 Ic",d.Ic,.055);
const c4=(V)=>M.ch4({net:true,Vin:V,Io:50,La:910e-6,Cr:1.5e-9,td:1.6e-6}).out;eq("Ia",c4(537).Ia,1.18);eq("ILa(t1)",c4(537).ILa,.684);eq("t01 430",c4(430).t01*1e6,1.504);eq("t01 618",c4(618).t01*1e6,1.555);eq("t12 430",c4(430).t12*1e6,.808);eq("t12 618",c4(618).t12*1e6,.279);eq("Dl2 430",c4(430).Dl,.048,.02);eq("Dl2 618",c4(618).Dl,.017,.02);eq("min load",c4(537).minLoad,.385);
eq("5.20 K",M.ch5design.K(429.6,.7),5.42);eq("5.21 Cb",M.ch5design.Cb(100,5.5,537,.71,40e-6)*1e6,2.4);eq("5.26 Cr",M.ch5design.Cr(100,5.5,537,.35e-6)*1e9,17.8);
const c5=(V)=>M.ch5({Vin:V,Io:100,Cb:2.2e-6,Llk:5e-6}).out;eq("Vcbp",c5(429.6).Vp,58.7);eq("Dsum",c5(429.6).sum,.82);eq("Deff",c5(429.6).need,.71);eq("5.27 Imin",c5(537).minLead,37);
let c7=M.ch7({ct:true,n:6,Vin:270,Cdr:300e-12,heavy:true}).out;eq("7.32 extra",c7.extra,2*6/77*270/3.75);console.log(c7,M.ch7({ct:false,n:6,Vin:270,Cdr:300e-12,heavy:true}).out,M.ch7({ct:true,n:6,Vin:270,Cdr:300e-12,heavy:false}).out);
eq("8.19 K",.8*200/108,1.48);const c8=(V,I,L=28e-6,Cb=1.5e-6)=>M.ch8({Vin:V,Io:I,Lf:L,Cb});eq("Fig8.4 ILfmax 200/10",c8(200,10).out.hi,10.74,.02);eq("Fig8.4 -min",-c8(200,10).out.lo,.74,.03);eq("Fig 8.4 IG 200",c8(200,10).out.IG,1.83,.02);
console.log("Lf max 200/250/300",[200,250,300].map(V=>c8(V,10).out.LfMax*1e6),"cbMax",[200,250,300].map(V=>M.cbMax(V)*1e6), "0.54uH", M.cbMax(200,.54e-6)*1e6);
{const o=c8(300,3).out;eq("DCM lo eq A12",o.lo,-300*o.D*1e-5/(8*1.5*28e-6));eq("DCM hi A13",o.hi,(900-324)*o.D*1e-5/(12*28e-6));}
console.log("ch6",M.ch6({Vin:270,Lr:4e-6,Cdr:2e-9,K:6.5,clamp:false}).out);
// sweeps: no NaN in any wave at any corner; continuity of duration
const grid=(o)=>Object.entries(o).reduce((a,[k,v])=>a.flatMap(x=>v.map(y=>({...x,[k]:y}))),[{}]);
const G={ch1:{Vin:[150,210,400],K:[2,3,6],D:[.1,.5,.95],Io:[.5,10],Lf:[2e-5,1.5e-4],fs:[1e5]},ch2:{A:[1,2,3],B:[1,2,3],zero:["hold","reset"],D:[.3,.6,.8]},ch3:{Vin:[210,300,373],Io:[.2,3,10,12],Lr:[2e-6,24e-6,80e-6],fs:[5e4,1e5,2e5]},ch4:{net:[true,false],Vin:[430,537,618],Io:[.5,50],La:[3e-4,910e-6,3e-3],Cr:[.5e-9,1.5e-9,5e-9],td:[.5e-6,1.6e-6,3e-6]},ch5:{Vin:[430,537,645],Io:[10,100],Cb:[.5e-6,2.2e-6,1e-5],Llk:[1e-6,5e-6,2e-5]},ch6:{Vin:[243,297],Lr:[1e-6,1e-5],Cdr:[.5e-9,5e-9],K:[4,10],clamp:[true,false]},ch7:{ct:[true,false],n:[1,6,16],Vin:[243,297],Cdr:[1e-10,1e-9],heavy:[true,false]},ch8:{Vin:[200,250,300],Io:[.5,5,10],Lf:[15e-6,28e-6,60e-6],Cb:[.5e-6,1.5e-6,6e-6]}};
for(const [c,g] of Object.entries(G)){let cnt=0,nan=0;for(const i of grid(g)){cnt++;const m=M[c](i);if(!(m.wave.dur>0)||m.wave.segs.some(s=>!(s.d>0))){nan++;console.log("dur",c,i);}for(let j=0;j<=200;j++){const v=m.wave.at(m.wave.dur*j/200);for(const[k,x]of Object.entries(v))if(typeof x=="number"&&!Number.isFinite(x)){nan++;console.log(c,k,i);j=999;break}}if(nan>3)break}console.log(c,"corners",cnt,"bad",nan);bad+=nan}
console.log(n,"checks,",bad,"bad");
if(bad)process.exit(1);
