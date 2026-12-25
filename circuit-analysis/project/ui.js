const $=(s,r=document)=>r.querySelector(s),$$=(s,r=document)=>[...r.querySelectorAll(s)];
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
/* ---------- numbers ---------- */
const PFX=[[1e12,'T'],[1e9,'G'],[1e6,'M'],[1e3,'k'],[1,''],[1e-3,'m'],[1e-6,'µ'],[1e-9,'n'],[1e-12,'p']],ENG=new Set(['V','A','W','Ω','F','H','J','s','S','Hz','VA','VAR','rad/s','V/s','A/s','s⁻¹','eV/s']);
const sup=n=>String(n).replace(/[-\d]/g,c=>c==='-'?'⁻':'⁰¹²³⁴⁵⁶⁷⁸⁹'[c]);
const sig=(v,n=4)=>{if(v===0)return'0';let t=+v.toPrecision(n);return String(t).replace('-','−')};
const pfx=(v,u)=>{if(!ENG.has(u))return[1,''];const a=Math.abs(v);if(!a||((u==='Ω'||u==='S')&&a<1&&a>=.01))return[1,''];for(const p of PFX)if(a>=p[0]*.99995)return p;return PFX[8]};
function F(v,u=''){if(typeof v==='string')return tr(v);if(v==null)return'—';if(v.re!==undefined){const a=v.abs;if(!isFinite(a))return'—';if(a<1e-9)return'0 '+u;return F(a,u).replace(/ ([^ ]*)$/,(m,q)=>' ∠ '+(Math.round(v.deg*10)/10).toFixed(1).replace('-','−')+'° '+q).replace(/^(\S+)$/,`$1 ∠ ${v.deg.toFixed(1)}°`)}
 if(!isFinite(v))return'—';if(Math.abs(v)<1e-15)v=0;if(u==='$')return'$'+v.toLocaleString('en-US',{maximumFractionDigits:2});
 const p=pfx(v,u);let q=v/p[0];const a=Math.abs(q);if(a>=1e7||(a&&a<1e-3)){const e=Math.floor(Math.log10(a));return sig(q/10**e,3)+' × 10'+sup(e)+(u?' '+p[1]+u:'')}
 const s=a>=1e4?Math.round(q).toLocaleString('en-US').replace('-','−'):sig(q);return s+(u?(u==='°'||u==='%'?'':' ')+p[1]+u:'')}
