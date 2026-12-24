// The dogs' day: wander to a cosy spot, sit or lie down (or nap) for a while, sometimes come and sit
// by Mila, and every three to five minutes trot off to another room.
//
// Rooms let the dogs in with placePets(room, id) (one line in the room's index.js, id as in
// registerRoom). The first call brings the dogs to life, each in its home room (index.js). They move between rooms through
// the doors (objects/door.js), into any room that lets them in, or that isn't built yet (rooms are
// built on Mila's first visit, and pick up the dogs waiting for them when they call placePets).
// If a room is rebuilt, calling placePets again with the same id moves the dogs over to the new group.
// The dogs only walk around in the room that's on screen (the walking grid belongs to that room).
// In a room that isn't showing they just rest, and when it shows again they're found settled somewhere.
import * as THREE from 'three';
import { onTick } from '../core/loop.js';
import { angleLerp } from '../core/tween.js';
import { currentRoom } from '../core/rooms.js';
import { game } from '../core/state.js';
import { stations, registerStation, openStation } from '../core/stations.js';
import { burst } from '../core/sparkles.js';
import { findPath, cellOf, cellCenter, isFree, walkableNear, NAV } from '../nav/nav.js';
import { girl, body as girlBody, arms as girlArms, head as girlHead, isWalking } from '../girl/girl.js';
import { tween, wait } from '../core/tween.js';
import { buildDog } from './dog.js';
import { floatHearts } from './hearts.js';
import { sfx, envelope, noise } from '../core/sound.js';

const ROOM_MOVE = [3 * 60, 5 * 60];    // seconds between moving to another room
const REST = [50, 150];                 // seconds settled in one spot
const WALK_SPEED = 0.85;
const rand = (a, b) => a + Math.random() * (b - a);
const pick = (list) => list[Math.floor(Math.random() * list.length)];

const rooms = new Map(); // id -> room group
const dogs = [];
const clock = { speed: 1 }; // tests can speed time up

function onScreen(group) {
  let o = group;
  for (; o; o = o.parent) {
    if (!o.visible) return false;
    if (o.isScene) return true;
  }
  return false;
}
const roomOf = (dog) => rooms.get(dog.roomId);
const worldPos = (dog) => roomOf(dog).localToWorld(dog.root.position.clone());
const toLocal = (dog, p) => roomOf(dog).worldToLocal(p.clone());
const freeAt = (p) => isFree(...cellOf(p)) && Math.abs(p.x) < NAV.half && Math.abs(p.z) < NAV.half;

/** Let the dogs into a room. The first call creates the dogs, each in its home room. */
export function placePets(room, id, looks) {
  rooms.set(id, room);
  if (!dogs.length) looks.forEach((look) => makeDog(look, look.home || id));
  // a rebuilt room: carry the dogs that live there over to the new group
  dogs.filter((d) => d.roomId === id && d.root.parent !== room).forEach((d) => { room.add(d.root); d.checkSpot = true; });
}

function makeDog(look, roomId) {
  const dog = buildDog(look);
  Object.assign(dog, {
    id: look.id, roomId, clock: 0, nextRoomAt: rand(...ROOM_MOVE),
    path: null, done: null, rest: null, needsSpot: true, checkSpot: false, spot: null,
  });
  dog.root.visible = false;
  // a home room that isn't built yet picks the dog up when it calls placePets()
  if (rooms.has(roomId)) rooms.get(roomId).add(dog.root);
  dogs.push(dog);
  makePettable(dog);
  live(dog);
}

// ---------------------------------------------------------------------------
// small actions, each a promise
// ---------------------------------------------------------------------------
/** Stay put for s seconds (cut short when Mila walks right up to a dog). */
function rest(dog, s) {
  if (dog.rest) dog.rest.resolve();
  return new Promise((resolve) => { dog.rest = { t: s, resolve }; });
}
/** Walk along world-space points, then stop. */
function follow(dog, points) {
  if (dog.done) dog.done(false);
  dog.setPose('stand');
  return new Promise((resolve) => {
    if (!points.length) { resolve(true); return; }
    dog.path = points.map((p) => toLocal(dog, p));
    dog.done = resolve;
  });
}
const walkTo = (dog, to) => follow(dog, findPath(worldPos(dog), to));

