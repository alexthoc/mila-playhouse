// Mila's Room — prototype v0.3
// One bedroom, one girl, a magic closet with outfits and a dressing table with hairstyles.
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';

// ---------------------------------------------------------------------------
// Outfit catalogue
// ---------------------------------------------------------------------------
export const OUTFITS = {
  shirts: [
    { id: 'heart', name: 'Heart Tee', color: '#ff8fb8', color2: '#ffffff', pattern: 'heart' },
    { id: 'star', name: 'Sunny Star Top', color: '#ffd45c', color2: '#ff9f43', pattern: 'star' },
    { id: 'stripe', name: 'Mint Stripes', color: '#6fd6c0', color2: '#ffffff', pattern: 'stripes' },
  ],
  pants: [
    { id: 'jeans', name: 'Blue Jeans', color: '#4f78d1', style: 'long' },
    { id: 'leggings', name: 'Purple Leggings', color: '#a678e6', style: 'slim' },
    { id: 'shorts', name: 'Denim Shorts', color: '#73a9ec', style: 'shorts' },
  ],
  dresses: [
    { id: 'princess', name: 'Princess Gown', color: '#c3a2ff', color2: '#f4e9ff', style: 'gown' },
    { id: 'sunflower', name: 'Sunflower Dress', color: '#ffc928', color2: '#ffffff', style: 'dots' },
    { id: 'party', name: 'Party Dress', color: '#ff5f78', color2: '#ff9db0', style: 'tiered' },
  ],
  shoes: [
    { id: 'sneakers', name: 'Pink Sneakers', color: '#ff74a6', style: 'sneaker' },
    { id: 'ruby', name: 'Ruby Sparkle Shoes', color: '#e3264a', style: 'flat' },
    { id: 'boots', name: 'Rain Boots', color: '#ffd23f', style: 'boot' },
  ],
};

export const HAIR = {
  styles: [
    { id: 'pigtails', name: 'Pigtails' },
    { id: 'ponytail', name: 'Ponytail' },
    { id: 'short', name: 'Short' },
    { id: 'long', name: 'Long' },
  ],
  colors: [
    { id: 'blond', name: 'Blond', color: '#f2c463' },
    { id: 'brown', name: 'Brown', color: '#6b3a22' },
    { id: 'black', name: 'Black', color: '#2b2226' },
  ],
};

const SAVE_KEY = 'milas-room-outfit-v1';
const outfit = { shirt: 0, pants: 0, dress: -1, shoes: 0, hair: 0, hairColor: 1 };
try {
  const saved = JSON.parse(localStorage.getItem(SAVE_KEY) || 'null');
  if (saved && typeof saved === 'object') Object.assign(outfit, saved);
} catch (e) { /* storage unavailable */ }
function saveOutfit() {
  try { localStorage.setItem(SAVE_KEY, JSON.stringify(outfit)); } catch (e) { /* ignore */ }
}

// ---------------------------------------------------------------------------
// Renderer / scene / camera
// ---------------------------------------------------------------------------
const canvas = document.getElementById('scene');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;
renderer.outputColorSpace = THREE.SRGBColorSpace;

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 100);

const HOME_TARGET = new THREE.Vector3(-0.1, 0.9, -0.4);
const HOME_DIR = new THREE.Vector3(7.2, 6.0, 8.6).normalize();
let homeDistance = 12.2;

const controls = new OrbitControls(camera, canvas);
controls.enablePan = false;
controls.enableDamping = true;
controls.dampingFactor = 0.08;
controls.rotateSpeed = 0.6;
controls.minPolarAngle = 0.55;
controls.maxPolarAngle = 1.2;
const homeAzimuth = Math.atan2(HOME_DIR.x, HOME_DIR.z);
controls.minAzimuthAngle = homeAzimuth - 0.45;
controls.maxAzimuthAngle = homeAzimuth + 0.45;
controls.target.copy(HOME_TARGET);

// ---------------------------------------------------------------------------
// Helpers: materials, textures, shapes
// ---------------------------------------------------------------------------
const matCache = new Map();
function mat(color, opts = {}) {
  const key = color + JSON.stringify(opts);
  if (!matCache.has(key)) {
    matCache.set(key, new THREE.MeshStandardMaterial({ color, roughness: 0.78, metalness: 0, ...opts }));
  }
  return matCache.get(key);
}
function shade(m, cast = true, receive = true) {
  m.traverse((o) => { if (o.isMesh) { o.castShadow = cast; o.receiveShadow = receive; } });
  return m;
}
function rbox(w, h, d, r, material) {
  return shade(new THREE.Mesh(new RoundedBoxGeometry(w, h, d, 4, r), typeof material === 'string' ? mat(material) : material));
}
function mesh(geo, material) {
  return shade(new THREE.Mesh(geo, typeof material === 'string' ? mat(material) : material));
}
function canvasTex(size, draw, repeat) {
  const c = document.createElement('canvas');
  c.width = size[0]; c.height = size[1];
  const g = c.getContext('2d');
  draw(g, c.width, c.height);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  if (repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(repeat[0], repeat[1]); }
  return t;
}
function heartPath(g, x, y, s) {
  g.beginPath();
  g.moveTo(x, y + s * 0.3);
  g.bezierCurveTo(x, y, x - s * 0.5, y, x - s * 0.5, y + s * 0.3);
  g.bezierCurveTo(x - s * 0.5, y + s * 0.6, x, y + s * 0.8, x, y + s);
  g.bezierCurveTo(x, y + s * 0.8, x + s * 0.5, y + s * 0.6, x + s * 0.5, y + s * 0.3);
  g.bezierCurveTo(x + s * 0.5, y, x, y, x, y + s * 0.3);
  g.fill();
}
function starPath(g, x, y, r) {
  g.beginPath();
  for (let i = 0; i < 10; i++) {
    const a = -Math.PI / 2 + (i * Math.PI) / 5;
    const rr = i % 2 ? r * 0.45 : r;
    g.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr);
  }
  g.closePath();
  g.fill();
}

// ---------------------------------------------------------------------------
// Lights
// ---------------------------------------------------------------------------
scene.add(new THREE.HemisphereLight('#fff4ea', '#b9a4d6', 1.15));
const sun = new THREE.DirectionalLight('#fff1dc', 2.2);
sun.position.set(6, 9, 6);
sun.target.position.set(0, 0, -0.5);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
sun.shadow.camera.left = -5; sun.shadow.camera.right = 5;
sun.shadow.camera.top = 5; sun.shadow.camera.bottom = -5;
sun.shadow.camera.near = 1; sun.shadow.camera.far = 25;
sun.shadow.bias = -0.0004;
sun.shadow.normalBias = 0.02;
sun.shadow.radius = 4;
scene.add(sun, sun.target);
const fill = new THREE.DirectionalLight('#cfe3ff', 0.45);
fill.position.set(-4, 5, 7);
scene.add(fill);

// ---------------------------------------------------------------------------
// Room shell
// ---------------------------------------------------------------------------
const ROOM = 3; // half-size
const WALL_H = 3.1;
const room = new THREE.Group();
scene.add(room);

const floorTex = canvasTex([512, 512], (g, w, h) => {
  const planks = 6;
  const ph = h / planks;
  for (let i = 0; i < planks; i++) {
    const tone = 205 + ((i * 37) % 23) - 10;
    g.fillStyle = `rgb(${tone + 22},${tone - 28},${tone - 85})`;
    g.fillRect(0, i * ph, w, ph);
    for (let k = 0; k < 14; k++) {
      g.strokeStyle = `rgba(150,95,55,${0.06 + Math.random() * 0.06})`;
      g.lineWidth = 1 + Math.random() * 2;
      g.beginPath();
      const yy = i * ph + Math.random() * ph;
      g.moveTo(0, yy);
      g.bezierCurveTo(w * 0.3, yy + 4, w * 0.6, yy - 4, w, yy + 2);
      g.stroke();
    }
    g.fillStyle = 'rgba(120,70,40,0.35)';
    g.fillRect(0, i * ph, w, 3);
    const cut = ((i * 173) % 400) + 50;
    g.fillRect(cut, i * ph, 3, ph);
  }
}, [2, 2]);
const floor = mesh(new THREE.BoxGeometry(ROOM * 2, 0.2, ROOM * 2), new THREE.MeshStandardMaterial({ map: floorTex, roughness: 0.6 }));
floor.position.y = -0.1;
floor.castShadow = false;
room.add(floor);

const wallpaper = canvasTex([256, 256], (g, w, h) => {
  g.fillStyle = '#e9dcfb';
  g.fillRect(0, 0, w, h);
  g.fillStyle = 'rgba(255,255,255,0.8)';
  for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) {
    const ox = x * 64 + (y % 2 ? 32 : 0) + 16;
    starPath(g, ox % w, y * 64 + 32, 7);
  }
  g.fillStyle = 'rgba(255,170,210,0.55)';
  for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) {
    g.beginPath();
    g.arc(x * 64 + (y % 2 ? 0 : 32) + 16, y * 64 + 4, 4, 0, Math.PI * 2);
    g.fill();
  }
}, [6, 3]);
const wainscot = canvasTex([128, 64], (g, w, h) => {
  g.fillStyle = '#ffd9e6';
  g.fillRect(0, 0, w, h);
  g.fillStyle = '#ffcadd';
  for (let x = 0; x < w; x += 32) g.fillRect(x, 0, 16, h);
}, [12, 1]);

function buildWall(len, axis) {
  const g = new THREE.Group();
  const upper = mesh(new THREE.BoxGeometry(len, WALL_H - 1.05, 0.16), new THREE.MeshStandardMaterial({ map: wallpaper, roughness: 0.9 }));
  upper.position.y = 1.05 + (WALL_H - 1.05) / 2;
  const lower = mesh(new THREE.BoxGeometry(len, 1.05, 0.16), new THREE.MeshStandardMaterial({ map: wainscot, roughness: 0.85 }));
  lower.position.y = 0.525;
  const rail = rbox(len, 0.07, 0.24, 0.03, '#ffffff');
  rail.position.y = 1.07;
  const base = rbox(len, 0.14, 0.22, 0.03, '#ffffff');
  base.position.y = 0.07;
  const cap = rbox(len + 0.02, 0.1, 0.24, 0.04, '#d8c4f2');
  cap.position.y = WALL_H;
  [upper, lower, rail, base, cap].forEach((m) => { m.castShadow = false; g.add(m); });
  return g;
}
const backWall = buildWall(ROOM * 2 + 0.16, 'x');
backWall.position.set(0, 0, -ROOM - 0.08);
room.add(backWall);
const leftWall = buildWall(ROOM * 2 + 0.16, 'z');
leftWall.rotation.y = Math.PI / 2;
leftWall.position.set(-ROOM - 0.08, 0, 0);
room.add(leftWall);
// floor edge trims (front & right) for a neat diorama look
const trimMat = mat('#cfa47c');
const trimF = mesh(new THREE.BoxGeometry(ROOM * 2 + 0.32, 0.22, 0.12), trimMat);
trimF.position.set(-0.08, -0.11, ROOM + 0.06);
const trimR = mesh(new THREE.BoxGeometry(0.12, 0.22, ROOM * 2 + 0.2), trimMat);
trimR.position.set(ROOM + 0.06, -0.11, -0.04);
room.add(trimF, trimR);

// Window on the back wall
const windowGroup = new THREE.Group();
const skyTex = canvasTex([128, 128], (g, w, h) => {
  const grd = g.createLinearGradient(0, 0, 0, h);
  grd.addColorStop(0, '#7cc4ff');
  grd.addColorStop(1, '#dff2ff');
  g.fillStyle = grd;
  g.fillRect(0, 0, w, h);
  g.fillStyle = 'rgba(255,255,255,0.95)';
  [[30, 70, 14], [44, 64, 18], [60, 70, 13], [92, 40, 10], [104, 36, 13], [116, 42, 9]].forEach(([x, y, r]) => {
    g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill();
  });
  g.fillStyle = '#9fdc8a';
  g.beginPath(); g.ellipse(40, 140, 90, 40, 0, 0, Math.PI * 2); g.fill();
  g.fillStyle = '#7ccf70';
  g.beginPath(); g.ellipse(120, 150, 80, 45, 0, 0, Math.PI * 2); g.fill();
});
const glass = new THREE.Mesh(new THREE.PlaneGeometry(1.3, 1.15), new THREE.MeshBasicMaterial({ map: skyTex, toneMapped: false }));
glass.position.z = 0.005;
windowGroup.add(glass);
const fw = '#ffffff';
const frameT = rbox(1.5, 0.1, 0.12, 0.04, fw); frameT.position.set(0, 0.62, 0.04);
const frameB = rbox(1.6, 0.12, 0.22, 0.04, fw); frameB.position.set(0, -0.62, 0.08);
const frameL = rbox(0.1, 1.3, 0.12, 0.04, fw); frameL.position.set(-0.7, 0, 0.04);
const frameR = frameL.clone(); frameR.position.x = 0.7;
const mullV = rbox(0.06, 1.2, 0.08, 0.02, fw); mullV.position.z = 0.03;
const mullH = rbox(1.35, 0.06, 0.08, 0.02, fw); mullH.position.z = 0.03;
windowGroup.add(frameT, frameB, frameL, frameR, mullV, mullH);
// curtains
const curtainMat = mat('#ff9ec4', { side: THREE.DoubleSide });
function curtain(x) {
  const pts = [];
  const geo = new THREE.PlaneGeometry(0.42, 1.55, 16, 1);
  const p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) p.setZ(i, Math.sin(p.getX(i) * 22) * 0.035);
  geo.computeVertexNormals();
  const m = mesh(geo, curtainMat);
  m.position.set(x, -0.08, 0.16);
  return m;
}
windowGroup.add(curtain(-0.86), curtain(0.86));
const rod = mesh(new THREE.CylinderGeometry(0.025, 0.025, 2.1, 12), '#f3d27a');
rod.rotation.z = Math.PI / 2; rod.position.set(0, 0.72, 0.18);
windowGroup.add(rod);
windowGroup.position.set(-0.85, 1.85, -ROOM + 0.01);
room.add(windowGroup);