const nm=s=>{s=esc(s).replace(/^v_s$/,'v_s');const m=/^([A-Za-zαβτωθηVIRWPQZY])_(\S+)(.*)$/.exec(s);return m?`<i>${m[1]}</i><sub>${m[2]}</sub>${m[3]}`:s};
const rich=s=>esc(s).replace(/(^|[^A-Za-z])([viVIRpPZWTCLkY])_([A-Za-z0-9₀-₉Ω]+)/g,(m,a,b,c)=>`${a}<i>${b}</i><sub>${c}</sub>`).replace(/\^\(([^)]*)\)/g,'<sup>$1</sup>');
const vn=n=>{const m=/^([A-Za-z])([A-Za-z]?\w*)$/.exec(n);return m&&n.length>1&&n.length<6?[m[1],m[2]]:[n,'']};
const vh=(n,lab)=>lab?esc(tr(lab)):(([a,b])=>`<i>${esc(a==='w'?'ω':a)}</i>${b?`<sub>${esc(b)}</sub>`:''}`)(vn(n));
const colOf=u=>/V$/.test(u)&&u!=='kV·'?'v':/A$/.test(u)&&u!=='VA'?'a':/W$/.test(u)?'p':'n';
/* ---------- schematic ---------- */
const U=58;
function schematic(net,L={},o={}){
 const X=p=>p[0]*U,Y=p=>p[1]*U,f=v=>+v.toFixed(1);let s='',lab='';let x0=1e9,y0=1e9,x1=-1e9,y1=-1e9;const ext=(x,y,a=0,b=0)=>{x0=Math.min(x0,x-a);x1=Math.max(x1,x+a);y0=Math.min(y0,y-b);y1=Math.max(y1,y+b)};
 const cnt=new Map(),key=p=>p.map(v=>+v.toFixed(2)).join(),add=(p,n=1)=>cnt.set(key(p),(cnt.get(key(p))||0)+n);
 for(const w of net.wires){s+=`<path class="w" d="M${w.map(p=>f(X(p))+' '+f(Y(p))).join('L')}"/>`;w.forEach((p,i)=>{ext(X(p),Y(p));add(p,i&&i<w.length-1?2:1)})}
 for(const e of net.els)if(e.a&&e.t!=='O'&&!(e.n[0]==='_')){add(e.a);add(e.b)}
 for(const e of net.els)if(e.t==='O'){add(e.a);add(e.b);add(e.c)}
 /* wire passing straight through a joint counts twice */
 for(const k of [...cnt.keys()]){const p=k.split(',').map(Number);for(const w of net.wires)for(let i=1;i<w.length;i++){const a=w[i-1],b=w[i];if(key(a)===k||key(b)===k)continue;const c=(b[0]-a[0])*(p[1]-a[1])-(b[1]-a[1])*(p[0]-a[0]),d=(p[0]-a[0])*(b[0]-a[0])+(p[1]-a[1])*(b[1]-a[1]),l=(b[0]-a[0])**2+(b[1]-a[1])**2;if(Math.abs(c)<1e-6&&d>0&&d<l)cnt.set(k,cnt.get(k)+2)}}
 const text=(x,y,t,an='middle',c='')=>`<text x="${f(x)}" y="${f(y)}" text-anchor="${an}" class="${c}">${t}</text>`;
 for(const e of net.els){if(!e.a)continue;
  if(e.t==='O'){const x=X(e.a),y=Y(e.a),h=U*.5;s+=`<g data-e="${esc(e.n)}" class="el"><path class="w" d="M${x} ${y}h14M${x} ${y+U}h14M${x+U*1.5} ${y+h}h-14"/><path class="sy fillp" d="M${x+14} ${y-18}V${y+U+18}L${x+U*1.5-14} ${y+h}Z"/>${text(x+24,y+5,'−','middle','pm')}${text(x+24,y+U+5,'+','middle','pm')}</g>`;ext(x+U*.75,y+h,U*.75,U*.8);continue}
  const ax=X(e.a),ay=Y(e.a),bx=X(e.b),by=Y(e.b),dx=bx-ax,dy=by-ay,len=Math.hypot(dx,dy),mx=(ax+bx)/2,my=(ay+by)/2,ang=Math.atan2(dy,dx)*180/Math.PI,ux=dx/len,uy=dy/len;
  ext(ax,ay);ext(bx,by);
  if(e.n[0]==='_'){if(!L.noterm){s+=`<circle class="tm" cx="${ax}" cy="${ay}" r="4.5"/><circle class="tm" cx="${bx}" cy="${by}" r="4.5"/>`;const hi=ay<by?[ax,ay,bx,by]:[bx,by,ax,ay];s+=`<path class="look" d="M${hi[0]} ${hi[1]+14}V${hi[3]-14}"/>`}continue}
  const hf={R:19,Y:19,L:20,XL:20,C:4.5,XC:4.5,V:16,I:16,E:18,F:18,S:14}[e.t];let g='';
  ext(mx,my,Math.abs(dy)>1?hf:0,Math.abs(dx)>1?Math.min(hf,17):0);
  const lead=`<path class="w" d="M${-len/2} 0H${-hf}M${hf} 0H${len/2}"/>`;
  if(e.t==='R'||e.t==='Y')g='<path class="sy" d="M-19 0l3-7 6 14 6.3-14 6.4 14 6.3-14 6 14 4-7"/>';
  else if(e.t==='L'||e.t==='XL')g='<path class="sy" d="M-20 0a5 6.5 0 0 1 10 0a5 6.5 0 0 1 10 0a5 6.5 0 0 1 10 0a5 6.5 0 0 1 10 0"/>';
  else if(e.t==='C'||e.t==='XC')g='<path class="sy" d="M-4.5 -13V13M4.5 -13V13"/>';
  else if(e.t==='V'||e.t==='I')g='<circle class="sy fillp" r="16"/>';
  else if(e.t==='E'||e.t==='F')g='<path class="sy fillp" d="M-18 0L0 -15 18 0 0 15Z"/>';
  else if(e.t==='S')g=`<circle class="sy fillp" cx="-14" r="3.2"/><circle class="sy fillp" cx="14" r="3.2"/><path class="sy blade" data-sw="${esc(e.n)}" d=""/>`;
  if(e.t==='I'||e.t==='F')g+='<path class="sy" d="M-9 0H8M2 -5L9 0 2 5"/>';
  const dot=net.els.some(m=>(m.t==='M'||m.t==='XM')&&(m.l1===e.n||m.l2===e.n));
  let extra='';if(e.t==='V'||e.t==='E'){extra=text(mx-ux*8,my-uy*8+4.5,'+','middle','pm')+text(mx+ux*8,my+uy*8+4.5,'−','middle','pm')}
  if(dot){const px=-uy,py=ux,sd=e.f==='<'?1:-1;extra+=`<circle class="nd" cx="${f(mx-ux*24+px*11*sd)}" cy="${f(my-uy*24+py*11*sd)}" r="3.4"/>`}
  s+=`<g data-e="${esc(e.n)}" class="el${o.sel===e.n?' on':''}"><path class="hit" d="M${ax} ${ay}L${bx} ${by}"/><g transform="translate(${f(mx)} ${f(my)}) rotate(${f(ang)})">${lead}${g}</g>${extra}</g>`;
  /* label */
  if(L.quiet&&(L.d&&L.d[e.n])&&!L.nm)continue;
  const vert=Math.abs(dy)>Math.abs(dx),[a,b]=vn(L.nm?L.nm(e.n):e.n),nam=(e.t==='E'||e.t==='F')?'':`<tspan class="lb">${esc(a)}${b?`<tspan dy="4" class="sb">${esc(b)}</tspan>`:''}</tspan>`,vt=`<tspan data-val="${esc(e.n)}"${b&&!vert&&!(Math.abs(dx)>1&&Math.abs(dy)>1)?' dy="-4"':''} class="lv"></tspan>`;
  const off=(e.t==='V'||e.t==='I'||e.t==='E'||e.t==='F'||e.t==='C'||e.t==='XC')?21:14;
  const diag=Math.abs(dx)>1&&Math.abs(dy)>1;
  if(e.t==='S'){lab+=vert?text(mx+(e.f==='<'?-16:16),my+5,nam,e.f==='<'?'end':'start'):text(mx,my-16,nam);ext(mx,my,30,26);continue}
  if(vert||diag){const r=e.f!=='<',x=mx+(r?off:-off)+(diag?(r?9:-9):0),an=r?'start':'end';lab+=nam?text(x,my-5,nam,an)+text(x,my+14,vt,an):text(x,my-3,vt,an)+text(x,my+14,'× '+esc(e.ctl[0])+' '+tr(e.ctl[0]==='i'?'in':'on')+' '+esc(e.ctl[1]),an,'ct');ext(mx+(r?1:-1)*(off+36),my,38,18)}
  else{const up=e.f!=='_',y=up?my-off+1:my+off+11;lab+=text(mx,y,nam+(nam?' ':'')+vt);ext(mx,y,48,12)}}
 for(const m of net.els)if(m.t==='M'||m.t==='XM'){const a=net.by[m.l1],b=net.by[m.l2],ay=Math.min(Y(a.a),Y(a.b)),xa=X(a.a),xb=X(b.a);s+=`<g data-e="${esc(m.n)}" class="el"><path class="look2" d="M${xa+4} ${ay+16}Q${(xa+xb)/2} ${ay-22} ${xb-4} ${ay+16}"/></g>`;lab+=text((xa+xb)/2,ay-18,`<tspan class="lb">M </tspan><tspan data-val="${esc(m.n)}" class="lv"></tspan>`);ext((xa+xb)/2,ay-18,40,12)}
 for(const g of net.gnds){const x=X(g),y=Y(g);s+=`<path class="sy" d="M${x} ${y}v9M${x-12} ${y+9}h24M${x-8} ${y+14}h16M${x-4} ${y+19}h8"/>`;ext(x,y+10,12,12)}
 for(const[k,n]of cnt)if(n>2){const p=k.split(',').map(Number);s+=`<circle class="nd" cx="${f(X(p))}" cy="${f(Y(p))}" r="3.3"/>`}
 for(const t of net.terms){s+=`<circle class="tm" cx="${X(t.p)}" cy="${Y(t.p)}" r="4.5"/>`;const[a,b]=[t.n[0],t.n.slice(1)];lab+=text(X(t.p)+(t.f==='<'?-10:10),Y(t.p)+5,`<tspan class="lb">${a}<tspan dy="4" class="sb">${b}</tspan></tspan>`,t.f==='<'?'end':'start');ext(X(t.p)+26,Y(t.p),30,10)}
 for(const m of L.marks||[]){const x=m[1]*U,y=m[2]*U;s+=`<circle class="tm" cx="${x}" cy="${y}" r="4.5"/>`;lab+=text(x+(m[3]?9:-9),y+(m[3]?5:-8),m[0],m[3]?'start':'end','mk');ext(x,y-8,24,14)}
 if(o.box)[x0,y0,x1,y1]=o.box;else{x0-=14;y0-=12;x1+=14;y1+=14}
 const w=x1-x0,h=y1-y0;return{svg:`<svg class="sch" viewBox="${f(x0)} ${f(y0)} ${f(w)} ${f(h)}" style="max-width:${Math.round(w*1.12)}px;min-width:${Math.min(Math.round(w*.72),560)}px" role="group" aria-label="${tr('Circuit diagram')}">${o.pre||''}${s}${lab}${o.post||''}</svg>`,w,h}}
