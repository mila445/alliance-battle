// Штаб альянса «АЛЬЯНС»: современный военный командный объект.
// Бетон, графит, олива, чёрный металл и умеренное золото. Без неона и фантастики.
// Знамёна, надписи и экран рисуются кодом на canvas — ничего не качается.
import { THREE, scene, shadowed, updaters } from './core.js';
import { loadGLB } from './models.js';

const CX = 4, CZ = -33;

// ---------- материалы ----------
const conc = new THREE.MeshStandardMaterial({ color: 0xb4b2a8, roughness: 0.95 });
const concD = new THREE.MeshStandardMaterial({ color: 0x8e8c83, roughness: 0.95 });
const graph = new THREE.MeshStandardMaterial({ color: 0x474c52, roughness: 0.7, metalness: 0.35 });
const graphL = new THREE.MeshStandardMaterial({ color: 0x5e656d, roughness: 0.65, metalness: 0.4 });
const olive = new THREE.MeshStandardMaterial({ color: 0x66734d, roughness: 0.8, metalness: 0.2 });
const oliveD = new THREE.MeshStandardMaterial({ color: 0x505b3c, roughness: 0.85, metalness: 0.2 });
const gold = new THREE.MeshStandardMaterial({ color: 0xc9a24a, roughness: 0.35, metalness: 0.85 });
const blackM = new THREE.MeshStandardMaterial({ color: 0x2c3033, roughness: 0.7, metalness: 0.4 });
const steel = new THREE.MeshStandardMaterial({ color: 0x8d9398, roughness: 0.45, metalness: 0.6 });
const warmLamp = new THREE.MeshBasicMaterial({ color: 0xffc864 });
const redLamp = new THREE.MeshBasicMaterial({ color: 0xff3b20 });
const bush = new THREE.MeshStandardMaterial({ color: 0x5a7742, roughness: 1 });

// ---------- текстуры, нарисованные кодом ----------
function makeTexture(w, h, draw) {
  const cv = document.createElement('canvas');
  cv.width = w; cv.height = h;
  draw(cv.getContext('2d'), w, h);
  const tex = new THREE.CanvasTexture(cv);
  tex.anisotropy = 4;
  return tex;
}

