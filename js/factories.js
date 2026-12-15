// Танковый завод: здание с настоящими гаражными воротами и бесконечным циклом
// производства: ворота поднимаются, танк выезжает, стоит, растворяется, ворота закрываются.
// Авиационный ангар живёт в js/hangar.js.
//
// Фасад с воротами смотрит в сторону +z — js/arrange.js разворачивает завод этой
// стороной к штабу. Размер основы — 15, это число стоит в arrange.js.
//
// Танк собран кодом — это тот же танк, что был в игре раньше, только подробнее.
// Готовые GLB-танки в игре не используются: они идут одной деталью, гусеницы не отделить.
// Танк создаётся ОДИН раз и переиспользуется каждый цикл.
//
// ВАЖНО про свет в гараже: игровая камера смотрит сверху, поэтому потолочных
// светильников снаружи не видно. Свет читается только по светлым пятнам на полу.
//
// ВАЖНО про корпус: центральный корпус ПОЛЫЙ — собран из боков, задней части и крыши
// вокруг гаража. Не заменять его обратно цельным блоком: гараж окажется внутри блока,
// и танк будет выезжать прямо из стены.
import { THREE, scene, shadowed, updaters } from './core.js';

// ---------- материалы ----------
const conc = new THREE.MeshStandardMaterial({ color: 0xada89f, roughness: 0.95, metalness: 0.05 });
const concD = new THREE.MeshStandardMaterial({ color: 0x938e86, roughness: 0.95, metalness: 0.05 });
const panel = new THREE.MeshStandardMaterial({ color: 0xd6d9db, roughness: 0.5, metalness: 0.45 });
const steel = new THREE.MeshStandardMaterial({ color: 0xb3b8be, roughness: 0.48, metalness: 0.55 });
const steelD = new THREE.MeshStandardMaterial({ color: 0x565c63, roughness: 0.6, metalness: 0.55 });
const graph = new THREE.MeshStandardMaterial({ color: 0x3d434a, roughness: 0.65, metalness: 0.5 });
const olive = new THREE.MeshStandardMaterial({ color: 0x697744, roughness: 0.82, metalness: 0.15 });
const oliveD = new THREE.MeshStandardMaterial({ color: 0x4f5a33, roughness: 0.85, metalness: 0.15 });
const warn = new THREE.MeshStandardMaterial({ color: 0xe0b52e, roughness: 0.6, metalness: 0.2 });
const warnD = new THREE.MeshStandardMaterial({ color: 0x2a2d31, roughness: 0.7, metalness: 0.3 });
const floorM = new THREE.MeshStandardMaterial({ color: 0x4d4538, roughness: 0.9, metalness: 0.2 });
const glowM = new THREE.MeshStandardMaterial({
  color: 0xffd98a, emissive: 0xffa828, emissiveIntensity: 1.1, roughness: 0.4, metalness: 0.1
});
const poolM = new THREE.MeshStandardMaterial({
  color: 0xe8bd72, emissive: 0xff9a20, emissiveIntensity: 0.6, roughness: 0.7, metalness: 0.05
});
const beaconM = new THREE.MeshStandardMaterial({
  color: 0xff5a4a, emissive: 0xff2a18, emissiveIntensity: 1.2, roughness: 0.4
});
// материалы танка — отдельные, через них делается плавное исчезновение
const tBody = new THREE.MeshStandardMaterial({ color: 0x66743f, roughness: 0.8, metalness: 0.2 });
const tBodyD = new THREE.MeshStandardMaterial({ color: 0x4e5a31, roughness: 0.84, metalness: 0.2 });
const tTrack = new THREE.MeshStandardMaterial({ color: 0x2f343a, roughness: 0.9, metalness: 0.3 });
const tMetal = new THREE.MeshStandardMaterial({ color: 0x959ba3, roughness: 0.5, metalness: 0.6 });
const tankMats = [tBody, tBodyD, tTrack, tMetal];

const ease = k => (k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2);

export const tankPlant = new THREE.Group();
tankPlant.position.set(-22, 0, -4);
scene.add(tankPlant);

const B = (w, h, d, x, y, z, m, p = tankPlant) => {
  const o = shadowed(new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m));
  o.position.set(x, y, z); p.add(o); return o;
};
const Cy = (rt, rb, h, x, y, z, m, seg = 12, p = tankPlant) => {
  const o = shadowed(new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg), m));
  o.position.set(x, y, z); p.add(o); return o;
};

