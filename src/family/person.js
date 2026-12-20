// A grown-up in the same cosy style as Mila: round head with her kind of face, a cylinder body,
// capsule arms and legs, with one fixed outfit and hairstyle drawn straight onto the model.
// Used for Mom and Dad (family/index.js says what they wear) and the teacher at school
// (rooms/school/teacher.js). Low-poly, cached materials.
//
// buildPerson(look) returns { root, update(dt, elapsed, walking) }. root stands on the floor at y = 0.
// look = {
//   skin, hair: colour, hairStyle: 'short' | 'bob' | 'long' (long and straight down her back),
//   top: shirt or dress colour, dress: true for a dress (skirt to the knee, bare legs),
//   blush: false for no rosy cheeks, lips: smile colour (default rosy red),
//   flowers: colour of little flowers printed on the top/dress (optional),
//   skirt: with dress, a skirt in this colour under a short-sleeved top in `top` (optional),
//   long: with dress, the skirt goes down to the ankles,
//   pants: trouser colour (no dress), shoes: colour, lashes: true for eyelashes, scale,
// }
import * as THREE from 'three';
import { mat, mesh, rbox, canvasTex } from '../core/helpers.js';

const HEAD_Y = 1.58, HEAD_R = 0.22;
const HIP_Y = 0.86;

// shared geometry (every person reuses the same shapes)
const G = {
  head: new THREE.SphereGeometry(HEAD_R, 28, 22),
  eye: new THREE.SphereGeometry(0.038, 14, 12),
  shine: new THREE.SphereGeometry(0.011, 8, 6),
  lash: new THREE.TorusGeometry(0.034, 0.005, 5, 10, Math.PI * 0.8),
  cheek: new THREE.CircleGeometry(0.035, 16),
  smile: new THREE.TorusGeometry(0.038, 0.009, 6, 16, Math.PI),
  nose: new THREE.SphereGeometry(0.017, 10, 8),
  neck: new THREE.CylinderGeometry(0.06, 0.065, 0.12, 14),
  torso: new THREE.CylinderGeometry(0.17, 0.19, 0.56, 24),
  shoulders: new THREE.SphereGeometry(0.17, 24, 10, 0, Math.PI * 2, 0, Math.PI / 2),
  hips: new THREE.CylinderGeometry(0.19, 0.18, 0.08, 24),
  skirt: new THREE.CylinderGeometry(0.19, 0.34, 0.46, 24, 1, true),
  longSkirt: new THREE.CylinderGeometry(0.19, 0.4, 0.8, 24, 1, false),
  longHair: new THREE.CapsuleGeometry(0.2, 0.42, 6, 16),
  sleeve: new THREE.CylinderGeometry(0.068, 0.062, 0.16, 14),
  arm: new THREE.CapsuleGeometry(0.05, 0.42, 5, 12),
  hand: new THREE.SphereGeometry(0.06, 14, 10),
  leg: new THREE.CapsuleGeometry(0.068, 0.6, 5, 12),
  pantLeg: new THREE.CylinderGeometry(0.085, 0.078, 0.78, 16),
  hairCap: new THREE.SphereGeometry(HEAD_R + 0.022, 28, 18, 0, Math.PI * 2, 0, 1.4),
  hairBack: new THREE.SphereGeometry(HEAD_R + 0.018, 24, 18),
  tuft: new THREE.SphereGeometry(0.07, 14, 10),
  blob: new THREE.CircleGeometry(0.36, 28),
};
const eyeMat = mat('#2a1a22', { roughness: 0.3 });
const whiteMat = new THREE.MeshBasicMaterial({ color: '#ffffff' });
const cheekMat = new THREE.MeshBasicMaterial({ color: '#ff9aa8', transparent: true, opacity: 0.35, depthWrite: false });
const blobMat = new THREE.MeshBasicMaterial({ color: '#5a3d6b', transparent: true, opacity: 0.16, depthWrite: false });

/** Cloth in colour `base` with little five-petal flowers in colour `petal`, tiled `repeat` times. */
function flowerCloth(base, petal, repeat) {
  const map = canvasTex([128, 128], (g, w) => {
    g.fillStyle = base; g.fillRect(0, 0, w, w);
    [[32, 34, 1], [96, 96, 0.85], [92, 26, 0.7], [30, 100, 0.75]].forEach(([x, y, s]) => {
      g.fillStyle = petal;
      for (let i = 0; i < 5; i++) {
        const a = (i / 5) * Math.PI * 2;
        g.beginPath(); g.arc(x + Math.cos(a) * 10 * s, y + Math.sin(a) * 10 * s, 7.5 * s, 0, Math.PI * 2); g.fill();
      }
      g.fillStyle = '#fff3c4'; g.beginPath(); g.arc(x, y, 5 * s, 0, Math.PI * 2); g.fill();
    });
  }, repeat);
  return new THREE.MeshStandardMaterial({ map, roughness: 0.8 });
}

