// The shopping mall, seen from the side like an open doll's house. She gets here by car from the front door
// (objects/front-door.js) and goes home in the same car. The parts:
//   layout.js  sizes and places      view.js      camera, taps and walking between floors
//   paper.js   the flat paper look   street.js    the town and the road
//   parking.js the parking lot and the car home   stand.js  the "coming soon" stand
//   building.js  floors, walls, roof, sign   elevator.js  the ride between the floors
//   parent.js  Mom or Dad, who always comes along
//   shop.js    how a shop plugs in   shops/       the shops, one folder each
import * as THREE from 'three';
import { world } from '../core/engine.js';
import { arrivalFrom } from '../core/rooms.js';
import { setRoomBounds, addObstacle } from '../nav/nav.js';
import { HALF, LANE, PARK_R, RIGHT } from './layout.js';
import { buildStreet } from './street.js';
import { buildBuilding } from './building.js';
import { buildParking } from './parking.js';
import { buildStand } from './stand.js';
import { buildElevator } from './elevator.js';
import { buildParents } from './parent.js';
import { placeShops } from './shops/index.js';

export { mallView } from './view.js';

export function buildMall() {
  const mall = new THREE.Group();
  world.add(mall);
  // one lane to walk along, the same on both floors (the elevator is behind it)
  setRoomBounds(HALF);
  addObstacle([-HALF, HALF, -HALF, LANE - 0.35]);
  addObstacle([-HALF, HALF, LANE + 0.35, HALF]);
  addObstacle([RIGHT - 0.1, HALF, -HALF, HALF]);

  buildStreet(mall);
  buildBuilding(mall);
  buildParking(mall);
  buildStand(mall);
  buildElevator(mall);
  placeShops(mall);
  buildParents(mall);

  // out of the car, in the parking lot
  arrivalFrom('hall', new THREE.Vector3(PARK_R - 3.4, 0, LANE), 0);
  return mall;
}
