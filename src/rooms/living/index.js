// The living room: a couch to sit on and a TV to watch, plus the door to the hall.
import * as THREE from 'three';
import { world } from '../../core/engine.js';
import { setRoomBounds } from '../../nav/nav.js';
import { placeGirl } from '../../girl/girl.js';
import { placeCouch } from '../../objects/couch.js';
import { placeTV } from '../../objects/tv.js';
import { placeDoor } from '../../objects/door.js';
import { placeChristmasTree } from '../../objects/christmas-tree.js';
import { placePets } from '../../pets/index.js';
import { placeFamily } from '../../family/index.js';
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
  placeDoor(room, 1.9, -ROOM, 0, 'hall', '#ffd36e');
  placeChristmasTree(room, -2.3, -1.45);

  // the dogs can come in here
  placePets(room, 'living');

  // Mom and Dad hang out in here when they're home
  placeFamily(room, 'living');

  placeGirl(new THREE.Vector3(0.3, 0, 1.2), 0.3);
  return room;
}
