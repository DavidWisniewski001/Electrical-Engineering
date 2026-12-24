/* Circuit engine: one netlist text both draws the schematic and is solved.
   DC, AC phasors (complex) and transients (L-stable two-stage SDIRK). */
class Cx{constructor(re,im=0){this.re=re;this.im=im}
 add(b){b=cx(b);return new Cx(this.re+b.re,this.im+b.im)}sub(b){b=cx(b);return new Cx(this.re-b.re,this.im-b.im)}
 mul(b){b=cx(b);return new Cx(this.re*b.re-this.im*b.im,this.re*b.im+this.im*b.re)}
 div(b){b=cx(b);const d=b.re*b.re+b.im*b.im;return new Cx((this.re*b.re+this.im*b.im)/d,(this.im*b.re-this.re*b.im)/d)}
 conj(){return new Cx(this.re,-this.im)}get abs(){return Math.hypot(this.re,this.im)}get deg(){return Math.atan2(this.im,this.re)*180/Math.PI}}
const cx=a=>a instanceof Cx?a:new Cx(a);
const pol=(m,d)=>new Cx(m*Math.cos(d*Math.PI/180),m*Math.sin(d*Math.PI/180));
const SI={p:1e-12,n:1e-9,u:1e-6,m:1e-3,k:1e3,M:1e6};
const num=s=>{const m=/^(-?[\d.]+(?:e-?\d+)?)([pnumkM]?)$/.exec(s);if(!m)throw Error('number '+s);return +(+m[1]*(m[2]?SI[m[2]]:1)).toPrecision(12)};
const UNIT={R:'Ω',Y:'S',V:'V',I:'A',L:'H',C:'F',XL:'Ω',XC:'Ω',E:'',F:'',M:'H',XM:'Ω'};
const netCache=new Map();
/* parse the netlist text */
function parse(txt){
 if(netCache.has(txt))return netCache.get(txt);
 const els=[],wires=[],gnds=[],terms=[],pt=s=>s.split(',').map(Number);
 for(const ln of txt.split(';')){const k=ln.trim().split(/\s+/);if(!k[0])continue;const t=k[0];
  if(t==='w')wires.push(k.slice(1).map(pt));
  else if(t==='G')gnds.push(pt(k[1]));
  else if(t==='T')terms.push({n:k[1],p:pt(k[2]),f:k[3]});
  else if(t==='O'){const p=pt(k[2]);els.push({t,n:k[1],a:p,b:[p[0],p[1]+1],c:[p[0]+1.5,p[1]+.5]})}
  else if(t==='M'||t==='XM')els.push({t,n:k[1],l1:k[2],l2:k[3],val:num(k[4])});
  else{const e={t,n:k[1],a:pt(k[2]),b:pt(k[3])};let r=k.slice(4);const last=r[r.length-1];if(/^[<>^_]$/.test(last)){e.f=last;r.pop()}
   if(t==='S')e.val=+r[0],e.val1=r[1]===undefined?e.val:+r[1];
   else if(r[0]!==undefined)e.val=num(r[0]);
   if(r[1])e.ctl=r[1].split(':');
   els.push(e)}}
 /* nodes: union of everything a wire touches */
 const id=new Map(),par=[];const key=p=>p.map(v=>+v.toFixed(3)).join();
 const get=p=>{const k=key(p);if(!id.has(k)){id.set(k,par.length);par.push(par.length)}return id.get(k)};
 const find=i=>par[i]===i?i:(par[i]=find(par[i])),join=(a,b)=>{par[find(a)]=find(b)};
 const pts=[];for(const e of els){if(e.a){pts.push(e.a,e.b);if(e.c)pts.push(e.c)}}for(const w of wires)pts.push(...w);pts.push(...gnds,...terms.map(t=>t.p));
 pts.forEach(get);
 const on=(p,a,b)=>{const c=(b[0]-a[0])*(p[1]-a[1])-(b[1]-a[1])*(p[0]-a[0]);if(Math.abs(c)>1e-6)return false;const d=(p[0]-a[0])*(b[0]-a[0])+(p[1]-a[1])*(b[1]-a[1]),l=(b[0]-a[0])**2+(b[1]-a[1])**2;return d>=-1e-6&&d<=l+1e-6};
 for(const w of wires)for(let i=1;i<w.length;i++)for(const p of pts)if(on(p,w[i-1],w[i]))join(get(p),get(w[i-1]));
 for(let i=1;i<gnds.length;i++)join(get(gnds[0]),get(gnds[i]));
 const roots=new Map();const nd=p=>{const r=find(get(p));if(!roots.has(r))roots.set(r,roots.size);return roots.get(r)};
 for(const e of els)if(e.a){e.na=nd(e.a);e.nb=nd(e.b);if(e.c)e.nc=nd(e.c)}
 let low=pts[0];for(const p of pts)if(p[1]>low[1]+1e-9||(Math.abs(p[1]-low[1])<1e-9&&p[0]<low[0]))low=p;/* no ground drawn: use the bottom-left node */
 const g=nd(gnds.length?gnds[0]:low);pts.forEach(nd);
 const by={};els.forEach((e,i)=>{e.i=i;by[e.n]=e});
 const net={els,wires,gnds,terms,by,N:roots.size,g,nd};netCache.set(txt,net);return net}
