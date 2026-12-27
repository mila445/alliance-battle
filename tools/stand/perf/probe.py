import sys,glob,os
sys.path.insert(0,'/home/claude/dev/promo')
from playwright.sync_api import sync_playwright
PORT,Q,WIN=int(sys.argv[1]),sys.argv[2],sys.argv[3]
def run(fn,cpu=1,nodraw=True,w=375,h=740,dpr=.35):
    with sync_playwright() as pw:
        exe=glob.glob('/opt/pw-browsers/chromium-*/chrome-linux*/chrome')
        b=pw.chromium.launch(executable_path=exe[0],args=['--use-gl=angle','--use-angle=swiftshader','--enable-webgl','--ignore-gpu-blocklist','--enable-unsafe-swiftshader','--js-flags=--expose-gc'])
        c=b.new_context(viewport={'width':w,'height':h},device_scale_factor=dpr,has_touch=True,is_mobile=True);p=c.new_page()
        p.on('pageerror',lambda e:print('ОШИБКА',str(e)[:300]))
        def rt(r):
            x=c.request.post(f'http://localhost:{PORT}/v2',data=r.request.post_data,headers={'content-type':'application/json'});r.fulfill(status=x.status,body=x.body(),headers={'Access-Control-Allow-Origin':'*','content-type':'application/json'})
        p.route('https://alliance-battle.mi-la.workers.dev/**',rt)
        if nodraw:p.add_init_script("for(const k of ['drawElements','drawArrays','drawElementsInstanced','drawArraysInstanced'])WebGL2RenderingContext.prototype[k]=function(){}")
        p.add_init_script(f"localStorage.setItem('ab_guest','player0001');localStorage.setItem('ab_gfx','{Q}');localStorage.setItem('ab_lang','ru');localStorage.setItem('ab_hoho','27');localStorage.setItem('ab_lesson','off')")
        p.goto(f'http://localhost:{PORT}/?base=2&winter={WIN}&night=1&storm=0&perf=1');p.wait_for_selector('#boot',state='detached',timeout=240000);p.wait_for_timeout(2500)
        p.evaluate("document.querySelectorAll('dialog,#grand').forEach(d=>d.remove());document.querySelector('#lesson')?.remove()")
        if cpu>1:c.new_cdp_session(p).send('Emulation.setCPUThrottlingRate',{'rate':cpu})
        try:return fn(p)
        finally:b.close()
