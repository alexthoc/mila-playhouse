// The teacher: stands at the front next to the blackboard in a long red skirt, a yellow top and
// long black hair (built with family/person.js, like Mom and Dad). Now and then she turns and
// points at the board, then back to the class.
import * as THREE from 'three';
import { onTick } from '../../core/loop.js';
import { buildPerson } from '../../family/person.js';

const LOOK = { skin: '#f2c09c', hair: '#1d1a1c', hairStyle: 'long', top: '#ffd23f', skirt: '#d9333f', dress: true, long: true, shoes: '#8a2430', lashes: true, scale: 1.08 };

let teacher = null;
let room = null;
let baseRot = 0;
let pointIn = 3;
let pointing = 0; // 0..1 how far she's turned to the board
let pointFor = 0;

/** Stand the teacher at (x, z), facing the class (rotY), with the board on her right-hand side. */
export function placeTeacher(parent, x, z, rotY) {
  teacher = buildPerson(LOOK);
  teacher.root.position.set(x, 0, z);
  teacher.root.rotation.y = rotY;
  baseRot = rotY;
  parent.add(teacher.root);
  room = parent;
}

onTick((dt, elapsed) => {
  if (!teacher || !room.parent) return;
  teacher.update(dt, elapsed, false);
  pointIn -= dt;
  if (pointIn < 0 && pointFor <= 0) pointFor = 2.5;
  if (pointFor > 0) {
    pointFor -= dt;
    if (pointFor <= 0) pointIn = 5 + Math.random() * 5;
  }
  const goal = pointFor > 0 ? 1 : 0;
  pointing += (goal - pointing) * Math.min(1, dt * 4);
  teacher.root.rotation.y = baseRot + pointing * 0.7;
  // her right arm (the board side) comes up to point
  const arm = teacher.arms[0];
  arm.pivot.rotation.x = -1.5 * pointing + arm.pivot.rotation.x * (1 - pointing);
  arm.pivot.rotation.z = -0.12 - 0.5 * pointing;
});

window.__milasTeacher = { get here() { return !!teacher; }, point() { pointIn = 0; } };