/* real or complex linear solve with partial pivoting; returns null when singular */
function gauss(A,B,n,cplx,Ai,Bi){
 for(let c=0;c<n;c++){let p=c,m=0;for(let r=c;r<n;r++){const v=Math.abs(A[r*n+c])+(cplx?Math.abs(Ai[r*n+c]):0);if(v>m){m=v;p=r}}
  if(m<1e-13)return null;
  if(p!==c){for(let k=c;k<n;k++){let t=A[c*n+k];A[c*n+k]=A[p*n+k];A[p*n+k]=t;if(cplx){t=Ai[c*n+k];Ai[c*n+k]=Ai[p*n+k];Ai[p*n+k]=t}}let t=B[c];B[c]=B[p];B[p]=t;if(cplx){t=Bi[c];Bi[c]=Bi[p];Bi[p]=t}}
  const dr=A[c*n+c],di=cplx?Ai[c*n+c]:0,dd=dr*dr+di*di;
  for(let r=c+1;r<n;r++){const xr=A[r*n+c],xi=cplx?Ai[r*n+c]:0;if(!xr&&!xi)continue;const fr=(xr*dr+xi*di)/dd,fi=(xi*dr-xr*di)/dd;
   for(let k=c;k<n;k++){const ur=A[c*n+k],ui=cplx?Ai[c*n+k]:0;A[r*n+k]-=fr*ur-fi*ui;if(cplx)Ai[r*n+k]-=fr*ui+fi*ur}
   const br=B[c],bi=cplx?Bi[c]:0;B[r]-=fr*br-fi*bi;if(cplx)Bi[r]-=fr*bi+fi*br}}
 for(let r=n-1;r>=0;r--){let sr=B[r],si=cplx?Bi[r]:0;for(let k=r+1;k<n;k++){const ar=A[r*n+k],ai=cplx?Ai[r*n+k]:0;sr-=ar*B[k]-ai*(cplx?Bi[k]:0);if(cplx)si-=ar*Bi[k]+ai*B[k]}
  const dr=A[r*n+r],di=cplx?Ai[r*n+r]:0,dd=dr*dr+di*di;B[r]=(sr*dr+si*di)/dd;if(cplx)Bi[r]=(si*dr-sr*di)/dd}
 return B}
