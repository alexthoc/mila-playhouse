// Moves her skeleton. The rest of the game turns simple joints (arms, legs and head in girl.js), as if she were a
// doll with straight limbs. Here that becomes a real pose: her walk, breathing, bending knees and elbows.
// Turns are around the body's own axes (x: forwards/backwards, y: left/right, z: sideways), from the pose she was modelled in.
import * as THREE from 'three';
import { bones, rest, model, walkClip, motions, setSeated, inSkirt } from './model.js';

const X = new THREE.Vector3(1, 0, 0), Z = new THREE.Vector3(0, 0, 1);
const euler = new THREE.Euler();
const q = (x = 0, y = 0, z = 0) => new THREE.Quaternion().setFromEuler(euler.set(x, y, z));
const { lerp, smoothstep } = THREE.MathUtils;
const SIDES = [['Right', -1], ['Left', 1]];

const mixer = new THREE.AnimationMixer(model);
const walk = mixer.clipAction(walkClip).play();
const WALK_PACE = 0.97; // how far a second of Meshy's walk takes her (world units)

const names = Object.keys(bones);
const parentOf = Object.fromEntries(names.map((n) => [n, rest[bones[n].parent.name] ? bones[n].parent.name : null]));
const turns = {}; // each joint's turn in body space this frame
/** Turn a joint, on top of its parent's turn. */
function set(name, turn) {
  const p = parentOf[name], up = p && turns[p] ? turns[p] : q();
  const world = turns[name] = up.clone().multiply(turn);
  const parentQuat = p ? up.clone().multiply(rest[p].quat) : q();
  bones[name].quaternion.copy(parentQuat.invert().multiply(world.clone().multiply(rest[name].quat)));
}
/** A joint's rotation in body space as it is now. */
function bodyQuat(name) {
  const r = bones[name].quaternion.clone();
  for (let p = parentOf[name]; p; p = parentOf[p]) r.premultiply(bones[p].quaternion);
  return r;
}

// the lowest points of her feet, on the bone that carries them: they keep her standing on the floor
const soles = SIDES.flatMap(([side]) => {
  const ankle = rest[`${side}Foot`].pos, toe = rest[`${side}ToeBase`].pos;
  return [[`${side}Foot`, ankle.z - 0.055], [`${side}Foot`, ankle.z + 0.05], [`${side}ToeBase`, toe.z], [`${side}ToeBase`, toe.z + 0.07]].map(([bone, z]) => {
    const r = rest[bone];
    return { bone: bones[bone], at: new THREE.Vector3(ankle.x, 0, z).sub(r.pos).applyQuaternion(r.quat.clone().invert()) };
  });
});

// Meshy's other motions (a stomp, a tantrum), read straight from the file at the moment they're at
const readers = Object.fromEntries(Object.entries(motions).map(([name, clip]) => [name, clip.tracks.map((track) => {
  const [bone, path] = track.name.split('.');
  return { bone, path, read: track.createInterpolant() };
})]));
const BOTTOM = new THREE.Vector3(0, -0.115, -0.045); // the lowest point of her bottom, seen from her hips
const readQuat = new THREE.Quaternion(), readPos = new THREE.Vector3();
/** Lay a motion over the pose. at: seconds into it, amount: 0..1. */
function playMotion({ name, at, amount }) {
  readers[name].forEach(({ bone, path, read }) => {
    const value = read.evaluate(at);
    if (path === 'quaternion') bones[bone].quaternion.slerp(readQuat.fromArray(value), amount);
    else bones[bone].position.lerp(readPos.fromArray(value), amount);
  });
}
/**
 * In a skirt her legs stay together: down on the floor they go straight out in front of her, the way the skirt lies when
 * she sits, with little kicks. Standing, she lifts them less. down: how far she's down on the floor, 0..1.
 */
function legsInSkirt({ at, amount }, down) {
  const local = (name, turn) => rest[parentOf[name]].quat.clone().invert().multiply(turn).multiply(rest[name].quat);
  const much = amount * lerp(0.45, 1, down);
  bones.Hips.quaternion.slerp(rest.Hips.quat, amount * down * 0.85);
  SIDES.forEach(([side], i) => {
    const kick = Math.max(0, Math.sin(at * 11 + i * Math.PI)) * 0.1 * down;
    bones[`${side}UpLeg`].quaternion.slerp(local(`${side}UpLeg`, q(-Math.PI / 2 * down - kick)), much);
    bones[`${side}Leg`].quaternion.slerp(local(`${side}Leg`, q(0.06)), amount * down);
    bones[`${side}Foot`].quaternion.slerp(local(`${side}Foot`, q(0.12)), amount * down);
  });
}

