/* ---------- builder ---------- */
const B0={lines:['V v1 0,0 0,3 12 <','R R1 0,0 2,0 1k','R R2 2,0 2,3 2k','C C1 4,0 4,3 1u','w 2,0 4,0','w 0,3 4,3'],mode:'dc',w:1000,T:.01,ph:{},from:''};
let bs={tool:'sel',a:null,sel:null};
function toBuilder(L,x,val){const net=parse(L.c);const lines=L.c.split(';').map(l=>l.trim()).filter(Boolean).map(l=>{const k=l.split(/\s+/);if('wGTO'.includes(k[0])&&k[0].length===1||!net.by[k[1]])return l;const e=net.by[k[1]];if(e.t==='S')return L.sw?`S ${k[1]} ${k[2]} ${k[3]} ${x[e.n]?1:0} ${x[e.n]?1:0}`:l;const v=String(+(+val(e.n)).toPrecision(8));if(e.t==='M'||e.t==='XM')k[4]=v;else k[4]=v;return k.join(' ')}).map(l=>l.replace(/\b_([a-z])\b/g,'test_$1'));
 const ph={};for(const k in L.ph||{})ph[k]=typeof L.ph[k]==='string'?x[L.ph[k]]:L.ph[k];
 let T=.01;if(L.tr)T=typeof L.tr.T==='function'?L.tr.T(x):L.tr.T;STATE.b={lines,mode:L.ac?'ac':L.tr?'step':'dc',w:L.ac?(x.w??(x.f?2*Math.PI*x.f:1)):1000,T,ph,from:[L.id,L.t]};bs={tool:'sel',a:null,sel:null};location.hash='builder';if(location.hash==='#builder')route()}
