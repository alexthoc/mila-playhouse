// Mom or Dad at the mall: she never goes alone. One of them comes along on every trip (whoever is home, see
// family/family.js), walks a step behind her on both floors, rides the elevator with her and drives home with her.
// They look the same as at home. Taps go straight through them, and when she stands still they pick a place next
// to her that doesn't hide a shopkeeper, the elevator doors or the car.
import * as THREE from 'three';
import { onTick } from '../core/loop.js';
import { tween, angleLerp } from '../core/tween.js';
import { currentRoom } from '../core/rooms.js';
import { stations } from '../core/stations.js';
import { game } from '../core/state.js';
import { girl, isWalking } from '../girl/girl.js';
import { FAMILY, buildParent } from '../family/index.js';
import { itsTime } from '../family/every-minute.js';
import { takeParent, parentBack } from '../family/family.js';
import { HALF, LANE, LIFT, RIGHT, UP, isUpstairs } from './layout.js';

const Z = LANE - 0.2;           // they walk a little behind her line, so she's always in front
const GAP = 0.85;               // how far behind her they walk
const NEAR = 0.75, FAR = 0.9;   // how close to her they stand
const CLEAR = 0.9;              // how far they stay from the things she can tap
const MAX_SPEED = 1.9;

const parents = {}; // id -> their model (family/chibi.js) and what they do every minute
let now = null;     // the one who came along this time
let led = null;     // { x, resolve } while the elevator or the car says where to go; `true` while it moves them itself
let moving = false;
let lastX = 0;      // where she was last frame

export function buildParents(mall) {
  FAMILY.forEach((look) => {
    const person = buildParent(look);
    person.root.traverse((o) => { if (o.isMesh) o.raycast = () => {}; });
    person.root.visible = false;
    mall.add(person.root);
    parents[look.id] = { doll: person, does: look.does };
  });
}

/** She just got out of the car: someone gets out with her. */
export function parentArrives() {
  const id = takeParent(FAMILY.map((look) => look.id));
  Object.entries(parents).forEach(([key, p]) => { p.doll.root.visible = key === id; p.doll.stopActing(); });
  const { doll, does } = parents[id];
  now = { id, doll, does, root: doll.root, update: doll.update };
  now.root.position.set(girl.position.x - GAP, girl.position.y, Z);
  now.root.rotation.y = 0;
  led = null;
  moving = false;
  lastX = girl.position.x;
}

// ---------------------------------------------------------------------------
// where to walk and stand
// ---------------------------------------------------------------------------
const v = new THREE.Vector3();
/** The x of everything she can tap on this floor (their bubbles hang over them, about 2.3 above the floor). */
function tappable() {
  const up = isUpstairs(girl.position.y);
  return Object.values(stations).filter((s) => s.room === 'mall' && s.badge)
    .map((s) => s.badge.getWorldPosition(v).clone()).filter((p) => (p.y > UP) === up).map((p) => p.x);
}
/** The place beside her that is the fewest steps away and hides nothing. */
function besideHer() {
  const things = tappable();
  const lo = isUpstairs(girl.position.y) ? LIFT.x0 + 0.35 : -HALF + 0.4, hi = RIGHT - 0.35;
  const x = now.root.position.x, gx = girl.position.x;
  let best = x, bestCost = Infinity;
  const consider = (c) => {
    const d = Math.abs(c - gx);
    if (d < NEAR || c < lo || c > hi || things.some((t) => Math.abs(c - t) < CLEAR)) return;
    const cost = Math.abs(c - x) + Math.max(0, d - FAR) * 3;
    if (cost < bestCost) { best = c; bestCost = cost; }
  };
  consider(x);
  for (let d = NEAR; d < 3; d += 0.05) { consider(gx - d); consider(gx + d); }
  return best;
}
function goalX(dir) {
  if (led) return led.x;
  if (!isWalking()) return besideHer();
  const x = now.root.position.x;
  const behind = (girl.position.x - x) * dir;
  // she's coming towards them: let her pass first
  return behind > GAP ? girl.position.x - dir * GAP : x;
}

onTick((dt, elapsed) => {
  if (!now) return;
  if (currentRoom() !== 'mall') { now = null; parentBack(); return; } // home again, together
  const dir = Math.sign(girl.position.x - lastX);
  lastX = girl.position.x;
  const { root, update, doll } = now;
  if (led !== true) {
    const to = goalX(dir) - root.position.x, far = Math.abs(to);
    moving = far > (moving || led ? 0.02 : 0.12);
    if (moving) root.position.x += Math.sign(to) * Math.min(far, THREE.MathUtils.clamp(far * 3.5, 0.6, MAX_SPEED) * dt);
    // further back while they pass each other
    const close = girl.visible ? Math.max(0, 1 - Math.abs(girl.position.x - root.position.x) / NEAR) : 0;
    root.position.z += (Z - Math.min(0.25, close * 0.6) - root.position.z) * Math.min(1, dt * 8);
    // walking they look ahead, standing they look out at us, a bit towards her
    const face = moving ? Math.sign(to) * Math.PI / 2 : doll.acting ? 0 : Math.sign(girl.position.x - root.position.x) * 0.35;
    root.rotation.y = angleLerp(root.rotation.y, face, Math.min(1, dt * 7));
    if (led && !moving) { const { resolve } = led; led = true; resolve(); }
  }
  if (now.does && itsTime(now.id, dt, !led && !moving && root.visible && !isWalking() && game.state === 'idle')) doll.act(now.does);
  update(dt, elapsed, moving);
});

// ---------------------------------------------------------------------------
// for the elevator and the car
// ---------------------------------------------------------------------------
/** Which side of x they are on: -1 left, 1 right. */
export const parentSide = (x) => (now && now.root.position.x > x ? 1 : -1);
/** Walk to x and wait there; from then on the caller moves them, until parentFree(). */
export function parentTo(x) {
  if (!now) return Promise.resolve();
  return new Promise((resolve) => { led = { x, resolve }; });
}
/** A few steps to (x, z), facing `face`. */
export async function parentStep(x, z, face, seconds = 0.6) {
  if (!now) return;
  const { root } = now, x0 = root.position.x, z0 = root.position.z, r0 = root.rotation.y;
  moving = true;
  await tween(seconds, (k) => {
    root.position.x = x0 + (x - x0) * k;
    root.position.z = z0 + (z - z0) * k;
    root.rotation.y = angleLerp(r0, face, Math.min(1, k * 2));
  });
  moving = false;
}
export function parentHeight(y) { if (now) now.root.position.y = y; }
export function parentHide() { if (now) now.root.visible = false; }
export function parentFree() { led = null; }

// hook for automated tests
window.__milasMallParent = {
  get id() { return now && now.id; },
  get visible() { return !!now && now.root.visible; },
  get walking() { return moving; },
  get acting() { return !!now && now.doll.acting; },
  get pos() { return now && now.root.position.toArray().map((n) => +n.toFixed(2)); },
};
