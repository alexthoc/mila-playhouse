// The fridge. She walks over, the door swings open with a cold sparkle, and the snack panel shows
// cereal, a sandwich, a steak and nachos (nachos are a shop treat: 1 coin to unlock). Tap one: the door shuts, she lifts it to her mouth and takes three
// bites, then a green smiley floats up over her head. Stands with its back against a wall, facing +x.
import * as THREE from 'three';
import { mat, mesh, rbox, canvasTex, heartPath, starPath } from '../core/helpers.js';
import { camera, controls, flyCamera } from '../core/engine.js';
import { tween, wait } from '../core/tween.js';
import { onTick } from '../core/loop.js';
import { burst } from '../core/sparkles.js';
import { game } from '../core/state.js';
import { registerStation, closeStation } from '../core/stations.js';
import { addFootprint } from '../nav/nav.js';
import { girl, arms, head, hop } from '../girl/girl.js';
import { ui, registerPanel, closePanel } from '../ui/panel.js';
import { makeBadge, makeGlow, floatSmiley } from './props.js';
import { sfx, noise } from '../core/sound.js';
import { shopButton, cancelAsking } from '../customize/shop.js';

// ---------------------------------------------------------------------------
// The fridge itself: a mint box with a freezer on top and a door that swings open
// ---------------------------------------------------------------------------
const FD = 0.68, FW = 0.82, FH = 1.8; // depth (x), width (z), height
const SPLIT = 1.3; // where the freezer starts
const fridge = new THREE.Group();
const shellMat = new THREE.MeshStandardMaterial({ color: '#bff0dc', roughness: 0.45 });
const doorMat = new THREE.MeshStandardMaterial({ color: '#bff0dc', roughness: 0.45 });
const insideMat = new THREE.MeshStandardMaterial({ color: '#f4fbff', roughness: 0.6, emissive: '#dff4ff', emissiveIntensity: 0.1 });
const back = rbox(0.05, FH, FW, 0.02, shellMat); back.position.set(-FD / 2 + 0.025, FH / 2, 0);
const sideA = rbox(FD, FH, 0.05, 0.02, shellMat); sideA.position.set(0, FH / 2, -FW / 2 + 0.025);
const sideB = sideA.clone(); sideB.position.z = FW / 2 - 0.025;
const top = rbox(FD, 0.07, FW, 0.03, shellMat); top.position.set(0, FH - 0.035, 0);
const plinth = rbox(FD, 0.12, FW, 0.02, shellMat); plinth.position.set(0, 0.06, 0);
const divider = rbox(FD, 0.05, FW, 0.01, shellMat); divider.position.set(0, SPLIT, 0);
const freezerFill = rbox(FD - 0.06, FH - SPLIT - 0.1, FW - 0.1, 0.01, insideMat); freezerFill.position.set(-0.03, (FH + SPLIT) / 2, 0);
fridge.add(back, sideA, sideB, top, plinth, divider, freezerFill);
// the inside: a light back wall and two glass shelves
const liner = new THREE.Mesh(new THREE.PlaneGeometry(FW - 0.1, SPLIT - 0.15), insideMat);
liner.rotation.y = Math.PI / 2; liner.position.set(-FD / 2 + 0.055, (SPLIT + 0.12) / 2, 0);
fridge.add(liner);
const shelfMat = new THREE.MeshStandardMaterial({ color: '#d8f2ff', roughness: 0.1, transparent: true, opacity: 0.75 });
[0.5, 0.9].forEach((y) => { const s = rbox(FD - 0.1, 0.02, FW - 0.1, 0.008, shelfMat); s.position.set(-0.02, y, 0); fridge.add(s); });
// the freezer door (stays shut) and its handle
const handleMat = mat('#ffffff');
const fzDoor = rbox(0.05, FH - SPLIT - 0.04, FW, 0.025, doorMat); fzDoor.position.set(FD / 2 + 0.025, (FH + SPLIT) / 2, 0);
const fzHandle = rbox(0.04, 0.22, 0.04, 0.018, handleMat); fzHandle.position.set(FD / 2 + 0.07, SPLIT + 0.16, FW / 2 - 0.09);
fridge.add(fzDoor, fzHandle);

