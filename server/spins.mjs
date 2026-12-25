// Кнопка владельца «Выдать прокруты»: спросить ник, показать, кто это, и выдать по нажатию на число.
import {telegram} from './telegram.mjs';
export const askText='🎁 Кому выдать прокруты?\n\nОтветь на это сообщение ником игрока, как он написан в игре, или номером его Telegram.';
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
export async function answerWho(env,m,world){
 if(!m.reply_to_message?.text?.startsWith(askText.split('\n')[0])||!m.text||m.text.startsWith('/'))return false;
 const {user}=await who(world,m.text),send=(text,reply_markup)=>telegram(env,'sendMessage',{chat_id:m.chat.id,text,reply_markup});
 if(!user){await send('Игрок «'+m.text.trim().slice(0,64)+'» не найден. Проверь большие и маленькие буквы.',{inline_keyboard:[[{text:'🎁 Попробовать ещё раз',callback_data:'sp:ask',style:'primary'}]]});return true}
 const seen=user.at?new Date(user.at).toLocaleString('ru-RU',{timeZone:'Europe/Kyiv',day:'2-digit',month:'2-digit',hour:'2-digit',minute:'2-digit'}):'—',keys=sizes.map(n=>({text:'🎡 '+n,callback_data:'sp:'+n+':'+user.account,style:'success'}));
 await send('👤 '+user.name+'\nБМ '+user.might+' · был в игре '+seen+'\n'+user.account+'\n\nСколько прокрутов выдать?',{inline_keyboard:[keys.slice(0,3),keys.slice(3),[{text:'✖️ Отмена',callback_data:'sp:no',style:'danger'}]]});
 return true;
}
export async function pressSpins(env,press,world,call){
 const chat=press.from.id,message_id=press.message.message_id,[,n,...rest]=press.data.split(':'),account=rest.join(':');
 await telegram(env,'answerCallbackQuery',{callback_query_id:press.id}).catch(()=>{});
 if(n==='ask')return askWho(env,chat);
 const edit=text=>telegram(env,'editMessageText',{chat_id:chat,message_id,text,reply_markup:{inline_keyboard:[[{text:'🎁 Выдать ещё',callback_data:'sp:ask',style:'primary'}]]}}).catch(()=>{});
 if(n==='no')return edit('Отменено, прокруты не выданы.');
 if(!sizes.includes(+n)||!account)return;
 const {user}=await world({op:'admin',act:'find',name:account});
 // Один вопрос — одна выдача: повторное нажатие той же кнопки ничего не добавит.
 let r;try{r=user?await call(account,'gift',{key:'spin',n:+n,once:'sp:'+message_id,from:'owner'}):{}}catch{r={}}
 return r.ok?edit('✅ Выдано: '+user.name+' · прокрутов '+n+'\nУже в рюкзаке, игрок увидит при входе.'):telegram(env,'sendMessage',{chat_id:chat,text:'Не получилось, попробуй ещё раз той же кнопкой.'});
}
