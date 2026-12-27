# крупный план складов в самой игре: python3 dz.py зима ночь качество файл
import sys;sys.path.insert(0,'/tmp')
from gs import *
W,N,Q,OUT=sys.argv[1:5]
G='player0001'
dev("E.CONFIG.depot.open=true;delete s.sites['bunker:1'];s.sites['warehouse:1']={k:'warehouse:1',l:15,x:-1.5,z:-.5+3,r:0};for(const k in s.sites){const b=s.sites[k];if(k!=='warehouse:1'&&k!=='hq'&&b.x===-1.5&&b.z===2.5)delete s.sites[k]}s.sites.warehouse.x=.5;s.sites.warehouse.z=2.5;for(const k in s.sites){const b=s.sites[k];if(k!=='warehouse'&&k!=='hq'&&b.x===.5&&b.z===2.5)delete s.sites[k]}s.jobs=[];return 1",G)
import playwright.sync_api as P
_o=P.Page.goto
def goto(self,u,**k):
    self.add_init_script("localStorage.setItem('ab_winter','%s');localStorage.setItem('ab_gfx','%s');localStorage.setItem('ab_lesson','off');localStorage.setItem('ab_hoho','27')"%(W,Q));return _o(self,u+'&winter=%s&night=%s'%(W,N)+'&perf=1',**k)
P.Page.goto=goto
with game(G,w=700,h=700,scale=1.5) as p:
    p.evaluate("document.querySelectorAll('dialog,#grand,#lesson').forEach(d=>d.remove())")
    p.add_style_tag(content='body>*:not(canvas){display:none!important}#markers{display:none!important}')
    p.evaluate("dispatchEvent(new CustomEvent('look-at',{detail:{x:-2.5,z:12.5}}))")
    p.evaluate("for(let i=0;i<6;i++)document.querySelector('canvas').dispatchEvent(new WheelEvent('wheel',{deltaY:-200}))")
    p.wait_for_timeout(6000);p.screenshot(path=OUT)
    print(p.evaluate("""async()=>{const {scene,renderer}=await import(Object.keys(JSON.parse(document.querySelector('script[type=importmap]').textContent).imports).length?'/js/core.js'+(window.BUILD||''):'');return [scene.children.filter(o=>/warehouse/.test(o.name)).map(o=>o.name+o.visible),renderer.info.render.calls,renderer.info.render.triangles]}"""))