// Fairy lights along the top of the back wall
const bulbColors = ['#ffe28a', '#ffb3d9', '#b8f0ff', '#d6c2ff'];
const fairy = new THREE.Group();
for (let i = 0; i < 26; i++) {
  const t = i / 25;
  const x = -2.85 + t * 5.7;
  const y = 2.72 - Math.abs(Math.sin(t * Math.PI * 4)) * 0.18;
  const b = new THREE.Mesh(new THREE.SphereGeometry(0.035, 10, 8), new THREE.MeshBasicMaterial({ color: bulbColors[i % 4], toneMapped: false }));
  b.position.set(x, y, -ROOM + 0.05);
  fairy.add(b);
}
const wirePts = [];
for (let i = 0; i <= 100; i++) {
  const t = i / 100;
  wirePts.push(new THREE.Vector3(-2.85 + t * 5.7, 2.75 - Math.abs(Math.sin(t * Math.PI * 4)) * 0.18, -ROOM + 0.04));
}
fairy.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(wirePts), new THREE.LineBasicMaterial({ color: '#7d6a8f' })));
room.add(fairy);

// ---------------------------------------------------------------------------
// Furniture
// ---------------------------------------------------------------------------
// Rug
const rugTex = canvasTex([512, 512], (g, w, h) => {
  const cx = w / 2;
  const rings = ['#ffb6d3', '#fff3f8', '#c9b2ff', '#fff3f8', '#ffb6d3', '#ffe08a'];
  rings.forEach((c, i) => {
    g.fillStyle = c;
    g.beginPath(); g.arc(cx, cx, cx - i * 40, 0, Math.PI * 2); g.fill();
  });
  g.fillStyle = '#fff3f8';
  starPath(g, cx, cx, 40);
});
const rug = new THREE.Mesh(new THREE.CircleGeometry(1.35, 64), new THREE.MeshStandardMaterial({ map: rugTex, roughness: 1 }));
rug.rotation.x = -Math.PI / 2;
rug.position.set(0.35, 0.012, 0.45);
rug.receiveShadow = true;
room.add(rug);

// Bed (head against back wall)
const bed = new THREE.Group();
const frameCol = '#ffffff';
const bedBase = rbox(1.45, 0.32, 2.25, 0.08, frameCol); bedBase.position.set(0, 0.26, 0);
const legs = [[-0.62, -1.02], [0.62, -1.02], [-0.62, 1.02], [0.62, 1.02]].map(([x, z]) => {
  const l = rbox(0.12, 0.14, 0.12, 0.03, '#f1d7b8'); l.position.set(x, 0.07, z); return l;
});
const mattress = rbox(1.36, 0.2, 2.14, 0.08, '#fdfbff'); mattress.position.set(0, 0.5, 0.02);
const duvetTex = canvasTex([256, 256], (g, w, h) => {
  g.fillStyle = '#ff9fc6'; g.fillRect(0, 0, w, h);
  g.fillStyle = '#ffd1e4';
  for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) heartPath(g, x * 64 + 32 + (y % 2 ? 16 : -16), y * 64 + 18, 26);
}, [2, 2]);
const duvet = rbox(1.48, 0.14, 1.5, 0.07, new THREE.MeshStandardMaterial({ map: duvetTex, roughness: 0.9 }));
duvet.position.set(0, 0.6, 0.38);
const fold = rbox(1.5, 0.12, 0.26, 0.06, '#fff0f6'); fold.position.set(0, 0.64, -0.3);
const pillow = rbox(0.95, 0.16, 0.42, 0.08, '#ffffff'); pillow.position.set(0, 0.67, -0.75); pillow.rotation.x = -0.15;
const headboard = new THREE.Group();
const hbShape = new THREE.Shape();
hbShape.moveTo(-0.74, 0);
hbShape.lineTo(-0.74, 0.8);
hbShape.quadraticCurveTo(-0.74, 1.2, -0.35, 1.2);
hbShape.quadraticCurveTo(0, 1.45, 0.35, 1.2);
hbShape.quadraticCurveTo(0.74, 1.2, 0.74, 0.8);
hbShape.lineTo(0.74, 0);
const hb = mesh(new THREE.ExtrudeGeometry(hbShape, { depth: 0.1, bevelEnabled: true, bevelSize: 0.04, bevelThickness: 0.04, bevelSegments: 4 }), '#d9c2ff');
hb.position.set(0, 0.1, -1.16);
headboard.add(hb);
const teddy = new THREE.Group();
const fur = mat('#c98f5d');
const tBody = mesh(new THREE.SphereGeometry(0.13, 20, 16), fur); tBody.scale.set(1, 1.1, 0.9); tBody.position.y = 0.13;
const tHead = mesh(new THREE.SphereGeometry(0.1, 20, 16), fur); tHead.position.y = 0.32;
const tEarL = mesh(new THREE.SphereGeometry(0.04, 12, 10), fur); tEarL.position.set(-0.075, 0.4, 0);
const tEarR = tEarL.clone(); tEarR.position.x = 0.075;
const tSnout = mesh(new THREE.SphereGeometry(0.045, 12, 10), '#f1d3b0'); tSnout.position.set(0, 0.3, 0.085);
const tNose = mesh(new THREE.SphereGeometry(0.016, 8, 8), '#3b2a22'); tNose.position.set(0, 0.315, 0.128);
const tEyeL = mesh(new THREE.SphereGeometry(0.013, 8, 8), '#2b1d17'); tEyeL.position.set(-0.04, 0.345, 0.085);
const tEyeR = tEyeL.clone(); tEyeR.position.x = 0.04;
const bow = mesh(new THREE.TorusGeometry(0.035, 0.015, 8, 16), '#5ac8fa'); bow.position.set(0, 0.235, 0.07);
teddy.add(tBody, tHead, tEarL, tEarR, tSnout, tNose, tEyeL, tEyeR, bow);
teddy.position.set(0.3, 0.68, -0.5);
teddy.rotation.y = -0.5;
bed.add(bedBase, ...legs, mattress, duvet, fold, pillow, headboard, teddy);
bed.position.set(1.85, 0, -1.82);
room.add(bed);

// Bedside table + lamp
const side = new THREE.Group();
const sBody = rbox(0.6, 0.6, 0.5, 0.06, '#ffffff'); sBody.position.y = 0.32;
const sDrawer = rbox(0.5, 0.2, 0.04, 0.03, '#ffe7a8'); sDrawer.position.set(0, 0.38, 0.26);
const sKnob = mesh(new THREE.SphereGeometry(0.03, 12, 10), '#ff9ec4'); sKnob.position.set(0, 0.38, 0.29);
const lampBase = mesh(new THREE.CylinderGeometry(0.07, 0.09, 0.22, 20), '#9fd8ff'); lampBase.position.y = 0.73;
const lampShade = mesh(new THREE.CylinderGeometry(0.12, 0.2, 0.22, 24, 1, true), new THREE.MeshStandardMaterial({ color: '#fff1c9', emissive: '#ffcf7a', emissiveIntensity: 0.9, side: THREE.DoubleSide }));
lampShade.position.y = 0.92;
lampShade.castShadow = false;
side.add(sBody, sDrawer, sKnob, lampBase, lampShade);
side.position.set(0.68, 0, -2.62);
room.add(side);
const lampLight = new THREE.PointLight('#ffc978', 1.6, 4.5, 1.6);
lampLight.position.set(0.68, 0.95, -2.5);
room.add(lampLight);

// Bookshelf against back wall left of window? keep it in the back-left corner on the left wall
const shelf = new THREE.Group();
const shBody = rbox(0.42, 1.3, 0.9, 0.05, '#fff6e8'); shBody.position.y = 0.65;
shelf.add(shBody);
const bookCols = ['#ff7aa8', '#5ac8fa', '#ffd23f', '#9b7bff', '#5ed39a', '#ff9f43'];
for (let row = 0; row < 3; row++) {
  const board = rbox(0.44, 0.04, 0.86, 0.015, '#f2dcc0'); board.position.set(0.02, 0.18 + row * 0.4, 0); shelf.add(board);
  let z = -0.36;
  let k = row * 2;
  while (z < 0.3) {
    const w = 0.06 + ((k * 7) % 4) * 0.015;
    const h = 0.24 + ((k * 5) % 3) * 0.04;
    const b = rbox(0.28, h, w, 0.012, bookCols[k % bookCols.length]);
    b.position.set(0.06, 0.2 + row * 0.4 + h / 2, z + w / 2);
    if (k % 5 === 4) b.rotation.x = 0.18;
    shelf.add(b);
    z += w + 0.012; k++;
  }
}
shelf.position.set(-2.78, 0, -2.35);
room.add(shelf);

// Wall art above the bed: rainbow & star frames
function framedArt(draw) {
  const g = new THREE.Group();
  const t = canvasTex([256, 256], draw);
  const fr = rbox(0.62, 0.62, 0.05, 0.03, '#ffffff');
  const pic = new THREE.Mesh(new THREE.PlaneGeometry(0.52, 0.52), new THREE.MeshStandardMaterial({ map: t, roughness: 0.9 }));
  pic.position.z = 0.03;
  g.add(fr, pic);
  return g;
}
const rainbowArt = framedArt((g, w, h) => {
  g.fillStyle = '#e8f6ff'; g.fillRect(0, 0, w, h);
  ['#ff6b8b', '#ffa64d', '#ffe066', '#7ddc8a', '#62b6ff', '#a98bff'].forEach((c, i) => {
    g.strokeStyle = c; g.lineWidth = 16;
    g.beginPath(); g.arc(w / 2, h * 0.72, 100 - i * 16, Math.PI, 0); g.stroke();
  });
  g.fillStyle = '#ffffff';
  [[50, 190, 26], [80, 196, 22], [176, 190, 26], [206, 196, 22]].forEach(([x, y, r]) => { g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill(); });
});
rainbowArt.position.set(1.45, 2.15, -ROOM + 0.03);
const starArt = framedArt((g, w, h) => {
  g.fillStyle = '#3d3a7a'; g.fillRect(0, 0, w, h);
  g.fillStyle = '#ffe066'; starPath(g, w / 2, h / 2, 70);
  g.fillStyle = '#ffffff';
  for (let i = 0; i < 20; i++) { g.beginPath(); g.arc((i * 97) % w, (i * 53) % h, 2 + (i % 3), 0, Math.PI * 2); g.fill(); }
});
starArt.scale.setScalar(0.72);
starArt.position.set(2.3, 2.3, -ROOM + 0.03);
room.add(rainbowArt, starArt);

// Bean bag in the front-right
const bean = mesh(new THREE.SphereGeometry(0.42, 32, 24), '#7fd3ff');
bean.scale.set(1, 0.62, 1);
bean.position.set(2.15, 0.26, 1.85);
const beanDent = mesh(new THREE.SphereGeometry(0.3, 24, 16), '#9fdfff');
beanDent.scale.set(1, 0.4, 1);
beanDent.position.set(2.1, 0.47, 1.92);
room.add(bean, beanDent);

// Plant
const plant = new THREE.Group();
const pot = mesh(new THREE.CylinderGeometry(0.17, 0.13, 0.3, 24), '#ff9f7a'); pot.position.y = 0.15;
plant.add(pot);
for (let i = 0; i < 7; i++) {
  const leaf = mesh(new THREE.SphereGeometry(0.11, 14, 10), i % 2 ? '#5ecb7a' : '#47b867');
  leaf.scale.set(0.6, 1.4, 0.35);
  const a = (i / 7) * Math.PI * 2;
  leaf.position.set(Math.cos(a) * 0.1, 0.45 + (i % 3) * 0.05, Math.sin(a) * 0.1);
  leaf.rotation.set(Math.sin(a) * 0.5, 0, -Math.cos(a) * 0.5);
  plant.add(leaf);
}
plant.position.set(-2.6, 0, 2.55);
room.add(plant);

