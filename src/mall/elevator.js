// The elevator between the floors: a cabin in a shaft at the back, behind glass doors. She can walk past in
// front of it on both floors. Tap the doors (or the bubble over them) and she steps in, rides up or down
// looking out, and steps out again. Mom or Dad (parent.js) rides along beside her.
import * as THREE from 'three';
import { tween } from '../core/tween.js';
import { registerStation, stations } from '../core/stations.js';
import { girl, turnTo } from '../girl/girl.js';
import { makeBadge } from '../objects/props.js';
import { sfx, tone, noise } from '../core/sound.js';
import { parentSide, parentTo, parentStep, parentHeight, parentFree } from './parent.js';
import { flat, paper, paperFloor, block, box, line, poly } from './paper.js';
import { BACK, FRONT, LANE, LIFT, UP, isUpstairs } from './layout.js';

const RIDE_SECONDS = 2.4;
const W = LIFT.x1 - LIFT.x0;
const DOOR_W = 1.3, DOOR_H = 2.1; // also how big the place to tap is
const INSIDE = (BACK + LIFT.front) / 2; // where she stands in the cabin (z)
const BESIDE = 0.31; // she and her parent each stand this far from the middle of the cabin
const cabin = new THREE.Group();
const floors = []; // downstairs, upstairs: { doors: [left, right], lamp, pad }

function ding(ctx, out, t) {
  tone(ctx, out, t, { freq: 1175, gain: 0.16, decay: 0.5 });
  tone(ctx, out, t + 0.22, { freq: 880, gain: 0.16, decay: 0.8 });
}
function hum(ctx, out, t) {
  tone(ctx, out, t, { freq: 150, to: 190, type: 'triangle', gain: 0.07, attack: 0.3, hold: RIDE_SECONDS - 0.8, decay: 0.5 });
}
function swish(ctx, out, t) {
  noise(ctx, out, t, { gain: 0.06, attack: 0.1, decay: 0.25, filter: { type: 'bandpass', freq: 700, q: 0.8 }, to: 1500 });
}
function light(upstairs) {
  floors.forEach((f, i) => { f.lamp.material = flat(!!i === upstairs ? '#ffe066' : '#5b4a78'); });
}
function setDoors(f, k) { // 0 shut .. 1 open
  // they fold up against the frame, so they never stick out over the shops
  f.doors.forEach((d, i) => {
    d.scale.x = 1 - 0.8 * k;
    d.position.x = LIFT.x + (i ? 1 : -1) * (DOOR_W / 2) * (1 - d.scale.x / 2);
  });
}
const openDoors = (f) => { sfx(swish); return tween(0.35, (k) => setDoors(f, k)); };
const shutDoors = (f) => { sfx(swish); return tween(0.35, (k) => setDoors(f, 1 - k)); };
const step = async (x, z) => {
  const x0 = girl.position.x, z0 = girl.position.z;
  await tween(0.6, (k) => { girl.position.x = x0 + (x - x0) * k; girl.position.z = z0 + (z - z0) * k; });
};

/** From in front of the elevator on this floor to in front of it on the other floor. */
export async function ride() {
  const up = !isUpstairs(girl.position.y);
  const from = up ? 0 : UP, to = up ? UP : 0;
  const here = floors[up ? 0 : 1], there = floors[up ? 1 : 0];
  const side = parentSide(LIFT.x); // they get in on the side they're on, she takes the other
  const herX = LIFT.x - side * BESIDE, theirX = LIFT.x + side * BESIDE;
  await Promise.all([turnTo(Math.PI, 0.3), openDoors(here), parentTo(LIFT.x + side * 0.7)]);
  await Promise.all([step(herX, INSIDE + 0.12), parentStep(theirX, INSIDE - 0.14, Math.PI)]);
  await Promise.all([turnTo(0, 0.35), parentStep(theirX, INSIDE - 0.14, 0, 0.35), shutDoors(here)]);
  sfx(hum);
  await tween(RIDE_SECONDS, (k) => {
    cabin.position.y = from + (to - from) * k;
    girl.position.y = cabin.position.y;
    parentHeight(cabin.position.y);
  });
  girl.position.y = to;
  parentHeight(to);
  light(up);
  sfx(ding);
  await openDoors(there);
  await Promise.all([step(herX, LANE), parentStep(LIFT.x + side * 0.5, LANE - 0.2, 0)]);
  parentFree();
  shutDoors(there);
}

/** She just came in from the car: the cabin waits downstairs, doors shut. */
export function resetElevator() {
  cabin.position.y = 0;
  floors.forEach((f) => setDoors(f, 0));
  light(false);
}

/** Did this tap land on the doors? (Her own body doesn't get in the way here.) */
export const tappedElevator = (raycaster) => raycaster.intersectObjects(floors.map((f) => f.pad), false).length > 0;

