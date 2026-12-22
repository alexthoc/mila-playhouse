// The kitchen sink under the window, with a stack of dirty plates beside it and a drying rack on the other side.
// Tap it and she washes up: the tap runs, the basin fills with bubbles, she scrubs each plate with a yellow
// sponge until it sparkles and stands it in the rack. Then the green "well done" smiley pops up.
// When she comes back to the kitchen later, the plates are dirty again (someone had a snack).
// It sits in the counter along a back wall, facing +z.
import * as THREE from 'three';
import { mat, mesh, rbox } from '../core/helpers.js';
import { flyCamera, controls, homePosition, HOME_TARGET } from '../core/engine.js';
import { tween, wait } from '../core/tween.js';
import { onTick } from '../core/loop.js';
import { burst } from '../core/sparkles.js';
import { registerStation } from '../core/stations.js';
import { currentRoom } from '../core/rooms.js';
import { girl, arms, head, hop, turnTo } from '../girl/girl.js';
import { makeBadge, floatSmiley, tapArea } from './props.js';
import { loopSound, noise, sfx, tone } from '../core/sound.js';

// sizes shared with the counter in rooms/kitchen/furniture.js
const CT_H = 0.9, CT_D = 0.62;

// ---------------------------------------------------------------------------
// The sink (local: x along the counter, +z out of the wall, y up; the origin is on the wall at floor level)
// ---------------------------------------------------------------------------
const sink = new THREE.Group();
const cz = CT_D / 2;
const rimMat = new THREE.MeshStandardMaterial({ color: '#dfe9f2', roughness: 0.4 });
const rim = rbox(0.7, 0.05, 0.42, 0.04, rimMat); rim.position.set(0, CT_H + 0.005, cz);
const basin = rbox(0.58, 0.02, 0.32, 0.02, '#b9cddd'); basin.position.set(0, CT_H + 0.025, cz);
const front = rbox(0.58, 0.66, 0.03, 0.03, '#ffffff'); front.position.set(0, 0.47, CT_D - 0.03);
sink.add(rim, basin, front);
const tapMat = mat('#c9d4de', { metalness: 0.4, roughness: 0.3 });
const tapPost = mesh(new THREE.CylinderGeometry(0.022, 0.026, 0.26, 10), tapMat); tapPost.position.set(0, CT_H + 0.13, 0.1);
const tapNeck = mesh(new THREE.TorusGeometry(0.08, 0.02, 8, 16, Math.PI), tapMat);
tapNeck.position.set(0, CT_H + 0.26, 0.18); tapNeck.rotation.y = Math.PI / 2;
sink.add(tapPost, tapNeck);
// running water: a thin see-through stream from the tap into the basin
const waterMat = new THREE.MeshStandardMaterial({ color: '#9fd8ff', roughness: 0.05, transparent: true, opacity: 0.7 });
const stream = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.018, 0.22, 8), waterMat);
stream.position.set(0, CT_H + 0.15, 0.26);
stream.visible = false;
sink.add(stream);
// soap bubbles in the basin
const suds = new THREE.Group();
const sudsMat = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.3, transparent: true, opacity: 0.95 });
for (let i = 0; i < 14; i++) {
  const b = new THREE.Mesh(new THREE.SphereGeometry(0.035 + (i % 4) * 0.012, 10, 8), sudsMat);
  b.position.set(((i * 37) % 11) / 11 * 0.44 - 0.22, 0, ((i * 53) % 7) / 7 * 0.2 - 0.1);
  b.userData.base = b.position.clone();
  suds.add(b);
}
suds.position.set(0, CT_H + 0.04, cz + 0.02);
suds.scale.setScalar(0.001);
suds.visible = false;
sink.add(suds);
// a washing-up liquid bottle by the tap
const soapBottle = mesh(new THREE.CylinderGeometry(0.035, 0.04, 0.16, 12), '#7ccf70'); soapBottle.position.set(-0.27, CT_H + 0.11, 0.1);
const soapCap = mesh(new THREE.CylinderGeometry(0.014, 0.02, 0.04, 10), '#ffffff'); soapCap.position.set(-0.27, CT_H + 0.21, 0.1);
sink.add(soapBottle, soapCap);
// the drying rack on the right
const RACK_X = 0.6;
const rackMat = mat('#9fd8ff');
const rackBase = rbox(0.34, 0.03, 0.3, 0.01, rackMat); rackBase.position.set(RACK_X, CT_H + 0.015, cz);
sink.add(rackBase);
[-0.13, 0.13].forEach((dz) => {
  for (let i = 0; i < 5; i++) {
    const w = mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.12, 6), rackMat);
    w.position.set(RACK_X - 0.14 + i * 0.07, CT_H + 0.08, cz + dz);
    sink.add(w);
  }
});

