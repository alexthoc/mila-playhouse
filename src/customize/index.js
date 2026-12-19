// Customisation: clothes, hair and their panels. New kinds (makeup, accessories...) add one import line here.
import './clothes.js';
import './hair.js';
import './panels/closet.js';
import './panels/hair.js';
import { applyOutfit } from './clothes.js';
import { applyHair } from './hair.js';

export { choose } from './panels/closet.js';
export { chooseHair } from './panels/hair.js';
export { look } from './look.js';

applyOutfit();
applyHair();
