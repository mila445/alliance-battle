# Рывки по сценам: расчёт кадра (без видеокарты), загрузки в видеопамять, сборка шейдеров посреди игры.
# bench.py порт уровень зима [cpu] [метка]
import sys,json,glob,time,os
sys.path.insert(0,'/home/claude/dev/promo')
from cam import dev,api
from playwright.sync_api import sync_playwright
PORT,Q,WIN=int(sys.argv[1]),sys.argv[2],sys.argv[3];CPU=float(sys.argv[4]) if len(sys.argv)>4 else 4;TAG=sys.argv[5] if len(sys.argv)>5 else 'x'
HOOK=r"""(()=>{const B=window.__B={on:0,frames:[],cur:null,log:[]};const now=()=>performance.now();
const P=WebGL2RenderingContext.prototype;const wrap=(k,f)=>{const o=P[k];P[k]=function(...a){const t=now(),r=o.apply(this,a),d=now()-t;f(a,d);return r}};
const add=(k,v)=>{const c=B.cur||B.idle;c[k]=(c[k]||0)+v};B.idle={};
const size=a=>typeof a==='number'?a:a?.byteLength||0;
wrap('bufferData',(a,d)=>{add('up',size(a[1]));add('upms',d)});wrap('bufferSubData',(a,d)=>{const n=a.length>4&&a[4]?a[4]*(a[2].BYTES_PER_ELEMENT||1):size(a[2]);add('up',n);add('upms',d)});
for(const k of ['texImage2D','texSubImage2D','texStorage2D'])wrap(k,(a,d)=>{add('tex',1);add('texms',d);if(d>3)B.log.push([Math.round(now()),k,+d.toFixed(1),a.length>6?a[3]+'x'+a[4]:String(a.at(-1)?.src||a.at(-1)?.constructor?.name).slice(-40)])});
wrap('compileShader',(a,d)=>{add('sh',1)});wrap('linkProgram',(a,d)=>{add('link',1);B.log.push([Math.round(now()),'link',+d.toFixed(1),(new Error).stack.split('\n').slice(3,7).map(x=>x.trim().split('/').pop()).join('<')])});
for(const k of ['getProgramParameter','getShaderInfoLog','getProgramInfoLog'])wrap(k,(a,d)=>{add('wait',d)});
if(window.__nodraw)for(const k of ['drawElements','drawArrays','drawElementsInstanced','drawArraysInstanced'])P[k]=function(){};
for(const k of ['drawElements','drawArrays','drawElementsInstanced','drawArraysInstanced'])wrap(k,(a,d)=>{add('calls',1);add('drawms',d)});
const R=window.requestAnimationFrame.bind(window);let stamp=0;
window.requestAnimationFrame=f=>R(t=>{if(t!==stamp){if(B.cur&&B.on)B.frames.push(B.cur);stamp=t;B.cur={t,js:0}}const a=now();f(t);const d=now()-a;B.cur.js+=d});
const T=window.setTimeout.bind(window),I=window.setInterval.bind(window);const timed=(f,k)=>typeof f!=='function'?f:function(...a){const s=now();const r=f.apply(this,a),d=now()-s;if(d>4&&B.on)B.log.push([Math.round(s),k,+d.toFixed(1),(f.name||String(f).slice(0,60)).replace(/\s+/g,' ')]);return r};
window.setTimeout=(f,...a)=>T(timed(f,'timeout'),...a);window.setInterval=(f,...a)=>I(timed(f,'interval'),...a);
new PerformanceObserver(l=>{for(const e of l.getEntries())if(B.on)B.log.push([Math.round(e.startTime),'LONG',Math.round(e.duration)])}).observe({type:'longtask'});
})()"""
def pct(a,p):a=sorted(a);return a[min(len(a)-1,int(len(a)*p))] if a else 0
out={};ONLY=os.environ.get('ONLY')
with sync_playwright() as pw:
    exe=glob.glob('/opt/pw-browsers/chromium-*/chrome-linux*/chrome')
    b=pw.chromium.launch(executable_path=exe[0],args=['--use-gl=angle','--use-angle=swiftshader','--enable-webgl','--ignore-gpu-blocklist','--enable-unsafe-swiftshader','--js-flags=--expose-gc','--enable-precise-memory-info'])
    c=b.new_context(viewport={'width':375,'height':740},device_scale_factor=.35,has_touch=True,is_mobile=True);p=c.new_page();errs=[]
    p.on('pageerror',lambda e:errs.append((str(e)+' '+(getattr(e,'stack','') or ''))[:400]))
    def rt(r):
        x=c.request.post(f'http://localhost:{PORT}/v2',data=r.request.post_data,headers={'content-type':'application/json'});r.fulfill(status=x.status,body=x.body(),headers={'Access-Control-Allow-Origin':'*','content-type':'application/json'})
    p.route('https://alliance-battle.mi-la.workers.dev/**',rt)
    p.add_init_script('window.__nodraw='+os.environ.get('NODRAW','1'));p.add_init_script(HOOK);p.add_init_script(f"localStorage.setItem('ab_guest','player0001');localStorage.setItem('ab_gfx','{Q}');localStorage.setItem('ab_lang','ru');localStorage.setItem('ab_hoho','27');localStorage.setItem('ab_lesson','off')")
    cdp=c.new_cdp_session(p)
    p.goto(f'http://localhost:{PORT}/?base=2&winter={WIN}&night=fast&perf=1');p.wait_for_selector('#boot',state='detached',timeout=240000);p.wait_for_timeout(3000)
    CL="document.querySelectorAll('dialog,#grand').forEach(d=>d.remove());document.querySelector('#lesson')?.remove()";p.evaluate(CL)
    cdp.send('Emulation.setCPUThrottlingRate',{'rate':CPU})
    def cmd(x):p.evaluate("c=>{const e=document.createElement('button');e.dataset.c=c;document.querySelector('#ops').append(e);e.click();e.remove()}",x)
    def touch(kind,pts):cdp.send('Input.dispatchTouchEvent',{'type':kind,'touchPoints':[{'x':x,'y':y,'id':i} for i,(x,y) in enumerate(pts)]})
    def drag(a,z,ms=450,n=14):
        touch('touchStart',[a])
        for i in range(1,n+1):touch('touchMove',[(a[0]+(z[0]-a[0])*i/n,a[1]+(z[1]-a[1])*i/n)]);p.wait_for_timeout(ms/n)
        touch('touchEnd',[])
    def pinch(k0,k1,rot=0,ms=600,n=16):
        import math
        f=lambda u:[(187+s*(k0+(k1-k0)*u)*math.cos(rot*u),400+s*(k0+(k1-k0)*u)*math.sin(rot*u)) for s in(-1,1)]
        touch('touchStart',f(0))
        for i in range(1,n+1):touch('touchMove',f(i/n));p.wait_for_timeout(ms/n)
        touch('touchEnd',[])
    def scene(name,fn):
        if ONLY and name not in ONLY.split(','):
            return
        if os.environ.get('PROF') and name in os.environ['PROF'].split(','):
            cdp.send('Profiler.enable');cdp.send('Profiler.setSamplingInterval',{'interval':400});cdp.send('Profiler.start');scene0(name,fn);pr=cdp.send('Profiler.stop')['profile']
            N={n['id']:n for n in pr['nodes']};par={c:n['id'] for n in pr['nodes'] for c in n.get('children',[])};self_={};tot={}
            for i,d in zip(pr['samples'],pr['timeDeltas']):
                f=lambda k:(N[k]['callFrame']['functionName'] or '·')+' '+N[k]['callFrame']['url'].split('/')[-1].split('?')[0]+':'+str(N[k]['callFrame']['lineNumber']+1)
                self_[f(i)]=self_.get(f(i),0)+d;seen=set();k=i
                while k:
                    q=f(k)
                    if q not in seen:tot[q]=tot.get(q,0)+d;seen.add(q)
                    k=par.get(k)
            T=sum(pr['timeDeltas'])
            print('   САМИ:',' | '.join(f'{a} {100*b/T:.1f}%' for a,b in sorted(self_.items(),key=lambda x:-x[1])[:26] if not a.startswith('(idle')))
            print('   ВСЕГО:',' | '.join(f'{a} {100*b/T:.1f}%' for a,b in sorted(tot.items(),key=lambda x:-x[1])[:60] if not a.startswith('(')));return
        scene0(name,fn)
    def scene0(name,fn):
        p.evaluate(CL);p.evaluate("gc&&gc()");p.wait_for_timeout(300)
        p.evaluate("()=>{__B.frames=[];__B.log=[];__B.idle={};__B.m0=performance.memory.usedJSHeapSize;__B.on=1}");t=time.time();fn();r=p.evaluate("()=>{__B.on=0;return {f:__B.frames,l:__B.log,idle:__B.idle,m:performance.memory.usedJSHeapSize-__B.m0}}");el=time.time()-t
        F=r['f'];js=[x['js'] for x in F];iv=[y['t']-x['t'] for x,y in zip(F,F[1:])]
        o={'n':len(F),'js50':pct(js,.5),'js95':pct(js,.95),'jsmax':max(js or [0]),'over16':sum(j>16 for j in js),'iv95':pct(iv,.95),'ivmax':max(iv or [0]),'upKB':sum(x.get('up',0) for x in F)/1024/max(1,len(F)),'upmaxKB':max([x.get('up',0) for x in F] or [0])/1024,'tex':sum(x.get('tex',0) for x in F),'link':sum(x.get('link',0) for x in F),'calls':pct([x.get('calls',0) for x in F],.5),'MBs':r['m']/1e6/el,'log':r['l']}
        out[name]=o;print(f"{name:16s} n{o['n']:4d} js {o['js50']:5.1f}/{o['js95']:5.1f}/{o['jsmax']:6.1f} >16:{o['over16']:3d} кадр95 {o['iv95']:5.0f} макс {o['ivmax']:5.0f} загр {o['upKB']:6.0f}/{o['upmaxKB']:6.0f}КБ текст {o['tex']:3d} шейд {o['link']:2d} выз {o['calls']:3.0f} пам {o['MBs']:5.1f}МБ/с",flush=True)
        for l in sorted(r['l'],key=lambda l:-l[2])[:4]:
            if l[2]>=12 or l[1]=='link':print('      ',l)
    W=p.wait_for_timeout
    scene('база стоит',lambda:W(5000))
    def g():
        for _ in range(3):drag((300,420),(80,360));W(250);drag((90,330),(290,480));W(250)
        pinch(60,150);W(300);pinch(150,50,.9);W(400);pinch(70,120,-.8);W(500)
    scene('база жесты',g)
    def wins():
        for x in ['go hq','tab army','go warehouse','go voenkomat','go shop','go wheel','go rank','go bag']:cmd(x);W(650)
        cmd('close');W(500)
    scene('окна',wins);scene('окна снова',wins)
    scene('вход на карту',lambda:(cmd('map'),W(4500)))
    scene('карта стоит',lambda:W(4000))
    def sw():
        for _ in range(4):drag((320,450),(40,300),260,8);W(500);drag((60,300),(330,520),260,8);W(500)
    scene('карта свайпы',sw)
    def zm():
        pinch(40,160);W(400);pinch(160,30);W(600);pinch(30,130,.7);W(500);pinch(140,60,-.7);W(500)
    scene('карта зум',zm)
    if WIN=='1':scene('Санта',lambda:(p.evaluate("document.querySelector('#mapSanta')?.click()"),W(16000)))
    scene('выход с карты',lambda:(cmd('map'),W(2500)))
    scene('карта ещё раз',lambda:(cmd('map'),W(3500)))
    json.dump(out,open(f'/home/claude/dev/perf/{TAG}_{Q}_{WIN}.json','w'),ensure_ascii=False);print('ошибки',errs[:4]);b.close()
