src=open('/tmp/st.py').read().split("def f(p):")[0].replace("&statue=1","");exec(src)
def f(p):
    R=[];p.on('request',lambda r:R.append(r.url))
    p.reload();p.wait_for_timeout(8000)
    print('файлов',len(R),'статуэтки:',[u for u in R if 'statue' in u or 'grach' in u],p.evaluate("()=>[!!document.querySelector('#seriesKey'),document.body.innerHTML.includes('Лимит')]"))
run(f,1,False,390,780,1)
