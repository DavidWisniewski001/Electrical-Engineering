import * as m from "../src/model.mjs"; import { PROBLEMS, CHALLENGES, meets, initial } from "../src/problems.mjs";
let bad=0; const near=(n,a,b,tol)=>{const ok=Math.abs(a-b)<=tol; if(!ok)bad++; console.log(ok?"ok  ":"FAIL",n,"model",+a.toPrecision(5),"book",b);};
const row=(Vo,b)=>{const r=m.linear({Vo,Io:10,T:15,Vr:0,head:2.5}); near(`p7 ${Vo}V Vdcmax`,r.Vhigh,b[0],.06);near(" Pin",r.Pin,b[1],1);near(" PQ1",r.Pq,b[2],1);near(" eff",r.eff*100,b[3],1);};
row(5,[10.1,101,51,50]);row(15,[23.7,237,87,63]);row(30,[44,440,140,68]);
near("p7 5V with 8V ripple eff (32-35%)",m.linear({Vo:5,Io:10,T:15,Vr:8,head:2.5}).eff*100,32,.5);
const L={Vdc:48,Vo:5,Io:5,f:50e3,Ts:.3e-6};
near("p19 conduction",m.buckLoss({...L,worst:false}).effDc*100,83.3,.05);near("p19 best",m.buckLoss({...L,worst:false}).eff*100,80.1,.06);near("p20 worst",m.buckLoss({...L,worst:true}).eff*100,67.2,.05);near("p20 linear",m.buckLoss({...L,worst:true}).effLinear*100,10.4,.05);
const K={Vdc:20,Vo:5,Io:5,f:25e3,L:150e-6},q=m.buckChoke(K);
near("p29 L uH",q.Lneed*1e6,150,.01);near("p29 dI",q.dI,1,1e-6);near("p29 Io(min)",q.Icrit,.5,1e-6);
const c=m.outCap({dI:1,C:1e-3,RC:50e-6,f:25e3});
near("p29 Ro",c.Ro,.05,1e-9);near("p29 Vrr mV",c.Vesr*1e3,50,1e-6);near("p29 half-cycle Vcr mV",c.Vcap*1e3,5,1e-6);console.log("true cap-only p-p mV",(Math.max(...c.pts.map(p=>p.vc))-Math.min(...c.pts.map(p=>p.vc)))*1e3,"total",c.total*1e3);
// time-domain checks of boost / inverter: mean diode current = Io, volt-seconds balance
for(const p of PROBLEMS.filter(p=>["choke","boost","invert"].includes(p.id))){const fn={choke:m.buckChoke,boost:m.boost,invert:m.inverter}[p.id];
 for(let i=0;i<3000;i++){const s={...(p.fixed||{})};for(const q of p.controls)s[q.key]=(i<16?((i>>p.controls.indexOf(q))&1?q.max:q.min):q.min+Math.random()*(q.max-q.min))*q.scale;
  const r=fn(s);for(const k in r)if(typeof r[k]==="number"&&!isFinite(r[k])){bad++;console.log("NaN",p.id,k,s);}
  const Tr=r.Tr??r.Tfall, avg=(p.id==="choke"?(r.Ipk+r.Imin)/2*(r.Ton+Tr)/r.T:(r.Ipk+r.Imin)/2*Tr/r.T);
  if(Math.abs(avg-s.Io)>1e-6*(1+s.Io)||r.Imin<-1e-9||r.Tdead<0){bad++;console.log("BAD",p.id,s,r,avg);break;}
  if(p.id!=="choke"&&Math.abs(r.Pstored+r.Pdirect-r.Po)>1e-6*r.Po){bad++;console.log("power",p.id,r);break;}}}
