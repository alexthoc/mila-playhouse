// Mila's classmates, sitting at their desks: children with Mila's own 3D body (girl/child.js). The girls wear the navy
// and white checked school dress with white socks and black school shoes, the boys a white shirt, grey shorts and bare feet.
// Every child looks a little different: hairstyle, hair colour, eyes. The girls and the boys each get all the hair colours, starting with a random one.
// Every so often one of them puts a hand up, and they all look around a little.
import { onTick } from '../../core/loop.js';
import { buildChild } from '../../girl/child.js';
import { SEAT_Y } from '../../objects/school-desk.js';

const HAIR_COLS = ['blond', 'black', 'brown'];
const SKINS = ['#ffffff', '#fff4ea', '#fbeadf', '#fff8f2']; // a tint over the light skin of the pictures
const EYES = ['#4f8fd0', '#5d9a5a', null, '#8a6a3a', '#6f7f95']; // null: brown, as in the pictures
// the girls: every style but the pigtails, those are Mila's
const GIRLS = [['ponytail', '#2c3e7a'], ['short', '#e8364f'], ['bun', '#3fa9f5'], ['long', '#9b6dff']];
const pick = (list) => list[Math.floor(Math.random() * list.length)];

const children = [];
let classroom = null; // the room they're in: they only move while it's showing
let handTimer = 4;
let raised = null;
onTick((dt, elapsed) => {
  if (!classroom || !classroom.parent) return;
  // now and then someone puts a hand up for a few seconds
  handTimer -= dt;
  if (handTimer < 0) {
    if (raised) { raised = null; handTimer = 4 + Math.random() * 5; }
    else { raised = pick(children); handTimer = 2.2; }
  }
  children.forEach((c) => c.update(dt, elapsed, c === raised));
});

/**
 * Sit children in these chairs (from objects/school-desk.js makeDesk), one kind each ('girl' or
 * 'boy', in the same order). Each child is added to its chair so it sits facing the desk.
 */
export function seatChildren(room, seats, kinds) {
  classroom = room;
  const start = Math.floor(Math.random() * 3), count = { girl: 0, boy: 0 };
  seats.forEach((seat, i) => {
    const n = count[kinds[i]]++;
    const look = { boy: kinds[i] === 'boy', hair: HAIR_COLS[(start + n) % 3], eyes: EYES[i % EYES.length], skin: SKINS[i % SKINS.length] };
    if (!look.boy) [look.style, look.ribbon] = GIRLS[n % GIRLS.length];
    const c = buildChild(look);
    c.root.position.set(0, SEAT_Y, 0.02);
    seat.add(c.root);
    children.push(c);
  });
}

// hook for automated tests
window.__milasClassmates = { get count() { return children.length; }, get handUp() { return !!raised; } };
