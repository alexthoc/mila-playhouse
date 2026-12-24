// The girl: walking with pathfinding, turning, hopping, twirling, sitting, blinking. Her 3D model is in model.js and
// pose.js bends it. Clothes and hair are added on top of this by src/customize/.
import * as THREE from 'three';
import { world } from '../core/engine.js';
import { canvasTex } from '../core/helpers.js';
import { tween, angleLerp } from '../core/tween.js';
import { onTick, onLateTick } from '../core/loop.js';
import { findPath } from '../nav/nav.js';
import { model, pieces, motions } from './model.js';
import { pose } from './pose.js';

export const SKIN = '#f6c9a6';
export const girl = new THREE.Group();
export const body = new THREE.Group(); // bobbing/twirl container
girl.add(body);
body.add(model);

// The rest of the game moves her like a doll with straight limbs: turn arms[i].pivot, legs[i].pivot and head, and
// pose.js bends her real skeleton to match. arms[0] and legs[0] are her right ones. Anything added to an arm's pivot
// at y = -0.34 is in her hand (arms[i].reach brings that hand to a place on her body, like her mouth); anything added to `head` is measured from the middle of her head.
export const HEAD_Y = 1.13;
export const head = new THREE.Group();
head.position.y = HEAD_Y;
body.add(head);
export const arms = [], legs = [];
[-1, 1].forEach((s) => {
  const arm = new THREE.Group();
  arm.position.set(s * 0.19, 0.82, 0);
  arm.rotation.z = s * 0.18;
  body.add(arm);
  arms.push({ pivot: arm, side: s, base: { x: 0, z: s * 0.18 }, reach: { at: new THREE.Vector3(), amount: 0 } });
  const leg = new THREE.Group();
  leg.position.set(s * 0.085, 0.5, 0);
  body.add(leg);
  legs.push({ pivot: leg, side: s });
});

// closed eyes: two sheets over her eyes with the lids drawn on
pieces.lids.material = new THREE.MeshLambertMaterial({
  transparent: true, emissive: '#ffffff', emissiveIntensity: 0.42,
  map: canvasTex([256, 256], (g, w, h) => {
    g.save(); // skin over her open eye, fading out at the edge
    g.translate(w / 2, h / 2);
    const skin = g.createRadialGradient(0, 0, 0, 0, 0, w / 2);
    skin.addColorStop(0, 'rgba(232,192,169,1)'); skin.addColorStop(0.88, 'rgba(232,192,169,1)'); skin.addColorStop(1, 'rgba(232,192,169,0)');
    g.fillStyle = skin; g.fillRect(-w / 2, -h / 2, w, h);
    g.restore();
    g.strokeStyle = '#2a1714'; g.lineCap = 'round'; g.lineWidth = 15;
    g.beginPath(); g.moveTo(w * 0.14, h * 0.56); g.quadraticCurveTo(w * 0.5, h * 0.92, w * 0.88, h * 0.52); g.stroke();
    g.lineWidth = 9; // lashes at the outer corner
    [[0.88, 0.52, 0.97, 0.56], [0.8, 0.625, 0.88, 0.7], [0.69, 0.695, 0.745, 0.79]].forEach(([x, y, x2, y2]) => { g.beginPath(); g.moveTo(w * x, h * y); g.lineTo(w * x2, h * y2); g.stroke(); });
  }),
});
pieces.lids.material.map.flipY = false;
pieces.lids.material.emissiveMap = pieces.lids.material.map;
pieces.lids.castShadow = false;

girl.scale.setScalar(1.08);
world.add(girl);
// soft blob shadow under the girl (helps her feel grounded)
const blob = new THREE.Mesh(new THREE.CircleGeometry(0.32, 32), new THREE.MeshBasicMaterial({ color: '#5a3d6b', transparent: true, opacity: 0.18, depthWrite: false }));
blob.rotation.x = -Math.PI / 2;
blob.position.y = 0.015;
world.add(blob);

let floorY = 0;
/** How high the floor she stands on is (upstairs in the mall). Rooms are at 0. */
export function setFloor(y) { floorY = y; }

/** Put her somewhere (used by a room when it loads). */
export function placeGirl(pos, rotY) {
  girl.position.copy(pos);
  girl.rotation.y = rotY;
}