function drawCrest(ctx, cx, cy, s) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(s, s);
  ctx.strokeStyle = '#d4ad55';
  ctx.fillStyle = '#d4ad55';

  ctx.beginPath();
  ctx.moveTo(-50, -58);
  ctx.lineTo(50, -58);
  ctx.lineTo(50, 8);
  ctx.quadraticCurveTo(0, 72, -50, 8);
  ctx.closePath();
  ctx.lineWidth = 9;
  ctx.stroke();

  for (const [fx, fy, k] of [[-27, 10, 0.82], [0, 0, 1.0], [27, 10, 0.82]]) {
    ctx.beginPath();
    ctx.arc(fx, fy - 22 * k, 11 * k, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(fx - 17 * k, fy + 26 * k);
    ctx.quadraticCurveTo(fx - 17 * k, fy - 7 * k, fx, fy - 7 * k);
    ctx.quadraticCurveTo(fx + 17 * k, fy - 7 * k, fx + 17 * k, fy + 26 * k);
    ctx.closePath();
    ctx.fill();
  }

  for (const dir of [-1, 1]) {
    for (let i = 0; i < 8; i++) {
      const th = 0.55 + i * 0.27;
      ctx.save();
      ctx.translate(dir * 84 * Math.sin(th), 6 + 84 * Math.cos(th));
      ctx.rotate(-dir * th);
      ctx.beginPath();
      ctx.ellipse(0, 0, 13, 5.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }
  ctx.restore();
}

const bannerTex = makeTexture(448, 360, (ctx, w, h) => {
  ctx.fillStyle = '#272b31';
  ctx.fillRect(0, 0, w, h);
  ctx.strokeStyle = '#d4ad55';
  ctx.lineWidth = 9;
  ctx.strokeRect(22, 14, w - 44, h - 28);
  ctx.lineWidth = 3;
  ctx.strokeRect(40, 32, w - 80, h - 64);
  drawCrest(ctx, w / 2, h * 0.47, 1.25);
});

const flagTex = makeTexture(512, 320, (ctx, w, h) => {
  ctx.fillStyle = '#272b31';
  ctx.fillRect(0, 0, w, h);
  ctx.strokeStyle = '#d4ad55';
  ctx.lineWidth = 6;
  ctx.strokeRect(14, 12, w - 28, h - 24);
  drawCrest(ctx, w / 2, h * 0.46, 1.1);
});

const signTex = makeTexture(640, 150, (ctx, w, h) => {
  ctx.fillStyle = '#23272c';
  ctx.fillRect(0, 0, w, h);
  ctx.strokeStyle = '#d4ad55';
  ctx.lineWidth = 7;
  ctx.strokeRect(10, 10, w - 20, h - 20);
  ctx.fillStyle = '#eccb77';
  ctx.font = '700 78px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('АЛЬЯНС', w / 2, h / 2 + 4);
});

const screenTex = makeTexture(640, 360, (ctx, w, h) => {
  ctx.fillStyle = '#10283a';
  ctx.fillRect(0, 0, w, h);
  ctx.strokeStyle = '#235a78';
  ctx.lineWidth = 1;
  for (let x = 0; x < w; x += 32) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, h); ctx.stroke(); }
  for (let y = 0; y < h; y += 32) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke(); }
  ctx.fillStyle = '#4e9cc2';
  for (const [bx, by, br, bh] of [[130, 160, 72, 44], [255, 125, 52, 34], [340, 215, 78, 38], [470, 160, 58, 48], [545, 245, 42, 26]]) {
    ctx.beginPath();
    ctx.ellipse(bx, by, br, bh, 0.2, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = '#b9e4f5';
  ctx.font = '600 22px sans-serif';
  ctx.fillText('СТАТУС: АКТИВЕН', 24, 40);
  ctx.fillText('РЕГИОНЫ: 2', 24, 70);
  ctx.fillStyle = '#39789a';
  for (let i = 0; i < 4; i++) ctx.fillRect(24, 290 + i * 16, 70 + i * 44, 7);
  ctx.strokeStyle = '#d4ad55';
  ctx.lineWidth = 8;
  ctx.strokeRect(4, 4, w - 8, h - 8);
});

const bannerMat = new THREE.MeshStandardMaterial({ map: bannerTex, roughness: 0.9, side: THREE.DoubleSide });
const flagMat = new THREE.MeshStandardMaterial({ map: flagTex, roughness: 0.9, side: THREE.DoubleSide });
const signMat = new THREE.MeshStandardMaterial({ map: signTex, roughness: 0.6, metalness: 0.2 });
const screenMat = new THREE.MeshStandardMaterial({ map: screenTex, emissiveMap: screenTex, emissive: 0xffffff, emissiveIntensity: 0.55, roughness: 0.3 });

// ---------- сборка ----------
export const fort = new THREE.Group();
fort.position.set(CX, 0, CZ);
scene.add(fort);

const B = (w, h, d, x, y, z, m, p = fort) => {
  const o = shadowed(new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m));
  o.position.set(x, y, z); p.add(o); return o;
};
const C = (r, h, x, y, z, m, s = 12, p = fort) => {
  const o = shadowed(new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, s), m));
  o.position.set(x, y, z); p.add(o); return o;
};
function slab(rx, rz, h, y, m) {
  const g = new THREE.CylinderGeometry(1, 1, h, 8);
  g.rotateY(Math.PI / 8);
  const k = 1 / Math.cos(Math.PI / 8);
  g.scale(rx * k, 1, rz * k);
  g.translate(0, h / 2, 0);
  const o = shadowed(new THREE.Mesh(g, m));
  o.position.y = y;
  fort.add(o);
  return o;
}
function railing(x1, z1, x2, z2, y) {
  const len = Math.hypot(x2 - x1, z2 - z1);
  const n = Math.max(2, Math.round(len / 1.3));
  for (let i = 0; i <= n; i++) {
    const x = x1 + (x2 - x1) * i / n, z = z1 + (z2 - z1) * i / n;
    B(0.09, 0.62, 0.09, x, y + 0.31, z, gold);
  }
  for (const hy of [0.32, 0.6]) {
    const bar = B(0.07, 0.07, len, (x1 + x2) / 2, y + hy, (z1 + z2) / 2, gold);
    bar.rotation.y = Math.atan2(x2 - x1, z2 - z1);
  }
}
function louver(w, h, x, y, z, rotY = 0) {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  g.rotation.y = rotY;
  B(w, h, 0.12, 0, 0, 0, blackM, g);
  const n = Math.max(2, Math.round(h / 0.16));
  for (let i = 0; i < n; i++) B(w - 0.14, 0.06, 0.08, 0, -h / 2 + 0.1 + i * 0.16, 0.07, graphL, g);
  fort.add(g);
}
// модель из набора; tint — перекрасить под военный цвет
function fitGLB(name, size, x, y, z, rotDeg = 0, parent = fort, tint = null) {
  // Avoid two texture-heavy crate downloads in the new base.
  if(name.includes('prop-crate')&&new URLSearchParams(location.search).get('base')==='2'){
    const part=new THREE.Group();part.position.set(x,y,z);part.scale.setScalar(size);
    part.rotation.y=THREE.MathUtils.degToRad(rotDeg);parent.add(part);
    B(.98,.73,.82,0,.37,0,new THREE.MeshStandardMaterial({color:tint}),part);
    for(const offset of [-.32,.32])B(.08,.77,.85,offset,.39,0,graphL,part);
    return;
  }
  loadGLB(name).then(m => {
    if (tint !== null) {
      m.traverse(o => {
        if (o.isMesh) {
          o.material = o.material.clone();
          o.material.color = new THREE.Color(tint);
          if (o.material.map) o.material.map = null;
          o.material.metalness = 0.25;
          o.material.roughness = 0.8;
        }
      });
    }
    const g = new THREE.Group();
    g.add(m);
    const b = new THREE.Box3().setFromObject(m);
    const sz = b.getSize(new THREE.Vector3());
    const c = b.getCenter(new THREE.Vector3());
    m.position.set(-c.x, -b.min.y, -c.z);
    g.scale.setScalar(size / Math.max(sz.x, sz.y, sz.z));
    g.position.set(x, y, z);
    g.rotation.y = THREE.MathUtils.degToRad(rotDeg);
    parent.add(g);
  }).catch(() => {});
}