/* one tableau solve. o: {val(name), mode:'dc'|'ac'|'hold'|'step', w, ph(name), sw(name), gh, vb, ib, vc, il, off:Set, open:Set, short:[na,nb]} */
function solve(net,o){
 const E=net.els,NN=net.N,nb=E.length+(o.short?1:0),n=NN+nb,ac=o.mode==='ac',A=new Float64Array(n*n),B=new Float64Array(n),Ai=ac?new Float64Array(n*n):null,Bi=ac?new Float64Array(n):null;
 const p=[...Array(NN).keys()],fd=i=>p[i]===i?i:(p[i]=fd(p[i]));
 const dead=e=>o.open&&o.open.has(e.n);
 E.forEach((e,k)=>{if(e.a){const op=(e.t==='S'&&!o.sw(e.n))||dead(e);if(e.t==='O'){if(net.g!=null)p[fd(e.nc)]=fd(net.g)}else if(!op)p[fd(e.na)]=fd(e.nb)}});
 if(o.short)p[fd(o.short[0])]=fd(o.short[1]);
 const gset=new Set(),isG=new Array(NN).fill(false);
 if(net.g!=null){isG[net.g]=true;gset.add(fd(net.g))}
 for(let i=0;i<NN;i++){const r=fd(i);if(!gset.has(r)){gset.add(r);isG[i]=true}}
 const col=k=>NN+k,put=(r,c,v,vi=0)=>{A[r*n+c]+=v;if(ac)Ai[r*n+c]+=vi};
 for(let i=0;i<NN;i++)if(isG[i])put(i,i,1);
 const kcl=(nd,k,s)=>{if(!isG[nd])put(nd,col(k),s)};
 E.forEach((e,k)=>{const r=col(k),v=e.t==='O'||e.t==='S'?0:o.val(e.n);
  if(e.t==='M'||e.t==='XM'){put(r,r,1);return}
  if(e.t==='O'){kcl(e.nc,k,1);put(r,e.na,1);put(r,e.nb,-1);return}
  kcl(e.na,k,1);kcl(e.nb,k,-1);
  if(dead(e)){put(r,r,1);return}
  const dv=(s=1,si=0)=>{put(r,e.na,s,si);put(r,e.nb,-s,-si)};
  switch(e.t){
   case'R':dv();put(r,r,-v);break;
   case'Y':dv(v);put(r,r,-1);break;
   case'S':if(o.sw(e.n))dv();else put(r,r,1);break;
   case'V':case'I':{e.t==='V'?dv():put(r,r,1);if(o.off&&o.off.has(e.n))break;if(ac){const q=pol(v,o.ph(e.n));B[r]=q.re;Bi[r]=q.im}else B[r]=v;break}
   case'E':case'F':{e.t==='E'?dv():put(r,r,1);const c=net.by[e.ctl[1]];if(e.ctl[0]==='i')put(r,col(c.i),-v);else{put(r,c.na,-v);put(r,c.nb,v)}break}
   case'L':case'XL':dv();
    if(ac){const X=e.t==='L'?o.w*v:v;put(r,r,0,-X);for(const m of E)if(m.t==='M'||m.t==='XM'){const mx=m.t==='M'?o.w*o.val(m.n):o.val(m.n);if(m.l1===e.n)put(r,col(net.by[m.l2].i),0,-mx);if(m.l2===e.n)put(r,col(net.by[m.l1].i),0,-mx)}}
    else if(o.mode==='step'){put(r,r,-v/o.gh);B[r]=-v/o.gh*o.ib[k]}
    else if(o.mode==='hold'){A[r*n+e.na]=0;A[r*n+e.nb]=0;put(r,r,1);B[r]=o.il[k]}break;
   case'C':case'XC':
    if(ac){const b=e.t==='C'?o.w*v:1/v;dv(0,b);put(r,r,-1)}
    else if(o.mode==='step'){dv(v/o.gh);put(r,r,-1);B[r]=v/o.gh*o.vb[k]}
    else if(o.mode==='hold'){dv();B[r]=o.vc[k]}
    else{put(r,r,1);put(r,e.na,-1e-12);put(r,e.nb,1e-12)}break}});
 if(o.short){const k=E.length,r=col(k);kcl(o.short[0],k,1);kcl(o.short[1],k,-1);put(r,o.short[0],1);put(r,o.short[1],-1)}
 if(!gauss(A,B,n,ac,Ai,Bi))return null;
 for(let i=0;i<n;i++)if(!isFinite(B[i])||Math.abs(B[i])>1e14)return null;
 return{B,Bi,net,NN}}
