exec(open('/tmp/st.py').read().split("def f(p):")[0])
def f(p):
    p.on('pageerror',lambda e:print('ОШИБКА',str(e)[:300]))
    p.wait_for_timeout(7000)
    print(p.evaluate("""async()=>{
 const {scene,camera,renderer,updaters}=await import('/js/core.js'),S=await import('/js/sector.js'),A=await import('/js/statue.js');const out={},wait=ms=>new Promise(r=>setTimeout(r,ms)),$=q=>document.querySelector(q);
 const click=async(q,ms)=>{$(q).click();await wait(ms)};
 for(const k of ['gold','silver','bronze']){await click('#seriesKey',700);await click('.series [data-k='+k+']',300);await click('.series .go',150);await click('.series .go',900);await wait(5600);out['купил_'+k]=$('.series .stock').textContent;await click('.series .go',1300);$('#tryStatue .done').click();await wait(1500)}
 const st=()=>scene.children.filter(o=>o.name.startsWith('statue:')&&o.visible).map(o=>[o.kind,o.position.x/5,o.position.z/5].join(' '));
 out.три=st();out.клетки=scene.userData.statueCells;out.подарок=scene.userData.giftCell;out.разные=new Set([...scene.userData.statueCells,scene.userData.giftCell]).size;
 out.свободных=S.freeCells().length;
 const fps=async(ms=4000)=>{const a=[];let l=0;const e=performance.now()+ms;while(performance.now()<e)await new Promise(r=>requestAnimationFrame(q=>{l&&a.push(q-l);l=q;r()}));a.sort((x,y)=>x-y);return [a[a.length>>1],a[a.length*.95|0]].map(x=>+x.toFixed(1))};
 out.база_с_тремя=await fps();
 const box=scene.children.filter(o=>o.name.startsWith('statue'));box.forEach(b=>scene.remove(b));out.база_без=await fps();box.forEach(b=>scene.add(b));
 $('#seriesKey').click();await wait(900);out.витрина=await fps();$('.series .quit').click();await wait(300);
 const prog=renderer.info.programs.length,geo=renderer.info.memory.geometries,tex=renderer.info.memory.textures;
 const longs=[];new PerformanceObserver(l=>l.getEntries().forEach(e=>longs.push(e.duration|0))).observe({entryTypes:['longtask']});
 for(let i=0;i<40;i++){$('#seriesKey').click();await wait(60);$('.series [data-k='+['gold','silver','bronze'][i%3]+']').click();await wait(40);if(0){$('.series .try')&&!$('.series .try').hidden?$('.series .try').click():0;await wait(60);$('#tryStatue .done').click();await wait(120)}$('.series .quit')?.click();await wait(40)}
 out.рост=[renderer.info.programs.length-prog,renderer.info.memory.geometries-geo,renderer.info.memory.textures-tex];out.долгие=longs.length+' макс '+Math.max(0,...longs);
 out.после=[document.body.className,!!$('#grand'),!!$('#tryStatue'),scene.userData.panelOpen,st().length];
 $('#seriesKey').click();await wait(500);out.бирки_поверх=[...document.querySelectorAll('body>canvas')].filter(c=>c.style.position==='fixed').map(c=>c.style.display);await wait(300);$('.series .quit').click();await wait(400);
 // Меню: переставить во все клетки, без отправки; потом отмена.
 const L=await import('/js/labels.js'),V=camera.position.constructor,tap=(x,z)=>{camera.updateMatrixWorld();const v=new V(x*5,0,z*5).project(camera);return L.tryPickBuilding((v.x+1)/2*innerWidth,(1-v.y)/2*innerHeight)};
 const was=st().join('|');A.aim('gold',false);await wait(1200);const busy=st().filter(x=>!x.startsWith('gold')).map(x=>x.split(' ').slice(1).join()),cells=S.freeCells().filter(c=>String(c)!==scene.userData.giftCell&&!busy.includes(String(c)));let moved=0,opened=0;addEventListener('building',()=>opened++);
 const g=()=>st().find(x=>x.startsWith('gold')).split(' ').slice(1).join();
 for(const c of cells){tap(...c);await wait(15);if(g()===String(c))moved++}
 const last=g();for(const c of busy){tap(...c.split(',').map(Number))}for(const b of L.BUILDINGS)tap(b.x/5,b.z/5);await wait(50);out.перестановка=[moved+' из '+cells.length,'на занятые '+(g()!==last&&!cells.map(String).includes(g())),'открыто зданий '+opened];
 A.finish();await wait(300);out.отмена_вернула=st().join('|')===was;
 document.body.classList.add('visiting');await wait(900);out.в_гостях=[st().length,!!$('#tryStatue'),getComputedStyle($('#seriesKey')).display,document.body.className];document.body.classList.remove('visiting');await wait(900);out.вернулся=st().length;
 scene.userData.edit=()=>{};await wait(1500);out.стройка=scene.children.filter(o=>o.name.startsWith('statue:')&&o.visible).map(o=>+o.scale.x.toFixed(2));scene.userData.edit=null;await wait(1500);out.потом=scene.children.filter(o=>o.name.startsWith('statue:')&&o.visible).map(o=>+o.scale.x.toFixed(2));
 return JSON.stringify(out,null,1)}"""))
run(f,float(sys.argv[5]),False,390,780,1)
