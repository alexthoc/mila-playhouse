// Children in tutus: Mila's own 3D body with other hair, eyes and tutu colours, standing in a ballet pose.
import * as THREE from 'three';
import { hairFor } from '../../customize/hair.js';
import { dressParts } from '../../customize/clothes.js';
import { shoeParts } from '../../customize/shoes.js';
import { HEAD_Y } from '../../girl/girl.js';
import { onHead, recolour, turner } from '../../girl/glb.js';
import { anotherBody, pictureMat, pieces, rest, tint, tintMat } from '../../girl/model.js';

const euler = new THREE.Euler();
const q = (x = 0, y = 0, z = 0) => new THREE.Quaternion().setFromEuler(euler.set(x, y, z));
const IRIS = 'smoothstep(0.62, 0.8, strong) * (1.0 - smoothstep(0.0765, 0.09, distance(vec2(abs(vBody.x), vBody.y), vec2(0.105, 1.055)))) * step(0.0, vBody.z)';
const satin = (color) => new THREE.MeshLambertMaterial({ color, emissive: color, emissiveIntensity: 0.3 });

// s: -1 right, 1 left. Arms start straight out to the side, legs straight down.
const arm = (turn, side, s, up, fwd, bend, elbowFwd = 0) => {
  turn(`${side}Shoulder`, q(0, 0, s * Math.max(0, up) * 0.12));
  turn(`${side}Arm`, q(0, -s * fwd, 0).multiply(q(0, 0, s * up)));
  turn(`${side}ForeArm`, q(0, -s * elbowFwd, s * bend));
  turn(`${side}Hand`, q());
};
/** out: turned out, wide: to the side, lift: back (+) or forwards (-), knee: bent, point: toes */
const leg = (turn, side, s, { out = 0, wide = 0, lift = 0, knee = 0, foot = 0, toe = 0 }) => {
  turn(`${side}UpLeg`, q(lift).multiply(q(0, 0, s * wide)).multiply(q(0, s * out, 0)));
  turn(`${side}Leg`, q(knee)); turn(`${side}Foot`, q(foot)); turn(`${side}ToeBase`, q(toe));
};
const body = (turn, lean = 0, headX = 0, headZ = 0, headY = 0) => {
  ['Hips', 'Spine2', 'Neck'].forEach((n) => turn(n, q())); turn('Hips', q(lean * 0.6)); turn('Spine', q(-lean * 0.3)); turn('Spine1', q()); turn('Spine2', q()); turn('Neck', q()); turn('Head', q(headX, headY, headZ));
};
export const POSES = {
  // feet together, arms in a circle over her head
  crown(t) { body(t, 0, -0.04, 0.05); [['Right', -1], ['Left', 1]].forEach(([n, s]) => { arm(t, n, s, 0.95, 0.15, 0.75); leg(t, n, s, { out: 0.55, wide: 0.02 }); }); },
  // pirouette: on tiptoe, one foot at her knee
  twirl(t) { body(t, 0, -0.04, 0.04); arm(t, 'Right', -1, 0.95, 0.15, 0.75); arm(t, 'Left', 1, 0.95, 0.15, 0.75);
    leg(t, 'Right', -1, { out: 0.2, wide: 0.02, foot: 0.75, toe: -0.75 }); leg(t, 'Left', 1, { out: 1.35, wide: 0.95, knee: 1.95, foot: 0.7 }); },
  // arabesque: one leg stretched out behind her
  swan(t) { body(t, 0.3, -0.2); arm(t, 'Right', -1, 0.38, 1.05, 0); arm(t, 'Left', 1, 0.1, -0.1, 0);
    leg(t, 'Right', -1, { lift: -0.18, out: 0.25 }); leg(t, 'Left', 1, { lift: 1.12, out: 0.3, foot: 0.8 }); },
  // plie: knees bent and out, arms open
  plie(t) { body(t, 0, 0.02, 0.07); [['Right', -1], ['Left', 1]].forEach(([n, s]) => { arm(t, n, s, -0.2, 0.45, 0.1, 0.35); leg(t, n, s, { out: 1.25, wide: 0.75, knee: 1.25, foot: -0.5 }); }); },
  // at the barre: one hand on it, one foot stretched to the side
  barre(t) { body(t, 0, 0, 0.05, 0.15); arm(t, 'Right', -1, -0.55, 0.15, 0.1); arm(t, 'Left', 1, 0.95, 0.15, 0.75); leg(t, 'Right', -1, { out: 0.5 }); leg(t, 'Left', 1, { out: 0.9, wide: 0.6, foot: 0.75 }); },
  barreLow(t) { body(t, 0, 0, -0.05, -0.1); arm(t, 'Left', 1, -0.55, 0.15, 0.1); arm(t, 'Right', -1, 0.05, 0.3, 0.1, 0.3); leg(t, 'Left', 1, { out: 0.5 }); leg(t, 'Right', -1, { out: 0.7, lift: -0.55, foot: 0.75 }); },
};

