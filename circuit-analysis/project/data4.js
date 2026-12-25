/* Selected problems from Alexander & Sadiku, on topics Karris leaves out. */
const rlc=(R,L,C,par)=>{const a=par?1/(2*R*C):R/(2*L),w=1/Math.sqrt(L*C);return{a,w,k:Math.abs(a-w)<.004*w?'critically damped':a>w?'overdamped':'underdamped'}};
CH.push({n:11,name:'Second-order RLC',src:'A',ideas:[
['Two stores of energy','A coil and a capacitor pass energy back and forth while resistance drains it.','s² + 2αs + ω₀² = 0'],
['Damping α','How fast the envelope dies.','series R/2L, parallel 1/2RC'],
['Natural frequency ω₀','How fast it would ring with no loss.','ω₀ = 1/√(LC)'],
['Three behaviours','α > ω₀: no overshoot. α = ω₀: fastest without overshoot. α < ω₀: rings.','ω_d = √(ω₀² − α²)']],
labs:[
{id:'8.7',t:'Series RLC: which kind of damping?',q:'The capacitor starts at 10 V and the loop is closed at t = 0. Classify the damping, then find a value of R that makes it ring.',
c:'C C 0,0 0,2 5u <;R R 0,0 2,0 20k;L L 2,0 2,2 .2m;w 0,2 2,2',x:{v0:[10,'V',1,50,'v_C at t = 0']},tr:{T:x=>{const q=rlc(x.R,x.L,x.C);return q.a>q.w?Math.min(5*x.R*x.C,60/q.w*q.a/q.w):12/Math.max(q.a,q.w/8)},init:x=>({C:x.v0})},rg:{R:[0,30e3],L:'log'},
o:[['v_C','V',s=>s.v('C')],['i','A',s=>-s.i('C')]],k:[['α','s⁻¹',x=>rlc(x.R,x.L,x.C).a,5e7],['ω₀','rad/s',x=>rlc(x.R,x.L,x.C).w,31623],['kind','',x=>rlc(x.R,x.L,x.C).k],['R for critical','Ω',x=>2*Math.sqrt(x.L/x.C),12.65]],pr:[['ring: 2 Ω',{R:2}],['critical: 12.65 Ω',{R:12.649}]],
h:()=>'Compare α = R/2L with ω₀ = 1/√(LC). Here α is far larger, so it is heavily overdamped. The changeover is at R = 2√(L/C), only 12.6 Ω.'},
{id:'8.13',t:'Resistor for critical damping',q:'A series circuit has R in parallel with 60 Ω, then 0.01 F and 4 H. What R gives critical damping?',
c:'C C 0,0 0,2 .01 <;R R 0,0 2,0 120;w 0,0 0,-1;R Rp 0,-1 2,-1 60;w 2,-1 2,0;L L 2,0 4,0 4;w 4,0 4,2 0,2',x:{v0:[10,'V',1,50,'v_C at t = 0']},tr:{T:3,init:x=>({C:x.v0})},
o:[['v_C','V',s=>s.v('C'),t=>10*(1+5*t)*Math.exp(-5*t)]],k:[['R for critical','Ω',x=>{const t=2*Math.sqrt(x.L/x.C);return t<x.Rp?1/(1/t-1/x.Rp):NaN},120],['kind','',x=>rlc(1/(1/x.R+1/x.Rp),x.L,x.C).k]],h:()=>'Critical damping needs a total of 2√(L/C) = 40 Ω. R∥60 = 40 gives R = 120 Ω.'},
{id:'8.17',t:'Switch from source to discharge',q:'The switch moves from A to B at t = 0. Find v(t) across the capacitor.',
c:'I is 0,2.6 0,0 5 <;R Ra 1.5,0 1.5,2.6 4 <;w 0,0 1.5,0;S SA 1.5,0 3,0 1 0;S SB 3,0 3,1.2 0 1 <;R Rb 3,1.2 3,2.6 10 <;L L 3,0 5,0 .25;C C 5,0 5,2.6 .04;w 0,2.6 5,2.6',tr:{T:2},
o:[['v','V',s=>s.v('C'),t=>21.552*Math.exp(-2.6795*t)-1.547*Math.exp(-37.32*t)]],k:[['α','s⁻¹',x=>x.Rb/2/x.L,20],['ω₀','rad/s',x=>1/Math.sqrt(x.L*x.C),10]],h:()=>'Before: 5 A × 4 Ω = 20 V on C and no current in L. After: a series circuit with R = 10 Ω, so α = 20, ω₀ = 10 and the roots are −2.68 and −37.3.'},
{id:'8.19',t:'Lossless ringing',q:'The switch opens at t = 0, leaving only L and C. Find v(t).',
c:'V vs 0,0 0,2 120 <;R R 0,0 1.6,0 10;S S 1.6,0 3,0 1 0;L L 3,0 3,2 4;C C 5,2 5,0 1;w 3,0 5,0;w 0,2 5,2',tr:{T:30},o:[['v','V',s=>s.v('C'),t=>24*Math.sin(.5*t)],['i_L','A',s=>s.i('L'),t=>12*Math.cos(.5*t)]],k:[['ω₀','rad/s',x=>1/Math.sqrt(x.L*x.C),.5],['peak v','V',x=>x.vs/x.R*Math.sqrt(x.L/x.C),24]],h:()=>'Before: 120/10 = 12 A in the coil. After: ½LI² = ½CV² gives the peak, 12√(L/C) = 24 V, at ω₀ = 0.5 rad/s, for ever.'},
{id:'8.21',t:'Series RLC inside a larger network',q:'The switch opens at t = 0. Find the capacitor voltage.',
c:'V vs 0,1 0,3.6 24 <;R Ra 0,1 1.6,1 12;S S 1.6,1 3,1 1 0;R Rb 3,1 3,3.6 60 <;R Rc 3,1 4.6,1 6;L L 4.6,1 4.6,2.3 3;C C 4.6,2.3 4.6,3.6 37.037m;w 3,1 3,0;R Rd 3,0 6.4,0 15;R Re 6.4,0 6.4,3.6 25;w 0,3.6 6.4,3.6',tr:{T:5},
o:[['v','V',s=>s.v('C'),t=>18*Math.exp(-t)-2*Math.exp(-9*t)]],k:[['α','s⁻¹',x=>(x.Rc+1/(1/x.Rb+1/(x.Rd+x.Re)))/2/x.L,5],['ω₀','rad/s',x=>1/Math.sqrt(x.L*x.C),3]],h:()=>'Before: 24 V divides between 12 Ω and 60∥40 = 24 Ω, so v = 16 V. After: L sees 6 + 24 = 30 Ω. α = 5, ω₀ = 3, roots −1 and −9.'},
{id:'8.5',t:'Step of current into a parallel network',q:'A 4 A source turns on at t = 0. Find the starting and final values, and the shape between them.',
c:'I is 0,2 0,0 4 <;R Ra 1.6,0 1.6,2 4;C C 3.2,0 3.2,2 .25;L L 3.2,0 5.1,0 1;R Rb 5.1,0 5.1,2 6;w 0,0 3.2,0;w 0,2 5.1,2',tr:{T:3,zero:1,src:{is:(t,x)=>t<0?0:x.is}},
o:[['i in 4 Ω','A',s=>s.i('Ra')],['v on 6 Ω','V',s=>s.v('Rb')]],k:[['final i','A',x=>x.is*x.Rb/(x.Ra+x.Rb),2.4],['final v','V',x=>x.is*x.Ra*x.Rb/(x.Ra+x.Rb),9.6]],h:()=>'At 0⁺ the capacitor holds 0 V, so both start at zero. di/dt = (4 A/0.25 F)/4 Ω = 4 A/s. At the end L is a short and C is open: a current divider.'},
{id:'8.23',t:'Capacitor for a chosen damping',q:'A parallel circuit has 10 Ω, 20 mH, 10 mF and an unknown C. What C gives α = 1?',
c:'R R 0,0 0,2 10 <;L L 1.7,0 1.7,2 20m;C C 3.2,0 3.2,2 40m;C Cf 4.8,0 4.8,2 10m;w 0,0 4.8,0;w 0,2 4.8,2',x:{v0:[10,'V',1,50,'Starting voltage']},tr:{T:4,init:x=>({C:x.v0,Cf:x.v0})},
o:[['v','V',s=>s.v('R')]],k:[['α','s⁻¹',x=>1/2/x.R/(x.C+x.Cf),1],['C for α = 1','F',x=>1/2/x.R-x.Cf,40e-3],['ω₀','rad/s',x=>1/Math.sqrt(x.L*(x.C+x.Cf)),31.62]],h:()=>'α = 1/(2RC_total) = 1 needs C_total = 50 mF, so C = 40 mF. ω₀ = 31.6 is far above α, so it rings.'},
{id:'8.79',t:'Smoothing a motor-like load',q:'A load is 12 Ω in parallel with 100 mH. What capacitor makes the combination critically damped?',
c:'R R 0,0 0,2 12 <;L L 1.7,0 1.7,2 100m;C C 3.4,0 3.4,2 173.61u;w 0,0 3.4,0;w 0,2 3.4,2',x:{v0:[10,'V',1,50,'Starting voltage']},tr:{T:.03,init:x=>({C:x.v0})},o:[['v','V',s=>s.v('R')]],k:[['C for critical','F',x=>x.L/4/x.R**2,173.61e-6],['kind','',x=>rlc(x.R,x.L,x.C,1).k]],h:()=>'1/(2RC) = 1/√(LC) gives C = L/(4R²).'}],
quiz:[['α is less than ω₀. The response…',['rings','creeps','is critically damped'],0,'Underdamped: a sine inside a falling envelope.'],
['In a series RLC circuit, raising R…',['raises α','lowers α','changes ω₀'],0,'α = R/2L, and ω₀ does not depend on R.']]});

