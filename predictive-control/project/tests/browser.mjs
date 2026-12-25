import pw from 'playwright';const b=await pw.chromium.launch({executablePath:process.env.CHROME_PATH,args:['--no-sandbox']});const file='../predictive-control.html';
const runs=[[1280,'light',1],[390,'light',1],[1280,'dark',0],[768,'light',0]];
for(const [w,cs,deep] of runs){const p=await b.newPage({viewport:{width:w,height:900},colorScheme:cs});let errs=[];p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>m.type()=='error'&&errs.push(m.text()));const net=[];p.on('request',r=>!/^(file|data):/.test(r.url())&&net.push(r.url()));
await p.goto('file://'+process.cwd()+'/'+file);await p.waitForTimeout(300);let tot={n:0,bad:[],over:0,small:0,plots:0};
for(let c=1;c<=13;c++){await p.evaluate(c=>{location.hash='ch'+c},c);await p.waitForTimeout(60);await p.waitForFunction(()=>document.documentElement.dataset.ready);
const info=await p.evaluate(async([c,deep])=>{const ch=document.getElementById('ch'+c),bad=[],wait=(t=30)=>new Promise(r=>setTimeout(r,t));let n=0;const look=(tag)=>{n++;if(/NaN|Infinity|undefined|@[a-z]\w+/.test(ch.innerText+[...ch.querySelectorAll('svg')].map(s=>s.innerHTML).join('')))bad.push(tag)};
for(const s of ch.querySelectorAll('.prob')){s.querySelector('.explore').scrollIntoView();await wait(250)}await wait(500);look('scroll');
if(deep){for(const i of ch.querySelectorAll('input[type=range]')){const v=i.value;for(const x of [i.min,i.max,v]){i.value=x;i.dispatchEvent(new Event('input',{bubbles:true}));await wait();look(i.id+x)}}
for(const q of ch.querySelectorAll('button')){q.click();await wait();look(q.textContent)}
for(const r of ch.querySelectorAll('.pin'))if(/start/.test(r.textContent))r.click();
for(const r of ch.querySelectorAll('.reset,.over,.clear'))r.click();for(const v of ch.querySelectorAll('.vars button:first-child'))v.click();await wait(1500);look('end')}
return{n,bad,plots:[...ch.querySelectorAll('.plot')].filter(e=>!e.querySelector('svg')).length,over:document.documentElement.scrollWidth-innerWidth,small:[...ch.querySelectorAll('button')].filter(e=>e.getBoundingClientRect().height<43.5).length,done:[...ch.querySelectorAll('.goal[data-ok="1"]')].map(g=>g.textContent.slice(0,50))}},[c,deep]);
tot.n+=info.n;tot.bad.push(...info.bad);tot.over=Math.max(tot.over,info.over);tot.small+=info.small;tot.plots+=info.plots;if(info.done.length)console.log('premet',info.done);
await p.evaluate(()=>{document.querySelector('.toc').style.position='static';scrollTo(0,0)});await p.evaluate(()=>document.querySelector('.toc').style.position='')}
console.log(w,cs,JSON.stringify(tot),errs,net);await p.close()}
await b.close()