export function buildDancer({ hair = 'brown', style, ribbon, eyes, tutu, frill, pose }) {
  const root = new THREE.Group(), { model, bones, put } = anotherBody();
  const face = pictureMat(), top = tintMat(0.372, { side: THREE.DoubleSide }), tights = satin('#ffc3dc');
  if (eyes) recolour(face, 'girl-eyes', [{ colour: eyes, light: 0.12, where: IRIS }]);
  tint(top, frill);
  const { strands, bits } = hairFor(style, hair, ribbon);
  put(pieces.face.geometry, face); put(pieces.skin.geometry, pictureMat());
  put(pieces.legs.geometry, tights); put(pieces.feet.geometry, tights);
  put(pieces.hair.geometry, strands);
  if (style === 'pigtails') { put(pieces.tails.geometry, strands); put(pieces.bows.geometry, pictureMat({ side: THREE.DoubleSide })); }
  [pieces.shirt, pieces.tuck].forEach((p) => put(p.geometry, top));
  put(pieces.under.geometry, satin(tutu));
  dressParts('ballerina').skirt.forEach(({ geometry }, i) => {
    const m = satin(i === 1 ? '#ffffff' : tutu); m.side = THREE.DoubleSide; put(geometry, m);
  });
  const waist = new THREE.Mesh(new THREE.SphereGeometry(1, 24, 12), satin(tutu)), onHips = new THREE.Group(); // closes the skirt around her waist
  waist.scale.set(0.138, 0.028, 0.112); waist.position.set(0, 0.612, 0.03);
  onHips.quaternion.copy(rest.Hips.quat).invert(); onHips.position.copy(rest.Hips.pos).negate().applyQuaternion(onHips.quaternion);
  onHips.add(waist); bones.Hips.add(onHips);
  shoeParts('ballet', '#ff8fbd').forEach((p) => put(p.geometry, p.material));
  bits.position.y = HEAD_Y;
  onHead(bones, rest).add(bits);
  root.add(model); root.scale.setScalar(1.08);
  const blob = new THREE.Mesh(new THREE.CircleGeometry(0.32, 32), new THREE.MeshBasicMaterial({ color: '#5a3d6b', transparent: true, opacity: 0.18, depthWrite: false }));
  blob.rotation.x = -Math.PI / 2; blob.position.y = 0.012; root.add(blob);
  const soles = ['Left', 'Right'].flatMap((side) => [[`${side}Foot`, -0.055], [`${side}Foot`, 0.05], [`${side}ToeBase`, 0.09], [`${side}ToeBase`, 0.14]].map(([n, z]) => {
    const r = rest[n], a = rest[`${side}Foot`].pos;
    return { bone: bones[n], at: new THREE.Vector3(a.x, 0, a.z + z).sub(r.pos).applyQuaternion(r.quat.clone().invert()) };
  }));
  function setPose(name) {
    const turn = turner(bones, rest); POSES[name](turn);
    model.position.y = 0; root.updateMatrixWorld(true);
    const back = root.matrixWorld.clone().invert(), v = new THREE.Vector3();
    model.position.y = -Math.min(...soles.map((s) => v.copy(s.at).applyMatrix4(s.bone.matrixWorld).applyMatrix4(back).y));
  }
  setPose(pose);
  return { root, setPose };
}
