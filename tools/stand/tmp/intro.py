exec(open('/tmp/st.py').read().split("def f(p):")[0])
import os
W,H=int(os.environ.get('W',390)),int(os.environ.get('H',780));n=[0]
def f(p):
    p.on('pageerror',lambda e:print('ОШИБКА',str(e)[:400]))
    J=p.evaluate
    def shot():p.screenshot(path=f'/tmp/i{n[0]}.png');n[0]+=1
    J("()=>Object.keys(localStorage).filter(k=>k.includes('series')).forEach(k=>localStorage.removeItem(k))");p.reload();p.wait_for_selector('#grand.intro',timeout=60000);print('заставка появилась сама')
    for ms in (250,450,500,700,2200):p.wait_for_timeout(ms);shot()
    print(J("()=>[document.querySelector('.clock').innerText.replace(/\\n/g,' '),[...document.querySelectorAll('.series .clock span,.series .hello p,.series .hello button')].map(e=>{const r=e.getBoundingClientRect();return r.right<=innerWidth&&r.left>=0&&r.bottom<=innerHeight})]"))
    J("()=>document.querySelector('.series .watch').click()");p.wait_for_timeout(1500);shot()
    J("()=>document.querySelector('.series .quit').click()");p.wait_for_timeout(1500);shot()
    p.wait_for_timeout(8000);print('второй раз',J("()=>!!document.querySelector('#grand')"),J("()=>document.body.className"),J("()=>document.querySelector('#seriesKey u').textContent"))
    p.reload();p.wait_for_timeout(16000);print('после перезахода',J("()=>!!document.querySelector('#grand.intro')"))
run(f,1,False,W,H,1)
from PIL import Image
o=Image.new('RGB',(W*n[0],H))
for i in range(n[0]):o.paste(Image.open(f'/tmp/i{i}.png').convert('RGB').resize((W,H)),(W*i,0))
o.save('/tmp/i.png')
