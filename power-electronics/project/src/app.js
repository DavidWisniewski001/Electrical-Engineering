// Page: routing, controls, plots, figure updates.
const UI={
 title:'Power electronics',book:'Problems from Erickson and Maksimović, Fundamentals of Power Electronics, 3rd edition',
 parts:[['Converters in steady state',1,6],['Dynamics and control',7,9],['Magnetics',10,12],['Advanced modeling and control',13,19],['Rectifiers and harmonics',20,21],['Resonant and soft switching',22,23]],
 ch:['','Why switch at all','Steady state','Losses and efficiency','Real switches','Light load','Converter circuits','Averaged models','Frequency response','Feedback','Magnetics basics','Inductor design','Transformer design','The feedback theorem','The averaged switch','Averaging light load','The extra element theorem','Input filters','Current-programmed control','Digital control','Harmonics and power factor','Active rectifiers','Resonant converters','Soft switching'],
 problem:'Problem',predict:'Predict first',bench:'Try it',theory:'What you just saw',work:'Worked with your numbers',check:'Check yourself',reset:'Back to the book’s values',reset2:'Back to the start values',same:'These are the book’s values.',same2:'These are the start values.',base:'book',base2:'start',
 up:'up',down:'down',noChange:'No change:',so:'so',vs:'Compared with the ',vals:' values: ',right:'Right.',wrong:'Not this time.',next:'Next chapter',prev:'Previous chapter',recap:'Recap',keys:'Parts in the drawing',motion:'Switching is slowed so you can follow it. Redder parts are hotter.',motionP:'Current is slowed so you can follow it. Redder parts are hotter.',motionC:'The moving lines show magnetic flux.',motionS:'Moving dots show signal flow, slowed.',pause:'Pause',play:'Play',dash:'Dashed: ',agree:'Agrees with the book: ',noans:'The book prints no answer for this one. The result was checked by an independent balance or by hand.',added:'Note: ',chap:'Chapter',menu:'Chapters',theme:'Dark',themeL:'Light',home:'About this lesson',beyond:'Limit of the model: '};