const Y3=(V,load)=>`V va 1.4,0 0,0 ${V};V vb 1.4,1.6 0,1.6 ${V};V vc 1.4,3.2 0,3.2 ${V};w 0,0 0,3.2;${load}`,P3={va:0,vb:-120,vc:120};
CH.push({n:12,name:'Three-phase circuits',src:'A',ideas:[
['Three sources, 120° apart','Balanced, they always add to zero, so the neutral carries nothing.','V_a + V_b + V_c = 0'],
['Line and phase, wye','Line voltage is √3 times phase voltage. The currents are equal.','V_L = √3·V_p'],
['Line and phase, delta','Line current is √3 times phase current. The voltages are equal.','I_L = √3·I_p'],
['Power','The total does not pulsate when the load is balanced.','P = √3·V_L·I_L·cos θ']],
labs:[
{id:'12.7',t:'Balanced wye to wye',q:'Find the line currents. Then change one phase impedance and see the balance go.',ac:1,view:'ph',
c:Y3(440,'w 1.4,0 3,0;w 1.4,1.6 3,1.6;w 1.4,3.2 3,3.2;R Ra 3,0 4.6,0 6;XC Xa 4.6,0 6.2,0 8;R Rb 3,1.6 4.6,1.6 6;XC Xb 4.6,1.6 6.2,1.6 8;R Rc 3,3.2 4.6,3.2 6;XC Xc 4.6,3.2 6.2,3.2 8;w 6.2,0 6.2,3.2'),ph:P3,marks:[['n',0,1.6],['N',6.2,1.6,1]],
o:[['I_a','A',s=>s.i('Ra'),[44,53.13]],['I_b','A',s=>s.i('Rb'),[44,-66.87]],['I_c','A',s=>s.i('Rc'),[44,173.13]],['V_Nn','V',s=>s.n('6.2,1.6').sub(s.n('0,1.6'))]],h:()=>'Balanced means N sits at the same voltage as n, so solve one phase: I_a = 440/(6 − j8). The others are the same, turned by 120°.'},
{id:'12.11',t:'Balanced wye to delta',q:'The source is 440 V per phase and each leg of the delta is 2 − j3 Ω. Find the line voltage and line current.',ac:1,view:'ph',
c:Y3(440,'w 1.4,0 5.2,0;w 1.4,1.6 3,1.6;w 1.4,3.2 5.2,3.2;R R1 3,0 3,.8 2 <;XC X1 3,.8 3,1.6 3 <;R R2 3,1.6 3,2.4 2 <;XC X2 3,2.4 3,3.2 3 <;R R3 5.2,3.2 5.2,1.6 2;XC X3 5.2,1.6 5.2,0 3'),ph:P3,
o:[['V_ab','V',s=>s.v('va').sub(s.v('vb')),[762.1,30]],['I_a','A',s=>s.i('va').mul(-1),[366.1,56.31]],['phase current AB','A',s=>s.i('R1'),[211.4,86.31]]],h:()=>'V_L = √3 × 440. Phase current = V_L/|2 − j3|. Line current is √3 times that.'},
{id:'12.51',t:'Unbalanced delta',q:'A 120 V wye source feeds a delta with 100 Ω, j100 Ω and −j100 Ω. Find the phase and line currents.',ac:1,view:'ph',
c:Y3(120,'w 1.4,0 5.2,0;w 1.4,1.6 3,1.6;w 1.4,3.2 5.2,3.2;R Zab 3,0 3,1.6 100 <;XC Zbc 3,1.6 3,3.2 100 <;XL Zca 5.2,3.2 5.2,0 100'),ph:{va:90,vb:-30,vc:-150},
o:[['I_AB','A',s=>s.i('Zab'),[2.078,120]],['I_BC','A',s=>s.i('Zbc'),[2.078,90]],['I_CA','A',s=>s.i('Zca'),[2.078,150]],['I_a','A',s=>s.i('va').mul(-1),[1.0759,45]],['I_b','A',s=>s.i('vb').mul(-1),[1.0759,15]],['I_c','A',s=>s.i('vc').mul(-1),[2.078,-150]]],
note:'The appendix gives I_a = 2.939∠165° A. Its own phase currents, 2.078∠120° − 2.078∠150°, give 1.076∠45° A. The other five values agree.',h:()=>'Each delta leg sits directly across two lines, so I_AB = V_ab/Z_AB and so on. Then I_a = I_AB − I_CA, I_b = I_BC − I_AB, I_c = I_CA − I_BC.'},
{id:'12.41',t:'Line current from load power',q:'A balanced delta load takes 5 kW at 0.8 lagging from a 400 V system. Find the line current.',
x:{P:[5000,'W',500,5e4],pf:[.8,'',.3,1,'Power factor'],V:[400,'V',200,690,'Line voltage']},o:[['line current','A',s=>s.x.P/(Math.sqrt(3)*s.x.V*s.x.pf),9.021],['apparent power','VA',s=>s.x.P/s.x.pf,6250],['phase current','A',s=>s.x.P/(3*s.x.V*s.x.pf),5.208]],h:()=>'I_L = P/(√3·V_L·pf). The formula is the same for wye and delta loads.',sweep:'pf'},
{id:'12.47',t:'Three loads on one bus',q:'250 kVA at 0.8 lagging, 300 kVA at 0.95 leading and 450 kVA at unity share a 13.8 kV bus. Find the line current and power factor.',
x:{S1:[250e3,'VA',0,1e6],p1:[.8,'',.3,1,'pf 1, lagging'],S2:[300e3,'VA',0,1e6],p2:[.95,'',.3,1,'pf 2, leading'],S3:[450e3,'VA',0,1e6],V:[13800,'V',400,35e3,'Line voltage']},
pre(s){const x=s.x,q=p=>Math.sqrt(1-p*p);s.P=x.S1*x.p1+x.S2*x.p2+x.S3;s.Q=x.S1*q(x.p1)-x.S2*q(x.p2);s.S=Math.hypot(s.P,s.Q)},
o:[['line current','A',s=>s.S/Math.sqrt(3)/s.x.V,39.19],['power factor','',s=>s.P/s.S,.9982],['P','W',s=>s.P,935e3],['Q','VAR',s=>s.Q,56.3e3]],h:(s,F)=>T`Add P and Q separately, never kVA: P = ${F(s.P,'W')}, Q = ${F(s.Q,'VAR')}. The leading load cancels most of the lagging VARs.`},
{id:'12.71',t:'Two-wattmeter method',q:'Two wattmeters measure a balanced load. Change the power factor angle and watch the readings part company. (Balanced version of A&S section 12.10; values are ours.)',
x:{V:[208,'V',100,690,'Line voltage'],I:[20,'A',1,100,'Line current'],th:[30,'°',-90,90,'Load angle']},o:[['W₁','W',s=>s.x.V*s.x.I*Math.cos((s.x.th+30)/R2D),2080],['W₂','W',s=>s.x.V*s.x.I*Math.cos((s.x.th-30)/R2D),4160],['total P','W',s=>Math.sqrt(3)*s.x.V*s.x.I*Math.cos(s.x.th/R2D),6240],['total Q','VAR',s=>Math.sqrt(3)*s.x.V*s.x.I*Math.sin(s.x.th/R2D),3602.7]],sweep:'th',h:()=>'P = W₁ + W₂ and Q = √3(W₂ − W₁). At 60° one meter reads zero. Beyond that it runs backwards.'}],
quiz:[['A 480 V wye system has a phase voltage of about…',['277 V','480 V','831 V'],0,'480/√3.'],
['The neutral current of a balanced wye load is…',['zero','three times the line current','√3 times the line current'],0,'Three equal phasors 120° apart add to nothing.']]});