// food inside the fridge (just to look at)
function addInside(m, x, y, z) { m.position.set(x, y, z); fridge.add(m); }
// bottom shelf: milk and juice
const milk = new THREE.Group();
const mBody = rbox(0.1, 0.2, 0.1, 0.015, '#ffffff'); mBody.position.y = 0.1;
const mTop = mesh(new THREE.ConeGeometry(0.075, 0.07, 4), '#9fd8ff'); mTop.rotation.y = Math.PI / 4; mTop.position.y = 0.235;
const mBand = rbox(0.102, 0.06, 0.102, 0.01, '#9fd8ff'); mBand.position.y = 0.1;
milk.add(mBody, mTop, mBand);
addInside(milk, -0.12, 0.12, -0.22);
const juice = new THREE.Group();
const jBody = mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.22, 14), new THREE.MeshStandardMaterial({ color: '#ffb347', roughness: 0.2, transparent: true, opacity: 0.9 }));
jBody.position.y = 0.11;
const jCap = mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.04, 10), '#7ccf70'); jCap.position.y = 0.24;
juice.add(jBody, jCap);
addInside(juice, -0.1, 0.12, 0.0);
const jelly = mesh(new THREE.CylinderGeometry(0.06, 0.08, 0.1, 6), new THREE.MeshStandardMaterial({ color: '#ff6fa8', roughness: 0.15, transparent: true, opacity: 0.85 }));
addInside(jelly, -0.05, 0.17, 0.22);
// middle shelf: a sandwich and a steak on plates (the snacks she can pick)
const plateA = mesh(new THREE.CylinderGeometry(0.11, 0.09, 0.02, 20), '#ffffff'); addInside(plateA, -0.05, 0.52, -0.18);
const plateB = plateA.clone(); addInside(plateB, -0.05, 0.52, 0.17);
// top shelf: cheese, apples, carrots
const cheeseShape = new THREE.Shape(); cheeseShape.moveTo(0, 0); cheeseShape.lineTo(0.16, 0); cheeseShape.lineTo(0, 0.09); cheeseShape.closePath();
const cheese = mesh(new THREE.ExtrudeGeometry(cheeseShape, { depth: 0.08, bevelEnabled: false }), '#ffd23f');
cheese.rotation.x = -Math.PI / 2; addInside(cheese, -0.15, 0.91, -0.08);
[[-0.02, 0.12, '#ff6b6b'], [-0.12, 0.2, '#7ccf70']].forEach(([x, z, c]) => addInside(mesh(new THREE.SphereGeometry(0.05, 12, 10), c), x, 0.96, z));
const carrot = mesh(new THREE.ConeGeometry(0.025, 0.18, 8), '#ff9f43'); carrot.rotation.z = Math.PI / 2; addInside(carrot, -0.05, 0.94, -0.26);
// a cereal box on top
const cereal = new THREE.Group();
const cBox = rbox(0.12, 0.3, 0.22, 0.01, '#ffd23f'); cBox.position.y = 0.15;
const cLabel = rbox(0.005, 0.12, 0.14, 0.003, '#ff74a6'); cLabel.position.set(0.062, 0.18, 0);
cereal.add(cBox, cLabel);
cereal.position.set(-0.08, FH, 0.12); cereal.rotation.y = -0.15;
fridge.add(cereal);

