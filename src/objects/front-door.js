// The front door: a brown door with a little window, out of the house. Tap it and a panel shows
// the places she can go (pictures only). Right now there's just school: she waves, walks out of the
// door and is away for a while (a school bubble floats over the door), then comes home again.
// Later a place can be a real room or scene; add it to PLACES with what going there does.
import * as THREE from 'three';
import { mat, mesh, rbox, canvasTex } from '../core/helpers.js';
import { tween, wait } from '../core/tween.js';
import { onTick } from '../core/loop.js';
import { burst } from '../core/sparkles.js';
import { game } from '../core/state.js';
import { registerStation, closeStation } from '../core/stations.js';
import { addFootprint } from '../nav/nav.js';
import { girl, walkTo, turnTo, hop } from '../girl/girl.js';
import { ui, registerPanel } from '../ui/panel.js';
import { makeBadge, makeGlow, floatSmiley } from './props.js';
import { sfx, tone, noise } from '../core/sound.js';

const W = 0.92, H = 2.02;
const AWAY_SECONDS = 30;
const BROWN = '#8a5a3b';

// ---------------------------------------------------------------------------
// Pictures: the school (panel button and the bubble while she's there), the bubble on the door
// ---------------------------------------------------------------------------
const SCHOOL_SVG = `<svg viewBox="0 0 100 100">
  <rect x="14" y="44" width="72" height="44" rx="4" fill="#ff9e7a"/>
  <path d="M8 46 L50 20 L92 46 Z" fill="#d9584f"/>
  <rect x="46" y="6" width="3" height="18" fill="#8a5a3b"/><path d="M49 6 L64 10 L49 15 Z" fill="#ffd23f"/>
  <circle cx="50" cy="36" r="7" fill="#fff"/><path d="M50 36 L50 32 M50 36 L53 37" stroke="#8a5a3b" stroke-width="1.8" stroke-linecap="round"/>
  <rect x="21" y="54" width="14" height="12" rx="2" fill="#bfe6ff"/><rect x="65" y="54" width="14" height="12" rx="2" fill="#bfe6ff"/>
  <rect x="41" y="62" width="18" height="26" rx="3" fill="#8a5a3b"/><circle cx="55" cy="76" r="1.8" fill="#ffd23f"/>
  <rect x="8" y="86" width="84" height="5" rx="2" fill="#7ccf70"/>
</svg>`;
function drawSchool(g) {
  g.fillStyle = '#ff9e7a'; g.fillRect(-56, -6, 112, 64);
  g.fillStyle = '#d9584f'; g.beginPath(); g.moveTo(-66, -4); g.lineTo(0, -48); g.lineTo(66, -4); g.closePath(); g.fill();
  g.fillStyle = '#8a5a3b'; g.fillRect(-2, -78, 4, 32);
  g.fillStyle = '#ffd23f'; g.beginPath(); g.moveTo(2, -78); g.lineTo(26, -71); g.lineTo(2, -63); g.closePath(); g.fill();
  g.fillStyle = '#fff'; g.beginPath(); g.arc(0, -20, 11, 0, Math.PI * 2); g.fill();
  g.fillStyle = '#bfe6ff'; g.fillRect(-44, 8, 22, 18); g.fillRect(22, 8, 22, 18);
  g.fillStyle = '#8a5a3b'; g.fillRect(-14, 22, 28, 36);
  g.fillStyle = '#7ccf70'; g.fillRect(-70, 56, 140, 8);
}
function drawDoorIcon(g) {
  g.fillStyle = '#9fdc8a'; g.beginPath(); g.ellipse(0, 62, 74, 12, 0, 0, Math.PI * 2); g.fill();
  g.fillStyle = '#ffffff'; g.fillRect(-40, -62, 80, 124);
  g.fillStyle = BROWN; g.fillRect(-32, -54, 64, 116);
  g.fillStyle = '#ffffff'; g.fillRect(-16, -42, 32, 26);
  g.fillStyle = '#bfe6ff'; g.fillRect(-13, -39, 12, 9); g.fillRect(1, -39, 12, 9); g.fillRect(-13, -27, 12, 9); g.fillRect(1, -27, 12, 9);
  g.fillStyle = '#ffd23f'; g.beginPath(); g.arc(20, 8, 6, 0, Math.PI * 2); g.fill();
  g.fillStyle = '#ffd23f'; g.beginPath(); g.arc(46, -50, 14, 0, Math.PI * 2); g.fill(); // sunshine outside
}

