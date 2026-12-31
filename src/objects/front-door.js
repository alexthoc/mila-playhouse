// The front door: a brown door with a little window, out of the house. Tap it and a panel shows
// the places she can go (pictures only). Like the other doors it has no bubble or glow.
// A place with a `room` is a real room: she walks out of the door and the game fades to it
// (school: its playground, rooms/playground/, the mall: mall/, ballet: rooms/ballet/). When she comes home from there she appears back at the front door.
// A place with a `dress` (school, ballet) only lets her go in that dress: without it the button is grey, with a picture of
// the dress on it, and just gives a little shake.
// A place without a `room` just sends her away for a while (a bubble of it floats over the door),
// then she comes home again.
import * as THREE from 'three';
import { mat, mesh, rbox, canvasTex } from '../core/helpers.js';
import { tween, wait } from '../core/tween.js';
import { onTick } from '../core/loop.js';
import { burst } from '../core/sparkles.js';
import { game } from '../core/state.js';
import { registerStation, closeStation } from '../core/stations.js';
import { goToRoom, arrivalFrom, currentRoom } from '../core/rooms.js';
import { drive } from './car-trip.js';
import { addFootprint } from '../nav/nav.js';
import { girl, walkTo, turnTo, hop } from '../girl/girl.js';
import { ui, registerPanel } from '../ui/panel.js';
import { makeBadge, floatSmiley } from './props.js';
import { drawBalletShoes } from './ballet-lesson.js';
import { sfx, tone, noise } from '../core/sound.js';
import { OUTFITS } from '../customize/catalog/clothes.js';
import { svgFor } from '../customize/icons.js';
import { look } from '../customize/look.js';

const W = 0.92, H = 2.02;
const AWAY_SECONDS = 30;
const BROWN = '#8a5a3b';

// ---------------------------------------------------------------------------
// Pictures: the school (panel button, and the bubble over the door while she is there)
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

const MALL_SVG = `<svg viewBox="0 0 100 100">
  <rect x="10" y="34" width="80" height="54" rx="4" fill="#8fd6cf"/><rect x="10" y="58" width="80" height="4" fill="#fff"/>
  <rect x="16" y="40" width="20" height="16" rx="2" fill="#fff3c9"/><rect x="40" y="40" width="20" height="16" rx="2" fill="#ffd1e4"/><rect x="64" y="40" width="20" height="16" rx="2" fill="#fff3c9"/>
  <rect x="16" y="66" width="22" height="22" fill="#ffd1e4"/><rect x="62" y="66" width="22" height="22" fill="#fff3c9"/><rect x="42" y="66" width="16" height="22" fill="#4a3560"/>
  <path d="M34 14 H66 L70 36 H30 Z" fill="#ff74a6"/><path d="M42 18 V13 a8 8 0 0 1 16 0 V18" stroke="#fff" stroke-width="3" fill="none"/>
  <path d="M50 25 C50 20 43 19 43 24 C43 28 50 31 50 33 C50 31 57 28 57 24 C57 19 50 20 50 25Z" fill="#fff"/>
  <rect x="4" y="86" width="92" height="5" rx="2" fill="#7ccf70"/>
</svg>`;
function drawMall(g) {
  g.fillStyle = '#8fd6cf'; g.fillRect(-60, -20, 120, 78);
  g.fillStyle = '#fff3c9'; [-50, -14, 22].forEach((x) => g.fillRect(x, -10, 28, 24));
  g.fillStyle = '#4a3560'; g.fillRect(-12, 26, 24, 32);
  g.fillStyle = '#ff74a6'; g.beginPath(); g.moveTo(-22, -62); g.lineTo(22, -62); g.lineTo(28, -22); g.lineTo(-28, -22); g.closePath(); g.fill();
  g.strokeStyle = '#ff74a6'; g.lineWidth = 5; g.beginPath(); g.arc(0, -62, 11, Math.PI, 0); g.stroke();
}

