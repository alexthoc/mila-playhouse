// The green kitchen chair by the little table: tap it and she sits down at the table, swinging her legs.
// She stays sitting until the next tap, then gets up (a "stay" station, like the couch).
import * as THREE from 'three';
import { mesh, rbox } from '../core/helpers.js';
import { onTick } from '../core/loop.js';
import { burst } from '../core/sparkles.js';
import { registerStation } from '../core/stations.js';
import { addObstacle } from '../nav/nav.js';
import { legs, sitDown, standUp } from '../girl/girl.js';
import { makeBadge, makeGlow } from './props.js';

// built facing +z (the back is at -z), turned into place by placeKitchenChair
const SEAT_Y = 0.42;
const chair = new THREE.Group();
const seatMat = new THREE.MeshStandardMaterial({ color: '#a8e2c4', roughness: 0.7 });
const seat = rbox(0.38, 0.06, 0.38, 0.03, seatMat); seat.position.y = SEAT_Y;
const back = rbox(0.38, 0.42, 0.05, 0.03, seatMat); back.position.set(0, 0.66, -0.17);
const heart = mesh(new THREE.SphereGeometry(0.05, 10, 8), '#ffffff'); heart.scale.z = 0.3; heart.position.set(0, 0.7, -0.14);
chair.add(seat, back, heart);
[[-1, -1], [-1, 1], [1, -1], [1, 1]].forEach(([sx, sz]) => {
  const leg = mesh(new THREE.CylinderGeometry(0.022, 0.02, 0.4, 8), '#c98f5d'); leg.position.set(sx * 0.15, 0.2, sz * 0.15); chair.add(leg);
});

const badge = makeBadge((g) => {
  // a mint chair with a white heart on its back
  g.fillStyle = '#7fcfb0';
  g.fillRect(-40, -66, 18, 120); // back post
  g.fillRect(22, -66, 18, 120);
  g.fillStyle = '#a8e2c4';
  g.beginPath(); g.moveTo(-46, -70); g.lineTo(46, -70); g.lineTo(46, -6); g.lineTo(-46, -6); g.closePath(); g.fill();
  g.fillStyle = '#7fcfb0';
  g.fillRect(-56, 4, 112, 20); // seat
  g.fillStyle = '#c98f5d';
  g.fillRect(-50, 24, 12, 44); g.fillRect(38, 24, 12, 44);
  g.fillStyle = '#ffffff';
  g.beginPath(); g.moveTo(0, -18);
  g.bezierCurveTo(-30, -36, -20, -62, 0, -48);
  g.bezierCurveTo(20, -62, 30, -36, 0, -18); g.fill();
});

// while she sits here her feet swing happily under the table
let sitting = false;
let swingT = 0;
onTick((dt) => {
  if (!sitting) return;
  swingT += dt;
  legs.forEach((l, i) => { l.pivot.rotation.x = -Math.PI / 2 + 0.12 + Math.sin(swingT * 3.2 + i * Math.PI) * 0.22; });
});

/** Put the chair in a room at (x, z), turned by rotY (0 = facing +z, the way she faces when sitting). */
export function placeKitchenChair(parent, x, z, rotY) {
  chair.position.set(x, 0, z);
  chair.rotation.y = rotY;
  parent.add(chair);
  chair.updateMatrixWorld(true);
  const at = (lx, lz, y = 0) => chair.localToWorld(new THREE.Vector3(lx, y, lz));
  const pts = [at(-0.2, -0.22), at(0.2, -0.22), at(-0.2, 0.2), at(0.2, 0.2)];
  addObstacle([Math.min(...pts.map((p) => p.x)), Math.max(...pts.map((p) => p.x)), Math.min(...pts.map((p) => p.z)), Math.max(...pts.map((p) => p.z))]);
  // she steps up beside the chair (on the side towards the front of the room), then slides onto the seat
  const spot = at(-0.6, 0.02);
  const glow = makeGlow(parent, spot.x, spot.z);
  const badgeY = 1.6;
  badge.position.copy(at(0, -0.05, badgeY));
  parent.add(badge);
  registerStation({
    id: 'kitchen-chair',
    spot,
    face: rotY,
    stay: true,
    targets: [chair],
    badge, glow, badgeY, phase: 1.1, pulseMat: seatMat,
    async arrive() {
      await sitDown(at(0, 0.03, SEAT_Y));
      burst(at(0, 0.1, 0.9), 18);
      swingT = 0;
      sitting = true;
    },
    async leave() {
      sitting = false;
      await standUp(spot);
    },
  });
}
