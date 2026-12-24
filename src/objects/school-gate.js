// The steel gate of the school playground. The family's car waits on the street behind it: tap the gate (or the car) and
// she walks through, gets in and drives home.
import * as THREE from 'three';
import { mat, mesh, rbox } from '../core/helpers.js';
import { roomView } from '../core/engine.js';
import { tween } from '../core/tween.js';
import { registerStation } from '../core/stations.js';
import { arrivalFrom, goToRoom } from '../core/rooms.js';
import { sfx, tone, noise } from '../core/sound.js';
import { girl, hop, setFloor } from '../girl/girl.js';
import { paper } from '../mall/paper.js';
import { bars, FENCE_H } from '../rooms/playground/backdrop.js';
import { buildSUV, carDoor, drawCarHome, drive } from './car-trip.js';
import { makeBadge, tapArea } from './props.js';

const badge = makeBadge(drawCarHome);
badge.scale.set(0.95, 0.95, 1); // it's further away than the others

// a long rusty creak and the clang of steel
function gateSound(ctx, out, t) {
  tone(ctx, out, t, { freq: 60, to: 95, type: 'sawtooth', gain: 0.08, attack: 0.08, hold: 0.45, decay: 0.2, filter: { type: 'bandpass', freq: 1500, q: 8 } });
  noise(ctx, out, t, { gain: 0.15, decay: 0.03, filter: { type: 'highpass', freq: 3000 } });
  [523, 1244, 1987].forEach((freq) => tone(ctx, out, t + 0.75, { freq, gain: 0.05, decay: 0.5 }));
}

/** Put the gate in the fence at (x, z), w wide, with the street behind it. */
export function placeSchoolGate(parent, x, z, w) {
  const gate = new THREE.Group();
  gate.position.set(x, 0, z);
  const steel = mat('#8d9ab0', { metalness: 0.4, roughness: 0.4 });
  const leaves = [-1, 1].map((s) => {
    const post = rbox(0.15, FENCE_H + 0.35, 0.15, 0.03, steel);
    post.position.set(s * (w / 2 + 0.03), (FENCE_H + 0.35) / 2, 0);
    const ball = mesh(new THREE.SphereGeometry(0.1, 14, 10), '#ffd23f');
    ball.position.set(post.position.x, FENCE_H + 0.42, 0);
    const hinge = new THREE.Group();
    hinge.position.set(s * w / 2, 0, 0.02);
    // the bars, higher towards the middle
    const leaf = paper(hinge, w / 2 - 0.02, FENCE_H + 0.2, -s * w / 4, 0.04, 0, (g, W, H) => {
      bars(g, 4, W - 4, H, FENCE_H * 100 + 12);
      [4, W - 13].forEach((px) => { g.fillStyle = '#6d7b92'; g.fillRect(px, H - FENCE_H * 100 - 12, 9, FENCE_H * 100 + 8); });
    }, { sharp: 160 });
    leaf.material.side = THREE.DoubleSide;
    gate.add(post, ball, hinge);
    return { s, hinge };
  });
  gate.add(tapArea(w + 0.3, FENCE_H + 0.5, 0.3));
  parent.add(gate);
  const open = (k) => leaves.forEach(({ s, hinge }) => { hinge.rotation.y = -s * 1.35 * k; });

  const { car } = buildSUV();
  car.position.set(x + 0.15, 0, z - 1.35);
  car.rotation.y = Math.PI; // pointing home
  parent.add(car);

  const badgeY = 2.7;
  badge.position.set(x, badgeY, z + 0.2);
  parent.add(badge);
  const spot = new THREE.Vector3(x, 0, z + 0.75);
  // out of the car: she comes in through the gate
  arrivalFrom('hall', spot, 0);
  registerStation({
    id: 'school-gate',
    spot, face: Math.PI,
    targets: [gate, car],
    badge, badgeY, phase: 0.2,
    async arrive() {
      sfx(gateSound);
      await tween(0.8, open);
      const from = girl.position.z;
      await tween(0.9, (k) => { girl.position.z = from + (z - 0.45 - from) * k; });
      hop();
      await tween(0.4, (k) => { girl.position.z = z - 0.45 - 0.6 * k; });
      girl.visible = false;
      setFloor(-1); // and her shadow
      sfx(carDoor);
      await tween(0.5, (k) => { car.position.y = Math.sin(k * Math.PI * 2) * 0.025; });
      const view = roomView();
      if (view) view.held = true; // the ride moves the camera
      await drive({ home: true });
      open(0);
      await goToRoom('hall');
      girl.visible = true;
    },
  });
}