// Toy box near the front-left
const toy = new THREE.Group();
const tb = rbox(0.75, 0.42, 0.5, 0.06, '#ffd23f'); tb.position.y = 0.21;
const tbLid = rbox(0.8, 0.08, 0.55, 0.04, '#ffb800'); tbLid.position.y = 0.45;
const ball = mesh(new THREE.SphereGeometry(0.12, 20, 16), '#ff6b8b'); ball.position.set(0.55, 0.12, 0.2);
const block1 = rbox(0.16, 0.16, 0.16, 0.03, '#5ac8fa'); block1.position.set(-0.55, 0.08, 0.15); block1.rotation.y = 0.4;
const block2 = rbox(0.16, 0.16, 0.16, 0.03, '#9b7bff'); block2.position.set(-0.5, 0.24, 0.12); block2.rotation.y = -0.3;
toy.add(tb, tbLid, ball, block1, block2);
toy.position.set(-2.4, 0, 1.55);
toy.rotation.y = Math.PI / 2;
room.add(toy);

// ---------------------------------------------------------------------------
// The magic closet (left wall, facing +x)
// ---------------------------------------------------------------------------
const closet = new THREE.Group();
const CL_W = 1.35, CL_H = 2.1, CL_D = 0.62;
const closetCol = '#fff6fb';
const cBack = rbox(0.06, CL_H, CL_W, 0.02, '#f3e3ff'); cBack.position.set(-CL_D / 2 + 0.03, CL_H / 2 + 0.05, 0);
const cSideA = rbox(CL_D, CL_H, 0.06, 0.02, closetCol); cSideA.position.set(0, CL_H / 2 + 0.05, -CL_W / 2 + 0.03);
const cSideB = cSideA.clone(); cSideB.position.z = CL_W / 2 - 0.03;
const cTop = rbox(CL_D + 0.08, 0.1, CL_W + 0.1, 0.04, closetCol); cTop.position.set(0.02, CL_H + 0.08, 0);
const cBottom = rbox(CL_D, 0.12, CL_W, 0.03, closetCol); cBottom.position.set(0, 0.11, 0);
const crown = new THREE.Group();
const crownBase = rbox(0.14, 0.18, 0.9, 0.05, '#ffb3d1'); crownBase.position.set(0.08, CL_H + 0.22, 0);
crown.add(crownBase);
[-0.3, 0, 0.3].forEach((z, i) => {
  const s = mesh(new THREE.SphereGeometry(i === 1 ? 0.09 : 0.065, 16, 12), '#ffd23f');
  s.position.set(0.08, CL_H + 0.36 + (i === 1 ? 0.04 : 0), z);
  crown.add(s);
});
closet.add(cBack, cSideA, cSideB, cTop, cBottom, crown);
// interior: rail + hanging clothes in the outfit colours
const railBar = mesh(new THREE.CylinderGeometry(0.018, 0.018, CL_W - 0.12, 10), '#e0b25c');
railBar.rotation.x = Math.PI / 2; railBar.position.set(-0.02, CL_H - 0.18, 0);
closet.add(railBar);
const hangingCols = [...OUTFITS.dresses, ...OUTFITS.shirts].map((o) => o.color);
hangingCols.forEach((c, i) => {
  const z = -0.5 + i * 0.2;
  const item = rbox(0.34, i < 3 ? 0.95 : 0.55, 0.06, 0.03, c);
  item.position.set(-0.02, CL_H - 0.25 - (i < 3 ? 0.475 : 0.275), z);
  const hook = mesh(new THREE.TorusGeometry(0.035, 0.008, 6, 12, Math.PI * 1.4), '#c9c9c9');
  hook.position.set(-0.02, CL_H - 0.16, z);
  hook.rotation.y = Math.PI / 2;
  closet.add(item, hook);
});
[['#ff74a6', -0.38], ['#e3264a', 0], ['#ffd23f', 0.38]].forEach(([c, z]) => {
  const s = rbox(0.22, 0.1, 0.12, 0.04, c); s.position.set(0.02, 0.22, z); closet.add(s);
});
// doors
const doorMat = mat('#ffd7ea');
function makeDoor(sign) {
  const pivot = new THREE.Group();
  const dw = CL_W / 2 - 0.02;
  const door = rbox(0.06, CL_H - 0.18, dw, 0.025, doorMat);
  door.position.set(0, 0, sign * dw / 2);
  const panel = rbox(0.02, CL_H - 0.6, dw - 0.18, 0.01, '#ffc2dc');
  panel.position.set(0.035, 0.05, sign * dw / 2);
  const heart = new THREE.Shape();
  heart.moveTo(0, -0.06);
  heart.bezierCurveTo(-0.09, -0.01, -0.07, 0.07, 0, 0.035);
  heart.bezierCurveTo(0.07, 0.07, 0.09, -0.01, 0, -0.06);
  const hm = mesh(new THREE.ExtrudeGeometry(heart, { depth: 0.015, bevelEnabled: false }), '#ff74a6');
  hm.rotation.y = Math.PI / 2;
  hm.position.set(0.045, 0.55, sign * dw / 2);
  const knob = mesh(new THREE.SphereGeometry(0.04, 14, 10), '#ffd23f');
  knob.position.set(0.06, 0, sign * (dw - 0.09));
  pivot.add(door, panel, hm, knob);
  pivot.position.set(CL_D / 2 - 0.01, CL_H / 2 + 0.07, -sign * (CL_W / 2 - 0.01));
  return pivot;
}
const doorL = makeDoor(1);   // hinge at -z, extends to +z
const doorR = makeDoor(-1);  // hinge at +z, extends to -z
closet.add(doorL, doorR);
closet.position.set(-ROOM + CL_D / 2 + 0.02, 0, -1.15);
room.add(closet);
const CLOSET_FRONT_X = closet.position.x + CL_D / 2;

// glow ring on the floor in front of the closet
const glowTex = canvasTex([128, 128], (g, w) => {
  const grd = g.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2);
  grd.addColorStop(0, 'rgba(255,210,240,0.9)');
  grd.addColorStop(0.6, 'rgba(255,150,210,0.35)');
  grd.addColorStop(1, 'rgba(255,150,210,0)');
  g.fillStyle = grd; g.fillRect(0, 0, w, w);
});
const glow = makeGlow(CLOSET_FRONT_X + 0.35, closet.position.z);

// floating "tap me" bubbles above things you can use
function makeBadge(drawIcon) {
  const tex = canvasTex([256, 256], (g, w) => {
    g.fillStyle = 'rgba(255,255,255,0.97)';
    g.beginPath(); g.arc(w / 2, w / 2 - 10, 100, 0, Math.PI * 2); g.fill();
    g.beginPath(); g.moveTo(w / 2 - 30, w / 2 + 80); g.lineTo(w / 2, w / 2 + 120); g.lineTo(w / 2 + 30, w / 2 + 80); g.fill();
    g.strokeStyle = '#ff74a6'; g.lineWidth = 12;
    g.beginPath(); g.arc(w / 2, w / 2 - 10, 92, 0, Math.PI * 2); g.stroke();
    g.translate(w / 2, w / 2 - 10);
    drawIcon(g);
  });
  const b = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, depthTest: false, transparent: true }));
  b.scale.set(0.75, 0.75, 1);
  b.renderOrder = 10;
  return b;
}
function makeGlow(x, z) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(1.8, 1.8), new THREE.MeshBasicMaterial({ map: glowTex, transparent: true, depthWrite: false }));
  m.rotation.x = -Math.PI / 2;
  m.position.set(x, 0.02, z);
  room.add(m);
  return m;
}
const badge = makeBadge((g) => {
  // hanger + dress icon
  g.strokeStyle = '#7a5aa6'; g.lineWidth = 8; g.lineCap = 'round';
  g.beginPath(); g.arc(0, -52, 12, Math.PI, Math.PI * 2.4); g.stroke();
  g.beginPath(); g.moveTo(0, -36); g.lineTo(-48, -10); g.moveTo(0, -36); g.lineTo(48, -10); g.stroke();
  g.fillStyle = '#ff74a6';
  g.beginPath();
  g.moveTo(-18, -22); g.lineTo(18, -22); g.lineTo(22, 0); g.lineTo(46, 62); g.lineTo(-46, 62); g.lineTo(-22, 0); g.closePath(); g.fill();
  g.fillStyle = '#ffd23f';
  starPath(g, 0, 26, 14);
});
badge.position.set(closet.position.x + 0.4, CL_H + 0.95, closet.position.z);
room.add(badge);

// ---------------------------------------------------------------------------
// The dressing table (left wall between the closet and the toy box, facing +x)
// ---------------------------------------------------------------------------
const vanity = new THREE.Group();
const VT_W = 1.0, VT_D = 0.48, VT_H = 0.72;
const vanityWood = '#ffffff';
const vTop = rbox(VT_D + 0.02, 0.06, VT_W, 0.03, vanityWood); vTop.position.set(0, VT_H, 0);
const vApron = rbox(VT_D - 0.04, 0.2, VT_W - 0.06, 0.03, '#fff3f9'); vApron.position.set(-0.01, VT_H - 0.13, 0);
const vDrawer = rbox(0.03, 0.13, 0.46, 0.02, '#ffc2dc'); vDrawer.position.set(VT_D / 2 - 0.02, VT_H - 0.13, 0);
const vKnob = mesh(new THREE.SphereGeometry(0.03, 12, 10), '#ffd23f'); vKnob.position.set(VT_D / 2 + 0.01, VT_H - 0.13, 0);
vanity.add(vTop, vApron, vDrawer, vKnob);
[[-1, -1], [-1, 1], [1, -1], [1, 1]].forEach(([sx, sz]) => {
  const leg = mesh(new THREE.CylinderGeometry(0.035, 0.022, VT_H - 0.2, 12), vanityWood);
  leg.position.set(sx * (VT_D / 2 - 0.05), (VT_H - 0.2) / 2, sz * (VT_W / 2 - 0.06));
  vanity.add(leg);
});
// little pouf tucked under the table
const pouf = mesh(new THREE.CylinderGeometry(0.17, 0.16, 0.3, 28), '#c9b2ff'); pouf.position.set(0.06, 0.15, 0);
const poufTop = mesh(new THREE.SphereGeometry(0.17, 28, 12, 0, Math.PI * 2, 0, Math.PI / 2), '#d9c7ff');
poufTop.scale.y = 0.35; poufTop.position.set(0.06, 0.3, 0);
vanity.add(pouf, poufTop);
// oval mirror with light bulbs and a heart on top
const mirror = new THREE.Group();
const MR_X = 0.32, MR_Y = 0.4; // half-width / half-height
const glassTex = canvasTex([128, 160], (g, w, h) => {
  const grd = g.createLinearGradient(0, 0, w, h);
  grd.addColorStop(0, '#f4fbff'); grd.addColorStop(0.5, '#cfe8fb'); grd.addColorStop(1, '#b7d3f2');
  g.fillStyle = grd; g.fillRect(0, 0, w, h);
  g.fillStyle = 'rgba(255,255,255,0.75)';
  g.save(); g.translate(w * 0.32, h * 0.32); g.rotate(-0.6);
  g.fillRect(-40, -6, 80, 9); g.fillRect(-30, 10, 60, 5);
  g.restore();
});
const mGlass = new THREE.Mesh(new THREE.CircleGeometry(1, 48), new THREE.MeshStandardMaterial({ map: glassTex, roughness: 0.15, metalness: 0.1, emissive: '#ffffff', emissiveIntensity: 0.15 }));
mGlass.scale.set(MR_X, MR_Y, 1);
mGlass.position.z = 0.012;
const mirrorFrameMat = new THREE.MeshStandardMaterial({ color: '#ffb3d1', roughness: 0.5 });
const mFrameGeo = new THREE.TorusGeometry(1, 0.11, 12, 64);
const mFrame = shade(new THREE.Mesh(mFrameGeo, mirrorFrameMat));
mFrame.scale.set(MR_X, MR_Y, 0.3);
const mBack = mesh(new THREE.CircleGeometry(1, 48), '#f7d0e2');
mBack.scale.set(MR_X + 0.02, MR_Y + 0.02, 1);
mirror.add(mBack, mGlass, mFrame);
const bulbMats = [];
for (let i = 0; i < 10; i++) {
  const a = (i / 10) * Math.PI * 2 + Math.PI / 10;
  const bm = new THREE.MeshStandardMaterial({ color: '#fff6d8', emissive: '#ffd98a', emissiveIntensity: 0.7 });
  bulbMats.push(bm);
  const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.03, 12, 10), bm);
  bulb.position.set(Math.cos(a) * (MR_X + 0.06), Math.sin(a) * (MR_Y + 0.06), 0.03);
  mirror.add(bulb);
}
const mHeartShape = new THREE.Shape();
mHeartShape.moveTo(0, -0.08);
mHeartShape.bezierCurveTo(-0.12, -0.01, -0.09, 0.09, 0, 0.045);
mHeartShape.bezierCurveTo(0.09, 0.09, 0.12, -0.01, 0, -0.08);
const mHeart = mesh(new THREE.ExtrudeGeometry(mHeartShape, { depth: 0.03, bevelEnabled: true, bevelSize: 0.01, bevelThickness: 0.01, bevelSegments: 2 }), '#ff74a6');
mHeart.position.set(0, MR_Y + 0.12, 0);
mirror.add(mHeart);
mirror.rotation.y = Math.PI / 2; // face +x
mirror.position.set(-VT_D / 2 + 0.03, VT_H + 0.52, 0);
vanity.add(mirror);
// things on the table: hairbrush, perfume bottle, jewellery box
const brush = new THREE.Group();
const brHandle = rbox(0.04, 0.025, 0.16, 0.012, '#c9b2ff'); brHandle.position.z = 0.09;
const brHead = rbox(0.09, 0.03, 0.11, 0.03, '#c9b2ff'); brHead.position.z = -0.03;
const brPad = rbox(0.075, 0.012, 0.09, 0.006, '#ffe1ee'); brPad.position.set(0, 0.02, -0.03);
brush.add(brHandle, brHead, brPad);
brush.position.set(0.08, VT_H + 0.045, 0.28); brush.rotation.y = 0.5;
const perfume = new THREE.Group();
const pfBottle = mesh(new THREE.SphereGeometry(0.055, 18, 14), new THREE.MeshStandardMaterial({ color: '#ff9ec4', roughness: 0.1, metalness: 0.1, transparent: true, opacity: 0.85 }));
pfBottle.scale.set(1, 1.15, 1); pfBottle.position.y = 0.06;
const pfCap = mesh(new THREE.CylinderGeometry(0.018, 0.022, 0.05, 10), '#ffd23f'); pfCap.position.y = 0.14;
perfume.add(pfBottle, pfCap);
perfume.position.set(-0.08, VT_H + 0.03, -0.3);
const jbox = new THREE.Group();
const jbBody = rbox(0.14, 0.08, 0.18, 0.02, '#ffffff'); jbBody.position.y = 0.04;
const jbLid = rbox(0.15, 0.03, 0.19, 0.015, '#ff74a6'); jbLid.position.y = 0.095;
const jbGem = new THREE.Mesh(new THREE.OctahedronGeometry(0.02), new THREE.MeshStandardMaterial({ color: '#b8f0ff', emissive: '#7fdcff', emissiveIntensity: 0.4 }));
jbGem.position.y = 0.125;
jbox.add(jbBody, jbLid, jbGem);
jbox.position.set(-0.06, VT_H + 0.03, -0.1); jbox.rotation.y = 0.2;
vanity.add(brush, perfume, jbox);
vanity.position.set(-ROOM + VT_D / 2 + 0.02, 0, 0.15);
room.add(vanity);
const VANITY_FRONT_X = vanity.position.x + VT_D / 2;