const RECAP={
1:['A part that holds voltage and carries current makes heat. A switch avoids holding both.','Efficiency decides how large and hot the box is.','Next: how to find the output voltage of a switching circuit.'],
2:['Inductor voltage averages to zero. Capacitor current averages to zero.','Those two rules give every dc voltage and current.','Next: put the losses back in.'],
3:['Every loss subtracts from the inductor voltage.','Real converters that step up have a highest output they can reach.','Next: where switches themselves lose power.'],
4:['Switching loss is energy per event times events per second.','Diode stored charge and stray capacitance are often the main causes.','Next: what happens when the current reaches zero.'],
5:['At light load the diode turns off early and V depends on the load.','Compare K with the boundary value to know the mode.','Next: a family of converter circuits, with isolation.'],
6:['Isolated converters are the basic ones with a transformer placed inside.','At low output voltage, diode drops dominate, so MOSFETs replace them.','Next: how a converter moves when something changes.'],
7:['Averaging over one period removes ripple and keeps the slow motion.','Raising D in a buck–boost first lowers the output.','Next: describe that motion by frequency.'],
8:['A transfer function shows a resonance and, in boosting converters, a right half-plane zero.','Impedance plots can be built by picking the largest or smallest part.','Next: close the loop.'],
9:['Loop gain cuts errors by 1 + T.','Phase margin sets the overshoot.','Next: the magnetic parts.'],
10:['Flux obeys circuit-like rules. Gaps dominate reluctance.','At high frequency, layers matter more than wire size.','Next: design an inductor.'],
11:['The core constant joins inductance, saturation, window and resistance in one number.','Energy is stored in the gap.','Next: when the core itself gets hot.'],
12:['Core loss and copper loss trade against each other through turns.','Whole turns often decide the design.','Next: sharper tools for analysis.'],
13:['Any feedback circuit splits into an ideal gain, a leak and a loop gain.','A real op amp is a loop of its own.','Next: one model for all switch pairs.'],
14:['The switch pair averages to a dc transformer.','Less indirect power means smaller and cooler parts.','Next: the same idea at light load.'],
15:['In discontinuous mode the transistor looks like a resistor that makes no heat.','The response has a single pole.','Next: add a part without starting over.'],
16:['An extra part multiplies the old answer by a correction.','Two impedances seen from the socket are all you need.','Next: use this on input filters.'],
17:['Keep the filter impedance well below the converter’s two limits.','Damp every input filter.','Next: control the current itself.'],
18:['Peak current control is unstable above D = 0.5 without a ramp.','It removes the resonance from the response.','Next: do it in software.'],
19:['Pulse-width steps must be finer than A/D steps.','Delay costs phase in proportion to frequency.','Next: what converters do to the power line.'],
20:['Triplen harmonics add in the neutral.','Power factor limits what an outlet can deliver.','Next: rectifiers that draw clean current.'],
21:['A boost with a current loop makes the line see a resistor.','The dc bus must stay above the peak line voltage.','Next: switch at the right moment.'],
22:['A resonant tank passes one frequency and sets the output by detuning.','Above resonance, transistors turn on at zero voltage.','Next: bring that to ordinary converters.'],
23:['Zero current or zero voltage at the switching instant removes most switching loss.','The price is extra circulating current or variable frequency.','That is the last chapter. Go back to any bench and push it to its limits.']};
// small TeX to MathML
const GK=/[α-ωΑ-ΩμηφθρλβδℛΔ]/;
const UNIT=/(\d) ([pnµmkMG]?(?:V·s|VA|Hz|[VAWΩFHJCs]))(?![A-Za-z_^{])/g;
function tex(src){let i=0;const s=src.split(/(\\text\{[^}]*\})/).map((t,k)=>k%2?t:t.replace(UNIT,'$1\\text{ $2}')).join('');const grp=()=>{if(s[i]==='{'){i++;const r=seq('}');i++;return r}return atom()};
 const wrap=a=>`<mrow>${a}</mrow>`;
 function atom(){const c=s[i];if(c==='\\'){if(s.startsWith('\\frac',i)){i+=5;const a=grp(),b=grp();return`<mfrac>${wrap(a)}${wrap(b)}</mfrac>`}if(s.startsWith('\\sqrt',i)){i+=5;return`<msqrt>${grp()}</msqrt>`}if(s.startsWith('\\text',i)){i+=6;let d=1,t='';while(i<s.length){if(s[i]==='{')d++;if(s[i]==='}'&&--d===0)break;t+=s[i++]}i++;return`<mtext>${t.replace(/ /g,'\u00a0')}</mtext>`}const m=/^\\(sin|cos|log)/.exec(s.slice(i));if(m){i+=m[0].length;return`<mi>${m[1]}</mi><mspace width="0.17em"/>`}if(s.startsWith('\\left',i)||s.startsWith('\\right',i)){i+=s[i+1]==='l'?5:6;const b=s[i++];return`<mo stretchy="true">${b}</mo>`}i++;return''}
  if(c==='{'){i++;const r=seq('}');i++;return wrap(r)}
  if(/[0-9.]/.test(c)){let t='';while(i<s.length&&/[0-9.]/.test(s[i]))t+=s[i++];return`<mn>${t}</mn>`}
  if(/[A-Za-z]/.test(c)||GK.test(c)||c==='½'){i++;let t=c;if(s[i]==='\u0302'){t+=s[i++]}return`<mi>${t}</mi>`}
  if(/[îvdθ̂]/.test(c)&&c!==' '){i++;let t=c;if(s[i]==='\u0302')t+=s[i++];return`<mi>${t}</mi>`}
  if(c===' '){i++;return''}if(c==='°'||c==='∞'){i++;return`<mi mathvariant="normal">${c}</mi>`}
  if(c==='('||c===')'){i++;return`<mo stretchy="false">${c}</mo>`}if(c==='|'){i++;return`<mo stretchy="false" form="${/[=·+\-(]|^$/.test(s[i-2]||'')?'prefix':'postfix'}">|</mo>`}
  i++;return`<mo>${c==='-'?'−':c==='<'?'&lt;':c==='>'?'&gt;':c}</mo>`}
 function seq(end){let o='';while(i<s.length&&s[i]!==end){let a=atom(),sub,sup;for(;;){if(s[i]==='_'){i++;sub=grp()}else if(s[i]==='^'){i++;sup=grp()}else break}if(sub!==undefined&&sup!==undefined)a=`<msubsup>${wrap(a)}${wrap(sub)}${wrap(sup)}</msubsup>`;else if(sub!==undefined)a=`<msub>${wrap(a)}${wrap(sub)}</msub>`;else if(sup!==undefined)a=`<msup>${wrap(a)}${wrap(sup)}</msup>`;o+=a}return o}
 return`<math>${seq(null)}</math>`}
