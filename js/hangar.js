// Авиационный ангар без крыши: видно всё, что внутри.
// Стены с панелями и окнами, арочные фермы со светильниками, тяжёлые железные
// ворота на петлях и четыре робота-сборщика. Самолёт собирается, выкатывается и взлетает.
import { THREE, scene, shadowed, updaters } from './core.js';

// ---------- материалы ----------
const olive = new THREE.MeshStandardMaterial({ color: 0x5a6446, roughness: 0.8, metalness: 0.2 });
const oliveD = new THREE.MeshStandardMaterial({ color: 0x434c35, roughness: 0.85, metalness: 0.2 });
const iron = new THREE.MeshStandardMaterial({ color: 0x3f454a, roughness: 0.5, metalness: 0.65 });
const ironD = new THREE.MeshStandardMaterial({ color: 0x2c3135, roughness: 0.55, metalness: 0.6 });
const ribMat = new THREE.MeshStandardMaterial({ color: 0x343a3f, roughness: 0.6, metalness: 0.5 });
const steel = new THREE.MeshStandardMaterial({ color: 0x7b8187, roughness: 0.45, metalness: 0.6 });
const floorMat = new THREE.MeshStandardMaterial({ color: 0x8d8c85, roughness: 0.95 });
const warn = new THREE.MeshStandardMaterial({ color: 0xd9a81c, roughness: 0.6, metalness: 0.2 });
const dark = new THREE.MeshStandardMaterial({ color: 0x24282b, roughness: 0.8 });
const winMat = new THREE.MeshStandardMaterial({ color: 0x9ccde0, emissive: 0x2a5566, emissiveIntensity: 0.6, roughness: 0.2, metalness: 0.3 });
const lampMat = new THREE.MeshBasicMaterial({ color: 0xffe6a8 });
const emblemA = new THREE.MeshStandardMaterial({ color: 0xd8d3c2, roughness: 0.8 });
const emblemB = new THREE.MeshStandardMaterial({ color: 0x8e9a5e, roughness: 0.8 });
const robotMat = new THREE.MeshStandardMaterial({ color: 0xd98a1c, roughness: 0.5, metalness: 0.45 });
const robotD = new THREE.MeshStandardMaterial({ color: 0x3a3f44, roughness: 0.5, metalness: 0.6 });
const torchGlow = new THREE.MeshBasicMaterial({ color: 0xbfe8ff });
const planeBody = new THREE.MeshStandardMaterial({ color: 0x6d7566, roughness: 0.55, metalness: 0.45 });
const planeBody2 = new THREE.MeshStandardMaterial({ color: 0x565d52, roughness: 0.6, metalness: 0.4 });
const canopyMat = new THREE.MeshStandardMaterial({ color: 0x1b2a33, roughness: 0.1, metalness: 0.7 });
const nozzleMat = new THREE.MeshStandardMaterial({ color: 0x33373a, roughness: 0.5, metalness: 0.7 });
const flameMat = new THREE.MeshBasicMaterial({ color: 0xffa23a, transparent: true, opacity: 0.85 });
const sparkMat = new THREE.MeshBasicMaterial({ color: 0xffd060 });

function ease(k) { return k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2; }

// ---------- размеры ----------
const W = 8;            // полуширина
const D = 5.6;          // полуглубина
const WALL_H = 3.4;     // высота стен и ворот
const ARCH_K = 0.5;

export const hangar = new THREE.Group();
hangar.position.set(24, 0, 12);
scene.add(hangar);

const B = (w, h, d, x, y, z, m, p = hangar) => {
  const o = shadowed(new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m));
  o.position.set(x, y, z); p.add(o); return o;
};
const C = (r, h, x, y, z, m, s = 12, p = hangar) => {
  const o = shadowed(new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, s), m));
  o.position.set(x, y, z); p.add(o); return o;
};

