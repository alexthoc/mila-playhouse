// The magic closet: opens its doors and shows the closet panel. Stands against a wall, facing +x.
import * as THREE from 'three';
import { mat, mesh, rbox, starPath } from '../core/helpers.js';
import { tween } from '../core/tween.js';
import { burst } from '../core/sparkles.js';
import { registerStation } from '../core/stations.js';
import { addFootprint } from '../nav/nav.js';
import { OUTFITS } from '../customize/catalog/clothes.js';
import { makeBadge, makeGlow } from './props.js';

const closet = new THREE.Group();
const CL_W = 1.35, CL_H = 2.1, CL_D = 0.62;
const closetCol = '#fff6fb';
const cBack = rbox(0.06, CL_H, CL_W, 0.02, '#f3e3ff'); cBack.position.set(-CL_D / 2 + 0.03, CL_H / 2 + 0.05, 0);
const cSideA = rbox(CL_D, CL_H, 0.06, 0.02, closetCol); cSideA.position.set(0, CL_H / 2 + 0.05, -CL_W / 2 + 0.03);
const cSideB = cSideA.clone(); cSideB.position.z = CL_W / 2 - 0.03;
const cTop = rbox(CL_D + 0.08, 0.1, CL_W + 0.1, 0.04, closetCol); cTop.position.set(0.02, CL_H + 0.08, 0);
const cBottom = rbox(CL_D, 0.12, CL_W, 0.03, closetCol); cBottom.position.set(0, 0.11, 0);
const crown = new THREE.Group();
const crownBase = rbox(0.14, 0.18, 0.9, 0.05, '#ffb3d1'); crownBase.position.set(0.08, CL_H + 0.22, 0);
crown.add(crownBase);
[-0.3, 0, 0.3].forEach((z, i) => {
  const s = mesh(new THREE.SphereGeometry(i === 1 ? 0.09 : 0.065, 16, 12), '#ffd23f');
  s.position.set(0.08, CL_H + 0.36 + (i === 1 ? 0.04 : 0), z);
  crown.add(s);
});
closet.add(cBack, cSideA, cSideB, cTop, cBottom, crown);
// interior: rail + hanging clothes in the outfit colours
const railBar = mesh(new THREE.CylinderGeometry(0.018, 0.018, CL_W - 0.12, 10), '#e0b25c');
railBar.rotation.x = Math.PI / 2; railBar.position.set(-0.02, CL_H - 0.18, 0);
closet.add(railBar);
const hangingCols = [...OUTFITS.dresses, ...OUTFITS.shirts].map((o) => o.color);
hangingCols.forEach((c, i) => {
  const z = -0.5 + i * 0.2;
  const item = rbox(0.34, i < 3 ? 0.95 : 0.55, 0.06, 0.03, c);
  item.position.set(-0.02, CL_H - 0.25 - (i < 3 ? 0.475 : 0.275), z);
  const hook = mesh(new THREE.TorusGeometry(0.035, 0.008, 6, 12, Math.PI * 1.4), '#c9c9c9');
  hook.position.set(-0.02, CL_H - 0.16, z);
  hook.rotation.y = Math.PI / 2;
  closet.add(item, hook);
});
[['#ff74a6', -0.38], ['#e3264a', 0], ['#ffd23f', 0.38]].forEach(([c, z]) => {
  const s = rbox(0.22, 0.1, 0.12, 0.04, c); s.position.set(0.02, 0.22, z); closet.add(s);
});
// doors
const doorMat = mat('#ffd7ea');
function makeDoor(sign) {
  const pivot = new THREE.Group();
  const dw = CL_W / 2 - 0.02;
  const door = rbox(0.06, CL_H - 0.18, dw, 0.025, doorMat);
  door.position.set(0, 0, sign * dw / 2);
  const panel = rbox(0.02, CL_H - 0.6, dw - 0.18, 0.01, '#ffc2dc');
  panel.position.set(0.035, 0.05, sign * dw / 2);
  const heart = new THREE.Shape();
  heart.moveTo(0, -0.06);
  heart.bezierCurveTo(-0.09, -0.01, -0.07, 0.07, 0, 0.035);
  heart.bezierCurveTo(0.07, 0.07, 0.09, -0.01, 0, -0.06);
  const hm = mesh(new THREE.ExtrudeGeometry(heart, { depth: 0.015, bevelEnabled: false }), '#ff74a6');
  hm.rotation.y = Math.PI / 2;
  hm.position.set(0.045, 0.55, sign * dw / 2);
  const knob = mesh(new THREE.SphereGeometry(0.04, 14, 10), '#ffd23f');
  knob.position.set(0.06, 0, sign * (dw - 0.09));
  pivot.add(door, panel, hm, knob);
  pivot.position.set(CL_D / 2 - 0.01, CL_H / 2 + 0.07, -sign * (CL_W / 2 - 0.01));
  return pivot;
}
const doorL = makeDoor(1);   // hinge at -z, extends to +z
const doorR = makeDoor(-1);  // hinge at +z, extends to -z
closet.add(doorL, doorR);
let doorAmount = 0;
function setDoors(k) {
  doorAmount = k;
  doorL.rotation.y = k * 1.85;
  doorR.rotation.y = -k * 1.85;
}

const badge = makeBadge((g) => {
  // hanger + dress icon
  g.strokeStyle = '#7a5aa6'; g.lineWidth = 8; g.lineCap = 'round';
  g.beginPath(); g.arc(0, -52, 12, Math.PI, Math.PI * 2.4); g.stroke();
  g.beginPath(); g.moveTo(0, -36); g.lineTo(-48, -10); g.moveTo(0, -36); g.lineTo(48, -10); g.stroke();
  g.fillStyle = '#ff74a6';
  g.beginPath();
  g.moveTo(-18, -22); g.lineTo(18, -22); g.lineTo(22, 0); g.lineTo(46, 62); g.lineTo(-46, 62); g.lineTo(-22, 0); g.closePath(); g.fill();
  g.fillStyle = '#ffd23f';
  starPath(g, 0, 26, 14);
});

// half-size floor footprint for walking around it, relative to its position
const FOOTPRINT = { x: [-0.33, 0.33], z: [-0.7, 0.7] };

/** Put the closet in a room with its back against the left wall at (x, z). */
export function placeCloset(parent, x, z) {
  closet.position.set(x, 0, z);
  parent.add(closet);
  addFootprint(closet.position, FOOTPRINT);
  const frontX = closet.position.x + CL_D / 2;
  const glow = makeGlow(parent, frontX + 0.35, closet.position.z);
  const badgeY = CL_H + 0.95;
  badge.position.set(closet.position.x + 0.4, badgeY, closet.position.z);
  parent.add(badge);
  registerStation({
    id: 'closet',
    spot: new THREE.Vector3(frontX + 0.62, 0, closet.position.z),
    face: -Math.PI / 2,
    panel: 'closet',
    frameH: 2.05,
    targetY: 0.74,
    targets: [closet],
    badge, glow, badgeY, phase: 0, pulseMat: doorMat,
    async arrive() {
      await tween(0.7, (k) => setDoors(k));
      burst(new THREE.Vector3(frontX + 0.1, 1.2, closet.position.z), 30);
    },
    leave() { tween(0.6, (k) => setDoors(1 - k)); },
  });
}