/* reader over a solution vector */
const reader=(net,sol,ac,x)=>{const g=i=>ac?new Cx(sol.B[i],sol.Bi[i]):sol.B[i],d=(a,b)=>ac?a.sub(b):a-b;
 const el=n=>{const e=net.by[n];if(!e)throw Error('no element '+n);return e};
 return{x,ac,v:n=>{const e=el(n);return d(g(e.na),g(e.nb))},i:n=>g(net.N+el(n).i),
  n:p=>g(net.nd(p.split(',').map(Number))),
  p(n){const v=this.v(n),i=this.i(n);return ac?v.mul(i.conj()).re*(x.rms?1:.5):v*i},
  s(n){return this.v(n).mul(this.i(n).conj())}}};
/* solve a whole lab for the variable values x */
function valOf(L,x){const by=parse(L.c).by;return n=>L.d&&L.d[n]?L.d[n](x):n in x?x[n]:by[n].val}
function run(L,x,over={}){
 if(!L.c){const s={x};return s}
 const net=parse(L.c),val=over.val||valOf(L,x),sw=n=>L.sw&&x[n]!==undefined?!!x[n]:!!net.by[n].val;
 const w=L.w?(typeof L.w==='function'?L.w(x):L.w):x.w??(x.f!==undefined?2*Math.PI*x.f:1);
 const ph=n=>{const q=L.ph&&L.ph[n];return q===undefined?0:typeof q==='string'?x[q]:q};
 const base={val,sw,ph,w,mode:L.ac?'ac':'dc'};
 const go=o=>{const s=solve(net,{...base,...o});return s&&reader(net,s,!!L.ac,x)};
 if(L.tr)return transient(L,net,x,val,base);
 if(L.mf){const parts=L.mf.map(([ww,on])=>{const W=typeof ww==='function'?ww(x):ww,ac=W>0,off=new Set(net.els.filter(e=>(e.t==='V'||e.t==='I')&&!on.includes(e.n)).map(e=>e.n));
   const s=solve(net,{...base,mode:ac?'ac':'dc',w:W,off});return s&&{w:W,s:reader(net,s,ac,x)}});return parts.every(Boolean)?{x,parts,w}:null}
 const s=go({});if(!s)return null;
 s.w=w;
 s.src=net.els.filter(e=>(e.t==='V'||e.t==='I')&&e.n[0]!=='_').map(e=>e.n);
 s.only=n=>go({off:new Set(net.els.filter(e=>(e.t==='V'||e.t==='I')&&e.n!==n).map(e=>e.n))});
 s.set=m=>go({val:n=>n in m?m[n]:val(n)});
 s.th=(a,b,names)=>{const A=net.nd(a.split(',').map(Number)),Bn=net.nd(b.split(',').map(Number)),open=new Set(names),o1=solve(net,{...base,open}),o2=solve(net,{...base,open,short:[A,Bn]});if(!o1||!o2)return null;
  const q=(o,i)=>L.ac?new Cx(o.B[i],o.Bi[i]):o.B[i],k=net.N+net.els.length;const v=L.ac?q(o1,A).sub(q(o1,Bn)):q(o1,A)-q(o1,Bn),i=q(o2,k);return{v,i,z:L.ac?v.div(i):v/i}};
 return s}
