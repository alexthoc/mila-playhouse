// Mom and Dad each have something they do once a minute when they're in the same place as Mila (at home or at the mall),
// as soon as they're just standing around: Dad's hip hop dance, Mom's big wave (`does` in index.js).
// One clock each for both places, so they don't start over every time Mila walks into the room.
import { onTick } from '../core/loop.js';

const EVERY = 60; // seconds from the start of one to the next
const CALM = 1.5; // seconds of standing around before they start
const clocks = {}; // person's id -> { since, still }
const clockOf = (id) => (clocks[id] ||= { since: EVERY, still: 0 });
onTick((dt) => { Object.values(clocks).forEach((c) => { c.since += dt; }); });

/** Call every frame while they're around. free: standing where she can see them, with nothing else going on. True: do it now. */
export function itsTime(id, dt, free) {
  const c = clockOf(id);
  c.still = free ? c.still + dt : 0;
  if (c.since < EVERY || c.still < CALM) return false;
  c.since = c.still = 0;
  return true;
}

// for automated tests, and to see it without waiting: __milasEveryMinute.now('dad')
window.__milasEveryMinute = { now(id) { clockOf(id).since = EVERY; } };
