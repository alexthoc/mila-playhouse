// Mom and Dad's day: every five minutes the game decides again who's home (both, just Mom, just Dad
// or neither). They come in and go out through the front door in the hall (objects/front-door.js)
// and walk between rooms through the doors, like the dogs. While home they hang out calmly in their
// own rooms: standing for a good while, strolling a few steps now and then, and stepping out of
// Mila's way when she walks up, or when they hide her from the camera (see "keeping out of the camera's way"). No interaction yet: tapping them does nothing (taps go straight through).
//
// Rooms let them in with placeFamily(room, id) (one line in the room's index.js, id as in
// registerRoom). Like the dogs, they only walk around in the room that's on screen; anywhere else
// they move straight to where they're going and are found settled there when Mila comes in.
// When Mila goes to the mall one of them comes along (mall/parent.js) and isn't home until she's back.
import * as THREE from 'three';
import { camera, controls, homePosition, homeTarget } from '../core/engine.js';
import { onTick } from '../core/loop.js';
import { angleLerp } from '../core/tween.js';
import { currentRoom } from '../core/rooms.js';
import { game } from '../core/state.js';
import { stations } from '../core/stations.js';
import { burst } from '../core/sparkles.js';
import { findPath, cellOf, cellCenter, isFree, NAV } from '../nav/nav.js';
import { girl, isWalking } from '../girl/girl.js';
import { itsTime } from './every-minute.js';
import { frontDoorWay } from '../objects/front-door.js';

const DECIDE_EVERY = 5 * 60;   // seconds between deciding who's home
const REST = [45, 120];        // seconds standing in one spot
const ROOM_SWAP = [2 * 60, 4 * 60]; // seconds before maybe moving to their other room
const WALK_SPEED = 0.8;
const FADE = 0.25;             // seconds to fade out of a close-up
const OUT = 'out';
const HUB = 'hall';            // every room's door leads to the hall, and so does the front door
const rand = (a, b) => a + Math.random() * (b - a);
const pick = (list) => list[Math.floor(Math.random() * list.length)];

const rooms = new Map(); // id -> room group
const people = [];
const clock = { speed: 1 }; // tests can speed time up
let decideIn = DECIDE_EVERY;
let lastChoice = null;
let outWithMila = null; // who is at the mall with her

function onScreen(group) {
  let o = group;
  for (; o; o = o.parent) {
    if (!o.visible) return false;
    if (o.isScene) return true;
  }
  return false;
}
const roomOf = (p) => rooms.get(p.where);
const shown = (p) => p.where !== OUT && !!roomOf(p) && onScreen(roomOf(p));
const worldPos = (p) => roomOf(p).localToWorld(p.root.position.clone());
const toLocal = (p, v) => roomOf(p).worldToLocal(v.clone());
const freeAt = (v) => isFree(...cellOf(v)) && Math.abs(v.x) < NAV.half && Math.abs(v.z) < NAV.half;

/** Let Mom and Dad into a room. The first call creates them (whoever's home starts in one of their rooms). */
export function placeFamily(room, id, looks, build) {
  rooms.set(id, room);
  if (!people.length) {
    looks.forEach((look) => makePerson(look, build(look)));
    decide();
    people.forEach((p) => { if (p.wantHome) { p.where = pick(p.rooms); attach(p); p.needsSpot = true; } });
  }
  // a rebuilt room (or one that wasn't built yet): pick up whoever is in it
  people.filter((p) => p.where === id && p.root.parent !== room).forEach((p) => { room.add(p.root); p.needsSpot = true; });
}

function makePerson(look, doll) {
  const { root, update } = doll;
  root.traverse((o) => { if (o.isMesh) o.raycast = () => {}; }); // taps go through them
  root.visible = false;
  const body = new THREE.Group(); // everything you see of them, to fade it without touching root
  body.add(...root.children);
  root.add(body);
  const p = {
    id: look.id, rooms: look.rooms, does: look.does, doll, root, update,
    where: OUT, wantHome: false, clock: 0, swapAt: rand(...ROOM_SWAP),
    path: null, done: null, rest: null, faceTo: null, spot: null, needsSpot: false, makeWay: false,
    body, mats: ownMaterials(body), seen: 1, hidingFor: 0,
  };
  people.push(p);
  live(p);
}
function attach(p) {
  const g = roomOf(p);
  if (g) g.add(p.root);
  else p.root.removeFromParent();
}

