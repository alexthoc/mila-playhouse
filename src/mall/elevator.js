// The elevator between the two halves of the mall: a glass cabin. She steps in on one side, rides up or
// down looking out, and steps out on the other side. Tap it for a ride.
import * as THREE from 'three';
import { tween, wait } from '../core/tween.js';
import { registerStation, stations } from '../core/stations.js';
import { girl, turnTo } from '../girl/girl.js';
import { makeBadge } from '../objects/props.js';
import { sfx, tone } from '../core/sound.js';
import { flat, paper, block, box, dot, line, poly } from './paper.js';
import { BACK, FRONT, LANE, LIFT, UP, isUpstairs } from './layout.js';

const RIDE_SECONDS = 2.6;
const W = LIFT.x1 - LIFT.x0;
const cabin = new THREE.Group();
const lamps = []; // one over each floor's doorway

function ding(ctx, out, t) {
  tone(ctx, out, t, { freq: 1175, gain: 0.16, decay: 0.5 });
  tone(ctx, out, t + 0.22, { freq: 880, gain: 0.16, decay: 0.8 });
}
function hum(ctx, out, t) {
  tone(ctx, out, t, { freq: 150, to: 190, type: 'triangle', gain: 0.07, attack: 0.3, hold: RIDE_SECONDS - 0.8, decay: 0.5 });
}
function light(upstairs) {
  lamps.forEach((l, i) => { l.material = flat(!!i === upstairs ? '#ffe066' : '#5b4a78'); });
}

const spotAt = (upstairs) => new THREE.Vector3(upstairs ? LIFT.x1 + 0.35 : LIFT.x0 - 0.35, upstairs ? UP : 0, LANE);

/** From beside the elevator on this floor to beside it on the other floor. */
export async function ride() {
  const up = !isUpstairs(girl.position.x);
  const from = up ? 0 : UP, to = up ? UP : 0;
  const slide = async (x) => {
    const x0 = girl.position.x;
    await turnTo(x > x0 ? Math.PI / 2 : -Math.PI / 2, 0.2);
    await tween(0.6, (k) => { girl.position.x = x0 + (x - x0) * k; });
  };
  await slide(LIFT.x);
  await turnTo(0, 0.3);
  sfx(hum);
  await tween(RIDE_SECONDS, (k) => {
    cabin.position.y = from + (to - from) * k;
    girl.position.y = cabin.position.y;
  });
  girl.position.y = to;
  light(up);
  sfx(ding);
  await wait(0.15);
  await slide(spotAt(up).x);
}

/** She just came in from the street: the cabin waits downstairs. */
export function resetElevator() {
  cabin.position.y = 0;
  light(false);
}

export function buildElevator(mall) {
  // the shaft: dark back wall with rails and cables, both floors high
  const shaft = paper(mall, W, UP * 2 + 0.5, LIFT.x, 0, BACK, (g, w, h) => {
    box(g, '#3f3560', 0, 0, w, h);
    for (let y = 14; y < h; y += 50) box(g, '#4b4070', 12, y, w - 24, 30, 6);
    [34, w - 42].forEach((x) => box(g, '#8f83b8', x, 0, 8, h));
    line(g, '#6d6196', 3, w / 2 - 8, 0, w / 2 - 8, h); line(g, '#6d6196', 3, w / 2 + 8, 0, w / 2 + 8, h);
  }, { sharp: 120, tap: true });

  // the cabin: painted back wall with a mirror and buttons, floor, roof and a glass front
  const cw = 1.76, ch = 2.5;
  const back = paper(cabin, cw, ch, 0, 0, -0.55, (g, w, h) => {
    box(g, '#ffd98a', 0, 0, w, h, 10);
    for (let x = 0; x < w; x += 22) box(g, '#ffe3a6', x, 0, 11, h);
    box(g, '#ffffff', 30, 40, w - 60, 100, 14); box(g, '#cdeefa', 37, 47, w - 74, 86, 10);
    poly(g, 'rgba(255,255,255,.7)', 50, 133, 90, 47, 108, 47, 68, 133);
    box(g, '#c98f3d', 14, 168, w - 28, 8, 4); // hand rail
  }, { tap: true });
  block(cabin, cw, 0.08, 1.8, 0, -0.08, 0.35, '#b9763a');
  block(cabin, cw, 0.14, 1.8, 0, ch, 0.35, '#e8a33d');
  block(cabin, cw, 0.95, 0.02, 0, 0, 1.2, flat('#bfeaff', { transparent: true, opacity: 0.35, depthWrite: false }));
  block(cabin, cw, 0.06, 0.05, 0, 0.95, 1.2, '#e8a33d');
  cabin.position.set(LIFT.x, 0, 0);
  mall.add(cabin);

  // a lamp over each doorway shows where the cabin is
  [[LIFT.x0, 0], [LIFT.x1, UP]].forEach(([x, y]) => {
    const l = new THREE.Mesh(new THREE.CircleGeometry(0.1, 24), flat('#5b4a78'));
    l.position.set(x, y + 2.62, FRONT + 0.02);
    l.raycast = () => {};
    mall.add(l);
    lamps.push(l);
  });

  const badge = makeBadge((g) => {
    // two fat arrows, up and down
    box(g, '#ffd98a', -58, -58, 116, 116, 20);
    poly(g, '#ff74a6', -28, -44, -4, -8, -18, -8, -18, 40, -38, 40, -38, -8, -52, -8);
    poly(g, '#4fb8d8', 28, 44, 52, 8, 38, 8, 38, -40, 18, -40, 18, 8, 4, 8);
    dot(g, '#ffffff', 0, -48, 5);
  });
  badge.position.set(0, 0, 1.0);
  cabin.add(badge);
  registerStation({
    id: 'mall-elevator',
    targets: [shaft, back],
    badge, badgeY: 1.95, phase: 0.9,
    arrive: ride,
  });
  // which side she gets in depends on the floor she's on
  Object.defineProperties(stations['mall-elevator'], {
    spot: { get: () => spotAt(isUpstairs(girl.position.x)) },
    face: { get: () => (isUpstairs(girl.position.x) ? -Math.PI / 2 : Math.PI / 2) },
  });
  resetElevator();
}
