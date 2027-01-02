import {DatabaseSync} from 'node:sqlite';
import assert from 'node:assert/strict';
import {registerHooks} from 'node:module';
registerHooks({resolve(id,ctx,next){
 if(id==='cloudflare:workers')return {shortCircuit:true,url:'data:text/javascript,export class DurableObject{constructor(ctx,env){this.ctx=ctx;this.env=env}}'};
 return next(id,ctx);
}});
// Шлюз проверяем на боевой базе, даже когда для показа включён SHOWCASE.
const {CONFIG}=await import('../domain/engine.mjs');
CONFIG.LAUNCH=false;CONFIG.SHOWCASE=false;
const {default:worker,Player}=await import('../server/worker.js');
(await import('../server/statues.mjs')).STATUES.stage='test';
let dropReply=false;
const objects=new Map();
const env={PLAYER:{idFromName:x=>x,get(id){
 if(!objects.has(id)){
  const db=new Map(),sqlite=new DatabaseSync(':memory:');
  const storage={setAlarm(t){this.due=t},deleteAlarm(){this.due=null},getAlarm(){return this.due??null},deleteAll(){db.clear()},get:k=>structuredClone(db.get(k)),put:(k,v)=>db.set(k,structuredClone(v)),delete:k=>db.delete(k),transactionSync:fn=>fn(),
   sql:{exec(q,...args){if(q.startsWith("CREATE")){sqlite.exec(q);return}const rows=sqlite.prepare(q).all(...args);return {toArray:()=>rows}}}};
  objects.set(id,new Player({storage,waitUntil:p=>{p?.catch?.(()=>{})},blockConcurrencyWhile:f=>f()},env));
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
 const res=await worker.fetch(new Request('https://game'+path,{method:'POST',body:JSON.stringify({guest,op,map:true,...values})}),env);
 return res.json();
}
const a='player001',b='player002',c='player003';
assert.equal((await request('','state')).ok,false);
assert((await request(a,'state',{},'/api')).ok);
const legacy=objects.get('g:'+a).ctx.storage.get('s');
const s=(await request(a,'state',{tokens:999999,now:0})).state;
assert(s.bagRevision>0);assert.equal(s.allianceRevision,0);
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
{ // Обмен местами: одинаковый размер меняется, со штабом нельзя, за край нельзя.
 const wind=back.sites['wind:0'],from=back.sites['pump:1'];
 const after=(await request(a,'move',{k:from.k,x:wind.x,z:wind.z,r:0})).state.sites;
 assert.deepEqual([after['pump:1'].x,after['pump:1'].z,after['wind:0'].x,after['wind:0'].z,after['wind:0'].l],[wind.x,wind.z,from.x,from.z,wind.l]);
 await request(a,'move',{k:from.k,x:from.x,z:from.z,r:1});
 assert.equal((await request(a,'move',{k:from.k,x:0,z:0,r:0})).error,'size');
 assert.equal((await request(a,'move',{k:from.k,x:40.5,z:0.5,r:0})).ok,false);
}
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
assert.equal((await request(a,'create',{name:'Тест',emblem:7})).error,'tokens');
const coins=(g,n)=>{const db=objects.get('g:'+g).ctx.storage,raw=db.get('base2');if(n!=null){raw.tokens=n;db.put('base2',raw)}return raw.tokens};
coins(a,130);coins(b,100);
const {clan}= (await request(a,'create',{name:'Тест',emblem:7})).state;assert.equal(coins(a),30,'создание альянса стоит 100');
assert.equal((await request(b,'create',{name:'тест'})).error,'taken');assert.equal(coins(b),100,'занятое имя не списывает');coins(b,0);coins(a,0);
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
assert.equal((await request(a,'rank')).state.sites.hq.l,job.end-job.start<=CONFIG.minHelp*1000?3:2);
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
now+=300001;assert.equal((await request(a,'state')).state.news,'test');
// Без согласия с условиями купить нельзя; принять можно только текущую версию.
assert.equal((await request(a,'invoice',{index:0})).error,'terms');
assert.equal((await request(a,'agree',{text:'2000-01-01'})).error,'terms');
assert.equal((await request(a,'agree',{text:CONFIG.terms})).state.agreed,true);
assert.equal((await request(a,'invoice',{index:0})).error,'payment');
assert.equal((await request(a,'payment',{qty:900})).ok,false);
const reg=env.PLAYER.get('registry:base2');
const invoke=async value=>(await reg.fetch('https://internal/world',{method:'POST',body:JSON.stringify(value)})).json();
const row={op:'sync',list:'rank',id:'tg:123',pid:'uuid',name:'Tester',might:10,builds:[],notify:true,chat:'12345',meta:{title:'Chat',photo:''}};
assert.equal((await invoke(row)).chats[0].title,'Chat');
assert.equal((await invoke({op:'recipients',cursor:''})).length,1);
await invoke({...row,notify:false});
assert.equal((await invoke({op:'recipients',cursor:''})).length,0);
// Дальше игроки воюют между собой, поэтому альянс на время распускаем: своих атаковать нельзя.
const social=objects.get('registry:base2').ctx.storage.sql;
social.exec('UPDATE users SET clan=NULL');
// Use the actual DO protocol and two independent player stores.
const geo=objects.get('region:base2').ctx.storage;
const read=(q,...args)=>geo.sql.exec(q,...args).toArray();
const player=id=>objects.get('g:'+id).ctx.storage;
const edit=(id,fn)=>{const s=player(id).get('base2');fn(s);player(id).put('base2',s)};
const pos=(await request(a,'state',{flagPhoto:'https://t.me/i/userpic/guest.jpg'})).state.map.me;
assert(!read('SELECT info FROM bases').some(b=>JSON.parse(b.info).flagPhoto));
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
const [winner,loser]=[a,b];assert((await request(a,'march',march)).ok);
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
edit(winner,s=>s.shield=0);await request(winner,'state');
const launched=await request(loser,'scout',{base:target.id,center:{x:177,y:180},army:{drone5:100},lang:'en'});
assert(launched.ok);assert(!launched.state.marches[0].brief);
now=launched.state.marches[0].end;
const seen=await request(loser,'state',{center:{x:177,y:180},lang:'en'});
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
const params=new URLSearchParams({auth_date:String(Math.floor(now/1000)),user:JSON.stringify({id:12345,username:'kun_test',first_name:'К<у>н',photo_url:"https://t.me/i/userpic/example.jpg"})});
const secret=createHmac('sha256','WebAppData').update(botEnv.BOT_TOKEN).digest();
params.set('hash',createHmac('sha256',secret).update([...params].map(([k,v])=>k+'='+v).join('\n')).digest('hex'));
async function device(guest,initData){
 const r=await worker.fetch(new Request('https://game/v2',{method:'POST',body:JSON.stringify({guest,initData,op:'state'})}),botEnv);
 return r.json();
}
const signed=await device(a,String(params));
assert(signed.ok);
assert.equal(JSON.parse(read('SELECT info FROM bases WHERE id=?',signed.state.pid)[0].info).flagPhoto,'https://t.me/i/userpic/example.jpg');
assert.equal(signed.state.name,'@kun_test');assert.equal(signed.state.photo,'https://t.me/i/userpic/example.jpg');
assert(!JSON.stringify(signed.state.map).includes('example.jpg'));
{ // Портрет хозяина виден соседям на карте, у гостя без фото поле пустое.
 const spot=signed.state.map.me,seen=(await request(a,'state',{map:true,center:{x:spot.x,y:spot.y}})).state.map.bases;
 assert.equal(seen.find(x=>x.id===signed.state.pid)?.photo,'https://t.me/i/userpic/example.jpg');
 assert(seen.every(x=>!('info' in x)));
}
assert.equal(signed.state.pid,(await device(b,String(params))).state.pid);
assert.equal((await device(a)).state.pid,player(a).get('base2').pid);
params.set('user','{"id":12346}');assert(!(await device(a,String(params))).ok);
console.log('OK: lost region response, Telegram identity and guest access');
// Real server guard composition is private until the flight reaches its target.
const point=read("SELECT * FROM sites WHERE type='energy' AND tier=1")[0];
const zone={x:point.x,y:point.y};
const pictureAt=async()=> (await request(loser,'window',{center:zone})).state.map.points.find(p=>p.id===point.id);
const beforeScout=await pictureAt();assert(beforeScout.guarded&&!beforeScout.guard&&!beforeScout.garrison);
assert.equal(beforeScout.strength%CONFIG.map.approx,0);
for(const p of read('SELECT * FROM sites')){
 for(const b of read('SELECT * FROM bases'))assert(Math.hypot(p.x-b.x,p.y-b.y)>=8);
 for(const q of read('SELECT * FROM sites'))if(p.id!==q.id)assert(Math.hypot(p.x-q.x,p.y-q.y)>=12);
}
edit(loser,s=>{s.army.drone5=20;s.bag['march:60']=2;s.shield=now+99999999});
const fly=()=>request(loser,'scout',{base:point.id,center:zone,army:{drone5:5}});
const launch=(await fly()).state;
const mission=launch.marches.find(m=>m.kind==='recon');
assert(launch.shield>now&&!mission.brief&&!launch.seen[point.id]);
const faster=(await request(loser,'boost',{id:'march:60',uid:mission.uid})).state;
assert.equal(faster.marches.find(m=>m.uid===mission.uid).end,mission.end-60000);
now=mission.end-60000;
const known=await pictureAt();
assert.deepEqual(known.guard,JSON.parse(point.data).guard);assert(known.known);
now=player(loser).get('base2').marches.find(m=>m.uid===mission.uid).end;
assert.equal((await request(loser,'state')).state.army.drone5,20);
const again=(await fly()).state.marches.find(m=>m.kind==='recon');
const recalled=(await request(loser,'recall',{uid:again.uid})).state.marches.find(m=>m.uid===again.uid);
assert.equal(recalled.kind,'return');assert(!recalled.brief);
now=recalled.end;assert.equal((await request(loser,'state')).state.army.drone5,20);
const outbound=(await request(loser,'march',{target:point.id,center:zone,army:{rifle:50}})).state.marches.find(m=>m.kind==='attack');
assert((await request(loser,'recall',{uid:outbound.uid})).ok);
assert(!(await pictureAt()).busy);
console.log('OK: spacing, private guards, timed UAV, speedup, recall and release');
// Independent of bot credentials and visits, including retries and two languages.
for(const id of [a,b,c]){
 edit(id,s=>{s.army={rifle:id===a?10000:100};s.notify=false;s.shield=0;s.newbie=false});
 await request(id,'state');
}
const targetId=player(b).get('base2').pid;
const attackBase=await request(a,'raid',{base:targetId,army:{rifle:1000}});
assert(attackBase.ok);
const raid=attackBase.state.marches.find(m=>m.kind==='raid');
assert.equal(player(a).due,raid.end);
now=raid.end;
const alarm=id=>objects.get('g:'+id).alarm();
await alarm(a);await alarm(a);
assert.equal(player(a).get('base2').marches.find(m=>m.uid===raid.uid).kind,'return');
assert.equal(read('SELECT * FROM raids').length,0);
assert.equal(Object.keys(player(b).get('base2').raided).length,1);
assert.match((await request(a,'state',{lang:'en'})).state.reports.at(-1).title,/Victory/);
assert.match((await request(b,'state',{lang:'uk'})).state.reports.at(-1).text,/Оборону прорвано/);
now+=raid.eta*1000;
await request(a,'state');
console.log('OK: offline raid, repeat alarm and translated reports');
// Short, deterministic marches in a shared region.
CONFIG.map.secPerCoord=1;
const spot=read("SELECT * FROM sites WHERE type='steel' AND tier=1")[0];
const area={x:spot.x,y:spot.y};
read('UPDATE sites SET data=? WHERE id=?',JSON.stringify({total:600,left:600,guard:{rifle:2},owner:"NPC"}),spot.id);
const dispatch=(id,n)=>request(id,'march',{army:{rifle:n},target:spot.id,center:area});
const holder=(await dispatch(b,40)).state.marches.find(m=>m.to===spot.id);
now=holder.end+60000;
const weak=await dispatch(c,10);assert(weak.ok);
now=player(c).due;
await alarm(c);
assert.equal(player(c).get('base2').marches.find(m=>m.to===spot.id).kind,'return');
assert.equal(read('SELECT owner FROM sites WHERE id=?',spot.id)[0].owner,targetId);
const strong=await dispatch(a,500);assert(strong.ok);
now=player(a).due;
await alarm(a);
assert.equal(read('SELECT owner FROM sites WHERE id=?',spot.id)[0].owner,player(a).get('base2').pid);
const captured=player(a).get('base2').marches.find(m=>m.to===spot.id);
assert.equal(captured.kind,'camp');
const retreat=(await request(b,'state',{lang:'uk'})).state;
const home=retreat.marches.find(m=>m.uid===holder.uid);
assert.equal(home.kind,'return');assert(home.army.rifle>0&&home.army.rifle<40);
assert.equal(retreat.reports.at(-1).title,'Поразка');
assert.equal((await request(b,'state')).state.reports.length,retreat.reports.length);
assert.equal(player(a).get('base2').map.points.find(p=>p.id===spot.id).left+home.loot,600);
console.log('OK: site defense, capture, offline losses and conserved loot');
now+=600000;
for(const id of [a,b,c]){
 edit(id,s=>{s.army.rifle=10000;s.bag['march:60']=4});
 await request(id,'state');
}
CONFIG.map.secPerCoord=3;
const contend=async id=>(await dispatch(id,3000)).state.marches.find(m=>m.kind==='attack');
const aborted=await contend(b);
assert((await request(b,'recall',{uid:aborted.uid})).ok);
assert.equal(read('SELECT owner FROM sites WHERE id=?',spot.id)[0].owner,player(a).get('base2').pid);
assert(!read('SELECT * FROM challenges').length);
now+=5000;
const counter=await contend(c);
const boosted=await request(c,'boost',{uid:counter.uid,id:'march:60'});
assert(boosted.ok);
assert(player(c).due<counter.end);
now=player(c).due;await alarm(c);
assert.equal(player(c).get('base2').marches.find(m=>m.uid===counter.uid).kind,'camp');
const arriving=await contend(b);
await request(c,'state');
const freed=await request(c,'recall',{uid:counter.uid});
assert(freed.ok);
now=arriving.end;await alarm(b);
assert.equal(player(b).get('base2').marches.find(m=>m.uid===arriving.uid).kind,'camp');
assert.equal(read('SELECT owner FROM sites WHERE id=?',spot.id)[0].owner,targetId);
console.log('OK: accelerated site attack, attacker recall and defender retreat');
for(const id of [a,b]){
 edit(id,s=>{s.army.rifle=2000;s.shield=0});
 await request(id,'state');
}
const launchRaid=async (id,other)=>{
 for(const who of [id,other])edit(who,s=>{delete s.raidAt;delete s.raidLog;delete s.plunder});
 const r=await request(id,'raid',{base:player(other).get('base2').pid,army:{rifle:200}});
 assert(r.ok,r.error);return r.state.marches.find(m=>m.kind==='raid');
};
const r1=await launchRaid(a,b),r2=await launchRaid(b,a);
now=Math.max(r1.end,r2.end);
await Promise.all([alarm(a),alarm(b)]);
for(const [id,m] of [[a,r1],[b,r2]]){
 assert.equal(player(id).get('base2').marches.find(q=>q.uid===m.uid).kind,'return');
}
const r3=await launchRaid(a,b);
now=r3.end;
const def=objects.get('g:'+b),fetch=def.fetch;
def.fetch=async function(req){
 const result=await fetch.call(this,req);
 if(req.url.endsWith('/raid'))throw Error('lost defense response');
 return result;
};
await alarm(a);
const losses=player(b).get('base2').army.rifle;
assert.equal(player(a).due,now+CONFIG.raid.retryMs);
def.fetch=fetch;now=player(a).due;
await alarm(a);
assert.equal(player(b).get('base2').army.rifle,losses);
assert.equal(player(a).get('base2').marches.find(q=>q.uid===r3.uid).kind,'return');
console.log('OK: simultaneous raids and response lost after combat');
CONFIG.MAINTENANCE=true;assert.equal((await request(a,'state')).error,'maintenance');
console.log('OK: Worker, isolation, recruitment, ranking, alliance, assistance, throttling and maintenance');
CONFIG.MAINTENANCE=false;
// A successful raid publishes the cooldown without waiting for defender login.
edit(b,s=>{
 s.registeredAt=now-20*86400000;s.shield=0;s.graceUntil=0;
 s.army={rifle:10};s.res={fuel:600,energy:600,food:600,steel:0};
});
const response=await def.fetch(new Request('https://local/raid',{method:'POST',body:JSON.stringify({
 uid:90001,from:'test-raid',name:'test',tech:{},army:{rifle:10000},might:1
})}));
assert((await response.json()).result.win);
const cooldown=player(b).get('base2').graceUntil;
assert.equal(cooldown,now+14400000);
assert.equal((await request(a,'raid',{base:targetId,army:{rifle:1}})).error,'shield');
assert.equal((await request(b,'state')).state.graceUntil,cooldown);
console.log('OK: post-raid timer and regional dispatch guard');
{
 // Начатая точка открыта, пока не опустеет; никто не трогал 12 часов — снова полная и с охраной, сколько бы в ней ни осталось.
 const list=read("SELECT id,data FROM sites WHERE owner IS NULL AND id NOT IN (SELECT site FROM challenges) LIMIT 2");
 for(const [i,p] of list.entries()){
  const total=JSON.parse(p.data).total;
  read('UPDATE sites SET owner=?,due=?,after=?,respawn=NULL WHERE id=?','ghost',now+1,JSON.stringify({total,left:Math.floor(total*(i?.5:.2)),guard:null,owner:null}),p.id);
 }
 const left=i=>JSON.parse(read('SELECT data FROM sites WHERE id=?',list[i].id)[0].data);
 await request(b,'state');const half=left(1).left;assert(left(0).left<left(0).total/3);
 now+=11*3600000;await request(b,'state');assert(left(0).left<left(0).total/3);
 now+=3600001;await request(b,'state');
 assert.equal(left(0).left,left(0).total);assert(left(0).guard);assert(half<left(1).total);assert.equal(left(1).left,left(1).total);assert(left(1).guard);
 console.log('OK: depleted sites refill in 12 hours');
}
{
 // Дружба, подкрепления, альянс, чат, нагрузка.
 const A=player(a).get('base2').pid,B=player(b).get('base2').pid,Cc=player(c).get('base2').pid;
 for(const pid of [A,B])social.exec('UPDATE users SET clan=? WHERE pid=?',clan.id,pid);
 for(const id of [a,b])edit(id,s=>{s.clan=clan});
 for(const id of [a,b,c])edit(id,s=>{s.marches=[];s.shield=0;s.graceUntil=0;delete s.raidAt;delete s.aid;s.army={rifle:300};s.res={fuel:2000,energy:2000,food:2000,steel:0}});
 assert.equal((await request(a,'raid',{base:B,army:{rifle:5}})).error,'friend','соклановцы');
 assert.equal((await request(c,'aid',{base:A,army:{rifle:5}})).error,'locked');
 assert((await request(c,'friend',{target:A,answer:'ask'})).ok);
 assert.equal((await request(c,'friend',{target:A,answer:'ask'})).error,'busy');
 const seen=(await request(a,'state')).state;assert.equal(seen.asks[0].pid,Cc);
 assert.equal((await request(c,'friend',{target:A,answer:'yes'})).error,'unavailable','сам себя не подтвердит');
 assert((await request(a,'friend',{target:Cc,answer:'yes'})).ok);
 assert.equal((await request(c,'raid',{base:A,army:{rifle:5}})).error,'friend');
 assert.equal((await request(c,'scout',{base:A,army:{drone1:1}})).error,'friend');
 // Подкрепление защищает базу друга и возвращается по отзыву с уцелевшими.
 const sent=await request(c,'aid',{base:A,army:{rifle:100}});assert(sent.ok,sent.error);
 const m=sent.state.marches.find(x=>x.kind==='aid');now=m.end;await alarm(c);
 assert.equal(player(c).get('base2').marches.find(x=>x.uid===m.uid).kind,'guard');
 const host=(await request(a,'state')).state;assert.equal(host.aid[0].army.rifle,100);
 const alone=player(a).get('base2');
 await objects.get('g:'+a).fetch(new Request('https://x/raid',{method:'POST',body:JSON.stringify({uid:777,from:'enemy',name:'e',tech:{},army:{rifle:9000},might:9e9})}));
 const left=player(a).get('base2').aid[0].army.rifle;assert(left<100&&left>=50);
 assert((await request(a,'state')).state.foes.enemy);
 const home=(await request(c,'recall',{uid:m.uid})).state;
 assert.equal(home.marches.find(x=>x.uid===m.uid).army.rifle,left);assert.equal(player(a).get('base2').aid.length,0);
 // Повтор отзыва (ответ потерялся) отдаёт тех же уцелевших, а не весь отряд. Молчание друга не лечит погибших.
 const at=(id,path,d)=>objects.get('g:'+id).fetch(new Request('https://x/'+path,{method:'POST',body:JSON.stringify(d)})).then(r=>r.json());
 assert.equal((await at(a,'aid',{op:'leave',from:Cc,uid:m.uid})).army.rifle,left);
 {edit(c,s=>{s.marches=[];s.army.rifle=300});const g=(await request(c,'aid',{base:A,army:{rifle:100}})).state.marches.find(x=>x.kind==='aid');now=g.end;await alarm(c);
  const host=objects.get('g:'+a),real=host.fetch;host.fetch=async r=>r.url.endsWith('/aid')?Response.json({ok:false,error:'rate'},{status:429}):real.call(host,r);
  assert.equal((await request(c,'recall',{uid:g.uid})).error,'unavailable');assert.equal(player(c).get('base2').marches.find(x=>x.uid===g.uid).kind,'guard');host.fetch=real;
  // Десять внутренних вызовов в одну секунду не упираются в предел частоты игрока.
  const burst=await Promise.all(Array.from({length:10},()=>at(a,'peek',{pid:Cc})));assert(burst.every(r=>r.ok));
  assert((await request(c,'recall',{uid:g.uid})).ok);edit(c,s=>{s.marches=[]})}
 // Просмотр базы: друг видит, посторонний нет.
 assert((await request(c,'visit',{target:A})).visit.sites.hq);assert.equal((await request(c,'visit',{target:B})).error,'locked');
 // Разрыв защищает ещё сутки.
 assert((await request(a,'friend',{target:Cc,answer:'break'})).ok);
 assert.equal((await request(c,'raid',{base:A,army:{rifle:5}})).error,'friend');
 now+=86400001;edit(c,s=>{s.marches=[]});edit(a,s=>{s.shield=0;s.graceUntil=0});await request(a,'state');
 assert((await request(c,'raid',{base:A,army:{rifle:5}})).ok);
 // К одной базе не больше трёх отрядов сразу.
 for(let i=0;i<2;i++)assert((await request(c,'raid',{base:A,army:{rifle:1}})).ok);assert.equal((await request(c,'raid',{base:A,army:{rifle:1}})).error,'waves');
 // Заблокированный ничего не может сделать, после разблокировки играет дальше.
 {const reg=objects.get([...objects.keys()].find(k=>k.startsWith('registry:'))),ask=d=>reg.fetch(new Request('https://x/world',{method:'POST',body:JSON.stringify(d)}));
  // Владелец ищет по номеру, @нику с любыми буквами и кусочку имени.
  {const add=(id,name)=>objects.get([...objects.keys()].find(k=>k.startsWith('registry:'))).ctx.storage.sql.exec('INSERT INTO users(pid,account,name,might) VALUES(?,?,?,?)','px'+id,'tg:'+id,name,id%97);
   add(5550001,'@Taras_UA');add(5550002,'Козак Мамай');add(5550003,'Козак Нечай');
   const look=async q=>(await (await ask({op:'admin',act:'search',name:q})).json()).list.map(u=>u.account).sort();
   assert.deepEqual(await look('5550001'),['tg:5550001']);assert.deepEqual(await look('taras_ua'),['tg:5550001']);assert.deepEqual(await look('КОЗАК МАМАЙ'),['tg:5550002']);
   assert.deepEqual(await look('козак'),['tg:5550002','tg:5550003']);assert.deepEqual(await look('нет такого'),[]);assert.deepEqual(await look('%'),[])}
  await ask({op:'admin',act:'ban',name:'g:'+c});assert.equal((await request(c,'state',{arrival:true})).error,'banned');const t=player(c).get('base2').tokens;edit(c,s=>{s.tokens=500});
  assert.equal((await request(c,'buy',{id:'relocate'})).error,'banned');assert.equal(player(c).get('base2').tokens,500);
  await ask({op:'admin',act:'unban',name:'g:'+c});assert((await request(c,'state')).ok);assert((await request(c,'buy',{id:'relocate'})).ok);edit(c,s=>{s.tokens=t})}
 // Чат, лидер, исключение, выход.
 const say=(await request(b,'squad',{act:'say',text:' <b>привет</b> '}));assert.equal(say.squad.chat.at(-1).text,'<b>привет</b>');
 assert.equal((await request(b,'squad',{act:'say',text:'ещё'})).error,'rate');
 assert.equal((await request(b,'squad',{act:'kick',target:A})).error,'leader');
 assert.equal((await request(a,'alliances')).state.leader,A);
 assert((await request(a,'squad',{act:'erase',seq:say.squad.chat.at(-1).seq})).ok);
 assert((await request(a,'squad',{act:'kick',target:B})).ok);
 assert.equal((await request(b,'state')).state.clan,null);
 assert.equal((await request(b,'join',{key:clan.id})).error,'rejoin');
 now+=86400001;assert((await request(b,'join',{key:clan.id})).ok);
 assert((await request(a,'squad',{act:'leave'})).ok);assert.equal((await request(a,'state')).state.clan,null);
 assert.equal((await request(b,'alliances')).state.leader,B);
 assert((await request(b,'squad',{act:'leave'})).ok);
 assert(!(await request(c,'alliances')).state.alliances.some(x=>x.id===clan.id),'пустой альянс удалён');
 console.log('OK: friends, reinforcements, visits, alliance leader, kick, chat');
 // Спокойная база не дёргает карту и общий список на каждый запрос.
 for(const id of [a,b,c])edit(id,s=>{s.marches=[]});
 await request(b,'state');
 const calls={region:0,registry:0};
 const get=env.PLAYER.get;env.PLAYER.get=id=>{for(const k in calls)if(id.startsWith(k))calls[k]++;return get.call(env.PLAYER,id)};
 for(let i=0;i<10;i++)assert((await request(b,'state',{map:false},'/v2',60000)).ok);
 env.PLAYER.get=get;
 assert(calls.region<=2&&calls.registry<=2,JSON.stringify(calls));
 // Удаление аккаунта: пропадают база, место на карте, имя в списках и чат; чеки оплат остаются для возврата.
{
 const g='eraseme01',me=(await request(g,'state')).state,box=objects.get('g:'+g).ctx.storage;
 await request(b,'state');
 const saved=box.get('show2')?'show2':'base2',record=box.get(saved);record.receipts.old={key:'k',amount:50,t:now,stars:50};record.doubled=true;box.put(saved,record);
 assert.equal((await request(g,'erase')).error,'invalid');
 assert.equal((await request(g,'erase',{text:'erase'})).erased,true);
 assert.equal(box.get(saved),undefined);assert.equal(box.get('ledger').receipts.old.stars,50);
 const all=[...objects.values()].filter(o=>o!==objects.get('g:'+g)).map(o=>{try{return ['users','bases','doors','visits','faces'].map(x=>{try{return JSON.stringify(o.ctx.storage.sql.exec('SELECT * FROM '+x).toArray())}catch{return ''}}).join('')}catch{return ''}}).join('');
 assert(!all.includes(me.pid));
 const again=(await request(g,'state')).state;assert.notEqual(again.pid,me.pid);assert.equal(again.agreed,false);assert(!again.shop.first);
}
console.log('OK: quiet base, 10 minutes ·',JSON.stringify(calls));
}

// Подарки для чата на настоящем воркере: включение, ящик по будильнику, одна выдача, новости не повторяются.
{
 const real=globalThis.fetch,sent=[];let posts=500;
 globalThis.fetch=async(url,req)=>{
  const method=String(url).split('/').at(-1),x=JSON.parse(req.body);sent.push([method,x]);
  return Response.json({ok:true,result:method==='getChatMemberCount'?900:method==='getChatAdministrators'?[]:method==='getChatMember'?{status:'creator'}:{message_id:++posts}});
 };
 const bot={...env,BOT_TOKEN:'stub',WEBHOOK_SECRET:'local',ADMIN_TELEGRAM_ID:'9',SEND_NOTICES:'true'},hub=objects.get('registry:base2');hub.env=bot;
 const hook=body=>worker.fetch(new Request('https://game/telegram',{method:'POST',headers:{'X-Telegram-Bot-Api-Secret-Token':'local'},body:JSON.stringify(body)}),bot);
 const invoke=async(id,path,value)=>(await env.PLAYER.get(id).fetch('https://internal/'+path,{method:'POST',body:JSON.stringify(value)})).json();
 const chat={id:-1001,type:'supergroup'},db=hub.ctx.storage;
 { // Статистика обучения: новый игрок виден на шаге, где остановился.
  const ask=()=>invoke('registry:base2','world',{op:'stats',act:'tutor'});now+=1000;await invoke('tg:949','base',{id:'tg:949',body:{op:'state',map:true},tgName:'Older'});now+=1000;const was=await ask();
  await invoke('tg:950','base',{id:'tg:950',body:{op:'state',map:true},tgName:'Newbie'});
  const r=await ask();assert.equal(r.total,was.total+1);assert.equal(r.steps[0],was.steps[0]+1);
  const {panel}=await import('../server/stats.mjs');
  const p=await panel(bot,data=>invoke('registry:base2','world',data),'tutor');assert(p.text.includes('ничего не построили — '+r.steps[0]),p.text);
  await invoke('tg:950','erase',{id:'tg:950'});assert.equal((await ask()).total,was.total);sent.length=0;
 }
 await invoke('registry:base2','world',{op:'sync',id:'tg:700',pid:'p700',name:'Seven',might:1,builds:[],notify:true});
 objects.get('g:'+a)&&env.PLAYER.get('tg:700');objects.get('tg:700').ctx.storage.put('base2',objects.get('g:'+a).ctx.storage.get('base2'));
 await hook({message:{message_id:1,from:{id:9,language_code:'ru'},chat,text:'/gifts'}});assert.equal(db.due,Date.now()+5000);
 now=db.due;await hub.alarm();const post=sent.findLast(([m,x])=>m==='sendMessage'&&x.reply_markup);assert(post);assert(db.due>now+3590000);
 const bag=()=>{const s=objects.get('tg:700').ctx.storage.get('base2');return JSON.stringify([s.bag,s.tokens])},before=bag();
 const press={callback_query:{id:'1',from:{id:700,first_name:'S'},data:'box',message:{message_id:posts,chat}}};
 await hook(press);const got=bag();assert.notEqual(got,before);await hook(press);assert.equal(bag(),got);
 const news=()=>sent.filter(([,x])=>x.text==='новость').length;
 await hook({update_id:900,message:{from:{id:9},chat:{id:9,type:'private'},text:'/news новость'}});
 now=db.due;await hub.alarm();const once=news();assert(once>0);assert.equal(once,new Set(sent.filter(([,x])=>x.text==='новость').map(([,x])=>x.chat_id)).size);assert(db.due>now); // будильник ящиков жив и после новости
 for(let i=0;i<3;i++){now=db.due;await hub.alarm()}assert.equal(news(),once);
 // Новость подписью к картинке уходит всем с картинкой, файлом — не уходит.
 {const pics=()=>sent.filter(([m,x])=>m==='sendPhoto'&&x.photo==='big'&&x.caption==='зима\n\nпришла'),m={from:{id:9},chat:{id:9,type:'private'},caption:'/news зима\n\nпришла'};
  await hook({update_id:901,message:{...m,document:{file_id:'d'}}});assert.match(sent.at(-1)[1].text,/как фото/);
  await hook({update_id:902,message:{...m,photo:[{file_id:'small'},{file_id:'big'}]}});assert.match(sent.at(-1)[1].text,/с картинкой/);
  for(let i=0;i<3;i++){now=db.due;await hub.alarm()}assert.equal(pics().length,once);}
 // Пост о статуэтках: сначала только владельцу, по кнопке — всем на их языке и один раз.
 {const S=(await import('../server/statues.mjs')).STATUES,{POST}=await import('../server/limited.mjs'),was=S.stage;
  const me={id:9,type:'private'},shots=()=>sent.filter(([m])=>m==='sendPhoto'),tap=(id,from=9)=>hook({update_id:id,callback_query:{id:'l'+id,from:{id:from},data:'limit',message:{message_id:4000,chat:{...me,id:from},photo:[{file_id:'post'}]}}}),spin=async()=>{for(let i=0;i<4;i++){now=db.due;await hub.alarm()}};
  await invoke('registry:base2','world',{op:'lang',account:'tg:700',set:'en'});let n=shots().length;
  S.stage='test';await hook({update_id:910,message:{from:{id:9},chat:me,text:'/limit'}});assert.equal(shots().length,n,'продажа закрыта — поста нет');
  S.until=now+90*86400000; // часы теста уходят вперёд дальше настоящего конца продажи
  S.stage='sale';await hook({update_id:911,message:{from:{id:700},chat:{id:700,type:'private'},text:'/limit'}});assert.equal(shots().length,n,'чужому не отвечаем');
  await hook({update_id:912,message:{from:{id:9},chat:me,text:'/limit'}});assert.equal(shots().length,n+3);assert(shots().slice(n).every(([,x])=>x.chat_id===9&&x.caption.length<1024));
  n+=3;await spin();assert.equal(shots().length,n,'до кнопки никому');await tap(913,700);await spin();assert.equal(shots().length,n,'кнопка только владельцу');
  await tap(914);await tap(915);await spin();await tap(916);await spin();
  const out=shots().slice(n).filter(([,x])=>x.photo==='post');assert.equal(out.length,once,'каждому один раз');assert.equal(out.find(([,x])=>x.chat_id==='700')[1].caption,POST.en);
  assert.equal(sent.filter(([m,x])=>m==='sendMessage'&&/^Рассылка закончена. Дошло игрокам: /.test(x.text)&&x.text.includes(' '+once+'.')).length>0,true);S.stage=was;
  // Предупреждение о правилах: текстом, без картинки, по кнопке один раз.
  const {RULES}=await import('../server/limited.mjs'),words=()=>sent.filter(([m,x])=>m==='sendMessage'&&Object.values(RULES).includes(x.text)),k=words().length;
  await hook({update_id:920,message:{from:{id:9},chat:me,text:'/sklad'}});assert.equal(words().length,k+3);
  const go=id=>hook({update_id:id,callback_query:{id:'s'+id,from:{id:9},data:'sklad',message:{message_id:4001,chat:me}}});await go(921);await go(922);await spin();
  assert.equal(words().length,k+3+once);assert(Object.values(RULES).every(t=>t.length<4000));assert(words().slice(k).every(([,x])=>/news-depot\.jpg$/.test(x.link_preview_options.url)))}
 // Рюкзак не ответил сразу: подарок записан в долг и сам приходит с будильником, ровно один раз.
 {const w=d=>invoke('registry:base2','world',d),have=()=>objects.get('tg:700').ctx.storage.get('base2').bag.relocate||0,was=have(),owe={op:'boxes',act:'owe',once:'-1:77',account:'tg:700',key:'relocate',n:1};
  await w(owe);await w(owe);assert.equal(have(),was);assert(hub.ctx.storage.due<=now+20000);
  now+=21000;await hub.alarm();assert.equal(have(),was+1);assert.deepEqual((await w({op:'boxes',act:'debts'})).list,[]);
  await w(owe);now+=21000;await hub.alarm();assert.equal(have(),was+1,'повтор второй раз не выдаёт');
  await w({...owe,once:'-1:78',account:'tg:999999'});now+=21000;await hub.alarm();now+=21000;assert.equal((await w({op:'boxes',act:'next'})).at>now-1,true,'нет базы — попробуем позже');
  await hook({callback_query:{id:'2',from:{id:701,first_name:'L'},data:'box',message:{message_id:post[1]?press.callback_query.message.message_id:0,chat}}});assert.match(sent.findLast(([m])=>m==='answerCallbackQuery')[1].text,/не успел/);}
 // Временные сообщения: будильник общий с подарками, один другому не мешает. Новая база сообщает о пропуске.
 {const db=hub.ctx.storage,w=d=>invoke('registry:base2','world',d),count=()=>sent.filter(([m])=>m==='deleteMessage').length;
  db.due=null;const start=now;await w({op:'sweep',act:'add',chat:-42,list:[77,78]});assert.equal(db.due,start+60000);
  const n=count();db.due=null;now=start+30000;await hub.alarm();assert.equal(count(),n,'раньше минуты не убираем');assert(db.due<=start+60000);
  db.due=null;now=start+60000;await hub.alarm();assert.equal(count(),n+2);assert(db.due==null||db.due>now);
  await w({op:'gate',act:'on',chat:-42,lang:'ru',name:'kun'});assert(!(await w({op:'gate',act:'start',chat:-42,account:'tg:888'})).pass);
  assert((await w({op:'gate',act:'look',chat:-42,account:'tg:888'})).on);await w({op:'gate',act:'off',chat:-42});}
 { // Перенос базы на новый аккаунт: по старому нику, только владельцем, с подтверждением; вход, жетоны и оплата уходят на новый.
  const play=(n,op='state',v={})=>invoke('tg:'+n,'base',{id:'tg:'+n,body:{op,map:true,...v},tgName:n===801?'OldNick':'NewNick'}),say=(who,text)=>hook({message:{chat:{id:who,type:'private'},from:{id:who},text}});
  const old=(await play(801)).state;now+=2000;const fresh=(await play(802)).state;now+=2000;
  const from=objects.get('tg:801').ctx.storage,rec=from.get('base2');rec.tokens=777;rec.might=5000;rec.receipts.paid={key:'k',amount:50,t:now,stars:50};from.put('base2',rec);
  const text=()=>sent.filter(x=>x[0]==='sendMessage').at(-1)[1];
  await say(801,'/move OldNick | NewNick');assert.equal(from.get('base2').tokens,777);assert(!sent.some(x=>x[1].text?.includes('Перенести базу')));
  await say(9,'/move OldNick | OldNick');assert(text().text.includes('нельзя'));
  await say(9,'/move oldn | @newnick');const ask=text();assert(ask.text.includes('Перенести базу?'),ask.text);assert(from.get('base2'));
  const press=async()=>{await hook({callback_query:{id:'1',from:{id:9},message:{chat:{id:9,type:'private'},message_id:5,text:ask.text},data:ask.reply_markup.inline_keyboard[0][0].callback_data}})};
  await press();assert(sent.some(x=>x[0]==='sendMessage'&&x[1].chat_id===802&&x[1].text.includes('перенесена')));assert(text().text.startsWith('Готово'),text().text);
  now+=2000;const got=(await play(802)).state;assert.equal(got.pid,old.pid);assert.equal(got.tokens,777);
  const to=objects.get('tg:802').ctx.storage;assert.equal(to.get('base2').recipient,'802');assert.equal(from.get('base2'),undefined);assert.equal(from.get('ledger').receipts.paid.stars,50);
  const door=objects.get('region:base2').ctx.storage.sql.exec('SELECT door FROM doors WHERE pid=?',old.pid).toArray()[0].door;assert.equal(door,'tg:802');
  const users=db.sql.exec("SELECT pid,account FROM users WHERE account IN ('tg:801','tg:802')").toArray();assert.deepEqual(users.map(u=>[u.pid,u.account]),[[old.pid,'tg:802']]);
  now+=2000;const again=(await play(801)).state;assert.notEqual(again.pid,old.pid);assert.equal(again.tokens,0);
  await press();now+=2000;assert.equal((await play(802)).state.tokens,777);assert.notEqual((await play(801)).state.pid,old.pid);
  await invoke('tg:801','erase',{id:'tg:801'});await invoke('tg:802','erase',{id:'tg:802'});sent.length=0;
 }
 globalThis.fetch=real;console.log('OK: hourly chat gifts on the real worker, news sent once');
}

{ // Рулетка: выключена для игроков, владелец включает, счётчики растут.
 const g='wheelman1',W=data=>objects.get('registry:'+(CONFIG.LAUNCH?'live1':'show2'));
 const reg=[...objects.keys()].find(k=>k.startsWith('registry:')),turn=async d=>objects.get(reg).fetch(new Request('https://x/world',{method:'POST',body:JSON.stringify({op:'wheel',...d})})).then(r=>r.json());
 let v=(await request(g,'state')).state;assert.equal(v.wheel.open,false);
 assert.equal(v.sites.hq.l,1);assert(!v.dailyGifts[6].spin);
 assert.equal((await request(g,'spin',{n:1})).error,'off');assert.equal((await request(g,'spins')).error,'off');
 await turn({act:'set',on:true});
 assert.equal((await request(g,'spins')).error,'off','продажа отдельно');assert.equal((await request(g,'spin',{n:11})).error,'spins');
 v=(await request(g,'state',{},'/v2',301000)).state;assert.equal(v.wheel.open,true,'открыта со штаба 1');assert.equal(v.wheel.have,3,'три прокрута в подарок');assert.equal(v.dailyGifts[6].spin,10);assert.equal(v.wheel.sale,false);
 await turn({act:'set',sale:true});assert.equal((await request(g,'spins')).error,'tokens');
 const db=objects.get('g:'+g).ctx.storage,slot='base2',raw=db.get(slot);raw.bag.spin=6;raw.tokens=200;db.put(slot,raw);
 assert.equal((await request(g,'spins',{n:2})).error,'invalid');assert((await request(g,'spins',{n:1})).ok);{const b=await request(g,'spins',{n:3});assert(b.ok);assert.equal(b.state.wheel.have,10);assert.equal(b.state.tokens,0)}assert.equal((await turn({act:'read'})).bought,4);
 const r=await request(g,'spin',{n:10});assert(r.ok);assert.equal(r.state.wheel.last.length,10);assert.equal(r.state.wheel.have,0);{const raw=db.get(slot);raw.wheel.picks=1;db.put(slot,raw);assert((await request(g,'pick',{id:'cmdghost'})).ok);assert.equal((await turn({act:'read'})).won.cmdghost,1);assert.equal((await request(g,'pick',{id:'cmdghost'})).ok,false)}assert.equal((await turn({act:'read'})).spins,10);
 {const post=(path,b)=>(now+=1001,objects.get('g:'+g)).fetch(new Request('https://x/'+path,{method:'POST',body:JSON.stringify(b)})).then(r=>r.json());
  assert((await post('gift',{key:'spin',n:10,once:'sp:1',from:'owner'})).ok);await post('gift',{key:'spin',n:10,once:'sp:1',from:'owner'});assert.equal((await post('wallet',{})).spins,10,'двойное нажатие не выдаёт дважды');
  assert.deepEqual(await post('gift',{take:3,once:'sp:2'}),{ok:true,taken:3,left:7});{const again=await post('gift',{take:3,once:'sp:2'});assert.equal(again.left,7,JSON.stringify(again))};assert.deepEqual(await post('gift',{take:1e9,once:'sp:3'}),{ok:true,taken:7,left:0});assert.equal((await request(g,'state')).state.wheel.have,0)}
 // Зима: игрок не видит её, пока владелец не включил; владелец видит всегда.
 assert.equal((await request(g,'state',{arrival:true})).state.winter,undefined);await turn({act:'set',snow:true});assert.equal((await request(g,'state',{arrival:true})).state.winter,true);await turn({act:'set',snow:false});assert.equal((await request(g,'state',{arrival:true})).state.winter,undefined);
 // До начала продажи статуэтки видит только владелец.
 assert.equal((await request(g,'state',{arrival:true})).state.statue,undefined);
 for(const op of ['state','buildings','rank','visit'])assert(!/statue|grach/i.test(JSON.stringify(await request(g,op).catch(()=>0)||0)),op+': статуэтки видны игроку');
 // Час удачи: вошедший сразу видит новые шансы, час кончился — старые.
 const night=v=>v.wheel.prizes.flatMap(p=>p.list||[p]).find(p=>p.key==='squad:night').chance;
 {const before=night((await request(g,'state')).state);await turn({act:'set',lucky:true});const v=(await request(g,'state',{arrival:true})).state;assert(Math.abs(night(v)-50)<1e-9);assert.equal(v.wheel.lucky.unit,'night');now=Math.max(now,v.wheel.lucky.until)+1000;assert.equal(night((await request(g,'state')).state),before)}
 await turn({act:'set',on:false});assert.equal((await request(g,'spin',{n:1})).error,'off');
 console.log('OK: wheel switch, sale switch, counters');
}
{ // Приглашения на настоящем сервере: награда выдаётся один раз и только за дошедших друзей.
 const g='inviteman1',first=(await request(g,'state')).state,pid=first.pid;assert.equal(first.invites.total,0);
 assert.equal((await request(g,'invite')).error,'locked');
 const hub=objects.get([...objects.keys()].find(k=>k.startsWith('registry:'))),ask=d=>hub.fetch(new Request('https://x/world',{method:'POST',body:JSON.stringify(d)})).then(r=>r.json());
 assert.equal((await ask({op:'invite',act:'mark',account:'g:invitepal1',host:pid})).ok,true);
 await request('invitepal1','state');const db=objects.get('g:invitepal1').ctx.storage,raw=db.get('base2');raw.sites.hq.l=6;raw.listAt=0;db.put('base2',raw);
 const pal=await request('invitepal1','state');assert.equal(pal.state.invited,undefined);assert.doesNotMatch(JSON.stringify(pal),/g:inviteman1/);
 const seen=(await request(g,'state')).state;assert.equal(seen.invites.done,1,'отметка обновила список сразу');
 const got=await request(g,'invite');assert(got.ok);assert.equal(got.state.tokens-seen.tokens,10);assert.equal((await request(g,'invite')).error,'locked');
 console.log('OK: invites through the worker');
}
{
 // Столкновения: к одной точке едут сразу несколько отрядов.
 const N=['clashone01','clashtwo01','clashthr01','clashfou01'],per=CONFIG.map.secPerCoord;
 for(const g of N)await request(g,'state');
 const id=g=>player(g).get('base2').pid,trip=(g,to)=>player(g).get('base2').marches.find(m=>m.to===to);
 const log=g=>player(g).get('base2').reports,row=s=>read('SELECT * FROM sites WHERE id=?',s)[0];
 const reset=()=>{for(const g of N)edit(g,s=>{s.army={rifle:5000,shield:500,'10446':50};s.marches=[];s.reports=[];s.shield=now+9e8;s.newbie=true;s.seen={}});for(const g of N)read('DELETE FROM trips WHERE owner=?',id(g))};
 const free=read("SELECT * FROM sites WHERE type='food' AND tier=1")[0];
 const lay=(guard,left=3000000)=>{read('DELETE FROM arrivals');read('UPDATE sites SET owner=NULL,due=NULL,after=NULL,respawn=NULL,rev=rev+1,data=? WHERE id=?',JSON.stringify({total:3000000,left,guard,owner:guard?'Рубеж-7':null}),free.id)};
 const go=(g,army)=>request(g,'march',{army,target:free.id,center:{x:free.x,y:free.y}},'/v2',1001);
 // Подгоняем прибытие, чтобы проверить порядок событий.
 const due=(g,at)=>{const m=trip(g,free.id);read('UPDATE arrivals SET arrival=? WHERE owner=? AND uid=?',at,id(g),m.uid);read('UPDATE trips SET arrival=?,departure=? WHERE owner=? AND uid=?',at,at,id(g),m.uid);edit(g,s=>{s.marches.find(q=>q.uid===m.uid).end=at})};
 const [A,B,C,D]=N,state=g=>request(g,'state',{arrival:true,center:{x:free.x,y:free.y}},'/v2',1001);
 CONFIG.map.secPerCoord=20;
 // 1. Почти одновременно: сначала между собой, потом победитель с охраной.
 reset();await state(A);lay({rifle:40,shield:20});
 assert((await go(A,{rifle:300})).ok);const second=await go(B,{rifle:900});assert(second.ok,second.error);
 assert(second.state.shield>now,'щит цел: точка была свободна');
 const seen=(await state(C)).state.map;assert(seen.movers.some(m=>m.pid===id(A)&&!m.back)&&seen.movers.some(m=>m.pid===id(B)));assert(!JSON.stringify(seen.movers).includes('army'));
 let T=now+100000;due(A,T);due(B,T+40000);
 now=T+5000;await state(A,0);assert.equal(trip(A,free.id).kind,'attack','первый ждёт второго');assert(row(free.id).owner==null);
 now=T+40001;await state(A,0);await state(B,0);
 assert.equal(trip(A,free.id).kind,'return');assert.equal(trip(B,free.id).kind,'camp');assert.equal(row(free.id).owner,id(B));
 assert.deepEqual(log(B).map(r=>[r.win,r.foe.guard||false]),[[true,false],[true,true]]);assert.equal(log(A).length,1);
 assert.equal(log(A)[0].foe.name,second.state.map.me.name);assert.equal(log(A)[0].win,false);assert(log(A)[0].killed.rifle>0,'проигравший видит, кого успел убить');
 assert.deepEqual(log(B)[1].killed,{rifle:40,shield:20});assert.equal(log(B)[0].sent.rifle,900);
 // 2. Отжать занятую: щит сгорает, у проигравшего добыча остаётся.
 for(const g of [B,C])edit(g,s=>{s.notify=true;s.notices=[]});
 now+=60000;const take=await go(C,{rifle:4000});assert(take.ok,take.error);assert(!(take.state.shield>now),'занятая точка — щит сгорел');
 due(C,now+5000);now+=5001;await state(C,0);await new Promise(r=>setTimeout(r,20));
 // Хозяин точки узнаёт о бое, даже если спал. Повторный запрос второго известия не шлёт.
 assert.deepEqual(player(B).get('base2').notices.map(n=>[n.kind,n.who,n.place]),[['beaten',take.state.map.me.name,'food']]);assert.deepEqual(player(C).get('base2').notices.map(n=>n.kind),['beat']);
 await state(C,0);await new Promise(r=>setTimeout(r,20));assert.equal(player(B).get('base2').notices.length,1);
 await state(B,0);assert.equal(player(B).get('base2').notices.length,1);assert.equal(row(free.id).owner,id(C));assert.equal(trip(B,free.id).kind,'return');assert(trip(B,free.id).loot>0);
 assert.equal(log(B).at(-1).foe.name,take.state.map.me.name);assert(log(C).at(-1).win);
 // Очистка истории: отчёты пропадают, отряд в пути остаётся.
 const cleared=await request(B,'forget',{},'/v2',1001);assert(cleared.ok);assert.equal(cleared.state.reports.length,0);assert(cleared.state.marches.length>0);
 // 3. Пришёл, когда хозяин уже ушёл: просто занял.
 const L=trip(C,free.id);await go(D,{rifle:200});due(D,L.end+5000);now=L.end+5001;await state(D,0);assert.equal(trip(D,free.id).kind,'camp');assert.equal(row(free.id).owner,id(D));
 const quiet=g=>request(g,'state',{center:{x:free.x,y:free.y}},'/v2',1001); // без входа в игру: он обновил бы список друзей с сервера
 // 4. Союзники не дерутся: второй возвращается целым.
 reset();lay({rifle:40,shield:20});for(const g of [A,B])edit(g,s=>{s.social={...(s.social||{}),friends:[{pid:id(g===A?B:A)}]};s.listAt=now;s.mapAt=0});await quiet(A);edit(B,s=>{s.social.friends=[{pid:id(A)}]});await quiet(B);
 await go(A,{rifle:500});await go(B,{rifle:500});T=now+100000;due(A,T);due(B,T+10000);now=T+10001;await quiet(A,0);await quiet(B,0);
 if(JSON.parse(read('SELECT info FROM bases WHERE id=?',id(A))[0].info).pals.length||JSON.parse(read('SELECT info FROM bases WHERE id=?',id(B))[0].info).pals.length){assert.equal(trip(A,free.id).kind,'camp');assert.equal(trip(B,free.id).army.rifle,500);assert.equal(log(B).at(-1).key||log(B).at(-1).title,'Отряд вернулся')}else throw Error('список друзей не дошёл до карты');
 // 5. Проиграл охране: она поредела, разведывать заново не нужно.
 reset();lay({rifle:44,shield:22});await state(D);await go(D,{rifle:50});now=trip(D,free.id).end+1;const view=(await state(D,0)).state,left=JSON.parse(row(free.id).data).guard;
 assert(left.rifle<44&&left.shield<=22);const p=view.map.points.find(p=>p.id===free.id);assert(p.known);assert.deepEqual(p.guard,left);assert.equal(log(D).at(-1).foe.guard,true);
 // 6. Точка опустела, пока ехал.
 reset();lay(null);await state(D);await go(D,{rifle:50});read('UPDATE sites SET respawn=? WHERE id=?',now+9e8,free.id);now=trip(D,free.id).end+1;await state(D,0);assert.equal(trip(D,free.id).kind,'return');assert.equal(trip(D,free.id).army.rifle,50);
 // 7. Никто не застревает: все отряды дома, войск не прибавилось.
 now+=20*3600000;for(const g of N){await state(g,0);assert.equal(player(g).get('base2').marches.filter(m=>!m.enemy).length,0);assert(player(g).get('base2').army.rifle<=5000)}
 assert.equal(read('SELECT * FROM arrivals').length,0);
 // Лесенка: одна и та же точка второго яруса для штаба 11 слабее, чем для штаба 20. Потери переходят на полную охрану.
 {const G={rifle:400,shield:200,'10465':20},two=row(free.id);reset();read('UPDATE sites SET tier=2 WHERE id=?',free.id);lay(G);
  const hq=(g,l)=>edit(g,s=>{s.sites.hq.l=l;s.army={rifle:5000,drone5:20}});hq(A,11);hq(B,20);hq(C,15);
  const eye=async(g)=>{edit(g,s=>{s.seen={[free.id]:{rev:row(free.id).rev}}});const p=(await state(g)).state.map.points.find(p=>p.id===free.id);return p};
  const a=await eye(A),b=await eye(B),c=await eye(C);assert.deepEqual(b.guard,G);assert.deepEqual(a.guard,{rifle:120,shield:60,'10465':2});assert(a.defense<c.defense&&c.defense<b.defense);
  // Штаб 11 с тем же отрядом побеждает, штаб 20 — нет; проигравший видит свою охрану, а в хранилище остаётся доля полной.
  assert((await go(B,{rifle:400})).ok);due(B,now+5000);now+=5001;await state(B);assert.equal(log(B).at(-1).win,false);
  const worn=JSON.parse(row(free.id).data).guard;assert(worn.rifle<400&&worn.rifle>0);
  lay(G);assert((await go(A,{rifle:400})).ok);due(A,now+5000);now+=5001;await state(A);const r=log(A).at(-1);assert.equal(r.win,true);assert.deepEqual(r.killed,{rifle:120,shield:60,'10465':2});
  // Проиграл на слабой охране — следующему достаётся та же доля.
  reset();hq(A,11);hq(B,20);lay(G);assert((await go(A,{rifle:200})).ok);due(A,now+5000);now+=5001;await state(A);assert.equal(log(A).at(-1).win,false);
  const left=JSON.parse(row(free.id).data).guard;assert(left.rifle<400&&left.rifle>200);const again=await eye(A);assert(Math.abs(again.guard.rifle/120-left.rifle/400)<.02);
  read('UPDATE sites SET tier=1 WHERE id=?',free.id);for(const g of N)edit(g,s=>{s.sites.hq.l=1})}
 { // Одиночка: проиграл — погиб, пустой отряд домой не едет. Командир под это правило не попадает.
  reset();lay({rifle:40,shield:20});assert((await go(A,{rifle:1})).ok);due(A,now+5000);now+=5001;await state(A);
  assert.equal(log(A).at(-1).win,false);assert.deepEqual(log(A).at(-1).losses,{rifle:1});assert.equal(player(A).get('base2').marches.length,0);assert.equal(player(A).get('base2').army.rifle,4999);
  now+=2000;await state(A);assert.equal(read('SELECT * FROM trips WHERE owner=?',id(A)).length,0);
  reset();lay({rifle:4000,shield:2000});edit(A,s=>{s.army.cmdtank=1});assert((await go(A,{cmdtank:1})).ok);due(A,now+5000);now+=5001;await state(A);const m=player(A).get('base2').marches;assert.equal(m.length+(log(A).at(-1).losses.cmdtank||0),1);
  // Точки второго яруса: один игрок — уже восемнадцать, и ближайшие рядом с ним.
  const count=t=>Object.fromEntries(read('SELECT type,count(*) n FROM sites WHERE tier=? GROUP BY type',t).map(r=>[r.type,r.n])),was=count(1);
  read("DELETE FROM spacing WHERE id='b1'");reset();edit(D,s=>{s.sites.hq.l=11});await state(D);
  assert.deepEqual(count(2),{steel:4,food:4,energy:4,fuel:4,tokens:2});const home=read('SELECT * FROM bases WHERE id=?',id(D))[0];
  const near=()=>read('SELECT * FROM sites WHERE tier=2').filter(p=>Math.hypot(p.x-home.x,p.y-home.y)<=60).length;assert(near()>=1,'рядом есть точки');
  // Далёкие свободные точки переезжают к игрокам, занятая остаётся.
  {const list=read('SELECT * FROM sites WHERE tier=2'),kept=list[0];read('UPDATE sites SET owner=?,due=?,after=? WHERE id=?','чужой',now+9e9,kept.data,kept.id);list.slice(1).forEach((p,i)=>read('UPDATE sites SET x=?,y=? WHERE id=?',900+i*20,900,p.id));
   read("DELETE FROM spacing WHERE id='b2'");await state(D);const after=read('SELECT * FROM sites WHERE tier=2');assert.equal(after.length,18);assert(after.some(p=>p.id===kept.id&&p.x===kept.x));assert(after.filter(p=>p.x>=900).length===0);read('UPDATE sites SET owner=NULL,due=NULL,after=NULL WHERE id=?',kept.id)}
  await state(D);assert.equal(read("SELECT * FROM spacing WHERE id='b1'").length,1);
  for(const p of read('SELECT * FROM sites')){for(const q of read('SELECT * FROM sites'))if(p.id!==q.id)assert(Math.hypot(p.x-q.x,p.y-q.y)>=12)}
  // Точки разных ярусов не стоят рядом: старые свободные переезжают сами, занятая — когда освободится. Запас и охрана те же.
  {const all=()=>read('SELECT * FROM sites'),cross=p=>Math.min(...all().filter(q=>q.tier!==p.tier).map(q=>Math.hypot(p.x-q.x,p.y-q.y)));
   for(const p of all())assert(cross(p)>=15,'ярусы врозь');
   const [free2,held]=read('SELECT * FROM sites WHERE tier=2 AND owner IS NULL AND respawn IS NULL'),[one,two]=read('SELECT * FROM sites WHERE tier=1 AND respawn IS NULL');
   read('UPDATE sites SET x=?,y=? WHERE id=?',one.x+1,one.y,free2.id);read('UPDATE sites SET x=?,y=?,owner=?,due=?,after=? WHERE id=?',two.x+1,two.y,'чужой',now+9e9,held.data,held.id);
   read("DELETE FROM spacing WHERE id='b3'");for(let i=0;i<8;i++)await state(D);const at=q=>all().find(p=>p.id===q.id);
   assert(cross(at(free2))>=15);assert.equal(at(free2).data,free2.data);assert.equal(at(held).x,two.x+1);assert.deepEqual([at(one).x,at(one).y],[one.x,one.y]);
   read('UPDATE sites SET owner=NULL,due=NULL,after=NULL WHERE id=?',held.id);for(let i=0;i<8;i++)await state(D);assert(cross(at(held))>=15);
   if(process.env.GAP)console.log('GAP',Math.min(...read('SELECT * FROM sites WHERE tier=2').map(cross)).toFixed(1))}
  edit(D,s=>{s.sites.hq.l=1});await state(D);assert.deepEqual(Object.keys(count(1)).sort(),Object.keys(was).sort())}
 { // Подарок бойцами: приходит в казарму один раз, подпись видна игроку.
  reset();const give=b=>objects.get('g:'+A).fetch(new Request('https://x/gift',{method:'POST',body:JSON.stringify(b)})).then(r=>r.json()),was=player(A).get('base2').army.rifle;
  const g={key:'rifle',n:30,unit:true,once:'y:777',from:'owner',note:'Извини'};assert((await give(g)).ok);assert((await give(g)).again);assert.equal(player(A).get('base2').army.rifle,was+30);
  assert(!(await give({key:'cmdtank',n:1,unit:true})).ok);const v=(await state(A)).state;assert.equal(v.present.note,'Извини');assert.equal(v.present.unit,true);assert.equal(v.army.rifle,was+30)}
 { // Причина количества видна: полный отряд, пустая точка, ранний отзыв.
  const trip0=async(left,army,early)=>{reset();lay(null,left);edit(A,s=>{s.res.food=0});assert((await go(A,army)).ok);due(A,now+5000);now+=5001;await state(A);const m=player(A).get('base2').marches[0];assert.equal(m.kind,'camp');
   if(early){now+=60000;assert((await request(A,'recall',{uid:m.uid},'/v2',1001)).ok)}else{now=m.end+1000;await state(A)}
   const back=player(A).get('base2').marches[0];now=back.end+1000;await state(A);const r=log(A).at(-1);assert.equal(r.delivered+(r.over?.food||0),back.loot);return [r.note,r.delivered]};
  assert.deepEqual(await trip0(3000000,{rifle:10}),['Отряд загружен полностью',2700]);
  assert.deepEqual(await trip0(900,{rifle:1000}),['Забрали всё, что оставалось на точке',900]);
  assert.equal((await trip0(3000000,{rifle:4000},true))[0],'Отозван раньше, чем загрузился');}
 { // Карточка войск владельца: видит отряд, который помнит карта, но потеряла база.
  const {troopCard}=await import('../server/telegram.mjs');reset();lay(null);assert((await go(A,{rifle:70})).ok);
  const read0=()=>objects.get('g:'+A).fetch(new Request('https://x/troops',{method:'POST',body:'{}'})).then(r=>r.json());
  let w=await read0(),text=troopCard('Т',w);assert.match(text,/едет на точку food.*Стрелок 70/);assert.doesNotMatch(text,/⚠️/);
  {const {purseCard}=await import('../server/telegram.mjs');edit(A,s=>{s.tokens=500;s.purse=[]});assert((await request(A,'buy',{id:'relocate'},'/v2',1001)).ok);await request(A,'state',{},'/v2',1001);
   const p=await read0();assert.equal(p.purse.length,1);assert.equal(p.purse[0].d.tokens,-10);assert.match(purseCard('Т',p),/магазин relocate: жетоны −10 \(осталось 490\)/);assert(!JSON.stringify((await state(A)).state).includes('"purse"'))}
  edit(A,s=>{s.marches=[]});text=troopCard('Т',await read0());assert.match(text,/карта помнит отряд, а база нет: food, Стрелок 70/);reset();read('DELETE FROM arrivals')}
 CONFIG.map.secPerCoord=per;console.log('OK: clashes, takeovers, allies, worn guard, empty sites');
}
