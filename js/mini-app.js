// No network or native controls in the ordinary browser.
export function connectMiniApp(root,back,hasLayer){
 let app,observer;
 const safe=fn=>{try{fn()}catch{/* native bridge absent on older clients */}};
 const supports=v=>!app.isVersionAtLeast||app.isVersionAtLeast(v);
 const sync=()=>safe(()=>hasLayer()?app.BackButton.show():app.BackButton.hide());
 function attach(){
  app=window.Telegram?.WebApp;
  if(!app)return;
  safe(()=>app.ready());safe(()=>app.expand());
  safe(()=>{if(supports('7.7'))app.disableVerticalSwipes()});
  safe(()=>{if(supports('8.0')&&['ios','android','android_x'].includes(app.platform))app.requestFullscreen()});
  safe(()=>{if(supports('6.9'))app.setHeaderColor('#182630')});
  safe(()=>{if(supports('6.1')){
   app.BackButton.onClick(back);
   observer=new MutationObserver(sync);
   observer.observe(root,{subtree:true,childList:true,attributes:true,attributeFilter:['class','hidden','open','data-overview']});
   sync();
  }});
  root.addEventListener('click',e=>{if(e.isTrusted&&e.target.closest('button'))pulse('light')},true);
 }
 function pulse(style){if(app&&!globalThis.localStorage?.getItem?.('ab_haptic_off'))safe(()=>{if(supports('6.1'))app.HapticFeedback.impactOccurred(style)})}
 if(window.Telegram?.WebApp)attach();
 else if(new URLSearchParams(location.hash.slice(1)).has('tgWebAppData')){
  const tag=document.createElement('script');
  tag.onload=attach;tag.src='https://telegram.org/js/telegram-web-app.js?65';
  document.head.append(tag);
 }
 return pulse;
}