// three plates: dirty ones wait in a stack on the left; clean ones stand in the rack
const PLATE_COLS = ['#ffffff', '#ffd1e4', '#c9f0dc'];
const STACK_X = -0.56;
const plates = PLATE_COLS.map((c, i) => {
  const p = new THREE.Group();
  const disc = mesh(new THREE.CylinderGeometry(0.11, 0.085, 0.018, 22), c);
  const ring = mesh(new THREE.TorusGeometry(0.095, 0.006, 6, 24), '#ff9ec4'); ring.rotation.x = Math.PI / 2; ring.position.y = 0.01;
  p.add(disc, ring);
  // food smudges on top
  const dirt = new THREE.Group();
  [[0.03, 0.02, 0.035, '#c98f5d'], [-0.04, -0.01, 0.028, '#e8754a'], [0.0, -0.05, 0.022, '#7ccf70']].forEach(([x, z, r, col]) => {
    const s = mesh(new THREE.CylinderGeometry(r, r, 0.006, 10), col); s.position.set(x, 0.012, z); s.scale.z = 0.7;
    dirt.add(s);
  });
  p.add(dirt);
  p.userData = { dirt, i };
  sink.add(p);
  return p;
});
function stackPose(p) { p.position.set(STACK_X, CT_H + 0.012 + p.userData.i * 0.022, cz); p.rotation.set(0, 0, 0); }
function rackPose(p) { p.position.set(RACK_X - 0.07 + p.userData.i * 0.07, CT_H + 0.13, cz); p.rotation.set(0, 0, Math.PI / 2); }
function makeDirty() { plates.forEach((p) => { stackPose(p); p.userData.dirt.visible = true; }); }
makeDirty();
let washed = false;
let leftKitchen = false;
// back in the kitchen after washing up: the plates are dirty again
onTick(() => {
  if (!washed) return;
  if (currentRoom() !== 'kitchen') leftKitchen = true;
  else if (leftKitchen) { washed = false; leftKitchen = false; makeDirty(); }
});

const badge = makeBadge((g) => {
  // a plate with soap bubbles
  g.fillStyle = '#e6dcf5';
  g.beginPath(); g.ellipse(0, 10, 66, 54, 0, 0, Math.PI * 2); g.fill();
  g.fillStyle = '#ffffff';
  g.beginPath(); g.ellipse(0, 6, 62, 50, 0, 0, Math.PI * 2); g.fill();
  g.strokeStyle = '#ff9ec4'; g.lineWidth = 6;
  g.beginPath(); g.ellipse(0, 6, 46, 36, 0, 0, Math.PI * 2); g.stroke();
  g.fillStyle = '#ffd23f'; // sponge
  g.save(); g.translate(30, 32); g.rotate(-0.4); g.fillRect(-28, -14, 56, 28); g.fillStyle = '#7ccf70'; g.fillRect(-28, -14, 56, 9); g.restore();
  [[-44, -52, 18], [-12, -66, 13], [16, -54, 10], [52, -40, 14]].forEach(([x, y, r]) => {
    g.fillStyle = '#d8f2ff'; g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#ffffff'; g.beginPath(); g.arc(x - r * 0.35, y - r * 0.35, r * 0.3, 0, Math.PI * 2); g.fill();
  });
});

// ---------------------------------------------------------------------------
// Washing up: both arms reach forward over the basin; the right hand scrubs with a sponge
// ---------------------------------------------------------------------------
const sponge = new THREE.Group();
const spongeBody = rbox(0.09, 0.035, 0.06, 0.012, '#ffd23f');
const spongeTop = rbox(0.09, 0.012, 0.06, 0.006, '#7ccf70'); spongeTop.position.y = 0.022;
sponge.add(spongeBody, spongeTop);
let reach = 0; // 0 arms down .. 1 hands over the sink
let scrub = 0;
let scrubT = 0;
const REACH_X = -1.45;
onTick((dt) => {
  if (reach <= 0) return;
  scrubT += dt;
  arms.forEach((a, i) => {
    const p = a.pivot.rotation;
    const wiggle = i === 0 ? Math.sin(scrubT * 18) * 0.16 * scrub : 0;
    p.x += (REACH_X + (i === 0 ? Math.cos(scrubT * 18) * 0.1 * scrub : 0) - p.x) * reach;
    p.z += (-a.side * 0.32 + wiggle - p.z) * reach;
  });
  head.rotation.x = 0.22 * reach; // looking down at the dishes
});

// sounds: running water (a soft hiss on a loop) and squeaky-clean squeaks
function waterSplash(ctx, out, t) {
  noise(ctx, out, t, { gain: 0.07, attack: 0.05, hold: 0.12, decay: 0.12, filter: { type: 'bandpass', freq: 1200 + Math.random() * 800, q: 0.6 } });
}
function scrubSwish(ctx, out, t) {
  noise(ctx, out, t, { gain: 0.1, attack: 0.03, decay: 0.08, filter: { type: 'bandpass', freq: 2600 + Math.random() * 1200, q: 1 } });
}
function squeak(ctx, out, t) {
  tone(ctx, out, t, { freq: 1700, to: 2500, type: 'sine', gain: 0.08, decay: 0.12 });
  tone(ctx, out, t + 0.12, { freq: 1900, to: 2900, type: 'sine', gain: 0.08, decay: 0.14 });
}

