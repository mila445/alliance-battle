// Окрестности базы: свалка разбитых танков без башен за периметром и дрон над штабом.
// Заборы, ежи и горящая техника убраны; полоса вокруг базы оставлена под будущие стены.
//
// ВАЖНО: у пожаров НЕТ настоящих ламп (PointLight). Каждая такая лампа заставляет
// телефон пересчитывать освещение всех зданий. Огонь светится сам — цветом.
import { THREE, scene, M, shadowed, updaters, SIZE } from './core.js';
import { loadGLB } from './models.js';

// ---------- свалка разбитых танков за периметром ----------
// Полоса вокруг базы (до ~5 м за краем клеток) оставлена пустой под будущие стены.
// Все корпуса склеены в три меша по материалу — для телефона это три вызова отрисовки.
if(new URLSearchParams(location.search).get('base')!=='2'){
const junkMat = {
  steel: new THREE.MeshStandardMaterial({ vertexColors: true, metalness: 0.35, roughness: 0.75 }),
  rust: new THREE.MeshStandardMaterial({ vertexColors: true, metalness: 0.2, roughness: 0.95 }),
  dark: new THREE.MeshStandardMaterial({ vertexColors: true, metalness: 0.3, roughness: 0.9 })
};
const junk = { steel: [], rust: [], dark: [] };
const tint = (g, base, spread) => {
  const n = g.attributes.position.count, c = new Float32Array(n * 3), col = new THREE.Color(base);
  const k = 1 - spread / 2 + Math.random() * spread;
  for (let i = 0; i < n; i++) { c[i * 3] = col.r * k; c[i * 3 + 1] = col.g * k; c[i * 3 + 2] = col.b * k; }
  g.setAttribute('color', new THREE.BufferAttribute(c, 3));
  return g;
};
function put(kind, g, m, color, spread = 0.25) {
  g = g.index ? g.toNonIndexed() : g;
  g.applyMatrix4(m);
  junk[kind].push(tint(g, color, spread));
}
const mat = (x, y, z, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1) =>
  new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new THREE.Vector3(sx, sy, sz));
function hull(world, palette) {
  const W = (local) => new THREE.Matrix4().multiplyMatrices(world, local);
  // корпус со скошенным лбом
  const body = new THREE.BoxGeometry(5.2, 0.9, 2.6);
  const p = body.attributes.position;
  for (let i = 0; i < p.count; i++) if (p.getX(i) > 0 && p.getY(i) > 0) p.setX(i, p.getX(i) - 0.9);
  body.computeVertexNormals();
  put('steel', body, W(mat(0, 1.05, 0)), palette);
  // крыша моторного отсека и пустой погон башни
  put('dark', new THREE.BoxGeometry(1.8, 0.12, 2.0), W(mat(-1.5, 1.56, 0)), 0x2b2e30);
  put('dark', new THREE.TorusGeometry(0.75, 0.12, 6, 18), W(mat(0.3, 1.52, 0, Math.PI / 2)), 0x1d1f20);
  put('rust', new THREE.CylinderGeometry(0.62, 0.62, 0.05, 16), W(mat(0.3, 1.5, 0)), 0x6b4a33);
  // надгусеничные полки, гусеницы и катки
  for (const z of [-1.5, 1.5]) {
    put('steel', new THREE.BoxGeometry(5.4, 0.08, 0.6), W(mat(0, 1.08, z)), palette);
    put('dark', new THREE.BoxGeometry(5.0, 0.75, 0.55), W(mat(0, 0.45, z)), 0x232526);
    for (let i = 0; i < 6; i++) put('rust', new THREE.CylinderGeometry(0.33, 0.33, 0.6, 10), W(mat(-2 + i * 0.8, 0.42, z, Math.PI / 2)), 0x5d4a3a, 0.35);
  }
  // люки, ящики, ржавые пятна
  put('dark', new THREE.CylinderGeometry(0.28, 0.28, 0.08, 10), W(mat(-0.7, 1.55, 0.6)), 0x2a2c2d);
  put('rust', new THREE.BoxGeometry(0.9, 0.35, 0.5), W(mat(-2.2, 1.35, -0.9)), 0x6a4630);
  for (let i = 0; i < 3; i++) put('rust', new THREE.BoxGeometry(0.6 + Math.random(), 0.04, 0.5 + Math.random() * 0.6), W(mat(-1.6 + Math.random() * 2.6, 1.51, -0.8 + Math.random() * 1.6, 0, Math.random() * 3)), 0x7a4b2c, 0.4);
}
function looseParts(x, z) {
  // отвалившийся ствол и куски гусеницы рядом
  put('dark', new THREE.CylinderGeometry(0.11, 0.14, 3.4, 8), mat(x + 2.6, 0.14, z - 1.2, 0, Math.random() * 3, Math.PI / 2), 0x2e3133);
  for (let i = 0; i < 4; i++) put('dark', new THREE.BoxGeometry(0.5, 0.08, 0.55), mat(x - 2.8 + i * 0.52, 0.05, z + 2.1, 0, 0.15 * i, 0), 0x252728);
  put('rust', new THREE.CylinderGeometry(0.33, 0.33, 0.25, 10), mat(x - 3.2, 0.33, z - 1.6, Math.PI / 2 - 0.2, 0, 0.3), 0x5d4a3a);
}
const palettes = [0x4f5a3e, 0x5b5f4c, 0x3f4a3a, 0x6a6650];
const R0 = SIZE + 4;                       // ближе — полоса под стены
const spots = [];
for (const side of [0, 1, 2, 3]) for (let i = 0; i < 4; i++) {
  const along = -24 + i * 16 + (Math.random() - 0.5) * 6, out = R0 + 1 + Math.random() * 9;
  const [x, z] = side === 0 ? [along, -out] : side === 1 ? [along, out] : side === 2 ? [-out, along] : [out, along];
  spots.push([x, z]);
}
spots.forEach(([x, z], i) => {
  const tilt = (Math.random() - 0.5) * 0.12;
  hull(mat(x, -0.15, z, tilt, Math.random() * Math.PI * 2, (Math.random() - 0.5) * 0.1), palettes[i % palettes.length]);
  if (i % 3 === 0) looseParts(x, z);
});
for (const kind of Object.keys(junk)) {
  const list = junk[kind];
  let n = 0; for (const g of list) n += g.attributes.position.count;
  const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), col = new Float32Array(n * 3);
  let o = 0;
  for (const g of list) {
    if (!g.attributes.normal) g.computeVertexNormals();
    pos.set(g.attributes.position.array, o * 3); nor.set(g.attributes.normal.array, o * 3); col.set(g.attributes.color.array, o * 3);
    o += g.attributes.position.count; g.dispose();
  }
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  out.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
  out.setAttribute('color', new THREE.BufferAttribute(col, 3));
  scene.add(shadowed(new THREE.Mesh(out, junkMat[kind])));
}

}

