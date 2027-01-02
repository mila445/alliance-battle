import {alignRing,ringAction} from './ring.mjs';
import {playKey,above} from './limited.mjs';
import {statueLend,statueSeen,statueAct,statueTidy,statueView,statueGuest} from './statues.mjs';
import {translate} from '../js/i18n.js';
import {regional} from './region-store.mjs';
import {snapshot,savePage} from './snapshot.mjs';
// /api — клиент предыдущего выпуска. /v2 — новый протокол базы.
import { Player as Legacy } from './legacy.js';
import {depotTake,vip,inviteClaim,spend,wheelReady,wheelWelcome, CONFIG as C, migrate, settle, view, help, assisted, basePower, resistance, projectTrip, raidStart, defend, raidEnd, aidStart, aidEnd } from '../domain/engine.mjs';
import {welcome,sweep,SWEEP} from './gate.mjs';
import {invoice,payment,refund,prices,webhook,telegram,deliver,remind,nextAlert,hook} from './telegram.mjs';
import { registry } from './world.mjs';
import {drop,repay} from './boxes.mjs';
// Each client receives research levels, effect and HQ requirements from the engine.
const slot=C.LAUNCH?'live1':C.SHOWCASE?'show2':'base2';
const reply=(v,status=200)=>Response.json(v,{status,headers:CORS});
const fail=(error,status=400)=>reply({ok:false,error},status);
const call=(env,id,path,data)=>{
 const ask=env.PLAYER.get(env.PLAYER.idFromName(id)).fetch('https://internal/'+path,{method:'POST',body:JSON.stringify(data)});
 if(!/^(tg|g):/.test(id))return ask;
 // Два игрока могут одновременно обратиться друг к другу, и каждый заперт до ответа другого. Не ждём вечно:
 // это обычный сбой связи, все такие запросы повторяются без двойной выдачи.
 let timer;ask.catch(()=>{});
 return Promise.race([ask,new Promise((_,no)=>{timer=setTimeout(()=>no(Error('network')),C.peerMs)})]).finally(()=>clearTimeout(timer));
};
const world=async(env,data)=>(await call(env,'registry:'+slot,'world',data)).json();

