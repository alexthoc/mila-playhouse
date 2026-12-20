// The bath: tap it and she climbs in and sits in the bubbles with only her head poking out,
// next to the rubber duck, until the next tap. The bath stands against a back wall, taps on the left.
import * as THREE from 'three';
import { mat, mesh, rbox } from '../core/helpers.js';
import { tween } from '../core/tween.js';
import { onTick } from '../core/loop.js';
import { burst } from '../core/sparkles.js';
import { registerStation } from '../core/stations.js';
import { addFootprint } from '../nav/nav.js';
import { girl, sitDown, standUp, hop } from '../girl/girl.js';
import { makeBadge, makeGlow, floatSmiley } from './props.js';

const WHITE = '#ffffff';
const GOLD = '#ffd23f';
const L = 1.8, D = 0.96, H = 0.52;
const WATER_Y = 0.1 + H + 0.015;

const bath = new THREE.Group();
const bodyMat = new THREE.MeshStandardMaterial({ color: WHITE, roughness: 0.6 });
const body = rbox(L, H, D, 0.12, bodyMat); body.position.y = 0.1 + H / 2;
// a blue stripe round the outside
const stripe = rbox(L + 0.01, 0.07, D + 0.01, 0.03, '#9fd8ff'); stripe.position.y = 0.32;
// the rim, with the water just inside it
const rimY = 0.1 + H + 0.04;
const rimF = rbox(L, 0.09, 0.12, 0.04, WHITE); rimF.position.set(0, rimY, D / 2 - 0.06);
const rimB = rimF.clone(); rimB.position.z = -D / 2 + 0.06;
const rimL = rbox(0.14, 0.09, D, 0.04, WHITE); rimL.position.set(-L / 2 + 0.07, rimY, 0);
const rimR = rimL.clone(); rimR.position.x = L / 2 - 0.07;
const water = new THREE.Mesh(new THREE.PlaneGeometry(L - 0.24, D - 0.2), mat('#8fd3ff', { roughness: 0.15 }));
water.rotation.x = -Math.PI / 2; water.position.y = WATER_Y;
bath.add(body, stripe, rimF, rimB, rimL, rimR, water);

// bubbly foam on the water; it puffs up when she gets in
const foamMat = mat('#ffffff', { roughness: 0.4 });
const foamGeo = new THREE.SphereGeometry(1, 12, 10);
const foam = [[-0.45, 0.05, 0.09], [-0.32, -0.12, 0.11], [-0.18, 0.1, 0.08], [0.2, -0.05, 0.1], [0.34, 0.12, 0.08], [0.46, -0.1, 0.09], [0.05, 0.16, 0.06], [-0.6, -0.15, 0.07],
  [0.6, 0.1, 0.08], [-0.05, -0.16, 0.07], [0.15, 0.17, 0.07], [-0.62, 0.14, 0.07]].map(([x, z, r]) => {
  const f = mesh(foamGeo, foamMat); f.scale.set(r, r * 0.6, r); f.position.set(x, WATER_Y + 0.005, z);
  bath.add(f);
  return { f, r, x, z };
});
// a collar of bubbles round her neck while she's in
const SEAT_X = -0.3; // where she sits, along the bath (bath-local)
const neckFoam = Array.from({ length: 9 }, (_, i) => {
  const a = (i / 9) * Math.PI * 2;
  const f = mesh(foamGeo, foamMat);
  f.position.set(SEAT_X + Math.cos(a) * 0.2, WATER_Y + 0.02, Math.sin(a) * 0.17);
  f.scale.setScalar(0.001);
  f.visible = false;
  bath.add(f);
  return f;
});

