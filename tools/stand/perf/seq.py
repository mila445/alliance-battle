from probe import *
def f(p):
    p.on('console',lambda m:print('КОНС',m.type,m.text[:200]) if m.type in('error','warning') else 0)
    go=lambda q:p.evaluate("c=>{const e=document.createElement('button');e.dataset.c=c;document.querySelector('#ops').append(e);e.click();e.remove()}",q)
    st=lambda:p.evaluate("()=>[document.querySelector('#sheet').dataset.screen,document.querySelector('#sheet').className,document.querySelector('#strip').hidden,document.body.className,[...document.querySelectorAll('dialog,#grand')].length]")
    for q in ['go pump:1','tab army','go army','go tasks','go hammer','hammer','go voenkomat','tab hire','close','map','map']:
        go(q);p.wait_for_timeout(1200);print('>',q,st())
run(f,1,NOD:=os.environ.get('ND','1')=='1')
