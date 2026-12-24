// Пропуск в чат: пока у человека нет базы в игре, его сообщения в группе убираются, а бот объясняет, как её получить.
// Включает и выключает только владелец игры: /gate и /gateoff. Администраторов, каналы и ботов не трогаем.
import {telegram} from './telegram.mjs';
import {gateWords as W,BOT,game} from './bot-texts.mjs';
export const gateSchema=`CREATE TABLE IF NOT EXISTS gates(chat TEXT PRIMARY KEY,lang TEXT,name TEXT,post INTEGER,who TEXT,at INTEGER,lost INTEGER);
 CREATE TABLE IF NOT EXISTS gatewait(account TEXT PRIMARY KEY,chat TEXT,at INTEGER);
 CREATE TABLE IF NOT EXISTS sweeps(chat TEXT,msg INTEGER,at INTEGER,tries INTEGER DEFAULT 0,PRIMARY KEY(chat,msg));
 DROP TABLE IF EXISTS starts;
 `;
// Сообщения, которые исчезают сами через минуту. Срок хранит база, поэтому обновление сервера его не сбивает.
export const SWEEP=60000;
export function sweeps(rows,exec,d,t){
 if(d.act==='add'){for(const m of d.list)exec('INSERT OR REPLACE INTO sweeps(chat,msg,at) VALUES(?,?,?)',String(d.chat),m,t+SWEEP);return {}}
 if(d.act==='due')return {list:rows('SELECT * FROM sweeps WHERE at<=? ORDER BY at LIMIT 25',t)};
 if(d.act==='next')return {at:rows('SELECT min(at) AS at FROM sweeps')[0]?.at??null};
 if(d.act==='done')exec('DELETE FROM sweeps WHERE chat=? AND msg=?',d.chat,d.msg);
 if(d.act==='again')exec('UPDATE sweeps SET at=?,tries=tries+1 WHERE chat=? AND msg=?',t+30000,d.chat,d.msg);
 return {};
}
export async function sweep(env,ask){
 for(const m of ask({act:'due'}).list){
  let again=false;
  // Не нашли или нельзя — забываем. Telegram попросил подождать или не ответил — ещё до трёх попыток.
  try{await telegram(env,'deleteMessage',{chat_id:Number(m.chat),message_id:m.msg})}catch(e){again=!/Bad Request|Forbidden/i.test(e.message)&&m.tries<3}
  ask({act:again?'again':'done',chat:m.chat,msg:m.msg});
 }
}
// База только что появилась: кого ждали в чате, тому пора сказать «можешь писать».
export function arrived(rows,exec,account){
 const w=rows('SELECT chat FROM gatewait WHERE account=?',account)[0];if(!w)return null;
 exec('DELETE FROM gatewait WHERE account=?',account);
 const g=rows('SELECT lang,name FROM gates WHERE chat=?',w.chat)[0];return g||null;
}
export function gates(rows,exec,d,t){
 const chat=String(d.chat),one=()=>rows('SELECT * FROM gates WHERE chat=?',chat)[0];
 // Пропуск — это база в игре: игрок открыл игру, и сервер его записал.
 const passed=a=>!!rows('SELECT pid FROM users WHERE account=? AND name IS NOT NULL',a)[0];
 if(d.act==='on'){exec('INSERT OR REPLACE INTO gates(chat,lang,name) VALUES(?,?,?)',chat,d.lang,d.name||null);return {}}
 if(d.act==='off'){const old=one();exec('DELETE FROM gates WHERE chat=?',chat);return {was:!!old}}
 if(d.act==='move'){exec('UPDATE OR REPLACE gates SET chat=?,post=NULL WHERE chat=?',chat,String(d.from));return {}}
 if(d.act==='look'){const g=one();return g?{on:true,lang:g.lang,pass:passed(d.account)}:{on:false}}
 // Общий счётчик на весь чат: сообщения разбирают разные серверы, а Telegram пускает от бота не больше 20 в минуту.
 if(d.act==='ask'){const g=one();if(!g||g.at>t-15000)return {no:true};exec('UPDATE gates SET at=? WHERE chat=?',t,chat);return {ok:true}}
 if(d.act==='posted'){exec('UPDATE gates SET post=?,who=? WHERE chat=?',d.post,d.account,chat);return {}}
 // Права забрали: предупреждаем не чаще раза в 6 часов, сам пропуск остаётся включённым.
 if(d.act==='lost'){const g=one();if(!g||g.lost>t-21600000)return {no:true};exec('UPDATE gates SET lost=? WHERE chat=?',t,chat);return {ok:true}}
 // «Старт» нажат по кнопке из чата. База уже есть — можно писать, нет — ждём её и сообщим.
 if(d.act==='start'){
  const g=one();if(!g)return {};
  const pass=passed(d.account),mine=g.post&&g.who===d.account?g.post:null;
  if(mine)exec('UPDATE gates SET post=NULL,who=NULL WHERE chat=?',chat);
  if(!pass)exec('INSERT OR REPLACE INTO gatewait VALUES(?,?,?)',d.account,chat,t);
  return {lang:g.lang,name:g.name,post:mine,pass};
 }
 return {};
}
// Память одного сервера: активный чат не должен дёргать базу на каждое сообщение.
const closed=new Map(),known=new Map(),asked=new Map(),admins=new Map(),last=new Map();
const fresh=(m,k,ms,now)=>{const v=m.get(k);return v&&now-v.at<ms?v:null};
const keep=(m,k,v)=>{if(m.size>20000)m.clear();m.set(k,v)};
export const forget=()=>{for(const m of [closed,known,asked,admins,last])m.clear()};
export const timing={second:1000};
export const param=chat=>'g_'+String(chat).replace('-','m');
export const chatOf=text=>{const m=/^g_(m?\d{5,20})$/.exec(text||'');return m?m[1].replace('m','-'):null};
async function staff(env,chat,now){
 const old=fresh(admins,chat,600000,now);if(old)return old.ids;
 const list=await telegram(env,'getChatAdministrators',{chat_id:chat}).catch(()=>null);
 const ids=new Set(Array.isArray(list)?list.map(a=>a.user?.id):[]);
 if(Array.isArray(list))keep(admins,chat,{at:now,ids});
 return Array.isArray(list)?ids:null;
}
// Убирать можно только то, что человек написал сам. Служебные записи (вошёл, начался звонок, буст) не трогаем.
const written=['text','caption','photo','video','animation','sticker','voice','video_note','audio','document','poll','dice','contact','location','venue','story','game','paid_media','checklist'];
const wait=ms=>new Promise(ok=>setTimeout(ok,ms));
// Может ли бот удалять в этом чате. null — Telegram не ответил, тогда ничего не решаем.
async function able(env,chat){
 const me=await telegram(env,'getChatMember',{chat_id:chat,user_id:Number(env.BOT_TOKEN.split(':')[0])}).catch(()=>null);
 return me?me.status==='administrator'&&!!me.can_delete_messages:null;
}
const plain=name=>String(name||'').replace(/[<>&]/g,'').slice(0,40)||'…';
// true — сообщение убрано, дальше его не разбираем.
export async function guard(env,m,world,later=null,now=Date.now()){
 const chat=m.chat.id,id=m.from?.id;
 if(!id||m.from.is_bot||m.sender_chat||m.is_automatic_forward||id===777000||String(id)===env.ADMIN_TELEGRAM_ID)return false;
 if(!written.some(k=>m[k]!==undefined))return false;
 if(fresh(closed,chat,60000,now)||fresh(known,id,600000,now))return false;
 const account='tg:'+id,g=await world({op:'gate',act:'look',chat,account});
 if(!g.on){keep(closed,chat,{at:now});return false}
 if(g.pass){keep(known,id,{at:now});return false}
 const crew=await staff(env,chat,now);
 // Не узнали, кто администратор, — лучше пропустить, чем стереть сообщение хозяина.
 if(!crew||crew.has(id))return false;
 const w=W[g.lang]||W.en;
 try{await telegram(env,'deleteMessage',{chat_id:chat,message_id:m.message_id})}
 catch(e){
  if(/not found/i.test(e.message))return true;
  const denied=/can't be deleted|not enough rights|CHAT_ADMIN_REQUIRED/i.test(e.message);
  // Одно сообщение удалить не вышло, а права на месте — пропуск продолжает работать.
  if(!denied||await able(env,chat)!==false){
   // Telegram попросил подождать или не ответил: пробуем ещё раз чуть позже.
   if(!denied)later?.(wait(Math.min(25,+/retry after (\d+)/i.exec(e.message)?.[1]||3)*timing.second).then(()=>telegram(env,'deleteMessage',{chat_id:chat,message_id:m.message_id})).catch(()=>{}));
   return true;
  }
  // Права забрали: пишут все. Вернут права — пропуск продолжит работать сам.
  keep(closed,chat,{at:now});
  if((await world({op:'gate',act:'lost',chat})).ok)await telegram(env,'sendMessage',{chat_id:chat,text:w.lost}).catch(()=>{});
  return true;
 }
 // Одно приглашение человеку раз в 2 минуты, в чат — не чаще раза в 15 секунд, чтобы просьбы не завалили чат.
 if(fresh(asked,chat+':'+id,120000,now)||fresh(last,chat,15000,now))return true;
 keep(last,chat,{at:now});if(!(await world({op:'gate',act:'ask',chat})).ok)return true;
 keep(asked,chat+':'+id,{at:now});
 const post=await telegram(env,'sendMessage',{chat_id:chat,...(m.is_topic_message?{message_thread_id:m.message_thread_id}:{}),parse_mode:'HTML',disable_notification:true,text:w.ask('<a href="tg://user?id='+id+'">'+plain(m.from.first_name)+'</a>'),
  reply_markup:{inline_keyboard:[[{text:w.key,url:BOT+'?start='+param(chat),style:'success'}]]}}).catch(e=>{console.log('gate',e.message);return null});
 if(post){await world({op:'gate',act:'posted',chat,post:post.message_id,account});await world({op:'sweep',act:'add',chat,list:[post.message_id]})}
 return true;
}
// Команды в группе. Возвращает текст ответа или null, если отвечать нечего.
export async function setGate(env,m,on,l,world){
 const chat=m.chat.id,w=W[l];
 closed.delete(chat);admins.delete(chat);
 if(!on)return (await world({op:'gate',act:'off',chat})).was?w.off:w.wasOff;
 if(!await able(env,chat))return w.rights;
 await world({op:'gate',act:'on',chat,lang:l,name:m.chat.username||null});return w.on;
}
const ready=(env,id,g)=>{const w=W[g.lang]||W.en;return telegram(env,'sendMessage',{chat_id:id,text:w.done,...(g.name?{reply_markup:{inline_keyboard:[[{text:w.back,url:'https://t.me/'+g.name}]]}}:{})}).catch(()=>{})};
// Пришёл в бота по кнопке из чата.
export async function admit(env,id,chat,world){
 if(!chat)return;
 const g=await world({op:'gate',act:'start',account:'tg:'+id,chat});if(!g.lang)return;
 if(g.post)await telegram(env,'deleteMessage',{chat_id:Number(chat),message_id:g.post}).catch(()=>{});
 if(g.pass)return ready(env,id,g);
 const w=W[g.lang]||W.en;
 await telegram(env,'sendMessage',{chat_id:id,text:w.steps,reply_markup:{inline_keyboard:[[{text:w.open,web_app:{url:game(g.lang)},style:'success'}]]}});
}
// База построена — зовём обратно в чат.
export const welcome=(env,account,g)=>ready(env,Number(account.slice(3)),g);
export const pitch=l=>({text:W[l].pitch,reply_markup:{inline_keyboard:[[{text:W[l].add,url:BOT+'?startgroup=gate&admin=delete_messages',style:'success'}]]}});
