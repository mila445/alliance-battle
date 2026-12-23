// Подарки для чата: раз в час бот кладёт в группу один ящик, забирает первый нажавший игрок.
import {telegram} from './telegram.mjs';
import {giftWords as W,BOT} from './bot-texts.mjs';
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
export const boxSchema=`CREATE TABLE IF NOT EXISTS boxes(chat TEXT PRIMARY KEY,lang TEXT,next INTEGER,post INTEGER,prize TEXT,n INTEGER,taker TEXT,done INTEGER);
 CREATE TABLE IF NOT EXISTS boxers(account TEXT PRIMARY KEY,at INTEGER);
 `;
export function boxes(rows,exec,d,t){
 const one=()=>rows('SELECT * FROM boxes WHERE chat=?',String(d.chat))[0];
 if(d.act==='on'){
  const old=one();
  if(old)exec('UPDATE boxes SET lang=? WHERE chat=?',d.lang,String(d.chat));
  else exec('INSERT INTO boxes(chat,lang,next) VALUES(?,?,?)',String(d.chat),d.lang,t);
  return {fresh:!old};
 }
 if(d.act==='off'){const old=one();exec('DELETE FROM boxes WHERE chat=?',String(d.chat));return {was:!!old}}
 if(d.act==='move'){exec('UPDATE OR REPLACE boxes SET chat=?,post=NULL WHERE chat=?',String(d.chat),String(d.from));return {}}
 if(d.act==='due')return {list:rows('SELECT * FROM boxes WHERE next<=? ORDER BY next LIMIT 10',t)};
 if(d.act==='next')return {at:rows('SELECT min(next) AS at FROM boxes')[0]?.at??null};
 if(d.act==='later'){exec('UPDATE boxes SET next=? WHERE chat=?',d.at,String(d.chat));return {}}
 if(d.act==='posted'){exec('UPDATE boxes SET post=?,prize=?,n=?,taker=NULL,done=NULL WHERE chat=?',d.post,d.prize,d.n,String(d.chat));return {}}
 if(d.act==='done'){exec('UPDATE boxes SET done=1 WHERE chat=? AND post=? AND taker=?',String(d.chat),d.post,d.account);return {}}
 // Без await внутри: два нажатия не могут забрать один ящик.
 if(d.act==='take'){
  const b=one(),lang=b?.lang||'en';
  if(!b||b.post!==d.post||b.done||b.taker&&b.taker!==d.account)return {no:'late',lang};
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
const playKey=w=>({text:w.play,url:BOT+'?start=gift'});
// Одна пачка групп за раз. Возвращает время следующего будильника.
export async function drop(env,ask,now=Date.now()){
 for(const b of ask({act:'due'}).list){
  // Сначала переносим срок: даже если Telegram не ответит, второй ящик сразу не выпадет.
  ask({act:'later',chat:b.chat,at:now+RULES.every});
  try{
   if(b.post&&!b.done)await telegram(env,'deleteMessage',{chat_id:b.chat,message_id:b.post}).catch(()=>{});
   if(!await enough(env,b.chat))continue;
   const w=W[b.lang]||W.en,[prize,n]=roll(),ads=rare(prize)?w.rare:w.ads;
   const m=await telegram(env,'sendMessage',{chat_id:b.chat,disable_notification:true,
    text:ads[Math.floor(Math.random()*ads.length)]+'\n\n'+w.icon[prize]+' '+w.prize[prize]+'\n\n'+w.rule,
    reply_markup:{inline_keyboard:[[{text:w.take,callback_data:'box'}],[playKey(w)]]}});
   ask({act:'posted',chat:b.chat,post:m.message_id,prize,n});
  }catch(e){
   if(gone.test(e.message))ask({act:'off',chat:b.chat});
   else console.log('boxes',e.message);
  }
 }
 return ask({act:'next'}).at;
}
// Нажатие на ящик. Отказ виден только нажавшему, в маленьком окне.
export async function takeBox(env,press,world,call){
 const chat=press.message.chat.id,post=press.message.message_id,account='tg:'+press.from.id;
 const r=await world({op:'boxes',act:'take',chat,post,account}),w=W[r.lang]||W.en;
 const say=text=>telegram(env,'answerCallbackQuery',{callback_query_id:press.id,text:text.slice(0,200),show_alert:true}).catch(()=>{});
 if(r.no==='wait'){const m=Math.max(1,Math.ceil(r.left/60000));return say(w.wait(Math.floor(m/60),m%60))}
 if(r.no||!r.key)return say(w[r.no||'late']);
 const given=await call(account,'gift',{key:r.key,n:r.n,once:chat+':'+post}).catch(()=>({}));
 if(!given.ok)return say(w.retry);
 await world({op:'boxes',act:'done',chat,post,account});
 await say(w.won(w.prize[r.key]));
 const name=(press.from.first_name||press.from.username||'').slice(0,40);
 await telegram(env,'editMessageText',{chat_id:chat,message_id:post,text:w.icon[r.key]+' '+w.taken(name,w.prize[r.key]),reply_markup:{inline_keyboard:[[playKey(w)]]}}).catch(()=>{});
}
