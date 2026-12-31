// The ballet steps: still poses, and the three dances made by going from one pose to the next.
// They work for anyone with Mila's skeleton: the girls in the class (dancers.js) and Mila (objects/ballet-lesson.js).
import * as THREE from 'three';
import { rest } from '../../girl/model.js';
import { turner } from '../../girl/glb.js';

const euler = new THREE.Euler();
const q = (x = 0, y = 0, z = 0) => new THREE.Quaternion().setFromEuler(euler.set(x, y, z));
const { smoothstep } = THREE.MathUtils;

// every joint a pose turns, from her hips outwards. s: -1 right, 1 left
const SIDES = [['Right', -1], ['Left', 1]];
const TRUNK = ['Hips', 'Spine', 'Spine1', 'Spine2', 'Neck', 'Head'];
export const JOINTS = [...TRUNK, ...SIDES.flatMap(([n]) => ['Shoulder', 'Arm', 'ForeArm', 'Hand', 'UpLeg', 'Leg', 'Foot', 'ToeBase'].map((j) => n + j))];

// ---------------------------------------------------------------------------
// Poses. Each is { joint: turn }
// ---------------------------------------------------------------------------
// An arm, starting straight out to the side. up: raised, fwd: to the front, bend: elbow curved up, round: elbow curved to the front
const arm = ({ up = 0, fwd = 0, bend = 0, round = 0 }, s) => ({
  Shoulder: q(0, 0, s * Math.max(0, up) * 0.12), Arm: q(0, -s * fwd).multiply(q(0, 0, s * up)), ForeArm: q(0, -s * round, s * bend), Hand: q(),
});
// A leg, starting straight down. out: turned out, wide: to the side, lift: back (+) or to the front (-), then her knee, foot and toes
const leg = ({ out = 0, wide = 0, lift = 0, knee = 0, foot = 0, toe = 0 }, s) => ({
  UpLeg: q(lift).multiply(q(0, 0, s * wide)).multiply(q(0, s * out)), Leg: q(knee), Foot: q(foot), ToeBase: q(toe),
});
function make({ lean = 0, head = [0, 0, 0], arms, legs }) {
  const pose = Object.fromEntries(TRUNK.map((n) => [n, q()]));
  pose.Hips = q(lean * 0.6); pose.Spine = q(-lean * 0.3); pose.Head = q(...head);
  SIDES.forEach(([n, s], i) => Object.entries({ ...arm(arms[i], s), ...leg(legs[i], s) }).forEach(([j, turn]) => { pose[n + j] = turn; }));
  return pose;
}
const both = (x) => [x, x];
const HIGH = { up: 0.72, fwd: 0.3, bend: 0.5 }, OPEN = { up: -0.12, fwd: 0.35, round: 0.35 }, LOW = { up: -0.85, fwd: 0.45, round: 0.5 };
const FIRST = { out: 0.55, wide: 0.02 }; // heels together, toes out
export const POSES = {
  low: make({ arms: both(LOW), legs: both(FIRST) }),
  open: make({ arms: both(OPEN), legs: both(FIRST), head: [0, 0, 0.05] }),
  high: make({ arms: both(HIGH), legs: both(FIRST), head: [-0.04, 0, -0.04] }),
  bend: make({ arms: both(OPEN), legs: both({ out: 1.25, wide: 0.75, knee: 1.25, foot: -0.5 }) }),
  bendLow: make({ arms: both(LOW), legs: both({ out: 1.25, wide: 0.75, knee: 1.25, foot: -0.5 }), head: [0.05, 0, 0] }),
  twirl: make({ arms: both(HIGH), legs: [{ out: 0.2, wide: 0.02, foot: 0.75, toe: -0.75 }, { out: 1.35, wide: 0.95, knee: 1.95, foot: 0.7 }] }),
  swan: make({ lean: 0.3, head: [-0.2, 0, 0], arms: [{ up: 0.38, fwd: 1.05 }, { up: 0.1, fwd: -0.1 }], legs: [{ lift: -0.18, out: 0.25 }, { lift: 1.12, out: 0.3, foot: 0.8 }] }),
  swanUp: make({ lean: 0.3, head: [-0.26, 0, 0], arms: [{ up: 0.58, fwd: 1.05 }, { up: 0.3, fwd: -0.1 }], legs: [{ lift: -0.18, out: 0.25 }, { lift: 1.24, out: 0.3, foot: 0.8 }] }),
  star: make({ arms: both({ up: 0.6, fwd: 0.1 }), legs: both({ out: 0.7, wide: 0.6, foot: 0.8 }), head: [-0.08, 0, 0] }),
  // at the barre, on her right-hand side
  barre: make({ arms: [{ up: -0.55, fwd: 0.15, bend: 0.1 }, OPEN], legs: both(FIRST) }),
  barrePoint: make({ arms: [{ up: -0.55, fwd: 0.15, bend: 0.1 }, HIGH], legs: [{ out: 0.5 }, { out: 0.9, wide: 0.6, foot: 0.75 }], head: [0, 0.15, 0.05] }),
  barreBend: make({ arms: [{ up: -0.4, fwd: 0.15, bend: 0.1 }, OPEN], legs: both({ out: 1.25, wide: 0.5, knee: 0.85, foot: -0.35 }) }),
};

