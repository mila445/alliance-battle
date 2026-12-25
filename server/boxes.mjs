// Подарки для чата: раз в час бот кладёт в группу один ящик, забирает первый нажавший игрок.
import {telegram} from './telegram.mjs';
import {giftWords as W,BOT,game} from './bot-texts.mjs';
export const RULES={
 members:500,every:3600000,wait:86400000,
 // [предмет, сколько, вес из 100]. Сырья здесь нет намеренно, сталь — самая редкая.
 prizes:[['any:300',3,46],['any:3600',1,22],['shield:3600',1,18],['shield:36000',1,8],['relocate',1,4],['tokens',20,1.5],['steel',250,.5]]
};
const rare=key=>['shield:36000','tokens','steel'].includes(key);
export function roll(random=Math.random()){
 let x=random*RULES.prizes.reduce((n,p)=>n+p[2],0);
 for(const [key,n,w] of RULES.prizes){x-=w;if(x<0)return [key,n]}
 return RULES.prizes[0].slice(0,2);
}
export const boxSchema=`CREATE TABLE IF NOT EXISTS boxes(chat TEXT PRIMARY KEY,lang TEXT,next INTEGER,post INTEGER,prize TEXT,n INTEGER,taker TEXT,done INTEGER,owner TEXT,free INTEGER);
 CREATE TABLE IF NOT EXISTS boxers(account TEXT PRIMARY KEY,at INTEGER);
 CREATE TABLE IF NOT EXISTS owed(once TEXT,account TEXT,key TEXT,n INTEGER,at INTEGER,tries INTEGER DEFAULT 0,PRIMARY KEY(once,account));
 `;