// ---------- основание и терраса ----------
slab(8.4, 7.2, 0.55, 0, concD);
slab(7.7, 6.5, 0.5, 0.55, conc);
const DECK = 1.05;
for (let i = 0; i < 10; i++) {
  const a = (i / 10) * Math.PI * 2 + 0.3;
  const bx = Math.cos(a) * 7.6, bz = Math.sin(a) * 6.4;
  if (Math.abs(bx) < 2.6 && bz > 4) continue;
  const b = B(0.7, 0.75, 0.5, bx, 0.38, bz, concD);
  b.rotation.y = -a;
}
railing(-7.3, -5.9, -7.3, 5.0, DECK);
railing(7.3, -5.9, 7.3, 5.0, DECK);
railing(-6.6, 6.0, -2.6, 6.0, DECK);
railing(2.6, 6.0, 6.6, 6.0, DECK);
railing(-7.3, -6.2, 7.3, -6.2, DECK);

for (let i = 0; i < 6; i++) {
  B(4.8 + i * 0.22, 0.2, 0.52, 0, DECK - 0.1 - i * 0.175, 6.3 + i * 0.5, conc);
}
for (const sx of [-1, 1]) {
  const cheek = B(0.45, 1.5, 3.4, sx * 2.75, 0.5, 7.5, concD);
  cheek.rotation.x = 0.33;
  B(0.5, 0.3, 0.5, sx * 2.75, 1.1, 6.1, conc);
  B(0.34, 0.5, 0.34, sx * 2.75, 1.4, 6.1, warmLamp);
}

// ---------- центральный корпус ----------
const BODY_H = 5.6;
B(6.6, BODY_H, 5.2, 0, DECK + BODY_H / 2, -0.8, conc);
B(6.85, 0.4, 5.45, 0, DECK + BODY_H + 0.05, -0.8, graph);
B(6.9, 0.22, 5.5, 0, DECK + 0.12, -0.8, graph);
for (const sx of [-1, 1]) B(0.32, BODY_H, 5.3, sx * 3.35, DECK + BODY_H / 2, -0.8, graphL);
louver(1.1, 1.0, -3.47, DECK + 3.9, -2.2, Math.PI / 2);
louver(1.1, 1.0, 3.47, DECK + 3.9, -2.2, Math.PI / 2);

