// The bathroom sink with its mirror: tap it and she brushes her teeth, then a sparkly tooth pops up.
// It stands against a left wall (the basin sticks out towards +x).
import * as THREE from 'three';
import { mat, mesh, rbox, canvasTex } from '../core/helpers.js';
import { world, controls, flyCamera, homePosition, HOME_TARGET } from '../core/engine.js';
import { tween, wait } from '../core/tween.js';
import { onTick } from '../core/loop.js';
import { burst } from '../core/sparkles.js';
import { registerStation } from '../core/stations.js';
import { addFootprint } from '../nav/nav.js';
import { girl, arms, head, hop, turnTo } from '../girl/girl.js';
import { makeBadge, makeGlow } from './props.js';

const WHITE = '#ffffff';
const GOLD = '#ffd23f';

const sink = new THREE.Group();
const pedestal = mesh(new THREE.CylinderGeometry(0.1, 0.15, 0.78, 16), WHITE); pedestal.position.set(0.22, 0.39, 0);
const basinMat = new THREE.MeshStandardMaterial({ color: WHITE, roughness: 0.6 });
const basin = rbox(0.48, 0.18, 0.66, 0.08, basinMat); basin.position.set(0.25, 0.86, 0);
const bowlIn = new THREE.Mesh(new THREE.CircleGeometry(0.18, 24), mat('#cdeaff')); bowlIn.rotation.x = -Math.PI / 2; bowlIn.scale.y = 1.3; bowlIn.position.set(0.28, 0.952, 0);
const tapBase = mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.16, 12), GOLD); tapBase.position.set(0.07, 1.02, 0);
const tapSpout = mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.14, 12), GOLD); tapSpout.rotation.z = Math.PI / 2; tapSpout.position.set(0.13, 1.09, 0);
const hot = mesh(new THREE.SphereGeometry(0.03, 10, 8), '#ff9ec4'); hot.position.set(0.07, 0.99, -0.1);
const cold = mesh(new THREE.SphereGeometry(0.03, 10, 8), '#9fd8ff'); cold.position.set(0.07, 0.99, 0.1);
// a cup with two toothbrushes: the pink one is hers
const cup = mesh(new THREE.CylinderGeometry(0.04, 0.035, 0.1, 14), '#ffd1e4'); cup.position.set(0.14, 1.0, 0.24);
function toothbrush(color) {
  const b = new THREE.Group();
  const handle = mesh(new THREE.CylinderGeometry(0.009, 0.009, 0.18, 6), color);
  const bristles = rbox(0.022, 0.035, 0.03, 0.006, WHITE); bristles.position.set(0.016, 0.075, 0);
  const paste = mesh(new THREE.SphereGeometry(0.014, 8, 6), '#9fe0ff'); paste.scale.set(1, 0.7, 1.6); paste.position.set(0.03, 0.075, 0);
  paste.visible = false;
  b.add(handle, bristles, paste);
  b.userData.paste = paste;
  return b;
}
const myBrush = toothbrush('#ff74a6'); myBrush.rotation.x = 0.2; myBrush.position.set(0.14, 1.1, 0.26);
const otherBrush = toothbrush('#5ac8fa'); otherBrush.rotation.x = -0.2; otherBrush.position.set(0.14, 1.1, 0.22);
const soap = rbox(0.09, 0.04, 0.06, 0.02, '#b8f0ff'); soap.position.set(0.14, 0.97, -0.24);
sink.add(pedestal, basin, bowlIn, tapBase, tapSpout, hot, cold, cup, myBrush, otherBrush, soap);

// the mirror: an oval with a shiny pale-blue face and a white frame
const shineTex = canvasTex([128, 160], (g, w, h) => {
  const grd = g.createLinearGradient(0, 0, w, h);
  grd.addColorStop(0, '#f2fbff'); grd.addColorStop(0.5, '#cfe9fb'); grd.addColorStop(1, '#e9f6ff');
  g.fillStyle = grd; g.fillRect(0, 0, w, h);
  g.strokeStyle = 'rgba(255,255,255,0.9)'; g.lineCap = 'round';
  g.lineWidth = 10; g.beginPath(); g.moveTo(26, 70); g.lineTo(62, 34); g.stroke();
  g.lineWidth = 6; g.beginPath(); g.moveTo(34, 92); g.lineTo(80, 46); g.stroke();
});
const mirror = new THREE.Group();
const glass = new THREE.Mesh(new THREE.CircleGeometry(0.34, 32), new THREE.MeshBasicMaterial({ map: shineTex, toneMapped: false }));
glass.position.z = 0.025;
const frameMat = new THREE.MeshStandardMaterial({ color: WHITE, roughness: 0.6 });
const frame = mesh(new THREE.TorusGeometry(0.35, 0.045, 10, 40), frameMat); frame.position.z = 0.02;
const bow = mesh(new THREE.SphereGeometry(0.05, 12, 10), '#ff9ec4'); bow.position.set(0, 0.4, 0.05);
mirror.add(glass, frame, bow);
mirror.scale.set(1, 1.25, 1);
mirror.rotation.y = Math.PI / 2;
mirror.position.set(0.0, 1.72, 0);
const shelf = rbox(0.14, 0.03, 0.6, 0.01, '#e9f6ff'); shelf.position.set(0.07, 1.2, 0);
const bottle1 = mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.12, 12), '#b48be8'); bottle1.position.set(0.07, 1.27, -0.18);
const bottle2 = mesh(new THREE.CylinderGeometry(0.025, 0.03, 0.09, 12), '#8fdcb0'); bottle2.position.set(0.07, 1.26, 0.18);
sink.add(mirror, shelf, bottle1, bottle2);