// the main door hangs on a hinge at its back edge and swings out towards the wall behind
const hinge = new THREE.Group();
hinge.position.set(FD / 2, 0, -FW / 2);
const leaf = rbox(0.05, SPLIT - 0.17, FW, 0.025, doorMat); leaf.position.set(0.025, (SPLIT + 0.12) / 2, FW / 2);
const handle = rbox(0.04, 0.34, 0.04, 0.018, handleMat); handle.position.set(0.07, SPLIT - 0.28, FW - 0.09);
hinge.add(leaf, handle);
// magnets on the door: a heart, a star and a drawing of the dogs
const magnetHeart = new THREE.Shape();
magnetHeart.moveTo(0, -0.05);
magnetHeart.bezierCurveTo(-0.075, 0, -0.055, 0.055, 0, 0.028);
magnetHeart.bezierCurveTo(0.055, 0.055, 0.075, 0, 0, -0.05);
const mHeart = mesh(new THREE.ExtrudeGeometry(magnetHeart, { depth: 0.015, bevelEnabled: false }), '#ff74a6');
mHeart.rotation.y = Math.PI / 2; mHeart.position.set(0.05, 1.05, FW * 0.3);
const starShape = new THREE.Shape();
for (let i = 0; i < 10; i++) { const a = Math.PI / 2 + (i * Math.PI) / 5, r = i % 2 ? 0.022 : 0.05; i ? starShape.lineTo(Math.cos(a) * r, Math.sin(a) * r) : starShape.moveTo(Math.cos(a) * r, Math.sin(a) * r); }
const mStar = mesh(new THREE.ExtrudeGeometry(starShape, { depth: 0.015, bevelEnabled: false }), '#ffd23f');
mStar.rotation.y = Math.PI / 2; mStar.position.set(0.05, 0.55, FW * 0.7);
const drawingTex = canvasTex([96, 128], (g, w, h) => {
  g.fillStyle = '#ffffff'; g.fillRect(0, 0, w, h);
  g.fillStyle = '#9fdc8a'; g.fillRect(0, h - 30, w, 30);
  g.fillStyle = '#ffd23f'; g.beginPath(); g.arc(76, 20, 12, 0, Math.PI * 2); g.fill();
  // two scribbly dogs
  [[28, '#7f8084'], [62, '#1c1c20']].forEach(([x, c]) => {
    g.fillStyle = c;
    g.fillRect(x - 14, h - 52, 28, 14); g.fillRect(x + 8, h - 62, 12, 14);
    g.fillRect(x - 12, h - 40, 4, 10); g.fillRect(x + 8, h - 40, 4, 10);
  });
  g.fillStyle = '#ff74a6'; heartPath(g, w / 2, 40, 22);
});
const drawing = new THREE.Mesh(new THREE.PlaneGeometry(0.2, 0.27), new THREE.MeshStandardMaterial({ map: drawingTex }));
drawing.rotation.y = Math.PI / 2; drawing.rotation.x = 0.06; drawing.position.set(0.053, 0.8, FW * 0.36);
const pin = mesh(new THREE.SphereGeometry(0.018, 10, 8), '#9fd8ff'); pin.position.set(0.06, 0.92, FW * 0.36);
hinge.add(mHeart, mStar, drawing, pin);
fridge.add(hinge);

// rounded rectangle path (canvas roundRect isn't in older iPad Safari)
function rr(g, x, y, w, h, r) {
  g.beginPath();
  g.moveTo(x + r, y);
  g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r);
  g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r);
  g.closePath();
}
const badge = makeBadge((g) => {
  // a little mint fridge with a heart magnet
  g.fillStyle = '#7fcfb0';
  rr(g, -40, -68, 80, 136, 16); g.fill();
  g.fillStyle = '#bff0dc';
  rr(g, -34, -62, 68, 40, 10); g.fill();
  rr(g, -34, -16, 68, 78, 10); g.fill();
  g.fillStyle = '#ffffff';
  g.fillRect(20, -52, 7, 20); g.fillRect(20, -6, 7, 30);
  g.fillStyle = '#ff74a6'; heartPath(g, -10, 14, 26);
  g.fillStyle = '#ffd23f'; starPath(g, 50, -56, 14);
});

