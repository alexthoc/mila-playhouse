// The drive to school or the mall and back: when she goes out of the front door to one of them, and when
// she goes home (the playground gate, the car parked at the mall), a short scene plays first: the family's grey SUV (a low-poly Omoda C9: coupe-style sloping roof, a big
// dark grille and light bars across the front and back) drives along a sunny road for 5 seconds.
// The scene is built once, far below the house (out of the camera's reach), and the camera visits
// it while the car drives. Then the front door goes on to the room as usual.
import * as THREE from 'three';
import { mat, mesh, rbox, canvasTex, heartPath } from '../core/helpers.js';
import { camera, controls, world } from '../core/engine.js';
import { tween } from '../core/tween.js';
import { sfx, tone, noise } from '../core/sound.js';
import { box, dot, poly } from '../mall/paper.js';

const FAR = new THREE.Vector3(0, -500, 0); // where the scene lives, out of sight of every room
const DRIVE_SECONDS = 5;
const LANE_Z = 0.9;

// ---------------------------------------------------------------------------
// The SUV, built along +x (the way it drives)
// ---------------------------------------------------------------------------
export function buildSUV() {
  const car = new THREE.Group();
  const paint = mat('#9aa1a8', { metalness: 0.35, roughness: 0.35 });
  const dark = mat('#2b2f36', { roughness: 0.4 });
  const glass = mat('#3c4a5c', { metalness: 0.2, roughness: 0.15 });
  const light = new THREE.MeshBasicMaterial({ color: '#f4fbff' });
  const red = new THREE.MeshBasicMaterial({ color: '#ff3b3b' });

  // lower body: long, tall SUV box with rounded edges
  const body = rbox(2.9, 0.62, 1.32, 0.16, paint);
  body.position.y = 0.62;
  // the cabin: a coupe slope at the back (a wedge), glass all round
  const cabinShape = new THREE.Shape();
  cabinShape.moveTo(-1.32, 0);
  cabinShape.lineTo(-0.95, 0.5);   // gently sloping tail
  cabinShape.lineTo(0.15, 0.56);   // roof
  cabinShape.lineTo(0.78, 0.04);   // raked windscreen
  cabinShape.lineTo(0.95, 0);
  cabinShape.closePath();
  const cabinGeo = new THREE.ExtrudeGeometry(cabinShape, { depth: 1.18, bevelEnabled: true, bevelSize: 0.04, bevelThickness: 0.04, bevelSegments: 2 });
  cabinGeo.translate(0, 0, -0.59);
  const cabin = mesh(cabinGeo, glass);
  cabin.position.y = 0.92;
  // the roof panel and pillars in paint, over the glass
  const roof = rbox(1.15, 0.06, 1.2, 0.03, paint);
  roof.position.set(-0.4, 1.49, 0);
  roof.rotation.z = 0.03;
  const roofRails = [-1, 1].map((s) => { const r = rbox(1.0, 0.04, 0.05, 0.02, dark); r.position.set(-0.4, 1.53, s * 0.5); return r; });
  const pillar = rbox(0.08, 0.5, 1.22, 0.02, paint);
  pillar.position.set(-0.3, 1.18, 0);
  car.add(body, cabin, roof, pillar, ...roofRails);

  // front: big dark grille with a diamond pattern, slim light bar across the top
  const grilleTex = canvasTex([64, 64], (g, w) => {
    g.fillStyle = '#1c1f24'; g.fillRect(0, 0, w, w);
    g.fillStyle = '#5d6672';
    for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) {
      const cx = x * 16 + (y % 2 ? 8 : 0), cy = y * 16 + 8;
      g.beginPath(); g.moveTo(cx, cy - 4); g.lineTo(cx + 4, cy); g.lineTo(cx, cy + 4); g.lineTo(cx - 4, cy); g.fill();
    }
  }, [4, 1]);
  const grille = new THREE.Mesh(new THREE.PlaneGeometry(0.98, 0.34), new THREE.MeshStandardMaterial({ map: grilleTex, roughness: 0.5 }));
  grille.rotation.y = Math.PI / 2;
  grille.position.set(1.46, 0.55, 0);
  const frontBar = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.04, 1.16), light);
  frontBar.position.set(1.455, 0.82, 0);
  const heads = [-1, 1].map((s) => { const h = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.07, 0.22), light); h.position.set(1.44, 0.78, s * 0.5); return h; });
  // back: a light bar right across the tailgate
  const backBar = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.05, 1.2), red);
  backBar.position.set(-1.455, 0.84, 0);
  car.add(grille, frontBar, backBar, ...heads);
  // a black strip along the bottom and over the wheels
  const skirt = rbox(2.94, 0.16, 1.36, 0.06, dark);
  skirt.position.y = 0.36;
  car.add(skirt);
  // door handles and mirrors
  [-1, 1].forEach((s) => {
    const mirror = rbox(0.12, 0.08, 0.12, 0.03, paint);
    mirror.position.set(0.62, 1.0, s * 0.72);
    car.add(mirror);
    [0.25, -0.5].forEach((x) => { const hnd = rbox(0.16, 0.025, 0.02, 0.01, dark); hnd.position.set(x, 0.82, s * 0.665); car.add(hnd); });
  });

  // wheels: dark tyres with silver rims
  const tyreGeo = new THREE.CylinderGeometry(0.34, 0.34, 0.26, 20);
  tyreGeo.rotateX(Math.PI / 2);
  const rimGeo = new THREE.CylinderGeometry(0.2, 0.2, 0.27, 10);
  rimGeo.rotateX(Math.PI / 2);
  const tyre = mat('#1b1c20', { roughness: 0.8 });
  const rim = mat('#c9ced6', { metalness: 0.5, roughness: 0.3 });
  const wheels = [];
  [[0.95, 1], [0.95, -1], [-0.95, 1], [-0.95, -1]].forEach(([x, s]) => {
    const w = new THREE.Group();
    const t = mesh(tyreGeo, tyre);
    const r = mesh(rimGeo, rim);
    const spoke = rbox(0.34, 0.06, 0.28, 0.02, rim);
    w.add(t, r, spoke);
    w.position.set(x, 0.34, s * 0.6);
    car.add(w);
    wheels.push(w);
  });
  return { car, wheels };
}

