// Чтобы на любом телефоне, языке и размере системного шрифта надписи не рвались посреди слова и не вылезали из кнопок:
// если слово не влезло, эта надпись становится чуть мельче. Остальные не трогаем.
const words=/[\p{L}\p{N}\u00a0\u202f'’.,]{2,}/gu,steps=[.94,.88,.82,.76,.7,.64],least=8.5;
const range=document.createRange();
function trouble(n,p,box){
 const s=n.data;words.lastIndex=0;
 for(const m of s.matchAll(words)){
  if(m[0].length<2||s[m.index-1]==='\u00ad')continue;
  range.setStart(n,m.index);range.setEnd(n,m.index+m[0].length);const r=range.getClientRects();
  if(r.length>1){let a=null,b=null;for(const q of r)if(q.width>1){a??=q;b=q}if(a&&Math.abs(a.top-b.top)>4)return true}
 }
 if(!box)return false;
 const pad=box.closest('header')?-2:box.tagName==='BUTTON'?Math.min(8,box.offsetWidth*.07):2;range.selectNodeContents(n);const r=range.getBoundingClientRect(),q=box.getBoundingClientRect();
 return r.width>0&&(r.right>q.right-pad||r.left<q.left+pad||r.bottom>q.bottom+1);
}
const skip='svg,script,style,textarea,select,.carousel .slide,[aria-hidden=true],#lesson';
function one(n){
 const p=n.parentElement;if(!p||!n.data.trim()||p.closest(skip)||!p.offsetParent&&getComputedStyle(p).position!=='fixed')return;
 const c=getComputedStyle(p);let dots=c.textOverflow==='ellipsis'||p.parentElement&&getComputedStyle(p.parentElement).textOverflow==='ellipsis';
 const box=dots?null:p.closest('button,.stat,.rankWhere span,.squad span,.tag');
 if(!trouble(n,p,box))return;
 const size=parseFloat(c.fontSize);p.dataset.tidy='1';
 for(const k of steps){const v=Math.max(least,size*k);p.style.setProperty('font-size',v+'px','important');if(!trouble(n,p,box))return;if(v===least)break}
 // Самое длинное слово на самом узком экране: сжимаем промежутки между буквами и поля кнопки.
 p.style.letterSpacing='-.045em';if(box&&box.tagName==='BUTTON'){box.style.paddingInline='1px';box.dataset.tidy='1'}
 if(trouble(n,p,box))p.style.setProperty('font-size',Math.min(size,least-.9)+'px','important');
}
export function tidy(root){
 if(root.nodeType===3)return one(root);
 if(root.nodeType!==1||!root.isConnected)return;
 const list=[],w=document.createTreeWalker(root,4);while(w.nextNode())list.push(w.currentNode);
 for(const n of list)one(n);
}
// Следим за всем интерфейсом: новое содержимое проверяем один раз, перед показом кадра.
export function keepTidy(root){
 let queue=new Set(),on=false;
 const run=()=>{on=false;const all=[...queue];queue=new Set();for(const e of all)if(!all.some(o=>o!==e&&o.nodeType===1&&o.contains(e)))tidy(e)};
 const later=e=>{queue.add(e);if(!on){on=true;requestAnimationFrame(run)}};
 new MutationObserver(l=>{for(const m of l){if(m.type==='characterData')later(m.target);else for(const n of m.addedNodes)later(n)}}).observe(root,{childList:true,subtree:true,characterData:true});
 let width=root.clientWidth||innerWidth;
 const again=()=>{const w=document.documentElement.clientWidth;if(w===width)return;width=w;for(const e of root.querySelectorAll('[data-tidy]')){e.style.removeProperty('font-size');e.style.removeProperty('letter-spacing');e.style.removeProperty('padding-inline');delete e.dataset.tidy}later(root)};
 addEventListener('resize',again);
 // Окно открывается уже собранным, а меню — просто показывается: проверяем и то и другое, когда стало видно.
 new MutationObserver(l=>{for(const m of l)if(/open|expanded/.test(m.target.className)&&/^(sheet|nav|tools)$/i.test(m.target.id||m.target.tagName))later(m.target)}).observe(root,{subtree:true,attributes:true,attributeFilter:['class']});
 document.fonts?.ready?.then(()=>later(root));later(root);
}
