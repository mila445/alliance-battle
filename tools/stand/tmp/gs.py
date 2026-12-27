import json,urllib.request
from playwright.sync_api import sync_playwright
import contextlib
@contextlib.contextmanager
def game(guest='player0001',w=390,h=844,port=8080,scale=2,q='medium',touch=True,wait=True):
    with sync_playwright() as pw:
        import glob
        exe=glob.glob('/opt/pw-browsers/chromium-*/chrome-linux*/chrome')
        b=pw.chromium.launch(executable_path=exe[0] if exe else None,args=['--autoplay-policy=document-user-activation-required','--use-gl=angle','--use-angle=swiftshader','--enable-webgl','--ignore-gpu-blocklist','--enable-unsafe-swiftshader'])
        c=b.new_context(viewport={'width':w,'height':h},device_scale_factor=scale,has_touch=touch,is_mobile=touch)
        p=c.new_page();p.errs=[]
        p.on('pageerror',lambda e:p.errs.append('PAGE '+str(e)[:300]));p.on('console',lambda m:p.errs.append('CON '+m.text[:200]) if m.type=='error' else None)
        p.route('https://unpkg.com/**',lambda r:r.fulfill(path='/home/claude/dev/node_modules/three/'+r.request.url.split('three@0.160.0/')[1].split('?')[0],content_type='text/javascript',headers={'Access-Control-Allow-Origin':'*'}))
        def api(r):
            resp=c.request.post(f'http://localhost:{port}/v2',data=r.request.post_data,headers={'content-type':'application/json'});r.fulfill(status=resp.status,body=resp.body(),headers={'Access-Control-Allow-Origin':'*','content-type':'application/json'})
        p.route('https://alliance-battle.mi-la.workers.dev/**',api)
        p.add_init_script(f"localStorage.setItem('ab_guest','{guest}')")
        p.goto(f'http://localhost:{port}/?base=2')
        if wait:p.wait_for_selector('#boot',state='detached',timeout=90000)
        p.wait_for_timeout(800)
        yield p
        print('errors',p.errs);b.close()
def dev(code,guest='player0001',port=8080):
    return json.loads(urllib.request.urlopen(urllib.request.Request(f'http://localhost:{port}/dev',data=json.dumps({'guest':guest,'code':code}).encode())).read())
def cmd(p,c):
    p.evaluate("c=>{const e=document.createElement('button');e.dataset.c=c;document.querySelector('#ops').append(e);e.click();e.remove()}",c);p.wait_for_timeout(700)
