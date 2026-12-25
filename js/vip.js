// Знак VIP в верхней панели, окно «Мой VIP» и праздник нового уровня. Уровни, пороги и льготы приходят с сервера.
import {tr,lang} from './i18n.js';
export const vipTone=['#c9d8e0','#ffd45e','#ffd45e','#ffd45e','#ffbf3f','#ffab3f','#5fc2ff','#ffbf3f','#ffab3f','#8fd0ff','#ff6a45'];
// Знак по картинке Куна (img/vip). Сияние, блик и искры добавляет command.css, на экономной графике их нет.
// Отношение ширины к высоте каждой картинки: ширину задаём числом, Safari на айфоне сам её считает неверно и сплющивает знак.
const vipRatio=[.6741,.6259,.6037,.6037,.6741,.637,.6181,.6632,.6042,.625,.6458];
export const vipBadge=(n,cls='')=>'<span class="vb '+cls+'" style="--r:'+vipRatio[n]+';--tone:'+vipTone[n]+';--p:url(img/vip/'+n+'.webp);--w:'+n+'" role="img" aria-label="VIP '+n+'"><img alt="" src="img/vip/'+n+'.webp"><i></i><i></i><i></i></span>';
export const vipLevel=(s,n)=>({speed:Math.round(n*s.vipGives.speed*100),builder:n>=s.vipGives.builder,at:n?s.shop.vip[n-1]:0});
const word=n=>{const a=n%100,b=n%10;return lang==='en'?n===1?tr('жетон'):tr('жетонов'):tr(a>10&&a<15?'жетонов':b===1?'жетон':b>1&&b<5?'жетона':'жетонов')};
export function vipWindow(s,pick,{btn,art,fmt}){
 const top=s.shop.vip.length,now=s.vip,next=Math.min(top,now+1),max=now===top;
 const to=s.shop.vip[next-1],part=max?1:Math.max(0,Math.min(1,s.spent/to)),left=Math.max(0,to-s.spent);
 // Сцена по картине Куна (img/vip/scene): вертолёты, огни и луна — отдельные слои, их свет и движение задаёт command.css.
 const pic=(cls,file)=>'<img class="'+cls+'" alt="" src="img/vip/'+file+'.webp">';
 const scene='<div class="vipScene" aria-hidden="true"><i class="moon"></i><i class="beam"></i><i class="smoke"></i>'+
  '<span class="heli one">'+pic('','body')+pic('rotor','rotor')+'<u></u></span><span class="heli two">'+pic('','h2')+'<u></u></span><span class="heli three">'+pic('','h3')+'<u></u></span>'+
  '<i class="lamp a"></i><i class="lamp b"></i><i class="fire a"></i><i class="fire b"></i><i class="fire c"></i><i class="pool"></i>'+[8,19,33,47,62,78,91].map((x,k)=>'<i class="ember" style="left:'+x+'%;--n:'+k+'"></i>').join('')+'</div>';
 const plate=(text,cls)=>'<figcaption class="'+cls+'"><span>'+text+'</span></figcaption>';
 const stage='<div class="vipStage" style="--tone:'+vipTone[max?now:next]+'">'+scene+'<div class="vipPair'+(max?' alone':'')+'"><figure'+(max?' class="goal"':'')+'>'+(max?'<i class="burst"></i>':'')+vipBadge(now,'grand')+plate(tr('Сейчас'),max?'gold':'')+'</figure>'+
  (max?'':'<b class="vipWay" aria-hidden="true"><u></u><u></u></b><figure class="goal"><i class="burst"></i>'+vipBadge(next,'grand')+plate(tr('Следующий'),'gold')+'</figure>')+'</div>'+
  '<div class="vipBar" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="'+Math.floor(part*100)+'"><div><i style="width:'+(part*100).toFixed(1)+'%"></i><b>'+(max?fmt(s.spent):fmt(s.spent)+' / '+fmt(to))+'</b></div></div>'+
  '<div class="vipLeft"><span>'+(max?tr('Высший уровень. Выше только небо!'):'<em aria-hidden="true"></em>'+tr('До')+' VIP '+next+' '+tr('осталось потратить')+' <strong>'+art('tokens')+fmt(left)+' '+word(left)+'</strong>')+'</span></div></div>';
 // Лента уровней: любой можно нажать и посмотреть, что он даёт.
 const strip='<div class="vipStrip">'+Array.from({length:top+1},(_,n)=>btn(vipBadge(n)+'<small>'+(n<=now?'✓':art('tokens')+fmt(s.shop.vip[n-1]))+'</small>','vipLook '+n).replace('<button','<button aria-pressed="'+(n===pick)+'" class="'+(n===pick?'on ':'')+(n===now?'mine':n>now?'ahead':'')+'"')).join('')+'</div>';
 const a=vipLevel(s,now),b=vipLevel(s,pick),same=pick===now;
 const row=(icon,title,was,will,up)=>'<li class="'+(up?'up':'')+'">'+art(icon)+'<span>'+title+'</span><b>'+(same||was===will?will:'<s>'+was+'</s> → '+will)+'</b></li>';
 const yes=v=>v?tr('навсегда'):'—';
 const gives='<div class="vipGives"><div class="vipHead">'+vipBadge(pick)+'<h3>VIP '+pick+'</h3><span>'+(same?tr('Твой уровень'):pick<now?tr('Уже пройден'):art('tokens')+fmt(Math.max(0,b.at-s.spent))+' '+tr('ещё'))+'</span></div><ul>'+
  row('build',tr('Скорость стройки'),'+'+a.speed+'%','+'+b.speed+'%',b.speed>a.speed)+
  row('troops',tr('Скорость найма'),'+'+a.speed+'%','+'+b.speed+'%',b.speed>a.speed)+
  row('sites',tr('Второй строитель'),yes(a.builder),yes(b.builder),b.builder&&!a.builder)+'</ul>'+
  (!b.builder?'<p>'+tr('Второй строитель навсегда — с')+' VIP '+s.vipGives.builder+'</p>':'')+'</div>';
 return stage+(max?'':btn(tr('Пополнить жетоны'),'go shop').replace('<button','<button class="brass big wide"'))+strip+gives+
  '<p class="vipNote">'+tr('VIP растёт, когда ты тратишь жетоны, и остаётся навсегда. Подаренные и заработанные жетоны тоже считаются.')+'</p>';
}
export function vipFeast(s,{btn}){
 const g=vipLevel(s,s.vip),first=s.vip===s.vipGives.builder;
 return '<i class="rays"></i>'+vipBadge(s.vip,'grand huge')+'<h2>'+tr('Новый уровень')+': VIP '+s.vip+'</h2><p>'+tr('Стройка и наём теперь быстрее на')+' '+g.speed+'%'+(first?'<br><b>'+tr('Второй строитель')+' — '+tr('навсегда')+'!</b>':'')+'</p>'+
  btn(tr('Отлично!'),'grand').replace('<button','<button class="brass"');
}
