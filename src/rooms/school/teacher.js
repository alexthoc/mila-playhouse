// The teacher: Mom's 3D model with a blond ponytail and a blue dress with white flowers. She stands at the front next to the
// blackboard. Now and then she turns and points at the board, then back to the class.
import { onTick } from '../../core/loop.js';
import { likeMom } from '../../family/dress-up.js';

let teacher = null;
let room = null;
let baseRot = 0;
let pointIn = 3;
let pointing = 0; // 0..1 how far she's turned to the board
let pointFor = 0;

/** Stand the teacher at (x, z), facing the class (rotY), with the board on her left-hand side. */
export function placeTeacher(parent, x, z, rotY) {
  teacher = likeMom({ name: 'teacher', hair: '#f2c463', style: 'ponytail', tie: '#4f86d9', dress: '#4f86d9', flowers: '#ffffff' });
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