function builder(host){
 const b=STATE.b||(STATE.b=JSON.parse(JSON.stringify(B0)));
 const TOOLS=[['sel','Select'],['w','Wire'],['R','Resistor'],['V','Voltage source'],['I','Current source'],['C','Capacitor'],['L','Inductor'],['S','Switch'],['O','Op amp'],['G','Ground'],['E','Dependent V'],['F','Dependent I']],DEF={R:'1k',V:'10',I:'1m',C:'1u',L:'10m',S:'0 1',E:'2',F:'2'};
 host.innerHTML=`<div class="wrap bl"><h2>${tr('Circuit builder')}</h2><p class="lead">${tr('Draw most other circuits from either book here, or one of your own. Pick a part, tap where it starts, then tap where it ends. Select a part to change it.')}</p><p class="sm fr"></p>
 <div class="tools" role="group" aria-label="${tr('Parts')}">${TOOLS.map(t=>`<button type="button" class="b" data-tool="${t[0]}">${tr(t[1])}</button>`).join('')}</div>
 <p class="hint" aria-live="polite"></p><div class="scroll board"></div>
 <div class="bg"><div class="ed"></div><div class="md"><div class="seg" role="group" aria-label="${tr('Kind of analysis')}"><button type="button" data-m="dc">DC</button><button type="button" data-m="ac">${tr('AC phasors')}</button><button type="button" data-m="step">${tr('Switch on at t = 0')}</button></div><div class="mp"></div></div></div>
 <div class="res"></div><div class="pl bp"></div>
 <div class="btns"><button type="button" class="b" data-act="undo">${tr('Undo')}</button><button type="button" class="b" data-act="clear">${tr('Clear')}</button><button type="button" class="b" data-act="sample">${tr('Load the sample')}</button></div>
 <details class="nt"><summary>${tr('Edit as text')}</summary><p class="sm">${tr('One part per line: type, name, start, end, value. Example: <code>R R1 0,0 2,0 4.7k</code>. <code>M M1 L1 L2 5m</code> couples two coils, dots at their starts. <code>E e1 a b 5 i:R2</code> is 5 times the current in R2.')}</p><textarea id="btext" rows="10" spellcheck="false" aria-label="Netlist"></textarea></details></div>`;
 const undo=[];const push=()=>{undo.push(JSON.stringify(b.lines));if(undo.length>60)undo.shift()};
 const f=p=>p.map(v=>+v.toFixed(2)).join();let net,box;
 const find=n=>b.lines.findIndex(l=>l.split(/\s+/)[1]===n&&!/^[wGT]\s/.test(l));
 const newName=t=>{const pre={V:'v',I:'i',E:'e',F:'f',O:'o'}[t]||t;let i=1;while(find(pre+i)>=0)i++;return pre+i};
 function render(){
  const txt=b.lines.join(';');let err='';try{net=parse(txt)}catch(e){err=T`One line of the text can’t be read: ${e.message}`}
  $$('[data-tool]',host).forEach(t=>t.setAttribute('aria-pressed',t.dataset.tool===bs.tool));$$('[data-m]',host).forEach(t=>t.setAttribute('aria-pressed',t.dataset.m===b.mode));
  $('.fr',host).textContent=b.from?T`Loaded from ${Array.isArray(b.from)?b.from[0]+', '+tr(b.from[1]):b.from}`:'';
  const one=bs.tool==='O'||bs.tool==='G';$('.hint',host).textContent=bs.tool==='sel'?tr('Tap a part to select it.'):one?(bs.tool==='O'?tr('Tap where the − input goes. The + input sits one square below.'):tr('Tap a point to ground it.')):bs.a?tr('Now tap the end point.'):bs.tool==='V'||bs.tool==='E'?tr('Tap the + end first.'):bs.tool==='I'||bs.tool==='F'?tr('Tap where the arrow starts.'):tr('Tap the start point.');
  if(err){$('.res',host).innerHTML=`<p class="bad">${esc(err)}</p>`;return}
  let mx=9,my=4,nx=0,ny=0;const see=p=>{mx=Math.max(mx,p[0]);my=Math.max(my,p[1]);nx=Math.min(nx,p[0]);ny=Math.min(ny,p[1])};for(const e of net.els)if(e.a){see(e.a);see(e.b);if(e.c)see(e.c)}net.wires.flat().forEach(see);
  nx=Math.floor(nx)-1;ny=Math.floor(ny)-1;mx=Math.ceil(mx)+1;my=Math.ceil(my)+1;box=[nx*U-24,ny*U-24,mx*U+24,my*U+24];let g='';for(let i=nx;i<=mx;i++)for(let j=ny;j<=my;j++)g+=`<circle class="gd" cx="${i*U}" cy="${j*U}" r="2"/>`;
  $('.board',host).innerHTML=schematic(net,{},{sel:bs.sel,box,pre:g,post:bs.a?`<circle class="ga" cx="${bs.a[0]*U}" cy="${bs.a[1]*U}" r="8"/>`:''}).svg;const sv=$('.board svg',host);sv.style.maxWidth='none';sv.style.minWidth=Math.min(760,(mx-nx)*46)+'px';sv.style.width='100%';sv.style.maxHeight='640px';
  paintVals($('.board',host),net,n=>net.by[n].val,n=>b.mode==='step'?!!net.by[n].val1:!!net.by[n].val);
  if(document.activeElement!==$('#btext'))$('#btext').value=b.lines.join('\n');
  edit();results()}
 function edit(){const el=$('.ed',host),e=bs.sel&&net.by[bs.sel];if(!e){el.innerHTML=`<p class="sm">${tr('Nothing selected.')}</p>`;return}
  const q=b.lines[find(e.n)]?.split(/\s+/)||[];const others=net.els.filter(o=>o.n!==e.n&&o.a&&o.t!=='O');const vi=e.t==='M'||e.t==='XM'?4:4;
  el.innerHTML=`<div class="erow"><b>${vh(e.n)}</b>${e.t==='O'?'':e.t==='S'?`<label class="sw"><input type="checkbox" id="bs0" ${e.val?'checked':''}> ${tr('closed before')}</label><label class="sw"><input type="checkbox" id="bs1" ${e.val1?'checked':''}> ${tr('closed after')}</label>`:`<label>${tr('Value')} <input id="bval" type="text" value="${esc(q[vi]||'')}" autocomplete="off"></label><span class="sm">${UNIT[e.t]||'×'} ${tr('(use k, M, m, u, n, p)')}</span>`}${(e.t==='V'||e.t==='I')&&b.mode==='ac'?`<label>${tr('Angle')} <input id="bph" type="number" step="any" value="${b.ph[e.n]||0}"></label>`:''}${e.ctl?`<label>${tr('times the')} <select id="bcq"><option value="i"${e.ctl[0]==='i'?' selected':''}>${tr('current in')}</option><option value="v"${e.ctl[0]==='v'?' selected':''}>${tr('voltage across')}</option></select></label><select id="bce" aria-label="${tr('Controlling part')}">${others.map(o=>`<option${o.n===e.ctl[1]?' selected':''}>${esc(o.n)}</option>`).join('')}</select>`:''}${e.a&&e.t!=='O'?'<button type="button" class="b" data-act="flip">'+tr('Swap ends')+'</button>':''}<button type="button" class="b" data-act="del">${tr('Delete')}</button></div>`}
 function results(){const el=$('.res',host),mp=$('.mp',host);
  mp.innerHTML=b.mode==='ac'?`<label>${tr('Frequency')} ω <input id="bw" type="number" step="any" value="${+(+b.w).toPrecision(6)}"> rad/s</label>`:b.mode==='step'?`<label>${tr('Show the first')} <input id="bT" type="number" step="any" value="${+(b.T*1e3).toPrecision(6)}"> ms</label>`:'';
  const pl=$('.bp',host);pl.innerHTML='';const c=b.lines.join(';'),parts=net.els.filter(e=>e.a&&e.t!=='O');if(!parts.length){el.innerHTML=`<p class="sm">${tr('Add a source and a resistor to begin.')}</p>`;return}
  const swd=net.els.some(e=>e.t==='S'&&e.val!==e.val1);const L={c,ac:b.mode==='ac'?1:0,ph:b.ph};if(b.mode==='step')L.tr={T:b.T,zero:!swd};
  let s=null;try{s=run(L,{w:b.w})}catch(e){s=null}
  if(!s){el.innerHTML=`<p class="bad">${tr('No solution yet. Look for a loose end, a shorted source, or a current source with nowhere to push.')}</p>`;return}
  const rd=b.mode==='step'?s.rd[s.rd.length-1]:s;let h=`<div class="scroll"><table><thead><tr><th class="name">${tr('Part')}</th><th>${tr('Voltage')}</th><th>${tr('Current')}</th><th>${tr(b.mode==='ac'?'Average power':'Power absorbed')}</th></tr></thead><tbody>`;
  for(const e of parts)h+=`<tr data-e="${esc(e.n)}"${bs.sel===e.n?' class="on"':''}><td class="name">${vh(e.n)}</td><td class="vt">${F(rd.v(e.n),'V')}</td><td class="at">${F(rd.i(e.n),'A')}</td><td class="pt1">${F(rd.p(e.n),'W')}</td></tr>`;
  el.innerHTML=h+`</tbody></table></div><p class="sm">${b.mode==='step'?T`Values at ${F(s.T,'s')}. ${tr(swd?'Switches move at t = 0 after a long wait.':'Everything starts from zero and the sources come on at t = 0.')} Select a part to plot it.`:b.mode==='ac'?tr('Peak values and angles. Power is ½·V·I·cos θ.'):tr('Voltage is from the start point to the end point of each part. Negative power means it delivers.')}</p>`;
  if(b.mode==='step'){const e=net.by[bs.sel]&&net.by[bs.sel].t!=='O'?net.by[bs.sel]:parts.find(e=>e.t==='C'||e.t==='L')||parts[0];const q=e.t==='L'||e.t==='I'?'i':'v';plot(pl,{X:s.ts,xu:'s',xl:'time',yu:q==='i'?'A':'V',S:[{y:s.rd.map(r=>r[q](e.n)),c:q==='i'?'a':'v'}],cur:null});pl.insertAdjacentHTML('beforeend',`<p class="sm">${q==='i'?T`Current in ${vh(e.n)}`:T`Voltage across ${vh(e.n)}`}</p>`)}
  else if(b.mode==='ac')phasors(pl,parts.slice(0,8).flatMap(e=>[{n:'V '+e.n,u:'V',c:'v',v:s.v(e.n)},{n:'I '+e.n,u:'A',c:'a',v:s.i(e.n)}]).filter(i=>!bs.sel||i.n.endsWith(' '+bs.sel)))}
 host.onclick=e=>{const t=e.target.closest('button');
  if(t){if(t.dataset.tool){bs.tool=t.dataset.tool;bs.a=null;bs.sel=null;render()}else if(t.dataset.m){b.mode=t.dataset.m;render()}else if(t.dataset.act){const a=t.dataset.act;if(a==='undo'){const u=undo.pop();if(u)b.lines=JSON.parse(u);bs.sel=null}else{push();if(a==='clear'){b.lines=[];b.from='';bs={tool:'w',a:null,sel:null}}else if(a==='sample'){Object.assign(b,JSON.parse(JSON.stringify(B0)));bs.sel=null}else if(a==='del'){const i=find(bs.sel);b.lines.splice(i,1);b.lines=b.lines.filter(l=>!l.split(/\s+/).slice(2).some(w=>w===bs.sel||w.endsWith(':'+bs.sel)));bs.sel=null}else if(a==='flip'){const i=find(bs.sel),k=b.lines[i].split(/\s+/);[k[2],k[3]]=[k[3],k[2]];b.lines[i]=k.join(' ')}}render()}return}
  const row=e.target.closest('tr[data-e]');if(row){bs.sel=row.dataset.e;bs.tool='sel';render();return}
  const sv=e.target.closest('.board svg');if(!sv)return;
  if(bs.tool==='sel'){const g=e.target.closest('.el');bs.sel=g?g.dataset.e:null;render();return}
  const m=sv.getScreenCTM().inverse(),q=new DOMPoint(e.clientX,e.clientY).matrixTransform(m);let p=[q.x/U,q.y/U];let best=.32,hit=null;const pts=[...net.els.flatMap(o=>o.a?[o.a,o.b,o.c].filter(Boolean):[]),...net.wires.flat()];for(const c of pts){const d=Math.hypot(c[0]-p[0],c[1]-p[1]);if(d<best){best=d;hit=c}}p=hit?[...hit]:p.map(Math.round);
  const T=bs.tool;if(T==='G'){push();b.lines.push('G '+f(p));render();return}if(T==='O'){push();b.lines.push(`O ${newName('O')} ${f(p)}`);render();return}
  if(!bs.a){bs.a=p;render();return}if(f(bs.a)===f(p)){bs.a=null;render();return}
  push();if(T==='w'){const c=[bs.a];if(bs.a[0]!==p[0]&&bs.a[1]!==p[1]){const on=(q,m,n)=>Math.abs((n[0]-m[0])*(q[1]-m[1])-(n[1]-m[1])*(q[0]-m[0]))<1e-6&&(q[0]-m[0])*(q[0]-n[0])<=1e-9&&(q[1]-m[1])*(q[1]-n[1])<=1e-9,hits=k=>pts.filter(q=>f(q)!==f(bs.a)&&f(q)!==f(p)&&(on(q,bs.a,k)||on(q,k,p))).length;/* take the corner that touches fewer existing joints */const k1=[p[0],bs.a[1]],k2=[bs.a[0],p[1]];c.push(hits(k2)<hits(k1)?k2:k1)};c.push(p);b.lines.push('w '+c.map(f).join(' '));bs.a=null}else{const n=newName(T);let ctl='';if(T==='E'||T==='F'){const r=net.els.find(o=>o.t==='R');if(!r){undo.pop();bs.a=null;render();$('.hint',host).textContent=tr('Add a resistor first, so the source has something to follow.');return}ctl=' i:'+r.n}b.lines.push(`${T} ${n} ${f(bs.a)} ${f(p)} ${DEF[T]}${ctl}`);bs.a=null;bs.sel=n}render()};
 host.onchange=e=>{const t=e.target,i=bs.sel?find(bs.sel):-1,k=i>=0?b.lines[i].split(/\s+/):null;
  if(t.id==='bval'){try{num(t.value.trim().replace('µ','u').replace(',','.'))}catch(_){t.setAttribute('aria-invalid','true');return}push();k[4]=t.value.trim().replace('µ','u').replace(',','.');b.lines[i]=k.join(' ')}
  else if(t.id==='bs0'||t.id==='bs1'){push();k[4]=$('#bs0').checked?1:0;k[5]=$('#bs1').checked?1:0;b.lines[i]=k.slice(0,6).join(' ')}
  else if(t.id==='bcq'||t.id==='bce'){push();k[5]=$('#bcq').value+':'+$('#bce').value;b.lines[i]=k.join(' ')}
  else if(t.id==='bph')b.ph[bs.sel]=+t.value;else if(t.id==='bw'){if(+t.value>0)b.w=+t.value}else if(t.id==='bT'){if(+t.value>0)b.T=+t.value/1e3}
  else if(t.id==='btext'){push();b.lines=t.value.split(/[\n;]/).map(s=>s.trim()).filter(Boolean);bs.sel=null}else return;render()};
 render()}
