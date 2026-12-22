// The girl: her body, face, idle/walk/blink animation, walking with pathfinding, turning, hopping, twirling, sitting.
// Clothes and hair are added on top of this by src/customize/.
import * as THREE from 'three';
import { world } from '../core/engine.js';
import { mat, mesh } from '../core/helpers.js';
import { tween, angleLerp } from '../core/tween.js';
import { onTick } from '../core/loop.js';
import { findPath } from '../nav/nav.js';

export const SKIN = '#f6c9a6';
export const girl = new THREE.Group();
export const body = new THREE.Group(); // bobbing/twirl container
girl.add(body);
const skinMat = mat(SKIN, { roughness: 0.6 });

// head
export const HEAD_Y = 1.13, HEAD_R = 0.27;
export const head = new THREE.Group();
head.position.y = HEAD_Y;
body.add(head);
head.add(mesh(new THREE.SphereGeometry(HEAD_R, 40, 32), skinMat));
/** A point on the surface of her head (x, y from the centre, looking at her face) and its outward normal. */
export function onHead(x, y, lift = 0) {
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

// neck
const neck = mesh(new THREE.CylinderGeometry(0.055, 0.06, 0.08, 16), skinMat);
neck.position.y = 0.88;
body.add(neck);

// torso (shirt or dress bodice) — thetaStart PI puts the texture's centre on the front
export const torso = mesh(new THREE.CylinderGeometry(0.15, 0.182, 0.38, 32, 1, false, Math.PI), mat('#ffffff'));
torso.position.y = 0.67;
body.add(torso);
export const torsoTopCap = mesh(new THREE.SphereGeometry(0.15, 28, 12, 0, Math.PI * 2, 0, Math.PI / 2), mat('#ffffff'));
torsoTopCap.scale.y = 0.35;
torsoTopCap.position.y = 0.86;
body.add(torsoTopCap);


// arms (the shirt sleeves and dress puffs are added by customize/clothes.js)
export const arms = [];
[-1, 1].forEach((s) => {
  const pivot = new THREE.Group();
  pivot.position.set(s * 0.19, 0.82, 0);
  pivot.rotation.z = s * 0.18;
  const arm = mesh(new THREE.CapsuleGeometry(0.048, 0.24, 6, 14), skinMat);
  arm.position.y = -0.17;
  const hand = mesh(new THREE.SphereGeometry(0.062, 16, 12), skinMat);
  hand.position.y = -0.34;
  pivot.add(arm, hand);
  body.add(pivot);
  arms.push({ pivot, side: s });
});

// legs (trousers and shoes are added by customize/clothes.js)
export const legs = [];
[-1, 1].forEach((s) => {
  const pivot = new THREE.Group();
  pivot.position.set(s * 0.085, 0.5, 0);
  const leg = mesh(new THREE.CapsuleGeometry(0.06, 0.34, 6, 14), skinMat);
  leg.position.y = -0.22;
  pivot.add(leg);
  body.add(pivot);
  legs.push({ pivot, side: s });
});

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
let walkState = null; // { path, speed, resolve }
export function walkTo(target, speed = 1.45) {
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
// Sitting: legs stretched out in front like a doll, hands in her lap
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
// Idle / walk animation, blinking
// ---------------------------------------------------------------------------
let blinkTimer = 2.5;
let eyesClosed = false;
/** Keep her eyes shut (sleeping) or let her blink again. */
export function setEyesClosed(closed) { eyesClosed = closed; }
onTick((dt, elapsed) => {
  updateWalk(dt);
  // walking / idle animation
  if (walking) {
    walkPhase += dt * 9;
    const sw = Math.sin(walkPhase);
    legs[0].pivot.rotation.x = sw * 0.55;
    legs[1].pivot.rotation.x = -sw * 0.55;
    arms[0].pivot.rotation.x = -sw * 0.5;
    arms[1].pivot.rotation.x = sw * 0.5;
    body.position.y = Math.abs(Math.cos(walkPhase)) * 0.04;
  } else {
    const legGoal = -Math.PI / 2 * sitAmt, armGoal = -0.55 * sitAmt;
    legs.forEach((l) => { l.pivot.rotation.x = legGoal + (l.pivot.rotation.x - legGoal) * 0.8; });
    arms.forEach((a, i) => {
      a.pivot.rotation.x = armGoal + (a.pivot.rotation.x - armGoal) * 0.85;
      a.pivot.rotation.z = a.side * (0.18 + Math.sin(elapsed * 1.6 + i) * 0.03);
    });
    torso.scale.set(1 + Math.sin(elapsed * 2.2) * 0.012, 1, 1 + Math.sin(elapsed * 2.2) * 0.012);
    head.rotation.z = Math.sin(elapsed * 0.9) * 0.05;
    head.rotation.y = Math.sin(elapsed * 0.6) * 0.08;
  }
  // blinking
  blinkTimer -= dt;
  const blink = eyesClosed || blinkTimer < 0.12 ? 0.12 : 1;
  eyes.forEach((e) => { e.scale.y = blink; });
  if (blinkTimer < 0) blinkTimer = 2 + Math.random() * 3;

  blob.position.set(girl.position.x, floorY + 0.015, girl.position.z);
  blob.scale.setScalar(1 - body.position.y * 1.2);
});
