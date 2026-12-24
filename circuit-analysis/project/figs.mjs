import * as k from "./kit/iso-kit.mjs";import * as G from "./kit/lathe.mjs";import {writeFileSync} from "node:fs";
const S=k.solidSvg,L=k.lineSvg,D=k.dotsSvg;
const base=(P,PL,at,foot=22)=>{const o=[`<path class="iso-halo" d="${k.haloOf(PL,-17,12,P)}"/>`];const by=p=>[...p].sort((a,b)=>k.depthOf([...a,0],P)-k.depthOf([...b,0],P));
 for(const[x,y]of by(k.corners(PL,foot)))o.push(S(k.cylinder(x,y,8,-17,1.6,P,28),{tone:'lo'}),S(k.cylinder(x,y,6,-15.4,3.4,P,28),{tone:'mid'}));
 o.push(S(k.slabOf(PL,-12,12,P,8,1.6),{tone:'mid',inner:L(k.sideSeam(PL,-4,P,8),{tone:'faint'})}),L(k.planOutline(k.insetPlan(PL,5),0,P),{tone:'lo'}));
 const s=k.corners(PL,11);o.push(L(s.map(([x,y])=>k.ring(x,y,2.4,0,P,16)).join(''),{tone:'lo'}),D(s.map(([x,y])=>at([x,y,0])),{size:.6}));return o};
/* cable as three strokes over a rounded path, plus a moving-charge layer */
const cable=(P,pts,cls,r=2.4)=>{const at=p=>k.iso(p,P),q=pts.map(at),f=v=>v.toFixed(1);let d=`M${f(q[0][0])} ${f(q[0][1])}`;
 for(let i=1;i<q.length-1;i++){const a=q[i-1],b=q[i],c=q[i+1],la=Math.hypot(b[0]-a[0],b[1]-a[1]),lc=Math.hypot(c[0]-b[0],c[1]-b[1]),t=Math.min(11,la/2,lc/2);const p1=[b[0]-(b[0]-a[0])*t/la,b[1]-(b[1]-a[1])*t/la],p2=[b[0]+(c[0]-b[0])*t/lc,b[1]+(c[1]-b[1])*t/lc];d+=`L${f(p1[0])} ${f(p1[1])}Q${f(b[0])} ${f(b[1])} ${f(p2[0])} ${f(p2[1])}`}
 const e=q[q.length-1];d+=`L${f(e[0])} ${f(e[1])}`;const w=r*P.scale*2;
 return `<g class="cab ${cls}"><path class="c0" d="${d}" stroke-width="${(w+1.4).toFixed(2)}"/><path class="c1" d="${d}" stroke-width="${w.toFixed(2)}"/><path class="c2" d="${d}" stroke-width="${(w*.28).toFixed(2)}" transform="translate(-.4 -.7)"/>${cls.includes('loop')?`<path class="flow" d="${d}" stroke-width="${(w*.6).toFixed(2)}"/>`:''}</g>`};
const post=(P,x,y,z,cls)=>S(k.cylinder(x,y,4.4,z,2,P,24),{tone:'mid'})+S(k.cylinder(x,y,2.4,z+2,2.5,P,20),{tone:'mid'})+`<g class="${cls}">`+S(k.cylinder(x,y,3.9,z+4.5,6,P,24,.5),{tone:'hi'})+L(k.knurl(x,y,3.9,z+4.5,z+10.5,16,P),{tone:'lo'})+'</g>';
/* ---------- Fig 1: bench ---------- */
const W1=760,H1=470,PL={x:-172,y:-92,w:344,d:196,r:9};
const P=k.fitProjection([...k.boxCorners(PL,-17,0),[-150,-60,66]],W1,H1,{pad:16,azimuth:58,elevation:34});const at=p=>k.iso(p,P);
const o=base(P,PL,at,26);
/* rear ruler strip */
/* power supply */
const PS={x:-158,y:-74,w:70,d:104,r:4};
o.push(S(k.slabOf(k.insetPlan(PS,5),0,3,P,4),{tone:'lo'}),S(k.slabOf(PS,3,50,P,6,1.2),{tone:'mid',inner:L(k.sideSeam(PS,10,P,6)+k.sideSeam(PS,46,P,6),{tone:'faint'})}));
{const yf=PS.y+PS.d,xf=PS.x+PS.w;/* vents on +y face as closed slots */
 let v='';for(let i=0;i<7;i++){const x0=PS.x+13+i*7;const p=[[x0,yf,16],[x0+2.6,yf,16],[x0+2.6,yf,40],[x0,yf,40]].map(at);v+=k.pathOf(p,true)}o.push(L(v,{tone:'lo'}));
 /* front panel window on +x face */
 const win=[[xf,PS.y+8,18],[xf,PS.y+50,18],[xf,PS.y+50,40],[xf,PS.y+8,40]].map(at);o.push(`<path class="lcd" d="${k.pathOf(win,true)}"/>`,L(k.pathOf([[xf,PS.y+5,15.5],[xf,PS.y+53,15.5],[xf,PS.y+53,42.5],[xf,PS.y+5,42.5]].map(at),true),{tone:'mid'}));
 o.push(L([24,30,36].map(z=>k.pathOf([[xf,PS.y+76,z-2],[xf,PS.y+94,z-2],[xf,PS.y+94,z+1],[xf,PS.y+76,z+1]].map(at),true)).join(''),{tone:'lo'}));
 o.push(`<g transform="${k.sideMatrix([xf,PS.y+60],24,P,'right')}" id="lcdt0"></g>`);}