// ==========================================================
// ПЛОЩАДКА И АППАРЕЛЬ
// ==========================================================
const PAD_Y = 0.3;
B(15.4, PAD_Y, 12.0, 0, PAD_Y / 2, 0.6, conc);
B(15.8, 0.14, 12.4, 0, 0.07, 0.6, concD);
for (const s of [-1, 1]) {
  for (let i = 0; i < 10; i++) {
    B(0.62, 0.08, 0.5, s * 7.4, PAD_Y + 0.02, -4.6 + i * 1.15, i % 2 ? warn : warnD);
  }
}

B(6.6, PAD_Y, 6.4, 0, PAD_Y / 2, 8.9, concD);
B(6.9, 0.12, 6.7, 0, 0.06, 8.9, conc);
for (let i = 0; i < 5; i++) B(0.42, 0.07, 1.0, 0, PAD_Y + 0.03, 6.8 + i * 1.2, warn);
for (let i = 0; i < 4; i++) {
  for (const s of [-1, 1]) {
    const ch = B(1.5, 0.07, 0.34, s * 1.9, PAD_Y + 0.04, 4.6 + i * 0.6, warn);
    ch.rotation.y = s * 0.6;
  }
}

// ==========================================================
// ЦЕНТРАЛЬНЫЙ КОРПУС (полый, внутри гараж)
// ==========================================================
const HW = 4.3, HH = 5.4, HD = 8.0, HZ = -1.2;
const FRONT = HZ + HD / 2;            // 2.8 — плоскость фасада
const GW = 5.4, GH = 3.9;             // проём ворот
const GY = PAD_Y;
const GX = GW / 2 + 0.25;             // 2.95 — внешняя грань стенок гаража
const CEIL = GY + GH + 0.3;           // 4.5 — потолок гаража
const BACK = FRONT - 7.0;             // -4.2 — задняя стенка гаража
const SIDE_W = HW - GX;               // толщина корпуса сбоку от гаража
const BACK_D = BACK - (HZ - HD / 2);  // толщина корпуса за гаражом
const TOP = PAD_Y + HH;

for (const s of [-1, 1]) {
  // бока корпуса и нижняя оливковая полоса на них
  B(SIDE_W, HH, HD, s * (GX + SIDE_W / 2), PAD_Y + HH / 2, HZ, panel);
  B(SIDE_W + 0.15, 1.5, HD + 0.2, s * (GX + (SIDE_W + 0.15) / 2), PAD_Y + 1.1, HZ, olive);
}
// часть корпуса за гаражом
B(GX * 2, HH, BACK_D, 0, PAD_Y + HH / 2, BACK - BACK_D / 2, panel);
B(GX * 2, 1.5, BACK_D + 0.1, 0, PAD_Y + 1.1, BACK - (BACK_D + 0.1) / 2, olive);
// крыша над гаражом и тёмный потолок
B(GX * 2, TOP - CEIL, FRONT - BACK, 0, (TOP + CEIL) / 2, (FRONT + BACK) / 2, panel);
B(GW - 0.1, 0.1, 7.0, 0, CEIL - 0.05, FRONT - 3.5, graph);
// верхние полосы — выше потолка гаража, их можно оставить цельными
B(HW * 2 + 0.3, 0.55, HD + 0.2, 0, PAD_Y + HH - 0.5, HZ, olive);
B(HW * 2 + 0.5, 0.4, HD + 0.4, 0, PAD_Y + HH + 0.1, HZ, graph);

for (const s of [-1, 1]) {
  for (let i = 0; i < 4; i++) {
    B(0.25, HH - 1.2, 0.5, s * (HW + 0.02), PAD_Y + HH / 2, HZ - 2.6 + i * 1.8, steelD);
  }
  for (let i = 0; i < 3; i++) {
    B(0.14, 0.5, 0.9, s * (HW + 0.1), PAD_Y + HH - 1.4, HZ - 2.0 + i * 1.9, glowM);
  }
}

