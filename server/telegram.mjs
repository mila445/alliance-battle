// Telegram is optional. Never send real invoices from the showcase slot.
import {CONFIG as C} from '../domain/engine.mjs';
import {translate} from '../js/i18n.js';
export function prices(env){
 if(C.SHOWCASE||!env.BOT_TOKEN||!env.WEBHOOK_SECRET||!env.PAY_SUPPORT)return null;
 let a;
 try{a=JSON.parse(env.XTR_PRICES)}catch{return null}
 return Array.isArray(a)&&a.length===C.packs.length&&a.every(n=>Number.isSafeInteger(n)&&n>0)?a:null;
}
export async function telegram(env,method,params){
 const res=await fetch('https://api.telegram.org/bot'+env.BOT_TOKEN+'/'+method,{
  method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(params),
  signal:AbortSignal.timeout(5000)
 });
 const data=await res.json();
 if(!res.ok||!data.ok)throw Error('telegram');
 return data.result;
}
export async function invoice(s,id,index,env,now){
 const list=prices(env);
 if(!list||s.demo||!/^tg:[0-9]+$/.test(id)||!Number.isInteger(index)||!list[index])return null;
 for(const [k,o] of Object.entries(s.orders))if(!o.approved&&o.until<now)delete s.orders[k];
 // Keep approved payments redeemable even if Telegram retries delivery hours later.
 if(Object.values(s.orders).filter(o=>o.until>now).length>=10)return null;
 const stars=list[index],payload=crypto.randomUUID(),qty=Math.round(C.packs[index]*(100+C.bonus[index])/100);
 const label=translate('Жетоны',s.language);
 const link=await telegram(env,'createInvoiceLink',{title:label+' × '+qty,
  description:label+' × '+qty+(s.paid?'':' · '+translate('Первая покупка',s.language)+' ×2'),payload,
  provider_token:'',currency:'XTR',prices:[{label,amount:stars}]});
 if(typeof link!=='string'||!link.startsWith('https://t.me/'))return null;
 s.orders[payload]={stars,qty,until:now+900000,id};
 return link;
}
export function payment(s,id,p,check,now){
 const key=p.invoice_payload,charge=p.telegram_payment_charge_id;
 if(!s||s.demo||p.currency!=='XTR'||typeof key!=='string')return false;
 if(!check&&charge&&Object.hasOwn(s.receipts,charge))return s.receipts[charge].key===key;
 if(!Object.hasOwn(s.orders,key))return false;
 const o=s.orders[key];
 if(o.id!==id||p.total_amount!==o.stars)return false;
 if(check){
  if(now>=o.until||!p.id||o.approved&&o.approved!==p.id)return false;
  o.approved=p.id;return true;
 }
 if(!o.approved||!charge||typeof charge!=='string'||charge==='__proto__')return false;
 const amount=o.qty*(s.paid?1:2);
 s.tokens+=amount;s.paid=true;
 s.receipts[charge]={key,amount,t:now,stars:o.stars};delete s.orders[key];
 return true;
}
export async function webhook(req,env,rpc,publish){
 if(req.method!=='POST'||!env.BOT_TOKEN||!env.WEBHOOK_SECRET||
    req.headers.get('X-Telegram-Bot-Api-Secret-Token')!==env.WEBHOOK_SECRET)return new Response(null,{status:403});
 try{
  const update=await req.json(),m=update.message,q=update.pre_checkout_query;
  const sender=(q||m)?.from?.id;
  if(!Number.isSafeInteger(sender))return new Response('ok');
  if(q||m?.successful_payment){
   const res=q&&(!prices(env)||C.MAINTENANCE)?{ok:false}:await rpc('tg:'+sender,{check:!!q,p:q||m.successful_payment});
   if(q){
    const ok=res.ok&&!!prices(env)&&!C.MAINTENANCE;
    await telegram(env,'answerPreCheckoutQuery',{pre_checkout_query_id:q.id,ok,...(ok?{}:{error_message:translate('Действие недоступно',q.from.language_code)})});
   }else if(!res.ok)return new Response('payment pending',{status:503});
  }else if(m?.chat?.type==='private'){
   if(m.text==='/paysupport'&&env.PAY_SUPPORT)await telegram(env,'sendMessage',{chat_id:sender,text:env.PAY_SUPPORT});
   if(m.text?.startsWith('/news ')&&String(sender)===env.ADMIN_TELEGRAM_ID&&Number.isInteger(update.update_id)){
    const text=m.text.slice(6).trim().slice(0,900);
    if(text)await publish({text,seq:update.update_id});
   }
  }
  return new Response('ok');
 }catch{return new Response('retry',{status:503})}
}
const messages={lost:'Оборона прорвана',repelled:'Атака отбита',protected:'Щит защитил базу',build:'Стройка завершена',hire:'Войска наняты',tank:'Резервуары заполнены',warehouse:'Склад заполнен',streak:'До сброса серии осталось 3 часа',study:'Исследование завершено',heal:'Лечение завершено'};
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
export async function deliver(s,env,now){
 if(!s.notify||!s.recipient||!env.BOT_TOKEN||env.SEND_NOTICES!=='true')return;
 const live=s.notices.filter(n=>n.kind==='incoming'?n.end>now:now-n.t<12*3600000&&messages[n.kind]);
 const lines=[...new Set(live.map(n=>n.kind==='incoming'?translate('До атаки на базу, мин',s.language)+' · '+Math.ceil((n.end-now)/60000):translate(messages[n.kind],s.language)))];
 const urgent=live.some(n=>['incoming','lost','repelled','protected'].includes(n.kind));
 if(!lines.length||(!urgent&&quiet(now))||now-(s.lastSent||0)<(urgent?30000:600000))return;
 await telegram(env,'sendMessage',{chat_id:s.recipient,text:lines.join('\n'),disable_notification:quiet(now)});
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