const vanityGlow = makeGlow(VANITY_FRONT_X + 0.35, vanity.position.z);
const VANITY_BADGE_Y = VT_H + 1.45;
const vanityBadge = makeBadge((g) => {
  // hand mirror icon
  g.save();
  g.rotate(-0.35);
  g.fillStyle = '#b48be8';
  g.fillRect(-11, 18, 22, 52);
  g.beginPath(); g.arc(0, 70, 11, 0, Math.PI * 2); g.fill();
  g.fillStyle = '#ff74a6';
  g.beginPath(); g.ellipse(0, -16, 44, 50, 0, 0, Math.PI * 2); g.fill();
  g.fillStyle = '#d7efff';
  g.beginPath(); g.ellipse(0, -16, 32, 38, 0, 0, Math.PI * 2); g.fill();
  g.fillStyle = 'rgba(255,255,255,0.95)';
  g.beginPath(); g.ellipse(-11, -28, 7, 16, 0.5, 0, Math.PI * 2); g.fill();
  g.restore();
  g.fillStyle = '#ffd23f';
  starPath(g, 46, -50, 16);
});
vanityBadge.position.set(vanity.position.x + 0.35, VANITY_BADGE_Y, vanity.position.z);
room.add(vanityBadge);

// ---------------------------------------------------------------------------
// The girl
// ---------------------------------------------------------------------------
const SKIN = '#f6c9a6';
const girl = new THREE.Group();
const body = new THREE.Group(); // bobbing/twirl container
girl.add(body);
const skinMat = mat(SKIN, { roughness: 0.6 });
// own material (not from the cache) so its colour can change
const hairMat = new THREE.MeshStandardMaterial({ color: HAIR.colors[1].color, roughness: 0.55, side: THREE.DoubleSide });

// head
const HEAD_Y = 1.13, HEAD_R = 0.27;
const head = new THREE.Group();
head.position.y = HEAD_Y;
body.add(head);
head.add(mesh(new THREE.SphereGeometry(HEAD_R, 40, 32), skinMat));
function onHead(x, y, lift = 0) {
  const z = Math.sqrt(Math.max(HEAD_R * HEAD_R - x * x - y * y, 0));
  const n = new THREE.Vector3(x, y, z).normalize();
  return { pos: n.clone().multiplyScalar(HEAD_R + lift), normal: n };
}
// eyes
const eyeMat = mat('#2a1a22', { roughness: 0.3 });
const eyes = [];
[-1, 1].forEach((s) => {
  const { pos, normal } = onHead(s * 0.1, -0.01, -0.012);
  const eye = new THREE.Group();
  const ball = mesh(new THREE.SphereGeometry(0.048, 20, 16), eyeMat);
  ball.scale.set(0.85, 1.05, 0.55);
  const hl = new THREE.Mesh(new THREE.SphereGeometry(0.014, 10, 8), new THREE.MeshBasicMaterial({ color: '#ffffff' }));
  hl.position.set(0.014 * s * -1 + 0.012, 0.018, 0.026);
  const hl2 = new THREE.Mesh(new THREE.SphereGeometry(0.007, 8, 6), new THREE.MeshBasicMaterial({ color: '#ffffff' }));
  hl2.position.set(-0.012, -0.014, 0.026);
  eye.add(ball, hl, hl2);
  eye.position.copy(pos);
  eye.lookAt(pos.clone().add(normal));
  head.add(eye);
  eyes.push(eye);
  // lashes
  const lash = mesh(new THREE.TorusGeometry(0.042, 0.006, 6, 12, Math.PI * 0.8), eyeMat);
  lash.position.copy(onHead(s * 0.1, 0.012, 0.004).pos);
  lash.lookAt(lash.position.clone().add(normal));
  lash.rotateZ(Math.PI * 0.1);
  head.add(lash);
  // cheeks
  const ck = onHead(s * 0.165, -0.075, 0.002);
  const cheek = new THREE.Mesh(new THREE.CircleGeometry(0.045, 20), new THREE.MeshBasicMaterial({ color: '#ff8fae', transparent: true, opacity: 0.55, depthWrite: false }));
  cheek.position.copy(ck.pos);
  cheek.lookAt(ck.pos.clone().add(ck.normal));
  head.add(cheek);
});
// smile
const sm = onHead(0, -0.105, 0.0);
const smile = mesh(new THREE.TorusGeometry(0.045, 0.011, 8, 20, Math.PI), '#c94a5e');
smile.position.copy(sm.pos);
smile.lookAt(sm.pos.clone().add(sm.normal));
smile.rotateZ(Math.PI);
head.add(smile);
// little nose
const nz = onHead(0, -0.05, 0.0);
const nose = mesh(new THREE.SphereGeometry(0.018, 10, 8), mat('#f0b48f'));
nose.position.copy(nz.pos);
head.add(nose);
// hair: cap tilted back, bangs and back volume are always there; each style adds its own pieces
const cap = mesh(new THREE.SphereGeometry(HEAD_R + 0.025, 40, 24, 0, Math.PI * 2, 0, 1.35), hairMat);
cap.rotation.x = -0.3;
cap.position.set(0, 0.01, -0.01);
head.add(cap);
const backHair = mesh(new THREE.SphereGeometry(HEAD_R + 0.02, 32, 24), hairMat);
backHair.scale.set(1.02, 1.0, 0.85);
backHair.position.set(0, -0.03, -0.07);
head.add(backHair);
[-0.17, -0.1, -0.035, 0.035, 0.1, 0.17].forEach((x, i) => {
  const b = onHead(x, 0.135 - Math.abs(x) * 0.3, 0.0);
  const bang = mesh(new THREE.SphereGeometry(0.085, 18, 12), hairMat);
  bang.scale.set(0.95, 0.8, 0.45);
  bang.position.copy(b.pos);
  bang.lookAt(b.pos.clone().add(b.normal));
  bang.rotateZ((i - 2.5) * 0.28);
  head.add(bang);
});
const hairStyles = { pigtails: new THREE.Group(), ponytail: new THREE.Group(), short: new THREE.Group(), long: new THREE.Group() };
Object.values(hairStyles).forEach((g) => head.add(g));
// short side locks over the ears (pigtails, short, long)
function sideLocks() {
  const g = new THREE.Group();
  [-1, 1].forEach((s) => {
    const b = onHead(s * 0.235, -0.02, -0.01);
    const lock = mesh(new THREE.SphereGeometry(0.07, 16, 12), hairMat);
    lock.scale.set(0.55, 1.5, 0.6);
    lock.position.copy(b.pos);
    g.add(lock);
  });
  return g;
}
const bowMat = mat('#ff74a6', { roughness: 0.45 });
function hairBow(x, y, z, s = 1) {
  const g = new THREE.Group();
  const knot = mesh(new THREE.SphereGeometry(0.035, 12, 10), bowMat);
  const loopA = mesh(new THREE.SphereGeometry(0.055, 14, 10), bowMat); loopA.scale.set(0.5, 1, 1.2); loopA.position.z = 0.06;
  const loopB = loopA.clone(); loopB.position.z = -0.06;
  g.add(knot, loopA, loopB);
  g.position.set(x, y, z);
  g.scale.setScalar(s);
  return g;
}
// swinging bits (pigtails, ponytail, long hair) sway when she moves
const swingers = [];
// pigtails
hairStyles.pigtails.add(sideLocks());
[-1, 1].forEach((s) => {
  const tail = new THREE.Group();
  const t1 = mesh(new THREE.SphereGeometry(0.1, 20, 16), hairMat); t1.scale.set(0.9, 1.15, 0.9);
  const t2 = mesh(new THREE.SphereGeometry(0.075, 16, 12), hairMat); t2.position.set(s * 0.02, -0.15, 0); t2.scale.set(0.9, 1.2, 0.9);
  const t3 = mesh(new THREE.SphereGeometry(0.05, 14, 10), hairMat); t3.position.set(s * 0.035, -0.26, 0);
  tail.add(t1, t2, t3, hairBow(-s * 0.06, 0.06, 0));
  tail.position.set(s * 0.31, 0.02, -0.06);
  tail.rotation.z = s * 0.25;
  hairStyles.pigtails.add(tail);
  swingers.push({ obj: tail, axis: 'z', base: s * 0.25, amp: 0.12, phase: s });
});
// ponytail: tied high on the crown and flipping out to one side, so you can see it from the front
{
  const pony = new THREE.Group();
  const scrunchie = mesh(new THREE.TorusGeometry(0.055, 0.028, 10, 20), bowMat);
  scrunchie.rotation.x = Math.PI / 2;
  const p1 = mesh(new THREE.SphereGeometry(0.1, 18, 14), hairMat); p1.position.set(0.03, -0.06, 0); p1.scale.set(1, 1.15, 1);
  const p2 = mesh(new THREE.SphereGeometry(0.09, 18, 14), hairMat); p2.position.set(0.07, -0.2, 0); p2.scale.set(0.95, 1.3, 0.95);
  const p3 = mesh(new THREE.SphereGeometry(0.07, 16, 12), hairMat); p3.position.set(0.08, -0.35, 0); p3.scale.set(0.9, 1.3, 0.9);
  const p4 = mesh(new THREE.SphereGeometry(0.045, 14, 10), hairMat); p4.position.set(0.06, -0.47, 0);
  const pBow = hairBow(0, 0.05, 0, 1.1);
  pBow.rotation.y = Math.PI / 2;
  pony.add(scrunchie, p1, p2, p3, p4, pBow);
  pony.position.set(0.16, 0.22, -0.14);
  pony.rotation.set(-0.25, 0, 0.55);
  hairStyles.ponytail.add(pony);
  swingers.push({ obj: pony, axis: 'z', base: 0.55, amp: 0.15, phase: 0 });
}
// short: a rounded bob that flares a little at the chin
{
  hairStyles.short.add(sideLocks());
  const bob = mesh(new THREE.SphereGeometry(HEAD_R + 0.04, 40, 20, Math.PI / 2 + 0.95, Math.PI * 2 - 1.9, 0.75, 1.35), hairMat);
  bob.scale.set(1.12, 1.0, 1.08);
  bob.position.set(0, -0.02, -0.02);
  hairStyles.short.add(bob);
}
// long: flowing hair down the back, past the shoulders
{
  hairStyles.long.add(sideLocks());
  const flow = new THREE.Group();
  const backFall = mesh(new THREE.CapsuleGeometry(0.2, 0.32, 8, 20), hairMat);
  backFall.scale.set(1.35, 1, 0.5);
  backFall.position.set(0, -0.3, -0.17);
  flow.add(backFall);
  [-1, 1].forEach((s) => {
    // strands draped over the shoulders, in front
    const strand = mesh(new THREE.CapsuleGeometry(0.065, 0.36, 6, 14), hairMat);
    strand.scale.set(1, 1, 0.8);
    strand.position.set(s * 0.215, -0.28, 0.02);
    strand.rotation.set(-0.15, 0, s * 0.1);
    flow.add(strand);
  });
  hairStyles.long.add(flow);
  swingers.push({ obj: flow, axis: 'x', base: 0, amp: 0.05, phase: 0 });
}
function applyHair() {
  const style = HAIR.styles[outfit.hair] || HAIR.styles[0];
  Object.entries(hairStyles).forEach(([id, g]) => { g.visible = id === style.id; });
  hairMat.color.set((HAIR.colors[outfit.hairColor] || HAIR.colors[1]).color);
}

