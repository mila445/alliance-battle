# какие функции сидят внутри каждой долгой задачи
from probe import *
W=int(sys.argv[4]);OP=sys.argv[5] if len(sys.argv)>5 else '';MIN=float(sys.argv[6]) if len(sys.argv)>6 else 100;CPU=float(sys.argv[7]) if len(sys.argv)>7 else 4
def f(p):
    c=p.context.new_cdp_session(p);c.send('Profiler.enable');c.send('Profiler.setSamplingInterval',{'interval':500})
    if OP:p.wait_for_timeout(9000)
    if os.environ.get('PRE'):
        for q in os.environ['PRE'].split(';'):p.evaluate("c=>{const e=document.createElement('button');e.dataset.c=c;document.querySelector('#ops').append(e);e.click();e.remove()}",q);p.wait_for_timeout(1500)
    c.send('Profiler.start')
    if OP:p.evaluate("c=>{const e=document.createElement('button');e.dataset.c=c;document.querySelector('#ops').append(e);e.click();e.remove()}",OP)
    p.wait_for_timeout(W);pr=c.send('Profiler.stop')['profile'];N={n['id']:n for n in pr['nodes']};par={c:n['id'] for n in pr['nodes'] for c in n.get('children',[])}
    nm=lambda k:(N[k]['callFrame']['functionName'] or '·')+' '+N[k]['callFrame']['url'].split('/')[-1].split('?')[0]+':'+str(N[k]['callFrame']['lineNumber']+1)
    def root(i):
        k=i;last=i
        while k and par.get(k) and N[par[k]]['callFrame']['functionName']!='(root)':k=par[k]
        return k
    t=pr['startTime'];cur=None;out=[]
    for i,d in zip(pr['samples'],pr['timeDeltas']):
        t+=d;r=root(i);n=N[r]['callFrame']['functionName']
        if n in('(idle)',):cur=None;continue
        if n in('(program)','(garbage collector)') and cur is None:continue
        if cur is None or (cur['r']!=r and n not in('(program)','(garbage collector)')):cur={'r':r,'t':t,'d':0,'T':{},'S':{}};out.append(cur)
        cur['d']+=d;k=i;seen=set();s=nm(i);cur['S'][s]=cur['S'].get(s,0)+d
        while k:
            q=nm(k)
            if q not in seen:cur['T'][q]=cur['T'].get(q,0)+d;seen.add(q)
            k=par.get(k)
    out=[x for x in out if not next(iter(x['T'])).startswith('animate')] if os.environ.get('NOANIM') else out
    for x in out:
        if x['d']/1000<MIN:continue
        print(f"@{(x['t']-pr['startTime'])/1000:.0f} {x['d']/1000:.0f}мс ВСЕГО",' | '.join(f'{a} {b/1000:.0f}' for a,b in sorted(x['T'].items(),key=lambda y:-y[1])[1:22] if 'three.module' not in a),'|| САМИ',' | '.join(f'{a} {b/1000:.0f}' for a,b in sorted(x['S'].items(),key=lambda y:-y[1])[:7]))
run(f,CPU)
