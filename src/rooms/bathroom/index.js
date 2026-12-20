// The bathroom: a light blue room with a bath to sit in, a sink to brush her teeth at and a toilet, plus the door back to the hall.
import * as THREE from 'three';
import { world } from '../../core/engine.js';
import { setRoomBounds } from '../../nav/nav.js';
import { placeGirl } from '../../girl/girl.js';
import { placeDoor } from '../../objects/door.js';
import { placeBath } from '../../objects/bath.js';
import { placeSink } from '../../objects/sink.js';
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
  placeBath(room, 0.85, -ROOM + 0.5);
  placeSink(room, -ROOM, -0.95);
  placeDoor(room, -ROOM, 1.5, Math.PI / 2, 'hall', '#c9b2ff');

  // the dogs can come in here
  placePets(room, 'bathroom');

  placeGirl(new THREE.Vector3(-0.3, 0, 1.2), 0.3);
  return room;
}