// ---------- дрон: кружит только над крышей штаба ----------
// Центр базы (0, 0) — там стоит штаб. Мачта штаба выше ~7.7, поэтому летим на 9.5.
const DRONE_R = 5.0, DRONE_Y = 9.5;
const DRONE_YAW = 0;   // если модель летит боком — сменить на Math.PI / 2, Math.PI или -Math.PI / 2
const drone = new THREE.Group();
if(new URLSearchParams(location.search).get('base')==='2')scene.userData.mapDrone=drone;
scene.add(drone);

// запасной простой вариант (пока не загрузилась модель)
const simple = new THREE.Group();
simple.add(shadowed(new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.35, 1.1), M.darkSteel)));
const rotors = [];
for (const [x, z] of [[0.9, 0.9], [-0.9, 0.9], [0.9, -0.9], [-0.9, -0.9]]) {
  const arm = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.08, 0.08), M.steel);
  arm.position.set(x / 2, 0, z / 2);
  arm.rotation.y = Math.atan2(-z, x);
  simple.add(arm);
  const rotor = new THREE.Mesh(
    new THREE.CylinderGeometry(0.55, 0.55, 0.04, 12),
    new THREE.MeshBasicMaterial({ color: 0xcccccc, transparent: true, opacity: 0.45 })
  );
  rotor.position.set(x, 0.18, z);
  simple.add(rotor);
  rotors.push(rotor);
}
drone.add(simple);

// новый внешний вид: военный дрон-разведчик из моделей Mint
loadGLB('military_surveillance_drone').then(m => {
  const g = new THREE.Group();
  g.add(m);
  const b = new THREE.Box3().setFromObject(m);
  const sz = b.getSize(new THREE.Vector3());
  const c = b.getCenter(new THREE.Vector3());
  m.position.set(-c.x, -c.y, -c.z);
  g.scale.setScalar(3.0 / Math.max(sz.x, sz.y, sz.z));
  g.rotation.y = DRONE_YAW;
  drone.remove(simple);
  rotors.length = 0;
  drone.add(g);
}).catch(err => console.warn('дрон: модель не загрузилась, остаётся простой', err));

updaters.push(t => {
  const da = t * 0.6;
  drone.position.set((scene.userData.home?.x||0)+Math.cos(da) * DRONE_R, DRONE_Y + Math.sin(t * 1.3) * 0.4, (scene.userData.home?.z||0)+Math.sin(da) * DRONE_R);
  drone.rotation.y = -da;          // нос в сторону движения по кругу
  drone.rotation.z = -0.18;        // крен в вираже
  for (const r of rotors) r.rotation.y = t * 21;
});
