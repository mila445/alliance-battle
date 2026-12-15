// Ядро: сцена, камера, свет, земля, материалы и общие помощники.
import * as THREE from 'three';

export { THREE };

export const SIZE = 30; // половина стороны базы
export const edge = SIZE - 2;

const SKY = 0xc9a77a; // тёплый песочный цвет неба и тумана

export const scene = new THREE.Scene();
scene.background = new THREE.Color(SKY);
scene.fog = new THREE.Fog(SKY, 60, 190);

export const camera = new THREE.PerspectiveCamera(50, innerWidth / innerHeight, 0.1, 400);
export const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setSize(innerWidth, innerHeight);
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.shadowMap.enabled = true;
document.body.appendChild(renderer.domElement);

// ---------- свет ----------
scene.add(new THREE.HemisphereLight(0xffe2b8, 0x8a6a42, 0.75));
const sun = new THREE.DirectionalLight(0xffd9a0, 1.2);
sun.position.set(18, 28, 12);
sun.castShadow = true;
sun.shadow.mapSize.set(1024, 1024);
sun.shadow.camera.left = -30; sun.shadow.camera.right = 30;
sun.shadow.camera.top = 30; sun.shadow.camera.bottom = -30;
scene.add(sun);

// ---------- текстура потрескавшейся земли ----------
// Рисуется кодом при запуске: ничего не качается и стыков нет, потому что
// точки трещин лежат на замкнутой сетке (края продолжают друг друга).
function crackedSoilTexture(size = 512, cells = 7) {
  const cv = document.createElement('canvas');
  cv.width = cv.height = size;
  const ctx = cv.getContext('2d');
  const img = ctx.createImageData(size, size);
  const d = img.data;
  const cs = size / cells;

  const px = new Float32Array(cells * cells);
  const py = new Float32Array(cells * cells);
  const tint = new Float32Array(cells * cells);
  for (let j = 0; j < cells; j++) {
    for (let i = 0; i < cells; i++) {
      const k = j * cells + i;
      px[k] = (i + 0.18 + Math.random() * 0.64) * cs;
      py[k] = (j + 0.18 + Math.random() * 0.64) * cs;
      tint[k] = Math.random();
    }
  }

  const w = cs * 0.17;            // толщина трещины
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const gi = Math.floor(x / cs), gj = Math.floor(y / cs);
      let d1 = 1e9, d2 = 1e9, best = 0;
      for (let dj = -1; dj <= 1; dj++) {
        for (let di = -1; di <= 1; di++) {
          const gx = gi + di, gy = gj + dj;
          const k = ((gy + cells) % cells) * cells + ((gx + cells) % cells);
          const ox = px[k] + (gx < 0 ? -size : gx >= cells ? size : 0);
          const oy = py[k] + (gy < 0 ? -size : gy >= cells ? size : 0);
          const ddx = ox - x, ddy = oy - y;
          const dd = Math.sqrt(ddx * ddx + ddy * ddy);
          if (dd < d1) { d2 = d1; d1 = dd; best = k; } else if (dd < d2) { d2 = dd; }
        }
      }
      let crack = d2 - d1 < w ? 1 - (d2 - d1) / w : 0;
      crack = crack * crack * (0.75 + tint[best] * 0.35);
      if (crack > 1) crack = 1;

      const t = (tint[best] - 0.5) * 14;        // плитки слегка разного оттенка
      const g = (Math.random() - 0.5) * 15;     // зерно грунта
      const o = (y * size + x) * 4;
      d[o]     = (178 + t + g) * (1 - crack) + 62 * crack;
      d[o + 1] = (118 + t * 0.8 + g) * (1 - crack) + 40 * crack;
      d[o + 2] = (78 + t * 0.6 + g) * (1 - crack) + 28 * crack;
      d[o + 3] = 255;
    }
  }

  ctx.putImageData(img, 0, 0);
  const tex = new THREE.CanvasTexture(cv);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  return tex;
}

