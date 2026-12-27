// Ядро: сцена, камера, свет, земля, материалы и общие помощники.
import * as THREE from 'three';
import {autopilot} from './device.js';
import {winter,bare,snowfall,frost} from './winter.js';

export { THREE };

export const SIZE = 30; // половина стороны базы
export const edge = SIZE - 2;

const SKY = winter ? 0xb4cbdf : 0xc9a77a;

export const scene = new THREE.Scene();
scene.background = new THREE.Color(SKY);
scene.fog = new THREE.Fog(SKY, winter ? 105 : 70, winter ? 290 : 185);

// Ближняя плоскость намеренно далеко, а дальняя — близко: чем уже диапазон,
// тем точнее буфер глубины и тем меньше поверхности мигают друг через друга.
export const camera = new THREE.PerspectiveCamera(50, innerWidth / innerHeight, 2, 260);
const staging=new URLSearchParams(location.search).get('base')==='2';
// «Авто»: уровень подбирает js/device.js. Замер плавности присылает js/main.js.
const pilot=autopilot();
export const autoLevel=()=>staging?pilot.level:'high';
export function measured(fps,late){
 scene.userData.pace=fps;
 if(quality==='auto'&&staging&&pilot.window(fps,late))setGraphics('auto',false);
}
export const modes=['auto','low','medium','high'];
export let quality='auto';
try{const q=localStorage.getItem('ab_gfx');if(staging&&modes.includes(q))quality=q}catch{}
const real=q=>q==='auto'?autoLevel():q,low=q=>staging&&real(q)==='low';
// Координаты вершин — всегда в нулевой ячейке. Если туда попадает поэкземплярный массив, часть видеочипов рисует модель растянутой.
Object.defineProperty(THREE.Material.prototype,'index0AttributeName',{get:()=>'position',set(){},configurable:true});
export const renderer = new THREE.WebGLRenderer({ antialias: !low(quality) });
// Ответ «шейдер собрался» телефон даёт только после полной сборки и на это время замирает. Проверяем его лишь на стенде.
renderer.debug.checkShaderErrors=location.hostname==='localhost'&&!/[?&]perf/.test(location.search);
// Собранные шейдеры остаются в памяти: иначе каждое открытие карты или окна собирало бы их заново.
// Свои шейдеры three.js забывает вместе с последним материалом и потом собирает как новые, поэтому по одному материалу каждого вида оставляем.
const anchors=new Set();
export function keepPrograms(world){
 for(const p of renderer.info.programs||[])if(!p.kept){p.kept=true;p.usedTimes++}
 world?.traverse(o=>{for(const m of [o.material,o.customDepthMaterial]){
  if(!m?.isShaderMaterial)continue;const id=m.vertexShader+m.fragmentShader;
  if(!anchors.has(id)){anchors.add(id);m.dispose=()=>{m.uniforms={}}}
 }});
}
// Размер экрана берём у самой картинки: её растягивает CSS. Айфон при раскрытии окна Telegram присылает
// resize раньше, чем меняет innerHeight, и низ базы оставался чёрным.
export const view={w:innerWidth,h:innerHeight};
const stage=renderer.domElement;stage.style.width=stage.style.height='100%';
export function fit(){
 const w=stage.clientWidth||innerWidth,h=stage.clientHeight||innerHeight;
 if(fit.done&&w===view.w&&h===view.h)return;
 fit.done=true;view.w=w;view.h=h;
 camera.aspect=w/h;camera.updateProjectionMatrix();renderer.setSize(w,h,false);
}
export function setGraphics(q,save=true){
 if(!modes.includes(q))return;
 quality=q;
 if(save)try{localStorage.setItem('ab_gfx',q)}catch{}
 const reduced=low(q),middle=real(q)==='medium';
 renderer.setPixelRatio(Math.min(devicePixelRatio,reduced?pilot.strong?1.5:1.25:middle?1.75:2));
 renderer.shadowMap.enabled=!reduced&&!middle;
 scene.userData.lowPower=reduced;
 // Анимации окон и кнопок идут за тем же переключателем, правила — в конце command.css.
 document.documentElement.dataset.fx=reduced?'low':middle?'medium':'high';
}
// Телефон может отобрать видеочип у свёрнутой игры. three.js всё вернёт сам, когда браузер отдаст его обратно;
// если не отдал за четыре секунды на открытом экране — загружаем игру заново, но не чаще раза в минуту.
{
 let lost=0;const stage=renderer.domElement,again=()=>{
  if(!lost||document.hidden||performance.now()-lost<3900)return;
  try{if(+sessionStorage.getItem('ab_gpu')>Date.now()-60000)return;sessionStorage.setItem('ab_gpu',Date.now())}catch{return}
  location.reload();
 };
 stage.addEventListener('webglcontextlost',()=>{lost=performance.now();setTimeout(again,4000)});
 stage.addEventListener('webglcontextrestored',()=>{lost=0;renderer.shadowMap.needsUpdate=true;dispatchEvent(new Event('ab-gpu'))});
 document.addEventListener('visibilitychange',()=>{if(lost&&!document.hidden){lost=performance.now();setTimeout(again,4000)}});
}
setGraphics(quality,false);
frost(low(quality));
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
document.body.appendChild(renderer.domElement);
fit();
if(globalThis.ResizeObserver)new ResizeObserver(fit).observe(stage);
for(const e of ['resize','orientationchange','pageshow'])addEventListener(e,fit);
setInterval(fit,1000);

