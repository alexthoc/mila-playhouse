// Mila's classmates: children built with her proportions (big round head, same face), sitting at
// their desks. Girls wear the navy and white checked school dress with white socks and black
// school shoes, and a ponytail. Boys wear a white shirt and grey shorts, bare feet, short hair.
// Hair colour is picked at random (blond, black or brown) each time the classroom is built.
// Every so often one of them puts a hand up, and they all look around a little.
// Low-poly: every child shares the same geometry and cached materials.
import * as THREE from 'three';
import { mat, mesh, canvasTex } from '../../core/helpers.js';
import { onTick } from '../../core/loop.js';
import { SEAT_Y } from '../../objects/school-desk.js';

export const HAIR_COLS = ['#e8c15a', '#1d1a1c', '#6b4128']; // blond, black, brown
const SKINS = ['#f6c9a6', '#f2c09c', '#f8d2b4', '#efbf9e']; // light skin tones, like Mila
const HEAD_Y = 1.13, HEAD_R = 0.27, HIP_Y = 0.5, SCALE = 1.05;

const G = {
  head: new THREE.SphereGeometry(HEAD_R, 24, 18),
  eye: new THREE.SphereGeometry(0.046, 12, 10),
  shine: new THREE.SphereGeometry(0.013, 6, 5),
  cheek: new THREE.CircleGeometry(0.042, 12),
  smile: new THREE.TorusGeometry(0.042, 0.01, 6, 12, Math.PI),
  nose: new THREE.SphereGeometry(0.018, 8, 6),
  neck: new THREE.CylinderGeometry(0.055, 0.06, 0.08, 10),
  torso: new THREE.CylinderGeometry(0.15, 0.18, 0.38, 18),
  shoulders: new THREE.SphereGeometry(0.15, 18, 8, 0, Math.PI * 2, 0, Math.PI / 2),
  skirt: new THREE.CylinderGeometry(0.18, 0.27, 0.24, 18, 1, true),
  shortsTop: new THREE.CylinderGeometry(0.18, 0.18, 0.08, 18),
  shortsLeg: new THREE.CylinderGeometry(0.078, 0.078, 0.2, 10),
  sleeve: new THREE.CylinderGeometry(0.062, 0.058, 0.12, 10),
  collar: new THREE.TorusGeometry(0.1, 0.022, 6, 16),
  arm: new THREE.CapsuleGeometry(0.046, 0.24, 4, 10),
  hand: new THREE.SphereGeometry(0.058, 10, 8),
  leg: new THREE.CapsuleGeometry(0.058, 0.34, 4, 10),
  sock: new THREE.CylinderGeometry(0.062, 0.062, 0.12, 10),
  foot: new THREE.SphereGeometry(0.06, 10, 8),
  hairCap: new THREE.SphereGeometry(HEAD_R + 0.024, 24, 14, 0, Math.PI * 2, 0, 1.35),
  hairBack: new THREE.SphereGeometry(HEAD_R + 0.018, 20, 14),
  bang: new THREE.SphereGeometry(0.085, 12, 8),
  pony: new THREE.SphereGeometry(0.09, 12, 10),
  tie: new THREE.TorusGeometry(0.05, 0.022, 6, 12),
};
const eyeMat = mat('#2a1a22', { roughness: 0.3 });
const whiteMat = new THREE.MeshBasicMaterial({ color: '#ffffff' });
const cheekMat = new THREE.MeshBasicMaterial({ color: '#ff8fae', transparent: true, opacity: 0.5, depthWrite: false });
const noseMat = mat('#f0b48f');
const smileMat = mat('#c94a5e');
const shirtMat = mat('#ffffff', { roughness: 0.8 });
const shortsMat = mat('#8c9097', { roughness: 0.85 });
const sockMat = mat('#ffffff', { roughness: 0.8 });
const shoeMat = mat('#1c1b20', { roughness: 0.35 });
const tieMat = mat('#2c3e7a', { roughness: 0.5 });
// the girls' dress: dark blue and white checks (gingham)
const checkMat = new THREE.MeshStandardMaterial({
  roughness: 0.85,
  map: canvasTex([64, 64], (g, w) => {
    const s = w / 4;
    g.fillStyle = '#ffffff'; g.fillRect(0, 0, w, w);
    g.fillStyle = 'rgba(31,45,110,0.55)';
    for (let i = 0; i < 4; i += 2) { g.fillRect(i * s, 0, s, w); g.fillRect(0, i * s, w, s); }
    g.fillStyle = '#1f2d6e';
    for (let y = 0; y < 4; y += 2) for (let x = 0; x < 4; x += 2) g.fillRect(x * s, y * s, s, s);
  }, [6, 2]),
});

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
const pick = (list) => list[Math.floor(Math.random() * list.length)];