// neck
const neck = mesh(new THREE.CylinderGeometry(0.055, 0.06, 0.08, 16), skinMat);
neck.position.y = 0.88;
body.add(neck);

// torso (shirt or dress bodice) — thetaStart PI puts the texture's centre on the front
const torso = mesh(new THREE.CylinderGeometry(0.15, 0.182, 0.38, 32, 1, false, Math.PI), mat('#ffffff'));
torso.position.y = 0.67;
body.add(torso);
const torsoTopCap = mesh(new THREE.SphereGeometry(0.15, 28, 12, 0, Math.PI * 2, 0, Math.PI / 2), mat('#ffffff'));
torsoTopCap.scale.y = 0.35;
torsoTopCap.position.y = 0.86;
body.add(torsoTopCap);

// arms
const arms = [];
[-1, 1].forEach((s) => {
  const pivot = new THREE.Group();
  pivot.position.set(s * 0.19, 0.82, 0);
  pivot.rotation.z = s * 0.18;
  const arm = mesh(new THREE.CapsuleGeometry(0.048, 0.24, 6, 14), skinMat);
  arm.position.y = -0.17;
  const hand = mesh(new THREE.SphereGeometry(0.062, 16, 12), skinMat);
  hand.position.y = -0.34;
  const sleeve = mesh(new THREE.CylinderGeometry(0.075, 0.068, 0.15, 20), mat('#ffffff'));
  sleeve.position.y = -0.055;
  const puff = mesh(new THREE.SphereGeometry(0.09, 20, 14), mat('#ffffff'));
  puff.scale.set(1, 0.85, 1);
  puff.position.y = -0.03;
  pivot.add(arm, hand, sleeve, puff);
  body.add(pivot);
  arms.push({ pivot, sleeve, puff, side: s });
});

// legs with clothing variants
const legs2 = [];
[-1, 1].forEach((s) => {
  const pivot = new THREE.Group();
  pivot.position.set(s * 0.085, 0.5, 0);
  const leg = mesh(new THREE.CapsuleGeometry(0.06, 0.34, 6, 14), skinMat);
  leg.position.y = -0.22;
  const long = mesh(new THREE.CylinderGeometry(0.085, 0.077, 0.44, 20), mat('#ffffff'));
  long.position.y = -0.2;
  const slim = mesh(new THREE.CylinderGeometry(0.072, 0.066, 0.44, 20), mat('#ffffff'));
  slim.position.y = -0.2;
  const shorts = mesh(new THREE.CylinderGeometry(0.092, 0.09, 0.17, 20), mat('#ffffff'));
  shorts.position.y = -0.065;
  // shoes
  const shoe = new THREE.Group();
  shoe.position.y = -0.44;
  const sneaker = new THREE.Group();
  const snUpper = rbox(0.14, 0.09, 0.22, 0.045, mat('#ffffff'));
  snUpper.position.set(0, 0.0, 0.035);
  const snSole = rbox(0.15, 0.04, 0.24, 0.018, '#ffffff');
  snSole.position.set(0, -0.045, 0.035);
  const snLace = rbox(0.08, 0.02, 0.08, 0.008, '#ffffff');
  snLace.position.set(0, 0.045, 0.07);
  sneaker.add(snUpper, snSole, snLace);
  const flat = new THREE.Group();
  const flUpper = rbox(0.13, 0.075, 0.21, 0.04, mat('#ffffff', { roughness: 0.25, metalness: 0.3 }));
  flUpper.position.set(0, -0.01, 0.035);
  const flStrap = rbox(0.145, 0.02, 0.035, 0.008, mat('#ffffff', { roughness: 0.25, metalness: 0.3 }));
  flStrap.position.set(0, 0.03, 0.02);
  const flGem = new THREE.Mesh(new THREE.OctahedronGeometry(0.022), new THREE.MeshStandardMaterial({ color: '#ffffff', emissive: '#ffd6e2', emissiveIntensity: 0.6, roughness: 0.1, metalness: 0.4 }));
  flGem.position.set(0, 0.025, 0.135);
  flat.add(flUpper, flStrap, flGem);
  const boot = new THREE.Group();
  const btLeg = mesh(new THREE.CylinderGeometry(0.088, 0.085, 0.22, 20), mat('#ffffff', { roughness: 0.35 }));
  btLeg.position.y = 0.09;
  const btFoot = rbox(0.15, 0.1, 0.23, 0.045, mat('#ffffff', { roughness: 0.35 }));
  btFoot.position.set(0, -0.005, 0.035);
  const btRim = mesh(new THREE.TorusGeometry(0.088, 0.014, 8, 20), '#ffffff');
  btRim.rotation.x = Math.PI / 2; btRim.position.y = 0.2;
  boot.add(btLeg, btFoot, btRim);
  shoe.add(sneaker, flat, boot);
  pivot.add(leg, long, slim, shorts, shoe);
  body.add(pivot);
  legs2.push({ pivot, long, slim, shorts, sneaker, flat, boot, snUpper, flUpper, flStrap, btLeg, btFoot });
});
// hip piece for trousers
const hips = mesh(new THREE.CylinderGeometry(0.168, 0.165, 0.12, 28), mat('#ffffff'));
hips.position.y = 0.47;
body.add(hips);

// skirts for dresses (lathe profiles)
function lathe(points, material) {
  const g = new THREE.LatheGeometry(points.map(([r, y]) => new THREE.Vector2(r, y)), 48, Math.PI, Math.PI * 2);
  const m = new THREE.Mesh(g, material);
  m.castShadow = true; m.receiveShadow = true;
  return m;
}
const skirts = {};
const skirtProfiles = {
  gown: [[0.16, 0.6], [0.2, 0.5], [0.28, 0.35], [0.38, 0.18], [0.44, 0.08], [0.43, 0.05]],
  dots: [[0.16, 0.6], [0.21, 0.5], [0.29, 0.38], [0.35, 0.29], [0.34, 0.27]],
  tieredTop: [[0.16, 0.6], [0.22, 0.5], [0.3, 0.41], [0.29, 0.39]],
  tieredBottom: [[0.25, 0.45], [0.3, 0.38], [0.37, 0.28], [0.36, 0.26]],
};

// clothing materials built from the catalogue
function fabricTexture(item, kind) {
  return canvasTex([256, 256], (g, w, h) => {
    g.fillStyle = item.color; g.fillRect(0, 0, w, h);
    if (kind === 'shirt') {
      if (item.pattern === 'heart') { g.fillStyle = item.color2; heartPath(g, w / 2, h * 0.32, 60); }
      if (item.pattern === 'star') { g.fillStyle = item.color2; starPath(g, w / 2, h * 0.45, 40); }
      if (item.pattern === 'stripes') { g.fillStyle = item.color2; for (let y = 0; y < h; y += 42) g.fillRect(0, y, w, 16); }
    }
    if (kind === 'dress') {
      if (item.style === 'dots') {
        g.fillStyle = item.color2;
        for (let y = 0; y < 6; y++) for (let x = 0; x < 8; x++) { g.beginPath(); g.arc(x * 32 + (y % 2 ? 16 : 0) + 8, y * 44 + 16, 6, 0, Math.PI * 2); g.fill(); }
      }
      if (item.style === 'gown') {
        const grd = g.createLinearGradient(0, 0, 0, h);
        grd.addColorStop(0, item.color2); grd.addColorStop(1, item.color);
        g.fillStyle = grd; g.fillRect(0, 0, w, h);
        g.fillStyle = 'rgba(255,255,255,0.9)';
        for (let i = 0; i < 40; i++) starPath(g, (i * 71) % w, (i * 43) % h, 3 + (i % 3));
      }
      if (item.style === 'tiered') {
        g.fillStyle = item.color2;
        for (let x = 0; x < w; x += 24) { g.beginPath(); g.arc(x + 12, h, 12, Math.PI, 0); g.fill(); }
      }
    }
    if (kind === 'pants' && item.style !== 'slim') {
      g.strokeStyle = 'rgba(255,255,255,0.25)'; g.lineWidth = 3;
      g.setLineDash([8, 6]);
      g.beginPath(); g.moveTo(w * 0.25, 0); g.lineTo(w * 0.25, h); g.moveTo(w * 0.75, 0); g.lineTo(w * 0.75, h); g.stroke();
    }
  });
}
const shirtMats = OUTFITS.shirts.map((it) => new THREE.MeshStandardMaterial({ map: fabricTexture(it, 'shirt'), roughness: 0.85 }));
const shirtPlainMats = OUTFITS.shirts.map((it) => mat(it.pattern === 'stripes' ? it.color : it.color, { roughness: 0.85 }));
const pantsMats = OUTFITS.pants.map((it) => new THREE.MeshStandardMaterial({ map: fabricTexture(it, 'pants'), roughness: 0.8 }));
const dressMats = OUTFITS.dresses.map((it) => new THREE.MeshStandardMaterial({ map: fabricTexture(it, 'dress'), roughness: 0.7, side: THREE.DoubleSide }));
const dressBodiceMats = OUTFITS.dresses.map((it) => mat(it.style === 'gown' ? it.color2 : it.color, { roughness: 0.7 }));
const dressTrimMats = OUTFITS.dresses.map((it) => mat(it.color2, { roughness: 0.7, side: THREE.DoubleSide }));

OUTFITS.dresses.forEach((it, i) => {
  const grp = new THREE.Group();
  if (it.style === 'tiered') {
    grp.add(lathe(skirtProfiles.tieredTop, dressMats[i]));
    grp.add(lathe(skirtProfiles.tieredBottom, dressTrimMats[i]));
  } else {
    grp.add(lathe(skirtProfiles[it.style], dressMats[i]));
  }
  // waist sash
  const sash = mesh(new THREE.TorusGeometry(0.168, 0.022, 10, 32), it.style === 'gown' ? mat('#ffd23f', { metalness: 0.3, roughness: 0.4 }) : mat('#ffffff'));
  sash.rotation.x = Math.PI / 2;
  sash.position.y = 0.58;
  grp.add(sash);
  grp.visible = false;
  body.add(grp);
  skirts[i] = grp;
});
// tiara for the princess gown
const tiara = new THREE.Group();
const tiaraMat = mat('#ffd23f', { metalness: 0.5, roughness: 0.3 });
const tBand = mesh(new THREE.TorusGeometry(0.17, 0.014, 8, 32, Math.PI), tiaraMat);
tBand.rotation.x = -Math.PI / 2 + 0.35;
tiara.add(tBand);
[-0.1, 0, 0.1].forEach((x, i) => {
  const p = mesh(new THREE.ConeGeometry(0.025, i === 1 ? 0.09 : 0.06, 8), tiaraMat);
  p.position.set(x, 0.045, 0.15 - Math.abs(x) * 0.6);
  tiara.add(p);
});
const tGem = new THREE.Mesh(new THREE.OctahedronGeometry(0.025), new THREE.MeshStandardMaterial({ color: '#ff74a6', emissive: '#ff2a7a', emissiveIntensity: 0.5 }));
tGem.position.set(0, 0.025, 0.17);
tiara.add(tGem);
tiara.position.set(0, 0.255, 0.04); tiara.rotation.x = -0.25;
tiara.visible = false;
head.add(tiara);

