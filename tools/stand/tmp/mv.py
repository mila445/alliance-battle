exec(open('/tmp/st.py').read().split("def f(p):")[0])
def f(p):
    p.on('pageerror',lambda e:print('ОШИБКА',str(e)[:300]))
    p.wait_for_timeout(4500)
    p.evaluate("async()=>{window.__S=await import('/js/sector.js');window.__c=await import('/js/core.js');window.__l=await import('/js/labels.js');window.__V=new __c.scene.position.constructor()}")
    ST="()=>{const o=__c.scene.userData.own.sites;return Object.fromEntries(Object.values(o).map(s=>[s.k,[s.x,s.z,s.r]]))}"
    tap="""([x,z])=>__c.scene.userData.edit&&__c.scene.userData.edit({x:x*5,z:z*5})"""
    tip=lambda:p.evaluate("()=>[document.body.classList.contains('editing'),document.querySelector('#hint').textContent,document.querySelector('#build').textContent]")
    p.evaluate("()=>__S.startEdit()");print(tip())
    s=p.evaluate(ST);free=p.evaluate("()=>__S.freeCells()");print('свободно',len(free))
    ks=[k for k in s if k!='hq'][:3];a,b,c=ks
    p.evaluate(tap,s[a][:2]);print('выбрал',a,tip());p.wait_for_timeout(300);p.screenshot(path='/tmp/mv0.png')
    p.evaluate(tap,free[0]);p.wait_for_timeout(900);print('ход1',p.evaluate(ST)[a],free[0],tip());p.screenshot(path='/tmp/mv1.png')
    p.evaluate(tap,free[1]);p.wait_for_timeout(900);print('ход2',p.evaluate(ST)[a],free[1])
    # два быстрых нажатия подряд
    p.evaluate("([a,b])=>{for(const [x,z] of [a,b])__c.scene.userData.edit({x:x*5,z:z*5})}",[free[2],free[3]]);p.wait_for_timeout(1500);print('быстро',p.evaluate(ST)[a],free[3])
    p.evaluate(tap,s[b][:2]);p.wait_for_timeout(200);n=p.evaluate(ST);print('взял другое, обмена нет',n[b]==s[b],n[a][:2]==free[3]);
    p.evaluate(tap,s[c][:2]);p.wait_for_timeout(900);n=p.evaluate(ST);print('обмен',n[b][:2]==s[c][:2],n[c][:2]==s[b][:2])
    p.evaluate("()=>document.querySelector('#build').previousElementSibling&&0");r=n[b][2]
    p.evaluate("()=>[...document.querySelectorAll('button')].find(e=>e.getAttribute('aria-label')==='Повернуть').click()");p.wait_for_timeout(900);print('поворот',r,p.evaluate(ST)[b][2],tip())
    p.evaluate(tap,s['hq'][:2]);print('штаб',tip())
    p.evaluate("()=>document.querySelector('#build').click()");p.wait_for_timeout(300);print('готово',tip())
    # готово сразу после нажатия: режим не возвращается
    p.evaluate("()=>__S.startEdit()");p.evaluate(tap,p.evaluate(ST)[a][:2]);p.evaluate(tap,free[0]);p.evaluate("()=>document.querySelector('#build').click()");p.wait_for_timeout(1200);print('готово на ходу',tip(),p.evaluate(ST)[a],free[0])
run(f,1,False,390,844,1)