const subs=t=>t.replace(/(^|[^A-Za-z\\$])([A-Za-zφ])_(?:\{([^}]+)\}|([A-Za-z0-9]+))/g,(_,a,b,c,d)=>`${a}<i>${b}</i><sub>${c||d}</sub>`);
const rich=h=>h.replace(/\$\$(.+?)\$\$/g,(_,t)=>tex(t));
const $=(q,r=document)=>r.querySelector(q),$$=(q,r=document)=>[...r.querySelectorAll(q)];
const el=h=>{const t=document.createElement('template');t.innerHTML=h.trim();return t.content.firstElementChild};
const still=matchMedia('(prefers-reduced-motion: reduce)');
const store={get(k){try{return localStorage.getItem('pe.'+k)}catch{return null}},set(k,v){try{localStorage.setItem('pe.'+k,v)}catch{}}};
// ---------- plots
function ticks(a,b,m=5){const s=(b-a)/m,p=10**Math.floor(Math.log10(s)),q=[1,2,2.5,5,10].find(k=>k*p>=s)*p,o=[];for(let x=Math.ceil(a/q-1e-9)*q;x<=b+q*1e-6;x+=q)o.push(Math.abs(x)<q*1e-6?0:x);return o}
const short=x=>{const a=Math.abs(x);if(a===0)return'0';if(a>=1e6)return sig(x/1e6)+'M';if(a>=1e3)return sig(x/1e3)+'k';if(a>=.01)return sig(x,3);const e=Math.round(Math.log10(a));return'10'+String(e).replace(/[-\d]/g,c=>({'-':'⁻',0:'⁰',1:'¹',2:'²',3:'³',4:'⁴',5:'⁵',6:'⁶'})[c])};
function drawPlot(host,pl,pr,v,base){const w=Math.max(280,host.clientWidth),h=w<460?230:260,cur=pl.c(v,pr.model),ref=pl.cBase,changed=ref&&JSON.stringify(v)!==JSON.stringify(base),L=48,R=pl.y2?44:14,T=10,B=36;const[xl,xa,xb,xs]=pl.x;const lx=xs==='log'?x=>Math.log10(x):x=>x;const X=x=>L+(lx(x)-lx(xa))/(lx(xb)-lx(xa))*(w-L-R);
 const rng=(k,ax)=>{const log=ax[3]==='log';let lo=ax[1],hi=ax[2];const ys=[];for(const set of changed?[cur,ref]:[cur])for(const c of set)if((c[2]||1)===k)for(const p of c[1])if(isFinite(p[1])&&(!log||p[1]>0))ys.push(p[1]);let a=ys.length?Math.min(...ys):0,b=ys.length?Math.max(...ys):1;if(log){lo=lo??a;hi=hi??b;return{lo,hi,log}}const pad=(b-a||Math.abs(b)||1)*.08;lo=lo??a-pad;hi=hi??b+pad;if(hi<=lo)hi=lo+1;return{lo,hi,log}};
 const mk=r=>y=>{const f=r.log?(Math.log10(Math.max(y,1e-30))-Math.log10(r.lo))/(Math.log10(r.hi)-Math.log10(r.lo)):(y-r.lo)/(r.hi-r.lo);return h-B-f*(h-T-B)};
 const r1=rng(1,pl.y),Y=mk(r1),r2=pl.y2&&rng(2,pl.y2),Y2=r2&&mk(r2);const lt=(a,b)=>{const o=[];const d=Math.log10(b/a),st=d>6?2:1;for(let e=Math.ceil(Math.log10(a)-1e-9);e<=Math.log10(b)+1e-9;e+=st)o.push(10**e);if(o.length<3){for(let e=Math.floor(Math.log10(a));e<=Math.log10(b);e++)for(const k of[2,5]){const q=k*10**e;if(q>=a*.999&&q<=b*1.001)o.push(q)}o.sort((x,y)=>x-y)}return o};
 let g='',t='';for(const x of(xs==='log'?lt(xa,xb):ticks(xa,xb,w<460?4:7))){g+=`M${X(x).toFixed(1)} ${T}V${h-B}`;t+=`<text x="${X(x).toFixed(1)}" y="${h-B+15}" text-anchor="middle">${short(x)}</text>`}
 for(const y of(r1.log?lt(r1.lo,r1.hi):ticks(r1.lo,r1.hi))){g+=`M${L} ${Y(y).toFixed(1)}H${w-R}`;t+=`<text x="${L-6}" y="${(Y(y)+4).toFixed(1)}" text-anchor="end">${short(y)}</text>`}
 if(r2)for(const y of ticks(r2.lo,r2.hi))t+=`<text x="${w-R+6}" y="${(Y2(y)+4).toFixed(1)}">${short(y)}</text>`;
 const path=c=>{const yy=(c[2]||1)===2?Y2:Y;let d='',up=1;for(const p of c[1]){if(!isFinite(p[1])||p[0]<xa*.999-(xs?0:1e-9)||p[0]>xb*1.001+1e-9){up=1;continue}d+=(up?'M':'L')+X(p[0]).toFixed(1)+' '+clamp(yy(p[1]),T-2,h-B+2).toFixed(1);up=0}return d};
 let s=`<svg viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" role="img" aria-label="${pl.title}"><path class="pg" d="${g}"/><path class="pa" d="M${L} ${T}V${h-B}H${w-R}"/>${t}`;
 if(pl.bars){const bw=(w-L-R)/20*.55;s+=(changed?ref[0][1].map(p=>`<path class="bb" d="M${X(p[0])-bw/2-3} ${Y(p[1]).toFixed(1)}h${bw+6}"/>`).join(''):'')+cur[0][1].map(p=>`<rect class="s0f" x="${(X(p[0])-bw/2).toFixed(1)}" y="${Y(p[1]).toFixed(1)}" width="${bw.toFixed(1)}" height="${Math.max(0,h-B-Y(p[1])).toFixed(1)}"/>`).join('')}
 else{if(changed)s+=ref.map((c,i)=>`<path class="pl gh s${i%4}" d="${path(c)}"/>`).join('');s+=cur.map((c,i)=>`<path class="pl s${i%4}" d="${path(c)}"/>`).join('')}
 if(pl.at){const q=pl.at(v,pr.model(v));if(isFinite(q[1]))s+=`<circle class="pd" cx="${X(clamp(q[0],xa,xb)).toFixed(1)}" cy="${clamp(Y(q[1]),T,h-B).toFixed(1)}" r="5"/>`}
 if(pl.cursor)s+=`<path class="pc" data-pc="${L},${w-R},${T},${h-B}"/>`;
 s+=`<text class="al" x="${(L+w-R)/2}" y="${h-4}" text-anchor="middle">${xl}</text></svg>`;host.innerHTML=s;
 const lg=host.parentElement.querySelector('.lg');lg.innerHTML=`<span class="yl">${pl.y[0]}${pl.y2?' left, '+pl.y2[0]+' right':''}</span>`+(cur.length>1||pl.bars?cur.map((c,i)=>`<span><i class="k s${i%4}"></i>${c[0]}</span>`).join(''):'')+(changed?`<span><i class="k gh"></i>${UI.dash}${pr.sv?UI.base2:UI.base} values</span>`:'')}
