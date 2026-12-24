// Окно «Пригласи друга»: награды, лесенка до ста друзей и список приведённых. Считает всё сервер, здесь только показ.
import {tr,lang} from './i18n.js';
export const inviteLink=s=>'https://t.me/AllianceBattleGameBot?start=r_'+s.pid;
export const inviteText=()=>tr('Залетай в «Битву альянсов»! Строим базы, собираем армию и воюем вместе. Твоя база уже ждёт:');
export const inviteReady=s=>Math.max(0,Math.min(s.invite.max,s.invites?.done||0)-s.invite.got);
export const troopsFor=(s,from,to)=>s.invite.steps.filter(([at])=>at>from&&at<=to).map(([,id,n])=>({id,n}));
const plate='<path d="M8 4H72L78 10V62L72 68H8L2 62V10Z" fill="#182a33" stroke="url(#ivG)" stroke-width="3"/>';
// Значок на базе: два бойца в касках и золотой плюс.
export function inviteBadge(){
 const man=(x,y,k,tone)=>'<g transform="translate('+x+' '+y+') scale('+k+')"><path d="M-17 34Q-17 14 0 14Q17 14 17 34Z" fill="'+tone+'" stroke="#0d1519" stroke-width="2"/><path d="M-6 13H6V20Q0 25 -6 20Z" fill="#b98359"/><ellipse cx="0" cy="6" rx="9" ry="10" fill="#dca579" stroke="#0d1519" stroke-width="1.5"/><path d="M-13 4Q-13 -11 0 -11Q13 -11 13 4L15 7H-15Z" fill="url(#ivH)" stroke="#0d1519" stroke-width="1.8"/><path d="M-8 -4Q-5 -9 2 -9" fill="none" stroke="#fff" stroke-opacity=".5" stroke-width="2" stroke-linecap="round"/><path d="M-9 26H9" stroke="#0d1519" stroke-opacity=".5" stroke-width="3"/></g>';
 return '<svg aria-hidden="true" viewBox="0 0 80 72"><defs><linearGradient id="ivG" x2="0" y2="1"><stop stop-color="#fff0b8"/><stop offset=".5" stop-color="#d29a3e"/><stop offset="1" stop-color="#6d4413"/></linearGradient><linearGradient id="ivH" x2="0" y2="1"><stop stop-color="#8c9a62"/><stop offset="1" stop-color="#46512f"/></linearGradient><radialGradient id="ivB" cy=".35"><stop stop-color="#3f7087"/><stop offset="1" stop-color="#13232c"/></radialGradient><clipPath id="ivC"><path d="M9 6H71L76 11V61L71 66H9L4 61V11Z"/></clipPath></defs>'+
  plate+'<g clip-path="url(#ivC)"><path d="M0 0H80V72H0Z" fill="url(#ivB)"/>'+man(53,30,.95,'#3d4a4f')+man(30,33,1.12,'#59663f')+'</g>'+
  '<circle cx="64" cy="17" r="12.500" fill="url(#ivG)" stroke="#3a2408" stroke-width="1.500"/><path d="M61.500 10H66.500V14.500H71V19.500H66.500V24H61.500V19.500H57V14.500H61.500Z" fill="#4a2c07"/></svg>';
}
const word=(n,one,few,many)=>{const a=n%100,b=n%10;return tr(a>10&&a<15?many:b===1?one:b>1&&b<5?few:many)};
export const friendsWord=n=>lang==='en'?n===1?'friend':'friends':word(n,'друг','друга','друзей');
export function inviteWindow(s,{btn,art,face,plain,fmt,unit}){
 const I=s.invite,F=s.invites||{total:0,done:0,list:[]},done=Math.min(I.max,F.done),ready=inviteReady(s),won=troopsFor(s,I.got,done);
 const gold=(label,cmd,cls='')=>btn(label,cmd).replace('<button','<button class="brass '+cls+'"');
 const next=I.steps.find(([at])=>at>done);
 const step=(n,icon,text)=>'<li><i>'+icon+'</i><b>'+n+'</b><span>'+text+'</span></li>';
 const hero='<section class="muster"><i class="rays"></i><div class="fan">'+I.steps.map(([,id],i)=>'<img alt="" style="--i:'+(i-1.5)+'" src="'+unit(id).image+'">').join('')+'</div><img class="major" alt="" src="img/commander.webp"><div class="call"><h2>'+tr('Зови друзей в бой!')+'</h2><p>'+tr('За каждого друга')+'</p><strong>'+art('tokens')+'+'+I.each+'</strong></div></section>';
 const claim=ready?'<section class="spoils"><h3>'+tr('Награда ждёт!')+'</h3><div class="haul"><span>'+art('tokens')+'<b>×'+fmt(ready*I.each)+'</b></span>'+won.map(w=>'<span><img alt="" src="'+unit(w.id).image+'"><b>×'+fmt(w.n)+'</b></span>').join('')+'</div>'+gold(tr('Забрать'),'inviteClaim','take')+'</section>':'';
 const how='<ol class="path">'+step(1,art('news'),tr('Отправь другу свою ссылку'))+step(2,art('hq'),tr('Друг растит штаб до уровня')+' '+I.hq)+step(3,art('tokens'),tr('Тебе')+' '+I.each+' '+tr('жетонов'))+'</ol>';
 const track='<section class="ladder"><header><span>'+tr('Друзей в строю')+'</span><b>'+done+'<small> / '+I.max+'</small></b></header><div class="rail"><i style="width:'+done/I.max*100+'%"></i>'+I.steps.map(([at,id])=>'<em class="'+(done>=at?'won':'')+'" style="left:'+at+'%"><img alt="" src="'+unit(id).image+'"><u>'+at+'</u></em>').join('')+'</div>'+
  '<p>'+(next?tr('До следующей награды')+': <b>'+(next[0]-done)+' '+friendsWord(next[0]-done)+'</b>':tr('Все награды собраны. Ты легенда, командир!'))+'</p></section>';
 const cards='<div class="trophies">'+I.steps.map(([at,id,n])=>{
  const u=unit(id),state=I.got>=at?'taken':done>=at?'open':'';
  return '<article class="'+state+'"><img alt="" src="'+u.image+'"><span class="need">'+at+' '+friendsWord(at)+'</span><div><b>'+tr(u.name)+'</b><strong>×'+fmt(n)+'</strong></div>'+
   (state==='taken'?'<em>✓ '+tr('Получено')+'</em>':state==='open'?'<em>'+tr('Готово')+'</em>':'<progress max="'+at+'" value="'+done+'"></progress>')+'</article>'}).join('')+'</div>';
 const wait=F.total-F.list.length,rows=F.list.map(f=>'<li class="'+(f.ok?'ok':'')+'">'+face(f.photo)+'<span><b>'+plain(f.name)+'</b>'+(f.ok?'<small>'+tr('Штаб')+' '+I.hq+' ✓</small>':'<progress max="'+I.hq+'" value="'+(f.hq||1)+'"></progress><small>'+tr('Штаб')+' '+(f.hq||1)+' / '+I.hq+'</small>')+'</span><strong>'+(f.ok?'+'+I.each+art('tokens'):'')+'</strong></li>').join('');
 return hero+claim+'<div class="summon">'+gold(tr('Пригласить друга'),'inviteSend','big')+btn(tr('Скопировать ссылку'),'inviteCopy')+'</div>'+how+track+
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
