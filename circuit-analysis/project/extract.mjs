/* Lists every English string the lesson can show. `node extract.mjs` prints a report on the dictionaries. */
import {readFileSync as r,existsSync as ex} from 'node:fs';import vm from 'node:vm';import {createRequire} from 'node:module';
const rq=createRequire(import.meta.url);const {parse}=rq('acorn'),walk=rq('acorn-walk');const E=rq('./engine.js');
const DATA=[1,2,3,4,5,6].map(i=>`data${i}.js`),SRC=[...DATA,'ui.js','app.js'];
const ctx=vm.createContext({...E,console});const CH=vm.runInContext([r('i18n.js','utf8'),...DATA.map(f=>r(f,'utf8'))].join('\n')+';CH',ctx);
export const keys=new Map();const add=(k,w)=>{if(typeof k==='string'&&k&&!keys.has(k))keys.set(k,w)};
const lits=new Set();
for(const f of SRC){const ast=parse(r(f,'utf8'),{ecmaVersion:2023});
 const strs=n=>n.type==='Literal'&&typeof n.value==='string'?[n.value]:n.type==='ConditionalExpression'?[...strs(n.consequent),...strs(n.alternate)]:n.type==='LogicalExpression'?strs(n.right):[];
 walk.full(ast,n=>{if(n.type==='TaggedTemplateExpression'&&n.tag.name==='T')add(n.quasi.quasis.map(q=>q.value.cooked).reduce((a,q,i)=>a+'{'+(i-1)+'}'+q),f);
  if(n.type==='CallExpression'&&['t','tr'].includes(n.callee.name))strs(n.arguments[0]).forEach(k=>add(k,f));
  if(n.type==='Property'&&n.key.name==='h'&&n.value.type==='ArrowFunctionExpression'&&n.value.body.type!=='BlockStatement')strs(n.value.body).forEach(k=>add(k,f));
  if(n.type==='Literal'&&typeof n.value==='string')lits.add(n.value);
  if(n.type==='TemplateElement'&&/[a-z]{3,} [a-z]{2,}/i.test(n.value.cooked.replace(/<[^>]*>/g,'').replace(/<[^>]*$/,'')))lits.add('`'+n.value.cooked)})}
['black','brown','red','orange','yellow','green','blue','violet','grey','white'].forEach(k=>add(k,'colours'));
for(const c of CH){const w='ch'+c.n;add(c.name,w);add(c.warn,w);c.ideas.flat().forEach(k=>add(k,w));c.quiz.forEach(q=>{add(q[0],w);q[1].forEach(o=>add(o,w));add(q[3],w)});
 for(const l of c.labs){add(l.t,w);if(l.pl)try{l.pl(E.bookX(l)).Y.forEach(y=>add(y[0],w))}catch(e){console.log('pl',l.id,e.message)};const PX=l.pl&&l.pl(E.bookX(l)).xl;add(PX,w);add(l.q,w);add(l.note,w);if(!l.h.length)add(l.h(),w);for(const o of l.o)add(o[0],w);for(const k of l.k||[])add(k[0],w);for(const p of l.pr||[])add(p[0],w);for(const k in l.x||{})add(l.x[k][4],w)}}
{const b=r('body.html','utf8'),s=b.slice(b.indexOf('<div id="start">'),b.indexOf('<main'));for(const m of s.matchAll(/<(h1|h2|h3|p)\b[^>]*>([\s\S]*?)<\/\1>/g))add(m[2].trim(),'body')}
for(const k of['critically damped','overdamped','underdamped','sum of harmonics','original','Wire','Select','Resistor','Voltage source','Current source','Capacitor','Inductor','Switch','Op amp','Ground','Dependent V','Dependent I','Supply voltage','Resistor R₁','Resistor R₂','Resistance R','Frequency f','Inductance L','Capacitance C','time','angle','periods','Language','Chapters','Circuit analysis, live','in','on'])add(k,'ui');
/* symbols, formulas and names that read the same in every language */
export const same=k=>k!=='in'&&k!=='on'&&!/[a-zA-Z]{3,}/.test(k.replace(/\{\d+\}|\b(cos|sin|tan|ln|log|exp|min|max|DC|AC|Karris|Alexander|Sadiku|Norton|kVAR)\b|[A-Za-zΩτωθα]+_[A-Za-z0-9]+|<[^>]*>/g,''));
export {lits,CH};
if(process.argv[1].endsWith('extract.mjs')){const need=[...keys].filter(([k])=>!same(k));
 if(process.argv[2]==='list'){for(const[k,w]of need)console.log(JSON.stringify(k))}
 else if(process.argv[2]==='lits'){for(const l of lits)if(!keys.has(l)&&/[a-z]{4,}/i.test(l)&&!/^[A-Z]+ \S+ [-\d]|^[.#\[]|[{};=]/.test(l.replace(/<[^>]*>/g,'')))console.log(l.slice(0,150))}
 else{let bad=0;const ctx={};for(const l of['es','pt','tl']){const D=vm.runInNewContext(r('i18n.js','utf8')+(ex(`lang/${l}.js`)?r(`lang/${l}.js`,'utf8'):'')+';DICT').__proto__?vm.runInNewContext(r('i18n.js','utf8')+r(`lang/${l}.js`,'utf8')+';DICT')[l]:{};
  const ph=s=>(s.match(/\{\d+\}/g)||[]).sort().join(),miss=need.filter(([k])=>!D[k]),odd=Object.keys(D).filter(k=>!keys.has(k)),pp=Object.keys(D).filter(k=>ph(k)!==ph(D[k])),tag=Object.keys(D).filter(k=>(k.match(/<[^>]*>/g)||[]).sort().join()!==(D[k].match(/<[^>]*>/g)||[]).sort().join());
  console.log(l,Object.keys(D).length,'translated;',miss.length,'missing;',odd.length,'unused;',pp.length,'placeholder errors;',tag.length,'tag errors');[...miss.map(m=>m[0]),...odd,...pp,...tag].slice(0,15).forEach(k=>console.log('   ',k.slice(0,120)));bad+=miss.length+pp.length+tag.length+odd.length}process.exit(bad?1:0)}}