/* ---------- figure 1: the bench ---------- */
let stopFig=[];
function onSeen(el,cb){let on=false,raf=0,last=0;const go=t=>{const dt=last?Math.min((t-last)/1000,1/30):1/60;last=t;const more=cb(dt);raf=on&&more!==false?requestAnimationFrame(go):0;if(!raf)last=0};const kick=()=>{if(on&&!raf)raf=requestAnimationFrame(go)};const io=new IntersectionObserver(e=>{on=e[e.length-1].isIntersecting;if(on)kick();else{cancelAnimationFrame(raf);raf=0;last=0}},{rootMargin:'100px 0px'});io.observe(el);stopFig.push(()=>{on=false;cancelAnimationFrame(raf);io.disconnect()});return kick}
const calm=()=>matchMedia('(prefers-reduced-motion:reduce)').matches;
function bench(host){const m=FIGM,P=m.P,s={V:120,R1:70,R2:50},q={V:0,R1:70,R2:50},nd=[0,1,2].map(()=>({x:0,v:0}));let ph=0;
 host.innerHTML=`<div class="card iso" data-theme="light">${FIG1}<div class="panel">${[['V','Supply voltage','V',0,120],['R1','Resistor R₁','Ω',20,100],['R2','Resistor R₂','Ω',20,100]].map(c=>`<div class="ctl"><label for="f1${c[0]}">${tr(c[1])}</label><output id="f1${c[0]}o"></output><input type="range" id="f1${c[0]}" data-k="${c[0]}" min="${c[3]}" max="${c[4]}" step="1" value="${s[c[0]]}"></div>`).join('')}<p class="say" aria-live="polite"></p></div></div>`;
 const g=i=>$('#'+i,host),len=m.X1-m.X0-24,xa=r=>m.X0+12+len*r/100,xb=r=>m.X1-12-len*r/100,flow=$$('.flow',host),heat=[$('#rat .heat',host),$('#rbt .heat',host)],lc=g('lcdt0');
 lc.removeAttribute('transform');lc.innerHTML=`<text class="lcdt" transform="${K.sideMatrix([-88,-45],23,P,'right')}" text-anchor="middle"></text>`;const lt=$('.lcdt',host);
 const FS=[3,120,200];const ptr=(id,c,z,r0,r1,a)=>g(id).setAttribute('d',K.lineOnTop([c[0]+Math.sin(a)*-r0,c[1]+Math.cos(a)*r0],[c[0]+Math.sin(a)*r1,c[1]-Math.cos(a)*r1],z,P));
 const calc=()=>{const i=s.V/(s.R1+s.R2);return[i,i*s.R2,i*i*s.R2]};
 const text=()=>{const[i,v,p]=calc();for(const k of['V','R1','R2'])g('f1'+k+'o').textContent=s[k]+(k==='V'?' V':' Ω');$('.say',host).innerHTML=T`<span class="at">i = ${s.V}/(${s.R1} + ${s.R2}) = ${F(i,'A')}</span>. R₂ gets <span class="vt">${F(v,'V')}</span> and turns <span class="pt1">${F(p,'W')}</span> into heat.`;lt.textContent=s.V+' V'};
 const kick=onSeen(host,dt=>{const c=calm(),e=c?1:1-Math.exp(-dt/.12);let mv=false;for(const k in s){q[k]+=(s[k]-q[k])*e;if(Math.abs(s[k]-q[k])>.02)mv=true;else q[k]=s[k]}
  g('raw').setAttribute('transform',K.translateAlong(P,[xa(q.R1),0,0]));g('rbw').setAttribute('transform',K.translateAlong(P,[xb(q.R2),0,0]));
  ptr('kn1',m.KN,m.ZT+13,-3,11.5,-Math.PI*.75+Math.PI*1.5*q.V/120);
  const w=calc();nd.forEach((n,i)=>{const t=w[i]/FS[i];if(c){n.x=t;n.v=0}else for(let j=0;j<4;j++){n.v+=((t-n.x)*150-n.v*15)*dt/4;n.x+=n.v*dt/4}if(Math.abs(t-n.x)>.0004||Math.abs(n.v)>.001)mv=true;ptr('nd'+i,[m.MX[i],m.MY],m.MZ+1.8,6,m.MR-5,m.A0+m.AS*Math.max(-.02,Math.min(1.03,n.x)))});
  heat[0].style.opacity=Math.min(.8,w[0]**2*s.R1/190);heat[1].style.opacity=Math.min(.8,w[2]/190);
  if(!c){ph=(ph+w[0]*dt*26)%9;flow.forEach(f=>f.style.strokeDashoffset=-ph)}return mv||(!c&&w[0]>0)});
 host.addEventListener('input',e=>{const k=e.target.dataset.k;if(k){s[k]=+e.target.value;text();kick()}});
 let dg=null;const sv=$('svg',host);sv.addEventListener('pointerdown',e=>{const t=e.target.closest('.grab');if(!t)return;dg={k:t.id==='raw'?'R1':'R2',x:e.clientX,y:e.clientY,r:s[t.id==='raw'?'R1':'R2']};sv.setPointerCapture(e.pointerId);e.preventDefault()});
 sv.addEventListener('pointermove',e=>{if(!dg)return;const sc=760/sv.getBoundingClientRect().width,d=((e.clientX-dg.x)*m.u[0]+(e.clientY-dg.y)*m.u[1])*sc/(m.u[0]**2+m.u[1]**2);const r=dg.r+(dg.k==='R1'?1:-1)*d/len*100;s[dg.k]=Math.round(Math.max(20,Math.min(100,r)));g('f1'+dg.k).value=s[dg.k];text();kick()});
 for(const n of['pointerup','pointercancel'])sv.addEventListener(n,()=>dg=null);text()}
