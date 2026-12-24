// How the mall is seen and walked: the camera looks at it flat from the side and slides along with her,
// a tap anywhere walks her left or right to there, and she takes the elevator by herself when the place
// she wants is on the other floor.
import * as THREE from 'three';
import { camera, controls, aimSun, roomView } from '../core/engine.js';
import { onTick } from '../core/loop.js';
import { angleLerp } from '../core/tween.js';
import { game } from '../core/state.js';
import { girl, walkTo, isWalking, isActing, setFloor } from '../girl/girl.js';
import { stations, openStation } from '../core/stations.js';
import { HALF, LANE, LIFT, RIGHT, UP, isUpstairs } from './layout.js';
import { parentArrives } from './parent.js';
import { ride, resetElevator, tappedElevator } from './elevator.js';

const SEE_H = 5.7;   // how much the camera sees, in units high...
const SEE_W = 5.4;   // ...and at least this much wide (iPad held upright)
const FACE_CAMERA = 0;
const at = new THREE.Vector3(); // where the camera looks now
const goal = new THREE.Vector3();

function seen() {
  const h = Math.max(SEE_H, SEE_W / camera.aspect);
  return { h, w: h * camera.aspect };
}
function findGoal() {
  const { h, w } = seen();
  const lo = -HALF + w / 2, hi = RIGHT + 0.6 - w / 2;
  goal.set(lo < hi ? THREE.MathUtils.clamp(girl.position.x, lo, hi) : (lo + hi) / 2, girl.position.y + h / 2 - 1.1, 0);
  return goal;
}
function cameraFor(target) {
  const dist = seen().h / 2 / Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
  return new THREE.Vector3(target.x, target.y + 0.7, dist);
}

/** Walk to a spot, by elevator if it's on the other floor. Resolves false if another tap changed her mind. */
async function travel(spot) {
  if (isUpstairs(spot.y) !== isUpstairs(girl.position.y)) {
    if (!(await walkTo(stations['mall-elevator'].spot))) return false;
    await ride();
  }
  return walkTo(spot);
}

const laneFront = new THREE.Plane(new THREE.Vector3(0, 0, 1), -LANE);
export const mallView = {
  held: false,
  panelDir: new THREE.Vector3(0, 0.07, 1),
  home() { findGoal(); return { pos: cameraFor(goal), target: goal.clone() }; },
  enter() {
    this.held = false;
    resetElevator();
    parentArrives();
    at.copy(findGoal());
  },
  travel,
  async tap(raycaster, showMarker) {
    // the elevator's doors, also when she's standing in front of them
    if (tappedElevator(raycaster)) { openStation('mall-elevator'); return; }
    const p = raycaster.ray.intersectPlane(laneFront, new THREE.Vector3());
    if (!p) return;
    const wasUp = isUpstairs(girl.position.y);
    // the edge of the floor she's on counts as that floor
    const up = p.y > UP + (wasUp ? -0.7 : 0.05) && (wasUp || p.x > LIFT.x0);
    const dest = new THREE.Vector3(THREE.MathUtils.clamp(p.x, up ? LIFT.x0 + 0.5 : -HALF + 0.6, RIGHT - 0.5), up ? UP : 0, LANE);
    showMarker(dest);
    if (up === wasUp) { walkTo(dest); return; }
    game.state = 'busy'; // no changing her mind halfway up
    await travel(dest);
    game.state = 'idle';
  },
};

onTick((dt) => {
  if (roomView() !== mallView) return;
  setFloor(girl.position.y);
  aimSun(girl.position.x, girl.position.y, true);
  // standing around, she looks out at us
  if (game.state === 'idle' && !isWalking() && !isActing()) girl.rotation.y = angleLerp(girl.rotation.y, FACE_CAMERA, Math.min(1, dt * 6));
  if (mallView.held) { at.copy(controls.target); return; }
  at.lerp(findGoal(), 1 - Math.exp(-dt * 4));
  controls.target.copy(at);
  camera.position.copy(cameraFor(at));
});