// ---------------------------------------------------------------------------
// The scene: a road through green fields, trees and houses, sky behind
// ---------------------------------------------------------------------------
let scene = null;
let suv = null;
function build() {
  scene = new THREE.Group();
  scene.position.copy(FAR);
  const grass = mesh(new THREE.PlaneGeometry(80, 40), mat('#8fdc7a', { roughness: 0.95 }));
  grass.rotation.x = -Math.PI / 2;
  grass.receiveShadow = true;
  const roadTex = canvasTex([256, 64], (g, w, h) => {
    g.fillStyle = '#6d7178'; g.fillRect(0, 0, w, h);
    g.fillStyle = '#ffffff';
    for (let x = 8; x < w; x += 64) g.fillRect(x, h / 2 - 2, 36, 4); // dashed middle line
    g.fillStyle = '#e8e8e8'; g.fillRect(0, 2, w, 3); g.fillRect(0, h - 5, w, 3);
  }, [12, 1]);
  const road = new THREE.Mesh(new THREE.PlaneGeometry(80, 3.6), new THREE.MeshStandardMaterial({ map: roadTex, roughness: 0.9 }));
  road.rotation.x = -Math.PI / 2;
  road.position.y = 0.01;
  const pavement = mesh(new THREE.PlaneGeometry(80, 1), mat('#e9dcc6'));
  pavement.rotation.x = -Math.PI / 2;
  pavement.position.set(0, 0.012, -2.3);
  scene.add(grass, road, pavement);

  // sky backdrop, with a soft hill line
  const skyTex = canvasTex([256, 128], (g, w, h) => {
    const grd = g.createLinearGradient(0, 0, 0, h);
    grd.addColorStop(0, '#7cc6ff'); grd.addColorStop(1, '#dff3ff');
    g.fillStyle = grd; g.fillRect(0, 0, w, h);
    g.fillStyle = 'rgba(255,255,255,0.95)';
    [[30, 30, 12], [44, 26, 15], [58, 31, 10], [150, 44, 10], [164, 40, 14], [178, 45, 9], [222, 22, 9], [234, 20, 11]]
      .forEach(([x, y, r]) => { g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill(); });
    g.fillStyle = '#9fdc8a';
    g.beginPath(); g.moveTo(0, h);
    for (let x = 0; x <= w; x += 8) g.lineTo(x, h - 18 - Math.sin(x / 30) * 8 - Math.sin(x / 11) * 3);
    g.lineTo(w, h); g.fill();
  });
  const sky = new THREE.Mesh(new THREE.PlaneGeometry(90, 30), new THREE.MeshBasicMaterial({ map: skyTex, toneMapped: false }));
  sky.position.set(0, 13, -16);
  scene.add(sky);

  // trees and little houses along the far side, a few trees on the near side
  const trunk = mat('#8a5a3b');
  const leaves = [mat('#5fbf74'), mat('#4caf64'), mat('#7ccf70')];
  const treeTop = new THREE.SphereGeometry(0.9, 10, 8);
  const trunkGeo = new THREE.CylinderGeometry(0.14, 0.18, 1.2, 8);
  const tree = (x, z, s = 1) => {
    const t = new THREE.Group();
    const tr = mesh(trunkGeo, trunk); tr.position.y = 0.6;
    const top = mesh(treeTop, leaves[Math.abs(Math.round(x)) % 3]); top.position.y = 1.7; top.scale.set(1, 1.1, 1);
    t.add(tr, top);
    t.position.set(x, 0, z);
    t.scale.setScalar(s);
    scene.add(t);
  };
  const wallCols = ['#ffe1c9', '#ffd1e4', '#d7efff', '#fff3a8', '#d9f2d0'];
  const roofCols = ['#d9584f', '#9b7bff', '#4c8fd6', '#ff8c42', '#5fbf74'];
  const house = (x, z, i) => {
    const h = new THREE.Group();
    const walls = rbox(2.2, 1.6, 1.8, 0.06, wallCols[i % 5]); walls.position.y = 0.8;
    const roofShape = new THREE.Shape(); roofShape.moveTo(-1.3, 0); roofShape.lineTo(0, 0.95); roofShape.lineTo(1.3, 0); roofShape.closePath();
    const roofGeo = new THREE.ExtrudeGeometry(roofShape, { depth: 2.0, bevelEnabled: false }); roofGeo.translate(0, 0, -1.0);
    const roof = mesh(roofGeo, roofCols[i % 5]); roof.position.y = 1.6;
    const door = rbox(0.4, 0.75, 0.05, 0.02, '#8a5a3b'); door.position.set(0, 0.38, 0.91);
    const win = new THREE.MeshBasicMaterial({ color: '#bfe6ff' });
    [-0.65, 0.65].forEach((wx) => { const w = new THREE.Mesh(new THREE.PlaneGeometry(0.4, 0.4), win); w.position.set(wx, 1.0, 0.91); h.add(w); });
    h.add(walls, roof, door);
    h.position.set(x, 0, z);
    scene.add(h);
  };
  for (let i = 0; i < 6; i++) house(-15 + i * 6.5, -5.2, i);
  for (let i = 0; i < 12; i++) tree(-18 + i * 3.3 + (i % 2) * 0.6, -3.4 - (i % 3) * 0.4, 0.8 + (i % 3) * 0.15);

  suv = buildSUV();
  suv.car.position.set(-12, 0, LANE_Z);
  scene.add(suv.car);
  world.add(scene);
}

