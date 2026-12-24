// The main loop. Anything that animates registers with onTick(fn) instead of editing this file.
// fn(dt, elapsed) runs once per frame, in the order the callbacks were registered.
import { renderer, scene, camera, controls } from './engine.js';
import { updateTweens } from './tween.js';

const callbacks = [];
export function onTick(fn) { callbacks.push(fn); }
const late = [];
/** Like onTick, but after all of those: for what follows from everything else (her skeleton). */
export function onLateTick(fn) { late.push(fn); }

let lastT = performance.now();
let elapsed = 0;
function tick() {
  const now = performance.now(); const dt = Math.min((now - lastT) / 1000, 0.05); lastT = now;
  elapsed += dt;
  updateTweens(dt);
  for (const fn of callbacks) fn(dt, elapsed);
  for (const fn of late) fn(dt, elapsed);
  if (controls.enabled) controls.update();
  else camera.lookAt(controls.target);
  renderer.render(scene, camera);
  requestAnimationFrame(tick);
}
export function startLoop() {
  lastT = performance.now();
  tick();
}
