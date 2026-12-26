// Окно «Пригласи друга»: награды, лесенка до ста друзей и список приведённых. Считает всё сервер, здесь только показ.
import {tr,lang} from './i18n.js';
export const inviteLink=s=>'https://t.me/AllianceBattleGameBot?start=r_'+s.pid;
export const inviteText=()=>tr('Залетай в «Битву альянсов»! Строим базы, собираем армию и воюем вместе. Твоя база уже ждёт:');
export const inviteReady=s=>Math.max(0,Math.min(s.invite.max,s.invites?.done||0)-s.invite.got);
export const troopsFor=(s,from,to)=>s.invite.steps.filter(([at])=>at>from&&at<=to).map(([,id,n])=>({id,n}));
// Зимой на картинках новогодний Грач.
const art_=file=>'img/'+(globalThis.document?.documentElement?.classList?.contains('winter')&&/^(scene|scene-ru|hero|button)$/.test(file)?'winter/invite-':'invite/')+file+'.webp';
// Кнопка на базе по картинке Куна (img/invite): рамка светится, вертолёт покачивается, плюс пульсирует, летят искры.
export const inviteBadge=()=>'<span class="fi" aria-hidden="true"><img class="fbCard" alt="" src="'+art_('button')+'"><img class="heli" alt="" src="img/invite/heli.webp"><img class="aura" alt="" src="img/invite/glow.webp"><i class="spark"></i><i class="spark"></i><i class="spark"></i><i class="spark"></i><img class="plus" alt="" src="img/invite/plus.webp"><i class="shine"></i></span>';
const word=(n,one,few,many)=>{const a=n%100,b=n%10;return tr(a>10&&a<15?many:b===1?one:b>1&&b<5?few:many)};
export const friendsWord=n=>lang==='en'?n===1?'friend':'friends':word(n,'друг','друга','друзей');
export function inviteWindow(s,{btn,art,face,plain,fmt,unit}){
 const I=s.invite,F=s.invites||{total:0,done:0,list:[]},done=Math.min(I.max,F.done),ready=inviteReady(s),won=troopsFor(s,I.got,done);
 const gold=(label,cmd,cls='')=>btn(label,cmd).replace('<button','<button class="brass '+cls+'"');
 const next=I.steps.find(([at])=>at>done);
 const step=(n,icon,text)=>'<li><i>'+icon+'</i><b>'+n+'</b><span>'+text+'</span></li>';
 // Картина Куна (img/invite): русские слова нарисованы на ней, для других языков та же сцена без слов и живой текст. «+10» тоже на картине: поменяется I.each — перерисовать.
 const ru=lang==='ru',[lead,...rest]=tr('Зови друзей в бой!').split(/ (?=\S+ \S+$)/),layer=(cls,file)=>'<img class="'+cls+'" alt="" src="'+art_(file)+'">';
 const hero='<section class="muster'+(ru?'':' worded')+'" role="img" aria-label="'+tr('Зови друзей в бой!')+' '+tr('За каждого друга')+' +'+I.each+'">'+layer('scene',ru?'scene-ru':'scene')+'<i class="moon"></i><i class="fire"></i><i class="fire right"></i><i class="beacon"></i>'+layer('chopper','chopper1')+layer('chopper two','chopper2')+
  '<div class="fan">'+I.steps.map(([,id],i)=>'<b style="--i:'+(i-1.5)+';--n:'+i+'"><img alt="" src="'+unit(id).image+'"></b>').join('')+'</div>'+layer('major','hero')+
  (ru?'':'<h2>'+lead+'<span>'+rest.join(' ')+'</span></h2><p>'+tr('За каждого друга')+'</p>')+'<i class="gleam'+(ru?'':' part')+'"></i>'+[12,27,44,63,82,94].map((x,i)=>'<i class="ash" style="left:'+x+'%;--n:'+i+'"></i>').join('')+'</section>';
 const claim=ready?'<section class="spoils"><h3>'+tr('Награда ждёт!')+'</h3><div class="haul"><span>'+art('tokens')+'<b>×'+fmt(ready*I.each)+'</b></span>'+won.map(w=>'<span><img alt="" src="'+unit(w.id).image+'"><b>×'+fmt(w.n)+'</b></span>').join('')+'</div>'+gold(tr('Забрать'),'inviteClaim','take')+'</section>':'';
 const how='<ol class="path">'+step(1,art('news'),tr('Отправь другу свою ссылку'))+step(2,art('hq'),tr('Друг растит штаб до уровня')+' '+I.hq)+step(3,art('tokens'),tr('Тебе')+' '+I.each+' '+tr('жетонов'))+'</ol>';
 const track='<section class="ladder"><header><span>'+tr('Друзей в строю')+'</span><b>'+done+'<small> / '+I.max+'</small></b></header><div class="rail"><i style="width:'+done/I.max*100+'%"></i>'+I.steps.map(([at,id])=>'<em class="'+(done>=at?'won':'')+'" style="left:'+at+'%"><img alt="" src="'+unit(id).image+'"><u>'+at+'</u></em>').join('')+'</div>'+
  '<p>'+(next?tr('До следующей награды')+': <b>'+(next[0]-done)+' '+friendsWord(next[0]-done)+'</b>':tr('Все награды собраны. Ты легенда, командир!'))+'</p></section>';
 const cards='<div class="trophies">'+I.steps.map(([at,id,n])=>{
  const u=unit(id),state=I.got>=at?'taken':done>=at?'open':'';
  return '<article class="'+state+'"><img alt="" src="'+u.image+'"><span class="need">'+at+' '+friendsWord(at)+'</span><div><b>'+tr(u.name)+'</b><strong>×'+fmt(n)+'</strong></div>'+
   (state==='taken'?'<em>✓ '+tr('Получено')+'</em>':state==='open'?'<em>'+tr('Готово')+'</em>':'<progress max="'+at+'" value="'+done+'"></progress>')+'</article>'}).join('')+'</div>';
 const wait=F.total-F.list.length,rows=F.list.map(f=>'<li class="'+(f.ok?'ok':'')+'">'+face(f.photo)+'<span><b>'+plain(f.name)+'</b>'+(f.ok?'<small>'+tr('Штаб')+' '+I.hq+' ✓</small>':'<progress max="'+I.hq+'" value="'+(f.hq||1)+'"></progress><small>'+tr('Штаб')+' '+(f.hq||1)+' / '+I.hq+'</small>')+'</span><strong>'+(f.ok?'+'+I.each+art('tokens'):'')+'</strong></li>').join('');
 return hero+claim+gold(tr('Пригласить друга'),'inviteSend','big summon')+'<div class="copyLink">'+btn(tr('Скопировать ссылку'),'inviteCopy')+'</div>'+how+track+
  '<h3 class="trophyTitle">'+tr('Награды сверху')+'</h3>'+cards+
  '<h3>'+tr('Мои новобранцы')+' · '+F.total+'</h3>'+(rows?'<ul class="recruits">'+rows+'</ul>':'<p>'+tr('Пока никого. Отправь ссылку в чат или другу, и он появится здесь.')+'</p>')+
  (wait>0&&F.list.length<20?'<p>'+tr('Ещё не вошли в игру')+': '+wait+'</p>':'')+
  '<details class="more"><summary>'+tr('Условия')+' ▾</summary><p>'+tr('Засчитываются новые игроки, которые впервые открыли игру по твоей ссылке. Награда приходит, когда штаб друга дорастёт до нужного уровня. Жетоны даются за первых 100 друзей.')+' '+tr('Если для войск ещё нет здания или места, они подождут в рюкзаке.')+'</p></details>';
}
// Праздник после «Забрать».
export function inviteFeast(s,{btn,art,fmt,unit}){
 const L=s.invite.last;
 return '<i class="rays"></i><h2>'+tr('Награда получена!')+'</h2><div class="prizeRow"><span>'+art('tokens')+'<b>×'+fmt(L.tokens)+'</b></span></div>'+(L.squads.length?'<div class="fan">'+L.squads.map((w,i)=>'<img alt="" style="--i:'+(i-(L.squads.length-1)/2)+'" src="'+unit(w.id).image+'">').join('')+'</div>'+L.squads.map(w=>'<p class="present">'+tr(unit(w.id).name)+' × '+fmt(w.n)+' · '+(w.kept?tr('в рюкзаке'):tr('В строю'))+'</p>').join(''):'')+
  '<p>'+tr('Зови ещё: впереди награды крупнее.')+'</p>'+btn(tr('Отлично!'),'grand').replace('<button','<button class="brass"');
}
