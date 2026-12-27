# снимки складов: python3 dep.py КЛЮЧ t1,t2.. вид
import sys,base64;sys.path.insert(0,'/home/claude/dev/promo')
from playwright.sync_api import sync_playwright
import glob
KEY,TS=sys.argv[1],[float(x) for x in sys.argv[2].split(',')];VIEWS=[tuple(map(float,v.split(':'))) for v in (sys.argv[3] if len(sys.argv)>3 else '.785:.62').split(',')];SZ=int(sys.argv[4]) if len(sys.argv)>4 else 900
with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path=glob.glob('/opt/pw-browsers/chromium-*/chrome-linux*/chrome')[0],args=['--use-gl=angle','--use-angle=swiftshader','--enable-webgl','--ignore-gpu-blocklist','--enable-unsafe-swiftshader'])
    p=b.new_page();p.on('pageerror',lambda e:print('ERR',str(e)[:300]));p.on('console',lambda m:print(m.text[:300]) if m.type=='error' else None)
    p.route('**/dep.html',lambda r:r.fulfill(content_type='text/html',body='''<script type=importmap>{"imports":{"three":"/vendor/three/three.module.min.js"}}</script><body></body>'''))
    p.route('**/js/core.js',lambda r:r.fulfill(content_type='text/javascript',body="export * as THREE from 'three';"))
    p.route('**/js/sector.js',lambda r:r.fulfill(content_type='text/javascript',body="export const dress=()=>{};"))
    p.goto('http://localhost:8080/dep.html')
    out=p.evaluate('''async([key,ts,views,S])=>{const T=await import('three'),{depot}=await import('/js/depot.js');
     const t0=performance.now(),m=depot(key);const build=performance.now()-t0;const R=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});R.setSize(S,S);R.shadowMap.enabled=true;R.shadowMap.type=T.PCFSoftShadowMap;
     const root=new T.Scene();root.background=new T.Color(0xc9a77a);root.add(m);root.add(new T.HemisphereLight(0xffe8c8,0xa07d4e,1.15));const sun=new T.DirectionalLight(0xffd9a0,1.35);sun.position.set(18,28,12);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);Object.assign(sun.shadow.camera,{left:-5,right:5,top:5,bottom:-5,near:1,far:80});sun.shadow.normalBias=.02;root.add(sun);const f=new T.DirectionalLight(0xffe0bb,.3);f.position.set(-20,14,-16);root.add(f);
     let tri=0,mov=0,n=0;m.traverse(o=>{if(o.isMesh){const c=o.geometry.attributes.position.count/3;tri+=c;n++;if(o.userData.moving)mov+=c}});
     const pics=[];for(const [a,h,z=1,cx=0,cz=0] of views)for(const t of ts){m.animateParts(t);const r=3.5/z,cam=new T.OrthographicCamera(-r,r,r,-r,.1,100);cam.position.set(cx+20*Math.sin(a)*Math.cos(h),.7+20*Math.sin(h),cz+20*Math.cos(a)*Math.cos(h));cam.lookAt(cx,.7,cz);R.render(root,cam);pics.push(R.domElement.toDataURL())}
     return {pics,tri,mov,n,build}}''',[KEY,TS,[list(v) for v in VIEWS],SZ])
    print({k:v for k,v in out.items() if k!='pics'})
    from PIL import Image;import io
    ims=[Image.open(io.BytesIO(base64.b64decode(u.split(',')[1]))).convert('RGB') for u in out['pics']]
    c=min(len(ims),3 if len(ims)!=4 else 2);W=Image.new('RGB',(SZ*c,SZ*((len(ims)+c-1)//c)))
    for i,im in enumerate(ims):W.paste(im,(SZ*(i%c),SZ*(i//c)))
    W.save('/tmp/dep.png');b.close()