/* top of supply: knob, ticks, screws, posts */
const KN=[-123,-42],ZT=53;{const t=k.radialTicks(KN[0],KN[1],22,31,5,ZT,[2,4],P,-Math.PI*.75,Math.PI*1.5*31/30);o.push(L(t.minor,{tone:'lo'}),L(t.major,{tone:'mid'}));
 o.push(S(k.cylinder(KN[0],KN[1],15,ZT,3,P,48),{tone:'mid'}),S(k.cylinder(KN[0],KN[1],12.5,ZT+3,10,P,48,.8),{tone:'hi'}),L(k.knurl(KN[0],KN[1],12.5,ZT+3,ZT+12,44,P),{tone:'lo'}),`<path id="kn1" class="iso-line needle" d=""/>`);
 const c=k.corners(PS,6);o.push(L(c.map(([x,y])=>k.ring(x,y,1.8,ZT,P,14)).join(''),{tone:'lo'}),D(c.map(([x,y])=>at([x,y,ZT])),{size:.5}));}
const PP=[-104,-4],PM=[-104,18];
/* rheostat builder */
const rheo=(id,x0,x1,y,Zc=21,R=12)=>{const a=[],len=x1-x0,F=G.frameAlong([x0,y,Zc],[1,0,0]);
 a.push(S(k.slabOf({x:x0-9,y:y-15,w:len+18,d:30,r:3},0,3.5,P,5,.5),{tone:'mid'}));
 a.push(D(k.corners({x:x0-9,y:y-15,w:len+18,d:30},4).map(([x,z])=>at([x,z,3.5])),{size:.5}));
 const br=x=>S(k.slabOf({x:x-2.5,y:y-13,w:5,d:26,r:1},3.5,40,P,3,.5),{tone:'mid'})+D([at([x,y-9,43.5]),at([x,y+9,43.5])],{size:.45});
 a.push(br(x0-2.5));
 const tube=G.disc(0,len,R,F,P);let w='';for(let s=5;s<len-4;s+=2.6)w+=G.arcOf(F,s,R,P);
 a.push(`<g class="coil" id="${id}t">`+S(tube,{tone:'mid',inner:L(w,{tone:'lo'})})+`<path class="heat" d="${tube.fill}"/>`+'</g>');
 a.push(S(G.disc(0,4,R+1.6,F,P),{tone:'mid'}));
 a.push(S(G.disc(-1,len+1,1.7,G.frameAlong([x0,y,39],[1,0,0]),P),{tone:'mid'}));
 a.push(`<g id="${id}w" class="grab">`+S(k.slabOf({x:-4,y:y-5,w:8,d:10,r:1},33,2.6,P,3),{tone:'mid'})+S(k.slabOf({x:-7,y:y-7,w:14,d:14,r:2},35.6,8,P,4,.6),{lit:true})+D([at([-4,y-4,43.6]),at([4,y+4,43.6])],{size:.5})+S(k.cylinder(0,y,3,43.6,5,P,20),{tone:'mid'})+S(k.cylinder(0,y,6.2,48.6,4.4,P,32,.6),{lit:true})+L(k.knurl(0,y,6.2,48.6,53,24,P),{tone:'lo'})+'</g>');
 a.push(S(G.disc(len-4,len,R+1.6,F,P),{tone:'mid'}));
 a.push(br(x1+2.5));return a.join('')};