// знамя с гербом: высоко над входом, ничего не перекрывает
const BANNER_Y = DECK + 4.3;
const banner = new THREE.Mesh(new THREE.PlaneGeometry(3.3, 2.65), bannerMat);
banner.position.set(0, BANNER_Y, 1.83);
fort.add(banner);
B(3.7, 0.18, 0.22, 0, BANNER_Y + 1.42, 1.84, gold);
for (const sx of [-1, 1]) C(0.08, 0.3, sx * 1.6, BANNER_Y - 1.45, 1.84, gold, 6);

// вход
B(2.6, 2.5, 0.25, 0, DECK + 1.25, 1.82, blackM);
B(2.0, 2.1, 0.12, 0, DECK + 1.1, 1.92, warmLamp);
B(0.16, 2.1, 0.16, 0, DECK + 1.1, 2.0, blackM);
B(4.6, 0.3, 1.7, 0, DECK + 2.6, 2.5, graph);
B(4.7, 0.14, 1.8, 0, DECK + 2.78, 2.5, graphL);
for (let i = -1; i <= 1; i++) B(0.9, 0.1, 0.35, i * 1.3, DECK + 2.4, 2.9, warmLamp);
for (const sx of [-1, 1]) B(0.4, 2.6, 0.4, sx * 2.1, DECK + 1.3, 2.6, conc);

const sign = new THREE.Mesh(new THREE.PlaneGeometry(4.2, 0.98), signMat);
sign.position.set(0, DECK + 2.62, 3.37);
fort.add(sign);

// ---------- левая башня ----------
B(2.9, 6.6, 2.9, -5.0, DECK + 3.3, 0.3, graph);
B(3.15, 0.45, 3.15, -5.0, DECK + 6.75, 0.3, graphL);
B(3.05, 0.3, 3.05, -5.0, DECK + 0.15, 0.3, graphL);
for (const dx of [-0.8, 0.8]) B(0.26, 4.6, 0.12, -5.0 + dx, DECK + 3.2, 1.78, warmLamp);
const smallBanner = new THREE.Mesh(new THREE.PlaneGeometry(1.45, 1.9), bannerMat);
smallBanner.position.set(-5.0, DECK + 4.9, 1.8);
fort.add(smallBanner);
louver(1.2, 1.1, -5.0, DECK + 1.5, 1.78);

// ---------- правая секция с экраном ----------
B(5.2, 3.2, 4.4, 5.0, DECK + 1.6, -0.2, olive);
B(5.45, 0.42, 4.65, 5.0, DECK + 3.36, -0.2, oliveD);
B(5.3, 0.25, 4.5, 5.0, DECK + 0.12, -0.2, graph);
for (const sx of [-1, 1]) B(0.28, 3.2, 4.5, 5.0 + sx * 2.6, DECK + 1.6, -0.2, graphL);
B(4.4, 0.28, 1.1, 5.0, DECK + 3.1, 2.4, graph);
for (let i = -1; i <= 1; i++) B(0.8, 0.1, 0.3, 5.0 + i * 1.4, DECK + 2.92, 2.6, warmLamp);
const screen = new THREE.Mesh(new THREE.PlaneGeometry(3.6, 2.0), screenMat);
screen.position.set(5.0, DECK + 1.75, 2.03);
fort.add(screen);
B(3.9, 0.18, 0.14, 5.0, DECK + 0.62, 2.02, gold);
louver(1.0, 1.4, 7.65, DECK + 1.6, -1.2, Math.PI / 2);
railing(2.5, 2.1, 7.5, 2.1, DECK + 3.57);
railing(7.5, 2.1, 7.5, -2.4, DECK + 3.57);

