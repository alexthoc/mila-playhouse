// The shopping mall, seen from the side like an open doll's house. She gets here by car from the front door
// (objects/front-door.js) and goes home in the same car. The parts:
//   layout.js  sizes and places      view.js      camera, taps and walking between floors
//   paper.js   the flat paper look   street.js    the town, the road and the car home
//   building.js  floors, walls, roof, sign   elevator.js  the ride between the floors
//   shop.js    how a shop plugs in   shops/       the shops, one folder each
import * as THREE from 'three';
import { world } from '../core/engine.js';
import { arrivalFrom } from '../core/rooms.js';
import { setRoomBounds, addObstacle } from '../nav/nav.js';
import { HALF, LANE, LEFT, LIFT, RIGHT } from './layout.js';
import { buildStreet } from './street.js';
import { buildBuilding } from './building.js';
import { buildElevator } from './elevator.js';
import { placeShops } from './shops/index.js';

export { mallView } from './view.js';

export function buildMall() {
  const mall = new THREE.Group();
  world.add(mall);
  // one lane to walk along, cut in two by the elevator
  setRoomBounds(HALF);
  addObstacle([-HALF, HALF, -HALF, LANE - 0.35]);
  addObstacle([-HALF, HALF, LANE + 0.35, HALF]);
  addObstacle([LIFT.x0 + 0.1, LIFT.x1 - 0.1, -HALF, HALF]);
  addObstacle([RIGHT - 0.1, HALF, -HALF, HALF]);

  buildStreet(mall);
  buildBuilding(mall);
  buildElevator(mall);
  placeShops(mall);

  // out of the car, by the mall's door
  arrivalFrom('hall', new THREE.Vector3(LEFT - 1.7, 0, LANE), 0);
  return mall;
}