// ---------- problems
const byCh=c=>PROBLEMS.filter(p=>p.ch===c);
const live=new Set();let playing=!still.matches,phase=.15,last=0,raf=0;
function mount(pr,host,withRig){const base=Object.fromEntries(pr.inputs.map(i=>[i.k,i.val])),v={...base},o0=pr.model(base);pr.sv=pr.inputs.some(i=>i.bk===0)||/added/i.test(pr.ref)||pr.inputs.some(i=>i.name.includes('(added)'));const bw=pr.sv?UI.base2:UI.base;for(const p of pr.plots)p.cBase=p.c(base,pr.model);
 const pos=(i,x)=>i.scale==='log'?1000*Math.log(x/i.min)/Math.log(i.max/i.min):x,val=(i,p)=>{if(i.scale!=='log')return +p;let x=i.min*(i.max/i.min)**(p/1000);x=+x.toPrecision(3);if(Math.abs(pos(i,i.val)-p)<4)return i.val;return clamp(x,i.min,i.max)};
 const qz=(q,name)=>`<div class="q"><p>${subs(q.q)}</p><div class="op" role="group" aria-label="${name}">${q.o.map((t,i)=>`<button type="button" data-i="${i}">${subs(t)}</button>`).join('')}</div><p class="fb" aria-live="polite"></p></div>`;
 host.innerHTML=`<header><p class="ref">${pr.ref}</p><h2>${pr.title}</h2><p class="story">${subs(pr.story)}</p></header>
 <section class="pre"><h3>${UI.predict}</h3>${qz(pr.predict,UI.predict)}</section>
 <section class="bench${withRig?'':' norig'}"><h3>${UI.bench}</h3><div class="wrap">${withRig?`<div class="fig iso"><div class="stage"></div></div>`:''}
 <div class="side"><div class="ctl">${pr.inputs.map((i,j)=>{const id=`${pr.id}-${i.k}`.replace('.','_');if(i.type==='switch')return`<fieldset class="sw"><legend>${i.name}</legend><div>${i.opts.map((t,x)=>`<label><input type="radio" name="${id}" value="${x}" data-k="${i.k}"${x===i.val?' checked':''}><span>${t}</span></label>`).join('')}</div></fieldset>`;if(i.type==='select')return`<div class="c sel"><label for="${id}">${i.name}</label><select id="${id}" data-k="${i.k}">${i.opts.map((t,x)=>`<option value="${x}"${x===i.val?' selected':''}>${t}</option>`).join('')}</select></div>`;return`<div class="c"><label for="${id}">${i.sym&&!i.sym.startsWith('\\text')?tex(i.sym):''} <span>${subs(i.name)}</span></label><output data-o="${i.k}"></output><input id="${id}" type="range" data-k="${i.k}" min="${i.scale==='log'?0:i.min}" max="${i.scale==='log'?1000:i.max}" step="${i.scale==='log'?1:i.step}" value="${pos(i,i.val)}"></div>`}).join('')}</div><button type="button" class="reset" disabled>${pr.sv?UI.reset2:UI.reset}</button></div></div>
 <p class="lim" hidden></p><p class="sts" hidden></p><p class="say" aria-live="polite"></p>
 <table class="out"><thead><tr><th>Result</th><th>Now</th><th>${pr.sv?'Start':'Book’s values'}</th><th>Change</th></tr></thead><tbody>${pr.outputs.map(q=>`<tr data-q="${q.k}"><th scope="row">${q.sym.startsWith('\\text')?'':tex(q.sym)} <span>${subs(q.name)}</span></th><td class="now"></td><td class="was">${eng(o0[q.k],q.unit)}</td><td class="chg"></td></tr>`).join('')}</tbody></table>
 <div class="plots n${pr.plots.length}">${pr.plots.map(p=>`<figure><figcaption>${p.title}</figcaption><div class="lg"></div><div class="ph"></div></figure>`).join('')}</div></section>
 <section class="two"><div class="th"><h3>${UI.theory}</h3>${rich(pr.theory)}</div><div class="wk"><h3>${UI.work}</h3><ol></ol><p class="ver">${pr.book?UI.agree+pr.book+'.':pr.noref?'':UI.noans}${pr.note?' '+subs(pr.note):''}</p></div></section>
 <section class="chk"><h3>${UI.check}</h3>${qz(pr.check,UI.check)}</section>`;
 for(const[cls,q]of[['.pre',pr.predict],['.chk',pr.check]]){const r=$(cls,host);$$('button[data-i]',r).forEach(b=>b.onclick=()=>{const i=+b.dataset.i,ok=i===q.a;$$('button[data-i]',r).forEach((x,k)=>{x.className=k===q.a?'ok':k===i?'no':'';x.setAttribute('aria-pressed',k===i)});$('.fb',r).innerHTML=`<strong>${ok?UI.right:UI.wrong}</strong> ${subs(q.why)}`;if(cls==='.chk'&&ok){store.set('ok.'+pr.id,'1');marks()}})}
 let R=null;if(withRig)R=mountRig(pr,$('.stage',host));
 const inst={pr,v,host,R,D:.5};
 function upd(){const o=pr.model(v),lim=pr.limit?pr.limit(v,o):'',sts=pr.status?pr.status(v,o):'';const same=pr.inputs.every(i=>v[i.k]===base[i.k]);
  pr.inputs.forEach(i=>{const out=$(`[data-o="${i.k}"]`,host);if(out)out.textContent=i.unit==='Ω'&&v[i.k]===0?'0 Ω':eng(v[i.k],i.unit)});
  $('.lim',host).hidden=!lim;$('.lim',host).innerHTML=lim?UI.beyond+subs(lim):'';$('.sts',host).hidden=!sts;$('.sts',host).innerHTML=subs(sts);
  const up=[],dn=[],eq=[];for(const q of pr.outputs){const a=o[q.k],b=o0[q.k],tr=$(`tr[data-q="${q.k}"]`,host);$('.now',tr).textContent=eng(a,q.unit);const den=Math.max(Math.abs(b),1e-30),rel=(a<0&&b<0?b-a:a-b)/den,ch=!isFinite(a)||!isFinite(b)?0:b===0?(a===0?0:Math.sign(a)):Math.abs(a-b)/den<.0025?0:Math.sign(rel)||1;const c=$('.chg',tr);c.dataset.d=ch;c.textContent=ch?(ch>0?'▲ ':'▼ ')+(b&&isFinite(a)&&Math.sign(a)===Math.sign(b)?(Math.abs(a/b)>=3?'×'+sig(Math.abs(a/b),2):sig(Math.abs(rel)*100,2)+'%'):UI[ch>0?'up':'down']):'same';if(isFinite(a))(ch>0?up:ch<0?dn:eq).push(q.name.split(/[,(]/)[0].trim().replace(/^[A-Z](?=[a-z])/,m=>m.toLowerCase()))}
  const mv=pr.inputs.filter(i=>v[i.k]!==base[i.k]).map(i=>i.type?`${i.name.replace(/ \(.*/,'').replace(/^[A-Z](?=[a-z])/,m=>m.toLowerCase())} set to ${i.opts[v[i.k]]}`:`${i.name.replace(/ \(.*/,'').replace(/^[A-Z](?=[a-z])/,m=>m.toLowerCase())} ${v[i.k]>base[i.k]?UI.up:UI.down}`);
  $('.say',host).innerHTML=same?(pr.sv?UI.same2:UI.same):`${UI.vs}${bw}${UI.vals}${subs(mv.join(', '))}, ${UI.so} `+([...up.map(x=>x+' up'),...dn.map(x=>x+' down')].join(', ')||'nothing in the table moves')+'.'+(eq.length&&(up.length||dn.length)?` ${UI.noChange} ${eq.join(', ')}.`:'');
  $('.reset',host).disabled=same;pr.plots.forEach((p,i)=>drawPlot($$('.ph',host)[i],p,pr,v,base));
  $('.wk ol',host).innerHTML=pr.steps(v,o).map(([a,b])=>`<li><p>${subs(a)}</p>${/NaN|–\s*\\text/.test(b)?'<p class="na">No valid result at these settings.</p>':'<div class="mx">'+tex(b)+'</div>'}</li>`).join('');
  if(R){inst.L=pr.live(v,o);R.update(inst.L,same)}}
 let q=0;const kick=()=>{if(!q)q=requestAnimationFrame(()=>{q=0;upd()})};
 $$('input[type=range]',host).forEach(e=>e.oninput=()=>{const i=pr.inputs.find(i=>i.k===e.dataset.k);v[i.k]=val(i,e.value);kick()});
 $$('input[type=radio],select',host).forEach(e=>e.onchange=()=>{v[e.dataset.k]=+e.value;kick()});
 $('.reset',host).onclick=()=>{Object.assign(v,base);for(const i of pr.inputs){if(i.type==='switch')$$(`input[data-k="${i.k}"]`,host).forEach(r=>r.checked=+r.value===i.val);else $(`[data-k="${i.k}"]`,host).value=i.type?i.val:pos(i,i.val)}upd()};
 inst.upd=upd;upd();live.add(inst);return inst}
function mountRig(pr,stage){P=CAM[pr.ch]||P0;const r=RIG[pr.ch](),svg=`<svg class="iso-svg" viewBox="0 0 ${VW} ${VH}" role="img" aria-label="${pr.title}. ${Object.values(r.names).join(', ')}.">${r.svg}</svg>`;const mo=pr.ch===20?UI.motionP:pr.ch===10||pr.ch===11?UI.motionC:pr.ch===13||pr.ch===16?UI.motionS:pr.ch===12?UI.motionP:UI.motion;
 stage.innerHTML=svg+`<div class="tags">${Object.keys(r.labels).filter(k=>r.names[k]).map(k=>`<span data-t="${k}"><b>${k}</b><em></em></span>`).join('')}</div>`;
 stage.parentElement.appendChild(el(`<div class="cap"><p>${mo} <button type="button" class="pp">${playing?UI.pause:UI.play}</button></p><details><summary>${UI.keys}</summary><dl>${Object.entries(r.names).map(([k,t])=>`<div><dt>${k}</dt><dd>${t}</dd></div>`).join('')}</dl></details></div>`));
 $('.pp',stage.parentElement).onclick=()=>{playing=!playing;$$('.pp').forEach(b=>b.textContent=playing?UI.pause:UI.play);loop()};
 const place=lb=>{for(const k in lb){const t=$(`[data-t="${k}"]`,stage);if(t){const[x,y]=at(...lb[k]);t.classList.toggle('below',!!lb[k][3]);t.style.left=(x/VW*100)+'%';t.style.top=(y/VH*100)+'%'}}};place(r.labels);
 const fls=$$('.fl',stage),g=$('svg',stage);
 return{fls,stage,update(L){
  if(L.core){const c=$('[data-core]',stage),z=coreSvg(L.core,+c.dataset.core);c.innerHTML=z.svg;place(z.labels)}
  for(const e of $$('[data-heat]',stage))e.style.opacity=clamp((L.heat&&L.heat[e.dataset.heat])||0,0,1)*.72;
  for(const e of $$('[data-lvl]',stage)){const f=clamp((L.level&&L.level[e.dataset.lvl])??.5,0,1),[x,y,rr,h]=e.dataset.c.split(',').map(Number);e.setAttribute('d',lvlPath(x,y,rr,h,f))}
  for(const e of $$('[data-needle]',stage))e.setAttribute('transform',`rotate(${(-60+120*clamp((L.meter&&L.meter[e.dataset.needle])||0,0,1)).toFixed(1)} 20 27)`);
  for(const e of $$('[data-disp]',stage))e.textContent=(L.disp&&L.disp[e.dataset.disp])||'';
  for(const e of $$('[data-tr]',stage)){const t=L.scope&&L.scope[+e.dataset.tr];e.setAttribute('d',t?t.map(([x,y],i)=>`${i?'L':'M'}${(6+76*clamp(x,0,1)).toFixed(1)} ${(54-48*clamp(y,0,1)).toFixed(1)}`).join(''):'')}
  for(const e of $$('[data-trim]',stage)){const a=(-.75+1.5*clamp((L.trim&&L.trim[e.dataset.trim])??.5,0,1))*PI,[x,y,z]=e.dataset.c.split(',').map(Number);e.setAttribute('d',K.lineOnTop([x-Math.cos(a)*2.8,y-Math.sin(a)*2.8],[x+Math.cos(a)*2.8,y+Math.sin(a)*2.8],z,P))}
  for(const e of $$('[data-bit]',stage)){const id=e.dataset.bit;e.classList.toggle('on',L.bits&&+id.slice(1)<L.bits[id[0]])}
  for(const e of $$('[data-col]',stage)){const f=(L.col&&L.col[e.dataset.col])||0,[x,y]=e.dataset.c.split(',').map(Number);e.innerHTML=M(e.dataset.col==='FE'?'hotfe':'copper',S(K.cylinder(x,y,7.4,5,Math.max(.6,84*f),P,32),{tone:'mid'}))}
  for(const e of $$('[data-bar]',stage))e.style.opacity=L.bars&&L.bars[e.dataset.bar]===0?.32:1;
  for(const k of['RF','CB']){const e=$(`[data-part="${k}"]`,stage);if(e)e.style.opacity=L.damp?1:.28}
  for(const e of $$('[data-t]',stage)){$('em',e).textContent=(L.lab&&L.lab[e.dataset.t])||'';e.style.marginLeft=e.style.marginTop=''}
  spread(stage);
 }}}
// keep part labels apart and inside the figure
function spread(stage){const S0=stage.getBoundingClientRect();if(!S0.width)return;const done=[],hit=(a,b)=>a.l<b.r+2&&a.r>b.l-2&&a.t<b.b+2&&a.b>b.t-2;const all=$$('[data-t]',stage).filter(e=>getComputedStyle(e).display!=='none').map(e=>{const r=e.getBoundingClientRect();return{e,l:r.left-S0.left,r:r.right-S0.left,t:r.top-S0.top,b:r.bottom-S0.top}}).sort((a,b)=>a.t-b.t);
 for(const q of all){const h=q.b-q.t,w=q.r-q.l;let best=null;for(const dy of[0,-h*.55,h*.55,-h,h,-h*1.5,h*1.5,h*2.1,-h*2.1,h*2.8])for(const dx of[0,-w*.3,w*.3,-w*.6,w*.6]){const c={l:q.l+dx,r:q.r+dx,t:q.t+dy,b:q.b+dy};if(c.l<2||c.r>S0.width-2||c.t<2||c.b>S0.height-2)continue;if(done.some(d=>hit(c,d)))continue;const k=Math.abs(dx)+Math.abs(dy)*1.2;if(!best||k<best.k)best={...c,k,dx,dy}}if(best){if(best.dx)q.e.style.marginLeft=best.dx.toFixed(1)+'px';if(best.dy)q.e.style.marginTop=best.dy.toFixed(1)+'px';done.push(best)}else done.push(q)}}
function loop(){cancelAnimationFrame(raf);last=0;const f=t=>{const dt=last?Math.min(.05,(t-last)/1000):0;last=t;if(playing)phase=(phase+dt/3.6)%1;for(const q of live){if(!q.R||!q.L)continue;const L=q.L,D=L.D??.5,D2=L.D2??1-D,on=phase<D,off=!on&&phase<D+D2;const single=L.D===undefined;q.off=((q.off||0)-dt*(playing?1:0)*(14+44*(L.flow||.3)))%400;
  for(const e of q.R.fls){const g=e.dataset.g;let a=1,w=1;if(g==='a')a=single?1:on?1:.0;else if(g==='b')a=single?1:off?1:.0;else if(g==='x'){a=1;w=0;q.ox=((q.ox||0)-(on?1:-1)*dt*(playing?1:0)*5)%400;}else if(g==='c')a=single||L.D2===undefined||on||off?1:.0;else if(L.bars){const m=L.bars[g]??1;a=m>.02?1:0;w=g==='N'?clamp(m,.3,1.8):1}if(L.mode===0)a=g==='b'?0:1;e.style.opacity=a;e.style.strokeDashoffset=(g==='x'?q.ox:q.off*w).toFixed(1);e.style.strokeWidth=(1.8+2.4*(L.flow||.3)*(g==='x'?1:w)).toFixed(2)}
  $$('.fx',q.R.stage).forEach(e=>e.style.strokeDashoffset=(q.off*.6).toFixed(1));
  $$('[data-led]',q.R.stage).forEach(e=>e.classList.toggle('on',L.mode===0||on));
  const c=$('[data-cur]',q.R.stage);if(c&&L.D!==undefined&&[2,4,5,6,15].includes(q.pr.ch)){const x=(6+38*phase).toFixed(1);c.setAttribute('d',`M${x} 6V54`)}
  for(const e of $$('[data-pc]',q.host)){const[a,b,y0,y1]=e.dataset.pc.split(',').map(Number),x=(a+(b-a)*phase/2).toFixed(1);e.setAttribute('d',`M${x} ${y0}V${y1}`)}}
  if(playing)raf=requestAnimationFrame(f)};raf=requestAnimationFrame(f)}
// ---------- pages
function marks(){for(const a of $$('[data-ch]')){const c=+a.dataset.ch,ps=byCh(c),k=ps.filter(p=>store.get('ok.'+p.id)).length;const m=$('.mk',a);if(m)m.textContent=k?`${k}/${ps.length}`:''}}
function show(){live.clear();const h=location.hash,m=/^#ch(\d+)/.exec(h),main=$('main');const c=m?clamp(+m[1],1,23):0;$$('[data-ch]').forEach(a=>a.toggleAttribute('aria-current',+a.dataset.ch===c));$('#pick').value=c;
 if(!c){main.innerHTML=HOME;document.title=UI.title;window.scrollTo(0,0);marks();return}
 document.title=`${UI.chap} ${c}: ${UI.ch[c]}`;const ps=byCh(c);main.innerHTML=`<div class="chh"><p>${UI.chap} ${c}</p><h1>${UI.ch[c]}</h1></div>`+ps.map(p=>`<article id="p${p.id}"></article>`).join('')+`<section class="rec"><h2>${UI.recap}</h2><ul>${RECAP[c].slice(0,-1).map(t=>`<li>${t}</li>`).join('')}</ul><p>${RECAP[c].at(-1)}</p><nav>${c>1?`<a href="#ch${c-1}">${UI.prev}: ${UI.ch[c-1]}</a>`:'<span></span>'}${c<23?`<a href="#ch${c+1}">${UI.next}: ${UI.ch[c+1]}</a>`:''}</nav></section>`;
 ps.forEach((p,i)=>mount(p,$(`#p${CSS.escape(p.id)}`)||document.getElementById('p'+p.id),i===0));window.scrollTo(0,0);marks();loop()}
const HOME=`<div class="home"><h1>Power electronics, one bench at a time</h1><p class="lead">Every chapter puts a real problem on a bench. Guess what will happen, move a control, and watch the parts answer. The theory comes after, as the explanation of what you saw.</p><p><a class="go" href="#ch1">Start with chapter 1</a></p>
<h2>All 23 chapters</h2>${UI.parts.map(([t,a,b])=>`<section class="pt"><h3>${t}</h3><ol start="${a}">${Array.from({length:b-a+1},(_,i)=>{const c=a+i;return`<li><a href="#ch${c}" data-ch="${c}"><b>${UI.ch[c]}</b><span>${byCh(c).map(p=>p.title).join('. ')}</span><i class="mk"></i></a></li>`}).join('')}</ol></section>`).join('')}
<h2>About the problems</h2><p>${UI.book}. The problems are restated in new words, with the book’s values and page numbers. You need basic algebra. Every result was tested against the book where the book prints one. Where a value was added for the lesson, the page says so.</p><p class="warn">This lesson is for learning. The circuits here can hold dangerous voltages and stored energy when built for real. Design and test real equipment under the codes and standards that apply, with someone qualified.</p></div>`;
document.body.innerHTML=`<a class="skip" href="#main">Skip to the lesson</a><div class="bar"><a href="#home" class="ttl">${UI.title}</a><label class="pick"><span>${UI.menu}</span><select id="pick"><option value="0">${UI.home}</option>${UI.parts.map(([t,a,b])=>`<optgroup label="${t}">${Array.from({length:b-a+1},(_,i)=>`<option value="${a+i}">${a+i}. ${UI.ch[a+i]}</option>`).join('')}</optgroup>`).join('')}</select></label><button type="button" id="th"></button></div><div class="lay"><nav class="nav" aria-label="${UI.menu}">${UI.parts.map(([t,a,b])=>`<h2>${t}</h2><ol start="${a}">${Array.from({length:b-a+1},(_,i)=>`<li><a href="#ch${a+i}" data-ch="${a+i}">${UI.ch[a+i]}<i class="mk"></i></a></li>`).join('')}</ol>`).join('')}</nav><main id="main" tabindex="-1"></main></div>`;
$('#pick').onchange=e=>location.hash=+e.target.value?'#ch'+e.target.value:'#home';
const setT=t=>{document.documentElement.dataset.theme=t;$('#th').textContent=t==='dark'?UI.themeL:UI.theme;$('#th').setAttribute('aria-label',`Switch to ${t==='dark'?'light':'dark'} colors`)};setT(store.get('theme')||(matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light'));$('#th').onclick=()=>{const t=document.documentElement.dataset.theme==='dark'?'light':'dark';store.set('theme',t);setT(t)};
addEventListener('hashchange',()=>{if(location.hash!=='#main')show()});let rz=0,lw=innerWidth;addEventListener('resize',()=>{if(innerWidth===lw)return;lw=innerWidth;clearTimeout(rz);rz=setTimeout(()=>live.forEach(q=>q.upd()),120)});
document.addEventListener('visibilitychange',()=>{if(document.hidden)cancelAnimationFrame(raf);else loop()});show();
