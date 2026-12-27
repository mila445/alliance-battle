# Съёмка из игры: своя камера, виртуальные часы, без интерфейса.
import json,glob,os,sys,time,urllib.request,contextlib,math
from playwright.sync_api import sync_playwright
AB='/home/claude/ab/js/'
def dev(code,guest='player0001',port=8080):
    return json.loads(urllib.request.urlopen(urllib.request.Request(f'http://localhost:{port}/dev',data=json.dumps({'guest':guest,'code':code}).encode())).read())
def api(g,port=8080,**a):return json.loads(urllib.request.urlopen(urllib.request.Request(f'http://localhost:{port}/v2',data=json.dumps({'guest':g,**a}).encode(),headers={'content-type':'application/json'})).read())
STEP="(d)=>{window.__b=window.__b||new Map();window.__vt=(window.__vt||0)+d;for(const a of document.getAnimations()){if(!__b.has(a)){a.pause();__b.set(a,__vt-(+a.currentTime||0))}a.currentTime=__vt-__b.get(a)}}"
CLEAN="document.querySelectorAll('dialog,#grand').forEach(d=>d.remove());document.querySelector('#lesson')?.remove()"
BARE="#ops,#ops *{visibility:hidden!important}#ops canvas#atlas{visibility:visible!important}#markers,#home,#label,#hud,#confirmBuild,body>button,body>div:not(#ops):not(#app),[class*=hammer],[id*=hammer],[id*=build],[id*=tool]{visibility:hidden!important}"
ease=lambda t:t*t*(3-2*t)
mix=lambda a,b,t:a+(b-a)*t
def cmd(p,c):p.evaluate("c=>{const e=document.createElement('button');e.dataset.c=c;document.querySelector('#ops').append(e);e.click();e.remove()}",c)
class Cam:
    def __init__(s,p):s.p=p;s.v=0;s.out=None;s.n=0
    def scene(s,name):
        s.out=f'/home/claude/dev/promo/raw/{name}';os.system(f'rm -rf {s.out};mkdir -p {s.out}');s.n=0;s.t0=time.time()
    def film(s,frames,view=None,ms=1000/30,js='__cam',hook=None):
        for i in range(frames):
            if view:s.p.evaluate('([n,k])=>window[n]=k',[js,view(i/max(1,frames-1),i)])
            if hook:hook(i)
            s.go(ms);s.shot(f'{s.out}/{s.n:04d}.jpg');s.n+=1
        print(s.out.split('/')[-1],s.n,round((time.time()-s.t0)/s.n,2),'с/кадр',flush=True)
    def go(s,ms,d=None):
        while ms>0.01:
            k=min(d or (34 if ms<=70 else ms/2),ms);s.v+=k;s.p.clock.fast_forward(round(k));s.p.evaluate(STEP,k);ms-=k
    def shot(s,f,q=92):s.p.screenshot(path=f,type='jpeg',quality=q)