B(6.4, 1.0, 5.2, 0, PAD_Y + HH + 0.8, HZ - 0.4, steel);
B(6.7, 0.25, 5.5, 0, PAD_Y + HH + 1.4, HZ - 0.4, panel);
for (const gx of [-1.4, 1.4]) {
  B(2.2, 0.5, 1.5, gx, PAD_Y + HH + 1.1, HZ + 1.2, warnD);
  for (let i = 0; i < 4; i++) B(2.0, 0.07, 0.2, gx, PAD_Y + HH + 0.95 + i * 0.12, HZ + 1.26, steel);
}
Cy(1.5, 1.5, 2.4, 1.2, PAD_Y + HH + 2.7, HZ - 2.0, panel, 14);
Cy(1.6, 1.6, 0.3, 1.2, PAD_Y + HH + 4.0, HZ - 2.0, graph, 14);
Cy(1.56, 1.56, 0.26, 1.2, PAD_Y + HH + 2.3, HZ - 2.0, glowM, 14);
Cy(0.42, 0.42, 0.5, 1.2, PAD_Y + HH + 4.3, HZ - 2.0, steelD, 10);
for (const s of [-1, 1]) {
  const p = Cy(0.22, 0.22, 5.0, s * 2.9, PAD_Y + HH + 1.0, HZ - 2.9, steelD, 8);
  p.rotation.z = Math.PI / 2;
}

// ---------- портал и ворота ----------
for (const s of [-1, 1]) {
  B(1.0, GH + 0.9, 0.7, s * (GW / 2 + 0.5), GY + (GH + 0.9) / 2, FRONT + 0.2, olive);
  B(0.5, GH + 0.9, 0.3, s * (GW / 2 + 0.5), GY + (GH + 0.9) / 2, FRONT + 0.56, oliveD);
  for (let i = 0; i < 3; i++) {
    B(0.9, 0.22, 0.26, s * (GW / 2 + 0.5), GY + 0.2 + i * 0.26, FRONT + 0.58, i % 2 ? warn : warnD);
  }
}
B(GW + 2.6, 1.1, 0.75, 0, GY + GH + 0.55, FRONT + 0.2, olive);
B(GW + 2.9, 0.3, 0.9, 0, GY + GH + 1.2, FRONT + 0.22, graph);
for (const lx of [-1.7, 0, 1.7]) B(1.1, 0.26, 0.12, lx, GY + GH + 0.5, FRONT + 0.6, glowM);

// ---------- ниша гаража ----------
const innerLights = [];

B(GW, 0.12, 7.0, 0, GY + 0.04, FRONT - 3.5, floorM);                  // пол
B(GW + 0.6, GH + 0.6, 0.3, 0, GY + GH / 2, BACK, graph);              // задняя стенка
for (const s of [-1, 1]) B(0.3, GH + 0.6, 7.0, s * (GW / 2 + 0.1), GY + GH / 2, FRONT - 3.5, graph);

// светлые пятна на полу — их видно сверху, в отличие от потолочных ламп
for (let i = 0; i < 3; i++) {
  const pool = B(GW - 1.2, 0.06, 1.5, 0, GY + 0.12, FRONT - 1.4 - i * 2.1, poolM.clone());
  innerLights.push(pool.material);
}
// потолочные светильники — видно с низкой камеры
for (let i = 0; i < 3; i++) {
  const l = B(2.8, 0.18, 0.66, 0, GY + GH - 0.3, FRONT - 1.5 - i * 2.0, glowM.clone());
  innerLights.push(l.material);
}
// светящаяся полоса на задней стенке
{
  const l = B(GW - 1.0, 0.6, 0.16, 0, GY + 1.6, FRONT - 6.8, glowM.clone());
  innerLights.push(l.material);
}
// боковые светильники
for (const s of [-1, 1]) {
  for (let i = 0; i < 2; i++) {
    const l = B(0.12, 0.3, 1.1, s * (GW / 2 - 0.08), GY + GH - 1.1, FRONT - 2.4 - i * 2.4, glowM.clone());
    innerLights.push(l.material);
  }
}

// ворота: роллета, сжимаются вверх под перемычку
const gate = new THREE.Group();
gate.position.set(0, GY + GH, FRONT + 0.05);
tankPlant.add(gate);
{
  const p = shadowed(new THREE.Mesh(new THREE.BoxGeometry(GW, GH, 0.16), steelD));
  p.position.y = -GH / 2;
  gate.add(p);
  for (let i = 0; i < 9; i++) {
    const rib = shadowed(new THREE.Mesh(new THREE.BoxGeometry(GW - 0.1, 0.1, 0.1), steel));
    rib.position.set(0, -0.25 - i * 0.42, 0.12);
    gate.add(rib);
  }
  for (let i = 0; i < 3; i++) {
    const st = shadowed(new THREE.Mesh(new THREE.BoxGeometry(GW - 0.4, 0.2, 0.06), i % 2 ? warn : warnD));
    st.position.set(0, -GH + 0.35 + i * 0.22, 0.16);
    gate.add(st);
  }
}

