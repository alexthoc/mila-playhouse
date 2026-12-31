// The other girls in the ballet class: Mila's own 3D body with other hair and eyes, each in a tutu of her own colour.
// They practise by themselves, and the ones in the middle dance along when Mila does (joinIn).
import * as THREE from 'three';
import { onTick } from '../../core/loop.js';
import { hairFor } from '../../customize/hair.js';
import { dressParts } from '../../customize/clothes.js';
import { shoeParts } from '../../customize/shoes.js';
import { thin } from '../../girl/child.js';
import { HEAD_Y } from '../../girl/girl.js';
import { onHead, recolour } from '../../girl/glb.js';
import { anotherBody, pictureMat, pieces, rest, tint, tintMat } from '../../girl/model.js';
import { addObstacle } from '../../nav/nav.js';
import { at, poser, PRACTICE } from './steps.js';

const IRIS = 'smoothstep(0.62, 0.8, strong) * (1.0 - smoothstep(0.0765, 0.09, distance(vec2(abs(vBody.x), vBody.y), vec2(0.105, 1.055)))) * step(0.0, vBody.z)';
const satins = new Map();
const satin = (color) => {
  if (!satins.has(color)) satins.set(color, new THREE.MeshLambertMaterial({ color, emissive: color, emissiveIntensity: 0.3, side: THREE.DoubleSide }));
  return satins.get(color);
};
const waistShape = new THREE.SphereGeometry(1, 20, 10), blobShape = new THREE.CircleGeometry(0.32, 28);
const blobMat = new THREE.MeshBasicMaterial({ color: '#5a3d6b', transparent: true, opacity: 0.18, depthWrite: false });

/** Closes a tutu around the waist, or you look down into it when she bends. */
export function closeWaist(bones, tutu) {
  const waist = new THREE.Mesh(waistShape, satin(tutu)), hips = new THREE.Group();
  waist.scale.set(0.138, 0.028, 0.112); waist.position.set(0, 0.612, 0.03);
  hips.quaternion.copy(rest.Hips.quat).invert();
  hips.position.copy(rest.Hips.pos).negate().applyQuaternion(hips.quaternion);
  hips.add(waist);
  bones.Hips.add(hips);
  return hips;
}

function buildDancer({ hair, style, ribbon, eyes, tutu, top }) {
  const root = new THREE.Group(), { model, bones, put } = anotherBody();
  const face = pictureMat(), leotard = tintMat(0.372, { side: THREE.DoubleSide }), tights = satin('#ffc3dc');
  recolour(face, 'girl-eyes', [{ colour: eyes, light: 0.12, where: IRIS }]);
  tint(leotard, top);
  const { strands, bits } = hairFor(style, hair, ribbon);
  put(pieces.face.geometry, face);
  put(pieces.skin.geometry, pictureMat());
  [pieces.legs, pieces.feet].forEach((p) => put(p.geometry, tights));
  put(pieces.hair.geometry, strands);
  [pieces.shirt, pieces.tuck].forEach((p) => put(p.geometry, leotard));
  put(pieces.under.geometry, satin(tutu)).castShadow = false;
  dressParts('ballerina').skirt.forEach(({ geometry }, i) => put(thin(geometry), satin(i === 1 ? '#ffffff' : tutu))); // the middle layer is white
  shoeParts('ballet', '#ff8fbd').forEach((p) => { put(thin(p.geometry), p.material).castShadow = false; });
  const lids = put(pieces.lids.geometry, pieces.lids.material);
  lids.castShadow = false;
  bits.position.y = HEAD_Y;
  onHead(bones, rest).add(bits);
  closeWaist(bones, tutu);
  const body = new THREE.Group(), blob = new THREE.Mesh(blobShape, blobMat);
  blob.rotation.x = -Math.PI / 2; blob.position.y = 0.012;
  body.add(model);
  root.add(body, blob);
  root.scale.setScalar(1.08); // as big as Mila
  return { root, body, lids, strike: poser(model, bones) };
}

const middle = [], everyone = [];
let room = null;

/** Put a girl at (x, z), facing `face`. barre: she practises at the barre, on her right. offset: seconds she's ahead of the others. */
export function placeDancer(parent, look, x, z, face, { barre = false, offset = 0 } = {}) {
  const d = { ...buildDancer(look), practice: barre ? PRACTICE.barre : PRACTICE.middle, t: offset, dance: null, amount: 1, blinkIn: 1 + Math.random() * 3 };
  d.root.position.set(x, 0, z);
  d.root.rotation.y = face;
  parent.add(d.root);
  room = parent;
  everyone.push(d);
  if (!barre) middle.push(d);
  addObstacle([x - 0.28, x + 0.28, z - 0.28, z + 0.28]);
}
/** The girls in the middle do this dance once, together. */
export function joinIn(dance) { middle.forEach((d) => { d.dance = dance; d.at = 0; d.amount = 0; }); }

onTick((dt) => {
  if (!room || !room.parent) return;
  everyone.forEach((d) => {
    let step;
    if (d.dance) { d.at += dt; step = at(d.dance, d.at); } else { d.t += dt; step = at(d.practice, d.t); }
    d.amount = Math.min(1, d.amount + dt * 1.5); // glide from one dance into the other
    d.strike(step.pose, d.amount < 1 ? 1 - Math.exp(-dt * (4 + d.amount * 20)) : 1);
    d.body.rotation.y = step.turn;
    d.body.position.y = step.lift;
    if (d.dance && d.at >= d.dance.length) { d.dance = null; d.t = 0; d.amount = 0; }
    d.blinkIn -= dt;
    d.lids.visible = d.blinkIn < 0.12;
    if (d.blinkIn < 0) d.blinkIn = 2 + Math.random() * 3.5;
  });
});

window.__milasDancers = { get count() { return everyone.length; }, get dancing() { return middle.some((d) => d.dance); } };
