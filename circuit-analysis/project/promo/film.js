// Draws any moment of the reel or feed video, or any of the pictures. seek(t) and picture(n) are called by make.mjs.
// The numbers come from the lesson's own solver and problems.
const FPS=30,mix=(a,b,x)=>a+(b-a)*x,ease=x=>{x=Math.max(0,Math.min(1,x));return x*x*(3-2*x)},ramp=(t,a,b)=>ease((t-a)/(b-a));
const LAB=id=>CH.find(c=>c.src==='P').labs.find(l=>l.id===id),solveLab=(id,y={})=>{const L=LAB(id);return run(L,{...bookX(L),...y})};
const REEL={bench:[0,7],neutral:[7,14.6],coil:[14.6,20.6],arms:[20.6,26.4],end:[26.4,30.4],len:30.4},FEED={cut:0,touch:3.6,why:8,load:12.6,end:17.6,len:21.6};
const show=(e,o,dy=0)=>{e.style.opacity=o;e.style.visibility=o>.002?'visible':'hidden';e.style.translate=`0 ${dy}px`},put=(id,h)=>{const e=$(id);if(e.__h!==h){e.innerHTML=h;e.__h=h}};
const hide=()=>{for(const e of $$('#stage>*'))show(e,0)},live=(t,[a,b])=>Math.min(a?ramp(t,a,a+.35):1,1-ramp(t,b-.3,b));
const title=(h,o=1,dy=0)=>{put('#title',h);show($('#title'),o,dy)};
const captions=(t,list,o)=>{let i=0;list.forEach(([a],k)=>{if(t>=a)i=k});const a=list[i][0],n=list[i+1]?.[0]??1e9,q=a?ramp(t,a,a+.3):1;title(list[i][1],Math.min(q,1-ramp(t,n-.18,n))*o,(1-q)*26)};
const stat=(list,o=1)=>{put('#stat',list.map(([l,v])=>`<div><small>${l}</small><b>${v}</b></div>`).join(''));show($('#stat'),o)};
/* the two drawn machines run on their own clock, so step them frame by frame up to the moment asked for */
const machine=(sel,make)=>{const host=$(sel);let n=0;STEP=null;make(host);const step=STEP;const set=(k,v)=>{const e=$(`[data-k=${k}]`,host);if(+e.value!==v){e.value=v;e.dispatchEvent(new Event('input',{bubbles:true}))}};
 return(t,plan)=>{const m=Math.round(t*FPS)+1;for(;n<m;n++){const p=plan(n/FPS);for(const k in p)set(k,p[k]);step(1/FPS)}}};
const runBench=machine('#figA',bench),runArms=machine('#figB',turntable);
/* bench: 120 V, R1 fixed at 60, R2 slides */
const R2at=t=>Math.round(mix(60,20,ramp(t,1.2,2.8))+80*ramp(t,3.6,5.8));
const benchStat=r=>{const i=120/(60+r);return[['Supply','120 V'],['R₂',r+' Ω'],['R₂ gets',Math.round(i*r)+' V']]};
const fAt=t=>Math.round(mix(90,32,ramp(t,1.6,4.2)));
const armStat=f=>{const w=2*Math.PI*f,X=w*.03-1/(w*8e-4),a=Math.round(Math.atan2(X,8)*R2D);return[['Frequency',f+' Hz'],['Current lags by',Math.max(0,a)+'°']]};
/* lost neutral: dots move at a speed set by the current in each branch */
const NL=LAB('12'),SHUT=solveLab('12'),OPEN=solveLab('12',{N:0}),UN=58;
const along=(P,s)=>{for(let i=1;i<P.length;i++){const l=Math.hypot(P[i][0]-P[i-1][0],P[i][1]-P[i-1][1]);if(s<=l)return[P[i-1][0]+(P[i][0]-P[i-1][0])*s/l,P[i-1][1]+(P[i][1]-P[i-1][1])*s/l];s-=l}return P[P.length-1]};
const plen=P=>P.slice(1).reduce((a,p,i)=>a+Math.hypot(p[0]-P[i][0],p[1]-P[i][1]),0);
const dots=(P,go)=>{const n=Math.round(plen(P)/.4),L=plen(P);let s='';for(let i=0;i<n;i++){const p=along(P,(((i/n*L+go)%L)+L)%L);s+=`<circle cx="${(p[0]*UN).toFixed(1)}" cy="${(p[1]*UN).toFixed(1)}" r="4.6" fill="var(--a)"/>`}return s};
const PA=[[0,1.6],[0,0],[4,0],[4,1.6]],PB=[[4,1.6],[4,3.2],[0,3.2],[0,1.6]],PN=[[4,1.6],[0,1.6]];
function neutral(t,cut){const net=parse(NL.c),op=t>=cut,x={...bookX(NL),N:op?0:1},a=Math.min(t,cut),b=Math.max(0,t-cut),k=.075,go=(q,w)=>k*(q(SHUT)*a+q(OPEN)*b);
 const pre=dots(PA,go(s=>s.i('R1')))+dots(PB,go(s=>s.i('R2')))+(op?'':dots(PN,go(s=>s.i('N'))));
 put('#card',`<div class="sc">${schematic(net,NL,{pre,box:[-66,-14,300,200]}).svg}</div>`);paintVals($('#card'),net,valOf(NL,x),n=>!!x[n]);$('#card [data-e=N]').classList.toggle('hot',op);
 const q=ramp(t,cut,cut+.5),v=n=>Math.round(mix(SHUT.v(n),OPEN.v(n),q));return[['R₁ gets',v('R1')+' V'],['R₂ gets',v('R2')+' V']]}