const elVal=(e,v)=>{if(v!==v)return'';if(e.t==='XL')return'j'+F(v,'Ω');if(e.t==='XC')return'−j'+F(v,'Ω');if(e.t==='XM')return'j'+F(v,'Ω');if(e.t==='E'||e.t==='F')return sig(v)+(Math.abs(e.a[0]-e.b[0])>Math.abs(e.a[1]-e.b[1])?' × '+e.ctl[0]+' '+tr(e.ctl[0]==='i'?'in':'on')+' '+e.ctl[1]:'');return F(v,UNIT[e.t])};
function paintVals(root,net,val,swf){for(const t of $$('[data-val]',root)){const e=net.by[t.dataset.val];t.textContent=elVal(e,val(e.n))}for(const b of $$('[data-sw]',root))b.setAttribute('d',swf(b.dataset.sw)?'M-11 0H11':'M-11.5 -1.6L10 -13')}
/* ---------- plot ---------- */
const nice=(a,b,n=5)=>{if(!(b>a)){const m=Math.abs(a)||1;a-=m*.5;b+=m*.5}const s=(b-a)/n,p=10**Math.floor(Math.log10(s)),q=s/p,st=(q<1.5?1:q<3.5?2:q<7.5?5:10)*p,lo=Math.floor(a/st+1e-9)*st,hi=Math.ceil(b/st-1e-9)*st,t=[];for(let v=lo;v<=hi+st*.01;v+=st)t.push(Math.abs(v)<st*1e-6?0:v);return{lo,hi,t}};
function plot(el,o){/* o:{X,xu,log,S:[{y,c,ghost,name}],yu,cur,curY,xl} */
 const W=Math.max(280,el.clientWidth||560),H=o.h||236,mL=58,mR=14,mT=26,mB=38;let ys=[];for(const s of o.S)for(const v of s.y)if(isFinite(v))ys.push(v);
 if(!ys.length){el.innerHTML='';return}
 const ab=ys.map(Math.abs).sort((a,b)=>a-b),p90=ab[Math.floor(ab.length*.9)],mx=ab[ab.length-1];if(!o.raw&&mx>8*p90&&p90>0)ys=ys.filter(v=>Math.abs(v)<=2.5*p90);
 let a=Math.min(...ys),b=Math.max(...ys);if(!o.raw){if(a>0&&a<.6*b)a=0;if(b<0&&b>.6*a)b=0}if(b-a<1e-9*Math.max(1e-12,Math.abs(b))){const m=Math.abs(b)*.5||1;a-=m;b+=m;if(Math.min(...ys)>=0&&a<0)a=0}
 const R=nice(a,b),xa=o.X[0],xb=o.X[o.X.length-1],px=v=>mL+(W-mL-mR)*(o.log?Math.log(v/xa)/Math.log(xb/xa):(v-xa)/(xb-xa)),py=v=>mT+(H-mT-mB)*(1-(Math.max(R.lo-(R.hi-R.lo),Math.min(R.hi+(R.hi-R.lo),v))-R.lo)/(R.hi-R.lo));
 const pu=pfx(Math.max(Math.abs(R.lo),Math.abs(R.hi)),o.yu),xu=pfx(o.log?Math.sqrt(xa*xb):Math.max(Math.abs(xa),Math.abs(xb)),o.xu);
 let g='';for(const t of R.t)g+=`<path class="${t===0?'ze':'gr'}" d="M${mL} ${py(t).toFixed(1)}H${W-mR}"/><text x="${mL-7}" y="${(py(t)+4).toFixed(1)}" text-anchor="end">${sig(t/pu[0],4)}</text>`;
 let xt;if(o.log){xt=[];for(let e=Math.ceil(Math.log10(xa)-1e-9);e<=Math.log10(xb)+1e-9;e++)xt.push(10**e)}else xt=nice(xa,xb,W<420?4:6).t.filter(t=>t>=xa-1e-9*Math.abs(xb)&&t<=xb*(1+1e-9)+1e-15);
 for(const t of xt)g+=`<path class="tk" d="M${px(t).toFixed(1)} ${H-mB}v5"/><text x="${px(t).toFixed(1)}" y="${H-mB+18}" text-anchor="middle">${sig(t/xu[0],3)}</text>`;
 g+=`<text x="${W-mR}" y="${H-4}" text-anchor="end" class="axl">${esc(tr(o.xl||''))}${o.xu?` (${xu[1]}${esc(o.xu)})`:''}</text><text x="${mL-7}" y="12" text-anchor="end" class="axl">${o.yu?esc(pu[1]+o.yu):''}</text>`;
 const id='c'+(plot.n=(plot.n||0)+1);g+=`<clipPath id="${id}"><rect x="${mL}" y="${mT-6}" width="${W-mL-mR}" height="${H-mT-mB+12}"/></clipPath>`;let L='';
 for(const s of o.S){let d='',pen=false;s.y.forEach((v,i)=>{if(!isFinite(v)){pen=false;return}d+=(pen?'L':'M')+px(o.X[i]).toFixed(1)+' '+py(v).toFixed(1);pen=true});L+=`<path class="ln ${s.c}${s.ghost?' gh':''}${s.d?' dsh':''}" d="${d}"/>`}
 g+=`<g clip-path="url(#${id})">${L}`;if(o.cur!=null&&isFinite(o.cur)&&o.cur>=xa&&o.cur<=xb*(1+1e-9)){const cx0=px(o.cur);g+=`<path class="cu" d="M${cx0.toFixed(1)} ${mT}V${H-mB}"/>`;(o.curY||[]).forEach((v,i)=>{if(isFinite(v))g+=`<circle class="pt ${o.S[i]?.c||''}" cx="${cx0.toFixed(1)}" cy="${py(v).toFixed(1)}" r="5"/>`})}g+='</g>';
 el.innerHTML=`<svg class="plot" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(tr('Graph'))}">${g}</svg>`}