// ---------- земля: пустыня с дюнами ----------
// Высота дюн в точке (x, z). Внутри площадки базы земля ровная, дальше плавно растут холмы.
function duneHeight(x, z) {
  const r = Math.hypot(x, z);
  const flat = SIZE + 2;          // до этого радиуса земля плоская
  const k = Math.min(1, Math.max(0, (r - flat) / 25)); // плавный подъём за краем базы
  const smooth = k * k * (3 - 2 * k);
  const waves =
    Math.sin(x * 0.11 + z * 0.05) * 3.2 +
    Math.sin(z * 0.09 - x * 0.04 + 1.7) * 2.6 +
    Math.sin((x + z) * 0.23) * 0.9 +
    Math.sin(x * 0.37 - z * 0.29) * 0.35;
  return smooth * (waves + 4);
}

const groundGeo = new THREE.PlaneGeometry(400, 400, 160, 160);
groundGeo.rotateX(-Math.PI / 2);
{
  const p = groundGeo.attributes.position;
  const col = new Float32Array(p.count * 3);
  const low = new THREE.Color(0xb98c52);
  const high = new THREE.Color(0xe3c487);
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
const ground = new THREE.Mesh(
  groundGeo,
  new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, flatShading: false })
);
ground.receiveShadow = true;
scene.add(ground);

// Утрамбованная площадка базы: потрескавшийся грунт
const soil = crackedSoilTexture(512, 7);
soil.repeat.set(9, 9);
const pad = new THREE.Mesh(
  new THREE.PlaneGeometry(SIZE * 2 - 10, SIZE * 2 - 10),
  new THREE.MeshStandardMaterial({ map: soil, bumpMap: soil, bumpScale: 0.4, roughness: 1 })
);
pad.rotation.x = -Math.PI / 2;
pad.position.y = 0.02;
pad.receiveShadow = true;
scene.add(pad);

const grid = new THREE.GridHelper(SIZE * 2 - 10, 10, 0x6b5636, 0x7a6342);
grid.material.opacity = 0.5;
grid.material.transparent = true;
grid.position.y = 0.05;
scene.add(grid);

// ---------- клетки: площадка 50 на 50, клетка 5 на 5 ----------
export const CELL = 5;
const FIT = 0.84; // доля клетки, которую занимает здание (остальное зазор)

// Кладёт здание в сцену так, чтобы оно целиком влезло в квадрат side на side
// с центром в (cx, cz). Здание уменьшается (или увеличивается) само и встаёт на землю.
// Для обычного здания side = CELL (5), для штаба side = CELL * 2 (10).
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
  steel: new THREE.MeshStandardMaterial({ color: 0x555a60, metalness: 0.6, roughness: 0.5 }),
  rust: new THREE.MeshStandardMaterial({ color: 0x6b4a32, metalness: 0.4, roughness: 0.8 }),
  burnt: new THREE.MeshStandardMaterial({ color: 0x2a2a2a, roughness: 0.9 }),
  wire: new THREE.MeshStandardMaterial({ color: 0x9a9a9a, metalness: 0.8, roughness: 0.4 }),
  olive: new THREE.MeshStandardMaterial({ color: 0x4b5a3a, roughness: 0.8 }),
  concrete: new THREE.MeshStandardMaterial({ color: 0x8a8c88, roughness: 0.9 }),
  darkSteel: new THREE.MeshStandardMaterial({ color: 0x33373c, metalness: 0.7, roughness: 0.4 }),
  glass: new THREE.MeshStandardMaterial({ color: 0x66d9ff, emissive: 0x2288aa, emissiveIntensity: 0.8 }),
  orange: new THREE.MeshStandardMaterial({ color: 0xd9822b, metalness: 0.5, roughness: 0.5 }),
  yellow: new THREE.MeshStandardMaterial({ color: 0xe0b83a, metalness: 0.4, roughness: 0.6 }),
  canvas: new THREE.MeshStandardMaterial({ color: 0x6e7a52, roughness: 1, side: THREE.DoubleSide }),
  wood: new THREE.MeshStandardMaterial({ color: 0x7a5a3a, roughness: 0.9 }),
  pot: new THREE.MeshStandardMaterial({ color: 0x8e9399, metalness: 0.8, roughness: 0.35 })
};

export function shadowed(mesh) { mesh.castShadow = true; mesh.receiveShadow = true; return mesh; }

// Все модули добавляют сюда функции, которые вызываются каждый кадр: fn(time)
export const updaters = [];