/* coil spike */
const COIL=solveLab('7');
function coil(p){const W=920,H=620,t0=-1.2e-3,t1=3e-3,X=t=>40+(W-60)*(t-t0)/(t1-t0),Y=v=>70+(30-v)*5.6,f=t=>t<0?24:COIL.at(t,r=>r.v('Rs')),T=mix(t0,t1,p);let d='';for(let i=0;i<=600;i++){const t=mix(t0,T,i/600);d+=(i?'L':'M')+X(t).toFixed(1)+' '+Y(f(t)).toFixed(1)}
 const lab=(x,y,s,c,a='start')=>`<text x="${x}" y="${y}" text-anchor="${a}" font-size="40" font-weight="600" fill="${c}">${s}</text>`,o=ramp(T,0,2e-4);
 return`<svg viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" style="margin:0 auto"><path d="M40 ${Y(0)}H${W-20}" stroke="var(--rule)" stroke-width="4"/>${lab(W-20,Y(0)-16,'0 V','var(--soft)','end')}${lab(48,Y(24)-22,'24 V, relay on','var(--ink)')}<g opacity="${o}">${lab(X(0)-24,Y(-50)+6,'−50 V','var(--v)','end')}</g><path d="${d}" fill="none" stroke="var(--v)" stroke-width="10" stroke-linejoin="round" stroke-linecap="round"/><circle cx="${X(T)}" cy="${Y(f(T))}" r="${p<1?15:0}" fill="var(--v)"/></svg>`}
/* ghost voltage */
const V60=solveLab('6').v('Rm').abs,V1=solveLab('6',{S:1}).v('Rm').abs;
function ghost(t,o){const{probe,field,load}=o,W=960,H=790,yl=110,yd=235,mx=600,my=470,read=probe<.95?0:mix(mix(0,V60,ease((t-o.t1)/.5)),V1,ease((t-o.t2)/.35)),pulse=.5+.5*Math.sin(t*5);
 const tx=(x,y,s,c='var(--ink)',a='start',z=36)=>`<text x="${x}" y="${y}" text-anchor="${a}" font-size="${z}" font-weight="600" fill="${c}">${s}</text>`;
 const wire=(x1,x2,y,c,e)=>`<path d="M${x1} ${y}H${x2}" stroke="var(--ink)" stroke-width="40" stroke-linecap="butt"/><path d="M${x1+4} ${y}H${x2-4}" stroke="${c}" stroke-width="32"/>`+(e?`<path d="M${x1-34} ${y}H${x1}M${x2} ${y}h34" stroke="var(--ink)" stroke-width="22"/><path d="M${x1-31} ${y}H${x1}M${x2} ${y}h31" stroke="#d98a4e" stroke-width="15"/>`:'');
 let s='';for(let i=0;i<9;i++){const x=170+i*76;s+=`<path d="M${x} ${yl+24}V${yd-24}" stroke="var(--v)" stroke-width="7" stroke-linecap="round" stroke-dasharray="2 15" stroke-dashoffset="${(-t*40).toFixed(1)}" opacity="${(field*(.55+.45*pulse)).toFixed(3)}"/>`}
 s+=wire(-20,980,yl,'#d52a42')+wire(120,840,yd,'#e8ebec',1)+tx(40,60,'Live wire, 120 V')+tx(120,312,'Cut at both ends');
 const gx=(x,y)=>`<path d="M${x} ${y}v12M${x-26} ${y+12}h52M${x-17} ${y+24}h34M${x-8} ${y+36}h16" stroke="var(--ink)" stroke-width="7" fill="none" stroke-linecap="round"/>`;
 const py=mix(340,yd+16,probe);
 s+=`<path d="M${mx+140} 720v20" stroke="var(--ink)" stroke-width="9"/>${gx(mx+140,738)}<path d="M${mx+40} ${my+20}C${mx+40} ${my-60} ${mx-20} ${Math.min(my-10,py+150)} ${mx-20} ${py+60}" fill="none" stroke="#b41029" stroke-width="11"/><path d="M${mx-20} ${py}v26" stroke="var(--ink)" stroke-width="8"/><rect x="${mx-33}" y="${py+24}" width="26" height="80" rx="9" fill="#d52a42" stroke="var(--ink)" stroke-width="4"/>
 <rect x="${mx-40}" y="${my}" width="330" height="254" rx="24" fill="#f3b61f" stroke="var(--ink)" stroke-width="6"/><rect x="${mx-10}" y="${my+26}" width="270" height="110" rx="10" fill="#dfe8dc" stroke="var(--ink)" stroke-width="5"/><text x="${mx+190}" y="${my+108}" text-anchor="end" font-size="86" font-weight="600" font-family="Barlow" style="font-variant-numeric:tabular-nums">${read.toFixed(1)}</text>${tx(mx+246,my+108,'V','var(--ink)','end',44)}<circle cx="${mx+125}" cy="${my+194}" r="38" fill="#2b3236" stroke="var(--ink)" stroke-width="5"/><path d="M${mx+125} ${my+194}l-20 -26" stroke="#fff" stroke-width="7" stroke-linecap="round"/>`;
 if(load>0)s+=`<g opacity="${load}"><path d="M440 ${yd+16}V430l-26 14 52 26-52 27 52 27-52 27 52 26-26 13V650" fill="none" stroke="var(--ink)" stroke-width="9" stroke-linejoin="round"/>${gx(440,650)}${tx(394,500,'3 kΩ','var(--ink)','end')}${tx(394,543,'load','var(--ink)','end')}</g>`;
 return`<svg viewBox="0 0 ${W} ${H}" width="${W}" height="${H}">${s}</svg>`}