function faceTowards(dog, p) {
  const here = worldPos(dog);
  dog.faceTo = Math.atan2(p.x - here.x, p.z - here.z);
}

// ---------------------------------------------------------------------------
// choosing where to go
// ---------------------------------------------------------------------------
function okSpot(dog, p, minFromGirl = 1.0) {
  if (!freeAt(p)) return false;
  if (Math.hypot(p.x - girl.position.x, p.z - girl.position.z) < minFromGirl) return false;
  for (const st of Object.values(stations)) if (!st.pet && st.spot && st.room === dog.roomId && Math.hypot(p.x - st.spot.x, p.z - st.spot.z) < 0.8) return false;
  for (const o of dogs) {
    if (o === dog || o.roomId !== dog.roomId || !o.spot) continue;
    if (Math.hypot(p.x - o.spot.x, p.z - o.spot.z) < 0.6) return false;
  }
  return true;
}
function randomSpot(dog, far = 0.8) {
  const here = dog.needsSpot ? null : worldPos(dog);
  for (let tries = 0; tries < 60; tries++) {
    const p = cellCenter(Math.floor(Math.random() * NAV.n), Math.floor(Math.random() * NAV.n));
    if (!okSpot(dog, p)) continue;
    if (here && Math.hypot(p.x - here.x, p.z - here.z) < far) continue;
    return p;
  }
  return null;
}
function spotByMila(dog) {
  for (let tries = 0; tries < 12; tries++) {
    const a = Math.random() * Math.PI * 2;
    const p = new THREE.Vector3(girl.position.x + Math.sin(a) * 0.75, 0, girl.position.z + Math.cos(a) * 0.75);
    if (okSpot(dog, p, 0.6)) return p;
  }
  return null;
}
// Doors come from the door stations (objects/door.js): id `door-<from>-<to>`, standing in room <from>.
// door.spot is in front of the door, door.inside is right up against it.
function doorsOf(roomId) {
  return Object.values(stations)
    .filter((st) => st.room === roomId && st.id.startsWith(`door-${roomId}-`))
    .map((st) => {
      const back = new THREE.Vector3(Math.sin(st.face), 0, Math.cos(st.face));
      return { to: st.id.slice(`door-${roomId}-`.length), spot: st.spot.clone(), inside: st.spot.clone().addScaledVector(back, 0.42) };
    });
}
const roomIsBuilt = (id) => Object.values(stations).some((st) => !st.pet && st.room === id);
/** Rooms a dog can trot to from here: through a door, into a room that lets dogs in (or isn't built yet). */
function nextRooms(roomId) {
  const ids = new Set(doorsOf(roomId).map((d) => d.to));
  for (const st of Object.values(stations)) if (st.id === `door-${st.room}-${roomId}`) ids.add(st.room);
  return [...ids].filter((id) => id !== roomId && (rooms.has(id) || !roomIsBuilt(id)));
}
const doorTo = (roomId, to) => doorsOf(roomId).find((d) => d.to === to) || null;

function settle(dog, pose) {
  dog.setPose(pose || pick(['sit', 'lie', 'lie', 'sleep', 'sleep']));
}

// ---------------------------------------------------------------------------
// the dog's day
// ---------------------------------------------------------------------------
async function live(dog) {
  await rest(dog, rand(4, 10));
  for (;;) {
    if (dog.petting) {
      // Mila is coming over or petting: stay sitting, then enjoy it for a bit afterwards
      while (dog.petting) await rest(dog, 0.3);
      await rest(dog, rand(12, 25));
      continue;
    }
    if (!onScreen(roomOf(dog)) || dog.needsSpot) {
      await rest(dog, 3);
      if (dog.clock >= dog.nextRoomAt) await changeRoom(dog);
      continue;
    }
    if (dog.entering) {
      // just arrived: walk in from the edge of the room to its spot
      const { door, spot } = dog.entering;
      dog.entering = null;
      if (await follow(dog, [door, ...findPath(door, spot)])) settle(dog);
      await rest(dog, rand(...REST));
      continue;
    }
    if (dog.clock >= dog.nextRoomAt && await changeRoom(dog)) continue;

    const byMila = Math.random() < 0.2 && game.state === 'idle' && !isWalking();
    const spot = byMila ? spotByMila(dog) : randomSpot(dog);
    if (spot) {
      dog.spot = spot;
      dog.setPose('stand');
      await rest(dog, 0.7);
      if (!(await walkTo(dog, spot))) continue;
      if (byMila) faceTowards(dog, girl.position);
      else dog.faceTo = dog.root.rotation.y + rand(-1.2, 1.2);
    }
    settle(dog, byMila ? 'sit' : null);
    await rest(dog, rand(...REST));
    // sometimes just get comfier without moving
    if (!dog.interrupted && Math.random() < 0.5) {
      settle(dog, dog.pose === 'sit' ? pick(['lie', 'sleep']) : dog.pose === 'lie' ? 'sleep' : null);
      await rest(dog, rand(...REST));
    }
    dog.interrupted = false;
  }
}

