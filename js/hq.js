// Главный командный штаб: восьмигранное здание в три яруса со скошенной бронёй.
// Олива, светлый бетон, тёмный металл и жёлтая подсветка. На крыше вертолётная
// площадка, спутниковая тарелка и антенны. Без эмблем, флагов и надписей.
//
// ВАЖНО: ни одна грань не должна лежать ровно в одной плоскости с другой — иначе при повороте
// камеры они начинают мигать друг через друга. Карнизы утоплены в ярус, плиты торчат выше карниза.
import { THREE, scene, camera, shadowed, updaters } from './core.js';

export const hq = new THREE.Group();
scene.add(hq);

// ---------- материалы ----------
const concL = new THREE.MeshStandardMaterial({ color: 0xcdcbc4, roughness: 0.9 });
const conc = new THREE.MeshStandardMaterial({ color: 0xa9a7a0, roughness: 0.95 });
const olive = new THREE.MeshStandardMaterial({ color: 0x798858, roughness: 0.78, metalness: 0.15 });
const oliveD = new THREE.MeshStandardMaterial({ color: 0x52623e, roughness: 0.82, metalness: 0.15 });
const metal = new THREE.MeshStandardMaterial({ color: 0x868e91, roughness: 0.55, metalness: 0.18 });
const metalD = new THREE.MeshStandardMaterial({ color: 0x46515b, roughness: 0.6, metalness: 0.18 });
const railMat = new THREE.MeshStandardMaterial({ color: 0x272b2f, roughness: 0.5, metalness: 0.18 });
const glassD = new THREE.MeshStandardMaterial({ color: 0x38738b, emissive: 0x184259, roughness: 0.25, metalness: 0.12 });
const sky = new THREE.MeshBasicMaterial({color:0x92d7e3});
const glow = new THREE.MeshBasicMaterial({ color: 0xffcf70 });
const redLamp = new THREE.MeshBasicMaterial({ color: 0xff3418 });

// ---------- помощники ----------
const AP = Math.cos(Math.PI / 8);
const FA = k => k * Math.PI / 4;

const B = (w, h, d, x, y, z, m, p = hq) => {
  const o = shadowed(new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m));
  o.position.set(x, y, z); p.add(o); return o;
};
const C = (r, h, x, y, z, m, s = 12, p = hq) => {
  const o = shadowed(new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, s), m));
  o.position.set(x, y, z); p.add(o); return o;
};
function oct(rBot, rTop, h, y, m) {
  const g = new THREE.CylinderGeometry(rTop, rBot, h, 8);
  g.rotateY(Math.PI / 8);
  g.translate(0, h / 2, 0);
  const o = shadowed(new THREE.Mesh(g, m));
  o.position.y = y;
  hq.add(o);
  return o;
}
function onFace(k, r, w, h, d, y, m) {
  const a = FA(k);
  const o = B(w, h, d, Math.sin(a) * r * AP, y, Math.cos(a) * r * AP, m);
  o.rotation.y = a;
  return o;
}
function glowRing(r, y, m = glow, hh = 0.1, skip = []) {
  const s = 2 * r * Math.sin(Math.PI / 8) * 0.88;
  for (let k = 0; k < 8; k++) {
    if (skip.includes(k)) continue;
    onFace(k, r + 0.04, s, hh, 0.1, y, m);
  }
}
function octRailing(r, y, skip = []) {
  const s = 2 * r * Math.sin(Math.PI / 8) * 0.96;
  for (let k = 0; k < 8; k++) {
    if (skip.includes(k)) continue;
    const a = FA(k);
    const px = Math.sin(a) * r * AP, pz = Math.cos(a) * r * AP;
    for (const hy of [0.32, 0.58]) {
      const bar = B(s, 0.055, 0.055, px, y + hy, pz, railMat);
      bar.rotation.y = a;
    }
    for (let i = -1; i <= 1; i++) {
      const ox = Math.cos(a) * i * s * 0.34, oz = -Math.sin(a) * i * s * 0.34;
      B(0.07, 0.62, 0.07, px + ox, y + 0.31, pz + oz, railMat);
    }
  }
}
function lantern(x, y, z, h = 0.9) {
  C(0.07, h, x, y + h / 2, z, railMat, 6);
  B(0.34, 0.12, 0.34, x, y + h + 0.04, z, railMat);
  B(0.26, 0.3, 0.26, x, y + h + 0.2, z, glow);
  B(0.4, 0.08, 0.4, x, y + h + 0.45, z, railMat);
}
function louver(w, h, k, r, y) {
  const a = FA(k);
  const g = new THREE.Group();
  g.position.set(Math.sin(a) * r * AP, y, Math.cos(a) * r * AP);
  g.rotation.y = a;
  B(w, h, 0.1, 0, 0, 0, metalD, g);
  const n = Math.max(2, Math.round(h / 0.13));
  for (let i = 0; i < n; i++) B(w - 0.12, 0.05, 0.07, 0, -h / 2 + 0.08 + i * 0.13, 0.065, metal, g);
  hq.add(g);
}