function applyOutfit() {
  const d = outfit.dress;
  const wearingDress = d >= 0;
  const shirtM = shirtMats[outfit.shirt];
  torso.material = wearingDress ? dressBodiceMats[d] : shirtM;
  torsoTopCap.material = wearingDress ? dressBodiceMats[d] : shirtPlainMats[outfit.shirt];
  arms.forEach((a) => {
    a.sleeve.visible = !wearingDress;
    a.sleeve.material = shirtPlainMats[outfit.shirt];
    a.puff.visible = wearingDress;
    if (wearingDress) a.puff.material = dressBodiceMats[d];
  });
  Object.entries(skirts).forEach(([i, g]) => { g.visible = wearingDress && Number(i) === d; });
  tiara.visible = wearingDress && OUTFITS.dresses[d].style === 'gown';
  const p = OUTFITS.pants[outfit.pants];
  hips.visible = !wearingDress;
  hips.material = pantsMats[outfit.pants];
  const sh = OUTFITS.shoes[outfit.shoes];
  legs2.forEach((l) => {
    l.long.visible = !wearingDress && p.style === 'long';
    l.slim.visible = !wearingDress && p.style === 'slim';
    l.shorts.visible = !wearingDress && p.style === 'shorts';
    l.long.material = l.slim.material = l.shorts.material = pantsMats[outfit.pants];
    l.sneaker.visible = sh.style === 'sneaker';
    l.flat.visible = sh.style === 'flat';
    l.boot.visible = sh.style === 'boot';
    const sm = mat(sh.color, { roughness: sh.style === 'sneaker' ? 0.7 : 0.3, metalness: sh.style === 'flat' ? 0.25 : 0 });
    l.snUpper.material = sm; l.flUpper.material = sm; l.flStrap.material = sm; l.btLeg.material = sm; l.btFoot.material = sm;
  });
}

const START_POS = new THREE.Vector3(0.45, 0, 0.75);
const CLOSET_SPOT = new THREE.Vector3(CLOSET_FRONT_X + 0.62, 0, closet.position.z);
const VANITY_SPOT = new THREE.Vector3(VANITY_FRONT_X + 0.55, 0, vanity.position.z);
girl.position.copy(START_POS);
girl.rotation.y = 0.55;
girl.scale.setScalar(1.08);
room.add(girl);
// soft blob shadow under the girl (helps her feel grounded)
const blob = new THREE.Mesh(new THREE.CircleGeometry(0.32, 32), new THREE.MeshBasicMaterial({ color: '#5a3d6b', transparent: true, opacity: 0.18, depthWrite: false }));
blob.rotation.x = -Math.PI / 2;
blob.position.y = 0.015;
room.add(blob);
applyOutfit();
applyHair();

// ---------------------------------------------------------------------------
// Sparkles
// ---------------------------------------------------------------------------
const sparkleTex = canvasTex([64, 64], (g, w) => {
  g.fillStyle = '#ffffff';
  starPath(g, w / 2, w / 2, 28);
});
const sparkles = [];
const sparkleCols = ['#ffd23f', '#ff9ec4', '#b8f0ff', '#ffffff', '#d6c2ff'];
function burst(center, count = 26) {
  for (let i = 0; i < count; i++) {
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: sparkleTex, color: sparkleCols[i % sparkleCols.length], transparent: true, depthWrite: false }));
    const a = Math.random() * Math.PI * 2;
    const up = 0.6 + Math.random() * 1.6;
    s.position.copy(center).add(new THREE.Vector3(Math.cos(a) * 0.15, Math.random() * 0.9, Math.sin(a) * 0.15));
    s.userData = { v: new THREE.Vector3(Math.cos(a) * (0.6 + Math.random()), up, Math.sin(a) * (0.6 + Math.random())), life: 0, max: 0.7 + Math.random() * 0.5, size: 0.08 + Math.random() * 0.08 };
    s.scale.setScalar(s.userData.size);
    room.add(s);
    sparkles.push(s);
  }
}
function updateSparkles(dt) {
  for (let i = sparkles.length - 1; i >= 0; i--) {
    const s = sparkles[i];
    const u = s.userData;
    u.life += dt;
    u.v.y -= 1.6 * dt;
    s.position.addScaledVector(u.v, dt);
    u.v.multiplyScalar(0.96);
    const k = u.life / u.max;
    s.material.opacity = 1 - k;
    s.material.rotation += dt * 3;
    s.scale.setScalar(u.size * (1 + Math.sin(k * Math.PI) * 0.6));
    if (u.life >= u.max) { room.remove(s); s.material.dispose(); sparkles.splice(i, 1); }
  }
}

// ---------------------------------------------------------------------------
// Tiny tween system
// ---------------------------------------------------------------------------
const tweens = [];
const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
function tween(dur, fn, e = ease) {
  return new Promise((resolve) => tweens.push({ t: 0, dur, fn, e, resolve }));
}
function updateTweens(dt) {
  for (let i = tweens.length - 1; i >= 0; i--) {
    const tw = tweens[i];
    tw.t = Math.min(tw.t + dt, tw.dur);
    tw.fn(tw.e(tw.t / tw.dur));
    if (tw.t >= tw.dur) { tweens.splice(i, 1); tw.resolve(); }
  }
}
const wait = (s) => tween(s, () => {});
function angleLerp(a, b, t) {
  let d = ((b - a + Math.PI) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2) - Math.PI;
  return a + d * t;
}

// ---------------------------------------------------------------------------
// Camera framing (with view offset so the girl stays clear of the panel)
// ---------------------------------------------------------------------------
const view = { offX: 0, offY: 0 };
let W = 1, H = 1;
function panelSize() {
  const landscape = W >= H * 1.05;
  return landscape ? { x: Math.min(430, W * 0.42), y: 0 } : { x: 0, y: Math.min(H * 0.46, 470) };
}
function resize() {
  W = window.innerWidth; H = window.innerHeight;
  renderer.setSize(W, H, false);
  camera.aspect = W / H;
  homeDistance = W / H < 1 ? 16.2 : 12.2;
  controls.minDistance = 4;
  controls.maxDistance = homeDistance + 2;
  applyView();
}
function applyView() {
  if (view.offX || view.offY) camera.setViewOffset(W, H, view.offX, view.offY, W, H);
  else camera.clearViewOffset();
  camera.updateProjectionMatrix();
}
window.addEventListener('resize', () => { resize(); });
resize();
camera.position.copy(HOME_TARGET).addScaledVector(HOME_DIR, homeDistance);
controls.update();

function flyCamera(toPos, toTarget, dur, panelOpen) {
  const fromPos = camera.position.clone();
  const fromTarget = controls.target.clone();
  const fromOff = { ...view };
  const ps = panelSize();
  const toOff = panelOpen ? { offX: ps.x / 2, offY: ps.y / 2 } : { offX: 0, offY: 0 };
  return tween(dur, (k) => {
    camera.position.lerpVectors(fromPos, toPos, k);
    controls.target.lerpVectors(fromTarget, toTarget, k);
    view.offX = fromOff.offX + (toOff.offX - fromOff.offX) * k;
    view.offY = fromOff.offY + (toOff.offY - fromOff.offY) * k;
    applyView();
  });
}

// ---------------------------------------------------------------------------
// Girl behaviours
// ---------------------------------------------------------------------------
let walking = false;
let walkPhase = 0;
// --- Navigation: a 10 cm grid over the floor with furniture blocked out, A* + path smoothing
const NAV = { cell: 0.1, n: 60, origin: -ROOM };
const navBlocked = new Uint8Array(NAV.n * NAV.n);
const GIRL_PAD = 0.22;
// furniture footprints in world x/z: [minX, maxX, minZ, maxZ]
const OBSTACLES = [
  [1.1, 2.6, -3.0, -0.68],      // bed
  [0.36, 1.0, -3.0, -2.35],     // bedside table
  [-3.0, -2.55, -2.82, -1.88],  // bookshelf
  [-3.0, -2.34, -1.85, -0.45],  // closet
  [-3.0, -2.48, -0.37, 0.67],   // dressing table
  [-2.72, -2.05, 0.88, 2.22],   // toy box + toys
  [-2.82, -2.38, 2.33, 2.77],   // plant
  [1.72, 2.58, 1.42, 2.28],     // bean bag
];
(function buildNav() {
  for (let j = 0; j < NAV.n; j++) for (let i = 0; i < NAV.n; i++) {
    const x = NAV.origin + (i + 0.5) * NAV.cell;
    const z = NAV.origin + (j + 0.5) * NAV.cell;
    let b = x < -ROOM + 0.3 || z < -ROOM + 0.3 || x > ROOM - 0.22 || z > ROOM - 0.22;
    for (const [x0, x1, z0, z1] of OBSTACLES) {
      if (x > x0 - GIRL_PAD && x < x1 + GIRL_PAD && z > z0 - GIRL_PAD && z < z1 + GIRL_PAD) { b = true; break; }
    }
    navBlocked[j * NAV.n + i] = b ? 1 : 0;
  }
})();
const clampI = (v) => Math.max(0, Math.min(NAV.n - 1, v));
const cellOf = (v) => [clampI(Math.floor((v.x - NAV.origin) / NAV.cell)), clampI(Math.floor((v.z - NAV.origin) / NAV.cell))];
const cellCenter = (i, j) => new THREE.Vector3(NAV.origin + (i + 0.5) * NAV.cell, 0, NAV.origin + (j + 0.5) * NAV.cell);
const isFree = (i, j) => i >= 0 && j >= 0 && i < NAV.n && j < NAV.n && !navBlocked[j * NAV.n + i];
function nearestFree(i, j) {
  if (isFree(i, j)) return [i, j];
  for (let r = 1; r < NAV.n; r++) {
    let best = null, bestD = Infinity;
    for (let dj = -r; dj <= r; dj++) for (let di = -r; di <= r; di++) {
      if (Math.max(Math.abs(di), Math.abs(dj)) !== r || !isFree(i + di, j + dj)) continue;
      const d = di * di + dj * dj;
      if (d < bestD) { bestD = d; best = [i + di, j + dj]; }
    }
    if (best) return best;
  }
  return [i, j];
}
function lineFree(a, b) {
  const d = a.distanceTo(b);
  const steps = Math.ceil(d / 0.04);
  for (let k = 0; k <= steps; k++) {
    const t = k / Math.max(steps, 1);
    const [i, j] = cellOf({ x: a.x + (b.x - a.x) * t, z: a.z + (b.z - a.z) * t });
    if (!isFree(i, j)) return false;
  }
  return true;
}
function findPath(fromV, toV) {
  const [si, sj] = nearestFree(...cellOf(fromV));
  const [gi, gj] = nearestFree(...cellOf(toV));
  const goal = isFree(...cellOf(toV)) ? new THREE.Vector3(toV.x, 0, toV.z) : cellCenter(gi, gj);
  const N = NAV.n, start = sj * N + si, end = gj * N + gi;
  const g = new Float32Array(N * N).fill(Infinity);
  const came = new Int32Array(N * N).fill(-1);
  const closed = new Uint8Array(N * N);
  const open = [[0, start]];
  g[start] = 0;
  const h = (c) => Math.hypot((c % N) - gi, Math.floor(c / N) - gj);
  while (open.length) {
    let bi = 0;
    for (let k = 1; k < open.length; k++) if (open[k][0] < open[bi][0]) bi = k;
    const [, cur] = open.splice(bi, 1)[0];
    if (cur === end) break;
    if (closed[cur]) continue;
    closed[cur] = 1;
    const ci = cur % N, cj = Math.floor(cur / N);
    for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) {
      if (!di && !dj) continue;
      const ni = ci + di, nj = cj + dj;
      if (!isFree(ni, nj) || (di && dj && (!isFree(ci + di, cj) || !isFree(ci, cj + dj)))) continue;
      const nc = nj * N + ni;
      const ng = g[cur] + (di && dj ? 1.4142 : 1);
      if (ng < g[nc]) { g[nc] = ng; came[nc] = cur; open.push([ng + h(nc), nc]); }
    }
  }
  if (start !== end && came[end] < 0) return [];
  const cells = [];
  for (let c = end; c !== -1 && c !== start; c = came[c]) cells.push(c);
  cells.reverse();
  const raw = cells.map((c) => cellCenter(c % N, Math.floor(c / N)));
  raw.push(goal);
  // string-pull: keep only the waypoints needed to get around things
  const out = [];
  let from = new THREE.Vector3(fromV.x, 0, fromV.z);
  let k = 0;
  while (k < raw.length) {
    let far = k;
    for (let m = raw.length - 1; m > k; m--) if (lineFree(from, raw[m])) { far = m; break; }
    out.push(raw[far]);
    from = raw[far];
    k = far + 1;
  }
  return out;
}