// engine hum and a happy "beep beep"
function engine(ctx, out, t) {
  tone(ctx, out, t, { freq: 55, to: 80, type: 'sawtooth', gain: 0.05, attack: 0.4, hold: DRIVE_SECONDS - 1, decay: 0.6, filter: { type: 'lowpass', freq: 300 } });
  noise(ctx, out, t, { gain: 0.03, attack: 0.5, decay: DRIVE_SECONDS - 0.5, filter: { type: 'lowpass', freq: 400 } });
}
function beep(ctx, out, t) {
  tone(ctx, out, t, { freq: 440, type: 'square', gain: 0.05, decay: 0.12, filter: { type: 'lowpass', freq: 1800 } });
  tone(ctx, out, t + 0.2, { freq: 440, type: 'square', gain: 0.05, decay: 0.12, filter: { type: 'lowpass', freq: 1800 } });
}

let driving = false;
/**
 * Play the drive (about 5 seconds): on the way out the car drives left to right, going home it drives
 * back the other way. The caller fades away afterwards (goToRoom does).
 */
export async function drive({ home = false } = {}) {
  if (!scene) build();
  driving = true;
  const fade = document.getElementById('fade');
  // fade to the road
  fade.classList.add('on');
  await tween(0.35, (k) => { fade.style.opacity = k; });
  const wasEnabled = controls.enabled;
  controls.enabled = false;
  const dir = home ? -1 : 1;
  suv.car.position.set(-12 * dir, 0, LANE_Z * dir);
  suv.car.rotation.y = home ? Math.PI : 0;
  const look = (x) => {
    const target = FAR.clone().add(new THREE.Vector3(x * 0.8, 1.2, -0.6));
    camera.position.copy(target).add(new THREE.Vector3(1.2, 3.6, 13));
    camera.lookAt(target);
    controls.target.copy(target);
  };
  look(-12 * dir);
  await tween(0.45, (k) => { fade.style.opacity = 1 - k; });
  fade.classList.remove('on');
  sfx(engine);
  // drive across, wheels turning and a little bounce, the camera following along
  await tween(DRIVE_SECONDS, (k) => {
    const x = (-12 + k * 24) * dir;
    suv.car.position.x = x;
    suv.car.position.y = Math.abs(Math.sin(k * 40)) * 0.02;
    suv.wheels.forEach((w) => { w.rotation.z = -(k * 24) / 0.34; });
    look(x);
  }, (t) => t);
  sfx(beep);
  controls.enabled = wasEnabled;
  driving = false;
}

// ---- where the car is parked (the mall, the street at school)
/** Its door shutting. */
export function carDoor(ctx, out, t) {
  noise(ctx, out, t, { gain: 0.3, decay: 0.09, filter: { type: 'lowpass', freq: 420 } });
  noise(ctx, out, t, { gain: 0.1, decay: 0.03, filter: { type: 'bandpass', freq: 1800, q: 2 } });
}
/** The picture for its bubble. */
export function drawCarHome(g) {
  // the car with a little house over it: home
  box(g, '#9aa1a8', -64, 6, 128, 34, 12); poly(g, '#3c4a5c', -34, 8, -14, -20, 34, -20, 52, 8);
  dot(g, '#1b1c20', -36, 42, 16); dot(g, '#1b1c20', 36, 42, 16); dot(g, '#c9ced6', -36, 42, 8); dot(g, '#c9ced6', 36, 42, 8);
  box(g, '#ffe1c9', -20, -52, 40, 28); poly(g, '#ff7a9a', -28, -50, 0, -78, 28, -50);
  g.fillStyle = '#ff74a6'; heartPath(g, 0, -48, 18);
}

// hook for automated tests
window.__milasCarTrip = { get driving() { return driving; }, get scene() { return scene; }, play: (home) => drive({ home }) };