// a rubber duck floating in the bubbles
const duck = new THREE.Group();
const dBody = mesh(new THREE.SphereGeometry(0.08, 14, 12), GOLD); dBody.scale.set(1.3, 0.85, 1);
const dHead = mesh(new THREE.SphereGeometry(0.05, 14, 12), GOLD); dHead.position.set(0.07, 0.08, 0);
const beak = mesh(new THREE.ConeGeometry(0.022, 0.05, 10), '#ff8c42'); beak.rotation.z = -Math.PI / 2; beak.position.set(0.13, 0.075, 0);
const eyeGeo = new THREE.SphereGeometry(0.009, 8, 6);
const eyeL = mesh(eyeGeo, '#333333'); eyeL.position.set(0.1, 0.1, 0.035);
const eyeR = eyeL.clone(); eyeR.position.z = -0.035;
duck.add(dBody, dHead, beak, eyeL, eyeR);
bath.add(duck);
// golden taps at the left end
const spout = mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.22, 12), GOLD);
spout.rotation.x = Math.PI / 2; spout.position.set(-L / 2 + 0.22, rimY + 0.18, -D / 2 + 0.17);
const riser = mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.2, 12), GOLD); riser.position.set(-L / 2 + 0.22, rimY + 0.09, -D / 2 + 0.06);
[-0.11, 0.11].forEach((dx, i) => {
  const knob = mesh(new THREE.SphereGeometry(0.04, 12, 10), i ? '#9fd8ff' : '#ff9ec4');
  knob.position.set(-L / 2 + 0.22 + dx, rimY + 0.08, -D / 2 + 0.06); bath.add(knob);
});
bath.add(spout, riser);
// little golden feet
[[-1, -1], [-1, 1], [1, -1], [1, 1]].forEach(([sx, sz]) => {
  const foot = mesh(new THREE.SphereGeometry(0.06, 12, 10), GOLD);
  foot.position.set(sx * (L / 2 - 0.15), 0.06, sz * (D / 2 - 0.12)); bath.add(foot);
});

// soap bubbles that float up out of the bath while she's in it
const bubbleMat = new THREE.MeshStandardMaterial({ color: '#e6f6ff', roughness: 0.1, transparent: true, opacity: 0.75 });
const floaters = Array.from({ length: 8 }, (_, i) => {
  const b = new THREE.Mesh(foamGeo, bubbleMat);
  b.visible = false;
  bath.add(b);
  return { b, t: i / 8, x: 0, z: 0, s: 0.03 };
});

let bathing = 0; // 0 out .. 1 in (fades the bath-time extras in and out)
let duckGoal = 0; // 0 duck in the middle .. 1 duck paddling next to her
onTick((dt, elapsed) => {
  // the duck bobs, and paddles in a little circle next to her while she's in
  const dx = 0.12 + (SEAT_X + 0.42 - 0.12) * duckGoal;
  const circle = duckGoal * 0.06;
  duck.position.set(dx + Math.cos(elapsed * 0.8) * circle, WATER_Y + 0.015 + Math.sin(elapsed * 2.2) * 0.012, 0.02 + Math.sin(elapsed * 0.8) * circle);
  duck.rotation.set(Math.sin(elapsed * 1.7) * 0.06, 0.5 + duckGoal * 2.4 + Math.sin(elapsed * 0.6) * 0.2, Math.sin(elapsed * 2.2) * 0.05);
  // foam puffs up
  foam.forEach(({ f, r }, i) => { const s = r * (1 + bathing * 0.45 + Math.sin(elapsed * 1.5 + i) * 0.04 * bathing); f.scale.set(s, s * 0.6, s); });
  neckFoam.forEach((f, i) => {
    f.visible = bathing > 0.01;
    f.scale.setScalar((0.07 + (i % 3) * 0.015) * bathing * (1 + Math.sin(elapsed * 2 + i) * 0.06));
  });
  // floating bubbles
  floaters.forEach((fl, i) => {
    fl.b.visible = bathing > 0.5;
    if (!fl.b.visible) return;
    fl.t += dt * 0.35;
    if (fl.t > 1) { fl.t -= 1; fl.x = (Math.random() - 0.5) * (L - 0.5); fl.z = (Math.random() - 0.5) * (D - 0.35); fl.s = 0.025 + Math.random() * 0.03; }
    fl.b.position.set(fl.x + Math.sin(fl.t * 6 + i) * 0.05, WATER_Y + fl.t * 1.1, fl.z);
    fl.b.scale.setScalar(fl.s * Math.min(1, fl.t * 6) * (fl.t > 0.85 ? (1 - fl.t) / 0.15 : 1));
  });
});

