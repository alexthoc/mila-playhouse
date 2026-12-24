// How the playground is seen and walked: flat from the side like the mall (mall/view.js), without floors to
// go up to. The camera slides along with her and a tap anywhere walks her left or right to there.
import * as THREE from 'three';
import { camera, controls, aimSun, roomView } from '../../core/engine.js';
import { onTick } from '../../core/loop.js';
import { angleLerp } from '../../core/tween.js';
import { game } from '../../core/state.js';
import { leaveStay, stayingStation } from '../../core/stations.js';
import { girl, walkTo, isWalking, isActing } from '../../girl/girl.js';
import { HALF, LANE, RIGHT } from './layout.js';

const SEE_H = 5.3;   // how much the camera sees, in units high...
const SEE_W = 5.2;   // ...and at least this much wide (iPad held upright)
const at = new THREE.Vector3(); // where the camera looks now
const goal = new THREE.Vector3();

function seen() {
  const h = Math.max(SEE_H, SEE_W / camera.aspect);
  return { h, w: h * camera.aspect };
}
function findGoal() {
  const { h, w } = seen();
  const lo = -HALF + w / 2, hi = RIGHT - w / 2;
  return goal.set(lo < hi ? THREE.MathUtils.clamp(girl.position.x, lo, hi) : (lo + hi) / 2, h / 2 - 0.95, 0);
}
function cameraFor(target) {
  const dist = seen().h / 2 / Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
  return new THREE.Vector3(target.x, target.y + 1.1, dist);
}

const laneFront = new THREE.Plane(new THREE.Vector3(0, 0, 1), -LANE);
export const playgroundView = {
  held: false,
  panelDir: new THREE.Vector3(0, 0.07, 1),
  home() { findGoal(); return { pos: cameraFor(goal), target: goal.clone() }; },
  enter() { this.held = false; at.copy(findGoal()); },
  travel: (spot) => walkTo(spot),
  async tap(raycaster, showMarker) {
    const p = raycaster.ray.intersectPlane(laneFront, new THREE.Vector3());
    if (!p) return;
    const dest = new THREE.Vector3(THREE.MathUtils.clamp(p.x, -HALF + 0.6, RIGHT - 0.5), 0, LANE);
    showMarker(dest);
    await leaveStay(); // off the seesaw or the bench first
    if (game.state === 'idle') walkTo(dest);
  },
};

onTick((dt) => {
  if (roomView() !== playgroundView) return;
  aimSun(girl.position.x, 0, true);
  // standing around, she looks out at us
  if (game.state === 'idle' && !isWalking() && !isActing() && !stayingStation()) girl.rotation.y = angleLerp(girl.rotation.y, 0, Math.min(1, dt * 6));
  if (playgroundView.held) { at.copy(controls.target); return; }
  at.lerp(findGoal(), 1 - Math.exp(-dt * 4));
  controls.target.copy(at);
  camera.position.copy(cameraFor(at));
});