const badge = makeBadge((g) => {
  // a toothbrush with a blob of toothpaste and a happy tooth
  g.save(); g.rotate(-0.5);
  g.fillStyle = '#ff74a6';
  g.beginPath(); g.moveTo(-70, -8); g.lineTo(30, -8); g.lineTo(30, 8); g.lineTo(-70, 8); g.closePath(); g.fill();
  g.beginPath(); g.arc(-70, 0, 8, 0, Math.PI * 2); g.fill();
  g.fillStyle = '#ffffff'; g.strokeStyle = '#d6e6f5'; g.lineWidth = 3;
  for (let i = 0; i < 5; i++) { g.fillRect(18 + i * 9, -34, 7, 26); g.strokeRect(18 + i * 9, -34, 7, 26); }
  g.fillStyle = '#7cc8ff';
  g.beginPath(); g.ellipse(38, -44, 26, 11, 0, 0, Math.PI * 2); g.fill();
  g.fillStyle = '#ffffff';
  g.beginPath(); g.ellipse(32, -48, 8, 4, 0, 0, Math.PI * 2); g.fill();
  g.restore();
  g.fillStyle = '#ffd23f';
  [[-46, -46, 9], [52, 40, 7]].forEach(([x, y, r]) => { g.beginPath(); for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2, rr = i % 2 ? r * 0.4 : r; g.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); } g.fill(); });
});

// ---------------------------------------------------------------------------
// Brushing: her right arm lifts the brush to her mouth and scrubs (laid over the idle pose each frame)
// ---------------------------------------------------------------------------
const brushArm = arms[0];
let brushAmt = 0; // 0 arm down .. 1 brush at her mouth
let scrub = 0; // how hard she's scrubbing right now
let scrubT = 0;
const ARM_UP_X = -2.05, ARM_UP_Z = -brushArm.side * 0.5;
onTick((dt) => {
  if (brushAmt <= 0) return;
  scrubT += dt;
  const p = brushArm.pivot.rotation;
  p.x += (ARM_UP_X - p.x) * brushAmt;
  p.z += (ARM_UP_Z + Math.sin(scrubT * 22) * 0.12 * scrub - p.z) * brushAmt;
  head.rotation.z = Math.sin(scrubT * 11) * 0.05 * scrub;
});

// foamy bubbles round her mouth while she brushes
const foamMat = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.3, transparent: true });
const foam = Array.from({ length: 7 }, () => {
  const f = new THREE.Mesh(new THREE.SphereGeometry(1, 10, 8), foamMat);
  f.visible = false;
  return f;
});
let foamOn = 0;
onTick((dt, elapsed) => {
  foam.forEach((f, i) => {
    f.visible = foamOn > 0.01;
    if (!f.visible) return;
    const a = i * 0.9 + elapsed * 0.6;
    const local = new THREE.Vector3(Math.cos(a) * 0.09, 1.02 + Math.sin(a * 1.7) * 0.03, 0.29 + Math.sin(a) * 0.02);
    f.position.copy(girl.localToWorld(local));
    f.scale.setScalar((0.018 + (i % 3) * 0.008) * foamOn * (1 + Math.sin(elapsed * 6 + i) * 0.15));
  });
  foamMat.opacity = Math.min(1, foamOn);
});