function phasors(el,items){const W=Math.max(280,Math.min(560,el.clientWidth||500)),H=300,cxp=W/2,cy=H/2,us=[...new Set(items.map(i=>i.u))];let g=`<circle class="gr" fill="none" cx="${cxp}" cy="${cy}" r="110"/><circle class="gr" fill="none" cx="${cxp}" cy="${cy}" r="55"/><path class="ze" d="M${cxp-125} ${cy}h250M${cxp} ${cy-125}v250"/><text x="${cxp+130}" y="${cy+4}">0°</text><text x="${cxp}" y="${cy-130}" text-anchor="middle">90°</text>`;
 const mxu={};for(const u of us)mxu[u]=Math.max(...items.filter(i=>i.u===u).map(i=>i.v.abs),1e-30);const put=[];
 for(const it of items){if(it.v.abs<1e-9*mxu[it.u])continue;const r=110*it.v.abs/mxu[it.u],t=it.v.deg*Math.PI/180,x=cxp+r*Math.cos(t),y=cy-r*Math.sin(t),q=9,w=.42;let lx=cxp+(r+16)*Math.cos(t),ly=cy-(r+16)*Math.sin(t)+4;for(let k=0;k<6;k++)if(put.some(p=>Math.abs(p[0]-lx)<34&&Math.abs(p[1]-ly)<14))ly+=ly>cy?14:-14;put.push([lx,ly]);
  g+=`<path class="ln ${it.c}" d="M${cxp} ${cy}L${x.toFixed(1)} ${y.toFixed(1)}M${(x-q*Math.cos(t-w)).toFixed(1)} ${(y+q*Math.sin(t-w)).toFixed(1)}L${x.toFixed(1)} ${y.toFixed(1)}L${(x-q*Math.cos(t+w)).toFixed(1)} ${(y+q*Math.sin(t+w)).toFixed(1)}"/><text class="hl ${it.c}t" x="${lx.toFixed(1)}" y="${ly.toFixed(1)}" text-anchor="${Math.cos(t)>.3?'start':Math.cos(t)<-.3?'end':'middle'}">${esc(tr(it.n).replace(/_/g,''))}</text>`}
 el.innerHTML=`<svg class="plot" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" role="img" aria-label="${tr('Phasor diagram')}">${g}</svg>${us.length>1?`<p class="sm">${tr('Each unit has its own scale: the longest arrow of each kind reaches the outer circle.')}</p>`:''}`}
