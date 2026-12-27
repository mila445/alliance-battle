import sys;sys.path.insert(0,'/home/claude/dev/perf');sys.argv=[sys.argv[0],'8080',sys.argv[1],sys.argv[2]]+sys.argv[3:]
import probe
from probe import *
import re
src=open('/home/claude/dev/perf/probe.py').read().replace('&perf=1','&perf=1&statue=1').replace('night=1','night='+sys.argv[4])
exec(src.split("def run")[0]);exec("def run"+src.split("def run")[1])
def f(p):
    p.wait_for_timeout(4000)
    p.evaluate("""async()=>{window.__c=await import('/js/core.js')}""")
    print(p.evaluate("()=>{const b=__c.scene.getObjectByName('statue');const m=__c.scene.getObjectByName('statueBody');return [b?.visible,b?.position.toArray(),m.geometry.attributes.position.count]}"))
    p.screenshot(path='/tmp/st0.png')
    p.evaluate("()=>{window.requestAnimationFrame=()=>0}");p.wait_for_timeout(500)
    for i,(a,d,h) in enumerate([(.05,13,8),(-.75,13,8),(2.6,15,9),(.6,30,24)]):
        u=p.evaluate("""([a,d,h])=>{const {renderer,scene,camera,updaters}=__c;const b=scene.getObjectByName('statue').position;for(let i=0;i<2;i++){for(const f of updaters)f(100.7);camera.position.set(b.x+Math.sin(a)*d,h,b.z+Math.cos(a)*d);camera.lookAt(b.x,4.6,b.z);camera.updateMatrixWorld();renderer.shadowMap.needsUpdate=true;renderer.render(scene,camera)}return renderer.domElement.toDataURL('image/png')}""",[a,d,h])
        import base64;open(f'/tmp/st{i+1}.png','wb').write(base64.b64decode(u.split(',')[1]))
run(f,1,False,480,640,1)
from PIL import Image
o=Image.new('RGB',(480*5,640))
for i in range(5):o.paste(Image.open(f'/tmp/st{i}.png').convert('RGB').resize((480,640)),(480*i,0))
o.save('/tmp/st.png')
