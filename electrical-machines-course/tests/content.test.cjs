// Every calculation generator must give finite, positive answers; every question must have four distinct options.
process.chdir(__dirname+"/..");let bad=0;
const fs=require("fs");const src=["i18n.js","model.js","kit.js","bench.js","content.js", "content-more.js"].map(f=>fs.readFileSync(f,"utf8")).join("\n");
const {COURSE,M}=new Function("module",src+";return{COURSE,M}")({exports:{}});
const pick=(a,b,s)=>+(a+Math.floor(Math.random()*(Math.round((b-a)/s)+1))*s).toFixed(6);
for(const c of COURSE){for(const g of c.calcs){for(let i=0;i<400;i++){const p=g.gen(pick);if(!isFinite(p.a)||p.a<=0||/NaN|undefined|Infinity/.test(JSON.stringify(p))){bad++;console.log("BAD",g.t,p);break}}}for(const q of c.quiz)if(q[1].length!==4||new Set(q[1]).size!==4){bad++;console.log("quiz",q[0])}}
console.log(bad?bad+" problems":"content ok");process.exit(bad?1:0);
