// Stations are the things she can use (closet, dressing table, ...). Each object file calls
// registerStation() once; this file handles the shared flow: walk over, do the object's little
// animation, frame the camera, open its panel, and go back when "All done!" is tapped.
import * as THREE from 'three';
import { camera, controls, screen, panelSize, flyCamera, homePosition, HOME_TARGET } from './engine.js';
import { tween, wait } from './tween.js';
import { onTick } from './loop.js';
import { burst } from './sparkles.js';
import { game } from './state.js';
import { girl, walkTo, turnTo, twirl } from '../girl/girl.js';
import { openPanel, closePanel, onDone } from '../ui/panel.js';

/**
 * def = {
 *   id: 'closet',
 *   spot: Vector3 where she stands, face: which way she faces when she arrives (radians),
 *   panel: id of the panel to open (see ui/panel.js),
 *   frameH, targetY: how much of her the camera frames, and how high it looks,
 *   targets: [Object3D...] tapping any of these opens the station (the object itself, its glow),
 *   badge, glow: the floating bubble and the floor glow (from objects/props.js),
 *   badgeY: resting height of the bubble, phase: offset so bubbles don't bob in sync,
 *   pulseMat: optional material that gently glows pink while inviting,
 *   arrive(): async, plays when she gets there (open doors...), leave(): when she's done.
 * }
 */
export const stations = {};
export function registerStation(def) {
  stations[def.id] = { phase: 0, targets: [], ...def };
}

let activeStation = null;
export async function openStation(name) {
  if (game.state !== 'idle') return;
  const st = stations[name];
  activeStation = st;
  game.state = 'busy';
  controls.enabled = false;
  const camGoal = st.spot.clone().add(new THREE.Vector3(3.3, 1.75, 2.6));
  const camTarget = st.spot.clone().add(new THREE.Vector3(-0.35, 0.85, 0));
  flyCamera(camGoal, camTarget, 1.6, false);
  await walkTo(st.spot);
  await turnTo(st.face);
  if (st.arrive) await st.arrive();
  await wait(0.25);
  // turn to face the camera and show the panel
  const faceCam = Math.atan2(camera.position.x - girl.position.x, camera.position.z - girl.position.z);
  turnTo(faceCam, 0.45);
  const { W, H } = screen;
  const ps = panelSize();
  const freeH = (H - ps.y) / H;
  const freeW = ((W - ps.x) / W) * camera.aspect;
  const halfTan = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
  const dist = Math.max(st.frameH / (2 * halfTan * freeH), 1.25 / (2 * halfTan * freeW));
  const lookTarget = st.spot.clone().add(new THREE.Vector3(-0.1, st.targetY, 0));
  const lookPos = lookTarget.clone().addScaledVector(new THREE.Vector3(2.2, 0.75, 2.1).normalize(), dist);
  openPanel(st.panel);
  await flyCamera(lookPos, lookTarget, 0.9, true);
  const faceCam2 = Math.atan2(camera.position.x - girl.position.x, camera.position.z - girl.position.z);
  await turnTo(faceCam2, 0.2);
  game.state = 'panel';
}
export async function closeStation() {
  if (game.state !== 'panel') return;
  game.state = 'busy';
  closePanel();
  const homePos = homePosition();
  flyCamera(homePos, HOME_TARGET.clone(), 1.4, false);
  if (activeStation && activeStation.leave) activeStation.leave();
  await twirl();
  burst(girl.position.clone().add(new THREE.Vector3(0, 0.3, 0)), 36);
  const faceHome = Math.atan2(homePos.x - girl.position.x, homePos.z - girl.position.z);
  await turnTo(faceHome, 0.4);
  controls.enabled = true;
  activeStation = null;
  game.state = 'idle';
}
onDone(closeStation);

/** Which station a tap hit, if any. Bubbles win even when something is in front of them. */
export function stationForTap(raycaster, worldHits) {
  const list = Object.values(stations);
  const badgeHit = raycaster.intersectObjects(list.map((s) => s.badge).filter(Boolean), false)[0];
  if (badgeHit) return list.find((s) => s.badge === badgeHit.object);
  if (!worldHits.length) return null;
  const isIn = (o, things) => { for (; o; o = o.parent) if (things.includes(o)) return true; return false; };
  return list.find((s) => isIn(worldHits[0].object, [...s.targets, s.badge, s.glow].filter(Boolean))) || null;
}

// bubbles bob, glows pulse and the object itself glows a little while she's free to go there
const PULSE = new THREE.Color('#ff7ab8');
onTick((dt, elapsed) => {
  const inviting = game.state === 'idle';
  for (const st of Object.values(stations)) {
    const wave = Math.sin(elapsed * 2.4 + st.phase);
    if (st.badge) {
      st.badge.visible = inviting;
      st.badge.position.y = st.badgeY + wave * 0.08;
    }
    if (st.glow) {
      st.glow.visible = inviting;
      st.glow.material.opacity = 0.55 + wave * 0.35;
    }
    if (st.pulseMat) {
      st.pulseMat.emissive.copy(PULSE);
      st.pulseMat.emissiveIntensity = inviting ? 0.12 + wave * 0.1 : 0;
    }
  }
});