CH.push({n:13,name:'Coupled coils and transformers',src:'A',ideas:[
['Mutual inductance','Changing current in one coil induces voltage in the other.','v₂ = M·di₁/dt'],
['Dots','Current entering a dot makes the other coil’s dotted end positive.','+M when both enter dots'],
['Coupling','k = 0 is none and k = 1 is perfect.','M = k√(L₁L₂)'],
['Ideal transformer','Voltage goes up by n, current goes down by n, and impedance changes by n².','Z_in = Z_L/n²']],
labs:[
{id:'13.1',t:'Three coils in series',q:'Coils of 12, 16 and 20 H are in series with mutual inductances of 8, 10 and 4 H. The dots make the first two oppose and the last one aid. Find the total.',
x:{L1:[12,'H',1,40],L2:[16,'H',1,40],L3:[20,'H',1,40],M12:[8,'H',0,20,'M₁₂, opposing'],M23:[10,'H',0,20,'M₂₃, opposing'],M13:[4,'H',0,20,'M₁₃, aiding']},o:[['L_total','H',s=>s.x.L1+s.x.L2+s.x.L3-2*s.x.M12-2*s.x.M23+2*s.x.M13,20]],h:()=>'Each pair contributes twice, once in each coil: L₁ + L₂ + L₃ − 2M₁₂ − 2M₂₃ + 2M₁₃.'},
{id:'13.5',t:'Largest inductance from two coupled coils',q:'50 mH and 120 mH with k = 0.5. Find the largest inductance in series and in parallel.',
x:{L1:[50e-3,'H',1e-3,.3],L2:[120e-3,'H',1e-3,.3],k:[.5,'',0,.95]},pre(s){s.M=s.x.k*Math.sqrt(s.x.L1*s.x.L2)},o:[['series, aiding','H',s=>s.x.L1+s.x.L2+2*s.M,247.4e-3],['parallel, aiding','H',s=>(s.x.L1*s.x.L2-s.M**2)/(s.x.L1+s.x.L2-2*s.M),48.62e-3],['M','H',s=>s.M,38.73e-3]],h:(s,F)=>T`M = k√(L₁L₂) = ${F(s.M,'H')}. Series: L₁+L₂+2M. Parallel: (L₁L₂−M²)/(L₁+L₂−2M).`,sweep:'k'},
{id:'13.7',t:'Coupled circuit with opposite dots',q:'Find V_o across the 1 Ω resistor.',ac:1,
c:'V vs 0,0 0,2 24 <;R R1 0,0 1.7,0 2;XL L1 1.7,0 1.7,2 6 <;XL L2 2.9,2 2.9,0 4;XM M L1 L2 1;R R2 2.9,0 4.4,0 1;XC C 4.4,0 5.9,0 1;R Ro 5.9,0 5.9,2 1;w 0,2 1.7,2;w 2.9,2 5.9,2',
o:[['V_o','V',s=>s.v('Ro'),[1.081,144.16]],['I₁','A',s=>s.i('R1')]],h:(s,F)=>T`Mesh 1: (2 + j6)I₁ + jM·I₂ = 24. Mesh 2: jM·I₁ + (2 + j4 − j1)I₂ = 0, with the sign set by the dots. The dot is at the bottom of the second coil, so V_o is reversed.`},
{id:'13.17',t:'Impedance seen through a coupling',q:'k = 0.6 couples 12 mH and 30 mH. The load is 60 Ω and 15 mH, which is j40 Ω at this frequency. Find Z_in.',ac:1,
c:'V _t 0,0 0,2 1;R R1 0,0 1.9,0 22;L L1 1.9,0 1.9,2 12m <;L L2 3.1,2 3.1,0 30m;M M L1 L2 11.384m;R R2 3.1,0 5,0 60;L LL 5,0 5,2 15m;w 0,2 1.9,2;w 3.1,2 5,2',d:{M:x=>x.k*Math.sqrt(x.L1*x.L2)},x:{k:[.6,'',0,.99],w:[2666.67,'rad/s','log']},
o:[['Z_in','Ω',s=>cx(-1).div(s.i('_t')),[36.01,45.89]]],sweep:'k',h:(s,F)=>T`Z_in = R₁ + jωL₁ + (ωM)²/(Z of the whole second loop). The last term is the reflected impedance. It vanishes at k = 0.`},
{id:'13.33',t:'Reflected impedance',q:'Find the input impedance of the air-core transformer.',ac:1,
c:'V _t 0,0 0,2 1;R R1 0,0 1.9,0 10;XL L1 1.9,0 1.9,2 12 <;XL L2 3.1,2 3.1,0 40;XM M L1 L2 15;R R2 3.1,0 5,0 20;XC C 5,0 5,2 5;w 0,2 1.9,2;w 3.1,2 5,2',o:[['Z_in','Ω',s=>cx(-1).div(s.i('_t')),[14.637,29.26]]],sweep:'M',h:()=>'10 + j12 + 15²/(20 + j40 − j5) = 12.77 + j7.15 Ω. The secondary’s inductance comes back looking capacitive.'},
{id:'13.37',t:'Step-up transformer',q:'A 240/2,400 V ideal transformer feeds 50 kW into a resistive load. Find the turns ratio and both currents.',
x:{V1:[240,'V',100,1000,'Primary'],V2:[2400,'V',100,15e3,'Secondary'],P:[50e3,'W',1e3,2e5]},o:[['turns ratio n','',s=>s.x.V2/s.x.V1,10],['I₁','A',s=>s.x.P/s.x.V1,208.3],['I₂','A',s=>s.x.P/s.x.V2,20.83],['load seen by primary','Ω',s=>s.x.V1**2/s.x.P,1.152]],h:()=>'Power in equals power out, so I = P/V on each side. The load resistance looks n² times smaller from the primary.'}],
quiz:[['A transformer with n = 2 feeds 8 Ω. The primary sees…',['2 Ω','4 Ω','32 Ω'],0,'Z_L/n² = 8/4.'],
['Two series coils aid each other. The total is…',['L₁+L₂−2M','L₁+L₂+2M','L₁+L₂'],1,'Each coil gains M from the other.']]});