// A separate object identity, never the Durable Object of an individual player.
function localReport(r,lang){
 const tr=key=>translate(key,lang);
 const [label,...suffix]=(r.title||'').split(' · ');
 const key=r.scout?'Разведка':label;
 const resource=k=>tr(({steel:'Сталь',tokens:'Жетоны',fuel:'Топливо',food:'Еда',energy:'Энергия'})[k]||k);
 const goods=items=>Object.entries(items).map(([k,n])=>resource(k)+' '+n).join(' · ')||'—';
 let text=r.text||'';
 if(r.scout){
  if(r.lost!=null)text=tr('Разведка не удалась · потеряно')+' '+r.lost;
  else if(r.resources)text=tr('Ресурсы')+': '+r.resources.join(' / ')+(r.total!=null?' · '+tr('Армия')+': '+r.total:'');
  else text=localScout(text,tr);
 }else if(r.title==='Раненые потеряны')text=tr(text);
 else if(r.goods)text=goods(r.goods);
 else if(r.delivered!=null)text=resource(r.type)+' · '+r.delivered;
 else if(key==='База под щитом')text=tr('Отряд вернулся без боя');
 else if(r.defense||r.loot||key==='Добыча доставлена'){
  text=text.replace(/^(Оборона прорвана|Атака отбита)/,tr)
    .replace(/(спасено|добыча|потеряно)/g,tr).replace(/(fuel|energy|food|steel|tokens)(?= )/g,resource);
 }
 if(key==='Отряд вернулся'&&r.foe!==undefined)text=tr(r.text==='ally'?'На точке уже стоит союзник, драться не стали.':'Точка опустела, пока отряд ехал.');
 if(r.note)text+=' · '+tr(r.note);
 const title=tr(key)+(r.base?' · '+r.base:suffix.length?' · '+suffix.join(' · '):'');
 return {...r,key,title,text};
}
function localScout(text,tr){
 return text.replace('Разведка не удалась · потеряно',tr('Разведка не удалась · потеряно')).replace('Ресурсы:',tr('Ресурсы')+':').replace('Армия:',tr('Армия')+':');
}
const regionCall=async(env,data)=>{
 const r=await call(env,'region:'+slot,'region',data);
 if(!r.ok)throw Error('region');
 return r.json();
};
async function settlePlayer(env,s,now){
 if(s.map?.shared&&s.marches.some(m=>m.to&&['attack','camp'].includes(m.kind))){
  const {events}=await regionCall(env,{op:'outcomes',pid:s.pid,ack:s.siteAck||0});
  s.siteEvents=events.filter(e=>e.end<=now);
  if(s.siteEvents.length)s.siteAck=s.siteEvents.at(-1).seq;
  rivals(env,s,now);
 }
 settle(s,now);
}
// Бой с игроком у точки: своё сообщение кладём сразу, а хозяину точки, который мог спать, шлём известие.
// Ответа не ждём, чтобы двое, напавшие друг на друга, не ждали друг друга вечно.
function rivals(env,s,now){
 for(const e of s.siteEvents){
  if(!e.opponent||e.guard||e.quiet||e.held)continue;
  const place=s.marches.find(m=>m.uid===e.uid)?.type;
  if(s.notify)s.notices=[...(s.notices||[]).slice(-15),{kind:e.win?'beat':'beaten',who:e.opponent,place,t:now}];
  if(e.rival)regionCall(env,{op:'door',pid:s.pid,target:e.rival}).then(({door})=>door&&call(env,door,'note',{kind:e.win?'beaten':'beat',who:state0Name(s),place,key:e.site+':'+e.end,map:true})).catch(()=>{});
 }
}
const activeSites=s=>s.map.points.filter(p=>s.marches.some(m=>m.to===p.id&&m.kind!=='return'&&!m.enemy));
// Соседям резервный склад до открытия не показываем.
const veil=k=>k==='warehouse:1'&&!C.depot.open?'warehouse':k;
function compact(s){
 if(s.map?.shared)s.map={shared:true,me:s.map.me,points:activeSites(s),bases:[],pending:[]};
 return s;
}
async function refreshRegion(env,s,body,door,flagPhoto){
 const map=await regionCall(env,{pid:s.pid,l:s.sites.hq.l,name:s.name||'AB-'+s.pid.slice(0,5),
  might:basePower(s),shield:s.shield||0,center:body.center,scout:body.op==='scout'?body.base:null,door,
  info:{flagPhoto,vip:vip(s),clan:s.clan?.id||null,pals:(s.social?.friends||[]).map(f=>f.pid),graceUntil:s.graceUntil||0,dryUntil:s.dryUntil||0,defense:resistance(s),army:s.army,res:s.res,sites:{intel:{k:'intel',l:s.sites.intel?.l||1}}}});
 for(const p of activeSites(s)){
  const i=map.points.findIndex(q=>q.id===p.id);
  // Отряд ещё едет: точка живёт своей жизнью, показываем её как есть.
  if(i>=0&&s.marches.some(m=>m.to===p.id&&m.kind==='attack'&&m.challenge))continue;
  if(i<0)map.points.push(p);else map.points[i]={...p,occupant:map.points[i].occupant,busy:true};
 }
 // Входящие атаки других игроков — вражеские марши для тревоги и запрета щита.
 s.marches=s.marches.filter(m=>!m.raidIn).concat((map.incoming||[]).map(r=>({enemy:true,raidIn:true,uid:'in:'+r.attacker+':'+r.uid,start:r.data.start||r.arrival-60000,end:r.arrival,name:r.name,photo:r.data.photo,from:r.data.from,hidden:!!r.data.hidden,army:r.data.army||{}})));
 delete map.incoming;
 s.map=map;
}
// Save the proposed debit before reserving a site. A lost RPC response replays
// the same ticket, never a second charge or another player's reservation.
async function resolvePending(env,db,record){
 const {request,proposed}=record.pendingWorld;
 const result=await regionCall(env,request);
 if(!result.ok&&!result.error)throw Error('region');
 delete record.pendingWorld;
 const committed=result.ok?proposed:record;
 if(result.moved)committed.moved=result.moved;
 await db.put(slot,committed);
 return {committed,result};
}
// Журнал трат: что игрок сделал и сколько это стоило. Нужен, когда говорят «пропало». Добычу и доход показывают отчёты.
const wealth=s=>({fuel:s.res.fuel,energy:s.res.energy,food:s.res.food,steel:s.res.steel||0,tokens:s.tokens});
function journal(s,was,body,now){
 const d=Object.entries(wealth(s)).map(([k,n])=>[k,Math.round(n-was[k])]).filter(([,n])=>n);
 if(!d.length||['state','window'].includes(body.op))return;
 s.purse=[...(s.purse||[]).slice(-59),{t:now,op:body.op,id:String(body.id??body.k??'').slice(0,24)||undefined,n:Number.isFinite(+body.n)&&body.n!=null?+body.n:undefined,d:Object.fromEntries(d),left:s.tokens}];
}
// Докуда дошёл в обучении: 0 ничего, 1 строит второй насос, дальше по числу забранных наград.
function tutorStage(s){
  const steps=['pump2','rifles','hq','kitchen','warehouse'],done=steps.findIndex(k=>!s.claims?.[k]),n=done<0?steps.length:done;
  if(n)return n+1;
  return Object.keys(s.sites).filter(k=>k.startsWith('pump')&&s.sites[k].l).length>1||s.jobs.some(j=>j.op==='build'&&j.k.startsWith('pump'))?1:0;
}
export class Player extends Legacy {
  hits=[];
  async fetch(req){
    const path=new URL(req.url).pathname;
    if(path==='/region')return reply(regional(this.ctx.storage,await req.json(),Date.now()));
    if(path==='/snapshot')return this.ctx.blockConcurrencyWhile(async()=>Response.json(await snapshot(this.ctx.storage)));
    if(path==='/payment'){
      const {id,check,p,refund:charge}=await req.json();
      return this.ctx.blockConcurrencyWhile(async()=>{
        let s=await this.ctx.storage.get(slot);
        if(s?.pendingWorld)s=(await resolvePending(this.env,this.ctx.storage,s)).committed;
        if(charge){
          // Аккаунт удалён или начат заново: чек ищем в сохранённых платежах.
          const ledger=await this.ctx.storage.get('ledger'),old=!s?.receipts[charge]&&ledger;
          const result=await refund(old?{tokens:0,receipts:ledger.receipts}:s,id,charge,this.env,Date.now());
          if(result.ok)await this.ctx.storage.put(old?'ledger':slot,old?ledger:s);
          return reply(result);
        }
        if(!payment(s,id,p,check,Date.now()))return fail('payment');
        await this.ctx.storage.put(slot,s);
        const paid=check?null:s.receipts[p.telegram_payment_charge_id];
        return reply({ok:true,amount:paid?.amount,before:paid?.before});
      });
    }
    if(path==='/erase'){const {id}=await req.json();return this.ctx.blockConcurrencyWhile(()=>this.erase(id))}
    // Перенос базы на новый аккаунт Telegram (/move владельца). Оба шага можно повторить: второй раз ничего не задвоится.
    if(path==='/release'){const {to}=await req.json();return this.ctx.blockConcurrencyWhile(()=>this.release(to))}
    if(path==='/adopt'){const data=await req.json();return this.ctx.blockConcurrencyWhile(()=>this.adopt(data))}
    if(path==='/publish'){
      const news=await req.json(),store=this.ctx.storage;
      registry(store,{op:'recipients',cursor:''},Date.now());
      const prior=await store.get('bulletin');
      if(!prior||prior.seq<news.seq&&!(news.key&&prior.key===news.key)){
        await store.put('bulletin',{...news,cursor:''});
        if(this.env.SEND_NOTICES==='true')await store.setAlarm(Date.now()+1000);
      }
      return reply({ok:true});
    }
    // Запуск: языки и группы бота переезжают из тестового реестра в боевой один раз. Базы игроков не переносятся.
    if(path==='/handover'){
      const db=this.ctx.storage;registry(db,{op:'boxes',act:'next'},Date.now());
      const rows=q=>db.sql.exec(q).toArray();
      const out={langs:rows('SELECT * FROM langs'),rooms:rows('SELECT * FROM rooms'),boxes:rows('SELECT chat,lang,owner,free FROM boxes'),settings:rows("SELECT * FROM settings WHERE key='bugs'")};
      return reply(out);
    }
    if(path==='/handover/done'){this.ctx.storage.sql.exec('DELETE FROM boxes');return reply({ok:true})}
    if(path==='/world'){
      const data=await req.json();
      if(C.LAUNCH&&!this.moved)await this.ctx.blockConcurrencyWhile(()=>this.takeOver());
      const result=registry(this.ctx.storage,data,Date.now());
      // Новая группа с подарками: первый ящик падает через несколько секунд. Временное сообщение: убрать через минуту.
      if(data.op==='boxes'&&['on','owe'].includes(data.act)||data.op==='sweep'&&data.act==='add'){
        const db=this.ctx.storage,at=await db.getAlarm(),soon=Date.now()+(data.op==='sweep'?SWEEP:data.act==='owe'?20000:5000);
        await db.put('boxes',true);if(at==null||at>soon)await db.setAlarm(soon);
      }
      if(data.op==='sync'){
        const bulletin=await this.ctx.storage.get('bulletin');
        if(bulletin?.text)result.news=bulletin.text;
      }
      return reply(result);
    }
    // Предел частоты только для самого игрока. Внутренние вызовы (подмога, бой, подарок) терять нельзя.
    if(path==='/'||path==='/base'){
      const now=Date.now();
      this.hits=this.hits.filter(t=>t>now-1000);
      if(this.hits.length>=C.rps)return fail('rate',429);
      this.hits.push(now);
    }
    if(path==='/')return super.fetch(req);
    if(path==='/warn'){
      const {from,uid,end}=await req.json();
      return this.ctx.blockConcurrencyWhile(async()=>{
        const db=this.ctx.storage,s=await db.get(slot),now=Date.now();
        if(!s||s.pendingWorld||!s.notify||!s.recipient||end<=now)return reply({ok:true});
        const key=from+':'+uid;
        if(s.lastWarning!==key&&!s.raided?.[key]){
          s.lastWarning=key;
          s.notices=[...s.notices.slice(-15),{kind:'incoming',key,t:now,end}];
          await db.put(slot,s);
          await this.schedule(s,view(s),now);
        }
        return reply({ok:true});
      });
    }
    if(path==='/raid'){
      const raid=await req.json();
      return this.ctx.blockConcurrencyWhile(async()=>{
        const db=this.ctx.storage;let s=await db.get(slot);
        if(s?.pendingWorld)s=(await resolvePending(this.env,db,s)).committed;
        if(!s)return fail('unavailable');
        const now=Date.now();await settlePlayer(this.env,s,now);
        const key=raid.from+':'+raid.uid,repeat=s.raided?.[key];
        const result=defend(s,raid,now);
        if(s.notify&&!repeat){
          s.notices=[...s.notices.filter(n=>n.key!==key).slice(-15),{kind:result.shielded?'protected':result.win?'lost':'repelled',t:now}];
        }
        await db.put(slot,compact(s));
        if(result.win)await regionCall(this.env,{op:'grace',pid:s.pid,until:s.graceUntil||0,dry:s.dryUntil||0});
        if(s.notify&&!repeat)await this.schedule(s,view(s),now);
        return reply({ok:true,result});
      });
    }
    const data=await req.json();
    if(path==='/note')return this.ctx.blockConcurrencyWhile(async()=>{
      // Событие от другого игрока: при следующем запросе сверить карту и списки, при желании — сообщение в Telegram.
      const s=await this.ctx.storage.get(slot),now=Date.now();
      if(!s||s.pendingWorld)return reply({ok:true});
      s.listAt=0;if(data.map)s.mapAt=0;
      if(data.key){if(s.noted?.includes(data.key))return reply({ok:true});s.noted=[...(s.noted||[]).slice(-9),data.key]}
      if(data.kind&&s.notify)s.notices=[...s.notices.slice(-15),{kind:data.kind,...(data.who?{who:data.who,place:data.place}:{}),t:now}];
      await this.ctx.storage.put(slot,s);
      if(data.kind&&s.notify)await this.schedule(s,view(s),now);
      return reply({ok:true});
    });
    if(path==='/peek'){
      const s=await this.ctx.storage.get(slot);
      if(!s)return fail('unavailable');
      const v=view(s);
      return reply({ok:true,base:{...(statueGuest(s)?.length?{statues:statueGuest(s)}:{}),pid:s.pid,name:state0Name(s),sites:Object.fromEntries(Object.entries(s.sites).filter(([k])=>veil(k)===k)),radius:v.radius,turrets:v.turrets,fence:v.fence,might:v.might,jobs:s.jobs.filter(j=>j.type==='build').map(({uid,k,op,type,start,end,helpers})=>({uid,k:veil(k),op,type,start,end,helps:helpers?.length||0,helped:!!helpers?.includes(data.pid)}))}});
    }
    // Кошелёк игрока для карточки владельца.
    if(path==='/wallet'){
      const s=await this.ctx.storage.get(slot);if(!s)return fail('unavailable');
      return reply({ok:true,tokens:s.demo?Math.max(s.tokens,C.demoTokens):s.tokens,spins:s.bag?.spin||0,bought:Object.values(s.receipts||{}).sort((a,b)=>b.t-a.t).slice(0,5).map(({t,stars,amount,before,refunded})=>({t,stars,amount,before,refunded}))});
    }
    // Войска игрока для карточки владельца: где отряды, что говорят отчёты, не потерял ли кого мир. Ничего не меняет.
    if(path==='/troops'){
      const s=await this.ctx.storage.get(slot);if(!s)return fail('unavailable');
      const world=await regionCall(this.env,{op:'trips',pid:s.pid}).catch(()=>null);
      return reply({ok:true,now:Date.now(),hq:s.sites.hq.l,pending:!!s.pendingWorld,army:s.army,safe:s.safe?.army||{},wounded:s.wounded||{},have:wealth(s),hidden:s.safe?.res||{},bag:s.bag||{},spent:s.spent||0,mapTokens:s.mapTokens?.amount||0,purse:(s.purse||[]).slice(-60),
        marches:s.marches.filter(m=>!m.enemy).map(({uid,kind,type,army,start,end,loot,recalled,why})=>({uid,kind,type,army,start,end,loot,recalled,why})),
        reports:s.reports.slice(-12).map(({t,title,text,losses,saved,delivered,held,defense,foe,note})=>({t,title,text,note,losses,saved,delivered,held,defense,foe:foe?.name})),world});
    }
    if(path==='/gift')return this.ctx.blockConcurrencyWhile(async()=>{
      let s=await this.ctx.storage.get(slot);if(!s)return fail('unavailable');
      // Незаконченный поход хранит старую копию рюкзака: сначала завершаем его, иначе подарок затрётся.
      if(s.pendingWorld)s=(await resolvePending(this.env,this.ctx.storage,s)).committed;
      // Владелец забирает прокруты: не больше, чем есть. Повтор того же нажатия ничего не меняет.
      if(data.take){
        if(s.boxedAll?.includes(data.once))return reply({ok:true,taken:0,left:s.bag.spin||0});
        const taken=Math.min(s.bag.spin||0,data.take);s.bag.spin=(s.bag.spin||0)-taken;s.boxedAll=[...(s.boxedAll||[]).slice(-19),data.once];
        await this.ctx.storage.put(slot,s);return reply({ok:true,taken,left:s.bag.spin});
      }
      // Ящик из чата выдаётся один раз, даже если Telegram повторит нажатие.
      if(data.once&&(s.boxed===data.once||s.boxedAll?.includes(data.once)))return reply({ok:true,tokens:s.tokens,again:true});
      const unit=data.unit&&Object.values(C.sources).flat().some(u=>u.id===data.key);if(data.unit&&!unit)return fail('unavailable');
      if(data.once){s.boxedAll=[...(s.boxedAll||[]).slice(-19),data.once];if(!data.quiet)s.present={key:data.key,n:data.n,t:Date.now(),...(unit?{unit}:{}),...(data.from==='owner'?{from:'owner'}:{}),...(data.note?{note:String(data.note).slice(0,200)}:{})}}
      if(unit)s.army[data.key]=(s.army[data.key]||0)+data.n;else if(data.key==='tokens')s.tokens+=data.n;else s.bag[data.key]=(s.bag[data.key]||0)+data.n;
      await this.ctx.storage.put(slot,s);return reply({ok:true,tokens:s.tokens});
    });
    if(path==='/rename')return this.ctx.blockConcurrencyWhile(async()=>{
      let s=await this.ctx.storage.get(slot);if(!s)return fail('unavailable');
      if(s.pendingWorld)s=(await resolvePending(this.env,this.ctx.storage,s)).committed;
      s.name=data.name;s.tgName=null;s.listAt=0;s.mapAt=0;await this.ctx.storage.put(slot,s);return reply({ok:true});
    });
    if(path==='/aid')return this.ctx.blockConcurrencyWhile(async()=>{
      // Чужой отряд просится на базу. Повтор того же запроса не создаёт второй отряд.
      let s=await this.ctx.storage.get(slot);const now=Date.now();
      // Базы больше нет: отряду незачем там оставаться.
      if(!s)return data.op==='leave'?reply({ok:true,army:null}):fail('unavailable');
      if(s.pendingWorld)s=(await resolvePending(this.env,this.ctx.storage,s)).committed;
      s.aid=(s.aid||[]).filter(g=>!(g.end<now-7*86400000));
      const old=s.aid.find(g=>g.from===data.from&&g.uid===data.uid);
      if(data.op==='join'){
        if(!old){
          if(s.aid.length>=C.social.aidMax)return reply({ok:false,error:'full'});
          s.aid.push({from:data.from,uid:data.uid,name:data.name,army:data.army,tech:data.tech,end:data.end});
          await this.ctx.storage.put(slot,s);
        }
        return reply({ok:true});
      }
      // Ответ мог потеряться: помним, кто с чем ушёл, чтобы повтор не вернул погибших.
      const gone=s.aidGone?.find(g=>g.from===data.from&&g.uid===data.uid);
      if(old&&data.op==='leave'){s.aid=s.aid.filter(g=>g!==old);s.aidGone=[...(s.aidGone||[]).slice(-19),{from:old.from,uid:old.uid,army:old.army}];await this.ctx.storage.put(slot,s)}
      return reply({ok:true,army:(old||gone)?.army||null});
    });
    const raids=path==='/base'?await this.resolveRaids():{};
    if(path==='/base'&&data.body.op==='help'){
      const s=await this.ctx.storage.get(slot);
      const {body,id}=data;
      if(!s?.clan||body.target===s.pid)return fail('locked');
      const target=await world(this.env,{op:'help',target:body.target,clan:s.clan.id});
      if(!target.id||target.id===id)return fail('unavailable');
      const done=await call(this.env,target.id,'assist',{ally:s.pid,clan:s.clan.id,uid:body.uid});
      if(!done.ok)return fail('unavailable');
      data.given=[(await done.json()).ms];
    }
    // Помочь всем: до 10 строек союзников за раз.
    if(path==='/base'&&data.body.op==='helpAll'){
      const s=await this.ctx.storage.get(slot);
      if(!s?.clan)return fail('locked');
      const {list}=await world(this.env,{op:'mates',clan:s.clan.id,pid:s.pid});
      const tasks=(list||[]).flatMap(u=>u.builds.map(j=>[u.account,j.uid])).slice(0,10);
      const done=await Promise.all(tasks.map(([account,uid])=>call(this.env,account,'assist',{ally:s.pid,clan:s.clan.id,uid}).then(async r=>r.ok?(await r.json()).ms:0,()=>0)));
      data.given=done.filter(Boolean);
      if(!data.given.length)return fail('unavailable');
    }
    // Чужая база для просмотра: только соклановцы и друзья.
    if(path==='/base'&&data.body.op==='visit'){
      const s=await this.ctx.storage.get(slot),target=data.body.target;
      if(!s||typeof target!=='string')return fail('invalid');
      const {relation}=await world(this.env,{op:'relation',pid:s.pid,target});
      if(!relation)return fail('locked');
      const {door}=await regionCall(this.env,{op:'door',pid:s.pid,target});
      if(!door)return fail('unavailable');
      const seen=await (await call(this.env,door,'peek',{pid:s.pid})).json();
      return seen.ok?reply({ok:true,visit:{...seen.base,relation},now:Date.now()}):fail('unavailable');
    }
    return this.ctx.blockConcurrencyWhile(()=>this.base(data,path,raids));
  }

