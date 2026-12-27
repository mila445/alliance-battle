// Снег на рамках: шапки сверху и сосульки снизу рисуются под точную ширину каждой рамки.
const root=document.querySelector('#ops'),cache=new Map();
const hash=(i,s)=>{const x=Math.sin(i*127.1+s*311.7)*43758.5453;return x-Math.floor(x)};
const wave=(x,step,s)=>{const i=Math.floor(x/step),f=x/step-i,k=f*f*(3-2*f);return hash(i,s)*(1-k)+hash(i+1,s)*k};
function draw(w,h,paint){const c=document.createElement('canvas'),k=3;c.width=w*k;c.height=h*k;const g=c.getContext('2d');g.scale(k,k);paint(g);return link(c)}
// Картинку отдаём короткой ссылкой. Целиком в стилях она занимала сотню тысяч букв, и браузер перечитывал их в каждом кадре.
const link=c=>new Promise(done=>c.toBlob(b=>done('url('+(b?URL.createObjectURL(b):c.toDataURL())+')')));
// up — высота шапки над кромкой, down — насколько снег свисает на рамку.
function cap(w,up,down,s){
 const id=['c',w,up,down,s].join();if(cache.has(id))return cache.get(id);
 const edge=Math.min(w*.18,up*2.4),taper=x=>{const t=Math.min(1,Math.min(x,w-x)/edge);return Math.sqrt(Math.max(0,1-(1-t)**2))};
 const top=x=>up+1.5-taper(x)*up*(.42+.4*wave(x,Math.max(14,w/9),s)+.18*wave(x,7,s+1));
 const low=x=>up+1.5+taper(x)*(1+down*(.15+.85*wave(x,9+up*.5,s+2)**2.2));
 const url=draw(w,up+down+5,g=>{
  const path=dy=>{g.beginPath();g.moveTo(0,up+1.5);for(let x=0;x<=w;x+=1)g.lineTo(x,top(x));for(let x=w;x>=0;x-=1)g.lineTo(x,low(x)+dy);g.closePath()};
  path(1.6);g.fillStyle='#0a1c2e66';g.fill();
  path(0);const f=g.createLinearGradient(0,0,0,up+down+2);f.addColorStop(0,'#ffffff');f.addColorStop(.5,'#f3f8fe');f.addColorStop(.8,'#cfe1f3');f.addColorStop(1,'#a9c6e2');g.fillStyle=f;g.fill();
  g.save();g.clip();g.lineWidth=2.2;g.strokeStyle='#9fc0e08c';g.beginPath();for(let x=0;x<=w;x++)g.lineTo(x,low(x)-.2);g.stroke();
  g.lineWidth=1.2;g.strokeStyle='#fff';g.beginPath();for(let x=0;x<=w;x++)g.lineTo(x,top(x)+.7);g.stroke();
  for(let i=0;i<w/11;i++){g.fillStyle=i%3?'#b9d3ec99':'#ffffff';g.beginPath();g.arc(hash(i,s+5)*w,up*.5+hash(i,s+6)*(up*.6+down*.4),.35+hash(i,s+7)*.6,0,7);g.fill()}
  g.restore();
 });
 cache.set(id,url);return url;
}
function ice(w,h,s){
 const id=['i',w,h,s].join();if(cache.has(id))return cache.get(id);
 const url=draw(w,h+2,g=>{
  for(let x=5+hash(1,s)*8,i=0;x<w-7;i++){
   const b=2.2+hash(i,s+1)*2.6,l=h*(.22+.78*hash(i,s+2)**1.8),f=g.createLinearGradient(x-b,0,x+b,0);
   f.addColorStop(0,'#8fc4ea');f.addColorStop(.35,'#f4fbff');f.addColorStop(.6,'#c4e2f7');f.addColorStop(1,'#6fa9d4');
   g.globalAlpha=.9;g.fillStyle=f;g.beginPath();g.moveTo(x-b,0);g.quadraticCurveTo(x-b*.45,l*.55,x,l);g.quadraticCurveTo(x+b*.45,l*.55,x+b,0);g.closePath();g.fill();
   x+=b*2+1+hash(i,s+3)*(hash(i,s+4)<.3?34:9);
  }
 });
 cache.set(id,url);return url;
}
// Что укрываем: шапка [над, на рамке], сосульки.
const spots=[['#ops>header',7,10,11],['#ops #nav',6,6,6],['#ops #planet',7,7,0],['#ops aside button',7,6,7],['#ops #fortune',6,6,0],['#ops #comrades',8,8,0],['#ops #tools button',4,5,0],['#ops #strip',9,8,0],['#ops #mapPlaces',6,6,6],['#ops #mapHome',6,6,0],['#ctrl #home',7,6,7],['#ctrl #build',7,7,6],['#ops header section button',2,5,0]];
const seen=new WeakMap();
// Стили игры грузятся отдельно и могут прийти позже снега. До них рамки стоят не на местах: ждём.
// Панели, которые стили прибивают к экрану, трогать нельзя никогда: иначе полоска профиля уезжает под нижний край.
const pinned=/header$|#(planet|fortune|comrades|strip|mapPlaces|mapHome)$/;
let styled=false;
const ready=()=>styled||=[...document.querySelectorAll('link[rel=stylesheet]')].every(l=>l.sheet)&&getComputedStyle(root.querySelector('header')).position==='fixed';
function dress(){
 if(!ready())return;
 // Сначала меряем всё, потом меняем: вперемешку браузер пересчитывал бы всю страницу на каждую рамку.
 let n=0;const jobs=[];
 for(const [q,up,down,drop] of spots)for(const e of document.querySelectorAll(q)){
  n++;const width=e.offsetWidth,w=Math.round(width/4)*4;if(!w||seen.get(e)===w)continue;seen.set(e,w);
  const st=getComputedStyle(e);jobs.push({e,w,width,up,down,drop,n,still:st.position==='static'&&!pinned.test(q),top:parseFloat(st.borderTopWidth)||0,left:parseFloat(st.borderLeftWidth)||0,low:parseFloat(st.borderBottomWidth)||0});
 }
 for(const {e,w,width,up,down,drop,n,still,top,left,low} of jobs){
  e.classList.add('snowy');if(still)Object.assign(e.style,{position:'relative',inset:'auto'});
  const set=(k,v)=>e.style.setProperty(k,v);
  cap(w,up,down,n%7).then(url=>set('--cap',url));set('--capH',up+down+5+'px');set('--capY',-top-up-.5+'px');set('--capX',-left+'px');set('--capW',width+'px');
  if(drop){ice(w,drop,n%7).then(url=>set('--ice',url));set('--iceH',drop+2+'px');set('--iceY',-low-drop+'px')}
 }
}
// Окно прокручивается, поэтому его снег лежит отдельным слоем поверх рамки.
const roof=document.createElement('div');roof.id='roofSnow';roof.hidden=true;roof.setAttribute('aria-hidden','true');root.append(roof);
function cover(){
 const e=document.querySelector('#sheet.open');roof.hidden=!e;if(!e)return;
 const b=e.getBoundingClientRect(),w=Math.round(b.width/4)*4;if(!w)return;
 const at=[b.left,b.top,b.width].join();if(roof.at===at)return;roof.at=at;
 Object.assign(roof.style,{left:b.left+'px',top:b.top-8+'px',width:b.width+'px',zIndex:(+getComputedStyle(e).zIndex||9)+1});
 if(roof.w!==w){roof.w=w;cap(w,8,8,3).then(url=>{if(roof.w===w)roof.style.backgroundImage=url})}
}
const css=document.createElement('style');css.textContent=`
.snowy::before{content:""!important;position:absolute!important;inset:auto!important;top:var(--capY)!important;left:var(--capX)!important;width:var(--capW)!important;height:var(--capH)!important;margin:0!important;background:var(--cap) 0 0/100% 100% no-repeat!important;border:0!important;border-radius:0!important;transform:none!important;animation:none!important;opacity:1!important;pointer-events:none;z-index:3}
.snowy:not(header section button):not(#planet):not(#fortune):not(#comrades):not(#strip)::after{content:"";position:absolute;left:var(--capX);bottom:var(--iceY);width:var(--capW);height:var(--iceH);background:var(--ice) 0 0/100% 100% no-repeat;pointer-events:none;z-index:-1}
#ops header section button.snowy::before{top:-6px!important;left:-5px!important}
`;
css.textContent+='#roofSnow{position:fixed;height:21px;background-size:100% 100%;pointer-events:none;z-index:9}#roofSnow[hidden]{display:none}';document.head.append(css);document.documentElement.classList.add('winter');
// ---------- гирлянда по краю карточек бойцов и техники: еловая нить с лампочками, картинку не закрывает ----------
function festoon(shift){
 const c=document.createElement('canvas'),K=3,S=112;c.width=c.height=S*K;const g=c.getContext('2d');g.scale(K,K);g.lineCap='round';
 const tones=['#ff3b30','#ffc02e','#2ee06a','#3aa0ff','#ff5ac8'],bulb=(x,y,i)=>{const on=(i+shift)%2===0,t=tones[i%5];
  if(on){const f=g.createRadialGradient(x,y,0,x,y,7.5);f.addColorStop(0,t+'cc');f.addColorStop(1,t+'00');g.fillStyle=f;g.beginPath();g.arc(x,y,7.5,0,7);g.fill()}
  g.fillStyle=on?t:'#1d2b2bcc';g.beginPath();g.arc(x,y,2.9,0,7);g.fill();if(!on){g.fillStyle=t+'99';g.beginPath();g.arc(x,y,2.6,0,7);g.fill()}
  g.fillStyle=on?'#fffbe8':'#ffffff66';g.beginPath();g.arc(x-.7,y-.8,on?1.3:.7,0,7);g.fill()};
 // Одна сторона: ветка идёт волной с шагом 48, поэтому кусок повторяется без шва.
 for(let side=0;side<4;side++){
  g.save();g.translate(S/2,S/2);g.rotate(side*Math.PI/2);g.translate(-S/2,-S/2);
  const at=x=>9+1.9*Math.sin((x-32)/48*Math.PI*2);
  for(let pass=0;pass<3;pass++)for(let x=9;x<S-9;x+=.75){const n=Math.floor(x/.75),a=(n%2?1:-1)*(.7+hash(n%64,pass+3)*.75)+(pass-1)*.12,l=3+hash(n%64,pass)*2.6;g.strokeStyle=['#0f4a2a','#1c7a40','#48ad63'][pass];g.lineWidth=pass===2?.45:.8;g.beginPath();g.moveTo(x,at(x));g.lineTo(x+l*Math.cos(a),at(x)+l*Math.sin(a));g.stroke()}
  for(let i=0;i<3;i++){const x=40+i*16;bulb(x,at(x)+1.5,i+side)}
  g.restore();
 }
 // Углы: бант и лампочка.
 for(const [x,y,i] of [[10,10,0],[S-10,10,1],[S-10,S-10,2],[10,S-10,3]]){if(i<2){g.fillStyle='#d3202a';for(const s of [-1,1]){g.beginPath();g.ellipse(x+s*4.4,y-.6,4.6,2.9,s*.35,0,7);g.fill();g.beginPath();g.ellipse(x+s*2.4,y+4.6,1.5,4.2,-s*.35,0,7);g.fill()}g.fillStyle='#ff6a5e';g.beginPath();g.arc(x,y,2.2,0,7);g.fill()}else bulb(x,y,i+1)}
 return link(c);
}
{
 Promise.all([festoon(0),festoon(1)]).then(([A,B])=>{const frame='96/20px/6px round',sel=n=>['.carousel .unit .slide img','.rankFace img','.trophies article>img'].map(q=>n+' '+q).join();
 css.textContent+=':root{--fest:'+A+';--fest2:'+B+'}'+sel('#ops #sheet')+'{box-sizing:border-box;border:8px solid transparent;border-image:var(--fest) '+frame+'}#ops #sheet .trophies article>img{border-width:12px;border-image-width:17px;border-image-outset:0}#ops .rankFace{overflow:visible}#ops #sheet .rankFace img{border-radius:8px}#ops #sheet .carousel .unit.lock .slide img{border-image-source:var(--fest2)}'+
 '@keyframes festoon{0%,49%{border-image-source:var(--fest)}50%,100%{border-image-source:var(--fest2)}}'+sel(':root[data-fx=high] #ops #sheet')+'{animation:festoon 1.8s step-end infinite}@media(prefers-reduced-motion:reduce){'+sel(':root #ops #sheet')+'{animation:none!important}}';});
}
const all=()=>{dress();cover()};all();setInterval(all,700);addEventListener('resize',cover);
let wait;new MutationObserver(()=>{if(!wait)wait=requestAnimationFrame(()=>{wait=0;all()})}).observe(root,{childList:true,subtree:true,attributes:true,attributeFilter:['class']});