let budsT = 0;
onTick((dt) => {
  if (!suds.visible) return;
  budsT += dt;
  suds.children.forEach((b, i) => { b.position.y = b.userData.base.y + Math.sin(budsT * 3 + i) * 0.008; });
});

/** Put the sink in the counter along a back wall at (x, zWall), the wall's inner face. */
export function placeKitchenSink(parent, x, zWall) {
  sink.position.set(x, 0, zWall);
  parent.add(sink);
  // the counter's obstacle (in the room's furniture) already keeps her out of the sink
  const spot = new THREE.Vector3(x, 0, zWall + CT_D + 0.24);
  const badgeY = 1.75;
  badge.position.set(x, badgeY, zWall + cz + 0.1);
  parent.add(badge);
  sink.add(tapArea(0.8, 1.2, CT_D + 0.04, 0, 0.1, cz)); // the tap and the cupboard under it too
  const W = (lx, ly, lz) => sink.localToWorld(new THREE.Vector3(lx, ly, lz));

  registerStation({
    id: 'kitchen-sink',
    spot,
    face: Math.PI,
    targets: [sink],
    badge, badgeY, phase: 0.3,
    async arrive() {
      // come in close from the left side, so her face, her hands and the sink all show
      const look = W(0.1, CT_H + 0.55, cz + 0.45);
      const close = look.clone().add(new THREE.Vector3(-2.2, 0.75, 0.9));
      turnTo(Math.PI + 0.5, 0.4); // half towards the camera, so we see her face
      flyCamera(close, look, 1.0, false);
      // the tap goes on and the basin fills with bubbles
      stream.visible = true;
      suds.visible = true;
      const water = loopSound(0.22, waterSplash);
      await tween(0.8, (k) => { suds.scale.setScalar(0.001 + k); });
      // pick up the sponge, reach over the sink
      arms[0].pivot.add(sponge);
      sponge.position.set(0, -0.4, 0.05);
      scrubT = 0;
      await tween(0.45, (k) => { reach = k; });
      // each plate: off the stack, into the bubbles, scrub scrub, sparkle, into the rack
      for (const p of [...plates].reverse()) {
        if (!p.userData.dirt.visible) continue;
        const from = p.position.clone();
        const wash = new THREE.Vector3(-0.12, CT_H + 0.16, cz + 0.12);
        await tween(0.4, (k) => {
          p.position.lerpVectors(from, wash, k);
          p.position.y += Math.sin(k * Math.PI) * 0.12;
          p.rotation.x = k * 0.9; // tilted towards her
        });
        const scrubbing = loopSound(0.14, scrubSwish);
        await tween(0.25, (k) => { scrub = k; });
        for (let i = 0; i < 3; i++) {
          await tween(0.45, (k) => { p.rotation.y = Math.sin(k * Math.PI * 2) * 0.25; });
          burst(W(-0.12, CT_H + 0.2, cz + 0.12), 5);
        }
        scrubbing();
        p.userData.dirt.visible = false;
        sfx(squeak);
        burst(W(-0.12, CT_H + 0.22, cz + 0.12), 16);
        await tween(0.2, (k) => { scrub = 1 - k; });
        // into the rack, standing up
        const startPos = p.position.clone(), startRot = p.rotation.clone();
        rackPose(p);
        const endPos = p.position.clone(), endRot = p.rotation.clone();
        await tween(0.45, (k) => {
          p.position.lerpVectors(startPos, endPos, k);
          p.position.y += Math.sin(k * Math.PI) * 0.15;
          p.rotation.set(startRot.x + (endRot.x - startRot.x) * k, 0, startRot.z + (endRot.z - startRot.z) * k);
        });
      }
      washed = true;
      leftKitchen = false;
      // put the sponge down, the tap goes off, the bubbles pop
      await tween(0.4, (k) => { reach = 1 - k; });
      reach = 0; scrub = 0;
      head.rotation.x = 0;
      arms[0].pivot.remove(sponge);
      water();
      stream.visible = false;
      await tween(0.5, (k) => { suds.scale.setScalar(1 - k * 0.999); });
      suds.visible = false;
      burst(W(0, CT_H + 0.1, cz), 20);
      hop();
      await floatSmiley();
      await flyCamera(homePosition(), HOME_TARGET.clone(), 1.2, false);
      controls.update();
    },
  });
}

// for automated tests
window.__milasKitchenSink = {
  get dirty() { return plates.filter((p) => p.userData.dirt.visible).length; },
  get washed() { return washed; },
  girlPos: () => girl.position.clone(),
};