  // Бой у чужой базы считает её хозяин; вызываем его вне своего замка, чтобы встречные атаки не зависли.
  async resolveRaids(){
    const s=await this.ctx.storage.get(slot),now=Date.now();
    const results={};
    for(const m of s?.marches||[]){
      if(['aid','guard'].includes(m.kind)&&m.end<=now){
        try{
          const {door}=await regionCall(this.env,{op:'door',pid:s.pid,target:m.target});
          if(m.kind==='aid'){
            // Пока отряд шёл, дружба могла закончиться.
            const {relation}=await world(this.env,{op:'relation',pid:s.pid,target:m.target});
            const end=now+C.social.aidHours*3600000;
            const r=door&&relation?await (await call(this.env,door,'aid',{op:'join',from:s.pid,uid:m.uid,name:state0Name(s),army:m.army,tech:m.tech,end})).json():{ok:false};
            results[m.uid]=r.ok?{aid:'stay',end}:{aid:'back',army:null};
          }else results[m.uid]={aid:'back',army:await this.fetchAid(s,m,door)};
        }catch{/* повторим при следующем запросе */}
        continue;
      }
      if(m.kind!=='raid'||results[m.uid])continue;
      if(m.end>now){
        if(!m.warned&&m.end-now<=600000&&this.env.SEND_NOTICES==='true'&&this.env.BOT_TOKEN){
          try{
            const {door}=await regionCall(this.env,{op:'door',pid:s.pid,target:m.target});
            if(door)await call(this.env,door,'warn',{from:s.pid,uid:m.uid,end:m.end});
          }catch{/* warning delivery must never prevent battle resolution */}
          results[m.uid]={warningOnly:true};
        }
        continue;
      }
      try{
        const info=await regionCall(this.env,{op:'door',pid:s.pid,target:m.target});
        if(!info.door){results[m.uid]={shielded:true};continue}
        // Подружились, пока отряд был в пути: боя нет.
        const {relation}=await world(this.env,{op:'relation',pid:s.pid,target:m.target});
        if(relation){results[m.uid]={shielded:true,friend:true};continue}
        const r=await call(this.env,info.door,'raid',{from:s.pid,uid:m.uid,army:m.army,tech:m.tech,might:m.might,photo:m.own,name:s.name||'AB-'+s.pid.slice(0,5)});
        const d=await r.json();if(d.ok)results[m.uid]=d.result;
      }catch{/* defender unavailable: retry on the next request */}
    }
    return results;
  }
  // Удаление аккаунта по просьбе игрока. Остаются только записи об оплате: они нужны для возвратов и налогов, до трёх лет.
  async erase(id){
    const db=this.ctx.storage;let s=await db.get(slot);
    if(s?.pendingWorld)s=(await resolvePending(this.env,db,s)).committed;
    if(!s)return reply({ok:true});
    if(s.pid){
      // Своя подмога у друзей уходит вместе с базой.
      for(const m of s.marches||[])if(m.kind==='guard')try{const {door}=await regionCall(this.env,{op:'door',pid:s.pid,target:m.target});await this.fetchAid(s,m,door)}catch{}
      await regionCall(this.env,{op:'erase',pid:s.pid});
      await world(this.env,{op:'erase',pid:s.pid,id});
    }
    const old=await db.get('ledger'),receipts={...old?.receipts,...s.receipts};
    await db.deleteAlarm();await db.deleteAll();
    if(Object.keys(receipts).length){
      const until=Math.max(...Object.values(receipts).map(r=>r.t))+3*365*86400000;
      await db.put('ledger',{receipts,doubled:!!(s.doubled||old?.doubled),until});await db.setAlarm(until);
    }
    return reply({ok:true,erased:true});
  }
  async release(to){
    const db=this.ctx.storage;let s=await db.get(slot);const gone=await db.get('movedTo');
    // Повтор после сбоя: отдаём ту же базу, даже если со старого аккаунта уже успели зайти и завели новую.
    if(gone?.to===to&&s?.pid!==gone.state.pid)return reply({ok:true,state:gone.state});
    if(!s)return fail('unavailable');
    if(s.pendingWorld)s=(await resolvePending(this.env,db,s)).committed;
    if(!s.pid)return fail('unavailable');
    const old=await db.get('ledger'),receipts={...old?.receipts,...s.receipts};
    // Копия остаётся здесь: если что-то пойдёт не так, базу есть откуда вернуть. Чеки нужны для возврата звёзд старому аккаунту.
    await db.put('movedTo',{to,at:Date.now(),state:s});
    if(Object.keys(receipts).length)await db.put('ledger',{receipts,doubled:!!(s.doubled||old?.doubled),until:Math.max(...Object.values(receipts).map(r=>r.t))+3*365*86400000});
    await db.delete(slot);await db.deleteAlarm();
    return reply({ok:true,state:s});
  }
  async adopt({id,state}){
    const db=this.ctx.storage,mine=await db.get(slot),now=Date.now();
    if(mine?.pid!==state.pid){
      if(mine){const r=await this.erase(id);if(!r.ok)return r}
      const s={...state,recipient:id.slice(3),mapAt:0,listAt:0,mapKey:null};
      await db.put(slot,s);await this.schedule(s,view(s),now);
    }
    await regionCall(this.env,{op:'rekey',pid:state.pid,door:id});
    return reply({ok:true});
  }
  async fetchAid(s,m,door){
    if(!door)return null;
    const r=await (await call(this.env,door,'aid',{op:'leave',from:s.pid,uid:m.uid})).json();
    // Друг не ответил — не значит, что отряд цел: повторим позже.
    if(!r.ok)throw Error('aid');
    return r.army;
  }
  async applyRaids(s,now,results){
    let changed=false;
    // Итоги боёв у баз, посчитанные защитниками до захода в замок.
    for(const [uid,result] of Object.entries(results||{})){
      const m=s.marches.find(m=>m.kind==='raid'&&m.uid===+uid);
      const trip=result.aid&&s.marches.find(m=>['aid','guard'].includes(m.kind)&&m.uid===+uid);
      if(result.aid){
        if(trip){changed=true;if(result.aid==='stay')Object.assign(trip,{kind:'guard',start:now,end:result.end});else aidEnd(s,trip,result.army,now)}
        continue;
      }
      if(result.warningOnly){if(m){m.warned=true;changed=true}continue}
      if(m){changed=true;raidEnd(s,m,result,m.end);try{await regionCall(this.env,{op:'raidDone',pid:s.pid,uid:+uid})}catch{}}
    }
    if(changed)settle(s,now);
    return changed;
  }
  async schedule(s,state,now){
    const notices=this.env.BOT_TOKEN&&s.recipient&&this.env.SEND_NOTICES==='true'&&s.notify;
    let t=(notices&&nextAlert(s,state,now))||Infinity;
    for(const m of s.marches)if(['raid','aid','guard'].includes(m.kind)||m.kind==='attack'&&m.challenge)
      t=Math.min(t,m.end<=now?now+C.raid.retryMs:m.end);
    if(this.env.BOT_TOKEN&&this.env.SEND_NOTICES==='true')for(const m of s.marches){
      if(m.kind==='raid'&&!m.warned&&m.end>now+16000)t=Math.min(t,Math.max(now+1000,m.end-600000));
    }
    // Будильник переставляем, только если время изменилось: каждая запись считается в суточный предел.
    const db=this.ctx.storage,set=db.getAlarm?await db.getAlarm():undefined;
    if(Number.isFinite(t)){if(set!==t)await db.setAlarm(t)}
    else if(set!==null)await db.deleteAlarm();
  }
  async takeOver(){
    const db=this.ctx.storage;
    if(this.moved||await db.get('handover')){this.moved=true;return}
    try{
      const old=await (await call(this.env,'registry:show2','handover',{})).json();
      registry(db,{op:'boxes',act:'next'},Date.now());
      db.transactionSync(()=>{
        for(const x of old.langs)db.sql.exec('INSERT OR IGNORE INTO langs VALUES(?,?)',x.account,x.lang);
        for(const x of old.rooms)db.sql.exec('INSERT OR IGNORE INTO rooms VALUES(?,?,?,?)',x.chat,x.title,x.name,x.at);
        for(const x of old.settings)db.sql.exec('INSERT OR IGNORE INTO settings VALUES(?,?)',x.key,x.value);
        for(const x of old.boxes)db.sql.exec('INSERT OR IGNORE INTO boxes(chat,lang,next,owner,free) VALUES(?,?,?,?,?)',x.chat,x.lang,Date.now()+3600000,x.owner,x.free);
      });
      // Иначе старый реестр продолжит кидать ящики в те же группы.
      await call(this.env,'registry:show2','handover/done',{});
      if(old.boxes.length){await db.put('boxes',true);await db.setAlarm(Date.now()+3600000)}
      await db.put('handover',Date.now());this.moved=true;
    }catch(e){console.log('handover',e.message)}
  }
  // Сбой связи не должен навсегда остановить подарки, бои и сообщения: пробуем снова через минуту.
  async alarm(){
    try{await this.ring()}catch(e){
      console.log('alarm',e.message);
      const db=this.ctx.storage,at=await db.getAlarm(),soon=Date.now()+60000;
      if(at==null||at>soon)await db.setAlarm(soon);
    }
  }
  async ring(){
    const db=this.ctx.storage,env=this.env,now=Date.now();
    if(C.MAINTENANCE){await db.setAlarm(now+300000);return}
    const news=await db.get('bulletin');
    if(news&&!news.done&&env.BOT_TOKEN&&env.SEND_NOTICES==='true'){
      const users=registry(db,{op:'recipients',cursor:news.cursor},now);
      const post=u=>news.texts?telegram(env,news.photo?'sendPhoto':'sendMessage',{chat_id:u.account.slice(3),...(news.photo?{photo:news.photo,caption:news.texts[u.lang]||news.texts.uk}:{text:news.texts[u.lang]||news.texts.uk,...(news.cover?{link_preview_options:above(news.cover)}:{})}),reply_markup:{inline_keyboard:[playKey(news.texts[u.lang]?u.lang:'uk')]}}):telegram(env,news.photo?'sendPhoto':'sendMessage',{chat_id:u.account.slice(3),...(news.photo?{photo:news.photo,caption:news.text}:{text:news.text})});
      let got=news.got||0;
      const late=(await Promise.all(users.map(u=>post(u).then(()=>{got++;return null},e=>/Too Many|retry after/i.test(e.message)?u:null)))).filter(Boolean);
      // Telegram попросил сбавить темп: ждём и шлём этим ещё раз. Остальные закрыли бота.
      if(late.length){await new Promise(ok=>setTimeout(ok,3000));for(const u of late)await post(u).then(()=>got++,()=>{})}
      news.got=got;
      if(users.length===20&&(await db.get('bulletin'))?.seq===news.seq){
        news.cursor=users.at(-1).account;await db.put('bulletin',news);
        // Подарки в чатах и уборка сообщений рассылку не ждут.
        if(await db.get('boxes'))await this.chores(db,env,now);
        await db.setAlarm(Date.now()+1100);return;
      }
      // Разослано всем: следующий будильник не должен повторить последних получателей.
      const fresh=await db.get('bulletin');
      if(fresh?.seq!==news.seq){await db.setAlarm(Date.now()+1000);return}
      await db.put('bulletin',{...news,done:true});
      if(env.ADMIN_TELEGRAM_ID)await telegram(env,'sendMessage',{chat_id:env.ADMIN_TELEGRAM_ID,text:'Рассылка закончена. Дошло игрокам: '+got+'.'}).catch(()=>{});
      if(!await db.get('boxes'))return;
    }
    if(await db.get('boxes')){
      if(!env.BOT_TOKEN)return;
      const times=await this.chores(db,env,now);
      if(times.length)await db.setAlarm(Math.max(Math.min(...times),Date.now()+2000));
      return;
    }
    await this.awake(db,env,now);
  }
  async chores(db,env,now){
      const ask=d=>registry(db,d,Date.now());
      try{await sweep(env,d=>ask({op:'sweep',...d}))}catch(e){console.log('sweep',e.message)}
      const box=d=>ask({op:'boxes',...d});
      try{await repay(box,async(id,path,data)=>(await call(env,id,path,data)).json())}catch(e){console.log('repay',e.message)}
      await drop(env,box,now);
      return ['boxes','sweep'].map(op=>ask({op,act:'next'}).at).filter(at=>at!=null);
  }
  async awake(db,env,now){
    const raids=await this.resolveRaids();
    await this.ctx.blockConcurrencyWhile(async()=>{
      let s=await db.get(slot);
      if(s?.pendingWorld)s=(await resolvePending(this.env,db,s)).committed;
      if(!s){const ledger=await db.get('ledger');if(ledger?.until<=now)await db.deleteAll();else if(ledger)await db.setAlarm(ledger.until);return}
      await settlePlayer(env,s,now);
      await this.applyRaids(s,now,raids);
      if(s.notify&&s.recipient&&env.BOT_TOKEN&&env.SEND_NOTICES==='true')remind(s,now);
      try{await deliver(s,env,now)}catch{s.lastSent=now}
      await db.put(slot,s);await this.schedule(s,view(s),now);
    });
  }
  async base({id,body,ally,clan,uid,chat,meta,flagPhoto,tgName,given},path,raids){
    const db=this.ctx.storage;
    let saved=await db.get(slot);
    if(saved?.pendingWorld)saved=(await resolvePending(this.env,db,saved)).committed;
    if(saved&&saved.schemaVersion!==C.schema)return fail('schema',409);
    const previous=saved||(C.LAUNCH?null:await db.get('s'));
    const before=saved?.lastVisit||previous&&{res:{...previous.res},seq:previous.log?.at(-1)?.t||0};
    const now=Date.now();
    const s=migrate(previous,now);alignRing(s);
    s.pid??=crypto.randomUUID();
    // Удалил аккаунт и вернулся: скидка первой покупки второй раз не даётся.
    if(!saved&&(await db.get('ledger'))?.doubled)s.doubled=true;
    const shared=!C.map.demoNeighbors||C.LAUNCH;
    if(shared&&!s.map)s.map={shared:true,me:{x:0,y:0,tier:1},points:[],bases:[],pending:[]};
    s.lastSeen=now;
    const heard=s.siteAck||0;
    await settlePlayer(this.env,s,now);
    const purse=wealth(s);
    if(path==='/assist'){
      const ms=clan&&s.clan?.id===clan&&ally!==s.pid&&help(s,uid,ally,now);
      if(!ms)return fail('unavailable');
      await db.put(slot,s);
      await this.schedule(s,view(s),now);
      return reply({ok:true,ms});
    }
    const {op}=body;
    // Заблокированный видит только сообщение о блокировке, его действия не выполняются.
    if(s.banned&&op!=='state'&&op!=='erase')return fail('banned',403);
    if(op==='erase')return body.text==='erase'?this.erase(id):fail('invalid');
    // Имя из Telegram обновляется, пока игрок не выбрал своё.
    if(tgName&&(!s.name||s.name===s.tgName))s.name=s.tgName=tgName;
    if(op==='profile'&&valid(body.name))s.name=body.name.trim();
    if(await this.applyRaids(s,now,raids)){
      await db.put(slot,s);
      await this.schedule(s,view(s),now);
    }
    // К карте обращаемся, когда она открыта, есть марши или что-то важное изменилось, иначе раз в пять минут.
    const mapKey=[s.sites.hq.l,s.name,s.shield>now?s.shield:0,s.graceUntil||0,vip(s)].join();
    const wantMap=shared&&(body.map||body.center||!s.mapAt||now-s.mapAt>C.sync.map||s.mapAt>now||s.mapKey!==mapKey||s.marches.some(m=>m.kind!=='camp'||m.end<=now)||!['state','rank','alliances'].includes(op));
    if(wantMap){await refreshRegion(this.env,s,body,id,flagPhoto);s.mapAt=now;s.mapKey=mapKey}
    if(op==='window'){
      const map=view(s).map;
      // Город Санты — зимний: пока зима выключена, его места игрок не получает.
      if(map&&!s.snow&&id!=='tg:'+this.env.ADMIN_TELEGRAM_ID)delete map.north;
      await db.put(slot,compact(s));return reply({ok:true,state:{map}});
    }
    const trip=s.marches.find(m=>!m.enemy&&m.uid===body.uid);
    if(['raid','aid'].includes(trip?.kind)&&trip.end<=now&&op==='recall')return fail('busy');
    if(op==='recall'&&['aid','guard'].includes(trip?.kind)){
      // Отзыв подкрепления: в пути — разворот, на базе друга — забрать уцелевших.
      if(trip.kind==='guard'){
        const {door}=await regionCall(this.env,{op:'door',pid:s.pid,target:trip.target});
        let left;try{left=await this.fetchAid(s,trip,door)}catch{return fail('unavailable')}
        aidEnd(s,trip,left,now);
      }else{trip.eta=Math.max(1,Math.ceil((now-trip.start)/1000));aidEnd(s,trip,null,now)}
      body.op='state';
    }
    const command=op==='march'||op==='relocate'||((op==='recall'||op==='boost'&&body.id?.startsWith('march:'))&&(trip?.to||trip?.kind==='raid'));
    if(!shared&&op==='relocate')return fail('locked');
    const prior=shared&&command?compact(structuredClone(s)):null;
    const previousTrip=prior?.marches.find(m=>m.uid===body.uid);
    const oldPoint=previousTrip&&structuredClone(s.map.points.find(p=>p.id===previousTrip.to));
    if(id.startsWith('tg:'))s.recipient=id.slice(3);
    if(['uk','ru','en'].includes(body.lang))s.language=body.lang;
    let link,squad,thanks,statueLeft;
    // Рулетка открыта всем, когда её включил владелец. Сам владелец может проверить её и выключенной.
    const boss=id==='tg:'+this.env.ADMIN_TELEGRAM_ID;
    // Новые склады на пробе видит только владелец (CONFIG.depot.open).
    if(boss){s.depot=true;depotTake(s)}else delete s.depot;
    // Подарок есть только пока включена зима (у владельца она всегда).
    if(['xmas','xtree'].includes(op)&&!boss&&!(await db.get(slot))?.snow)return fail('locked');
    if(['spin','spins'].includes(op)){
      const w=await world(this.env,{op:'wheel',act:'get'});
      s.wheelOn=w.on;s.wheelSale=w.sale;s.wheelLucky=w.lucky;
      if(!boss&&(!wheelReady(s)||op==='spins'&&!w.sale))return fail('off');
    }
    // Своих не атакуем и не разведываем: ни базу, ни захваченную точку.
    const spot=['march','scout'].includes(op)&&s.map.points.find(p=>p.id===(body.target||body.base));
    const aim=spot?spot.owner:['raid','scout'].includes(op)?body.base:null;
    if(typeof aim==='string'&&aim!==s.pid&&(!spot||spot.busy)){
      const {relation}=await world(this.env,{op:'relation',pid:s.pid,target:aim});
      if(relation)return fail('friend');
    }
    if(op==='agree'){
      if(body.text!==C.terms)return fail('terms');
      s.agreed={v:C.terms,t:now};
    }else if(op==='invoice'){
      if(s.agreed?.v!==C.terms)return fail('terms');
      try{link=await invoice(s,id,body.index,this.env,now)}catch{return fail('payment')}
      if(!link)return fail('payment');
    }else if(op==='profile'){
      if(!valid(body.name))return fail('name');
      s.name=body.name.trim();
    }else if(['create','join'].includes(op)){
      if(s.clan||!s.sites.clan?.l)return fail('locked');
      if(op==='create'&&!valid(body.name))return fail('name');
      if(op==='create'&&s.tokens<C.clanPrice)return fail('tokens');
      const result=await world(this.env,{op,id,pid:s.pid,name:body.name?.trim(),key:body.key,emblem:body.emblem});
      if(result.error)return fail(result.error);
      // Деньги берём только за новый альянс: занятое имя или повтор запроса не списывают.
      if(result.fresh&&C.clanPrice)spend(s,C.clanPrice);
      s.clan=result.clan;
    }else if(['help','helpAll'].includes(op)){
      // Что показать помощнику: сколько строек ускорил, сколько времени снял и что получил в рюкзак.
      thanks={n:given.length,ms:given.reduce((a,b)=>a+b,0),each:given.reduce(a=>a+assisted(s),0)};
      s.listAt=0;
    }else if(op==='invite'){
      const seen=await world(this.env,{op:'invite',act:'circle',pid:s.pid});
      try{inviteClaim(s,seen.done)}catch{return fail('locked')}
      s.listAt=0;
    }else if(op==='friend'){
      const r=await world(this.env,{op,pid:s.pid,target:body.target,answer:body.answer});
      if(r.error)return fail(r.error);
      s.listAt=0;
      // Не ждём ответа: он может прямо сейчас писать нам. Не дойдёт — увидит при следующем входе.
      if(r.notify)this.ctx.waitUntil(call(this.env,r.notify,'note',{kind:r.kind,map:true}).catch(()=>{}));
    }else if(op==='statue'){
      try{statueLeft=await statueAct(s,body,boss,a=>world(this.env,{op:'statue',...a}),now)}catch(e){return fail(/^[a-z]{2,24}$/.test(e.message)?e.message:'unavailable')}
    }else if(op==='squad'){
      const r=await world(this.env,{op,pid:s.pid,act:body.act,target:body.target,text:body.text,after:body.after,seq:body.seq});
      if(r.error)return fail(r.error);
      if(r.left)s.clan=null;
      if(r.notify)this.ctx.waitUntil(call(this.env,r.notify,'note',{}).catch(()=>{}));
      squad=r;if(!['say','chat'].includes(body.act))s.listAt=0;
    }else if(op==='aid'){
      if(!shared||typeof body.base!=='string')return fail('locked');
      const {relation}=await world(this.env,{op:'relation',pid:s.pid,target:body.base});
      if(!relation)return fail('locked');
      const info=await regionCall(this.env,{op:'door',pid:s.pid,target:body.base});
      if(!info.base)return fail('unavailable');
      try{aidStart(s,body,now,info.base)}catch(e){return fail(/^[a-z]{2,24}$/.test(e.message)?e.message:'invalid')}
    }else if(op==='recall'&&body.op==='state'){
      // уже сделано выше
    }else if(op==='raid'){
      // Атака базы: цель и её щит берём из общего мира, бой посчитает Player DO защитника по прибытии.
      if(!shared)return fail('locked');
      const info=await regionCall(this.env,{op:'door',pid:s.pid,target:body.base});
      if(!info.base||!info.door)return fail('unavailable');
      let m;
      try{m=raidStart(s,body,now,info.base);if(flagPhoto)m.own=flagPhoto}catch(e){return fail(/^[a-z]{2,24}$/.test(e.message)?e.message:'invalid')}
      await regionCall(this.env,{op:'raid',pid:s.pid,uid:m.uid,target:info.base.id,arrival:m.end,name:state0Name(s),data:{start:m.start,from:s.map.me,photo:flagPhoto,army:m.army.cmdstealth?{}:m.army,hidden:m.army.cmdstealth>0}});
    }else if(!['rank','alliances'].includes(op)){
      try{ringAction(s,body,now)}catch(e){
        return fail(/^[a-z]{2,24}$/.test(e.message)?e.message:'invalid');
      }
      if(s.wheelOn&&['spin','spins','pick'].includes(op))try{
        await world(this.env,{op:'wheel',act:'log',...(op==='spins'?{bought:+(body.n??10)}:op==='pick'?{won:[body.id]}:{spins:body.n,prizes:s.wheel.last.filter(p=>p.key==='cmd').length})});
      }catch{/* счётчик владельца не важнее выигрыша */}
    }
    journal(s,purse,body,now);
    if(prior){
      const request={pid:s.pid,ack:s.siteAck||0,ticket:crypto.randomUUID(),op};
      if(previousTrip?.kind==='raid'&&['recall','boost'].includes(op)){
       Object.assign(request,{op:'adjustRaid',uid:body.uid,cancel:op==='recall',end:s.marches.find(m=>m.uid===body.uid)?.end||now});
      }else if(op==='relocate')request.at={x:body.x,y:body.y};
      else{
       const m=op==='march'?s.marches.at(-1):s.marches.find(m=>m.uid===body.uid);
       const source=m||previousTrip;
       if(!source||!source.to)return fail('invalid');
       request.march=source;
       if(m?.kind==='attack'||m?.kind==='camp'){
        request.rev=s.map.points.find(p=>p.id===m.to)?.rev;
        request.update=true;
        Object.assign(request,projectTrip(s,m));
       }else{
        const p=s.map.points.find(p=>p.id===source.to);
        request.update=previousTrip?.kind!=='return';
        request.departure=m?.start||now;request.home=m?.end||now;request.arrival=previousTrip.start;
        if(request.update)request.final=p?{total:p.total,left:p.left,guard:p.guard,owner:p.owner}:{total:oldPoint.total,left:0,guard:null,owner:null};
       }
      }
      prior.pendingWorld={request,proposed:compact(structuredClone(s))};
      await db.put(slot,prior);
      const {result}=await resolvePending(this.env,db,prior);
      if(result.error)return fail(result.error);
      if(result.moved)s.moved=result.moved;
      await refreshRegion(this.env,s,body,id,flagPhoto);
    }
    remind(s,now);statueTidy(s);await statueLend(s,boss,a=>world(this.env,{op:'statue',...a}),now);
    const state=view(s);
    state.reports=state.reports.map(r=>localReport(r,s.language));
    state.seen=Object.fromEntries(Object.entries(state.seen).map(([id,v])=>[id,{...v,text:localScout(v.text||'',k=>translate(k,s.language))}]));
    state.shop.prices=prices(this.env,id);state.terms=C.terms;state.agreed=s.agreed?.v===C.terms;
    // Count additions, including offline rewards, without changing the inventory.
    if(Object.entries(s.bag).some(([k,n])=>n>(s.seenBag?.[k]||0)))s.bagRevision=(s.bagRevision||0)+1;
    s.seenBag={...s.bag};state.bagRevision=s.bagRevision||0;
    s.lastVisit={res:{...s.res},seq:s.log.at(-1)?.t||0};
    await this.schedule(s,state,now);
    if(before&&body.arrival&&saved){
      state.away={gain:Object.fromEntries(Object.keys(state.income).map(r=>[r,Math.max(0,Math.floor(s.res[r]-before.res[r]))])),completed:s.log.filter(j=>j.t>before.seq)};
    }
    if(flagPhoto)state.photo=flagPhoto;
    if(s.present&&now-s.present.t<7*86400000)state.present=s.present;
    state.pid=s.pid;state.name=s.name||'AB-'+s.pid.slice(0,5);
    // Простое обновление экрана ничего нового не создаёт: добыча и таймеры точно пересчитаются от прошлой записи.
    if(op!=='state'||!saved||body.arrival||heard!==(s.siteAck||0)||now-(saved.lastSeen||0)>600000||essence(saved)!==essence(s))await db.put(slot,compact(s));
    const builds=s.jobs.filter(j=>j.op==='build').map(({uid,k,end})=>({uid,k:veil(k),end}));
    // No callback to another player while the registry holds a transaction.
    // Шаг обучения для статистики владельца. Сменился — сверяемся с реестром сразу, а не через пять минут.
    const tut=tutorStage(s),skip=!!s.coach?.skip;
    const listKey=JSON.stringify([state.name,s.clan?.id,s.notify,flagPhoto,builds.map(j=>j.uid),tut,skip]);
    const wantList=['rank','alliances','create','join','squad','friend'].includes(op)&&!['say','chat'].includes(body.act)||op==='state'&&(body.arrival||body.wheel)||s.banned||!s.listAt||now-s.listAt>C.sync.list||s.listAt>now||s.listKey!==listKey||!s.social;
    if(!wantList)Object.assign(state,s.social);
    const data={op:'sync',list:op==='squad'||op==='friend'?'alliances':op,id,pid:s.pid,name:state.name,might:state.might,hq:s.sites.hq?.l,clan:s.clan?.id,builds,chat,meta,notify:s.notify,photo:flagPhoto,tut,skip};
    if(wantList)try{
      const all=await world(this.env,data),{top,chats,rank,members,alliances,gone,banned,invited,guest,...kept}=all;
      // Ключ чужого хранилища клиенту не отдаём.
      delete all.invited;delete all.guest;
      // Базу ждали для пропуска в чат: сообщаем, что можно писать.
      if(guest)this.ctx.waitUntil(welcome(this.env,id,guest));
      Object.assign(state,all);
      if(!!banned!==!!s.banned){s.banned=!!banned;await db.put(slot,compact(s))}
      if(banned)return fail('banned',403);
      // Исключили из альянса: снимаем отметку у игрока.
      if(gone){s.clan=null;state.clan=null}
      if(kept.wheel){s.wheelOn=kept.wheel.on;s.wheelSale=kept.wheel.sale;s.wheelLucky=kept.wheel.lucky;s.snow=!!kept.wheel.snow;wheelWelcome(s,boss)}
      delete kept.wheel;delete state.wheel;state.wheel=view(s).wheel;state.dailyGifts=view(s).dailyGifts;
      s.social=kept;s.listAt=now;s.listKey=listKey;
      await db.put(slot,compact(s));
      if(invited)this.ctx.waitUntil(call(this.env,invited,'note',{kind:'invite'}).catch(()=>{}));
    }catch{state.socialOffline=true}
    if(id==='tg:'+this.env.ADMIN_TELEGRAM_ID)await hook(this.env,db,body.origin,now);
    if(boss&&state.wheel&&!state.wheel.open)Object.assign(state.wheel,{open:true,sale:true,hidden:true});
    // Зима: владелец видит её всегда, остальные — когда он включит её в боте.
    // Статуэтки: пока продажа закрыта (STATUES.stage в server/statues.mjs), о них знает только владелец.
    if(statueSeen(s,boss))state.statue=statueView(s,statueLeft);
    if(boss||s.snow)state.winter=true;else{delete state.xmas;delete state.xtree;if(state.map)delete state.map.north}
    return reply({ok:true,state,link,...(squad?{squad}:{}),...(thanks?{thanks}:{})});
  }
}
// Спамер останавливается ещё до базы данных: не больше 150 запросов в минуту от одного игрока.
const flood=new Map();
function spam(id,now=Date.now()){
  const minute=Math.floor(now/60000),f=flood.get(id);
  if(f?.minute===minute)return ++f.n>C.perMinute;
  if(flood.size>50000)for(const [k,v] of flood)if(v.minute!==minute)flood.delete(k);
  flood.set(id,{minute,n:1});return false;
}
const essence=({t,res,lastSeen,lastVisit,...rest})=>JSON.stringify(rest);
const state0Name=s=>s.name||'AB-'+s.pid.slice(0,5);
const valid=name=>typeof name==='string'&&/^[\p{L}\p{N} _.-]{2,22}$/u.test(name.trim());
async function hmac(key, msg) {
  const k = await crypto.subtle.importKey('raw', typeof key === 'string' ? new TextEncoder().encode(key) : key,
    { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  return new Uint8Array(await crypto.subtle.sign('HMAC', k, new TextEncoder().encode(msg)));
}
const hex = a => [...a].map(x => x.toString(16).padStart(2, '0')).join('');

// проверка подписи Telegram WebApp initData
async function telegramId(initData, botToken) {
  const p = new URLSearchParams(initData);
  const hash = p.get('hash');
  if (!hash) return null;
  p.delete('hash');
  const check = [...p.entries()].map(([k, v]) => k + '=' + v).sort().join('\n');
  const secret = await hmac('WebAppData', botToken);
  if (hex(await hmac(secret, check)) !== hash) return null;
  const user = JSON.parse(p.get('user') || '{}');
  return user.id ? 'tg:' + user.id : null;
}

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type'
};

export default {
  async fetch(req, env, ctx) {
    const url = new URL(req.url);
    if(url.pathname==='/__snapshot')return savePage(req,env);
    if (req.method === 'OPTIONS') return new Response(null, { headers: CORS });
    if(url.pathname==='/telegram')return webhook(req,env,
      (id,data)=>call(env,id,'payment',{id,...data}).then(r=>r.json()),
      data=>call(env,'registry:'+slot,'publish',data),(id,path,data)=>call(env,id,path,data).then(r=>r.json()),data=>world(env,data),p=>ctx.waitUntil(p));
    if(C.MAINTENANCE)return fail('maintenance',503);
    if (!['/v2','/api'].includes(url.pathname) || req.method !== 'POST') {
      return new Response('Битва альянсов: сервер работает', { headers: { ...CORS, 'Content-Type': 'text/plain; charset=utf-8' } });
    }
    let body;
    try { body = await req.json(); } catch { return Response.json({ ok: false, error: 'Плохой запрос' }, { status: 400, headers: CORS }); }

    if(!body||typeof body!=='object'||JSON.stringify(body).length>16384)return fail('invalid');
    for(const k of ['op','id','name','key','target','base','k','initData','act','answer','text'])if(k in body&&typeof body[k]!=='string')return fail('invalid');
    for(const k of ['uid','n','x','y','z','slot','at','size','seq','after','seen','emblem'])if(body[k]!=null&&!Number.isFinite(body[k]))return fail('invalid');
    for(const k of ['army','center','choice'])if(body[k]!=null&&(typeof body[k]!=='object'||Array.isArray(body[k])))return fail('invalid');
    if(({raid:'base',aid:'base',visit:'target',friend:'target',help:'target'})[body.op]&&!body[({raid:'base',aid:'base'})[body.op]||'target'])return fail('invalid');
    let id = null;
    if (env.BOT_TOKEN&&(body.initData||url.pathname!=='/v2'||C.LAUNCH)) {
      try{id = body.initData ? await telegramId(body.initData, env.BOT_TOKEN) : null}catch{return fail('invalid',401)}
    } else if ((!C.LAUNCH||url.pathname==='/api')&&typeof body.guest === 'string' && /^[a-z0-9]{8,64}$/.test(body.guest)) {
      id = 'g:' + body.guest;
    }
    if (!id) return Response.json({ ok: false, error: 'Вход не подтверждён' }, { status: 401, headers: CORS });

    if(spam(id))return fail('rate',429);
    if(url.pathname==='/v2'){
      const params=new URLSearchParams(body.initData);
      if(id.startsWith('tg:')&&!(Math.abs(Date.now()/1000-Number(params.get('auth_date')))<86400))return fail('expired',401);
      const chat=id.startsWith('tg:')?params.get('chat_instance'):null;
      let meta;
      if(chat&&params.get('chat')){
        const info=JSON.parse(params.get('chat'));
        if(typeof info.title==='string')meta={title:info.title.slice(0,80),photo:/^https:\/\/(?:[a-z0-9-]+\.)*(?:t\.me|telegram\.org)\//i.test(info.photo_url)?info.photo_url:''};
      }
      // Only use the Telegram-signed profile field. Guests cannot supply flag URLs.
      const photo=id.startsWith('tg:')?JSON.parse(params.get('user')||'{}').photo_url:null;
      const flagPhoto=typeof photo==='string'&&photo.length<=1024&&/^https:\/\/(?:[a-z0-9-]+\.)*(?:t\.me|telegram\.org)\//i.test(photo)?photo:undefined;
      // Имя тоже только из подписанных данных: @username или имя без служебных символов.
      const user=id.startsWith('tg:')?JSON.parse(params.get('user')||'{}'):{};
      const first=String(user.first_name||'').replace(/[^\p{L}\p{N} _.-]/gu,'').replace(/\s+/g,' ').trim().slice(0,22);
      const tgName=/^\w{2,32}$/.test(user.username||'')?('@'+user.username).slice(0,22):first.length>1?first:undefined;
      body.origin=url.origin;
      return call(env,id,'base',{id,body,chat,meta,flagPhoto,tgName});
    }
    const stub = env.PLAYER.get(env.PLAYER.idFromName(id));
    const res = await stub.fetch('https://player/', { method: 'POST', body: JSON.stringify(body) });
    const out = new Response(res.body, res);
    for (const k in CORS) out.headers.set(k, CORS[k]);
    return out;
  }
};