@contextlib.contextmanager
def game(guest='player0001',w=540,h=960,scale=2,q='high',winter=0,night=None,storm=0,bare=True,port=8080,freeze=True,show=0):
    with sync_playwright() as pw:
        exe=glob.glob('/opt/pw-browsers/chromium-*/chrome-linux*/chrome')
        b=pw.chromium.launch(executable_path=exe[0],args=['--use-gl=angle','--use-angle=swiftshader','--enable-webgl','--ignore-gpu-blocklist','--enable-unsafe-swiftshader'])
        c=b.new_context(viewport={'width':w,'height':h},device_scale_factor=scale,has_touch=True,is_mobile=True);p=c.new_page();p.errs=[];hold={'cam':None,'t':0}
        p.on('pageerror',lambda e:p.errs.append(str(e)[:300]))
        def rt(r):
            if hold['cam']:dev('globalThis.__now=%d;return 1'%(hold['t']+hold['cam'].v),port=port)
            x=c.request.post(f'http://localhost:{port}/v2',data=r.request.post_data,headers={'content-type':'application/json'});r.fulfill(status=x.status,body=x.body(),headers={'Access-Control-Allow-Origin':'*','content-type':'application/json'})
        p.route('https://alliance-battle.mi-la.workers.dev/**',rt)
        def sub(name,*rs):
            t=open(AB+name).read()
            for a,z in rs:
                assert t.count(a)==1,(name,a,t.count(a));t=t.replace(a,z)
            p.route(f'**/js/{name}*',(lambda t:lambda r:r.fulfill(body=t,content_type='text/javascript'))(t))
        sub('main.js',("  camera.userData.range=distance;","  if(window.__cam){const k=window.__cam;yaw=k.yaw;tilt=k.tilt;distance=k.dist;focus.set(k.x||0,k.y||0,k.z||0);if(k.look)window.__look=k.look;if(k.fov&&camera.fov!==k.fov){camera.fov=k.fov;camera.updateProjectionMatrix()}window.__pj=(x,y,z)=>{const v=new THREE.Vector3(x,y,z).project(camera);return [(v.x+1)/2,(1-v.y)/2,v.z]}}\n  camera.userData.range=distance;"))
        sub('worldmap.js',("  const depth=Math.sqrt(1-tilt*tilt);\n","  if(window.__mcam){const k=window.__mcam;if(k.x!=null)x=k.x;if(k.z!=null)z=k.z;if(k.yaw!=null)yaw=k.yaw;if(k.span)zoom=span=k.span;vx=vz=0}\n  const depth=Math.sqrt(1-tilt*tilt);\n"),('if(!low||ms-lastHUD>=48||menuAt||fingers.size||flight){overlay()','if(window.__nohud)ctx.clearRect(0,0,w,h);else if(!low||ms-lastHUD>=48||menuAt||fingers.size||flight){overlay()'),('left=w-side-10,top=C.miniTop+inset','left=window.__nomini?-9999:w-side-10,top=C.miniTop+inset'),('return {back(){','return window.__r={map:()=>data.map,fair:()=>fair,back(){'))
        if winter:
            sub('winter-night.js',("export const force=v=>{forced=v};","export const force=v=>{forced=v};window.__force=force;"),("k*=.7;","k*=window.__lamp??.7;"))
        if show:
            sub('base-batches.js',("export function rebuildBatches(buildings){\n","export function rebuildBatches(buildings){\n return;\n"))
            sub('sector.js',("const models=[...sites], originals=new Map();","const models=[...sites], originals=new Map();window.__sites=sites;"))
            sub('winter-lights.js',("  const k=known.get(b.holder);if(!k?.data||!b.holder.visible)continue;\n  const m=place(b)","  const k=known.get(b.holder);if(!k?.data||!b.holder.visible||b.holder.userData.rising)continue;\n  const m=place(b)"),("const k=known.get(b.holder);if(!k?.data||!b.holder.visible)continue;key+=","const k=known.get(b.holder);if(!k?.data||!b.holder.visible||b.holder.userData.rising)continue;key+="),("const size=new T.Vector2();\n","const size=new T.Vector2();window.__lit=()=>sites.filter(b=>known.get(b.holder)?.data).length;\n"))
            sub('walls.js',("ringGroup = new T.Group();","ringGroup = new T.Group();window.__wall={towersGroup,fenceGroup};"))
            sub('fireworks.js',("export function launch(b,t){","window.__launch=(b,d=0)=>launch(b,(window.__ft||0)+d);\nexport function launch(b,t){"),("const size=new T.Vector2();let next=0;\nupdaters.push(t=>{\n","const size=new T.Vector2();let next=0;\nupdaters.push(t=>{\n window.__ft=t;\n"))
        p.add_init_script(f"localStorage.setItem('ab_guest','{guest}');localStorage.setItem('ab_gfx','{q}');localStorage.setItem('ab_lang','ru');localStorage.setItem('ab_hoho','27');localStorage.setItem('ab_lesson','off')")
        p.clock.install()
        p.goto(f'http://localhost:{port}/?base=2&winter={winter}'+(f'&night={night}' if night is not None else '')+f'&storm={storm}')
        p.wait_for_selector('#boot',state='detached',timeout=100000);p.wait_for_timeout(1500);p.evaluate(CLEAN)
        if bare:p.add_style_tag(content=BARE)
        cam=Cam(p)
        def freeze_():
            t=p.evaluate('Date.now()')+3000;p.clock.pause_at(t/1000);cam.v=0;hold['t']=dev("globalThis.__real??=Date.now;globalThis.__now=globalThis.__real();Date.now=()=>Math.round(globalThis.__now);return Date.now()",port=port);hold['cam']=cam
        cam.freeze=freeze_
        if freeze:cam.freeze()
        cam.dev=lambda code,g=guest:dev(code,g,port)
        yield cam
        dev('if(globalThis.__real)Date.now=globalThis.__real;return 1',port=port)
        print('ошибки',p.errs[:4]);b.close()
