// Telegram is optional. Never send real invoices from the showcase slot.
import {CONFIG as C} from '../domain/engine.mjs';
import {translate} from '../js/i18n.js';
// До запуска пробную покупку самой маленькой пачки может сделать только владелец.
const owner=(env,id)=>!!env.ADMIN_TELEGRAM_ID&&id==='tg:'+env.ADMIN_TELEGRAM_ID;
export function prices(env,id){
 if(C.SHOWCASE&&!owner(env,id)||!env.BOT_TOKEN||!env.WEBHOOK_SECRET||!env.PAY_SUPPORT)return null;
 let a;
 try{a=JSON.parse(env.XTR_PRICES)}catch{return null}
 return Array.isArray(a)&&a.length===C.packs.length&&a.every(n=>Number.isSafeInteger(n)&&n>0)?C.SHOWCASE?a.map((n,i)=>i?0:n):a:null;
}
export async function telegram(env,method,params){
 const res=await fetch('https://api.telegram.org/bot'+env.BOT_TOKEN+'/'+method,{
  method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(params),
  signal:AbortSignal.timeout(5000)
 });
 const data=await res.json();
 if(!res.ok||!data.ok)throw Error('telegram '+(data.description||''));
 return data.result;
}
export async function invoice(s,id,index,env,now){
 const list=prices(env,id);
 if(!list||s.demo&&!C.SHOWCASE||!/^tg:[0-9]+$/.test(id)||!Number.isInteger(index)||!list[index])return null;
 for(const [k,o] of Object.entries(s.orders))if(!o.approved&&o.until<now)delete s.orders[k];
 // Keep approved payments redeemable even if Telegram retries delivery hours later.
 if(Object.values(s.orders).filter(o=>o.until>now).length>=10)return null;
 const stars=list[index],payload=crypto.randomUUID(),qty=Math.round(C.packs[index]*(100+C.bonus[index])/100);
 const top=index===C.packs.length-1,label=translate('Жетоны',s.language);
 const link=await telegram(env,'createInvoiceLink',{title:label+' × '+qty,
  description:label+' × '+qty+(top&&!s.doubled?' ×2':''),payload,
  provider_token:'',currency:'XTR',prices:[{label,amount:stars}]});
 if(typeof link!=='string'||!link.startsWith('https://t.me/'))return null;
 s.orders[payload]={stars,qty,until:now+900000,id,...(top?{top}:{}),...(s.demo?{trial:true}:{})};
 return link;
}
export function payment(s,id,p,check,now){
 const key=p.invoice_payload,charge=p.telegram_payment_charge_id;
 if(!s||p.currency!=='XTR'||typeof key!=='string')return false;
 if(!check&&charge&&Object.hasOwn(s.receipts,charge))return s.receipts[charge].key===key;
 if(!Object.hasOwn(s.orders,key))return false;
 const o=s.orders[key];
 if(s.demo&&!o.trial||o.id!==id||p.total_amount!==o.stars)return false;
 if(check){
  if(now>=o.until||!p.id||o.approved&&o.approved!==p.id)return false;
  o.approved=p.id;return true;
 }
 if(!o.approved||!charge||typeof charge!=='string'||charge==='__proto__')return false;
 // Удваивается только самая большая пачка и только один раз на игрока.
 const amount=o.qty*(o.top&&!s.doubled?2:1);
 s.tokens+=amount;s.paid=true;if(o.top)s.doubled=true;
 s.receipts[charge]={key,amount,t:now,stars:o.stars};delete s.orders[key];
 return true;
}
// Возврат звёзд: сначала Telegram, потом списание. Повтор уже возвращённой оплаты ничего не списывает дважды.
export async function refund(s,id,charge,env,now){
 const r=s&&typeof charge==='string'&&Object.hasOwn(s.receipts,charge)?s.receipts[charge]:null;
 if(!r)return {error:'Оплата не найдена'};
 if(r.refunded)return {error:'Уже возвращено'};
 try{await telegram(env,'refundStarPayment',{user_id:Number(id.slice(3)),telegram_payment_charge_id:charge})}
 catch(e){if(!/ALREADY_REFUNDED/.test(e.message))return {error:'Telegram не принял возврат'}}
 const taken=Math.min(s.tokens,r.amount);
 s.tokens-=taken;r.refunded=now;
 return {ok:true,stars:r.stars,taken,amount:r.amount};
}
// Адрес для сообщений бота регистрирует сам сервер, когда в игру заходит владелец. Не чаще раза в сутки.
export async function hook(env,db,origin,now){
 if(!env.BOT_TOKEN||!env.WEBHOOK_SECRET||!/^https:/.test(origin||'')||(await db.get('hookAt')||0)>now-86400000)return;
 try{
  await telegram(env,'setWebhook',{url:origin+'/telegram',secret_token:env.WEBHOOK_SECRET,allowed_updates:['message','callback_query','pre_checkout_query']});
  await telegram(env,'setMyCommands',{commands:[{command:'start',description:'Играть'},{command:'help',description:'Как играть'}]});
  await db.put('hookAt',now);
 }catch(e){console.log('setWebhook',e.message)}
}
const GAME='https://mila445.github.io/alliance-battle/?base=2';
const lang=code=>/^uk/.test(code||'')?'uk':/^ru/.test(code||'')?'ru':'en';
const hello={
 ru:['Командир, база ждёт! Стройте, захватывайте точки и воюйте вместе с альянсом.','Играть','Как начать:\n1. Постройте вторую качалку и наймите стрелков.\n2. Улучшайте штаб: он открывает новые здания.\n3. На карте захватывайте точки с ресурсами.\n4. Вступите в альянс: союзники ускоряют стройку.'],
 uk:['Командире, база чекає! Будуйте, захоплюйте точки й воюйте разом з альянсом.','Грати','Як почати:\n1. Збудуйте другу качалку й найміть стрільців.\n2. Покращуйте штаб: він відкриває нові будівлі.\n3. На карті захоплюйте точки з ресурсами.\n4. Вступіть до альянсу: союзники пришвидшують будівництво.'],
 en:['Commander, your base awaits! Build, capture sites and fight alongside your alliance.','Play','How to start:\n1. Build a second pumpjack and hire riflemen.\n2. Upgrade the HQ to unlock buildings.\n3. Capture resource sites on the map.\n4. Join an alliance: allies speed up construction.']
};
const helpText='Команды владельца:\n/stats — сводка\n/player ник — данные игрока\n/gift ник что сколько — выдать (tokens, steel, food, fuel, energy, any:3600)\n/ban ник и /unban ник\n/rename ник | новый ник\n/renameclan название | новое название\n/refund id чек — вернуть звёзды\n/news текст — новость всем';
// Команды владельца. Выдача, бан и переименование сначала показывают, что будет сделано, и ждут кнопку.
async function command(env,text,send,call,world,confirmed){
 const [,cmd,rest='']=/^\/(\w+)\s*([\s\S]*)$/.exec(text)||[];
 const day=t=>t?new Date(t).toLocaleString('ru-RU',{timeZone:'Europe/Kyiv'}):'—';
 if(cmd==='admin')return send(helpText);
 if(cmd==='stats'){
  const r=await world({op:'admin',act:'stats'});
  return send('Всего игроков: '+r.total+'\nНовых за сутки: '+r.fresh+'\nЗаходили за сутки: '+r.today+'\nВернулись на следующий день: '+r.back+' из '+r.cohort+'\nАльянсов: '+r.alliances);
 }
 if(!['player','gift','ban','unban','rename','renameclan'].includes(cmd))return false;
 if(cmd==='renameclan'){
  const [from,to]=rest.split('|').map(x=>x.trim());
  if(!from||!/^[\p{L}\p{N} _.-]{2,22}$/u.test(to||''))return send('Пример: /renameclan Старое | Новое');
  if(!confirmed)return send('Переименовать альянс «'+from+'» в «'+to+'»?',text);
  const r=await world({op:'admin',act:'renameClan',name:from,target:to});return send(r.ok?'Готово':'Альянс не найден');
 }
 const gift=cmd==='gift'&&/^([\s\S]+?)\s+([a-z]+(?::\d+)?)\s+(\d{1,7})$/.exec(rest);
 const [who,fresh]=cmd==='rename'?rest.split('|').map(x=>x.trim()):[gift?gift[1]:rest.trim()];
 if(!who||cmd==='gift'&&!gift||cmd==='rename'&&!/^[\p{L}\p{N} _.-]{2,22}$/u.test(fresh||''))return send('Не понял. Подсказка: /admin');
 const {user,banned}=await world({op:'admin',act:'find',name:who});
 if(!user)return send('Игрок не найден');
 const card=user.name+' · БМ '+user.might;
 if(cmd==='player')return send(card+'\n'+user.account+'\nПервый вход: '+day(user.first)+'\nПоследний вход: '+day(user.at)+(banned?'\nЗаблокирован':''));
 if(cmd==='gift'){
  const [,,key,n]=gift,[kind,sec]=key.split(':');
  if(!(sec?C.types.includes(kind)&&C.durations.includes(+sec)||kind==='shield'&&C.shield.durations.includes(+sec):['tokens','steel','food','fuel','energy'].includes(key))||+n<1)return send('Такого предмета нет');
  if(!confirmed)return send('Выдать «'+card+'»: '+key+' × '+n+'?',text);
  const r=await call(user.account,'gift',{key,n:+n});return send(r.ok?'Выдано':'Не получилось');
 }
 if(!confirmed)return send(({ban:'Заблокировать',unban:'Разблокировать',rename:'Переименовать'})[cmd]+' «'+card+'»'+(fresh?' в «'+fresh+'»':'')+'?',text);
 if(cmd==='rename'){const r=await call(user.account,'rename',{name:fresh});return send(r.ok?'Готово':'Не получилось')}
 await world({op:'admin',act:cmd,name:user.account});return send('Готово');
}
export async function webhook(req,env,rpc,publish,call,world){
 if(req.method!=='POST'||!env.BOT_TOKEN||!env.WEBHOOK_SECRET||
    req.headers.get('X-Telegram-Bot-Api-Secret-Token')!==env.WEBHOOK_SECRET)return new Response(null,{status:403});
 try{
  const update=await req.json(),m=update.message,q=update.pre_checkout_query,press=update.callback_query;
  const reply=chat=>(text,confirm)=>telegram(env,'sendMessage',{chat_id:chat,text:text+(confirm&&new TextEncoder().encode(confirm).length>=63?'\nДля подтверждения пришлите ту же команду со словом «да» в конце.':''),...(confirm&&new TextEncoder().encode(confirm).length<63?{reply_markup:{inline_keyboard:[[{text:'Да, выполнить',callback_data:'y'+confirm}]]}}:{})});
  if(press){
   if(String(press.from?.id)===env.ADMIN_TELEGRAM_ID&&press.data?.startsWith('y/')&&world){
    await telegram(env,'answerCallbackQuery',{callback_query_id:press.id});
    // Кнопка срабатывает один раз.
    await telegram(env,'editMessageReplyMarkup',{chat_id:press.from.id,message_id:press.message?.message_id}).catch(()=>{});
    await command(env,press.data.slice(1),reply(press.from.id),call,world,true);
   }
   return new Response('ok');
  }
  const sender=(q||m)?.from?.id;
  if(!Number.isSafeInteger(sender))return new Response('ok');
  if(q||m?.successful_payment){
   const res=q&&(!prices(env,'tg:'+sender)||C.MAINTENANCE)?{ok:false}:await rpc('tg:'+sender,{check:!!q,p:q||m.successful_payment});
   if(q){
    const ok=res.ok&&!!prices(env,'tg:'+sender)&&!C.MAINTENANCE;
    await telegram(env,'answerPreCheckoutQuery',{pre_checkout_query_id:q.id,ok,...(ok?{}:{error_message:translate('Действие недоступно',q.from.language_code)})});
   }else if(!res.ok)return new Response('payment pending',{status:503});
   else if(env.ADMIN_TELEGRAM_ID)try{
    const paid=m.successful_payment;
    await telegram(env,'sendMessage',{chat_id:env.ADMIN_TELEGRAM_ID,text:'Покупка ★'+paid.total_amount+' · игрок '+sender+'\nВернуть звёзды:\n/refund '+sender+' '+paid.telegram_payment_charge_id});
   }catch{/* сообщение владельцу не должно мешать начислению */}
  }else if(m?.chat?.type==='private'){
   const words=hello[lang(m.from.language_code)];
   if(/^\/(start|help)\b/.test(m.text||''))await telegram(env,'sendMessage',{chat_id:sender,text:m.text.startsWith('/start')?words[0]:words[2],reply_markup:{inline_keyboard:[[{text:words[1],web_app:{url:GAME}}]]}});
   else if(String(sender)===env.ADMIN_TELEGRAM_ID&&m.text?.startsWith('/')&&world)await command(env,m.text.replace(/ да$/,''),reply(sender),call,world,/ да$/.test(m.text));
   if(m.text==='/paysupport'&&env.PAY_SUPPORT)await telegram(env,'sendMessage',{chat_id:sender,text:env.PAY_SUPPORT});
   const back=/^\/refund (\d{1,16}) (\S{1,200})$/.exec(m.text||'');
   if(back&&String(sender)===env.ADMIN_TELEGRAM_ID){
    const r=await rpc('tg:'+back[1],{refund:back[2]});
    await telegram(env,'sendMessage',{chat_id:sender,text:r.ok?'Возвращено ★'+r.stars+'. Списано жетонов: '+r.taken+' из '+r.amount:r.error||'Не получилось'});
   }
   if(m.text?.startsWith('/news ')&&String(sender)===env.ADMIN_TELEGRAM_ID&&Number.isInteger(update.update_id)){
    const text=m.text.slice(6).trim().slice(0,900);
    if(text)await publish({text,seq:update.update_id});
   }
  }
  return new Response('ok');
 }catch{return new Response('retry',{status:503})}
}
const messages={friend:'Вам предложили дружбу',lost:'Оборона прорвана',repelled:'Атака отбита',protected:'Щит защитил базу',build:'Стройка завершена',hire:'Войска наняты',tank:'Резервуары заполнены',warehouse:'Склад заполнен',streak:'До сброса серии осталось 3 часа',study:'Исследование завершено',heal:'Лечение завершено'};
const kyiv=new Intl.DateTimeFormat('en-GB',{timeZone:'Europe/Kyiv',hour:'2-digit',minute:'2-digit',hourCycle:'h23'});
export function remind(s,now){
 if(s.notify&&s.streak&&s.lastDay===s.day-1&&s.warned!==s.day&&kyiv.format(now)>='21:00'){
  s.warned=s.day;s.notices.push({kind:'streak',t:now});
 }
}
function quiet(now){
 const hour=+kyiv.format(now).slice(0,2);
 return hour>=22||hour<8;
}
// Что можно выключить по отдельности.
const group=k=>['incoming','lost','repelled','protected'].includes(k)?'attack':['tank','warehouse'].includes(k)?'full':['build','study'].includes(k)?'build':['hire','heal'].includes(k)?'army':k;
export async function deliver(s,env,now){
 if(!s.notify||!s.recipient||!env.BOT_TOKEN||env.SEND_NOTICES!=='true')return;
 const muted=s.mute||[],live=s.notices.filter(n=>!muted.includes(group(n.kind))&&(n.kind==='incoming'?n.end>now:now-n.t<12*3600000&&messages[n.kind]));
 const lines=[...new Set(live.map(n=>n.kind==='incoming'?translate('До атаки на базу, мин',s.language)+' · '+Math.ceil((n.end-now)/60000):translate(messages[n.kind],s.language)))];
 const urgent=live.some(n=>['incoming','lost','repelled','protected'].includes(n.kind));
 if(!lines.length||(!urgent&&quiet(now))||now-(s.lastSent||0)<(urgent?30000:600000))return;
 try{await telegram(env,'sendMessage',{chat_id:s.recipient,text:lines.join('\n'),disable_notification:quiet(now)})}
 catch(e){
  // Игрок закрыл бота: молчим до его следующего захода в игру.
  if(!/blocked|deactivated|not found|initiate/i.test(e.message))throw e;
  s.notices=[];s.recipient=null;return;
 }
 s.notices=[];s.lastSent=now;
}
export function nextAlert(s,state,now){
 const next=s.jobs.map(j=>j.end);
 for(const [k,rate] of Object.entries(state.income)){
  const free=state.caps[k]-s.res[k]-s.safe.res[k];
  if(rate>0&&free>0)next.push(now+Math.ceil(free/rate*3600000));
 }
 if(s.streak&&(s.lastDay===s.day||s.warned!==s.day)){
  const [h,m]=kyiv.format(now).split(':').map(Number);
  let minutes=21*60-h*60-m+(s.lastDay===s.day?1440:0);
  if(minutes>0){
   // Re-evaluate on the following day if the UTC offset changes overnight.
   const target=now+minutes*60000;
   const hour=Number(kyiv.format(target).split(':')[0]);
   next.push(target+(21-hour)*3600000);
  }
 }
 for(const n of s.notices){
  const urgent=['incoming','lost','repelled','protected'].includes(n.kind);
  if(n.kind==='incoming'?n.end<=now:now-n.t>=12*3600000)continue;
  let due=Math.max(now+15000,(s.lastSent||0)+(urgent?30000:600000));
  if(!urgent&&quiet(due)){
   const [h,m]=kyiv.format(due).split(':').map(Number);
   due+=(((8-h+24)%24)*60-m)*60000;
  }
  next.push(due);
 }
 return next.length?Math.max(now+15000,Math.min(...next)):null;
}
