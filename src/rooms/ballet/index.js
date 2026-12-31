// Ballet class: a pink studio with a wall of mirrors and a barre on the left, windows and a piano at the back.
// The car brings her here from the front door (objects/front-door.js), in her tutu. The lilac door goes home again.
import * as THREE from 'three';
import { world } from '../../core/engine.js';
import { setRoomBounds } from '../../nav/nav.js';
import { placeGirl } from '../../girl/girl.js';
import { drive } from '../../objects/car-trip.js';
import { placeDoor } from '../../objects/door.js';
import { placeBalletTeacher } from '../../objects/ballet-lesson.js';
import { ROOM, buildShell } from './shell.js';
import { buildFurniture, BARRE_X } from './furniture.js';
import { placeDancer } from './dancers.js';

const FACE = 0.7; // towards us

export function buildBallet() {
  const room = new THREE.Group();
  world.add(room);
  setRoomBounds(ROOM);
  buildShell(room);
  const mirror = buildFurniture(room);

  placeDancer(room, { style: 'bun', hair: 'black', ribbon: '#b48be8', eyes: '#5d9a5a', tutu: '#c9a6f2', top: '#e2d0fb' }, 1.75, -0.65, FACE);
  placeDancer(room, { style: 'bun', hair: 'blond', ribbon: '#6fb7ff', eyes: '#4f8fd0', tutu: '#9fd3f7', top: '#d3ecfd' }, -0.55, 1.75, FACE);
  placeDancer(room, { style: 'ponytail', hair: 'brown', ribbon: '#4cc47a', eyes: '#8a6a3a', tutu: '#a5e3c4', top: '#d5f5e4' }, BARRE_X + 0.42, 0.9, 0, { barre: true });
  placeDancer(room, { style: 'bun', hair: 'brown', ribbon: '#ffb020', eyes: '#4f8fd0', tutu: '#ffe08a', top: '#fff2c4' }, BARRE_X + 0.42, -0.75, 0, { barre: true, offset: 0.5 });

  // things she can use (one line each)
  const badge = placeBalletTeacher(room, -0.45, -1.55, 0.5, { x: 0.75, z: 0.75, face: FACE });
  placeDoor(room, 2.15, -ROOM, 0, 'hall', '#c9a6f2', '', { icon: 'home', before: () => drive({ home: true }) });

  mirror.hidden.push(badge); // a bubble isn't really there, so not in the mirror
  placeGirl(new THREE.Vector3(2.15, 0, -2.2), 0);
  return room;
}
