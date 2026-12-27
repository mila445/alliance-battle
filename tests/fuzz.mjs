// Симуляция: много игроков, случайные и вредные действия, проверка что ничего не появляется из воздуха и не ломается.
import {DatabaseSync} from 'node:sqlite';
import {registerHooks} from 'node:module';
registerHooks({resolve(id,ctx,next){if(id==='cloudflare:workers')return {shortCircuit:true,url:'data:text/javascript,export class DurableObject{constructor(ctx,env){this.ctx=ctx;this.env=env}}'};return next(id,ctx)}});
const R=new URL('../',import.meta.url).href;
const {CONFIG,view,settle}=await import(R+'domain/engine.mjs');CONFIG.LAUNCH=false;CONFIG.SHOWCASE=false;CONFIG.xmas.at=Date.UTC(2026,11,25,12);
const {default:worker,Player}=await import(R+'server/worker.js');
export let seed=+(process.env.SEED||1);const rnd=()=>{seed=(seed*48271)%2147483647;return seed/2147483647};
Math.random=rnd;const pick=a=>a[Math.floor(rnd()*a.length)],int=n=>Math.floor(rnd()*n);
let now=Date.UTC(2026,11,25,10);Date.now=()=>now;
const objects=new Map();let lossy=0;
const env={PLAYER:{idFromName:x=>x,get(id){
 if(!objects.has(id)){
  const db=new Map(),sqlite=new DatabaseSync(':memory:');
  const storage={setAlarm(t){this.due=t},deleteAlarm(){this.due=null},getAlarm(){return this.due??null},deleteAll(){db.clear()},get:k=>structuredClone(db.get(k)),put:(k,v)=>db.set(k,structuredClone(v)),delete:k=>db.delete(k),transactionSync:fn=>{sqlite.exec('SAVEPOINT x');try{const r=fn();sqlite.exec('RELEASE x');return r}catch(e){sqlite.exec('ROLLBACK TO x');sqlite.exec('RELEASE x');throw e}},
   sql:{exec(q,...args){if(q.startsWith("CREATE")){sqlite.exec(q);return}const rows=sqlite.prepare(q).all(...args.map(x=>x===undefined?null:x));return {toArray:()=>rows}}},db};
  let tail=Promise.resolve();
  const lock=f=>{const p=tail.then(f);tail=p.catch(()=>{});return p};
  objects.set(id,new Player({storage,blockConcurrencyWhile:lock,waitUntil(p){p.catch(()=>{})}},env));
 }
 const p=objects.get(id);
 return {async fetch(url,opts){const r=await p.fetch(new Request(url,opts));if(lossy&&url.includes('internal')&&rnd()<lossy)throw Error('network');return r}};
}}};
const slot='base2',st=g=>objects.get('g:'+g)?.ctx.storage.db.get(slot);
const errors=new Map(),note=(k,x)=>{if(!errors.has(k))errors.set(k,x);};
export async function ask(g,op,v={}){
 let r;try{r=await worker.fetch(new Request('https://game/v2',{method:'POST',body:JSON.stringify({guest:g,op,...v})}),env)}catch(e){if(e.message!=='network'&&e.message!=='region')note('СБОЙ '+op+' '+e.message.slice(0,90),(e.stack||'').split('\n').slice(1,4).join(' | ')+' '+JSON.stringify(v).slice(0,200));return {ok:false,error:'throw'}}
 try{return await r.json()}catch(e){note('НЕ JSON '+op,'');return {}}
}
const N=+(process.env.N||12),STEPS=+(process.env.STEPS||4000),gs=Array.from({length:N},(_,i)=>'fuzzer'+String(i).padStart(3,'0'));
const kinds=['hq','warehouse','warehouse:1','tank','voenkomat','barracks','clan','bunker','intel','hospital','research','factory','range','hangar','airfield','pump:0','pump:1','wind:0','wind:1','kitchen:0','kitchen:1'];
const bad=[-1,0,1.5,1e9,NaN,null,'x','__proto__',{},[],undefined,Number.MAX_SAFE_INTEGER,'constructor',true];
const total=(s,id)=>(s.army[id]||0)+(s.safe.army[id]||0)+(s.wounded[id]||0)+s.marches.reduce((n,m)=>n+(m.enemy?0:m.army?.[id]||0),0);
function check(g,where){
 const s=st(g);if(!s)return;const say=(k,x='')=>note('ИНВАРИАНТ '+k,g+' после '+where+' '+x);
 const num=(o,k)=>{for(const [i,n] of Object.entries(o||{}))if(typeof n!=='number'||!Number.isFinite(n)||n<-1e-6)say(k+' '+i,n)};
 num(s.res,'ресурс');num(s.army,'армия');num(s.safe.army,'бункер');num(s.safe.res,'бункер-ресурс');num(s.wounded,'раненые');num(s.bag,'рюкзак');num({tokens:s.tokens},'жетоны');
 for(const [i,n] of Object.entries({...s.army,...s.wounded}))if(!Number.isInteger(n))say('дробный боец '+i,n);
 if(!Number.isInteger(s.tokens))say('дробные жетоны',s.tokens);
 for(const m of s.marches)if(!m.enemy){num(m.army,'поход');if(!Number.isFinite(m.end))say('время похода',JSON.stringify(m).slice(0,200));if((where==='финал')&&m.end<now-3600000)say('поход завис '+m.kind,(now-m.end)/60000+' мин '+JSON.stringify(m).slice(0,200))}
 for(const j of s.jobs)if(!Number.isFinite(j.end))say('время работы',j.op);
 if(JSON.stringify(s).length>400000)say('раздулось',JSON.stringify(s).length);
 for(const k of Object.keys(s))if(k==='__proto__')say('proto');
}
let doneOps={},okOps={};
// Бойцы не появляются из воздуха: общее число растёт только от найма и наград.
const ids=['rifle','shield','mg','night','10459','10465','10743','10446','cmdtank','cmdghost','drone1','drone2'];
const sums=new Map(),count=s=>Object.fromEntries(ids.map(id=>[id,total(s,id)+s.jobs.reduce((n,j)=>n+(j.op==='hire'&&j.id===id?j.n:0),0)]));
function grow(g,where){const s=st(g);if(!s)return;const c=count(s),o=sums.get(g);if(o&&!['open','spin','login','hire','pick','invite','xmas'].some(x=>where.includes(x)))for(const id of ids)if(c[id]>o[id])note('БОЙЦЫ ИЗ ВОЗДУХА',g+' '+where+' '+id+' '+o[id]+'→'+c[id]);sums.set(g,c)}
let par='',snow=false;
// Владелец включает и выключает зиму кнопкой прямо во время игры.
async function weather(on){snow=on;const reg=[...objects.keys()].find(k=>k.startsWith('registry:'));await objects.get(reg).fetch(new Request('https://x/world',{method:'POST',body:JSON.stringify({op:'wheel',act:'set',snow:on})}))}
async function step(g){
 const s=st(g);const others=gs.filter(x=>x!==g),t=st(pick(others));
 const army=()=>{const o={};for(const [k,n] of Object.entries(s?.army||{}))if(n>0&&rnd()<.6)o[k]=1+int(n);return o};
 const war=()=>Object.fromEntries(Object.entries(army()).filter(([k])=>!/drone|uav|stealth/.test(k)));
 const base=await (async()=>{})();
 const pts=(s?.__points)||[];
 const acts={
  state:()=>({arrival:rnd()<.3,map:rnd()<.6}),build:()=>({k:pick(kinds),x:int(10)-5+.5,z:int(10)-5+.5,r:int(4)}),queue:()=>({k:pick(kinds)}),
  hire:()=>({k:pick(['voenkomat','factory','hangar','intel']),id:pick(['rifle','shield','mg','sniper','night','10459','10465','drone1','drone2','10739','10743','10446']),n:1+int(40)}),
  march:()=>({target:pick(ptsOf(g).filter(p=>p.tier===s?.map?.me.tier).concat(ptsOf(g)[0]))?.id||'x',army:war()}),raid:()=>({base:t?.pid||'x',army:war()}),aid:()=>({base:t?.pid||'x',army:war()}),
  scout:()=>({base:rnd()<.5?t?.pid:pick(ptsOf(g))?.id||'x',army:Object.fromEntries(Object.entries(army()).filter(([k])=>/drone|uav/.test(k)))}),
  recall:()=>({uid:pick(s?.marches||[{}])?.uid??1}),boost:()=>{const m=pick(s?.marches||[]),j=pick(s?.jobs||[]);return rnd()<.5&&m?{uid:m.uid,id:pick(Object.keys(s.bag).filter(k=>k.startsWith('march:')).concat('march:60'))}:{uid:j?.uid??1,id:pick(Object.keys(s?.bag||{}).filter(k=>k.includes(':')).concat('any:60'))}},
  heal:()=>({k:'hospital',id:pick(Object.keys(s?.wounded||{}).concat('rifle')),n:1+int(20)}),healAll:()=>({}),reserve:()=>({choice:{army:Object.fromEntries(Object.entries(s?.army||{}).map(([k,n])=>[k,int(n+1)])),res:{fuel:int(3000),energy:int(3000),food:int(3000)}}}),release:()=>({}),
  open:()=>{const k=pick(Object.keys(s?.bag||{}).concat('fuel'));return {id:k,n:1+int(s?.bag?.[k]||3)}},claim:()=>({id:pick(['pump2','rifles','hq','kitchen','warehouse','clan','hq2','hq3','hq4','daily:collect','daily:recruit','daily:upgrade','daily:boost'])}),login:()=>({}),collect:()=>({}),
  spin:()=>({n:1+int(10)}),spins:()=>({n:pick([1,3,10,2,undefined])}),pick:()=>({id:pick(['cmdtank','cmdghost','cmdnuke','cmdstealth'])}),buy:()=>({id:pick(['relocate','shield:600','any:60','march:3600','steel','fuel','spin','tokens','builder']),size:int(4)}),
  shield:()=>({id:pick(['shield:600','shield:3600'])}),turret:()=>({slot:int(5)-0}),fence:()=>({count:1+int(4)}),unqueue:()=>({uid:s?.queue?.[0]?.uid??1}),study:()=>({k:'research',id:pick(['economy:food:0','troops:damage:0','troops:armor:0','vehicles:damage:0'])}),
  relocate:()=>({x:int(200),y:int(200)}),create:()=>({name:'Clan '+int(6)}),join:()=>({key:clans[int(clans.length)]||'x'}),squad:()=>({act:pick(['leave','say','chat','kick','lead','erase']),text:'<b>hi',target:t?.pid,seq:int(20)}),friend:()=>({target:t?.pid||'x',answer:pick(['ask','ask','ask','yes','yes','no','break'])}),
  help:()=>({target:t?.pid||'x',uid:t?.jobs?.[0]?.uid??1}),helpAll:()=>({}),visit:()=>({target:t?.pid||'x'}),rank:()=>({}),alliances:()=>({}),profile:()=>({name:pick(['Вася','<img>','A','Nick_'+int(9)])}),notify:()=>({enabled:rnd()<.7}),mute:()=>({id:'build',enabled:rnd()<.5}),coach:()=>({seen:int(12)}),forget:()=>({}),invite:()=>({}),xmas:()=>({}),xtree:()=>({}),window:()=>({center:{x:int(300)-50,y:int(300)-50}}),
 };
 const op=rnd()<.35?pick(['march','march','raid','aid','aid','recall','friend','state']):pick(Object.keys(acts));let v=acts[op]();
 if(rnd()<(+process.env.EVIL||.15)){const k=pick(Object.keys(v).concat(['id','n','uid','army','center','k','base','target','at','count','size','slot','choice','index','x','key','lang','body','arrival']));v={...v,[k]:pick(bad)}}
 const cold=!snow&&!st(g)?.snow,r=await ask(g,op,v);doneOps[op]=(doneOps[op]||0)+1;if(r.ok)okOps[op]=(okOps[op]||0)+1;
 // Пока зима выключена, игроку не приходит ничего зимнего и подарки закрыты.
 if(r.state&&cold&&!r.state.winter&&/"(north|xtree|xmas)"/.test(JSON.stringify(r.state)))note('ЗИМА ПРОСОЧИЛАСЬ',op);
 if(r.ok&&cold&&['xmas','xtree'].includes(op))note('ПОДАРОК БЕЗ ЗИМЫ',g);
 if(r.state?.map?.points)points.set(g,r.state.map.points);
 if(r.state?.alliances)clans=r.state.alliances.map(a=>a.id);
 if(r.state){const txt=JSON.stringify(r.state);if(/"(tg|g):[a-z0-9]{6,}/.test(txt))note('УТЕЧКА ключа',op+' '+txt.match(/.{60}"(tg|g):[a-z0-9]{6,}.{20}/)?.[0]);if(/NaN|null,"y"/.test(txt))note('NaN в ответе',op)}
 check(g,op);recent.set(g,[...(recent.get(g)||[]),op]);
}
const recent=new Map();
const points=new Map(),ptsOf=g=>points.get(g)?.length?points.get(g):[{}];let clans=[];
for(const g of gs){await ask(g,'state',{map:true});now+=300}
// Сильный старт: всё построено, чтобы дойти до сложных частей.
for(const [i,g] of gs.entries()){const x=objects.get('g:'+g).ctx.storage,s=x.db.get(slot),l=[6,12,20,25,30][i%5];s.sites.hq.l=l;let q=0;
 for(const k of kinds)if(k!=='hq'){s.sites[k]??={k,r:0,x:-4.5+(q%9),z:-4.5+Math.floor(q/9)};s.sites[k].l=Math.min(l,Math.max(1,l-1));q++}
 Object.assign(s.army,{rifle:800,shield:400,mg:100,night:50,drone1:30,drone2:10,'10459':40,'10465':10,'10743':4,'10446':20,cmdtank:2,cmdghost:1});s.tokens=9000;s.shield=0;s.newbie=false;s.wheelOn=true;s.wheelSale=true;s.bag={...s.bag,'march:60':20,'march:3600':30,'any:3600':30,relocate:2,spin:20,'shield:600':4};for(const r of ['fuel','energy','food','steel'])s.res[r]=50000;x.db.set(slot,s)}
{const reg=[...objects.keys()].find(k=>k.startsWith('registry:'));await objects.get(reg).fetch(new Request('https://x/world',{method:'POST',body:JSON.stringify({op:'wheel',act:'set',on:true,sale:true})}))}
for(let i=0;i<STEPS;i++){
 lossy=+(process.env.LOSSY||0);
 if(i%700===350)await weather(!snow);
 now+=pick([50,200,300,1000,5000,60000,600000,rnd()<.1?7200000:3000]);
 if(rnd()<.25){const g=pick(gs);await Promise.all([step(g),step(g),step(pick(gs))])}else await step(pick(gs));
 for(const g of gs){if(recent.has(g)||rnd()<.02){grow(g,(recent.get(g)||['простой']).join('+'));recent.delete(g)}}
 if(i%25===0)for(const [id,o] of objects)if(o.ctx.storage.due&&o.ctx.storage.due<=now&&id.startsWith('g:')){o.ctx.storage.due=null;try{await o.alarm()}catch(e){if(!/network|region/.test(e.message))note('БУДИЛЬНИК '+e.message,e.stack.split('\n')[1])}check(id.slice(2),'alarm')}
}
lossy=0;now+=86400000*3;for(const g of gs){for(let k=0;k<4;k++){now+=1100;await ask(g,'state',{map:true})}check(g,'финал')}
console.log('seed',process.env.SEED||1,'успешно:',JSON.stringify(okOps));
const never=Object.keys(doneOps).filter(k=>!okOps[k]);console.log('ни разу не прошло:',never.join(' ')||'—');
for(const [k,x] of errors)console.log('✗',k,'→',x);console.log('ошибок видов:',errors.size);
