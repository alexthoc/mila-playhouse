// The seesaw in the school playground. A girl from her class waits on the other end: tap it and that end goes up, Mila gets
// on and they go up and down together until the next tap.
import * as THREE from 'three';
import { mat, mesh, rbox, shade } from '../core/helpers.js';
import { tween } from '../core/tween.js';
import { onTick } from '../core/loop.js';
import { burst } from '../core/sparkles.js';
import { registerStation } from '../core/stations.js';
import { sfx, tone, noise } from '../core/sound.js';
import { addFootprint } from '../nav/nav.js';
import { arms, sitDown, standUp } from '../girl/girl.js';
import { buildChild } from '../girl/child.js';
import { makeBadge, floatSmiley, tapArea } from './props.js';
import { rideOn, rideOver } from './riding.js';

const PIVOT = 0.64, TILT = 0.22, SEAT = 1.12, SEAT_TOP = 0.09; // SEAT: how far from the middle they sit
const SWINGS = 2.1; // how fast it goes

const plank = new THREE.Group(); // tips around the middle; + puts Mila's end (left) down
plank.position.y = PIVOT;
const seesaw = new THREE.Group();
{
  const board = rbox(2.75, 0.07, 0.2, 0.03, '#4cc4b0');
  plank.add(board);
  [-1, 1].forEach((s) => {
    const seat = rbox(0.34, 0.05, 0.3, 0.025, s < 0 ? '#ff8fb8' : '#ffd23f');
    seat.position.set(s * SEAT, SEAT_TOP - 0.025, 0);
    const post = mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.3, 8), '#7a5cc9');
    post.position.set(s * (SEAT - 0.36), 0.17, 0);
    const grip = mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.32, 8), '#7a5cc9');
    grip.rotation.x = Math.PI / 2;
    grip.position.set(s * (SEAT - 0.36), 0.32, 0);
    plank.add(seat, post, grip);
  });
  const foot = new THREE.Shape([[-0.34, 0], [0.34, 0], [0.07, PIVOT], [-0.07, PIVOT]].map(([x, y]) => new THREE.Vector2(x, y)));
  const stand = mesh(new THREE.ExtrudeGeometry(foot, { depth: 0.26, bevelEnabled: false }), mat('#7a5cc9'));
  stand.position.z = -0.13;
  const bolt = mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.34, 16), '#ffd23f');
  bolt.rotation.x = Math.PI / 2;
  bolt.position.y = PIVOT;
  seesaw.add(shade(stand), bolt, plank);
}

const badge = makeBadge((g) => {
  g.fillStyle = '#7a5cc9'; g.beginPath(); g.moveTo(0, -4); g.lineTo(28, 50); g.lineTo(-28, 50); g.closePath(); g.fill();
  g.save(); g.rotate(-0.3);
  g.fillStyle = '#4cc4b0'; g.fillRect(-72, -8, 144, 14);
  g.fillStyle = '#ff8fb8'; g.beginPath(); g.arc(-54, -28, 19, 0, Math.PI * 2); g.fill();
  g.fillStyle = '#ffd23f'; g.beginPath(); g.arc(54, -28, 19, 0, Math.PI * 2); g.fill();
  g.restore();
});

function creak(ctx, out, t) {
  tone(ctx, out, t, { freq: 190, to: 260, type: 'triangle', gain: 0.07, attack: 0.05, hold: 0.1, decay: 0.2, filter: { type: 'bandpass', freq: 700, q: 3 } });
  noise(ctx, out, t + 0.05, { gain: 0.05, decay: 0.07, filter: { type: 'lowpass', freq: 500 } });
}

let friend = null, waveFor = 0;
let riding = false, t = 0, wayUp = false;
let at = new THREE.Vector3();
const tip = (angle) => { plank.rotation.z = angle; };
/** Where Mila's seat is now, in the world. */
function seat() {
  const a = plank.rotation.z;
  return new THREE.Vector3(at.x - SEAT * Math.cos(a) - SEAT_TOP * Math.sin(a), PIVOT - SEAT * Math.sin(a) + SEAT_TOP * Math.cos(a), at.z);
}
onTick((dt, elapsed) => {
  if (!friend || !seesaw.parent || !seesaw.parent.parent) return;
  waveFor -= dt;
  friend.update(dt, elapsed, waveFor > 0);
  if (!riding) return;
  t += dt;
  tip(Math.cos(t * SWINGS) * TILT);
  const up = Math.sin(t * SWINGS) > 0;
  if (up !== wayUp) { wayUp = up; sfx(creak); }
  const s = seat();
  rideOn(s.x, s.y, -plank.rotation.z);
  arms.forEach((a) => { a.reach.amount = Math.min(1, t * 4); a.reach.at.set(a.side * 0.1, 0.71, 0.31); });
});

/** Put the seesaw at (x, z), along x. Mila's end is on the left. */
export function placeSeesaw(parent, x, z) {
  at = new THREE.Vector3(x, 0, z);
  seesaw.position.copy(at);
  seesaw.add(tapArea(2.9, 1.1, 0.5));
  parent.add(seesaw);
  addFootprint(at, { x: [-1.4, 1.4], z: [-0.35, 0.3] });
  friend = buildChild({ hair: 'blond', style: 'ponytail', ribbon: '#2c3e7a', eyes: '#4f8fd0' });
  friend.root.position.set(SEAT, SEAT_TOP, 0);
  friend.root.rotation.y = -Math.PI / 2;
  plank.add(friend.root);
  tip(-TILT); // she's heavier than nobody
  const spot = new THREE.Vector3(x - SEAT, 0, z + 0.62);
  const badgeY = 2.2;
  badge.position.set(x, badgeY, z);
  parent.add(badge);
  registerStation({
    id: 'seesaw',
    spot, face: Math.PI / 2,
    stay: true,
    targets: [seesaw],
    badge, badgeY, phase: 2.4,
    async arrive() {
      waveFor = 1.6;
      sfx(creak);
      await tween(0.7, (k) => tip(-TILT + 2 * TILT * k));
      await sitDown(seat(), 0.6);
      t = 0; wayUp = false;
      riding = true;
      burst(new THREE.Vector3(x, 1.2, z), 18);
      await tween(2 * Math.PI / SWINGS, () => {}); // once up and down
      floatSmiley();
    },
    async leave() {
      riding = false;
      arms.forEach((a) => { a.reach.amount = 0; });
      // her end down, then off
      const from = plank.rotation.z;
      await tween(0.45, (k) => { tip(from + (TILT - from) * k); const s = seat(); rideOn(s.x, s.y, -plank.rotation.z * (1 - k)); });
      rideOver();
      await standUp(spot);
      sfx(creak);
      tween(0.8, (k) => tip(TILT - 2 * TILT * k));
      waveFor = 1.5;
    },
  });
}

// hook for automated tests
window.__milasSeesaw = { get riding() { return riding; }, get tilt() { return plank.rotation.z; } };