// ---------------------------------------------------------------------------
// Snacks: what she can eat, as panel pictures and as little 3D bites in her hand
// ---------------------------------------------------------------------------
const FOODS = [
  {
    id: 'cereal', name: 'Cereal', color: '#9fd8ff',
    svg: `<svg viewBox="0 0 100 100"><path d="M60 50 L86 16" stroke="#c9d4de" stroke-width="7" stroke-linecap="round"/><ellipse cx="88" cy="13" rx="8" ry="6" fill="#c9d4de"/>
      <path d="M12 50 Q12 88 50 88 Q88 88 88 50 Z" fill="#9fd8ff"/><path d="M22 74 Q50 84 78 74" stroke="#ffffff" stroke-width="4" fill="none" opacity=".6"/>
      <ellipse cx="50" cy="50" rx="38" ry="11" fill="#ffffff"/>
      <g fill="none" stroke-width="4.5"><circle cx="32" cy="48" r="5" stroke="#ff74a6"/><circle cx="46" cy="45" r="5" stroke="#ffd23f"/><circle cx="60" cy="49" r="5" stroke="#7ccf70"/><circle cx="72" cy="46" r="5" stroke="#b48be8"/><circle cx="40" cy="53" r="5" stroke="#ff9f43"/><circle cx="55" cy="55" r="4.5" stroke="#ff74a6"/></g></svg>`,
  },
  {
    id: 'sandwich', name: 'Sandwich', color: '#ffd36e',
    svg: `<svg viewBox="0 0 100 100"><path d="M10 66 L90 66 L50 12 Z" fill="#d9a05b" stroke="#d9a05b" stroke-width="6" stroke-linejoin="round"/><path d="M22 61 L78 61 L50 24 Z" fill="#ffe9b8"/>
      <path d="M8 70 Q16 62 24 70 Q32 62 40 70 Q48 62 56 70 Q64 62 72 70 Q80 62 92 70 L92 76 L8 76 Z" fill="#7ccf70"/>
      <rect x="10" y="74" width="80" height="6" fill="#ffd23f"/><rect x="12" y="79" width="76" height="6" rx="2" fill="#ff9eb5"/>
      <rect x="8" y="84" width="84" height="10" rx="5" fill="#d9a05b"/></svg>`,
  },
  {
    id: 'steak', name: 'Steak', color: '#ff9ec4',
    svg: `<svg viewBox="0 0 100 100"><ellipse cx="50" cy="56" rx="44" ry="34" fill="#ffffff" stroke="#e6dcf5" stroke-width="3"/>
      <path d="M22 50 Q20 30 44 28 Q66 24 78 40 Q88 56 72 70 Q56 82 38 76 Q22 70 22 50 Z" fill="#ffd9c2"/>
      <path d="M28 50 Q27 35 45 33 Q63 30 72 42 Q80 55 68 65 Q55 75 40 70 Q28 65 28 50 Z" fill="#b5543c"/>
      <g stroke="#7a2e22" stroke-width="4" stroke-linecap="round"><path d="M38 42 L52 62"/><path d="M50 37 L64 58"/><path d="M33 54 L42 66"/></g>
      <path d="M50 30 L52 74" stroke="#ffffff" stroke-width="6" stroke-linecap="round"/><path d="M42 44 L62 44" stroke="#ffffff" stroke-width="5" stroke-linecap="round"/></svg>`,
  },
  {
    // a treat from the shop: locked until she spends a coin on it (shop key 'fridge:nachos')
    id: 'nachos', name: 'Nachos', color: '#ffb347', price: 1,
    svg: `<svg viewBox="0 0 100 100"><ellipse cx="50" cy="64" rx="44" ry="26" fill="#ffffff" stroke="#e6dcf5" stroke-width="3"/>
      <g stroke="#e0a020" stroke-width="2" stroke-linejoin="round"><path d="M18 64 L34 30 L46 62 Z" fill="#ffd23f"/><path d="M40 66 L58 24 L72 62 Z" fill="#ffc531"/>
      <path d="M62 68 L84 40 L88 70 Z" fill="#ffd23f"/><path d="M28 72 L46 46 L60 74 Z" fill="#ffc531"/><path d="M52 76 L70 54 L78 78 Z" fill="#ffd23f"/></g>
      <path d="M30 52 Q40 58 50 50 Q60 44 68 52 Q74 58 80 54" stroke="#ff9f1c" stroke-width="7" fill="none" stroke-linecap="round"/>
      <circle cx="38" cy="60" r="4" fill="#ff4d4d"/><circle cx="62" cy="58" r="4" fill="#ff4d4d"/><circle cx="52" cy="68" r="3.5" fill="#7ccf70"/><circle cx="72" cy="66" r="3.5" fill="#7ccf70"/></svg>`,
  },
];