const lg=1;
CH.push({n:14,name:'Frequency response',src:'A',ideas:[
['Transfer function','Output over input as a function of frequency.','H(ω) = V_o/V_i'],
['Decibels','Twenty times the log of a voltage ratio. Half power is −3 dB.','20·log₁₀|H|'],
['Resonance','Inductive and capacitive reactance cancel.','ω₀ = 1/√(LC)'],
['Quality factor','High Q means a narrow peak.','Q = ω₀/B']],
labs:[
{id:'14.1',t:'Current divider with a coil',q:'Find I_o/I_i for a current source feeding R in parallel with L, with the output taken in R. Sweep the frequency.',ac:1,view:'db',ref:'is',
c:'I is 0,2 0,0 1 <;R R 1.9,0 1.9,2 100;L L 3.8,0 3.8,2 .1;w 0,0 3.8,0;w 0,2 3.8,2',x:{w:[1000,'rad/s','log']},o:[['I_o / I_i, in L','',s=>s.i('L'),[.7071,-45]],['in R','',s=>s.i('R'),[.7071,45]]],k:[['ω₀','rad/s',x=>x.R/x.L,1000]],h:()=>'In L: 1/(1 + jω/ω₀) with ω₀ = R/L, a low-pass. In R: the complement, a high-pass. They cross at −3 dB.'},
{id:'14.25',t:'Series RLC around resonance',q:'R = 2 kΩ, L = 40 mH, C = 1 µF. Find the impedance at resonance and at ¼, ½, 2 and 4 times that frequency.',ac:1,
c:'V _t 0,0 0,2 1;R R 0,0 2,0 2k;L L 2,0 4,0 40m;C C 4,0 4,2 1u;w 0,2 4,2',x:{w:[5000,'rad/s','log']},o:[['Z','Ω',s=>cx(-1).div(s.i('_t')),[2000,0]]],k:[['ω₀','rad/s',x=>1/Math.sqrt(x.L*x.C),5000]],pr:[['¼ ω₀',{w:1250}],['½ ω₀',{w:2500}],['2 ω₀',{w:1e4}],['4 ω₀',{w:2e4}]],sweep:'w',h:()=>'Z = R + j(ωL − 1/ωC). Below resonance it is capacitive, above it is inductive, and at ω₀ only R is left.'},
{id:'14.27',t:'Design a series resonator',q:'Choose R, L and C for ω₀ = 40 rad/s and a bandwidth of 10 rad/s. Pick R, and the rest follows.',ac:1,view:'db',
c:'V vs 0,0 0,2 1 <;L L 0,0 1.8,0 .1;C C 1.8,0 3.6,0 6.25m;R R 3.6,0 3.6,2 1;w 0,2 3.6,2',d:{L:x=>x.R/x.B,C:x=>x.B/x.R/x.w0**2},x:{w0:[40,'rad/s',5,200,'Target ω₀'],B:[10,'rad/s',1,40,'Target bandwidth'],w:[40,'rad/s','log']},
o:[['v_R','V',s=>s.v('R'),[1,0]]],k:[['L','H',x=>x.R/x.B,.1],['C','F',x=>x.B/x.R/x.w0**2,6.25e-3],['Q','',x=>x.w0/x.B,4]],h:()=>'B = R/L gives L. ω₀² = 1/(LC) gives C. With R = 1 Ω: L = 0.1 H and C = 6.25 mF.',
note:'The appendix gives C = 25 mF. With L = 0.1 H that puts ω₀ at 20 rad/s. For 40 rad/s, C must be 6.25 mF.'},
{id:'14.29',t:'Loaded tank circuit',q:'A source behind 12 kΩ drives 45 kΩ, 1 µF and 60 mH in parallel. Find ω₀, B and Q.',ac:1,view:'db',
c:'V vs 0,0 0,2 20 <;R Ra 0,0 1.8,0 12k;R Rb 1.8,0 1.8,2 45k;C C 3.4,0 3.4,2 1u;L L 5,0 5,2 60m;w 1.8,0 5,0;w 0,2 5,2',x:{w:[4082,'rad/s','log']},o:[['v','V',s=>s.v('L'),15.79]],k:[['ω₀','rad/s',x=>1/Math.sqrt(x.L*x.C),4082],['B','rad/s',x=>(1/x.Ra+1/x.Rb)/x.C,105.55],['Q','',x=>1/Math.sqrt(x.L*x.C)/((1/x.Ra+1/x.Rb)/x.C),38.67]],h:()=>'Turn the source into a current source. Then 12k∥45k = 9.47k is the damping, and B = 1/(RC).'},
{id:'14.39',t:'Tank with a lossy coil',q:'The coil has 50 Ω of its own. Where is the resonant frequency now?',ac:1,view:'db',
c:'I is 0,2.4 0,0 1m <;L L 2,0 2,1.2 40m;R R 2,1.2 2,2.4 50;C C 4,0 4,2.4 1u;w 0,0 4,0;w 0,2.4 4,2.4',x:{w:[4841,'rad/s','log']},o:[['v','V',s=>s.v('C'),.8]],k:[['ω₀, exact','rad/s',x=>Math.sqrt(Math.max(0,1/x.L/x.C-(x.R/x.L)**2)),4841],['1/√(LC)','rad/s',x=>1/Math.sqrt(x.L*x.C),5000]],h:()=>'Set the imaginary part of Y to zero: ω₀² = 1/(LC) − R²/L². The coil’s resistance lowers the frequency a little.'},
{id:'14.47',t:'RL low-pass filter',q:'2 mH in series with 10 kΩ, output across the resistor. Find the corner frequency.',ac:1,view:'db',
c:'V vs 0,0 0,2 1 <;L L 0,0 2,0 2m;R R 2,0 2,2 10k;w 0,2 2,2',x:{f:[795775,'Hz','log']},o:[['v_o','V',s=>s.v('R'),[.7071,-45]]],k:[['f_c','Hz',x=>x.R/x.L/2/PI,796e3]],h:()=>'H = R/(R + jωL). The corner is where ωL = R, so f_c = R/(2πL).'},
{id:'14.33',t:'Q from half-power points',q:'A parallel resonator has half-power points at 4.98 and 5.02 Mrad/s. Find Q and the resonant frequency.',
x:{w1:[4.98e6,'rad/s',4e6,5e6],w2:[5.02e6,'rad/s',5.001e6,6e6]},o:[['ω₀','rad/s',s=>Math.sqrt(s.x.w1*s.x.w2),5e6],['B','rad/s',s=>s.x.w2-s.x.w1,4e4],['Q','',s=>Math.sqrt(s.x.w1*s.x.w2)/(s.x.w2-s.x.w1),125]],h:()=>'Q = ω₀/B. For a high Q, ω₀ is close to the midpoint of the two.',sweep:'w2',so:2}],
quiz:[['−20 dB means the voltage ratio is…',['0.1','0.01','0.5'],0,'20·log(0.1) = −20.'],
['Bandwidth 100 rad/s and Q = 50 put ω₀ at…',['500 rad/s','5,000 rad/s','2 rad/s'],1,'ω₀ = Q·B.']]});