/** A point on the head's surface (x, y from its centre, looking at the face) and its outward normal. */
function onHead(x, y, lift = 0) {
  const z = Math.sqrt(Math.max(HEAD_R * HEAD_R - x * x - y * y, 0));
  const n = new THREE.Vector3(x, y, z).normalize();
  return { pos: n.clone().multiplyScalar(HEAD_R + lift), normal: n };
}
function stick(parent, obj, at) {
  obj.position.copy(at.pos);
  obj.lookAt(at.pos.clone().add(at.normal));
  parent.add(obj);
  return obj;
}

export function buildPerson(look) {
  const skin = mat(look.skin, { roughness: 0.6 });
  const topMat = mat(look.top, { roughness: 0.8 });
  const hairMat = mat(look.hair, { roughness: 0.55, side: THREE.DoubleSide });
  const shoeMat = mat(look.shoes, { roughness: 0.4 });

  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);

  // ---- head and face
  const head = new THREE.Group();
  head.position.y = HEAD_Y;
  body.add(head);
  head.add(mesh(G.head, skin));
  const eyes = [];
  [-1, 1].forEach((s) => {
    const eye = new THREE.Group();
    const ball = mesh(G.eye, eyeMat);
    ball.scale.set(0.85, 1.05, 0.55);
    const shine = new THREE.Mesh(G.shine, whiteMat);
    shine.position.set(0.01, 0.014, 0.02);
    eye.add(ball, shine);
    stick(head, eye, onHead(s * 0.08, 0.0, -0.01));
    eyes.push(eye);
    if (look.lashes) stick(head, mesh(G.lash, eyeMat), onHead(s * 0.08, 0.02, 0.004)).rotateZ(Math.PI * 0.1);
    if (look.blush !== false) stick(head, new THREE.Mesh(G.cheek, cheekMat), onHead(s * 0.13, -0.06, 0.002));
  });
  stick(head, mesh(G.smile, look.lips || '#c94a5e'), onHead(0, -0.085, 0)).rotateZ(Math.PI);
  stick(head, mesh(G.nose, mat('#e8a882')), onHead(0, -0.035, 0));

  // ---- hair
  const cap = mesh(G.hairCap, hairMat);
  cap.rotation.x = -0.35;
  cap.position.set(0, 0.012, -0.012);
  head.add(cap);
  if (look.hairStyle === 'bob') {
    // a chin-length bob: fuller at the back and down both sides, a soft fringe
    const back = mesh(G.hairBack, hairMat);
    back.scale.set(1.08, 0.95, 0.95);
    back.position.set(0, -0.05, -0.05);
    head.add(back);
    [-1, 1].forEach((s) => {
      const side = mesh(G.tuft, hairMat);
      side.scale.set(0.9, 2.0, 1.4);
      side.position.set(s * 0.2, -0.07, -0.01);
      head.add(side);
    });
    [-0.12, -0.04, 0.05, 0.13].forEach((x, i) => {
      const b = stick(head, mesh(G.tuft, hairMat), onHead(x, 0.12 - Math.abs(x) * 0.25, 0));
      b.scale.set(1.0, 0.75, 0.4);
      b.rotateZ((i - 1.5) * 0.3);
    });
  } else if (look.hairStyle === 'long') {
    // long, straight hair: full at the back of the head and falling down her back, a side fringe
    const back = mesh(G.hairBack, hairMat);
    back.scale.set(1.06, 1.0, 1.0);
    back.position.set(0, -0.02, -0.04);
    head.add(back);
    const fall = mesh(G.longHair, hairMat);
    fall.scale.set(1.15, 1, 0.55);
    fall.position.set(0, -0.36, -0.13);
    head.add(fall);
    [-1, 1].forEach((s) => {
      const side = mesh(G.tuft, hairMat);
      side.scale.set(0.8, 3.0, 1.2);
      side.position.set(s * 0.2, -0.14, -0.04);
      head.add(side);
    });
    [-0.13, -0.05, 0.04].forEach((x, i) => {
      const b = stick(head, mesh(G.tuft, hairMat), onHead(x, 0.13 - Math.abs(x) * 0.2, 0));
      b.scale.set(1.1, 0.7, 0.4);
      b.rotateZ(-0.5 + i * 0.15);
    });
  } else {
    // short hair: a neat, smooth crew cut that hugs the head
    const back = mesh(G.hairBack, hairMat);
    back.scale.set(1.0, 0.72, 0.85);
    back.position.set(0, 0.06, -0.08);
    head.add(back);
  }

  // ---- neck and body
  const neck = mesh(G.neck, skin);
  neck.position.y = 1.4;
  body.add(neck);
  const torso = mesh(G.torso, look.flowers ? flowerCloth(look.top, look.flowers, [3, 1.5]) : topMat);
  torso.position.y = 1.08;
  body.add(torso);
  const shoulders = mesh(G.shoulders, topMat);
  shoulders.scale.y = 0.35;
  shoulders.position.y = 1.36;
  body.add(shoulders);
  if (look.dress) {
    const skirtMat = look.skirt ? mat(look.skirt, { roughness: 0.8 }) : topMat;
    const skirt = mesh(look.long ? G.longSkirt : G.skirt, look.flowers ? flowerCloth(look.top, look.flowers, [5, 1.3]) : skirtMat);
    skirt.position.y = look.long ? 0.43 : 0.6;
    body.add(skirt);
  } else {
    const hips = mesh(G.hips, mat(look.pants, { roughness: 0.85 }));
    hips.position.y = 0.82;
    body.add(hips);
  }

  // ---- arms (short sleeves in the top's colour)
  const arms = [-1, 1].map((s) => {
    const pivot = new THREE.Group();
    pivot.position.set(s * 0.21, 1.33, 0);
    pivot.rotation.z = s * 0.12;
    const sleeve = mesh(G.sleeve, topMat);
    sleeve.position.y = -0.06;
    const arm = mesh(G.arm, skin);
    arm.position.y = -0.24;
    const hand = mesh(G.hand, skin);
    hand.position.y = -0.5;
    pivot.add(arm, hand);
    if (!look.dress || look.skirt) pivot.add(sleeve);
    body.add(pivot);
    return { pivot, side: s };
  });

  // ---- legs (jeans or bare under the dress) and shoes
  const legs = [-1, 1].map((s) => {
    const pivot = new THREE.Group();
    pivot.position.set(s * 0.09, HIP_Y, 0);
    if (look.dress) {
      const leg = mesh(G.leg, skin);
      leg.position.y = -0.42;
      pivot.add(leg);
    } else {
      const pant = mesh(G.pantLeg, mat(look.pants, { roughness: 0.85 }));
      pant.position.y = -0.4;
      pivot.add(pant);
    }
    const shoe = rbox(0.13, 0.08, 0.25, 0.035, shoeMat);
    shoe.position.set(0, -HIP_Y + 0.04, 0.04);
    pivot.add(shoe);
    body.add(pivot);
    return { pivot, side: s };
  });

  root.scale.setScalar(look.scale || 1);
  // soft shadow on the floor
  const blob = new THREE.Mesh(G.blob, blobMat);
  blob.rotation.x = -Math.PI / 2;
  blob.position.y = 0.014;
  root.add(blob);

  // ---- animation
  let phase = 0;
  let blinkIn = 1 + Math.random() * 3;
  const seed = Math.random() * 10;
  function update(dt, elapsed, walking) {
    if (walking) {
      phase += dt * 7;
      const sw = Math.sin(phase);
      legs[0].pivot.rotation.x = sw * 0.45;
      legs[1].pivot.rotation.x = -sw * 0.45;
      arms[0].pivot.rotation.x = -sw * 0.4;
      arms[1].pivot.rotation.x = sw * 0.4;
      body.position.y = Math.abs(Math.cos(phase)) * 0.03;
      head.rotation.y *= 0.9;
    } else {
      legs.forEach((l) => { l.pivot.rotation.x *= 0.8; });
      arms.forEach((a, i) => {
        a.pivot.rotation.x *= 0.85;
        a.pivot.rotation.z = a.side * (0.12 + Math.sin(elapsed * 1.3 + i + seed) * 0.025);
      });
      body.position.y *= 0.8;
      // a calm sway, and a slow look around the room
      body.rotation.z = Math.sin(elapsed * 0.7 + seed) * 0.015;
      head.rotation.y = Math.sin(elapsed * 0.35 + seed) * 0.35;
      head.rotation.z = Math.sin(elapsed * 0.8 + seed) * 0.04;
    }
    blinkIn -= dt;
    const blink = blinkIn < 0.12 ? 0.12 : 1;
    eyes.forEach((e) => { e.scale.y = blink; });
    if (blinkIn < 0) blinkIn = 2.5 + Math.random() * 3.5;
  }

  return { root, update, arms };
}
