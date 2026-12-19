// The dressing table: its mirror lights brighten and the hair panel opens. Stands against a wall, facing +x.
import * as THREE from 'three';
import { mesh, rbox, shade, canvasTex, starPath } from '../core/helpers.js';
import { tween } from '../core/tween.js';
import { burst } from '../core/sparkles.js';
import { registerStation } from '../core/stations.js';
import { addFootprint } from '../nav/nav.js';
import { makeBadge, makeGlow } from './props.js';

const vanity = new THREE.Group();
const VT_W = 1.0, VT_D = 0.48, VT_H = 0.72;
const vanityWood = '#ffffff';
const vTop = rbox(VT_D + 0.02, 0.06, VT_W, 0.03, vanityWood); vTop.position.set(0, VT_H, 0);
const vApron = rbox(VT_D - 0.04, 0.2, VT_W - 0.06, 0.03, '#fff3f9'); vApron.position.set(-0.01, VT_H - 0.13, 0);
const vDrawer = rbox(0.03, 0.13, 0.46, 0.02, '#ffc2dc'); vDrawer.position.set(VT_D / 2 - 0.02, VT_H - 0.13, 0);
const vKnob = mesh(new THREE.SphereGeometry(0.03, 12, 10), '#ffd23f'); vKnob.position.set(VT_D / 2 + 0.01, VT_H - 0.13, 0);
vanity.add(vTop, vApron, vDrawer, vKnob);
[[-1, -1], [-1, 1], [1, -1], [1, 1]].forEach(([sx, sz]) => {
  const leg = mesh(new THREE.CylinderGeometry(0.035, 0.022, VT_H - 0.2, 12), vanityWood);
  leg.position.set(sx * (VT_D / 2 - 0.05), (VT_H - 0.2) / 2, sz * (VT_W / 2 - 0.06));
  vanity.add(leg);
});
// little pouf tucked under the table
const pouf = mesh(new THREE.CylinderGeometry(0.17, 0.16, 0.3, 28), '#c9b2ff'); pouf.position.set(0.06, 0.15, 0);
const poufTop = mesh(new THREE.SphereGeometry(0.17, 28, 12, 0, Math.PI * 2, 0, Math.PI / 2), '#d9c7ff');
poufTop.scale.y = 0.35; poufTop.position.set(0.06, 0.3, 0);
vanity.add(pouf, poufTop);
// oval mirror with light bulbs and a heart on top
const mirror = new THREE.Group();
const MR_X = 0.32, MR_Y = 0.4; // half-width / half-height
const glassTex = canvasTex([128, 160], (g, w, h) => {
  const grd = g.createLinearGradient(0, 0, w, h);
  grd.addColorStop(0, '#f4fbff'); grd.addColorStop(0.5, '#cfe8fb'); grd.addColorStop(1, '#b7d3f2');
  g.fillStyle = grd; g.fillRect(0, 0, w, h);
  g.fillStyle = 'rgba(255,255,255,0.75)';
  g.save(); g.translate(w * 0.32, h * 0.32); g.rotate(-0.6);
  g.fillRect(-40, -6, 80, 9); g.fillRect(-30, 10, 60, 5);
  g.restore();
});
const mGlass = new THREE.Mesh(new THREE.CircleGeometry(1, 48), new THREE.MeshStandardMaterial({ map: glassTex, roughness: 0.15, metalness: 0.1, emissive: '#ffffff', emissiveIntensity: 0.15 }));
mGlass.scale.set(MR_X, MR_Y, 1);
mGlass.position.z = 0.012;
const mirrorFrameMat = new THREE.MeshStandardMaterial({ color: '#ffb3d1', roughness: 0.5 });
const mFrameGeo = new THREE.TorusGeometry(1, 0.11, 12, 64);
const mFrame = shade(new THREE.Mesh(mFrameGeo, mirrorFrameMat));
mFrame.scale.set(MR_X, MR_Y, 0.3);
const mBack = mesh(new THREE.CircleGeometry(1, 48), '#f7d0e2');
mBack.scale.set(MR_X + 0.02, MR_Y + 0.02, 1);
mirror.add(mBack, mGlass, mFrame);
const bulbMats = [];
for (let i = 0; i < 10; i++) {
  const a = (i / 10) * Math.PI * 2 + Math.PI / 10;
  const bm = new THREE.MeshStandardMaterial({ color: '#fff6d8', emissive: '#ffd98a', emissiveIntensity: 0.7 });
  bulbMats.push(bm);
  const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.03, 12, 10), bm);
  bulb.position.set(Math.cos(a) * (MR_X + 0.06), Math.sin(a) * (MR_Y + 0.06), 0.03);
  mirror.add(bulb);
}
const mHeartShape = new THREE.Shape();
mHeartShape.moveTo(0, -0.08);
mHeartShape.bezierCurveTo(-0.12, -0.01, -0.09, 0.09, 0, 0.045);
mHeartShape.bezierCurveTo(0.09, 0.09, 0.12, -0.01, 0, -0.08);
const mHeart = mesh(new THREE.ExtrudeGeometry(mHeartShape, { depth: 0.03, bevelEnabled: true, bevelSize: 0.01, bevelThickness: 0.01, bevelSegments: 2 }), '#ff74a6');
mHeart.position.set(0, MR_Y + 0.12, 0);
mirror.add(mHeart);
mirror.rotation.y = Math.PI / 2; // face +x
mirror.position.set(-VT_D / 2 + 0.03, VT_H + 0.52, 0);
vanity.add(mirror);
// things on the table: hairbrush, perfume bottle, jewellery box
const brush = new THREE.Group();
const brHandle = rbox(0.04, 0.025, 0.16, 0.012, '#c9b2ff'); brHandle.position.z = 0.09;
const brHead = rbox(0.09, 0.03, 0.11, 0.03, '#c9b2ff'); brHead.position.z = -0.03;
const brPad = rbox(0.075, 0.012, 0.09, 0.006, '#ffe1ee'); brPad.position.set(0, 0.02, -0.03);
brush.add(brHandle, brHead, brPad);
brush.position.set(0.08, VT_H + 0.045, 0.28); brush.rotation.y = 0.5;
const perfume = new THREE.Group();
const pfBottle = mesh(new THREE.SphereGeometry(0.055, 18, 14), new THREE.MeshStandardMaterial({ color: '#ff9ec4', roughness: 0.1, metalness: 0.1, transparent: true, opacity: 0.85 }));
pfBottle.scale.set(1, 1.15, 1); pfBottle.position.y = 0.06;
const pfCap = mesh(new THREE.CylinderGeometry(0.018, 0.022, 0.05, 10), '#ffd23f'); pfCap.position.y = 0.14;
perfume.add(pfBottle, pfCap);
perfume.position.set(-0.08, VT_H + 0.03, -0.3);
const jbox = new THREE.Group();
const jbBody = rbox(0.14, 0.08, 0.18, 0.02, '#ffffff'); jbBody.position.y = 0.04;
const jbLid = rbox(0.15, 0.03, 0.19, 0.015, '#ff74a6'); jbLid.position.y = 0.095;
const jbGem = new THREE.Mesh(new THREE.OctahedronGeometry(0.02), new THREE.MeshStandardMaterial({ color: '#b8f0ff', emissive: '#7fdcff', emissiveIntensity: 0.4 }));
jbGem.position.y = 0.125;
jbox.add(jbBody, jbLid, jbGem);
jbox.position.set(-0.06, VT_H + 0.03, -0.1); jbox.rotation.y = 0.2;
vanity.add(brush, perfume, jbox);