const four=(f,T,N,n=2400)=>{const a=Array(N+1).fill(0),b=Array(N+1).fill(0);for(let i=0;i<n;i++){const t=(i+.5)*T/n,v=f(t);for(let k=0;k<=N;k++){a[k]+=v*Math.cos(2*PI*k*t/T)*2/n;b[k]+=v*Math.sin(2*PI*k*t/T)*2/n}}a[0]/=2;return{a,b}};
const fseries=(id,t,q,x,wave,T,o,h,xu,extra)=>({id,t,q,x:{N:[5,'',1,40,'Harmonics used','int'],...x},pre(s){s.c=four(u=>wave(u,s.x),T(s.x),Math.max(8,Math.round(s.x.N)))},o,h,...extra,
pl:x=>{const P=T(x),N=Math.round(x.N),c=four(u=>wave(u,x),P,N),X=lin(-P*.5,P*1.5,500);return{X,xu,Y:[['sum of harmonics',X.map(u=>{let v=c.a[0];for(let k=1;k<=N;k++)v+=c.a[k]*Math.cos(2*PI*k*u/P)+c.b[k]*Math.sin(2*PI*k*u/P);return v}),x.u||''],['original',X.map(u=>wave(((u%P)+P)%P,x)),'']]}}});
CH.push({n:17,name:'Fourier series',src:'A',ideas:[
['Any periodic wave','is a constant plus sines at whole multiples of its frequency.','f = a₀ + Σ(aₙcos nω₀t + bₙsin nω₀t)'],
['Why it matters','You already know how a circuit treats one sine. Do each harmonic and add.','superposition'],
['Symmetry','Even waves have only cosines. Odd waves have only sines.','bₙ = 0 or aₙ = 0']],
labs:[
fseries('17.5','Lopsided square wave','The wave is +7 for half a period and −14 for the other half. Build it from harmonics.',{hi:[7,'',-20,20,'High level'],lo:[-14,'',-20,20,'Low level']},(u,x)=>u<PI?x.hi:x.lo,()=>2*PI,[['a₀','',s=>s.c.a[0],-3.5],['b₁','',s=>s.c.b[1],42/PI],['b₂','',s=>s.c.b[2],0],['b₃','',s=>s.c.b[3],14/PI]],()=>'a₀ is the average. bₙ = 2(hi − lo)/(nπ) for odd n and zero for even n. The overshoot at the jumps never goes away; it only gets narrower.','s',{note:'The appendix gives −7 + Σ(84/nπ)sin nt, which fits a wave of +14 and −28. For +7 and −14, as drawn, it is −3.5 + Σ(42/nπ)sin nt.'}),
fseries('17.7','Three-second rectangular wave','The wave is 2 from 0 to 2 s and −1 from 2 to 3 s, repeating.',{hi:[2,'',-5,5,'High level'],lo:[-1,'',-5,5,'Low level'],d:[2,'s',.2,2.8,'Time high']},(u,x)=>u<x.d?x.hi:x.lo,()=>3,[['a₀','',s=>s.c.a[0],1],['a₁','',s=>s.c.a[1],3/PI*Math.sin(4*PI/3)],['b₁','',s=>s.c.b[1],3/PI*(1-Math.cos(4*PI/3))],['a₃','',s=>s.c.a[3],0]],()=>'aₙ = (3/nπ)·sin(4nπ/3) and bₙ = (3/nπ)(1 − cos(4nπ/3)). Every third harmonic is missing because the high time is two thirds of the period.','s'),
fseries('17.9','Rectified cosine','A half-cosine of height 2.5, 4 s wide, repeats every 8 s. Find the first few coefficients.',{A:[2.5,'',.5,10,'Peak']},(u,x)=>{const v=u>4?u-8:u;return Math.abs(v)<2?x.A*Math.cos(PI*v/4):0},()=>8,[['a₀','',s=>s.c.a[0],.7958],['a₁','',s=>s.c.a[1],1.25],['a₂','',s=>s.c.a[2],.5305],['a₃','',s=>s.c.a[3],0]],()=>'The wave is even, so there are no sines. Three harmonics already look close, because the wave has no jumps, only corners.','s'),
fseries('17.4','Falling sawtooth','The wave drops from 10 to 0 over 2 s, then jumps back.',{A:[10,'',1,20,'Peak']},(u,x)=>x.A*(1-u/2),()=>2,[['a₀','',s=>s.c.a[0],5],['b₁','',s=>s.c.b[1],10/PI],['b₂','',s=>s.c.b[2],5/PI],['b₃','',s=>s.c.b[3],10/3/PI]],()=>'bₙ = A/(nπ). It falls only as 1/n, which is typical of a wave with a jump.','s')],
quiz:[['f(t) = 10 + 8cos t + 4cos 3t. The DC part is…',['10','8','22'],0,'It is the constant term.'],
['An odd-symmetric wave contains only…',['sines','cosines','even harmonics'],0,'Sine is odd, cosine is even.']]});