/** Go to another room through a door. Returns false if there's nowhere else to go. */
async function changeRoom(dog) {
  dog.nextRoomAt = dog.clock + rand(...ROOM_MOVE);
  const options = nextRooms(dog.roomId);
  if (!options.length) return false;
  const from = dog.roomId;
  const to = pick(options);
  const door = doorTo(from, to);
  if (door && onScreen(roomOf(dog)) && !dog.needsSpot) {
    // trot over to the door and through it
    dog.spot = door.spot;
    dog.setPose('stand');
    await rest(dog, 0.5);
    if (!(await walkTo(dog, door.spot))) return false;
    if (!(await follow(dog, [door.inside]))) return false;
    burst(door.inside.clone().setY(0.35), 12);
  }
  dog.roomId = to;
  dog.cameFrom = from;
  dog.spot = null;
  dog.root.visible = false;
  // a room that isn't built yet picks the dog up when it calls placePets()
  if (roomOf(dog)) roomOf(dog).add(dog.root);
  else dog.root.removeFromParent();
  dog.needsSpot = true;
  dog.movedAt = dog.clock;
  return true;
}

/** A dog in a room that's just come on screen: find it somewhere to be. */
function appear(dog) {
  dog.needsSpot = false;
  dog.root.visible = true;
  const justMoved = dog.movedAt != null && dog.clock - dog.movedAt < 40;
  dog.movedAt = null;
  const spot = randomSpot(dog, 0) || cellCenter(...cellOf(new THREE.Vector3()));
  dog.spot = spot;
  const door = justMoved && doorTo(dog.roomId, dog.cameFrom);
  if (door) {
    // only just went through (Mila followed it): come in through the door
    dog.root.position.copy(toLocal(dog, door.inside));
    dog.root.rotation.y = Math.atan2(door.spot.x - door.inside.x, door.spot.z - door.inside.z);
    dog.entering = { door: door.spot, spot };
    if (dog.rest) dog.rest.t = 0;
    return;
  }
  dog.root.position.copy(toLocal(dog, spot));
  dog.root.rotation.y = rand(-Math.PI, Math.PI);
  dog.faceTo = null;
  dog.snapPose(pick(['sit', 'lie', 'sleep', 'sleep']));
}

// ---------------------------------------------------------------------------
// petting: tap a dog and Mila walks over and pets it (no bubble, the dog itself is the target)
// ---------------------------------------------------------------------------
// Each dog is a station with no panel. The dog moves, so its spot is worked out when the station
// opens: core/stations.js reads `spot` once, right as Mila sets off, and that's when the dog stops
// and sits to wait for her.
function makePettable(dog) {
  const id = `pet-${dog.id}`;
  registerStation({ id, pet: true, targets: [dog.root], face: 0, arrive: () => pet(dog) });
  const st = stations[id];
  Object.defineProperty(st, 'room', { get: () => dog.roomId, configurable: true });
  Object.defineProperty(st, 'spot', { get: () => comeHere(dog, st), configurable: true });
}
function comeHere(dog, st) {
  const at = worldPos(dog);
  let dx = girl.position.x - at.x, dz = girl.position.z - at.z;
  const d = Math.hypot(dx, dz) || 1;
  dx /= d; dz /= d;
  if (game.state === 'busy' && !dog.petting) {
    // she's on her way: stop, sit and wait
    dog.petting = true;
    if (dog.done) { const r = dog.done; dog.path = null; dog.done = null; r(false); }
    dog.setPose('sit');
    dog.spot = at;
  }
  const reach = 0.72 * (dog.root.scale.x || 1);
  const spot = walkableNear(new THREE.Vector3(at.x + dx * reach, 0, at.z + dz * reach));
  st.face = Math.atan2(at.x - spot.x, at.z - spot.z);
  return spot;
}
// her petting arm and lean (written after girl.js's own animation each frame)
const petPose = { k: 0, stroke: 0 };
async function pet(dog) {
  dog.happy = true;
  await tween(0.35, (k) => { petPose.k = k; });
  const at = worldPos(dog);
  floatHearts(new THREE.Vector3(at.x, 0.78 * (dog.root.scale.x || 1), at.z), 5);
  sfx(happyGrowl(dog.root.scale.x || 1));
  await tween(1.8, (k) => { petPose.stroke = k * 3; }, (t) => t);
  await tween(0.35, (k) => { petPose.k = 1 - k; });
  girlBody.rotation.x = 0;
  girlHead.rotation.x = 0;
  dog.happy = false;
  dog.petting = false;
  await wait(0.1);
}

