// Mom and Dad's day: every five minutes the game decides again who's home (both, just Mom, just Dad
// or neither). They come in and go out through the front door in the hall (objects/front-door.js)
// and walk between rooms through the doors, like the dogs. While home they hang out calmly in their
// own rooms: standing for a good while, strolling a few steps now and then, and stepping out of
// Mila's way when she walks up. No interaction yet: tapping them does nothing (taps go straight through).
//
// Rooms let them in with placeFamily(room, id) (one line in the room's index.js, id as in
// registerRoom). Like the dogs, they only walk around in the room that's on screen; anywhere else
// they move straight to where they're going and are found settled there when Mila comes in.
// When Mila goes to the mall one of them comes along (mall/parent.js) and isn't home until she's back.
import * as THREE from 'three';
import { onTick } from '../core/loop.js';
import { angleLerp } from '../core/tween.js';
import { stations } from '../core/stations.js';
import { burst } from '../core/sparkles.js';
import { findPath, cellOf, cellCenter, isFree, NAV } from '../nav/nav.js';
import { girl, isWalking } from '../girl/girl.js';
import { frontDoorWay } from '../objects/front-door.js';
import { buildPerson } from './person.js';

const DECIDE_EVERY = 5 * 60;   // seconds between deciding who's home
const REST = [45, 120];        // seconds standing in one spot
const ROOM_SWAP = [2 * 60, 4 * 60]; // seconds before maybe moving to their other room
const WALK_SPEED = 0.8;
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
export function placeFamily(room, id, looks) {
  rooms.set(id, room);
  if (!people.length) {
    looks.forEach(makePerson);
    decide();
    people.forEach((p) => { if (p.wantHome) { p.where = pick(p.rooms); attach(p); p.needsSpot = true; } });
  }
  // a rebuilt room (or one that wasn't built yet): pick up whoever is in it
  people.filter((p) => p.where === id && p.root.parent !== room).forEach((p) => { room.add(p.root); p.needsSpot = true; });
}

function makePerson(look) {
  const { root, update } = buildPerson(look);
  root.traverse((o) => { if (o.isMesh) o.raycast = () => {}; }); // taps go through them
  root.visible = false;
  const p = {
    id: look.id, rooms: look.rooms, root, update,
    where: OUT, wantHome: false, clock: 0, swapAt: rand(...ROOM_SWAP),
    path: null, done: null, rest: null, faceTo: null, spot: null, needsSpot: false, makeWay: false,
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
// where to stand
// ---------------------------------------------------------------------------
function okSpot(p, v) {
  if (!freeAt(v)) return false;
  if (v.x + v.z > 1.6) return false; // not between the camera and the room (grown-ups are tall)
  if (Math.hypot(v.x - girl.position.x, v.z - girl.position.z) < 1.1) return false;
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
  if (w) {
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

    // standing: count down, or step aside when Mila walks right up
    if (p.rest) {
      p.rest.t -= dt;
      const inTheWay = onNow && !walking && p.root.visible && p.where !== OUT && isWalking()
        && worldPos(p).distanceTo(girlFloor) < 0.75;
      if (inTheWay) p.makeWay = true;
      if (p.rest.t <= 0 || inTheWay) { const r = p.rest; p.rest = null; r.resolve(); }
    }

    if (onNow && p.root.visible) p.update(realDt, elapsed, walking);
  }
});

// hooks for automated tests
window.__milasFamily = {
  get people() {
    return people.map((p) => ({
      id: p.id, room: p.where, wantHome: p.wantHome, walking: !!p.path, visible: p.root.visible,
      pos: [+p.root.position.x.toFixed(2), +p.root.position.z.toFixed(2)],
    }));
  },
  get choice() { return lastChoice; },
  get speed() { return clock.speed; },
  set speed(v) { clock.speed = v; },
  /** Decide who's home now: 'both' | 'mom' | 'dad' | 'none' (random if left out). */
  decide(choice) { decideIn = DECIDE_EVERY; decide(choice); people.forEach((p) => { if (p.rest) p.rest.t = Math.min(p.rest.t, 0.5); }); },
  /** Send everyone who's home over to another room soon. */
  swapRooms() { people.forEach((p) => { p.swapAt = p.clock; if (p.rest) p.rest.t = 0; }); },
};
