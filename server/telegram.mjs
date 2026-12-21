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
 if(res.status===403||data.error_code===403)throw Error('blocked');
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
   if(/^\/(start|help)(?:@AllianceBattleGameBot)?(?: |$)/i.test(m.text||'')){
    const code=(m.from.language_code||'').split('-')[0],lang=['ru','uk'].includes(code)?code:'en',tr=k=>translate(k,lang);
    const text=/^\/help/i.test(m.text)?['Развивайте базу и собирайте армию.','Начните с заданий и улучшите штаб.','На карте захватывайте точки вместе с союзниками.'].map(tr).join('\n'):tr('Добро пожаловать в Alliance Battle!');
    await telegram(env,'sendMessage',{chat_id:sender,text,reply_markup:{inline_keyboard:[[{text:tr('Играть'),web_app:{url:'https://mila445.github.io/alliance-battle/?base=2'}}]]}});
   }
   if(m.text==='/paysupport'&&env.PAY_SUPPORT)await telegram(env,'sendMessage',{chat_id:sender,text:env.PAY_SUPPORT});
   if(m.text?.startsWith('/news ')&&String(sender)===env.ADMIN_TELEGRAM_ID&&Number.isInteger(update.update_id)){
    const text=m.text.slice(6).trim().slice(0,900);
    if(text)await publish({text,seq:update.update_id});
   }
  }
  return new Response('ok');
 }catch{return new Response('retry',{status:503})}
}
const messages={capture:'Сбор закончен, армия возвращается',lost:'Оборона прорвана',repelled:'Атака отбита',protected:'Щит защитил базу',build:'Стройка завершена',hire:'Войска наняты',tank:'Резервуары заполнены',warehouse:'Склад заполнен',streak:'До сброса серии осталось 3 часа',study:'Исследование завершено',heal:'Лечение завершено'};
const kyiv=new Intl.DateTimeFormat('en-GB',{timeZone:'Europe/Kyiv',hour:'2-digit',minute:'2-digit',hourCycle:'h23'});
export function remind(s,now){
 if(s.notify&&s.streak&&s.lastDay===s.day-1&&s.warned!==s.day&&kyiv.format(now)>='21:00'){
  s.warned=s.day;s.notices.push({kind:'streak',t:now});
 }
}
function quiet(now){
 const hour=+kyiv.format(now).slice(0,2);
 return hour<8;
}
const category=k=>({lost:'attack',repelled:'attack',protected:'attack',tank:'storage',warehouse:'storage'})[k]||k;
const allowed=(s,n)=>s.noticePrefs?.[n.kind==='incoming'?'attack':category(n.kind)]!==false;
const urgent=k=>['attack','incoming'].includes(k);
const dueAt=(s,k)=>(s.sentAt?.[k]??-Infinity)+1800000;
export async function deliver(s,env,now){
 if(s.botBlocked||!s.notify||!s.recipient||!env.BOT_TOKEN||env.SEND_NOTICES!=='true')return;
 s.notices=s.notices.filter(n=>allowed(s,n)&&(n.kind==='incoming'?n.end>now:now-n.t<43200000&&messages[n.kind]));
 const ready=s.notices.filter(n=>dueAt(s,category(n.kind))<=now&&(urgent(category(n.kind))||!quiet(now)));
 if(!ready.length)return;
 const tr=k=>translate(k,s.language);
 const lines=[...new Set(ready.map(n=>n.kind==='incoming'?tr('До атаки на базу, мин')+' · '+Math.ceil((n.end-now)/60000):
  tr(messages[n.kind])+(n.who?' · '+n.who+' · '+tr('Потери')+' '+n.losses:'')))];
 try{await telegram(env,'sendMessage',{chat_id:s.recipient,text:lines.join('\n'),disable_notification:quiet(now)})}
 catch(e){if(e.message!=='blocked')throw e;s.botBlocked=true;s.notices=[];return}
 for(const n of ready)(s.sentAt??={})[category(n.kind)]=now;
 s.notices=s.notices.filter(n=>!ready.includes(n));s.lastSent=now;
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
  if(!allowed(s,n))continue;
  if(n.kind==='incoming'?n.end<=now:now-n.t>=12*3600000)continue;
  let due=Math.max(now+15000,dueAt(s,category(n.kind)));
  if(!urgent(category(n.kind))&&quiet(due)){
   const [h,m]=kyiv.format(due).split(':').map(Number);
   due+=(((8-h+24)%24)*60-m)*60000;
  }
  next.push(due);
 }
 return next.length?Math.max(now+15000,Math.min(...next)):null;
}
