// Репетиция запуска: те же файлы, но с включённым LAUNCH.
import {createHmac} from 'node:crypto';
import {DatabaseSync} from 'node:sqlite';
import assert from 'node:assert/strict';
import {registerHooks} from 'node:module';
registerHooks({resolve(id,ctx,next){
 if(id==='cloudflare:workers')return {shortCircuit:true,url:'data:text/javascript,export class DurableObject{constructor(ctx,env){this.ctx=ctx;this.env=env}}'};
 return next(id,ctx);
}});
const {CONFIG}=await import('../domain/engine.mjs');
CONFIG.LAUNCH=true;CONFIG.SHOWCASE=false;CONFIG.map.demoNeighbors=false;
const {default:worker,Player}=await import('../server/worker.js');
let dropReply=false;
const objects=new Map();
const env={PLAYER:{idFromName:x=>x,get(id){
 if(!objects.has(id)){
  const db=new Map(),sqlite=new DatabaseSync(':memory:');
  const storage={setAlarm(t){this.due=t},deleteAlarm(){this.due=null},getAlarm(){return this.due??null},deleteAll(){db.clear()},delete:k=>[k].flat().forEach(x=>db.delete(x)),get:k=>structuredClone(db.get(k)),put:(k,v)=>db.set(k,structuredClone(v)),transactionSync:fn=>fn(),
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

const bot=Object.assign(env,{BOT_TOKEN:'stub',WEBHOOK_SECRET:'local',ADMIN_TELEGRAM_ID:'9',SEND_NOTICES:'true',XTR_PRICES:'[50,100,250,500,1000,2500,5000]'});
const sent=[];globalThis.fetch=async(url,req)=>{const m=String(url).split('/').at(-1);sent.push([m,JSON.parse(req.body)]);
 return Response.json({ok:true,result:m==='createInvoiceLink'?'https://t.me/$x':m==='getChatMemberCount'?900:{message_id:7}})};
const sign=id=>{
 const p=new URLSearchParams({auth_date:String(Math.floor(now/1000)),user:JSON.stringify({id,first_name:'P'+id,language_code:'ru'})});
 const check=[...p].sort(([a],[b])=>a<b?-1:1).map(([k,v])=>k+'='+v).join('\n');
 p.set('hash',createHmac('sha256',createHmac('sha256','WebAppData').update('stub').digest()).update(check).digest('hex'));return String(p);
};
const ask=async(id,op,x={})=>{now+=1500;return (await worker.fetch(new Request('https://game/v2',{method:'POST',body:JSON.stringify({initData:id&&sign(id),guest:'guest12345',op,...x})}),bot)).json()};
const tables=id=>objects.get(id).ctx.storage.sql.exec.bind(objects.get(id).ctx.storage.sql);
// Тестовый реестр с группами, как сейчас на сервере.
await env.PLAYER.get('registry:show2').fetch('https://internal/handover',{method:'POST',body:'{}'});
const old=tables('registry:show2');
old("INSERT INTO langs VALUES('tg:50','uk')");old("INSERT INTO settings VALUES('bugs','-77')");old("INSERT INTO boxes(chat,lang,next) VALUES('-88','uk',1)");old("INSERT INTO rooms VALUES('-88','Чат',NULL,1)");
assert.equal((await ask(0,'state')).ok,false); // без Telegram не войти
const r=await ask(50,'state');assert(r.ok,JSON.stringify(r).slice(0,200));
const s=r.state;assert(!s.demo);assert.equal(s.tokens,0);assert.equal(s.sites.hq.l,1);assert(s.res.fuel<10000);assert(s.newbie);
const fresh=tables('registry:live1');
assert.equal(fresh("SELECT value FROM settings WHERE key='bugs'").toArray()[0].value,'-77');
assert.equal(fresh('SELECT count(*) AS n FROM langs').toArray()[0].n,1);assert.equal(fresh('SELECT chat FROM boxes').toArray()[0].chat,'-88');
assert.equal(old('SELECT count(*) AS n FROM boxes').toArray()[0].n,0);
const hub=objects.get('registry:live1');now=hub.ctx.storage.due;hub.env=bot;await hub.alarm();assert(sent.some(([m,x])=>m==='sendMessage'&&x.chat_id==='-88'));
assert.equal((await ask(50,'agree',{text:CONFIG.terms})).state.agreed,true);
for(let i=0;i<7;i++)assert((await ask(50,'invoice',{index:i})).link,'пачка '+i); // игрокам открыты все пачки
const built=await ask(50,'upgrade',{k:'hq'});assert(built.ok||built.error,'сервер ответил');
const two=(await ask(51,'state')).state;assert.notEqual(two.pid,s.pid);
console.log('OK: launch rehearsal: fresh bases, Telegram only, all packs, groups and languages moved once');
