// Загрузчик моделей из корня репозитория (файлы OBJ и MTL) с кэшем, а также GLB из папок models-lite и models.
import { THREE } from './core.js';
import { OBJLoader } from 'https://unpkg.com/three@0.160.0/examples/jsm/loaders/OBJLoader.js';
import { MTLLoader } from 'https://unpkg.com/three@0.160.0/examples/jsm/loaders/MTLLoader.js';
import { GLTFLoader } from 'https://unpkg.com/three@0.160.0/examples/jsm/loaders/GLTFLoader.js';

const cache = new Map();
// Все незавершённые загрузки: экран загрузки ждёт, пока они кончатся, чтобы база не «вспыхивала» по частям.
export const loads = new Set();
// Счётчики для полоски загрузки на заставке (index.html слушает boot-progress).
let started = 0, finished = 0;
function progress() { if (!document.getElementById('boot')) return; dispatchEvent(new CustomEvent('boot-progress', { detail: { done: finished, total: started } })); }
function track(p) { loads.add(p); started++; progress(); const end = () => { loads.delete(p); finished++; progress(); }; p.then(end, end); return p; }
export async function whenLoaded(limit = 12000) {
  const stop = Date.now() + limit;
  while (loads.size && Date.now() < stop) await Promise.race([Promise.allSettled([...loads]), new Promise(r => setTimeout(r, 300))]);
}
const glbCache = new Map();

// Набор Kenney упакован без общей текстуры colormap.png: без неё загрузчик
// сыплет ошибки 404, а модели становятся чёрными. Подсовываем белый пиксель:
// цвет тогда берётся из материала, и модель выглядит нормально.
const WHITE_PIXEL = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==';
const manager = new THREE.LoadingManager();
manager.setURLModifier(url => {
  if (/models(-lite)?\/(kenney|city)\/.*\.(png|jpg|jpeg|webp)$/i.test(url)) return WHITE_PIXEL;
  return url;
});

// Загружает модель по имени без расширения, например 'Wall_1'. Возвращает копию Group.
export function loadModel(name) {
  if (!cache.has(name)) {
    cache.set(name, track(new Promise((resolve, reject) => {
      new MTLLoader().setPath('./').load(name + '.mtl', mats => {
        mats.preload();
        new OBJLoader().setMaterials(mats).setPath('./').load(name + '.obj', obj => {
          obj.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
          resolve(obj);
        }, undefined, reject);
      }, undefined, reject);
    })));
  }
  return cache.get(name).then(o => o.clone(true));
}

function loadGLBFrom(dir, name) {
  const key = dir + '/' + name;
  if (!glbCache.has(key)) {
    glbCache.set(key, track(new Promise((resolve, reject) => {
      new GLTFLoader(manager).load('./' + key + '.glb', gltf => {
        gltf.scene.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
        resolve(gltf.scene);
      }, undefined, reject);
    })));
  }
  return glbCache.get(key).then(o => o.clone(true));
}

// Загружает GLB по имени без расширения, например 'concrete_bunker'.
// Для моделей из подпапок (kenney/…, city/…) лёгких копий нет, идём сразу в models.
export function loadGLB(name) {
  if (name.includes('/')) return loadGLBFrom('models', name);
  return loadGLBFrom('models-lite', name).catch(() => loadGLBFrom('models', name));
}

// Ставит модель в сцену: x, z, поворот в градусах, масштаб.
export async function place(parent, name, x, y, z, rotDeg = 0, scale = 1) {
  const m = await loadModel(name);
  m.position.set(x, y, z);
  m.rotation.y = THREE.MathUtils.degToRad(rotDeg);
  m.scale.setScalar(scale);
  parent.add(m);
  return m;
}
