import * as M from "../src/model.mjs";
import * as S from "../src/shapes.mjs";
let bad=0; const near=(n,a,b,t=.002)=>{const ok=Math.abs(a-b)<=Math.abs(b)*t+1e-12; if(!ok)bad++; console.log(ok?"ok  ":"FAIL",n,a,"want",b)};
let r=M.skLow({R1:16e3,R3:1e3,C2:25e-9,C4:25e-9,K:2}); near("5.1 wp",r.wp,1e4);near("5.1 Q",r.Q,4);near("5.1 dc",M.mag(r.H(1)),2);
// direct nodal check of the SK transfer function
{const {R1,R3,C2,C4,K}=r.parts,w=9e3;// Y matrix nodes A,B ; Vo=K*B
 const G1=1/R1,G3=1/R3,a=[G1+G3,w*C2],b=[-G3,-K*w*C2],c=[-G3,0],d=[G3,w*C4];
 const det=(()=>{const p=M.cmul(a,d),q=M.cmul(b,c);return[p[0]-q[0],p[1]-q[1]]})();const B=M.cdiv([G3*G1,0],det);
 near("SK nodal",K*M.mag(B),M.mag(r.H(w)),1e-6)}
r=M.skLow({R1:100,R3:100,C2:1e-6,C4:1e-6,K:2.75});near("5.2 wp corrected",r.wp,1e4);near("5.2 Q",r.Q,4);
near("5.2 as printed (100 pF)",M.skLow({R1:100,R3:100,C2:1e-10,C4:1e-10,K:2.75}).wp,1e8);
let u=M.unityDesign({Q:4,m:.001,wp:1e4,C2:1e-7});near("5.3 n",u.n,60.4835);near("5.3 R1",u.R1,4066.1);r=M.skLow({...u,K:1});near("5.3 Q",r.Q,4);near("5.3 wp",r.wp,1e4);
u=M.unityDesign({Q:4,m:.001,wp:1e4,C2:1e-7,sign:-1});r=M.skLow({...u,K:1});near("5.3 alt Q",r.Q,4);
near("5.3 as printed Q",M.skLow({R1:5746,R3:174.7e3,C2:1e-7,C4:1e-10,K:1}).Q,5.552);
r=M.skHigh({C1:1e-6,C3:1e-6,R2:100,R4:100,K:2.75});near("5.4 wp corrected",r.wp,1e4);near("5.4 Q",r.Q,4);near("5.4 hf gain",M.mag(r.H(1e8)),2.75);
{const {C1,C3,R2,R4,K}=r.parts,w=9e3;const a=[1/R2,w*(C1+C3)],b=[-K/R2,-w*C3],c=[0,-w*C3],d=[1/R4,w*C3];const p=M.cmul(a,d),q=M.cmul(b,c);
 const B=M.cdiv(M.cmul([0,w*C1],[0,w*C3]),[p[0]-q[0],p[1]-q[1]]);near("HP nodal",K*M.mag(B),M.mag(r.H(w)),1e-6)}
