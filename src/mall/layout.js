// Where everything in the mall is. She walks along x; the camera looks straight at it from +z.
//   street + car | shop 1 | shop 2 | elevator | shop 3 | shop 4
// Left of the elevator is the ground floor (y = 0), right of it is upstairs (y = UP).
export const HALF = 14;          // the walking area runs from -HALF to HALF
export const LANE = 0.5;         // the z she walks along
export const BACK = -1.2;        // back walls
export const FRONT = 1.3;        // the cut-open front of the floors
export const SHOP_W = 4.6;
export const SHOP_H = 3.1;       // floor to ceiling
export const UP = 3.4;           // height of the upstairs floor
export const LEFT = -6.9;        // the mall's left wall, where the street ends
export const LIFT = { x0: 2.3, x1: 4.3, x: 3.3 };
export const RIGHT = 13.5;
export const CAR_X = -11.2;
/** The four shop places, left to right. */
export const SLOTS = [
  { x: LEFT + SHOP_W / 2, y: 0 },
  { x: LEFT + SHOP_W * 1.5, y: 0 },
  { x: LIFT.x1 + SHOP_W / 2, y: UP },
  { x: LIFT.x1 + SHOP_W * 1.5, y: UP },
];
export const isUpstairs = (x) => x > LIFT.x;
