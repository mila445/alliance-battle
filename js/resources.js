// Полевая кухня: палатка хаки с открытым входом, рядом полевая плита с котлом
// под навесом, раздаточный стол, ящики, бочка и дым из труб.
//
// Качалки живут в js/pumpjack.js, топливный резервуар — в js/tank.js.
//
// Вход палатки и раздача смотрят в сторону +z — js/arrange.js разворачивает
// кухню этой стороной к штабу. Размер основы — 7.8, это число стоит в arrange.js.
//
// ВАЖНО: навес должен быть выше котла и крышки, иначе он их закрывает,
// а крышка торчит сквозь него тонкой полоской.
import { THREE, scene, shadowed, updaters } from './core.js';

const canvasL = new THREE.MeshStandardMaterial({ color: 0x95a05a, roughness: 0.97, metalness: 0.0 });
const canvasM = new THREE.MeshStandardMaterial({ color: 0x7b8743, roughness: 0.97, metalness: 0.0 });
const canvasD = new THREE.MeshStandardMaterial({ color: 0x5d6833, roughness: 0.97, metalness: 0.0 });
const olive = new THREE.MeshStandardMaterial({ color: 0x5c6a34, roughness: 0.85, metalness: 0.12 });
const oliveD = new THREE.MeshStandardMaterial({ color: 0x47522a, roughness: 0.88, metalness: 0.12 });
const metal = new THREE.MeshStandardMaterial({ color: 0x9aa0a7, roughness: 0.42, metalness: 0.62 });
const metalD = new THREE.MeshStandardMaterial({ color: 0x3d4248, roughness: 0.6, metalness: 0.55 });
const wood = new THREE.MeshStandardMaterial({ color: 0xa6814c, roughness: 0.92, metalness: 0.0 });
const ground = new THREE.MeshStandardMaterial({ color: 0xa89877, roughness: 0.97, metalness: 0.03 });
const groundD = new THREE.MeshStandardMaterial({ color: 0x8e8066, roughness: 0.97, metalness: 0.03 });
const warn = new THREE.MeshStandardMaterial({ color: 0xd9b43a, roughness: 0.7, metalness: 0.15 });
const lampM = new THREE.MeshStandardMaterial({
  color: 0xffe3ae, emissive: 0xffb340, emissiveIntensity: 1.4, roughness: 0.4
});
const soup = new THREE.MeshStandardMaterial({ color: 0xdfa832, roughness: 0.42, metalness: 0.1 });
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
  B(7.7, 0.14, 5.3, -0.1, 0.07, 0.1, ground);

  // ==========================================================
  // ПАЛАТКА (справа, вход смотрит на +z)
  // ==========================================================
  const TX = 1.95;
  const HW = 1.85;
  const TD = 4.3;
  const EAVE = 1.95, RIDGE = 3.15, FL = 0.16;

  B(HW * 2 + 0.2, FL, TD + 0.2, TX, 0.14 + FL / 2, 0, wood);

  {
    const run = Math.hypot(HW + 0.18, RIDGE - EAVE);
    const ang = Math.atan2(RIDGE - EAVE, HW + 0.18);
    for (const s of [-1, 1]) {
      const slope = shadowed(new THREE.Mesh(new THREE.BoxGeometry(run, 0.09, TD + 0.5), canvasM));
      slope.position.set(TX + s * (HW + 0.18) / 2, (RIDGE + EAVE) / 2, 0);
      slope.rotation.z = -s * ang;
      g.add(slope);
    }
    Cy(0.07, 0.07, TD + 0.5, TX, RIDGE + 0.03, 0, canvasD, 6).rotation.x = Math.PI / 2;
  }

  for (const s of [-1, 1]) B(0.09, EAVE, TD, TX + s * HW, 0.3 + EAVE / 2, 0, canvasL);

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
      h.moveTo(-1.0, 0.02);
      h.lineTo(1.0, 0.02);
      h.lineTo(1.0, 1.82);
      h.lineTo(-1.0, 1.82);
      h.lineTo(-1.0, 0.02);
      s.holes.push(h);
    }
    const geo = new THREE.ExtrudeGeometry(s, { depth: 0.08, bevelEnabled: false });
    geo.translate(0, 0, -0.04);
    return shadowed(new THREE.Mesh(geo, canvasL));
  }
  const back = gable(false);
  back.position.set(TX, 0.3, -TD / 2);
  g.add(back);
  const front = gable(true);
  front.position.set(TX, 0.3, TD / 2);
  g.add(front);

  const roll = Cy(0.17, 0.17, 2.05, TX, 2.28, TD / 2 + 0.1, canvasD, 8);
  roll.rotation.z = Math.PI / 2;

  for (const z of [-1.0, 0.45]) {
    B(0.1, 0.72, 0.95, TX + HW + 0.03, 1.4, z, metalD);
    B(0.06, 0.56, 0.78, TX + HW + 0.09, 1.4, z, canvasD);
  }

  // труба палатки
  B(0.5, 0.06, 0.5, TX + 0.75, RIDGE - 0.52, -1.0, metalD);
  Cy(0.15, 0.17, 1.5, TX + 0.75, RIDGE + 0.2, -1.0, metalD, 8);
  Cy(0.21, 0.21, 0.12, TX + 0.75, RIDGE + 0.55, -1.0, metal, 8);
  Cy(0.23, 0.17, 0.18, TX + 0.75, RIDGE + 0.98, -1.0, metalD, 8);

  // растяжки
  for (const [sx, sz] of [[1, -1], [1, 1], [-1, -1]]) {
    const ax = TX + sx * (HW + 0.95), az = sz * (TD / 2 - 0.35);
    const ay = 0.3 + EAVE;
    const px = TX + sx * HW;
    const len = Math.hypot(ax - px, ay - 0.22);
    const rope = shadowed(new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, len, 5), metalD));
    rope.position.set((ax + px) / 2, (ay + 0.22) / 2, az);
    rope.rotation.z = sx * Math.atan2(ax - px, ay - 0.22);
    g.add(rope);
    B(0.34, 0.2, 0.34, ax, 0.24, az, metal);
  }

  // внутри: стол, скамьи, посуда
  B(2.9, 0.09, 0.78, TX, 1.03, -0.95, wood);
  B(2.7, 0.62, 0.1, TX, 0.66, -0.95, wood);
  B(2.9, 0.08, 0.34, TX, 0.7, -0.2, wood);
  for (const bx of [-0.75, 0, 0.75]) Cy(0.17, 0.12, 0.1, TX + bx, 1.13, -0.95, metal, 10);
  B(0.4, 0.26, 0.3, TX + 1.15, 1.21, -0.95, metal);

  // свет внутри: две лампы, ближе к входу, чтобы их было видно снаружи
  for (const lz of [1.05, -0.6]) {
    Cy(0.26, 0.12, 0.2, TX, 2.3, lz, metalD, 10);
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.16, 8, 7), lampM);
    bulb.position.set(TX, 2.12, lz);
    g.add(bulb);
  }
  // тёплая задняя стенка, чтобы внутри не было чёрной дыры
  B(2.9, 1.5, 0.08, TX, 1.1, -TD / 2 + 0.16, canvasL);

  // ==========================================================
  // НАВЕС И ПЛИТА (слева)
  // ==========================================================
  const SX = -1.95;
  const AW_Y = 2.95, AW_W = 4.0, AW_D = 3.7, AW_TILT = 0.125;
  const awY = x => AW_Y + (x - SX) * AW_TILT;   // высота навеса над точкой x

  const aw = shadowed(new THREE.Mesh(new THREE.BoxGeometry(AW_W, 0.08, AW_D), canvasL));
  aw.position.set(SX, AW_Y, -0.1);
  aw.rotation.z = AW_TILT;
  g.add(aw);
  // обвязка по краю
  for (const s of [-1, 1]) {
    const bar = shadowed(new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, AW_W, 6), canvasD));
    bar.rotation.z = Math.PI / 2;
    bar.position.set(SX, AW_Y - 0.06, -0.1 + s * AW_D / 2);
    bar.rotation.y = 0;
    g.add(bar);
  }
  for (const px of [SX - AW_W / 2 + 0.15, SX + AW_W / 2 - 0.15]) {
    for (const pz of [-0.1 - AW_D / 2 + 0.2, -0.1 + AW_D / 2 - 0.2]) {
      const h = awY(px) - 0.1;
      Cy(0.075, 0.09, h, px, h / 2 + 0.12, pz, metal, 6);
    }
  }

  // плита
  B(3.1, 1.0, 1.75, SX - 0.15, 0.8, -0.35, olive);
  B(3.25, 0.14, 1.9, SX - 0.15, 1.36, -0.35, metal);
  B(2.95, 0.3, 1.6, SX - 0.15, 0.2, -0.35, oliveD);
  for (const dx of [-0.85, 0.2]) {
    B(0.9, 0.62, 0.08, SX + dx, 0.83, 0.56, oliveD);
    B(0.34, 0.07, 0.07, SX + dx, 0.83, 0.62, metal);
  }
  const fire = B(0.66, 0.24, 0.06, SX + 1.05, 0.68, 0.55, new THREE.MeshBasicMaterial({ color: 0xff7a20 }));
  glows.push(fire);
  B(0.82, 0.54, 0.06, SX + 1.05, 0.86, 0.53, metalD);

  // котёл — крупный и светлый, чтобы читался издали
  Cy(0.74, 0.66, 0.84, SX + 0.15, 1.85, -0.35, metalD, 16);
  Cy(0.79, 0.79, 0.1, SX + 0.15, 2.3, -0.35, metal, 16);
  Cy(0.66, 0.66, 0.06, SX + 0.15, 2.27, -0.35, soup, 16);
  for (const s of [-1, 1]) {
    const ear = Cy(0.06, 0.06, 0.22, SX + 0.15 + s * 0.8, 2.12, -0.35, metal, 6);
    ear.rotation.z = Math.PI / 2;
  }

  // откинутая крышка — ниже навеса
  const lid = Cy(0.72, 0.72, 0.07, SX - 0.92, 2.18, -0.95, metal, 16);
  lid.rotation.z = 0.95;

  // второй котелок
  Cy(0.3, 0.28, 0.42, SX - 1.25, 1.64, 0.2, metal, 12);
  Cy(0.32, 0.32, 0.06, SX - 1.25, 1.88, 0.2, metalD, 12);

  // труба плиты
  B(0.56, 0.08, 0.56, SX - 1.3, 1.46, -0.95, metalD);
  Cy(0.17, 0.2, 2.3, SX - 1.3, 2.62, -0.95, metalD, 8);
  Cy(0.24, 0.24, 0.12, SX - 1.3, 1.98, -0.95, metal, 8);
  Cy(0.24, 0.24, 0.12, SX - 1.3, 3.2, -0.95, metal, 8);
  Cy(0.26, 0.19, 0.2, SX - 1.3, 3.9, -0.95, metalD, 8);

  // ступеньки
  B(0.9, 0.09, 0.34, SX + 1.05, 0.6, 1.05, metal);
  B(0.9, 0.09, 0.34, SX + 1.05, 0.34, 1.35, metal);
  for (const s of [-1, 1]) B(0.07, 0.56, 0.07, SX + 1.05 + s * 0.4, 0.4, 1.2, metal);

  // ==========================================================
  // РАЗДАТОЧНЫЙ СТОЛ
  // ==========================================================
  B(2.7, 0.1, 1.05, -0.55, 1.04, 2.05, olive);
  B(2.5, 0.08, 0.85, -0.55, 0.5, 2.05, oliveD);
  for (const s of [-1, 1]) B(0.09, 1.0, 0.85, -0.55 + s * 1.25, 0.54, 2.05, metalD);
  for (let i = 0; i < 3; i++) {
    const tx = -1.35 + i * 0.8;
    B(0.68, 0.16, 0.74, tx, 1.17, 2.05, metal);
    B(0.56, 0.08, 0.62, tx, 1.22, 2.05, [food1, food2, food3][i]);
  }
  for (let i = 0; i < 2; i++) Cy(0.19, 0.17, 0.32, 1.0, 1.25 + i * 0.3, 2.0 - i * 0.12, metal, 12);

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
  crate(-3.5, 0.48, -1.8, 1);
  crate(-3.5, 1.1, -1.8, 1, 0.12);
  crate(-3.45, 0.48, -0.85, 0.9, 0.3);
  crate(0.8, 0.44, 2.4, 0.85, -0.2);
  crate(3.2, 0.44, 1.6, 0.85, 0.25);

  Cy(0.46, 0.46, 1.0, 3.4, 0.64, -0.4, olive, 14);
  Cy(0.48, 0.48, 0.1, 3.4, 1.16, -0.4, oliveD, 14);
  Cy(0.44, 0.44, 0.06, 3.4, 0.88, -0.4, oliveD, 14);

  for (const [jx, jz] of [[-3.95, 0.6], [2.6, 2.2]]) {
    B(0.26, 0.52, 0.42, jx, 0.4, jz, oliveD);
    B(0.1, 0.1, 0.16, jx, 0.7, jz, metalD);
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
  puffs(5, SX - 1.3, 4.1, -0.95, 0.22, 3.0, 0xc8c8c8, 0.42, 0.3);
  puffs(4, TX + 0.75, RIDGE + 1.1, -1.0, 0.18, 2.6, 0xc8c8c8, 0.38, 0.26);
  // пар из котла низкий — выше навес, сквозь него пар идти не должен
  puffs(3, SX + 0.15, 2.42, -0.35, 0.14, 0.42, 0xeeeeee, 0.32, 0.18);

  return g;
}

for (const [x, z] of [[20, 4], [20, -8], [-21, 10]]) {
  const k = fieldKitchen();
  k.position.set(x, 0, z);
  scene.add(k);
}

let before = 0;
updaters.push(t => {
  const dt = Math.min(.1, Math.max(0, t - before)); before = t;
  for (const p of allPuffs) {
    const d = p.userData;
    d.t = (d.t + dt * .3) % 1;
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