function transient(L,net,x,val,base){
 const T=typeof L.tr.T==='function'?L.tr.T(x):L.tr.T,src=L.tr.src||{},brk=[0,...(L.tr.brk?L.tr.brk(x):[]).filter(t=>t>0&&t<T),T],E=net.els,NT=L.tr.n||360;
 const at=t=>n=>src[n]?src[n](t,x):val(n);
 let vc=new Float64Array(E.length),il=new Float64Array(E.length);
 const store=s=>E.forEach((e,k)=>{if(e.t==='C')vc[k]=s.v(e.n);if(e.t==='L')il[k]=s.i(e.n)});
 if(L.tr.init){const q=L.tr.init(x);for(const n in q){const e=net.by[n];(e.t==='C'?vc:il)[e.i]=q[n]}}
 else if(!L.tr.zero){const s=solve(net,{...base,mode:'dc',val:at(-1e-9*T),sw:n=>!!net.by[n].val});if(s)store(reader(net,s,false,x));else return null}
 const ts=[],rd=[],sw=n=>!!net.by[n].val1,g=1-Math.SQRT1_2;
 const v0=vc.slice(),i0=il.slice();
 for(let q=0;q<brk.length-1;q++){const a=brk[q],b=brk[q+1],m=Math.max(40,Math.round(NT*(b-a)/T)),h=(b-a)/m,e=h*1e-6;
  let s=solve(net,{...base,mode:'hold',vc,il,val:at(a+e),sw});
  if(!s){s=solve(net,{...base,mode:'step',gh:h*1e-7,vb:vc,ib:il,val:at(a+e),sw})}
  if(!s)return null;
  ts.push(a);rd.push(reader(net,s,false,x));
  for(let j=1;j<=m;j++){const t=a+(j-1)*h,tn=Math.min(a+j*h,b)-e;
   const s1=solve(net,{...base,mode:'step',gh:g*h,vb:vc,ib:il,val:at(t+g*h),sw});if(!s1)return null;const r1=reader(net,s1,false,x);
   const vb=vc.slice(),ib=il.slice();E.forEach((el,k)=>{if(el.t==='C')vb[k]=vc[k]+(1-g)*h*r1.i(el.n)/val(el.n);if(el.t==='L')ib[k]=il[k]+(1-g)*h*r1.v(el.n)/val(el.n)});
   const s2=solve(net,{...base,mode:'step',gh:g*h,vb,ib,val:at(tn),sw});if(!s2)return null;const r=reader(net,s2,false,x);store(r);ts.push(a+j*h);rd.push(r)}}
 return{x,T,ts,rd,v0,i0,at(t,f){let k=ts.findIndex(u=>u>=t-1e-12*T);if(k<0)k=ts.length-1;/* after a jump, take the later sample */while(k+1<ts.length&&ts[k+1]-ts[k]<1e-9*T&&t>=ts[k])k++;if(k===0||ts[k]<=t+1e-12*T)return f(rd[k],t);const a=ts[k-1],b=ts[k],q=(t-a)/(b-a);return f(rd[k-1],t)*(1-q)+f(rd[k],t)*q}}}
/* variables of a lab: elements first, then extras */
function varsOf(L){const o={};
 if(L.c){for(const e of parse(L.c).els){if(e.n[0]==='_'||e.t==='O'||(L.d&&L.d[e.n]))continue;
   if(e.t==='S'){if(L.sw)o[e.n]={v:e.val,sw:1,t:'S'};continue}
   let u=UNIT[e.t];if((e.t==='E')&&e.ctl[0]==='i')u='Ω';if(e.t==='F'&&e.ctl[0]==='v')u='S';
   o[e.n]={v:e.val,u,t:e.t}}}
 for(const k in L.x||{}){const[v,u,lo,hi,lab]=L.x[k];o[k]={v,u,lo,hi,lab,x:1};if(lo==='log'){o[k].log=1;o[k].lo=o[k].hi=undefined}}
 for(const k in o){const q=o[k];if(q.sw)continue;const m=Math.abs(q.v)||1;
  const st=(()=>{const r=m/40,p=10**Math.floor(Math.log10(r)+1e-9),f=r/p;return(f<1.5?1:f<3.5?2:f<7.5?5:10)*p})();q.st=st;
  if(q.log){q.lo=m/30;q.hi=m*30}
  if(q.lo===undefined||q.lo==='log'){const src=q.t==='V'||q.t==='I'||q.t==='E'||q.t==='F';q.lo=src&&!L.ac&&!L.pos?-Math.ceil(2*m/st)*st:q.t==='C'||q.t==='L'||q.t==='XC'||q.t==='XL'||q.t==='Y'?m/10:0;q.hi=Math.ceil(3*m/st)*st}}
 return o}
const bookX=L=>{const v=varsOf(L),x={};for(const k in v)x[k]=v[k].v;return x};
if(typeof module!=='undefined')module.exports={Cx,cx,pol,parse,solve,run,varsOf,bookX,num};