// ---------------------------------------------------------------------------
// every frame
// ---------------------------------------------------------------------------
onTick((realDt, elapsed) => {
  const dt = realDt * clock.speed;
  for (const dog of dogs) {
    dog.clock += dt;
    const shown = onScreen(roomOf(dog));
    if (shown && dog.checkSpot) {
      dog.checkSpot = false;
      if (!freeAt(worldPos(dog))) dog.needsSpot = true;
    }
    if (shown && dog.needsSpot) appear(dog);

    if (dog.petting) dog.faceTo = Math.atan2(girl.position.x - worldPos(dog).x, girl.position.z - worldPos(dog).z);

    // walking
    const walking = !!dog.path;
    if (dog.path) {
      const wp = dog.path[0];
      const pos = dog.root.position;
      const dx = wp.x - pos.x, dz = wp.z - pos.z;
      const d = Math.hypot(dx, dz);
      if (d > 0.001) dog.root.rotation.y = angleLerp(dog.root.rotation.y, Math.atan2(dx, dz), Math.min(1, realDt * 8));
      const step = WALK_SPEED * dt;
      if (d <= step) {
        pos.x = wp.x; pos.z = wp.z;
        dog.path.shift();
        if (!dog.path.length) { const r = dog.done; dog.path = null; dog.done = null; r(true); }
      } else {
        pos.x += (dx / d) * step;
        pos.z += (dz / d) * step;
      }
    } else if (dog.faceTo != null) {
      dog.root.rotation.y = angleLerp(dog.root.rotation.y, dog.faceTo, Math.min(1, realDt * 4));
      if (Math.abs(angleLerp(dog.root.rotation.y, dog.faceTo, 1) - dog.root.rotation.y) < 0.01) dog.faceTo = null;
    }

    // resting: count down, or get up and move if Mila walks right up
    if (dog.rest) {
      dog.rest.t -= dt;
      const near = shown && !walking && !dog.petting && dog.pose !== 'stand' && isWalking()
        && dog.root.visible && worldPos(dog).distanceTo(new THREE.Vector3(girl.position.x, 0, girl.position.z)) < 0.6;
      if (near) dog.interrupted = true;
      if (dog.rest.t <= 0 || near) { const r = dog.rest; dog.rest = null; r.resolve(); }
    }

    if (shown) dog.update(realDt, elapsed, walking, dog.happy);
  }
  if (petPose.k > 0) {
    const k = petPose.k;
    const stroke = Math.sin(petPose.stroke * Math.PI * 2) * 0.18;
    girlBody.rotation.x = 0.28 * k;
    girlHead.rotation.x = 0.25 * k;
    const arm = girlArms[0].pivot;
    arm.rotation.x = (-0.95 + stroke) * k + arm.rotation.x * (1 - k);
    arm.rotation.z = -0.05 * k + arm.rotation.z * (1 - k);
  }
});

