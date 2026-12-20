// Mom and Dad. Rooms let them in with one line: placeFamily(room, 'roomname').
// What they wear is drawn by person.js; what they do all day is in family.js.
import { placeFamily as letIn } from './family.js';

// rooms: where each one likes to hang out when they're home (room ids from main.js)
export const FAMILY = [
  // Dad: long blue jeans, black T-shirt, black shoes, short black hair (no rosy cheeks or red lips)
  { id: 'dad', rooms: ['hall', 'living'], skin: '#f2c09c', hair: '#1d1a1c', hairStyle: 'short', blush: false, lips: '#7a4a3a', top: '#26262b', pants: '#3f63a8', shoes: '#141416', scale: 1.1 },
  // Mom: yellow summer dress with orange flowers, yellow shoes, short brown hair
  { id: 'mom', rooms: ['hall', 'kitchen'], skin: '#f6c9a6', hair: '#6b4128', hairStyle: 'bob', top: '#ffd84a', flowers: '#ff8a2a', dress: true, shoes: '#f5c21b', lashes: true, scale: 1.05 },
];

export const placeFamily = (room, id) => letIn(room, id, FAMILY);