function foodModel(id) {
  const g = new THREE.Group();
  if (id === 'cereal') {
    const bowl = mesh(new THREE.SphereGeometry(0.075, 16, 8, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), mat('#9fd8ff', { side: THREE.DoubleSide }));
    const milkTop = mesh(new THREE.CircleGeometry(0.068, 16), '#ffffff'); milkTop.rotation.x = -Math.PI / 2; milkTop.position.y = -0.012;
    g.add(bowl, milkTop);
    ['#ff74a6', '#ffd23f', '#7ccf70', '#b48be8', '#ff9f43'].forEach((c, i) => {
      const a = i * 1.3;
      const loop = mesh(new THREE.TorusGeometry(0.012, 0.006, 6, 10), c);
      loop.rotation.x = Math.PI / 2; loop.position.set(Math.cos(a) * 0.035, -0.006, Math.sin(a) * 0.035);
      g.add(loop);
    });
    const spoon = mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.14, 6), '#c9d4de'); spoon.rotation.z = 0.8; spoon.position.set(0.04, 0.03, 0);
    g.add(spoon);
  } else if (id === 'sandwich') {
    const tri = new THREE.Shape(); tri.moveTo(-0.08, -0.05); tri.lineTo(0.08, -0.05); tri.lineTo(0, 0.07); tri.closePath();
    const layer = (c, d, z) => { const m = mesh(new THREE.ExtrudeGeometry(tri, { depth: d, bevelEnabled: false }), c); m.position.z = z; g.add(m); };
    layer('#e8b872', 0.016, -0.034); layer('#ff9eb5', 0.012, -0.018); layer('#7ccf70', 0.008, -0.006); layer('#ffd23f', 0.008, 0.002); layer('#e8b872', 0.016, 0.01);
  } else if (id === 'nachos') {
    // a little pile of corn chips with melted cheese and salsa dots
    const chip = new THREE.Shape(); chip.moveTo(-0.035, -0.025); chip.lineTo(0.035, -0.025); chip.lineTo(0, 0.04); chip.closePath();
    const chipGeo = new THREE.ExtrudeGeometry(chip, { depth: 0.006, bevelEnabled: false });
    [[0, 0, 0, 0], [-0.03, -0.01, 0.01, 0.6], [0.03, -0.012, -0.01, -0.5], [0.0, 0.02, 0.012, 2.6], [-0.015, -0.03, -0.012, 3.6]].forEach(([x, y, z, r], i) => {
      const c = mesh(chipGeo, i % 2 ? '#ffc531' : '#ffd23f'); c.position.set(x, y, z); c.rotation.z = r; g.add(c);
    });
    const cheese = mesh(new THREE.SphereGeometry(0.03, 10, 8), '#ff9f1c'); cheese.scale.set(1.4, 0.6, 0.5); cheese.position.set(0, 0.005, 0.012);
    g.add(cheese);
    [[-0.02, 0.01, '#ff4d4d'], [0.022, -0.004, '#ff4d4d'], [0.004, -0.02, '#7ccf70']].forEach(([x, y, c]) => {
      const d = mesh(new THREE.SphereGeometry(0.008, 8, 6), c); d.position.set(x, y, 0.02); g.add(d);
    });
  } else {
    const steak = mesh(new THREE.SphereGeometry(0.06, 14, 10), '#b5543c'); steak.scale.set(1.2, 0.95, 0.45);
    const fat = mesh(new THREE.TorusGeometry(0.06, 0.012, 6, 18, Math.PI * 1.2), '#ffd9c2'); fat.scale.set(1.2, 0.95, 1); fat.rotation.z = 0.4;
    const grill = new THREE.MeshBasicMaterial({ color: '#6a2a1e' });
    [-0.025, 0.01, 0.045].forEach((x) => { const l = new THREE.Mesh(new THREE.BoxGeometry(0.008, 0.07, 0.004), grill); l.position.set(x, 0, 0.028); l.rotation.z = 0.6; g.add(l); });
    const fork = mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.14, 6), '#c9d4de'); fork.position.set(0, -0.09, -0.01);
    g.add(steak, fat, fork);
  }
  return g;
}

// ---------------------------------------------------------------------------
// Eating: her right arm lifts the food to her mouth (laid over the idle pose each frame)
// ---------------------------------------------------------------------------
const eatArm = arms[0]; // her right arm
let eatAmt = 0; // 0 arm down .. 1 food at her mouth
const ARM_UP_X = -2.1, ARM_UP_Z = -eatArm.side * 0.45;
onTick(() => {
  if (eatAmt <= 0) return;
  const p = eatArm.pivot.rotation;
  p.x += (ARM_UP_X - p.x) * eatAmt;
  p.z += (ARM_UP_Z - p.z) * eatAmt;
});

