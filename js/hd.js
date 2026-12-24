// Карточки в полном качестве — только на высокой графике. Сначала видна обычная, большая подменяет её, когда скачалась.
// Качаем лишь те, что сейчас на экране и показаны крупнее, чем хватает обычной. Файлы: img/hd/<номер>.webp.
const base={units:160,vehicles:256,'cards/aviation':341,scouts:341,commanders:512,medical:512};
const parse=src=>/(?:^|\/)img\/(units|vehicles|cards\/aviation|scouts|commanders|medical)\/([\w-]+)\.(?:webp|jpg)$/.exec(src||'');
const ready=new Set(),asked=new Set();
const page=typeof document==='object'&&typeof IntersectionObserver==='function'&&typeof MutationObserver==='function';
const on=()=>document.documentElement.dataset.fx==='high'&&!navigator.connection?.saveData;
// Уже скачанную отдаём сразу, чтобы окно при перерисовке не мигало.
export const sharp=src=>{const m=page&&ready.size&&on()&&parse(src);return m&&ready.has(m[2])?'img/hd/'+m[2]+'.webp':src};
export const wants=(src,width,ratio)=>{const m=parse(src);return !!m&&width*ratio>base[m[1]]*1.15};
function swap(id){
 for(const img of document.querySelectorAll('img')){const m=parse(img.getAttribute('src'));if(m?.[2]===id)img.src='img/hd/'+id+'.webp'}
}
function load(id){
 if(ready.has(id)){swap(id);return}
 if(asked.has(id))return;asked.add(id);
 const big=new Image();big.src='img/hd/'+id+'.webp';
 big.decode().then(()=>{ready.add(id);if(on())swap(id)}).catch(()=>{setTimeout(()=>asked.delete(id),30000)});
}
if(page){
 const seen=new IntersectionObserver(list=>{for(const e of list){
  if(!e.isIntersecting)continue;seen.unobserve(e.target);
  const src=e.target.getAttribute('src');if(on()&&wants(src,e.boundingClientRect.width,devicePixelRatio||1))load(parse(src)[2]);
 }},{rootMargin:'120px'});
 let queued=false;
 const scan=()=>{queued=false;if(on())for(const img of document.querySelectorAll('img[src*="img/"]'))if(!img.hdSeen&&parse(img.getAttribute('src'))){img.hdSeen=true;seen.observe(img)}};
 const later=()=>{if(!queued){queued=true;requestAnimationFrame(scan)}};
 new MutationObserver(later).observe(document.documentElement,{childList:true,subtree:true,attributes:true,attributeFilter:['data-fx']});
}
