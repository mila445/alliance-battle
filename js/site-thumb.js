// Снимок точки карты той же моделью, что стоит на карте. Один кадр на вид, хранится до закрытия игры.
import {THREE as T,renderer} from './core.js';
import {resourceSites} from './resource-sites.js';
const shots=new Map();
export function siteThumb(type){
 if(shots.has(type))return shots.get(type);
 const world=new T.Scene(),sites=resourceSites(world),W=480,H=288;
 sites.begin(3.1);sites.show({type},0,0,0,1,1);sites.end();
 world.add(new T.HemisphereLight(0xfff4e6,0xb18572,1.75));
 const sun=new T.DirectionalLight(0xffefcd,2.1);sun.position.set(-20,32,24);world.add(sun);
 const box=new T.Box3(),part=new T.Box3();
 world.traverse(o=>{if(o.isInstancedMesh&&o.name!=='site-smoke'){o.geometry.computeBoundingBox();box.union(part.copy(o.geometry.boundingBox))}});
 const mid=box.getCenter(new T.Vector3()),size=box.getSize(new T.Vector3());
 const half=Math.max(size.y*.42+(size.x+size.z)*.19,(size.x+size.z)*.36*H/W)*1.02;
 const camera=new T.OrthographicCamera(-half*W/H,half*W/H,half,-half,.1,200);
 camera.position.set(mid.x+34,mid.y+34,mid.z+48);camera.lookAt(mid);
 const target=new T.WebGLRenderTarget(W,H,{colorSpace:T.SRGBColorSpace,samples:4}),pixels=new Uint8Array(W*H*4);
 const old=renderer.getRenderTarget(),color=renderer.getClearColor(new T.Color()),alpha=renderer.getClearAlpha();
 try{renderer.setRenderTarget(target);renderer.setClearColor(0,0);renderer.clear();renderer.render(world,camera);renderer.readRenderTargetPixels(target,0,0,W,H,pixels)}
 finally{renderer.setRenderTarget(old);renderer.setClearColor(color,alpha);target.dispose();sites.dispose()}
 const canvas=document.createElement('canvas');canvas.width=W;canvas.height=H;
 const g=canvas.getContext('2d'),image=g.createImageData(W,H);
 for(let i=0;i<H;i++)image.data.set(pixels.subarray(i*W*4,(i+1)*W*4),(H-1-i)*W*4);
 g.putImageData(image,0,0);
 const url=canvas.toDataURL('image/webp',.85);shots.set(type,url);return url;
}