// a place to go: its panel button, and what happens there
const PLACES = [
  { id: 'school', name: 'School', color: '#ffe1c9', svg: SCHOOL_SVG, draw: drawSchool, seconds: AWAY_SECONDS },
];

// ---------------------------------------------------------------------------
// The door
// ---------------------------------------------------------------------------
const outsideTex = canvasTex([64, 128], (g, w, h) => {
  const grd = g.createLinearGradient(0, 0, 0, h);
  grd.addColorStop(0, '#8fd0ff'); grd.addColorStop(0.62, '#e6f6ff'); grd.addColorStop(0.62, '#8fdc7a'); grd.addColorStop(1, '#6cbf6a');
  g.fillStyle = grd; g.fillRect(0, 0, w, h);
  g.fillStyle = '#d9c2a0'; g.beginPath(); g.moveTo(w * 0.35, h); g.lineTo(w * 0.47, h * 0.62); g.lineTo(w * 0.53, h * 0.62); g.lineTo(w * 0.65, h); g.fill(); // path
});

const door = new THREE.Group();
const top = rbox(W + 0.26, 0.14, 0.12, 0.04, '#ffffff'); top.position.set(0, H + 0.07, 0.05);
const sideL = rbox(0.13, H + 0.07, 0.12, 0.04, '#ffffff'); sideL.position.set(-W / 2 - 0.065, H / 2, 0.05);
const sideR = sideL.clone(); sideR.position.x = W / 2 + 0.065;
const step = rbox(W + 0.3, 0.04, 0.3, 0.02, '#d9c2a0'); step.position.set(0, 0.02, 0.15);
const outside = new THREE.Mesh(new THREE.PlaneGeometry(W, H), new THREE.MeshBasicMaterial({ map: outsideTex, toneMapped: false }));
outside.position.set(0, H / 2, 0.004);
door.add(top, sideL, sideR, step, outside);

const hinge = new THREE.Group();
hinge.position.set(-W / 2, 0, 0.02);
const doorMat = new THREE.MeshStandardMaterial({ color: BROWN, roughness: 0.75 });
const leaf = rbox(W - 0.02, H - 0.02, 0.06, 0.03, doorMat); leaf.position.set(W / 2, H / 2, 0.03);
// little four-pane window near the top
const winFrame = rbox(0.38, 0.32, 0.03, 0.02, '#ffffff'); winFrame.position.set(W / 2, H - 0.42, 0.065);
const glassMat = new THREE.MeshBasicMaterial({ color: '#bfe6ff', toneMapped: false });
[[-0.085, 0.07], [0.085, 0.07], [-0.085, -0.07], [0.085, -0.07]].forEach(([dx, dy]) => {
  const pane = new THREE.Mesh(new THREE.PlaneGeometry(0.15, 0.12), glassMat);
  pane.position.set(W / 2 + dx, H - 0.42 + dy, 0.082);
  hinge.add(pane);
});
const lower = rbox(W - 0.28, 0.62, 0.02, 0.04, mat('#a06c49')); lower.position.set(W / 2, 0.5, 0.068);
const middle = rbox(W - 0.28, 0.42, 0.02, 0.04, mat('#a06c49')); middle.position.set(W / 2, 1.12, 0.068);
const brass = mat('#ffd23f', { metalness: 0.35, roughness: 0.4 });
const knob = mesh(new THREE.SphereGeometry(0.045, 14, 10), brass); knob.position.set(W - 0.12, 0.98, 0.1);
const letterbox = rbox(0.26, 0.05, 0.02, 0.015, brass); letterbox.position.set(W / 2, 0.86, 0.075);
hinge.add(leaf, winFrame, lower, middle, knob, letterbox);
door.add(hinge);

const doorBadge = makeBadge(drawDoorIcon);
// while she's out: a picture of where she is floats over the door
const awayBadges = Object.fromEntries(PLACES.map((p) => [p.id, makeBadge(p.draw)]));
let away = null; // { badge, baseY } while she's out
onTick((dt, elapsed) => {
  if (!away) return;
  away.badge.position.y = away.baseY + Math.sin(elapsed * 2) * 0.08;
});

