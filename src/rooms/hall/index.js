// The entry hall: every room opens onto it. Left wall: living room and Mila's bedroom.
// Back wall: bathroom, the front door out of the house (objects/front-door.js), kitchen.
import * as THREE from 'three';
import { world } from '../../core/engine.js';
import { setRoomBounds } from '../../nav/nav.js';
import { placeGirl } from '../../girl/girl.js';
import { placeDoor } from '../../objects/door.js';
import { placeFrontDoor } from '../../objects/front-door.js';
import { placePets } from '../../pets/index.js';
import { placeFamily } from '../../family/index.js';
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
  placeDoor(room, 1.6, -ROOM, 0, 'kitchen', '#a8e2c4');
  placeDoor(room, -HALF_W, -1.1, Math.PI / 2, 'bedroom', '#ffb3d1', 'MILA');
  placeDoor(room, -1.5, -ROOM, 0, 'bathroom', '#c9b2ff');
  placeFrontDoor(room, 0.05, -ROOM);

  // the dogs can come in here (they go between rooms through the hall)
  placePets(room, 'hall');

  // Mom and Dad hang out in here when they're home
  placeFamily(room, 'hall');

  placeGirl(new THREE.Vector3(0, 0, 1.6), Math.PI);
  return room;
}
