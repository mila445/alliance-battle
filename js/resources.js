// Полевая кухня: палатка хаки с открытым входом, рядом полевая плита с котлом
// под навесом, раздаточный стол, ящики, бочка и дым из труб.
//
// Качалки живут в js/pumpjack.js, топливный резервуар — в js/tank.js.
//
// Вход палатки и раздача смотрят в сторону +z — js/arrange.js разворачивает
// кухню этой стороной к штабу. Размер основы — 7.8, это число стоит в arrange.js.
import { THREE, scene, shadowed, updaters } from './core.js';

const canvasL = new THREE.MeshStandardMaterial({ color: 0x8a9550, roughness: 0.97, metalness: 0.0 });
const canvasM = new THREE.MeshStandardMaterial({ color: 0x74803f, roughness: 0.97, metalness: 0.0 });
const canvasD = new THREE.MeshStandardMaterial({ color: 0x5d6833, roughness: 0.97, metalness: 0.0 });
const olive = new THREE.MeshStandardMaterial({ color: 0x5c6a34, roughness: 0.85, metalness: 0.12 });
const oliveD = new THREE.MeshStandardMaterial({ color: 0x47522a, roughness: 0.88, metalness: 0.12 });
const metal = new THREE.MeshStandardMaterial({ color: 0x8e949b, roughness: 0.45, metalness: 0.6 });
const metalD = new THREE.MeshStandardMaterial({ color: 0x3d4248, roughness: 0.6, metalness: 0.55 });
const wood = new THREE.MeshStandardMaterial({ color: 0xa6814c, roughness: 0.92, metalness: 0.0 });
const ground = new THREE.MeshStandardMaterial({ color: 0x9c907a, roughness: 0.97, metalness: 0.03 });
const groundD = new THREE.MeshStandardMaterial({ color: 0x857a66, roughness: 0.97, metalness: 0.03 });
const warn = new THREE.MeshStandardMaterial({ color: 0xd9b43a, roughness: 0.7, metalness: 0.15 });
const lampM = new THREE.MeshStandardMaterial({
  color: 0xffe0a0, emissive: 0xffb340, emissiveIntensity: 1.1, roughness: 0.4
});
const soup = new THREE.MeshStandardMaterial({ color: 0xd9a33a, roughness: 0.45, metalness: 0.1 });
const food1 = new THREE.MeshStandardMaterial({ color: 0xc98a2e, roughness: 0.8 });
const food2 = new THREE.MeshStandardMaterial({ color: 0xd8c89a, roughness: 0.85 });
const food3 = new THREE.MeshStandardMaterial({ color: 0x7d9a45, roughness: 0.85 });

const allPuffs = [];
const glows = [];

