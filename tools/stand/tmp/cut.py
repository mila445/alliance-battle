import sys,base64
exec(open('/tmp/st.py').read().split("def f(p):")[0])
from playwright.sync_api import Route
def patch(r):
    x=r.fetch();r.fulfill(response=x,body=x.text()+"\nglobalThis.__T={templates,movingModel,sites};")
def f(p):
    p.wait_for_timeout(3500)
    print(p.evaluate("()=>!!globalThis.__T&&[...__T.templates.keys()].join()"))
    out=p.evaluate("""async()=>{const {THREE,renderer}=await import('/js/core.js');window.requestAnimationFrame=()=>0;
     const src=__T.templates.get('warehouse'),b=__T.sites.find(o=>o.key==='warehouse'),m=src?__T.movingModel(src,'warehouse'):b.holder.clone();m.visible=true;m.position.set(0,0,0);m.rotation.set(0,0,0);
     m.animateParts?.(7.5);
     const R=new THREE.WebGLRenderer({alpha:true,antialias:true,preserveDrawingBuffer:true});R.setPixelRatio(1);R.setSize(1600,1400);R.setClearColor(0,0);R.toneMapping=renderer.toneMapping;R.toneMappingExposure=renderer.toneMappingExposure;R.shadowMap.enabled=true;R.shadowMap.type=THREE.PCFSoftShadowMap;
     const root=new THREE.Scene();const box=new THREE.Box3().setFromObject(m),c=box.getCenter(new THREE.Vector3()),e=box.getSize(new THREE.Vector3());m.position.sub(c);root.add(m,new THREE.HemisphereLight(0xfff9ed,0xc4ccd5,2.5));
     m.traverse(o=>{if(o.isMesh){const q=o.material;if(!Array.isArray(q)&&q.transparent&&q.opacity<1&&q.color&&q.color.r>q.color.b*1.6&&!q.map){o.material=q.clone();o.material.transparent=false;o.material.opacity=1;o.material.depthWrite=true}o.castShadow=o.receiveShadow=true;o.frustumCulled=false}});
     const pad=new THREE.Mesh(new THREE.BoxGeometry(Math.max(e.x,e.z)+.25,.22,Math.max(e.x,e.z)+.25),new THREE.MeshStandardMaterial({color:0x9a9a92,roughness:.9}));pad.position.y=-e.y/2-.1;pad.receiveShadow=true;root.add(pad);const sun=new THREE.DirectionalLight(0xffeccf,3.4);sun.position.set(-8,14,-7);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);Object.assign(sun.shadow.camera,{left:-9,right:9,top:9,bottom:-9,near:.1,far:50});sun.shadow.bias=-.0006;sun.shadow.normalBias=.03;root.add(sun);
     const out=[];for(const [a,h,T] of [[3.76,.62,2],[3.76,.62,4.5],[3.76,.62,5.8],[2.52,.62,4.5]]){m.animateParts?.(T);const r=Math.max(e.x,e.y,e.z)*.86,cam=new THREE.OrthographicCamera(-r*8/7,r*8/7,r,-r,.1,200);cam.position.set(40*Math.sin(a)*Math.cos(h),40*Math.sin(h),40*Math.cos(a)*Math.cos(h));cam.lookAt(0,0,0);R.render(root,cam);out.push(R.domElement.toDataURL('image/png'))}
     return [out,[e.x,e.y,e.z]]}""")
    print(out[1])
    for i,u in enumerate(out[0]):open(f'/tmp/cut{i}.png','wb').write(base64.b64decode(u.split(',')[1]))
_go=run
import playwright.sync_api as P
_o=P.Page.goto
def goto(self,*a,**k):
    self.route('**/js/sector.js*',patch);return _o(self,*a,**k)
P.Page.goto=goto
run(f,1,False,390,700,1)
from PIL import Image
W=Image.new('RGB',(2000,500),(70,110,80))
for i in range(4):
    im=Image.open(f'/tmp/cut{i}.png');bb=im.getbbox();im=im.crop(bb);im.save(f'/tmp/cutc{i}.png');print(im.size);im.thumbnail((480,480));W.paste(im,(10+500*i,10),im)
W.save('/tmp/cut.png')