// ==========================================================
// БОКОВЫЕ КОРПУСА
// ==========================================================
B(5.2, 3.2, 6.4, -6.6, PAD_Y + 1.6, -0.4, panel);
B(5.4, 0.35, 6.6, -6.6, PAD_Y + 3.35, -0.4, graph);
B(5.3, 0.8, 6.5, -6.6, PAD_Y + 2.6, -0.4, olive);
for (const dx of [-1.2, 1.2]) {
  B(1.9, 2.1, 0.16, -6.6 + dx, PAD_Y + 1.05, 2.86, steelD);
  for (let i = 0; i < 6; i++) B(1.8, 0.08, 0.08, -6.6 + dx, PAD_Y + 0.35 + i * 0.32, 2.96, steel);
  B(1.9, 0.18, 0.1, -6.6 + dx, PAD_Y + 2.22, 2.96, warn);
}
B(4.4, 0.24, 0.12, -6.6, PAD_Y + 2.95, 2.9, glowM);

B(4.6, 3.0, 6.0, 6.4, PAD_Y + 1.5, -0.2, panel);
B(4.8, 0.32, 6.2, 6.4, PAD_Y + 3.16, -0.2, graph);
B(4.7, 0.7, 6.1, 6.4, PAD_Y + 2.5, -0.2, olive);
B(2.4, 1.9, 0.16, 6.4, PAD_Y + 0.95, 2.86, steelD);
for (let i = 0; i < 5; i++) B(2.3, 0.08, 0.08, 6.4, PAD_Y + 0.3 + i * 0.34, 2.96, steel);
B(3.6, 0.22, 0.12, 6.4, PAD_Y + 2.8, 2.9, glowM);

B(2.8, 6.8, 2.8, 6.0, PAD_Y + 3.4, -3.3, steel);
B(3.0, 0.5, 3.0, 6.0, PAD_Y + 6.9, -3.3, olive);
B(3.2, 0.3, 3.2, 6.0, PAD_Y + 7.25, -3.3, graph);
for (const s of [-1, 1]) B(0.14, 0.42, 1.6, 6.0 + s * 1.45, PAD_Y + 5.3, -3.3, glowM);
B(1.6, 0.42, 0.14, 6.0, PAD_Y + 5.3, -1.88, glowM);
for (const ax of [-0.5, 0.3]) Cy(0.09, 0.09, 2.2, 6.0 + ax, PAD_Y + 8.5, -3.3, steelD, 6);
const beacon = Cy(0.17, 0.17, 0.3, 6.5, PAD_Y + 9.7, -3.3, beaconM, 8);

Cy(0.42, 0.5, 3.6, 8.3, PAD_Y + 4.6, -0.6, steelD, 10);
Cy(0.56, 0.56, 0.22, 8.3, PAD_Y + 3.1, -0.6, steel, 10);
Cy(0.58, 0.44, 0.3, 8.3, PAD_Y + 6.5, -0.6, graph, 10);

// кран
const crane = new THREE.Group();
crane.position.set(-6.0, PAD_Y + 3.5, -0.4);
tankPlant.add(crane);
B(0.8, 2.6, 0.8, 0, 1.3, 0, graph, crane);
for (let i = 0; i < 3; i++) B(0.9, 0.2, 0.9, 0, 0.5 + i * 0.9, 0, i % 2 ? warn : warnD, crane);
{
  const arm = shadowed(new THREE.Mesh(new THREE.BoxGeometry(5.4, 0.42, 0.5), warn));
  arm.position.set(2.3, 3.1, 0);
  arm.rotation.z = -0.32;
  crane.add(arm);
  const brace = shadowed(new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.26, 0.3), graph));
  brace.position.set(1.5, 2.3, 0);
  brace.rotation.z = 0.22;
  crane.add(brace);
  for (let i = 0; i < 4; i++) {
    const d = shadowed(new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.9, 0.3), warnD));
    d.position.set(0.9 + i * 1.1, 2.75 - i * 0.34, 0);
    d.rotation.z = -0.32;
    crane.add(d);
  }
}
const hook = new THREE.Group();
hook.position.set(4.3, 2.6, 0);
crane.add(hook);
{
  const cable = shadowed(new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 1.4, 5), steelD));
  cable.position.y = -0.7;
  hook.add(cable);
  const block = shadowed(new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.5, 0.7), warn));
  block.position.y = -1.6;
  hook.add(block);
}

