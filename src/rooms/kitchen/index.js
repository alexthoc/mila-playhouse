// The kitchen: a fridge full of snacks, plus the door back to the living room.
import * as THREE from 'three';
import { world } from '../../core/engine.js';
import { setRoomBounds } from '../../nav/nav.js';
import { placeGirl } from '../../girl/girl.js';
import { placeFridge } from '../../objects/fridge.js';
import { placeDoor } from '../../objects/door.js';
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
  placeDoor(room, -ROOM, 1.35, Math.PI / 2, 'living', '#ff9ec4');

  placeGirl(new THREE.Vector3(-0.3, 0, 1.2), 0.3);
  return room;
}