export function buildElevator(mall) {
  // the shaft: dark back wall with rails and cables, both floors high
  paper(mall, W, UP * 2 + 0.5, LIFT.x, 0, BACK, (g, w, h) => {
    box(g, '#3f3560', 0, 0, w, h);
    for (let y = 14; y < h; y += 50) box(g, '#4b4070', 12, y, w - 24, 30, 6);
    [34, w - 42].forEach((x) => box(g, '#8f83b8', x, 0, 8, h));
    line(g, '#6d6196', 3, w / 2 - 8, 0, w / 2 - 8, h); line(g, '#6d6196', 3, w / 2 + 8, 0, w / 2 + 8, h);
  }, { sharp: 120, solid: true });

  // the cabin: painted back wall with a mirror and a rail, floor and roof
  const cw = 1.6, ch = 2.3, cd = LIFT.front - BACK - 0.1;
  paper(cabin, cw, ch, 0, 0, BACK + 0.05, (g, w, h) => {
    box(g, '#ffd98a', 0, 0, w, h);
    for (let x = 0; x < w; x += 20) box(g, '#ffe3a6', x, 0, 10, h);
    box(g, '#ffffff', 26, 28, w - 52, 98, 14); box(g, '#cdeefa', 33, 35, w - 66, 84, 10);
    poly(g, 'rgba(255,255,255,.7)', 46, 119, 82, 35, 100, 35, 64, 119);
    box(g, '#c98f3d', 12, 148, w - 24, 8, 4);
  }, { solid: true });
  block(cabin, cw, 0.08, cd, 0, -0.08, INSIDE, '#b9763a');
  block(cabin, cw, 0.12, cd, 0, ch, INSIDE, '#e8a33d');
  cabin.position.set(LIFT.x, 0, 0);
  mall.add(cabin);

  // on each floor: tiles to walk on, a door frame, two glass doors, and a lamp that lights when the cabin is there
  [0, UP].forEach((y) => {
    const back = y ? LIFT.front : BACK;
    paperFloor(mall, W, FRONT - back, LIFT.x, y + 0.004, (FRONT + back) / 2, (g, w, h) => {
      box(g, '#ffe9c4', 0, 0, w, h);
      for (let x = 0; x < w; x += 40) line(g, '#f0d09a', 3, x, 0, x, h);
      box(g, '#e8a33d', w / 2 - 62, h - 122, 124, 44, 8); box(g, '#f6bd5f', w / 2 - 55, h - 116, 110, 32, 6); // door mat
    });
    const z = LIFT.front;
    [-1, 1].forEach((s) => block(mall, 0.1, DOOR_H + 0.1, 0.08, LIFT.x + s * (DOOR_W / 2 + 0.05), y, z + 0.05, '#e8a33d'));
    block(mall, DOOR_W + 0.3, 0.14, 0.1, LIFT.x, y + DOOR_H, z + 0.05, '#e8a33d');
    const glass = flat('#bfeaff', { transparent: true, opacity: 0.32, depthWrite: false });
    const doors = [-1, 1].map((s) => {
      const d = new THREE.Group();
      block(d, DOOR_W / 2 - 0.02, DOOR_H, 0.02, 0, 0, 0, glass);
      block(d, 0.04, DOOR_H, 0.03, -s * (DOOR_W / 4 - 0.02), 0, 0, '#f7d28d'); // the edge where they meet
      d.position.set(0, y, z);
      mall.add(d);
      return d;
    });
    const lamp = new THREE.Mesh(new THREE.CircleGeometry(0.09, 24), flat('#5b4a78'));
    lamp.position.set(LIFT.x, y + DOOR_H + 0.07, z + 0.12);
    lamp.raycast = () => {};
    mall.add(lamp);
    // the place to tap: just the doors, so taps beside them and on the floor walk past
    const pad = new THREE.Mesh(new THREE.PlaneGeometry(DOOR_W, DOOR_H), new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false }));
    pad.position.set(LIFT.x, y + DOOR_H / 2, z + 0.13);
    mall.add(pad);
    floors.push({ doors, lamp, pad });
  });

  const badge = makeBadge((g) => {
    // two fat arrows, up and down
    box(g, '#ffd98a', -58, -58, 116, 116, 20);
    poly(g, '#ff74a6', -28, -44, -4, -8, -18, -8, -18, 40, -38, 40, -38, -8, -52, -8);
    poly(g, '#4fb8d8', 28, 44, 52, 8, 38, 8, 38, -40, 18, -40, 18, 8, 4, 8);
  });
  badge.scale.set(0.6, 0.6, 1);
  badge.position.set(0, 0, 0.1);
  cabin.add(badge); // over the doors on the floor she's on
  const st = {
    id: 'mall-elevator',
    face: Math.PI,
    targets: floors.map((f) => f.pad),
    badge, badgeY: 2.62, phase: 0.9,
    arrive: ride,
  };
  registerStation(st);
  // in front of the doors, on whichever floor she is
  Object.defineProperty(stations[st.id], 'spot', { get: () => new THREE.Vector3(LIFT.x, isUpstairs(girl.position.y) ? UP : 0, LANE) });
  resetElevator();
}
