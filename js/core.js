// Ядро: сцена, камера, свет, земля, материалы и общие помощники.
import * as THREE from 'three';

export { THREE };

export const SIZE = 30; // половина стороны базы
export const edge = SIZE - 2;

export const scene = new THREE.Scene();
scene.background = new THREE.Color(0x1a1d22);
scene.fog = new THREE.Fog(0x1a1d22, 40, 90);

export const camera = new THREE.PerspectiveCamera(50, innerWidth / innerHeight, 0.1, 200);
export const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setSize(innerWidth, innerHeight);
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.shadowMap.enabled = true;
document.body.appendChild(renderer.domElement);

// ---------- свет ----------
scene.add(new THREE.AmbientLight(0x6a7080, 0.7));
const sun = new THREE.DirectionalLight(0xffd9a0, 1.1);
sun.position.set(18, 28, 12);
sun.castShadow = true;
sun.shadow.mapSize.set(1024, 1024);
sun.shadow.camera.left = -30; sun.shadow.camera.right = 30;
sun.shadow.camera.top = 30; sun.shadow.camera.bottom = -30;
scene.add(sun);

// ---------- земля ----------
const ground = new THREE.Mesh(
  new THREE.PlaneGeometry(200, 200),
  new THREE.MeshStandardMaterial({ color: 0x3b3f35, roughness: 1 })
);
ground.rotation.x = -Math.PI / 2;
ground.receiveShadow = true;
scene.add(ground);

const pad = new THREE.Mesh(
  new THREE.PlaneGeometry(SIZE * 2 - 10, SIZE * 2 - 10),
  new THREE.MeshStandardMaterial({ color: 0x4a4e44, roughness: 1 })
);
pad.rotation.x = -Math.PI / 2;
pad.position.y = 0.02;
pad.receiveShadow = true;
scene.add(pad);

const grid = new THREE.GridHelper(SIZE * 2 - 10, 10, 0x6b705f, 0x575b4e);
grid.position.y = 0.05;
scene.add(grid);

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
