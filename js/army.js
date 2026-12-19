const foot=s=>[...s.units,...(s.medical||[]).filter(u=>u.kind==='troops')];
import { picture } from './vehicles.js';
const total=(s,u)=>(s.army[u.id]||0)+(s.safe.army[u.id]||0);
export function armyCards(s){
 function section(title,list,empty){
  const cards=list.filter(u=>total(s,u)).map(u=>{
   const hidden=s.safe.army[u.id]||0;
   return '<button class="mini" data-a="zoom" data-name="'+u.name+'"><img alt="" src="'+picture(u)+'"><b>'+u.name+'</b><span>× '+total(s,u)+'</span>'+(hidden?'<small>Укрыто '+hidden+'</small>':'')+'</button>';
  }).join('');
  return '<h4>'+title+'</h4>'+(cards?'<div class="squad">'+cards+'</div>':'<small>'+empty+'</small>');
 }
 return section('Наземные войска',foot(s),'Наймите бойцов в военкомате')+
 section('Транспорт и танки',[...s.fleet,...(s.medical||[]).filter(u=>u.id==='10451')],'Выпустите технику на заводе')+
 section('Авиация',(s.medical||[]).filter(u=>u.id==='10453'),'Самолётов пока нет');
}

export function shelterPanel(s,resources){
 const limit=s.quota.army;
 function field(type,id,title,count,max,current,image=''){
   const label=title+' · '+count;
   return `<div class="allocation">
    ${image?'<img alt="" src="'+image+'">':''}
    <div><label for="qty-${id}">${label}</label>
    <input aria-label="${title}" type="range" min="0" max="${max}" value="${current}">
    <small>Можно укрыть до ${max}</small></div>
    <input type="number" inputmode="numeric" min="0" max="${max}" id="qty-${id}" data-type="${type}" data-id="${id}" value="${current}">
   </div>`;
 }
 const stocks=Object.entries(resources).map(([k,r])=>field('res',k,r.icon+' '+r.name,s.res[k]+s.safe.res[k],Math.max(s.safe.res[k],s.quota.res[k]),s.safe.res[k])).join('');
 const units=foot(s).filter(u=>total(s,u)).map(u=>field('army',u.id,u.name,total(s,u),Math.min(total(s,u),limit),s.safe.army[u.id]||0,picture(u))).join('');
 return `<div class="summary reserve"><h4>Ресурсы · по ${s.limits.res} ед.</h4>
 <small>Укажите, сколько оставить в укрытии. Ноль вернёт весь запас этого вида на базу.</small>
 ${stocks}<h4>Бойцы · ${s.limits.army} мест <span id="usedReserve"></span></h4>
 ${units||'<p>Бойцов пока нет. Наберите их в военкомате.</p>'}
 <small>Общий лимит на все отряды. Техника остаётся на базе.</small></div>
 <button class="btn" data-a="reserve">Сохранить резерв</button>
 <div class="links"><button data-a="release">Вернуть всё на базу</button></div>`;
}

export function bindReserve(sheet,s){
 const fields=[...sheet.querySelectorAll('.allocation')];
 const used=except=>fields.reduce((sum,f)=>f===except?sum:sum+(f.querySelector('[data-type=army]')?.valueAsNumber||0),0);
 const draw=()=>sheet.querySelector('#usedReserve').textContent=used()+' / '+s.quota.army;
 for(const field of fields){
  const [slider,number]=field.querySelectorAll('input');
  let previous=+number.value;
  function change(e){
   const left=number.dataset.type==='army'?s.quota.army-used(field):+number.max;
   const value=Math.max(0,Math.min(+number.max,left,Math.floor(+e.target.value||0)));
   slider.value=value;
   if(e.target!==number||number.value!=='')number.value=value;
   previous=value;
   sheet.dataset.dirty='1';draw();
  }
  number.onblur=()=>number.value=previous;
  number.oninput=slider.oninput=change;
 }
 draw();
}
export function readReserve(sheet,s){
 const choice={res:{},army:Object.fromEntries(foot(s).map(u=>[u.id,0]))};
 for(const input of sheet.querySelectorAll('.allocation [data-type]'))choice[input.dataset.type][input.dataset.id]=+input.value;
 return choice;
}