// ---------- пол ----------
B(W * 2 + 0.6, 0.3, D * 2 + 0.6, 0, 0.15, 0, ironD);
B(W * 2 - 0.4, 0.12, D * 2 - 0.4, 0, 0.32, 0, floorMat);
for (const x of [-3.4, 3.4]) B(0.14, 0.03, D * 2 - 1.6, x, 0.39, 0, warn);
B(5.0, 0.03, 0.14, 0, 0.39, -D + 1.2, warn);
for (let i = -3; i <= 3; i++) B(W * 2 - 1.0, 0.02, 0.05, 0, 0.39, i * 1.4, oliveD);

// ---------- боковые и задняя стены ----------
for (const sx of [-1, 1]) {
  B(0.3, WALL_H, D * 2, sx * W, WALL_H / 2 + 0.3, 0, olive);
  for (let i = -3; i <= 3; i++) B(0.36, WALL_H - 0.3, 0.12, sx * W, WALL_H / 2 + 0.3, i * 1.5, oliveD);
  B(0.44, 0.3, D * 2, sx * W, WALL_H + 0.4, 0, ironD);
  for (const z of [-3.4, -1.1, 1.2, 3.5]) B(0.14, 0.8, 1.3, sx * (W + 0.1), WALL_H - 0.4, z, winMat);
  // вентиляционные решётки
  for (const z of [-2.3, 2.3]) {
    B(0.14, 0.75, 0.9, sx * (W + 0.1), WALL_H - 1.6, z, ironD);
    for (let i = 0; i < 5; i++) B(0.2, 0.06, 0.8, sx * (W + 0.14), WALL_H - 1.9 + i * 0.14, z, steel);
  }
}
B(W * 2, WALL_H, 0.3, 0, WALL_H / 2 + 0.3, -D, olive);
B(W * 2, 0.3, 0.44, 0, WALL_H + 0.4, -D, ironD);
for (let i = -4; i <= 4; i++) B(0.14, WALL_H - 0.3, 0.36, i * 1.7, WALL_H / 2 + 0.3, -D, oliveD);
B(1.6, 2.1, 0.2, -5.6, 1.35, -D - 0.08, ironD);
B(1.1, 1.75, 0.1, -5.6, 1.2, -D - 0.16, dark);

// ---------- арочные фермы и свет (крыши нет) ----------
const ARCH_Y = WALL_H + 0.3;
for (const z of [-4.4, -2.2, 0, 2.2, 4.4]) {
  const rib = shadowed(new THREE.Mesh(new THREE.TorusGeometry(W, 0.13, 6, 26, Math.PI), ribMat));
  rib.position.set(0, ARCH_Y, z);
  rib.scale.y = ARCH_K;
  hangar.add(rib);
}
for (const [ax, ay] of [[-0.86, 0.5], [-0.5, 0.86], [0, 1], [0.5, 0.86], [0.86, 0.5]]) {
  B(0.1, 0.1, D * 2, ax * W, ARCH_Y + ay * W * ARCH_K, 0, ribMat);
}
const lamps = [];
for (const z of [-3.3, -1.1, 1.1, 3.3]) {
  for (const x of [-3.6, 3.6]) {
    C(0.04, 0.8, x, ARCH_Y + 2.1, z, ribMat, 6);
    const l = B(1.3, 0.14, 0.4, x, ARCH_Y + 1.65, z, lampMat);
    B(1.4, 0.12, 0.5, x, ARCH_Y + 1.78, z, ironD);
    lamps.push(l);
  }
}

// ---------- железные ворота ----------
for (const sx of [-1, 1]) B(0.4, WALL_H + 0.4, 0.4, sx * W, (WALL_H + 0.4) / 2 + 0.3, D, ironD);
B(W * 2 + 0.4, 0.45, 0.45, 0, WALL_H + 0.5, D, ironD);
B(W * 2, 0.1, 0.5, 0, 0.36, D, warn);

