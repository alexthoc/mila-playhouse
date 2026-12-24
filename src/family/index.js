// Mom and Dad. Rooms let them in with one line: placeFamily(room, 'roomname').
// Each has a 3D model of their own (mom.glb, dad.glb, see chibi.js); what they do all day is in family.js.
// Somebody else with one of these models, in other colours: dress-up.js.
import { placeFamily as letIn } from './family.js';
import { chibi } from './chibi.js';
import dad from './dad.glb';
import mom from './mom.glb';

export const momModel = chibi(mom, { height: 1.86, pace: 0.72 });
export const dadModel = chibi(dad, { height: 2, pace: 0.69 });

// rooms: where each one likes to hang out when they're home (room ids from main.js)
export const FAMILY = [
  // Dad: long blue jeans, black T-shirt, black shoes, short black hair
  { id: 'dad', rooms: ['hall', 'living'], model: dadModel },
  // Mom: yellow summer dress with orange flowers, yellow shoes, short brown hair
  { id: 'mom', rooms: ['hall', 'kitchen'], model: momModel },
];

/** Make one of them (each place they show up has its own copy). */
export const buildParent = (look) => look.model();

export const placeFamily = (room, id) => letIn(room, id, FAMILY, buildParent);
