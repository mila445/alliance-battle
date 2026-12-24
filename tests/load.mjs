// Нагрузка: тысячи игроков одновременно на настоящем сервере в памяти. node tests/load.mjs [игроков] [кругов]
import {DatabaseSync} from 'node:sqlite';
import assert from 'node:assert/strict';
import {registerHooks} from 'node:module';
registerHooks({resolve(id,ctx,next){
 if(id==='cloudflare:workers')return {shortCircuit:true,url:'data:text/javascript,export class DurableObject{constructor(ctx,env){this.ctx=ctx;this.env=env}}'};
 return next(id,ctx);
}});
const {CONFIG:C,migrate}=await import('../domain/engine.mjs');
C.LAUNCH=false;C.SHOWCASE=false;C.clanPrice=0;C.rps=1e6;C.perMinute=1e9;
const {default:worker,Player}=await import('../server/worker.js');
const N=+process.argv[2]||10000,ROUNDS=+process.argv[3]||4,LANES=200;
const objects=new Map(),load={};let writes=0,rowsRead=0;
const meter=kind=>load[kind]??={calls:0,ms:0,max:0};
const env={PLAYER:{idFromName:x=>x,get(id){
 if(!objects.has(id)){
  const db=new Map();let sq;const cache=new Map(),kind=id.split(':')[0];
  const storage={due:null,setAlarm(t){this.due=t;writes++},getAlarm(){return this.due},deleteAlarm(){this.due=null;writes++},delete:k=>[k].flat().forEach(x=>db.delete(x)),deleteAll(){db.clear()},
   get:k=>{const v=db.get(k);return v===undefined?undefined:JSON.parse(v)},put:(k,v)=>{writes++;db.set(k,JSON.stringify(v))},
   transactionSync:f=>{const t=performance.now();sq??=new DatabaseSync(':memory:');sq.exec('SAVEPOINT a');try{const r=f();sq.exec('RELEASE a');return r}catch(e){sq.exec('ROLLBACK TO a');throw e}finally{const m=meter(kind+' транзакция'),d=performance.now()-t;m.calls++;m.ms+=d;m.max=Math.max(m.max,d)}},
   sql:{exec(q,...a){
    sq??=new DatabaseSync(':memory:');
    const t=performance.now();
    if(/^\s*(CREATE|ALTER)/.test(q)){sq.exec(q);const m=meter(kind+' схема');m.calls++;m.ms+=performance.now()-t;return {toArray:()=>[]}}
    let s=cache.get(q);if(!s)cache.set(q,s=sq.prepare(q));
    if(!/^\s*SELECT/i.test(q)){const r=s.run(...a);writes+=Number(r.changes);const m=meter(kind+' запись');m.calls++;m.ms+=performance.now()-t;return {toArray:()=>[]}}
    const r=s.all(...a);rowsRead+=r.length;
    const m=meter(kind+' чтение'),d=performance.now()-t;m.calls++;m.ms+=d;if(d>m.max){m.max=d;m.slow=q.slice(0,140)}
    return {toArray:()=>r}}}};
  let chain=Promise.resolve();
  objects.set(id,new Player({storage,db,blockConcurrencyWhile:f=>{const r=chain.then(f);chain=r.catch(()=>{});return r}},env));
 }
 const p=objects.get(id);return {fetch:(u,o)=>p.fetch(new Request(u,o))};
}}};
let now=Date.UTC(2026,0,5,9);Date.now=()=>now;
const H=3600000,pick=a=>a[Math.floor(Math.random()*a.length)],tally={},errors={},bad=[];
const store=g=>objects.get('g:'+g).ctx.storage;
async function ask(guest,op,values={}){
 let res,text,d;
 try{res=await worker.fetch(new Request('https://game/v2',{method:'POST',body:JSON.stringify({guest,op,...values})}),env);text=await res.text();d=JSON.parse(text)}
 catch(e){bad.push(op+': '+(e.stack||e).toString().slice(0,300));return {}}
 const k=op+(d.ok?' ✓':' ✗ '+d.error);tally[k]=(tally[k]||0)+1;
 if(res.status>=500)bad.push(op+' '+res.status+' '+text.slice(0,200));
 if(d.state?.res)for(const part of ['res','army','bag','wounded'])for(const [id,n] of Object.entries(d.state[part]||{}))if(!(Number.isFinite(n)&&n>=0))bad.push(`${guest} ${op}: ${part}.${id}=${n}`);
 return d;
}
async function each(list,f){let i=0;await Promise.all(Array.from({length:LANES},async()=>{while(i<list.length)await f(list[i++])}))}
const players=Array.from({length:N},(_,i)=>'load'+String(i).padStart(6,'0'));
const lap=async(name,f)=>{const t=performance.now();await f();console.log(name+': '+((performance.now()-t)/1000).toFixed(1)+' с')};
await lap('Вход '+N+' игроков',()=>each(players,async g=>{now+=20;await ask(g,'state',{arrival:true})}));
// 80% — уже развитые базы разных уровней с войсками, без щита новичка.
const full=migrate(null,now,true),roster=(await ask(players[0],'state')).state.roster;
await each(players,async g=>{
 if(Math.random()<.2)return;
 const s=store(g).get('base2'),l=3+Math.floor(Math.random()**1.6*28);
 s.sites=structuredClone(full.sites);for(const x of Object.values(s.sites))x.l=Math.max(1,Math.min(l,l-Math.floor(Math.random()*3)));s.sites.hq.l=l;
 s.newbie=false;s.shield=0;s.towerAt=[40,41,42,43];s.turrets=C.turret.unlock.map(u=>l>=u?Math.ceil(l/2):0);
 for(const r of ['fuel','energy','food'])s.res[r]=20000*1.2**l;s.res.steel=l*200;s.tokens=300;
 for(const u of roster)if((u.vk||1)<=l)s.army[u.id]=Math.ceil((u.scout?5:u.category||u.steel?8:30)*(1+l/6));
 store(g).put('base2',s);
});
const round=async()=>each(players,async g=>{
 now+=60;const center={};let r=await ask(g,'state',{arrival:true,map:true});let s=r.state;if(!s?.map)return;
 await Promise.all([ask(g,'login'),ask(g,'collect')]);
 for(const t of (s.tasks||[]).filter(t=>t.done&&!t.claimed).slice(0,2))await ask(g,'claim',{id:t.id});
 await ask(g,'build',{k:pick(Object.keys(s.sites))});
 if(Math.random()<.5)await ask(g,'hire',{k:'voenkomat',id:pick(['rifle','shield','mg']),n:5});
 const army=()=>{const o={};for(const u of roster)if(!u.scout&&!u.med&&s.army[u.id]>4&&Math.random()<.6)o[u.id]=Math.floor(s.army[u.id]*(.2+Math.random()*.5));return o};
 const drones=()=>{const o={};for(const u of roster)if(u.scout&&s.army[u.id]>0)o[u.id]=Math.ceil(s.army[u.id]/2);return o};
 const x=Math.random(),foes=s.map.bases,free=s.map.points.filter(p=>!p.busy),held=s.map.points.filter(p=>p.contestable);
 if(x<.35&&foes.length)await Promise.all([ask(g,'raid',{base:pick(foes).id,army:army()}),Math.random()<.3?ask(g,'raid',{base:pick(foes).id,army:army()}):0]);
 else if(x<.6&&free.length)await ask(g,'march',{target:pick(free).id,army:army()});
 else if(x<.7&&held.length)await ask(g,'march',{target:pick(held).id,army:army()});
 else if(x<.85&&foes.length)await ask(g,'scout',{base:pick(foes).id,army:drones()});
 const own=(s.marches||[]).filter(m=>!m.enemy);
 if(own.length&&Math.random()<.15)await ask(g,'recall',{uid:pick(own).uid});
 if(Math.random()<.15)await ask(g,'healAll');
 if(!s.clan&&Math.random()<.3){const a=(await ask(g,'alliances')).state?.alliances;a?.length&&Math.random()<.9?await ask(g,'join',{key:pick(a).id}):await ask(g,'create',{name:'A'+g.slice(-6),emblem:1})}
 if(s.clan&&Math.random()<.2)await ask(g,'squad',{act:'say',text:'Привет '+g});
 if(Math.random()<.05)await ask(g,'rank');
});
const alarms=async()=>{const due=[...objects.values()].filter(o=>o.ctx.storage.due&&o.ctx.storage.due<=now);await each(due,async o=>{o.ctx.storage.due=null;try{await o.alarm()}catch(e){bad.push('alarm '+e.stack.slice(0,300))}});return due.length};
let requests=0;const t0=performance.now();
for(let i=0;i<ROUNDS;i++){await lap('Круг '+(i+1),async()=>{await round();now+=20*60000;const n=await alarms();process.stdout.write('будильников '+n+' · ')})}
requests=Object.values(tally).reduce((a,b)=>a+b,0);
const busy=(performance.now()-t0)/1000,wrote=writes;
await lap('Все походы вернулись',async()=>{for(let i=0;i<12;i++){now+=6*H;await alarms()}});
// После двух суток тишины никто не должен застрять в дороге.
let stuck=0,old=0;await each(players.slice(0,2000),async g=>{const s=(await ask(g,'state',{map:true})).state;for(const m of s?.marches||[])if(m.end<now-60000){stuck++;if(stuck<4)bad.push('застрял '+JSON.stringify(m).slice(0,300))}});
const reg=objects.get('region:base2').ctx.storage.sql;
const q=x=>reg.exec(x).toArray()[0].n;
const world={баз:q('SELECT count(*) n FROM bases'),точек:q('SELECT count(*) n FROM sites'),размер:q('SELECT size n FROM land'),'просроченных боёв':reg.exec('SELECT count(*) n FROM challenges WHERE arrival<?',now-60000).toArray()[0].n,'зависших рейдов':reg.exec('SELECT count(*) n FROM raids WHERE arrival<?',now-2*H).toArray()[0].n};
for(const [k,v] of Object.entries(load))console.log(k.padEnd(24),String(v.calls).padStart(8),'шт ·',(v.ms/v.calls).toFixed(3),'мс среднее ·',v.max.toFixed(1),'мс худшее',v.slow||'');
console.log('Запросов '+requests+' · на игрока '+(requests/N).toFixed(1)+' · записей на запрос '+(wrote/requests).toFixed(2)+' · ядро занято '+(busy/requests*1000).toFixed(2)+' мс/запрос');
console.log(Object.entries(tally).sort((a,b)=>b[1]-a[1]).map(([k,n])=>k+' '+n).join(' | '));console.log(JSON.stringify(world),'застряло',stuck);
console.log(bad.length?'ПРОБЛЕМЫ '+bad.length+'\n'+[...new Set(bad.map(x=>x.replace(/load\d+/,'')))].slice(0,15).join('\n'):'OK: load test');
