// Shared maths: complex numbers, Bode tools, number formatting.
const PI=Math.PI, TAU=2*Math.PI, SQ=Math.sqrt;
const C=(r,i=0)=>[r,i], cadd=(...a)=>a.reduce((x,y)=>[x[0]+y[0],x[1]+y[1]]), csub=(a,b)=>[a[0]-b[0],a[1]-b[1]];
const cmul=(...a)=>a.reduce((x,y)=>[x[0]*y[0]-x[1]*y[1],x[0]*y[1]+x[1]*y[0]]);
const cinv=a=>{const d=a[0]*a[0]+a[1]*a[1]||1e-300;return[a[0]/d,-a[1]/d]}, cdiv=(a,b)=>cmul(a,cinv(b));
const cabs=a=>Math.hypot(a[0],a[1]), carg=a=>Math.atan2(a[1],a[0])*180/PI, cpar=(a,b)=>cdiv(cmul(a,b),cadd(a,b));
const jw=f=>[0,TAU*f], dB=x=>20*Math.log10(Math.max(x,1e-15));
const lin=(a,b,n)=>Array.from({length:n+1},(_,i)=>a+(b-a)*i/n), logs=(a,b,n)=>lin(Math.log10(a),Math.log10(b),n).map(x=>10**x);
const zl=(f,fz)=>[1,f/fz], quad=(f,f0,Q)=>[1-(f/f0)**2,f/(f0*Q)];
const clamp=(x,a,b)=>Math.min(b,Math.max(a,x));
// phase that never jumps by 360 degrees
function unwrap(list){let off=0,last=null;return list.map(p=>{if(last!==null){while(p+off-last>180)off-=360;while(p+off-last<-180)off+=360}last=p+off;return last})}
function bode(H,a,b,n=240){const f=logs(a,b,n),z=f.map(H),ph=unwrap(z.map(carg));return{f,mag:z.map(x=>dB(cabs(x))),ph}}
// last frequency where the loop gain falls through 1, and the phase margin there
function margin(T,a,b,n=1500){const g=bode(T,a,b,n);let k=-1;for(let i=1;i<g.f.length;i++)if(g.mag[i-1]>0&&g.mag[i]<=0)k=i;
 if(k<0)return{fc:NaN,pm:NaN};const u=g.mag[k-1]/(g.mag[k-1]-g.mag[k]);
 return{fc:g.f[k-1]*(g.f[k]/g.f[k-1])**u,pm:180+g.ph[k-1]+(g.ph[k]-g.ph[k-1])*u}}
function sig(x,d=3){if(!isFinite(x))return '–';if(x===0)return '0';const e=Math.floor(Math.log10(Math.abs(x)));let s=e>=d-1?String(Math.round(x)):x.toFixed(clamp(d-1-e,0,8));if(s.includes('.'))s=s.replace(/\.?0+$/,'');return s==='-0'?'0':s.replace('-','−')}
const PRE=[[1e9,'G'],[1e6,'M'],[1e3,'k'],[1,''],[1e-3,'m'],[1e-6,'µ'],[1e-9,'n'],[1e-12,'p']];
function eng(x,unit='',d=3){if(!isFinite(x))return '–';if(x===0)return ('0 '+unit).trim();
 if(['','%','°','dB','turns','bits','T','cm⁵','Hz/Hz','mm','cm','dBΩ','A²'].includes(unit))return (sig(x,d)+(unit==='%'||unit==='°'?'':' ')+unit).trim();
 if(unit==='F'&&Math.abs(x)>=1e-3&&Math.abs(x)<.1)return sig(x*1e6,d)+' µF';const a=Math.abs(x)*(1+1e-9);let p=PRE.find(q=>a>=q[0])||PRE[PRE.length-1];let y=x/p[0];if(Math.abs(+y.toPrecision(d))>=1000&&p[0]<1e9){p=PRE[PRE.indexOf(p)-1];y=x/p[0]}
 return sig(y,d)+' '+p[1]+unit}
const n=(x,d=3)=>sig(x,d);