/** One child, sitting: kind 'girl' or 'boy'. The root's origin is on the seat. */
function buildChild(kind, i) {
  const skin = mat(SKINS[i % SKINS.length], { roughness: 0.6 });
  const hairMat = mat(pick(HAIR_COLS), { roughness: 0.55, side: THREE.DoubleSide });
  const girl = kind === 'girl';
  const root = new THREE.Group();
  const body = new THREE.Group();
  body.position.y = -HIP_Y + 0.06; // the hips rest on the seat
  root.add(body);

  // head and face
  const head = new THREE.Group();
  head.position.y = HEAD_Y;
  body.add(head);
  head.add(mesh(G.head, skin));
  const eyes = [-1, 1].map((s) => {
    const eye = new THREE.Group();
    const ball = mesh(G.eye, eyeMat);
    ball.scale.set(0.85, 1.05, 0.55);
    const shine = new THREE.Mesh(G.shine, whiteMat);
    shine.position.set(0.012, 0.016, 0.024);
    eye.add(ball, shine);
    stick(head, eye, onHead(s * 0.1, -0.01, -0.012));
    stick(head, new THREE.Mesh(G.cheek, cheekMat), onHead(s * 0.165, -0.075, 0.002));
    return eye;
  });
  stick(head, mesh(G.smile, smileMat), onHead(0, -0.105, 0)).rotateZ(Math.PI);
  stick(head, mesh(G.nose, noseMat), onHead(0, -0.05, 0));

  // hair
  const cap = mesh(G.hairCap, hairMat);
  cap.rotation.x = -0.3;
  cap.position.set(0, 0.01, -0.01);
  head.add(cap);
  const back = mesh(G.hairBack, hairMat);
  if (girl) {
    back.scale.set(1.02, 1.0, 0.85);
    back.position.set(0, -0.03, -0.07);
    [-0.17, -0.1, -0.035, 0.035, 0.1, 0.17].forEach((x, k) => {
      stick(head, mesh(G.bang, hairMat), onHead(x, 0.135 - Math.abs(x) * 0.3, 0)).rotateZ((k - 2.5) * 0.28);
    });
    // a ponytail tied at the back, hanging down
    const pony = new THREE.Group();
    const tie = mesh(G.tie, tieMat);
    tie.rotation.x = Math.PI / 2 - 0.5;
    pony.add(tie);
    [[0, -0.06, 1, 1.1], [0, -0.19, 0.92, 1.3], [0, -0.32, 0.72, 1.2]].forEach(([x, y, w, h]) => {
      const p = mesh(G.pony, hairMat);
      p.position.set(x, y, -0.02);
      p.scale.set(w, h, w);
      pony.add(p);
    });
    pony.position.set(0, 0.12, -0.27);
    pony.rotation.x = -0.3;
    head.add(pony);
  } else {
    // short and neatly trimmed
    back.scale.set(1.0, 0.8, 0.86);
    back.position.set(0, 0.04, -0.07);
    [-0.14, -0.05, 0.05, 0.14].forEach((x) => {
      const b = stick(head, mesh(G.bang, hairMat), onHead(x, 0.17 - Math.abs(x) * 0.25, -0.01));
      b.scale.set(1, 0.55, 0.35);
    });
  }
  head.add(back);

  // body
  const neck = mesh(G.neck, skin);
  neck.position.y = 0.88;
  const top = girl ? checkMat : shirtMat;
  const torso = mesh(G.torso, top);
  torso.position.y = 0.67;
  const shoulders = mesh(G.shoulders, top);
  shoulders.scale.y = 0.35;
  shoulders.position.y = 0.86;
  body.add(neck, torso, shoulders);
  if (girl) {
    const collar = mesh(G.collar, shirtMat); // a white collar
    collar.rotation.x = Math.PI / 2;
    collar.position.y = 0.875;
    collar.scale.set(1.05, 1, 0.4);
    const skirt = mesh(G.skirt, checkMat);
    skirt.position.y = 0.39;
    body.add(collar, skirt);
  } else {
    const shorts = mesh(G.shortsTop, shortsMat);
    shorts.position.y = 0.46;
    body.add(shorts);
  }

  // arms, resting forward on the desk
  const arms = [-1, 1].map((s) => {
    const pivot = new THREE.Group();
    pivot.position.set(s * 0.19, 0.82, 0);
    const arm = mesh(G.arm, skin);
    arm.position.y = -0.17;
    const hand = mesh(G.hand, skin);
    hand.position.y = -0.34;
    const sleeve = mesh(G.sleeve, top);
    sleeve.position.y = -0.04;
    pivot.add(arm, hand, sleeve);
    body.add(pivot);
    return { pivot, side: s };
  });

  // legs, bent at the hip so they point forward under the desk
  [-1, 1].forEach((s) => {
    const pivot = new THREE.Group();
    pivot.position.set(s * 0.085, HIP_Y, 0);
    pivot.rotation.x = -Math.PI / 2;
    const leg = mesh(G.leg, skin);
    leg.position.y = -0.22;
    pivot.add(leg);
    if (girl) {
      const sock = mesh(G.sock, sockMat);
      sock.position.y = -0.36;
      const shoe = mesh(G.foot, shoeMat);
      shoe.scale.set(1.15, 0.9, 1.5);
      shoe.position.set(0, -0.44, 0.02);
      pivot.add(sock, shoe);
    } else {
      const shortLeg = mesh(G.shortsLeg, shortsMat);
      shortLeg.position.y = -0.08;
      const foot = mesh(G.foot, skin); // bare feet
      foot.scale.set(1.0, 0.8, 1.35);
      foot.position.set(0, -0.44, 0.02);
      pivot.add(shortLeg, foot);
    }
    body.add(pivot);
  });

  root.scale.setScalar(SCALE);
  return { root, head, eyes, arms, seed: Math.random() * 10, blinkIn: 1 + Math.random() * 3, handUp: 0 };
}