// ---------------------------------------------------------------------------
// Walking
// ---------------------------------------------------------------------------
let walking = false;
let walkPhase = 0;
export const isWalking = () => walking;
let walkSpeed = 1.45;
let walkState = null; // { path, speed, resolve }
export async function walkTo(target, speed = 1.45) {
  if (acting) await stopActing();
  if (walkState) { walkState.resolve(false); walkState = null; }
  const path = findPath(girl.position, target);
  return new Promise((resolve) => {
    if (!path.length) { resolve(true); return; }
    walkState = { path, speed, resolve };
    walkSpeed = speed;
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

export async function turnTo(angle, dur = 0.35) {
  const s = girl.rotation.y;
  await tween(dur, (k) => { girl.rotation.y = angleLerp(s, angle, k); });
}
export async function hop() {
  await tween(0.32, (k) => { body.position.y = Math.sin(k * Math.PI) * 0.16; }, (t) => t);
}
export async function twirl() {
  const s = girl.rotation.y;
  await tween(0.75, (k) => {
    girl.rotation.y = s + k * Math.PI * 2;
    body.position.y = Math.sin(k * Math.PI) * 0.12;
  });
  girl.rotation.y = s;
}

// ---------------------------------------------------------------------------
// Sitting: hands in her lap, legs out in front on something low and hanging down from a chair
// ---------------------------------------------------------------------------
const HIP_Y = 0.5 * 1.08; // hip height when standing (leg pivot y x her scale)
let sitAmt = 0; // 0 standing .. 1 sitting
export const isSitting = () => sitAmt > 0.5;
/** Shuffle back onto a seat. seat: world point where her hips go (seat surface). */
export async function sitDown(seat, dur = 0.6) {
  const from = girl.position.clone();
  const to = new THREE.Vector3(seat.x, seat.y + 0.06 - HIP_Y, seat.z);
  await tween(dur, (k) => {
    girl.position.lerpVectors(from, to, k);
    girl.position.y += Math.sin(k * Math.PI) * 0.12;
    sitAmt = k;
  });
}
/** Get up from a seat and stand on the floor at p. */
export async function standUp(p, dur = 0.5) {
  const from = girl.position.clone();
  const to = new THREE.Vector3(p.x, floorY, p.z);
  await tween(dur, (k) => {
    girl.position.lerpVectors(from, to, k);
    girl.position.y += Math.sin(k * Math.PI) * 0.12;
    sitAmt = 1 - k;
  });
  girl.position.y = floorY;
}

// ---------------------------------------------------------------------------
// Acting: one of Meshy's motions (motions in model.js), played once. Walking off ends it early
// ---------------------------------------------------------------------------
const ACT_IN = 0.3, ACT_OUT = 0.55; // seconds to go into it, and back to standing
let acting = null; // { name, at, amount, ending, done, resolve }
export const isActing = () => !!acting;
/** Play a motion once. The promise ends when she stands normally again. */
export function act(name) {
  if (acting) return acting.done;
  acting = { name, at: 0, amount: 0, ending: false };
  acting.done = new Promise((resolve) => { acting.resolve = resolve; });
  return acting.done;
}
/** Let her stop what she's acting. The promise ends when she's standing again. */
export function stopActing() {
  if (!acting) return Promise.resolve();
  acting.ending = true;
  return acting.done;
}
function updateActing(dt) {
  if (!acting) return;
  const a = acting, length = motions[a.name].duration;
  if (!a.ending) a.at += dt;
  if (a.at >= length) { a.at = length; a.ending = true; }
  a.amount = THREE.MathUtils.clamp(a.amount + (a.ending ? -dt / ACT_OUT : dt / ACT_IN), 0, 1);
  if (a.ending && a.amount === 0) { acting = null; head.rotation.x = 0; a.resolve(); }
}

// ---------------------------------------------------------------------------
// Idle / walk animation, blinking
// ---------------------------------------------------------------------------
let blinkTimer = 2.5;
let eyesClosed = false;
/** Keep her eyes shut (sleeping) or let her blink again. */
export function setEyesClosed(closed) { eyesClosed = closed; }
onTick((dt, elapsed) => {
  updateActing(dt);
  updateWalk(dt);
  if (acting) head.rotation.x = 0; // the motion turned it
  // walking / idle animation
  if (walking) {
    walkPhase += dt * 9;
    const sw = Math.sin(walkPhase);
    legs[0].pivot.rotation.x = sw * 0.55;
    legs[1].pivot.rotation.x = -sw * 0.55;
    arms[0].pivot.rotation.x = -sw * 0.5;
    arms[1].pivot.rotation.x = sw * 0.5;
    arms.forEach((a) => { a.base.x = a.pivot.rotation.x; a.base.z = a.pivot.rotation.z; });
    body.position.y = 0;
    head.rotation.y *= 0.9; head.rotation.z *= 0.9;
  } else {
    const legGoal = -Math.PI / 2 * sitAmt, armGoal = -0.55 * sitAmt;
    legs.forEach((l) => { l.pivot.rotation.x = legGoal + (l.pivot.rotation.x - legGoal) * 0.8; });
    arms.forEach((a, i) => {
      a.pivot.rotation.x = armGoal + (a.pivot.rotation.x - armGoal) * 0.85;
      a.pivot.rotation.z = a.side * (0.18 + Math.sin(elapsed * 1.6 + i) * 0.03);
      a.base.x = armGoal; a.base.z = a.pivot.rotation.z;
    });
    head.rotation.z = Math.sin(elapsed * 0.9) * 0.05;
    head.rotation.y = Math.sin(elapsed * 0.6) * 0.08;
  }
  // blinking
  blinkTimer -= dt;
  pieces.lids.visible = eyesClosed || blinkTimer < 0.12;
  if (blinkTimer < 0) blinkTimer = 2 + Math.random() * 3;

  blob.position.set(girl.position.x, floorY + 0.015, girl.position.z);
  blob.scale.setScalar(1 - body.position.y * 1.2);
});
// after everything else has moved her joints
onLateTick((dt) => {
  const seat = girl.position.y + HIP_Y - floorY;
  pose(dt, { arms, legs, head, headY: HEAD_Y, walking, speed: walkSpeed, sit: sitAmt, knees: THREE.MathUtils.smoothstep(seat, 0.38, 0.46),
    motion: acting && { name: acting.name, at: acting.at, amount: THREE.MathUtils.smoothstep(acting.amount, 0, 1) } });
});