/* ---------- figure 2: the turntable ---------- */
function turntable(host){const m=FIGM,P=m.Q,C=m.C,s={R:8,L:30,C:800,f:60},A={th:.7,lag:0,li:0};let run1=!calm();
 host.innerHTML=`<div class="card iso" data-theme="light">${FIG2}<div class="panel">${[['R','Resistance R','Ω',2,20,1],['f','Frequency f','Hz',10,120,1],['L','Inductance L','mH',0,60,1],['C','Capacitance C','µF',100,2000,20]].map(c=>`<div class="ctl"><label for="f2${c[0]}">${tr(c[1])}</label><output id="f2${c[0]}o"></output><input type="range" id="f2${c[0]}" data-k="${c[0]}" min="${c[3]}" max="${c[4]}" step="${c[5]}" value="${s[c[0]]}"></div>`).join('')}<p class="say wide" aria-live="polite"></p><button type="button" class="b tg">${tr(run1?'Pause':'Turn')}</button></div></div>`;
 const g=i=>$('#'+i,host),un={R:' Ω',f:' Hz',L:' mH',C:' µF'};
 const calc=()=>{const w=2*Math.PI*s.f,X=w*s.L*1e-3-1e6/(w*s.C);return{X,z:Math.hypot(s.R,X),a:Math.atan2(X,s.R)}};
 const text=()=>{const c=calc();for(const k in s)g('f2'+k+'o').textContent=s[k]+un[k];const d=c.a*R2D;$('.say',host).innerHTML=`Z = ${s.R} ${c.X<0?'−':'+'} j${Math.abs(c.X).toFixed(1)} Ω. `+(Math.abs(d)<2?tr('The two reactances cancel: the arms line up. This is resonance.'):(d>0?T`The <span class="at">current</span> lags the <span class="vt">voltage</span> by ${d.toFixed(0)}°. The coil wins.`:T`The <span class="at">current</span> leads the <span class="vt">voltage</span> by ${(-d).toFixed(0)}°. The capacitor wins.`))};
 const arm=(len,a,z,cls)=>{const c=Math.cos(a),n=Math.sin(a),p=(x,y)=>[C[0]+x*c-y*n,C[1]-(x*n+y*c)];const sh=[[-9,-2],[len-9,-2],[len-9,-5],[len,0],[len-9,5],[len-9,2],[-9,2]].map(q=>p(...q));return`<g class="${cls}">${K.solidSvg(K.extrude(sh,z,2.6,P,{convex:false}),{tone:'hi'})}</g>`};
 const kick=onSeen(host,dt=>{const c=calc(),e=calm()?1:1-Math.exp(-dt/.18);A.lag+=(c.a-A.lag)*e;const tl=Math.max(12,62*s.R/c.z);A.li=A.li?A.li+(tl-A.li)*e:tl;if(run1)A.th=(A.th+dt*.9)%(2*Math.PI);
  const ti=A.th-A.lag;g('arms').innerHTML=arm(62,A.th,8.5,'pred')+arm(A.li,ti,13,'pblue');
  g('mo').setAttribute('d',K.lineOnTop([m.MO[0],m.MO[1]],[m.MO[0]+6.2*Math.cos(-A.th*8),m.MO[1]+6.2*Math.sin(-A.th*8)],17.6,P));
  const put=(id,len,a,y,z)=>{const x=C[0]+len*Math.cos(a),yy=C[1]-len*Math.sin(a);g('cr'+id).setAttribute('transform',K.translateAlong(P,[x,0,0]));g('lk'+id).setAttribute('d',K.segment([x,yy,z],[x,y-9,8],P))};put('V',62,A.th,m.YV,9.8);put('I',A.li,ti,m.YI,14.3);
  return run1||Math.abs(c.a-A.lag)>.002||Math.abs(tl-A.li)>.05});
 host.addEventListener('input',e=>{const k=e.target.dataset.k;if(k){s[k]=+e.target.value;text();kick()}});$('.tg',host).addEventListener('click',e=>{run1=!run1;e.target.textContent=tr(run1?'Pause':'Turn');kick()});text()}