const X0=-52,X1=148,YA=-66,YB=-4;
/* cables on the plate, far ones first */
o.push(cable(P,[[PP[0]+0,PP[1],62],[PP[0]+16,PP[1]-1,60],[-83,-6,40],[-81,-10,2.6],[-73,-22,2.6],[-70,YA+4,2.6],[X0-12,YA+4,5]],'loop red'));
o.push(rheo('ra',X0,X1,YA));
o.push(cable(P,[[X1+11,YA+8,5],[X1+17,YA+14,2.6],[X1+17,YB-12,2.6],[X1+10,YB-6,5]],'loop red'));
/* tails: rod end to base terminal */
o.push(rheo('rb',X0,X1,YB));
/* meters */
const MR=25,MZ=11,MY=62,MX=[-28,46,120];
o.push(cable(P,[[X0-10,YB+8,5],[X0-17,YB+16,2.6],[X0-17,MY-10,2.6],[MX[0]-MR+6,MY-10,5]],'loop blue'));
o.push(cable(P,[[MX[0]-MR+5,MY+10,5],[-70,MY+10,2.6],[-82,MY-6,2.6],[-83,38,14],[-86,26,56],[PM[0],PM[1],62]],'loop blue'));
o.push(cable(P,[[X1-30,YB+16,3],[X1-34,YB+26,2.2],[MX[1]+14,YB+28,2.2],[MX[1]+12,MY-MR+4,5]],'thin',1.3),cable(P,[[X0+30,YB+16,3],[X0+34,YB+28,2.2],[MX[1]-14,YB+30,2.2],[MX[1]-12,MY-MR+4,5]],'thin',1.3));
/* posts on the supply (over cable ends) */
o.push(post(P,PP[0],PP[1],ZT,'pred'),post(P,PM[0],PM[1],ZT,'pblue'));
const A0=-Math.PI*.7,AS=Math.PI*1.4;
MX.forEach((mx,i)=>{o.push(S(k.cylinder(mx,MY,MR+2.5,0,2,P,64),{tone:'lo'}),S(k.cylinder(mx,MY,MR,2,MZ-2,P,72,.9),{tone:'hi',crease:'lo'}),L(k.knurl(mx,MY,MR,MZ-4,MZ,80,P,.3),{tone:'lo'}),L(k.sideArc(mx,MY,MR,MZ-4,P,40),{tone:'faint'}),`<path class="dial" d="${k.ring(mx,MY,MR-2.4,MZ,P,64)}"/>`,L(k.ring(mx,MY,MR-2.4,MZ,P,64),{tone:'lo'}));
 const t=k.radialTicks(mx,MY,MR-3.4,41,5,MZ,[1.8,3.6],P,A0,AS*41/40);o.push(L(t.minor,{tone:'lo'}),L(t.major,{tone:'mid'}));
 const lab=k.topMatrix([mx+3.5,MY+14],MZ,P,'x');o.push(`<text class="ml" x="${at([mx,MY,MZ])[0].toFixed(1)}" y="${(at([mx,MY,MZ])[1]+19).toFixed(1)}" text-anchor="middle">${'AVW'[i]}</text>`);
 o.push(`<path id="nd${i}" class="iso-line needle" d=""/>`,S(k.cylinder(mx,MY,2.6,MZ,1.6,P,20),{tone:'mid'}))});