/** Every five minutes: both, just Mom, just Dad, or neither. */
function decide(choice = pick(['both', 'mom', 'dad', 'none'])) {
  lastChoice = choice;
  people.forEach((p) => {
    const want = p.id !== outWithMila && (choice === 'both' || choice === p.id);
    if (want !== p.wantHome && p.rest) p.rest.t = Math.min(p.rest.t, rand(2, 20)); // set off soon, not both at once
    p.wantHome = want;
  });
}

/** Mila goes to the mall: who comes along? Someone who's home if there is anyone. Returns their id (one of ids). */
export function takeParent(ids) {
  const home = people.filter((p) => p.wantHome).map((p) => p.id);
  outWithMila = pick(home.length ? home : ids);
  const p = people.find((o) => o.id === outWithMila);
  if (p) { p.wantHome = false; if (p.rest) p.rest.t = 0; }
  return outWithMila;
}
/** Back from the mall: they came in with her and are in the hall. */
export function parentBack() {
  const p = people.find((o) => o.id === outWithMila);
  outWithMila = null;
  if (!p) return;
  decideIn = DECIDE_EVERY; // home for a while first
  p.wantHome = true;
  if (p.where === OUT) { p.where = HUB; attach(p); p.needsSpot = true; }
}

// ---------------------------------------------------------------------------
// small actions, each a promise
// ---------------------------------------------------------------------------
function rest(p, s) {
  if (p.rest) p.rest.resolve();
  return new Promise((resolve) => { p.rest = { t: s, resolve }; });
}
function follow(p, points) {
  if (p.done) p.done(false);
  return new Promise((resolve) => {
    if (!points.length) { resolve(true); return; }
    p.path = points.map((v) => toLocal(p, v));
    p.done = resolve;
  });
}
const walkTo = (p, to) => follow(p, findPath(worldPos(p), to));

