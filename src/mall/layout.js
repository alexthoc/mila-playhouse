// Where everything in the mall is. She walks along x; the camera looks straight at it from +z.
//   upstairs:                                            | toys   | clothes
//   ground:   street | parking lot | coming soon | elevator | coffee | pizza
// The elevator stands at the back, so she can walk past in front of it on both floors.
export const HALF = 14;          // the walking area runs from -HALF to HALF
export const LANE = 0.5;         // the z she walks along
export const BACK = -1.2;        // back walls
export const FRONT = 1.3;        // the cut-open front of the floors
export const SHOP_W = 4.6;
export const SHOP_H = 3.1;       // floor to ceiling
export const UP = 3.4;           // height of the upstairs floor
export const LEFT = -9.7;        // where the street ends and the parking lot starts
export const LIFT = { x0: 2.3, x1: 4.3, x: 3.3, front: -0.05 }; // front: the z of its doors
export const STAND = { x: 0 };   // the free place for a later shop, SHOP_W wide
export const PARK_R = STAND.x - SHOP_W / 2; // right edge of the parking lot
export const RIGHT = 13.5;
export const CAR_X = -7.85;
/** The shop places: two downstairs, two upstairs above them. */
export const SLOTS = [
  { x: LIFT.x1 + SHOP_W / 2, y: 0 },
  { x: LIFT.x1 + SHOP_W * 1.5, y: 0 },
  { x: LIFT.x1 + SHOP_W / 2, y: UP },
  { x: LIFT.x1 + SHOP_W * 1.5, y: UP },
];
/** Is a height (hers, or a spot's) on the upstairs floor? */
export const isUpstairs = (y) => y > UP / 2;
