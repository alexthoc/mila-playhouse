// Eating and drinking: she lifts a snack to her mouth, takes three bites (or sips), and the green smiley
// floats up. Used by the fridge and the shops in the mall. Works from an open panel: it closes the panel
// and frames her; the caller ends with closeStation().
import * as THREE from 'three';
import { camera, controls, flyCamera } from '../core/engine.js';
import { tween, wait } from '../core/tween.js';
import { onTick } from '../core/loop.js';
import { burst } from '../core/sparkles.js';
import { girl, arms, head, hop } from '../girl/girl.js';
import { closePanel } from '../ui/panel.js';
import { floatSmiley } from './props.js';
import { sfx, tone, noise } from '../core/sound.js';

// her right arm lifts the food to her mouth (laid over the idle pose each frame)
const eatArm = arms[0];
let eatAmt = 0; // 0 arm down .. 1 food at her mouth
const ARM_UP_X = -2.1, ARM_UP_Z = -eatArm.side * 0.45;
const AT_MOUTH = new THREE.Vector3(-0.045, 0.85, 0.235); // her hand, with the snack just in front of her mouth
onTick(() => {
  if (eatAmt <= 0) return;
  eatArm.reach.amount = eatAmt;
  eatArm.reach.at.copy(AT_MOUTH);
  const p = eatArm.pivot.rotation;
  p.x += (ARM_UP_X - p.x) * eatAmt;
  p.z += (ARM_UP_Z - p.z) * eatAmt;
});

// one bite: a soft thump and a few crispy crackles
function crunch(ctx, out, t) {
  noise(ctx, out, t, { gain: 0.2, decay: 0.08, filter: { type: 'lowpass', freq: 500 } });
  for (let i = 0; i < 6; i++) {
    noise(ctx, out, t + i * 0.035 + Math.random() * 0.02, {
      gain: 0.32 - i * 0.03, decay: 0.025 + Math.random() * 0.03,
      filter: { type: 'bandpass', freq: 1800 + Math.random() * 2500, q: 1.5 },
    });
  }
}
// one sip: a little slurp and a gulp
function slurp(ctx, out, t) {
  noise(ctx, out, t, { gain: 0.12, attack: 0.05, decay: 0.2, filter: { type: 'bandpass', freq: 1200, q: 3 }, to: 2600 });
  tone(ctx, out, t + 0.26, { freq: 240, to: 130, gain: 0.16, decay: 0.09 });
}

/** The camera frames her from the way it already looks, with room above her head for the smiley. */
export function frameHer() {
  const look = girl.position.clone().add(new THREE.Vector3(0, 1.3, 0));
  const away = camera.position.clone().sub(controls.target);
  const dist = Math.max(3.2, away.length() * 1.3);
  return flyCamera(look.clone().addScaledVector(away.normalize(), dist), look, 0.6, false);
}

/** bite: a little 3D snack for her hand. drink: true for something she sips. seated: she stays in her seat, and the caller has framed her. */
export async function enjoy(bite, { drink = false, seated = false } = {}) {
  closePanel();
  if (!seated) frameHer();
  bite.position.set(0, -0.42, 0.02);
  bite.rotation.x = -ARM_UP_X; // upright once the arm is up
  bite.scale.setScalar(0.01);
  eatArm.pivot.add(bite);
  tween(0.25, (k) => bite.scale.setScalar(0.01 + k * 0.99));
  await tween(0.5, (k) => { eatAmt = k; });
  const mouth = () => girl.localToWorld(new THREE.Vector3(0, 0.95, 0.3));
  for (let i = 0; i < 3; i++) {
    sfx(drink ? slurp : crunch, { delay: 0.12 });
    await tween(0.3, (k) => { head.rotation.x = Math.sin(k * Math.PI) * (drink ? -0.16 : 0.18); });
    if (!drink) bite.scale.setScalar(1 - (i + 1) / 3.4);
    burst(mouth(), 6);
    await wait(0.2);
  }
  await tween(0.4, (k) => {
    eatAmt = 1 - k;
    if (drink) bite.scale.setScalar(Math.max(0.01, 1 - k)); // all gone
  });
  eatArm.pivot.remove(bite);
  eatAmt = eatArm.reach.amount = 0;
  head.rotation.x = 0;
  if (!seated) hop();
  await floatSmiley();
}
