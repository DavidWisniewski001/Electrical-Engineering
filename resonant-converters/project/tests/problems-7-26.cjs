const fs=require('fs');const r=f=>fs.readFileSync(__dirname+'/../src/'+f,'utf8');const X=new Function(r('model.js')+r('model2.js')+';return {M_,PI,W,dyOp,dyF,ladder,E4,E5,DYW}')();const {M_,PI,W}=X;
let bad=0,ok=0;const t=(n,g,b,tol=.01)=>{const e=Math.abs(g/b-1);if(e<=tol)ok++;else{bad++;console.log('DIFF',n,g.toPrecision(5),'book',b,(e*100).toFixed(2)+'%')}};
let a=M_.vrect({Vo:5,Io:20,VF:.5,rLF:.1});t('3.1 PD',a.PD,10);t('3.1 PL',a.PL,40);t('3.1 eta',a.eta,.6);t('3.1 Ri',a.Ri,51.4);t('3.1 MVR',a.MVR,.054);
a=M_.erect({f:1e6,RL:25,C:2e-9,Vo:5});t('4.1 D',a.D,.5,.02);const Cx=1/(2*PI*PI*1e6*25);t('4.1 C',Cx,2e-9,.02);a=M_.erect({f:1e6,RL:25,C:Cx,Vo:5});t('4.1 IDM',a.IDM,.57);t('4.1 VDM',a.VDM,17.8);t('4.1 Im',a.Im,.37);t('4.1 Ri/RL',a.Ri/25,.5768);t('4 Ri num',a.Rf,a.Ri);t('4 C/Ci',-1/(W*1e6*a.Xi)/Cx,4.726);
t('T4.1 k .3',X.E4.k(.3),2.1481);t('T4.1 k.75',X.E4.k(.75),.0147);t('T4.1 k.25',X.E4.k(.25),3.5855);
const Lx=10/(.2789*W*.5e6);t('5.1 L',Lx,11.41e-6);a=M_.eind({f:.5e6,RL:10,L:Lx,Vo:5});t('5.1 D',a.D,.75);t('5.1 IDM',a.IDM,1.204);t('5.1 VDM',a.VDM,33.56);t('5.1 Im',a.Im,.81);t('5 Ri/RL',a.Ri/10,.7645);t('T5.1 .3',X.E5.k(.3),31.612);
a=M_.priD();t('7.1 f0',a.f0,109.1e3);t('7.1 Ri',a.Ri,609.7);t('7.1 Z0',a.Z0,243.9);t('7.1 L',a.L,355.8e-6);t('7.1 C',a.C,5.98e-9);t('7.1 Im',a.Im,1.305);t('7.1 VC',a.VC,318.3);
a=M_.pri({Vi:200,f:1e5,Ri:609.7});t('pri P',a.Po,75);t('pri Im',a.Im,1.305);t('pri fr',a.fr,1e5);t('pri eta',a.eta,.973);
a=M_.spri({Vi:250,f:79.26e3,Ri:100});t('8.1 P',a.Po,85,.03);t('8.1 Im',a.Im,1.37,.02);t('8.1 VL',a.VL,543.1,.02);t('8.1 VC1',a.VC1,429.8,.02);t('8.1 VC2',a.VC2,130.4,.02);t('8.1 fr',a.fr,73.5e3);t('8.1 eta',a.eta,.9773);
a=M_.cll({Vi:250,f:141.4e3,Ri:150});t('9.1 P',a.Po,84);t('9.1 Im',a.Im,1.5);t('9.1 VR',a.VR,159.2);t('9.1 VL1',a.VL,225.3);t('9.1 VC',a.VC,225.1);t('9.1 IL2',a.IL2,1.06,.01);t('9.1 fr',a.fr,111e3,.012);console.log('IL2',a.IL2,'eta',a.eta);
a=M_.csi({Vi:120,f:95e3,Ri:3000});t('10.1 QL',a.QL,3.42);t('10.1 P',a.Po,25);t('10.1 II',a.II,.22);t('10.1 VSM',a.VSM,387.3);
a=M_.phD();t('11.1 QL',a.QL,2.25);t('11.1 L',a.L,238.7e-6);t('11.1 C',a.C,9.43e-9);a=M_.phase({Vi:270,phi:51.68,Ri:50,f:199.5e3});t('11.1 P',a.Po,80,.015);t('11.1 V',a.Vrms,63.25);console.log('psi',a.psi1,a.psi2,a.Im1,a.Im2);
a=M_.ezD();t('12.1 Ri',a.Ri,72.1);t('12.1 L',a.L,66.9e-6);t('12.1 C1',a.C1,338e-12);t('12.1 C',a.C,315e-12);a=M_.ezvs({Ri:72.1,f:1.2e6,C1:338e-12,D:.5});t('12.1 P',a.Po,80);t('12.1 II',a.II,.8);t('12.1 Im',a.Im,1.49);t('12.1 VSM',a.VSM,356.2);t('12.1 ISM',a.ISM,2.29);t('12.1 eta',a.eta,.9728);console.log('Von',a.Von,a.err);
for(const Ri of [10,40,72,100,200])for(const D of [.3,.5,.7]){const z=M_.ezvs({Ri,f:1.2e6,C1:338e-12,D});console.log(Ri,D,z.Po.toFixed(1),z.VSM.toFixed(0),z.Von.toFixed(0),z.dio,z.err.toExponential(1))}
a=M_.ecD();t('13.1 Ri',a.Ri,11.7);t('13.1 L1',a.L1,10.1e-6);t('13.1 C',a.C,3.02e-9);t('13.1 L',a.L,.383e-6);a=M_.ezcs({Ri:M_.ecD().Ri,f:1e6,L1:M_.ecD().L1});t('13.1 P',a.Po,50);t('13.1 II',a.II,.5);t('13.1 VSM',a.VSM,286.2);t('13.1 ISM',a.ISM,1.78);t('13.1 Im',a.Im,2.92);console.log('Ioff',a.Ioff);
for(const Ri of [5,8,15,25])console.log('zcs',Ri,M_.ezcs({Ri,f:1e6,L1:10.14e-6}).Ioff.toFixed(2),M_.ezcs({Ri,f:1e6,L1:10.14e-6}).Po.toFixed(1));
a=M_.deD();t('14.1 R',a.R,2.2);t('14.1 C1',a.C1,11.5e-12);t('14.1 L',a.L,3.5e-9);t('14.1 C',a.C,8.58e-12);t('14.1 Vm',a.Vm,1.0488);a=M_.de({f:1e9,R:M_.deD().R,C1:M_.deD().C1,D:.25});t('14.1 P',a.Po,.25,.02);t('14.1 Im',a.Im,.4767);t('14.1 VC',a.VC,8.84);console.log('Vres',a.Vres,a.err);
for(const D of [.15,.25,.35,.45])for(const R of [1,2.2,5]){const z=M_.de({f:1e9,R,C1:11.5e-12,D});console.log('de',D,R,z.Po.toFixed(3),z.Vres.toFixed(2),z.err.toExponential(1))}
a=M_.prc({Vi:200,f:120e3,RL:200});t('16.1 Ri',a.Ri,1017.5);t('16.1 Vo',a.Vo,100);t('16.1 QL',a.QL,2.95);t('16.1 fr',a.fr,108.2e3);t('16.1 Im',a.Im,1.11);t('16.1 psi',a.psi,31.96,.02);t('16.1 VDM',a.VDM,314);
a=M_.sprc({Vi:250,f:79.53e3,RL:20});t('17.1 Ri',a.Ri,101.4);t('17.1 Vo',a.Vo,40,.02);t('17.1 Im',a.Im,1.48,.02);t('17.1 VL',a.VL,596.8,.02);t('17.1 VC1',a.VC1,477.7,.03);t('17.1 VC2',a.VR/.9,143.3,.02);
a=M_.cllc({Vi:250,f:147.1e3,RL:20});t('18.1 Vo',a.Vo,40,.02);t('18.1 Im corrected',a.Im,1.64*Math.hypot(1,.4/1.471)/Math.hypot(1,.4*1.471),.02);
a=M_.csrc({Vi:120,f:95e3,RL:92});t('19.1 Ri',a.Ri,2974);t('19.1 QL',a.QL,3.6);t('19.1 Vo',a.Vo,48);t('19.1 VSM',a.VSM,395.3);t('19.1 MVR',a.MVR,.172);t('19.1 VDM',a.VDM,150.8);t('19.1 eta',a.eta,.91);
a=M_.dece({Vi:100,f:105e3,RL:50});t('20.1 Vo',a.Vo,50,.02);t('20.1 Ri',a.Ri,28.84);t('20.1 Ci',a.Ci,45.6e-9);t('20.1 Im',a.Im,1.9,.03);t('20.1 VDM',a.VDM,178.1,.02);t('20.1 IDM',a.IDM,2.862,.02);t('20.1 eta',a.eta,.94);
a=M_.pcsrc({Vi:270,phi:51.68,RL:10});t('21.1 Ri',a.Ri,53.3);t('21.1 Vo',a.Vo,28);t('21.1 QL',a.QL,2.05,.01);
a=M_.zvsqr({Vi:20,f:1e6,RL:10});console.log('zvs',a.Vo,a.M,a.D,a.VSM,a.k,a.Vmin,a.f0,a.idle);
// brute-force time simulation of the ZVS buck switch cell
{const L=1.75e-6,C=4.376e-9,Vi=20,Io=a.Io,h=5e-12,D=a.D;let i=a.h*Io,v=0,s=0,n=Math.round(1e-6/h);for(let k=0;k<n;k++){const tt=k*h/1e-6;const on=tt<D;let di;if(on){v=0;di=i<Io?Vi/L:0;}else{const dOn=v>=Vi||i<Io-1e-9;v+=i/C*h;di=v>=Vi||dOn?(Vi-v)/L:0;}i+=di*h;if(on&&i>Io)i=Io;s+=(v)*h}console.log('sim M',1-s/1e-6/Vi,'vs end',v)}
a=M_.zcsqr({Vi:28,f:1e6,RL:10});console.log('zcs',a.Vo,a.M,a.D,a.ISM,a.j,a.f0,a.free);a=M_.zcsqr({Vi:28,f:1e6,RL:50});console.log('zcs50',a.Vo,a.D,a.ISM,a.h,a.free);
console.log('X0',X.dyOp(PI/2,100).map(v=>v.toFixed(2)).join(),'dx',Math.max(...X.dyF(X.dyOp(PI/2,100),PI/2,100,[]).map(Math.abs)),X.DYW);
{const b=[1.46,-1.27,-91.81,-105.44,-54.70,-110.14,.77,76.75];X.dyOp(PI/2,100).forEach((v,i)=>t('23.1 X0['+i+']',v,b[i],.02))}
console.log('gain V/rad',(X.dyOp(PI/2+.01,100)[7]-X.dyOp(PI/2-.01,100)[7])/.02);
for(const Ki of [100,200,400,800,1500]){const z=M_.dyn({phi:90,RL2:60,Ki,loop:1});console.log('dyn',Ki,z.Vend.toFixed(1),z.pk.toFixed(1),z.ts,z.osc.toFixed(2))}let z=M_.dyn({phi:90,RL2:60,Ki:0,loop:0});console.log('open',z.Vend,z.pk);console.time('d');M_.dyn({phi:90,RL2:60,Ki:300,loop:1});console.timeEnd('d');
console.log(ok,'ok',bad,'bad');

// Class E ZCS in the time domain, no sine assumption
{const e=M_.ecD();for(const [Ri,Lx] of [[8,1],[11.7,1],[20,1],[30,1]]){const Vi=100,L1=e.L1,L=e.L,C=e.C;let i1=0,i=0,vc=0,h=1e-10,on=false,ioff=0,neg=0,P=0;const T=1e-6,n=1e4;for(let c=0;c<200;c++){for(let k=0;k<n;k++){const cmd=k>=n/2;if(cmd)on=true;else if(on){if(k===0){ioff=i1-i}if(i1-i>=0||k>n*.45){const j=(L1*i1+L*i)/(L1+L);i1=i=j;on=false}}if(on){i1+=Vi/L1*h;i+=(-vc-Ri*i)/L*h}else{i+=(Vi-vc-Ri*i)/(L1+L)*h;i1=i}vc+=i/C*h;if(c>190)P+=Ri*i*i*h}}console.log('zcs sim',Ri,'Ioff',ioff.toFixed(2),'P',(P/9e-6).toFixed(1))}}
process.exitCode = bad ? 1 : 0;