const gates = [];
for (const side of [-1, 1]) {
  const pivot = new THREE.Group();
  pivot.position.set(side * (W - 0.12), 0.38, D - 0.22);
  hangar.add(pivot);

  const leaf = new THREE.Group();
  leaf.position.x = -side * (W / 2);
  pivot.add(leaf);

  const Hh = WALL_H - 0.1;
  B(W - 0.1, Hh, 0.24, 0, Hh / 2, 0, iron, leaf);           // полотно
  for (const yy of [Hh * 0.22, Hh * 0.55, Hh * 0.86]) {      // горизонтальные рёбра
    B(W - 0.1, 0.22, 0.34, 0, yy, 0, ironD, leaf);
  }
  for (let i = -1; i <= 1; i++) {                            // вертикальные рёбра
    B(0.2, Hh - 0.2, 0.32, i * 2.2, Hh / 2, 0, ironD, leaf);
  }
  for (const d of [-1, 1]) {                                 // косые раскосы
    const br = B(0.16, Hh * 1.05, 0.3, d * 1.1, Hh / 2, 0, ironD, leaf);
    br.rotation.z = d * 0.62;
  }
  for (let i = -3; i <= 3; i++) {                            // предупреждающая полоса внизу
    B(0.75, 0.3, 0.3, i * 0.95, 0.22, 0.03, i % 2 ? warn : dark, leaf);
  }
  // петли и ручка
  for (const yy of [0.5, Hh / 2, Hh - 0.4]) {
    const h = C(0.17, 0.5, side * (W / 2 - 0.08), yy, 0, steel, 10, leaf);
    h.rotation.x = 0;
  }
  const handle = C(0.07, 0.8, -side * (W / 2 - 0.3), Hh * 0.5, 0.2, steel, 8, leaf);
  B(0.5, 0.35, 0.12, -side * (W / 2 - 0.3), Hh * 0.5, 0.2, ironD, leaf);
  handle.position.z = 0.28;

  gates.push({ pivot, side });
}

// ---------- эмблема и свет снаружи ----------
function emblem(x, y, z, r, parent) {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  parent.add(g);
  const c1 = new THREE.Mesh(new THREE.CircleGeometry(r, 20), emblemA); g.add(c1);
  const c2 = new THREE.Mesh(new THREE.CircleGeometry(r * 0.66, 20), emblemB); c2.position.z = 0.02; g.add(c2);
  const c3 = new THREE.Mesh(new THREE.CircleGeometry(r * 0.3, 20), emblemA); c3.position.z = 0.04; g.add(c3);
  for (let i = 0; i < 2; i++) {
    const wing = new THREE.Mesh(new THREE.BoxGeometry(r * 1.5, r * 0.16, 0.02), emblemA);
    wing.position.set((i ? 1 : -1) * r * 1.05, 0, 0.03);
    wing.rotation.z = (i ? -1 : 1) * 0.16;
    g.add(wing);
  }
  return g;
}
emblem(0, WALL_H - 0.6, -D - 0.2, 1.1, hangar).rotation.y = Math.PI;
for (const sx of [-1, 1]) {
  emblem(sx * (W + 0.17), WALL_H - 0.5, -2.4, 0.8, hangar).rotation.y = sx * Math.PI / 2;
}
for (const sx of [-1, 1]) {
  for (const sz of [-1, 1]) {
    C(0.12, 3.8, sx * (W + 0.6), 2.2, sz * (D - 0.4), ironD, 8);
    B(0.6, 0.4, 0.4, sx * (W + 0.6), 4.2, sz * (D - 0.4), ironD);
    B(0.1, 0.3, 0.3, sx * (W + 0.3), 4.2, sz * (D - 0.4), lampMat);
  }
}
const beacons = [];
for (const sx of [-1, 1]) {
  const b = new THREE.Mesh(new THREE.SphereGeometry(0.16, 8, 8), new THREE.MeshBasicMaterial({ color: 0xff3b20 }));
  b.position.set(sx * W, WALL_H + 0.9, D + 0.1);
  hangar.add(b);
  beacons.push(b);
}

// ---------- взлётная полоса ----------
const runway = shadowed(new THREE.Mesh(new THREE.BoxGeometry(8, 0.1, 20), new THREE.MeshStandardMaterial({ color: 0x2f3337, roughness: 0.95 })));
runway.position.set(0, 0.06, D + 10);
hangar.add(runway);
for (let z = D + 1.5; z < D + 19; z += 2.2) {
  const dash = new THREE.Mesh(new THREE.BoxGeometry(0.25, 0.04, 1.0), new THREE.MeshBasicMaterial({ color: 0xe8e4d0 }));
  dash.position.set(0, 0.13, z);
  hangar.add(dash);
}
for (const sx of [-1, 1]) {
  for (let z = D + 2; z < D + 19; z += 4) {
    const l = new THREE.Mesh(new THREE.SphereGeometry(0.12, 6, 6), lampMat);
    l.position.set(sx * 3.7, 0.18, z);
    hangar.add(l);
  }
}