// ---------- верхняя башня связи ----------
const TOP = DECK + BODY_H + 0.25;
C(2.15, 1.5, 0, TOP + 0.75, -1.2, graph, 10);
C(2.32, 0.28, 0, TOP + 1.62, -1.2, graphL, 10);
C(2.38, 0.22, 0, TOP + 0.11, -1.2, graphL, 10);
for (let i = 0; i < 6; i++) {
  const a = i * Math.PI / 3 + 0.3;
  B(0.5, 0.5, 0.1, Math.cos(a) * 2.1, TOP + 0.8, -1.2 + Math.sin(a) * 2.1, warmLamp).rotation.y = -a;
}
const dishMount = new THREE.Group();
dishMount.position.set(0, TOP + 1.76, -1.2);
fort.add(dishMount);
fitGLB('kenney/k-space-satellitedish-detailed', 2.8, 0, 0, 0, 0, dishMount);

const beacons = [];
for (const [mx, mz, mh] of [[-1.5, -2.4, 3.4], [1.7, -2.6, 2.6], [2.3, 0.4, 2.0]]) {
  C(0.12, mh, mx, TOP + 1.6 + mh / 2, mz, blackM, 8);
  for (let i = 1; i <= 3; i++) C(0.2, 0.08, mx, TOP + 1.6 + mh * i / 4, mz, graphL, 8);
  const b = new THREE.Mesh(new THREE.SphereGeometry(0.15, 8, 8), redLamp);
  b.position.set(mx, TOP + 1.6 + mh + 0.1, mz);
  fort.add(b);
  beacons.push(b);
}

// ---------- флаг ----------
C(0.1, 8.5, 3.7, DECK + 4.25, -3.4, steel, 8);
C(0.2, 0.2, 3.7, DECK + 8.6, -3.4, gold, 8);
const flag = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 1.6), flagMat);
flag.position.set(5.05, DECK + 7.6, -3.4);
fort.add(flag);

// ---------- прожекторы ----------
for (const [px, pz] of [[-7.0, 4.2], [7.0, 4.0]]) {
  C(0.14, 3.4, px, DECK + 1.7, pz, blackM, 8);
  B(0.5, 0.5, 0.5, px, DECK + 3.5, pz, graph);
  for (const dx of [-0.32, 0.32]) {
    B(0.5, 0.45, 0.35, px + dx, DECK + 3.75, pz, graphL);
    B(0.42, 0.36, 0.1, px + dx, DECK + 3.75, pz + 0.2, warmLamp);
  }
}

// ---------- ящики, контейнеры и зелень ----------
const CRATE = 0x66734d, CRATE2 = 0x58643f;
for (const [bx, bz, s, r, col] of [
  [-6.2, 3.6, 1.0, 10, CRATE], [-6.3, 2.5, 0.85, -14, CRATE2],
  [6.0, -3.6, 1.0, 22, CRATE], [6.6, -2.5, 0.8, -8, CRATE2],
  [-2.0, 5.2, 0.8, 16, CRATE2], [2.2, 5.3, 0.9, -12, CRATE]
]) {
  fitGLB('kenney/q-scifi-ess-prop-crate', s, bx, DECK, bz, r, fort, col);
}
fitGLB('kenney/q-scifi-ess-prop-crate-large', 1.3, 6.4, DECK, 3.4, 18, fort, CRATE);
fitGLB('kenney/k-space-station-container-wide', 1.9, -6.4, DECK, -3.2, -10, fort, CRATE2);

for (const [gx, gz] of [[-2.9, 4.6], [3.1, 4.6]]) {
  B(1.5, 0.5, 1.0, gx, DECK + 0.25, gz, concD);
  B(1.55, 0.1, 1.05, gx, DECK + 0.5, gz, gold);
  for (let i = 0; i < 4; i++) {
    const s = new THREE.Mesh(new THREE.SphereGeometry(0.26, 8, 6), bush);
    s.position.set(gx - 0.5 + i * 0.33, DECK + 0.62, gz + (i % 2 ? 0.16 : -0.16));
    s.scale.y = 0.8;
    fort.add(s);
  }
}

// ---------- анимация ----------
updaters.push(t => {
  dishMount.rotation.y = Math.sin(t * 0.25) * 0.8;
  for (let i = 0; i < beacons.length; i++) beacons[i].visible = Math.sin(t * 2.6 + i * 1.3) > -0.1;
  flag.rotation.y = Math.sin(t * 1.6) * 0.18;
  flag.position.x = 5.05 + Math.sin(t * 1.6) * 0.12;
  screenMat.emissiveIntensity = 0.5 + Math.sin(t * 1.8) * 0.08;
});