let walkState = null; // { path, speed, resolve }
function walkTo(target, speed = 1.45) {
  if (walkState) { walkState.resolve(false); walkState = null; }
  const path = findPath(girl.position, target);
  return new Promise((resolve) => {
    if (!path.length) { resolve(true); return; }
    walkState = { path, speed, resolve };
  });
}
function updateWalk(dt) {
  walking = !!walkState;
  if (!walkState) return;
  const wp = walkState.path[0];
  const dx = wp.x - girl.position.x, dz = wp.z - girl.position.z;
  const d = Math.hypot(dx, dz);
  if (d > 0.001) girl.rotation.y = angleLerp(girl.rotation.y, Math.atan2(dx, dz), Math.min(1, dt * 10));
  const step = walkState.speed * dt;
  if (d <= step) {
    girl.position.x = wp.x; girl.position.z = wp.z;
    walkState.path.shift();
    if (!walkState.path.length) { const r = walkState.resolve; walkState = null; walking = false; r(true); }
  } else {
    girl.position.x += (dx / d) * step;
    girl.position.z += (dz / d) * step;
  }
}

// little ring that pops where you tap
const markerMat = new THREE.MeshBasicMaterial({ color: '#ff74a6', transparent: true, depthWrite: false });
const marker = new THREE.Mesh(new THREE.RingGeometry(0.13, 0.19, 40), markerMat);
marker.rotation.x = -Math.PI / 2;
marker.visible = false;
room.add(marker);
function showMarker(p) {
  marker.position.set(p.x, 0.025, p.z);
  marker.visible = true;
  tween(0.7, (k) => { marker.scale.setScalar(0.6 + k * 0.8); markerMat.opacity = 1 - k; }, (t) => t).then(() => { if (markerMat.opacity <= 0.01) marker.visible = false; });
}

async function turnTo(angle, dur = 0.35) {
  const s = girl.rotation.y;
  await tween(dur, (k) => { girl.rotation.y = angleLerp(s, angle, k); });
}
async function hop() {
  await tween(0.32, (k) => { body.position.y = Math.sin(k * Math.PI) * 0.16; }, (t) => t);
}
async function twirl() {
  const s = girl.rotation.y;
  await tween(0.75, (k) => {
    girl.rotation.y = s + k * Math.PI * 2;
    body.position.y = Math.sin(k * Math.PI) * 0.12;
  });
  girl.rotation.y = s;
}

// ---------------------------------------------------------------------------
// UI: wardrobe panel
// ---------------------------------------------------------------------------
const ui = {
  panel: document.getElementById('wardrobe'),
  tabs: document.getElementById('tabs'),
  grid: document.getElementById('items'),
  done: document.getElementById('done'),
  title: document.getElementById('panelTitle'),
};
let panelMode = 'closet'; // 'closet' | 'hair'
const TABS = [
  { key: 'shirts', label: 'Tops', icon: 'shirt' },
  { key: 'pants', label: 'Pants', icon: 'pants' },
  { key: 'dresses', label: 'Dresses', icon: 'dress' },
  { key: 'shoes', label: 'Shoes', icon: 'shoe' },
];
let activeTab = 'shirts';