// a shiny tooth with a smile and twinkles pops up over her head
const toothTex = canvasTex([128, 128], (g, w) => {
  const c = w / 2;
  g.fillStyle = '#7cc8ff'; g.beginPath(); g.arc(c, c, 60, 0, Math.PI * 2); g.fill();
  g.fillStyle = '#ffffff';
  g.beginPath();
  g.moveTo(c - 34, c - 22);
  g.bezierCurveTo(c - 36, c - 52, c - 6, c - 48, c, c - 38);
  g.bezierCurveTo(c + 6, c - 48, c + 36, c - 52, c + 34, c - 22);
  g.bezierCurveTo(c + 32, c, c + 24, c + 10, c + 20, c + 34);
  g.bezierCurveTo(c + 16, c + 52, c + 4, c + 50, c + 2, c + 30);
  g.lineTo(c - 2, c + 30);
  g.bezierCurveTo(c - 4, c + 50, c - 16, c + 52, c - 20, c + 34);
  g.bezierCurveTo(c - 24, c + 10, c - 32, c, c - 34, c - 22);
  g.fill();
  g.fillStyle = '#2b1d17';
  g.beginPath(); g.arc(c - 11, c - 14, 4.5, 0, Math.PI * 2); g.arc(c + 11, c - 14, 4.5, 0, Math.PI * 2); g.fill();
  g.strokeStyle = '#2b1d17'; g.lineWidth = 4; g.lineCap = 'round';
  g.beginPath(); g.arc(c, c - 4, 10, 0.3, Math.PI - 0.3); g.stroke();
  g.fillStyle = 'rgba(255,140,170,0.7)';
  g.beginPath(); g.arc(c - 22, c - 4, 5, 0, Math.PI * 2); g.arc(c + 22, c - 4, 5, 0, Math.PI * 2); g.fill();
  g.fillStyle = '#ffd23f';
  [[c + 40, c - 40, 12], [c - 42, c + 30, 9]].forEach(([x, y, r]) => { g.beginPath(); for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2, rr = i % 2 ? r * 0.35 : r; g.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); } g.fill(); });
});
function floatTooth() {
  const m = new THREE.SpriteMaterial({ map: toothTex, transparent: true, depthWrite: false });
  const s = new THREE.Sprite(m);
  s.renderOrder = 9;
  world.add(s);
  const at = girl.position.clone();
  return tween(2.0, (k) => {
    const pop = k < 0.15 ? k / 0.15 : 1;
    s.position.set(at.x + Math.sin(k * 7) * 0.03, at.y + 1.75 + k * 0.5, at.z);
    s.scale.setScalar(0.32 * pop * (k < 0.15 ? 1 + Math.sin(pop * Math.PI) * 0.25 : 1));
    m.opacity = k < 0.7 ? 1 : 1 - (k - 0.7) / 0.3;
  }, (t) => t).then(() => { world.remove(s); m.dispose(); });
}

/** Put the sink against a left wall at (x, z); the mirror hangs above it. */
export function placeSink(parent, x, z) {
  sink.position.set(x, 0, z);
  parent.add(sink);
  foam.forEach((f) => parent.add(f));
  addFootprint(sink.position, { x: [0, 0.52], z: [-0.35, 0.35] });
  const spot = new THREE.Vector3(x + 0.95, 0, z);
  const glow = makeGlow(parent, spot.x - 0.15, z);
  const badgeY = 2.55;
  badge.position.set(x + 0.4, badgeY, z);
  parent.add(badge);
  const brushHome = { pos: myBrush.position.clone(), rot: myBrush.rotation.clone() };

  registerStation({
    id: 'sink',
    spot,
    face: -Math.PI / 2,
    targets: [sink],
    badge, glow, badgeY, phase: 0.7, pulseMat: frameMat,
    async arrive() {
      // come in close, pick up the brush, squeeze on some toothpaste
      const look = new THREE.Vector3(spot.x - 0.15, 1.05, z);
      const close = look.clone().add(new THREE.Vector3(2.1, 0.7, 2.3));
      flyCamera(close, look, 1.0, false);
      await wait(0.3);
      // turn half towards the camera so we can see her brushing
      const faceCam = Math.atan2(close.x - girl.position.x, close.z - girl.position.z);
      const turning = turnTo((faceCam - Math.PI / 2) / 2 + 0.25, 0.4);
      sink.remove(myBrush);
      brushArm.pivot.add(myBrush);
      myBrush.position.set(-brushArm.side * 0.07, -0.37, 0.03);
      myBrush.rotation.set(0, 0, -brushArm.side * Math.PI / 2);
      myBrush.userData.paste.visible = true;
      scrubT = 0;
      await Promise.all([turning, tween(0.5, (k) => { brushAmt = k; })]);
      // scrub scrub scrub
      await tween(0.3, (k) => { scrub = k; foamOn = k; });
      const mouth = () => girl.localToWorld(new THREE.Vector3(0, 1.05, 0.32));
      for (let i = 0; i < 4; i++) {
        await wait(0.55);
        burst(mouth(), 5);
      }
      myBrush.userData.paste.visible = false;
      await tween(0.3, (k) => { scrub = 1 - k; });
      await tween(0.45, (k) => { brushAmt = 1 - k; foamOn = 1 - k; });
      brushAmt = 0; scrub = 0; foamOn = 0;
      head.rotation.z = 0;
      brushArm.pivot.remove(myBrush);
      myBrush.position.copy(brushHome.pos);
      myBrush.rotation.copy(brushHome.rot);
      sink.add(myBrush);
      // a big clean smile
      hop();
      burst(mouth(), 24);
      await floatTooth();
      await flyCamera(homePosition(), HOME_TARGET.clone(), 1.2, false);
      controls.update();
    },
  });
}