const base={R1:1e5,R2:1e5,R3:1e3,R4:19e3,R5:1e3,R6:1e3,C1:1e-8,C2:1e-8};
r=M.khn(base);near("5.5 wp",r.wp,1e3);near("5.5 Q",r.Q,10);near("5.5 H0",r.H0,-19);near("5.5 peak",M.mag(r.H(1e3)),19);near("5.5 LP",M.khn(base,"LP").H0,1.9);near("5.5 HP",M.khn(base,"HP").H0,1.9);
for(const t of["LP","HP"])near("5.5 "+t+" limit",M.mag(M.khn(base,t).H(t=="LP"?.01:1e8)),1.9);
const s={R1:100,R3:100,C2:1e-6,C4:1e-6,K:2.75};near("5.6 S wp R1",M.sens(x=>M.skLow({...s,R1:x}).wp,100),-.5);near("5.6 S Q R1",M.sens(x=>M.skLow({...s,R1:x}).Q,100),3.5);
near("5.6 S Q K",M.sens(x=>M.skLow({...s,K:x}).Q,2.75),11);
const k={...base,R4:7e3};near("KHN S Q R1",M.sens(x=>M.khn({...k,R1:x}).Q,1e5),.5);near("KHN S Q R4",M.sens(x=>M.khn({...k,R4:x}).Q,7e3),7/8);
r=M.towThomas({fp:5e4,Q:10,gb:1e6});near("5.7 M1",r.M1,.99503);near("5.7 M3",r.M3,.99875);near("5.7 cos",r.cos,.9801);near("5.7 sin",r.sin,.1983);near("5.7 fp",r.wp/M.TAU,49315);near("5.7 Q (book prints -1.088)",r.Q,-10.1646);console.log("qmax",r.qMax);
near("5.7 Q=2 (book 3.297)",M.towThomas({fp:5e4,Q:2,gb:1e6}).Q,3.297,.01);
r=M.otaBand({I12:2.5e-6,I3:.25e-6,C:1e-8});near("5.33b wp",r.wp,5000);near("Q",r.Q,10);near("H0",r.H0,10);near("peak",M.mag(r.H(5000)),10);
// Chapter 3
r=M.skLow({R1:1,R3:1,C2:2,C4:2,K:2.9});near("3.4 normalized wp",r.wp,.5);near("3.4 Q",r.Q,10);
r=M.skLow({R1:1e3,R3:1e3,C2:1e-6,C4:1e-6,K:2.9});near("3.4 wp with 1 uF",r.wp,1e3);near("3.4 wp as printed, 1 pF",M.skLow({R1:1e3,R3:1e3,C2:1e-12,C4:1e-12,K:2.9}).wp,1e9);
near("3.5 n",S.orderFor("mfm",3,100,10),5,1e-4);near("3.5 loss",S.loss(S.shape("mfm",5,3)(10)),100,1e-5);near("3.6 n",S.orderFor("mfm",1,100,10),5.29);near("3.6 eps",Math.sqrt(S.ripple2(1)),.50885);
near("3.5 poles .618",2*Math.min(...S.poles("mfm",5,3).map(p=>-p[0])),.618);
near("3.7 n",S.orderFor("cheb",.5,60,10),2.891);{const p=S.poles("cheb",3,.5);near("3.7 real pole",-p[1][0],.6264);near("3.7 pair",p[0][0]**2+p[0][1]**2,1.142)}near("3.7 loss",S.loss(S.shape("cheb",3,.5)(10)),62.84);
near("3.8 mfm",S.roundUp(S.orderFor("mfm",3,22,1.3)),10);near("3.8 cheb",S.roundUp(S.orderFor("cheb",3,22,1.3)),5);near("3.8 ell",S.roundUp(S.orderFor("ell",3,22,1.3)),3);near("3.8 ell formulas",S.orderFor("ell",3,22,1.3),S.orderEllipticBook(3,22,1.3),.01);
for(const [t,n] of [["mfm",10],["cheb",5],["icheb",5],["ell",3]]){const h=S.shape(t,n,3,1.3);near(t+" edge",S.loss(h(1)),3.0103,1e-4);if(!(S.loss(h(1.3))>=22)){bad++;console.log("FAIL stop",t,S.loss(h(1.3)))}
 let lo=0,hi=1e9;for(let x=1.3;x<8;x+=.001)hi=Math.min(hi,S.loss(h(x)));for(let x=.001;x<1;x+=.001)lo=Math.max(lo,S.loss(h(x)));if(lo>3.0104||hi<22){bad++;console.log("FAIL band",t,lo,hi)}}
{const h=S.shape("mfm",9,3);if(S.loss(h(1.3))>=22){bad++;console.log("FAIL 9 enough")}if(S.loss(S.shape("ell",2,3,1.3)(1.3))>=22){bad++;console.log("FAIL ell 2")}}
near("3.9 loss at 10 kHz",S.loss(S.shape("mfm",5,3)(S.mapHigh(1e4,1e5))),100,1e-5);
near("3.10 edge",S.mapBand(700,430,600),1.9496);near("3.10 n",S.orderFor("cheb",.5,40,1.94958),4.9327);near("3.10 n with the old edge",S.orderFor("cheb",.5,40,350/170),4.703);near("3.10 centre",Math.sqrt(430*600),507.937);near("3.10 passband",S.loss(S.shape("cheb",5,.5)(S.mapBand(430,430,600))),.5);
if(S.bessel(6).join()!=="10395,10395,4725,1260,210,21,1"){bad++;console.log("FAIL bessel")}
{const w=M.TAU*4.5e6,f=n=>S.delayFilter("bessel",n,70e-9,w);near("3.11 p",w*70e-9,1.979);near("3.11 loss n=6",-20*Math.log10(M.mag(f(6).H(w))),1.58);near("3.11 loss n=7",-20*Math.log10(M.mag(f(7).H(w))),1.327);near("3.11 delay n=4",f(4).delay(w)/70e-9,1-.01171);near("dc delay",f(6).delay(1),70e-9,1e-6);
 for(const t of["mfm","cheb"]){const g=S.delayFilter(t,6,0,w);near(t+" edge 1.5 dB",-20*Math.log10(M.mag(g.H(w))),1.5);const h=1,ph=x=>{const q=g.H(x);return Math.atan2(q[1],q[0])};near(t+" delay = -dphi/dw",-(ph(w/3+w*1e-6)-ph(w/3-w*1e-6))/(w*2e-6),g.delay(w/3),1e-3)}}
if(bad){console.log(bad,"FAILED");process.exit(1)}
console.log("All values match.");
