// Старые телефоны: добавляем то, чего нет в их браузере. На новых ничего не меняется.
// iOS 15–16.3 не знает карту адресов модулей, iOS 15.0–15.3 — :has(), dvh и <dialog>, старый Android — roundRect и dvh.
(function(){
 'use strict';
 var def=function(o,k,f){if(o&&!o[k])try{Object.defineProperty(o,k,{value:f,writable:true,configurable:true})}catch(e){}};
 var at=function(n){n=Math.trunc(n)||0;if(n<0)n+=this.length;return this[n]};
 [Array,String,Int8Array,Uint8Array,Uint16Array,Uint32Array,Float32Array].forEach(function(C){def(C.prototype,'at',at)});
 def(String.prototype,'replaceAll',function(a,b){return a instanceof RegExp?this.replace(a,b):this.split(a).join(typeof b==='function'?b(a):b)});
 def(Object,'hasOwn',function(o,k){return Object.prototype.hasOwnProperty.call(o,k)});
 if(window.crypto)def(crypto,'randomUUID',function(){var b=crypto.getRandomValues(new Uint8Array(16));b[6]=b[6]&15|64;b[8]=b[8]&63|128;var h=Array.prototype.map.call(b,function(x){return (x+256).toString(16).slice(1)}).join('');return h.slice(0,8)+'-'+h.slice(8,12)+'-'+h.slice(12,16)+'-'+h.slice(16,20)+'-'+h.slice(20)});
 if(window.AbortSignal)def(AbortSignal,'timeout',function(ms){var c=new AbortController();setTimeout(function(){c.abort()},ms);return c.signal});
 var round=function(x,y,w,h,r){r=Math.min(Math.abs(+(r&&r.length?r[0]:r)||0),Math.abs(w)/2,Math.abs(h)/2);this.moveTo(x+r,y);this.arcTo(x+w,y,x+w,y+h,r);this.arcTo(x+w,y+h,x,y+h,r);this.arcTo(x,y+h,x,y,r);this.arcTo(x,y,x+w,y,r);this.closePath()};
 [window.CanvasRenderingContext2D,window.Path2D].forEach(function(C){if(C)def(C.prototype,'roundRect',round)});
 // Старый Safari знает OffscreenCanvas, но не умеет отдать его видеочипу: картинки на моделях были бы чёрными.
 if(window.OffscreenCanvas&&!(HTMLScriptElement.supports&&HTMLScriptElement.supports('importmap'))&&/AppleWebKit/.test(navigator.userAgent)&&!/Chrome/.test(navigator.userAgent))try{delete window.OffscreenCanvas}catch(e){}
 // Окно <dialog>: показываем поверх всего с затемнением.
 if(!window.HTMLDialogElement){
  var P=window.HTMLElement.prototype;
  def(P,'showModal',function(){this.setAttribute('open','');this.classList.add('oldDialog')});
  def(P,'show',function(){this.setAttribute('open','')});
  def(P,'close',function(){if(!this.hasAttribute||!this.hasAttribute('open'))return;this.removeAttribute('open');this.dispatchEvent(new Event('close'))});
  try{Object.defineProperty(P,'open',{configurable:true,get:function(){return this.hasAttribute('open')},set:function(v){v?this.setAttribute('open',''):this.removeAttribute('open')}})}catch(e){}
  var s=document.createElement('style');s.textContent='dialog{display:none}dialog[open]{display:block;position:fixed;inset:0;margin:auto;width:fit-content;height:fit-content;max-width:94vw;max-height:94vh;overflow:auto;z-index:1000;box-shadow:0 0 0 100vmax #000a}';document.head.appendChild(s);
 }
 var can=function(q){try{return !!(window.CSS&&CSS.supports(q))}catch(e){return false}};
 // Safari 15.4–16.3 знает :has(), но не всегда замечает перемены, поэтому старым браузерам подсказываем классами.
 var fresh=!!(HTMLScriptElement.supports&&HTMLScriptElement.supports('importmap'));
 var has=fresh&&can('selector(:has(a))'),dvh=can('height:1dvh'),mix=can('color:color-mix(in srgb,red,blue)'),move=can('translate:1px');
 if(has&&dvh&&mix&&move)return;
 // Состояния, которые новые браузеры узнают через :has(), старым подсказываем классами.
 var states=[
  ['old-ops',function(){return document.getElementById('ops')},'body'],
  ['old-sheet',function(){return document.querySelector('#ops #sheet.open')},'both'],
  ['old-any',function(){return document.querySelector('#ops .open')},'both'],
  ['old-nav',function(){return document.querySelector('#ops nav.expanded')},'both'],
  ['old-strip',function(){return document.querySelector('#ops #strip:not([hidden])')},'both'],
  ['old-wall',function(){return document.querySelector('#strip .wallPanel')},'strip'],
  ['old-medium',function(){return document.querySelector('.quality [data-c="quality medium"]')},'quality']];
 function mark(){
  var ops=document.getElementById('ops'),body=document.body;if(!body)return;
  states.forEach(function(x){
   var on=!!x[1](),to=x[2]==='strip'?[document.getElementById('strip')]:x[2]==='quality'?[document.querySelector('.quality')]:[body,x[2]==='both'?ops:null];
   to.forEach(function(e){if(e&&e.classList.contains(x[0])!==on)e.classList.toggle(x[0],on)});
  });
 }
 if(!has){
  // iOS 14: градиентные буквы заголовка внутри flex невидимы.
  var plain=document.createElement('style');plain.dataset.old='1';plain.textContent='#ops #sheet #windowTitle{display:block;color:#eef2f3!important;background:none!important}#ops #sheet #windowTitle svg{vertical-align:middle}';document.head.appendChild(plain);
  var queued=false,later=function(){if(queued)return;queued=true;requestAnimationFrame(function(){queued=false;mark()})};
  new MutationObserver(later).observe(document.documentElement,{subtree:true,childList:true,attributes:true,attributeFilter:['class','hidden']});
 }
 var swap=[
  [/:not\(:has\(nav\.expanded, ?#sheet\.open\)\)/g,':not(.old-nav):not(.old-sheet)'],
  [/:not\(:has\(#sheet\.open\)\)/g,':not(.old-sheet)'],
  [/:has\((?:#ops )?#sheet\.open\)/g,':is(.old-sheet,#none)'],
  [/:has\((?:#ops )?nav\.expanded\)/g,':is(.old-nav,#none)'],
  [/:has\(#strip:not\(\[hidden\]\)\)/g,':is(.old-strip,#none)'],
  [/:has\(\.open\)/g,':is(.old-any,#none)'],
  [/:has\(#ops\)/g,':is(.old-ops,#none)'],
  [/:has\(\.wallPanel\)/g,'.old-wall'],
  [/:has\(\[data-c="quality medium"\]\)/g,'.old-medium']];
 function rewrite(t){
  if(!has)swap.forEach(function(p){t=t.replace(p[0],p[1])});
  if(!dvh)t=t.replace(/(\d)[ds]vh\b/g,'$1vh');
  if(!mix)t=t.replace(/color-mix\(in srgb,(#\w+|var\([^)]*\)) (\d+)%,(transparent|#\w+)\)/g,function(_,a,n,b){return b==='transparent'?(a[0]==='#'&&a.length===7?a+('0'+Math.round(n*2.55).toString(16)).slice(-2):'transparent'):b});
  if(!move)t=t.replace(/([;{])scale:-1 1/g,'$1transform:scaleX(-1);animation:none').replace(/([;{])rotate:(-?[\d.]+deg)/g,'$1transform:rotate($2)');
  return t;
 }
 window.oldCss=rewrite;
 function adopt(link){
  if(link.dataset.old||!link.href||new URL(link.href).origin!==location.origin)return;link.dataset.old='1';
  fetch(link.href).then(function(r){return r.text()}).then(function(t){
   var s=document.createElement('style');s.textContent=rewrite(t);link.after(s);link.disabled=true;link.media='not all';mark();
  }).catch(function(){});
 }
 function sweep(){Array.prototype.forEach.call(document.querySelectorAll('link[rel=stylesheet]'),adopt);
  Array.prototype.forEach.call(document.querySelectorAll('style:not([data-old])'),function(s){s.dataset.old='1';var t=rewrite(s.textContent);if(t!==s.textContent)s.textContent=t})}
 new MutationObserver(sweep).observe(document.documentElement,{subtree:true,childList:true});sweep();
})();