// ---------- стапель и мелочи ----------
for (const z of [-2.6, 0.4, 2.8]) B(2.2, 0.75, 0.4, 0, 0.72, z, warn);
for (const [cx, cz] of [[-6.4, -4.2], [-6.4, -3.3], [6.4, 3.4]]) B(0.9, 0.9, 0.9, cx, 0.85, cz, oliveD);
B(1.2, 1.5, 0.6, 6.5, 1.15, -4.2, steel);

// ==========================================================
// РОБОТЫ-СБОРЩИКИ
// ==========================================================
function makeArm(x, z, face) {
  const root = new THREE.Group();
  root.position.set(x, 0.38, z);
  root.rotation.y = face;
  hangar.add(root);

  C(0.5, 0.3, 0, 0.15, 0, ironD, 14, root);                 // тумба
  for (let i = 0; i < 4; i++) {
    const bolt = C(0.06, 0.1, Math.cos(i * 1.57) * 0.42, 0.32, Math.sin(i * 1.57) * 0.42, steel, 6, root);
  }
  const yaw = new THREE.Group();
  yaw.position.y = 0.3;
  root.add(yaw);
  C(0.42, 0.45, 0, 0.22, 0, robotMat, 14, yaw);
  B(0.8, 0.45, 0.7, 0, 0.6, 0, robotMat, yaw);
  B(0.86, 0.12, 0.76, 0, 0.84, 0, robotD, yaw);

  const shoulder = new THREE.Group();
  shoulder.position.y = 0.62;
  yaw.add(shoulder);
  C(0.22, 0.78, 0, 0, 0, robotD, 12, shoulder).rotation.x = Math.PI / 2;
  B(0.34, 1.75, 0.4, 0, 0.88, 0, robotMat, shoulder);
  B(0.4, 0.3, 0.46, 0, 0.3, 0, robotD, shoulder);
  for (const sz of [-0.24, 0.24]) B(0.1, 1.4, 0.06, 0, 0.9, sz, robotD, shoulder);

  const elbow = new THREE.Group();
  elbow.position.y = 1.75;
  shoulder.add(elbow);
  C(0.19, 0.6, 0, 0, 0, robotD, 12, elbow).rotation.x = Math.PI / 2;
  B(0.28, 1.4, 0.32, 0, 0.7, 0, robotMat, elbow);
  B(0.2, 0.9, 0.08, 0.12, 0.75, 0.2, robotD, elbow);

  const wrist = new THREE.Group();
  wrist.position.y = 1.4;
  elbow.add(wrist);
  C(0.15, 0.4, 0, 0, 0, robotD, 10, wrist).rotation.x = Math.PI / 2;
  B(0.22, 0.42, 0.22, 0, 0.22, 0, robotMat, wrist);
  const torch = shadowed(new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.42, 10), robotD));
  torch.position.y = 0.6;
  torch.rotation.x = Math.PI;
  wrist.add(torch);
  const glow = new THREE.Mesh(new THREE.SphereGeometry(0.09, 8, 8), torchGlow);
  glow.position.y = 0.82;
  wrist.add(glow);
  const tip = new THREE.Object3D();
  tip.position.y = 0.86;
  wrist.add(tip);

  return { yaw, shoulder, elbow, wrist, glow, tip, phase: Math.random() * 6.28 };
}

const arms = [
  makeArm(-5.6, -2.2, 0),
  makeArm(-5.6, 2.2, 0),
  makeArm(5.6, -2.2, Math.PI),
  makeArm(5.6, 2.2, Math.PI)
];

