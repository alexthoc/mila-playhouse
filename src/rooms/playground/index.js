// The school playground, between the street and the classroom, seen flat from the side like the mall (and painted with the
// mall's paper.js). The car brings her here from the front door (objects/front-door.js), the school door leads to the
// classroom (rooms/school/), and the steel gate takes her back to the car and home.
//   layout.js  where everything is    view.js  camera and taps    backdrop.js, kids.js  the painted part
import * as THREE from 'three';
import { world } from '../../core/engine.js';
import { setRoomBounds, addObstacle } from '../../nav/nav.js';
import { placeDoor } from '../../objects/door.js';
import { placeBench } from '../../objects/bench.js';
import { placeSchoolGate } from '../../objects/school-gate.js';
import { placeSeesaw } from '../../objects/seesaw.js';
import { placeSlide } from '../../objects/slide.js';
import { HALF, LANE, THINGS, GATE_X, FENCE, BENCH_X, SLIDE_X, SEESAW_X, SCHOOL } from './layout.js';
import { buildBackdrop, GATE_W } from './backdrop.js';

export { playgroundView } from './view.js';

export function buildPlayground() {
  const yard = new THREE.Group();
  world.add(yard);
  // she walks along the front, and up the path to the gate
  setRoomBounds(HALF);
  addObstacle([-HALF, HALF, LANE + 0.45, HALF]);
  addObstacle([-HALF, GATE_X - 0.65, -HALF, -0.6]);
  addObstacle([GATE_X + 0.65, HALF, -HALF, -0.6]);
  addObstacle([-HALF, HALF, -HALF, FENCE + 0.4]);
  buildBackdrop(yard);

  // things she can use (one line each)
  placeSchoolGate(yard, GATE_X, FENCE, GATE_W);
  placeBench(yard, BENCH_X, THINGS);
  placeSlide(yard, SLIDE_X, THINGS);
  placeSeesaw(yard, SEESAW_X, THINGS);
  placeDoor(yard, SCHOOL.door, SCHOOL.front, 0, 'school', '#8a5a3b', '', { plain: true });
  return yard;
}