export function boxes(rows,exec,d,t){
 const one=()=>rows('SELECT * FROM boxes WHERE chat=?',String(d.chat))[0];
 if(d.act==='on'){
  const old=one();
  if(!old)exec('INSERT INTO boxes(chat,next) VALUES(?,?)',String(d.chat),t);
  exec('UPDATE boxes SET lang=?,owner=?,free=? WHERE chat=?',d.lang,d.owner||null,d.free?1:null,String(d.chat));
  return {fresh:!old};
 }
 if(d.act==='off'){const old=one();exec('DELETE FROM boxes WHERE chat=?',String(d.chat));return {was:!!old}}
 if(d.act==='move'){exec('UPDATE OR REPLACE boxes SET chat=?,post=NULL WHERE chat=?',String(d.chat),String(d.from));return {}}
 if(d.act==='due')return {list:rows('SELECT * FROM boxes WHERE next<=? ORDER BY next LIMIT 10',t)};
 if(d.act==='next')return {at:rows('SELECT min(at) AS at FROM (SELECT min(next) AS at FROM boxes UNION ALL SELECT min(at) FROM owed)')[0]?.at??null};
 // Долг: рюкзак не ответил, подарок обязательно донесём позже.
 if(d.act==='owe'){exec('INSERT OR IGNORE INTO owed(once,account,key,n,at) VALUES(?,?,?,?,?)',d.once,d.account,d.key,d.n,t+20000);return {ok:true}}
 if(d.act==='debts')return {list:rows('SELECT * FROM owed WHERE at<=? ORDER BY at LIMIT 10',t)};
 if(d.act==='paid'){exec('DELETE FROM owed WHERE once=? AND account=?',d.once,d.account);return {}}
 if(d.act==='wait'){exec('UPDATE owed SET tries=tries+1,at=? WHERE once=? AND account=?',t+Math.min(3600000,30000*2**d.tries),d.once,d.account);return {}}
 if(d.act==='later'){exec('UPDATE boxes SET next=? WHERE chat=?',d.at,String(d.chat));return {}}
 if(d.act==='posted'){exec('UPDATE boxes SET post=?,prize=?,n=?,taker=NULL,done=NULL WHERE chat=?',d.post,d.prize,d.n,String(d.chat));return {}}
 if(d.act==='done'){exec('UPDATE boxes SET done=1 WHERE chat=? AND post=? AND taker=?',String(d.chat),d.post,d.account);return {}}
 // Личный подарок создателю чата: раз в сутки, без гонки, сколько бы групп у него ни было.
 if(d.act==='mine')return {chats:rows('SELECT chat FROM boxes WHERE owner=? AND free IS NULL ORDER BY chat LIMIT 5',d.account).map(b=>b.chat)};
 if(d.act==='bonus'){
  if(!rows('SELECT pid FROM users WHERE account=? AND name IS NOT NULL',d.account)[0])return {no:'guest'};
  if(rows('SELECT account FROM bans WHERE account=?',d.account)[0])return {no:'none'};
  const key='own:'+d.account,last=rows('SELECT at FROM boxers WHERE account=?',key)[0]?.at||0;
  if(last>t-RULES.wait)return {no:'wait',left:last+RULES.wait-t};
  exec('INSERT OR REPLACE INTO boxers VALUES(?,?)',key,t);return {ok:true};
 }
 if(d.act==='unbonus'){exec('DELETE FROM boxers WHERE account=?','own:'+d.account);return {}}
 // Без await внутри: два нажатия не могут забрать один ящик.
 if(d.act==='take'){
  const b=one(),lang=b?.lang||'en';
  if(!b||b.post!==d.post||b.done||b.taker&&b.taker!==d.account){
   const first=b?.post===d.post&&b.taker?rows('SELECT name FROM users WHERE account=?',b.taker)[0]?.name:null;
   return {no:b?.taker===d.account?'mineAlready':'late',lang,...(first?{first}:{})};
  }
  const prize={key:b.prize,n:b.n,lang};
  if(b.taker)return prize; // прошлая выдача сорвалась, повторяем
  if(!rows('SELECT pid FROM users WHERE account=? AND name IS NOT NULL',d.account)[0])return {no:'guest',lang};
  if(rows('SELECT account FROM bans WHERE account=?',d.account)[0])return {no:'late',lang};
  const last=rows('SELECT at FROM boxers WHERE account=?',d.account)[0]?.at||0;
  if(last>t-RULES.wait)return {no:'wait',left:last+RULES.wait-t,lang};
  exec('INSERT OR REPLACE INTO boxers VALUES(?,?)',d.account,t);
  exec('UPDATE boxes SET taker=? WHERE chat=? AND post=?',d.account,String(d.chat),d.post);
  return prize;
 }
 return {};
}
export const enough=async(env,chat)=>(await telegram(env,'getChatMemberCount',{chat_id:chat}))>=RULES.members;
const gone=/kicked|not a member|chat not found|deactivated|forbidden|not enough rights|upgraded/i;
const playKey=w=>({text:w.play,url:BOT+'?start=gift',style:'primary'});
// Положить в рюкзак: несколько попыток подряд, повтор второй раз не выдаёт (once).
export async function hand(call,account,data,tries=3){
 for(let i=0;i<tries;i++){const r=await call(account,'gift',data).catch(()=>null);if(r?.ok)return true;if(r?.error==='unavailable')return false}
 return false;
}
export async function repay(ask,call){
 for(const o of ask({act:'debts'}).list){
  const ok=await hand(call,o.account,{key:o.key,n:o.n,once:o.once},1);
  // Две недели попыток хватит: базы уже нет.
  ask({act:ok||o.tries>400?'paid':'wait',once:o.once,account:o.account,tries:o.tries});
 }
}
// Одна пачка групп за раз. Возвращает время следующего будильника.
export async function drop(env,ask,now=Date.now()){
 for(const b of ask({act:'due'}).list){
  // Сначала переносим срок: даже если Telegram не ответит, второй ящик сразу не выпадет.
  ask({act:'later',chat:b.chat,at:now+RULES.every});
  try{
   if(b.post&&!b.done)await telegram(env,'deleteMessage',{chat_id:b.chat,message_id:b.post}).catch(()=>{});
   if(!b.free&&!await enough(env,b.chat))continue;
   const w=W[b.lang]||W.en,[prize,n]=roll(),ads=rare(prize)?w.rare:w.ads;
   const m=await telegram(env,'sendMessage',{chat_id:b.chat,disable_notification:true,
    text:ads[Math.floor(Math.random()*ads.length)]+'\n\n'+w.icon[prize]+' '+w.prize[prize]+'\n\n'+w.rule,
    reply_markup:{inline_keyboard:[[{text:w.take,callback_data:'box',style:'success'}],[playKey(w)]]}});
   ask({act:'posted',chat:b.chat,post:m.message_id,prize,n});
  }catch(e){
   if(gone.test(e.message))ask({act:'off',chat:b.chat});
   else console.log('boxes',e.message);
  }
 }
 return ask({act:'next'}).at;
}
const plain=name=>name?String(name).slice(0,30):null;
const left=ms=>{const m=Math.max(1,Math.ceil(ms/60000));return [Math.floor(m/60),m%60]};
export async function creator(env,chat){
 const all=await telegram(env,'getChatAdministrators',{chat_id:chat}).catch(()=>null);
 const user=Array.isArray(all)&&all.find(a=>a.status==='creator')?.user;
 return user&&!user.is_bot?'tg:'+user.id:null;
}
export async function ownerBonus(env,press,l,world,call){
 const account='tg:'+press.from.id,w=W[l];
 const say=text=>telegram(env,'answerCallbackQuery',{callback_query_id:press.id,text:text.slice(0,200),show_alert:true}).catch(()=>{});
 // Владение и размер группы проверяем при каждой выдаче: чат могли передать или он опустел.
 let mine=false;
 for(const chat of (await world({op:'boxes',act:'mine',account})).chats||[]){
  const seat=await telegram(env,'getChatMember',{chat_id:chat,user_id:press.from.id}).catch(()=>null);
  if(seat?.status==='creator'&&await enough(env,chat).catch(()=>false)){mine=true;break}
 }
 if(!mine)return say(w.notOwner);
 const r=await world({op:'boxes',act:'bonus',account});
 if(r.no==='wait')return say(w.ownWait(...left(r.left)));
 if(!r.ok)return say(r.no==='guest'?w.ownGuest:w.notOwner);
 const [key,n]=roll(),given=await call(account,'gift',{key,n}).catch(()=>({}));
 if(!given.ok){await world({op:'boxes',act:'unbonus',account});return say(w.ownRetry)}
 return say(w.won(w.prize[key]));
}
// Нажатие на ящик. Отказ виден только нажавшему, в маленьком окне.
export async function takeBox(env,press,world,call){
 const chat=press.message.chat.id,post=press.message.message_id,account='tg:'+press.from.id;
 const r=await world({op:'boxes',act:'take',chat,post,account}),w=W[r.lang]||W.en;
 const say=text=>telegram(env,'answerCallbackQuery',{callback_query_id:press.id,text:text.slice(0,200),show_alert:true}).catch(()=>{});
 if(r.no==='wait')return say(w.wait(...left(r.left)));
 if(r.no==='late')return say(w.late(plain(r.first)));
 if(r.no||!r.key)return say(w[r.no]);
 const once=chat+':'+post;
 if(!await hand(call,account,{key:r.key,n:r.n,once}))await world({op:'boxes',act:'owe',once,account,key:r.key,n:r.n});
 await world({op:'boxes',act:'done',chat,post,account});
 await say(w.won(w.prize[r.key]));
 // Дублируем в личку: всплывающее окно легко закрыть, не прочитав. Не запускал бота — просто не дойдёт.
 await telegram(env,'sendMessage',{chat_id:press.from.id,text:w.icon[r.key]+' '+w.inBag(w.prize[r.key]),reply_markup:{inline_keyboard:[[{text:w.openGame,web_app:{url:game(r.lang)},style:'success'}]]}}).catch(()=>{});
 const name=(press.from.first_name||press.from.username||'').slice(0,40);
 await telegram(env,'editMessageText',{chat_id:chat,message_id:post,text:w.icon[r.key]+' '+w.taken(name,w.prize[r.key]),reply_markup:{inline_keyboard:[[playKey(w)]]}}).catch(()=>{});
}