// ==========================================================
// САМОЛЁТ
// ==========================================================
const plane = new THREE.Group();
hangar.add(plane);
const planeParts = [];
function part(mesh, from, to) {
  mesh.userData.from = new THREE.Vector3(...from);
  mesh.userData.to = new THREE.Vector3(...to);
  mesh.position.copy(mesh.userData.from);
  plane.add(mesh);
  planeParts.push(mesh);
  return mesh;
}
const P = (geo, mat) => shadowed(new THREE.Mesh(geo, mat));

const fus = P(new THREE.CylinderGeometry(0.44, 0.52, 5.4, 14), planeBody);
fus.rotation.x = Math.PI / 2;
part(fus, [0, 6.5, 0], [0, 1.65, 0]);
const nose = P(new THREE.ConeGeometry(0.44, 1.9, 14), planeBody);
nose.rotation.x = Math.PI / 2;
part(nose, [0, 1.65, 9], [0, 1.65, 3.6]);
const canopy = P(new THREE.SphereGeometry(0.42, 14, 10), canopyMat);
canopy.scale.set(1, 0.75, 2.3);
part(canopy, [0, 7, 1.4], [0, 2.02, 1.5]);

const wingShape = new THREE.Shape();
wingShape.moveTo(0, 1.25);
wingShape.lineTo(4.4, -0.55);
wingShape.lineTo(4.4, -1.15);
wingShape.lineTo(0, -1.5);
wingShape.lineTo(0, 1.25);
const wingGeo = new THREE.ExtrudeGeometry(wingShape, { depth: 0.13, bevelEnabled: false });
wingGeo.rotateX(-Math.PI / 2);
for (const sx of [-1, 1]) {
  const w = P(wingGeo, planeBody2);
  w.scale.x = sx;
  part(w, [sx * 9, 1.6, -0.4], [sx * 0.45, 1.6, -0.4]);
}

const nozzles = [];
for (const sx of [-1, 1]) {
  const e = P(new THREE.CylinderGeometry(0.3, 0.26, 1.6, 12), nozzleMat);
  e.rotation.x = Math.PI / 2;
  part(e, [sx * 5, 6, -1.2], [sx * 0.42, 1.55, -2.4]);
  const fl = new THREE.Mesh(new THREE.ConeGeometry(0.2, 1.3, 10), flameMat);
  fl.rotation.x = -Math.PI / 2;
  fl.position.set(sx * 0.42, 1.55, -3.9);
  fl.visible = false;
  plane.add(fl);
  nozzles.push(fl);
}

const finShape = new THREE.Shape();
finShape.moveTo(0, 0);
finShape.lineTo(1.0, 0);
finShape.lineTo(1.35, -1.2);
finShape.lineTo(0.55, -1.2);
finShape.lineTo(0, 0);
const finGeo = new THREE.ExtrudeGeometry(finShape, { depth: 0.1, bevelEnabled: false });
for (const sx of [-1, 1]) {
  const f = P(finGeo, planeBody2);
  f.rotation.y = Math.PI / 2;
  f.rotation.z = sx * 0.28;
  part(f, [sx * 3, 7, -2.4], [sx * 0.55, 2.9, -1.4]);
}
for (const sx of [-1, 1]) {
  const s = P(new THREE.BoxGeometry(1.5, 0.09, 0.8), planeBody2);
  s.rotation.y = sx * 0.18;
  part(s, [sx * 6, 4.2, -3.6], [sx * 1.0, 1.72, -2.3]);
}
for (const sx of [-1, 1]) {
  emblem(sx * 2.0, 1.69, -0.5, 0.34, plane).rotation.x = -Math.PI / 2;
}

// ---------- искры ----------
const sparks = [];
for (let i = 0; i < 26; i++) {
  const s = new THREE.Mesh(new THREE.SphereGeometry(0.07, 6, 6), sparkMat);
  s.visible = false;
  hangar.add(s);
  sparks.push({ mesh: s, life: 0, vx: 0, vy: 0, vz: 0 });
}
function burst(x, y, z) {
  for (const sp of sparks) {
    if (sp.life > 0) continue;
    sp.life = 0.45 + Math.random() * 0.4;
    sp.mesh.position.set(x, y, z);
    sp.vx = (Math.random() - 0.5) * 3;
    sp.vy = 1.2 + Math.random() * 2.5;
    sp.vz = (Math.random() - 0.5) * 3;
    sp.mesh.visible = true;
    return;
  }
}

