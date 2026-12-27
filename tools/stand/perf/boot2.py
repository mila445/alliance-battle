import sys,glob,time
sys.path.insert(0,'/home/claude/dev/promo')
from playwright.sync_api import sync_playwright
PORT,Q,WIN,CPU,ST=sys.argv[1],sys.argv[2],sys.argv[3],float(sys.argv[4]),sys.argv[5]
with sync_playwright() as pw:
    exe=glob.glob('/opt/pw-browsers/chromium-*/chrome-linux*/chrome')
    for i in range(3):
        b=pw.chromium.launch(executable_path=exe[0],args=['--use-gl=angle','--use-angle=swiftshader','--enable-webgl','--ignore-gpu-blocklist','--enable-unsafe-swiftshader'])
        c=b.new_context(viewport={'width':375,'height':740},device_scale_factor=.35);p=c.new_page()
        def rt(r):
            x=c.request.post(f'http://localhost:{PORT}/v2',data=r.request.post_data,headers={'content-type':'application/json'});r.fulfill(status=x.status,body=x.body(),headers={'Access-Control-Allow-Origin':'*','content-type':'application/json'})
        p.route('https://alliance-battle.mi-la.workers.dev/**',rt)
        p.add_init_script("for(const k of ['drawElements','drawArrays','drawElementsInstanced','drawArraysInstanced'])WebGL2RenderingContext.prototype[k]=function(){}")
        p.add_init_script(f"localStorage.setItem('ab_guest','player0001');localStorage.setItem('ab_gfx','{Q}');localStorage.setItem('ab_lang','ru');localStorage.setItem('ab_lesson','off')")
        p.add_init_script("window.__long=[];new PerformanceObserver(l=>l.getEntries().forEach(e=>__long.push([e.startTime|0,e.duration|0]))).observe({type:'longtask',buffered:true})")
        if ST=='0':p.route('**/js/statue*.js*',lambda r:r.abort())
        c.new_cdp_session(p).send('Emulation.setCPUThrottlingRate',{'rate':CPU})
        p.goto(f'http://localhost:{PORT}/?base=2&winter={WIN}&perf=1');p.wait_for_selector('#boot',state='detached',timeout=240000);t=p.evaluate('performance.now()|0');p.wait_for_timeout(7000);L=[d for a,d in p.evaluate('()=>__long') if a>t];print(Q,'статуэтки' if ST=='1' else 'без','вход',t,'мс; длинных после',len(L),'макс',max(L or [0]),'сумма',sum(L),p.evaluate("()=>!!document.querySelector('#seriesKey')"));b.close()