/* ---------- pages ---------- */
const chTitle=c=>`${c.n}. ${tr(c.name)}`;
function chapter(c){const v=$('#view');const src=c.src==='K'?T`Karris, chapter ${c.n}`+(c.more?' + Alexander &amp; Sadiku':''):c.src==='A'?T`Alexander &amp; Sadiku, chapter ${c.labs[0].id.split('.')[0]}`:tr('Our own problems, from control panel work');
 v.innerHTML=`<section class="chh"><div class="wrap"><p class="srcl">${src}</p><h2>${esc(tr(c.name))}</h2></div></section>
 <section class="wrap ideas">${c.ideas.map(i=>`<div><h3>${esc(tr(i[0]))}</h3><p>${esc(tr(i[1]))}</p>${i[2]?`<p class="m">${esc(tr(i[2]))}</p>`:''}</div>`).join('')}</section>${c.warn?`<div class="wrap"><p class="note">${esc(tr(c.warn))}</p></div>`:''}
 ${c.fig?`<section class="wrap figsec"><div class="ftx"><h3>${tr(c.fig===1?'The same circuit on a bench':'Why a rotating arm?')}</h3><p>${tr(c.fig===1?'The charge moves round one loop, so the ammeter reads the same wherever you put it. Slide a wiper and watch how the voltage shares out.':'A phasor is an arm on a turntable. Its shadow on the straight rail is the wave you see on a scope. Voltage and current turn together at the same speed, so the angle between them never changes. That angle and the two lengths are all a phasor keeps.')}</p></div><div class="fg"></div></section>`:''}
 <section class="wrap modeb"><h2>${c.src==='K'?(c.more?T`All ${c.count} problems, and ${c.more} more`:T`All ${c.count} problems`):c.src==='A'?tr('Selected problems'):T`${c.labs.length} problems`}</h2><div class="seg" role="group" aria-label="${tr('Mode')}"><button type="button" data-t="0">${tr('Explore')}</button><button type="button" data-t="1">${tr('Test me')}</button></div><p class="sm mdt"></p></section>
 <div class="labs">${c.labs.map((l,i)=>`<article class="lab" id="p-${l.id.replace(/\W+/g,'-').toLowerCase()}" data-i="${i}"><div class="wrap in" style="min-height:560px"></div></article>`).join('')}</div>
 <section class="quiz"><div class="wrap"><h2>${tr('Quick checks')}</h2>${c.quiz.map((q,i)=>`<fieldset data-q="${i}"><legend>${esc(tr(q[0]))}</legend><div class="opts">${q[1].map((o,j)=>`<button type="button" class="b" data-o="${j}">${esc(tr(o))}</button>`).join('')}</div><p class="fb" aria-live="polite"></p></fieldset>`).join('')}
 <p class="nx">${c.n<CH.length?`<a href="#ch-${c.n+1}">${T`Next: ${esc(tr(CH[c.n].name))}`}</a>`:`<a href="#builder">${tr('Next: build your own circuit')}</a>`}</p></div></section>`;
 if(c.fig===1)bench($('.fg'));if(c.fig===2)turntable($('.fg'));
 const setT=()=>{$$('[data-t]').forEach(b=>b.setAttribute('aria-pressed',(b.dataset.t==='1')===STATE.test));$('.mdt').textContent=tr(STATE.test?'Results are hidden. Work each one out and type it in; within 2% counts. Press New numbers for a fresh version.':c.src==='P'?'Move any slider and the results, graph and method follow. The dashed curve stays at the starting values.':'Move any slider and the results, graph and method follow. The dashed curve stays at the book’s values.')};setT();
 $('.modeb').addEventListener('click',e=>{const t=e.target.closest('[data-t]');if(!t)return;STATE.test=t.dataset.t==='1';setT();LIVE.forEach(l=>l.upd())});
 const io=new IntersectionObserver(es=>{for(const e of es)if(e.isIntersecting){io.unobserve(e.target);const L=c.labs[+e.target.dataset.i],h=$('.in',e.target);h.style.minHeight='';makeLab(L,h,L.src||c.src)}},{rootMargin:'700px 0px'});$$('.lab').forEach(l=>io.observe(l));stopFig.push(()=>io.disconnect());
 $('.quiz').addEventListener('click',e=>{const b=e.target.closest('[data-o]');if(!b)return;const f=b.closest('fieldset'),q=c.quiz[+f.dataset.q],ok=+b.dataset.o===q[2];$$('[data-o]',f).forEach(x=>x.removeAttribute('data-r'));b.dataset.r=ok?'ok':'no';const p=$('.fb',f);p.className='fb '+(ok?'ok':'no');p.textContent=ok?tr('Right.')+' '+tr(q[3]):tr('Not that one. Try again.');if(ok){STATE.done['q'+c.n+'-'+f.dataset.q]=1;score()}})}