const endCard=(t,a)=>{const o=ramp(t,a,a+.35);show($('#end'),o,(1-o)*30)};
function seekReel(t){hide();const S=REEL;let o,u;
 if(t<S.bench[1]){o=live(t,S.bench);captions(t,[[0,'Slide a resistor.<br>Watch the volts move.'],[3.5,'More ohms,<br>more of the voltage.']],o);runBench(t,q=>({V:120,R1:60,R2:R2at(q)}));show($('#figA'),o);stat(benchStat(R2at(t)),o)}
 else if(t<S.neutral[1]){u=t-S.neutral[0];o=live(t,S.neutral);captions(u,[[0,'Two loads share<br>a neutral.'],[2.6,'Lose the neutral…'],[4.2,'…and one load<br>gets 192 volts.']],o);stat(neutral(u,3),o);show($('#card'),o)}
 else if(t<S.coil[1]){u=t-S.coil[0];o=live(t,S.coil);captions(u,[[0,'Switch off<br>a 24 volt relay…'],[2.1,'…and the coil<br>kicks back 50 volts.']],o);put('#card',coil(u<1.9?mix(0,.285,u/1.9):mix(.285,1,Math.min(1,(u-1.9)/2.2))));show($('#card'),o);stat([['Coil','480 Ω, 1 H'],['Resistor across it','1 kΩ']],o)}
 else if(t<S.arms[1]){u=t-S.arms[0];o=live(t,S.arms);captions(u,[[0,'Voltage and current<br>spin together.'],[4,'Find the right speed<br>and they line up.']],o);runArms(u,q=>({R:8,L:30,C:800,f:fAt(q)}));show($('#figB'),o);stat(armStat(fAt(u)),o)}
 else endCard(t,S.end[0])}
function seekFeed(t){hide();const G=FEED;
 if(t<G.end){const o=1-ramp(t,G.end-.3,G.end);captions(t,[[0,'This wire is cut<br>at both ends.'],[G.touch,'Touch a meter to it.<br>60 volts.'],[G.why,'The live wire beside it<br>leaks across the gap.'],[G.load,'Add a real load.<br>1 volt.']],o);
  put('#card',ghost(t,{probe:ramp(t,G.touch-.3,G.touch+.5),t1:G.touch+.55,field:ramp(t,G.why,G.why+.6)*(1-.7*ramp(t,G.load+.6,G.load+1)),load:ramp(t,G.load,G.load+.5),t2:G.load+.7}));show($('#card'),o);
  if(t>G.why+.8){put('#foot',t<G.load?'Two wires side by side make a small capacitor.':'A low-impedance tester adds that load for you. Test before you touch.');show($('#foot'),o*(t<G.load?ramp(t,G.why+.8,G.why+1.2)*(1-ramp(t,G.load-.2,G.load)):ramp(t,G.load+1.2,G.load+1.6)))}}
 else endCard(t,G.end)}
window.LEN=(MODE==='reel'?REEL:FEED).len;
window.seek=t=>MODE==='reel'?seekReel(t):seekFeed(t);
window.picture=n=>{hide();document.body.className='pic p'+n;const foot=s=>{put('#foot',s);show($('#foot'),1)};
 if(n===1){title('Slide a resistor.<br>Watch the volts move.');runBench(4,()=>({V:120,R1:60,R2:40}));show($('#figA'),1);foot('A free lesson. Every circuit is solved as you change it.')}
 if(n===2){title('Lose the neutral and one load gets 192 volts.');stat(neutral(4,3));show($('#card'),1)}
 if(n===3){title('Switch off a 24 volt relay and the coil kicks back 50 volts.');put('#card',coil(1));show($('#card'),1);foot('480 Ω, 1 H coil with a 1 kΩ resistor across it.')}
 if(n===4){title('Cut at both ends.<br>Still reads 60 volts.');put('#card',ghost(.6,{probe:1,t1:-9,field:1,load:0,t2:99}));show($('#card'),1);foot('The live wire beside it leaks across the gap. A low-impedance tester shows the difference.')}
 if(n===5){title('Learn it in<br>your language.');show($('#langs4'),1)}};
