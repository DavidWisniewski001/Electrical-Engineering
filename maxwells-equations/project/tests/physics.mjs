import {readFileSync} from 'node:fs';
const src=readFileSync(new URL('../physics.js',import.meta.url),'utf8');
const m=new Function(src+';return {gauss,coils,generator,wire,coax,wave,rogowski,MU0,EPS0,C0,TAU,loopField}')();
let bad=0;const eq=(n,a,b,t=1e-6)=>{const ok=Math.abs(a-b)<=t*Math.max(Math.abs(a),Math.abs(b),1e-30);if(!ok)bad++;console.log(ok?'ok  ':'FAIL',n,a,b)};
const {gauss,coils,generator,wire,coax,wave,rogowski,MU0,EPS0,C0,TAU}=m;
let s={Q:5e-9,a:.05,r:.02};eq('gauss flux=Qenc/e0',gauss.flux(s),5e-9*.064/EPS0);
const dV=(gauss.V({...s,r:.0201})-gauss.V({...s,r:.0199}))/2e-4;eq('E=-dV/dr in',-dV,gauss.E(s),1e-5);
s={...s,r:.09};eq('E=-dV/dr out',-(gauss.V({...s,r:.0901})-gauss.V({...s,r:.0899}))/2e-4,gauss.E(s),1e-5);
eq('V continuous',gauss.V({...s,r:.05}),gauss.V({...s,r:.0499999999}));
let h={I:20,a:.1,d:.1,x:.04};eq('helmholtz 8mu0I/5sqrt5a',coils.mid(h),8*MU0*20/(5*Math.sqrt(5)*.1));
eq('axis = biot sum',coils.field(h,.04,0)[0],coils.B(h),1e-9);
for(const t of [h,{I:50,a:.05,d:.3,x:.15},{I:50,a:.05,d:.06,x:.03},{I:-9,a:.15,d:.04,x:-.2}]){const c=[coils.capL(t),coils.capR(t),coils.side(t)];console.log('net/biggest',(c[0]+c[1]+c[2])/Math.max(...c.map(Math.abs)),c)}
// flattest d
let best=[9,0];for(let d=.05;d<.2;d+=.001){const r=coils.ripple({...h,d});if(r<best[0])best=[r,d]}console.log('flattest window d/a',best);
let ax=0;for(let x=-200;x<200;x+=.01)ax+=coils.axis({...h,d:0},x)[0]*.01;eq('int Bz dz = mu0 I',ax,MU0*20,1e-4);
let g={B:.5,A:.01,n:20,R:1};eq('gen power',generator.pMech(g),generator.pHeat(g));eq('gen P',generator.pHeat(g),(.5*.01*TAU*20)**2/2);
let w={I:200,a:.01,r:.005};eq('wire circ',wire.circ(w),MU0*50);
let c={f:9.55e9,R:.001,I0:1,q:.3};eq('coax ratio',coax.idPk(c)/1,coax.ratio(c),1e-3);console.log('f1 GHz',coax.f1(c)/1e9, 'ratio',coax.ratio({...c,f:coax.f1(c)}));
eq('no field outside the shell',coax.ePk({...c,q:1.4}),0);let v={E:100,k:2.25,f:1e9,phi:1.1};let mx=0,mn=1e9;for(let i=0;i<20000;i++){const [x,y]=wave.at(v,i/20000*TAU),q=Math.hypot(x,y);mx=Math.max(mx,q);mn=Math.min(mn,q)}eq('major',mx,wave.major(v),1e-5);eq('minor',mn,wave.minor(v),1e-5);
let r={N:800,A:1e-4,a:.08,e:.8,I:1e4,f:60};eq('rogowski sum',rogowski.vSum(r),rogowski.vPk(r),1e-9);console.log('V',rogowski.vPk(r));
// local() vs vector geometry
{const e=.6,q=.9,px=Math.cos(q)-e,py=Math.sin(q),d2=px*px+py*py;eq('local',rogowski.local({e},q),(-py*-Math.sin(q)+px*Math.cos(q))/d2)}
process.exit(bad?1:0)
