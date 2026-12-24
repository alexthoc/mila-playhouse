// Sitting on something that moves (the slide, the seesaw): keeps her hips on a point while it tips.
import { girl, body } from '../girl/girl.js';

const HIP = 0.54, ABOVE = 0.06; // as in sitDown() (girl/girl.js), which gets her into the seat
/** Put her hips on a seat at (x, y), facing right (+x). tip: how far she leans forward with it (radians). */
export function rideOn(x, y, tip) {
  girl.position.x = x - Math.sin(tip) * HIP;
  girl.position.y = y + ABOVE - Math.cos(tip) * HIP;
  body.rotation.x = tip;
}
/** Upright again. */
export function rideOver() { body.rotation.x = 0; }