// ---------- свет ----------
scene.add(winter ? new THREE.HemisphereLight(0xe2eeff, 0xa9c0de, 1.42) : new THREE.HemisphereLight(0xffe8c8, 0xa07d4e, 1.15));
const sun = new THREE.DirectionalLight(winter ? 0xffeedb : 0xffd9a0, winter ? 1.5 : 1.35);
sun.position.set(18, 28, 12);
sun.castShadow = true;
sun.shadow.mapSize.set(1024, 1024);
sun.shadow.camera.left = -32; sun.shadow.camera.right = 32;
sun.shadow.camera.top = 32; sun.shadow.camera.bottom = -32;
sun.shadow.camera.near = 1;
sun.shadow.camera.far = 80;
sun.shadow.bias = -0.0005;
sun.shadow.normalBias = 0.035;
scene.add(sun);
const fill = new THREE.DirectionalLight(winter ? 0xbcd6ff : 0xffe0bb, 0.3);
fill.position.set(-20, 14, -16);
scene.add(fill);

// ---------- земля: пустыня с дюнами ----------
function duneHeight(x, z) {
  // Площадка с кольцом квадратная: песок ровный и у её углов.
  const r = Math.max(Math.abs(x), Math.abs(z));
  const flat = SIZE + 12;
  const k = Math.min(1, Math.max(0, (r - flat) / 25));
  const smooth = k * k * (3 - 2 * k);
  const waves =
    Math.sin(x * 0.11 + z * 0.05) * 3.2 +
    Math.sin(z * 0.09 - x * 0.04 + 1.7) * 2.6 +
    Math.sin((x + z) * 0.23) * 0.9 +
    Math.sin(x * 0.37 - z * 0.29) * 0.35;
  return smooth * (waves * .55 + 2.2);
}

const groundGeo = new THREE.PlaneGeometry(300, 300, 130, 130);
groundGeo.rotateX(-Math.PI / 2);
{
  const p = groundGeo.attributes.position;
  const col = new Float32Array(p.count * 3);
  const low = new THREE.Color(winter ? 0xd9e8f6 : 0xb98c52);
  const high = new THREE.Color(winter ? 0xffffff : 0xe3c487);
  const c = new THREE.Color();
  for (let i = 0; i < p.count; i++) {
    const h = duneHeight(p.getX(i), p.getZ(i));
    p.setY(i, h - 0.05);
    c.copy(low).lerp(high, Math.min(1, Math.max(0, (h + 1) / 9)));
    col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b;
  }
  groundGeo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  groundGeo.computeVertexNormals();
}
export const ground = new THREE.Mesh(
  groundGeo,
  new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, flatShading: false })
);
if (winter) bare(ground.material);
ground.name = 'BaseSand';
ground.receiveShadow = true;
scene.add(ground);

