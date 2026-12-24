// School: the classroom. The blackboard is on the left wall with the teacher beside it, and the
// class sits in two rows of desks facing it. Mila's empty desk is in the second row.
// The door on the back wall leads to the playground (rooms/playground/), where the car from home stops.
import * as THREE from 'three';
import { world } from '../../core/engine.js';
import { setRoomBounds } from '../../nav/nav.js';
import { placeGirl } from '../../girl/girl.js';
import { placeDoor } from '../../objects/door.js';
import { placeSchoolDesk } from '../../objects/school-desk.js';
import { ROOM, buildShell } from './shell.js';
import { buildFurniture, ROWS, PLACES, MILA_DESK, DESK_ROT } from './furniture.js';
import { placeTeacher } from './teacher.js';

export function buildSchool() {
  const room = new THREE.Group();
  world.add(room);
  setRoomBounds(ROOM);
  buildShell(room);
  buildFurniture(room);
  placeTeacher(room, -2.35, 1.55, 1.25);

  // things she can use (one line each)
  placeSchoolDesk(room, ROWS[MILA_DESK[0]], PLACES[MILA_DESK[1]], DESK_ROT);
  placeDoor(room, 2.15, -ROOM, 0, 'playground', '#8a5a3b', '', { plain: true });

  placeGirl(new THREE.Vector3(2.15, 0, -2.2), 0);
  return room;
}