function fieldKitchen() {
  const g = new THREE.Group();

  const B = (w, h, d, x, y, z, m, p = g) => {
    const o = shadowed(new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m));
    o.position.set(x, y, z); p.add(o); return o;
  };
  const Cy = (rt, rb, h, x, y, z, m, seg = 10, p = g) => {
    const o = shadowed(new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg), m));
    o.position.set(x, y, z); p.add(o); return o;
  };

  // ---------- площадка ----------
  B(8.0, 0.1, 5.6, -0.1, 0.05, 0.1, groundD);
  B(7.7, 0.16, 5.3, -0.1, 0.08, 0.1, ground);

  // ==========================================================
  // ПАЛАТКА (справа, вход смотрит на +z)
  // ==========================================================
  const TX = 1.95;              // центр палатки по x
  const HW = 1.85;              // полуширина
  const TD = 4.3;               // глубина
  const EAVE = 1.95, RIDGE = 3.15, FL = 0.16;

  B(HW * 2 + 0.2, FL, TD + 0.2, TX, 0.16 + FL / 2, 0, wood);

  // скаты крыши
  {
    const run = Math.hypot(HW + 0.18, RIDGE - EAVE);
    const ang = Math.atan2(RIDGE - EAVE, HW + 0.18);
    for (const s of [-1, 1]) {
      const slope = shadowed(new THREE.Mesh(new THREE.BoxGeometry(run, 0.09, TD + 0.5), canvasM));
      slope.position.set(TX + s * (HW + 0.18) / 2, (RIDGE + EAVE) / 2, 0);
      slope.rotation.z = -s * ang;
      g.add(slope);
    }
    // конёк
    Cy(0.07, 0.07, TD + 0.5, TX, RIDGE + 0.03, 0, canvasD, 6).rotation.x = Math.PI / 2;
  }

  // боковые стенки
  for (const s of [-1, 1]) B(0.09, EAVE, TD, TX + s * HW, 0.32 + EAVE / 2, 0, canvasL);

  // торцы: задний глухой, передний с проёмом
  function gable(withDoor) {
    const s = new THREE.Shape();
    s.moveTo(-HW, -0.06);
    s.lineTo(HW, -0.06);
    s.lineTo(HW, EAVE);
    s.lineTo(0, RIDGE - 0.32);
    s.lineTo(-HW, EAVE);
    s.lineTo(-HW, -0.06);
    if (withDoor) {
      const h = new THREE.Path();
      h.moveTo(-0.92, 0.02);
      h.lineTo(0.92, 0.02);
      h.lineTo(0.92, 1.72);
      h.lineTo(-0.92, 1.72);
      h.lineTo(-0.92, 0.02);
      s.holes.push(h);
    }
    const geo = new THREE.ExtrudeGeometry(s, { depth: 0.08, bevelEnabled: false });
    geo.translate(0, 0, -0.04);
    return shadowed(new THREE.Mesh(geo, canvasL));
  }
  const back = gable(false);
  back.position.set(TX, 0.32, -TD / 2);
  g.add(back);
  const front = gable(true);
  front.position.set(TX, 0.32, TD / 2);
  g.add(front);

  // свёрнутый полог над входом
  const roll = Cy(0.17, 0.17, 1.95, TX, 2.18, TD / 2 + 0.1, canvasD, 8);
  roll.rotation.z = Math.PI / 2;
  for (const s of [-1, 1]) {
    const tie = Cy(0.035, 0.035, 0.42, TX + s * 0.6, 1.98, TD / 2 + 0.1, metalD, 6);
    tie.rotation.x = 0.1;
  }

  // окна на боковой стенке
  for (const z of [-1.0, 0.45]) {
    B(0.1, 0.72, 0.95, TX + HW + 0.03, 1.42, z, metalD);
    B(0.06, 0.56, 0.78, TX + HW + 0.09, 1.42, z, canvasD);
  }

  // труба палатки
  B(0.5, 0.06, 0.5, TX + 0.75, RIDGE - 0.52, -1.0, metalD);
  Cy(0.15, 0.17, 1.5, TX + 0.75, RIDGE + 0.2, -1.0, metalD, 8);
  Cy(0.21, 0.21, 0.12, TX + 0.75, RIDGE + 0.55, -1.0, metal, 8);
  Cy(0.23, 0.17, 0.18, TX + 0.75, RIDGE + 0.98, -1.0, metalD, 8);

  // растяжки
  for (const [sx, sz] of [[1, -1], [1, 1], [-1, -1]]) {
    const ax = TX + sx * (HW + 0.95), az = sz * (TD / 2 - 0.35);
    const ay = 0.32 + EAVE;
    const px = TX + sx * HW, pz = az;
    const len = Math.hypot(ax - px, ay - 0.22, 0);
    const rope = shadowed(new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, len, 5), metalD));
    rope.position.set((ax + px) / 2, (ay + 0.22) / 2, (az + pz) / 2);
    rope.rotation.z = sx * Math.atan2(ax - px, ay - 0.22);
    g.add(rope);
    B(0.34, 0.2, 0.34, ax, 0.26, az, metal);
  }

  // внутри: стол, скамьи, посуда, лампа
  B(2.9, 0.09, 0.78, TX, 1.05, -0.95, wood);
  B(2.7, 0.62, 0.1, TX, 0.68, -0.95, wood);
  B(2.9, 0.08, 0.34, TX, 0.72, -0.2, wood);
  for (const bx of [-0.75, 0, 0.75]) {
    Cy(0.17, 0.12, 0.1, TX + bx, 1.15, -0.95, metal, 10);
  }
  B(0.4, 0.26, 0.3, TX + 1.15, 1.23, -0.95, metal);

  const cord = Cy(0.02, 0.02, 0.55, TX, 2.62, 0.55, metalD, 4);
  void cord;
  const shade = Cy(0.3, 0.14, 0.26, TX, 2.25, 0.55, metalD, 10);
  void shade;
  const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.14, 8, 7), lampM);
  bulb.position.set(TX, 2.1, 0.55);
  g.add(bulb);

  // ==========================================================
  // НАВЕС И ПЛИТА (слева)
  // ==========================================================
  const SX = -1.95;

  // навес: продолжает крышу палатки влево и слегка наклонён
  const aw = shadowed(new THREE.Mesh(new THREE.BoxGeometry(4.3, 0.08, 4.5), canvasM));
  aw.position.set(SX, 2.62, -0.1);
  aw.rotation.z = 0.085;
  g.add(aw);
  for (const [px, pz] of [[SX - 1.95, -2.05], [SX - 1.95, 1.95], [SX + 1.9, -2.05], [SX + 1.9, 1.95]]) {
    Cy(0.075, 0.09, 2.6, px, 1.38, pz, metal, 6);
  }

  // плита
  B(3.1, 1.0, 1.75, SX - 0.15, 0.82, -0.45, olive);
  B(3.25, 0.14, 1.9, SX - 0.15, 1.38, -0.45, metalD);
  B(2.95, 0.3, 1.6, SX - 0.15, 0.22, -0.45, oliveD);
  for (const dx of [-0.85, 0.2]) {
    B(0.9, 0.62, 0.08, SX + dx, 0.85, 0.46, oliveD);
    B(0.34, 0.07, 0.07, SX + dx, 0.85, 0.52, metal);
  }
  const fire = B(0.62, 0.2, 0.06, SX + 1.0, 0.72, 0.45, new THREE.MeshBasicMaterial({ color: 0xff7a20 }));
  glows.push(fire);
  B(0.78, 0.5, 0.06, SX + 1.0, 0.9, 0.44, metalD);

  // котёл
  Cy(0.66, 0.6, 0.78, SX + 0.15, 1.82, -0.45, metalD, 16);
  Cy(0.7, 0.7, 0.1, SX + 0.15, 2.22, -0.45, metal, 16);
  Cy(0.58, 0.58, 0.06, SX + 0.15, 2.19, -0.45, soup, 16);
  // откинутая крышка
  const lid = Cy(0.66, 0.66, 0.07, SX - 0.42, 2.52, -0.95, metal, 16);
  lid.rotation.z = 1.15;
  Cy(0.05, 0.05, 0.5, SX - 0.42, 2.52, -0.95, metalD, 6).rotation.x = Math.PI / 2;

  // второй котелок поменьше
  Cy(0.3, 0.28, 0.42, SX - 1.15, 1.66, -0.1, metal, 12);
  Cy(0.32, 0.32, 0.06, SX - 1.15, 1.9, -0.1, metalD, 12);

  // труба плиты
  B(0.56, 0.08, 0.56, SX - 1.3, 1.48, -0.95, metalD);
  Cy(0.17, 0.2, 2.1, SX - 1.3, 2.55, -0.95, metalD, 8);
  Cy(0.24, 0.24, 0.12, SX - 1.3, 2.0, -0.95, metal, 8);
  Cy(0.24, 0.24, 0.12, SX - 1.3, 3.0, -0.95, metal, 8);
  Cy(0.26, 0.19, 0.2, SX - 1.3, 3.72, -0.95, metalD, 8);

  // ступеньки к плите
  B(0.9, 0.09, 0.34, SX + 1.05, 0.62, 0.95, metal);
  B(0.9, 0.09, 0.34, SX + 1.05, 0.36, 1.25, metal);
  for (const s of [-1, 1]) B(0.07, 0.56, 0.07, SX + 1.05 + s * 0.4, 0.42, 1.1, metal);

  // ==========================================================
  // РАЗДАТОЧНЫЙ СТОЛ (спереди)
  // ==========================================================
  B(2.7, 0.1, 1.05, -0.55, 1.06, 1.95, olive);
  B(2.5, 0.08, 0.85, -0.55, 0.52, 1.95, oliveD);
  for (const s of [-1, 1]) B(0.09, 1.0, 0.85, -0.55 + s * 1.25, 0.56, 1.95, metalD);
  for (let i = 0; i < 3; i++) {
    const tx = -1.35 + i * 0.8;
    B(0.68, 0.16, 0.74, tx, 1.19, 1.95, metal);
    B(0.56, 0.08, 0.62, tx, 1.24, 1.95, [food1, food2, food3][i]);
  }
  for (let i = 0; i < 2; i++) {
    Cy(0.19, 0.17, 0.32, 1.0, 1.27 + i * 0.3, 1.9 - i * 0.12, metal, 12);
  }

  // ==========================================================
  // ЯЩИКИ, БОЧКА, КАНИСТРЫ
  // ==========================================================
  function crate(x, y, z, s, rot = 0) {
    const c = B(1.0 * s, 0.6 * s, 0.76 * s, x, y, z, olive);
    c.rotation.y = rot;
    const top = B(1.04 * s, 0.09, 0.8 * s, x, y + 0.32 * s, z, oliveD);
    top.rotation.y = rot;
    const lbl = B(0.26 * s, 0.05, 0.06, x, y + 0.08 * s, z + 0.4 * s, warn);
    lbl.rotation.y = rot;
  }
  crate(-3.5, 0.5, -1.7, 1);
  crate(-3.5, 1.12, -1.7, 1, 0.12);
  crate(-3.45, 0.5, -0.75, 0.9, 0.3);
  crate(0.75, 0.46, 2.35, 0.85, -0.2);
  crate(3.15, 0.46, 1.55, 0.85, 0.25);

  Cy(0.46, 0.46, 1.0, 3.35, 0.66, -0.4, olive, 14);
  Cy(0.48, 0.48, 0.1, 3.35, 1.18, -0.4, oliveD, 14);
  Cy(0.44, 0.44, 0.06, 3.35, 0.9, -0.4, oliveD, 14);

  for (const [jx, jz] of [[-3.95, 0.5], [2.6, 2.1]]) {
    B(0.26, 0.52, 0.42, jx, 0.42, jz, oliveD);
    B(0.1, 0.1, 0.16, jx, 0.72, jz, metalD);
  }

  // ---------- дым и пар ----------
  function puffs(n, ox, oy, oz, spread, rise, color, op, size) {
    for (let i = 0; i < n; i++) {
      const s = new THREE.Mesh(
        new THREE.SphereGeometry(size, 7, 6),
        new THREE.MeshBasicMaterial({ color, transparent: true, opacity: op, depthWrite: false })
      );
      s.userData = { t: i / n, ox, oy, oz, spread, rise, op };
      g.add(s);
      allPuffs.push(s);
    }
  }
  puffs(5, SX - 1.3, 3.9, -0.95, 0.22, 3.0, 0xc8c8c8, 0.42, 0.3);   // труба плиты
  puffs(4, TX + 0.75, RIDGE + 1.1, -1.0, 0.18, 2.6, 0xc8c8c8, 0.38, 0.26);  // труба палатки
  puffs(4, SX + 0.15, 2.32, -0.45, 0.16, 1.5, 0xeeeeee, 0.3, 0.2);  // пар из котла

  return g;
}

for (const [x, z] of [[20, 4], [20, -8], [-21, 10]]) {
  const k = fieldKitchen();
  k.position.set(x, 0, z);
  scene.add(k);
}

updaters.push(t => {
  for (const p of allPuffs) {
    const d = p.userData;
    d.t = (d.t + 0.005) % 1;
    const k = d.t;
    p.position.set(
      d.ox + Math.sin(k * 6 + p.id) * d.spread + k * 0.35,
      d.oy + k * d.rise,
      d.oz + Math.cos(k * 5 + p.id) * d.spread
    );
    const sc = 0.5 + k * 1.5;
    p.scale.set(sc, sc, sc);
    p.material.opacity = d.op * (1 - k);
  }
  for (const f of glows) {
    f.material.color.setHex(Math.sin(t * 9 + f.id) > 0 ? 0xff7a20 : 0xffa848);
  }
});
