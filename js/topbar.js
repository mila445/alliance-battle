// Данные запуска используются для отображения. Баланс и авторизацию определяет Worker.
const launch = new URLSearchParams(location.hash.slice(1)).get('tgWebAppData');
export const initData = window.Telegram?.WebApp?.initData || launch || '';
let user;
try { user = JSON.parse(new URLSearchParams(initData).get('user')); } catch {}
const defaultName = user?.username ? '@'+user.username : user?.first_name || 'Командир';
const storageKey = 'ab_nick_'+(user?.id || 'guest');
const art = {
  fuel: ['#ff8464','#ab3023',`<path d="M8 10V4H23V10H19V8H12V11M24 7L29 4L32 9L27 12" fill="#c4cbd1"/>
    <path d="M5 14L11 9H25L31 14V32H5Z" fill="url(#alloy-fuel)" stroke="#ffaf8d"/>
    <path d="M9 15L27 29M27 15L9 29" stroke="#922a1e" stroke-width="3"/>
    <path d="M18 14Q8 26 18 27Q28 26 18 14" fill="#ffe2a5"/>`],
  energy:['#ffe887','#ea870e',`<path d="M19 2L5 21H15L11 34L31 12H21L26 2Z" fill="url(#alloy-energy)" stroke="#ffe7a0" stroke-width="1.3"/><path d="M20 4L9 19H13L23 4" fill="#fff6ce"/>`],
  food:['#c0d48a','#526736',`<path d="M4 11L12 5H30L33 10V27L26 32H4Z" fill="#4b602d" stroke="#b1c88b"/><path d="M4 11H26V32H4Z" fill="url(#alloy-food)"/><path d="M4 11L12 5H30L26 11Z" fill="#dde5ab"/><path d="M4 15H26L33 10M8 11V32M23 11V32" fill="none" stroke="#435531" stroke-width="2"/><path d="M16 18V29M11 23H21" stroke="#fff5c7" stroke-width="3"/>`],
  stars:['#fff49b','#f0a016',`<path d="M18 2L23 12L34 14L26 22L28 33L18 28L8 33L10 22L2 14L13 12Z" fill="url(#alloy-stars)" stroke="#ffeb9b"/><path d="M18 2V19L2 14L13 12ZM18 19L28 33L26 22L34 14Z" fill="#fff4b4"/><path d="M18 19V28L8 33Z" fill="#cb7412"/>`]
};
export function icon(k) {
  const [a,b,body]=art[k];
  return `<svg viewBox="0 0 36 36" aria-hidden="true"><defs><linearGradient id="alloy-${k}" x2=".3" y2="1"><stop stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient></defs>${body}</svg>`;
}
export function mountBar(hud, RES, fmt) {
  const keys=Object.keys(art);
  hud.innerHTML=`<button class="identity" aria-label="Профиль командира"><span class="avatar">
    <svg viewBox="0 0 40 40" aria-hidden="true"><path fill="#e9c47a" d="M4 8L20 14L36 8V15L20 21L4 15ZM4 19L20 25L36 19V26L20 33L4 26Z"/></svg></span>
    <span class="callsign"><small>${user?'Telegram':'Гость'}</small><b dir="auto"></b></span></button>
    <div class="supplies">${keys.map(k=>`<button class="chip" data-r="${k}" style="--tone:${art[k][0]}">${icon(k)}<span><small>${RES[k]?.name||'Звёзды'}</small><b>—</b></span>${k==='stars'?'':'<i></i>'}</button>`).join('')}</div>
    <button class="reconnect" hidden>Нет связи · Повторить</button>`;
  const name=hud.querySelector('b');
  let nickname='';
  try { nickname=localStorage.getItem(storageKey)||''; } catch {}
  name.textContent=nickname||defaultName;
  if (typeof user?.photo_url==='string' && /^https:\/\/(?:[\w-]+\.)*(?:t\.me|telegram\.org|telegram-cdn\.org)\//i.test(user.photo_url)) {
    const photo=new Image();
    photo.referrerPolicy='no-referrer';
    photo.alt='';
    photo.onload=()=>hud.querySelector('.avatar').replaceChildren(photo);
    photo.src=user.photo_url;
  }
  const dialog=document.createElement('dialog');
  dialog.id='profile';
  dialog.innerHTML=`<form><h3>Профиль командира</h3><p></p><label>Ник в игре<input maxlength="24" autocomplete="off" enterkeyhint="done"></label>
    <small>Ник сохраняется на этом устройстве. Оставьте поле пустым, чтобы вернуть исходное имя.</small>
    <div><button type="button">Отмена</button><button>Сохранить</button></div></form>`;
  document.body.append(dialog);
  const input=dialog.querySelector('input');
  dialog.querySelector('p').textContent=user?'Telegram · '+defaultName:'Гостевой профиль';
  input.placeholder=defaultName;
  hud.querySelector('.identity').onclick=()=>{
    input.value=nickname;
    dialog.showModal();
  };
  dialog.querySelector('button').onclick=()=>dialog.close();
  dialog.querySelector('form').onsubmit=e=>{
    e.preventDefault();
    const value=input.value.trim();
    try { localStorage.setItem(storageKey,value); }
    catch {dialog.querySelector('small').textContent='Хранилище недоступно. Ник не сохранён.';return;}
    nickname=value;
    name.textContent=value||defaultName;
    dialog.close();
  };
  const chips=Array.from(hud.querySelectorAll('.chip'));
  return (S,offline,now)=>{
    hud.querySelector('.reconnect').hidden=!offline;
    hud.querySelector('.supplies').hidden=offline;
    if (!S||offline) return;
    chips.forEach((chip,i)=>{
      const k=keys[i], star=k==='stars', v=Math.floor(star?S.stars:now(k));
      const key=v+'/'+S.cap;
      if(chip.dataset.value===key) return;
      chip.dataset.value=key;
      chip.querySelector('b').textContent=v>=1000000?Math.floor(v/100000)/10+'М':v>=10000?Math.floor(v/100)/10+'К':fmt(v);
      const title=(RES[k]?.name||'Звёзды')+' · '+fmt(v)+(star?'':' / '+fmt(S.cap));
      chip.setAttribute('aria-label',title);
      chip.title=title;
      if(!star) chip.style.setProperty('--fill',Math.min(100,100*v/S.cap)+'%');
    });
  };
}
