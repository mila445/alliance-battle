// Снимок точки карты той же моделью, что стоит на карте. Один кадр на вид, хранится до закрытия игры.
import {THREE as T} from './core.js';
import {snapshot} from './grab.js';
import {resourceSites} from './resource-sites.js';
export function siteThumb(type,then){snapshot('s/'+type,480,288,()=>{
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
 return {world,camera,free(){sites.dispose()}};
},then)}