/* ---------- a lab ---------- */
const STATE={x:{},done:{},test:false,b:null};
let LIVE=[];
function makeLab(L,host,srcName){
 const VR=varsOf(L);if(L.rg)for(const k in L.rg){if(L.rg[k]==='log'){const m=VR[k].v;VR[k].log=1;VR[k].lo=m/30;VR[k].hi=m*300}else[VR[k].lo,VR[k].hi]=L.rg[k]}
 for(const k in VR)if((L.x||{})[k]&&L.x[k][5]==='int'){VR[k].st=1;VR[k].int=1}
 const book=bookX(L),x={...book,...(STATE.x[L.key]||{})};if(L.rms)x.rms=1;
 const net=L.c?parse(L.c):null,val=net&&valOf(L,x),keys=Object.keys(VR);
 const S={sel:Math.min(L.so||0,L.o.length-1),sw:L.sweep||keys.find(k=>x[k]!==undefined&&!VR[k].sw&&(VR[k].log||VR[k].t==='R'))||keys.find(k=>!VR[k].sw),view:L.view||(L.tr||L.pl||L.mf?'time':'sweep'),tq:L.tr?null:0,el:null};
 if(L.ac&&!L.view&&x.w!==undefined&&VR.w.log&&!L.sweep)S.sw='w';if(L.ac&&!L.view&&x.f!==undefined&&!L.sweep&&!L.mf)S.sw='f';
 const bk=srcName!=='P'&&L.id[0]!=='§',uid='L'+L.id.replace(/\W+/g,'_')+srcName;
 host.innerHTML=`<div class="lh"><span class="no">${srcName==='K'?'Karris':srcName==='A'?'A&amp;S':tr('Panel')} ${esc(L.id)}</span><h3>${esc(tr(L.t))}</h3></div><div class="two"><div class="lft"><p class="q">${rich(tr(L.q))}</p>${net?`<div class="scroll fig">${schematic(net,L).svg}</div><p class="mt" aria-live="polite">${tr('Tap any part to read its voltage, current and power.')}</p>`:''}<div class="pc"><div class="tabs"></div><div class="pl"></div></div></div>
 <div class="rgt"><div class="vars"></div><div class="btns"><button type="button" class="b rs">${tr(bk?'Book values':'Starting values')}</button><button type="button" class="b nw">${tr('New numbers')}</button>${(L.pr||[]).map((p,i)=>`<button type="button" class="b pr" data-i="${i}">${esc(tr(p[0]))}</button>`).join('')}${net?'<button type="button" class="b ed">'+tr('Open in builder')+'</button>':''}</div><div class="outs"></div>${L.note?`<p class="note"><b>${tr('Differs from the book.')}</b> ${rich(tr(L.note))}</p>`:''}<details class="how" open><summary>${tr('Method')}</summary><p></p></details></div></div>`;
 const vb=$('.vars',host);
 const unitOf=k=>{const q=VR[k];const p=pfx(q.v,q.u);return[p[0],p[1]+(q.u||'')]};
 const s2v=(k,p)=>{const q=VR[k];p/=1000;if(q.log){let v=q.lo*(q.hi/q.lo)**p;v=+v.toPrecision(3);return Math.abs(v/q.v-1)<.012?q.v:v}let v=q.lo+(q.hi-q.lo)*p;v=Math.round(v/q.st)*q.st;v=+v.toPrecision(8);if(Math.abs(v-q.v)<=q.st*.55)v=q.v;return Math.min(q.hi,Math.max(q.lo,v))};
 const v2s=(k,v)=>{const q=VR[k];return Math.round(1000*(q.log?Math.log(Math.max(v,1e-30)/q.lo)/Math.log(q.hi/q.lo):(v-q.lo)/(q.hi-q.lo)))};
 let h='';for(const k of keys){const q=VR[k];if(q.sw){h+=`<label class="sw"><input type="checkbox" id="${uid}${k}" data-k="${k}"> ${T`${vh(k)} closed`}</label>`;continue}const u=unitOf(k);h+=`<div class="var"><label for="${uid}${k}">${vh(k,q.lab)}</label><input type="range" min="0" max="1000" id="${uid}${k}" data-k="${k}"><span class="nb"><input type="number" step="any" id="${uid}${k}n" data-n="${k}" aria-label="${esc(tr(q.lab||k))}"><span>${esc(u[1])}</span></span></div>`}
 if(L.tr)h+=`<div class="var tc"><label for="${uid}_t">${tr('Time')} <i>t</i></label><input type="range" min="0" max="1000" id="${uid}_t" data-t="1"><span class="nb tr"></span></div>`;
 vb.innerHTML=h;
 const readX=()=>{for(const k of keys){const q=VR[k],e=document.getElementById(uid+k);if(q.sw){e.checked=!!x[k];continue}e.value=v2s(k,x[k]);const n=document.getElementById(uid+k+'n');if(document.activeElement!==n)n.value=+(x[k]/unitOf(k)[0]).toPrecision(5);e.setAttribute('aria-valuetext',F(x[k],q.u))}};
 let ghost=null,sol=null;const oc=o=>colOf(o[1]);
 const solveAt=y=>{let s=null;try{s=run(L,y);if(s&&L.pre)L.pre(s)}catch(e){s=null}return s};
 const ev=(o,s,t)=>{try{return L.tr?s.at(t,(r,tt)=>o[2](r,tt)):o[2](s)}catch(e){return NaN}};
 const mag=v=>v==null?NaN:typeof v==='string'?NaN:v.re!==undefined?v.abs:v;
 function outs(){const el=$('.outs',host),hid=STATE.test;const t=L.tr&&sol?S.tq*sol.T:0;let rows='';
  const row=(lab,u,v,i,cls='')=>`<div class="ro ${cls}${i===S.sel?' on':''}" data-i="${i??''}"><button type="button" class="on1" ${i==null?'disabled':''} ${i==null?'':`aria-pressed="${i===S.sel}" title="${tr('Plot this')}"`}>${nm(lab)}</button><span class="vl ${colOf(u)}t">${v}</span></div>`;
  if(!sol){el.innerHTML=`<p class="bad">${tr('No single solution at these values. A source is shorted, a current has nowhere to go, or a dependent source cancels the circuit. Move a slider.')}</p>`;return}
  L.o.forEach((o,i)=>{if(L.mf){sol.parts.forEach((p,k)=>{rows+=row(k?T`part at ${F(p.w,'rad/s')}`:T`${tr(o[0])} at DC`,o[1],hid?'?':F(o[2](p.s),o[1]),k?null:0)});return}
   const v=ev(o,sol,t);if(hid&&typeof v!=='string'&&!L.tr)rows+=`<form class="ro ask" data-i="${i}"><label for="${uid}a${i}">${nm(tr(o[0]))}${v&&v.re!==undefined?` <small>${tr('magnitude')}</small>`:''}</label><input id="${uid}a${i}" type="text" inputmode="text" autocomplete="off"><span>${esc(pfx(mag(v),o[1])[1]+o[1])}</span><button class="b" type="submit">${tr('Check')}</button><span class="fb" aria-live="polite"></span></form>`;
   else rows+=row(tr(o[0]),o[1],hid?'?':F(v,o[1]),i)});
  for(const k of L.k||[])rows+=row(tr(k[0]),k[1],hid?'?':F(k[2](x),k[1]),null,'kk');
  if(L.sup&&!hid&&!L.tr){const o=L.o[S.sel];for(const n of sol.src){const r=sol.only(n);rows+=row(T`due to ${n.replace(/^i/,'I').replace(/^v/,'V')} alone`,o[1],r?F(o[2](r),o[1]):'—',null,'kk')}}
  el.innerHTML=rows}
 function tabs(){const el=$('.tabs',host);const opt=keys.filter(k=>!VR[k].sw).map(k=>`<option value="${k}"${k===S.sw?' selected':''}>${esc(tr(VR[k].lab||(k==='w'?'ω':k)))}</option>`).join('');
  const b=(v,t)=>`<button type="button" data-v="${v}" aria-pressed="${S.view===v}">${t}</button>`;
  if(L.tr||L.mf){el.innerHTML=`<span class="sm">${tr(bk?'Solid: your values. Dashed: book values.':'Solid: your values. Dashed: starting values.')}</span>`;return}
  el.innerHTML=(L.pl?b('time',tr('Graph')):'')+b('sweep',tr('Sweep'))+(L.ac?b('db',tr('Decibels'))+b('time',tr('Waveform'))+b('ph',tr('Phasors')):'')+((S.view==='sweep'||S.view==='db')?` <label class="ag">${tr('against')} <select id="${uid}sw">${opt}</select></label>`:'')}
 function draw(){const el=$('.pl',host);if(STATE.test){el.innerHTML=`<p class="sm">${tr('The graph is hidden in test mode.')}</p>`;return}if(!sol){el.innerHTML='';return}
  const o=L.o[S.sel];
  if(L.tr){const same=L.o.filter(q=>q[1]===o[1]),X=sol.ts,ser=q=>sol.rd.map((r,i)=>q[2](r,sol.ts[i])),t=S.tq*sol.T;const order=[o,...same.filter(q=>q!==o)];const SS=order.map((q,i)=>({y:ser(q),c:oc(q),d:i>0}));if(ghost&&ghost.T){const g=X.map(tt=>tt<=ghost.T?ghost.at(tt,(r,w)=>o[2](r,w)):NaN);if(moved())SS.push({y:g,c:oc(o),ghost:1})}
   plot(el,{X,xu:'s',xl:'time',yu:o[1],S:SS,cur:t,curY:order.map(q=>ev(q,sol,t))});if(same.length>1)el.insertAdjacentHTML('beforeend',`<p class="sm">${T`Heavy line: ${nm(tr(o[0]))}. Light: ${order.slice(1).map(q=>nm(tr(q[0]))).join(', ')}.`}</p>`);return}
  if(L.mf){const w=Math.min(...sol.parts.filter(p=>p.w>0).map(p=>p.w)),X=lin(0,4*Math.PI/w,360),f=(s)=>X.map(t=>s.parts.reduce((a,p)=>{const v=o[2](p.s);return a+(v.re!==undefined?v.abs*Math.cos(p.w*t+v.deg/R2D):v)},0));const SS=[{y:f(sol),c:oc(o)}];if(moved()&&ghost)SS.push({y:f(ghost),c:oc(o),ghost:1});plot(el,{X,xu:'s',xl:'time',yu:o[1],S:SS});return}
  if(S.view==='time'&&L.pl){const q=L.pl(x),yu=q.Y[0][2];plot(el,{X:q.X,xu:q.xu,xl:q.xl||(q.xu==='rad'?'angle':q.xu==='T'?'periods':'time'),log:q.log,raw:q.raw,yu,S:q.Y.map((r,i)=>({y:r[1],c:i?'n':colOf(yu),d:i>0})),cur:q.cur,curY:q.cur!=null?q.Y.map(r=>{const i=q.X.findIndex(v=>v>=q.cur);return i<0?NaN:r[1][i]}):[]});if(q.Y.length>1)el.insertAdjacentHTML('beforeend',`<p class="sm">${T`Heavy line: ${nm(tr(q.Y[0][0]))}. Light: ${q.Y.slice(1).map(r=>nm(tr(r[0]))).join(', ')}.`}</p>`);return}
  if(S.view==='ph'){phasors(el,L.o.map(q=>({n:q[0],u:q[1],c:oc(q),v:q[2](sol)})).filter(q=>q.v&&q.v.re!==undefined));return}
  if(S.view==='time'){const w=sol.w||1,X=lin(0,4*Math.PI/w,240);const same=L.o.filter(q=>q[1]===o[1]&&q[2](sol)?.re!==undefined).slice(0,4);const lst=same.length?same:L.o.filter(q=>q[2](sol)?.re!==undefined).slice(0,1);if(!lst.length){el.innerHTML=`<p class="sm">${tr('This result is a single number, not a wave.')}</p>`;return}plot(el,{X,xu:'s',xl:'time',yu:lst[0][1],S:lst.map((q,i)=>{const v=q[2](sol);return{y:X.map(t=>v.abs*Math.cos(w*t+v.deg/R2D)),c:oc(q),d:q!==o&&i>0}})});if(lst.length>1)el.insertAdjacentHTML('beforeend',`<p class="sm">${T`Shown: ${lst.map(q=>nm(tr(q[0]))).join(', ')}.`}</p>`);return}
  /* sweep */
  const k=S.sw,q=VR[k],n=110,X=Array.from({length:n+1},(_,i)=>q.log?q.lo*(q.hi/q.lo)**(i/n):q.lo+(q.hi-q.lo)*i/n);const db=S.view==='db';
  const refv=y=>{const e=net&&net.els.find(e=>(e.t==='V'||e.t==='I')&&e.n[0]!=='_');return e?valOf(L,y)(e.n):1};
  const f=y0=>X.map(v=>{const y={...y0,[k]:q.int?Math.round(v):v},s=solveAt(y);if(!s)return NaN;let r;try{r=mag(o[2](s))}catch(e){r=NaN}return db?20*Math.log10(r/refv(y)):r});
  const y1=f(x),SS=[{y:y1,c:oc(o)}];if(moved())SS.push({y:f({...book,...(x.rms?{rms:1}:{})}),c:oc(o),ghost:1});let c=mag(o[2](sol));if(db)c=20*Math.log10(c/refv(x));
  if(typeof o[2](sol)==='string'){el.innerHTML='';return}
  plot(el,{X,log:q.log,xu:q.u,xl:q.lab||(k==='w'?'ω':k),yu:db?'dB':o[1],raw:db,S:SS,cur:x[k],curY:[c]})}
 const moved=()=>keys.some(k=>x[k]!==book[k]);
 function meter(){const el=$('.mt',host);if(!el)return;$$('.el',host).forEach(g=>g.classList.toggle('on',g.dataset.e===S.el));if(!S.el||!sol)return;if(STATE.test){el.textContent=tr('The meter is off in test mode.');return}const e=net.by[S.el];if(e.t==='O'){el.innerHTML=`<b>${tr('Op amp')}.</b> ${tr('It makes its output whatever it takes to keep its two inputs equal.')}`;return}
  const rd=L.tr?null:L.mf?sol.parts[0].s:sol;let v,i,p;try{if(e.t==='M'||e.t==='XM'){el.innerHTML=`<b>${tr('Coupling')}</b> ${F(val(e.n),'H')}`;return}if(L.tr){const t=S.tq*sol.T;v=sol.at(t,r=>r.v(e.n));i=sol.at(t,r=>r.i(e.n));p=v*i}else{v=rd.v(e.n);i=rd.i(e.n);p=rd.p(e.n)}}catch(err){return}
  const tiny=Math.abs(p)<1e-12;el.innerHTML=`<b>${vh(e.n)}</b> <span class="vt">${F(v,'V')}</span> · <span class="at">${F(i,'A')}</span> · <span class="pt1">${tiny?tr(L.ac?'no average power':'no power'):(q=>L.ac?(p>0?T`absorbs ${q} average`:T`delivers ${q} average`):p>0?T`absorbs ${q}`:T`delivers ${q}`)(F(Math.abs(p),'W'))}</span>${L.tr?' '+tr('at the cursor'):''}${L.mf?' '+tr('(DC part)'):''}`}
 let raf=0;const later=()=>{if(!raf)raf=requestAnimationFrame(()=>{raf=0;upd()})};
 function upd(){if(!host.isConnected)return;sol=solveAt(x);if(L.tr&&S.tq==null)S.tq=sol?(L.t0?Math.min(1,L.t0/sol.T):.2):.2;readX();if(net){paintVals(host,net,val,n=>L.sw?!!x[n]:!!(L.tr?(S.tq>0?net.by[n].val1:net.by[n].val):net.by[n].val))}
  if(L.tr&&sol){const e=document.getElementById(uid+'_t');e.value=Math.round(S.tq*1000);$('.tr',host).textContent=F(S.tq*sol.T,'s')}
  outs();draw();meter();const hp=$('.how p',host);hp.innerHTML=STATE.test?tr('Hidden in test mode.'):sol?(()=>{try{return rich(tr(L.h(sol,F))).replace(/-?Infinity/g,'∞').replace(/NaN/g,'—')+(!L.h.length&&moved()?` <span class="sm">${tr(bk?'Numbers quoted here are for the book’s values.':'Numbers quoted here are for the starting values.')}</span>`:'')}catch(e){return''}})():'';
  if(moved())STATE.x[L.key]={...x};else delete STATE.x[L.key]}
 vb.addEventListener('input',e=>{const d=e.target.dataset;if(d.k){x[d.k]=VR[d.k].sw?+e.target.checked:VR[d.k].int?Math.round(s2v(d.k,+e.target.value)):s2v(d.k,+e.target.value);if(!VR[d.k].sw&&!L.sweep&&!(L.ac&&(S.sw==='w'||S.sw==='f'))&&!L.view&&S.sw!==d.k){S.sw=d.k;tabs()}}else if(d.n){const v=+e.target.value*unitOf(d.n)[0];if(e.target.value===''||!isFinite(v))return;const q=VR[d.n];if(q.lo>=0&&v<0&&!q.sg)return;if((q.log||q.t==='C'||q.t==='L'||q.t==='Y')&&v<=0)return;x[d.n]=q.int?Math.max(q.lo,Math.min(q.hi,Math.round(v))):v}else if(d.t)S.tq=+e.target.value/1000;later()});
 host.addEventListener('click',e=>{const t=e.target.closest('button');const g=e.target.closest('.el');if(g){S.el=g.dataset.e;meter();return}if(!t)return;
  if(t.classList.contains('rs')){for(const k of keys)x[k]=book[k];later()}
  else if(t.classList.contains('pr')){Object.assign(x,book,L.pr[+t.dataset.i][1]);later()}
  else if(t.classList.contains('nw')){for(let n=0;n<12;n++){for(const k of keys){const q=VR[k];if(q.sw||q.log||k==='t'||q.int)continue;let v=book[k]*(.5+1.3*Math.random());v=Math.round(v/q.st)*q.st;x[k]=+Math.min(q.hi,Math.max(q.lo,v||q.v)).toPrecision(6)}const s=solveAt(x);if(s&&L.o.every(o=>L.tr||L.mf||typeof o[2](s)==='string'||isFinite(mag(o[2](s)))))break}later()}
  else if(t.classList.contains('ed'))toBuilder(L,x,n=>{const v=val(n);return v===v?v:1});
  else if(t.dataset.v){S.view=t.dataset.v;tabs();draw()}
  else if(t.classList.contains('on1')){S.sel=+t.parentNode.dataset.i;outs();draw()}});
 host.addEventListener('change',e=>{if(e.target.id===uid+'sw'){S.sw=e.target.value;draw()}else if(e.target.dataset.n)readX()});
 host.addEventListener('submit',e=>{e.preventDefault();const f=e.target,i=+f.dataset.i,o=L.o[i],v=mag(ev(o,sol,0)),p=pfx(v,o[1]),raw=$('input',f).value.trim().replace(/−/g,'-').replace(/,/g,'').replace(/[×x]\s*10\^?/i,'e').replace(/\s/g,''),a=/^-?[\d.]+\/[\d.]+$/.test(raw)?raw.split('/').reduce((m,n)=>m/n):parseFloat(raw),fb=$('.fb',f);if(!isFinite(a)){fb.textContent=tr('Type a number.');return}
  const tg=v/p[0],ok=Math.abs(a-tg)<=Math.max(.02*Math.abs(tg),1e-9);fb.className='fb '+(ok?'ok':'no');if(ok){fb.textContent=tr('Right.');STATE.done[L.key]=1;score()}else fb.textContent=Math.abs(a+tg)<=.02*Math.abs(tg)?tr('Right size, wrong sign. Check the reference direction.'):Math.abs(Math.abs(Math.log10(Math.abs(a/tg)))%3)<.01?tr('Off by a factor of a thousand. Check the prefix.'):tr('Not yet. Try again, or turn test mode off to see it.')});
 ghost=solveAt({...book,...(x.rms?{rms:1}:{})});tabs();upd();
 const lw={w:0};const ro=new ResizeObserver(()=>{if(!host.isConnected)return;const w=$('.pl',host).clientWidth;if(Math.abs(w-lw.w)>4){lw.w=w;draw()}});ro.observe($('.pl',host));
 const api={upd:()=>{tabs();upd()},stop:()=>ro.disconnect()};LIVE.push(api);return api}
const score=()=>{const n=Object.keys(STATE.done).length,e=$('#score');e.textContent=n?T`${n} right so far`:''};
