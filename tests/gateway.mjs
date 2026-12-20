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
let dropReply=false;
const objects=new Map();
const env={PLAYER:{idFromName:x=>x,get(id){
 if(!objects.has(id)){
  const db=new Map(),sqlite=new DatabaseSync(':memory:');
  const storage={get:k=>structuredClone(db.get(k)),put:(k,v)=>db.set(k,structuredClone(v)),transactionSync:fn=>fn(),
   sql:{exec(q,...args){if(q.startsWith("CREATE")){sqlite.exec(q);return}const rows=sqlite.prepare(q).all(...args);return {toArray:()=>rows}}}};
  objects.set(id,new Player({storage,blockConcurrencyWhile:f=>f()},env));
 }
 const p=objects.get(id);
 return {async fetch(url,opts){
  const response=await p.fetch(new Request(url,opts));
  if(dropReply&&url.endsWith('/region')&&JSON.parse(opts.body).ticket){dropReply=false;throw Error('network')}
  return response;
 }};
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
// Use the actual DO protocol and two independent player stores.
const geo=objects.get('region:base2').ctx.storage;
const read=(q,...args)=>geo.sql.exec(q,...args).toArray();
const player=id=>objects.get('g:'+id).ctx.storage;
const edit=(id,fn)=>{const s=player(id).get('base2');fn(s);player(id).put('base2',s)};
const pos=(await request(a,'state')).state.map.me;
const nearby=(await request(b,'window',{center:pos})).state.map;
assert(nearby.bases.some(n=>n.name===pos.name));assert(nearby.bases.every(n=>!n.info));
const site=read("SELECT * FROM sites WHERE type='tokens' AND tier=1")[0];
const center={x:site.x,y:site.y};
const findSite=async id=>(await request(id,'window',{center})).state.map.points.find(p=>p.id===site.id);
assert.deepEqual((await findSite(a)).id,(await findSite(b)).id);
assert.equal((await request(b,'window',{center:{x:199,y:199}})).state.map.bases.length,0);
assert(!JSON.stringify((await request(a,'state')).state.map).includes('g:'));
for(const id of [a,b])edit(id,s=>{s.army.rifle=5000;s.army.drone5=200;s.tokens=100});
const march={army:{rifle:4000},target:site.id,center};
const results=await Promise.all([request(a,'march',march),request(b,'march',march)]);
assert.equal(results.filter(r=>r.ok).length,1);
const [winner,loser]=results[0].ok?[a,b]:[b,a];
assert.equal(player(loser).get('base2').army.rifle,5000);
const expedition=player(winner).get('base2').marches[0];
assert.equal(player(winner).get('base2').army.rifle,1000);
assert.equal(read('SELECT * FROM trips').length,1);
const started=await request(winner,'buy',{id:'relocate'});
assert.equal(started.state.tokens,90);
assert.equal((await request(winner,'relocate',{x:177,y:180})).error,'busy');
now=expedition.end+100;
assert.equal((await request(winner,'state')).state.marches[0].kind,'camp');
assert((await findSite(loser)).busy);
now+=10800000;
assert((await request(winner,'recall',{uid:expedition.uid})).ok);
const partial=await findSite(loser);assert.equal(partial.left,50);assert(!partial.busy);
now=player(winner).get('base2').marches[0].end;
assert.equal((await request(winner,'state')).state.tokens,140);
assert.equal((await request(winner,'relocate',center)).error,'occupied');
assert.equal(player(winner).get('base2').bag.relocate,1);
const relocated=await request(winner,'relocate',{x:177,y:180});
assert.equal(relocated.state.map.me.x,177);assert.equal(relocated.state.bag.relocate,0);
await request(winner,'buy',{id:'relocate'});
assert.equal((await request(winner,'relocate',{x:185,y:180})).error,'busy');
const target=(await request(loser,'window',{center:{x:177,y:180}})).state.map.bases[0];
const seen=await request(loser,'scout',{base:target.id,center:{x:177,y:180},army:{drone5:100},lang:'en'});
assert(seen.ok);assert(!seen.state.map.bases[0].info);assert(seen.state.reports.at(-1).army);
assert.equal(seen.state.reports.at(-1).army.rifle,relocated.state.army.rifle);
assert(seen.state.reports.at(-1).text.includes('Resources'));
const reportUA=(await request(loser,'state',{lang:'uk'})).state.reports.at(-1);
assert(reportUA.text.includes('Ресурси')&&reportUA.title.includes('Розвідка'));
assert.equal(read('SELECT * FROM bases').length,3);
console.log('OK: shared region, race, recall, relocation, window and scouting');
now+=7*86400000;
dropReply=true;
await assert.rejects(()=>request(winner,'relocate',{x:184,y:187}),/network/);
const recovered=(await request(winner,'state')).state;
assert.equal(recovered.map.me.x,184);assert.equal(recovered.bag.relocate,0);
assert.equal(player(winner).get('base2').pendingWorld,undefined);
const {createHmac}=await import('node:crypto');
const params=new URLSearchParams({auth_date:String(Math.floor(now/1000)),user:JSON.stringify({id:12345})});
const secret=createHmac('sha256','WebAppData').update(botEnv.BOT_TOKEN).digest();
params.set('hash',createHmac('sha256',secret).update([...params].map(([k,v])=>k+'='+v).join('\n')).digest('hex'));
async function device(guest,initData){
 const r=await worker.fetch(new Request('https://game/v2',{method:'POST',body:JSON.stringify({guest,initData,op:'state'})}),botEnv);
 return r.json();
}
const signed=await device(a,String(params));
assert(signed.ok);assert.equal(signed.state.pid,(await device(b,String(params))).state.pid);
assert.equal((await device(a)).state.pid,player(a).get('base2').pid);
params.set('user','{"id":12346}');assert(!(await device(a,String(params))).ok);
console.log('OK: lost region response, Telegram identity and guest access');
CONFIG.MAINTENANCE=true;assert.equal((await request(a,'state')).error,'maintenance');
console.log('OK: Worker, isolation, recruitment, ranking, alliance, assistance, throttling and maintenance');
