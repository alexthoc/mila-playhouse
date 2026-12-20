// A low-poly miniature schnauzer: boxy body, bushy eyebrows, big beard, folded ears, little tail.
// buildDog() only makes the model and its poses (stand, sit, lie, sleep) and the walk cycle.
// What the dogs do all day lives in pets.js.
import * as THREE from 'three';
import { mat, mesh, rbox, canvasTex } from '../core/helpers.js';

// speckled "salt & pepper" fur, made once per colour pair
const furCache = new Map();
function furMat(base, fleck) {
  if (!fleck) return mat(base, { roughness: 0.95 });
  const key = base + fleck;
  if (!furCache.has(key)) {
    const tex = canvasTex([128, 128], (g, w, h) => {
      g.fillStyle = base; g.fillRect(0, 0, w, h);
      for (let k = 0; k < 900; k++) {
        g.fillStyle = k % 2 ? fleck : 'rgba(40,40,44,0.55)';
        g.fillRect(Math.random() * w, Math.random() * h, 1 + Math.random() * 2, 1 + Math.random() * 3);
      }
    }, [2, 2]);
    furCache.set(key, new THREE.MeshStandardMaterial({ map: tex, roughness: 0.95 }));
  }
  return furCache.get(key);
}

// Pose = where the hips sit, how the body tips, how the legs fold, how the head hangs.
// Leg angles are relative to the body: negative points the paw forward.
export const POSES = {
  stand: { hipY: 0.28, pitch: 0, fl: 0, bl: 0, splay: 0, headPitch: 0, headDrop: 0, eyes: 1, tail: -0.45 },
  sit: { hipY: 0.12, pitch: -0.55, fl: 0.55, bl: -0.8, splay: 0.12, headPitch: 0.45, headDrop: 0, eyes: 1, tail: -1.2 },
  // lying flat with the back legs stretched out behind (a "sploot")
  lie: { hipY: 0.1, pitch: 0.04, fl: -1.45, bl: 1.4, splay: 0.25, headPitch: -0.05, headDrop: 0, eyes: 1, tail: -1.3 },
  sleep: { hipY: 0.09, pitch: 0.06, fl: -1.5, bl: -1.4, splay: 0.4, headPitch: 0.35, headDrop: -0.085, eyes: 0.1, tail: -1.45 },
};
const KEYS = Object.keys(POSES.stand);

/**
 * look = { fur, fleck (optional speckle colour), furnishings (beard, brows, legs), size }
 * Returns { root, update(dt, elapsed, walking), setPose(name), pose }.
 */