const BALLET_SVG = `<svg viewBox="0 0 100 100">
  <path d="M35 46 C26 22 66 28 50 8 M65 46 C74 22 34 28 50 8" stroke="#ff8fbd" stroke-width="5" stroke-linecap="round" fill="none"/>
  <ellipse cx="34" cy="66" rx="13" ry="27" transform="rotate(7 34 66)" fill="#ff8fbd"/><ellipse cx="66" cy="66" rx="13" ry="27" transform="rotate(-7 66 66)" fill="#ff8fbd"/>
  <ellipse cx="35" cy="56" rx="7.5" ry="13" transform="rotate(7 35 56)" fill="#ffd9e8"/><ellipse cx="65" cy="56" rx="7.5" ry="13" transform="rotate(-7 65 56)" fill="#ffd9e8"/>
  <path d="M28 80 q2 7 6 8 M60 82 q2 6 6 6" stroke="#fff" stroke-width="3" stroke-linecap="round" fill="none" opacity=".7"/>
</svg>`;

// a place to go: its panel button, and what happens there
const PLACES = [
  { id: 'school', name: 'School', color: '#ffe1c9', svg: SCHOOL_SVG, draw: drawSchool, seconds: AWAY_SECONDS, room: 'playground', dress: 'school' },
  { id: 'mall', name: 'Mall', color: '#c9f0ec', svg: MALL_SVG, draw: drawMall, seconds: AWAY_SECONDS, room: 'mall' },
  { id: 'ballet', name: 'Ballet', color: '#ffe3ef', svg: BALLET_SVG, draw: drawBalletShoes, seconds: AWAY_SECONDS, room: 'ballet', dress: 'ballerina' },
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
const openDoor = (quiet = false) => { if (!quiet) sfx(frontDoorSound); return tween(0.55, setOpen); };
const shutDoor = () => tween(0.45, (k) => setOpen(1 - k));
/** For Mom and Dad (family/) coming and going: in the doorway, just in front, and the door itself (silent if Mila isn't in the hall to hear it). Null until the hall is built. */
export const frontDoorWay = () => spot && { inside: door.position.clone().addScaledVector(fwd, -0.25), spot: spot.clone(), open: () => openDoor(currentRoom() !== 'hall' || !girl.visible), shut: shutDoor };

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
  if (place.room) {
    // off to a real place: the car drives her there, then fade to it, where she comes in at its door
    await drive();
    await goToRoom(place.room);
    girl.visible = true;
    game.state = 'idle';
    return;
  }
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

/** The dress she still has to put on before she can go there, or null when she's ready. */
function missingDress(place) {
  if (!place.dress || OUTFITS.dresses[look.dress]?.id === place.dress) return null;
  return OUTFITS.dresses.find((d) => d.id === place.dress);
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
    const dress = missingDress(p);
    if (dress) {
      b.classList.add('not-ready');
      b.setAttribute('aria-disabled', 'true');
      b.querySelector('.art').insertAdjacentHTML('beforeend', `<div class="needs">${svgFor('dress', dress)}</div>`);
      b.addEventListener('click', () => { b.classList.remove('nope'); void b.offsetWidth; b.classList.add('nope'); });
    } else {
      b.addEventListener('click', () => choose(p));
    }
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
  // coming home from a place outside (school...), she comes in at the front door
  PLACES.filter((p) => p.room).forEach((p) => arrivalFrom(p.room, spot, 0));
  addFootprint(door.position, { x: [-0.6, 0.6], z: [-0.02, 0.32] });
  registerStation({
    id: 'front-door',
    spot,
    face,
    panel: 'front-door',
    frameH: 2.3,
    targetY: 1.05,
    targets: [door],
  });
}

// hook for automated tests: how long she stays out (seconds)
window.__milasFrontDoor = {
  get away() { return !!away; },
  set seconds(s) { PLACES.forEach((p) => { p.seconds = s; }); },
};