// ---------- анимация ----------
const ASSEMBLE = 11, TAKEOFF = 7, TOTAL = ASSEMBLE + TAKEOFF;
let phase = 0, lastT = 0;
const tmp = new THREE.Vector3();

updaters.push(t => {
  const dt = Math.min(0.05, t - lastT || 0.016);
  lastT = t;
  phase = (phase + dt) % TOTAL;
  const working = phase < ASSEMBLE;

  for (const b of beacons) b.visible = Math.sin(t * 3) > 0.1;

  for (const sp of sparks) {
    if (sp.life <= 0) { sp.mesh.visible = false; continue; }
    sp.life -= dt;
    sp.vy -= 6 * dt;
    sp.mesh.position.x += sp.vx * dt;
    sp.mesh.position.y += sp.vy * dt;
    sp.mesh.position.z += sp.vz * dt;
    if (sp.mesh.position.y < 0.45) sp.life = 0;
  }

  // роботы работают во время сборки, потом отводятся
  for (const a of arms) {
    const ph = t * 0.9 + a.phase;
    if (working) {
      a.yaw.rotation.y = Math.sin(ph * 0.6) * 0.55;
      a.shoulder.rotation.z = -0.78 + Math.sin(ph) * 0.22;
      a.elbow.rotation.z = 1.15 + Math.sin(ph * 1.3 + 1) * 0.3;
      a.wrist.rotation.z = -0.5 + Math.sin(ph * 1.7) * 0.3;
      a.glow.visible = Math.sin(ph * 9) > -0.2;
      if (a.glow.visible && Math.random() < 0.3) {
        a.tip.getWorldPosition(tmp);
        hangar.worldToLocal(tmp);
        burst(tmp.x, tmp.y, tmp.z);
      }
    } else {
      a.yaw.rotation.y *= 0.94;
      a.shoulder.rotation.z += (-0.15 - a.shoulder.rotation.z) * 0.06;
      a.elbow.rotation.z += (0.35 - a.elbow.rotation.z) * 0.06;
      a.wrist.rotation.z *= 0.94;
      a.glow.visible = false;
    }
  }

  // ворота
  let open;
  if (phase < ASSEMBLE - 2.2) open = 0;
  else if (phase < ASSEMBLE) open = (phase - (ASSEMBLE - 2.2)) / 2.2;
  else if (phase < TOTAL - 1.6) open = 1;
  else open = Math.max(0, 1 - (phase - (TOTAL - 1.6)) / 1.6);
  const oa = ease(Math.min(1, Math.max(0, open))) * 1.8;
  for (const g of gates) g.pivot.rotation.y = g.side * oa;

  if (working) {
    const k = phase / ASSEMBLE;
    plane.position.set(0, 0, 0);
    plane.rotation.set(0, 0, 0);
    for (const fl of nozzles) fl.visible = false;
    planeParts.forEach((m, i) => {
      const start = i * 0.08, end = start + 0.18;
      const p = ease(Math.max(0, Math.min(1, (k - start) / (end - start))));
      m.visible = k >= start;
      m.position.lerpVectors(m.userData.from, m.userData.to, p);
    });
  } else {
    const k = (phase - ASSEMBLE) / TAKEOFF;
    planeParts.forEach(m => { m.visible = true; m.position.copy(m.userData.to); });
    const roll = ease(Math.min(1, k * 1.5));
    plane.position.z = roll * 24;
    const lift = Math.max(0, k - 0.5) / 0.5;
    plane.position.y = ease(lift) * 9;
    plane.rotation.x = -ease(lift) * 0.38;
    const sc = 0.6 + Math.random() * 0.8;
    for (const fl of nozzles) {
      fl.visible = k > 0.05;
      fl.scale.set(1, sc, 1);
      fl.material.opacity = 0.5 + Math.random() * 0.4;
    }
  }
});
