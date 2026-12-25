// Снег на рамках: шапки сверху и сосульки снизу рисуются под точную ширину каждой рамки.
const root=document.querySelector('#ops'),cache=new Map();
const hash=(i,s)=>{const x=Math.sin(i*127.1+s*311.7)*43758.5453;return x-Math.floor(x)};
const wave=(x,step,s)=>{const i=Math.floor(x/step),f=x/step-i,k=f*f*(3-2*f);return hash(i,s)*(1-k)+hash(i+1,s)*k};
function draw(w,h,paint){const c=document.createElement('canvas'),k=3;c.width=w*k;c.height=h*k;const g=c.getContext('2d');g.scale(k,k);paint(g);return 'url('+c.toDataURL()+')'}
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
function dress(){
 let n=0;
 for(const [q,up,down,drop] of spots)for(const e of document.querySelectorAll(q)){
  n++;const w=Math.round(e.offsetWidth/4)*4;if(!w||seen.get(e)===w)continue;seen.set(e,w);
  e.classList.add('snowy');const st=getComputedStyle(e);if(st.position==='static')Object.assign(e.style,{position:'relative',inset:'auto'});
  e.style.setProperty('--cap',cap(w,up,down,n%7));e.style.setProperty('--capH',up+down+5+'px');e.style.setProperty('--capY',-(parseFloat(st.borderTopWidth)||0)-up-.5+'px');e.style.setProperty('--capX',-(parseFloat(st.borderLeftWidth)||0)+'px');e.style.setProperty('--capW',e.offsetWidth+'px');
  if(drop){e.style.setProperty('--ice',ice(w,drop,n%7));e.style.setProperty('--iceH',drop+2+'px');e.style.setProperty('--iceY',-(parseFloat(st.borderBottomWidth)||0)-drop+'px')}
 }
}
// Окно прокручивается, поэтому его снег лежит отдельным слоем поверх рамки.
const roof=document.createElement('div');roof.id='roofSnow';roof.hidden=true;roof.setAttribute('aria-hidden','true');root.append(roof);
function cover(){
 const e=document.querySelector('#sheet.open');roof.hidden=!e;if(!e)return;
 const b=e.getBoundingClientRect(),w=Math.round(b.width/4)*4;if(!w)return;
 Object.assign(roof.style,{left:b.left+'px',top:b.top-8+'px',width:b.width+'px',zIndex:(+getComputedStyle(e).zIndex||9)+1});
 if(roof.w!==w){roof.w=w;roof.style.backgroundImage=cap(w,8,8,3)}
}
const css=document.createElement('style');css.textContent=`
.snowy::before{content:""!important;position:absolute!important;inset:auto!important;top:var(--capY)!important;left:var(--capX)!important;width:var(--capW)!important;height:var(--capH)!important;margin:0!important;background:var(--cap) 0 0/100% 100% no-repeat!important;border:0!important;border-radius:0!important;transform:none!important;animation:none!important;opacity:1!important;pointer-events:none;z-index:3}
.snowy:not(header section button):not(#planet):not(#fortune):not(#comrades):not(#strip)::after{content:"";position:absolute;left:var(--capX);bottom:var(--iceY);width:var(--capW);height:var(--iceH);background:var(--ice) 0 0/100% 100% no-repeat;pointer-events:none;z-index:-1}
#ops header section button.snowy::before{top:-6px!important;left:-5px!important}
`;
css.textContent+='#roofSnow{position:fixed;height:21px;background-size:100% 100%;pointer-events:none;z-index:9}#roofSnow[hidden]{display:none}';document.head.append(css);document.documentElement.classList.add('winter');
const all=()=>{dress();cover()};all();setInterval(all,700);addEventListener('resize',cover);
let wait;new MutationObserver(()=>{if(!wait)wait=requestAnimationFrame(()=>{wait=0;all()})}).observe(root,{childList:true,subtree:true,attributes:true,attributeFilter:['class']});