// ---------- основание ----------
oct(5.0, 4.95, 0.34, 0, concL);
for (let k = 0; k < 8; k++) {
  if (k === 0) continue;
  const a = FA(k);
  for (const o of [-0.42, 0.42]) {
    const bx = Math.sin(a) * 4.72 * AP + Math.cos(a) * o * 1.6;
    const bz = Math.cos(a) * 4.72 * AP - Math.sin(a) * o * 1.6;
    const b = B(0.95, 0.66, 0.7, bx, 0.33, bz, concL);
    b.rotation.y = a;
  }
}

// ---------- ярус 1 ----------
const T1 = 2.05, Y1 = 0.34;
oct(4.7, 4.3, T1, Y1, olive);
for (let k = 1; k < 8; k += 2) onFace(k, 4.52, 1.5, T1 - 0.1, 0.24, Y1 + T1 / 2, concL);
for (let k = 2; k < 8; k += 2) onFace(k, 4.5, 2.5, T1 - 0.6, 0.2, Y1 + T1 / 2 - 0.05, oliveD);
glowRing(4.35, Y1 + T1 - 0.3, glow, 0.13, [0]);
oct(4.78, 4.78, 0.31, Y1 + T1 - 0.05, metalD);     // карниз утоплен в ярус
const DECK1 = Y1 + T1 + 0.26;
oct(4.72, 4.72, 0.15, DECK1 - 0.1, metal);          // плита выше карниза
louver(0.9, 0.75, 6, 4.4, Y1 + 1.1);
louver(0.9, 0.75, 4, 4.4, Y1 + 1.1);

// вход с массивными воротами
const FR = 4.5 * AP;
B(2.9, 2.0, 0.34, 0, Y1 + 1.0, FR, metalD);
B(2.1, 1.7, 0.18, 0, Y1 + 0.85, FR + 0.14, metal);
for (const s of [-1,1]) {
  B(0.94,1.58,0.12,s*0.5,1.16,FR+0.27,glassD);
  B(0.06,1.55,0.09,s*0.13,1.17,FR+0.35,concL);
  B(0.09,1.76,0.14,s*1.16,1.22,FR+0.24,glow);
}
B(3.92,0.16,1.56,0,2.28,FR+0.55,metal);
B(3.44,0.07,0.09,0,2.22,FR+1.34,glow);
for (const sx of [-1, 1]) {
  B(0.42, 2.2, 0.46, sx * 1.75, Y1 + 1.1, FR + 0.06, concL);
  B(0.3, 0.42, 0.16, sx * 1.75, Y1 + 1.5, FR + 0.3, glow);
}
B(3.6, 0.3, 0.72, 0, Y1 + 2.15, FR + 0.12, metalD);
for (let i=0;i<5;i++) {
  const h = 0.36-i*0.065;
  B(3.1,h,0.39,0,h/2,FR+0.52+i*0.38,concL);
}
for (const s of [-1,1]) {
  B(0.35,0.46,2.22,s*1.73,0.23,FR+1.29,metal);
  B(0.11,0.04,1.82,s*1.73,0.48,FR+1.28,glow);
  lantern(s*1.73,0.46,FR+2.17,0.55);
}

// ---------- терраса 1 ----------
octRailing(4.62, DECK1 + 0.05, [0]);
for (let k = 1; k < 8; k += 2) {
  const a = FA(k);
  lantern(Math.sin(a) * 4.3 * AP, DECK1 + 0.05, Math.cos(a) * 4.3 * AP);
}
for (const [cx, cz, s] of [[-3.2, 1.4, 0.55], [-3.2, 2.0, 0.55], [-3.3, 1.7, 0.5]]) {
  const c = B(s, s, s, cx, DECK1 + 0.05 + s / 2, cz, oliveD);
  B(s + 0.04, 0.06, s + 0.04, cx, DECK1 + 0.05 + s - 0.01, cz, metalD);
  c.rotation.y = 0.3;
}

