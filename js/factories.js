// Танковый завод: машина собирается на глазах по циклу, потом выезжает наружу.
// Авиационный ангар живёт в js/hangar.js.
import { THREE, scene, M, shadowed, updaters } from './core.js';

const mFactory = new THREE.MeshStandardMaterial({ color: 0x5f665a, metalness: 0.5, roughness: 0.7 });
const mFactoryRoof = new THREE.MeshStandardMaterial({ color: 0x2f3338, metalness: 0.7, roughness: 0.5 });
const mBelt = new THREE.MeshStandardMaterial({ color: 0x26292d, roughness: 0.9 });
const mTankBody = new THREE.MeshStandardMaterial({ color: 0x57633f, roughness: 0.8 });
const mSpark = new THREE.MeshBasicMaterial({ color: 0xffd060 });
const mSteam = new THREE.MeshBasicMaterial({ color: 0xcfcfcf, transparent: true, opacity: 0.4 });

function ease(k) { return k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2; }

function buildHall(group, w, h, d, withChimneys) {
  const body = shadowed(new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mFactory));
  body.position.y = h / 2;
  group.add(body);

  // пилообразная крыша (шеды)
  const teeth = Math.round(w / 3);
  for (let i = 0; i < teeth; i++) {
    const shape = new THREE.Shape();
    shape.moveTo(0, 0); shape.lineTo(0, 1.3); shape.lineTo(w / teeth, 0); shape.lineTo(0, 0);
    const tooth = shadowed(new THREE.Mesh(
      new THREE.ExtrudeGeometry(shape, { depth: d + 0.4, bevelEnabled: false }),
      mFactoryRoof
    ));
    tooth.rotation.y = -Math.PI / 2;
    tooth.position.set(-w / 2 + (w / teeth) * i + w / teeth, h, d / 2 + 0.2);
    group.add(tooth);
  }

  const chimneys = [];
  if (withChimneys) {
    for (const x of [-w / 2 + 2, -w / 2 + 4]) {
      const c = shadowed(new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.65, 5, 10), M.concrete));
      c.position.set(x, h + 2.5, -d / 2 + 1.2);
      group.add(c);
      const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.5, 0.25, 10), M.darkSteel);
      cap.position.set(x, h + 5.1, -d / 2 + 1.2);
      group.add(cap);
      chimneys.push({ x, y: h + 5.2, z: -d / 2 + 1.2 });
    }
  }
  return chimneys;
}

function makeSparks(group, count) {
  const sparks = [];
  for (let i = 0; i < count; i++) {
    const s = new THREE.Mesh(new THREE.SphereGeometry(0.07, 6, 6), mSpark);
    s.visible = false;
    group.add(s);
    sparks.push({ mesh: s, life: 0, vx: 0, vy: 0, vz: 0 });
  }
  return sparks;
}
function burstSpark(sparks, x, y, z) {
  for (const sp of sparks) {
    if (sp.life > 0) continue;
    sp.life = 0.5 + Math.random() * 0.4;
    sp.mesh.position.set(x, y, z);
    sp.vx = (Math.random() - 0.5) * 3;
    sp.vy = 1.5 + Math.random() * 2.5;
    sp.vz = (Math.random() - 0.5) * 3;
    sp.mesh.visible = true;
    return;
  }
}
function stepSparks(sparks, dt) {
  for (const sp of sparks) {
    if (sp.life <= 0) { sp.mesh.visible = false; continue; }
    sp.life -= dt;
    sp.vy -= 6 * dt;
    sp.mesh.position.x += sp.vx * dt;
    sp.mesh.position.y += sp.vy * dt;
    sp.mesh.position.z += sp.vz * dt;
    if (sp.mesh.position.y < 0.2) sp.life = 0;
  }
}

function makeSmoke(group, chimneys) {
  const puffs = [];
  for (const c of chimneys) {
    for (let i = 0; i < 6; i++) {
      const p = new THREE.Mesh(new THREE.SphereGeometry(0.5, 8, 8), mSteam.clone());
      p.userData = { t: i / 6, c };
      group.add(p);
      puffs.push(p);
    }
  }
  return puffs;
}
function stepSmoke(puffs) {
  for (const p of puffs) {
    p.userData.t = (p.userData.t + 0.004) % 1;
    const k = p.userData.t, c = p.userData.c;
    p.position.set(c.x + Math.sin(k * 7 + p.id) * 0.3 + k * 1.2, c.y + k * 5, c.z + Math.cos(k * 6 + p.id) * 0.3);
    const s = 0.6 + k * 2.2;
    p.scale.set(s, s, s);
    p.material.opacity = 0.4 * (1 - k);
  }
}

// ==========================================================
// ТАНКОВЫЙ ЗАВОД
// ==========================================================
const tankPlant = new THREE.Group();
tankPlant.position.set(-22, 0, -4);
tankPlant.rotation.y = Math.PI / 2;
scene.add(tankPlant);

const tankChimneys = buildHall(tankPlant, 15, 5.4, 9, true);
const tankSmoke = makeSmoke(tankPlant, tankChimneys);

const tankSign = new THREE.Mesh(
  new THREE.BoxGeometry(4.6, 0.7, 0.2),
  new THREE.MeshStandardMaterial({ color: 0xc9a24a, emissive: 0x6a5420, emissiveIntensity: 0.6 })
);
tankSign.position.set(0, 4.6, 4.6);
tankPlant.add(tankSign);