// ---------------------------------------------------------------------------
// keeping out of the camera's way
// ---------------------------------------------------------------------------
const TALL = 2, WIDE = 0.45;   // about the size of a grown-up (half as wide)
const HER = 0.4;               // and half of Mila, pigtails and all
const PANEL_SIDE = new THREE.Vector3(2.2, 0, 2.1).normalize(); // where the camera goes when a panel opens (core/stations.js)
/** Is the camera close to her (a panel, eating, washing up...) instead of showing the whole room? */
const closeUp = () => camera.position.distanceTo(controls.target) < homePosition().distanceTo(homeTarget()) * 0.75;
/** Would someone standing at v cover her, seen from `eye`? */
function hidesHer(v, eye) {
  const dx = girl.position.x - eye.x, dz = girl.position.z - eye.z;
  const far = Math.hypot(dx, dz);
  const along = ((v.x - eye.x) * dx + (v.z - eye.z) * dz) / far;
  if (along <= 0 || along > far - 0.2) return false; // behind the camera, or not in front of her
  const aside = Math.abs((v.x - eye.x) * dz - (v.z - eye.z) * dx) / far;
  const k = along / far;
  const sight = eye.y + (girl.position.y + 0.3 - eye.y) * k; // how high the view of her legs passes there
  return aside < WIDE + HER * k && sight < TALL;
}
const seenAt = new THREE.Vector3();
/** In a close-up: covering her, on top of her, or in the picture nearer to the camera than she is (they'd fill half of it). */
function inTheShot(v) {
  if (hidesHer(v, camera.position) || Math.hypot(v.x - girl.position.x, v.z - girl.position.z) < 0.5) return true;
  const deep = -seenAt.set(v.x, 1.3, v.z).applyMatrix4(camera.matrixWorldInverse).z;
  if (deep < -WIDE || deep > camera.position.distanceTo(girl.position) - 0.5) return false;
  if (deep < 0.6) return true;
  const half = WIDE * camera.projectionMatrix.elements[0] / deep;
  return Math.abs(seenAt.applyMatrix4(camera.projectionMatrix).x) < 1 + half;
}
/** In the picture in front of something with a panel, when that opens: about 1.2 to each side of it, narrower towards the camera. */
function inCloseUp(v) {
  return Object.values(stations).some((st) => {
    if (!st.panel || !st.spot || st.room !== currentRoom()) return false;
    const dx = v.x - st.spot.x, dz = v.z - st.spot.z;
    const along = dx * PANEL_SIDE.x + dz * PANEL_SIDE.z;
    return along > 0 && Math.abs(dx * PANEL_SIDE.z - dz * PANEL_SIDE.x) < WIDE + Math.max(HER, 1.2 * (1 - along / 4));
  });
}
/** Their own copy of each material, so one of them can fade. */
function ownMaterials(body) {
  const copies = new Map();
  body.traverse((o) => {
    if (!o.isMesh) return;
    const m = o.material;
    if (!copies.has(m)) {
      const c = m.clone();
      c.onBeforeCompile = m.onBeforeCompile; // clone() leaves out the recolouring
      c.customProgramCacheKey = m.customProgramCacheKey;
      copies.set(m, c);
    }
    o.material = copies.get(m);
  });
  return [...copies.values()].map((m) => ({ m, opacity: m.opacity, transparent: m.transparent }));
}
/** seen: 1 = there, 0 = gone. */
function fadeTo(p, seen) {
  if (seen === p.seen) return;
  p.seen = seen;
  p.body.visible = seen > 0;
  p.mats.forEach(({ m, opacity, transparent }) => {
    const see = transparent || seen < 1;
    if (m.transparent !== see) { m.transparent = see; m.needsUpdate = true; }
    m.opacity = opacity * seen;
  });
}
/** Don't come in or go out through a door while she's busy at it. */
async function doorFree(p, w) {
  while (shown(p) && game.state !== 'idle' && Math.hypot(w.spot.x - girl.position.x, w.spot.z - girl.position.z) < 1.2) await rest(p, 0.5);
}

// ---------------------------------------------------------------------------
// where to stand
// ---------------------------------------------------------------------------
function okSpot(p, v) {
  if (!freeAt(v)) return false;
  if (v.x + v.z > 1.6) return false; // not between the camera and the room (grown-ups are tall)
  if (Math.hypot(v.x - girl.position.x, v.z - girl.position.z) < 1.1) return false;
  if (hidesHer(v, homePosition()) || inCloseUp(v) || (closeUp() && inTheShot(v))) return false;
  // keep clear of the things she uses and the doors
  for (const st of Object.values(stations)) if (!st.pet && st.spot && st.room === p.where && Math.hypot(v.x - st.spot.x, v.z - st.spot.z) < 0.9) return false;
  for (const o of people) {
    if (o === p || o.where !== p.where || !o.spot) continue;
    if (Math.hypot(v.x - o.spot.x, v.z - o.spot.z) < 1.0) return false;
  }
  return true;
}
/** Somewhere a few steps away (a little stroll), or anywhere free if there's nothing close. */
function nearbySpot(p, near = 0.6, far = 1.8) {
  const here = p.root.visible ? worldPos(p) : null;
  for (let tries = 0; tries < 80; tries++) {
    const v = cellCenter(Math.floor(Math.random() * NAV.n), Math.floor(Math.random() * NAV.n));
    if (!okSpot(p, v)) continue;
    if (here && tries < 50) {
      const d = Math.hypot(v.x - here.x, v.z - here.z);
      if (d < near || d > far) continue;
    }
    return v;
  }
  return null;
}
const faceRoom = (v) => Math.atan2(0.6 - v.x, 0.6 - v.z) + rand(-0.6, 0.6); // roughly towards the open side