const badge = makeBadge((g) => {
  // hand mirror icon
  g.save();
  g.rotate(-0.35);
  g.fillStyle = '#b48be8';
  g.fillRect(-11, 18, 22, 52);
  g.beginPath(); g.arc(0, 70, 11, 0, Math.PI * 2); g.fill();
  g.fillStyle = '#ff74a6';
  g.beginPath(); g.ellipse(0, -16, 44, 50, 0, 0, Math.PI * 2); g.fill();
  g.fillStyle = '#d7efff';
  g.beginPath(); g.ellipse(0, -16, 32, 38, 0, 0, Math.PI * 2); g.fill();
  g.fillStyle = 'rgba(255,255,255,0.95)';
  g.beginPath(); g.ellipse(-11, -28, 7, 16, 0.5, 0, Math.PI * 2); g.fill();
  g.restore();
  g.fillStyle = '#ffd23f';
  starPath(g, 46, -50, 16);
});

// half-size floor footprint for walking around it, relative to its position
const FOOTPRINT = { x: [-0.26, 0.26], z: [-0.52, 0.52] };

/** Put the dressing table in a room with its back against the left wall at (x, z). */
export function placeVanity(parent, x, z) {
  vanity.position.set(x, 0, z);
  parent.add(vanity);
  addFootprint(vanity.position, FOOTPRINT);
  const frontX = vanity.position.x + VT_D / 2;
  const glow = makeGlow(parent, frontX + 0.35, vanity.position.z);
  const badgeY = VT_H + 1.45;
  badge.position.set(vanity.position.x + 0.35, badgeY, vanity.position.z);
  parent.add(badge);
  registerStation({
    id: 'vanity',
    spot: new THREE.Vector3(frontX + 0.55, 0, vanity.position.z),
    face: -Math.PI / 2,
    panel: 'hair',
    frameH: 1.75,
    targetY: 0.9,
    targets: [vanity],
    badge, glow, badgeY, phase: 1.2, pulseMat: mirrorFrameMat,
    async arrive() {
      await tween(0.5, (k) => { bulbMats.forEach((m) => { m.emissiveIntensity = 0.7 + k * 1.3; }); });
      burst(new THREE.Vector3(frontX - 0.1, VT_H + 0.6, vanity.position.z), 30);
    },
    leave() { tween(0.6, (k) => { bulbMats.forEach((m) => { m.emissiveIntensity = 2 - k * 1.3; }); }); },
  });
}