const kept = new Map(names.map((n) => [n, new THREE.Quaternion()]));
const hipsKept = new THREE.Vector3(), v = new THREE.Vector3(), m = new THREE.Matrix4();
const HAND = new THREE.Vector3(0, -0.34, 0); // where the doll's hand is on its straight arm
const SEAT_DROP = -0.07; // her hips are a little higher than the doll's
let W = 0, look = 0, t = 0;

/** The middle of her hand, in the world. */
const grip = (side, out) => out.setFromMatrixPosition(bones[`${side}HandMiddle4`].matrixWorld).lerp(new THREE.Vector3().setFromMatrixPosition(bones[`${side}Hand`].matrixWorld), 0.55);
/** Bend an arm so the middle of her hand gets to `at` (in body space), elbow down and a little out. amount 0..1. */
function reachTo(side, s, at, amount) {
  model.updateMatrixWorld(true);
  const toBody = new THREE.Matrix4().copy(model.matrixWorld).invert();
  const at0 = (n) => new THREE.Vector3().setFromMatrixPosition(bones[n].matrixWorld).applyMatrix4(toBody);
  const shoulder = at0(`${side}Arm`), elbow = at0(`${side}ForeArm`), hand = grip(side, new THREE.Vector3()).applyMatrix4(toBody);
  const upper = elbow.distanceTo(shoulder), lower = hand.distanceTo(elbow);
  const way = at.clone().sub(shoulder);
  const far = Math.min(way.length(), (upper + lower) * 0.995);
  way.normalize();
  const along = (upper * upper - lower * lower + far * far) / (2 * far);
  const out = new THREE.Vector3(s * 0.7, -1, 0);
  out.addScaledVector(way, -out.dot(way)).normalize();
  const newElbow = shoulder.clone().addScaledVector(way, along).addScaledVector(out, Math.sqrt(Math.max(0, upper * upper - along * along)));
  const newHand = shoulder.clone().addScaledVector(way, far);
  const armTurn = new THREE.Quaternion().setFromUnitVectors(elbow.clone().sub(shoulder).normalize(), newElbow.clone().sub(shoulder).normalize());
  const lowerNow = hand.clone().sub(elbow).applyQuaternion(armTurn).normalize();
  const foreTurn = new THREE.Quaternion().setFromUnitVectors(lowerNow, newHand.sub(newElbow).normalize());
  const armQ = bodyQuat(`${side}Arm`), foreQ = bodyQuat(`${side}ForeArm`), handLocal = armQ.clone().premultiply(armTurn);
  const a = bodyQuat(parentOf[`${side}Arm`]).invert().multiply(handLocal);
  const f = handLocal.clone().invert().multiply(foreQ.premultiply(armTurn).premultiply(foreTurn));
  bones[`${side}Arm`].quaternion.slerp(a, amount);
  bones[`${side}ForeArm`].quaternion.slerp(f, amount);
}

/**
 * arms/legs: { pivot, side, base } as in girl.js. base is the arm's own idle or walking turn this frame, so anything beyond
 * it is something she is doing with that arm. An arm's reach { at, amount } brings its hand exactly to a place instead. sit 0..1, knees 0..1: how far her lower legs hang down when she sits.
 * motion: one of Meshy's motions she's in the middle of ({ name, at, amount }), or null.
 */
