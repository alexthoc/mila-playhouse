// Stations are the things she can use (closet, dressing table, ...). Each object file calls
// registerStation() once; this file handles the shared flow: walk over, do the object's little
// animation, frame the camera, open its panel, and go back when "All done!" is tapped.
// A station without a panel just plays arrive() (a door, say). With `stay: true` she stays there
// (sitting on the couch...) until the next tap anywhere, which plays leave() first.
// Stations belong to the room that was being built when they registered; only that room's show.
import * as THREE from 'three';
import { camera, controls, screen, panelSize, flyCamera, flyHome, freeCamera, homePosition, roomView } from './engine.js';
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
 *   arrive(): async, plays when she gets there (open doors...), leave(): async, when she's done.
 *   No panel: stay: true keeps her there until the next tap; view: { pos, target } (or a function
 *   returning one, worked out when she gets there) is an optional camera while she stays.
 * }
 */
export const stations = {};
let roomNow = null;
/** core/rooms.js says which room is showing (and being built). */
export function setStationRoom(id) { roomNow = id; }
const here = () => Object.values(stations).filter((s) => s.room === roomNow);
export function registerStation(def) {
  stations[def.id] = { phase: 0, targets: [], room: roomNow, ...def };
}

// walk to a spot; a room with its own view may know a better way (the mall's elevator)
const goTo = (spot) => (roomView() ? roomView().travel(spot) : walkTo(spot));

let activeStation = null;
let stayingAt = null;
/** The station she's staying at (sitting on the couch...), if any. */
export const stayingStation = () => stayingAt;
async function getUp() {
  const st = stayingAt;
  if (!st) return;
  stayingAt = null;
  flyHome(1.2);
  if (st.leave) await st.leave();
  freeCamera();
}
/** If she's staying somewhere (sitting...), she gets up. Taps call this before she walks off. */
export async function leaveStay() {
  if (!stayingAt || game.state !== 'idle') return;
  game.state = 'busy';
  await getUp();
  game.state = 'idle';
}

export async function openStation(name) {
  if (game.state !== 'idle') return;
  const st = stations[name];
  if (!st || st === stayingAt) return;
  game.state = 'busy';
  await getUp();
  if (!st.panel) {
    controls.enabled = false;
    await goTo(st.spot);
    await turnTo(st.face);
    if (st.stay) {
      stayingAt = st;
      const v = typeof st.view === 'function' ? st.view() : st.view;
      if (v) flyCamera(v.pos.clone(), v.target.clone(), 1.4, false);
    }
    if (st.arrive) await st.arrive();
    if (!st.stay) freeCamera();
    game.state = 'idle';
    return;
  }
  activeStation = st;
  controls.enabled = false;
  const own = roomView();
  const camGoal = st.spot.clone().add(new THREE.Vector3(3.3, 1.75, 2.6));
  const camTarget = st.spot.clone().add(new THREE.Vector3(-0.35, 0.85, 0));
  if (!own) flyCamera(camGoal, camTarget, 1.6, false);
  await goTo(st.spot);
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
  const lookPos = lookTarget.clone().addScaledVector((own ? own.panelDir.clone() : new THREE.Vector3(2.2, 0.75, 2.1)).normalize(), dist);
  if (own) own.held = true;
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
  flyHome(1.4);
  if (activeStation && activeStation.leave) activeStation.leave();
  await twirl();
  burst(girl.position.clone().add(new THREE.Vector3(0, 0.3, 0)), 36);
  const faceHome = Math.atan2(homePos.x - girl.position.x, homePos.z - girl.position.z);
  await turnTo(faceHome, 0.4);
  freeCamera();
  activeStation = null;
  game.state = 'idle';
}
onDone(closeStation);

/** Which station a tap hit, if any. Bubbles win even when something is in front of them. */
export function stationForTap(raycaster, worldHits) {
  const list = here();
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
  for (const st of here()) {
    const wave = Math.sin(elapsed * 2.4 + st.phase);
    const show = inviting && st !== stayingAt;
    if (st.badge) {
      st.badge.visible = show;
      st.badge.position.y = st.badgeY + wave * 0.08;
    }
    if (st.glow) {
      st.glow.visible = show;
      st.glow.material.opacity = 0.55 + wave * 0.35;
    }
    if (st.pulseMat) {
      st.pulseMat.emissive.copy(PULSE);
      st.pulseMat.emissiveIntensity = show ? 0.12 + wave * 0.1 : 0;
    }
  }
});