let doorOpen = 0;
const setDoor = (k) => { doorOpen = k; hinge.rotation.y = k * 1.5; insideMat.emissiveIntensity = 0.1 + k * 0.6; };
const shutDoor = () => (doorOpen > 0 ? tween(0.4, ((from) => (k) => setDoor(from * (1 - k)))(doorOpen)) : Promise.resolve());

// one bite: a soft thump and a few crispy crackles
function crunch(ctx, out, t) {
  noise(ctx, out, t, { gain: 0.2, decay: 0.08, filter: { type: 'lowpass', freq: 500 } });
  for (let i = 0; i < 6; i++) {
    noise(ctx, out, t + i * 0.035 + Math.random() * 0.02, {
      gain: 0.32 - i * 0.03, decay: 0.025 + Math.random() * 0.03,
      filter: { type: 'bandpass', freq: 1800 + Math.random() * 2500, q: 1.5 },
    });
  }
}

let eating = false;
async function eat(food) {
  if (eating || game.state !== 'panel') return;
  eating = true;
  closePanel();
  shutDoor();
  // centre the camera on her again now the panel is gone, with room above her head for the smiley
  const look = girl.position.clone().add(new THREE.Vector3(0, 1.3, 0));
  const away = camera.position.clone().sub(controls.target);
  const dist = Math.max(3.2, away.length() * 1.3);
  flyCamera(look.clone().addScaledVector(away.normalize(), dist), look, 0.6, false);
  const bite = foodModel(food.id);
  bite.position.set(0, -0.42, 0.02);
  bite.rotation.x = -ARM_UP_X; // upright once the arm is up
  bite.scale.setScalar(0.01);
  eatArm.pivot.add(bite);
  tween(0.25, (k) => bite.scale.setScalar(0.01 + k * 0.99));
  await tween(0.5, (k) => { eatAmt = k; });
  const mouth = () => girl.localToWorld(new THREE.Vector3(0, 1.05, 0.3));
  for (let i = 0; i < 3; i++) {
    sfx(crunch, { delay: 0.12 });
    await tween(0.3, (k) => { head.rotation.x = Math.sin(k * Math.PI) * 0.18; });
    bite.scale.setScalar(1 - (i + 1) / 3.4);
    burst(mouth(), 6);
    await wait(0.2);
  }
  eatArm.pivot.remove(bite);
  await tween(0.4, (k) => { eatAmt = 1 - k; });
  eatAmt = 0;
  head.rotation.x = 0;
  hop();
  await floatSmiley();
  eating = false;
  await closeStation(); // a happy twirl, and the camera goes back to the room
}

function renderFridge() {
  ui.tabs.innerHTML = '';
  ui.grid.innerHTML = '';
  FOODS.forEach((f) => {
    const b = document.createElement('button');
    b.className = 'item';
    b.dataset.food = f.id;
    b.style.setProperty('--c', f.color);
    b.innerHTML = `<div class="art">${f.svg}</div><div class="name">${f.name}</div><div class="tick">✓</div>`;
    shopButton(b, 'fridge', f, () => eat(f), renderFridge); // locked treats need coins first
    ui.grid.appendChild(b);
  });
}
registerPanel('fridge', { title: 'Yummy!', onOpen: cancelAsking, render: renderFridge });

// half-size floor footprint for walking around it, relative to its position
const FOOTPRINT = { x: [-0.36, 0.38], z: [-0.44, 0.44] };

/** Put the fridge in a room with its back against the left wall at (x, z), facing +x. */
export function placeFridge(parent, x, z) {
  fridge.position.set(x, 0, z);
  parent.add(fridge);
  addFootprint(fridge.position, FOOTPRINT);
  const frontX = x + FD / 2;
  const glow = makeGlow(parent, frontX + 0.5, z);
  const badgeY = FH + 0.75;
  badge.position.set(x + 0.3, badgeY, z);
  parent.add(badge);
  registerStation({
    id: 'fridge',
    spot: new THREE.Vector3(frontX + 0.6, 0, z + 0.1),
    face: -Math.PI / 2,
    panel: 'fridge',
    frameH: 1.75,
    targetY: 0.9,
    targets: [fridge],
    badge, glow, badgeY, phase: 0.6, pulseMat: doorMat,
    async arrive() {
      await tween(0.55, (k) => setDoor(k));
      burst(new THREE.Vector3(frontX + 0.15, 0.9, z), 26);
    },
    leave() { shutDoor(); },
  });
}
