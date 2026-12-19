// Mila's bedroom: walls and furniture, plus where the things she can use stand.
import * as THREE from 'three';
import { world } from '../../core/engine.js';
import { setRoomBounds } from '../../nav/nav.js';
import { placeGirl } from '../../girl/girl.js';
import { placeCloset } from '../../objects/closet.js';
import { placeVanity } from '../../objects/vanity.js';
import { placePets } from '../../pets/index.js';
import { ROOM, buildShell } from './shell.js';
import { buildFurniture } from './furniture.js';

export function buildBedroom() {
  const room = new THREE.Group();
  world.add(room);
  setRoomBounds(ROOM);
  buildShell(room);
  buildFurniture(room);

  // things she can use (one line each)
  placeCloset(room, -ROOM + 0.31 + 0.02, -1.15);
  placeVanity(room, -ROOM + 0.24 + 0.02, 0.15);

  // the dogs can come in here
  placePets(room, 'bedroom');

  placeGirl(new THREE.Vector3(0.45, 0, 0.75), 0.55);
  return room;
}
