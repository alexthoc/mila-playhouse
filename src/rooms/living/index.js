// The living room: a couch to sit on and a TV to watch, plus the door back to the bedroom.
import * as THREE from 'three';
import { world } from '../../core/engine.js';
import { setRoomBounds } from '../../nav/nav.js';
import { placeGirl } from '../../girl/girl.js';
import { placeCouch } from '../../objects/couch.js';
import { placeTV } from '../../objects/tv.js';
import { placeDoor } from '../../objects/door.js';
import { placePets } from '../../pets/index.js';
import { ROOM, buildShell } from './shell.js';
import { buildFurniture } from './furniture.js';

export function buildLivingRoom() {
  const room = new THREE.Group();
  world.add(room);
  setRoomBounds(ROOM);
  buildShell(room);
  buildFurniture(room);

  // things she can use (one line each)
  placeTV(room, -ROOM + 0.01, 1.6, 0.45, Math.PI / 2);
  placeCouch(room, 1.15, -0.55, -1.25);
  placeDoor(room, 1.9, -ROOM, 0, 'bedroom', '#ffb3d1');
  placeDoor(room, -ROOM, -1.4, Math.PI / 2, 'kitchen', '#a8e2c4');
  placeDoor(room, -ROOM, 2.0, Math.PI / 2, 'hall', '#ffd36e');

  // the dogs can come in here
  placePets(room, 'living');

  placeGirl(new THREE.Vector3(0.3, 0, 1.2), 0.3);
  return room;
}
