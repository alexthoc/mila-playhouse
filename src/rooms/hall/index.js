// The entry hall: a corridor with the front door at the far end and two doors on each side.
// The front left door goes to the living room; the others don't lead anywhere yet (furniture.js).
import * as THREE from 'three';
import { world } from '../../core/engine.js';
import { setRoomBounds } from '../../nav/nav.js';
import { placeGirl } from '../../girl/girl.js';
import { placeDoor } from '../../objects/door.js';
import { placePets } from '../../pets/index.js';
import { ROOM, HALF_W, buildShell } from './shell.js';
import { buildFurniture } from './furniture.js';

export function buildHall() {
  const room = new THREE.Group();
  world.add(room);
  setRoomBounds(ROOM);
  buildShell(room);
  buildFurniture(room);

  // things she can use (one line each)
  placeDoor(room, -HALF_W, 1.4, Math.PI / 2, 'living', '#ffd36e');
  placeDoor(room, 1.2, -ROOM, 0, 'kitchen', '#a8e2c4');
  placeDoor(room, -HALF_W, -1.1, Math.PI / 2, 'bedroom', '#ffb3d1', 'MILA');
  placeDoor(room, -0.9, -ROOM, 0, 'bathroom', '#c9b2ff');

  // the dogs can come in here (they go between rooms through the hall)
  placePets(room, 'hall');

  placeGirl(new THREE.Vector3(0, 0, 1.6), Math.PI);
  return room;
}