// ==========================================================
// КОНТЕЙНЕРЫ И ЯЩИКИ
// ==========================================================
function crate(x, y, z, s, rot = 0) {
  const c = B(1.3 * s, 0.85 * s, 1.0 * s, x, y, z, olive);
  c.rotation.y = rot;
  const t = B(1.36 * s, 0.1, 1.06 * s, x, y + 0.45 * s, z, oliveD);
  t.rotation.y = rot;
  const l = B(0.34 * s, 0.07, 0.07, x, y + 0.1 * s, z + 0.53 * s, warn);
  l.rotation.y = rot;
}
crate(-6.6, PAD_Y + 0.45, 4.6, 1);
crate(-6.6, PAD_Y + 1.3, 4.6, 0.95, 0.15);
crate(-5.1, PAD_Y + 0.42, 4.8, 0.9, 0.35);
crate(6.6, PAD_Y + 0.45, 4.5, 1, -0.2);
crate(6.6, PAD_Y + 1.3, 4.5, 0.95, 0.1);
for (const [bx, bz] of [[-3.8, 4.9], [-3.1, 5.1], [4.1, 5.0]]) {
  Cy(0.34, 0.34, 0.9, bx, PAD_Y + 0.45, bz, oliveD, 10);
  Cy(0.36, 0.36, 0.08, bx, PAD_Y + 0.92, bz, graph, 10);
}

// ==========================================================
// ТАНК (создаётся один раз)
// ==========================================================
const tank = new THREE.Group();
tankPlant.add(tank);

const TB = (w, h, d, x, y, z, m, p = tank) => {
  const o = shadowed(new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m));
  o.position.set(x, y, z); p.add(o); return o;
};

const wheels = [];
const trackRibs = [];
{
  TB(2.5, 0.72, 4.3, 0, 0.95, 0, tBody);
  TB(2.3, 0.4, 2.4, 0, 1.46, -0.3, tBody);
  TB(2.52, 0.3, 1.0, 0, 1.12, 2.0, tBodyD);
  TB(0.5, 0.18, 0.3, -0.85, 1.2, 2.2, glowM);
  TB(0.5, 0.18, 0.3, 0.85, 1.2, 2.2, glowM);

  for (const s of [-1, 1]) {
    TB(0.72, 0.8, 4.5, s * 1.42, 0.62, 0, tTrack);
    TB(0.78, 0.2, 4.3, s * 1.42, 1.08, 0, tBodyD);
    for (let i = 0; i < 5; i++) {
      const w = shadowed(new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.3, 10), tMetal));
      w.rotation.z = Math.PI / 2;
      w.position.set(s * 1.42, 0.42, -1.7 + i * 0.85);
      tank.add(w);
      wheels.push(w);
    }
    for (let i = 0; i < 10; i++) {
      const r = shadowed(new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.09, 0.2), tMetal));
      r.position.set(s * 1.42, 0.22, -2.2 + i * 0.47);
      r.userData.base = -2.2 + i * 0.47;
      tank.add(r);
      trackRibs.push(r);
    }
  }

  const turret = new THREE.Group();
  turret.position.set(0, 1.68, -0.25);
  tank.add(turret);
  const tr = shadowed(new THREE.Mesh(new THREE.CylinderGeometry(0.98, 1.12, 0.62, 12), tBody));
  turret.add(tr);
  const hatch = shadowed(new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.34, 0.16, 10), tBodyD));
  hatch.position.set(-0.3, 0.38, -0.2);
  turret.add(hatch);
  const mg = shadowed(new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.16, 0.8), tMetal));
  mg.position.set(0.45, 0.42, 0.1);
  turret.add(mg);
  const mantlet = shadowed(new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.44, 0.5), tBodyD));
  mantlet.position.set(0, 0.02, 1.0);
  turret.add(mantlet);
  const barrel = shadowed(new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.14, 3.0, 8), tMetal));
  barrel.rotation.x = Math.PI / 2;
  barrel.position.set(0, 0.02, 2.5);
  turret.add(barrel);
  const brake = shadowed(new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.4, 8), tBodyD));
  brake.rotation.x = Math.PI / 2;
  brake.position.set(0, 0.02, 3.9);
  turret.add(brake);
}

// пыль из-под гусениц
const dust = [];
for (let i = 0; i < 8; i++) {
  const d = new THREE.Mesh(
    new THREE.SphereGeometry(0.34, 7, 6),
    new THREE.MeshBasicMaterial({ color: 0xc9b089, transparent: true, opacity: 0, depthWrite: false })
  );
  d.visible = false;
  tankPlant.add(d);
  dust.push({ mesh: d, life: 0 });
}
function puffDust(x, y, z) {
  for (const d of dust) {
    if (d.life > 0) continue;
    d.life = 1;
    d.mesh.position.set(x + (Math.random() - 0.5) * 0.6, y, z + (Math.random() - 0.5) * 0.6);
    d.mesh.visible = true;
    return;
  }
}

