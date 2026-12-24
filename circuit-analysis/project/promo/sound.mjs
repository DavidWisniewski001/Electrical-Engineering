// Adds sound to the two finished videos in ../../promo without re-encoding the picture. Needs ffmpeg. Run it after make.mjs: node sound.mjs
// Every tone follows a voltage on screen: twice the volts is one octave up, with 60 V at A3 (220 Hz). Soft plucks in A sit underneath.
import {readFileSync,writeFileSync,renameSync} from 'node:fs';import {execFileSync} from 'node:child_process';import {tmpdir} from 'node:os';import {join} from 'node:path';import {fileURLToPath} from 'node:url';
const film=readFileSync(new URL('film.js',import.meta.url),'utf8'),[REEL,FEED]=new Function(film.match(/^const REEL=[^\n]*/m)[0]+'return[REEL,FEED]')();
const OUT=fileURLToPath(new URL('../../promo/',import.meta.url)),SR=48000,TAU=2*Math.PI,mix=(a,b,x)=>a+(b-a)*x,ramp=(t,a,b)=>{const x=Math.max(0,Math.min(1,(t-a)/(b-a)));return x*x*(3-2*x)},hz=v=>220*v/60;
function track(len){const n=Math.round(len*SR),L=new Float64Array(n),R=new Float64Array(n);let seed=7;const rnd=()=>(seed=(seed*16807)%2147483647)/1073741823.5-1;
 const add=(i,v,pan)=>{if(i>=0&&i<n){L[i]+=v*Math.sqrt((1-pan)/2);R[i]+=v*Math.sqrt((1+pan)/2)}};
 return{L,R,
  tone(a,b,f,g,pan=0,parts=[1,.28,.12]){let p=0;for(let i=Math.round(a*SR);i<b*SR;i++){const t=i/SR;p+=TAU*f(t)/SR;let s=0;parts.forEach((h,k)=>s+=h*Math.sin((k+1)*p));add(i,s*g(t)*ramp(t,a,a+.08)*(1-ramp(t,b-.15,b)),pan)}},
  pluck(t0,f,g,pan=0,d=.7){for(let i=0;i<d*4*SR;i++){const t=i/SR;add(Math.round(t0*SR)+i,g*Math.exp(-t/d)*Math.min(1,t/.004)*(Math.sin(TAU*f*t)+.35*Math.exp(-t/(d*.4))*Math.sin(2*TAU*f*t)+.15*Math.exp(-t/(d*.2))*Math.sin(3*TAU*f*t)),pan)}},
  click(t0,g,f=1800){let y=0;for(let i=0;i<.09*SR;i++){const t=i/SR;y+=.45*(rnd()-y);add(Math.round(t0*SR)+i,g*(y*Math.exp(-t/.008)+.5*Math.sin(TAU*f*t)*Math.exp(-t/.012)+.8*Math.sin(TAU*190*t)*Math.exp(-t/.025)),0)}},
  bed(end,g){const N=[220,329.6,440,554.4,329.6,440,659.3,554.4],step=.4;for(let k=0;k*step<end;k++)this.pluck(k*step,N[k%8],g*(k%8?.7:1),k%2?.35:-.35,.45);for(let k=0;k*3.2<end;k++)this.pluck(k*3.2,110,g*1.5,0,1.3)},
  chord(t0,g){[110,220,277.2,329.6,440,554.4].forEach((f,k)=>this.pluck(t0+k*.07,f,g,(k-2.5)/6,1.1))}}}
function reel(){const S=REEL,T=track(S.len),r2=t=>mix(60,20,ramp(t,1.2,2.8))+80*ramp(t,3.6,5.8),n=S.neutral[0],cut=n+3,c=S.coil[0]+1.9,a=S.arms[0];
 T.bed(S.end[0]-.3,.07);
 T.tone(.6,S.bench[1]-.1,t=>hz(120*r2(t)/(60+r2(t))),()=>.15);                                   // R2's voltage as the wiper slides
 for(const[v,p]of[[48,-.5],[192,.5]])T.tone(cut,S.neutral[1]-.2,t=>hz(mix(120,v,ramp(t,cut,cut+.5))),t=>(v>100?.1:.17)*(1-.6*ramp(t,cut+1.3,cut+2.6)),p); // the two loads part
 T.click(cut,.5);T.click(c,.7,2600);
 T.tone(c,c+1.6,t=>hz(4*50*Math.exp(-(t-c)/.5))+40,t=>.34*Math.exp(-(t-c)/.45),0,[1,.5,.33,.25]);  // the coil's kick dies away
 const gap=t=>1-ramp(t,a+1.6,a+4.2);T.tone(a,S.arms[1]-.1,()=>330,()=>.11,-.4);T.tone(a,S.arms[1]-.1,t=>330*(1-.33*gap(t)),()=>.11,.4); // two arms close to one note
 T.chord(S.end[0],.13);return T}
function feed(){const G=FEED,T=track(G.len),touch=G.touch+.45,load=G.load+.7,volts=t=>Math.max(1,mix(60*ramp(t,touch+.1,touch+.6),1,ramp(t,load,load+.35)));
 T.bed(G.end-.3,.065);
 T.tone(0,G.end,()=>120,t=>.05+.05*ramp(t,G.why,G.why+.6)*(1-ramp(t,load,load+.4)),0,[1,.7,.55,.4,.3,.2]); // mains hum from the live wire
 T.click(touch,.45);T.tone(touch,load+.4,t=>Math.max(45,hz(2*volts(t))),t=>.15*ramp(volts(t),2,30)*(1-.75*ramp(t,touch+1,touch+2.4)+.6*ramp(t,load-.3,load)));                 // the meter's reading, an octave up
 T.click(load,.6,1300);T.chord(G.end,.13);return T}
function save(T,name){const n=T.L.length,w=Buffer.alloc(44+n*4),wav=join(tmpdir(),name+'.wav');w.write('RIFF');w.writeUInt32LE(36+n*4,4);w.write('WAVEfmt ',8);w.writeUInt32LE(16,16);w.writeUInt16LE(1,20);w.writeUInt16LE(2,22);w.writeUInt32LE(SR,24);w.writeUInt32LE(SR*4,28);w.writeUInt16LE(4,32);w.writeUInt16LE(16,34);w.write('data',36);w.writeUInt32LE(n*4,40);
 for(let i=0;i<n;i++){const fade=1-ramp(i/SR,n/SR-.6,n/SR);for(const[k,c]of[[0,T.L],[2,T.R]])w.writeInt16LE(Math.round(Math.tanh(c[i]*1.9)*.89*fade*32767),44+i*4+k)}writeFileSync(wav,w);
 const f=OUT+name+'.mp4',tmp=OUT+name+'.part.mp4';execFileSync('ffmpeg',['-v','error','-y','-i',f,'-i',wav,'-map','0:v','-map','1:a','-c:v','copy','-c:a','aac','-b:a','160k','-shortest','-movflags','+faststart',tmp]);renameSync(tmp,f)}
save(reel(),'facebook-reel-circuits-you-can-move');save(feed(),'facebook-video-ghost-voltage');