for(const [i,fn] of [[0,m.linear],[1,m.buckLoss],[3,m.outCap]])for(let n=0;n<16;n++){const p=PROBLEMS[i],s={...(p.fixed||{})};p.controls.forEach((q,j)=>s[q.key]=((n>>j)&1?q.max:q.min)*q.scale);for(const h of p.toggle?p.toggle.options:[0]){if(p.toggle)s[p.toggle.key]=h;const r=fn(s);for(const k in r)if(typeof r[k]==="number"&&!isFinite(r[k])){bad++;console.log("NaN",p.id,k)}}}
const bd=m.boostDesign({Vdc:5,Vo:12,Io:.5,f:50e3}),id=m.inverterDesign({Vdc:12,Vo:5,Io:1,f:50e3});console.log(bd,id);
const b=m.boost(initial(PROBLEMS[4])),v=m.inverter(initial(PROBLEMS[5]));console.log(b,v);
near("Eq1.16 boost Vo",5*Math.sqrt(.8*24*bd.Ton/(2*bd.L)),12,1e-9);near("Eq1.14 power",b.Pstored+b.Pdirect,6,1e-9);
const FN={linear:m.linear,loss:m.buckLoss,choke:m.buckChoke,cap:m.outCap,boost:m.boost,invert:m.inverter,stress:m.flyStress,dcm:m.flyback,fcap:m.flyCap,ccm:m.flyback,core:m.mppCore,xcore:m.xcore,layers:m.layers,gap:m.gapChoke,kool:m.koolChoke,powder:m.powder,swing:m.swingChoke,off:m.hardOff,rcd:m.rcd,spike:m.spike,lossless:m.lossless,clamp:m.clamped};
for(const p of PROBLEMS)CHALLENGES[p.id].forEach((g,n)=>{const S=(x)=>{const s=initial(p);for(const k in x){const c=p.controls.find(c=>c.key===k);if(c){const st=(x[k]-c.min)/c.step;if(x[k]<c.min||x[k]>c.max||Math.abs(st-Math.round(st))>1e-6){bad++;console.log("off-slider",p.id,n,k)}s[k]=x[k]*c.scale}else s[k]=x[k]}return s};
 const a=S({...g.keep,...(g.from||{})}),b=S({...g.keep,...g.sol});const ra=FN[p.id](a),rb=FN[p.id](b);if(g.need.every(q=>meets(a,ra,q))){bad++;console.log("already solved",p.id,n)}if(!g.need.every(q=>meets(b,rb,q))){bad++;console.log("solution fails",p.id,n,g.need.map(q=>[q[0],rb[q[0]]??b[q[0]]]))}});