/* bench name plate and front ruler */
{const n={x:-150,y:78,w:58,d:17,r:2};o.push(S(k.slabOf(n,0,.8,P,4),{tone:'lo'}),L(k.planOutline(k.insetPlan(n,1.8),.8,P),{tone:'faint'}),L([[0,40],[0,30],[0,36]].map(([a,b],i)=>k.lineOnTop([n.x+9,n.y+5+i*3.5],[n.x+9+b,n.y+5+i*3.5],.8,P)).join(''),{tone:'lo',free:true}),D([at([n.x+4,n.y+8.5,.8]),at([n.x+54,n.y+8.5,.8])],{size:.5}))}
const fig1=k.figureSvg({width:W1,height:H1,className:'figB',label:'A bench with an adjustable power supply, two slide-wire resistors in a loop, and three dial meters reading current, voltage and power.',body:o.join('')});
const u=k.axisVector(P,[1,0,0]);
/* ---------- Fig 2: phasor turntable ---------- */
const W2=760,H2=460,PT={x:-124,y:-112,w:248,d:226,r:9};
const Q=k.fitProjection([...k.boxCorners(PT,-17,0),[0,-70,30]],W2,H2,{pad:18,azimuth:52,elevation:38});const aq=p=>k.iso(p,Q);
const z=base(Q,PT,aq,24),PTAT=z.length;const C=[-14,-30],R=72,MO=[96,-84];
z.push(S(k.cylinder(C[0],C[1],R+5,0,3,Q,80),{tone:'lo'}),S(k.cylinder(C[0],C[1],R,3,5,Q,90,.9),{tone:'mid',crease:'lo'}),L(k.sideArc(C[0],C[1],R,5.4,Q,50),{tone:'faint'}));
{const t=k.radialTicks(C[0],C[1],R-2,72,6,8,[2.4,5],Q);z.push(L(t.minor,{tone:'lo'}),L(t.major,{tone:'mid'}),L([.33,.66].map(q=>k.ring(C[0],C[1],(R-10)*q,8,Q,50)).join('')+k.ring(C[0],C[1],R-9,8,Q,70),{tone:'faint'}));
 z.push(L(k.lineOnTop([C[0]-R+10,C[1]],[C[0]+R-10,C[1]],8,Q)+k.lineOnTop([C[0],C[1]-R+10],[C[0],C[1]+R-10],8,Q),{tone:'faint'}))}
{const n={x:-114,y:-104,w:52,d:15,r:2};z.unshift();const pl=[S(k.slabOf(n,0,.8,Q,4),{tone:'lo'}),L(k.planOutline(k.insetPlan(n,1.8),.8,Q),{tone:'faint'}),D([aq([n.x+4,n.y+7.5,.8]),aq([n.x+48,n.y+7.5,.8])],{size:.5})];
 /* drive pulley and belt, behind the platter */
 const dx=MO[0]-C[0],dy=MO[1]-C[1],d=Math.hypot(dx,dy),b=Math.atan2(dy,dx),g=Math.acos((R+5-9)/d),belt=[1,-1].map(q=>{const t=b+q*g;return k.lineOnTop([C[0]+(R+5)*Math.cos(t),C[1]+(R+5)*Math.sin(t)],[MO[0]+9*Math.cos(t),MO[1]+9*Math.sin(t)],3,Q)}).join('');
 pl.push(S(k.slabOf({x:MO[0]-17,y:MO[1]-17,w:34,d:34,r:5},0,1.6,Q,6,.5),{tone:'lo'}),D(k.corners({x:MO[0]-17,y:MO[1]-17,w:34,d:34},5).map(([x,y])=>aq([x,y,1.6])),{size:.6}),S(k.cylinder(MO[0],MO[1],9,1.6,4,Q,36),{tone:'mid'}),L(belt,{tone:'mid'}),S(k.cylinder(MO[0],MO[1],11,5.6,3,Q,40,.5),{tone:'mid'}),S(k.cylinder(MO[0],MO[1],6.5,8.6,9,Q,32,.6),{tone:'hi'}),L(k.knurl(MO[0],MO[1],6.5,8.6,17.4,24,Q),{tone:'lo'}),'<path id="mo" class="iso-line" data-tone="hi" d=""/>');z.splice(PTAT,0,...pl)}
z.push('<g id="arms"></g>',S(k.cylinder(C[0],C[1],5,8,11,Q,28,.5),{tone:'mid'}),L(k.knurl(C[0],C[1],5,8,19,18,Q),{tone:'lo'}),D([aq([C[0],C[1],19])],{size:.7}));
const YV=64,YI=92;

for(const [y,id] of [[YV,'V'],[YI,'I']]){z.push(`<path id="lk${id}" class="iso-line lk ${id==='V'?'red':'blue'}" d=""/>`);const st={x:-104,y:y-9.5,w:208,d:19,r:1.5};z.push(S(k.slabOf(st,0,2,Q,3),{tone:'lo'}));const t=k.topTicks(-100,100,5,4,y+4.4,2,[2.2,4.2],Q);z.push(L(t.minor,{tone:'lo'}),L(t.major,{tone:'mid'}));
 z.push(S(k.slabOf({x:-100,y:y-6,w:200,d:7,r:1},2,3,Q,3,.4),{tone:'mid'}));
 z.push(S(k.slabOf({x:-106,y:y-10,w:5,d:20,r:1.2},0,11,Q,3,.5),{tone:'mid'}));
 z.push(`<g id="cr${id}" class="${id==='V'?'pred':'pblue'}">`+S(k.slabOf({x:-8,y:y-9,w:16,d:13,r:2},5,6,Q,4,.6),{tone:'hi'})+S(k.cylinder(0,y-2.5,3.4,11,5,Q,22,.4),{tone:'hi'})+L(k.lineOnTop([0,y+0],[0,y+4],11,Q),{tone:'mid'})+'</g>');
 z.push(S(k.slabOf({x:101,y:y-10,w:5,d:20,r:1.2},0,11,Q,3,.5),{tone:'mid'}))}
const fig2=k.figureSvg({width:W2,height:H2,className:'figP',label:'A turntable carries a red voltage arm and a blue current arm. Each arm pushes a carriage along a straight rail in front of the disc.',body:z.join('')});
writeFileSync('figs.json',JSON.stringify({fig1,fig2,m:{P,Q,KN,ZT,MX,MY,MR,MZ,A0,AS,X0,X1,YA,YB,C,R,YV,YI,MO,u}}));
console.log(fig1.length,fig2.length,Object.keys(JSON.parse(JSON.stringify(P))),u);