// ---------------------------------------------------------------------------
// doors: the way from room `from` towards `to` ({ spot in front, inside the doorway, open/shut for the front door })
// ---------------------------------------------------------------------------
function wayOut(from, to) {
  if (to === OUT || from === OUT) return from === HUB || to === HUB ? frontDoorWay() : null;
  const st = stations[`door-${from}-${to}`];
  if (!st) return null;
  const back = new THREE.Vector3(Math.sin(st.face), 0, Math.cos(st.face));
  return { spot: st.spot.clone(), inside: st.spot.clone().addScaledVector(back, 0.42) };
}
/** The rooms to go through: everything joins up at the hall. */
function route(from, to) {
  if (from === to) return [];
  return from !== HUB && to !== HUB ? [HUB, to] : [to];
}
async function goTo(p, target) {
  for (const next of route(p.where, target)) await step(p, next);
}
/** Go through one door: walk out of this room (if it's on screen) and into the next (if that's on screen). */
async function step(p, next) {
  const from = p.where;
  p.needsSpot = false;
  if (from !== OUT && shown(p) && p.root.visible) {
    const w = wayOut(from, next);
    if (w) {
      p.spot = w.spot;
      await walkTo(p, w.spot);
      await doorFree(p, w);
      if (w.open) await w.open();
      await follow(p, [w.inside]);
      if (!w.open) burst(w.inside.clone().setY(0.9), 12);
      p.root.visible = false;
      if (w.shut) w.shut();
    }
  }
  p.root.visible = false;
  p.where = next;
  p.spot = null;
  attach(p);
  if (next === OUT) return;
  const w = shown(p) && wayOut(next, from);
  if (w) await doorFree(p, w);
  if (w && shown(p)) {
    // walk in through the door she can see
    if (w.open) await w.open();
    p.root.position.copy(toLocal(p, w.inside));
    p.root.rotation.y = Math.atan2(w.spot.x - w.inside.x, w.spot.z - w.inside.z);
    p.root.visible = true;
    if (!w.open) burst(w.inside.clone().setY(0.9), 12);
    p.spot = w.spot;
    await follow(p, [w.spot]);
    if (w.shut) w.shut();
    return;
  }
  p.needsSpot = true;
}

/** Someone in a room that's just come on screen: already settled somewhere. */
function appear(p) {
  p.needsSpot = false;
  const v = nearbySpot(p) || cellCenter(...cellOf(new THREE.Vector3(-0.5, 0, -0.5)));
  p.spot = v;
  p.root.position.copy(toLocal(p, v));
  p.root.rotation.y = faceRoom(v);
  p.faceTo = null;
  p.root.visible = true;
}

// ---------------------------------------------------------------------------
// their day
// ---------------------------------------------------------------------------
async function live(p) {
  await rest(p, rand(1, 5));
  for (;;) {
    if (p.wantHome && p.where === OUT) {
      await goTo(p, pick(p.rooms));
      if (shown(p) && p.root.visible) await settle(p);
    } else if (!p.wantHome && p.where !== OUT) {
      await goTo(p, OUT);
    } else if (p.where === OUT) {
      await rest(p, 2);
    } else {
      await hangOut(p);
    }
  }
}
/** Find a spot a few steps away (out of her way), walk there and stand for a while. */
async function settle(p) {
  const v = nearbySpot(p, p.makeWay ? 0.3 : 0.6);
  p.makeWay = false;
  if (v) {
    p.spot = v;
    await walkTo(p, v);
    p.faceTo = faceRoom(v);
  }
  await rest(p, rand(...REST));
}
async function hangOut(p) {
  if (p.clock >= p.swapAt) {
    // now and then, wander over to their other room (or stay put)
    p.swapAt = p.clock + rand(...ROOM_SWAP);
    const to = pick(p.rooms);
    if (to !== p.where) {
      await goTo(p, to);
      if (shown(p) && p.root.visible) await settle(p);
      return;
    }
  }
  if (!shown(p) || p.needsSpot) { await rest(p, 3); return; }
  await settle(p);
}

