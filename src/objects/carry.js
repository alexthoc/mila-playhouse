// The toy she carries around in her right hand, in every room and at the mall. Picked at the toy box
// (objects/toy-box.js). While that hand is busy (eating, brushing, petting a dog...) or
// she's sitting or lying somewhere, or stamping her feet, the toy is tucked away and comes back by itself afterwards.
import { load, save } from '../core/save.js';
import { onTick } from '../core/loop.js';
import { stayingStation } from '../core/stations.js';
import { sfx, tone } from '../core/sound.js';
import { arms, isActing } from '../girl/girl.js';
import { isLocked } from '../customize/shop.js';
import { DOLLS } from './dolls.js';
import { RUMI_SWORD, rumiSwordModel } from './rumi-sword.js';

// toys she can own and carry: { list, id, name, color, svg, price } plus its 3D model (hand at 0,0,0, up is +y)
// and, if it isn't held like the sword, hold: { carry, show }, each a { position, rotation } (see dolls.js)
export const TOYS = [{ ...RUMI_SWORD, model: rumiSwordModel }, ...DOLLS];

const saved = load('milas-room-carry-v1', { toy: null });
/** The toys that are hers (bought at the mall). */
export const myToys = () => TOYS.filter((t) => !isLocked(t.list, t));
/** The id of the toy she carries, or null for empty hands. */
export const carried = () => (myToys().some((t) => t.id === saved.toy) ? saved.toy : null);

const hand = arms[0]; // her right one
const models = {};
const chime = (ctx, out, t) => [1568, 2093, 2637, 3136].forEach((f, i) => tone(ctx, out, t + i * 0.05, { freq: f, gain: 0.09, decay: 0.5 }));

/** Put a toy in her hand (by id), or null for nothing. Remembered on the device. */
export function carry(id) {
  if (id && id !== saved.toy) sfx(chime);
  saved.toy = id;
  save('milas-room-carry-v1', saved);
}

const BUSY = -0.6;       // her arm is lifted further than this: something else is using it
const HOLD_X = -0.35;    // a little forward, so the toy is clear of her legs
const TILT = 1.05;       // the toy leans forward from her hand
let out = 0;             // 0 tucked away .. 1 in her hand
let free = 0;            // seconds since the hand was last busy
onTick((dt) => {
  const r = hand.pivot.rotation;
  free = r.x < BUSY || stayingStation() || isActing() ? 0 : free + dt;
  const id = carried();
  if (id && !models[id]) {
    const toy = TOYS.find((t) => t.id === id), m = models[id] = toy.model();
    const { position, rotation } = toy.hold?.carry || { position: [0, -0.345, 0.015], rotation: [TILT, 0, -hand.side * 0.34] };
    m.position.set(...position);
    m.rotation.set(...rotation);
    hand.pivot.add(m);
  }
  out = Math.max(0, Math.min(1, out + (id && free > 0.25 ? dt * 5 : -dt * 7)));
  for (const [key, m] of Object.entries(models)) {
    m.visible = key === id && out > 0;
    m.scale.setScalar(Math.max(0.01, out));
  }
  if (out > 0 && free > 0) r.x += (r.x * 0.3 + HOLD_X - r.x) * out; // laid over the walk and idle poses
});

// test hook
window.__milasCarry = { carry, get toy() { return carried(); }, get out() { return out; }, get mine() { return myToys().map((t) => t.id); } };
