// Кнопка владельца «Выдать или забрать прокруты»: спросить ник, показать, кто это и сколько у него, и сделать по нажатию на число.
import {telegram} from './telegram.mjs';
export const askText='🎁 Чьи прокруты меняем?\n\nОтветь на это сообщение ником игрока, как он написан в игре, или номером его Telegram.';
const sizes=[1,3,5,10,25,50];
export const askWho=(env,chat)=>telegram(env,'sendMessage',{chat_id:chat,text:askText,reply_markup:{force_reply:true,input_field_placeholder:'Ник игрока'}});
// Ник могут написать с @ или без него, номер — без приставки.
async function who(world,text){
 const name=text.trim().slice(0,64);
 for(const q of [name,name.startsWith('@')?name.slice(1):'@'+name,...(/^\d{4,16}$/.test(name)?['tg:'+name]:[])]){
  const r=q?await world({op:'admin',act:'find',name:q}):{};if(r.user)return r;
 }
 return {};
}
// Карточка игрока: сверху выдача, кнопка «Забрать» меняет числа на минус.
async function card(user,call,take=false){
 const seen=user.at?new Date(user.at).toLocaleString('ru-RU',{timeZone:'Europe/Kyiv',day:'2-digit',month:'2-digit',hour:'2-digit',minute:'2-digit'}):'—',have=(await call(user.account,'wallet',{}).catch(()=>({}))).spins||0;
 const key=(text,data,style)=>({text,callback_data:'sp:'+data,style}),less=sizes.filter(n=>n<have).slice(0,5).map(n=>key('➖ '+n,'-'+n+':'+user.account,'danger'));
 return {text:'👤 '+user.name+'\nБМ '+user.might+' · был в игре '+seen+'\n'+user.account+'\n\n🎡 Прокрутов сейчас: '+have+'\n\n'+(take?have?'Сколько забрать?':'Забирать нечего.':'Сколько выдать?'),reply_markup:{inline_keyboard:take?
  [...(less.length?[less]:[]),...(have?[[key('🧹 Забрать все: '+have,'-all:'+user.account,'danger')]]:[]),[key('◀️ Назад','give:'+user.account,'primary'),key('✖️ Отмена','no','primary')]]:
  [sizes.slice(0,3),sizes.slice(3)].map(row=>row.map(n=>key('➕ '+n,n+':'+user.account,'success'))).concat([[...(have?[key('➖ Забрать','take:'+user.account,'danger')]:[]),key('✖️ Отмена','no','primary')]])}};
}
export async function answerWho(env,m,world,call){
 if(!m.reply_to_message?.text?.startsWith(askText.split('\n')[0])||!m.text||m.text.startsWith('/'))return false;
 const {user}=await who(world,m.text),send=body=>telegram(env,'sendMessage',{chat_id:m.chat.id,...body});
 await send(user?await card(user,call):{text:'Игрок «'+m.text.trim().slice(0,64)+'» не найден. Проверь большие и маленькие буквы.',reply_markup:{inline_keyboard:[[{text:'🔁 Попробовать ещё раз',callback_data:'sp:ask',style:'primary'}]]}});
 return true;
}
export async function pressSpins(env,press,world,call){
 const chat=press.from.id,message_id=press.message.message_id,[,n,...rest]=press.data.split(':'),account=rest.join(':');
 await telegram(env,'answerCallbackQuery',{callback_query_id:press.id}).catch(()=>{});
 if(n==='ask')return askWho(env,chat);
 const edit=body=>telegram(env,'editMessageText',{chat_id:chat,message_id,...body}).catch(()=>{});
 const done=text=>edit({text,reply_markup:{inline_keyboard:[[{text:'👤 Этот же игрок',callback_data:'sp:again:'+account,style:'primary'},{text:'🔎 Другой',callback_data:'sp:ask',style:'primary'}]]}});
 if(n==='no')return edit({text:'Отменено, ничего не изменилось.',reply_markup:{inline_keyboard:[[{text:'🔎 Выбрать игрока',callback_data:'sp:ask',style:'primary'}]]}});
 const take=n.startsWith('-'),size=n==='-all'?1e9:Math.abs(+n);
 if(!account||!['give','take','again','-all'].includes(n)&&!sizes.includes(size))return;
 const {user}=await world({op:'admin',act:'find',name:account}),failed=()=>telegram(env,'sendMessage',{chat_id:chat,text:'Не получилось, попробуй ещё раз той же кнопкой.'});
 if(!user)return failed();
 if(n==='again')return telegram(env,'sendMessage',{chat_id:chat,...await card(user,call)});
 if(n==='give'||n==='take')return edit(await card(user,call,n==='take'));
 // Один вопрос — одно действие: повторное нажатие той же кнопки ничего не добавит и не отнимет.
 const once='sp:'+message_id;let r;
 try{r=await call(account,'gift',take?{take:size,once}:{key:'spin',n:size,once,from:'owner'})}catch{r={}}
 if(!r.ok)return failed();
 return done(take?'➖ Забрал у '+user.name+': '+r.taken+'\nОсталось прокрутов: '+r.left:'✅ Выдано: '+user.name+' · прокрутов '+size+'\nУже в рюкзаке, игрок увидит при входе.');
}