// hooks for automated tests
window.__milasPets = {
  get dogs() {
    return dogs.map((d) => ({
      id: d.id, room: d.roomId, pose: d.pose, walking: !!d.path, visible: d.root.visible,
      pos: [+d.root.position.x.toFixed(2), +d.root.position.z.toFixed(2)],
    }));
  },
  get rooms() { return [...rooms.keys()]; },
  get barkIn() { return barkIn; },
  bark: (id) => barkNow(id ? dogs.find((d) => d.id === id) : undefined),
  get speed() { return clock.speed; },
  set speed(v) { clock.speed = v; },
  /** What tapping a dog does (tests). */
  pet(id) { return openStation(`pet-${id}`); },
  /** Make every dog head for another room now (if there is one). */
  moveRooms() { dogs.forEach((d) => { d.nextRoomAt = d.clock; if (d.rest) d.rest.t = 0; }); },
};

// ---------------------------------------------------------------------------
// barking: every two to five minutes one of the dogs gives a soft "ruff ruff"
// (quieter when that dog is in another room). Only while Mila is home.
// ---------------------------------------------------------------------------
const BARK = [2 * 60, 5 * 60]; // seconds between barks
/** A bark recipe for core/sound.js. size: the dog's size (smaller dog, higher voice). */
export function bark(size = 1) {
  const p = 1 / size;
  return (ctx, out, t) => {
    for (let i = 0; i < 2; i++) {
      const at = t + i * 0.24;
      const o = ctx.createOscillator();
      o.type = 'sawtooth';
      o.frequency.setValueAtTime(380 * p, at);
      o.frequency.exponentialRampToValueAtTime(640 * p, at + 0.03);
      o.frequency.exponentialRampToValueAtTime(360 * p, at + 0.13);
      const f = ctx.createBiquadFilter();
      f.type = 'lowpass'; f.frequency.value = 1700; f.Q.value = 4;
      o.connect(f).connect(envelope(ctx, at, { gain: 0.22, attack: 0.012, hold: 0.03, decay: 0.1 })).connect(out);
      o.start(at); o.stop(at + 0.2);
      noise(ctx, out, at, { gain: 0.06, decay: 0.06, filter: { type: 'bandpass', freq: 1300, q: 1.2 } });
    }
  };
}
/** A soft, happy grumble while she's petted: a low rumbly purr that wobbles up and down. */
export function happyGrowl(size = 1) {
  const p = 1 / size;
  return (ctx, out, t) => {
    const len = 1.5;
    const o = ctx.createOscillator();
    o.type = 'sawtooth';
    o.frequency.setValueAtTime(95 * p, t);
    o.frequency.linearRampToValueAtTime(130 * p, t + 0.5);
    o.frequency.linearRampToValueAtTime(105 * p, t + 0.9);
    o.frequency.linearRampToValueAtTime(140 * p, t + 1.2);
    o.frequency.linearRampToValueAtTime(90 * p, t + len);
    const f = ctx.createBiquadFilter();
    f.type = 'lowpass'; f.frequency.value = 520; f.Q.value = 3;
    // the rumble: the volume flutters about 22 times a second
    const rumble = ctx.createGain();
    rumble.gain.value = 0.5;
    const lfo = ctx.createOscillator();
    lfo.frequency.value = 22;
    const depth = ctx.createGain();
    depth.gain.value = 0.45;
    lfo.connect(depth).connect(rumble.gain);
    o.connect(f).connect(rumble).connect(envelope(ctx, t, { gain: 0.3, attack: 0.25, hold: 0.8, decay: 0.45 })).connect(out);
    o.start(t); lfo.start(t);
    o.stop(t + len + 0.1); lfo.stop(t + len + 0.1);
  };
}
let barkIn = rand(...BARK);
// home is any room the dogs may come in; once she's out of the front door (in the car) she's hidden
const milaIsHome = () => rooms.has(currentRoom()) && girl.visible;
/** Make a dog bark now (tests use it; also handy for tricks later). */
export function barkNow(dog = pick(dogs)) {
  if (!dog) return;
  const here = onScreen(roomOf(dog)) && dog.root.visible;
  sfx(bark(dog.root.scale.x || 1), { volume: here ? 1 : 0.3 });
}
onTick((realDt) => {
  if (!dogs.length) return;
  // while she's out the wait starts afresh, so nobody barks the moment she's back
  if (!milaIsHome()) { barkIn = rand(...BARK); return; }
  barkIn -= realDt * clock.speed;
  if (barkIn > 0) return;
  barkIn = rand(...BARK);
  barkNow();
});
