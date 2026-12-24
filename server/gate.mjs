// Пропуск в чат: пока человек не нажал «Старт» у бота, его сообщения в группе убираются, а бот зовёт нажать кнопку.
// Включает администратор группы командой /gate, выключает /gateoff. Администраторов, каналы и ботов не трогаем.
import {telegram} from './telegram.mjs';
import {gateWords as W,BOT,lang} from './bot-texts.mjs';
export const gateSchema=`CREATE TABLE IF NOT EXISTS gates(chat TEXT PRIMARY KEY,lang TEXT,name TEXT,post INTEGER,who TEXT);
 CREATE TABLE IF NOT EXISTS starts(account TEXT PRIMARY KEY,at INTEGER,off INTEGER);
 `;
export function gates(rows,exec,d,t){
 const chat=String(d.chat),one=()=>rows('SELECT * FROM gates WHERE chat=?',chat)[0];
 // Прошёл тот, кто нажал «Старт». Кто пользовался ботом раньше, проходит без вопросов.
 const passed=a=>{const s=rows('SELECT off FROM starts WHERE account=?',a)[0];return s?!s.off:!!(rows('SELECT account FROM langs WHERE account=?',a)[0]||rows('SELECT pid FROM users WHERE account=? AND name IS NOT NULL',a)[0])};
 if(d.act==='on'){exec('INSERT OR REPLACE INTO gates(chat,lang,name) VALUES(?,?,?)',chat,d.lang,d.name||null);return {}}
 if(d.act==='off'){const old=one();exec('DELETE FROM gates WHERE chat=?',chat);return {was:!!old}}
 if(d.act==='move'){exec('UPDATE OR REPLACE gates SET chat=?,post=NULL WHERE chat=?',chat,String(d.from));return {}}
 if(d.act==='look'){const g=one();return g?{on:true,lang:g.lang,pass:passed(d.account)}:{on:false}}
 if(d.act==='posted'){const old=one()?.post||null;exec('UPDATE gates SET post=?,who=? WHERE chat=?',d.post,d.account,chat);return {old}}
 // «Старт» нажат: запомнить и, если приглашение в чате звало именно его, вернуть номер, чтобы убрать.
 if(d.act==='start'){
  exec('INSERT OR REPLACE INTO starts VALUES(?,?,NULL)',d.account,t);
  const g=d.chat&&one();if(!g)return {};
  const mine=g.post&&g.who===d.account?g.post:null;if(mine)exec('UPDATE gates SET post=NULL,who=NULL WHERE chat=?',chat);
  return {lang:g.lang,name:g.name,post:mine};
 }
 // Заблокировал бота — пропуск больше не действует.
 if(d.act==='stop'){exec('INSERT OR REPLACE INTO starts VALUES(?,?,1)',d.account,t);return {}}
 return {};
}
// Память одного сервера: активный чат не должен дёргать базу на каждое сообщение.
const closed=new Map(),known=new Map(),asked=new Map(),admins=new Map(),last=new Map();
const fresh=(m,k,ms,now)=>{const v=m.get(k);return v&&now-v.at<ms?v:null};
const keep=(m,k,v)=>{if(m.size>20000)m.clear();m.set(k,v)};
export const forget=()=>{for(const m of [closed,known,asked,admins,last])m.clear()};
export const param=chat=>'g_'+String(chat).replace('-','m');
export const chatOf=text=>{const m=/^g_(m?\d{5,20})$/.exec(text||'');return m?m[1].replace('m','-'):null};
async function staff(env,chat,now){
 const old=fresh(admins,chat,600000,now);if(old)return old.ids;
 const list=await telegram(env,'getChatAdministrators',{chat_id:chat}).catch(()=>null);
 const ids=new Set(Array.isArray(list)?list.map(a=>a.user?.id):[]);
 if(Array.isArray(list))keep(admins,chat,{at:now,ids});
 return Array.isArray(list)?ids:null;
}
const plain=name=>String(name||'').replace(/[<>&]/g,'').slice(0,40)||'…';
// true — сообщение убрано, дальше его не разбираем.
export async function guard(env,m,world,now=Date.now()){
 const chat=m.chat.id,id=m.from?.id;
 if(!id||m.from.is_bot||m.sender_chat||m.is_automatic_forward||id===777000||String(id)===env.ADMIN_TELEGRAM_ID)return false;
 if(m.new_chat_members||m.left_chat_member||m.pinned_message||m.new_chat_title||m.new_chat_photo||m.migrate_to_chat_id||m.migrate_from_chat_id||m.successful_payment)return false;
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
  if(!/can't be deleted|not enough rights|CHAT_ADMIN_REQUIRED/i.test(e.message))return true;
  // Права забрали: чат важнее, пропуск выключается сам.
  await world({op:'gate',act:'off',chat});keep(closed,chat,{at:now});
  await telegram(env,'sendMessage',{chat_id:chat,text:w.lost}).catch(()=>{});return true;
 }
 // Одно приглашение человеку раз в 5 минут, в чат — не чаще раза в 8 секунд: Telegram не даёт боту частить.
 if(fresh(asked,chat+':'+id,300000,now)||fresh(last,chat,8000,now))return true;
 keep(asked,chat+':'+id,{at:now});keep(last,chat,{at:now});
 const post=await telegram(env,'sendMessage',{chat_id:chat,parse_mode:'HTML',disable_notification:true,text:w.ask('<a href="tg://user?id='+id+'">'+plain(m.from.first_name)+'</a>'),
  reply_markup:{inline_keyboard:[[{text:w.key,url:BOT+'?start='+param(chat),style:'success'}]]}}).catch(e=>{console.log('gate',e.message);return null});
 if(post){const {old}=await world({op:'gate',act:'posted',chat,post:post.message_id,account});if(old)await telegram(env,'deleteMessage',{chat_id:chat,message_id:old}).catch(()=>{})}
 return true;
}
// Команды в группе. Возвращает текст ответа или null, если отвечать нечего.
export async function setGate(env,m,on,l,world){
 const chat=m.chat.id,w=W[l];
 closed.delete(chat);admins.delete(chat);
 if(!on)return (await world({op:'gate',act:'off',chat})).was?w.off:w.wasOff;
 const me=await telegram(env,'getChatMember',{chat_id:chat,user_id:Number(env.BOT_TOKEN.split(':')[0])}).catch(()=>null);
 if(me?.status!=='administrator'||!me.can_delete_messages)return w.rights;
 await world({op:'gate',act:'on',chat,lang:l,name:m.chat.username||null});return w.on;
}
// «Старт» нажат: пропуск действует сразу.
export async function admit(env,id,chat,world){
 keep(known,id,{at:Date.now()});
 const g=await world({op:'gate',act:'start',account:'tg:'+id,chat});
 if(!g.lang)return;
 if(g.post)await telegram(env,'deleteMessage',{chat_id:Number(chat),message_id:g.post}).catch(()=>{});
 const w=W[g.lang]||W.en;
 await telegram(env,'sendMessage',{chat_id:id,text:w.done,...(g.name?{reply_markup:{inline_keyboard:[[{text:w.back,url:'https://t.me/'+g.name}]]}}:{})}).catch(()=>{});
}
export const leave=async(id,world)=>{known.delete(id);await world({op:'gate',act:'stop',account:'tg:'+id})};
export const pitch=l=>({text:W[l].pitch,reply_markup:{inline_keyboard:[[{text:W[l].add,url:BOT+'?startgroup=gate&admin=delete_messages',style:'success'}]]}});
