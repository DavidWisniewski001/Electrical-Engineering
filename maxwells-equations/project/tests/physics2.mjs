// Checks the chapter lessons against calculations that do not use the same formula.
import { readFileSync } from "node:fs";
const read = (f) => readFileSync(new URL("../" + f, import.meta.url), "utf8");
let bad = 0; const eq = (n, a, b, tol = 1e-6) => { const ok = Math.abs(a - b) <= tol * Math.max(Math.abs(a), Math.abs(b), 1e-30); if (!ok) bad++; console.log(ok ? "ok  " : "FAIL", n, a, b); };
new Function("eq", "bad", read("physics.js") + read("physics2.js") + `
// 2.13: edge sums against div = 2s and curl = 2w, anywhere
let q={s:1.3,w:-.7,L:.12,x:.2}; eq("div",flow.div(q),2.6); eq("curl",flow.curl(q),-1.4);
// 3.4: field is minus the slope of the potential; far form takes over
q={q:5e-9,d:.03,r:.08,o:.9}; {const [x,y]=dipole.at(q),h=1e-6,[a,b]=dipole.F(q,x,y); eq("dipole Ex",-(dipole.V(q,x+h,y)-dipole.V(q,x-h,y))/2/h,a,1e-5); eq("dipole Ey",-(dipole.V(q,x,y+h)-dipole.V(q,x,y-h))/2/h,b,1e-5);}
eq("dipole far",dipole.E({...q,r:3}),dipole.farE({...q,r:3}),1e-3); eq("dipole far V",dipole.phi({...q,r:3}),dipole.far({...q,r:3}),1e-3);
// 3.10/3.11: integrate the Lorentz force step by step
{const s={V:400,B:.01,d:.008},E=magnetron.E(s),w=magnetron.w(s),k=E_CH/M_E; let x=0,y=0,u=0,v=0,top=0;const n=200000,dt=TAU/w/n;for(let i=0;i<n;i++){const ax=k*v*s.B,ay=k*(E-u*s.B);u+=ax*dt;v+=ay*dt;x+=u*dt;y+=v*dt;top=Math.max(top,y)} eq("cycloid top",top,magnetron.top(s),1e-3); eq("cycloid drift",x*w/TAU,magnetron.drift(s),1e-3);
eq("cutoff",magnetron.top({...s,V:magnetron.cut(s)}),s.d);}
// 4.13: total power against w^4 p^2/(12 pi e0 c^3)
q={p:1e-12,f:3e8,r:2,o:1}; eq("antenna power",antenna.P(q),(TAU*3e8)**4*1e-24/(12*Math.PI*EPS0*C0**3),1e-6);
// 5.12: resistance as a stack of thin rings, heat as an integral of j^2
q={I:500,a:.01,b:.04,h:.003,n:1.7e-8}; eq("washer R",washer.R(q),quad(r=>q.n/(TAU*r*q.h),q.a,q.b,40)); eq("washer heat",washer.P(q),quad(r=>q.n*washer.j(q,r)**2*TAU*r*q.h,q.a,q.b,40));
// 5.16: book form, surface at one potential, induced charge adds to Q, force from the surface charge
q={q:4e-9,Q:3e-9,a:.05,g:.03}; {const d=.08,a=.05; eq("image book",image.F(q),KE*q.q*((q.Q+a/d*q.q)/d**2-a*q.q/(d*(d-a*a/d)**2)));
eq("sigma sums to Q",quad(c=>image.sigma(q,c)*TAU*a*a,-1,1,40),q.Q,1e-6);
eq("force from sigma",quad(c=>image.sigma(q,c)*TAU*a*a*KE*q.q*(d-a*c)/(a*a+d*d-2*a*d*c)**1.5,-1,1,60),image.F(q),1e-6);
eq("turnover",Math.abs(image.F({...q,Q:image.turn(q)}))<1e-12?1:0,1);
const V=c=>KE*(q.q/Math.sqrt(a*a+d*d-2*a*d*c)+image.q1(q)/Math.sqrt(a*a+image.x1(q)**2-2*a*image.x1(q)*c)); eq("one potential",Math.abs(V(.3)-V(-.8))<1e-6?1:0,1);}
// 5.25: middle of the cube is a third by symmetry; Laplace by finite difference; opposite walls cancel
q={P:90,M:90,x:0,n:12}; eq("box middle",box.mid(q),30,1e-6); eq("box cancel",Math.abs(box.mid({...q,M:-90}))<1e-9?1:0,1);
{const h=.01,f=(x,y,z)=>box.phi({...q,M:20},x,y,z,40),c=f(.1,.05,.12); eq("box Laplace",(f(.1+h,.05,.12)+f(.1-h,.05,.12)+f(.1,.05+h,.12)+f(.1,.05-h,.12)+f(.1,.05,.12+h)+f(.1,.05,.12-h))/6,c,1e-4);}
// 6.12: force is the slope of the energy at fixed charge
q={V:300,k:4,d:.003,x:.08}; eq("slab force",-(slab.W({...q,x:.0801})-slab.W({...q,x:.0799}))/2e-4,slab.F(q),1e-5); eq("slab V full",slab.U({...q,x:.2}),300);
// 6.18: normal B and tangential H continuous on both faces, m = 1 does nothing
q={H:5e-5,m:400,a:.05,t:.004}; {const b=.054,e=1e-9,c=Math.cos(.7),n=Math.sin(.7),br=(r)=>{const[x,y]=shield.field(q,r*c,r*n);return x*c+y*n},bt=(r)=>{const[x,y]=shield.field(q,r*c,r*n);return -x*n+y*c};
for(const[r,i,o]of[[.05,1,400],[b,400,1]]){eq("shield Bn "+r,br(r-e),br(r+e),1e-4);eq("shield Ht "+r,bt(r-e)/i,bt(r+e)/o,1e-5)} eq("shield m=1",shield.in({...q,m:1}),5e-5); eq("flux through wall",quad(r=>shield.field(q,1e-12,r)[0]*r*2,q.a+1e-9,b-1e-9,20)/(b*b-q.a**2),shield.wall(q),1e-5);}
// 7.7: integrate L q'' + R q' + q/C = V, in all three cases
for(const R of [20,2*Math.sqrt(.01/1e-6),900]){const s={V:10,R,L:.01,C:1e-6},w=circuit.w0(s);let c=0,i=0,pk=0,at=0;const dt=1e-4/w;for(let k=0;k<80000;k++){i+=dt*(s.V-s.R*i-c/s.C)/s.L;c+=dt*i;if(i>pk){pk=i;at=k*1e-4}if(k===29999)eq("LCR i(3) R="+R.toFixed(0),i,circuit.i(s,3),2e-3)}eq("LCR peak",pk,circuit.iPk(s),1e-3);eq("LCR peak time",at,circuit.uPk(s),1e-2)}
// 7.15: energy adds up; R = Z/3 gives no reflection
q={Z:50,R:12,V:5}; eq("joint energy",joint.pBack(q)+joint.pOut(q)+joint.pLost(q),100); eq("joint match",Math.abs(joint.G({...q,R:50/3}))<1e-12?1:0,1); eq("joint half",joint.out({...q,R:50/3}),2.5);
// 8.2: Poynting flux adds up to V I
q={a:.001,b:.01,V:400,I:7}; eq("cable power",cable.P(q),2800,1e-6);
// 8.9: force as slope of energy at fixed flux
q={I:2,N:500,m:2000,g:.001,A:4e-4}; {const B=lifter.B(q),h=1e-7; eq("magnet force",(lifter.W({...q,g:q.g+h},B)-lifter.W({...q,g:q.g-h},B))/2/h,lifter.F(q),1e-5); eq("magnet mmf",B/MU0*(.4/q.m+2*q.g),1000);}
// 9.9: Brewster at the front is Brewster at the back; energy check through amplitudes at normal incidence
q={n:1,m:1.5,o:0}; eq("normal 4%",glass.Rs(q),4); eq("normal same",glass.Rp(q),4); {const o=glass.brew(q);eq("Brewster zero",glass.Rp({...q,o})<1e-20?1:0,1);eq("rear Brewster",glass.t({...q,o}),glass.brew({n:1.5,m:1}));} eq("full",glass.Rs({n:1.5,m:1,o:.75}),100);
// 9.10: 60 Hz copper is about 8.5 mm; magnetic over electric energy from k = (1+i)/d
q={f:60,c:5.96e7,m:1,z:.01}; eq("skin 60 Hz",skin.d(q),8.42e-3,2e-3); {const kk=2/skin.d(q)**2;eq("skin energy",C0**2*kk/(TAU*60)**2,skin.ratio(q));}
// 9.12: energy flux over energy per length is the slope dw/dk; WR-90 cutoff
q={a:.02286,b:.01016,f:1e10,m:1}; eq("WR90",guide.fc(q),6.557e9,1e-3); {const h=1e5;eq("group speed",TAU*2*h/(guide.k({...q,f:1e10+h})-guide.k({...q,f:1e10-h})),guide.vg(q),1e-6);eq("vp vg",guide.vp(q)*guide.vg(q),C0**2);
eq("guide energy",EPS0*1e6/4*(quad(x=>Math.sin(Math.PI*x/q.a)**2*(1+(guide.k(q)*C0/TAU/1e10)**2)+(guide.fc(q)/1e10)**2*Math.cos(Math.PI*x/q.a)**2,0,q.a,20))*q.b,guide.W(q),1e-6);}
// 10.2: rapidities add; 10.5: transform the rest field; Gauss still holds
q={u:.6,v:.7}; eq("speeds",Math.tanh(speeds.rap(q)),speeds.add(q)); eq("rod",speeds.rod(q),Math.sqrt(1-speeds.add(q)**2));
q={q:1e-9,b:.8,r:.1,o:.9}; {const g=speeds.gamma(.8),x=g*q.r*Math.cos(.9),y=q.r*Math.sin(.9),R=Math.hypot(x,y)**3;eq("moving E",Math.hypot(KE*1e-9*x/R,g*KE*1e-9*y/R),mover.E(q));eq("moving B",g*.8*KE*1e-9*y/R/C0,mover.B(q));} eq("moving Gauss",mover.flux(q),1e-9/EPS0,1e-5);
// 10.11: average the instantaneous pattern over a swing; slow limit is Larmor
q={a:1e-8,b:.6,o:.8}; {let t=0;const n=4000;for(let i=0;i<n;i++){const p=TAU*i/n;t+=E_CH**2*C0*q.b**4/(16*Math.PI**2*EPS0*q.a**2)*Math.sin(q.o)**2*Math.cos(p)**2/(1+q.b*Math.cos(q.o)*Math.sin(p))**5}eq("beam average",t/n,beam.D(q),1e-6);}
{const s={a:1e-8,b:.01,o:1},w=.01*C0/1e-8;eq("beam slow = Larmor",beam.P(s),E_CH**2*(w*w*1e-8)**2/2/(6*Math.PI*EPS0*C0**3),1e-3);}
`)(eq);
process.exit(bad ? 1 : 0);