// instant readings: volt-seconds of the choke and charge of the capacitors must balance over a cycle
for(const id of ["loss","choke","cap","boost","invert"]){const p=PROBLEMS.find(p=>p.id===id);for(let n=0;n<200;n++){const s=initial(p);if(n)for(const c of p.controls)s[c.key]=(c.min+Math.random()*(c.max-c.min))*c.scale;const r0=FN[id](s),r=id==="cap"?{...r0,Ton:s.D/s.f,Tr:(1-s.D)/s.f}:r0;let vs=0,qo=0,qi=0,N=20000;for(let i=0;i<N;i++){const x=m.instant(id,s,r,(i+.5)/N);vs+=(x.st==="on"?1:-1)*x.L[0]/N;qo+=x.Co[1]/N;qi+=x.Cin[1]/N}const Io=s.Io??5;if(Math.abs(vs)>.01||Math.abs(qo)>.004*(Io+1)||(id!=="loss"&&Math.abs(qi)>.01*(Io+3))){bad++;console.log("instant",id,vs,qo,qi,s);break}}}
const q1=m.flyStress({Vdc:60,n:10,Vo:5,spike:25,Vr:200});near("p133 Vms",q1.Vms,120,1e-9);near("p133 Ton",q1.TonMax*1e6,9.9,.03);near("p133 margin",q1.margin,50,1e-9);near("p133 Lp",q1.L*1e6,56.6,.4);near("p133 Ip",q1.Ipk,6.6,.06);
const fd=m.flyback({Vdc:38,Vo:5,Io:10,n:10,f:50e3,L:56.6e-6});near("Ip",fd.Ipk,6.6,.06);near("Ton",fd.Ton*1e6,9.9,.01);near("Tr",fd.Tr*1e6,6.1,.05);near("p133 Irms pri",fd.Irms,2.7,.05);near("p134 Irms sec",fd.Isrms,21,.3);near("p135 Is",fd.Is,66,.6);
const fc=m.flyCap({Vdc:38,Vo:5,Io:10,n:10,f:50e3,L:56.6e-6,C:2800e-6,RC:65e-6});near("p134 droop mV",fc.droop*1e3,50,.5);near("p135 ESR",fc.Ro,.023,.0003);near("p135 spike V",fc.spike,1.5,.05);console.log("ripple rms from waveform",fc.ripRms,"Eq 4.15",fc.ripBook,"numeric",Math.sqrt(fc.pts.reduce((a,b)=>a+b.i*b.i,0)/fc.pts.length));
const a1=m.flyback({Vdc:38,Vo:5,Io:10,n:9,f:50e3,L:52e-6}),b1=m.flyback({Vdc:38,Vo:5,Io:10,n:9,f:50e3,L:791e-6});
near("p153 DCM Ton",a1.Ton*1e6,9.49,.02);near("DCM Ip",a1.Ipk,6.9,.05);near("DCM Is",a1.Is,62,.5);near("DCM Tr",a1.Tr*1e6,6.5,.02);near("p154 CCM Ton",b1.Ton*1e6,11.87,.01);near("CCM mid pri",b1.mid,2.77,.01);near("CCM mid sec",b1.midS,24.59,.02);near("p154 Lp",b1.Lcont*1e6,791,2);console.log("true CCM peaks",b1.Ipk,b1.Is,"cont",a1.cont,b1.cont);
const us=m.flyStress({Vdc:375,n:21,Vo:5,spike:0,Vr:500});near("p148 Vms",us.Vms,500,2);
const co=m.mppCore({mu:14,N:90,Ip:7.33});near("p149 Nmax",co.Nmax,117,.1);near("p149 L uH at 90 turns",co.Lnow*1e6,139,3);const c2=m.mppCore({mu:26,N:66,Ip:480/66});near("p149 55932 L",c2.Lnow*1e6,125,1);
for(const id of ["stress","dcm","fcap","ccm"]){const p=PROBLEMS.find(p=>p.id===id);for(let n=0;n<400;n++){const s=initial(p);if(n)for(const c of p.controls)s[c.key]=(n<40?(Math.random()<.5?c.min:c.max):c.min+Math.random()*(c.max-c.min))*c.scale;const r=FN[id](s);for(const k in r)if(typeof r[k]==="number"&&!isFinite(r[k])){bad++;console.log("NaN",id,k,s)}let vs=0,qo=0,qi=0,N=4000;for(let i=0;i<N;i++){const x=m.flyInstant(id,s,r,(i+.5)/N);vs+=(x.st==="on"?1:-1)*x.L[0]/N;qo+=x.Co[1]/N;qi+=x.Cin[1]/N}const Io=r.Io??s.Io;if(Math.abs(vs)>.12*(s.Vdc/40)+.05||Math.abs(qo)>.01*(Io+1)||Math.abs(qi)>.05||r.Tdead<0||r.Imin<0){bad++;console.log("instant",id,vs,qo,qi,s);break}}}
// Chapter 7
const I=(id)=>FN[id](initial(PROBLEMS.find(p=>p.id===id))),X7=I("xcore");near("p314 E55 power W",X7.Po,8856,20);near("p314 loss W",X7.Pc,30.5,.1);const x2=m.xcore({core:"813E343",f:200e3,B:1600,Dc:500});near("p314 813E343 W",x2.Pc,1.15,.01);near("p319 rise C",x2.rise,57,1);near("p311 813E343 power",x2.Po,132.5,1);console.log("E55 rise by formula",X7.rise,"book reads 185");
for(const [k,v] of [["EC35",23.7],["EC41",19],["EC70",9.2]])near("Table 7.4 "+k,m.riseOf(m.CORES[k][3],1),v,.1);
near("p323 skin 100k",m.skin(1e5),8.97,.01);near("p335 FR p=2 ratio 4 (read off a curve)",m.dowell(4,2),13,1.1);near("p336 FR p=1",m.dowell(4,1),4,.05);
for(const [Xx,p] of [[4,2],[1,3],[2.5,6],[.4,4]]){let e=0;const n=4000;for(let q=1;q<=p;q++)for(let k=0;k<n;k++){const [a,b]=m.layerJ(Xx,q,(k+.5)/n);e+=(a*a+b*b)/n/p}near(`field solution = Dowell X=${Xx} p=${p}`,e,+m.dowell(Xx,p).toPrecision(6),.002*e);let nr=0,ni=0;for(let k=0;k<n;k++){const [a,b]=m.layerJ(Xx,p,(k+.5)/n);nr+=a/n;ni+=b/n}if(Math.abs(nr-1)>1e-3||Math.abs(ni)>1e-3){bad++;console.log("net current",nr,ni)}}
const g7=I("gap");near("p377 L uH",g7.L*1e6,87,1);near("p378 Bpk mT",g7.Bpk*1e3,250,8);near("p379 gap mm",g7.gap*1e3,2,.1);near("p382 AWG 14",g7.awg,14,0);near("p382 R mohm",g7.R*1e3,25.8,.1);near("p383 W",g7.P,2.6,.05);near("p383 rise",g7.rise,40,4);
near("p399 H at 200 turns",m.koolChoke({Io:10,N:200,f:25e3}).H,126,.5);near("p399 perm",m.perm26(126),.85,.001);const k7=I("kool"),kx=m.koolChoke({Io:10,N:222,f:25e3});console.log("Kool: 70 turns gives mH",k7.L*1e3,"222 turns",kx.L*1e3,"W",kx.P,"H",kx.H);
const p4=I("powder"),p8=m.powder({mix:8,N:69,Idc:10}),pk=m.powder({mix:60,N:66,Idc:10});near("p405 L mH",p4.L*1e3,.666,.01);near("p409 G",p4.G,524,1);near("p410 core W (printed 13.4 is 47.7 x 0.3 mis-multiplied)",p4.Pc,14.3,.05);near("p411 Cu",p4.Pw,2.5,.05);near("p412 core",p8.Pc,4.53,.1);near("p413 Cu",p8.Pw,4.4,.35);near("p413 rise",p8.rise,40,1.5);near("p415 core",pk.Pc,1.3,.05);near("p416 Cu",pk.Pw,3.7,.05);near("p416 rise",pk.rise,30,1);near("p415 perm at 55",m.perm60(55),.7,1e-6);
const sw=I("swing");near("p419 H",sw.H,100,.3);near("p419 L mH",sw.L*1e3,1.33,.03);near("p420 L at 20A",m.swingChoke({Io:20,N:98,f:25e3}).L*1e3,.65,.03);near("p420 L at 2A",m.swingChoke({Io:2,N:98,f:25e3}).L*1e3,2.5,.3);near("p420 AWG",sw.awg,13,0);near("p420 W",sw.P,8.5,.6);near("p421 Bac G",sw.Bac*1e4,43.8,1.2);console.log("swing dry",sw.dry,sw.dryFixed,"ratio",sw.ratio);
for(const id of ["xcore","layers","gap","kool","powder","swing"]){const p=PROBLEMS.find(p=>p.id===id);for(let n=0;n<600;n++){const s=initial(p);for(const c of p.controls)s[c.key]=(n<64?((n>>p.controls.indexOf(c))&1?c.max:c.min):c.min+Math.round(Math.random()*(c.max-c.min)/c.step)*c.step)*c.scale;if(p.toggle)s[p.toggle.key]=p.toggle.options[n%p.toggle.options.length];const r=FN[id](s);for(const k in r)if(typeof r[k]==="number"&&!isFinite(r[k])){bad++;console.log("NaN",id,k,s)}if(r.Ton&&(r.Tdead<0||r.Imin<-1e-9)){bad++;console.log("neg",id,s,r)}}}
// Chapter 11
{const o=I("off"),q=I("rcd"),z=I("spike");near("p548 Ip",o.Ip,3.45,.005);near("p548 turn-off loss",o.P,19,.1);near("p548 mean power in the edge",o.Ppk/2,635,1);near("p548 half again with a delay",m.hardOff({...initial(PROBLEMS.find(p=>p.id==="off")),hang:75e-9}).P/o.P,1.5,1e-6);
near("p551 C1 nF",q.Cdes*1e9,1.4,.01);near("p552 R1 W",q.Pr,9.5,.06);near("p552 Q1 W with C1 emptied",m.rcd({Vdc:184,tf:.3e-6,C:1.4e-9,R:200}).Pq,3.2,.03);near("p552 Q1 W, ideal edge",I("lossless").Pq,3.2,.03);console.log("Q1 at 714 ohm",q.Pq);
near("p557 Zo",z.Zo,103,.6);near("p557 peak, book formula",z.book,547,1);near("p557 peak, simulated",z.peak,547,14);near("0 V drive fails, as p557 says",Math.sign(m.spike({C:1.4e-9,L:15e-6,Ip:3.45,Vdc:184,bias:"none"}).margin),-1,0);near("-5 V drive holds",Math.sign(z.margin),1,0);near("Fig 11.5 limit at 1.73 A",m.soaV("rev",1.73),850,1);
const int=(a)=>{let e=0;for(let k=1;k<a.length;k++)e+=(a[k][1]+a[k-1][1])/2*(a[k][0]-a[k-1][0]);return e};
for(const p of PROBLEMS.filter(p=>p.ch===11))for(let n=0;n<500;n++){const s=initial(p);for(const c of p.controls)s[c.key]=(n<32?((n>>p.controls.indexOf(c))&1?c.max:c.min):c.min+Math.round(Math.random()*(c.max-c.min)/c.step)*c.step)*c.scale;if(p.toggle)s[p.toggle.key]=p.toggle.options[n%2];const r=FN[p.id](s);
for(const k in r)if(typeof r[k]==="number"&&!isFinite(r[k])){bad++;console.log("NaN",p.id,k,s)}
if(r.Pret&&r.Pret>.5*s.L*r.Ip**2*1e5*1.03){bad++;console.log("returns more than the leakage holds",s,r.Pret)}
const w=m.waves(p.id,s,r);for(const c of w.list)for(const k of ["v","i","p"])if(c[k])for(let j=0;j<c[k].length;j++)if(!isFinite(c[k][j][1])||(j&&c[k][j][0]<c[k][j-1][0]-1e-9)||c[k][j][0]>1+1e-9){bad++;console.log("wave",p.id,c.part,k,s);break}
const C=w.list.find(c=>c.part==="C1");if(C&&(p.id!=="lossless"||r.done)){const a=int(C.i),b=int(C.i.map(([x,y])=>[x,Math.abs(y)]));if(Math.abs(a)>((r.R??1e9)*s.C<1e-7?.17:.06)*b){bad++;console.log("C1 charge",p.id,a/b,JSON.stringify(s))}}
const Q=w.list.find(c=>c.part==="Q1"),P=r.Pq??r.P;if(Math.abs(int(Q.p)-P)>.04*P+.05){bad++;console.log("Q1 heat",p.id,int(Q.p),P,JSON.stringify(s))}}}
// waveform checks: choke volt-seconds, capacitor charge and Q1 power, integrated from the drawn traces
const area=(p)=>{let a=0;for(let j=1;j<p.length;j++)a+=(p[j][0]-p[j-1][0])*(p[j][1]+p[j-1][1])/2;return a};
for(const p of PROBLEMS){if(["core","layers","xcore"].includes(p.id)||p.ch===11)continue;for(let n=0;n<300;n++){const s=initial(p);if(n)for(const c of p.controls)s[c.key]=(n<60?(Math.random()<.5?c.min:c.max):c.min+Math.random()*(c.max-c.min))*c.scale;if(p.toggle&&n%2)s[p.toggle.key]=p.toggle.options[1];
 let r=FN[p.id](s);if(p.id==="cap")r={...r,Ton:s.D/s.f,Tr:(1-s.D)/s.f};const w=m.waves(p.id,s,r),fail=(t,...x)=>{bad++;console.log("wave",p.id,t,...x,s)};let stop=false;
 for(const q of w.list)for(const k of ["v","i","p","saw","gate"])if(q[k]){if(q[k][0][0]!==0||q[k].at(-1)[0]!==1||q[k].some((z,j)=>!isFinite(z[1])||(j&&z[0]<q[k][j-1][0]-1e-12))){fail("shape "+q.part+k,JSON.stringify(q[k]).slice(0,200));stop=true}}
 const g=(P,win)=>w.list.find(q=>q.part===P&&(!win||q.win===win));const Io=r.Io??s.Io??5;
 if(Math.abs(area(g("Co").i))>.01*(Io+1)){fail("Co charge",area(g("Co").i));stop=true}
 if(p.id==="linear"&&Math.abs(area(g("Cin").i))>1e-9){fail("Cin");stop=true}
 if(!["linear","loss"].includes(p.id)){const L=g("L"),pk=Math.max(...L.v.map(z=>Math.abs(z[1])));if(Math.abs(area(L.v))>.02*pk){fail("volt-seconds",area(L.v));stop=true}}
 if(p.id==="loss"&&n===0){const P=area(g("Q1").p);near("loss: mean of drawn Q1 power, W",P,r.Pq,.45)}
 if(stop)break}}
console.log(bad?`${bad} FAILURES`:"ALL PASS");process.exit(bad?1:0);
