import assert from 'node:assert/strict';
import {CONFIG,migrate,settle,view} from '../domain/engine.mjs';
import {webhook,refund,prices,payment,invoice,remind,deliver,nextAlert} from '../server/telegram.mjs';
const env={BOT_TOKEN:'test',WEBHOOK_SECRET:'local',ADMIN_TELEGRAM_ID:'1',PAY_SUPPORT:'test',SEND_NOTICES:'true',XTR_PRICES:JSON.stringify(CONFIG.packs.map((_,i)=>i+1))};
const now=Date.UTC(2026,11,19,19),s=migrate(null,now,false);
settle(s,now);
const calls=[];
globalThis.fetch=async(url,req)=>{
 calls.push([url.split('/').at(-1),JSON.parse(req.body)]);
 return Response.json({ok:true,result:'https://t.me/$example'});
};
CONFIG.SHOWCASE=true;
assert.equal(prices(env),null);
CONFIG.SHOWCASE=false;
assert.equal(prices({...env,XTR_PRICES:'[]'}),null);
assert.equal(await invoice(s,'g:guest',0,env,now),null);
assert.equal(await invoice(s,'tg:1',1,env,now),'https://t.me/$example');
const order=calls.at(-1)[1];
assert.equal(order.currency,'XTR');assert.equal(order.prices.length,1);
const p={id:'query',from:{id:1},currency:'XTR',invoice_payload:order.payload,total_amount:2};
assert(!payment(s,'tg:2',p,true,now));
assert(!payment(s,'tg:1',{...p,total_amount:1},true,now));
assert(!payment(s,'tg:1',p,true,now+1000000));
const send=(u,secret='local')=>webhook(new Request('https://server/telegram',{method:'POST',headers:{'X-Telegram-Bot-Api-Secret-Token':secret},body:JSON.stringify(u)}),env,(id,{check,p})=>({ok:payment(s,id,p,check,now)}),msg=>calls.push(['publish',msg]));
assert.equal((await send({pre_checkout_query:p},'bad')).status,403);
await send({pre_checkout_query:p});
assert.equal(calls.at(-1)[1].ok,true);assert.equal(s.tokens,0);
const receipt={message:{from:p.from,successful_payment:{...p,telegram_payment_charge_id:'charge'}}};
await send(receipt);await send(receipt);
assert.equal(s.tokens,102);
await invoice(s,'tg:1',0,env,now);
const other={...p,invoice_payload:calls.at(-1)[1].payload,total_amount:1};
await send({pre_checkout_query:other});
await send({message:{from:p.from,successful_payment:{...other,telegram_payment_charge_id:'second'}}});
assert.equal(s.tokens,152);
// Удваивается только пачка 5000 и только один раз.
const top=CONFIG.packs.length-1,buy=async(index,charge)=>{
 await invoice(s,'tg:1',index,env,now);
 const q={...p,invoice_payload:calls.at(-1)[1].payload,total_amount:index+1};
 await send({pre_checkout_query:q});
 const before=s.tokens;await send({message:{from:p.from,successful_payment:{...q,telegram_payment_charge_id:charge}}});
 return s.tokens-before;
};
assert(view(s).shop.first);
assert.equal(await buy(top,'top1'),12000);assert(!view(s).shop.first);
assert.equal(await buy(top,'top2'),6000);
// Возврат: один раз, чужой и несуществующий чек не проходят.
{
 const before=s.tokens;
 assert.equal((await refund(s,'tg:1','top2',env,now)).taken,6000);
 assert.equal(calls.at(-1)[0],'refundStarPayment');assert.equal(s.tokens,before-6000);
 assert((await refund(s,'tg:1','top2',env,now)).error);assert((await refund(s,'tg:1','constructor',env,now)).error);
 assert.equal(s.tokens,before-6000);
}
// До запуска пробная покупка открыта только владельцу и только на маленькую пачку.
CONFIG.SHOWCASE=true;
{
 const demo=migrate(null,now,true);
 assert.equal(prices(env,'tg:2'),null);assert.deepEqual(prices(env,'tg:1'),[1,0,0,0,0,0,0]);
 assert.equal(await invoice(demo,'tg:2',0,env,now),null);assert.equal(await invoice(demo,'tg:1',3,env,now),null);
 assert(await invoice(demo,'tg:1',0,env,now));
}
CONFIG.SHOWCASE=false;
for(const id of [2,1])await send({message:{from:{id},chat:{type:'private'},text:'/news hello'},update_id:id});
assert.equal(calls.filter(([m])=>m==='publish').length,1);
s.recipient='1';s.language='uk';s.streak=2;s.lastDay=s.day-1;
remind(s,now);remind(s,now);assert.equal(s.notices.length,1);
await deliver(s,env,now);assert.match(calls.at(-1)[1].text,/години/);
{const n=calls.length;await deliver({...s,mute:['army'],alertAt:0,sentAt:0,notices:[{kind:'hire',t:now}]},env,now);assert.equal(calls.length,n)} // выключенный вид уведомлений не приходит
s.notices.push({kind:'hire',t:now});await deliver(s,env,now+1000);assert.equal(s.notices.length,1);
assert(nextAlert(s,view(s),now)>now);
s.notify=false;await deliver(s,env,now+700000);assert.equal(s.notices.length,1);
console.log('OK: isolated test invoices, amount and sender checks, duplicate payments, owner news and opt-out');

const night=Date.UTC(2026,11,19,21),alert={...s,notify:true,lastSent:0,notices:[{kind:'build',t:night}]};
const sent=calls.length;
await deliver(alert,env,night);assert.equal(calls.length,sent);
alert.notices.push({kind:'incoming',t:night,end:night+600000});
await deliver(alert,env,night);assert.equal(calls.length,sent+1);
assert(calls.at(-1)[1].disable_notification);assert.match(calls.at(-1)[1].text,/10/);
console.log('OK: quiet hours and grouped attack warning');