// Утрамбованная площадка базы (текстура грунта ставится в js/terrain.js)
export const pad = new THREE.Mesh(
  new THREE.PlaneGeometry(SIZE * 2 - 10, SIZE * 2 - 10),
  new THREE.MeshStandardMaterial({ color: 0x9c8460, roughness: 1 })
);
pad.rotation.x = -Math.PI / 2;
pad.position.y = 0.06;
pad.receiveShadow = true;
scene.add(pad);

const grid = new THREE.GridHelper(SIZE * 2 - 10, 10, winter ? 0x7f9cba : 0x6b5636, winter ? 0x7f9cba : 0x7a6342);
grid.material.opacity = winter ? 0.22 : 0.4;
snowfall(scene, 380);
grid.material.transparent = true;
grid.material.depthWrite = false;
grid.position.y = 0.1;
scene.add(grid);

// ---------- клетки ----------
export const CELL = 5;
const FIT = 0.84;

export function placeInCell(group, cx, cz, side = CELL) {
  const holder = new THREE.Group();
  holder.add(group);
  group.position.set(0, 0, 0);
  scene.add(holder);
  holder.updateMatrixWorld(true);

  const box = new THREE.Box3().setFromObject(holder);
  const size = new THREE.Vector3();
  const center = new THREE.Vector3();
  box.getSize(size);
  box.getCenter(center);

  const k = (side * FIT) / Math.max(size.x, size.z, 0.001);
  holder.scale.setScalar(k);
  holder.position.set(cx - center.x * k, -box.min.y * k, cz - center.z * k);
  return holder;
}

// ---------- материалы ----------
export const M = {
  steel: new THREE.MeshStandardMaterial({ color: 0x6a7076, metalness: 0.6, roughness: 0.5 }),
  rust: new THREE.MeshStandardMaterial({ color: 0x7d5a3e, metalness: 0.4, roughness: 0.8 }),
  burnt: new THREE.MeshStandardMaterial({ color: 0x33373a, roughness: 0.9 }),
  wire: new THREE.MeshStandardMaterial({ color: 0x9a9a9a, metalness: 0.8, roughness: 0.4 }),
  olive: new THREE.MeshStandardMaterial({ color: 0x5c6c47, roughness: 0.8 }),
  concrete: new THREE.MeshStandardMaterial({ color: 0x979995, roughness: 0.9 }),
  darkSteel: new THREE.MeshStandardMaterial({ color: 0x41464c, metalness: 0.7, roughness: 0.4 }),
  glass: new THREE.MeshStandardMaterial({ color: 0x66d9ff, emissive: 0x2288aa, emissiveIntensity: 0.8 }),
  orange: new THREE.MeshStandardMaterial({ color: 0xd9822b, metalness: 0.5, roughness: 0.5 }),
  yellow: new THREE.MeshStandardMaterial({ color: 0xe0b83a, metalness: 0.4, roughness: 0.6 }),
  canvas: new THREE.MeshStandardMaterial({ color: 0x6e7a52, roughness: 1, side: THREE.DoubleSide }),
  wood: new THREE.MeshStandardMaterial({ color: 0x7a5a3a, roughness: 0.9 }),
  pot: new THREE.MeshStandardMaterial({ color: 0x8e9399, metalness: 0.8, roughness: 0.35 })
};

export function shadowed(mesh) { mesh.castShadow = true; mesh.receiveShadow = true; return mesh; }

export const updaters = [];