// наружная лестница слева
for (let i = 0; i < 7; i++) B(1.3, 0.11, 0.42, -4.4, 0.45 + i * 0.3, 2.6 - i * 0.42, metal);
for (const dz of [-0.6, 0.6]) {
  const r = B(0.08, 2.5, 0.08, -4.4, 1.5, 1.5 + dz, railMat);
  r.rotation.x = 0.62;
}
B(1.4, 0.14, 0.9, -4.4, DECK1 + 0.02, -0.2, metal);

// ---------- ярус 2 ----------
const T2 = 1.8, Y2 = DECK1;
oct(3.5, 3.2, T2, Y2, concL);
// Опоясывающая галерея оперативного зала
for (let k=0;k<8;k++) {
  onFace(k,3.46,2.58,1.08,0.17,Y2+0.96,metalD);
  onFace(k,3.55,2.43,0.79,0.13,Y2+0.97,glassD);
  onFace(k,3.61,2.48,0.06,0.08,Y2+1.27,sky);
  for (const x of [-0.43,0.43]) {
    const post=onFace(k,3.64,0.075,0.87,0.09,Y2+0.96,metal);
    post.translateX(x);
  }
  if(k%2) {
    onFace(k,4.61,1.38,2.2,0.47,1.42,metal);
    onFace(k,4.88,1.02,1.84,0.18,1.43,oliveD);
    for(let i=0;i<4;i++) onFace(k,5.0,0.74,0.095,0.1,1.05+i*0.24,concL);
    onFace(k,4.96,0.87,0.11,0.18,2.12,glow);
  }
}
glowRing(3.26, Y2 + T2 - 0.24, glow, 0.12);
oct(3.72, 3.72, 0.29, Y2 + T2 - 0.05, oliveD);
const DECK2 = Y2 + T2 + 0.24;
oct(3.66, 3.66, 0.15, DECK2 - 0.1, metal);
octRailing(3.56, DECK2 + 0.05);
for (let k = 0; k < 8; k += 2) {
  const a = FA(k);
  lantern(Math.sin(a) * 3.3 * AP, DECK2 + 0.05, Math.cos(a) * 3.3 * AP, 0.75);
}

// ---------- ярус 3 ----------
const T3 = 1.55, Y3 = DECK2;
oct(2.6, 2.4, T3, Y3, olive);
for (let k = 0; k < 8; k++) onFace(k, 2.58, 1.73, 0.67, 0.18, Y3 + 0.95, glassD);
for (let k = 1; k < 8; k += 2) onFace(k, 2.56, 0.8, T3 - 0.15, 0.16, Y3 + T3 / 2, concL);
glowRing(2.44, Y3 + T3 - 0.22, glow, 0.11);
oct(2.95, 2.95, 0.31, Y3 + T3 - 0.05, oliveD);
const ROOF = Y3 + T3 + 0.26;
oct(2.88, 2.88, 0.15, ROOF - 0.1, metalD);          // верх плиты на ROOF + 0.05

// ---------- крыша ----------
const RT = ROOF + 0.05;                              // реальный уровень пола крыши
const PADZ = 0.85;
C(1.55, 0.07, 0, RT + 0.065, PADZ, metalD, 24);      // площадка выше плиты
const padRing = shadowed(new THREE.Mesh(new THREE.TorusGeometry(1.26, 0.07, 6, 28), glow));
padRing.rotation.x = Math.PI / 2;
padRing.position.set(0, RT + 0.12, PADZ);
hq.add(padRing);
for (const s of [-1,1]) B(0.19,0.04,1.43,s*0.43,RT+0.14,PADZ,concL);
B(0.76,0.04,0.19,0,RT+0.14,PADZ,concL);
for(let k=0;k<8;k++) {
  const a=FA(k);
  B(0.28,0.06,0.1,1.44*Math.sin(a),RT+0.14,PADZ+1.44*Math.cos(a),sky).rotation.y=a;
}
octRailing(2.8, RT);
for (let k = 1; k < 8; k += 2) {
  const a = FA(k);
  lantern(Math.sin(a) * 2.6 * AP, RT, Math.cos(a) * 2.6 * AP, 0.6);
}

