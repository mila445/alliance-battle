// Нагрузка на сервер в памяти: node tools/load.mjs 200 500 1000. Время — этого компьютера, а число обращений — настоящее.
import {DatabaseSync} from 'node:sqlite';import {registerHooks} from 'node:module';
registerHooks({resolve(id,c,n){return id==='cloudflare:workers'?{shortCircuit:true,url:'data:text/javascript,export class DurableObject{constructor(ctx,env){this.ctx=ctx;this.env=env}}'}:n(id,c)}});
const {CONFIG:C}=await import('../domain/engine.mjs');C.SHOWCASE=false;C.rps=1000;C.perMinute=1e9;
const {default:worker,Player}=await import('../server/worker.js');
for(const users of process.argv.slice(2).map(Number)){
 const objects=new Map(),n={calls:0,reads:0,writes:0,sql:0};
 const env={PLAYER:{idFromName:x=>x,get(id){
  if(!objects.has(id)){const db=new Map(),sq=new DatabaseSync(':memory:');let chain=Promise.resolve();
   const storage={setAlarm(){},deleteAlarm(){},get:k=>{n.reads++;return structuredClone(db.get(k))},put:(k,v)=>{n.writes++;db.set(k,structuredClone(v))},transactionSync:f=>f(),
    sql:{exec(q,...a){n.sql++;if(q.startsWith('CREATE')){sq.exec(q);return}const r=sq.prepare(q).all(...a);if(/^\s*(INSERT|UPDATE|DELETE)/i.test(q))n.writes++;else n.reads+=r.length;return {toArray:()=>r}}}};
   objects.set(id,new Player({storage,blockConcurrencyWhile:f=>{const r=chain.then(f);chain=r.catch(()=>{});return r}},env))}
  const p=objects.get(id);return {fetch:(u,o)=>{n.calls++;return p.fetch(new Request(u,o))}}}}};
 let now=Date.UTC(2026,0,5,9);Date.now=()=>now;const times=[],bad={};
 const ask=async(g,op,v={})=>{const t=performance.now(),res=await worker.fetch(new Request('https://game/v2',{method:'POST',body:JSON.stringify({guest:g,op,...v})}),env),d=await res.json();times.push(performance.now()-t);if(!d.ok)bad[op+' '+d.error]=(bad[op+' '+d.error]||0)+1;return d};
 // Новички: вход, награда, сбор, две стройки, найм, карта. По 20 одновременно.
 const session=async i=>{const g='load'+String(i).padStart(6,'0');for(const [op,v] of [['state'],['login'],['collect'],['build',{k:'warehouse'}],['state',{map:true}],['window',{center:{x:50,y:60}}]]){now+=300;await ask(g,op,v)}};
 for(let i=0;i<users;i+=20)await Promise.all(Array.from({length:Math.min(20,users-i)},(_,j)=>session(i+j)));
 const first={...n},sorted=[...times].sort((a,b)=>a-b),p=q=>sorted[Math.floor((sorted.length-1)*q)].toFixed(1);
 // Те же игроки держат игру открытой 10 минут: обновление раз в минуту.
 for(const k in n)n[k]=0;
 for(let m=0;m<10;m++){now+=60000;for(let i=0;i<Math.min(users,100);i++)await ask('load'+String(i).padStart(6,'0'),'state')}
 const idle=Math.min(users,100);
 console.log(users,'игроков · ответ мс: середина',p(.5),'95%',p(.95),'худший',p(1),'· ошибки',JSON.stringify(bad),'· на вход одного: обращений',(first.calls/users).toFixed(1),'записей',(first.writes/users).toFixed(1),'· 10 минут в игре: обращений',(n.calls/idle).toFixed(1),'записей',(n.writes/idle).toFixed(1));
}