// дым из трубы
const smoke = [];
for (let i = 0; i < 6; i++) {
  const p = new THREE.Mesh(
    new THREE.SphereGeometry(0.44, 7, 6),
    new THREE.MeshBasicMaterial({ color: 0xc6c6c6, transparent: true, opacity: 0.4, depthWrite: false })
  );
  p.userData.t = i / 6;
  tankPlant.add(p);
  smoke.push(p);
}

// ==========================================================
// ЦИКЛ: ожидание → открытие → выезд → остановка → исчезновение → закрытие → пауза
// ==========================================================
const T_WAIT = 2, T_OPEN = 1.5, T_DRIVE = 4, T_STOP = 3, T_FADE = 1, T_CLOSE = 1.5, T_PAUSE = 2;
const CYCLE = T_WAIT + T_OPEN + T_DRIVE + T_STOP + T_FADE + T_CLOSE + T_PAUSE;
const Z_IN = FRONT - 4.6;
const Z_OUT = 9.0;

let phase = 0, lastT = 0, scroll = 0;

updaters.push(t => {
  const dt = Math.min(0.05, t - lastT || 0.016);
  lastT = t;
  phase = (phase + dt) % CYCLE;

  let s = phase, open = 0, drive = 0, alpha = 1, moving = false;
  if (s < T_WAIT) {
    open = 0; drive = 0;
  } else if ((s -= T_WAIT) < T_OPEN) {
    open = ease(s / T_OPEN); drive = 0;
  } else if ((s -= T_OPEN) < T_DRIVE) {
    open = 1; drive = ease(s / T_DRIVE); moving = true;
  } else if ((s -= T_DRIVE) < T_STOP) {
    open = 1; drive = 1;
  } else if ((s -= T_STOP) < T_FADE) {
    open = 1; drive = 1; alpha = 1 - s / T_FADE;
  } else if ((s -= T_FADE) < T_CLOSE) {
    open = 1 - ease(s / T_CLOSE); drive = 0; alpha = 0;
  } else {
    open = 0; drive = 0; alpha = 0;
  }

  gate.scale.y = Math.max(0.02, 1 - open);

  const lit = 0.5 + open * 1.1;
  for (const m of innerLights) m.emissiveIntensity = lit;

  tank.position.z = Z_IN + drive * (Z_OUT - Z_IN);
  tank.visible = alpha > 0.02;
  const fading = alpha < 0.999;
  for (const m of tankMats) {
    m.transparent = fading;
    m.opacity = alpha;
    m.depthWrite = !fading;
  }

  if (moving) {
    scroll = (scroll + dt * 3.4) % 0.47;
    for (const r of trackRibs) r.position.z = r.userData.base + scroll;
    for (const w of wheels) w.rotation.x -= dt * 7;
    if (Math.random() < 0.35) {
      puffDust((Math.random() < 0.5 ? -1.4 : 1.4), 0.35, tank.position.z - 2.0);
    }
  }

  for (const d of dust) {
    if (d.life <= 0) { d.mesh.visible = false; continue; }
    d.life -= dt * 1.1;
    const k = 1 - d.life;
    d.mesh.position.y = 0.35 + k * 0.9;
    const sc = 0.6 + k * 1.3;
    d.mesh.scale.set(sc, sc, sc);
    d.mesh.material.opacity = 0.5 * d.life;
    if (d.life <= 0) d.mesh.visible = false;
  }

  for (const p of smoke) {
    p.userData.t = (p.userData.t + 0.004) % 1;
    const k = p.userData.t;
    p.position.set(8.3 + Math.sin(k * 7 + p.id) * 0.3 + k * 1.0, PAD_Y + 6.8 + k * 4.5, -0.6 + Math.cos(k * 6 + p.id) * 0.3);
    const sc = 0.6 + k * 2.0;
    p.scale.set(sc, sc, sc);
    p.material.opacity = 0.4 * (1 - k);
  }

  hook.position.x = 4.3 + Math.sin(t * 0.5) * 1.1;
  hook.children[1].position.y = -1.6 - Math.abs(Math.sin(t * 0.9)) * 0.5;
  beacon.material.emissiveIntensity = 0.5 + Math.abs(Math.sin(t * 2.2)) * 1.4;
});