// ---------------------------------------------------------------------------
// Dances: [second, pose, how far she has turned around (in whole turns), how high she jumps]
// ---------------------------------------------------------------------------
const loop = (...steps) => ({ steps, length: steps[steps.length - 1][0], loop: true });
const dance = (...steps) => ({ steps, length: steps[steps.length - 1][0] });
export const DANCES = {
  pirouette: dance([0, 'low'], [0.6, 'bend'], [1.1, 'twirl', 0.1], [3.2, 'twirl', 2.9], [3.7, 'bend', 3], [4.3, 'high', 3], [5.1, 'low', 3]),
  arabesque: dance([0, 'low'], [0.7, 'high', -0.2], [1.6, 'swan', -0.22], [2.4, 'swanUp', -0.22], [3.2, 'swan', -0.22], [4.0, 'swanUp', -0.22], [4.9, 'high', -0.1], [5.7, 'low', 0]),
  jumps: dance([0, 'low'], [0.6, 'bendLow'], [0.95, 'star', 0, 0.3], [1.35, 'bendLow'], [1.7, 'star', 0, 0.3], [2.1, 'bendLow'], [2.5, 'star', 0, 0.36], [2.95, 'bend'], [3.6, 'high'], [4.4, 'low']),
};
export const PRACTICE = {
  middle: loop([0, 'low'], [1.6, 'open'], [3.2, 'high'], [4.4, 'high'], [6, 'open'], [7.2, 'bend'], [8.4, 'open'], [10, 'low']),
  barre: loop([0, 'barre'], [1.3, 'barrePoint'], [2.4, 'barrePoint'], [3.6, 'barre'], [4.8, 'barreBend'], [6, 'barre']),
};

const blend = {};
JOINTS.forEach((n) => { blend[n] = new THREE.Quaternion(); });
/** Where someone is `t` seconds into a dance: { pose, turn: radians, lift }. The same object each time. */
const now = { pose: blend, turn: 0, lift: 0 };
export function at({ steps, length, loop: again }, t) {
  if (again) t %= length;
  let i = 1;
  while (i < steps.length - 1 && steps[i][0] < t) i++;
  const [t0, p0, turn0 = 0, lift0 = 0] = steps[i - 1], [t1, p1, turn1 = 0, lift1 = 0] = steps[i];
  const k = THREE.MathUtils.clamp((t - t0) / (t1 - t0), 0, 1), soft = smoothstep(k, 0, 1);
  JOINTS.forEach((n) => blend[n].slerpQuaternions(POSES[p0][n], POSES[p1][n], soft));
  now.turn = (turn0 + (turn1 - turn0) * (p0 === p1 ? k : soft)) * Math.PI * 2;
  // up fast and slowing down, down again getting faster
  now.lift = lift1 > lift0 ? lift0 + (lift1 - lift0) * (1 - (1 - k) ** 2) : lift0 + (lift1 - lift0) * k * k;
  return now;
}

/**
 * For a body with Mila's skeleton: gives strike(pose, amount), which bends it into the pose (amount 0..1: over the pose
 * it's already in) and puts its feet on the floor. model: what holds the skeleton.
 */
export function poser(model, bones) {
  const turn = turner(bones, rest), before = Object.fromEntries(JOINTS.map((n) => [n, new THREE.Quaternion()]));
  const soles = SIDES.flatMap(([side]) => [[`${side}Foot`, -0.055], [`${side}Foot`, 0.05], [`${side}ToeBase`, 0.09], [`${side}ToeBase`, 0.14]].map(([bone, z]) => {
    const r = rest[bone], ankle = rest[`${side}Foot`].pos;
    return { bone: bones[bone], spot: new THREE.Vector3(ankle.x, 0, ankle.z + z).sub(r.pos).applyQuaternion(r.quat.clone().invert()) };
  }));
  const v = new THREE.Vector3(), back = new THREE.Matrix4();
  return (pose, amount = 1) => {
    if (amount < 1) JOINTS.forEach((n) => before[n].copy(bones[n].quaternion));
    JOINTS.forEach((n) => turn(n, pose[n]));
    if (amount < 1) JOINTS.forEach((n) => bones[n].quaternion.slerpQuaternions(before[n], bones[n].quaternion.clone(), amount));
    bones.Hips.position.lerp(rest.Hips.pos, amount);
    model.position.y = 0;
    model.updateWorldMatrix(true, true);
    back.copy(model.matrixWorld).invert();
    let low = Infinity;
    soles.forEach((s) => { low = Math.min(low, v.copy(s.spot).applyMatrix4(s.bone.matrixWorld).applyMatrix4(back).y); });
    model.position.y = -low;
  };
}