// opening the front door: a heavier latch clunk, a creak, and a little ding-dong chime
function frontDoorSound(ctx, out, t) {
  noise(ctx, out, t, { gain: 0.25, decay: 0.04, filter: { type: 'lowpass', freq: 900 } });
  noise(ctx, out, t + 0.02, { gain: 0.15, decay: 0.02, filter: { type: 'highpass', freq: 2500 } });
  tone(ctx, out, t + 0.06, { freq: 22, to: 40, type: 'sawtooth', gain: 0.09, attack: 0.06, hold: 0.25, decay: 0.15, filter: { type: 'bandpass', freq: 900, q: 6 } });
  tone(ctx, out, t + 0.1, { freq: 784, type: 'sine', gain: 0.14, decay: 0.7 });
  tone(ctx, out, t + 0.42, { freq: 622, type: 'sine', gain: 0.14, decay: 0.9 });
}

const setOpen = (k) => { hinge.rotation.y = -1.35 * k; };
const openDoor = () => { sfx(frontDoorSound); return tween(0.55, setOpen); };
const shutDoor = () => tween(0.45, (k) => setOpen(1 - k));
/** For Mom and Dad (family/) coming and going: in the doorway, just in front, and the door itself. Null until the hall is built. */
export const frontDoorWay = () => spot && { inside: door.position.clone().addScaledVector(fwd, -0.25), spot: spot.clone(), open: openDoor, shut: shutDoor };

let spot = null;
let face = 0;
let fwd = new THREE.Vector3(0, 0, 1);

async function goOut(place) {
  game.state = 'busy';
  await turnTo(face, 0.3);
  await openDoor();
  burst(door.position.clone().addScaledVector(fwd, 0.3).setY(1.2), 20);
  // step into the doorway and out of sight
  const start = girl.position.clone();
  const through = door.position.clone().addScaledVector(fwd, -0.25);
  await tween(0.7, (k) => { girl.position.lerpVectors(start, through, k); girl.position.y = 0; });
  girl.visible = false;
  await shutDoor();
  away = { badge: awayBadges[place.id], baseY: H + 0.75 };
  away.badge.position.copy(door.position).addScaledVector(fwd, 0.3).setY(away.baseY);
  door.parent.add(away.badge);
  await wait(place.seconds);
  door.parent.remove(away.badge);
  away = null;
  // home again
  await openDoor();
  girl.position.copy(through);
  girl.rotation.y = face + Math.PI;
  girl.visible = true;
  await walkTo(spot);
  burst(girl.position.clone().setY(0.9), 30);
  shutDoor();
  hop();
  await floatSmiley();
  game.state = 'idle';
}

let choosing = false;
async function choose(place) {
  if (choosing || game.state !== 'panel') return;
  choosing = true;
  await closeStation(); // a happy twirl, and the panel goes
  choosing = false;
  await goOut(place);
}

function renderPlaces() {
  ui.tabs.innerHTML = '';
  ui.grid.innerHTML = '';
  PLACES.forEach((p) => {
    const b = document.createElement('button');
    b.className = 'item';
    b.dataset.place = p.id;
    b.style.setProperty('--c', p.color);
    b.innerHTML = `<div class="art">${p.svg}</div><div class="name">${p.name}</div><div class="tick">✓</div>`;
    b.addEventListener('click', () => choose(p));
    ui.grid.appendChild(b);
  });
}
registerPanel('front-door', { title: 'Off we go!', render: renderPlaces });

/** Put the front door on a back wall at (x, z), facing into the room (+z). */
export function placeFrontDoor(parent, x, z) {
  door.position.set(x, 0, z);
  parent.add(door);
  fwd = new THREE.Vector3(0, 0, 1);
  spot = door.position.clone().addScaledVector(fwd, 0.7);
  face = Math.PI; // facing the door
  addFootprint(door.position, { x: [-0.6, 0.6], z: [-0.02, 0.32] });
  const glow = makeGlow(parent, spot.x, spot.z);
  const badgeY = H + 0.75;
  doorBadge.position.set(x, badgeY, z + 0.3);
  parent.add(doorBadge);
  registerStation({
    id: 'front-door',
    spot,
    face,
    panel: 'front-door',
    frameH: 2.3,
    targetY: 1.05,
    targets: [door],
    badge: doorBadge, glow, badgeY, phase: 1.3, pulseMat: doorMat,
  });
}

// hook for automated tests: how long she stays out (seconds)
window.__milasFrontDoor = {
  get away() { return !!away; },
  set seconds(s) { PLACES.forEach((p) => { p.seconds = s; }); },
};
