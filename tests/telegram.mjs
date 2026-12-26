import {drop,roll} from '../server/boxes.mjs';
import {giftWords} from '../server/bot-texts.mjs';
let members=500,status='member',posts=100;
import {DatabaseSync} from 'node:sqlite';
import {registry} from '../server/world.mjs';
import assert from 'node:assert/strict';
import {CONFIG,migrate,settle,view} from '../domain/engine.mjs';
import {webhook,refund,prices,payment,invoice,remind,deliver,nextAlert} from '../server/telegram.mjs';
const env={BOT_TOKEN:'test',WEBHOOK_SECRET:'local',ADMIN_TELEGRAM_ID:'1',PAY_SUPPORT:'test',SEND_NOTICES:'true',XTR_PRICES:JSON.stringify(CONFIG.packs.map((_,i)=>i+1))};
const now=Date.UTC(2026,11,19,19),s=migrate(null,now,false);
settle(s,now);
const calls=[];
globalThis.fetch=async(url,req)=>{
 calls.push([url.split('/').at(-1),JSON.parse(req.body)]);
 const method=url.split('/').at(-1);
 return Response.json({ok:true,result:method==='getChatMemberCount'?members:method==='getChat'?{title:'Чат Куна',username:'kunchat'}:method==='getChatAdministrators'?[{status:'creator',user:{id:301}}]:method==='getChatMember'?{status:JSON.parse(req.body).user_id===301?'creator':status}:method==='sendMessage'?{message_id:++posts}:'https://t.me/$example'});
};
CONFIG.LAUNCH=false;CONFIG.SHOWCASE=true;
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
// Команды бота: условия, поддержка с ответом владельца, удаление аккаунта с подтверждением.
{
 const base=new DatabaseSync(':memory:'),store={sql:{exec:(q,...a)=>{if(!a.length&&/;\s*\S/.test(q)){base.exec(q);return {toArray:()=>[]}}const x=base.prepare(q).all(...a);return {toArray:()=>x}}},transactionSync:f=>f()};
 base.exec('CREATE TABLE boxes(chat TEXT PRIMARY KEY,lang TEXT,next INTEGER,post INTEGER,prize TEXT,n INTEGER,taker TEXT,done INTEGER)'); // таблица прошлого выпуска
 const erased=[],tell=u=>webhook(new Request('https://server/telegram',{method:'POST',headers:{'X-Telegram-Bot-Api-Secret-Token':'local'},body:JSON.stringify(u)}),env,null,null,async(id,path)=>{erased.push([id,path]);return {ok:true}},async d=>registry(store,d,Date.now()),p=>later.push(p)),later=[];
 const from={id:77,language_code:'uk',username:'taras'},chat={type:'private'},last=()=>calls.at(-1)[1];
 const say=(text,extra)=>tell({message:{from,chat,text,...extra}});
 await say('/start');assert.equal(last().reply_markup.inline_keyboard.length,3); // самое первое — язык
 const pick=(from,l)=>tell({callback_query:{id:'q',from,data:'lang:'+l,message:{message_id:3,chat}}});
 await pick(from,'en');assert.match(calls.at(-2)[1].caption,/Commander/);assert.match(calls.at(-2)[1].reply_markup.inline_keyboard[0][0].web_app.url,/lang=en$/);
 await pick(from,'uk');await say('/start');assert.equal(calls.at(-2)[0],'sendPhoto');assert.equal(calls.at(-2)[1].reply_markup.inline_keyboard[1].length,2);assert.equal(last().reply_markup.keyboard.length,6);
 for(const c of ['terms','privacy']){await say('/'+c);assert.match(last().reply_markup.inline_keyboard[0][0].url,new RegExp(c+'.html\\?lang=uk'))}
 await say('/start terms');assert.match(last().reply_markup.inline_keyboard[0][0].url,/terms/);
 await say('/paysupport');assert.match(last().text,/@BotSupport/);assert(last().reply_markup.force_reply);
 await say('Де жетони?',{reply_to_message:{from:{is_bot:true},text:last().text}});
 const ticket=calls.at(-2)[1];assert.equal(ticket.chat_id,'1');assert.match(ticket.text,/^Оплата от игрока @taras/);assert.match(ticket.text,/#77-uk$/);
 await say('Ще раз',{reply_to_message:{from:{is_bot:true},text:'Підтримка «Alliance Battle». Дайте відповідь на це повідомлення: опишіть питання одним текстом, ми передамо його власнику гри.'}});assert.match(last().text,/за хвилину/);
 await tell({message:{from:{id:1},chat,text:'Уже выдал',reply_to_message:{from:{is_bot:true},text:ticket.text}}});
 assert.equal(calls.at(-2)[1].chat_id,77);assert.match(calls.at(-2)[1].text,/Уже выдал/);
 const n=calls.length;await tell({message:{from:{id:5},chat,text:'взлом',reply_to_message:{from:{is_bot:true},text:ticket.text}}});assert.equal(calls.length,n); // чужой от имени поддержки не ответит
 await say('/delete');assert.equal(erased.length,0);
 await tell({callback_query:{id:'q',from,data:'keep',message:{chat,message_id:1}}});assert.equal(erased.length,0);
 await tell({callback_query:{id:'q',from,data:'erase',message:{chat,message_id:1}}});assert.deepEqual(erased,[['tg:77','erase']]);
 // Без «Ответить»: сначала бот спрашивает, после /support принимает обычный текст.
 const loose=async text=>tell({message:{from:{id:78,language_code:'ru',first_name:'Игрок'},chat,text}});
 await loose('привет');assert.match(last().text,/Поддержка/);assert(last().reply_markup.force_reply);
 await loose('/support');await loose('проверка');assert.match(calls.at(-2)[1].text,/^Вопрос от игрока[\s\S]*проверка[\s\S]*#78-ru$/);assert.match(last().text,/Передали/);
 // Клавиатура и баги: без группы — владельцу, с группой — туда, ответ из группы доходит игроку без его ID в тексте.
 const chatId=-100500,bug={id:90,language_code:'ru',username:'olya'},own={id:1,language_code:'ru'},own1=own;
 const write=(from,text,extra)=>tell({message:{from,chat,text,...extra}}),group=(from,text,extra)=>tell({message:{message_id:5,from,chat:{id:chatId,type:'supergroup'},text,...extra}});
 await write(own,'/start');await pick(own,'ru');assert.match(last().reply_markup.inline_keyboard[0][0].url,/startgroup=bugs/);assert.equal(calls.at(-2)[1].reply_markup.keyboard.length,8);
 await write(bug,'🎮 Играть');assert(last().reply_markup.inline_keyboard[0][0].web_app);
 {const n=calls.length;await write(bug,'📌 Группа для багов');assert.equal(calls.length,n)}
 await write(bug,'🐞 Сообщить о баге');await write(bug,'Не строится качалка');
 assert.equal(calls.at(-2)[1].chat_id,'1');assert.match(calls.at(-2)[1].text,/Баг №1[\s\S]*@olya[\s\S]*качалка[\s\S]*не выбрана/);
 {const n=calls.length;await group(bug,'/bugs@AllianceBattleGameBot');assert.equal(calls.length,n)} // чужой группу не назначит
 await group(own,'/start@AllianceBattleGameBot bugs');assert.match(last().text,/^Готово/);
 bug.id=91;await write(bug,'/bug');await write(bug,undefined,{photo:[{file_id:'s'},{file_id:'big'}],caption:'Чёрный экран'});
 const post=calls.at(-2);assert.equal(post[0],'sendPhoto');assert.equal(post[1].photo,'big');assert.equal(post[1].chat_id,String(chatId));assert(!post[1].caption.includes('91'));
 const reply={reply_to_message:{from:{is_bot:true},caption:post[1].caption}};
 {const n=calls.length;await group({id:55},'Я админ, верьте',reply);assert.equal(calls.filter(([,x])=>x?.chat_id===91&&/верьте/.test(x.text||'')).length,0);assert(calls.length<=n+1)}
 await group(own,'Исправили',reply);assert.equal(calls.at(-2)[1].chat_id,91);assert.match(calls.at(-2)[1].text,/Исправили/);
 await tell({message:{message_id:6,from:own,chat:{id:chatId,type:'group'},migrate_to_chat_id:-100777}});assert.equal(registry(store,{op:'bugs'},1).chat,'-100777');
 // Подарки для чата: 500 участников, только администратор, первый забирает, раз в сутки, без игры — отказ.
 await write(bug,'🎁 Подарки для чата');assert.match(last().reply_markup.inline_keyboard[0][0].url,/startgroup=gifts/);assert.match(last().text,/3 общих[\s\S]*250 стали/);assert.doesNotMatch(last().text,/%/);
 await write(bug,'📋 Список команд');assert.match(last().text,/\/paysupport/);assert.doesNotMatch(last().text,/\/ban/);
 members=499;status='administrator';await group({id:301,language_code:'uk'},'/gifts');assert.match(last().text,/500/);
 members=500;status='member';await group({id:200},'/start@AllianceBattleGameBot gifts');assert.match(last().text,/only the group owner/i);
 {const real=globalThis.fetch,crew=[{status:'creator',user:{id:301}},{status:'administrator',user:{id:200}}];
  globalThis.fetch=(url,req)=>url.endsWith('getChatAdministrators')?Response.json({ok:true,result:crew}):real(url,req);
  const boxes=()=>base.prepare('SELECT count(*) AS n FROM boxes').get().n,hidden=()=>tell({message:{message_id:7,from:{id:1087968824,is_bot:true},sender_chat:{id:chatId},chat:{id:chatId,type:'supergroup'},text:'/giftsoff'}});
  await group({id:200,language_code:'uk'},'/gifts');assert.match(last().text,/лише власник/);assert.equal(boxes(),0);
  await group({id:301,language_code:'uk'},'/gifts@AllianceBattleGameBot');assert.match(last().text,/Готово/);assert.equal(boxes(),1);
  await group({id:200,language_code:'uk'},'/giftsoff');assert.equal(boxes(),1,'администратор не выключит');
  crew[1].is_anonymous=true;await hidden();assert.equal(boxes(),1);
  crew[0].is_anonymous=true;await hidden();assert.equal(boxes(),1);crew[1].is_anonymous=false;await hidden();assert.equal(boxes(),0,'анонимный создатель узнан');
  await group({id:301,language_code:'uk'},'/gifts');globalThis.fetch=real;}
 let clock=Date.now();const ask=d=>registry(store,{op:'boxes',...d},clock);
 const next=await drop(env,ask,clock);assert.equal(next,clock+3600000);assert.equal(last().reply_markup.inline_keyboard[0][0].callback_data,'box');
 assert.deepEqual(ask({act:'due'}).list,[]);
 const box=ask({act:'off',chat:0})&&base.prepare('SELECT * FROM boxes').get();
 const tap=async id=>{await tell({callback_query:{id:'q',from:{id,first_name:'Гравець'},data:'box',message:{message_id:box.post,chat:{id:chatId,type:'supergroup'}}}})};
 const popup=()=>calls.filter(([m])=>m==='answerCallbackQuery').at(-1)[1];
 await tap(300);assert.match(popup().text,/реєстрації/);assert(popup().show_alert);
 for(const id of [301,302])registry(store,{op:'sync',id:'tg:'+id,pid:'p'+id,name:'P'+id,might:1,builds:[]},1);
 await Promise.all([tap(301),tap(302)]);assert.equal(erased.filter(e=>e[1]==='gift').length,1);
 assert.equal(calls.filter(([m])=>m==='editMessageText').length,1);
 const winner=base.prepare('SELECT account FROM boxers').get().account;
 clock+=3600000;await drop(env,ask,clock);box.post=base.prepare('SELECT post FROM boxes').get().post;
 await tap(+winner.slice(3));assert.match(popup().text,/Ви вже брали/);assert.equal(erased.filter(e=>e[1]==='gift').length,1);
 for(const [,x] of calls)if(x?.show_alert)assert(x.text.length<=200);
 {const n={};for(let i=0;i<1000;i++){const [k]=roll((i+.5)/1000);n[k]=(n[k]||0)+1}assert.deepEqual(n,{'any:300':460,'any:3600':220,'shield:3600':180,'shield:36000':80,relocate:40,tokens:15,steel:5})}
 // Создатель чата: один подарок в сутки; чужому и повтору отказ. Маленькую группу включает только владелец игры.
 {const own=id=>tell({callback_query:{id:'q',from:{id,language_code:'ru'},data:'bonus',message:{message_id:1,chat:{id,type:'private'}}}}),given=()=>erased.filter(e=>e[1]==='gift').length,n=given();
  await own(302);assert.match(popup().text,/для создателя/);assert.equal(given(),n);
  await own(301);assert.match(popup().text,/^Ваше/);assert.equal(given(),n+1);await own(301);assert.match(popup().text,/уже получили/);assert.equal(given(),n+1);
  members=3;await group(own1,'/gifts');assert.match(last().text,/проверочную/);assert.deepEqual(registry(store,{op:'boxes',act:'mine',account:'tg:301'},1).chats,[]);
  const p=posts;clock+=3600000;await drop(env,ask,clock);assert(base.prepare('SELECT post FROM boxes').get().post>p);members=500;}
 // Статистика владельца: числа, вкладки, посторонний её не откроет.
 {
  const T=Date.now(),H=3600000,sync=(id,hq,at)=>registry(store,{op:'sync',id:'tg:'+id,pid:'s'+id,name:'S'+id,might:1,builds:[],hq},at);
  sync(401,1,T-10*H);sync(401,2,T-8*H);sync(401,3,T-4*H);sync(402,1,T-6*H);sync(402,2,T-2*H);sync(403,5,T-H);sync(403,6,T);sync(402,2,T);
  for(const [c,stars] of [['a',50],['b',250],['a',50]])registry(store,{op:'stats',act:'sale',charge:c,account:'tg:401',stars,amount:1},T-H);
  registry(store,{op:'stats',act:'refund',charge:'a'},T);
  registry(store,{op:'sync',id:'g:guest1234',pid:'gst',name:'Гость',might:1,builds:[],hq:9},T);
  await write(bug,'📊 Статистика');assert.doesNotMatch(last().text||'',/Сейчас в игре/);
  await write(own,'📊 Статистика');assert.match(last().text,/Сейчас в игре: 2\n/);assert.match(last().text,/без Telegram: 1/);assert.match(last().text,/Всего игроков: 5\n/);
  const tab=(name,id=1)=>tell({callback_query:{id:'q',from:{id},data:'st:'+name+':0',message:{message_id:9,chat:{id,type:'private'}}}});
  await tab('sales');assert.match(last().text,/За всё время: 250 ⭐ · 1 шт/);assert.match(last().text,/Возвраты: 1 на 50/);
  await tab('growth');assert.match(last().text,/Штаб 2 — 3 ч \(игроков: 2\)/);assert.match(last().text,/Штаб 3 — 6 ч/);assert.doesNotMatch(last().text,/Штаб 6 — \d+ (ч|мин)/);
  await tell({my_chat_member:{from:{id:5},chat:{id:-42,type:'group',title:'Новая'},new_chat_member:{status:'member'}}});
  await tab('rooms');assert.match(last().text,/Чат Куна · @kunchat/);
  // Рулетка: по умолчанию выключена, продажа отдельно, посторонний не переключит.
  await write(own,'🎡 Рулетка');assert.match(last().text,/Выключена/);
  await tab('wheelon',5);assert.equal(registry(store,{op:'wheel',act:'get'},T).on,false);
  await tab('wheelon');assert.match(last().text,/🟢 Включена/);assert.match(last().text,/Продажа прокрутов: 🔴/);
  await tab('saleon');assert.deepEqual(registry(store,{op:'wheel',act:'get'},T),{on:true,sale:true,lucky:0});
  // Час удачи: ровно час, повторное нажатие не продлевает, кончается сам, посторонний не включит.
  await tab('luckyon',5);assert.equal(registry(store,{op:'wheel',act:'get'},T).lucky,0);
  await tab('luckyon');const end=registry(store,{op:'wheel',act:'get'},T).lucky;assert(end>0);assert.match(last().text,/Час удачи/);
  await tab('luckyon');assert.equal(registry(store,{op:'wheel',act:'get'},T).lucky,end);assert.equal(registry(store,{op:'wheel',act:'get'},end).lucky,0);assert.equal(registry(store,{op:'wheel',act:'get'},end-1).lucky,end);
  // Зима для всех: включает и выключает только владелец.
  await tab('snowon',5);assert(!registry(store,{op:'wheel',act:'get'},T).snow);await tab('snowon');assert.equal(registry(store,{op:'wheel',act:'get'},T).snow,true);assert.match(last().text,/Включена для всех/);await tab('snowoff');assert(!registry(store,{op:'wheel',act:'get'},T).snow);assert.match(last().text,/выключена/);
  await tab('luckyoff');assert.equal(registry(store,{op:'wheel',act:'get'},T).lucky,0);
  await tab('wheeloff');await tab('saleoff');assert.deepEqual(registry(store,{op:'wheel',act:'get'},T),{on:false,sale:false,lucky:0});
  // Выдача прокрутов кнопкой: только владелец, один вопрос — одна выдача.
  {
   const press=(data,id=1)=>tell({callback_query:{id:'q',from:{id},data,message:{message_id:77,chat:{id,type:'private'}}}}),gifts=()=>erased.filter(e=>e[1]==='gift').length,n=gifts();
   await tab('wheel');assert(JSON.stringify(last().reply_markup).includes('sp:ask'));
   await press('sp:3:tg:401',5);assert.equal(gifts(),n,'посторонний не выдаст');
   await press('sp:ask');assert.equal(last().reply_markup.force_reply,true);const question=last().text;
   const answer=text=>tell({message:{from:own,chat:{id:1,type:'private'},text,reply_to_message:{text:question}}});
   await answer('Никто');assert.match(last().text,/не найден/);
   await answer('@S401');assert.match(last().text,/S401/);assert(JSON.stringify(last().reply_markup).includes('sp:10:tg:401'));assert.equal(gifts(),n,'до выбора числа ничего не выдано');
   await press('sp:10:tg:401');assert.equal(gifts(),n+1);assert.equal(erased.at(-1)[0],'tg:401');assert.match(last().text,/Выдано: S401 · прокрутов 10/);
   await press('sp:-5:tg:401',5);assert.equal(gifts(),n+1,'посторонний не заберёт');
   await press('sp:-all:tg:401');assert.equal(gifts(),n+2);assert.match(last().text,/Забрал у S401/);
   await press('sp:take:tg:401');assert.match(last().text,/Прокрутов сейчас/);assert.equal(gifts(),n+2);
   await press('sp:999:tg:401');await press('sp:-999:tg:401');await press('sp:no');assert.equal(gifts(),n+2);
  }
  // Пропуск в чат: новичка просим построить базу, администраторов и своих не трогаем.
  {
   const {forget,timing,welcome,sweep}=await import('../server/gate.mjs'),room={id:-100900,type:'supergroup',username:'kunchat',title:'Чат'},real=globalThis.fetch;let right=true,crew=true,broken=null;
   globalThis.fetch=async(url,req)=>{
    const method=url.split('/').at(-1),b=JSON.parse(req.body);
    if(method==='getChatMember'){calls.push([method,b]);return Response.json({ok:true,result:b.user_id===null?{status:'administrator',can_delete_messages:right}:{status:b.user_id===600?'administrator':'member'}})}
    if(method==='getChatAdministrators'&&!crew){calls.push([method,b]);return Response.json({ok:false,description:'Too Many Requests'})}
    if(method==='deleteMessage'&&broken){calls.push([method,b]);return Response.json({ok:false,description:broken})}
    return real(url,req);
   };
   let no=100;const post=(id,text,extra)=>tell({message:{message_id:++no,from:{id,first_name:'<b>Оля</b>',language_code:'ru'},chat:room,text,...extra}}),since=async f=>{const n=calls.length;await f();return calls.slice(n).map(([m,x])=>[m,x])};
   assert.deepEqual(await since(()=>post(610,'привет')),[],'пропуск выключен — бот молчит');
   assert.deepEqual(await since(()=>post(610,'/gate')).then(x=>x.filter(([m])=>m==='sendMessage')),[],'обычный участник не включит');
   assert.deepEqual(await since(()=>post(600,'/gate')).then(x=>x.filter(([m])=>m==='sendMessage')),[],'и администратор чата не включит: только владелец');
   await tell({message:{message_id:99,from:{id:1087968824,is_bot:true},sender_chat:{id:room.id},chat:room,text:'/gate'}});assert.match(last().text,/от имени группы/);
   right=false;await post(1,'/gate');assert.match(last().text,/Удаление сообщений/);
   right=true;await post(1,'/gate@AllianceBattleGameBot');assert.match(last().text,/^Готово/);
   let did=await since(()=>post(610,'привет'));
   assert.equal(did.find(([m])=>m==='deleteMessage')[1].message_id,no);const ask=did.find(([m])=>m==='sendMessage')[1];
   assert.match(ask.text,/>bОля\/b<\/a>, в этом чате/);assert.match(ask.reply_markup.inline_keyboard[0][0].url,/\?start=g_m100900$/);
   did=await since(()=>post(610,'ещё'));assert.deepEqual(did.map(([m])=>m),['deleteMessage'],'второй раз не повторяем просьбу');
   assert.deepEqual(await since(()=>post(301,'я создатель')).then(x=>x.filter(([m])=>/delete|send/.test(m))),[]);
   assert.equal((await since(()=>post(77,'запускал бота, базы нет')))[0][0],'deleteMessage','одного «Старта» мало');
   assert.deepEqual(await since(()=>post(136817688,'канал',{sender_chat:{id:-5}})),[]);
   for(const x of [{new_chat_members:[{id:611}]},{boost_added:{}},{video_chat_started:{}},{forum_topic_created:{}}])assert.deepEqual(await since(()=>post(611,undefined,x)),[],'служебные записи не трогаем');
   // «Старт» по кнопке: объясняем и ждём базу; база появилась — зовём обратно.
   const press=()=>since(()=>tell({message:{from:{id:610,language_code:'ru'},chat:{id:610,type:'private'},text:'/start g_m100900'}}));
   did=await press();
   const step=did.filter(([m])=>m==='sendMessage').at(-1)[1];assert.match(step.text,/Остался один шаг/);assert.match(step.reply_markup.inline_keyboard[0][0].web_app.url,/base=2&lang=ru/);
   assert.equal((await since(()=>post(610,'а теперь?')))[0][0],'deleteMessage');
   const sync=id=>registry(store,{op:'sync',id:'tg:'+id,pid:'g'+id,name:'G'+id,might:1,builds:[]},Date.now());
   assert.deepEqual({...sync(610).guest},{lang:'ru',name:'kunchat'});assert.equal(sync(610).guest,undefined,'сообщаем один раз');
   await welcome(env,'tg:610',{lang:'ru',name:'kunchat'});assert.match(last().text,/База построена/);assert.equal(last().reply_markup.inline_keyboard[0][0].url,'https://t.me/kunchat');
   assert.deepEqual(await since(()=>post(610,'спасибо')),[]);
   did=await press();assert(did.some(([m,x])=>m==='sendMessage'&&/База построена/.test(x.text)));
   const calm=()=>base.exec('UPDATE gates SET at=0');
   // Просьба, команда и ответ на неё исчезают через минуту.
   forget();calm();await post(614,'раз');
   {const T=Date.now(),ask=(d,at=T)=>registry(store,{op:'sweep',...d},at),n=posts,left=()=>base.prepare('SELECT count(*) AS n FROM sweeps').get().n;
    assert(left()>=4);assert.deepEqual(ask({act:'due'},T+50000).list,[]);assert(ask({act:'next'}).at<=T+60000);
    did=await since(()=>sweep(env,d=>ask(d,T+61000)));assert(did.some(([m,x])=>m==='deleteMessage'&&x.message_id===n&&x.chat_id===room.id));assert.equal(left(),0);assert.equal(ask({act:'next'}).at,null);
    ask({act:'add',chat:room.id,list:[5]});broken='Too Many Requests: retry after 9';await sweep(env,d=>ask(d,T+61000));assert.equal(left(),1,'повторим позже');
    broken='Bad Request: message to delete not found';await sweep(env,d=>ask(d,T+99000));assert.equal(left(),0);broken=null;}
   forget();did=await since(()=>post(615,'два'));assert.equal(did.filter(([m])=>m==='sendMessage').length,0,'другой сервер не частит');
   forget();calm();did=await since(()=>post(616,'в теме',{is_topic_message:true,message_thread_id:7}));assert.equal(did.find(([m])=>m==='sendMessage')[1].message_thread_id,7);
   forget();crew=false;assert.deepEqual(await since(()=>post(612,'x')).then(x=>x.filter(([m])=>/delete|send/.test(m))),[],'не знаем администраторов — не удаляем');crew=true;
   // Telegram просит подождать — удаляем чуть позже.
   forget();broken='Too Many Requests: retry after 1';timing.second=1;later.length=0;did=await since(async()=>{await post(612,'x');broken=null;await Promise.all(later)});assert.equal(did.filter(([m])=>m==='deleteMessage').length,2);
   const on=()=>registry(store,{op:'gate',act:'look',chat:room.id,account:'tg:1'},Date.now()).on;
   broken="Bad Request: message can't be deleted";forget();await post(613,'x');assert(on());assert.doesNotMatch(last().text||'',/забрали право/);
   right=false;forget();await post(613,'x');assert.match(last().text,/забрали право/);assert(on(),'права забрали — пропуск не слетает');
   forget();assert(!(await since(()=>post(613,'x'))).some(([m])=>m==='sendMessage'),'жалуемся не чаще раза в 6 часов');
   right=true;broken=null;forget();assert((await since(()=>post(613,'x'))).some(([m])=>m==='deleteMessage'),'права вернули — работает сам');
   await tell({my_chat_member:{chat:room,from:{id:600},new_chat_member:{status:'kicked'}}});assert(on());
   for(const id of [600,301,613])await post(id,'/gateoff');assert(on(),'выключает только владелец игры');
   // Прошлый выпуск: таблица без новых колонок продолжает работать.
   {const old=new DatabaseSync(':memory:'),st={sql:{exec:(q,...a)=>{if(!a.length&&/;\s*\S/.test(q)){old.exec(q);return {toArray:()=>[]}}const x=old.prepare(q).all(...a);return {toArray:()=>x}}},transactionSync:f=>f()};
    old.exec("CREATE TABLE gates(chat TEXT PRIMARY KEY,lang TEXT,name TEXT,post INTEGER,who TEXT);CREATE TABLE starts(account TEXT PRIMARY KEY,at INTEGER,off INTEGER);INSERT INTO gates VALUES('-1','ru','kun',5,'tg:9')");
    assert.deepEqual(registry(st,{op:'gate',act:'look',chat:-1,account:'tg:9'},Date.now()),{on:true,lang:'ru',pass:false});assert(registry(st,{op:'gate',act:'ask',chat:-1},Date.now()).ok);assert(registry(st,{op:'gate',act:'lost',chat:-1},Date.now()).ok);}
   await post(1,'/gateoff');assert.match(last().text,/писать в чат снова могут все/);
   globalThis.fetch=real;forget();
  }
  // Приглашения: новичок по ссылке, засчёт на нужном штабе один раз, старый игрок и своя ссылка не считаются.
  {
   const host='11111111-2222-3333-4444-555555555555',R=(d,at=T)=>registry(store,{op:'invite',...d},at),S=(id,hq,pid='z'+id)=>registry(store,{op:'sync',id:'tg:'+id,pid,name:'Z'+id,might:1,builds:[],hq},T);
   S(500,3,host);
   const start=(id,ref)=>tell({message:{from:{id,language_code:'ru'},chat:{id,type:'private'},text:'/start '+ref}});
   await start(501,'r_'+host);await start(500,'r_'+host);await start(401,'r_'+host);await start(502,'r_нет');await start(503,'r_99999999-2222-3333-4444-555555555555');
   assert.deepEqual(R({act:'circle',pid:host}),{total:1,done:0,list:[]});
   assert.deepEqual(R({act:'mark',account:'tg:501',host}),{no:'again'});
   assert.equal(S(501,5).invited,undefined);assert.equal(S(501,6).invited,'tg:500');assert.equal(S(501,7).invited,undefined,'второй раз не считаем');
   const mine=S(500,3,host).invites;assert.equal(mine.done,1);assert.deepEqual(mine.list.map(f=>[f.name,f.ok,f.hq]),[['Z501',true,7]]);assert.doesNotMatch(JSON.stringify(mine),/tg:/);
   await tab('players');assert.match(last().text,/По ссылкам друзей пришли: 1 · доросли до штаба 6: 1/);
   registry(store,{op:'erase',pid:'z501',id:'tg:501'},T);assert.deepEqual(R({act:'circle',pid:host}),{total:1,done:1,list:[]});
   assert.doesNotMatch(JSON.stringify(store.sql.exec('SELECT * FROM invites').toArray()),/tg:501/);
   registry(store,{op:'erase',pid:host,id:'tg:500'},T);assert.equal(R({act:'circle',pid:host}).total,0);
  }
  const n=calls.length;await tab('sales',5);assert.equal(calls.length,n+1);
 }
 for(const w of Object.values(giftWords))for(const v of [w.notOwner,w.ownGuest,w.ownRetry,w.ownWait(23,59),w.late('Х'.repeat(30)),w.late(),w.won(w.prize['any:3600']),w.mineAlready,w.guest,w.retry,w.wait(23,59)])assert(v.length<=200,v);
 await tell({my_chat_member:{from:{id:200},chat:{id:chatId,type:'supergroup'},new_chat_member:{status:'kicked'}}});assert.equal(ask({act:'next'}).at,null);
 { // Игрок закрыл бота: Telegram не должен слать нам то же самое снова и снова. Просьба подождать — повод повторить.
  const real=globalThis.fetch,hit=async description=>{globalThis.fetch=async()=>Response.json({ok:false,description},{status:400});try{return (await tell({message:{message_id:5,from:{id:777,language_code:'ru'},chat:{id:777,type:'private'},text:'/help'}})).status}finally{globalThis.fetch=real}};
  assert.equal(await hit('Forbidden: bot was blocked by the user'),200);assert.equal(await hit('Too Many Requests: retry after 3'),503);
 }
 { // Подарок с подписью: разбор команды, кнопка, личка игроку, бойцы.
 const {giftParts:g}=await import('../server/telegram.mjs');
 assert.deepEqual(g('Вася жетоны 50'),{who:'Вася',key:'tokens',unit:false,n:50,note:''});
 assert.deepEqual(g('Рота семь 7 стрелки 30\nИзвини за  неудобства'),{who:'Рота семь 7',key:'rifle',unit:true,n:30,note:'Извини за неудобства'});
 assert.equal(g('@olya Т-32 5').key,'10465');assert.equal(g('Вася ночной спецназ 4').key,'night');assert.equal(g('Вася any:3600 3 держи').key,'any:3600');assert.equal(g('Вася щитовик 2').unit,true);assert.equal(g('Вася shield:3600 2').key,'shield:3600');assert.equal(g('Вася слон 5'),null);assert.equal(g('Вася жетоны'),null);
 const sent=[],gave=[],real=globalThis.fetch;globalThis.fetch=async(u,o)=>{sent.push([String(u).split('/').at(-1),JSON.parse(o.body)]);return Response.json({ok:true,result:{}})};
 const tell=u=>webhook(new Request('https://server/telegram',{method:'POST',headers:{'X-Telegram-Bot-Api-Secret-Token':'local'},body:JSON.stringify(u)}),env,null,null,async(id,path,data)=>{gave.push([id,path,data]);return {ok:true}},async d=>d.op==='admin'?{user:{account:'tg:77',name:'Вася',might:5}}:d.op==='lang'?{lang:'en'}:{});
 const own={id:1,language_code:'ru'},chat={id:1,type:'private'},write=text=>tell({message:{message_id:3,from:own,chat,text}});
 await write('/gift');assert.match(sent.at(-1)[1].text,/жетоны 50[\s\S]*Извини/);await write('/gift Вася слон 5');assert.match(sent.at(-1)[1].text,/Не понял/);
 await write('/gift Вася стрелки 30 Извини за неудобства');const ask=sent.at(-1)[1],data=ask.reply_markup.inline_keyboard[0][0].callback_data;assert.match(ask.text,/Стрелок × 30[\s\S]*Подпись: Извини/);assert(new TextEncoder().encode(data).length<=64);assert.equal(gave.length,0);
 const press=(data,text,from=own)=>tell({callback_query:{id:'q',from,data,message:{chat,message_id:9,text}}});
 await press(data,ask.text,{id:5});assert.equal(gave.length,0,'чужой не выдаст');
 await press(data,ask.text);assert.deepEqual(gave[0],['tg:77','gift',{key:'rifle',n:30,unit:true,once:'y:9',from:'owner',note:'Извини за неудобства'}]);
 const dm=sent.find(([,b])=>b.chat_id===77)[1];assert.match(dm.text,/A gift from command[\s\S]*× 30[\s\S]*Извини за неудобства/);
 for(const w of ['10446','mg','Т-32','щитовик','бронеэвакуация','разведчик'].map(x=>x==='10446'?'медики':x)){await write('/gift Вася '+w+' 5000');const b=sent.at(-1)[1].reply_markup.inline_keyboard[0][0].callback_data;assert(new TextEncoder().encode(b).length<=64);const n=gave.length;await press(b,sent.at(-1)[1].text);assert.equal(gave.length,n+1,w);assert(gave.at(-1)[2].unit&&gave.at(-1)[2].quiet)}
 await write('/gift Вася жетоны 50');const n=sent.length;await press(sent.at(-1)[1].reply_markup.inline_keyboard[0][0].callback_data,sent.at(-1)[1].text);assert(!sent.slice(n).some(([,b])=>b.chat_id===77),'без подписи — молча');
 await write('/admin');assert(sent.at(-1)[1].text.length<4000);for(const c of ['player','troops','ban','unban','rename','renameclan']){await write('/'+c);assert.match(sent.at(-1)[1].text,/Пример/)}
 globalThis.fetch=real;console.log('OK: gift with a note, soldiers, command hints');
}
console.log('OK: bot commands, chat pass, invites, menu, bug group, support tickets, account deletion');
}
