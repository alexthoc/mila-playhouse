// Mom and Dad. Rooms let them in with one line: placeFamily(room, 'roomname').
// Each has a 3D model of their own (mom.glb, dad.glb, see chibi.js); what they do all day is in family.js.
// Somebody else with one of these models, in other colours: dress-up.js.
import { placeFamily as letIn } from './family.js';
import { chibi, iris } from './chibi.js';
import dad from './dad.glb';
import mom from './mom.glb';

export const momModel = chibi(mom, { height: 1.86, pace: 0.72, motions: { wave: 1 } });
/** Another eye colour for her model (brown in the file). */
export const momEyes = (colour) => ({ colour, light: 0.12, where: iris('0.0485', '0.755', '0.027', '0.032') });
export const dadModel = chibi(dad, { height: 2, pace: 0.69, motions: { dance: 4 } });

// rooms: where each one likes to hang out when they're home (room ids from main.js)
// does: what they do every minute when Mila is around, one of Meshy's motions (every-minute.js)
export const FAMILY = [
  // Dad: long blue jeans, black T-shirt, black shoes, short black hair
  { id: 'dad', rooms: ['hall', 'living'], model: dadModel, does: 'dance' },
  // Mom: yellow summer dress with orange flowers, yellow shoes, short brown hair, blue eyes
  { id: 'mom', rooms: ['hall', 'kitchen'], model: () => momModel({ name: 'mom', colours: { mom: [momEyes('#4f8fd0')] } }), does: 'wave' },
];

/** Make one of them (each place they show up has its own copy). */
export const buildParent = (look) => look.model();

export const placeFamily = (room, id) => letIn(room, id, FAMILY, buildParent);
