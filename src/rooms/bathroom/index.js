// The bathroom: a light blue room with a bath, a sink with a mirror and a toilet, plus the door back to the bedroom.
// Nothing to use in here yet.
import * as THREE from 'three';
import { world } from '../../core/engine.js';
import { setRoomBounds } from '../../nav/nav.js';
import { placeGirl } from '../../girl/girl.js';
import { placeDoor } from '../../objects/door.js';
import { placePets } from '../../pets/index.js';
import { ROOM, buildShell } from './shell.js';
import { buildFurniture } from './furniture.js';

export function buildBathroom() {
  const room = new THREE.Group();
  world.add(room);
  setRoomBounds(ROOM);
  buildShell(room);
  buildFurniture(room);

  // things she can use (one line each)
  placeDoor(room, -ROOM, 1.5, Math.PI / 2, 'hall', '#c9b2ff');

  // the dogs can come in here
  placePets(room, 'bathroom');

  placeGirl(new THREE.Vector3(-0.3, 0, 1.2), 0.3);
  return room;
}
