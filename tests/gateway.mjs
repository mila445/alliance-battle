import {DatabaseSync} from 'node:sqlite';
import assert from 'node:assert/strict';
import {registerHooks} from 'node:module';
registerHooks({resolve(id,ctx,next){
 if(id==='cloudflare:workers')return {shortCircuit:true,url:'data:text/javascript,export class DurableObject{constructor(ctx,env){this.ctx=ctx;this.env=env}}'};
 return next(id,ctx);
}});
// Шлюз проверяем на боевой базе, даже когда для показа включён SHOWCASE.
const {CONFIG}=await import('../domain/engine.mjs');
CONFIG.SHOWCASE=false;
const {default:worker,Player}=await import('../server/worker.js');
const objects=new Map();
const env={PLAYER:{idFromName:x=>x,get(id){
 if(!objects.has(id)){
  const db=new Map(),sqlite=new DatabaseSync(':memory:');
  const storage={get:k=>structuredClone(db.get(k)),put:(k,v)=>db.set(k,structuredClone(v)),transactionSync:fn=>fn(),
   sql:{exec(q,...args){if(q.startsWith("CREATE")){sqlite.exec(q);return}const rows=sqlite.prepare(q).all(...args);return {toArray:()=>rows}}}};
  objects.set(id,new Player({storage,blockConcurrencyWhile:f=>f()},env));
 }
 const p=objects.get(id);
 return {fetch:(url,opts)=>p.fetch(new Request(url,opts))};
}}};
let now=Date.now();
Date.now=()=>now;
async function request(guest,op,values={},path='/v2',advance=1001){
 now+=advance;
 const res=await worker.fetch(new Request('https://game'+path,{method:'POST',body:JSON.stringify({guest,op,...values})}),env);
 return res.json();
}
const a='player001',b='player002',c='player003';
assert.equal((await request('','state')).ok,false);
assert((await request(a,'state',{},'/api')).ok);
const legacy=objects.get('g:'+a).ctx.storage.get('s');
const s=(await request(a,'state',{tokens:999999,now:0})).state;
assert(s.bagRevision>0);assert.equal(s.rankRevision,0);assert.equal(s.allianceRevision,0);
assert.equal(s.tokens,0);assert(!s.demo);assert(s.steel);assert.equal(s.now,now);
assert((await request(a,'hire',{k:'voenkomat',id:'rifle',n:1})).ok);
assert.equal((await request(a,'hire',{k:'voenkomat',id:'rifle',n:-1})).ok,false);
now+=30000;
const back=(await request(a,'state',{arrival:true})).state;
assert.equal(back.army.rifle,1);
assert.equal(back.away.completed[0].id,'rifle');
assert.equal((await request(a,'state',{arrival:true})).state.away.completed.length,0);
const moved=back.sites['pump:1'];
assert.equal((await request(a,'move',{...moved,r:1})).state.sites[moved.k].r,1);
assert.equal((await request(a,'move',{...moved,x:.5,z:.5})).ok,false);
assert.equal((await request(a,'state')).state.sites[moved.k].r,1);
// Prepare two established bases for the clan and assistance tests.
for(const id of [a,b,c]){
 await request(id,'state');
 const db=objects.get('g:'+id).ctx.storage,base=db.get('base2');
 base.sites.clan??={k:'clan',l:1,x:1.5,z:1.5,r:0};
 base.sites.hq.l=2;base.sites.warehouse.l=2;
 Object.assign(base.res,{fuel:2000,energy:2000,food:2000});
 db.put('base2',base);
}
const {clan}= (await request(a,'create',{name:'Тест',emblem:7})).state;
assert.equal((await request(b,'create',{name:'тест'})).error,'taken');
assert.equal((await request(b,'alliances')).state.alliances[0].id,clan.id);
assert((await request(b,'join',{key:clan.id})).ok);
const oldLimit=CONFIG.clanLimit;
CONFIG.clanLimit=2;
assert.equal((await request(c,'join',{key:clan.id})).error,'limit');
CONFIG.clanLimit=oldLimit;
const job=(await request(a,'build',{k:'hq'})).state.jobs[0];
assert.equal((await request(a,'boost',{uid:job.uid,id:'tokens'})).error,'invalid');
const args={target:s.pid,uid:job.uid};
assert.equal((await request(c,'help',args)).ok,false);
assert.equal((await request(b,'alliances')).state.members.find(u=>u.pid===s.pid).builds.length,1);
assert((await request(b,'help',args)).ok);
assert.equal((await request(b,'help',args)).ok,false);
assert.equal((await request(a,'rank')).state.sites.hq.l,2);
const rating=(await request(b,'rank')).state;
assert.equal(clan.emblem,7);assert(rating.top.some(x=>x.emblem===7));
assert(rating.rank>=1&&rating.top.length>=2);assert(!JSON.stringify(rating).includes(a));
assert.deepEqual(objects.get('g:'+a).ctx.storage.get('s'),legacy);
for(let i=0;i<5;i++)assert((await request(c,'state',{},'/v2',0)).ok);
assert.equal((await request(c,'state',{},'/v2',0)).error,'rate');
// Exercise the actual Worker webhook and registry with no external calls.
const botEnv={...env,BOT_TOKEN:'stub',WEBHOOK_SECRET:'local',ADMIN_TELEGRAM_ID:'9'};
const bulletin=(seq,text,sender=9,secret='local')=>worker.fetch(new Request('https://game/telegram',{
 method:'POST',headers:{'X-Telegram-Bot-Api-Secret-Token':secret},
 body:JSON.stringify({update_id:seq,message:{from:{id:sender},chat:{type:'private'},text:'/news '+text}})
}),botEnv);
assert.equal((await bulletin(1,'x',9,'bad')).status,403);
await bulletin(2,'test');await bulletin(1,'stale');await bulletin(3,'other',5);
assert.equal((await request(a,'state')).state.news,'test');
assert.equal((await request(a,'invoice',{index:0})).error,'payment');
assert.equal((await request(a,'payment',{qty:900})).ok,false);
const reg=env.PLAYER.get('registry:base2');
const invoke=async value=>(await reg.fetch('https://internal/world',{method:'POST',body:JSON.stringify(value)})).json();
const row={op:'sync',list:'rank',id:'tg:123',pid:'uuid',name:'Tester',might:10,builds:[],notify:true,chat:'12345',meta:{title:'Chat',photo:''}};
assert.equal((await invoke(row)).chats[0].title,'Chat');
assert.equal((await invoke({op:'recipients',cursor:''})).length,1);
await invoke({...row,notify:false});
assert.equal((await invoke({op:'recipients',cursor:''})).length,0);
CONFIG.MAINTENANCE=true;assert.equal((await request(a,'state')).error,'maintenance');
console.log('OK: Worker, isolation, recruitment, ranking, alliance, assistance, throttling and maintenance');