const children = [];
let classroom = null; // the room they're in: they only move while it's showing
let handTimer = 4;
let raised = null;
onTick((dt, elapsed) => {
  if (!classroom || !classroom.parent) return;
  // now and then someone puts a hand up for a few seconds
  handTimer -= dt;
  if (handTimer < 0) {
    if (raised) { raised = null; handTimer = 4 + Math.random() * 5; }
    else { raised = pick(children); handTimer = 2.2; }
  }
  children.forEach((c) => {
    const goal = c === raised ? 1 : 0;
    c.handUp += (goal - c.handUp) * Math.min(1, dt * 6);
    c.arms.forEach((a) => {
      const rest = -0.95 + Math.sin(elapsed * 1.1 + c.seed + a.side) * 0.04;
      const up = a.side > 0 ? c.handUp : 0;
      a.pivot.rotation.x = rest + (-2.9 - rest) * up + Math.sin(elapsed * 9) * 0.08 * up;
      a.pivot.rotation.z = a.side * (0.12 + 0.1 * up);
    });
    // look around a little, and at the board
    c.head.rotation.y = Math.sin(elapsed * 0.4 + c.seed) * 0.4;
    c.head.rotation.z = Math.sin(elapsed * 0.9 + c.seed) * 0.05;
    c.blinkIn -= dt;
    const blink = c.blinkIn < 0.12 ? 0.12 : 1;
    c.eyes.forEach((e) => { e.scale.y = blink; });
    if (c.blinkIn < 0) c.blinkIn = 2 + Math.random() * 3.5;
  });
});

/**
 * Sit children in these chairs (from objects/school-desk.js makeDesk), one kind each ('girl' or
 * 'boy', in the same order). Each child is added to its chair so it sits facing the desk.
 */
export function seatChildren(room, seats, kinds) {
  classroom = room;
  seats.forEach((seat, i) => {
    const c = buildChild(kinds[i], i);
    c.root.position.set(0, SEAT_Y, 0.02);
    seat.add(c.root);
    children.push(c);
  });
}

// hook for automated tests
window.__milasClassmates = { get count() { return children.length; }, get handUp() { return !!raised; } };