function route(){const h=location.hash.slice(1)||'start';stopFig.forEach(f=>f());stopFig=[];LIVE.forEach(l=>l.stop());LIVE=[];const m=/^ch-(\d+)$/.exec(h),n=m?+m[1]:0;
 $('#start').hidden=!!(n||h==='builder');const v=$('#view');v.innerHTML='';v.onclick=v.onchange=null;
 if(n>=1&&n<=CH.length)chapter(CH[n-1]);else if(h==='builder')builder(v);else bench($('#fig1'));
 $$('nav a').forEach(a=>{const on=a.getAttribute('href')==='#'+(n?'ch-'+n:h==='builder'?'builder':'start');on?a.setAttribute('aria-current','page'):a.removeAttribute('aria-current');if(on){const w=a.parentNode;w.scrollLeft=a.offsetLeft-w.clientWidth/2+a.clientWidth/2}});scrollTo(0,0)}
const LNAME={en:'English',es:'Español',pt:'Português',tl:'Tagalog'};let still=null;
function menus(){
 if(!still)still=$$('#start h1,#start h2,#start h3,#start p').map(e=>[e,e.innerHTML.trim()]);
 for(const[e,h]of still)e.innerHTML=tr(h);
 document.documentElement.lang=LANG==='tl'?'fil':LANG;document.title=tr('Circuit analysis, live');$('nav').setAttribute('aria-label',tr('Chapters'));const q=$('#lang');q.setAttribute('aria-label',tr('Language'));q.innerHTML=Object.keys(LNAME).filter(k=>k==='en'||DICT[k]).map(k=>`<option value="${k}"${k===LANG?' selected':''}>${LNAME[k]}</option>`).join('');
 $('#toc').innerHTML=CH.map(c=>`<li><a href="#ch-${c.n}"><b>${c.n}</b><span>${esc(tr(c.name))}<small>${c.src==='A'?T`${c.labs.length} selected`:c.more?T`${c.count} problems + ${c.more}`:T`${c.src==='K'?c.count:c.labs.length} problems`}</small></span></a></li>`).join('');
 $('nav .row').innerHTML=`<a href="#start">${tr('Start')}</a>`+CH.map(c=>`<a href="#ch-${c.n}">${esc(chTitle(c))}</a>`).join('')+`<a href="#builder">${tr('Circuit builder')}</a>`;score()}