function svgFor(kind, item) {
  const c = item ? item.color : '#ffffff';
  const c2 = item && item.color2 ? item.color2 : '#ffffff';
  const stroke = 'rgba(60,30,80,0.18)';
  if (kind === 'shirt') {
    let deco = '';
    if (item && item.pattern === 'heart') deco = `<path d="M50 44 C50 38 41 36 41 43 C41 49 50 54 50 58 C50 54 59 49 59 43 C59 36 50 38 50 44Z" fill="${c2}"/>`;
    if (item && item.pattern === 'star') deco = `<polygon points="50,36 54,46 65,46 56,53 59,64 50,57 41,64 44,53 35,46 46,46" fill="${c2}"/>`;
    if (item && item.pattern === 'stripes') deco = [40, 54, 68, 82].map((y) => `<rect x="30" y="${y}" width="40" height="6" fill="${c2}"/>`).join('');
    return `<svg viewBox="0 0 100 100"><path d="M34 14 L42 10 Q50 20 58 10 L66 14 L88 32 L76 46 L70 40 L70 90 L30 90 L30 40 L24 46 L12 32 Z" fill="${c}" stroke="${stroke}" stroke-width="2" stroke-linejoin="round"/>${deco}</svg>`;
  }
  if (kind === 'pants') {
    const st = item ? item.style : 'long';
    if (st === 'shorts') return `<svg viewBox="0 0 100 100"><path d="M24 22 H76 L84 66 H58 L50 44 L42 66 H16 Z" fill="${c}" stroke="${stroke}" stroke-width="2" stroke-linejoin="round"/><rect x="24" y="22" width="52" height="7" fill="rgba(0,0,0,0.12)"/></svg>`;
    if (st === 'slim') return `<svg viewBox="0 0 100 100"><path d="M32 8 H68 L68 92 H54 L50 36 L46 92 H32 Z" fill="${c}" stroke="${stroke}" stroke-width="2" stroke-linejoin="round"/><rect x="32" y="8" width="36" height="6" fill="rgba(0,0,0,0.12)"/></svg>`;
    return `<svg viewBox="0 0 100 100"><path d="M27 8 H73 L78 92 H56 L50 38 L44 92 H22 Z" fill="${c}" stroke="${stroke}" stroke-width="2" stroke-linejoin="round"/><rect x="27" y="8" width="46" height="7" fill="rgba(0,0,0,0.12)"/><path d="M40 15 v14 M60 15 v14" stroke="rgba(255,255,255,0.5)" stroke-width="2" stroke-dasharray="3 3"/></svg>`;
  }
  if (kind === 'dress') {
    let deco = '';
    const st = item ? item.style : 'gown';
    if (st === 'dots') deco = [[38, 60], [52, 70], [64, 58], [44, 80], [60, 82], [30, 80], [72, 76]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="3.5" fill="${c2}"/>`).join('');
    if (st === 'gown') deco = `<rect x="36" y="38" width="28" height="5" rx="2" fill="#ffd23f"/>` + [[40, 60], [58, 66], [48, 78], [30, 84], [68, 84]].map(([x, y]) => `<polygon points="${x},${y - 4} ${x + 1.5},${y - 1} ${x + 4},${y} ${x + 1.5},${y + 1} ${x},${y + 4} ${x - 1.5},${y + 1} ${x - 4},${y} ${x - 1.5},${y - 1}" fill="#fff"/>`).join('');
    if (st === 'tiered') deco = `<path d="M22 70 Q30 64 38 70 Q46 64 54 70 Q62 64 70 70 Q78 64 82 70 L90 92 H10 Z" fill="${c2}"/>`;
    const hem = st === 'gown' ? 'H8' : 'H14';
    const bottom = st === 'gown' ? '94' : '88';
    return `<svg viewBox="0 0 100 100"><path d="M38 8 L44 8 Q50 16 56 8 L62 8 L64 38 Q72 46 ${st === 'gown' ? 92 : 86} ${bottom} ${hem} Q28 46 36 38 Z" fill="${c}" stroke="${stroke}" stroke-width="2" stroke-linejoin="round"/>${deco}</svg>`;
  }
  // shoes
  const st = item ? item.style : 'sneaker';
  if (st === 'boot') return `<svg viewBox="0 0 100 100"><path d="M30 12 H60 V54 Q84 56 88 70 V80 H30 Z" fill="${c}" stroke="${stroke}" stroke-width="2" stroke-linejoin="round"/><rect x="26" y="80" width="64" height="8" rx="3" fill="#5b4a3a"/><rect x="28" y="10" width="34" height="7" rx="3" fill="rgba(255,255,255,0.6)"/></svg>`;
  if (st === 'flat') return `<svg viewBox="0 0 100 100"><path d="M12 70 Q14 52 34 54 Q56 60 82 58 Q92 62 90 74 H12 Z" fill="${c}" stroke="${stroke}" stroke-width="2" stroke-linejoin="round"/><path d="M34 56 Q48 40 62 58" stroke="${c}" stroke-width="5" fill="none"/><polygon points="72,58 76,54 80,58 76,62" fill="#fff"/><rect x="10" y="74" width="82" height="5" rx="2" fill="rgba(0,0,0,0.25)"/><g fill="#fff"><circle cx="30" cy="64" r="1.6"/><circle cx="46" cy="66" r="1.6"/><circle cx="60" cy="66" r="1.6"/></g></svg>`;
  return `<svg viewBox="0 0 100 100"><path d="M12 64 Q14 40 32 40 L48 46 Q62 52 80 54 Q92 56 92 68 L92 72 H12 Z" fill="${c}" stroke="${stroke}" stroke-width="2" stroke-linejoin="round"/><rect x="10" y="72" width="84" height="10" rx="4" fill="#ffffff" stroke="${stroke}" stroke-width="2"/><path d="M40 46 L50 56 M46 44 L56 54" stroke="#fff" stroke-width="3" stroke-linecap="round"/></svg>`;
}

function hairSvg(styleId, color) {
  const skin = '#f6c9a6';
  const pink = '#ff74a6';
  const bow = (x, y) => `<g fill="${pink}"><ellipse cx="${x - 6}" cy="${y}" rx="7" ry="5"/><ellipse cx="${x + 6}" cy="${y}" rx="7" ry="5"/><circle cx="${x}" cy="${y}" r="3.5"/></g>`;
  let back = '';
  let extra = '';
  if (styleId === 'pigtails') {
    back = `<ellipse cx="17" cy="56" rx="11" ry="14" fill="${color}"/><ellipse cx="83" cy="56" rx="11" ry="14" fill="${color}"/><ellipse cx="14" cy="74" rx="7" ry="9" fill="${color}"/><ellipse cx="86" cy="74" rx="7" ry="9" fill="${color}"/>`;
    extra = bow(23, 42) + bow(77, 42);
  }
  if (styleId === 'ponytail') {
    back = `<path d="M66 24 Q92 22 92 46 Q94 66 84 84 Q80 70 80 56 Q78 40 66 34 Z" fill="${color}"/>`;
    extra = bow(76, 25);
  }
  if (styleId === 'short') back = `<path d="M20 52 Q20 20 50 20 Q80 20 80 52 L82 68 Q74 74 68 66 L32 66 Q26 74 18 68 Z" fill="${color}"/>`;
  if (styleId === 'long') back = `<path d="M22 50 Q22 18 50 18 Q78 18 78 50 L86 94 Q74 98 66 90 L34 90 Q26 98 14 94 Z" fill="${color}"/>`;
  return `<svg viewBox="0 0 100 100">${back}
    <rect x="44" y="70" width="12" height="12" fill="${skin}"/>
    <path d="M28 96 Q30 80 50 80 Q70 80 72 96 Z" fill="#ffb3d1"/>
    <circle cx="50" cy="52" r="24" fill="${skin}"/>
    <path d="M25 50 Q24 24 50 24 Q76 24 75 50 Q68 38 58 40 Q52 33 45 40 Q34 37 25 50 Z" fill="${color}"/>
    <ellipse cx="41" cy="55" rx="3" ry="3.8" fill="#2a1a22"/><ellipse cx="59" cy="55" rx="3" ry="3.8" fill="#2a1a22"/>
    <circle cx="35" cy="62" r="4" fill="#ff8fae" opacity="0.6"/><circle cx="65" cy="62" r="4" fill="#ff8fae" opacity="0.6"/>
    <path d="M44 64 Q50 69 56 64" stroke="#c94a5e" stroke-width="2.5" fill="none" stroke-linecap="round"/>${extra}</svg>`;
}
function renderHair() {
  ui.tabs.innerHTML = '';
  HAIR.colors.forEach((c, i) => {
    const b = document.createElement('button');
    b.className = 'swatch' + (outfit.hairColor === i ? ' active' : '');
    b.style.setProperty('--c', c.color);
    b.setAttribute('aria-label', c.name);
    b.innerHTML = '<span class="dot"></span>';
    b.addEventListener('click', () => chooseHair('color', i));
    ui.tabs.appendChild(b);
  });
  const col = HAIR.colors[outfit.hairColor].color;
  ui.grid.innerHTML = '';
  HAIR.styles.forEach((st, i) => {
    const b = document.createElement('button');
    b.className = 'item' + (outfit.hair === i ? ' selected' : '');
    b.style.setProperty('--c', '#ffb3d1');
    b.innerHTML = `<div class="art">${hairSvg(st.id, col)}</div><div class="name">${st.name}</div><div class="tick">✓</div>`;
    b.addEventListener('click', () => chooseHair('style', i));
    ui.grid.appendChild(b);
  });
}
function chooseHair(kind, i) {
  if (kind === 'color') outfit.hairColor = i; else outfit.hair = i;
  applyHair();
  saveOutfit();
  renderHair();
  burst(girl.position.clone().add(new THREE.Vector3(0, 1.1, 0)), 16);
  hop();
}
function renderPanel() {
  ui.panel.classList.toggle('hair', panelMode === 'hair');
  ui.title.textContent = panelMode === 'hair' ? 'My Hair' : 'My Closet';
  if (panelMode === 'hair') renderHair(); else { renderTabs(); renderItems(); }
}

function isSelected(tab, i) {
  if (tab === 'dresses') return outfit.dress === i;
  if (tab === 'shirts') return outfit.dress < 0 && outfit.shirt === i;
  if (tab === 'pants') return outfit.dress < 0 && outfit.pants === i;
  return outfit.shoes === i;
}
function renderTabs() {
  ui.tabs.innerHTML = '';
  TABS.forEach((t) => {
    const b = document.createElement('button');
    b.className = 'tab' + (t.key === activeTab ? ' active' : '');
    b.innerHTML = `<span class="tab-icon">${svgFor(t.icon, null)}</span><span>${t.label}</span>`;
    b.addEventListener('click', () => { activeTab = t.key; renderTabs(); renderItems(); });
    ui.tabs.appendChild(b);
  });
}
function renderItems() {
  const kind = TABS.find((t) => t.key === activeTab).icon;
  ui.grid.innerHTML = '';
  OUTFITS[activeTab].forEach((item, i) => {
    const b = document.createElement('button');
    b.className = 'item' + (isSelected(activeTab, i) ? ' selected' : '');
    b.style.setProperty('--c', item.color);
    b.innerHTML = `<div class="art">${svgFor(kind, item)}</div><div class="name">${item.name}</div><div class="tick">✓</div>`;
    b.addEventListener('click', () => choose(activeTab, i));
    ui.grid.appendChild(b);
  });
}
function choose(tab, i) {
  if (tab === 'dresses') outfit.dress = i;
  if (tab === 'shirts') { outfit.shirt = i; outfit.dress = -1; }
  if (tab === 'pants') { outfit.pants = i; outfit.dress = -1; }
  if (tab === 'shoes') outfit.shoes = i;
  applyOutfit();
  saveOutfit();
  renderItems();
  burst(girl.position.clone().add(new THREE.Vector3(0, 0.05, 0)), 16);
  hop();
}

// ---------------------------------------------------------------------------
// Interaction flow
// ---------------------------------------------------------------------------
let state = 'idle';
let doorAmount = 0;
function setDoors(k) {
  doorAmount = k;
  doorL.rotation.y = k * 1.85;
  doorR.rotation.y = -k * 1.85;
}
// Each place you can use: where she stands, which way she faces, how the camera frames her
const STATIONS = {
  closet: {
    spot: CLOSET_SPOT, face: -Math.PI / 2, mode: 'closet', frameH: 2.05, targetY: 0.74,
    async arrive() {
      await tween(0.7, (k) => setDoors(k));
      burst(new THREE.Vector3(CLOSET_FRONT_X + 0.1, 1.2, closet.position.z), 30);
    },
    leave() { tween(0.6, (k) => setDoors(1 - k)); },
  },
  vanity: {
    spot: VANITY_SPOT, face: -Math.PI / 2, mode: 'hair', frameH: 1.75, targetY: 0.9,
    async arrive() {
      await tween(0.5, (k) => { bulbMats.forEach((m) => { m.emissiveIntensity = 0.7 + k * 1.3; }); });
      burst(new THREE.Vector3(VANITY_FRONT_X - 0.1, VT_H + 0.6, vanity.position.z), 30);
    },
    leave() { tween(0.6, (k) => { bulbMats.forEach((m) => { m.emissiveIntensity = 2 - k * 1.3; }); }); },
  },
};
let activeStation = null;
async function openStation(name) {
  if (state !== 'idle') return;
  const st = STATIONS[name];
  activeStation = st;
  state = 'busy';
  controls.enabled = false;
  const camGoal = st.spot.clone().add(new THREE.Vector3(3.3, 1.75, 2.6));
  const camTarget = st.spot.clone().add(new THREE.Vector3(-0.35, 0.85, 0));
  flyCamera(camGoal, camTarget, 1.6, false);
  await walkTo(st.spot);
  await turnTo(st.face);
  await st.arrive();
  await wait(0.25);
  // turn to face the camera and show the panel
  const faceCam = Math.atan2(camera.position.x - girl.position.x, camera.position.z - girl.position.z);
  turnTo(faceCam, 0.45);
  const ps = panelSize();
  const freeH = (H - ps.y) / H;
  const freeW = ((W - ps.x) / W) * camera.aspect;
  const halfTan = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
  const dist = Math.max(st.frameH / (2 * halfTan * freeH), 1.25 / (2 * halfTan * freeW));
  const lookTarget = st.spot.clone().add(new THREE.Vector3(-0.1, st.targetY, 0));
  const lookPos = lookTarget.clone().addScaledVector(new THREE.Vector3(2.2, 0.75, 2.1).normalize(), dist);
  panelMode = st.mode;
  if (st.mode === 'closet') activeTab = outfit.dress >= 0 ? 'dresses' : 'shirts';
  renderPanel();
  ui.panel.classList.add('open');
  await flyCamera(lookPos, lookTarget, 0.9, true);
  const faceCam2 = Math.atan2(camera.position.x - girl.position.x, camera.position.z - girl.position.z);
  await turnTo(faceCam2, 0.2);
  state = 'panel';
}
async function closeStation() {
  if (state !== 'panel') return;
  state = 'busy';
  ui.panel.classList.remove('open');
  const homePos = HOME_TARGET.clone().addScaledVector(HOME_DIR, homeDistance);
  flyCamera(homePos, HOME_TARGET.clone(), 1.4, false);
  if (activeStation) activeStation.leave();
  await twirl();
  burst(girl.position.clone().add(new THREE.Vector3(0, 0.3, 0)), 36);
  const faceHome = Math.atan2(homePos.x - girl.position.x, homePos.z - girl.position.z);
  await turnTo(faceHome, 0.4);
  controls.enabled = true;
  activeStation = null;
  state = 'idle';
}
const openCloset = () => openStation('closet');
const openVanity = () => openStation('vanity');
const closeCloset = closeStation;
ui.done.addEventListener('click', closeStation);

// tap detection (ignore drags used for rotating the camera)
const raycaster = new THREE.Raycaster();
const pointer = new THREE.Vector2();
let downAt = null;
canvas.addEventListener('pointerdown', (e) => { downAt = { x: e.clientX, y: e.clientY, t: performance.now() }; });
canvas.addEventListener('pointerup', (e) => {
  if (!downAt) return;
  const moved = Math.hypot(e.clientX - downAt.x, e.clientY - downAt.y);
  const quick = performance.now() - downAt.t < 600;
  downAt = null;
  if (moved > 12 || !quick) return;
  const rect = canvas.getBoundingClientRect();
  pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
  pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
  raycaster.setFromCamera(pointer, camera);
  if (state !== 'idle') return;
  // bubbles float on top of everything, so they win even when something is in front of them
  const badgeHit = raycaster.intersectObjects([badge, vanityBadge], false)[0];
  if (badgeHit) { if (badgeHit.object === badge) openCloset(); else openVanity(); return; }
  const hits = raycaster.intersectObjects([room], true).filter((h) => h.object !== marker && h.object.visible && !h.object.isLine);
  const isIn = (o, things) => { for (; o; o = o.parent) if (things.includes(o)) return true; return false; };
  if (hits.length && isIn(hits[0].object, [closet, badge, glow])) { openCloset(); return; }
  if (hits.length && isIn(hits[0].object, [vanity, vanityBadge, vanityGlow])) { openVanity(); return; }
  // otherwise walk to where the tap meets the floor
  const p = new THREE.Vector3();
  if (!raycaster.ray.intersectPlane(new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), p)) return;
  p.x = Math.max(-ROOM, Math.min(ROOM, p.x));
  p.z = Math.max(-ROOM, Math.min(ROOM, p.z));
  const [fi, fj] = nearestFree(...cellOf(p));
  const dest = isFree(...cellOf(p)) ? p : cellCenter(fi, fj);
  showMarker(dest);
  walkTo(dest);
});

// ---------------------------------------------------------------------------
// Main loop
// ---------------------------------------------------------------------------
let lastT = performance.now();
let blinkTimer = 2.5;
let elapsed = 0;
const closetPulseMat = doorMat;
function tick() {
  const now = performance.now(); const dt = Math.min((now - lastT) / 1000, 0.05); lastT = now;
  elapsed += dt;
  updateTweens(dt);
  updateSparkles(dt);

  updateWalk(dt);
  // walking / idle animation
  if (walking) {
    walkPhase += dt * 9;
    const sw = Math.sin(walkPhase);
    legs2[0].pivot.rotation.x = sw * 0.55;
    legs2[1].pivot.rotation.x = -sw * 0.55;
    arms[0].pivot.rotation.x = -sw * 0.5;
    arms[1].pivot.rotation.x = sw * 0.5;
    body.position.y = Math.abs(Math.cos(walkPhase)) * 0.04;
  } else {
    legs2.forEach((l) => { l.pivot.rotation.x *= 0.8; });
    arms.forEach((a, i) => {
      a.pivot.rotation.x *= 0.85;
      a.pivot.rotation.z = a.side * (0.18 + Math.sin(elapsed * 1.6 + i) * 0.03);
    });
    torso.scale.set(1 + Math.sin(elapsed * 2.2) * 0.012, 1, 1 + Math.sin(elapsed * 2.2) * 0.012);
    head.rotation.z = Math.sin(elapsed * 0.9) * 0.05;
    head.rotation.y = Math.sin(elapsed * 0.6) * 0.08;
  }
  // blinking
  blinkTimer -= dt;
  const blink = blinkTimer < 0.12 ? 0.12 : 1;
  eyes.forEach((e) => { e.scale.y = blink; });
  if (blinkTimer < 0) blinkTimer = 2 + Math.random() * 3;

  blob.position.set(girl.position.x, 0.015, girl.position.z);
  blob.scale.setScalar(1 - body.position.y * 1.2);

  // closet invitation
  const inviting = state === 'idle';
  badge.visible = inviting;
  glow.visible = inviting;
  badge.position.y = CL_H + 0.95 + Math.sin(elapsed * 2.4) * 0.08;
  glow.material.opacity = 0.55 + Math.sin(elapsed * 2.4) * 0.35;
  closetPulseMat.emissive = closetPulseMat.emissive || new THREE.Color();
  closetPulseMat.emissive.set('#ff7ab8');
  closetPulseMat.emissiveIntensity = inviting ? 0.12 + Math.sin(elapsed * 2.4) * 0.1 : 0;
  vanityBadge.visible = inviting;
  vanityGlow.visible = inviting;
  vanityBadge.position.y = VANITY_BADGE_Y + Math.sin(elapsed * 2.4 + 1.2) * 0.08;
  vanityGlow.material.opacity = 0.55 + Math.sin(elapsed * 2.4 + 1.2) * 0.35;
  mirrorFrameMat.emissive.set('#ff7ab8');
  mirrorFrameMat.emissiveIntensity = inviting ? 0.12 + Math.sin(elapsed * 2.4 + 1.2) * 0.1 : 0;

  // swinging hair
  const swingSpeed = walking ? 9 : 1.6;
  swingers.forEach((sw) => {
    const amp = walking ? sw.amp : sw.amp * 0.25;
    sw.obj.rotation[sw.axis] = sw.base + Math.sin(elapsed * swingSpeed + sw.phase) * amp;
  });

  // twinkling fairy lights
  fairy.children.forEach((b, i) => { if (b.isMesh) b.scale.setScalar(0.85 + Math.sin(elapsed * 3 + i * 1.7) * 0.25); });

  if (controls.enabled) controls.update();
  else camera.lookAt(controls.target);
  renderer.render(scene, camera);
  requestAnimationFrame(tick);
}
renderTabs();
renderItems();
document.getElementById('loading').classList.add('gone');
tick();

// expose a tiny hook for automated testing
window.__milasRoom = { openCloset, closeCloset, openVanity, closeStation, choose, chooseHair, outfit, findPath: (a, b) => findPath(new THREE.Vector3(a[0], 0, a[1]), new THREE.Vector3(b[0], 0, b[1])).map((v) => [+v.x.toFixed(2), +v.z.toFixed(2)]), get pos() { return [girl.position.x, girl.position.z]; }, get state() { return state; } };