export function pose(dt, { arms, legs, head, headY, walking, speed, sit, knees, motion }) {
  t += dt;
  W += ((walking ? 1 : 0) - W) * Math.min(1, dt * 9);
  if (W < 0.002) W = 0;
  const breath = Math.sin(t * 2.1), shift = Math.sin(t * 0.75) * (1 - sit);

  // Meshy's walk
  if (W > 0) {
    mixer.update(dt * speed / WALK_PACE);
    names.forEach((n) => kept.get(n).copy(bones[n].quaternion));
    hipsKept.copy(bones.Hips.position);
  } else walk.time = 0;

  // standing or sitting
  bones.Hips.position.copy(rest.Hips.pos);
  bones.Hips.position.x += shift * 0.012;
  set('Hips', q(0, 0, shift * -0.018));
  set('Spine', q(0, 0, shift * 0.016));
  set('Spine1', q(breath * 0.01));
  set('Spine2', q(breath * 0.01, 0, shift * 0.008));
  set('Neck', q());
  SIDES.forEach(([side, s], i) => {
    const swing = legs[i].pivot.rotation.x;
    const bend = sit * lerp(0.06, 1.25, knees);
    set(`${side}UpLeg`, q(swing, 0, s * sit * 0.04));
    set(`${side}Leg`, q(bend));
    set(`${side}Foot`, q(lerp(-(swing + bend), 0.12, sit)));
    set(`${side}Shoulder`, q(0, 0, -s * 0.12));
    const down = new THREE.Quaternion().setFromAxisAngle(Z, -s * (1.08 - breath * 0.012));
    const forward = new THREE.Quaternion().setFromAxisAngle(X, -0.55 * sit - 0.05 + Math.sin(t * 1.6 + s) * 0.02);
    set(`${side}Arm`, forward.multiply(down));
    set(`${side}ForeArm`, q(0, -s * (0.22 + sit * 0.13), 0));
    set(`${side}Hand`, q());
  });
  if (W > 0) {
    names.forEach((n) => { if (!n.startsWith('Tail')) bones[n].quaternion.slerp(kept.get(n), W); });
    bones.Hips.position.lerp(hipsKept, W);
  }

  // what she is doing with her arms
  arms.forEach((a, i) => {
    const name = `${SIDES[i][0]}Arm`;
    if (a.reach.amount >= 1) return;
    const extra = a.pivot.quaternion.clone().multiply(q(a.base.x, 0, a.base.z).invert());
    const now = bodyQuat(name).premultiply(extra.slerp(q(), a.reach.amount));
    bones[name].quaternion.copy(bodyQuat(parentOf[name]).invert().multiply(now));
  });
  // her head looks exactly where the game turns it
  bones.Head.quaternion.copy(bodyQuat('Neck').invert().multiply(head.quaternion.clone().multiply(rest.Head.quat)));
  // pigtails follow a little late
  const ph = (walk.time / walkClip.duration) * Math.PI * 2;
  for (const [n, s] of [['TailL', 1], ['TailR', -1]]) {
    const sway = q(W * (0.05 + Math.sin(ph * 2 - 0.6) * 0.09) + Math.sin(t * 1.5 + s) * 0.018, 0, W * (Math.sin(ph - 0.7) * 0.07 + s * 0.04) + Math.sin(t * 1.1) * 0.015);
    bones[n].quaternion.copy(rest.Head.quat).invert().multiply(sway).multiply(rest.Head.quat);
  }

  // stand on the floor, or rest on the seat
  model.position.y = 0;
  arms.forEach((a, i) => { if (a.reach.amount > 0) reachTo(...SIDES[i], a.reach.at, a.reach.amount); });
  let onFloor = 0; // how far she's down on the floor in a motion
  if (motion) {
    playMotion(motion);
    const skirt = inSkirt(), drop = rest.Hips.pos.y - bones.Hips.position.y;
    onFloor = skirt ? smoothstep(drop, 0.02, 0.22) : 0; // only a skirt has to lie down with her
    if (skirt) legsInSkirt(motion, onFloor);
    head.quaternion.copy(bodyQuat('Head')).multiply(rest.Head.quat.clone().invert()); // what's on her head goes along
  }
  setSeated(Math.max(sit * (1 - knees), onFloor), sit * knees);
  model.updateMatrixWorld(true);
  const toBody = m.copy(model.parent.matrixWorld).invert();
  let low = Infinity;
  soles.forEach((p) => { low = Math.min(low, v.copy(p.at).applyMatrix4(p.bone.matrixWorld).applyMatrix4(toBody).y); });
  if (motion) low = Math.min(low, v.copy(BOTTOM).applyQuaternion(bodyQuat('Hips').multiply(rest.Hips.quat.clone().invert())).add(bones.Hips.position).y);
  model.position.y = lerp(-low, SEAT_DROP, smoothstep(sit, 0, 1));

  // things in her hands and on her head go where her real hands and head are
  arms.forEach((a, i) => {
    grip(SIDES[i][0], v).applyMatrix4(toBody);
    v.y += model.position.y;
    a.pivot.position.copy(v).sub(HAND.clone().applyQuaternion(a.pivot.quaternion));
  });
  v.setFromMatrixPosition(bones.Head.matrixWorld).applyMatrix4(toBody);
  head.position.copy(new THREE.Vector3(0, headY - rest.Head.pos.y, -rest.Head.pos.z).applyQuaternion(head.quaternion)).add(v);
  head.position.y += model.position.y;
}