CH.push({n:19,name:'Two-port networks',src:'A',ideas:[
['Four numbers','describe any linear box with an input pair and an output pair.','V₁ = z₁₁I₁ + z₁₂I₂'],
['Measuring z','Leave one port open, drive the other, and read both voltages.','z₂₁ = V₂/I₁, I₂ = 0'],
['Other sets','y, h and ABCD hold the same information in other forms.','[y] = [z]⁻¹'],
['Reciprocity','A box of only R, L, C and transformers has z₁₂ = z₂₁.','z₁₂ = z₂₁']],
labs:[
{id:'19.3',t:'z parameters of a T section',q:'A series arm of 10 + j10 Ω and a shunt capacitor of −j10 Ω. Find the z parameters.',ac:1,
c:'I _a 0,2 0,0 1;R R 0,0 1.8,0 10;XL XL 1.8,0 3.6,0 10;XC XC 3.6,0 3.6,2 10;w 3.6,0 5.4,0;I _b 5.4,2 5.4,0 1;w 0,2 5.4,2',
o:[['z₁₁','Ω',s=>s.set({_a:1,_b:0}).n('0,0'),[10,0]],['z₂₁','Ω',s=>s.set({_a:1,_b:0}).n('5.4,0'),[10,-90]],['z₁₂','Ω',s=>s.set({_a:0,_b:1}).n('0,0'),[10,-90]],['z₂₂','Ω',s=>s.set({_a:0,_b:1}).n('5.4,0'),[10,-90]]],h:()=>'Drive port 1 with 1 A and leave port 2 open: V₁ = z₁₁ and V₂ = z₂₁. Then the other way round.'},
{id:'19.17',t:'Lattice network',q:'Four resistors in a lattice. Find the z parameters.',
c:'I _a 0,3 0,0 1;w 0,0 1,0;w 0,3 1,3;R R1 1,0 4,0 8;R R2 1,0 2,1 4;w 2,1 4,3;R R3 1,3 2,2 16;w 2,2 4,0;R R4 1,3 4,3 12 _;w 4,0 5,0;w 4,3 5,3;I _b 5,3 5,0 1',
o:[['z₁₁','Ω',s=>{const q=s.set({_a:1,_b:0});return q.n('0,0')-q.n('0,3')},9.6],['z₂₁','Ω',s=>{const q=s.set({_a:1,_b:0});return q.n('5,0')-q.n('5,3')},-.8],['z₁₂','Ω',s=>{const q=s.set({_a:0,_b:1});return q.n('0,0')-q.n('0,3')},-.8],['z₂₂','Ω',s=>{const q=s.set({_a:0,_b:1});return q.n('5,0')-q.n('5,3')},8.4]],h:()=>'From port 1 there are two paths in parallel: 8 + 16 and 4 + 12, so z₁₁ = 24∥16 = 9.6 Ω. The output is the difference between two dividers, so it can be negative.'},
{id:'19.9',t:'From y to z',q:'The y parameters are known, in siemens. Convert them to z parameters.',
x:{y11:[.5,'S',.05,2],y12:[-.2,'S',-1,1],y21:[-.2,'S',-1,1],y22:[.4,'S',.05,2]},pre(s){s.D=s.x.y11*s.x.y22-s.x.y12*s.x.y21},o:[['z₁₁','Ω',s=>s.x.y22/s.D,2.5],['z₁₂','Ω',s=>-s.x.y12/s.D,1.25],['z₂₁','Ω',s=>-s.x.y21/s.D,1.25],['z₂₂','Ω',s=>s.x.y11/s.D,3.125]],h:(s,F)=>T`Invert the matrix. The determinant is ${F(s.D,'')}. Swap the diagonal, change the sign of the other two, and divide.`},
{id:'19.13',t:'Power into a load through a two-port',q:'50 V rms behind 10 Ω drives a two-port that feeds 5 + j4 Ω. Find the average load power.',
x:{Vs:[50,'V',1,200],Rs:[10,'Ω',0,100],z11:[40,'Ω',1,200],z12:[60,'Ω',0,200],z21:[80,'Ω',0,200],z22:[100,'Ω',1,300],RL:[5,'Ω',0,100],XL:[4,'Ω',-50,50]},
pre(s){const x=s.x,zl=new Cx(x.RL,x.XL),a=x.z11+x.Rs;s.I2=cx(-x.z21*x.Vs).div(zl.add(x.z22).mul(a).sub(x.z12*x.z21))},o:[['load power','W',s=>s.I2.abs**2*s.x.RL,329.9],['I₂','A',s=>s.I2.abs,8.123]],h:()=>'Two equations: V_s − R_s·I₁ = z₁₁I₁ + z₁₂I₂ and −Z_L·I₂ = z₂₁I₁ + z₂₂I₂. Solve for I₂, then P = |I₂|²·R_L.'},
{id:'19.15',t:'Match a load to a two-port',q:'240 V rms behind 10 Ω drives a two-port. What load takes the most power, and how much?',
x:{Vs:[240,'V',1,400],Rs:[10,'Ω',0,100],z11:[40,'Ω',1,200],z12:[60,'Ω',0,200],z21:[80,'Ω',0,200],z22:[120,'Ω',1,400],RL:[24,'Ω',1,100]},
pre(s){const x=s.x;s.R=x.z22-x.z12*x.z21/(x.z11+x.Rs);s.V=x.z21*x.Vs/(x.z11+x.Rs)},o:[['best Z_L','Ω',s=>s.R,24],['most power','W',s=>s.V**2/4/s.R,1536],['power now','W',s=>(s.V/(s.R+s.x.RL))**2*s.x.RL,1536]],sweep:'RL',so:2,h:(s,F)=>T`Z_TH = z₂₂ − z₁₂z₂₁/(z₁₁+R_s) = ${F(s.R,'Ω')} and V_TH = z₂₁V_s/(z₁₁+R_s) = ${F(s.V,'V')}.`}],
quiz:[['To measure z₁₁ you leave port 2…',['open','shorted','matched'],0,'z parameters are open-circuit parameters.'],
['A box has z₁₂ ≠ z₂₁. It must contain…',['a dependent source','a capacitor','nothing special'],0,'Passive, reciprocal parts always give z₁₂ = z₂₁.']]});
