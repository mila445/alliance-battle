// Дороги между зданиями: асфальт, разметка, бордюры и фонари.
//
// Дороги идут только по ПУСТЫМ клеткам сетки (см. js/arrange.js):
//   колонка -2  — x = -7.5   — свободна вся
//   колонка  0  — x =  2.5   — свободна, кроме центра под штабом
//   ряд     1  — z =  7.5   — свободен весь
//   ряд    -1  — z = -2.5   — свободен, кроме центра под штабом
// Штаб занимает квадрат от -5 до 5 по обеим осям — туда дорога не заходит.
//
// ВАЖНО: два куска асфальта не должны накладываться друг на друга — иначе на перекрёстках
// начнёт мелькать. Поэтому поперечные дороги разрезаны на куски вокруг продольных.
import { THREE, scene, shadowed } from './core.js';

const asphalt = new THREE.MeshStandardMaterial({ color: 0x3c4046, roughness: 0.95, metalness: 0.05 });
const markM = new THREE.MeshStandardMaterial({ color: 0xe6e0cf, roughness: 0.8, metalness: 0.0 });
const kerbM = new THREE.MeshStandardMaterial({ color: 0x9a948a, roughness: 0.95, metalness: 0.05 });
const poleM = new THREE.MeshStandardMaterial({ color: 0x55595f, roughness: 0.6, metalness: 0.5 });
const lampM = new THREE.MeshStandardMaterial({
  color: 0xffe9b8, emissive: 0xffc658, emissiveIntensity: 0.9, roughness: 0.4, metalness: 0.1
});

export const roads = new THREE.Group();

const W = 1.6;      // половина ширины дороги
const TOP = 0.12;   // высота асфальта над землёй
const H = 0.26;     // толщина плиты (толстая, чтобы не считалась тонкой деталью)

function slab(x1, x2, z1, z2) {
  const m = shadowed(new THREE.Mesh(new THREE.BoxGeometry(x2 - x1, H, z2 - z1), asphalt));
  m.position.set((x1 + x2) / 2, TOP - H / 2, (z1 + z2) / 2);
  m.castShadow = false;
  roads.add(m);
}

// пунктирная разметка по середине
function dashX(x1, x2, z) {
  for (let x = x1 + 1.0; x < x2 - 1.4; x += 2.2) {
    const d = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.05, 0.16), markM);
    d.position.set(x + 0.55, TOP, z);
    roads.add(d);
  }
}
function dashZ(z1, z2, x) {
  for (let z = z1 + 1.0; z < z2 - 1.4; z += 2.2) {
    const d = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.05, 1.1), markM);
    d.position.set(x, TOP, z + 0.55);
    roads.add(d);
  }
}

// бордюры по краям
function kerbX(x1, x2, z) {
  for (const s of [-1, 1]) {
    const k = shadowed(new THREE.Mesh(new THREE.BoxGeometry(x2 - x1, 0.22, 0.22), kerbM));
    k.position.set((x1 + x2) / 2, 0.11, z + s * (W + 0.11));
    k.castShadow = false;
    roads.add(k);
  }
}
function kerbZ(z1, z2, x) {
  for (const s of [-1, 1]) {
    const k = shadowed(new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.22, z2 - z1), kerbM));
    k.position.set(x + s * (W + 0.11), 0.11, (z1 + z2) / 2);
    k.castShadow = false;
    roads.add(k);
  }
}

// ---------- фонарь ----------
function lamp(x, z, rotY) {
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  g.rotation.y = rotY;

  const base = shadowed(new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.27, 0.28, 8), kerbM));
  base.position.y = 0.14; g.add(base);

  const p = shadowed(new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.13, 3.3, 8), poleM));
  p.position.y = 1.85; g.add(p);

  const arm = shadowed(new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.95, 6), poleM));
  arm.rotation.z = Math.PI / 2;
  arm.position.set(0.47, 3.4, 0); g.add(arm);

  const head = shadowed(new THREE.Mesh(new THREE.BoxGeometry(0.74, 0.2, 0.38), poleM));
  head.position.set(0.9, 3.26, 0); g.add(head);

  const glow = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.07, 0.26), lampM);
  glow.position.set(0.9, 3.13, 0); g.add(glow);

  roads.add(g);
}

// фонари вдоль дороги, по очереди с двух сторон; в квадрат штаба не ставим
const OFF = 2.2;
const inHQ = (x, z) => Math.abs(x) < 5.9 && Math.abs(z) < 5.9;

function lampsX(x1, x2, z, step = 7.5) {
  let i = 0;
  for (let x = x1 + 3.2; x < x2 - 2.2; x += step) {
    const s = (i++ % 2) ? 1 : -1;
    const lz = z + s * OFF;
    if (inHQ(x, lz)) continue;
    lamp(x, lz, s > 0 ? Math.PI / 2 : -Math.PI / 2);
  }
}
function lampsZ(z1, z2, x, step = 7.5) {
  let i = 0;
  for (let z = z1 + 3.2; z < z2 - 2.2; z += step) {
    const s = (i++ % 2) ? 1 : -1;
    const lx = x + s * OFF;
    if (inHQ(lx, z)) continue;
    lamp(lx, z, s > 0 ? Math.PI : 0);
  }
}

// ---------- раскладка ----------
const A = 23;        // докуда тянутся дороги
const VX = [-7.5, 2.5];   // продольные (вдоль Z)
const HQ = 5;             // край штаба
const CUT = W + 0.1;      // насколько вырезаем перекрёсток

// продольная дорога x = -7.5 (целиком)
slab(-7.5 - W, -7.5 + W, -A, A);
dashZ(-A, A, -7.5);
kerbZ(-A, A, -7.5);
lampsZ(-A, A, -7.5);

// продольная дорога x = 2.5 (разрезана штабом)
for (const [z1, z2] of [[-A, -HQ], [HQ, A]]) {
  slab(2.5 - W, 2.5 + W, z1, z2);
  dashZ(z1, z2, 2.5);
  kerbZ(z1, z2, 2.5);
  lampsZ(z1, z2, 2.5);
}

// поперечная дорога z = 7.5 — кусками между продольными
for (const [x1, x2] of [[-A, VX[0] - CUT], [VX[0] + CUT, VX[1] - CUT], [VX[1] + CUT, A]]) {
  slab(x1, x2, 7.5 - W, 7.5 + W);
  dashX(x1, x2, 7.5);
}
kerbX(-A, A, 7.5);
lampsX(-A, A, 7.5);

// поперечная дорога z = -2.5 — разрезана штабом и продольной x = -7.5
for (const [x1, x2] of [[-A, VX[0] - CUT], [VX[0] + CUT, -HQ], [HQ, A]]) {
  slab(x1, x2, -2.5 - W, -2.5 + W);
  dashX(x1, x2, -2.5);
}
kerbX(-A, -HQ, -2.5);
kerbX(HQ, A, -2.5);
lampsX(-A, -HQ, -2.5);
lampsX(HQ, A, -2.5);

scene.add(roads);