// спутниковая тарелка
const dishBase = new THREE.Group();
dishBase.position.set(-1.6, RT - 0.04, -1.3);
hq.add(dishBase);
B(1.1, 0.34, 1.1, 0, 0.17, 0, metalD, dishBase);
C(0.3, 0.52, 0, 0.55, 0, metal, 10, dishBase);
const dishYaw = new THREE.Group();
dishYaw.position.y = 0.82;
dishBase.add(dishYaw);
C(0.16, 0.3, 0, 0, 0, metalD, 10, dishYaw);
const dishTilt = new THREE.Group();
dishTilt.position.y = 0.3;
dishTilt.rotation.x = 0.72;
dishYaw.add(dishTilt);
const bowl = shadowed(new THREE.Mesh(
  new THREE.SphereGeometry(1.02, 20, 10, 0, Math.PI * 2, 0, 1.15),
  new THREE.MeshStandardMaterial({ color: 0xd4d2cb, roughness: 0.5, metalness: 0.3, side: THREE.DoubleSide })
));
bowl.rotation.x = Math.PI;
bowl.position.y = 1.01;
dishTilt.add(bowl);
C(0.045, 0.8, 0, 0.4, 0, metalD, 6, dishTilt);
const feed = new THREE.Mesh(new THREE.SphereGeometry(0.09, 8, 8), metalD);
feed.position.y = 0.82;
dishTilt.add(feed);
for (let i = 0; i < 3; i++) {
  const s = B(0.05, 0.05, 0.72, 0, 0.38, 0, metal, dishTilt);
  s.rotation.set(0.5, i * 2.1, 0);
}

// антенны с красными огнями
const beacons = [];
B(1.4, 0.34, 1.0, 0.65, RT + 0.13, -1.75, metalD);
for (const [mx, mz, mh, r] of [[0.25, -1.8, 2.5, 0.09], [0.85, -1.95, 1.9, 0.08], [1.1, -1.45, 1.4, 0.07]]) {
  C(r, mh, mx, RT + 0.3 + mh / 2, mz, metalD, 8);
  for (let i = 1; i <= 2; i++) C(r * 2, 0.08, mx, RT + 0.3 + mh * i / 3, mz, metal, 8);
  const b = new THREE.Mesh(new THREE.SphereGeometry(0.11, 8, 8), redLamp);
  b.position.set(mx, RT + 0.3 + mh + 0.1, mz);
  hq.add(b);
  beacons.push(b);
}

// малая восьмигранная надстройка сбоку от площадки
const hutGeo = new THREE.CylinderGeometry(0.52, 0.58, 0.9, 8);
hutGeo.rotateY(Math.PI / 8);
const hutMesh = shadowed(new THREE.Mesh(hutGeo, olive));
hutMesh.position.set(1.95, RT + 0.41, -0.45);
hq.add(hutMesh);
C(0.64, 0.15, 1.95, RT + 0.9, -0.45, metalD, 8);
C(0.42, 0.12, 1.95, RT + 1.01, -0.45, metal, 8);
B(0.18, 0.26, 0.12, 1.95, RT + 0.45, 0.13, glow);

// малая мачта на террасе 2
B(0.8, 0.3, 0.8, -3.0, DECK2 + 0.18, -1.2, metalD);
C(0.08, 2.0, -3.0, DECK2 + 1.3, -1.2, metalD, 8);
{
  const b = new THREE.Mesh(new THREE.SphereGeometry(0.1, 8, 8), redLamp);
  b.position.set(-3.0, DECK2 + 2.38, -1.2);
  hq.add(b);
  beacons.push(b);
}

import { batchStatic } from './batch-static.js';
batchStatic(hq, beacons);

// ---------- нажатие на штаб ----------
const raycaster = new THREE.Raycaster();
const pointer = new THREE.Vector2();
const label = document.getElementById('label');
let bounceT = -1;

export function tryPickHQ(clientX, clientY) {
  pointer.x = (clientX / innerWidth) * 2 - 1;
  pointer.y = -(clientY / innerHeight) * 2 + 1;
  raycaster.setFromCamera(pointer, camera);
  if (raycaster.intersectObject(hq, true).length) {
    label.textContent = 'КОМАНДНЫЙ ЦЕНТР';
    bounceT = 0;
    label.style.opacity = 1;
    setTimeout(() => { label.style.opacity = 0; }, 2200);
  }
}

updaters.push(t => {
  dishYaw.rotation.y = Math.sin(t * 0.4) * 0.9;
  for (let i = 0; i < beacons.length; i++) beacons[i].visible = Math.sin(t * 2.8 + i * 1.2) > 0.1;
  if (bounceT >= 0) {
    bounceT += 0.045;
    hq.position.y = Math.abs(Math.sin(bounceT * 7)) * 0.5 * Math.max(0, 1 - bounceT);
    if (bounceT >= 1) { bounceT = -1; hq.position.y = 0; }
  }
});