const tankGate = new THREE.Mesh(new THREE.BoxGeometry(5.2, 3.8, 0.3), new THREE.MeshBasicMaterial({ color: 0x07080a }));
tankGate.position.set(0, 1.9, 4.55);
tankPlant.add(tankGate);
const tankGateFrame = shadowed(new THREE.Mesh(new THREE.BoxGeometry(5.8, 4.3, 0.2), M.yellow));
tankGateFrame.position.set(0, 2.15, 4.48);
tankPlant.add(tankGateFrame);

const beltLen = 14;
const belt1 = shadowed(new THREE.Mesh(new THREE.BoxGeometry(5.0, 0.2, beltLen), mBelt));
belt1.position.set(0, 0.15, 4.5 + beltLen / 2);
tankPlant.add(belt1);
for (let z = 4.5; z < 4.5 + beltLen; z += 1.4) {
  const strip = new THREE.Mesh(new THREE.BoxGeometry(5.0, 0.04, 0.12), M.darkSteel);
  strip.position.set(0, 0.27, z);
  tankPlant.add(strip);
}
for (const x of [-2.6, 2.6]) {
  const edge = shadowed(new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.4, beltLen), M.yellow));
  edge.position.set(x, 0.3, 4.5 + beltLen / 2);
  tankPlant.add(edge);
}

for (const x of [-3.2, 3.2]) {
  const leg = shadowed(new THREE.Mesh(new THREE.BoxGeometry(0.4, 6.4, 0.4), M.orange));
  leg.position.set(x, 3.2, 8);
  tankPlant.add(leg);
}
const tankBridge = shadowed(new THREE.Mesh(new THREE.BoxGeometry(7.0, 0.5, 0.5), M.orange));
tankBridge.position.set(0, 6.4, 8);
tankPlant.add(tankBridge);

const tankHook = new THREE.Group();
tankHook.position.set(0, 6.2, 8);
tankPlant.add(tankHook);
const hookCable = shadowed(new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 1, 6), M.darkSteel));
hookCable.position.y = -0.5;
tankHook.add(hookCable);
const hookBlock = shadowed(new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.4, 0.7), M.yellow));
hookBlock.position.y = -1.0;
tankHook.add(hookBlock);

const tank = new THREE.Group();
tankPlant.add(tank);

const tankParts = [];
function addPart(parent, mesh, from, to) {
  mesh.userData.to = to.clone();
  mesh.userData.from = from.clone();
  mesh.position.copy(from);
  parent.add(mesh);
  tankParts.push(mesh);
}
function partMesh(geo, mat) { return shadowed(new THREE.Mesh(geo, mat)); }

addPart(tank, partMesh(new THREE.BoxGeometry(0.7, 0.8, 4.6), mBelt), new THREE.Vector3(-3.5, 1.0, 0), new THREE.Vector3(-1.4, 0.65, 0));
addPart(tank, partMesh(new THREE.BoxGeometry(0.7, 0.8, 4.6), mBelt), new THREE.Vector3(3.5, 1.0, 0), new THREE.Vector3(1.4, 0.65, 0));
addPart(tank, partMesh(new THREE.BoxGeometry(2.8, 0.9, 4.2), mTankBody), new THREE.Vector3(0, 4.5, 0), new THREE.Vector3(0, 1.2, 0));
addPart(tank, partMesh(new THREE.CylinderGeometry(0.95, 1.15, 0.7, 12), mTankBody), new THREE.Vector3(0, 5.5, 0), new THREE.Vector3(0, 1.95, -0.2));
const barrel = partMesh(new THREE.CylinderGeometry(0.11, 0.13, 3.0, 8), M.darkSteel);
barrel.rotation.x = Math.PI / 2;
addPart(tank, barrel, new THREE.Vector3(0, 6.0, 4), new THREE.Vector3(0, 2.0, 1.6));

const tankSparks = makeSparks(tankPlant, 18);

let tankPhase = 0;
const ASSEMBLE = 7;
const DRIVE_OUT = 5;

let lastT = 0;
updaters.push(t => {
  const dt = Math.min(0.05, t - lastT || 0.016);
  lastT = t;

  stepSmoke(tankSmoke);
  stepSparks(tankSparks, dt);

  tankPhase += dt;
  const tankTotal = ASSEMBLE + DRIVE_OUT;
  if (tankPhase > tankTotal) tankPhase = 0;

  if (tankPhase < ASSEMBLE) {
    const k = tankPhase / ASSEMBLE;
    tank.position.set(0, 0, 0.5);
    tank.rotation.y = 0;
    tankParts.forEach((m, i) => {
      const start = i * 0.17, end = start + 0.3;
      const p = ease(Math.max(0, Math.min(1, (k - start) / (end - start))));
      m.visible = k >= start;
      m.position.lerpVectors(m.userData.from, m.userData.to, p);
      if (p > 0.92 && p < 1 && Math.random() < 0.35) {
        burstSpark(tankSparks, m.userData.to.x, m.userData.to.y, m.userData.to.z + 0.5);
      }
    });
    tankHook.position.x = Math.sin(t * 0.8) * 2.2;
    hookBlock.position.y = -1.0 - Math.abs(Math.sin(t * 1.3)) * 0.8;
  } else {
    const k = (tankPhase - ASSEMBLE) / DRIVE_OUT;
    tankParts.forEach(m => { m.visible = true; m.position.copy(m.userData.to); });
    tank.position.set(0, 0, 0.5 + ease(k) * 16);
    tank.rotation.y = 0;
    tankHook.position.x = 0;
  }
});
