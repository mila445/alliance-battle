exec(open('/tmp/st.py').read().split("def f(p):")[0])
import os
W,H=int(os.environ.get('W',390)),int(os.environ.get('H',780));n=[0]
def f(p):
    p.on('pageerror',lambda e:print('ОШИБКА',str(e)[:400]))
    def shot(ms=900):
        p.wait_for_timeout(ms);p.screenshot(path=f'/tmp/b{n[0]}.png');n[0]+=1
    J=p.evaluate;st="async()=>{const m=await import('/js/core.js');return m.scene.children.filter(o=>o.name.startsWith('statue:')&&o.visible).map(o=>[o.kind,o.no,o.position.x/5,o.position.z/5].join(' '))}"
    out=lambda:J("()=>document.querySelector('#ops>output')?.textContent")
    p.wait_for_timeout(8000);print('сначала',J(st))
    J("()=>document.querySelector('#seriesKey').click()");shot(2500)
    J("()=>document.querySelector('.series .go').click()");shot(300)
    J("()=>document.querySelector('.series .go').click()");shot(6500);shot(3200)
    J("()=>document.querySelector('.series .quit').click()");p.wait_for_timeout(500)
    J("()=>document.querySelector('#tools [data-c=\"go bag\"]').click()");shot(1500)
    J("()=>document.querySelector('[data-statue]').click()");shot(2500)
    # другая клетка
    J("""async()=>{const {scene,camera}=await import('/js/core.js'),S=await import('/js/sector.js'),L=await import('/js/labels.js');const c=S.freeCells().find(c=>c[0]===.5&&c[1]>1)||S.freeCells()[3],v=new camera.position.constructor(c[0]*5,0,c[1]*5).project(camera);L.tryPickBuilding((v.x+1)/2*innerWidth,(1-v.y)/2*innerHeight);window.__c=c}""")
    p.wait_for_timeout(300);print('выбрал',J('()=>__c'),J(st));J("()=>document.querySelector('#tryStatue .done').click()");shot(2500);print('поставил',J(st),out())
    # долгое и короткое нажатие
    xy=J("""async()=>{const {scene,camera}=await import('/js/core.js');const b=scene.children.find(o=>o.name.startsWith('statue:')&&o.visible);const v=b.position.clone();v.y=4;v.project(camera);return [(v.x+1)/2*innerWidth,(1-v.y)/2*innerHeight]}""")
    p.mouse.click(*xy);p.wait_for_timeout(400);print('короткое: меню',J("()=>!!document.querySelector('#tryStatue')"),'окно',J("()=>document.querySelector('#sheet').classList.contains('open')"))
    p.mouse.move(*xy);p.mouse.down();p.wait_for_timeout(900);p.mouse.up();shot(700);print('долгое: меню',J("()=>document.querySelector('#tryStatue')?.innerText"))
    J("()=>document.querySelector('#tryStatue .no').click()");p.wait_for_timeout(2500);print('в рюкзак',J(st),out(),J("()=>!!document.querySelector('#tryStatue')"))
run(f,1,False,W,H,1)
from PIL import Image
o=Image.new('RGB',(W*n[0],H))
for i in range(n[0]):o.paste(Image.open(f'/tmp/b{i}.png').convert('RGB').resize((W,H)),(W*i,0))
o.save('/tmp/b.png')