// ---------------------------------------------------------------------------
// every frame
// ---------------------------------------------------------------------------
const girlFloor = new THREE.Vector3();
onTick((realDt, elapsed) => {
  if (!people.length) return;
  const dt = realDt * clock.speed;
  decideIn -= dt;
  if (decideIn <= 0) { decideIn = DECIDE_EVERY; decide(); }
  girlFloor.set(girl.position.x, 0, girl.position.z);
  for (const p of people) {
    p.clock += dt;
    const onNow = shown(p);
    if (onNow && p.needsSpot) appear(p);

    // walking
    const walking = !!p.path;
    if (p.path) {
      const wp = p.path[0];
      const pos = p.root.position;
      const dx = wp.x - pos.x, dz = wp.z - pos.z;
      const d = Math.hypot(dx, dz);
      if (d > 0.001) p.root.rotation.y = angleLerp(p.root.rotation.y, Math.atan2(dx, dz), Math.min(1, realDt * 7));
      const stepLen = WALK_SPEED * dt;
      if (d <= stepLen) {
        pos.x = wp.x; pos.z = wp.z;
        p.path.shift();
        if (!p.path.length) { const r = p.done; p.path = null; p.done = null; r(true); }
      } else {
        pos.x += (dx / d) * stepLen;
        pos.z += (dz / d) * stepLen;
      }
    } else if (p.faceTo != null) {
      p.root.rotation.y = angleLerp(p.root.rotation.y, p.faceTo, Math.min(1, realDt * 3));
      if (Math.abs(angleLerp(p.root.rotation.y, p.faceTo, 1) - p.root.rotation.y) < 0.01) p.faceTo = null;
    }

    // in the camera's way: gone from a close-up straight away; hiding her in the whole room only counts after a moment
    const here = onNow && p.root.visible;
    const near = here && closeUp();
    const inShot = near && inTheShot(worldPos(p));
    p.hidingFor = here && !near && !isWalking() && hidesHer(worldPos(p), camera.position) ? p.hidingFor + realDt : 0;
    fadeTo(p, here ? THREE.MathUtils.clamp(p.seen + (inShot ? -realDt : realDt) / FADE, 0, 1) : 1);

    // standing: count down (no strolling through a close-up), or step aside when Mila walks right up or can't be seen
    if (p.rest) {
      if ((!near || game.state === 'idle') && !p.doll.acting) p.rest.t -= dt;
      const inTheWay = here && !walking && (inShot || p.hidingFor > 1
        || (isWalking() && worldPos(p).distanceTo(girlFloor) < 0.75));
      if (inTheWay) p.makeWay = true;
      if (p.rest.t <= 0 || inTheWay) { const r = p.rest; p.rest = null; r.resolve(); }
    }

    // time for Dad's dance or Mom's wave: when they're just standing there with her, in full view, turned towards us
    if (here && p.does && itsTime(p.id, realDt, !walking && !near && !!p.rest && p.seen === 1 && game.state === 'idle')) {
      const at = worldPos(p);
      p.faceTo = Math.atan2(camera.position.x - at.x, camera.position.z - at.z);
      p.doll.act(p.does);
    }
    if (!here) p.doll.stopActing();

    if (onNow && p.root.visible) p.update(realDt, elapsed, walking);
  }
});

// hooks for automated tests
window.__milasFamily = {
  get people() {
    return people.map((p) => ({
      id: p.id, room: p.where, wantHome: p.wantHome, walking: !!p.path, acting: p.doll.acting, visible: p.root.visible, seen: p.seen,
      pos: [+p.root.position.x.toFixed(2), +p.root.position.z.toFixed(2)],
    }));
  },
  /** Stand someone at (x, z) in the room they're in. */
  stand(id, x, z) {
    const p = people.find((o) => o.id === id);
    p.spot = new THREE.Vector3(x, 0, z);
    p.root.position.copy(toLocal(p, p.spot));
  },
  get choice() { return lastChoice; },
  get speed() { return clock.speed; },
  set speed(v) { clock.speed = v; },
  /** Decide who's home now: 'both' | 'mom' | 'dad' | 'none' (random if left out). */
  decide(choice) { decideIn = DECIDE_EVERY; decide(choice); people.forEach((p) => { if (p.rest) p.rest.t = Math.min(p.rest.t, 0.5); }); },
  /** Send everyone who's home over to another room soon. */
  swapRooms() { people.forEach((p) => { p.swapAt = p.clock; if (p.rest) p.rest.t = 0; }); },
};
