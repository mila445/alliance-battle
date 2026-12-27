import sys,time
exec(open('/tmp/st.py').read().split("def f(p):")[0])
import re as _r
src2=src
def go(tag):
    from playwright.sync_api import sync_playwright
    import glob
    with sync_playwright() as pw:
        b=pw.chromium.launch(executable_path=glob.glob('/opt/pw-browsers/chromium-*/chrome-linux*/chrome')[0],args=['--use-gl=angle','--use-angle=swiftshader','--enable-webgl','--ignore-gpu-blocklist','--enable-unsafe-swiftshader'])
        c=b.new_context(viewport={'width':390,'height':860},device_scale_factor=1);p=c.new_page()
        p.on('pageerror',lambda e:print('ОШИБКА',str(e)[:300]))
        def rt(r):
            x=c.request.post('http://localhost:8080/v2',data=r.request.post_data,headers={'content-type':'application/json'});r.fulfill(status=x.status,body=x.body(),headers={'Access-Control-Allow-Origin':'*','content-type':'application/json'})
        p.route('https://alliance-battle.mi-la.workers.dev/**',rt)
        held=[];p.route('**/command.css*',lambda r:held.append(r))
        p.add_init_script("localStorage.setItem('ab_guest','player0001');localStorage.setItem('ab_gfx','low');localStorage.setItem('ab_lang','ru');localStorage.setItem('ab_lesson','off')")
        p.goto('http://localhost:8080/?base=2&winter=1&perf=1',wait_until='commit')
        p.wait_for_function("()=>document.documentElement.classList.contains('winter')&&document.querySelector('#ops>header')?.firstChild",timeout=120000);p.wait_for_timeout(2500)
        for r in held:r.continue_()
        p.wait_for_selector('#boot',state='detached',timeout=240000);p.wait_for_timeout(3000)
        p.evaluate("()=>document.querySelectorAll('#grand,dialog').forEach(e=>e.remove())")
        print(tag,p.evaluate("()=>['#ops>header','#ops #planet','#ops #nav'].map(q=>{const e=document.querySelector(q),r=e.getBoundingClientRect();return [q,getComputedStyle(e).position,r.top|0,r.left|0,r.width|0,e.classList.contains('snowy')]})"))
        p.screenshot(path=f'/tmp/late_{tag}.png');b.close()
go(sys.argv[4])
