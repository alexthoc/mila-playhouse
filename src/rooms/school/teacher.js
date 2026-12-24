// The teacher: Mom's 3D model with a blond ponytail and a blue dress with white flowers. She stands at the front next to the
// blackboard. Now and then she turns and points at the board, then back to the class.
import * as THREE from 'three';
import { onTick } from '../../core/loop.js';
import { mesh } from '../../core/helpers.js';
import { likeMom } from '../../family/index.js';
import { loose, tint, tintMat } from '../../girl/model.js';

const BLOND = '#f2c463', DRESS = '#4f86d9', FLOWERS = '#ffffff', TIE = '#4f86d9';
const { smoothstep } = THREE.MathUtils;

/** Her bob swept back: everything below her ears drawn up and in to her head (sizes as in Mom's file). */
function sweptBack(shape) {
  const g = shape.clone(), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i), back = 1 - smoothstep(z, 0.0, 0.07);
    const low = 0.8 - y; // how far below the top of her ears
    if (low <= 0) continue;
    const k = smoothstep(low, 0, 0.13), narrow = 1 - k * (0.14 + 0.34 * back);
    p.setXYZ(i, x * narrow, 0.8 - low * (1 - k * (0.32 + 0.2 * back)), (z + 0.01) * (1 - k * 0.42 * back) - 0.01);
  }
  return g;
}
function ponytail() {
  const all = new THREE.Group(), hair = tintMat(0.057, { side: THREE.DoubleSide }), band = mesh(new THREE.TorusGeometry(0.021, 0.011, 10, 20), TIE);
  tint(hair, BLOND);
  const tail = mesh(loose('tails'), hair);
  tail.scale.set(0.62, 0.78, 0.62);
  tail.rotation.set(0, 1.45, 0); // away from the back of her head
  band.rotation.x = 0.75;
  const tied = new THREE.Group();
  tied.add(band, tail);
  tied.position.set(0, 0.89, -0.115);
  const nape = mesh(new THREE.SphereGeometry(1, 20, 14), new THREE.MeshLambertMaterial({ color: BLOND, emissive: BLOND, emissiveIntensity: 0.42 })); // no gap above her neck
  nape.scale.set(0.088, 0.085, 0.074);
  nape.position.set(0, 0.768, -0.03);
  all.add(tied, nape);
  return all;
}

let teacher = null;
let room = null;
let baseRot = 0;
let pointIn = 3;
let pointing = 0; // 0..1 how far she's turned to the board
let pointFor = 0;

/** Stand the teacher at (x, z), facing the class (rotY), with the board on her left-hand side. */
export function placeTeacher(parent, x, z, rotY) {
  teacher = likeMom({
    name: 'teacher',
    colours: {
      hair: [{ colour: BLOND, light: 0.055, where: 'smoothstep(0.25, 0.4, strong) * (1.0 - smoothstep(0.25, 0.4, bright))' }],
      // the yellow of the dress and shoes is a much stronger colour than skin, the flowers on it are orange
      mom: [
        // a few strands beside her eyes, but not the eyes and lashes
        { colour: BLOND, light: 0.055, where: 'step(0.73, vBody.y) * smoothstep(0.022, 0.035, bright) * (1.0 - smoothstep(0.18, 0.26, bright)) * smoothstep(0.35, 0.45, strong) * smoothstep(0.03, 0.036, distance(vec2(abs(vBody.x), vBody.y), vec2(0.0485, 0.755)))' },
        { colour: DRESS, light: 0.6, where: '(1.0 - step(0.7, vBody.y)) * smoothstep(0.62, 0.78, strong)' },
        { colour: FLOWERS, light: 0.33, where: '(1.0 - step(0.7, vBody.y)) * smoothstep(0.62, 0.78, strong) * (1.0 - smoothstep(0.3, 0.4, own.g / max(own.r, 0.001)))' },
      ],
    },
    shapes: { hair: sweptBack },
    head: ponytail(),
  });
  teacher.root.position.set(x, 0, z);
  teacher.root.rotation.y = rotY;
  baseRot = rotY;
  parent.add(teacher.root);
  room = parent;
}

onTick((dt, elapsed) => {
  if (!teacher || !room.parent) return;
  pointIn -= dt;
  if (pointIn < 0 && pointFor <= 0) pointFor = 2.5;
  if (pointFor > 0) {
    pointFor -= dt;
    if (pointFor <= 0) pointIn = 5 + Math.random() * 5;
  }
  const goal = pointFor > 0 ? 1 : 0;
  pointing += (goal - pointing) * Math.min(1, dt * 4);
  teacher.root.rotation.y = baseRot + pointing * 0.7;
  teacher.update(dt, elapsed, false, pointing > 0.01 ? pointing : 0); // her arm on the board's side comes up to point
});

window.__milasTeacher = { get here() { return !!teacher; }, point() { pointIn = 0; } };
