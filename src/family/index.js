// Mom and Dad. Rooms let them in with one line: placeFamily(room, 'roomname').
// Mom has her own 3D model (mom.glb, see chibi.js), Dad is drawn by person.js; what they do all day is in family.js.
import { placeFamily as letIn } from './family.js';
import { chibi } from './chibi.js';
import { buildPerson } from './person.js';
import mom from './mom.glb';

// rooms: where each one likes to hang out when they're home (room ids from main.js)
export const FAMILY = [
  // Dad: long blue jeans, black T-shirt, black shoes, short black hair (no rosy cheeks or red lips)
  { id: 'dad', rooms: ['hall', 'living'], skin: '#f2c09c', hair: '#1d1a1c', hairStyle: 'short', blush: false, lips: '#7a4a3a', top: '#26262b', pants: '#3f63a8', shoes: '#141416', scale: 1.1 },
  // Mom: yellow summer dress with orange flowers, yellow shoes, short brown hair: all in her model
  { id: 'mom', rooms: ['hall', 'kitchen'], model: chibi(mom, { height: 1.86, pace: 0.72 }) },
];

/** Make one of them (each place they show up has its own copy). */
export const buildParent = (look) => (look.model ? look.model() : buildPerson(look));

export const placeFamily = (room, id) => letIn(room, id, FAMILY, buildParent);
