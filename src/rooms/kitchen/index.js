// The kitchen: a fridge full of snacks, plus the door back to the hall.
import * as THREE from 'three';
import { world } from '../../core/engine.js';
import { setRoomBounds } from '../../nav/nav.js';
import { placeGirl } from '../../girl/girl.js';
import { placeFridge } from '../../objects/fridge.js';
import { placeKitchenSink } from '../../objects/kitchen-sink.js';
import { placeKitchenChair } from '../../objects/kitchen-chair.js';
import { placeDoor } from '../../objects/door.js';
import { placePets } from '../../pets/index.js';
import { placeFamily } from '../../family/index.js';
import { ROOM, buildShell } from './shell.js';
import { buildFurniture } from './furniture.js';

export function buildKitchen() {
  const room = new THREE.Group();
  world.add(room);
  setRoomBounds(ROOM);
  buildShell(room);
  buildFurniture(room);

  // things she can use (one line each)
  placeFridge(room, -ROOM + 0.36, -1.85);
  placeKitchenSink(room, 0, -ROOM);
  placeKitchenChair(room, 0.53, 0.75, Math.PI / 2);
  placeDoor(room, -ROOM, 1.35, Math.PI / 2, 'hall', '#a8e2c4');

  // the dogs can come in here
  placePets(room, 'kitchen');

  // Mom and Dad hang out in here when they're home
  placeFamily(room, 'kitchen');

  placeGirl(new THREE.Vector3(-0.3, 0, 1.2), 0.3);
  return room;
}