function setLang(l){/* keep the reader at the same problem */const y=$$('.lab').find(a=>a.getBoundingClientRect().bottom>120),id=y&&y.getBoundingClientRect().top<innerHeight*.6?y.id:'';LANG=STATE.lang=LNAME[l]?l:'en';menus();route();if(id)document.getElementById(id).scrollIntoView();save()}

function start(d){if(d&&d.x)Object.assign(STATE,d);else try{const q=JSON.parse(localStorage.getItem('circuits-lesson')||'null');if(q){STATE.done=q.done||{};STATE.b=q.b||null;STATE.lang=q.lang}}catch(e){}
 LANG=LNAME[STATE.lang]&&(STATE.lang==='en'||DICT[STATE.lang])?STATE.lang:'en';menus();$('#lang').addEventListener('change',e=>setLang(e.target.value));addEventListener('hashchange',route);route()}
window.__sch=()=>CH.flatMap(c=>c.labs).filter(L=>L.c).map(L=>[L.id,(()=>{const d=document.createElement('div'),net=parse(L.c),x=bookX(L);d.innerHTML=schematic(net,L).svg;paintVals(d,net,valOf(L,x),n=>L.sw?!!x[n]:!!net.by[n].val);return d.innerHTML})()]);
{const seen=new Set();for(const c of CH)for(const l of c.labs){l.key=seen.has(l.id)?(l.src||c.src)+l.id:l.id;seen.add(l.id)}}
CH.forEach(c=>c.more=c.src==='K'?c.labs.filter(l=>l.src).length:0);CH.forEach(c=>c.count=c.labs.reduce((a,l)=>a+(l.src||/^5\.3b/.test(l.id)?0:l.id.split(',').length),0));
const save=()=>{try{localStorage.setItem('circuits-lesson',JSON.stringify({done:STATE.done,b:STATE.b,lang:STATE.lang}))}catch(e){}};addEventListener('pagehide',save);addEventListener('visibilitychange',save);
window.claude?.hot?.snapshot?.(()=>JSON.parse(JSON.stringify(STATE)));
window.claude?.hot?.ready?window.claude.hot.ready(start):start(window.claude?.hot?.data??{});