const badge = makeBadge((g) => {
  // a bath full of bubbles with a rubber duck
  g.fillStyle = '#ffffff'; g.strokeStyle = '#cfe9fb'; g.lineWidth = 3;
  [[-40, -10, 20], [-16, -22, 24], [12, -16, 20], [36, -6, 16], [-56, 6, 12]].forEach(([x, y, r]) => { g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill(); g.stroke(); });
  g.strokeStyle = '#9fd8ff'; g.lineWidth = 4;
  [[52, -40, 9], [64, -62, 6], [-30, -56, 7]].forEach(([x, y, r]) => { g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.stroke(); });
  g.fillStyle = '#ffd23f';
  g.beginPath(); g.ellipse(26, -26, 18, 12, 0, 0, Math.PI * 2); g.fill();
  g.beginPath(); g.arc(38, -42, 10, 0, Math.PI * 2); g.fill();
  g.fillStyle = '#ff8c42'; g.beginPath(); g.moveTo(46, -44); g.lineTo(58, -40); g.lineTo(46, -37); g.fill();
  g.fillStyle = '#333'; g.beginPath(); g.arc(40, -45, 2.5, 0, Math.PI * 2); g.fill();
  g.fillStyle = '#7cc4f2';
  g.beginPath(); g.moveTo(-72, 0); g.lineTo(72, 0); g.quadraticCurveTo(68, 46, 40, 46); g.lineTo(-40, 46); g.quadraticCurveTo(-68, 46, -72, 0); g.fill();
  g.fillStyle = '#ffd23f'; g.fillRect(-50, 44, 10, 14); g.fillRect(40, 44, 10, 14);
});

// how deep she sits: her hips this high above the floor puts the water just under her chin
const SEAT_Y = 0.11;

/** Put the bath with its back against a back wall, centred at (x, z). */
export function placeBath(parent, x, z) {
  bath.position.set(x, 0, z);
  parent.add(bath);
  addFootprint(bath.position, { x: [-L / 2, L / 2], z: [-D / 2 - 0.02, D / 2] });
  const spot = new THREE.Vector3(x + SEAT_X + 0.1, 0, z + D / 2 + 0.6);
  const glow = makeGlow(parent, spot.x, spot.z - 0.05);
  const badgeY = 1.75;
  badge.position.set(x, badgeY, z + 0.1);
  parent.add(badge);
  const seat = new THREE.Vector3(x + SEAT_X, SEAT_Y, z);
  const overRim = new THREE.Vector3(x + SEAT_X, 0, z + D / 2 - 0.05);

  registerStation({
    id: 'bath',
    spot,
    face: Math.PI,
    stay: true,
    view: { pos: new THREE.Vector3(x + 1.9, 2.5, z + 3.3), target: new THREE.Vector3(x - 0.05, 0.7, z) },
    targets: [bath],
    badge, glow, badgeY, phase: 1.9, pulseMat: bodyMat,
    async arrive() {
      // a big hop over the side, turning to lean back by the taps, then sink into the bubbles
      const p0 = girl.position.clone();
      const r0 = girl.rotation.y;
      await tween(0.6, (k) => {
        girl.position.lerpVectors(p0, overRim, k);
        girl.position.y = Math.sin(k * Math.PI) * 0.75 + k * 0.25;
        girl.rotation.y = r0 + (Math.PI / 2 - r0) * k;
      });
      tween(0.6, (k) => { bathing = k; duckGoal = k; });
      await sitDown(seat, 0.7);
      burst(new THREE.Vector3(x + SEAT_X, WATER_Y + 0.25, z), 30);
    },
    async leave() {
      // pop up out of the bubbles and hop back out onto the bath mat
      tween(0.5, (k) => { bathing = 1 - k; duckGoal = 1 - k; });
      const from = girl.position.clone();
      await tween(0.35, (k) => { girl.position.y = from.y + (0.4 - from.y) * k; });
      burst(new THREE.Vector3(x + SEAT_X, WATER_Y + 0.4, z), 20);
      await standUp(spot, 0.55);
      await hop();
      bathing = 0; duckGoal = 0;
      burst(girl.position.clone().setY(1.0), 26);
      await floatSmiley(); // all clean!
    },
  });
}