export function buildDog(look) {
  const fur = furMat(look.fur, look.fleck);
  const furn = mat(look.furnishings, { roughness: 0.95 });
  const dark = mat('#141416', { roughness: 0.4 });

  const root = new THREE.Group();          // on the floor, faces +z
  const body = new THREE.Group();          // pivots at the back hips
  root.add(body);

  // torso, with the longer "skirt" fur underneath
  const torso = rbox(0.23, 0.2, 0.46, 0.07, fur);
  torso.position.set(0, 0.06, 0.15);
  body.add(torso);
  const skirt = rbox(0.2, 0.08, 0.34, 0.035, furn);
  skirt.position.set(0, -0.04, 0.16);
  body.add(skirt);

  // legs: back pair at the hip pivot, front pair at the shoulders
  const legs = [];
  [[-1, 0], [1, 0], [-1, 0.3], [1, 0.3]].forEach(([s, z], i) => {
    const pivot = new THREE.Group();
    pivot.position.set(s * 0.075, 0, z);
    const leg = rbox(0.075, 0.26, 0.08, 0.03, i < 2 ? fur : furn);
    leg.position.y = -0.13;
    const paw = rbox(0.085, 0.05, 0.1, 0.022, furn);
    paw.position.set(0, -0.255, 0.015);
    pivot.add(leg, paw);
    body.add(pivot);
    legs.push({ pivot, side: s, front: z > 0 });
  });
  // back legs get furnishings low down too
  legs.slice(0, 2).forEach(({ pivot }) => {
    const sock = rbox(0.082, 0.1, 0.085, 0.03, furn);
    sock.position.y = -0.2;
    pivot.add(sock);
  });

  // tail: short and perky
  const tail = new THREE.Group();
  tail.position.set(0, 0.13, -0.06);
  const tailMesh = mesh(new THREE.CapsuleGeometry(0.028, 0.09, 4, 8), fur);
  tailMesh.position.y = 0.06;
  tail.add(tailMesh);
  body.add(tail);

  // head
  const neck = new THREE.Group();
  neck.position.set(0, 0.12, 0.36);
  body.add(neck);
  const head = new THREE.Group();
  head.position.set(0, 0.1, 0.02);
  neck.add(head);
  const neckMesh = rbox(0.14, 0.18, 0.12, 0.05, fur);
  neckMesh.position.set(0, 0.03, -0.02);
  neck.add(neckMesh);
  const skull = rbox(0.19, 0.16, 0.18, 0.06, fur);
  head.add(skull);
  const muzzle = rbox(0.13, 0.1, 0.16, 0.04, furn);
  muzzle.position.set(0, -0.03, 0.14);
  head.add(muzzle);
  const beard = rbox(0.14, 0.1, 0.13, 0.045, furn);
  beard.position.set(0, -0.085, 0.15);
  head.add(beard);
  const nose = rbox(0.06, 0.04, 0.03, 0.014, dark);
  nose.position.set(0, -0.0, 0.225);
  head.add(nose);
  // eyes with a sparkle, and the bushy schnauzer eyebrows
  const eyes = [];
  const hlMat = new THREE.MeshBasicMaterial({ color: '#ffffff' });
  [-1, 1].forEach((s) => {
    const eye = new THREE.Group();
    eye.add(mesh(new THREE.SphereGeometry(0.022, 12, 10), dark));
    const hl = new THREE.Mesh(new THREE.SphereGeometry(0.007, 6, 5), hlMat);
    hl.position.set(0.006, 0.008, 0.017);
    eye.add(hl);
    eye.position.set(s * 0.052, 0.02, 0.088);
    head.add(eye);
    eyes.push(eye);
    const brow = rbox(0.06, 0.03, 0.06, 0.012, furn);
    brow.position.set(s * 0.05, 0.055, 0.095);
    brow.rotation.set(-0.35, 0, s * -0.25);
    head.add(brow);
    // folded ear flap
    const ear = new THREE.Group();
    ear.position.set(s * 0.085, 0.075, 0.0);
    const flap = rbox(0.07, 0.022, 0.08, 0.01, fur);
    flap.position.set(s * 0.025, 0, 0.02);
    ear.add(flap);
    ear.rotation.set(0.25, 0, s * -0.85);
    head.add(ear);
  });

  // a little elf hat (look.hat), worn tilted between the ears
  if (look.hat) {
    const hat = new THREE.Group();
    const red = mat(look.hat, { roughness: 0.85 });
    const white = mat('#ffffff', { roughness: 0.95 });
    const brim = mesh(new THREE.TorusGeometry(0.068, 0.02, 8, 20), white);
    brim.rotation.x = Math.PI / 2;
    const cone = mesh(new THREE.ConeGeometry(0.075, 0.16, 12), red);
    cone.position.y = 0.08;
    const tip = mesh(new THREE.ConeGeometry(0.03, 0.08, 8), red);
    tip.position.set(0.025, 0.175, 0); tip.rotation.z = -0.9;
    const pom = mesh(new THREE.SphereGeometry(0.025, 10, 8), white);
    pom.position.set(0.065, 0.19, 0);
    hat.add(brim, cone, tip, pom);
    hat.position.set(0, 0.085, -0.01); hat.rotation.set(-0.15, 0, 0.2);
    head.add(hat);
  }

  // soft shadow
  const blob = new THREE.Mesh(new THREE.CircleGeometry(0.3, 24), new THREE.MeshBasicMaterial({ color: '#5a3d6b', transparent: true, opacity: 0.16, depthWrite: false }));
  blob.rotation.x = -Math.PI / 2;
  blob.position.set(0, 0.014, 0);
  blob.scale.set(0.75, 1.15, 1);
  root.add(blob);

  root.scale.setScalar(look.size || 1);

  // ---- poses and animation ----
  const cur = { ...POSES.stand };
  let target = POSES.stand;
  let walkPhase = Math.random() * 6;
  let blinkTimer = 1 + Math.random() * 3;
  const dog = {
    root, pose: 'stand',
    setPose(name) { dog.pose = name; target = POSES[name]; },
    /** Jump straight to a pose (when a dog appears already settled). */
    snapPose(name) { dog.setPose(name); Object.assign(cur, POSES[name]); },
    /** happy: being petted (eyes shut, chin up, tail going). */
    update(dt, elapsed, walking, happy = false) {
      const k = Math.min(1, dt * 4);
      for (const key of KEYS) cur[key] += (target[key] - cur[key]) * k;
      body.position.set(0, cur.hipY, -0.15);
      body.rotation.x = cur.pitch;
      const breathe = Math.sin(elapsed * (dog.pose === 'sleep' ? 1.6 : 2.6)) * 0.02;
      torso.scale.set(1 + breathe, 1 + breathe, 1);
      neck.rotation.x = cur.headPitch;
      tail.rotation.x = cur.tail;
      neck.position.y = 0.12 + cur.headDrop;
      if (walking) {
        walkPhase += dt * 11;
        legs.forEach((l, i) => {
          const diag = (i === 0 || i === 3) ? 0 : Math.PI; // trot: diagonal pairs move together
          l.pivot.rotation.x = Math.sin(walkPhase + diag) * 0.5;
          l.pivot.rotation.z = 0;
        });
        body.position.y += Math.abs(Math.sin(walkPhase)) * 0.018;
        tail.rotation.z = Math.sin(elapsed * 16) * 0.5;
        head.rotation.set(Math.sin(walkPhase) * 0.04, 0, 0);
      } else {
        legs.forEach((l) => {
          const want = l.front ? cur.fl : cur.bl;
          l.pivot.rotation.x += (want - l.pivot.rotation.x) * k;
          l.pivot.rotation.z = l.side * cur.splay * (l.front ? 0.4 : 1);
        });
        const awake = dog.pose !== 'sleep';
        tail.rotation.z = happy ? Math.sin(elapsed * 22) * 0.6 : awake ? Math.sin(elapsed * 7 + walkPhase) * 0.35 : 0;
        // look around a little now and then
        if (happy) { head.rotation.set(-0.3, 0, Math.sin(elapsed * 3) * 0.12); blinkTimer = 1; eyes.forEach((e) => { e.scale.y = 0.15; }); return; }
        head.rotation.y = awake ? Math.sin(elapsed * 0.45 + walkPhase) * 0.45 * Math.max(0, Math.sin(elapsed * 0.17 + walkPhase)) : 0;
        head.rotation.x = awake ? Math.sin(elapsed * 0.7 + walkPhase) * 0.06 : 0;
        head.rotation.z = awake ? Math.sin(elapsed * 0.5) * 0.08 : 0.15;
      }
      blinkTimer -= dt;
      const open = blinkTimer < 0.12 ? 0.1 : cur.eyes;
      eyes.forEach((e) => { e.scale.y = open; });
      if (blinkTimer < 0) blinkTimer = 2 + Math.random() * 4;
    },
  };
  dog.update(0, 0, false);
  return dog;
}
