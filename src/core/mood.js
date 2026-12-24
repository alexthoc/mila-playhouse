// Mood: how Mila is feeling, shown as a little face and a bar top left (#mood in index.html).
//
// Pictures and colour only, no numbers or words: the face goes from a red frown to a green smile and the
// bar fills up with it.
//   - Good things push it up toward green. The green smiley (floatSmiley() in objects/props.js) is the
//     "well done" moment, and it calls cheerUp(), so every activity that shows the smiley lifts her mood.
//   - It drifts down slowly while the game is open and nothing happens. Gentle on purpose: from full it
//     takes about half an hour of play to get low, it never drops below DRIFT_FLOOR by itself, and there
//     are no alerts. Time away from the game does not count.
//   - lowerMood(amount) is there for things that should make her sad (none yet).
//
//   - When it gets orange she stomps, and at the bottom of the drift she throws a tantrum (girl/upset.js).
//
// Other code: mood() (0..1), cheerUp(amount), lowerMood(amount), onMoodChange(fn).
import { load, save } from './save.js';
import { onTick } from './loop.js';

const KEY = 'milas-room-mood-v1';
const state = load(KEY, { level: 0.7 });

const DRIFT_PER_SECOND = 0.75 / (30 * 60); // full to near the floor in about 30 minutes of play
/** Drifting alone never makes her completely sad: it stops here. */
export const DRIFT_FLOOR = 0.15;
const CHEER = 0.2;                         // one green smiley
const listeners = [];

const clamp = (v) => Math.min(1, Math.max(0, v));
export const mood = () => state.level;
export function onMoodChange(fn) { listeners.push(fn); }

function set(level, kind) {
  state.level = clamp(level);
  save(KEY, state);
  show();
  if (kind) bump(kind);
  listeners.forEach((fn) => fn(state.level));
}

/** Something nice happened: nudge the mood up toward green. */
export function cheerUp(amount = CHEER) { set(state.level + amount, 'up'); }
/** Something sad happened: nudge the mood down toward red. */
export function lowerMood(amount = CHEER) { set(state.level - amount, 'down'); }

// the slow drift down, only while the game is on screen
let sinceSave = 0;
onTick((dt) => {
  if (document.hidden || state.level <= DRIFT_FLOOR) return;
  state.level = Math.max(DRIFT_FLOOR, state.level - DRIFT_PER_SECOND * Math.min(dt, 0.5));
  show();
  sinceSave += dt;
  if (sinceSave > 5) { sinceSave = 0; save(KEY, state); }
});
document.addEventListener('visibilitychange', () => { if (document.hidden) save(KEY, state); });

// ---------------------------------------------------------------------------
// the face and bar
// ---------------------------------------------------------------------------
// red (0) through yellow to green (1)
const colour = (k, light = 50) => `hsl(${Math.round(k * 115)}, 68%, ${light}%)`;

let el = null, face = null, cheeks = null, mouth = null, fill = null, shown = -1;
function show() {
  if (!el) return;
  const k = state.level;
  if (Math.abs(k - shown) < 0.002) return; // nothing visible changed
  shown = k;
  face.setAttribute('fill', colour(k));
  cheeks.setAttribute('fill', colour(k, 42));
  // mouth: a frown at 0, flat in the middle, a big smile at 1
  const curve = (k - 0.5) * 2; // -1..1
  mouth.setAttribute('d', `M15 ${31 - curve * 2} Q24 ${31 + curve * 9} 33 ${31 - curve * 2}`);
  fill.style.width = `${Math.round(8 + k * 92)}%`;
  fill.style.background = colour(k);
}
function bump(kind) {
  el.classList.remove('up', 'down');
  void el.offsetWidth; // restart the animation
  el.classList.add(kind);
}
function hook() {
  el = document.getElementById('mood');
  if (!el) return;
  el.innerHTML =
    '<svg class="face" viewBox="0 0 48 48">' +
      '<circle cx="24" cy="24" r="21"/>' +
      '<g class="cheeks" opacity="0.5"><circle cx="12.5" cy="28" r="3.5"/><circle cx="35.5" cy="28" r="3.5"/></g>' +
      '<circle cx="17" cy="19" r="3" fill="#4a2f5c"/><circle cx="31" cy="19" r="3" fill="#4a2f5c"/>' +
      '<path class="mouth" fill="none" stroke="#4a2f5c" stroke-width="3.2" stroke-linecap="round"/>' +
    '</svg>' +
    '<span class="track"><span class="fill"></span></span>';
  face = el.querySelector('.face circle');
  cheeks = el.querySelector('.cheeks');
  mouth = el.querySelector('.mouth');
  fill = el.querySelector('.fill');
  el.addEventListener('animationend', (e) => { if (e.target === el) el.classList.remove('up', 'down'); });
  show();
}
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', hook);
else hook();

// for automated tests
window.__milasMood = {
  get level() { return state.level; },
  set: (v) => set(v),
  cheerUp,
  lowerMood,
};
